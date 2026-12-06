# WEB.md — Arsitektur Web "Adhistya's Room"

> Dokumen ini mengasumsikan **aset 3D sudah final** (ruangan isometrik, karakter, rak buku, papan pengalaman, sertifikat, laptop, partikel cahaya). Fokus: mengubahnya menjadi website scroll-driven yang terasa seperti situs profesional-casual ala Awwwards.
> Nilai zoom yang sekarang **tidak diubah**. Semua nilai zoom di dokumen ini diambil dari preset kamera yang sudah ada, dan hanya ditulis ulang sebagai keyframe.

---

## 1. Ringkasan Konsep

Satu canvas 3D **fixed** memenuhi layar di belakang. Di atasnya ada lapisan HTML (teks, card, tombol). Scroll tidak menggerakkan halaman secara tradisional, tetapi **menggerakkan timeline** yang mengatur kamera, blur, dan animasi card.

```
┌──────────────── viewport (100vw × 100vh) ────────────────┐
│  Layer 3  HTML UI     header, hero, card, progress, hint │
│  Layer 2  Blur mask   backdrop-filter + mask lubang fokus│
│  Layer 1  Canvas 3D   Three.js, position: fixed          │
│  Layer 0  Background  gradient krem (token warna)        │
└──────────────────────────────────────────────────────────┘
```

Alur pengguna:

```
HERO (terkunci) ──[Mulai Menjelajah]──► KARAKTER ─scroll─► RAK BUKU (Project)
   ─scroll─► PENGALAMAN ─scroll─► SERTIFIKAT ─scroll─► LAPTOP (Kontak) ─► JELAJAH BEBAS
```

---

## 2. Jawaban Soal Kamera: Fix atau Tidak?

**Saran: kamera "semi-fix".** Kamera tidak dibebaskan seperti orbit control penuh, tapi juga tidak mati total.

| Mode | Kamera | Interaksi |
|---|---|---|
| **Hero** | Terkunci, ruangan digeser ke kanan (lihat 2.1) | Hover benda → tooltip, klik benda → efek kecil, mouse parallax halus |
| **Scroll (5 scene)** | Dikendalikan timeline scroll | Parallax mouse ±2–3% saja, hover tooltip tetap hidup, klik benda tetap berfungsi |
| **Jelajah Bebas** (setelah scene terakhir) | Dilepas ke kontrol asli (drag geser, scroll zoom) | Persis seperti prototipe 3D sekarang |

Dengan begini esensi interaktif tidak hilang: pengunjung tetap bisa menyentuh benda di setiap momen, dan versi "bebas" dari prototipe tetap ada sebagai hadiah di akhir. Tombol **"Jelajah Bebas"** di scene terakhir juga bisa dipakai kapan saja lewat menu.

### 2.1 Menggeser ruangan ke kanan di Hero

Jangan menggeser object 3D-nya. Pakai **view offset kamera** supaya pusat pandang bergeser dan teks kiri punya ruang.

```ts
// Desktop: ruangan menempati ~58% kanan layar
camera.setViewOffset(
  fullW, fullH,
  -fullW * 0.18,   // geser ke kanan 18% lebar layar
  0,
  fullW, fullH
);
```

Di scene lain, offset dianimasikan ke `0` (atau ke nilai lain agar card punya tempat). Saat card muncul di kanan, offset negatif ke kiri, dan sebaliknya.

---

## 3. Tech Stack

| Kebutuhan | Pilihan | Alasan |
|---|---|---|
| Build | **Vite + TypeScript** | Cepat, mudah deploy statis |
| 3D | **Three.js** (yang sudah ada) | Tidak perlu migrasi |
| Timeline & scroll scrub | **GSAP + ScrollTrigger** | Standar industri untuk scroll-driven |
| Smooth scroll | **Lenis** | Scroll halus, terintegrasi dengan GSAP ticker |
| Pemecah teks animasi | **SplitType** (atau SplitText) | Reveal per baris/huruf |
| State ringan | **Zustand vanilla** atau objek store sendiri | Sinkron antara DOM dan 3D |
| Gaya | **CSS variables + CSS modules** (atau Tailwind) | Token warna/font konsisten, mudah dark mode |
| Hosting | **Vercel / Netlify / Cloudflare Pages** | Static, CDN, HTTPS |

