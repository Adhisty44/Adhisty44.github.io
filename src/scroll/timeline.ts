import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lenis } from '../scroll/lenis';
import { store, type Scene } from '../state/store';
import { sceneAtProgress, TOUR_TOTAL_VH, STOPS_BY_ID } from '../config/cameraStops';
import { CAMERA } from '../data/focus.js';
import { createTourCam } from '../three/cameraRig';
import { projectToScreen } from '../three/focusProjector';
import { createBlurMask } from '../ui/blurMask';
import { createProgressRail } from '../ui/progressRail';
import { createCharacterScene } from '../ui/characterPanel';
import { createShelfScene } from '../ui/shelfCards';
import { createExperienceScene } from '../ui/experienceCards';
import { createCertScene } from '../ui/certCards';
import { createContactScene } from '../ui/contactPanel';
import { rowY } from '../data/layout.js';

gsap.registerPlugin(ScrollTrigger);

export function initTour({
  scene,
  camera,
  rig,
  onHome,
}: {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  rig: any;
  onHome: () => void;
}) {
  // ---- DOM scaffolding (reuse the containers from index.html) ----
  let tour = document.getElementById('tour') as HTMLElement | null;
  if (!tour) {
    tour = document.createElement('div');
    tour.id = 'tour';
    document.body.appendChild(tour);
  }
  let stage = document.getElementById('stage') as HTMLElement | null;
  if (!stage) {
    stage = document.createElement('div');
    stage.id = 'stage';
    tour.appendChild(stage);
  }
  let ui = document.getElementById('scene-ui') as HTMLElement | null;
  if (!ui) {
    ui = document.createElement('div');
    ui.id = 'scene-ui';
    stage.appendChild(ui);
  }

  const blur = createBlurMask();
  const rail = createProgressRail({ onHome });

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const totalVH = () => (window.innerWidth < 640 ? 500 : TOUR_TOTAL_VH);
  const SCENE_FRAC: Record<Scene, number> = {
    hero: 0,
    character: 0,
    shelf: 120 / TOUR_TOTAL_VH,
    experience: 300 / TOUR_TOTAL_VH,
    certs: 440 / TOUR_TOTAL_VH,
    laptop: 560 / TOUR_TOTAL_VH,
  };
  const scrollPxFor = (frac: number) => frac * window.innerHeight * (totalVH() / 100);
  // Progress safely INSIDE a scene (never exactly on the boundary) so
  // sceneAtProgress() unambiguously returns that scene.
  const sceneProgress = (scene: Scene): number => {
    if (scene === 'character') return 0;
    const start = SCENE_FRAC[scene] ?? 0;
    return Math.min(start + 0.02, 0.999);
  };
  // Fraction of the shelf scene used to reveal the 6 rows; the final (1 - span)
  // tail is the transition toward Experience (matches cameraRig SHELF_HOLD).
  const SHELF_TAIL = 0.88;
  // Fraction of any other scene where the camera rests on its stop before it
  // starts travelling to the next stop (mirrors cameraRig HOLD). Past this the
  // camera is mid-flight → all scene UI panels are hidden.
  const HOLD = 0.78;

  const freeBtn = document.getElementById('free-return') as HTMLButtonElement | null;
  freeBtn?.addEventListener('click', () => returnToTour());

  const laptop = scene.getObjectByName('interactive_laptop');
  const screenMesh = (laptop?.getObjectByName('screen_surface') as THREE.Object3D) || null;

  const panels = {
    character: createCharacterScene(ui),
    shelf: createShelfScene(ui, scene),
    experience: createExperienceScene(ui),
    certs: createCertScene(ui, scene),
  };
  const contact = createContactScene(ui, { onFree: () => enterFree() });

  const PANEL_KEYS: Array<'character' | 'shelf' | 'experience' | 'certs'> = [
    'character',
    'shelf',
    'experience',
    'certs',
  ];

  // Align the laptop stop with the actual screen quad (mirrors focusController's
  // screen-fit zoom) so the Portfolio OS overlay fills the screen cleanly.
  if (screenMesh && (screenMesh as any).geometry) {
    screenMesh.updateWorldMatrix(true, false);
    const lid = screenMesh.parent && screenMesh.parent.name === 'lid' ? screenMesh.parent : screenMesh;
    const bbox = new THREE.Box3().setFromObject(lid);
    const size = new THREE.Vector3();
    bbox.getSize(size);
    const center = new THREE.Vector3();
    bbox.getCenter(center);
    center.y += 0.03;
    const quat = new THREE.Quaternion();
    screenMesh.getWorldQuaternion(quat);
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize();
    const frustumH = camera.top - camera.bottom;
    const frustumW = camera.right - camera.left;
    const zoom = Math.min(
      (frustumH * 0.82) / Math.max(size.y, 0.1),
      (frustumW * 0.82) / Math.max(size.x, 0.1)
    );
    const lap = STOPS_BY_ID.laptop;
    lap.target = center.toArray() as [number, number, number];
    lap.position = center.clone().addScaledVector(dir, CAMERA.dist).toArray() as [number, number, number];
    lap.zoom = zoom;
  }

  const tourCam = createTourCam(camera, rig, { reduced: reducedMotion });

  let progress = 0;
  let tourActive = false;
  let free = false;
  let paused = false; // true while a manual direct-to-scene camera tween owns the camera
  let activeScene: Scene | null = null;

  // #tour carries the scroll length; #stage is fixed (CSS). No ScrollTrigger pin.
  const syncTourHeight = () => {
    if (tour) (tour as HTMLElement).style.minHeight = `${totalVH() + 100}vh`;
  };
  syncTourHeight();

  ScrollTrigger.create({
    trigger: tour,
    start: 'top top',
    end: () => '+=' + window.innerHeight * (totalVH() / 100),
    scrub: 0.8,
    onUpdate: (self) => {
      progress = self.progress;
      // Deterministic exclusive panel visibility on every scrub tick. While the
      // camera is travelling between stops (a scene's tail) hide ALL panels so no
      // outgoing card lingers; show only the settled scene's panel on arrival.
      if (tourActive) {
        const { scene: sc, local } = sceneAtProgress(self.progress);
        const hold = sc === 'shelf' ? SHELF_TAIL : HOLD;
        const traveling = !reducedMotion && sc !== 'laptop' && local > hold;
        syncScenePanels(traveling ? null : sc);
      }
    },
  });
  lenis.on('scroll', ScrollTrigger.update);

  window.addEventListener('resize', () => {
    syncTourHeight();
    ScrollTrigger.refresh();
  });

  const elOf = (id: Scene | null): HTMLElement | null => {
    if (!id) return null;
    if (id === 'laptop') return contact.el;
    return ((panels as any)[id]?.el as HTMLElement) || null;
  };

  function hardHidePanel(el: HTMLElement | null | undefined) {
    if (!el) return;
    el.classList.remove('is-visible');
    el.classList.add('scene-hidden');
  }

  // Deterministic exclusive panel visibility. When `sc` is a scene, ONLY that
  // scene's panel gets `.is-visible` (fading in) and every other panel is hard
  // hidden. When `sc` is null (camera travelling between stops) every panel is
  // faded out so no outgoing card lingers during camera travel.
  function syncScenePanels(sc: Scene | null) {
    if (!tourActive) return;
    for (const k of PANEL_KEYS) {
      const el = (panels as any)[k]?.el as HTMLElement | undefined;
      if (!el) continue;
      if (el.style.display === 'none') el.style.display = '';
      if (sc !== null && k === sc) {
        el.classList.remove('scene-hidden');
        el.classList.add('is-visible');
      } else {
        el.classList.remove('is-visible');
        if (sc !== null) el.classList.add('scene-hidden');
      }
    }
  }

  // Run on every store scene change too.
  let lastSyncScene = store.get().activeScene;
  store.subscribe((next) => {
    if (next.activeScene === lastSyncScene) return;
    lastSyncScene = next.activeScene;
    syncScenePanels(next.activeScene);
  });

  function setActiveScene(sc: Scene) {
    if (activeScene === sc) return;
    const prev = activeScene;
    if (prev === 'laptop') contact.deactivate();
    else if (prev && (panels as any)[prev]) (panels as any)[prev].hide();
    // Immediately lock the outgoing panel so its fading card can't intercept
    // clicks meant for the incoming scene's 3D objects.
    const prevEl = elOf(prev);
    if (prevEl) prevEl.classList.add('scene-hidden');

    // Guarantee the Experience panel is fully gone BEFORE the Certificates scene
    // shows (also covers direct jumps where `prev` is null).
    if (sc === 'certs' && (panels as any).experience?.forceHide) {
      (panels as any).experience.forceHide();
    }

    activeScene = sc;
    if (sc === 'laptop') {
      if (screenMesh) contact.activate(screenMesh, camera);
    } else if ((panels as any)[sc]) {
      (panels as any)[sc].show();
    }
    const nextEl = elOf(sc);
    if (nextEl) nextEl.classList.remove('scene-hidden');

    rail.setActive(sc);
    store.setScene(sc);
  }

  function enterFree() {
    if (!tourActive) return;
    free = true;
    paused = false;
    store.setMode('FREE_EXPLORE');
    lenis.stop();
    blur.hide();
    contact.deactivate();
    contact.el.classList.add('scene-hidden');
    (Object.keys(panels) as (keyof typeof panels)[]).forEach((k) => {
      panels[k].hide();
      elOf(k)?.classList.add('scene-hidden');
    });
    rail.show(false);
    activeScene = null;
    // Clear view offset + sane zoom before handing control to OrbitControls.
    rig.setViewOffsetNow(0, 0);
    rig.setPose(rig.homePose());
    rig.setEnabled(true);
    if (freeBtn) freeBtn.hidden = false;
  }

  function returnToTour() {
    if (!free) return;
    free = false;
    if (freeBtn) freeBtn.hidden = true;
    store.setMode('SCROLL_TOUR');
    lenis.start();
    activate(sceneProgress('laptop'));
  }

  function jumpToScene(scene: Scene) {
    if (!tourActive || free) return;
    lenis.scrollTo(scrollPxFor(sceneProgress(scene)), { duration: 1.1 });
  }

  // Vertical pan bias used while the shelf scene is active. Shared by step() and
  // directToScene() so the tween's end target matches the first damped frame
  // exactly (no vertical bounce on hand-off).
  function sceneBias(sc: Scene, local: number): number {
    if (sc === 'shelf') {
      const idx = Math.max(0, Math.min(5, Math.floor((local / SHELF_TAIL) * 6)));
      return (rowY(idx) + 0.32 - 2.3) * 0.5;
    }
    return 0;
  }

  // Enter the tour positioned EXACTLY at a scene's stop, with scroll snapped and
  // tour damping paused. The caller tweens the camera directly to the returned
  // SamplePose, then calls resume(). Used for object clicks from Hero / "Lewati".
  function directToScene(scene: Scene) {
    const frac = sceneProgress(scene);
    tourActive = true;
    free = false;
    paused = true;
    if (freeBtn) freeBtn.hidden = true;
    syncTourHeight();
    document.documentElement.classList.add('tour-active');
    rail.show(true);
    lenis.start();
    lenis.resize();
    ScrollTrigger.refresh();

    progress = frac;
    store.setProgress(frac);
    lenis.scrollTo(scrollPxFor(frac), { immediate: true });
    ScrollTrigger.update();

    activeScene = null;
    setActiveScene(scene);
    store.setMode('SCROLL_TOUR');
    store.setScene(scene);

    const s = tourCam.sample(frac);
    const { scene: sc, local } = sceneAtProgress(frac);
    const tgt = s.target.clone();
    tgt.y += sceneBias(sc, local); // match step()'s per-frame target bias exactly
    return {
      position: s.position.clone(),
      target: tgt,
      zoom: s.zoom,
      viewOffsetX: window.innerWidth >= 1024 ? s.viewOffsetX : 0,
    };
  }

  function resume() {
    paused = false;
  }

  // Snap every damped source (camera pose, rig view-offset state, blur) to the
  // exact target so the first damped frame after hand-off has zero residual delta.
  function snapTo(pose: {
    position: THREE.Vector3;
    target: THREE.Vector3;
    zoom: number;
    viewOffsetX?: number;
  }) {
    tourCam.snapPose(pose);
    const s = tourCam.sample(progress);
    const anchor = projectToScreen(camera, s.target);
    blur.snap({
      px: s.blurPx,
      fx: anchor.x,
      fy: anchor.y,
      rx: s.radius * 0.95,
      ry: s.radius * 1.1,
    });
  }

  // Snap the camera/blur to a scene's exact stop pose (bias-aware). Used when
  // introTo lands on 'character' so there is zero residual settle on frame 1.
  function snapToScene(scene: Scene) {
    const frac = SCENE_FRAC[scene] ?? 0;
    progress = frac;
    const { scene: sc, local } = sceneAtProgress(frac);
    const s = tourCam.sample(frac);
    const tgt = s.target.clone();
    tgt.y += sceneBias(sc, local);
    snapTo({
      position: s.position.clone(),
      target: tgt,
      zoom: s.zoom,
      viewOffsetX: window.innerWidth >= 1024 ? s.viewOffsetX : 0,
    });
  }

  function step(dt: number) {
    if (!tourActive) return;
    store.setProgress(progress);
    if (free) {
      contact.update(camera);
      return;
    }
    // During SCROLL_TOUR the tourCam is the EXCLUSIVE camera owner — keep
    // OrbitControls disabled so it never overwrites the interpolated pose.
    if (rig.controls?.enabled) rig.setEnabled(false);

    const { scene: sc, local } = sceneAtProgress(progress);
    setActiveScene(sc);
    // Hide every card while the camera travels between stops (the scene tail);
    // show only the destination scene's card once the camera has arrived.
    const hold = sc === 'shelf' ? SHELF_TAIL : HOLD;
    const traveling = !reducedMotion && sc !== 'laptop' && local > hold;
    syncScenePanels(traveling ? null : sc);

    const biasY = sceneBias(sc, local);
    if (sc === 'character') panels.character.setLocal(local);
    else if (sc === 'shelf') panels.shelf.setLocal(local);
    else if (sc === 'experience') panels.experience.setLocal(local);
    else if (sc === 'certs') panels.certs.setLocal(local);
    else if (sc === 'laptop') contact.setLocal(local);

    // Sample the interpolated stop pose, THEN apply it (applyCamera expects a
    // SamplePose, not a progress number). While paused (direct-to-scene tween
    // running) the external tween owns the camera, so skip damping here.
    const sample = tourCam.sample(progress);
    if (!paused) tourCam.applyCamera(sample, dt, biasY);
    const anchor = projectToScreen(camera, sample.target);
    blur.set(
      { px: sample.blurPx, fx: anchor.x, fy: anchor.y, rx: sample.radius * 0.95, ry: sample.radius * 1.1 },
      dt
    );

    // Reveal the laptop OS overlay ONLY once the camera has fully settled on the
    // laptop stop (no early floating UI / no residual-damping bounce).
    if (sc === 'laptop' && !paused) {
      const settled =
        camera.position.distanceTo(sample.position) < 0.02 &&
        Math.abs(camera.zoom - sample.zoom) < 0.04 &&
        rig.controls.target.distanceTo(sample.target) < 0.03;
      if (settled) contact.revealOverlay(camera);
    }

    panels.shelf.update(camera);
    contact.update(camera);
  }

  // Reveal the contact overlay after a direct tween has snapped to the laptop
  // stop (camera already locked → overlay fades in with zero bounce).
  function revealContact() {
    contact.revealOverlay(camera);
  }

  function activate(startProgress = 0) {
    tourActive = true;
    free = false;
    paused = false;
    if (freeBtn) freeBtn.hidden = true;
    syncTourHeight();
    document.documentElement.classList.add('tour-active');
    rail.show(true);
    // Enable scroll immediately, then recalc measurements so wheel/touch drives the tour.
    lenis.start();
    lenis.resize();
    ScrollTrigger.refresh();

    const p0 = Math.max(0, Math.min(1, startProgress));
    progress = p0;
    lenis.scrollTo(scrollPxFor(p0), { immediate: true });
    activeScene = null;
    setActiveScene(sceneAtProgress(p0).scene);
  }

  function deactivate() {
    tourActive = false;
    free = false;
    paused = false;
    if (freeBtn) freeBtn.hidden = true;
    document.documentElement.classList.remove('tour-active');
    rail.show(false);
    blur.hide();
    (Object.keys(panels) as (keyof typeof panels)[]).forEach((k) => {
      panels[k].hide();
      elOf(k)?.classList.add('scene-hidden');
    });
    contact.deactivate();
    contact.el.classList.add('scene-hidden');
    activeScene = null;
    store.setScene('hero');
    store.setProgress(0);
    progress = 0;
  }

  return {
    activate,
    deactivate,
    step,
    jumpToScene,
    directToScene,
    resume,
    snapTo,
    snapToScene,
    revealContact,
    returnToTour,
    getProgress: () => progress,
  };
}
