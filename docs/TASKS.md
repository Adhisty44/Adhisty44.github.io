# TASKS.md — Antrean Eksekusi Atomik (untuk `agent_loop.py`)

> 67 langkah. **1 langkah = 1 file TARGET**, ≤110 baris, muat dalam 4096 token (lihat budget di `ARCHITECTURE.md` §1).
> Kerjakan **berurutan**; DEPS pada tiap langkah selalu sudah ada pada saat itu.

## Format & aturan parsing
Baris tabel yang diawali `| S` adalah satu tugas. Kolom: `ID | MODEL | MODE | TARGET | SPEC | DEPS`.

| Kolom | Arti |
|---|---|
| MODEL | `inkling` = `ccore/Inkling-2-Mini-3D-Coder` (Ollama) · `coder` = `qwen2.5-coder` / Gemini API · `shell` = jalankan perintah di TARGET · `manual` = berhenti, tunggu manusia |
| MODE | `create` (tulis file baru) · `append` (tambah ke akhir file) · `run` (shell) |
| SPEC | `I-xx` → seksi di `plan_inkling.md` · `U-xx` → seksi di `plan_umum.md` |
| DEPS | file yang hanya diambil baris `export`-nya (maks 3). Path relatif `src/` kecuali ada prefix lain |

**Prompt** = `ARCH_CORE` + (`INKLING_CORE` \| `UMUM_CORE`) + seksi SPEC + signature DEPS + baris tugas `TASK {ID}: {MODE} file {TARGET}. Keluarkan HANYA isi file.`
**CHECK otomatis:** `.js/.mjs` → `node --check TARGET` · `.json` → `JSON.parse` · `.css` → tidak ada · milestone (`★`) → `npm run build`.
**Gagal:** retry ≤2× (lihat protokol retry), lalu tandai `NEEDS_HUMAN` dan lanjut. **Resume:** lewati langkah yang TARGET-nya sudah ada & lolos CHECK.
**Model:** `inkling` → `temperature 0.3`; `coder` → `temperature 0.2`; keduanya `num_ctx 4096`, `num_predict 1300`.

---

## Fase A — Scaffold & Kontrak
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S01 | shell | run | `npm init -y && npm i three gsap && npm i -D vite && npm pkg set type=module scripts.dev=vite scripts.build="vite build"` | — | — |
| S02 | shell | run | `mkdir -p src/data src/environment src/core src/ui scripts public/assets/gallery public/assets/certs` | — | — |
| S03 | coder | create | `index.html` | U-01 | — |
| S04 | coder | create | `src/ui/components.css` | U-02 | — |
| S05 | coder | create | `src/data/layout.js` | U-03 | — |
| S06 | coder | create | `src/data/focus.js` | U-04 | — |
| S07 | coder | create | `src/core/events.js` | U-05 | — |
| S08 | coder | create | `src/core/state.js` | U-05 | — |

## Fase B — Data
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S09 | coder | create | `src/data/profile.json` | U-06 | — |
| S10 | coder | create | `src/data/gallery.json` | U-06 | — |
| S11 | coder | create | `src/data/certificates.json` | U-06 | — |
| S12 | coder | create | `src/data/map.json` | U-06 | — |
| S13 | coder | create | `src/data/contacts.json` | U-06 | — |
| S14 | coder | create | `scripts/gen_projects.mjs` | U-07 | — |
| S15 | shell | run | `node scripts/gen_projects.mjs` | — | — |

## Fase C — Helper 3D, Kamera, Cangkang Kamar
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S16 | coder | create | `src/environment/toon.js` | U-08 | data/layout.js |
| S17 | coder | create | `src/environment/primitives.js` | U-09 | environment/toon.js, data/layout.js |
| S18 | coder | create | `src/core/sceneSetup.js` | U-10 | data/layout.js, data/focus.js |
| S19 | coder | create | `src/core/cameraRig.js` | U-11 | data/focus.js, core/sceneSetup.js |
| S20 | inkling | create | `src/environment/room.js` | I-01 | environment/primitives.js, data/layout.js |
| S21 | inkling | create | `src/environment/lighting.js` | I-02 | data/layout.js |
| S22 | coder | create | `src/environment/index.js` | U-12 | environment/primitives.js |
| S23 | coder | create | `src/main.js` | U-13 | core/sceneSetup.js, core/cameraRig.js, environment/index.js |

