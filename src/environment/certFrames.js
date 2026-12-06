import { PALETTE } from '../data/layout.js';
import { rbox, canvasTex, grp, placeOnAnchor } from './primitives.js';
import { buildFrame } from './frame.js';

export function buildCertFrames() {
  const g = grp('interactive_cert_frames');
  const positions = [
    [-0.5, 0.35],
    [0.5, 0.35],
    [-0.5, -0.35],
    [0.5, -0.35]
  ];

  positions.forEach(([x, y], i) => {
    const frame = grp(`frame_${i}`);
    frame.userData.frameIndex = i;
    frame.position.set(x, y, 0);

    const built = buildFrame(0.9, 0.62, { border: 0.05, color: PALETTE.wood });
    frame.add(built);

    const artTex = canvasTex(256, 176, (ctx, w, h) => {
      ctx.fillStyle = '#f7efe1';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = PALETTE.woodDark;
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.fillStyle = PALETTE.ink;
      ctx.font = 'bold 22px Georgia';
      ctx.textAlign = 'center';
      ctx.fillText('CERTIFICATE', w / 2, 48);
      ctx.strokeStyle = PALETTE.terracotta;
      ctx.lineWidth = 3;
      for (let yLine = 78; yLine < h - 28; yLine += 18) {
        ctx.beginPath();
        ctx.moveTo(34, yLine);
        ctx.lineTo(w - 34, yLine);
        ctx.stroke();
      }
      ctx.fillStyle = PALETTE.woodDark;
      ctx.beginPath();
      ctx.arc(w / 2, h - 36, 14, 0, Math.PI * 2);
      ctx.fill();
    });

    const art = rbox(0.8, 0.52, 0.025, PALETTE.cream, { x: 0, y: 0, z: 0.075, map: artTex, outline: false });
    art.name = `frame_${i}_art`;
    frame.add(art);

    g.add(frame);
  });

  const rail = rbox(2.0, 0.03, 0.04, PALETTE.woodDark, { x: 0, y: 0.7, z: 0.075 });
  g.add(rail);

  [-0.72, 0.72].forEach(x => {
    const clip = rbox(0.08, 0.11, 0.055, PALETTE.woodDark, { x, y: 0.66, z: 0.105 });
    g.add(clip);
  });

  placeOnAnchor(g, 'certFrames');
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}
