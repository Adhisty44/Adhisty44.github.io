import profile from '../data/profile.json';

export function renderProfileTab() {
  const wrap = document.createElement('div');
  wrap.className = 'cz-tab';
  const flags = profile.highlights.map((h) => `<span class="cz-chip">[FLAG: ${h}]</span>`).join('');
  wrap.innerHTML = `
    <div class="cz-dialog">${profile.bio}</div>
    <div class="cz-meta">
      <div><strong>Role:</strong> ${profile.role}</div>
      <div><strong>Lokasi:</strong> ${profile.location}</div>
      <div><strong>Institusi:</strong> ${profile.institution}</div>
    </div>
    <div class="cz-flags">${flags}</div>
  `;
  return wrap;
}

export function renderSkillsTab() {
  const wrap = document.createElement('div');
  wrap.className = 'cz-tab';
  const fills = [];

  for (const s of profile.stats) {
    const row = document.createElement('div');
    row.className = 'cz-stat';
    row.innerHTML = `
      <div class="cz-stat__head"><span>${s.label}</span><span>${s.value}/100</span></div>
      <div class="cz-bar"><div class="cz-bar__fill" style="width:0%;background:var(--cz-${s.color})"></div></div>
      <div class="cz-stat__desc">${s.desc}</div>
    `;
    fills.push({ el: row.querySelector('.cz-bar__fill'), val: s.value });
    wrap.appendChild(row);
  }

  requestAnimationFrame(() => {
    for (const f of fills) f.el.style.width = `${f.val}%`;
  });
  return wrap;
}

export function renderQuestsTab() {
  const wrap = document.createElement('div');
  wrap.className = 'cz-tab';
  for (const q of profile.quests) {
    const item = document.createElement('div');
    item.className = `cz-quest${q.done ? ' is-done' : ''}`;
    item.innerHTML = `
      <span class="cz-quest__mark">${q.done ? '✓' : '○'}</span>
      <div><strong>${q.title}</strong><p>${q.desc}</p></div>
    `;
    wrap.appendChild(item);
  }
  return wrap;
}
