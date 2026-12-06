import * as THREE from 'three';
import { PALETTE, ANCHORS, SHELF, FRAMES, CHARACTER, NAMES, rowY } from '../data/layout.js';
import { box, rbox, cyl, sphere, canvasTex, hitbox, grp, placeOnAnchor } from './primitives.js';
import { buildPlant } from './plant.js';

export function buildDesk() {
  const g = grp('desk');

  g.add(rbox(2.4, 0.08, 1.2, PALETTE.wood, { x: 0, y: 1.16, z: 0, r: 0.04 }));
  g.add(rbox(0.7, 1.1, 1.1, PALETTE.woodDark, { x: -0.85, y: 0.55, z: 0, r: 0.05 }));

  [0.2, 0.55, 0.9].forEach(y => {
    g.add(rbox(0.6, 0.28, 0.03, PALETTE.woodLight, { x: -0.85, y, z: 0.57, r: 0.02 }));
    g.add(sphere(0.03, PALETTE.gold, { x: -0.85, y, z: 0.605 }));
  });

  [-0.52, 0.52].forEach(z => {
    g.add(box(0.08, 1.12, 0.08, PALETTE.woodDark, { x: 1.15, y: 0.56, z }));
  });
  g.add(box(0.05, 0.05, 1.04, PALETTE.woodDark, { x: 1.15, y: 0.3, z: 0 }));

  g.add(rbox(1.3, 0.5, 0.03, PALETTE.woodLight, { x: 0.35, y: 0.85, z: -0.55, r: 0.02 }));

  const bookColors = [PALETTE.brick, PALETTE.denim, PALETTE.ochre];
  bookColors.forEach((color, i) => {
    g.add(rbox(0.4, 0.07, 0.3, color, { x: -0.85, y: 1.235 + i * 0.075, z: 0.2, ry: ((i * 37 % 11) - 5) / 50, r: 0.02 }));
  });

  g.add(cyl(0.1, 0.1, 0.03, PALETTE.woodDark, { x: -0.95, y: 1.215, z: -0.4 }));
  g.add(cyl(0.015, 0.015, 0.5, PALETTE.gold, { x: -1.02, y: 1.45, z: -0.4, rz: 0.3 }));
  g.add(cyl(0.02, 0.12, 0.14, PALETTE.glowWarm, { x: -1.11, y: 1.69, z: -0.4, emissive: true, emissiveIntensity: 0.3 }));

  g.add(cyl(0.07, 0.06, 0.13, PALETTE.terracotta, { x: 0.95, y: 1.265, z: 0.2 }));
  g.add(rbox(0.08, 0.03, 0.12, PALETTE.silver, { x: 0.7, y: 1.215, z: 0.15, r: 0.02 }));

  const plant = buildPlant('sprout', 0.8);
  plant.position.set(1.0, 1.2, -0.4);
  g.add(plant);

  return g;
}
