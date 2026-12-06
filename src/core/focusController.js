import * as THREE from 'three';
import { CAMERA, FOCUS } from '../data/focus.js';
import { NAMES } from '../data/layout.js';
import { emit, on } from './events.js';
import { state } from './state.js';
import { store } from '../state/store';
import { fadeOutLaptopOverlay } from '../ui/laptopOverlay.js';

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function createFocusController({ camera, rig, scene }) {
  let savedPose = null;
  let rafId = 0;

  function cancelAnim() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function animateTo(pose, { duration = 0.9, onStep, onComplete } = {}) {
    cancelAnim();
    const cur = rig.getPose();
    const startPos = new THREE.Vector3(...cur.pos);
    const endPos = new THREE.Vector3(...pose.pos);
    const startTarget = new THREE.Vector3(...cur.target);
    const endTarget = new THREE.Vector3(...pose.target);
    const startZoom = cur.zoom;
    const endZoom = pose.zoom;
    const t0 = performance.now();
    const ms = duration * 1000;

    function frame(now) {
      const raw = Math.min(1, (now - t0) / ms);
      const u = easeInOutCubic(raw);

      camera.position.lerpVectors(startPos, endPos, u);
      rig.controls.target.lerpVectors(startTarget, endTarget, u);
      camera.zoom = startZoom + (endZoom - startZoom) * u;
      camera.lookAt(rig.controls.target);
      camera.updateProjectionMatrix();

      onStep?.(u);

      if (raw < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = 0;
        onComplete?.();
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function enter(name) {
    const cfg = FOCUS[name];
    if (!cfg) return;
    // The scroll tour owns the camera — never let object-focus zoom hijack it.
    if (store.get().mode === 'SCROLL_TOUR') return;
    if (!state.focus) savedPose = rig.getPose();
    rig.setEnabled(false);
    state.focus = name;
    emit('focus:enter', { name });

    let target;
    let pos;
    let zoom = cfg.zoom;

    const screen = name === NAMES.laptop
      ? scene?.getObjectByName(NAMES.laptop)?.getObjectByName('screen_surface')
      : null;

    if (screen) {
      screen.updateWorldMatrix(true, false);
      // Tutup layar (beserta bezel) = parent dari screen_surface ("lid")
      const lid = screen.parent?.name === 'lid' ? screen.parent : screen;
      const box = new THREE.Box3().setFromObject(lid);
      const size = new THREE.Vector3();
      box.getSize(size);
      target = new THREE.Vector3();
      box.getCenter(target);
      target.y += 0.03; // bezel atas tidak terpotong

      const quat = new THREE.Quaternion();
      screen.getWorldQuaternion(quat);
      const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(quat).normalize();

      const frustumHeight = camera.top - camera.bottom;
      const frustumWidth = camera.right - camera.left;
      // zoom dihitung dari tinggi dunia tutup layar agar ~82–85% tinggi viewport terisi
      const zoomH = (frustumHeight * 0.82) / Math.max(size.y, 0.1);
      const zoomW = (frustumWidth * 0.82) / Math.max(size.x, 0.1);
      zoom = Math.min(zoomH, zoomW);
      pos = target.clone().addScaledVector(dir, CAMERA.dist);
    } else {
      const dir = new THREE.Vector3(...cfg.dir).normalize();
      const forward = dir.clone().negate();
      const right = new THREE.Vector3(-forward.z, 0, forward.x);
      if (right.lengthSq() > 1e-6) right.normalize();

      const viewW = (camera.right - camera.left) / cfg.zoom;
      target = new THREE.Vector3(...cfg.target).addScaledVector(right, cfg.shiftX * viewW);
      pos = target.clone().addScaledVector(dir, CAMERA.dist);
    }

    animateTo(
      { target: target.toArray(), pos: pos.toArray(), zoom },
      {
        duration: 0.85,
        onStep: (u) => emit('focus:progress', { name, progress: u }),
        onComplete: () => {
          if (state.focus === name) emit('focus:ready', { name });
        },
      }
    );
  }

  function runExitAnim() {
    const targetPose = savedPose || rig.homePose();
    emit('focus:exit');
    animateTo(targetPose, {
      duration: 0.85,
      onComplete: () => {
        rig.setPose(targetPose);
        rig.setEnabled(true);
        state.focus = null;
        savedPose = null;
      },
    });
  }

  function exit() {
    if (!state.focus) return;
    if (state.focus === NAMES.laptop) {
      fadeOutLaptopOverlay(runExitAnim);
    } else {
      runExitAnim();
    }
  }

  window.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !state.modalOpen && state.focus) exit();
  });

  on('view:reset', () => {
    if (state.focus) exit();
    else {
      rig.setEnabled(false);
      animateTo(rig.homePose(), { duration: 0.85, onComplete: () => rig.setEnabled(true) });
    }
  });

  return {
    enter,
    exit,
    current: () => state.focus,
  };
}
