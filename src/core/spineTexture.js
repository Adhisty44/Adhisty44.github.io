import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';

function isLight(hex) {
  const c = new THREE.Color(hex);
  return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b > 0.55;
}

export function makeSpineTexture(title, year, bg) {
  const w = 96;
  const h = 384;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(0, 16, w, 4);
  ctx.fillRect(0, 24, w, 2);
  ctx.fillRect(0, h - 52, w, 2);
  ctx.fillRect(0, h - 46, w, 4);

  if (title) {
    const fg = isLight(bg) ? PALETTE.ink : PALETTE.cream;
    ctx.fillStyle = fg;
    ctx.font = '500 18px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`'${String(year).slice(-2)}`, w / 2, h - 24);

    ctx.save();
    ctx.translate(w / 2, h - 58);
    ctx.rotate(-Math.PI / 2);
    ctx.font = 'bold 24px "DM Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let text = title;
    while (text.length > 1 && ctx.measureText(text).width > 290) {
      text = `${text.slice(0, -2)}…`;
    }
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