---

## 4. Struktur Folder

```
adhistya-room/
├─ index.html                 # semantik: <header>, <main>, <section> per scene
├─ vite.config.ts
├─ public/
│  ├─ models/                 # .glb terkompres (Draco/Meshopt)
│  ├─ textures/               # .ktx2 / .webp
│  ├─ fonts/                  # woff2 self-hosted
│  └─ og-image.png
└─ src/
   ├─ main.ts                 # bootstrap: loader → init semua modul
   ├─ config/
   │  ├─ cameraStops.ts       # SEMUA keyframe kamera (satu sumber kebenaran)
   │  ├─ content.ts           # semua teks: project, pengalaman, sertifikat, kontak
   │  └─ tokens.ts            # warna/ease/durasi untuk JS
   ├─ three/
   │  ├─ scene.ts             # renderer, scene, lighting
   │  ├─ room.ts              # load model + rig karakter
   │  ├─ cameraRig.ts         # kamera + setViewOffset + parallax mouse
   │  ├─ picking.ts           # raycaster: hover tooltip + klik benda
   │  ├─ freeControls.ts      # kontrol drag/zoom (mode jelajah bebas)
   │  ├─ focusProjector.ts    # 3D point → koordinat layar (untuk blur mask)
   │  └─ particles.ts         # debu cahaya (dikurangi di mobile)
   ├─ scroll/
   │  ├─ lenis.ts             # init Lenis + sambung ke gsap.ticker
   │  ├─ lockUnlock.ts        # kunci scroll saat hero, buka setelah klik
   │  └─ timeline.ts          # master timeline + 5 scene
   ├─ ui/
   │  ├─ hero.ts              # judul, subjudul, CTA, animasi masuk/keluar
   │  ├─ characterPanel.ts    # character sheet (Profil/Skill/Quest)
   │  ├─ shelfCards.ts        # 6 card rak buku
   │  ├─ experienceCards.ts   # card pengalaman
   │  ├─ certCards.ts         # card sertifikat
   │  ├─ contactPanel.ts      # layar laptop "Portfolio OS"
   │  ├─ blurMask.ts          # overlay blur dengan lubang fokus
   │  ├─ progressRail.ts      # indikator scene di sisi kanan/kiri
   │  ├─ topbar.ts            # nama, home, toggle tema, tombol mute
   │  └─ cursor.ts            # kursor kustom (opsional)
   ├─ state/store.ts          # mode, scene aktif, tema, reducedMotion
   ├─ styles/
   │  ├─ tokens.css           # palet + font + radius + shadow
   │  ├─ base.css
   │  └─ components.css
   └─ utils/                  # ease, clamp, damp, device detect
```

---

## 5. State Machine

```
LOADING → HERO_LOCKED → INTRO_TRANSITION → SCROLL_TOUR → FREE_EXPLORE
                ▲                                  │            │
                └───────────── Home (ikon rumah) ──┴────────────┘
```

| State | Scroll | Kamera | Kontrol |
|---|---|---|---|
| `LOADING` | mati | idle | loader progress |
| `HERO_LOCKED` | **mati** (`lenis.stop()`) | preset Hero | hover/klik benda, parallax |
| `INTRO_TRANSITION` | mati (± 1.6 dtk) | tween otomatis ke Karakter | mati |
| `SCROLL_TOUR` | **hidup**, scrub timeline | dari timeline | hover/klik benda, parallax kecil |
| `FREE_EXPLORE` | mati | `freeControls` | drag + zoom seperti prototipe |

Tombol **Home** dan tombol **Esc** kembali ke `HERO_LOCKED` (scroll direset ke 0 dengan animasi).

---

## 6. Hero (Layar Pertama)

### Layout desktop (≥ 1024px)

```
┌───────────────────────────────────────────────────────────────┐
│ Adhistya's Room  [⌂]                                      [☀] │
│                                                               │
│  ✦ AI & SYSTEMS ENGINEER           ┌─────────────────────┐    │
│                                    │                     │    │
│  Membangun AI yang                 │     RUANGAN 3D      │    │
│  hangat dan                        │   (kamera fix,      │    │
│  bisa dipakai.                     │    digeser kanan)   │    │
│                                    │                     │    │
│  Portofolio interaktif...          └─────────────────────┘    │
│                                                               │
│  [ Mulai Menjelajah ↓ ]    ● ○ ○ ○ ○ ○                        │
│                                                               │
│       Seret: geser · Klik benda untuk menjelajah              │
└───────────────────────────────────────────────────────────────┘
```

