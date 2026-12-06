import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';

const CAT_COLORS = {
  competition: PALETTE.brick,
  internship: PALETTE.denim,
  research: PALETTE.sage,
  training: PALETTE.ochre,
  credential: PALETTE.teal,
};

function makePlaceholder(item) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = CAT_COLORS[item.category || item.type] || PALETTE.terracotta;
  ctx.fillRect(0, 0, 256, 44);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.textAlign = 'center';
  const words = (item.title || '').split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 210 && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, idx) => ctx.fillText(l, 128, 110 + idx * 28));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function fillFrames(group, items, { kind }) {
  if (!group) return;
  const loader = new THREE.TextureLoader();
  group.userData.kind = kind;
  items.forEach((item, i) => {
    const art = group.getObjectByName(`frame_${i}_art`);
    if (!art) return;
    const apply = (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      art.material.map = tex;
      art.material.needsUpdate = true;
    };
    loader.load(item.image, apply, undefined, () => apply(makePlaceholder(item)));
  });
}
