import { lenis } from '../scroll/lenis';
import type { Scene } from '../state/store';
import { TOUR_VH, TOUR_TOTAL_VH } from '../config/cameraStops';

interface RailItem {
  id: Scene;
  label: string;
  vh: number; // scroll offset in vh (hero = -1 → handled by onHome)
}

const RAIL: RailItem[] = [
  { id: 'hero', label: 'Hero', vh: -1 },
  { id: 'character', label: 'Karakter', vh: TOUR_VH[0] },
  { id: 'shelf', label: 'Project', vh: TOUR_VH[1] },
  { id: 'experience', label: 'Pengalaman', vh: TOUR_VH[2] },
  { id: 'certs', label: 'Sertifikat', vh: TOUR_VH[3] },
  { id: 'laptop', label: 'Kontak', vh: TOUR_VH[4] },
];

export function createProgressRail({ onHome }: { onHome: () => void }): {
  el: HTMLElement;
  setActive: (scene: Scene) => void;
  show: (v: boolean) => void;
} {
  let el = document.getElementById('progress-rail') as HTMLElement | null;
  if (!el) {
    el = document.createElement('nav');
    el.id = 'progress-rail';
    document.body.appendChild(el);
  }
  el.className = 'progress-rail is-hidden';
  el.setAttribute('aria-label', 'Navigasi scene');
  el.innerHTML = RAIL.map(
    (r) =>
      `<button class="rail-dot" data-id="${r.id}" aria-label="${r.label}"><span class="rail-dot__label">${r.label}</span></button>`
  ).join('');

  el.querySelectorAll<HTMLButtonElement>('.rail-dot').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id as Scene;
      if (id === 'hero') {
        onHome();
        return;
      }
      const item = RAIL.find((r) => r.id === id);
      if (!item) return;
      const totalVH = window.innerWidth < 640 ? 500 : TOUR_TOTAL_VH;
      const px = (item.vh / TOUR_TOTAL_VH) * window.innerHeight * (totalVH / 100);
      lenis.scrollTo(px, { duration: 1.1 });
    });
  });

  function setActive(scene: Scene) {
    el.querySelectorAll<HTMLButtonElement>('.rail-dot').forEach((b) => {
      b.classList.toggle('is-active', b.dataset.id === scene);
    });
  }

  function show(v: boolean) {
    el.classList.toggle('is-hidden', !v);
  }

  return { el, setActive, show };
}
