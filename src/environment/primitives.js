import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ANCHORS } from '../data/layout.js';
import { toonMat, addOutline } from './toon.js';

function finish(mesh, o = {}) {
  mesh.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  mesh.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
  mesh.castShadow = o.cast ?? true;
  mesh.receiveShadow = o.receive ?? true;
  if (o.outline !== false) addOutline(mesh, o.t);
  return mesh;
}

export function box(w, h, d, color, o = {}) {
  return finish(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), toonMat(color, o)), o);
}

export function rbox(w, h, d, color, o = {}) {
  const r = o.r ?? Math.min(w, h, d) * 0.25;
  return finish(new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, r), toonMat(color, o)), o);
}

export function cyl(rt, rb, h, color, o = {}) {
  return finish(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 28), toonMat(color, o)), o);
}

export function sphere(r, color, o = {}) {
  return finish(new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), toonMat(color, o)), o);
}

export function canvasTex(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function hitbox(w, h, d, o = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  mesh.name = 'hitbox';
  mesh.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
  mesh.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
  return mesh;
}

export function grp(name, ...children) {
  const g = new THREE.Group();
  if (name) g.name = name;
  if (children.length) g.add(...children);
  return g;
}

export function placeOnAnchor(group, key) {
  const a = ANCHORS[key];
  group.position.set(...a.pos);
  group.rotation.y = a.rotY;
  return group;
}
