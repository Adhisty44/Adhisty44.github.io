import * as THREE from "three";
import { PALETTE } from "../data/layout.js";
import { box, rbox, sphere, canvasTex, hitbox, grp } from "./primitives.js";

export function buildLaptop() {
  const g = grp("interactive_laptop");

  g.add(rbox(1.1, 0.05, 0.72, PALETTE.silver, { y: 0.025, t: 0.015 }));
  g.add(box(0.96, 0.015, 0.4, PALETTE.ink, { y: 0.057, z: 0.08, outline: false }));
  g.add(rbox(0.35, 0.01, 0.18, PALETTE.silver, { y: 0.055, z: 0.28, r: 0.035, t: 0.008 }));

  const lid = grp("lid");
  lid.position.set(0, 0.05, -0.36);
  lid.rotation.x = -0.26;

  lid.add(rbox(1.1, 0.74, 0.03, PALETTE.silver, { y: 0.37, t: 0.015 }));
  lid.add(rbox(1.04, 0.68, 0.02, PALETTE.ink, { y: 0.37, z: 0.012, r: 0.025, outline: false }));

  // Kanvas idle yang menggambar ulang Portfolio OS — IDENTIK dengan #laptop-overlay.
  const screenTexture = canvasTex(1000, 620, (ctx, W, H) => {
    const INK = '#2B1810';
    const PAPER = '#FBF4EA';
    const WINBAR = '#F5E6D3';
    const ORANGE = '#E07B39';
    const CARD = '#FFF8EE';

    const rr = (x, y, rw, rh, r, fill, stroke, sw) => {
      ctx.beginPath();
      ctx.roundRect(x, y, rw, rh, r);
      if (fill) { ctx.fillStyle = fill; ctx.fill(); }
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
    };
    const topRounded = (x, y, rw, rh, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + rw - r, y);
      ctx.quadraticCurveTo(x + rw, y, x + rw, y + r);
      ctx.lineTo(x + rw, y + rh);
      ctx.lineTo(x, y + rh);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    // Latar gradien hangat (selaras .cz-os3d)
    const warm = ctx.createLinearGradient(0, 0, W, H);
    warm.addColorStop(0, '#F6D8B8');
    warm.addColorStop(0.55, '#E8A66D');
    warm.addColorStop(1, '#D97E4A');
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, W, H);

    // Layout base 1000x620 = .cz-os-screen (padding 18/20/14, gap 12, dock 46)
    const padL = 20, padT = 18, padB = 14, gap = 12, dockH = 46;
    const contentW = W - padL * 2;
    const desktopH = H - padT - padB - dockH - gap;
    const winX = padL + 112 + 14;
    const winW = contentW - 112 - 14;
    const winY = padT;
    const winH = desktopH;
    const dockY = padT + desktopH + gap;

    // ---- Sidebar ikon kiri (grid 112px) ----
    const icons = [['👤', 'About'], ['📁', 'Projects'], ['🏆', 'Experience'], ['🐙', 'GitHub'], ['💼', 'LinkedIn'], ['✉️', 'Contact']];
    let iy = padT;
    const icoH = 49;
    icons.forEach(([glyph, label]) => {
      rr(padL, iy, 112, icoH, 12, 'rgba(251,244,234,0.55)');
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '20px sans-serif';
      ctx.fillText(glyph, padL + 56, iy + 18);
      ctx.font = '500 10px "DM Mono", monospace';
      ctx.fillText(label, padL + 56, iy + icoH - 10);
      iy += icoH + 7;
    });

    // ---- Jendela utama ----
    rr(winX + 6, winY + 6, winW, winH, 16, INK); // box-shadow 6px 6px 0
    rr(winX, winY, winW, winH, 16, PAPER, INK, 3);

    const winbarH = 46;
    ctx.save();
    topRounded(winX + 3, winY + 3, winW - 6, winbarH, 13);
    ctx.fillStyle = WINBAR;
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(winX + 3, winY + 3 + winbarH);
    ctx.lineTo(winX + winW - 3, winY + 3 + winbarH);
    ctx.stroke();

    // dots
    ['#B5473A', '#E09F5A', '#8AA67A'].forEach((c, i) => {
      const cxDot = winX + 25 + i * 19;
      const cyDot = winY + 3 + winbarH / 2;
      ctx.beginPath();
      ctx.arc(cxDot, cyDot, 6, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    // URL pill (tengah)
    ctx.font = '500 12px "DM Mono", monospace';
    const urlText = 'adhistya.dev — Portfolio OS';
    const urlW = ctx.measureText(urlText).width + 28;
    const urlH = 24;
    const urlX = winX + winW / 2 - urlW / 2;
    const urlY = winY + 3 + (winbarH - urlH) / 2;
    rr(urlX, urlY, urlW, urlH, 12, PAPER, INK, 2);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(urlText, winX + winW / 2, urlY + urlH / 2 + 0.5);

    // Tabs (kanan)
    const tabs = [['About', true], ['Projects', false], ['Contact', false]];
    ctx.font = '500 12px "DM Mono", monospace';
    const tabH = 26, tabGap = 6;
    const tabW = tabs.map(([t]) => ctx.measureText(t).width + 28);
    const tabTotal = tabW.reduce((a, b) => a + b, 0) + tabGap * (tabs.length - 1);
    let tx = winX + winW - 3 - 16 - tabTotal;
    const tabY = winY + 3 + (winbarH - tabH) / 2;
    tabs.forEach(([t, active], i) => {
      rr(tx, tabY, tabW[i], tabH, 8, active ? ORANGE : PAPER, INK, 2);
      ctx.fillStyle = active ? PAPER : INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(t, tx + tabW[i] / 2, tabY + tabH / 2 + 0.5);
      tx += tabW[i] + tabGap;
    });

    // ---- Body: hero profil ----
    const bodyX = winX + 3 + 22;
    const bodyW = winW - 6 - 44;
    let cy = winY + 3 + winbarH + 18;
    const badge = 54;
    rr(bodyX, cy, badge, badge, 14, ORANGE, INK, 3);
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 22px sans-serif';
    ctx.fillText('AW', bodyX + badge / 2, cy + badge / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = INK;
    ctx.font = '800 20px Georgia, serif';
    ctx.fillText('Adhistya Wildan — AI & ML Engineer', bodyX + badge + 14, cy + 22);
    ctx.fillStyle = 'rgba(43,27,23,0.8)';
    ctx.font = '500 12px "DM Mono", monospace';
    ctx.fillText('S1 Kecerdasan Artifisial · FMIPA UNESA Surabaya', bodyX + badge + 14, cy + 42);
    cy += badge + 14;

    // ---- Bio (wrapped, selaras .cz-os3d__bio) ----
    const wrap = (text, x, y, maxW, lh) => {
      const words = text.split(' ');
      let line = '';
      let yy = y;
      for (const word of words) {
        const test = line ? line + ' ' + word : word;
        if (ctx.measureText(test).width > maxW && line) {
          ctx.fillText(line, x, yy);
          line = word;
          yy += lh;
        } else {
          line = test;
        }
      }
      if (line) { ctx.fillText(line, x, yy); yy += lh; }
      return yy;
    };
    ctx.fillStyle = INK;
    ctx.font = '14px Inter, sans-serif';
    cy = wrap(
      'Membangun sistem kecerdasan buatan yang praktis dan mudah digunakan, dari visi komputer hingga pemrosesan bahasa alami.',
      bodyX, cy + 12, bodyW, 21
    ) + 12;

    // ---- Kartu sosial media (5 kartu, grid 3 kolom — sama dgn .cz-os3d__contacts) ----
    const cols = 3, cGap = 10, cardH = 54;
    const cardW = (bodyW - cGap * (cols - 1)) / cols;
    const cards = [
      ['GH', 'GitHub', '@adhistya', INK],
      ['in', 'LinkedIn', 'in/adhistya', '#3D6B9A'],
      ['IG', 'Instagram', '@adhistya.lab', ORANGE],
      ['X', 'X', '@adhistya_dev', '#8AA67A'],
      ['▶', 'YouTube', 'Adhistya Devlog', '#B5473A'],
    ];
    cards.forEach((c, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = bodyX + col * (cardW + cGap);
      const cyy = cy + row * (cardH + cGap);
      rr(cx, cyy, cardW, cardH, 12, CARD, INK, 2);
      rr(cx + 10, cyy + (cardH - 34) / 2, 34, 34, 9, c[3], INK, 2);
      ctx.fillStyle = PAPER;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '700 14px sans-serif';
      ctx.fillText(c[0], cx + 27, cyy + cardH / 2 + 1);
      ctx.textAlign = 'left';
      ctx.fillStyle = INK;
      ctx.font = '700 12px "DM Mono", monospace';
      ctx.fillText(c[1], cx + 52, cyy + 22);
      ctx.fillStyle = 'rgba(43,27,23,0.75)';
      ctx.font = '500 11px "DM Mono", monospace';
      ctx.fillText(c[2], cx + 52, cyy + 40);
    });

    // ---- Dock bawah (✦ Start, ikon aktif, jam) ----
    rr(padL, dockY, contentW, dockH, 14, 'rgba(251,244,234,0.9)', INK, 3);
    rr(padL + 14, dockY + 8, 88, 30, 9, ORANGE, INK, 2);
    ctx.fillStyle = PAPER;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 12px "DM Mono", monospace';
    ctx.fillText('✦ Start', padL + 14 + 44, dockY + 23);
    const apps = ['👤', '📁', '✉️'];
    const appW = 32, appGap = 8;
    const appsTotal = apps.length * appW + (apps.length - 1) * appGap;
    let ax = padL + contentW / 2 - appsTotal / 2;
    apps.forEach((a) => {
      rr(ax, dockY + 7, appW, appW, 8, CARD, INK, 2);
      ctx.fillStyle = INK;
      ctx.font = '16px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(a, ax + appW / 2, dockY + 7 + appW / 2 + 1);
      ax += appW + appGap;
    });
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    ctx.fillStyle = INK;
    ctx.font = '700 13px "DM Mono", monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(clock, padL + contentW - 14, dockY + dockH / 2);
  });

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.62),
    new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
  );
  screen.position.set(0, 0.37, 0.025);
  screen.name = "screen_surface";
  screen.userData.screenSize = [1.0, 0.62];
  lid.add(screen);

  const sticker = sphere(0.09, PALETTE.terracotta, { y: 0.37, z: -0.025 });
  sticker.scale.set(1, 1, 0.08);
  lid.add(sticker);

  g.add(lid);
  g.add(hitbox(1.2, 0.9, 0.9, { y: 0.45 }));
  return g;
}
