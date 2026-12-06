import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { box, rbox, canvasTex, hitbox, grp } from './primitives.js';

export function buildFrame(w, h, opts = {}) {
  const border = opts.border ?? .06;
  const depth = opts.depth ?? .06;
  const color = opts.color ?? PALETTE.woodDark;
  const matte = opts.matte ?? .05;

  const g = grp(opts.name || 'frame');

  const topBottomH = border;
  const sideH = Math.max(0, h - 2 * border);
  const innerW = w - 2 * border;
  const innerH = h - 2 * border;

  g.add(rbox(w, topBottomH, depth, color, { x: 0, y: (h / 2) - border / 2, z: depth / 2 }));
  g.add(rbox(w, topBottomH, depth, color, { x: 0, y: -(h / 2) + border / 2, z: depth / 2 }));
  g.add(rbox(border, sideH, depth, color, { x: -(innerW / 2) + border / 2, y: 0, z: depth / 2 }));
  g.add(rbox(border, sideH, depth, color, { x: (innerW / 2) - border / 2, y: 0, z: depth / 2 }));

  const matteW = Math.max(0, innerW - 2 * matte);
  const matteH = Math.max(0, innerH - 2 * matte);
  g.add(box(innerW, innerH, .01, PALETTE.fabricCream, { x: 0, y: 0, z: .012 }));

  const artTex = canvasTex(256, 256, (ctx, cw, ch) => {
    ctx.fillStyle = '#f3ead8';
    ctx.fillRect(0, 0, cw, ch);
    ctx.strokeStyle = 'rgba(42,38,34,.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, ch - 22);
    ctx.lineTo(cw - 24, 20);
    ctx.stroke();
    ctx.fillStyle = '#2a2622';
    ctx.font = 'bold 96px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cw / 2, ch / 2 + 4);
  });

  const artMat = new THREE.MeshBasicMaterial({ map: artTex, toneMapped: false });
  const art = new THREE.Mesh(new THREE.PlaneGeometry(matteW, matteH), artMat);
  art.position.set(0, 0, .02);
  if (opts.name) art.name = `${opts.name}_art`;
  g.add(art);

  g.add(hitbox(w, h, .15, { z: .05 }));

  return g;
}
