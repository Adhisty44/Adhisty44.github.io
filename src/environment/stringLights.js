import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { sphere, grp } from './primitives.js';

export function buildStringLights() {
  const g = grp('string_lights');
  // Dinaikkan +0.35 pada sumbu Y agar kabel & bohlam menggantung bersih
  // di atas bingkai atas jendela (jendela kini berada di y 3.95).
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4.8, 5.85, -4.9),
    new THREE.Vector3(-1.6, 5.55, -4.9),
    new THREE.Vector3(0, 5.55, -4.9),
    new THREE.Vector3(1.6, 5.55, -4.9),
    new THREE.Vector3(4.8, 5.85, -4.9)
  ], false, 'catmullrom', 0.5);

  const cable = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.012, 8, false),
    new THREE.MeshBasicMaterial({ color: PALETTE.ink })
  );
  g.add(cable);

  const bulbs = [];
  for (let i = 0; i < 16; i++) {
    const p = curve.getPointAt(i / 15);
    const bulb = sphere(0.07, PALETTE.glowWarm, {
      x: p.x, y: p.y - 0.08, z: p.z, basic: true, outline: false
    });
    g.add(bulb);
    bulbs.push(bulb);
  }

  g.userData.update = (t) => {
    for (let i = 0; i < bulbs.length; i++) {
      const s = 1 + 0.08 * Math.sin(t * 2 + i);
      bulbs[i].scale.setScalar(s);
    }
  };

  g.userData.setMode = (mode) => {
    const color = mode === 'night' ? '#FFE2A8' : PALETTE.glowWarm;
    for (const bulb of bulbs) bulb.material.color.set(color);
  };

  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  return g;
}
