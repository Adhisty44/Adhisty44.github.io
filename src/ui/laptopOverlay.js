import * as THREE from 'three';
import contacts from '../data/contacts.json';
import profile from '../data/profile.json';
import projects from '../data/projects.json';

let clockTimer = null;
let resizeHandler = null;
let mounted = false;
let activeScreen = null;
let revealTimer = null;

function positionOverlay(el, screenMesh, camera) {
  if (!screenMesh || !camera) return;
  // Refresh the current camera + mesh world matrices right before projecting so
  // the DOM overlay lands dead-centre inside the 3D laptop bezel (no vertical
  // drift / top sliver).
  camera.updateMatrixWorld(true);
  camera.updateProjectionMatrix?.();
  screenMesh.updateWorldMatrix(true, false);
  const { width = 1.0, height = 0.62 } = screenMesh.geometry?.parameters || {};
  const hw = width / 2;
  const hh = height / 2;
  const corners = [
    new THREE.Vector3(-hw, hh, 0),
    new THREE.Vector3(hw, hh, 0),
    new THREE.Vector3(-hw, -hh, 0),
    new THREE.Vector3(hw, -hh, 0),
  ];

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const c of corners) {
    screenMesh.localToWorld(c).project(camera);
    const px = (c.x * 0.5 + 0.5) * window.innerWidth;
    const py = (-c.y * 0.5 + 0.5) * window.innerHeight;
    minX = Math.min(minX, px);
    maxX = Math.max(maxX, px);
    minY = Math.min(minY, py);
    maxY = Math.max(maxY, py);
  }

  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);
  el.style.left = `${minX}px`;
  el.style.top = `${minY}px`;
  el.style.width = `${w}px`;
  el.style.height = `${h}px`;

  const screenEl = el.querySelector('.cz-os-screen');
  if (screenEl) {
    // Jangkarkan ke pojok kiri-atas sehingga layar (1000x620) ter-panjang
    // 100% ke kanan & bawah container yang sudah diproyeksikan — tanpa gap.
    screenEl.style.transformOrigin = 'top left';
    screenEl.style.transform = `scale(${w / 1000}, ${h / 620})`;
    screenEl.style.transition = 'none';
  }
}

function buildContent(el) {
  const gh = contacts.items.find((c) => c.id === 'github')?.url || 'https://github.com/';
  const li = contacts.items.find((c) => c.id === 'linkedin')?.url || 'https://linkedin.com/';
  const featured = projects.slice(0, 4);

  el.innerHTML = `
    <div class="cz-os-screen is-active">
      <div class="cz-os3d">
        <div class="cz-os3d__desktop">
          <aside class="cz-os3d__icons">
            <button class="cz-os3d__shortcut" data-tab="about"><span>👤</span><small>About</small></button>
            <button class="cz-os3d__shortcut" data-tab="projects"><span>📁</span><small>Projects</small></button>
            <button class="cz-os3d__shortcut" data-tab="experience"><span>🏆</span><small>Experience</small></button>
            <a class="cz-os3d__shortcut" href="${gh}" target="_blank" rel="noopener"><span>🐙</span><small>GitHub</small></a>
            <a class="cz-os3d__shortcut" href="${li}" target="_blank" rel="noopener"><span>💼</span><small>LinkedIn</small></a>
            <button class="cz-os3d__shortcut" data-tab="contact"><span>✉️</span><small>Contact</small></button>
          </aside>
          <section class="cz-os3d__win">
            <header class="cz-os3d__winbar">
              <div class="cz-os3d__dots"><i class="d1"></i><i class="d2"></i><i class="d3"></i></div>
              <div class="cz-os3d__url">adhistya.dev — Portfolio OS</div>
              <nav class="cz-os3d__tabs">
                <button class="cz-os3d__tab is-active" data-tab="about">About</button>
                <button class="cz-os3d__tab" data-tab="projects">Projects</button>
                <button class="cz-os3d__tab" data-tab="contact">Contact</button>
              </nav>
            </header>
            <div class="cz-os3d__body" id="cz-os3d-body"></div>
          </section>
        </div>
        <footer class="cz-os3d__dock">
          <button class="cz-os3d__start" data-tab="about">✦ Start</button>
          <div class="cz-os3d__dockapps">
            <button class="cz-os3d__dockbtn" data-tab="about" title="About">👤</button>
            <button class="cz-os3d__dockbtn" data-tab="projects" title="Projects">📁</button>
            <button class="cz-os3d__dockbtn" data-tab="contact" title="Contact">✉️</button>
          </div>
          <div class="cz-os3d__clock" id="cz-os3d-clock"></div>
        </footer>
      </div>
    </div>
  `;

  const body = el.querySelector('#cz-os3d-body');
  const contactCards = contacts.items.map((it) => `
    <a class="cz-os3d__card" href="${it.url}" target="_blank" rel="noopener">
      <span class="cz-os3d__glyph" style="background:var(--cz-${it.color === 'ink' ? 'line' : it.color})">${it.glyph}</span>
      <div><strong>${it.label}</strong><small>${it.handle}</small></div>
    </a>
  `).join('');

  function drawBody(tab) {
    el.querySelectorAll('.cz-os3d__tab').forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    if (tab === 'projects') {
      body.innerHTML = `
        <div class="cz-os3d__hero">
          <div><h3>Featured Projects</h3><p>Eksplorasi ML, Computer Vision, NLP & Systems (${projects.length} total)</p></div>
        </div>
        <div class="cz-os3d__projgrid">
          ${featured.map((p) => `<div class="cz-os3d__proj"><strong>${p.title}</strong><span>${p.domain.toUpperCase()} · ${p.year}</span><p>${p.summary}</p></div>`).join('')}
        </div>
      `;
    } else if (tab === 'experience') {
      body.innerHTML = `
        <div class="cz-os3d__hero"><div><h3>Experience & Quests</h3><p>${profile.institution}</p></div></div>
        <div class="cz-os3d__list">
          ${profile.quests.map((q) => `<div class="cz-os3d__q"><span>${q.done ? '✓' : '○'}</span><div><strong>${q.title}</strong><p>${q.desc}</p></div></div>`).join('')}
        </div>
      `;
    } else if (tab === 'contact') {
      body.innerHTML = `
        <div class="cz-os3d__hero"><div><h3>Terhubung Langsung</h3><p>${contacts.email}</p></div></div>
        <div class="cz-os3d__contacts">${contactCards}</div>
      `;
    } else {
      body.innerHTML = `
        <div class="cz-os3d__hero">
          <div class="cz-os3d__badge">AW</div>
          <div>
            <h2>Adhistya Wildan — AI & ML Engineer</h2>
            <p>S1 Kecerdasan Artifisial · FMIPA UNESA Surabaya</p>
          </div>
        </div>
        <p class="cz-os3d__bio">${profile.bio}</p>
        <div class="cz-os3d__contacts">${contactCards}</div>
      `;
    }
  }

  el.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      drawBody(btn.dataset.tab);
    });
  });

  drawBody('about');
}

