import gsap from 'gsap';
import gallery from '../data/gallery.json';
import { store } from '../state/store';

const TYPE_LABEL: Record<string, string> = {
  internship: 'Magang',
  competition: 'Kompetisi',
  research: 'Riset',
  training: 'Pelatihan',
};
const ORDER = ['g2', 'g1', 'g3', 'g4', 'g5'];

interface ScenePanel {
  el: HTMLElement;
  show: () => void;
  hide: () => void;
  forceHide: () => void;
  setLocal: (local: number) => void;
}

/** Scene 3 — Experience (WEB.md §7.3). Sequential cards + vertical timeline. */
export function createExperienceScene(container: HTMLElement): ScenePanel {
  const items = ORDER.map((id) => gallery.items.find((it) => it.id === id)!).filter(Boolean);

  const el = document.createElement('div');
  el.className = 'scene-panel scene-panel--right scene-panel--experience';
  el.innerHTML = `
    <div class="scene-card">
      <div class="scene-card__head"><span>★ PENGALAMAN</span></div>
      <ol class="timeline">
        ${items
          .map(
            (it, i) => `
          <li class="timeline__item" data-i="${i}">
            <span class="timeline__dot"></span>
            <div class="timeline__body">
              <div class="timeline__meta">
                <span class="cz-chip">${TYPE_LABEL[it.category] || it.category}</span>
                <span class="timeline__date">${it.date}</span>
              </div>
              <h3>${it.title}</h3>
              <p class="timeline__cap">${it.caption || ''}</p>
              <p class="timeline__story">${it.story || ''}</p>
            </div>
          </li>`
          )
          .join('')}
      </ol>
    </div>
  `;
  container.appendChild(el);

  const rows = [...el.querySelectorAll<HTMLElement>('.timeline__item')];
  const card = el.querySelector('.scene-card') as HTMLElement | null;
  let visible = false;
  let activeIdx = -1;

  // Clickable timeline entries — set the active entry and smooth-scroll it into
  // view *inside the card* (never touches the page / tour scroll).
  rows.forEach((row, i) => {
    row.addEventListener('click', () => {
      setActive(i);
      if (!card) return;
      const cardRect = card.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      card.scrollTo({ top: card.scrollTop + (rowRect.top - cardRect.top) - 12, behavior: 'smooth' });
    });
  });

  function setActive(idx: number) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    rows.forEach((r, i) => {
      const on = i <= idx;
      r.classList.toggle('is-revealed', on);
      r.classList.toggle('is-active', i === idx);
    });
    const active = rows[idx];
    if (active && visible) {
      active.animate?.([{ opacity: 0.3 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' });
    }
  }

  function setLocal(local: number) {
    if (!visible) return;
    const idx = Math.max(0, Math.min(items.length - 1, Math.floor(local * items.length)));
    setActive(idx);
  }

  function show() {
    visible = true;
    activeIdx = -1;
    el.style.display = '';
    el.classList.remove('scene-hidden');
    rows.forEach((r) => {
      r.classList.remove('is-revealed', 'is-active');
    });
    el.classList.add('is-visible');
    el.classList.remove('scene-hidden');
  }

  function hide() {
    visible = false;
    el.classList.remove('is-visible');
  }

  // Hard, immediate hide (no fade) — used so the Experience panel can never
  // linger over the Certificates scene after a direct jump.
  function forceHide() {
    if (el.style.display === 'none') return; // already fully hidden → no work
    visible = false;
    el.classList.remove('is-visible');
    el.classList.add('scene-hidden');
    el.style.display = 'none';
  }

  // Whenever the active scene is not 'experience', make absolutely sure the
  // panel is hidden (covers direct jumps that skip setActiveScene's prev-hide).
  let lastScene = store.get().activeScene;
  store.subscribe((next) => {
    if (next.activeScene === lastScene) return;
    lastScene = next.activeScene;
    if (next.activeScene !== 'experience') forceHide();
  });

  return { el, show, hide, forceHide, setLocal };
}
