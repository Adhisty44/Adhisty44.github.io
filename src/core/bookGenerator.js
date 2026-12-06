import * as THREE from 'three';
import gsap from 'gsap';
import { DOMAINS, SHELF } from '../data/layout.js';
import { toonMat, addOutline } from '../environment/toon.js';
import { makeSpineTexture } from './spineTexture.js';

function seeded(seed) {
  let s = (seed + 1) * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function shade(hex, delta) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, delta < 0 ? -0.15 : 0, delta);
  return `#${c.getHexString()}`;
}

export function buildBooks(shelfGroup, projects) {
  if (!shelfGroup) return [];
  const books = [];

  DOMAINS.forEach((dom, i) => {
    const anchor = shelfGroup.getObjectByName(`row_slot_${i}`);
    if (!anchor) return;
    const rnd = seeded(i);
    const list = projects.filter((p) => p.domain === dom.key).slice(0, 15);
    while (list.length < 10) list.push(null);

    const specs = list.map((project) => ({
      project,
      t: 0.1 + rnd() * 0.09,
      h: 0.46 + rnd() * 0.16,
      d: 0.52 + rnd() * 0.06,
      color: project ? shade(dom.color, (rnd() - 0.5) * 0.16) : shade(dom.color, -0.12),
    }));

    const totalT = specs.reduce((s, b) => s + b.t, 0);
    const scaleT = totalT > SHELF.usableW ? SHELF.usableW / totalT : 1;
    let cursorX = -SHELF.usableW / 2;

    for (const b of specs) {
      const t = b.t * scaleT;
      const spine = makeSpineTexture(b.project?.title || '', b.project?.year || '', b.color);
      const sideMat = toonMat(b.color);
      const mats = [sideMat, sideMat, sideMat, sideMat, toonMat('#ffffff', { map: spine }), sideMat];
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(t, b.h, b.d), mats);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.position.set(cursorX + t / 2, b.h / 2, -0.05);
      addOutline(mesh, 0.012);
      mesh.userData = { book: true, project: b.project, restZ: -0.05, outZ: -0.05 + SHELF.slideOut };
      anchor.add(mesh);
      books.push(mesh);
      cursorX += t;
    }
  });

  shelfGroup.userData.books = books;
  return books;
}

export function slideBook(mesh, out) {
  if (!mesh) return;
  gsap.to(mesh.position, {
    z: out ? mesh.userData.outZ : mesh.userData.restZ,
    duration: 0.25,
    ease: 'power2.out',
    overwrite: true,
  });
}