### Isi

- **Eyebrow** (mono, kecil): `AI & SYSTEMS ENGINEER · YOGYAKARTA`
- **Judul** (serif besar, 2–3 baris, reveal per baris):
  *"Membangun AI yang hangat, efisien, dan bisa dipakai."*
- **Subjudul** (1–2 kalimat): ambil dari bio di character sheet.
- **CTA utama**: tombol `Mulai Menjelajah ↓` bergaya neo-brutalist yang sama dengan tombol topbar (border tebal, bayangan offset).
- **CTA sekunder** (teks kecil): `Lewati ke kontak`
- **Hint** di bawah: dipertahankan dari versi sekarang.

### Animasi masuk (setelah loader)

1. Canvas fade-in + kamera dolly kecil (zoom 0.94 → 1.0), 1.4 dtk, `power3.out`
2. Eyebrow → judul (per baris, `yPercent: 110 → 0`, stagger 0.08) → subjudul → CTA
3. Karakter melakukan idle/lambai kecil

### Klik "Mulai Menjelajah" (`INTRO_TRANSITION`)

Urutan satu timeline, total ± 1.6 dtk:

1. Judul, subjudul, CTA **keluar ke kiri** + fade (0 → 0.5 dtk, stagger)
2. Kamera tween ke **stop Karakter**, view offset bergerak ke posisi scene 1 (0.2 → 1.4 dtk, `expo.inOut`)
3. Panel karakter mulai masuk di akhir (1.2 dtk)
4. `lenis.start()` dan progress rail muncul → state jadi `SCROLL_TOUR`

---

## 7. Scroll Tour: 5 Scene

Seluruh tour berada dalam **satu section `pin`** setinggi total scroll. Tidak ada halaman yang benar-benar bergeser.

**Total tinggi scroll ≈ 700vh.** Rincian:

| # | Scene | Range scroll | Kamera | Blur | UI |
|---|---|---|---|---|---|
| 1 | **Karakter** | 0 – 120vh | Fokus karakter | Latar blur ringan | Character sheet 3 tab |
| 2 | **Project (rak buku)** | 120 – 300vh | Fokus rak penuh | Kiri-kanan rak blur | 6 card per rak |
| 3 | **Pengalaman** | 300 – 440vh | Fokus papan scroll kiri | Blur sedang, ruangan tak perlu terlihat | 5 card pengalaman |
| 4 | **Sertifikat** | 440 – 560vh | Lebih zoom ke papan kanan | Blur sedang | 4 card sertifikat |
| 5 | **Kontak (laptop)** | 560 – 700vh | Masuk ke layar laptop | Blur kuat di luar layar | Portfolio OS + CTA |

Antar-scene ada **zona transisi ±20vh** (kamera bergerak, card lama keluar, card baru masuk). Di tengah scene ada zona **diam ±60vh** supaya orang sempat membaca.

### 7.1 Scene 1 — Karakter

- Kamera mendekat ke karakter (zoom preset "karakter" dari prototipe).
- Panel **Character Sheet** masuk dari kanan (slide + fade), isinya sama dengan versi sekarang.
- Tab diganti **mengikuti scroll**, bukan klik: sepertiga pertama = Profil, kedua = Skill, ketiga = Quest. Pengunjung tetap bisa klik tab, dan tab yang diklik menang sampai scroll berikutnya.
- Bar XP `LV. 24` terisi saat scene aktif.
- Hover tooltip tetap jalan.

### 7.2 Scene 2 — Project (Rak Buku)

Seperti gambar ke-3, tapi **lebih fokus ke rak** sampai satu rak memenuhi sekitar 70% tinggi layar.

- Sisi kiri-kanan rak diberi **blur** (lihat bagian 9).
- Ada **6 card mengambang**, satu per rak, muncul bergantian saat scroll. Card yang aktif terhubung ke rak dengan **garis tipis (leader line)** dan rak aktif diberi highlight (buku sedikit terangkat/bercahaya).
- Kamera **bergeser vertikal** sedikit mengikuti rak aktif (pan ke atas–bawah, bukan zoom).

