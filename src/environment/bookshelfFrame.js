import * as THREE from 'three';
import { rbox, hitbox, grp } from './primitives.js';
import { buildPlant } from './plant.js';
import { PALETTE, SHELF, rowY } from '../data/layout.js';

export function buildBookshelfFrame() {
  const g = grp('interactive_bookshelf');

  const sideX = (SHELF.w - 0.08) / 2;
  const boardW = SHELF.w - 0.16;

  g.add(rbox(0.08, SHELF.topY, SHELF.d, PALETTE.wood, { x: -sideX, y: SHELF.topY / 2 }));
  g.add(rbox(0.08, SHELF.topY, SHELF.d, PALETTE.wood, { x: sideX, y: SHELF.topY / 2 }));

  for (let k = 0; k <= 6; k++) {
    g.add(rbox(boardW, SHELF.board, SHELF.d, PALETTE.wood, { y: SHELF.baseY + k * SHELF.pitch - 0.03 }));
  }

  g.add(rbox(SHELF.w, SHELF.topY, 0.04, PALETTE.woodDark, { x: 0, y: SHELF.topY / 2, z: -0.43 }));
  g.add(rbox(boardW, 0.04, 0.8, PALETTE.woodDark, { x: 0, y: 0.02, z: 0.02 }));

  for (let i = 0; i < SHELF.rows; i++) {
    const slot = grp(`row_slot_${i}`);
    slot.position.y = rowY(i);
    g.add(slot);
  }

  const plant = buildPlant('pot');
  plant.position.set(0.8, SHELF.topY, 0);
  g.add(plant);

  g.add(hitbox(SHELF.w, SHELF.topY, SHELF.d, { y: SHELF.topY / 2 }));

  return g;
}
