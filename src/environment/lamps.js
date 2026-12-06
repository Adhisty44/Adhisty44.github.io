import * as THREE from 'three';
import gsap from 'gsap';
import { PALETTE } from '../data/layout.js';
import { box, rbox, cyl, sphere, grp } from './primitives.js';
import { toonMat } from './toon.js';

export function buildFloorLamp() {
  const g = grp('floor_lamp');

  const base = cyl(0.22, 0.22, 0.05, PALETTE.ink, { x: 0, y: 0.025 });
  const pole = cyl(0.025, 0.025, 1.7, PALETTE.woodDark, { x: 0, y: 0.9 });

  const shadeMat = toonMat(PALETTE.fabricCream, { emissive: PALETTE.glowWarm, emissiveIntensity: 0.35 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.45, 24), shadeMat);
  shade.position.set(0, 1.85, 0);

  const bulbMat = toonMat(PALETTE.glowWarm, { emissive: PALETTE.glowWarm, emissiveIntensity: 0.35 });
  const bulb = sphere(0.08, PALETTE.glowWarm, { x: 0, y: 1.72 });
  bulb.material = bulbMat;

  g.add(base, pole, shade, bulb);

  g.userData.setMode = (mode) => {
    const target = mode === 'night' ? 1.2 : 0.35;
    gsap.to([shadeMat, bulbMat], { emissiveIntensity: target, duration: 0.6, ease: 'power2.out' });
  };

  return g;
}

export function buildNightstand() {
  const g = grp('nightstand');

  const body = rbox(0.8, 0.6, 0.6, PALETTE.woodLight, { x: 0, y: 0.3 });
  const drawer = rbox(0.7, 0.2, 0.02, PALETTE.woodDark, { x: 0, y: 0.35, z: 0.31 });
  const knob = sphere(0.035, PALETTE.ink, { x: 0, y: 0.35, z: 0.34 });

  const lampBase = cyl(0.1, 0.1, 0.04, PALETTE.ink, { x: -0.18, y: 0.62 });
  const stem = cyl(0.015, 0.015, 0.22, PALETTE.woodDark, { x: -0.18, y: 0.75 });

  const shadeMat = toonMat(PALETTE.fabricCream, { emissive: PALETTE.glowWarm, emissiveIntensity: 0.35 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.18, 20), shadeMat);
  shade.position.set(-0.18, 0.95, 0);

  const bookA = box(0.28, 0.08, 0.2, PALETTE.terracotta, { x: 0.22, y: 0.64 });
  const bookB = box(0.24, 0.07, 0.18, PALETTE.sage, { x: 0.23, y: 0.72, ry: 0.12 });

  g.add(body, drawer, knob, lampBase, stem, shade, bookA, bookB);

  g.userData.setMode = (mode) => {
    const target = mode === 'night' ? 1.2 : 0.35;
    gsap.to([shadeMat], { emissiveIntensity: target, duration: 0.6, ease: 'power2.out' });
  };

  return g;
}
