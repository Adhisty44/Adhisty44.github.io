import { PALETTE } from '../data/layout.js';
import { box, rbox, canvasTex, grp } from './primitives.js';

export function buildRug() {
  const tex = canvasTex(512, 384, (ctx, w, h) => {
    ctx.fillStyle = PALETTE.fabricCream;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = PALETTE.brick;
    ctx.fillRect(28, 28, w - 56, h - 56);

    ctx.strokeStyle = PALETTE.terracotta;
    ctx.lineWidth = 4;
    ctx.strokeRect(40, 40, w - 80, h - 80);

    const cx = w / 2;
    const cy = h / 2;
    const dx = 64;
    const dy = 56;

    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 7; col++) {
        const x = cx + (col - 3) * dx + (row % 2 ? dx / 2 : 0);
        const y = cy + (row - 2) * dy;

        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = PALETTE.terracotta;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(-11, -11, 22, 22);
        ctx.restore();

        ctx.beginPath();
        ctx.arc(x + dx / 2, y + dy / 2, 4, 0, Math.PI * 2);
        ctx.fillStyle = PALETTE.fabricCream;
        ctx.globalAlpha = 0.8;
        ctx.fill();
      }
    }

    ctx.globalAlpha = 1;
  });

  const rug = rbox(3.0, 0.03, 2.2, PALETTE.brick, { t: 0.012, map: tex });

  const tassels = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = -1.375 + (i * 2.75) / 11;
      tassels.push(box(0.04, 0.02, 0.1, PALETTE.fabricCream, {
        x, y: 0.025, z: side * 1.15, t: 0.006
      }));
    }
  }

  return grp('rug', rug, ...tassels);
}
