import { PALETTE } from '../data/layout.js';
import { box, rbox, cyl, sphere, canvasTex, hitbox, grp, placeOnAnchor } from './primitives.js';

export function buildPlant(variant = 'pot', s = 1) {
  const g = grp('plant');
  const leaves = [];
  const terra = PALETTE.terracotta || '#c96f4a';
  const soil = PALETTE.inkDark || '#3b2d28';

  let potRt, potRb, potH, count, baseY, spread, leafR;
  if (variant === 'tall') {
    potRt = .20; potRb = .16; potH = .35; count = 9; baseY = .42; spread = .55; leafR = .30;
  } else if (variant === 'sprout') {
    potRt = .09; potRb = .075; potH = .14; count = 3; baseY = .16; spread = .18; leafR = .20;
  } else {
    potRt = .13; potRb = .10; potH = .20; count = 6; baseY = .22; spread = .28; leafR = .26;
  }

  g.add(cyl(potRt, potRb, potH, terra, { y: potH / 2, outline: true }));
  g.add(cyl(potRt * .82, potRb * .86, .035, soil, { y: potH + .012, outline: false }));

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (variant === 'sprout' ? .35 : 0);
    const ring = variant === 'tall' ? (i % 3) / 2 : 0;
    const h = baseY + spread * ((i % 3) / 2) + ring * .18;
    const r = leafR * (variant === 'sprout' ? .9 : 1);
    const tilt = variant === 'tall' ? .34 : .42;

    const leaf = sphere(r, i % 2 ? PALETTE.leafDark || '#4f7a45' : PALETTE.leaf || '#6fa35b', {
      x: Math.cos(a) * (potRt * .55 + ring * .08),
      y: h,
      z: Math.sin(a) * (potRt * .55 + ring * .08),
      sx: .5, sy: 1.3, sz: .25,
      rx: Math.sin(a) * tilt,
      rz: -Math.cos(a) * tilt,
      outline: true
    });

    leaves.push(leaf);
    g.add(leaf);
  }

  g.scale.setScalar(s);
  g.userData.update = (t) => {
    for (const leaf of leaves) leaf.rotation.z += Math.sin(t * .8) * .0008;
  };
  return g;
}
