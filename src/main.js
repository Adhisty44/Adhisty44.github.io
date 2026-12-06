import * as THREE from 'three';
import './styles/tokens.css';
import './styles/editorial.css';
import './styles/tour.css';
import './styles/cards.css';
import './ui/components.css';
import gsap from 'gsap';
import { createRenderer, createScene, createCamera, onResize, setBackground } from './core/sceneSetup.js';
import { createCameraRig } from './core/cameraRig.js';
import { buildEnvironment } from './environment/index.js';
import { on, emit } from './core/events.js';
import { state } from './core/state.js';
import { FOCUS, CAMERA } from './data/focus.js';
import { NAMES } from './data/layout.js';
import { store } from './state/store';
import { stopScroll, startScroll, scrollToTop } from './scroll/lenis';
import { initTopbar } from './ui/topbar';
import { initHero } from './ui/hero';
import { initTour } from './scroll/timeline';
import { initSceneNav } from './ui/sceneNav';
import { STOPS_BY_ID } from './config/cameraStops';

const canvas = document.getElementById('scene');
const renderer = createRenderer(canvas);
const scene = createScene();
const camera = createCamera();
const rig = createCameraRig(camera, canvas);
const env = buildEnvironment(scene);

const wiring = Object.values(import.meta.glob('./core/wiring.js', { eager: true }))[0];
wiring?.wireInteractions?.({ scene, camera, canvas, env, rig });

on('theme:set', ({ mode }) => {
  env.setMode(mode);
  setBackground(scene, mode);
  state.mode = mode;
});

// ---------------------------------------------------------------------------
// Camera stops & hero view offset (WEB.md §2.1 / §8). Zoom presets untouched.
// ---------------------------------------------------------------------------
const HERO_VIEW_OFFSET = -0.18; // negatif → ruangan geser kanan ~58% viewport
const STOP_VIEW_OFFSET = {
  hero: -0.18,
  character: 0.1,
  shelf: -0.06,
  experience: 0.1,
  certs: -0.08,
  laptop: 0,
};

// Scene id → FOCUS preset key (the presets are keyed by interactive_* names).
const FOCUS_BY_SCENE = {
  character: 'interactive_character',
  shelf: 'interactive_bookshelf',
  experience: 'interactive_bed_frames',
  certs: 'interactive_cert_frames',
  laptop: 'interactive_laptop',
};
// Scene id → normalized scroll-tour progress (total = 700vh).
const SCENE_FRAC = {
  character: 0,
  shelf: 120 / 700,
  experience: 300 / 700,
  certs: 440 / 700,
  laptop: 560 / 700,
};

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isDesktop = () => window.innerWidth >= 1024;

function applyHeroView() {
  rig.setParallax(isDesktop() && !reducedMotion ? 0.022 : 0);
  rig.setViewOffsetNow(isDesktop() ? HERO_VIEW_OFFSET : 0, 0);
}

// Return the EXACT cameraStops pose for a scene (single source of truth), so the
// intro's end state matches timeline sample(0) with zero offset/jump.
function stopPose(sceneId) {
  const s = STOPS_BY_ID[sceneId];
  return {
    target: [...s.target],
    pos: [...s.position],
    zoom: s.zoom,
    viewOffsetX: s.viewOffsetX,
  };
}

let hero;
let tour;
let transitioning = false;

// Tween the camera pose only (used by Home reset).
function tweenPose(to, duration, ease, onComplete) {
  const from = rig.getPose();
  const fromPos = new THREE.Vector3(...from.pos);
  const fromTarget = new THREE.Vector3(...from.target);
  const toPos = new THREE.Vector3(...to.pos);
  const toTarget = new THREE.Vector3(...to.target);
  const proxy = { t: 0 };
  gsap.killTweensOf(proxy);
  gsap.to(proxy, {
    t: 1,
    duration,
    ease,
    onUpdate: () => {
      const u = proxy.t;
      camera.position.lerpVectors(fromPos, toPos, u);
      rig.controls.target.lerpVectors(fromTarget, toTarget, u);
      camera.zoom = from.zoom + (to.zoom - from.zoom) * u;
      camera.lookAt(rig.controls.target);
      camera.updateProjectionMatrix();
    },
    onComplete: () => {
      rig.setPose(to);
      onComplete?.();
    },
  });
}

