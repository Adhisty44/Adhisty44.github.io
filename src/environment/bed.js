import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { box, rbox, grp } from './primitives.js';

export function buildBed() {
  const g = grp('bed');

  for (const x of [-1.45, 1.45]) {
    for (const z of [-0.9, 0.9]) {
      g.add(box(0.12, 0.2, 0.12, PALETTE.woodDark, { x, y: 0.1, z, cast: true, receive: true }));
    }
  }

  // Rangka papan (alas kasur) — dipendekkan 0.02 tiap ujung agar permukaan
  // depannya tidak lagi co-planar dengan papan ujung kaki (footboard).
  g.add(rbox(3.16, 0.3, 2.0, PALETTE.woodLight, { y: 0.35, r: 0.06, cast: true, receive: true }));
  // Sprei/kasur putih (permukaan atas = y 0.745)
  g.add(rbox(3.1, 0.25, 1.9, PALETTE.fabricCream, { y: 0.62, r: 0.08, cast: true, receive: true }));
  // Lapisan sprei tipis: offset +0.017 di atas kasur agar tak z-fight
  g.add(rbox(3.05, 0.025, 1.86, PALETTE.white, { y: 0.762, r: 0.02, cast: true, receive: true }));
  // Selimut oranye: ujung kaki dimundurkan agar ada celah bersih dari footboard
  g.add(rbox(2.03, 0.16, 1.96, PALETTE.fabricOrange, { x: 0.465, y: 0.79, r: 0.05, cast: true, receive: true }));
  // Selimut krem ujung kaki: offset +0.025
  g.add(rbox(0.3, 0.16, 1.98, PALETTE.fabricCream, { x: -0.55, y: 0.815, r: 0.04, cast: true, receive: true }));
  // Lipatan selimut oranye menggantung di sisi +z (ujung kaki ikut dimundurkan)
  g.add(rbox(2.03, 0.42, 0.06, PALETTE.fabricOrange, { x: 0.465, y: 0.6, z: 0.98, r: 0.02, cast: true, receive: true }));

  // Bantal (offset kecil di atas sprei)
  g.add(rbox(0.6, 0.2, 0.85, PALETTE.fabricCream, { x: -1.2, y: 0.86, z: -0.5, rz: 0.05, r: 0.08, cast: true, receive: true }));
  g.add(rbox(0.6, 0.2, 0.85, PALETTE.white, { x: -1.2, y: 0.86, z: 0.5, rz: -0.05, r: 0.08, cast: true, receive: true }));

  // Rangka papan ujung & samping (offset agar tidak berimpit dengan kasur)
  g.add(rbox(0.12, 1.5, 2.0, PALETTE.woodDark, { x: -1.54, y: 0.75, r: 0.04, cast: true, receive: true }));
  // Footboard: outer dark-wood frame (papan ujung kaki)
  g.add(rbox(0.1, 0.5, 2.0, PALETTE.woodDark, { x: 1.55, y: 0.45, r: 0.03, cast: true, receive: true }));
  // Inner lighter-wood insert panel — di-offset +0.018 ke luar sepanjang sumbu
  // panjang (X) agar tidak co-planar dengan outer frame. Panel tipis dekoratif
  // → tanpa castShadow/receiveShadow untuk mencegah shadow acne.
  g.add(rbox(0.04, 0.32, 1.62, PALETTE.woodLight, { x: 1.598, y: 0.5, r: 0.02, cast: false, receive: false }));

  return g;
}
