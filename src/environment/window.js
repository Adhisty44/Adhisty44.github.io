import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { box, rbox, canvasTex, grp } from './primitives.js';

function dayTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFF0C2');
    g.addColorStop(0.55, '#FFC074');
    g.addColorStop(1, '#F59E5B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const sx = w * 0.7, sy = h * 0.62, r = 38;
    const glow = ctx.createRadialGradient(sx, sy, r * 0.2, sx, sy, r * 1.8);
    glow.addColorStop(0, 'rgba(255,246,214,0.95)');
    glow.addColorStop(1, 'rgba(255,246,214,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(sx, sy, r * 1.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFF6D6';
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  });
}

function nightTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0F1330');
    g.addColorStop(1, '#2A2F5E');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const stars = [
      [22, 30], [48, 74], [70, 18], [96, 52], [118, 26], [142, 66],
      [168, 34], [196, 58], [222, 24], [238, 78], [36, 128], [88, 108],
      [150, 118], [210, 132]
    ];
    for (const [x, y] of stars) {
      const r = 1.2 + ((x * 7 + y * 3) % 5) * 0.35;
      ctx.fillStyle = '#FFF6D6';
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const mx = w * 0.72, my = h * 0.34, mr = 26;
    ctx.fillStyle = '#F4E9C8';
    ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2A2F5E';
    ctx.beginPath(); ctx.arc(mx + 10, my - 6, mr * 0.86, 0, Math.PI * 2); ctx.fill();
  });
}

export function buildWindow() {
  const g = grp('window');
  const woodDark = PALETTE.woodDark || '#6B4A32';
  const woodLight = PALETTE.woodLight || '#C89B6D';
  const fabricCream = PALETTE.fabricCream || '#F3E7CE';

  g.add(box(2.0, 0.12, 0.14, woodDark, { x: 0, y: 1.14 }));
  g.add(box(2.0, 0.12, 0.14, woodDark, { x: 0, y: -1.14 }));
  g.add(box(0.12, 2.4, 0.14, woodDark, { x: -0.94 }));
  g.add(box(0.12, 2.4, 0.14, woodDark, { x: 0.94 }));

  const dayTex = dayTexture();
  const nightTex = nightTexture();
  const skyMat = new THREE.MeshBasicMaterial({ map: dayTex, toneMapped: false });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 2.16), skyMat);
  sky.position.set(0, 0, 0.01);
  g.add(sky);

  g.add(box(0.06, 2.16, 0.10, woodDark, { x: 0, z: 0.04, cast: false, receive: true }));
  g.add(box(1.76, 0.06, 0.10, woodDark, { y: -0.36, z: 0.04, cast: false, receive: true }));
  g.add(box(1.76, 0.06, 0.10, woodDark, { y: 0.36, z: 0.04, cast: false, receive: true }));

  g.add(rbox(2.3, 0.1, 0.35, woodLight, { x: 0, y: -1.25, z: 0.1, r: 0.05 }));

  for (let k = 0; k < 9; k++) {
    g.add(box(1.8, 0.07, 0.05, fabricCream, { x: 0, y: 1.12 - k * 0.1, z: 0.09 }));
  }
  const ink = PALETTE.ink || '#2B2320';
  g.add(box(0.02, 0.85, 0.02, ink, { x: -0.72, y: 0.68, z: 0.13, cast: false, receive: true }));
  g.add(box(0.02, 0.85, 0.02, ink, { x: 0.72, y: 0.68, z: 0.13, cast: false, receive: true }));

  // Tidak ada bagian jendela (kisi, bilah blinds, mullion, rangka) yang
  // men-cast shadow → sinar matahari jatuh bersih tanpa garis bayangan lurus.
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  g.userData.setMode = (mode) => {
    skyMat.map = mode === 'night' ? nightTex : dayTex;
    skyMat.needsUpdate = true;
  };
  return g;
}
