# plan_inkling.md — Panduan Model 3D Lokal (`ccore/Inkling-2-Mini-3D-Coder`)

> Orchestrator menyuntikkan: `ARCH_CORE` + blok `INKLING_CORE` + **satu** seksi `[I-xx]` + signature DEPS.
> Semua file Inkling ada di `src/environment/`. Helper (`toon.js`, `primitives.js`) dibuat lebih dulu oleh model coder.

<!-- INKLING_CORE:START -->
## ATURAN EMAS INKLING
1. Keluarkan HANYA isi file JS. Tanpa penjelasan.
2. Gaya cozy-cartoon (referensi gambar 1 & 7): bentuk sederhana, chunky, sudut membulat (`rbox`), outline ink otomatis. Maks 60 mesh/file.
3. Buat mesh HANYA lewat helper di bawah. Warna dari `PALETTE`; angka posisi/ukuran persis seperti SPEC.
4. Posisi `{x,y,z}` pada helper = PUSAT mesh, relatif ke group. Group dikembalikan di origin lokal (lihat ARCH_CORE C).
5. Dilarang: light baru (kecuali lighting.js), file aset, `MeshStandardMaterial`, import selain yang tertulis.
6. Pola: `const g = grp('nama'); g.add(box(...), ...); return g;`

## CHEAT SHEET HELPER
```
import * as THREE from 'three';
import { PALETTE, ANCHORS, FRAMES, SHELF, CHARACTER, NAMES, rowY } from '../data/layout.js';
import { box, rbox, cyl, sphere, canvasTex, hitbox, grp, placeOnAnchor } from './primitives.js';
import { toonMat, addOutline } from './toon.js';
box(w,h,d,color,o) rbox(w,h,d,color,o)   // rbox = sudut membulat o.r
cyl(rTop,rBot,h,color,o) sphere(r,color,o)   // cone = cyl(0,r,h)
o = {x,y,z, rx,ry,rz, sx,sy,sz, seg, r, t(outline), outline:false, cast, receive, emissive, emissiveIntensity, map}
canvasTex(w,h,(ctx,w,h)=>{...}) → CanvasTexture   hitbox(w,h,d,o) → mesh transparan 'hitbox'
grp(name,...children) → Group   placeOnAnchor(group,'bed') (hanya jika SPEC menyuruh)
```
<!-- INKLING_CORE:END -->

---

## [I-01] `room.js` — `buildRoomShell()` (menaruh sendiri)
Group `room_shell`.
- Lantai: box 10×0.4×10 @ (0,-0.2,0), `PALETTE.floor`. Sisi atas pakai tekstur papan kayu: `canvasTex(512,512)` — 8 papan vertikal, tiap papan warna acak antara `woodLight/floor/wood`, garis pemisah `woodDark` alpha .35. Pakai BoxGeometry + material array manual (index 2 = bertekstur, sisanya `toonMat(floor)`), lalu `addOutline`.
- Dinding kiri: box 0.2×6×10.2 @ (-5.1,3,-0.1) `wallLeft`. Dinding belakang: box 10.2×6×0.2 @ (-0.1,3,-5.1) `wallBack`. Keduanya `cast:false`.
- Baseboard `woodLight`: box 0.06×0.18×10 @ (-4.97,0.09,0); box 10×0.18×0.06 @ (0,0.09,-4.97).
- Dado tipis: strip 0.04 tinggi `woodLight` di y=1.5 sepanjang kedua dinding.

## [I-02] `lighting.js` — `buildLighting()` (menaruh sendiri)
Group `lighting` berisi:
- `HemisphereLight(0xFFE2B8, 0x8A5A3C, 0.8)`.
- `DirectionalLight` `sun`: warna `glowWarm`, intensitas 2.4, posisi (3,7,-10), target (1,0,1) (tambahkan target ke group). `castShadow`, mapSize 2048, kamera shadow ortho ±9, near 1, far 30, `bias -0.0004`, `normalBias 0.02`.
- 3 `PointLight` intensitas 0 (siang): `glow_laptop` (glowScreen, (-0.3,1.9,-3.2), jarak 5), `glow_nightstand` (glowWarm, (-4.4,1.3,-1.45), jarak 4), `glow_floorlamp` (glowWarm, (3.8,1.9,-3.4), jarak 5).
- `userData.setMode(mode)` dengan `gsap.to(..., {duration:1.2})` pada intensitas & warna (tween `color.r/g/b`):
  - day: hemi 0.8 (`#FFE2B8`/`#8A5A3C`), sun 2.4 `#FFC074`, tiga glow 0.
  - night: hemi 0.35 (`#3A4A8C`/`#1A1530`), sun 0.35 `#7F95FF`, laptop 1.4, nakas 1.6, lampu lantai 1.6.

