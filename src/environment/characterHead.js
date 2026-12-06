import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toonMat } from './toon.js';
import { grp } from './primitives.js';
import { CHARACTER } from '../data/layout.js';

// Head for the casual chibi boy. buildChibiHead is used by character.js (full body);
// buildHead is the standalone head. Both build the same head, so they always match.
// Origin = center of the head. Faces +z.

export const HEAD = { w: 0.84, h: 0.86, d: 0.78, r: 0.30 };

const R = HEAD.r;
const B = [HEAD.w / 2 - R, HEAD.h / 2 - R, HEAD.d / 2 - R]; // inner box half-extents

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// ---------- analytic rounded-box surface (matches RoundedBoxGeometry) ----------
function sdf(x, y, z) {
  const qx = Math.max(Math.abs(x) - B[0], 0);
  const qy = Math.max(Math.abs(y) - B[1], 0);
  const qz = Math.max(Math.abs(z) - B[2], 0);
  return Math.hypot(qx, qy, qz) - R;
}

// Surface point + outward normal along a ray from the head center.
function surfaceAlong(dx, dy, dz) {
  const len = Math.hypot(dx, dy, dz);
  dx /= len; dy /= len; dz /= len;
  let lo = 0, hi = 1.5;
  for (let i = 0; i < 28; i++) {
    const m = (lo + hi) / 2;
    if (sdf(dx * m, dy * m, dz * m) > 0) hi = m; else lo = m;
  }
  const s = (lo + hi) / 2;
  const p = [dx * s, dy * s, dz * s];
  const q = p.map((v, i) => Math.max(Math.abs(v) - B[i], 0) * Math.sign(v));
  const nl = Math.hypot(q[0], q[1], q[2]) || 1;
  return { p, n: [q[0] / nl, q[1] / nl, q[2] / nl] };
}

// z of the front face at (x, y): lets features sit exactly on the curved face.
export function frontZ(x, y) {
  const dx = Math.max(Math.abs(x) - B[0], 0);
  const dy = Math.max(Math.abs(y) - B[1], 0);
  return B[2] + Math.sqrt(Math.max(R * R - dx * dx - dy * dy, 0));
}

// ---------- hair: a smooth shell that hugs the skull ----------
// Hairline height (surface y) around the head. angle 0 = straight ahead,
// PI/2 = side (ear), PI = back. Cosine-interpolated so it is perfectly smooth.
const HAIRLINE = [
  [0.00, 0.27], [0.55, 0.265], [0.95, 0.20], [1.25, 0.115],
  [1.75, 0.11], [2.05, 0.07], [2.40, -0.04], [2.75, -0.16], [Math.PI, -0.20],
];

