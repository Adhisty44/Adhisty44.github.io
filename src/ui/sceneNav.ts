import { store, type Scene } from '../state/store';
import { state } from '../core/state.js';
import { emit } from '../core/events.js';

/**
 * Bottom navigation dock + step-locked scroll/swipe.
 *
 * - Prev / Next step exactly ONE camera stop per gesture (camera-transition lock).
 * - Pills jump straight to Home / Profil / Karya / Galeri / Sertifikat / Kontak.
 * - One wheel flick or vertical touch swipe advances a single stop (over the whole
 *   viewport, unless a modal is open) so the camera never overshoots.
 */

const ORDER: Scene[] = ['hero', 'character', 'shelf', 'experience', 'certs', 'laptop'];
const PILLS: { scene: Scene; label: string }[] = [
  { scene: 'hero', label: 'Home' },
  { scene: 'character', label: 'Profil' },
  { scene: 'shelf', label: 'Karya' },
  { scene: 'experience', label: 'Galeri' },
  { scene: 'certs', label: 'Sertifikat' },
  { scene: 'laptop', label: 'Kontak' },
];

const WHEEL_THRESHOLD = 40; // accumulated wheel px before one step
const SWIPE_THRESHOLD = 40; // vertical touch px before one step
const MIN_STEP_GAP = 320; // ms, swallow post-arrival momentum

export function initSceneNav({ onHome }: { onHome: () => void }): HTMLElement {
  let pending: Scene | null = null;
  let pendingTimer: number | null = null;
  let lastStepAt = 0;
  let wheelAccum = 0;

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

  function clearPending() {
    pending = null;
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      pendingTimer = null;
    }
  }

  function syncActive() {
    const sc = store.get().activeScene;
    pills.forEach((p) => p.classList.toggle('is-active', p.dataset.scene === sc));
  }

  function goTo(scene: Scene) {
    if (scene === 'hero') {
      onHome();
      return;
    }
    emit('scene:jump', { scene });
  }

  // Advance exactly one stop (with a camera-transition lock so a single flick or
  // swipe can never skip multiple stops).
  function step(dir: number) {
    if (state.modalOpen) return;
    if (store.get().mode !== 'SCROLL_TOUR') return;
    if (pending) return;
    const now = performance.now();
    if (now - lastStepAt < MIN_STEP_GAP) return;

    const i = ORDER.indexOf(store.get().activeScene);
    const from = i < 0 ? 0 : i;
    const to = Math.max(0, Math.min(ORDER.length - 1, from + dir));
    if (to === from) return;

    const target = ORDER[to];
    lastStepAt = now;
    pending = target;
    if (pendingTimer) clearTimeout(pendingTimer);
    // Fallback unlock in case the arrival event is missed.
    pendingTimer = window.setTimeout(clearPending, 1700);
    goTo(target);
  }

  // ---- Dock buttons ----
  nav.querySelectorAll<HTMLButtonElement>('.scene-nav__step').forEach((btn) => {
    btn.addEventListener('click', () => step(Number(btn.dataset.step)));
  });
  pills.forEach((p) => {
    p.addEventListener('click', () => {
      clearPending();
      lastStepAt = performance.now();
      goTo(p.dataset.scene as Scene);
    });
  });

  // ---- Store sync: active highlight, visibility, unlock on arrival ----
  store.subscribe((next) => {
    syncActive();
    nav.classList.toggle('is-hidden', next.mode !== 'SCROLL_TOUR');
    if (pending && next.activeScene === pending) clearPending();
  });
  syncActive();

  // Hide whenever a full-screen detail modal is open (#modal-root has children).
  const modalRoot = document.getElementById('modal-root');
  if (modalRoot) {
    const obs = new MutationObserver(() => {
      nav.classList.toggle('is-modal', modalRoot.childElementCount > 0);
    });
    obs.observe(modalRoot, { childList: true });
  }

  // ---- Step-locked wheel (one stop per flick) ----
  function inUi(target: EventTarget | null): boolean {
    return (
      target instanceof Element &&
      !!target.closest('.scene-panel, #panel-root, #modal-root, .scene-nav')
    );
  }

  function onWheel(ev: WheelEvent): void {
    if (state.modalOpen || store.get().mode !== 'SCROLL_TOUR') return;
    // Interacting inside a panel/dock → let it scroll/read normally.
    if (inUi(ev.target)) return;
    // On the scene backdrop → take over so Lenis/native can't overshoot.
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (pending) return;
    wheelAccum += ev.deltaY;
    if (Math.abs(wheelAccum) < WHEEL_THRESHOLD) return;
    const dir = wheelAccum > 0 ? 1 : -1;
    wheelAccum = 0;
    step(dir);
  }

  // ---- Step-locked vertical touch swipe ----
  let touchStartY: number | null = null;
  function onTouchStart(ev: TouchEvent): void {
    if (state.modalOpen || store.get().mode !== 'SCROLL_TOUR' || inUi(ev.target)) {
      touchStartY = null;
      return;
    }
    touchStartY = ev.touches[0]?.clientY ?? null;
  }
  function onTouchMove(ev: TouchEvent): void {
    if (touchStartY == null) return;
    if (state.modalOpen || store.get().mode !== 'SCROLL_TOUR') return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }
  function onTouchEnd(ev: TouchEvent): void {
    const start = touchStartY;
    touchStartY = null;
    if (start == null) return;
    if (state.modalOpen || store.get().mode !== 'SCROLL_TOUR') return;
    const endY = ev.changedTouches[0]?.clientY ?? start;
    const dy = endY - start;
    if (Math.abs(dy) < SWIPE_THRESHOLD) return;
    step(dy < 0 ? 1 : -1);
  }

  window.addEventListener('wheel', onWheel, { passive: false, capture: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
  window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
  window.addEventListener('touchend', onTouchEnd, { passive: true, capture: true });

  return nav;
}