// "Mulai Menjelajah" / object click / "Lewati ke kontak" → INTRO_TRANSITION → SCROLL_TOUR.
// Always lands exactly on the 0% 'character' stop, then (if a further scene was
// requested) smoothly scrubs the tour to it via lenis — never focusController.
function introTo(sceneId) {
  if (transitioning) return;
  transitioning = true;
  store.setMode('INTRO_TRANSITION');
  rig.setEnabled(false);
  rig.setParallax(0);

  // Exact 0% character stop (matches timeline sample(0) → zero handoff jump).
  const start = stopPose('character');
  const offTo = isDesktop() ? start.viewOffsetX : 0;

  const heroOut = hero ? hero.playOut() : Promise.resolve();
  heroOut.then(() => {
    const from = rig.getPose();
    const fromPos = new THREE.Vector3(...from.pos);
    const fromTarget = new THREE.Vector3(...from.target);
    const toPos = new THREE.Vector3(...start.pos);
    const toTarget = new THREE.Vector3(...start.target);
    const proxy = { t: 0, x: rig.getViewOffset().x };
    gsap.to(proxy, {
      t: 1,
      x: offTo,
      duration: reducedMotion ? 0.001 : 1.2,
      ease: 'expo.inOut',
      onUpdate: () => {
        const u = proxy.t;
        camera.position.lerpVectors(fromPos, toPos, u);
        rig.controls.target.lerpVectors(fromTarget, toTarget, u);
        camera.zoom = from.zoom + (start.zoom - from.zoom) * u;
        rig.setViewOffsetNow(proxy.x, 0);
        camera.lookAt(rig.controls.target);
        camera.updateProjectionMatrix();
      },
      onComplete: () => {
        store.setScene('character');
        startScroll();
        store.setMode('SCROLL_TOUR');
        tour?.activate(0);
        // Snap exactly to the character stop (bias 0, viewOffset 0.10) so the
        // first damped frame has zero residual delta (no settle/bounce).
        tour?.snapToScene('character');
        // If a further scene was requested, scrub the tour there (tour owns the camera).
        if (tour && (SCENE_FRAC[sceneId] ?? 0) > 0) tour.jumpToScene(sceneId);
        transitioning = false;
      },
    });
  });
}

// Click a 3D object from Hero / "Lewati ke kontak" → fly DIRECTLY to that scene
// stop (no detour through Character). Snaps scroll + pauses tour damping, tweens
// the camera straight to the target stop, then resumes scroll damping.
function directToScene(sceneId) {
  if (transitioning) return;
  transitioning = true;
  store.setMode('INTRO_TRANSITION');
  rig.setEnabled(false);
  rig.setParallax(0);

  const heroOut = hero ? hero.playOut() : Promise.resolve();
  heroOut.then(() => {
    const target = tour ? tour.directToScene(sceneId) : null;
    if (!target) {
      transitioning = false;
      return;
    }
    const from = rig.getPose();
    const fromPos = new THREE.Vector3(...from.pos);
    const fromTarget = new THREE.Vector3(...from.target);
    const toPos = target.position;
    const toTarget = target.target;
    const offTo = isDesktop() ? target.viewOffsetX : 0;
    const proxy = { t: 0, x: rig.getViewOffset().x };

    gsap.to(proxy, {
      t: 1,
      x: offTo,
      duration: reducedMotion ? 0.001 : 1.1,
      ease: 'power3.inOut',
      onUpdate: () => {
        const u = proxy.t;
        camera.position.lerpVectors(fromPos, toPos, u);
        rig.controls.target.lerpVectors(fromTarget, toTarget, u);
        camera.zoom = from.zoom + (target.zoom - from.zoom) * u;
        rig.setViewOffsetNow(proxy.x, 0);
        camera.lookAt(rig.controls.target);
        camera.updateProjectionMatrix();
      },
      onComplete: () => {
        // Snap all damped state (camera pose + rig view-offset + blur) to the
        // exact target so the first scroll-damped frame has zero residual delta.
        tour?.snapTo({ position: toPos, target: toTarget, zoom: target.zoom, viewOffsetX: offTo });
        tour?.resume();
        // Laptop: camera is now locked on the stop → fade the OS overlay in.
        if (sceneId === 'laptop') tour?.revealContact();
        store.setMode('SCROLL_TOUR');
        transitioning = false;
      },
    });
  });
}

