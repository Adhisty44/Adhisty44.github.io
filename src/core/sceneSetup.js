import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { CAMERA } from '../data/focus.js';

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const isMobile = window.matchMedia('(max-width: 1023px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export function setBackground(scene, mode) {
  scene.background = new THREE.Color(mode === 'night' ? '#1B1830' : PALETTE.cream);
}

export function createScene() {
  const scene = new THREE.Scene();
  setBackground(scene, 'day');
  return scene;
}

export function updateFrustum(camera) {
  const aspect = window.innerWidth / window.innerHeight;
  const halfH = CAMERA.frustum / 2;
  const halfW = halfH * aspect;
  camera.left = -halfW;
  camera.right = halfW;
  camera.top = halfH;
  camera.bottom = -halfH;
  camera.updateProjectionMatrix();
}

export function createCamera() {
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, CAMERA.near, CAMERA.far);
  updateFrustum(camera);
  return camera;
}

export function onResize(renderer, camera) {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateFrustum(camera);
}

export function homeZoom(aspect) {
  return Math.min(1, aspect / 1.15);
}
