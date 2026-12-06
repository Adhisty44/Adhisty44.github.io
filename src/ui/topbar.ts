import { store, type Theme } from '../state/store';
import { emit } from '../core/events.js';

interface TopbarOptions {
  onHome: () => void;
}

/**
 * Editorial topbar: brand, Home [⌂] (reset to HERO_LOCKED), and Theme [☀] toggle.
 * Theme syncs the CSS token theme (data-theme) and the 3D scene (day/night).
 */
export function initTopbar({ onHome }: TopbarOptions): { el: HTMLElement } {
  let header = document.getElementById('site-topbar') as HTMLElement | null;
  if (!header) {
    header = document.createElement('header');
    header.id = 'site-topbar';
    document.body.appendChild(header);
  }
  header.className = 'topbar';
  header.innerHTML = `
    <a class="topbar__brand" href="#" aria-label="Adhistya's Room — kembali ke hero">
      <span class="topbar__logo" aria-hidden="true">A</span>
      <span class="topbar__name">Adhistya's Room</span>
    </a>
    <div class="topbar__actions">
      <button class="topbar__btn" id="tb-home" type="button" aria-label="Kembali ke Hero" title="Hero [⌂]">⌂</button>
      <button class="topbar__btn" id="tb-theme" type="button" aria-label="Ganti tema" title="Tema">☀</button>
    </div>
  `;

  const themeBtn = header.querySelector('#tb-theme') as HTMLButtonElement;

  function applyTheme(theme: Theme) {
    document.documentElement.dataset.theme = theme;
    document.body.classList.toggle('night', theme === 'dark');
    themeBtn.textContent = theme === 'dark' ? '☾' : '☀';
    themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Tema terang' : 'Tema gelap');
  }

  // Reflect theme changes; notify the 3D scene only when it actually changes.
  store.subscribe((next, prev) => {
    applyTheme(next.theme);
    if (prev.theme !== next.theme) {
      emit('theme:set', { mode: next.theme === 'dark' ? 'night' : 'day' });
    }
  });

  themeBtn.addEventListener('click', () => {
    store.toggleTheme();
  });

  const goHome = (e: Event) => {
    e.preventDefault();
    onHome();
  };
  header.querySelector('#tb-home')?.addEventListener('click', goHome);
  header.querySelector('.topbar__brand')?.addEventListener('click', goHome);

  return { el: header };
}
