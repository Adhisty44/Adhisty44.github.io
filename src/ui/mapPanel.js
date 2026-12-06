import gsap from 'gsap';
import mapData from '../data/map.json';
import { emit } from '../core/events.js';

const TYPES = [
  { key: 'all', label: 'Semua' },
  { key: 'home', label: 'Asal' },
  { key: 'education', label: 'Edukasi' },
  { key: 'competition', label: 'Kompetisi' },
  { key: 'collab', label: 'Kolaborasi' },
];

export function showMapPanel() {
  hideMapPanel();
  const root = document.getElementById('panel-root');
  let filter = 'all';
  let activePin = mapData.pins[0] || null;

  const panel = document.createElement('div');
  panel.className = 'cz-card cz-map';

  function render() {
    const chips = TYPES.map((t) =>
      `<button class="cz-chip cz-map__filter${filter === t.key ? ' is-active' : ''}" data-type="${t.key}">${t.label}</button>`
    ).join('');

    const stageBg = mapData.image
      ? `<img src="${mapData.image}" alt="${mapData.title}" class="cz-map__img" />`
      : `<svg viewBox="0 0 100 70" class="cz-map__svg" aria-hidden="true">
          <rect width="100" height="70" fill="#7FB3C9"/>
          <path d="M10,18 Q26,15 40,18 M56,58 Q70,55 86,58" fill="none" stroke="rgba(255,255,255,0.26)" stroke-width="1" stroke-linecap="round"/>
          <path d="M9,44 Q14,34 24,36 Q36,40 46,41 Q56,38 64,42 Q71,48 77,45 Q85,50 91,54 Q94,59 88,61 Q74,60 61,56 Q43,53 27,51 Q14,49 9,44 Z" fill="var(--cz-sage)" stroke="var(--cz-line)" stroke-width="0.9" stroke-linejoin="round"/>
          <path d="M74,35 Q80,32 87,34 Q89,38 82,40 Q75,41 74,35 Z" fill="var(--cz-sage)" stroke="var(--cz-line)" stroke-width="0.9" stroke-linejoin="round"/>
        </svg>`;

    const pins = mapData.pins
      .filter((p) => filter === 'all' || p.type === filter)
      .map((p) => `<button class="cz-pin cz-pin--${p.type}${activePin?.id === p.id ? ' is-active' : ''}" style="left:${p.x}%;top:${p.y}%" data-id="${p.id}" aria-label="${p.label}"></button>`)
      .join('');

    const detail = activePin
      ? `<div class="cz-map__detail">
          <div class="cz-map__dhead"><strong>${activePin.label}</strong><span class="cz-chip">${activePin.year} · ${activePin.type}</span></div>
          <p>${activePin.desc}</p>
        </div>`
      : '';

    panel.innerHTML = `
      <div class="cz-sheet__head">
        <span>★ ${mapData.title}</span>
        <button class="cz-btn cz-sheet__close" aria-label="Tutup peta">×</button>
      </div>
      <div class="cz-map__filters">${chips}</div>
      <div class="cz-map__stage">${stageBg}${pins}</div>
      ${detail}
    `;

    panel.querySelector('.cz-sheet__close').addEventListener('click', () => emit('view:reset'));
    panel.querySelectorAll('.cz-map__filter').forEach((btn) => {
      btn.addEventListener('click', () => {
        filter = btn.dataset.type;
        render();
      });
    });
    panel.querySelectorAll('.cz-pin').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePin = mapData.pins.find((p) => p.id === btn.dataset.id) || null;
        render();
      });
    });
  }

  render();
  root.replaceChildren(panel);
  gsap.from(panel, { x: 48, opacity: 0, duration: 0.5, ease: 'power2.out' });
}

export function hideMapPanel() {
  document.getElementById('panel-root').innerHTML = '';
}
