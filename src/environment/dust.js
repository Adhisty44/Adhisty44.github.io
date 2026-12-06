import * as THREE from 'three';
import { canvasTex } from './primitives.js';
import { PALETTE } from '../data/layout.js';

export function buildDustMotes() {
  const count = 140;
  const positions = new Float32Array(count * 3);
  const baseX = new Float32Array(count);
  const speeds = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const x = Math.random() * 3.2;
    const y = 0.4 + Math.random() * 4.0;
    const z = -4.6 + Math.random() * 6.1;

    baseX[i] = x;
    speeds[i] = 0.03 + Math.random() * 0.05;
    phases[i] = Math.random() * Math.PI * 2;

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const map = canvasTex(32, 32, (ctx, w, h) => {
    const gradient = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.35, 'rgba(255,255,255,0.75)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
  });

  const material = new THREE.PointsMaterial({
    size: 3.8,
    sizeAttenuation: false,
    map,
    color: PALETTE.glowWarm || '#FFC978',
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  const points = new THREE.Points(geometry, material);
  points.name = 'dust_motes';
  points.frustumCulled = false;

  const attr = geometry.getAttribute('position');

  points.userData.update = (t, dt) => {
    for (let i = 0; i < count; i++) {
      let y = attr.getY(i) + speeds[i] * dt;
      if (y > 4.4) y = 0.4;

      const x = baseX[i] + Math.sin(t * 0.7 + phases[i]) * 0.08;
      attr.setXYZ(i, x, y, attr.getZ(i));
    }
    attr.needsUpdate = true;
  };

  points.userData.setMode = (mode) => {
    if (mode === 'night') {
      material.opacity = 0.25;
      material.color.set('#9FB4FF');
    } else {
      material.opacity = 0.4;
      material.color.set(PALETTE.glowWarm || '#FFC978');
    }
  };

  points.userData.setMode('day');
  return points;
}