## [I-03] `window.js` — `buildWindow()` (anchor `window`)
Group `window`, origin = pusat jendela, lebar 2.0, tinggi 2.4.
- Frame `woodDark`: atas/bawah box 2.0×0.12×0.14 @ y=±1.14; kiri/kanan box 0.12×2.4×0.14 @ x=±0.94.
- Langit: Plane 1.76×2.16 @ z=0.01, `MeshBasicMaterial` (`toneMapped:false`). Dua tekstur `canvasTex(256,256)`:
  - day: gradien vertikal `#FFF0C2→#FFC074→#F59E5B` + cakram matahari (cx 70%, cy 62%, r 38) `#FFF6D6`.
  - night: gradien `#0F1330→#2A2F5E` + 14 bintang + bulan.
- Mullion `woodDark`: 1 vertikal 0.06×2.16×0.1 @ x=0; 2 horizontal 1.76×0.06×0.1 @ y=±0.36.
- Ambang: rbox 2.3×0.1×0.35 @ (0,-1.25,0.1) `woodLight`.
- Blinds tergulung: 9 slat box 1.8×0.07×0.05 `fabricCream` @ y = 1.12 − k·0.1 (k=0..8) + tali tipis ink.
- `userData.setMode(mode)`: ganti `material.map` langit.

## [I-04] `lightShafts.js` — `buildLightShafts()` (menaruh sendiri)
Group `light_shafts`. Material: `MeshBasicMaterial({map, color:glowWarm, transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide})`.
- Beam: titik jendela W=(1.8,3.2,-4.9), lantai F=(0.8,0.015,0.1), v=F−W (panjang ≈6.0). Dua Plane 2.0×|v| menyilang (plane kedua `rotateY(π/2)` setelah orientasi), posisi = (W+F)/2, `quaternion.setFromUnitVectors((0,1,0), v.normalize())`. Tekstur `canvasTex(64,256)`: alpha vertikal 0.55 (atas) → 0 (bawah) + tepi horizontal lembut. Opacity siang 0.5.
- Patch lantai: Plane 2.0×3.8, `rotation.x=-π/2`, posisi (0.8,0.015,0.1). Tekstur `canvasTex(128,256)`: 2×3 sel terang `#FFE2A8` dengan garis kisi gelap lembut. Opacity 0.35, `renderOrder 2`.
- `userData.setMode`: opacity → 0 saat night (gsap), kembali saat day.

## [I-05] `dust.js` — `buildDustMotes()` (menaruh sendiri)
`THREE.Points` 140 partikel, acak dalam x 0…3.2, y 0.4…4.4, z -4.6…1.5. `PointsMaterial({size:6, sizeAttenuation:false, map: radial-gradient canvasTex 32px, color:glowWarm, transparent:true, opacity:.8, blending:Additive, depthWrite:false})`.
`userData.update(t,dt)`: tiap partikel naik 0.03–0.08/dtk + goyang sin pada x; bila y>4.4 reset ke 0.4. `userData.setMode`: night → opacity .25 & warna `#9FB4FF`.

## [I-06] `plant.js` — `buildPlant(variant='pot', s=1)`
Group `plant`, origin di dasar pot. Pot cyl terakota; tanah cyl ink-gelap tipis; daun = sphere `leaf/leafDark` skala (.5,1.3,.25) diputar keluar.
- `pot`: pot rt.13 rb.1 h.2; 6 daun tinggi ≈.35.
- `tall`: pot rt.2 rb.16 h.35; 9 daun hingga y≈1.2.
- `sprout`: pot kecil rt.09 h.14; 3 daun.
Seluruh group `scale.setScalar(s)`. `userData.update`: daun bergoyang `rotation.z += sin(t·0.8)·0.0008`.

## [I-07] `bed.js` — `buildBed()` (anchor `bed`)
Origin = pusat kasur di lantai; panjang sumbu X, kepala di -X. `cast/receive: true`.
- 4 kaki box 0.12×0.2×0.12 @ (±1.45,0.1,±0.9) `woodDark`.
- Rangka rbox 3.2×0.3×2.0 @ (0,0.35,0) `woodLight`.
- Kasur rbox 3.1×0.25×1.9 @ (0,0.625,0) `fabricCream` (atas y=0.75).
- Selimut rbox 2.1×0.14×1.96 @ (0.5,0.77,0) `fabricOrange`; lipatan rbox 0.3×0.16×1.98 @ (-0.55,0.79,0) `fabricCream`; kain jatuh rbox 2.1×0.45×0.06 @ (0.5,0.58,0.98) `fabricOrange`.
- 2 bantal rbox 0.6×0.2×0.85 @ (-1.2,0.85,±0.5), `fabricCream` & `white`, `rz` ±0.05.
- Headboard rbox 0.12×1.5×2.0 @ (-1.54,0.75,0) `woodDark`. Footboard rbox 0.1×0.5×2.0 @ (1.55,0.45,0) `woodDark`.
- Boneka beruang kecil (sphere r.15 `ochre` + 2 telinga r.06) @ (-0.6,0.98,-0.7).

