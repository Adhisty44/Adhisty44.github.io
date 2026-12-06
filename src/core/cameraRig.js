import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CAMERA } from '../data/focus.js';
import { homeZoom } from './sceneSetup.js';

export function createCameraRig(camera, dom) {
  const controls = new OrbitControls(camera, dom);
  controls.enableRotate = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.1;
  controls.screenSpacePanning = true;
  controls.minZoom = CAMERA.zoomMin;
  controls.maxZoom = CAMERA.zoomMax;
  controls.mouseButtons.LEFT = THREE.MOUSE.PAN;
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN };

  const min = new THREE.Vector3(...CAMERA.panMin);
  const max = new THREE.Vector3(...CAMERA.panMax);
  const prev = new THREE.Vector3();
  let clamping = false;

  controls.addEventListener('change', () => {
    if (clamping) return;
    clamping = true;
    prev.copy(controls.target);
    controls.target.clamp(min, max);
    camera.position.add(controls.target.clone().sub(prev));
    clamping = false;
  });

  // ---- View offset (men geser ruangan tanpa memindah objek) + parallax ----
  // Nilai viewOffset mengikuti semantik WEB.md: negatif → ruangan geser ke kanan.
  let viewX = 0;
  let viewY = 0;
  let targetViewX = 0;
  let targetViewY = 0;
  let parX = 0;
  let parY = 0;
  let parTargetX = 0;
  let parTargetY = 0;
  let parallaxAmount = 0;
  let hasOffset = false;

  function clearViewOffset() {
    if (camera.view) camera.clearViewOffset();
    hasOffset = false;
  }

  function applyViewOffset() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const fx = viewX + parX;
    const fy = viewY + parY;
    if (Math.abs(fx) < 1e-5 && Math.abs(fy) < 1e-5) {
      if (hasOffset) clearViewOffset();
      return;
    }
    camera.setViewOffset(w, h, w * fx, h * fy, w, h);
    hasOffset = true;
  }

  function setViewOffset(x, y = 0) {
    targetViewX = x;
    targetViewY = y;
  }

  function setViewOffsetNow(x, y = 0) {
    viewX = x;
    viewY = y;
    targetViewX = x;
    targetViewY = y;
    applyViewOffset();
  }

  function getViewOffset() {
    return { x: viewX, y: viewY };
  }

  function setParallax(amount) {
    parallaxAmount = Math.max(0, amount);
    if (parallaxAmount === 0) {
      parX = 0;
      parY = 0;
      parTargetX = 0;
      parTargetY = 0;
    }
  }

  window.addEventListener(
    'pointermove',
    (ev) => {
      if (parallaxAmount === 0) return;
      const nx = (ev.clientX / window.innerWidth) * 2 - 1;
      const ny = (ev.clientY / window.innerHeight) * 2 - 1;
      parTargetX = nx * parallaxAmount;
      parTargetY = ny * parallaxAmount;
    },
    { passive: true }
  );

  function homePose() {
    const t = CAMERA.home.target;
    const offset = new THREE.Vector3(...CAMERA.home.dir).normalize().multiplyScalar(CAMERA.dist);
    return {
      target: [...t],
      pos: [t[0] + offset.x, t[1] + offset.y, t[2] + offset.z],
      zoom: homeZoom(window.innerWidth / window.innerHeight),
    };
  }

  function getPose() {
    return {
      target: controls.target.toArray(),
      pos: camera.position.toArray(),
      zoom: camera.zoom,
    };
  }

  function setPose(p) {
    controls.target.set(...p.target);
    camera.position.set(...p.pos);
    camera.zoom = p.zoom;
    camera.updateProjectionMatrix();
    controls.update();
  }

  function setEnabled(b) {
    controls.enabled = b;
    controls.enableDamping = b;
    controls.maxZoom = b ? CAMERA.zoomMax : 30;
  }

  function update(dt = 0.016) {
    if (controls.enabled) controls.update();

    // Damp base view offset toward target (smooth interpolation antar-scene)
    const tk = Math.min(1, dt * 9);
    viewX += (targetViewX - viewX) * tk;
    viewY += (targetViewY - viewY) * tk;
    if (Math.abs(targetViewX - viewX) < 1e-4) viewX = targetViewX;
    if (Math.abs(targetViewY - viewY) < 1e-4) viewY = targetViewY;

    // Damp parallax
    const pk = Math.min(1, dt * 6);
    parX += (parTargetX - parX) * pk;
    parY += (parTargetY - parY) * pk;

    const needApply =
      parallaxAmount > 0 ||
      Math.abs(viewX) > 1e-5 ||
      Math.abs(viewY) > 1e-5 ||
      Math.abs(parX) > 1e-5 ||
      Math.abs(parY) > 1e-5 ||
      hasOffset;
    if (needApply) applyViewOffset();
  }

  setPose(homePose());
  return {
    controls,
    getPose,
    setPose,
    homePose,
    setEnabled,
    update,
    setViewOffset,
    setViewOffsetNow,
    getViewOffset,
    clearViewOffset,
    setParallax,
  };
}
