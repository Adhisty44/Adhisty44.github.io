import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { box, grp, canvasTex } from './primitives.js';
import { addOutline, toonMat } from './toon.js';
import { store } from '../state/store';

function seededRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// High-resolution transparent decal: large, bold, condensed heavy display
// sans-serif ("SELECTED / WORKS") with a small uppercase sub-caption, painted
// bright off-white onto the shaded terracotta wall beside the bookshelf.
function drawShelfTypography(ctx, w, h) {
  const sans = '"Arial Black", "Impact", "Inter", "Helvetica Neue", Arial, sans-serif';
  const x0 = 90;
  const targetW = w - x0 * 2;
  const FS = 300; // base display size (horizontally condensed to fill width)
  const LINE = FS * 0.88; // tight line-height

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Measure the longest line once (with tight tracking) to derive a single
  // horizontal condensation factor shared by both lines → consistent stems.
  ctx.font = `900 ${FS}px ${sans}`;
  ctx.letterSpacing = `${-0.04 * FS}px`; // ≈ -0.04em
  const widest =
    Math.max(ctx.measureText('SELECTED').width, ctx.measureText(' WORKS').width) || 1;
  const scaleX = Math.min(1, targetW / widest);

  const y1 = 560; // SELECTED baseline
  const y2 = y1 + LINE; // WORKS baseline (tight 0.88 line-height)
  const y3 = y2 + 100; // sub-caption baseline (directly underneath)

  // Line 1 — SELECTED
  ctx.fillStyle = 'rgba(250, 246, 240, 0.95)';
  ctx.save();
  ctx.translate(x0, y1);
  ctx.scale(scaleX, 1);
  ctx.fillText('SELECTED', 0, 0);
  ctx.restore();

  // Line 2 — WORKS (leading space → subtle editorial indent)
  ctx.save();
  ctx.translate(x0, y2);
  ctx.scale(scaleX, 1);
  ctx.fillText(' WORKS', 0, 0);
  ctx.restore();

  // Sub-caption — small uppercase condensed, left-aligned underneath.
  ctx.letterSpacing = '6px';
  ctx.font = `700 50px ${sans}`;
  ctx.fillStyle = 'rgba(250, 246, 240, 0.82)';
  ctx.save();
  ctx.translate(x0, y3);
  ctx.scale(0.92, 1);
  ctx.fillText('KOLEKSI KARYA & PROJECT', 0, 0);
  ctx.restore();
  ctx.letterSpacing = '0px';
}

/**
 * Wall-mounted "MY PROJECT" typography, mounted flush against the left wall in
 * the empty space directly to the left of the bookshelf. Fades in only while the
 * tour is focused on the shelf (activeScene === 'shelf'); fades out + hides
 * everywhere else (hero / free-roam overview / other scenes).
 */
export function buildShelfTypography() {
  const g = grp('shelf_wall_typography');

  const tex = canvasTex(1024, 1280, drawShelfTypography);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 2.4375), mat);
  // Left wall inner face is at x = -5.0; sit 0.008 off it to avoid z-fighting.
  // rotation.y = +90° turns the plane normal to face +x (into the room).
  // ~1.5× larger than before; z ≈ 4.0 centers the 1.95-wide panel in the empty
  // wall gap beside the bookshelf (spans z ≈ 3.03–4.97, cleanly inside the wall).
  mesh.position.set(-4.992, 3.1, 4.0);
  mesh.rotation.y = Math.PI / 2;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.raycast = () => {};
  mesh.visible = false;

  g.add(mesh);

  // Damp the material opacity toward 1 on the shelf scene, else toward 0; once
  // fully faded out, hide the mesh so it never renders from the overview.
  const lambda = 6;
  g.userData.update = (t, dt) => {
    const show = store.get().activeScene === 'shelf';
    if (show) mesh.visible = true;
    const k = 1 - Math.exp(-lambda * dt);
    mat.opacity += ((show ? 1 : 0) - mat.opacity) * k;
    if (!show && mat.opacity < 0.01) {
      mat.opacity = 0;
      mesh.visible = false;
    }
  };

  return g;
}

// ---------------------------------------------------------------------------
// Additional wall-mounted typography decals (Experience + Certificates).
// They reuse the EXACT same heavy condensed white style, material setup and
// scene-exclusive fade behaviour as the bookshelf "SELECTED / WORKS" decal.
// ---------------------------------------------------------------------------
const TYPO_SANS = '"Arial Black", "Impact", "Inter", "Helvetica Neue", Arial, sans-serif';
const TYPO_WHITE = 'rgba(250, 246, 240, 0.95)';

// Draw one heavy condensed headline filling `targetW` (condensed by a shared
// horizontal factor), matching the bookshelf decal's typographic treatment.
function drawCondensed(ctx, text, { x, y, targetW, FS, align = 'left', spacing }) {
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `900 ${FS}px ${TYPO_SANS}`;
  ctx.letterSpacing = `${spacing}px`; // ≈ -0.04em
  const measured = ctx.measureText(text).width || 1;
  const scaleX = Math.min(1, targetW / measured);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scaleX, 1);
  ctx.fillStyle = TYPO_WHITE;
  ctx.fillText(text, 0, 0);
  ctx.restore();
  return scaleX;
}