## [I-08] `desk.js` — `buildDesk()` (anchor `desk`)
Origin = pusat meja di lantai. Impor `buildPlant`.
- Top rbox 2.4×0.08×1.2 @ (0,1.16,0) `wood`.
- Unit laci kiri rbox 0.7×1.1×1.1 @ (-0.85,0.55,0) `woodDark`; 3 front laci rbox 0.6×0.28×0.03 @ (-0.85, 0.2/0.55/0.9, 0.57) `woodLight`; knob sphere r.03 `gold`.
- Kaki kanan: 2 box 0.08×1.12×0.08 @ (1.15,0.56,±0.52); stretcher box 0.05×0.05×1.04 @ (1.15,0.3,0).
- Panel belakang rbox 1.3×0.5×0.03 @ (0.35,0.85,-0.55).
- Aksesori (y dasar 1.2; JANGAN masuk |x|<0.6,|z|<0.4 → area laptop):
  tumpukan 3 buku rbox 0.4×0.07×0.3 (`brick/denim/ochre`, ry acak) @ x=-0.85,z=0.2 · lampu meja (alas cyl r.1 h.03, lengan cyl r.015 h.5 `rz`.3, kepala `cyl(0.02,0.12,0.14)` emissive `glowWarm` 0.3) @ (-0.95,·,-0.4) · mug cyl r.07 h.13 `terracotta` @ (0.95,1.265,0.2) · mouse rbox 0.08×0.03×0.12 `silver` @ (0.7,1.215,0.15) · `buildPlant('sprout',0.8)` @ (1.0,1.2,-0.4).

## [I-09] `chair.js` — `buildChair()` (anchor `chair`)
Origin = pusat kursi di lantai; menghadap +z lokal (index memutar π).
- 5 kaki box 0.5×0.05×0.07 `ink`, `ry = k·72°`, y=0.1 + 5 roda sphere r.04 di ujungnya.
- Tiang cyl r.04 h.4 @ y=.3. Dudukan rbox 0.7×0.12×0.68 @ y=.65 `brick`. Sandaran rbox 0.66×0.75×0.1 @ (0,1.1,-0.3), `rx -0.1`. Sandaran tangan 2 rbox 0.06×0.05×0.4 @ (±0.38,0.9,0).
- `userData.update`: `rotation.y = sin(t·0.5)·0.04`.

## [I-10] `laptop.js` — `buildLaptop()` (anchor `laptop`)
Group **`interactive_laptop`**, origin = tengah dasar laptop di atas meja; layar menghadap +z.
- Dasar rbox 1.1×0.05×0.72 @ (0,0.025,0) `silver`. Blok keyboard box 0.96×0.015×0.4 @ (0,0.057,0.08) `ink`. Touchpad rbox 0.35×0.01×0.18 @ (0,0.055,0.28).
- Tutup: Group `lid` pivot (0,0.05,-0.36), `rotation.x = -0.26`. Isi: rbox 1.1×0.74×0.03 @ (0,0.37,0) `silver`; bezel rbox 1.04×0.68×0.02 @ (0,0.37,0.012) `ink`.
- **`screen_surface`**: Plane 1.0×0.62 @ (0,0.37,0.025) di dalam `lid`. `MeshBasicMaterial({map:canvasTex(512,320), toneMapped:false})` — gradien `glowWarm→terracotta`, 5 kotak ikon bulat, taskbar bawah. `userData.screenSize=[1.0,0.62]`.
- Stiker lingkaran `terracotta` di punggung tutup (z=-0.02, menghadap belakang).
- `hitbox(1.2,0.9,0.9,{y:0.45})`.

## [I-11] `rug.js` — `buildRug()` (anchor `rug`)
Group `rug`. rbox 3.0×0.03×2.2 (tipis, `t:0.012`). Material atas = `canvasTex(512,384)`: latar `brick`, border krem 28px, garis `terracotta`, pola berlian/titik di tengah. 12 rumbai box 0.04×0.02×0.1 `fabricCream` di tiap ujung pendek (z=±1.15).

