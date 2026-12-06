import { on } from '../core/events.js';
import { LABELS } from '../data/layout.js';

export function initTooltip() {
  const el = document.getElementById('tooltip');

  function show(text, x, y) {
    if (!text) {
      el.hidden = true;
      return;
    }
    el.textContent = text;
    el.style.left = `${x + 14}px`;
    el.style.top = `${y + 14}px`;
    el.hidden = false;
  }

  on('hover:object', (p) => {
    if (!p || (!p.name && !p.label)) {
      el.hidden = true;
      return;
    }
    show(p.label || LABELS[p.name] || p.name, p.x, p.y);
  });

  on('book:hover', (p) => {
    if (!p?.project) {
      el.hidden = true;
      return;
    }
    show(`${p.project.title} · ${p.project.year}`, p.x, p.y);
  });
}