// Home [⌂] → reset to HERO_LOCKED (scroll locked, camera & offset back).
function resetToHero() {
  if (transitioning) return;
  transitioning = true;
  if (state.focus) {
    state.focus = null;
    emit('focus:exit');
  }
  store.setMode('HERO_LOCKED');
  store.setScene('hero');
  tour?.deactivate();
  stopScroll();
  scrollToTop();
  rig.setEnabled(false);
  rig.setViewOffset(isDesktop() ? HERO_VIEW_OFFSET : 0, 0);

  tweenPose(rig.homePose(), reducedMotion ? 0.001 : 0.85, 'expo.inOut', () => {
    applyHeroView();
    hero?.playIn();
    transitioning = false;
  });
}

// Center the focused object (drop hero view offset while a panel is open).
on('focus:enter', ({ name } = {}) => {
  rig.setParallax(0);
  rig.setViewOffset(0, 0);
  // Opening the Java Map from Hero: hide the editorial text so it doesn't sit on
  // top of the map frame.
  if (name === NAMES.wallMap && store.get().mode === 'HERO_LOCKED') {
    hero?.hideHero();
  }
});
on('focus:exit', () => {
  if (store.get().mode === 'HERO_LOCKED') {
    applyHeroView();
    // Returning from the map (× / ← Kembali / Esc): restore the full Hero cleanly.
    hero?.showHero();
  }
});

// Object click during the tour → smooth-scroll to that scene (never break tour).
on('scene:jump', ({ scene }) => {
  if (store.get().mode === 'FREE_EXPLORE') return;
  if (store.get().mode === 'SCROLL_TOUR' && tour) {
    tour.jumpToScene(scene);
    return;
  }
  if (transitioning) return;
  if (scene === 'character') introTo('character');
  else directToScene(scene);
});

// Esc returns to the hero (unless a modal or object-focus is active).
window.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape' || state.modalOpen) return;
  if (state.focus) return; // let the focus controller close the object panel
  const m = store.get().mode;
  if (m === 'SCROLL_TOUR' || m === 'FREE_EXPLORE') resetToHero();
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  initTopbar({ onHome: resetToHero });
  hero = initHero({
    onStart: () => introTo('character'),
    onSkip: () => directToScene('laptop'),
  });

  store.setMode('HERO_LOCKED');
  store.setScene('hero');
  stopScroll();
  scrollToTop();

  rig.setEnabled(false);
  rig.setPose(rig.homePose());
  applyHeroView();
  camera.updateProjectionMatrix();

  try {
    tour = initTour({ scene, camera, rig, onHome: resetToHero });
  } catch (err) {
    // Never let a tour-init failure block the hero / dismiss the loader.
    console.error('[tour] init failed:', err);
  }

  // Bottom navigation dock + step-locked scroll/swipe navigation.
  initSceneNav({ onHome: resetToHero });

  document.getElementById('loading')?.classList.add('is-done');
  hero.playIn();
}

window.addEventListener('resize', () => {
  onResize(renderer, camera);
  if (store.get().mode === 'HERO_LOCKED') applyHeroView();
});

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(0.05, clock.getDelta());
  env.update(clock.elapsedTime, dt);
  tour?.step(dt);
  rig.update(dt);
  renderer.render(scene, camera);
});

boot();
