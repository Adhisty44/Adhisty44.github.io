import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';

export const OUTLINE_INK = new THREE.LineBasicMaterial({ color: PALETTE.ink });

export const OUTLINE_HOVER = new THREE.LineBasicMaterial({ color: PALETTE.terracotta });

let cachedGradient = null;

export function getGradient() {
  if (cachedGradient) return cachedGradient;
  const data = new Uint8Array([90, 170, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  cachedGradient = tex;
  return cachedGradient;
}

export function toonMat(color, o = {}) {
  return new THREE.MeshToonMaterial({
    color,
    gradientMap: getGradient(),
    emissive: o.emissive ?? 0,
    emissiveIntensity: o.emissiveIntensity ?? 0,
    map: o.map ?? null,
    transparent: !!o.transparent,
    opacity: o.opacity ?? 1,
  });
}

export function addOutline(mesh) {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 30);
  const outline = new THREE.LineSegments(edges, OUTLINE_INK);
  outline.scale.setScalar(1.001);
  outline.castShadow = false;
  outline.receiveShadow = false;
  outline.userData.isOutline = true;
  outline.raycast = () => {};
  mesh.add(outline);
  return mesh;
}

export function setOutlineHover(root, on) {
  root.traverse((obj) => {
    if (obj.userData?.isOutline) {
      obj.material = on ? OUTLINE_HOVER : OUTLINE_INK;
    }
  });
}
