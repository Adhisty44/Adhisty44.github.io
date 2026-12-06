import { emit, on } from '../core/events.js';
import { state } from '../core/state.js';
import { SITE } from '../data/layout.js';

export function initHUD() {
  const hud = document.getElementById('hud');
  hud.innerHTML = `
    <div class="cz-hud-tl">
      <div class="cz-badge">${SITE.title}</div>
      <button class="cz-iconbtn" id="cz-home-btn" aria-label="Reset view" title="Reset view">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>
        </svg>
      </button>
    </div>
    <button class="cz-switch" id="cz-theme-btn" role="switch" aria-checked="false" aria-label="Toggle night mode">☀</button>
    <div class="cz-hint" id="cz-hint">Seret: geser · Scroll: zoom · Klik benda untuk menjelajah</div>
    <button class="cz-back" id="cz-back-btn" hidden aria-label="Kembali">← Kembali (Esc)</button>
  `;

  const hint = document.getElementById('cz-hint');
  const back = document.getElementById('cz-back-btn');
  const themeBtn = document.getElementById('cz-theme-btn');

  document.getElementById('cz-home-btn').addEventListener('click', () => emit('view:reset'));
  back.addEventListener('click', () => emit('view:reset'));

  themeBtn.addEventListener('click', () => {
    const next = state.mode === 'day' ? 'night' : 'day';
    document.body.classList.toggle('night', next === 'night');
    themeBtn.setAttribute('aria-checked', String(next === 'night'));
    themeBtn.textContent = next === 'night' ? '☾' : '☀';
    emit('theme:set', { mode: next });
  });

  on('focus:enter', () => {
    hint.hidden = true;
    back.hidden = false;
  });

  on('focus:exit', () => {
    hint.hidden = false;
    back.hidden = true;
  });
}