export function hideLaptopOverlay() {
  if (clockTimer) {
    clearInterval(clockTimer);
    clockTimer = null;
  }
  if (resizeHandler) {
    window.removeEventListener('resize', resizeHandler);
    resizeHandler = null;
  }
  if (revealTimer) {
    clearTimeout(revealTimer);
    revealTimer = null;
  }
  // Pulihkan visibilitas mesh 3D layar agar tidak tersembunyi permanen
  if (activeScreen) {
    activeScreen.visible = true;
    activeScreen = null;
  }
  mounted = false;
  const el = document.getElementById('laptop-overlay');
  el.hidden = true;
  el.style.display = 'none';
  el.style.opacity = '1';
  el.style.visibility = '';
  el.style.pointerEvents = '';
  el.style.transition = 'none';
  el.style.transform = 'none';
  el.innerHTML = '';
}

export function fadeOutLaptopOverlay(onDone) {
  // Sembunyikan overlay secara instan sebelum kamera mulai zoom-out kembali.
  hideLaptopOverlay();
  onDone?.();
}

function buildAndMount(el, screenMesh, camera) {
  if (!mounted) {
    buildContent(el);
    const tick = () => {
      const clk = el.querySelector('#cz-os3d-clock');
      if (clk) clk.textContent = new Date().toTimeString().slice(0, 5);
    };
    tick();
    clockTimer = setInterval(tick, 1000);
    resizeHandler = () => positionOverlay(el, screenMesh, camera);
    window.addEventListener('resize', resizeHandler);
    mounted = true;
  }
  el.style.display = 'block';
  el.hidden = false;
}

/**
 * Build + position the overlay but keep it COMPLETELY hidden (opacity 0,
 * visibility hidden, no pointer events). The 3D screen texture stays visible.
 */
export function prepareLaptopOverlay(screenMesh, camera) {
  const el = document.getElementById('laptop-overlay');
  if (!el || !screenMesh) return;
  buildAndMount(el, screenMesh, camera);
  el.style.visibility = 'hidden';
  el.style.opacity = '0';
  el.style.pointerEvents = 'none';
  el.style.transition = 'opacity 0.18s linear';
  positionOverlay(el, screenMesh, camera);
}

/**
 * Reveal the overlay (once the camera is locked on the laptop stop): hide the 3D
 * screen mesh and fade in opacity 0→1 with zero positional/scale bounce.
 */
export function revealLaptopOverlay(screenMesh, camera) {
  const el = document.getElementById('laptop-overlay');
  if (!el) return;
  if (screenMesh) {
    activeScreen = screenMesh;
    if (camera) positionOverlay(el, screenMesh, camera);
  }
  el.style.visibility = 'visible';
  el.style.pointerEvents = 'auto';
  el.style.transition = 'opacity 0.18s linear';
  el.style.opacity = '1';
  // Hide the 3D screen texture only AFTER the DOM overlay has fully faded in, so
  // there is no dark gap during the cross-fade.
  if (revealTimer) clearTimeout(revealTimer);
  revealTimer = setTimeout(() => {
    if (activeScreen) activeScreen.visible = false;
    revealTimer = null;
  }, 200);
}

export function showLaptopOverlay(screenMesh, camera) {
  prepareLaptopOverlay(screenMesh, camera);
  revealLaptopOverlay(screenMesh, camera);
}

/** Reposition an already-shown overlay to follow the screen quad (per-frame). */
export function positionLaptopOverlay(screenMesh, camera) {
  const el = document.getElementById('laptop-overlay');
  if (!el || !screenMesh || el.hidden) return;
  positionOverlay(el, screenMesh, camera);
}

export function syncLaptopOverlay(screenMesh, camera, progress) {
  const el = document.getElementById('laptop-overlay');
  if (progress < 1) {
    el.hidden = true;
    el.style.display = 'none';
    return;
  }
  showLaptopOverlay(screenMesh, camera);
}
