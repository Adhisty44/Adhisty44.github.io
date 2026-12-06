import gsap from 'gsap';
import profile from '../data/profile.json';
import { renderProfileTab, renderSkillsTab, renderQuestsTab } from './characterTabs.js';

interface ScenePanel {
  el: HTMLElement;
  show: () => void;
  hide: () => void;
  setLocal: (local: number) => void;
}

/**
 * Scene 1 — Character Sheet (WEB.md §7.1). Slides in from the right; tabs
 * auto-switch across scroll thirds while manual clicks win until the scene
 * re-enters. XP bar animates in.
 */
export function createCharacterScene(container: HTMLElement): ScenePanel {
  const xpPct = Math.min(100, Math.round((profile.xp.current / profile.xp.max) * 100));
  // Portrait: use profile.avatar (public/assets/avatar.jpg). Resolve against Vite's
  // BASE_URL so it loads in both `npm run dev` and `npm run build`.
  const rawAvatar = (profile as { avatar?: string }).avatar || '/assets/avatar.jpg';
  const avatarSrc = rawAvatar.startsWith('/')
    ? `${(import.meta.env.BASE_URL || '/').replace(/\/+$/, '')}/${rawAvatar.replace(/^\//, '')}`
    : rawAvatar;
  const el = document.createElement('div');
  el.className = 'scene-panel scene-panel--right scene-panel--character';
  el.innerHTML = `
    <div class="scene-card">
      <div class="scene-card__head"><span>★ CHARACTER SHEET</span></div>
      <div class="scene-portrait">
        <div class="scene-portrait__avatar">
          <img class="char-avatar-img" src="${avatarSrc}" alt="${profile.name}" />
          <span class="scene-portrait__monogram" aria-hidden="true">AW</span>
        </div>
        <div class="scene-portrait__info">
          <h2>${profile.name}</h2>
          <p class="scene-role">${profile.role}</p>
          <div class="scene-xp">
            <span class="cz-chip cz-pill">LV. ${profile.level}</span>
            <div class="scene-xp__bar"><i></i></div>
          </div>
        </div>
      </div>
      <nav class="scene-tabs" role="tablist">
        <button data-tab="0" class="is-active" role="tab">Profil</button>
        <button data-tab="1" role="tab">Skill</button>
        <button data-tab="2" role="tab">Quest</button>
      </nav>
      <div class="scene-card__body"></div>
    </div>
  `;
  container.appendChild(el);

  // Graceful avatar fallback — if the image fails to load, hide the <img> and
  // let the styled "AW" monogram show through the enlarged framed portrait box.
  const avatarImg = el.querySelector<HTMLImageElement>('.char-avatar-img');
  if (avatarImg) {
    const useMonogram = () => { avatarImg.style.display = 'none'; };
    avatarImg.addEventListener('error', useMonogram);
    if (avatarImg.complete && avatarImg.naturalWidth === 0) useMonogram();
  }

  const body = el.querySelector('.scene-card__body') as HTMLElement;
  const tabs = [...el.querySelectorAll<HTMLButtonElement>('.scene-tabs button')];
  const renderers = [renderProfileTab, renderSkillsTab, renderQuestsTab];
  const xpFill = el.querySelector('.scene-xp__bar i') as HTMLElement;
  el.style.setProperty('--xp', `${xpPct}%`);

  let activeTab = 0;
  let manualLock = false;
  let lastThird = -1;

  function selectTab(idx: number) {
    activeTab = idx;
    tabs.forEach((b, i) => b.classList.toggle('is-active', i === idx));
    body.replaceChildren(renderers[idx]());
  }

  tabs.forEach((b, i) =>
    b.addEventListener('click', () => {
      manualLock = true;
      selectTab(i);
    })
  );

  function setLocal(local: number) {
    const third = Math.min(2, Math.floor(local * 3));
    if (third !== lastThird) {
      lastThird = third;
      if (!manualLock) selectTab(third);
    }
  }

  function show() {
    manualLock = false;
    lastThird = -1;
    selectTab(activeTab);
    el.classList.add('is-visible');
    el.classList.remove('scene-hidden');
    gsap.fromTo(xpFill, { width: '0%' }, { width: `${xpPct}%`, duration: 1, ease: 'power2.out', delay: 0.25 });
  }

  function hide() {
    el.classList.remove('is-visible');
  }

  return { el, show, hide, setLocal };
}