function hairlineY(phi) {
  const a = Math.abs(Math.atan2(Math.sin(phi), Math.cos(phi)));
  for (let i = 0; i < HAIRLINE.length - 1; i++) {
    const [a0, y0] = HAIRLINE[i];
    const [a1, y1] = HAIRLINE[i + 1];
    if (a <= a1) {
      const t = (a - a0) / (a1 - a0);
      return y0 + (y1 - y0) * (1 - Math.cos(Math.PI * t)) / 2;
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

// Soft pointed fringe locks, a bit longer toward +x (side-swept).
function fringe(phi) {
  const a = Math.atan2(Math.sin(phi), Math.cos(phi));
  const active = 1 - smooth(0.95, 1.25, Math.abs(a));
  const e = 0.03;
  const raw = Math.sqrt(Math.sin(6.5 * a + 0.4) ** 2 + e);
  const norm = (raw - Math.sqrt(e)) / (Math.sqrt(1 + e) - Math.sqrt(e));
  const amp = 0.05 + 0.045 * smooth(-0.9, 0.9, a);
  return active * amp * (1 - norm);
}

export function buildHairGeometry() {
  const N = 96; // around
  const M = 34; // crown -> hairline
  const pos = [], nor = [], idx = [];

  for (let i = 0; i <= N; i++) {
    const phi = (i / N) * Math.PI * 2;
    const sP = Math.sin(phi), cP = Math.cos(phi);
    const yLine = hairlineY(phi) - fringe(phi);

    // polar angle (from +y) where the skull surface reaches the hairline height
    let lo = 0, hi = Math.PI * 0.95;
    for (let k = 0; k < 30; k++) {
      const mid = (lo + hi) / 2;
      const y = surfaceAlong(Math.sin(mid) * sP, Math.cos(mid), Math.sin(mid) * cP).p[1];
      if (y > yLine) lo = mid; else hi = mid;
    }
    const thH = (lo + hi) / 2;

    for (let j = 0; j <= M; j++) {
      const v = j / M;
      const th = thH * v;
      const { p, n } = surfaceAlong(Math.sin(th) * sP, Math.cos(th), Math.sin(th) * cP);
      // fluffy volume on the crown/front, thin rim at the hairline (never below
      // 0.02 so it can't z-fight / cause shadow acne against the skin)
      const body = 0.032 + 0.04 * Math.pow(1 - v, 1.3) * (0.55 + 0.45 * Math.max(cP, 0));
      const t = 0.02 + (body - 0.02) * smooth(1.0, 0.78, v);
      pos.push(p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t);
      nor.push(n[0], n[1], n[2]);
    }
  }

  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = (i + 1) * (M + 1) + j;
      const c = a + 1;
      const d = b + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setIndex(idx);
  return geo;
}

// ---------- the head ----------
const DEFAULTS = {
  skin: '#F3C6A5',
  skinShade: '#E3AE8C',
  blush: '#E88D72',
  hair: '#2B1B14',
  brow: '#3A2620',
  eye: '#241812',
  iris: '#5A3826',
  mouth: '#B5605A',
};

export function buildChibiHead(colors = {}) {
  const C = { ...DEFAULTS };
  for (const k in colors) if (colors[k]) C[k] = colors[k];

  const head = grp('head');

  function mesh(geo, color, o = {}) {
    const m = new THREE.Mesh(geo, toonMat(color, o));
    m.position.set(o.x ?? 0, o.y ?? 0, o.z ?? 0);
    m.rotation.set(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0);
    m.scale.set(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = o.receive ?? true;
    return m;
  }
  const ball = (r, color, o = {}) => mesh(new THREE.SphereGeometry(r, 32, 24), color, o);

  // Skull: RoundedBoxGeometry ships smooth analytic normals, don't recompute.
  head.add(mesh(new RoundedBoxGeometry(HEAD.w, HEAD.h, HEAD.d, 18, HEAD.r), C.skin));

  // Ears
  for (const s of [-1, 1]) {
    head.add(ball(0.085, C.skin, { x: s * 0.42, y: -0.02, sy: 1.05, sz: 0.8 }));
    head.add(ball(0.035, C.skinShade, { x: s * 0.445, y: -0.02, z: 0.02, sz: 0.5 }));
  }

  // Eyes: big glossy dark ovals, warm lower glow, two catchlights.
  const eyes = grp('eyes');
  const EY = -0.02;
  for (const s of [-1, 1]) {
    const x = s * 0.17;
    const z = frontZ(x, EY) - 0.052 + 0.008;
    eyes.add(ball(0.095, C.eye, { x, y: EY, z, sy: 1.18, sz: 0.55 }));
    eyes.add(ball(0.062, C.iris, { x, y: EY - 0.03, z: z + 0.03, sy: 0.8, sz: 0.45 }));
    eyes.add(ball(0.03, '#FFFFFF', { x: x + 0.03, y: EY + 0.05, z: z + 0.045, sz: 0.5 }));
    eyes.add(ball(0.014, '#FFFFFF', { x: x - 0.025, y: EY - 0.04, z: z + 0.048, sz: 0.5 }));
  }
  head.add(eyes);

  // Soft, gently arched brows (symmetric arcs, so never look angry).
  const BROW_Y = 0.135, BROW_R = 0.17, BROW_ARC = 0.7;
  for (const s of [-1, 1]) {
    const x = s * 0.17;
    const g = new THREE.TorusGeometry(BROW_R, 0.011, 8, 24, BROW_ARC);
    head.add(mesh(g, C.brow, {
      x, y: BROW_Y - BROW_R, z: frontZ(x, BROW_Y) - 0.004,
      rz: Math.PI / 2 - BROW_ARC / 2, ry: s * 0.17, sz: 0.8, receive: false,
    }));
  }

  // Rosy cheeks + tiny nose
  for (const s of [-1, 1]) {
    const x = s * 0.27;
    head.add(ball(0.085, C.blush, { x, y: -0.13, z: frontZ(x, -0.13) - 0.03 + 0.006, sy: 0.85, sz: 0.35, ry: s * 0.4 }));
  }
  head.add(ball(0.02, C.skinShade, { y: -0.08, z: frontZ(0, -0.08) - 0.014 + 0.006, sz: 0.7 }));

  // Small friendly smile
  const MY = -0.115, MR = 0.05, MARC = 2.0;
  const mz = frontZ(0, MY - 0.04) - 0.003;
  head.add(mesh(new THREE.TorusGeometry(MR, 0.009, 8, 20, MARC), C.mouth, {
    y: MY, z: mz, rz: -Math.PI / 2 - MARC / 2, receive: false,
  }));
  for (const s of [-1, 1]) {
    head.add(ball(0.0095, C.mouth, {
      x: s * MR * Math.sin(MARC / 2), y: MY - MR * Math.cos(MARC / 2), z: mz, receive: false,
    }));
  }

  // Hair: smooth shell hugging the skull. Doesn't receive shadows, which
  // removes the dotted shadow-acne along the hairline.
  head.add(mesh(buildHairGeometry(), C.hair, { receive: false }));

  head.userData.eyes = eyes;
  head.userData.update = (t) => {
    eyes.scale.y = t % 4.5 < 0.11 ? 0.1 : 1; // blink
  };
  return head;
}

// Standalone head (avatar / close-ups). Origin = center of the head, faces +z.
export function buildHead(cfg = CHARACTER) {
  const head = buildChibiHead({ skin: cfg?.skin, hair: cfg?.hair });
  head.name = 'head';
  return head; // head.userData.update(t) handles blinking
}