## [I-12] `characterHead.js` — `buildHead(cfg=CHARACTER)`
Group `head` (origin = pusat kepala, menghadap +z). Chibi, wajah besar.
- Kepala: sphere r.42 `cfg.skin`, `sy .95`.
- Rambut: sphere r.45 `cfg.hair` @ (0,.06,-.06) `sy .92`; poni 4 sphere r.13 (`sy .6`) @ x=-.27/-.09/.09/.27, y=.3, z=.32; rambut samping 2 rbox .1×.35×.12 @ (±.4,-.12,.05).
- Mata: Group `eyes` → 2 sphere r.055 `ink` (`sy 1.3`, `sz .4`) @ (±.16,-.02,.385) + highlight sphere r.015 `white` @ (±.175,.01,.41).
- Pipi: 2 cyl r.06 h.01 `terracotta` (`rx π/2`, transparan .6) @ (±.25,-.12,.36). Mulut: box .07×.015×.01 `ink` @ (0,-.16,.405).
- `userData.update(t)`: kedip — bila `(t % 4) < 0.12` set `eyes.scale.y = 0.1`, selain itu 1.

## [I-13] `character.js` — `buildCharacter()` (anchor `character`)
Group **`interactive_character`** (index memutar `rotY π/4` lewat anchor). Tinggi total ≈1.9.
- Kaki 2 cyl r.1 h.5 `cfg.bottom` @ (±.13,.25,0); sepatu rbox .2×.1×.3 `cfg.shoe` @ (±.13,.05,.05).
- Torso rbox .56×.6×.4 `cfg.top` @ (0,.8,0) (hoodie) + kantong rbox .3×.12×.02 sedikit lebih gelap.
- Lengan: 2 Group pivot @ (±.34,1.02,0): cyl r.075 h.5 @ (0,-.25,0) `cfg.top`, tangan sphere r.08 `skin` @ (0,-.52,0); `rotation.z=±0.15`, `rotation.x=-0.2`.
- Kepala: `buildHead()` @ (0,1.47,0).
- `userData.update(t)`: `torso.scale.y = 1 + .015·sin(1.8t)`; `head.position.y = 1.47 + .012·sin(1.8t−.5)`; lengan `rz = ±(.15 + .03·sin(1.8t))`.
- `hitbox(0.9,2.0,0.9,{y:1})`.

## [I-14] `frame.js` — `buildFrame(w,h,opts)`
`opts = {border=.06, depth=.06, color=PALETTE.woodDark, matte=.05, name}` → Group. Origin = pusat pigura, menghadap +z.
- Bingkai: 4 rbox (atas/bawah `w×border×depth`, kiri/kanan `border×(h−2border)×depth`) @ z=depth/2.
- Matte: box (w−2b)×(h−2b)×0.01 `fabricCream` @ z=.012.
- `art`: Plane (w−2b−2m)×(h−2b−2m) @ z=.02, `MeshBasicMaterial({map: placeholder canvasTex 256×256 (krem + diagonal tipis + '?' ink), toneMapped:false})`. Nama mesh diatur pemanggil menjadi `${name}_art`.
- `hitbox(w,h,.15,{z:.05})`.

## [I-15] `bedFrames.js` — `buildBedFrames()` (anchor `bedFrames`)
Group **`interactive_bed_frames`** (rotY π/2 oleh anchor). Gunakan `buildFrame`. Bagi 5 pigura; set `frame.name='frame_i'`, `frame.userData.frameIndex=i`, `art.name='frame_i_art'`. Posisi lokal (x kanan, y atas) dan ukuran w×h:
0: .6×.8 @ (-.45,-.2) · 1: .7×.5 @ (.4,.35) · 2: .4×.45 @ (.3,-.35) · 3: .4×.4 @ (-.45,.45) · 4: .25×.25 @ (.65,-.45)
Rotasi `rz` kecil acak (±.03). Tambah 3 potong washi tape rbox .12×.04×.01 `ochre/teal/brick` miring di sudut pigura.

## [I-16] `certFrames.js` — `buildCertFrames()` (anchor `certFrames`)
Group **`interactive_cert_frames`**. 4 pigura landscape .9×.62 (bingkai `wood`, border .05), grid 2×2 pada (x,y) = (±.5, ±.35). Penamaan sama dengan I-15 (`frame_0..3`, urut kiri-atas, kanan-atas, kiri-bawah, kanan-bawah). Tambah rel tipis (rbox 2.0×.03×.04 `woodDark`) di y=+.7 dengan 2 klip kecil.