| Rak (warna) | Kategori | Isi buku yang sudah ada | Teks card (contoh) |
|---|---|---|---|
| 1 Merah | **Machine Learning Klasik** | Churn Predictor, Credit Risk Scorer, Demand Forecaster, Anomaly Guard, Feature Store Lite | "Model tabular yang dipakai untuk keputusan nyata: churn, risiko kredit, dan prediksi permintaan." |
| 2 Biru | **Computer Vision** | Doc Scanner, Pose Tracker, Traffic Counter, Leaf Classifier, Depth Estimator | "Dari deteksi objek hingga estimasi kedalaman, dioptimalkan agar jalan di perangkat sederhana." |
| 3 Hijau | **NLP** | NER Pipeline, Contract Summarizer, Sentiment Radar, InfoQA Assistant, Topic Miner | "Memahami teks Indonesia: ekstraksi entitas, ringkasan, dan tanya-jawab." |
| 4 Kuning | **Data & Analitik** | Energy Telemetry, Retail Funnel, A/B Test Engine, Matrix Warehouse | "Pipeline data, eksperimen, dan dashboard yang membantu orang memilih dengan percaya diri." |
| 5 Ungu | **Sistem & Keamanan** | Log Sentinel, Packet Watcher, Container Hardener, ZeroTrust Proxy, Vault CLI, Daemon Monitor | "Tooling Linux, container, dan jaringan. Sisi tinkerer yang suka membongkar sistem." |
| 6 Teal | **Eksperimen & Kreatif** | Isometric Room, Canvas Studio, Markdown Garden, Audio Lo-Fi Pad, Shader Sandbox, Task Sprint Board | "Proyek sampingan: web interaktif, shader, dan alat kecil yang dibuat untuk bersenang-senang." |

**Isi card** (konsisten tiap rak):

```
[ikon/nomor rak]  NAMA KATEGORI                 ← mono kecil, huruf besar
Judul pendek yang kuat                          ← serif
1–2 kalimat deskripsi
[ tag stack ] [ tag stack ] [ tag stack ]       ← chip mono
12 proyek · 2022–2025                           ← meta kecil
[ Lihat daftar proyek → ]                       ← buka modal list buku
```

**Interaksi buku:** hover → tooltip "Nama · tahun" (sudah ada). Klik → buku keluar sedikit dan membuka **modal proyek** (judul, deskripsi, stack, tautan GitHub/demo, gambar/GIF).

### 7.3 Scene 3 — Pengalaman

- Kamera pindah ke **dinding kiri** tempat papan scroll berada (gambar ke-4). Ruangan lain tidak perlu terlihat, jadi blur lebih kuat dan vignette ditambah.
- Lima kertas di dinding masing-masing punya **card yang membesar dari posisi kertasnya** saat discroll (efek "kertas dibaca").
- Urutan (kronologis, terbaru dulu):

| Kertas | Jenis | Isi card |
|---|---|---|
| Magang Machine Learning Engineer | Magang | Peran, perusahaan, periode, 2–3 poin dampak berangka |
| Finalis Kompetisi AI Nasional | Prestasi | Nama lomba, tahun, apa yang dibangun |
| Asisten Riset Lab Visi Komputer | Riset | Lab, topik riset, hasil |
| Hackathon Data & Analitik | Kompetisi | Tim, masalah, hasil |
| Workshop Sistem & Keamanan Linux | Pelatihan | Materi, takeaway |

- Garis waktu vertikal tipis di sisi card, dengan titik yang menyala sesuai item aktif.

### 7.4 Scene 4 — Sertifikat

- Dari Pengalaman, kamera **bergerak melintasi sudut ruangan** ke dinding kanan dan **zoom lebih dekat** daripada scene lain (gambar ke-5, empat sertifikat memenuhi sekitar 60% layar).
- Empat card (Deep Learning Specialization, Juara Nasional Data Science Challenge, Machine Learning Operations Workshop, Linux & Cloud Security Fundamentals) muncul satu per satu, sertifikat terkait diberi highlight.
- Setiap card: penerbit, tahun, ID kredensial, tombol `Verifikasi ↗`.
- Efek tambahan: sinar matahari dari jendela sedikit menguat (intensitas light dianimasikan).

