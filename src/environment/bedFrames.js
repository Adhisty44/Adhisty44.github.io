import { PALETTE } from '../data/layout.js';
import { rbox, grp } from './primitives.js';
import { buildFrame } from './frame.js';

const TAPES = [PALETTE.ochre, PALETTE.teal, PALETTE.brick];

export function buildBedFrames() {
  const root = grp('interactive_bed_frames');

  const specs = [
    { w: 0.72, h: 0.92, x: -0.62, y: -0.18 },
    { w: 0.84, h: 0.62, x: 0.28, y: 0.36 },
    { w: 0.62, h: 0.66, x: 0.22, y: -0.36 },
    { w: 0.56, h: 0.56, x: -0.56, y: 0.62 },
    { w: 0.60, h: 0.56, x: 1.04, y: -0.04 },
  ];

  const border = 0.03;
  const depth = 0.04;

  specs.forEach((s, i) => {
    const frame = buildFrame(s.w, s.h, { border, matte: 0.02, depth });
    frame.name = `frame_${i}`;
    frame.userData.frameIndex = i;
    frame.position.set(s.x, s.y, 0);
    frame.rotation.z = ((i % 2 === 0 ? 1 : -1) * 0.025);

    const innerW = s.w - border * 2 - 0.03;
    const innerH = s.h - border * 2 - 0.03;
    const art = rbox(innerW, innerH, 0.015, PALETTE.cream, {
      x: 0, y: 0, z: 0.032, r: 0.01, outline: false,
    });
    art.name = `frame_${i}_art`;
    frame.add(art);

    const tapeW = Math.min(0.12, s.w * 0.3);
    const corners = [
      { x: -s.w / 2 + 0.05, y: s.h / 2 - 0.015 },
      { x: s.w / 2 - 0.05, y: s.h / 2 - 0.015 },
      { x: -s.w / 2 + 0.05, y: -s.h / 2 + 0.015 },
    ];

    corners.forEach((c, j) => {
      const tape = rbox(tapeW, 0.035, 0.01, TAPES[j % TAPES.length], {
        x: c.x, y: c.y, z: depth + 0.006, rz: (j - 1) * 0.35, outline: false,
      });
      frame.add(tape);
    });

    root.add(frame);
  });

  root.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return root;
}
