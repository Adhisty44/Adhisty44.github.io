# ARCHITECTURE.md — Golden Hour Sanctuary (Kontrak Global)

> **Untuk orchestrator:** di setiap langkah HANYA blok `ARCH_CORE` (bagian 2, ±950 token) yang disuntikkan ke model.
> Bagian 1, 3–7 adalah dokumentasi untuk manusia/orchestrator dan **tidak** dikirim ke model.

---

## 1. Ringkasan, Referensi Visual & Protokol Orchestrator

**Tema:** *Cozy Indie Game — Golden Hour Sanctuary*. Diorama kamar isometrik cel-shaded (`MeshToonMaterial` + ink outline), cahaya matahari sore keemasan, debu melayang, UI kartu krem ala RPG Character Sheet. Saklar siang ⇄ **Lo-Fi Night**.

| Referensi (gambar) | Dipakai untuk |
|---|---|
| Gambar 1 & 7 (isometric room) | Komposisi kamar, palet hangat, outline cokelat, bayangan jendela |
| Gambar 2 (karakter + log RPG) | Panel karakter: badge `LV.`, bar XP, kotak dialog mono, menu perintah bernomor `[1] [2] [3]` |
| Gambar 3 (monitor tampak depan) | Zoom laptop: kamera frontal, layar = mini "desktop" berisi 5 ikon kontak, HUD jam |
| Gambar 4 (dinding pigura & rak mini) | `interactive_bed_frames` (pigura beragam ukuran) |
| Gambar 5 (dinding kolase di atas laptop) | `interactive_cert_frames` (deretan pigura rapat di atas meja) |
| Gambar 6 (rak buku kayu) | `interactive_bookshelf` (tampak depan, sedikit miring agar buku yang keluar terlihat) |

> Pemetaan gambar 3–6 ke objek adalah tafsiran saya; tukar bila berbeda dari niatmu.

### Protokol per langkah (dipakai `agent_loop.py`)
```
SYSTEM = ARCH_CORE + (INKLING_CORE dari plan_inkling.md | UMUM_CORE dari plan_umum.md)
USER   = "TASK {ID}: {MODE} file {TARGET}.\nSPEC:\n{seksi SPEC dari plan}\nDEPS (hanya baris `export`):\n{...}\nKeluarkan HANYA isi file."
```
| Komponen | Batas token |
|---|---|
| ARCH_CORE | ≤ 950 |
| *_CORE model | ≤ 450 |
| Seksi SPEC | ≤ 700 |
| DEPS (signature saja, ekstrak baris `export`) | ≤ 400 |
| Baris tugas | ≤ 80 |
| **Output** (`num_predict` 1300) | ≤ 1300 (≈110 baris) |
| **Total** | **< 3900 dari 4096** |

