import gsap from 'gsap';
import * as THREE from 'three';
import certs from '../data/certificates.json';
import { setOutlineHover } from '../environment/toon.js';
import { on } from '../core/events.js';

interface ScenePanel {
  el: HTMLElement;
  show: () => void;
  hide: () => void;
  setLocal: (local: number) => void;
}

/** Scene 4 — Certificates (WEB.md §7.4). Sequential cards + active-mesh highlight. */
export function createCertScene(container: HTMLElement, scene: THREE.Scene): ScenePanel {
  const certGroup = scene.getObjectByName('interactive_cert_frames');
  const frames: THREE.Object3D[] = [];
  for (let i = 0; i < certs.items.length; i++) {
    const f = certGroup?.getObjectByName(`frame_${i}`);
    if (f) frames.push(f);
  }

  // Find the sun (directional light that casts shadow) to subtly boost in-scene.
  let sun: THREE.DirectionalLight | null = null;
  scene.traverse((o) => {
    const d = o as THREE.DirectionalLight;
    if (!sun && d.isDirectionalLight && d.castShadow) sun = d;
  });
  const sunBase = sun ? (sun as THREE.DirectionalLight).intensity : 0;

  const el = document.createElement('div');
  el.className = 'scene-panel scene-panel--left scene-panel--certs';
  el.innerHTML = `
    <div class="scene-card">
      <div class="scene-card__head"><span>★ SERTIFIKAT</span></div>
      <div class="cert-list">
        ${certs.items
          .map(
            (c, i) => `
          <article class="cert-item" data-i="${i}">
            <div class="cert-item__badge">${String(i + 1).padStart(2, '0')}</div>
            <div class="cert-item__body">
              <h3>${c.title}</h3>
              <div class="cert-item__meta">${c.issuer} · ${c.date}</div>
              <span class="cz-chip">ID: ${c.id.toUpperCase()}-2024</span>
            </div>
            ${c.url && c.url !== '#' ? `<a class="cert-item__verify" href="${c.url}" target="_blank" rel="noopener">Verifikasi ↗</a>` : '<span class="cert-item__verify is-disabled">Verifikasi</span>'}
          </article>`
          )
          .join('')}
      </div>
    </div>
  `;
  container.appendChild(el);

  const rows = [...el.querySelectorAll<HTMLElement>('.cert-item')];
  let visible = false;
  let scrollIdx = 0;
  let hoverIdx = -1;
  let activeIdx = -1;

  function highlight(idx: number) {
    frames.forEach((f, i) => setOutlineHover(f, i === idx));
  }

  function render(idx: number) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    rows.forEach((r, i) => {
      r.classList.toggle('is-revealed', i <= idx);
      r.classList.toggle('is-active', i === idx);
    });
    highlight(idx);
  }

  const effective = () => (hoverIdx >= 0 ? hoverIdx : scrollIdx);

  function setLocal(local: number) {
    if (!visible) return;
    scrollIdx = Math.max(0, Math.min(certs.items.length - 1, Math.floor(local * certs.items.length)));
    render(effective());
  }

  // Hovering a certificate on the wall highlights its card on the left (camera stays on all 4).
  on('cert:hover', (p: any) => {
    const i = p && typeof p.index === 'number' ? p.index : -1;
    if (i === hoverIdx) return;
    hoverIdx = i;
    if (visible) render(effective());
  });

  // Clicking a certificate also highlights its card (the modal opens via uiRouter).
  on('frame:click', (p: any) => {
    if (p?.kind === 'cert' && typeof p.index === 'number') {
      hoverIdx = p.index;
      if (visible) render(effective());
    }
  });

  function boostSun(on: boolean) {
    if (!sun) return;
    const target = on ? sunBase * 1.35 : sunBase;
    gsap.to(sun, { intensity: target, duration: 0.8, ease: 'power2.out', overwrite: true });
  }

  function show() {
    visible = true;
    scrollIdx = 0;
    hoverIdx = -1;
    activeIdx = -1;
    rows.forEach((r) => r.classList.remove('is-revealed', 'is-active'));
    boostSun(true);
    el.classList.add('is-visible');
    el.classList.remove('scene-hidden');
    render(0);
  }

  function hide() {
    visible = false;
    hoverIdx = -1;
    highlight(-1);
    boostSun(false);
    el.classList.remove('is-visible');
  }

  return { el, show, hide, setLocal };
}