### 7.5 Scene 5 — Kontak (Laptop)

- Kamera masuk ke **layar laptop** sampai layar memenuhi sekitar 80% viewport. Di sini zoom paling dekat, dan latar di luar layar di-blur kuat.
- Layar menampilkan **Portfolio OS** (gambar ke-6) sebagai UI HTML yang ditempel ke plane 3D lewat `CSS3DRenderer`, atau overlay HTML yang disejajarkan dengan layar. **Saran: overlay HTML + `matrix3d` hasil proyeksi** agar teks tajam dan bisa diklik.
- Sidebar: About, Projects, Experience, GitHub, LinkedIn, Contact. Tab atas: About / Projects / Contact tetap bekerja.
- Di bawah layar muncul **CTA besar**: `Ayo ngobrol → email@domain.com`, tombol salin email, dan tombol `Jelajah Bebas`.
- Footer kecil: tautan sosial, "Dibuat dengan Three.js · 2026".

---

## 8. Kamera: Satu Sumber Kebenaran

Semua keyframe ada di `config/cameraStops.ts`. **Nilai zoom diambil dari preset zoom yang sudah cocok di prototipe.** Posisi/target diisi dari preset klik-benda yang sudah ada.

```ts
export type CameraStop = {
  id: 'hero' | 'character' | 'shelf' | 'experience' | 'certs' | 'laptop';
  position: [number, number, number];
  target:   [number, number, number];
  zoom: number;                 // dari preset prototipe (JANGAN diubah)
  viewOffsetX: number;          // -0.18 = ruangan geser kanan
  viewOffsetY: number;
  blur: { px: number; focus: [number, number]; radius: number };
};

export const stops: CameraStop[] = [
  { id: 'hero',       /* ... */ viewOffsetX: -0.18, blur: { px: 0,  focus: [0.5,0.5], radius: 1.0 } },
  { id: 'character',  /* ... */ viewOffsetX:  0.10, blur: { px: 4,  focus: [0.4,0.55], radius: 0.38 } },
  { id: 'shelf',      /* ... */ viewOffsetX: -0.06, blur: { px: 8,  focus: [0.42,0.5], radius: 0.34 } },
  { id: 'experience', /* ... */ viewOffsetX:  0.10, blur: { px: 10, focus: [0.4,0.5],  radius: 0.30 } },
  { id: 'certs',      /* ... */ viewOffsetX: -0.08, blur: { px: 10, focus: [0.45,0.5], radius: 0.30 } },
  { id: 'laptop',     /* ... */ viewOffsetX:  0,    blur: { px: 14, focus: [0.5,0.5],  radius: 0.30 } },
];
```

### Kamera mulus

- Interpolasi **posisi, target, zoom, offset** dalam satu timeline (bukan banyak tween terpisah) supaya tidak ada gerakan yang tidak sinkron.
- Jalur antar-stop memakai **`CatmullRomCurve3`** agar kamera mengalir melengkung, bukan garis lurus.
- Ease: `power2.inOut` untuk antar-scene, `none` untuk scrub (Lenis yang menghaluskan).
- Kamera dikejar dengan **damping** per frame (`damp(current, target, lambda=6, dt)`), jadi masih terasa halus walau scroll loncat.
- Parallax mouse ditambahkan **setelah** timeline: `final = timeline + mouseOffset`, dibatasi ±2–3% dan dimatikan di mobile.
- Gunakan `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`.

---

## 9. Efek Blur Fokus

Blur 3D sungguhan (depth of field) mahal. **Rekomendasi: overlay CSS dengan lubang fokus.**

```html
<div id="blur-mask"></div>
```

```css
#blur-mask {
  position: fixed; inset: 0; pointer-events: none;
  backdrop-filter: blur(var(--blur-px, 0px));
  -webkit-backdrop-filter: blur(var(--blur-px, 0px));
  /* lubang transparan di area fokus; sisanya terkena blur */
  -webkit-mask-image: radial-gradient(
    ellipse var(--r-x, 40%) var(--r-y, 50%) at var(--fx, 50%) var(--fy, 50%),
    transparent 55%, #000 100%);
          mask-image: radial-gradient(
    ellipse var(--r-x, 40%) var(--r-y, 50%) at var(--fx, 50%) var(--fy, 50%),
    transparent 55%, #000 100%);
}
```

