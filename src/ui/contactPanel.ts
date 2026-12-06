import gsap from 'gsap';
import type * as THREE from 'three';
import contacts from '../data/contacts.json';
import { prepareLaptopOverlay, revealLaptopOverlay, hideLaptopOverlay, positionLaptopOverlay } from './laptopOverlay.js';

interface ContactScene {
  el: HTMLElement;
  activate: (screenMesh: THREE.Object3D, camera: THREE.Camera) => void;
  revealOverlay: (camera: THREE.Camera) => void;
  deactivate: () => void;
  update: (camera: THREE.Camera) => void;
  setLocal: (local: number) => void;
}

/** Scene 5 — Contact / Laptop (WEB.md §7.5). Portfolio OS overlay + CTA bar. */
export function createContactScene(
  container: HTMLElement,
  opts: { onFree: () => void }
): ContactScene {
  const email = contacts.email;
  const el = document.createElement('div');
  el.className = 'scene-panel scene-panel--contact';
  el.innerHTML = `
    <div class="contact-cta">
      <div class="contact-cta__text">
        <span class="contact-cta__eyebrow">★ KONTAK</span>
        <h2>Ayo ngobrol</h2>
        <a class="contact-cta__mail" href="mailto:${email}">${email}</a>
      </div>
      <div class="contact-cta__actions">
        <button type="button" class="btn btn--primary" id="contact-copy">Salin email</button>
      </div>
    </div>
  `;
  container.appendChild(el);

  const copyBtn = el.querySelector('#contact-copy') as HTMLButtonElement;
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email);
      copyBtn.textContent = 'Tersalin ✓';
      setTimeout(() => {
        copyBtn.textContent = 'Salin email';
      }, 1500);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  });

  let screenMesh: THREE.Object3D | null = null;
  let visible = false;
  let overlayRevealed = false;

  function activate(mesh: THREE.Object3D, camera: THREE.Camera) {
    screenMesh = mesh;
    visible = true;
    overlayRevealed = false;
    // Build + position the OS overlay but keep it fully hidden until the camera
    // has settled on the laptop stop (avoids the tiny floating UI + bounce).
    if (mesh) prepareLaptopOverlay(mesh, camera);
    el.classList.add('is-visible');
    el.classList.remove('scene-hidden');
    gsap.fromTo(
      copyBtn,
      { scale: 0.9 },
      { scale: 1, duration: 0.5, ease: 'elastic.out(1, 0.5)', delay: 0.2 }
    );
  }

  // Called once the camera is locked on the laptop stop → fade the overlay in.
  function revealOverlay(camera: THREE.Camera) {
    if (!visible || overlayRevealed || !screenMesh) return;
    overlayRevealed = true;
    revealLaptopOverlay(screenMesh, camera);
  }

  function deactivate() {
    visible = false;
    overlayRevealed = false;
    hideLaptopOverlay();
    el.classList.remove('is-visible');
  }

  function update(camera: THREE.Camera) {
    if (visible && screenMesh) positionLaptopOverlay(screenMesh, camera);
  }

  return { el, activate, revealOverlay, deactivate, update, setLocal: () => {} };
}