★ **M1** — `npm run build` bersih; `npm run dev`: lantai + 2 dinding isometrik, pan/zoom jalan, rotasi terkunci.

## Fase D — Atmosfer Golden Hour
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S24 | inkling | create | `src/environment/window.js` | I-03 | environment/primitives.js |
| S25 | inkling | create | `src/environment/lightShafts.js` | I-04 | environment/primitives.js |
| S26 | inkling | create | `src/environment/dust.js` | I-05 | environment/primitives.js |

★ **M2** — jendela bercahaya, sinar & patch di lantai, debu emas melayang.

## Fase E — Furnitur & Karakter
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S27 | inkling | create | `src/environment/plant.js` | I-06 | environment/primitives.js |
| S28 | inkling | create | `src/environment/bed.js` | I-07 | environment/primitives.js |
| S29 | inkling | create | `src/environment/desk.js` | I-08 | environment/primitives.js, environment/plant.js |
| S30 | inkling | create | `src/environment/chair.js` | I-09 | environment/primitives.js |
| S31 | inkling | create | `src/environment/laptop.js` | I-10 | environment/primitives.js |
| S32 | inkling | create | `src/environment/rug.js` | I-11 | environment/primitives.js |
| S33 | inkling | create | `src/environment/characterHead.js` | I-12 | environment/primitives.js, data/layout.js |
| S34 | inkling | create | `src/environment/character.js` | I-13 | environment/characterHead.js, environment/primitives.js |

★ **M3** — kasur, meja + laptop menyala, kursi, karpet, karakter bernapas & berkedip.

## Fase F — Dinding, Rak, Dekor
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S35 | inkling | create | `src/environment/frame.js` | I-14 | environment/primitives.js |
| S36 | inkling | create | `src/environment/bedFrames.js` | I-15 | environment/frame.js, data/layout.js |
| S37 | inkling | create | `src/environment/certFrames.js` | I-16 | environment/frame.js, data/layout.js |
| S38 | inkling | create | `src/environment/wallMap.js` | I-17 | environment/frame.js, environment/primitives.js |
| S39 | inkling | create | `src/environment/bookshelfFrame.js` | I-18 | environment/primitives.js, environment/plant.js, data/layout.js |
| S40 | inkling | create | `src/environment/lamps.js` | I-19 | environment/primitives.js, environment/toon.js |
| S41 | inkling | create | `src/environment/props.js` | I-20 | environment/primitives.js, environment/plant.js, environment/frame.js |
| S42 | inkling | create | `src/environment/stringLights.js` | I-21 | environment/primitives.js |

★ **M4** — kamar lengkap (non-interaktif), tampak seperti gambar 1/7. Cek footprint di `ARCHITECTURE.md` §3 bila ada benda bertabrakan.

## Fase G — Interaksi Inti (kamera, raycast, buku)
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S43 | coder | create | `src/core/focusController.js` | U-14 | data/focus.js, core/events.js, core/state.js |
| S44 | coder | create | `src/core/picker.js` | U-15 | data/layout.js |
| S45 | coder | create | `src/core/spineTexture.js` | U-16 | — |
| S46 | coder | create | `src/core/bookGenerator.js` | U-17 | core/spineTexture.js, environment/toon.js, data/layout.js |
| S47 | coder | create | `src/core/frameContent.js` | U-18 | data/layout.js |
| S48 | coder | create | `src/core/interaction.js` | U-19 | core/picker.js, core/focusController.js, environment/toon.js |
| S49 | coder | create | `src/core/focusInteraction.js` | U-20 | core/picker.js, core/bookGenerator.js, core/events.js |