- `--blur-px`, `--fx`, `--fy`, `--r-x`, `--r-y` dianimasikan GSAP sesuai `stop.blur`.
- `focusProjector.ts` memproyeksikan titik 3D fokus (mis. pusat rak) ke koordinat layar tiap frame, sehingga lubang fokus **selalu menempel** pada objek meski kamera bergerak.
- Vignette hangat (`radial-gradient` oranye gelap tipis) di atas blur agar card lebih terbaca.
- Opsi lanjutan (hanya jika performa aman): `BokehPass` dari postprocessing hanya di desktop.

---

## 10. Sistem Desain

### 10.1 Palet (mengikuti gambar yang ada)

```css
:root {
  /* Netral hangat */
  --cream-50:  #FBF4EA;   /* latar halaman, panel */
  --cream-100: #F5E6D3;
  --cream-200: #E8CFB0;

  /* Tinta */
  --ink-900:   #2B1810;   /* teks utama, border tebal */
  --ink-700:   #5A3A28;
  --ink-500:   #8A6650;

  /* Aksen */
  --orange-500:#E07B39;   /* aksi utama, avatar AD */
  --orange-600:#C9622A;
  --rust-600:  #A62E1B;   /* karpet, highlight tajam */
  --amber-500: #E8A33D;
  --olive-600: #7A7A3A;
  --teal-700:  #2F6B50;
  --navy-800:  #2F4A4A;

  /* UI */
  --border:    2.5px solid var(--ink-900);
  --shadow-pop: 4px 4px 0 var(--ink-900);   /* gaya tombol/card sekarang */
  --radius-md: 14px;
  --radius-pill: 999px;
}

[data-theme="dark"] {
  --cream-50:  #1E1410;
  --cream-100: #2A1C15;
  --cream-200: #3A281D;
  --ink-900:   #FBF4EA;
  --ink-700:   #E8CFB0;
  --ink-500:   #B89677;
  --shadow-pop: 4px 4px 0 #000;
}
```

Toggle ☀ di topbar: ganti `data-theme`, ubah juga warna cahaya matahari/lampu di scene 3D (siang hangat ↔ senja/malam dengan lampu menyala).

### 10.2 Tipografi

Mengikuti gaya yang sudah dipakai di gambar: serif tebal untuk judul, mono untuk label.

| Peran | Font | Catatan |
|---|---|---|
| Display / judul | **Fraunces** (variable, 600–800) atau serif tebal yang sekarang | Sedikit "soft", cocok dengan low-poly hangat |
| Body | **Inter** atau **DM Sans** | Terbaca untuk paragraf |
| Label/UI/tag | **JetBrains Mono** atau **Space Mono** | Huruf besar kecil + letter-spacing 0.04em |

Skala (fluid):

```css
--fs-hero:  clamp(2.6rem, 6.2vw, 5.8rem);
--fs-h2:    clamp(1.8rem, 3.2vw, 3rem);
--fs-body:  clamp(0.95rem, 1.05vw, 1.1rem);
--fs-label: 0.75rem;
```

Self-host `woff2`, `font-display: swap`, preload font display.

### 10.3 Komponen

- **Tombol primer**: bg oranye, border tebal, `box-shadow` offset; hover → geser (-2px,-2px) + shadow membesar; active → "tertekan".
- **Card mengambang**: bg `--cream-50` 92% + `backdrop-filter: blur(8px)`, border tebal, shadow offset, sudut membulat, sedikit rotasi acak (±0.6°) agar terasa "tempelan".
- **Chip/tag**: pill, border 1.5px, font mono.
- **Tooltip benda 3D**: sudah ada, dipertahankan.
- **Progress rail**: 6 titik vertikal di tepi, label muncul saat hover, titik aktif membesar.

### 10.4 Animasi UI

| Elemen | Masuk | Keluar |
|---|---|---|
| Judul | split per baris, `yPercent 110→0`, 0.9 dtk, `expo.out` | ke kiri + fade, 0.5 dtk |
| Card | `x: 60→0`, `opacity`, `rotate: 3→0`, stagger 0.08 | `x: -40`, `opacity 0` |
| Leader line | `stroke-dashoffset` digambar | dihapus |
| Angka (XP, jumlah proyek) | count-up | n/a |
| Tombol | skala 0.9→1 elastis ringan | n/a |

