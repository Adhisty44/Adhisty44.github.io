import { DOMAINS } from '../data/layout.js';
import { state } from '../core/state.js';

let escHandler = null;

export function closeProjectModal() {
  if (escHandler) {
    window.removeEventListener('keydown', escHandler);
    escHandler = null;
  }
  document.getElementById('modal-root').innerHTML = '';
  state.modalOpen = false;
}

export function openProjectModal(project) {
  if (!project) return;
  closeProjectModal();
  state.modalOpen = true;

  const dom = DOMAINS.find((d) => d.key === project.domain) || { label: project.domain, color: '#E07A3F' };
  const metrics = (project.metrics || [])
    .map((m) => `<div class="cz-metric"><span>${m.label}</span><strong>${m.value}</strong></div>`)
    .join('');
  const tags = (project.tags || []).map((t) => `<span class="cz-chip">${t}</span>`).join('');
  // Prefer the extended schema (repoUrl / demoUrl); fall back to legacy links.
  const repoUrl = project.repoUrl
    || (project.links?.repo && project.links.repo !== '#' ? project.links.repo : '');
  const demoUrl = project.demoUrl
    || (project.links?.demo && project.links.demo !== '#' ? project.links.demo : '');
  const repoBtn = repoUrl
    ? `<a class="cz-action cz-action--primary" href="${repoUrl}" target="_blank" rel="noopener noreferrer">Lihat Repository ↗</a>` : '';
  const demoBtn = demoUrl
    ? `<a class="cz-action cz-action--secondary" href="${demoUrl}" target="_blank" rel="noopener noreferrer">Live Demo ↗</a>` : '';

  const backdrop = document.createElement('div');
  backdrop.className = 'cz-backdrop';
  backdrop.innerHTML = `
    <div class="cz-card cz-project" role="dialog" aria-modal="true">
      <div class="cz-project__head">
        <h2>${project.title}</h2>
        <button class="cz-btn" id="cz-proj-close" aria-label="Tutup modal">×</button>
      </div>
      <div class="cz-project__chips">
        <span class="cz-chip">${project.year}</span>
        <span class="cz-chip" style="background:${dom.color};color:#FAF3E8">${dom.label}</span>
      </div>
      <p class="cz-project__summary">${project.summary}</p>
      <div class="cz-project__sec">
        <h3>Arsitektur / Metode</h3>
        <p>${project.method}</p>
      </div>
      <div class="cz-metrics">${metrics}</div>
      <div class="cz-project__chips">${tags}</div>
      ${repoBtn || demoBtn ? `<div class="cz-project__actions">${repoBtn}${demoBtn}</div>` : ''}
    </div>
  `;

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeProjectModal();
  });
  backdrop.querySelector('#cz-proj-close').addEventListener('click', closeProjectModal);
  // Action links must open in a new tab WITHOUT triggering the backdrop close.
  const actions = backdrop.querySelector('.cz-project__actions');
  if (actions) actions.addEventListener('click', (ev) => ev.stopPropagation());
  escHandler = (ev) => { if (ev.key === 'Escape') closeProjectModal(); };
  window.addEventListener('keydown', escHandler);

  document.getElementById('modal-root').replaceChildren(backdrop);
}

/** Category list modal: shows all projects for a shelf, each opens the detail. */
export function openProjectList(list, title) {
  closeProjectModal();
  state.modalOpen = true;

  const items = (list || [])
    .map(
      (p) => `<button type="button" class="cz-projlist__item" data-id="${p.id}">
        <strong>${p.title}</strong>
        <span>${p.year}${p.tags && p.tags.length ? ' · ' + p.tags.slice(0, 2).join(', ') : ''}</span>
      </button>`
    )
    .join('');

  const backdrop = document.createElement('div');
  backdrop.className = 'cz-backdrop';
  backdrop.innerHTML = `
    <div class="cz-card cz-projlist" role="dialog" aria-modal="true">
      <div class="cz-project__head">
        <h2>${title || 'Daftar Proyek'}</h2>
        <button class="cz-btn" id="cz-projlist-close" aria-label="Tutup daftar proyek">×</button>
      </div>
      <div class="cz-projlist__grid">${items || '<p>Tidak ada proyek pada kategori ini.</p>'}</div>
    </div>
  `;

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeProjectModal();
  });
  backdrop.querySelector('#cz-projlist-close').addEventListener('click', closeProjectModal);
  backdrop.querySelectorAll('.cz-projlist__item').forEach((b) =>
    b.addEventListener('click', () => {
      const p = (list || []).find((x) => x.id === b.dataset.id);
      if (p) openProjectModal(p);
    })
  );

  escHandler = (ev) => {
    if (ev.key === 'Escape') closeProjectModal();
  };
  window.addEventListener('keydown', escHandler);
  document.getElementById('modal-root').replaceChildren(backdrop);
}
