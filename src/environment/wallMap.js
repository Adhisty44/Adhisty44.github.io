import * as THREE from 'three';
import { buildFrame } from './frame.js';
import { sphere, canvasTex } from './primitives.js';
import { PALETTE } from '../data/layout.js';

// Surabaya on the northeast coast of Java (next to the Madura Strait). These are
// the art-plane–local coords matching the painted pin at (0.74w, 0.50h).
const SURABAYA = { x: 0.271, y: 0.0 };

function drawJavaAndMadura(ctx, w, h) {
  ctx.fillStyle = '#7FB3C9';
  ctx.fillRect(0, 0, w, h);

  // Subtle sea waves
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const wy = h * (0.2 + i * 0.2);
    ctx.beginPath();
    ctx.moveTo(w * 0.08, wy);
    ctx.quadraticCurveTo(w * 0.25, wy - 6, w * 0.42, wy);
    ctx.stroke();
  }

  // Pulau Jawa silhouette (west Banten -> east Banyuwangi)
  ctx.fillStyle = PALETTE.sage || '#8AA67A';
  ctx.strokeStyle = PALETTE.ink || '#2B1B17';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.09, h * 0.44);
  ctx.quadraticCurveTo(w * 0.14, h * 0.36, w * 0.22, h * 0.38);
  ctx.quadraticCurveTo(w * 0.32, h * 0.42, w * 0.44, h * 0.43);
  ctx.quadraticCurveTo(w * 0.54, h * 0.41, w * 0.62, h * 0.44);
  ctx.quadraticCurveTo(w * 0.69, h * 0.49, w * 0.74, h * 0.47);
  ctx.quadraticCurveTo(w * 0.80, h * 0.50, w * 0.89, h * 0.54);
  ctx.quadraticCurveTo(w * 0.92, h * 0.60, w * 0.87, h * 0.63);
  ctx.quadraticCurveTo(w * 0.74, h * 0.62, w * 0.60, h * 0.59);
  ctx.quadraticCurveTo(w * 0.42, h * 0.57, w * 0.26, h * 0.54);
  ctx.quadraticCurveTo(w * 0.14, h * 0.53, w * 0.09, h * 0.44);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Pulau Madura (northeast of East Java, across Madura Strait)
  ctx.beginPath();
  ctx.moveTo(w * 0.72, h * 0.40);
  ctx.quadraticCurveTo(w * 0.78, h * 0.36, w * 0.86, h * 0.39);
  ctx.quadraticCurveTo(w * 0.88, h * 0.43, w * 0.81, h * 0.44);
  ctx.quadraticCurveTo(w * 0.74, h * 0.44, w * 0.72, h * 0.40);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

export function buildWallMap() {
  const g = buildFrame(1.3, 1.0, { color: PALETTE.woodDark, border: 0.036 });
  g.name = 'interactive_wall_map';

  const tex = canvasTex(512, 400, (ctx, w, h) => {
    drawJavaAndMadura(ctx, w, h);

    // Single Surabaya pin on NE Java, next to the Madura Strait (matches UI card).
    const px = w * 0.74;
    const py = h * 0.5;

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px, py, 19, 0, Math.PI * 2);
    ctx.stroke();

    // Same color token as the interactive map's education pin (denim/blue).
    ctx.fillStyle = PALETTE.denim || '#3D6B9A';
    ctx.beginPath();
    ctx.arc(px, py, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.ink || '#2B1B17';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = PALETTE.ink || '#2B1B17';
    ctx.font = '600 18px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('Surabaya', px, py + 34);

    ctx.font = 'bold 26px Georgia, serif';
    ctx.fillText('PULAU JAWA', w * 0.5, 44);

    ctx.strokeStyle = PALETTE.ink || '#2B1B17';
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, w - 16, h - 16);
  });

  const art = g.getObjectByName('art') || g.children.find((c) => c.geometry?.type === 'PlaneGeometry');
  if (art) {
    art.name = 'map_surface';
    art.receiveShadow = true;
    if (art.material && !Array.isArray(art.material)) {
      art.material.map = tex;
      art.material.needsUpdate = true;
    }
  }

  const pin = sphere(0.032, PALETTE.denim || '#3D6B9A', {
    x: SURABAYA.x,
    y: SURABAYA.y,
    z: 0.045,
    outline: false,
  });
  pin.castShadow = false;
  pin.userData.update = (t) => {
    pin.position.y = SURABAYA.y + Math.sin(t * 2.4) * 0.008;
  };
  g.add(pin);

  g.traverse((o) => {
    // Semua mesh peta (termasuk bingkai kayu) tidak men-cast shadow ke dinding.
    if (o.isMesh) o.castShadow = false;
    if (o.userData?.isOutline || o.name === 'hitbox') {
      o.receiveShadow = false;
    } else if (o.isMesh && o !== art && o !== pin) {
      o.receiveShadow = true;
    }
  });

  return g;
}
