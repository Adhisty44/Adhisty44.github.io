import gsap from 'gsap';
import * as THREE from 'three';
import { DOMAINS } from '../data/layout.js';
import { setOutlineHover } from '../environment/toon.js';
import { projectToScreen } from '../three/focusProjector';
import projects from '../data/projects.json';
import { openProjectList } from './projectModal.js';
import { emit } from '../core/events.js';

// Fraction of the shelf scene used to reveal the 6 rows; the final tail is the
// transition toward Experience (matches cameraRig SHELF_HOLD / timeline SHELF_TAIL).
const SHELF_TAIL = 0.88;

const META = [
  'Model tabular untuk keputusan nyata: churn, risiko kredit, dan prediksi permintaan.',
  'Dari deteksi objek hingga estimasi kedalaman, dioptimalkan agar jalan di perangkat sederhana.',
  'Memahami teks Indonesia: ekstraksi entitas, ringkasan, dan tanya-jawab.',
  'Pipeline data, eksperimen, dan dashboard yang membantu orang memilih dengan percaya diri.',
  'Tooling Linux, container, dan jaringan. Sisi tinkerer yang suka membongkar sistem.',
  'Proyek sampingan: web interaktif, shader, dan alat kecil yang dibuat untuk bersenang-senang.',
];

interface ScenePanel {
  el: HTMLElement;
  show: () => void;
  hide: () => void;
  setLocal: (local: number) => void;
  update: (camera: THREE.Camera) => void;
}

/** Scene 2 — Projects / Bookshelf (WEB.md §7.2). */
export function createShelfScene(container: HTMLElement, scene: THREE.Scene): ScenePanel {
  const shelfGroup = scene.getObjectByName('interactive_bookshelf');
  const rowWorld: THREE.Vector3[] = [];
  for (let i = 0; i < 6; i++) {
    const slot = shelfGroup?.getObjectByName(`row_slot_${i}`);
    const v = new THREE.Vector3();
    if (slot) slot.getWorldPosition(v);
    else v.set(-4.5, 0.1 + (5 - i) * 0.74, 1.8);
    rowWorld.push(v);
  }
  const counts = DOMAINS.map((d) => projects.filter((p) => p.domain === d.key).length);

  const el = document.createElement('div');
  el.className = 'scene-panel scene-panel--shelf';
  el.innerHTML = `
    <svg class="shelf-leader" aria-hidden="true">
      <line class="shelf-leader__line" />
      <circle class="shelf-leader__dot" r="6" />
    </svg>
    <div class="shelf-list">
      ${DOMAINS.map((d, i) => `<button class="shelf-list__item" data-i="${i}" style="--accent:${d.color}"><i></i>${d.label}</button>`).join('')}
    </div>
    <div class="shelf-cards">
      ${DOMAINS.map(
        (d, i) => `
        <article class="shelf-card" data-i="${i}" style="--accent:${d.color}">
          <div class="shelf-card__kicker">RAK ${i + 1} · ${d.label.toUpperCase()}</div>
          <p class="shelf-card__desc">${META[i]}</p>
          <div class="shelf-card__meta">${counts[i]} proyek</div>
          <button type="button" class="shelf-card__cta" data-i="${i}">Lihat daftar proyek →</button>
        </article>`
      ).join('')}
    </div>
  `;
  container.appendChild(el);

  const cards = [...el.querySelectorAll<HTMLElement>('.shelf-card')];
  const listItems = [...el.querySelectorAll<HTMLElement>('.shelf-list__item')];
  const svg = el.querySelector('.shelf-leader') as SVGSVGElement;
  const line = el.querySelector('.shelf-leader__line') as SVGLineElement;
  const dot = el.querySelector('.shelf-leader__dot') as SVGCircleElement;

  let activeRow = -1;
  let visible = false;
  let tailHidden = false;

  function highlightRow(idx: number) {
    if (activeRow === idx) return;
    if (activeRow >= 0 && shelfGroup) setOutlineHover(shelfGroup.getObjectByName(`row_slot_${activeRow}`) as THREE.Object3D, false);
    activeRow = idx;
    if (idx >= 0 && shelfGroup) setOutlineHover(shelfGroup.getObjectByName(`row_slot_${idx}`) as THREE.Object3D, true);
  }

  function setActive(idx: number) {
    cards.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.i) === idx));
    listItems.forEach((c) => c.classList.toggle('is-active', Number(c.dataset.i) === idx));
    highlightRow(idx);
  }

  const activate = (i: number) => setActive(i);
  const lastTierAt = new Array<number>(6).fill(0);

  // Selecting a category highlights it AND pans the camera to that shelf tier
  // (sceneNav listens for 'shelf:tier' and drives the scroll target).
  function selectTier(i: number) {
    activate(i);
    const now = performance.now();
    if (now - lastTierAt[i] < 350) return; // de-dupe pointerup + click on touch
    lastTierAt[i] = now;
    emit('shelf:tier', { index: i });
  }

  listItems.forEach((b, i) => {
    b.addEventListener('click', (e) => {
      e.preventDefault();
      selectTier(i);
    });
    // Touch/pen taps: pointerup fires before the (possibly delayed) click.
    b.addEventListener('pointerup', (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') selectTier(i);
    });
    // Hover just previews the tier (card + 3D highlight) without moving camera.
    b.addEventListener('mouseenter', () => activate(i));
  });

  el.querySelectorAll<HTMLButtonElement>('.shelf-card__cta').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const i = Number(btn.dataset.i);
      const dom = DOMAINS[i];
      openProjectList(projects.filter((p) => p.domain === dom.key), dom.label);
    });
  });

  function setLocal(local: number) {
    if (!visible) return;
    // As soon as the transition tail toward Experience begins, hide the shelf
    // UI (pills / floating card / SVG leader) so it never lingers on the wall.
    const tail = local >= SHELF_TAIL;
    if (tail !== tailHidden) {
      tailHidden = tail;
      el.classList.toggle('is-tail', tail);
    }
    if (!tail) {
      const idx = Math.max(0, Math.min(5, Math.floor((local / SHELF_TAIL) * 6)));
      if (idx !== activeRow) setActive(idx);
    }
  }

  function update(camera: THREE.Camera) {
    if (!visible || tailHidden) {
      svg.style.opacity = '0';
      return;
    }
    svg.style.opacity = '1';
    const card = cards[Math.max(0, activeRow)];
    if (!card) return;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const sp = projectToScreen(camera, rowWorld[Math.max(0, activeRow)]);
    const r = card.getBoundingClientRect();
    const x1 = sp.x * W;
    const y1 = sp.y * H;
    const x2 = r.left;
    const y2 = r.top + r.height / 2;
    line.setAttribute('x1', String(x1));
    line.setAttribute('y1', String(y1));
    line.setAttribute('x2', String(x2));
    line.setAttribute('y2', String(y2));
    dot.setAttribute('cx', String(x1));
    dot.setAttribute('cy', String(y1));
  }

  function show() {
    visible = true;
    tailHidden = false;
    el.classList.remove('is-tail');
    setActive(0);
    el.classList.add('is-visible');
    el.classList.remove('scene-hidden');
  }

  function hide() {
    visible = false;
    highlightRow(-1);
    el.classList.remove('is-visible');
  }

  return { el, show, hide, setLocal, update };
}
