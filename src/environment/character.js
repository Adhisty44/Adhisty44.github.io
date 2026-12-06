import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from './toon.js';
import { hitbox, grp, placeOnAnchor } from './primitives.js';
import { CHARACTER } from '../data/layout.js';
import { buildChibiHead } from './characterHead.js';

// Casual chibi boy: big smooth head, tidy side-swept hair, hoodie, jeans, sneakers.
// Root contract preserved: group 'interactive_character', soles at y = 0,
// total height ~1.95u, update(t) idle. The head lives in characterHead.js (shared
// with buildHead) so both always look identical.
export function buildCharacter(cfg = CHARACTER) {
  void cfg;
  const g = grp('interactive_character');

  const HOODIE = '#D96B38';
  const HOODIE_DARK = '#BE5629';
  const CREAM = '#F7EFE5';
  const SKIN = '#F3C6A5';
  const JEANS = '#34517D';
  const JEANS_CUFF = '#5578A8';
  const SHOE = '#F7F3EB';
  const SOLE = '#FBF7F0';
  const SOLE_ACCENT = '#E0A15C';

  function shade(geo, color, o = {}) {
    const m = new THREE.Mesh(geo, toonMat(color, o));
    m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
  const rbox = (w, h, d, color, o = {}) =>
    shade(new RoundedBoxGeometry(w, h, d, o.seg ?? 10, o.r ?? Math.min(w, h, d) * 0.28), color, o);
  const ball = (r, color, o = {}) => shade(new THREE.SphereGeometry(r, o.seg ?? 32, 24), color, o);
  const cap = (r, len, color, o = {}) => shade(new THREE.CapsuleGeometry(r, len, 12, 24), color, o);
  const cyl = (rt, rb, h, color, o = {}) =>
    shade(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 24), color, o);

  // ---- Sneakers planted on y = 0 ----
  for (const side of [-1, 1]) {
    g.add(rbox(0.27, 0.06, 0.37, SOLE, { x: side * 0.13, y: 0.03, z: 0.03, r: 0.03 }));
    g.add(rbox(0.25, 0.14, 0.35, SHOE, { x: side * 0.13, y: 0.13, z: 0.02, r: 0.07 }));
    g.add(rbox(0.22, 0.03, 0.08, SOLE_ACCENT, { x: side * 0.13, y: 0.075, z: 0.19, r: 0.014 }));
  }

  // ---- Short jeans legs with turned-up cuffs ----
  for (const side of [-1, 1]) {
    g.add(cap(0.11, 0.18, JEANS, { x: side * 0.13, y: 0.38 }));
    g.add(cyl(0.117, 0.117, 0.05, JEANS_CUFF, { x: side * 0.13, y: 0.235 }));
  }
  g.add(rbox(0.46, 0.24, 0.36, JEANS, { y: 0.70, r: 0.10 }));

  // ---- Compact hoodie torso ----
  const body = rbox(0.62, 0.54, 0.46, HOODIE, { y: 0.88, r: 0.20 });
  g.add(body);
  g.add(rbox(0.66, 0.12, 0.50, HOODIE, { y: 0.65, r: 0.05 })); // relaxed hem
  g.add(rbox(0.30, 0.16, 0.04, HOODIE_DARK, { y: 0.79, z: 0.235, r: 0.015 })); // pocket

  // Hood resting behind the neck
  const hood = ball(0.30, HOODIE, { y: 1.06, z: -0.30, sx: 1.05, sy: 0.65, sz: 0.55 });
  const hoodFold = ball(0.24, HOODIE, { y: 0.99, z: -0.34, sx: 1.15, sy: 0.5, sz: 0.55 });
  g.add(hood, hoodFold);
  g.add(ball(0.14, HOODIE_DARK, { y: 1.0, z: -0.40, sx: 1.25, sy: 0.42, sz: 0.4 }));

  // Cream drawstrings + aglets
  for (const x of [-0.06, 0.06]) {
    g.add(cyl(0.016, 0.016, 0.18, CREAM, { x, y: 0.95, z: 0.245, seg: 10 }));
    g.add(ball(0.022, CREAM, { x, y: 0.85, z: 0.245 }));
  }

  // ---- Arms ----
  function makeArm(side) {
    const pivot = grp('arm_' + (side < 0 ? 'left' : 'right'));
    pivot.position.set(side * 0.31, 1.08, 0);
    pivot.rotation.z = side * 0.16;
    pivot.rotation.x = -0.05;
    pivot.add(cap(0.10, 0.20, HOODIE, { y: -0.19 }));
    pivot.add(cyl(0.105, 0.105, 0.06, HOODIE_DARK, { y: -0.37 }));
    pivot.add(ball(0.085, SKIN, { y: -0.44 }));
    return pivot;
  }
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  g.add(leftArm, rightArm);

  // ---- Head (shared module): smooth rounded head, fitted hair, friendly face ----
  const headGrp = buildChibiHead();
  headGrp.position.set(0, 1.47, 0);
  g.add(headGrp);

  g.add(hitbox(0.9, 2.0, 0.9, { y: 1 }));
  placeOnAnchor(g, 'character');

  // Subtle breathing idle: children animate, the root never moves.
  const breathe = 1.7;
  g.userData.update = (t) => {
    const s = Math.sin(breathe * t);
    body.scale.y = 1 + 0.014 * s;
    body.scale.x = 1 + 0.008 * s;
    hood.position.y = 1.06 + 0.006 * s;
    hoodFold.position.y = 0.99 + 0.006 * s;
    headGrp.position.y = 1.47 + 0.012 * Math.sin(breathe * t - 0.4);
    headGrp.rotation.x = 0.02 * Math.sin(breathe * t - 0.3);
    headGrp.rotation.z = 0.02 * Math.sin(0.8 * t);
    leftArm.rotation.z = -0.16 + 0.035 * s;
    rightArm.rotation.z = 0.16 - 0.035 * s;
    headGrp.userData.update(t); // blink
  };

  return g;
}