## [I-17] `wallMap.js` — `buildWallMap()` (anchor `wallMap`)
Group **`interactive_wall_map`**. `buildFrame(1.3,1.0,{color:woodDark})`; mesh `art` dinamai `map_surface`. Tekstur `canvasTex(512,400)`: perkamen `#EBD9B0`, laut `#7FB3C9`, 3 pulau blob `sage`, rute putus-putus `terracotta`, 3 pin merah, kompas kecil, judul "ADVENTURE MAP" `ink`. 3 pin 3D: sphere r.035 `brick` @ z=.05 di posisi pin; `userData.update`: bobbing y ±.01.

## [I-18] `bookshelfFrame.js` — `buildBookshelfFrame()` (anchor `bookshelf`)
Group **`interactive_bookshelf`**. Lebar sepanjang x (2.4), kedalaman z (0.9, belakang z=-0.45), tinggi 4.54.
- Panel samping 2 rbox 0.08×4.54×0.9 @ (±1.16,2.27,0) `wood`.
- 7 papan rbox 2.24×0.06×0.9 `wood` @ y = `SHELF.baseY + k·SHELF.pitch − 0.03`, k=0..6 (k=6 = penutup atas).
- Panel belakang rbox 2.4×4.54×0.04 @ (0,2.27,-0.43) `woodDark`. Kick plate rbox 2.24×0.04×0.8 @ (0,0.02,0.02).
- **6 Group kosong `row_slot_0..5`** @ (0, `rowY(i)`, 0) — tempat buku dipasang kode lain. JANGAN isi buku.
- Dekor atas: `buildPlant('pot')` @ (0.8,4.54,0). `hitbox(2.4,4.54,.9,{y:2.27})`.

## [I-19] `lamps.js` — `buildFloorLamp()` & `buildNightstand()`
- `buildFloorLamp()` (anchor `floorLamp`): alas cyl r.22 h.05 `ink`; tiang cyl r.025 h1.7 @ y=.9; kap `cyl(.28,.38,.45)` `fabricCream` @ y=1.85 dengan `toonMat(...,{emissive:glowWarm})`; bohlam sphere r.08 emissive. `userData.setMode`: `emissiveIntensity` day .35 / night 1.2 (gsap).
- `buildNightstand()` (anchor `nightstand`): rbox .8×.6×.6 @ y=.3 `woodLight`; front laci rbox .7×.2×.02 @ (0,.35,.31) `woodDark`; knob. Di atas: lampu kecil (alas cyl r.1 h.04, tangkai cyl r.015 h.22, kap `cyl(.1,.16,.18)` emissive) + 2 buku kecil. `setMode` seperti lampu lantai.

## [I-20] `props.js` — `buildProps()` (menaruh sendiri via `ANCHORS`)
Group `props`.
- Meja samping @ `sideTable`: top cyl r.4 h.06 @ y=.6 `woodLight`; 3 kaki cyl r.03 h.6 miring; di atasnya mug putih + `buildPlant('sprout')`.
- Bean bag @ `beanbag`: sphere r.6 `sy .55` `ochre` @ y=.33. Bantal lantai rbox .5×.12×.5 `terracotta` @ (1.6,.1,1.2).
- Kardus @ `boxes`: rbox .7×.5×.6 @ y=.25; rbox .55×.4×.5 @ (-.05,.7,.02) `ry .3`; rbox .4×.3×.4 @ (.75,.2,.2) `ry -.4`; semua `cardboard` + strip lakban `woodLight`.
- Tanaman jendela: `buildPlant('pot',.8)` @ (1.2,2.0,-4.7), `'sprout'` @ (1.9,2.0,-4.7), `'pot',.8` @ (2.5,2.0,-4.7).
- Tanaman lantai: `buildPlant('tall')` @ (-3.6,0,-0.2).
- Poster sunset: `buildFrame(2.0,1.4)` @ (-3.2,3.6,-4.9); art = `canvasTex(256,180)`: langit gradien ungu→pink→oranye, setengah matahari kuning di horizon, 5 garis horizontal pink (gaya gambar 7).

## [I-21] `stringLights.js` — `buildStringLights()` (menaruh sendiri)
Group `string_lights`. Kurva `CatmullRomCurve3` dari (-4.8,5.5,-4.9) ke (4.8,5.5,-4.9) dengan 3 titik kontrol turun hingga y=5.2 (sag). Kabel `TubeGeometry` r.012 `ink`. 16 bohlam sphere r.07 `MeshBasicMaterial glowWarm` tersebar rata sepanjang kurva (`getPointAt`). `userData.update(t)`: skala bohlam `1 + .08·sin(t·2 + i)`. `userData.setMode`: bohlam night → warna lebih terang `#FFE2A8`.