- Ollama: `num_ctx 4096`, `temperature 0.2` (coder) / `0.3` (inkling), `num_predict 1300`.
- Pasca-proses: buang fence ```` ``` ````, tulis file sesuai MODE (`create` / `append`), lalu CHECK: `.js/.mjs` → `node --check`, `.json` → `JSON.parse`, milestone → `npm run build`.
- Gagal → retry maks 2×: prompt = CORE + SPEC + isi file gagal (≤1200 token) + 200 token terakhir pesan error (DEPS dibuang). Tetap gagal → tandai `NEEDS_HUMAN` dan lanjut.
- Resume: lewati langkah yang TARGET-nya sudah ada **dan** lolos CHECK.

---

## 2. ARCH_CORE

<!-- ARCH_CORE:START -->
## A. Proyek
Vite + vanilla JS (ESM), `three`, `gsap`. Diorama kamar isometrik cozy cel-shaded. UI krem + ink.

## B. Folder (1 file = 1 modul, ≤110 baris)
- `src/data`: layout.js focus.js *.json
- `src/environment` (3D): toon primitives frame plant room lighting window lightShafts dust bed desk chair laptop rug characterHead character bookshelfFrame bedFrames certFrames wallMap lamps props stringLights index
- `src/core`: events state sceneSetup cameraRig focusController picker interaction focusInteraction spineTexture bookGenerator frameContent wiring
- `src/ui`: components.css hud tooltip characterTabs characterPanel projectModal laptopOverlay lightbox mapPanel uiRouter

## C. Koordinat (unit three.js, Y ke atas)
- Lantai y=0, x,z ∈ [-5,5]. Dinding kiri: muka dalam x=-5. Dinding belakang: muka dalam z=-5. Tinggi dinding 6. TIDAK ada dinding di x=+5 / z=+5. Kamera ortografik dari (+x,+y,+z).
- Semua angka posisi ada di `src/data/layout.js` (ANCHORS, SHELF, FRAMES, PALETTE, CHARACTER, NAMES, LABELS, DOMAINS, rowY). IMPORT, jangan hardcode ulang.
- Objek dinding: origin di bidang dinding (offset 0.1 ke dalam). +z lokal = menghadap ruangan, +x lokal = kanan (dilihat dari ruangan). rotY: dinding belakang 0, dinding kiri π/2.
- Builder ber-anchor tunggal TIDAK memposisikan dirinya (environment/index.js memanggil `placeOnAnchor`). Builder multi-objek (room, lighting, lightShafts, dust, props, stringLights) menaruh sendiri di koordinat dunia.

## D. Konvensi
- `import * as THREE from 'three'`, `import gsap from 'gsap'`; path relatif persis seperti DEPS.
- Builder: `export function buildX(): THREE.Group`. Tanpa file aset 3D (prosedural + CanvasTexture). Material toon lewat helper.
- Animasi: `obj.userData.update = (t, dt) => {}`. Mode: `obj.userData.setMode = (mode) => {}` ('day'|'night').
- Mesh outline/pembantu: `userData.isOutline = true` (di-skip raycaster).
- Tulis HANYA file TARGET. Jangan ubah file lain. Jangan tambah fitur di luar SPEC.

## E. Nama interaktif (wajib persis)
interactive_character · interactive_bookshelf · interactive_laptop · interactive_bed_frames · interactive_cert_frames · interactive_wall_map
Anak wajib: bookshelf→`row_slot_0..5` (0 = Baris 1 teratas) · bed_frames→`frame_0..4` · cert_frames→`frame_0..3` · tiap `frame_i` (Group, `userData.frameIndex=i`) punya anak Mesh `frame_i_art` · laptop→`screen_surface` · wall_map→`map_surface`.

## F. Event bus (core/events.js: on/off/emit) & state
focus:enter{name} · focus:ready{name} · focus:exit · view:reset · theme:set{mode} · hover:object{name|null,x,y} · book:hover{project|null,x,y} · book:click{id} · frame:click{kind:'bed'|'cert',index}
`state` (core/state.js) = {focus, mode, modalOpen}

## G. API environment
`buildEnvironment(scene)` → `{ interactiveRoots, update(t,dt), setMode(mode) }`
<!-- ARCH_CORE:END -->

---

## 3. Footprint & Clearance (untuk QA manusia)

| Objek | X | Z | Tinggi |
|---|---|---|---|
| Kasur (kepala di dinding kiri) | -4.8…-1.6 | -3.8…-1.8 | 0.77 (headboard 1.5) |
| Meja | -1.5…0.9 | -4.4…-3.2 | permukaan 1.2 |
| Kursi | -0.65…0.05 | -2.95…-2.25 | dudukan 0.65 |
| Karpet | -1.0…2.0 | -0.9…1.3 | 0.035 |
| Karakter | 0.5 ±0.3 | 0.2 ±0.3 | ≈1.9 |
| Rak buku (muka +x) | -4.95…-4.05 | 0.6…3.0 | 4.54 |
| Nakas | -4.8…-4.0 | -1.75…-1.15 | 0.6 |
| Lampu lantai | 3.55…4.05 | -3.85…-3.35 | 2.1 |
| Meja samping | 3.5…4.3 | -1.8…-1.0 | 0.66 |
| Bean bag | 2.0…3.2 | 1.2…2.4 | 0.7 |
| Kardus | 3.55…4.45 | 2.1…2.7 | 0.95 |
| Tanaman tinggi | -3.9…-3.3 | -0.5…0.1 | 1.2 |

| Dinding | Objek | Rentang |
|---|---|---|
| Belakang (z=-4.9) | Poster sunset | x -4.2…-2.2, y 2.9…4.3 |
| | Pigura sertifikat (2×2) | x -1.3…0.7, y 2.94…4.26 |
| | Jendela | x 0.8…2.8, y 2.0…4.4 |
| | Peta | x 2.85…4.15, y 2.5…3.5 |
| | String lights | y ≈ 5.2–5.6 |
| Kiri (x=-4.9) | Pigura kasur (5) | z -3.6…-2.0, y 2.6…3.85 |
| | Rak buku | z 0.6…3.0 |

---

## 4. Art Direction (ringkas)
- Palet UI & 3D: krem `#FAF3E8`, ink `#2B1B17`, terakota `#E07A3F`, emas `#E09F5A`. Kategori: bata `#B5473A` (ML), denim `#3D6B9A` (CV), sage `#8AA67A` (NLP), oker `#D4A03C` (Data), ungu redup `#7D6A97` (Systems), teal `#3F8F8B` (Web).
- Garis tepi tipis ink di semua benda; bentuk chunky membulat; tekstur hanya dari canvas.
- Siang: matahari `#FFC074` dari jendela belakang, patch cahaya di lantai, debu emas. Malam: biru tua, cahaya layar laptop + lampu hangat.
- UI: kartu krem, border 3px ink, hard shadow offset (6px 6px 0 ink), font Fraunces (judul) + DM Mono (label/stat).

## 5. Aset manual yang perlu kamu siapkan
`public/assets/avatar.jpg` · `public/assets/gallery/*.jpg` (≥5) · `public/assets/certs/*.jpg` (≥4) · opsional `public/assets/map.png`.
Bila file tidak ada, UI/tekstur otomatis memakai placeholder canvas.

## 6. Milestone (cek manual oleh manusia, `npm run dev`)
| ID | Setelah langkah | Harus terlihat |
|---|---|---|
| M1 | S23 | Lantai + 2 dinding isometrik, pan/zoom jalan, rotasi terkunci |
| M2 | S26 | Jendela, cahaya sore, patch lantai, debu melayang |
| M3 | S34 | Kasur, meja, laptop, karpet, karakter bernapas |
| M4 | S42 | Kamar lengkap (rak, pigura, peta, lampu, dekor) |
| M5 | S65 | Semua klik → zoom → UI; Esc/Reset; saklar malam |

## 7. Definition of Done
1. 6 objek bisa di-hover (outline terakota + tooltip) dan di-klik (kamera meluncur GSAP ±1.1 dtk).
2. Karakter di kiri layar + panel RPG di kanan; rak: hover buku keluar, klik → modal; laptop: 5 ikon klik-able; pigura: lightbox bercerita; peta: pin klik-able.
3. Tidak ada rotasi kamera; pan terbatasi; Esc / tombol Reset kembali ke home.
4. `npm run build` bersih; ≤ 400 draw call; 1 shadow light.