// "MY JOURNEY" headline + sub-caption above the experience frames.
function drawExperienceTypography(ctx, w, h) {
  const x0 = 60;
  const targetW = w - x0 * 2;
  const FS = 250;

  drawCondensed(ctx, 'MY JOURNEY', { x: x0, y: 235, targetW, FS, spacing: -0.04 * FS });

  // Sub-caption — small uppercase condensed, left-aligned with the headline.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 46px ${TYPO_SANS}`;
  ctx.letterSpacing = '5px';
  ctx.fillStyle = 'rgba(250, 246, 240, 0.82)';
  ctx.save();
  ctx.translate(x0, 330);
  ctx.scale(0.92, 1);
  ctx.fillText('RESEARCH, INTERNSHIPS & COMPETITIONS', 0, 0);
  ctx.restore();
  ctx.letterSpacing = '0px';
}

// "CERTIFICATIONS" title + sub-caption above the certificate rail (centered).
function drawCertTypography(ctx, w, h) {
  const targetW = w - 120;
  const FS = 250;

  // Main headline
  drawCondensed(ctx, 'CERTIFICATIONS', {
    x: w / 2,
    y: 235,
    targetW,
    FS,
    align: 'center',
    spacing: -0.04 * FS,
  });

  // Sub-caption — matches the "MY JOURNEY" sub-caption weight/color/spacing.
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `700 46px ${TYPO_SANS}`;
  ctx.letterSpacing = '5px';
  ctx.fillStyle = 'rgba(250, 246, 240, 0.82)';
  ctx.save();
  ctx.translate(w / 2, 335);
  ctx.scale(0.92, 1);
  ctx.fillText('NATIONAL - INTERNATIONAL', 0, 0);
  ctx.restore();
  ctx.letterSpacing = '0px';
}

// Shared builder — identical material/shader setup + scene-exclusive fade to
// the bookshelf wall decal. Fades in only while `scene` is the active scene.
function makeWallTypography({ name, draw, canvasW, canvasH, width, height, position, rotationY, scene }) {
  const g = grp(name);
  const tex = canvasTex(canvasW, canvasH, draw);

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    toneMapped: false,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.y = rotationY;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.raycast = () => {};
  mesh.visible = false;

  g.add(mesh);

  const lambda = 6;
  g.userData.update = (t, dt) => {
    const show = store.get().activeScene === scene;
    if (show) mesh.visible = true;
    const k = 1 - Math.exp(-lambda * dt);
    mat.opacity += ((show ? 1 : 0) - mat.opacity) * k;
    if (!show && mat.opacity < 0.01) {
      mat.opacity = 0;
      mesh.visible = false;
    }
  };

  return g;
}

// "MY JOURNEY" — left wall, flush above the 5 experience frames (top ≈ y 4.10).
export function buildExperienceTypography() {
  return makeWallTypography({
    name: 'experience_wall_typography',
    draw: drawExperienceTypography,
    canvasW: 1400,
    canvasH: 400,
    width: 2.3,
    height: 2.3 * (400 / 1400), // ≈ 0.657
    position: [-4.992, 4.4, -2.98],
    rotationY: Math.PI / 2,
    scene: 'experience',
  });
}

// "CERTIFICATIONS" — back wall, flush above the certificate rail (top ≈ y 4.315).
export function buildCertTypography() {
  return makeWallTypography({
    name: 'cert_wall_typography',
    draw: drawCertTypography,
    canvasW: 1280,
    canvasH: 400,
    width: 2.0,
    height: 2.0 * (400 / 1280), // ≈ 0.625
    position: [-0.3, 4.63, -4.992],
    rotationY: 0,
    scene: 'certs',
  });
}

export function buildRoomShell() {
  const g = grp('room_shell');

  const rand = seededRandom(20240507);
  const boardColors = [PALETTE.woodLight, PALETTE.floor, PALETTE.wood];
  const floorTex = canvasTex(512, 512, (ctx, w, h) => {
    const bw = w / 8;
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = boardColors[Math.floor(rand() * boardColors.length)];
      ctx.fillRect(i * bw, 0, bw + 1, h);
    }
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 3;
    for (let i = 1; i < 8; i++) {
      const x = Math.round(i * bw) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  });

  const floorMats = Array.from({ length: 6 }, () => toonMat(PALETTE.floor));
  floorMats[2] = new THREE.MeshToonMaterial({ map: floorTex, color: 0xffffff });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), floorMats);
  floor.position.set(0, -0.2, 0);
  floor.receiveShadow = true;
  addOutline(floor);
  g.add(floor);

  const wallLeft = box(0.2, 6, 10.2, PALETTE.wallLeft, { x: -5.1, y: 3, z: -0.1, cast: false });
  const wallBack = box(10.2, 6, 0.2, PALETTE.wallBack, { x: -0.1, y: 3, z: -5.1, cast: false });
  g.add(wallLeft, wallBack);

  const baseboardL = box(0.06, 0.18, 10, PALETTE.woodLight, { x: -4.97, y: 0.09, z: 0 });
  const baseboardB = box(10, 0.18, 0.06, PALETTE.woodLight, { x: 0, y: 0.09, z: -4.97 });
  g.add(baseboardL, baseboardB);

  const dadoL = box(0.04, 0.04, 10, PALETTE.woodLight, { x: -4.95, y: 1.5, z: 0 });
  const dadoB = box(10, 0.04, 0.04, PALETTE.woodLight, { x: 0, y: 1.5, z: -4.95 });
  g.add(dadoL, dadoB);

  // "MY PROJECT" painted wall typography, next to the bookshelf's left side.
  g.add(buildShelfTypography());
  // "MY JOURNEY" above the experience frames; "CERTIFICATIONS" above the rail.
  g.add(buildExperienceTypography());
  g.add(buildCertTypography());

  return g;
}
