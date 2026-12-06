import * as THREE from 'three';
import gsap from 'gsap';
import { canvasTex, grp } from './primitives.js';
import { PALETTE } from '../data/layout.js';

export function buildLightShafts() {
  const g = grp('light_shafts');

  const W = new THREE.Vector3(1.8, 3.2, -4.9);
  const F = new THREE.Vector3(0.8, 0.015, 0.1);
  const v = F.clone().sub(W);
  const len = v.length();
  const mid = W.clone().add(F).multiplyScalar(0.5);

  // Beam texture: alpha vertikal (atas terang -> bawah transparan) + tepi horizontal lembut
  const beamTex = canvasTex(64, 256, (ctx, w, h) => {
    const img = ctx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      const aV = 0.55 * (1 - y / h);
      for (let x = 0; x < w; x++) {
        const d = Math.abs(x / w - 0.5) * 2; // 0 center, 1 edge
        const aH = THREE.MathUtils.smoothstep(d, 0.55, 1.0);
        const i = (y * w + x) * 4;
        img.data[i] = 255; img.data[i + 1] = 226; img.data[i + 2] = 168;
        img.data[i + 3] = Math.round(aV * aH * 255);
      }
    }
    ctx.putImageData(img, 0, 0);
  });

  const beamMat = new THREE.MeshBasicMaterial({
    map: beamTex, color: PALETTE.glowWarm || '#FFE2A8', transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.5
  });

  const beamGeo = new THREE.PlaneGeometry(2.0, len);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());

  const b1 = new THREE.Mesh(beamGeo, beamMat);
  b1.position.copy(mid);
  b1.quaternion.copy(q);
  g.add(b1);

  const b2 = new THREE.Mesh(beamGeo, beamMat);
  b2.position.copy(mid);
  b2.quaternion.copy(q);
  b2.rotateY(Math.PI / 2);
  g.add(b2);

  // Patch lantai: kisi terang 2x3 dengan garis gelap lembut
  const patchTex = canvasTex(128, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cols = 2, rows = 3, gap = 10;
    const cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = '#FFE2A8';
        ctx.fillRect(c * cw + gap / 2, r * ch + gap / 2, cw - gap, ch - gap);
      }
    }
    // garis kisi gelap lembut di sela sel
    ctx.strokeStyle = 'rgba(70,45,25,0.35)';
    ctx.lineWidth = 6;
    for (let c = 1; c < cols; c++) {
      ctx.beginPath(); ctx.moveTo(c * cw, 0); ctx.lineTo(c * cw, h); ctx.stroke();
    }
    for (let r = 1; r < rows; r++) {
      ctx.beginPath(); ctx.moveTo(0, r * ch); ctx.lineTo(w, r * ch); ctx.stroke();
    }
  });

  const patchMat = new THREE.MeshBasicMaterial({
    map: patchTex, color: PALETTE.glowWarm || '#FFE2A8', transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, opacity: 0.35
  });

  const patch = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.8), patchMat);
  patch.rotation.x = -Math.PI / 2;
  patch.position.set(0.8, 0.015, 0.1);
  patch.renderOrder = 2;
  g.add(patch);

  const mats = [beamMat, patchMat];
  const baseOp = { beam: 0.5, patch: 0.35 };

  g.userData.setMode = (mode) => {
    if (mode === 'night') {
      gsap.to(mats[0], { opacity: 0, duration: 0.6, ease: 'power2.out' });
      gsap.to(mats[1], { opacity: 0, duration: 0.6, ease: 'power2.out' });
    } else {
      gsap.to(mats[0], { opacity: baseOp.beam, duration: 0.8, ease: 'power2.out' });
      gsap.to(mats[1], { opacity: baseOp.patch, duration: 0.8, ease: 'power2.out' });
    }
  };

  return g;
}
