import { store, type Scene } from '../state/store';
import { state } from '../core/state.js';
import { on } from '../core/events.js';

/**
 * Bottom navigation dock for the guided tour.
 *
 * This module does NOT intercept wheel/touch. Native (Lenis) scroll drives the
 * camera exactly as in the original build. The Prev/Next buttons, section pills
 * and shelf category buttons only ever perform a smooth NATIVE scroll
 * (`window.scrollTo({ behavior: 'smooth' })`) to a section's position — they
 * never fight or override native scroll events.
 */

const TOTAL_VH = 700;
const SHELF_START = 120 / TOTAL_VH;
const SHELF_END = 300 / TOTAL_VH;
const SHELF_TAIL = 0.88; // mirrors cameraRig SHELF_HOLD / timeline SHELF_TAIL
const TIERS = 6;

interface Section {
  scene: Scene;
  progress: number;
}

// A section = the scroll position where that scene's camera stop begins.
const SECTIONS: Section[] = [
  { scene: 'character', progress: 0 },
  { scene: 'shelf', progress: SHELF_START },
  { scene: 'experience', progress: 300 / TOTAL_VH },
  { scene: 'certs', progress: 440 / TOTAL_VH },
  { scene: 'laptop', progress: 560 / TOTAL_VH },
];

const PILLS: { scene: Scene; label: string }[] = [
  { scene: 'hero', label: 'Home' },
  { scene: 'character', label: 'Profil' },
  { scene: 'shelf', label: 'Karya' },
  { scene: 'experience', label: 'Galeri' },
  { scene: 'certs', label: 'Sertifikat' },
  { scene: 'laptop', label: 'Kontak' },
];

function progressToPx(progress: number): number {
  const totalVH = window.innerWidth < 640 ? 500 : TOTAL_VH;
  return progress * window.innerHeight * (totalVH / 100);
}

// Native smooth scroll to a tour progress (Lenis syncs to the native scroll).
function smoothScrollToProgress(progress: number): void {
  const top = Math.max(0, progressToPx(progress));
  window.scrollTo({ top, behavior: 'smooth' });
}

// Shelf tier (0..5) centre -> progress within the shelf's scroll window so the
// camera pans to that row.
function shelfTierProgress(tier: number): number {
  const t = Math.max(0, Math.min(TIERS - 1, tier));
  const local = ((t + 0.5) / TIERS) * SHELF_TAIL;
  return SHELF_START + local * (SHELF_END - SHELF_START);
}

export function initSceneNav({ onHome }: { onHome: () => void }): HTMLElement {
  const nav = document.createElement('nav');
  nav.className = 'scene-nav is-hidden';
  nav.setAttribute('aria-label', 'Navigasi scene');
  nav.innerHTML = `
    <button type="button" class="scene-nav__step" data-step="-1" aria-label="Scene sebelumnya">← Prev</button>
    <div class="scene-nav__pills" role="tablist">
      ${PILLS.map(
        (p) =>
          `<button type="button" class="scene-nav__pill" role="tab" data-scene="${p.scene}">${p.label}</button>`
      ).join('')}
    </div>
    <button type="button" class="scene-nav__step" data-step="1" aria-label="Scene berikutnya">Next →</button>
  `;
  document.body.appendChild(nav);

  const pills = [...nav.querySelectorAll<HTMLButtonElement>('.scene-nav__pill')];
  const isTour = () => store.get().mode === 'SCROLL_TOUR';

  function currentSectionIndex(): number {
    const sc = store.get().activeScene;
    const i = SECTIONS.findIndex((s) => s.scene === sc);
    return i < 0 ? 0 : i;
  }

  function step(dir: number): void {
    if (state.modalOpen || !isTour()) return;
    const i = currentSectionIndex();
    const j = Math.max(0, Math.min(SECTIONS.length - 1, i + dir));
    if (j === i) return;
    smoothScrollToProgress(SECTIONS[j].progress);
  }

  function jumpScene(scene: Scene): void {
    if (state.modalOpen) return;
    if (scene === 'hero') {
      onHome();
      return;
    }
    if (!isTour()) return;
    const sec = SECTIONS.find((s) => s.scene === scene);
    if (sec) smoothScrollToProgress(sec.progress);
  }

  function jumpShelfTier(tier: number): void {
    if (!isTour()) return;
    smoothScrollToProgress(shelfTierProgress(tier));
  }

  // ---- Dock buttons ----
  nav.querySelectorAll<HTMLButtonElement>('.scene-nav__step').forEach((btn) => {
    btn.addEventListener('click', () => step(Number(btn.dataset.step)));
  });
  pills.forEach((p) => {
    p.addEventListener('click', () => jumpScene(p.dataset.scene as Scene));
  });

  // ---- Sync active highlight + visibility from the store ----
  function syncActive(): void {
    const sc = store.get().activeScene;
    pills.forEach((p) => p.classList.toggle('is-active', p.dataset.scene === sc));
  }
  store.subscribe((next) => {
    syncActive();
    nav.classList.toggle('is-hidden', next.mode !== 'SCROLL_TOUR');
  });
  syncActive();

  // Hide whenever a full-screen detail modal is open.
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) {
    const obs = new MutationObserver(() => {
      nav.classList.toggle('is-modal', modalRoot.childElementCount > 0);
    });
    obs.observe(modalRoot, { childList: true });
  }

  // Shelf category buttons → smooth native scroll to that shelf tier.
  on('shelf:tier', (p: { index?: number } = {}) => {
    if (typeof p.index === 'number') jumpShelfTier(p.index);
  });

  return nav;
}
