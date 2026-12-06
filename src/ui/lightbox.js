import { state } from '../core/state.js';

let keyHandler = null;

export function closeLightbox() {
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  document.getElementById('modal-root').innerHTML = '';
  state.modalOpen = false;
}

export function openLightbox(items, startIndex = 0, { kind = 'bed' } = {}) {
  if (!items?.length) return;
  closeLightbox();
  state.modalOpen = true;
  let idx = ((startIndex % items.length) + items.length) % items.length;

  const backdrop = document.createElement('div');
  backdrop.className = 'cz-backdrop';

  function render() {
    const item = items[idx];
    const badge = item.category || item.type || kind;
    const certExtra = kind === 'cert'
      ? `<p class="cz-lb__issuer">Penerbit: <strong>${item.issuer || '-'}</strong></p>
         ${item.url && item.url !== '#' ? `<a class="cz-btn" href="${item.url}" target="_blank" rel="noopener">Lihat kredensial ↗</a>` : ''}`
      : `<p class="cz-lb__caption">${item.caption || ''}</p><p class="cz-lb__story">${item.story || ''}</p>`;

    backdrop.innerHTML = `
      <div class="cz-lightbox" role="dialog" aria-modal="true">
        <div class="cz-lb__media">
          <div class="cz-lb__frame"><img src="${item.image}" alt="${item.title}" /></div>
          <div class="cz-lb__nav">
            <button class="cz-btn" id="cz-lb-prev" aria-label="Sebelumnya">◀</button>
            <span class="cz-chip">${idx + 1}/${items.length}</span>
            <button class="cz-btn" id="cz-lb-next" aria-label="Berikutnya">▶</button>
          </div>
        </div>
        <div class="cz-card cz-lb__info">
          <div class="cz-lb__head">
            <span class="cz-chip">${badge}</span>
            <button class="cz-btn" id="cz-lb-close" aria-label="Tutup lightbox">×</button>
          </div>
          <h2>${item.title}</h2>
          <div class="cz-lb__date">${item.date || ''}</div>
          ${certExtra}
        </div>
      </div>
    `;

    const img = backdrop.querySelector('img');
    img.addEventListener('error', () => {
      const ph = document.createElement('div');
      ph.className = 'cz-lb__placeholder';
      ph.textContent = item.title;
      img.replaceWith(ph);
    });
    backdrop.querySelector('#cz-lb-prev').addEventListener('click', () => step(-1));
    backdrop.querySelector('#cz-lb-next').addEventListener('click', () => step(1));
    backdrop.querySelector('#cz-lb-close').addEventListener('click', closeLightbox);
  }

  function step(dir) {
    idx = (idx + dir + items.length) % items.length;
    render();
  }

  backdrop.addEventListener('click', (ev) => {
    if (ev.target === backdrop) closeLightbox();
  });
  keyHandler = (ev) => {
    if (ev.key === 'Escape') closeLightbox();
    else if (ev.key === 'ArrowLeft') step(-1);
    else if (ev.key === 'ArrowRight') step(1);
  };
  window.addEventListener('keydown', keyHandler);

  render();
  document.getElementById('modal-root').replaceChildren(backdrop);
}