## Fase H — Antarmuka (JS lalu CSS per komponen)
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S50 | coder | create | `src/ui/hud.js` | U-21 | core/events.js, core/state.js, data/layout.js |
| S51 | coder | append | `src/ui/components.css` | U-21 | — |
| S52 | coder | create | `src/ui/tooltip.js` | U-22 | core/events.js, data/layout.js |
| S53 | coder | create | `src/ui/characterTabs.js` | U-23 | — |
| S54 | coder | create | `src/ui/characterPanel.js` | U-24 | ui/characterTabs.js, core/events.js |
| S55 | coder | append | `src/ui/components.css` | U-24 | — |
| S56 | coder | create | `src/ui/projectModal.js` | U-25 | core/state.js, data/layout.js |
| S57 | coder | append | `src/ui/components.css` | U-25 | — |
| S58 | coder | create | `src/ui/laptopOverlay.js` | U-26 | — |
| S59 | coder | append | `src/ui/components.css` | U-26 | — |
| S60 | coder | create | `src/ui/lightbox.js` | U-27 | core/state.js |
| S61 | coder | append | `src/ui/components.css` | U-27 | — |
| S62 | coder | create | `src/ui/mapPanel.js` | U-28 | — |
| S63 | coder | append | `src/ui/components.css` | U-28 | — |
| S64 | coder | create | `src/ui/uiRouter.js` | U-29 | data/focus.js, data/layout.js, core/events.js |
| S65 | coder | create | `src/core/wiring.js` | U-30 | core/bookGenerator.js, core/interaction.js, ui/uiRouter.js |

★ **M5** — semua klik → zoom → UI; Esc/Reset; saklar siang/malam.

## Fase I — Verifikasi
| ID | MODEL | MODE | TARGET | SPEC | DEPS |
|---|---|---|---|---|---|
| S66 | shell | run | `npm run build` | — | — |
| S67 | manual | — | QA sesuai daftar di bawah | — | — |

### Checklist QA (S67, manusia)
1. Pan (drag) & zoom (scroll) berfungsi; **tidak ada rotasi**; pan terjepit di batas.
2. Hover tiap dari 6 objek → outline terakota + tooltip label; klik → kamera meluncur ±1.1 dtk.
3. Karakter: subjek di kiri layar, panel RPG di kanan; tombol 1/2/3 ganti tab; bar skill beranimasi.
4. Rak: hover buku → keluar sedikit + tooltip `judul · tahun`; klik → modal proyek (Esc menutup). Tiap baris 10–15 buku, warna per domain.
5. Laptop: kamera frontal, overlay pas di atas layar, 5 ikon membuka tautan baru.
6. Pigura kasur & sertifikat: klik pigura → lightbox, panah kiri/kanan jalan. Peta: pin klik-able.
7. Esc & ikon rumah kembali ke home; saklar malam mengubah langit, cahaya, kartu UI.
8. Performa: ≥50 FPS di GPU integrated; `renderer.info.render.calls` ≤ 400.

### Pemecahan masalah cepat
| Gejala | Kemungkinan penyebab → perbaikan |
|---|---|
| Benda melayang / tertanam | Anchor ganda: builder anchor tunggal memanggil `placeOnAnchor` sendiri → hapus dari builder (index yang memanggil) |
| Teks punggung buku terbalik | Putar tanda `rotate(-π/2)` di `spineTexture.js` atau set `texture.repeat.x=-1` |
| Overlay laptop meleset | Cek `lid.rotation.x=-0.26` dan `FOCUS.interactive_laptop.dir/target` (harus tegak lurus layar) |
| Bayangan hilang | Dinding `cast:false` sudah benar; pastikan `renderer.shadowMap.enabled` dan semua furnitur `cast/receive:true` |
| Klik tidak mengenai objek | Pastikan `hitbox` ada & nama root `interactive_*` persis |

---

## Catatan
- Perubahan angka koordinat/kamera **hanya** di `src/data/layout.js` dan `src/data/focus.js`.
- Ingin menambah dekor baru? Buat file Inkling baru + satu baris di manifest `environment/index.js` (satu langkah `append`-style edit manual).
- Ide polish di luar antrean: marker "!" memantul di atas objek interaktif, quick-nav enam tombol untuk mobile, suara ambient lo-fi, mode `prefers-reduced-motion` (matikan debu & tween panjang).
