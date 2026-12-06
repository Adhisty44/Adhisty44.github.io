import * as THREE from 'three';
import gsap from 'gsap';
import { PALETTE } from '../data/layout.js';

export function buildLighting() {
  const g = new THREE.Group();
  g.name = 'lighting';

  const hemi = new THREE.HemisphereLight(0xFFE2B8, 0x8A5A3C, 1.15);
  g.add(hemi);

  const fill = new THREE.DirectionalLight(0xFFE6C8, 0.65);
  fill.position.set(-5, 4, 7);
  g.add(fill);

  const sun = new THREE.DirectionalLight(PALETTE.glowWarm, 2.4);
  sun.position.set(3, 7, -10);
  sun.target.position.set(1, 0, 1);
  g.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -9;
  sc.right = 9;
  sc.top = 9;
  sc.bottom = -9;
  sc.near = 1;
  sc.far = 30;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  g.add(sun);

  const glowLaptop = new THREE.PointLight(PALETTE.glowScreen, 0, 5);
  glowLaptop.position.set(1.8, 1.9, -3.6);
  g.add(glowLaptop);

  const glowNightstand = new THREE.PointLight(PALETTE.glowWarm, 0, 4);
  glowNightstand.position.set(-4.64, 1.3, -1.45);
  g.add(glowNightstand);

  const glowFloorlamp = new THREE.PointLight(PALETTE.glowWarm, 0, 5);
  glowFloorlamp.position.set(4.2, 1.9, -3.9);
  g.add(glowFloorlamp);

  function setMode(mode) {
    const night = mode === 'night';
    const dayHemiSky = new THREE.Color(0xFFE2B8);
    const dayHemiGround = new THREE.Color(0x8A5A3C);
    const nightHemiSky = new THREE.Color(0x3A4A8C);
    const nightHemiGround = new THREE.Color(0x1A1530);
    const daySun = new THREE.Color(PALETTE.glowWarm);
    const nightSun = new THREE.Color(0x7F95FF);

    gsap.to(hemi, { duration: 1.2, intensity: night ? 0.5 : 1.15 });
    gsap.to(fill, { duration: 1.2, intensity: night ? 0.22 : 0.65 });
    gsap.to(hemi.color, {
      duration: 1.2,
      r: (night ? nightHemiSky : dayHemiSky).r,
      g: (night ? nightHemiSky : dayHemiSky).g,
      b: (night ? nightHemiSky : dayHemiSky).b
    });
    gsap.to(hemi.groundColor, {
      duration: 1.2,
      r: (night ? nightHemiGround : dayHemiGround).r,
      g: (night ? nightHemiGround : dayHemiGround).g,
      b: (night ? nightHemiGround : dayHemiGround).b
    });

    gsap.to(sun, { duration: 1.2, intensity: night ? 0.35 : 2.4 });
    gsap.to(sun.color, {
      duration: 1.2,
      r: (night ? nightSun : daySun).r,
      g: (night ? nightSun : daySun).g,
      b: (night ? nightSun : daySun).b
    });

    gsap.to(glowLaptop, { duration: 1.2, intensity: night ? 1.4 : 0 });
    gsap.to(glowNightstand, { duration: 1.2, intensity: night ? 1.6 : 0 });
    gsap.to(glowFloorlamp, { duration: 1.2, intensity: night ? 1.6 : 0 });
  }

  g.userData.setMode = setMode;
  return g;
}
