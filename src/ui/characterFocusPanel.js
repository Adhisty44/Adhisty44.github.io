import gsap from 'gsap';
import profile from '../data/profile.json';
import { emit } from '../core/events.js';
import { renderProfileTab, renderSkillsTab, renderQuestsTab } from './characterTabs.js';

let keyHandler = null;

export function showCharacterPanel() {
  const root = document.getElementById('panel-root');
  hideCharacterPanel();

  const xpPct = Math.min(100, Math.round((profile.xp.current / profile.xp.max) * 100));
  // Resolve the avatar against Vite's BASE_URL (works in dev & build).
  const rawAvatar = profile.avatar || '/assets/avatar.jpg';
  const avatarSrc = rawAvatar.startsWith('/')
    ? `${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/${rawAvatar.replace(/^\//, '')}`
    : rawAvatar;
  const panel = document.createElement('div');
  panel.className = 'cz-card cz-sheet';
  panel.innerHTML = `
    <div class="cz-sheet__head">
      <span>★ CHARACTER SHEET</span>
      <button class="cz-btn cz-sheet__close" aria-label="Tutup panel">×</button>
    </div>
    <div class="cz-portrait">
      <img class="cz-avatar" src="${avatarSrc}" alt="${profile.name}" />
      <div class="cz-portrait__info">
        <h2>${profile.name}</h2>
        <p>${profile.role}</p>
        <div class="cz-xp-row">
          <span class="cz-chip cz-pill">LV. ${profile.level}</span>
          <div class="cz-bar"><div class="cz-bar__fill" style="width:${xpPct}%;background:var(--cz-gold)"></div></div>
        </div>
      </div>
    </div>
    <nav class="cz-menu">
      <button class="cz-menu__item is-active" data-tab="0">[1] Profil (tekan 1)</button>
      <button class="cz-menu__item" data-tab="1">[2] Skill (tekan 2)</button>
      <button class="cz-menu__item" data-tab="2">[3] Quest (tekan 3)</button>
    </nav>
    <div class="cz-sheet__body"></div>
  `;

  const img = panel.querySelector('.cz-avatar');
  img.addEventListener('error', () => {
    const fallback = document.createElement('div');
    fallback.className = 'cz-avatar cz-avatar--fallback';
    fallback.textContent = profile.name.slice(0, 2).toUpperCase();
    img.replaceWith(fallback);
  });

  panel.querySelector('.cz-sheet__close').addEventListener('click', () => emit('view:reset'));

  const body = panel.querySelector('.cz-sheet__body');
  const btns = [...panel.querySelectorAll('.cz-menu__item')];
  const renderers = [renderProfileTab, renderSkillsTab, renderQuestsTab];

  function selectTab(idx) {
    btns.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    body.replaceChildren(renderers[idx]());
  }

  btns.forEach((b, i) => b.addEventListener('click', () => selectTab(i)));
  keyHandler = (ev) => {
    if (ev.key === '1' || ev.key === '2' || ev.key === '3') selectTab(Number(ev.key) - 1);
  };
  window.addEventListener('keydown', keyHandler);

  selectTab(0);
  root.replaceChildren(panel);
  gsap.from(panel, { x: 48, opacity: 0, duration: 0.5, ease: 'power2.out' });
}

export function hideCharacterPanel() {
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  document.getElementById('panel-root').innerHTML = '';
}