Satu ease signature untuk seluruh situs: `cubic-bezier(0.22, 1, 0.36, 1)`.

---

## 11. Integrasi Scroll (potongan inti)

```ts
// scroll/lenis.ts
import Lenis from 'lenis';
import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';

export const lenis = new Lenis({ duration: 1.2, smoothWheel: true, lerp: 0.08 });
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);
lenis.stop();                       // hero: scroll terkunci
```

```ts
// scroll/timeline.ts
const tl = gsap.timeline({
  scrollTrigger: {
    trigger: '#tour',
    start: 'top top',
    end: '+=700%',
    scrub: 0.8,                     // scrub halus
    pin: '#stage',
    anticipatePin: 1,
    onUpdate: (self) => store.setProgress(self.progress),
  },
  defaults: { ease: 'none' },
});

// Contoh satu scene: label dipakai untuk menandai scene aktif
tl.addLabel('character', 0)
  .to(camRig, { ...toStop('character'), duration: 1.2 }, 'character')
  .from('#char-panel', { xPercent: 20, autoAlpha: 0, duration: 0.4 }, 'character+=0.3')
  .addLabel('shelf', 1.2)
  .to(camRig, { ...toStop('shelf'), duration: 1.0, ease: 'power2.inOut' }, 'shelf')
  .to('#blur-mask', blurVars('shelf'), 'shelf')
  .from('.shelf-card', { x: 60, autoAlpha: 0, stagger: 0.25 }, 'shelf+=0.4');
// ...lanjut experience, certs, laptop
```

```ts
// scroll/lockUnlock.ts
startBtn.addEventListener('click', () => {
  store.set('INTRO_TRANSITION');
  heroOutTl.play().then(() => {
    lenis.start();
    store.set('SCROLL_TOUR');
  });
});
```

Catatan penting:

- Saat `INTRO_TRANSITION`, nilai awal timeline scroll harus **sama dengan kondisi akhir** animasi intro agar tidak "loncat".
- `snap` opsional ke label scene dengan `ease: 'power2.inOut'`, `delay: 0.15`, supaya berhenti rapi di tiap scene. Aktifkan hanya jika terasa tidak mengganggu.
- Tombol keyboard: `↓/PageDown` pindah scene, `Esc` ke Hero, `Tab` fokus ke card.

---

## 12. Interaktivitas yang Dipertahankan

| Fitur prototipe | Di web |
|---|---|
| Hover benda → tooltip | Tetap, di semua mode |
| Klik benda → fokus + panel | Di mode scroll: loncat ke scene terkait (`lenis.scrollTo(label)`) |
| Seret: geser | Aktif di Hero (ringan) dan Jelajah Bebas |
| Scroll: zoom | Nonaktif saat tour (scroll dipakai tour), aktif di Jelajah Bebas |
| Esc / "Kembali" | Kembali ke Hero |
| Toggle tema | Tetap di topbar |

Klik benda saat tour (mis. klik laptop dari scene 1) **tidak memutus tour**: kamera dan scroll ikut dipindah ke scene tujuan lewat `lenis.scrollTo`.

---

## 13. Responsif & Mobile

| Breakpoint | Layout hero | Perilaku |
|---|---|---|
| ≥ 1024 | Teks kiri, 3D kanan | Parallax mouse aktif |
| 640–1023 | Teks atas, 3D bawah (50/50) | Parallax mati |
| < 640 | 3D memenuhi layar, teks sebagai overlay bawah | Card jadi **bottom sheet** |

- Di mobile, scroll tour memakai total tinggi lebih pendek (±500vh) dan card bergantian di **bawah layar**, bukan di samping.
- Kurangi partikel, matikan shadow map resolusi tinggi, `pixelRatio` maks 1.5.
- Seret satu jari hanya bergeser saat Jelajah Bebas, supaya tidak mengganggu scroll halaman.

---

## 14. Performa

