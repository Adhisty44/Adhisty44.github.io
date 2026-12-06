import { PALETTE } from '../data/layout.js';
import { box, rbox, cyl, sphere, grp } from './primitives.js';

export function buildChair() {
  const g = grp('chair');

  for (let k = 0; k < 5; k++) {
    const a = (k * Math.PI * 2) / 5;
    const r = 0.25;
    const x = Math.cos(a) * r;
    const z = -Math.sin(a) * r;

    g.add(box(0.5, 0.05, 0.07, PALETTE.ink, {
      x, y: 0.1, z, ry: a, t: true
    }));

    const wx = Math.cos(a) * 0.54;
    const wz = -Math.sin(a) * 0.54;
    g.add(sphere(0.04, PALETTE.ink, { x: wx, y: 0.04, z: wz }));
  }

  g.add(cyl(0.04, 0.04, 0.4, PALETTE.ink, { x: 0, y: 0.3, z: 0, t: true }));
  g.add(rbox(0.7, 0.12, 0.68, PALETTE.brick, { x: 0, y: 0.65, z: 0, r: 0.06, t: true }));
  g.add(rbox(0.66, 0.75, 0.1, PALETTE.brick, { x: 0, y: 1.1, z: -0.3, rx: -0.1, r: 0.08, t: true }));
  g.add(rbox(0.06, 0.05, 0.4, PALETTE.ink, { x: -0.38, y: 0.9, z: 0, r: 0.02, t: true }));
  g.add(rbox(0.06, 0.05, 0.4, PALETTE.ink, { x: 0.38, y: 0.9, z: 0, r: 0.02, t: true }));

  let baseRotY = null;
  g.userData.update = (t) => {
    if (baseRotY === null) baseRotY = g.rotation.y;
    g.rotation.y = baseRotY + Math.sin(t * 0.5) * 0.04;
  };

  return g;
}