- Model `.glb` dikompres **Draco/Meshopt**, tekstur **KTX2**. Target total aset < 6 MB.
- **Loader** dengan progress (persentase + animasi kecil karakter), minimal tampil 0.8 dtk agar tidak berkedip.
- Render **on-demand** saat Hero idle (turunkan ke 30 fps jika tab tidak aktif / tidak ada interaksi).
- Pakai `InstancedMesh` untuk buku-buku di rak (±35 buku).
- `will-change: transform` hanya pada card yang sedang animasi.
- Target: LCP < 2.5 dtk (teks hero tampil sebelum 3D selesai), 60 fps di laptop menengah.
- Auto-turunkan kualitas (DPR, partikel, bayangan) bila rata-rata FPS < 45 selama 2 dtk.

---

## 15. Aksesibilitas & SEO

- **`prefers-reduced-motion`**: nonaktifkan parallax, ganti transisi kamera jadi *cross-fade*, scroll tetap berfungsi tanpa blur animasi.
- Seluruh konten (project, pengalaman, sertifikat, kontak) ada di **DOM sebagai teks nyata** (bisa di-hide visual), sehingga bisa dibaca screen reader dan mesin pencari.
- Tombol punya `aria-label`, urutan fokus mengikuti scene, ring fokus jelas (outline oranye 3px).
- Kontras teks di atas card ≥ 4.5:1.
- **Fallback tanpa WebGL**: versi statis (gambar render ruangan + daftar konten biasa).
- `<title>`, meta description, Open Graph, JSON-LD `Person`, `sitemap.xml`.

---

## 16. Rencana Pengerjaan

| Fase | Pekerjaan | Hasil |
|---|---|---|
| **1. Fondasi** | Vite + TS, tokens CSS, font, canvas fixed, loader, store | Ruangan tampil full-screen |
| **2. Hero** | Layout kiri-kanan, `setViewOffset`, animasi masuk, tombol Mulai | Hero jadi |
| **3. Kamera & scroll** | Lenis + ScrollTrigger, `cameraStops`, transisi intro | Tour kamera mulus (tanpa UI) |
| **4. Scene UI** | Character panel, 6 card rak, pengalaman, sertifikat, layar laptop | Konten lengkap |
| **5. Blur & polish** | Blur mask + projector, leader line, highlight benda, progress rail | Terlihat "Awwwards" |
| **6. Jelajah Bebas & tema** | Kontrol bebas, dark mode, klik benda → lompat scene | Interaktif penuh |
| **7. Responsif & performa** | Mobile layout, auto-quality, reduced motion, fallback | Aman di semua perangkat |
| **8. Rilis** | SEO, OG image, analytics, deploy, uji lintas browser | Online |

---

## 17. Checklist Konten (perlu diputuskan sebelum rilis)

- [ ] **Data tidak konsisten:** character sheet menulis **Universitas Gadjah Mada, Yogyakarta**, sedangkan layar laptop menulis **FMIPA UNESA Surabaya**. Pilih satu.
- [ ] **Nama:** character sheet "Adhistya", laptop "Adhistya Wildan". Samakan.
- [ ] **Role:** "AI & Systems Engineer" vs "AI & ML Engineer". Samakan.
- [ ] Semua teks bertanda **(GANTI)** pada character sheet dan sertifikat diganti data asli.
- [ ] Tautan GitHub, LinkedIn, Instagram, X, YouTube (di layar laptop saat ini masih contoh).
- [ ] Email kontak dan CV (PDF) untuk tombol unduh.
- [ ] Deskripsi, stack, dan tautan untuk setiap buku proyek (±35 item).
- [ ] Detail pengalaman: periode, institusi, dampak berangka.
- [ ] Penerbit, tahun, dan ID kredensial sertifikat.
- [ ] Jam di layar laptop: sebaiknya waktu asli pengunjung, bukan `12:54` statis.

---

## 18. Definisi Selesai

- Halaman pertama **tidak bisa di-scroll** sampai tombol "Mulai Menjelajah" diklik.
- Transisi hero → karakter berlangsung mulus tanpa loncatan kamera.
- Tiap scene memiliki fokus kamera, blur, dan card yang konsisten, tanpa tumpang-tindih teks.
- Hover, klik benda, dan Jelajah Bebas tetap berfungsi.
- 60 fps pada laptop menengah, 30+ fps pada HP kelas menengah.
- Lighthouse: Performance ≥ 85, Accessibility ≥ 95, SEO ≥ 95.
- Tidak ada teks placeholder "(GANTI)" yang tersisa.
