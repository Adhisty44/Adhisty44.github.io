# plan_umum.md — Panduan Model Coding / UI (`qwen2.5-coder` atau Gemini API)

> Orchestrator menyuntikkan: `ARCH_CORE` + blok `UMUM_CORE` + **satu** seksi `[U-xx]` + signature DEPS.
> Setiap seksi sengaja kecil agar model lokal yang terbatas cukup mengerjakan **satu file** per panggilan.
> Untuk langkah berekstensi `.css` dengan MODE `append`: keluarkan HANYA blok CSS baru, diawali komentar `/* === nama === */`.

<!-- UMUM_CORE:START -->
## ATURAN EMAS CODER
1. Keluarkan HANYA isi file (atau blok append). Tanpa penjelasan, tanpa fence.
2. Satu file ≤110 baris. Fungsi kecil, tanpa framework, tanpa dependensi baru.
3. Data diimpor langsung: `import projects from '../data/projects.json'` (Vite mendukung JSON).
4. DOM hanya lewat id dari `index.html`: `#hud #tooltip #panel-root #modal-root #laptop-overlay #loading #scene`.
5. Kelas CSS prefiks `cz-` (BEM: `cz-card__title`). Warna hanya via variabel `--cz-*` dari `components.css`.
6. Semua UI: tutup dengan `Esc`; tombol punya `aria-label`; `modal` set `state.modalOpen`.
7. Jika SPEC ambigu, pilih opsi paling sederhana. Jangan tambah fitur.
<!-- UMUM_CORE:END -->

---

## [U-01] `index.html`
`<!doctype html><html lang="id">`; `<title>Adhistya — Portfolio Room</title>`; meta viewport; `<link>` Google Fonts: *Fraunces* (600,800) + *DM Mono* (400,500). Body, urut:
`<canvas id="scene"></canvas>` · `<div id="hud"></div>` · `<div id="tooltip" class="cz-tooltip" hidden></div>` · `<aside id="panel-root"></aside>` · `<div id="modal-root"></div>` · `<div id="laptop-overlay" hidden></div>` · `<div id="loading" class="cz-loading">Menata kamar…</div>` · `<script type="module" src="/src/main.js"></script>`. Tanpa inline style/script.

## [U-02] `src/ui/components.css` (create — dasar)
- `:root`: `--cz-paper:#FAF3E8; --cz-text:#2B1B17; --cz-line:#2B1B17; --cz-terracotta:#E07A3F; --cz-gold:#E09F5A; --cz-brick:#B5473A; --cz-denim:#3D6B9A; --cz-sage:#8AA67A; --cz-ochre:#D4A03C; --cz-purple:#7D6A97; --cz-teal:#3F8F8B; --cz-shadow:6px 6px 0 var(--cz-line); --cz-font:'Fraunces',Georgia,serif; --cz-mono:'DM Mono',ui-monospace,monospace`.
- `body.night`: `--cz-paper:#2E2745; --cz-text:#F3E6D0; --cz-line:#0E0B1A`.
- Reset: `*{box-sizing:border-box}`, `html,body{margin:0;height:100%;overflow:hidden;font-family:var(--cz-font);color:var(--cz-text);background:#FAF3E8}`, `body.night{background:#1B1830}`, `#scene{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}`, `[hidden]{display:none!important}`.
- `.cz-card{background:var(--cz-paper);border:3px solid var(--cz-line);border-radius:14px;box-shadow:var(--cz-shadow)}`.
- `.cz-btn` (tombol: border 3px, radius 10, padding 8px 14px, font mono, hover translate(-1px,-1px)), `.cz-chip` (pill kecil mono, border 2px), `.cz-loading` (fixed center, mono, hilang dengan `.is-done{opacity:0;pointer-events:none;transition:.6s}`), `#panel-root{position:fixed;right:24px;top:84px;bottom:24px;width:min(440px,38vw);pointer-events:none}` dan `#panel-root>*{pointer-events:auto}`.
- Vignette hangat: `body::after{content:'';position:fixed;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 55%,rgba(224,122,63,.18))}`.

## [U-03] `src/data/layout.js` (create — SALIN PERSIS)
```js
// SUMBER KEBENARAN koordinat & palet. Jangan hardcode angka ini di file lain.
const H = Math.PI / 2;
export const ROOM = { size: 10, wallH: 6, wallT: 0.2, slabT: 0.4 };
export const SITE = { owner: 'Adhistya', title: "Adhistya's Room" };
export const PALETTE = {
  cream: '#FAF3E8', ink: '#2B1B17', terracotta: '#E07A3F', gold: '#E09F5A',
  wood: '#B9763F', woodDark: '#7A4A2B', woodLight: '#D9A066', floor: '#C98A4B',
  wallBack: '#EBCFA6', wallLeft: '#D4A383',
  fabricOrange: '#E8933F', fabricCream: '#F2E3CC', fabricRed: '#B5473A',
  brick: '#B5473A', denim: '#3D6B9A', sage: '#8AA67A', ochre: '#D4A03C', purple: '#7D6A97', teal: '#3F8F8B',
  leaf: '#6E9F5A', leafDark: '#4F7A44', skin: '#F2C9A5', hair: '#3A2620', white: '#FFF8EE',
  silver: '#D8D2C8', cardboard: '#B98B5E',
  glowWarm: '#FFC074', glowScreen: '#BFE6FF', nightBlue: '#1F2447',
};
export const DOMAINS = [
  { key: 'ml', label: 'Machine Learning', color: PALETTE.brick },
  { key: 'cv', label: 'Computer Vision', color: PALETTE.denim },
  { key: 'nlp', label: 'NLP', color: PALETTE.sage },
  { key: 'data', label: 'Data Science & Analytics', color: PALETTE.ochre },
  { key: 'sys', label: 'Systems & Cybersecurity', color: PALETTE.purple },
  { key: 'web', label: 'Web & Software', color: PALETTE.teal },
];
export const ANCHORS = {
  bed: { pos: [-3.2, 0, -2.8], rotY: 0 },
  desk: { pos: [-0.3, 0, -3.8], rotY: 0 },
  chair: { pos: [-0.3, 0, -2.6], rotY: Math.PI },
  laptop: { pos: [-0.3, 1.2, -3.8], rotY: 0 },
  rug: { pos: [0.5, 0.02, 0.2], rotY: 0 },
  character: { pos: [0.5, 0.02, 0.2], rotY: Math.PI / 4 },
  bookshelf: { pos: [-4.5, 0, 1.8], rotY: H },
  bedFrames: { pos: [-4.9, 3.2, -2.8], rotY: H },
  certFrames: { pos: [-0.3, 3.6, -4.9], rotY: 0 },
  wallMap: { pos: [3.5, 3.0, -4.9], rotY: 0 },
  window: { pos: [1.8, 3.2, -4.9], rotY: 0 },
  floorLamp: { pos: [3.8, 0, -3.6], rotY: 0 },
  nightstand: { pos: [-4.4, 0, -1.45], rotY: 0 },
  sideTable: { pos: [3.9, 0, -1.4], rotY: 0 },
  beanbag: { pos: [2.6, 0, 1.8], rotY: 0 },
  boxes: { pos: [4.0, 0, 2.4], rotY: 0 },
};
export const SHELF = { w: 2.4, d: 0.9, rows: 6, pitch: 0.74, board: 0.06, baseY: 0.10, topY: 4.54, usableW: 2.2, slideOut: 0.18 };
export const rowY = (i) => SHELF.baseY + (SHELF.rows - 1 - i) * SHELF.pitch; // i=0 → Baris 1 (teratas)
export const FRAMES = { bed: 5, cert: 4 };
export const CHARACTER = { hair: PALETTE.hair, skin: PALETTE.skin, top: PALETTE.terracotta, bottom: PALETTE.denim, shoe: PALETTE.woodDark };
export const NAMES = {
  character: 'interactive_character', bookshelf: 'interactive_bookshelf', laptop: 'interactive_laptop',
  bedFrames: 'interactive_bed_frames', certFrames: 'interactive_cert_frames', wallMap: 'interactive_wall_map',
};
export const LABELS = {
  interactive_character: 'Tentang Saya', interactive_bookshelf: 'Proyek', interactive_laptop: 'Kontak',
  interactive_bed_frames: 'Pengalaman', interactive_cert_frames: 'Sertifikat', interactive_wall_map: 'Peta Perjalanan',
};
```

## [U-04] `src/data/focus.js` (create — SALIN PERSIS)
```js
// Konfigurasi kamera. dir = arah dari target ke kamera. shiftX = geser subjek ke kiri layar (fraksi lebar viewport).
export const CAMERA = {
  frustum: 16, near: 0.1, far: 140, dist: 40, zoomMin: 0.8, zoomMax: 2.0, tween: 1.1,
  home: { target: [0, 2.4, 0], dir: [1, 0.82, 1], zoom: 1 },
  panMin: [-3, 1.2, -3], panMax: [3, 3.6, 3],
};
export const FOCUS = {
  interactive_character:  { target: [0.5, 1.0, 0.2],     dir: [1, 0.82, 1],    zoom: 4.0,  shiftX: 0.2, ui: 'character' },
  interactive_bookshelf:  { target: [-4.5, 2.3, 1.8],    dir: [1, 0.18, 0.35], zoom: 3.0,  shiftX: 0,   ui: 'books' },
  interactive_laptop:     { target: [-0.3, 1.61, -4.26], dir: [0, 0.26, 0.97], zoom: 13,   shiftX: 0,   ui: 'laptop' },
  interactive_bed_frames: { target: [-4.9, 3.2, -2.8],   dir: [1, 0.08, 0.2],  zoom: 5.5,  shiftX: 0,   ui: 'frames-bed' },
  interactive_cert_frames:{ target: [-0.3, 3.6, -4.9],   dir: [0.2, 0.08, 1],  zoom: 5.0,  shiftX: 0,   ui: 'frames-cert' },
  interactive_wall_map:   { target: [3.5, 3.0, -4.9],    dir: [0, 0.05, 1],    zoom: 5.5,  shiftX: 0.2, ui: 'map' },
};
```

## [U-05] `src/core/events.js` & `src/core/state.js` (SALIN PERSIS)
```js
// events.js
const handlers = new Map();
export function on(evt, fn) { if (!handlers.has(evt)) handlers.set(evt, new Set()); handlers.get(evt).add(fn); return () => off(evt, fn); }
export function off(evt, fn) { handlers.get(evt)?.delete(fn); }
export function emit(evt, payload) { handlers.get(evt)?.forEach((fn) => fn(payload)); }
```
```js
// state.js
export const state = { focus: null, mode: 'day', modalOpen: false };
```

## [U-06] Skema data JSON (satu file per langkah; isi contoh realistis, tandai placeholder dengan "GANTI")
- `profile.json`: `{name, nickname, role, location, institution, avatar:"/assets/avatar.jpg", level:int, xp:{current,max}, bio:string(2-3 kalimat), highlights:[string×3], stats:[{key,label,value:0-100,color:"brick|denim|sage|purple|ochre|teal|terracotta",desc}×5 → Machine Learning, Computer Vision, Natural Language Processing, Deep Learning, Systems/Linux], quests:[{title,desc,done:bool}×4]}`
- `gallery.json`: `{items:[{id,title,category:"competition|internship|research",date,image:"/assets/gallery/g1.jpg",caption,story}×5]}`
- `certificates.json`: `{items:[{id,title,issuer,date,type:"competition|training|credential",image:"/assets/certs/c1.jpg",url}×4]}`
- `map.json`: `{title, image:null, pins:[{id,label,type:"home|education|competition|collab",x:0-100,y:0-100,year,desc}×5]}`
- `contacts.json`: `{email, items:[{id:"instagram|linkedin|x|youtube|github",label,handle,url,glyph:"IG|in|X|▶|GH",color:"terracotta|denim|ink|brick|sage"}×5]}`
- `projects.json`: dihasilkan skrip U-07: `[{id,title,year,domain:"ml|cv|nlp|data|sys|web",summary,method,metrics:[{label,value}],links:{repo,demo},tags:[]}]`, 10–15 per domain.

## [U-07] `scripts/gen_projects.mjs`
Node ESM. PRNG `mulberry32(seed)` deterministik. Untuk tiap domain (ml, cv, nlp, data, sys, web): 6 judul dasar (mis. ml: "Churn Predictor", "Gradient Boost Lab" …), jumlah proyek = 10 + rnd(0..5). Tiap proyek: `id:'ml-3'`, `title:`dasar + ' v'+n``, `year` 2021–2025, `summary` 1 kalimat template, `method` 1 kalimat, `metrics` 2–3 entri (`Accuracy`/`F1`/`Latency` dengan nilai acak wajar), `links:{repo:'#',demo:'#'}`, `tags` 2–3. Tulis `JSON.stringify(arr,null,2)` ke `src/data/projects.json` memakai `fs.writeFileSync` + `new URL('../src/data/projects.json', import.meta.url)`.

## [U-08] `src/environment/toon.js`
- `export const OUTLINE_INK` (`MeshBasicMaterial` color `PALETTE.ink`, `side:BackSide`) dan `OUTLINE_HOVER` (color `PALETTE.terracotta`).
- `export function getGradient()` → `DataTexture(Uint8Array([90,170,255]),3,1,RedFormat)` filter Nearest, `needsUpdate`, di-cache.
- `export function toonMat(color,o={})` → `MeshToonMaterial({color, gradientMap:getGradient(), emissive:o.emissive??0, emissiveIntensity:o.emissiveIntensity??0, map:o.map??null, transparent:!!o.transparent, opacity:o.opacity??1})`.
- `export function addOutline(mesh,t=0.025)`: hitung bounding box geometri → `scale=(size+2t)/size` per sumbu (jaga size<1e-4 → 1); child `Mesh(mesh.geometry, OUTLINE_INK)`; `userData.isOutline=true`; `raycast=()=>{}`; return `mesh`.
- `export function setOutlineHover(root,on)`: traverse; mesh `isOutline` → `material = on?OUTLINE_HOVER:OUTLINE_INK`.

## [U-09] `src/environment/primitives.js`
Impor `RoundedBoxGeometry` dari `three/examples/jsm/geometries/RoundedBoxGeometry.js`. Fungsi internal `finish(mesh,o)`: set `position(o.x,o.y,o.z)`, `rotation(o.rx,o.ry,o.rz)`, `scale(o.sx,o.sy,o.sz)` (default 0/1), `castShadow=o.cast??true`, `receiveShadow=o.receive??true`, lalu `if(o.outline!==false) addOutline(mesh,o.t)`.
Ekspor: `box`, `rbox` (radius `o.r ?? min(w,h,d)*0.25`, segmen 3), `cyl(rt,rb,h,color,o)` (`o.seg??18`), `sphere(r,color,o)` (20×16), semua memakai `toonMat(color,o)`.
`canvasTex(w,h,draw)`: buat canvas, panggil `draw(ctx,w,h)`, `CanvasTexture` dengan `colorSpace=SRGBColorSpace`.
`hitbox(w,h,d,o)`: `Mesh(BoxGeometry, MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}))`, `name='hitbox'`, posisi dari `o`, tanpa outline.
`grp(name,...children)`: `Group` bernama + `add`.
`placeOnAnchor(group,key)`: `position.set(...ANCHORS[key].pos)`, `rotation.y=ANCHORS[key].rotY`, return group.

## [U-10] `src/core/sceneSetup.js`
Ekspor: `createRenderer(canvas)` (antialias, `setPixelRatio(min(dpr,2))`, `shadowMap.enabled`, `PCFSoftShadowMap`, `outputColorSpace=SRGBColorSpace`), `createScene()` (background krem), `createCamera()` (`OrthographicCamera` dari `CAMERA`, lalu `updateFrustum`), `updateFrustum(camera)` (`left/right=±aspect·frustum/2`, `top/bottom=±frustum/2`, `updateProjectionMatrix`), `onResize(renderer,camera)` (set size + frustum), `homeZoom(aspect)` = `Math.min(1, aspect/1.15)`, `setBackground(scene,mode)` (day `#FAF3E8`, night `#1B1830`).

## [U-11] `src/core/cameraRig.js`
`createCameraRig(camera, dom)` → `{controls, getPose(), setPose(p), homePose(), setEnabled(b), update()}`.
- `pose = {target:[x,y,z], pos:[x,y,z], zoom}`. `homePose()`: `pos = target + normalize(CAMERA.home.dir)·CAMERA.dist`, `zoom = homeZoom(aspect)`.
- `OrbitControls` (`three/examples/jsm/controls/OrbitControls.js`): `enableRotate=false`, `enableDamping`, `dampingFactor .1`, `screenSpacePanning=true`, `minZoom/maxZoom` dari `CAMERA`, `mouseButtons.LEFT=PAN`, `touches ONE=PAN, TWO=DOLLY_PAN`.
- Event `change`: jepit `controls.target` ke `panMin/panMax`; geser kamera dengan delta yang sama (pakai flag anti-rekursi).
- `setPose` menyalin ke camera/controls + `controls.update()`. Terapkan `homePose()` saat dibuat.

## [U-12] `src/environment/index.js`
`buildEnvironment(scene)` dengan manifest + `import.meta.glob(['./*.js'], {eager:true})` (modul yang belum ada otomatis dilewati).
Manifest `[file, fn, anchorKey|null]`, urut:
room.js:buildRoomShell:null · window.js:buildWindow:window · lighting.js:buildLighting:null · lightShafts.js:buildLightShafts:null · dust.js:buildDustMotes:null · bed.js:buildBed:bed · desk.js:buildDesk:desk · chair.js:buildChair:chair · laptop.js:buildLaptop:laptop · rug.js:buildRug:rug · character.js:buildCharacter:character · bookshelfFrame.js:buildBookshelfFrame:bookshelf · bedFrames.js:buildBedFrames:bedFrames · certFrames.js:buildCertFrames:certFrames · wallMap.js:buildWallMap:wallMap · lamps.js:buildFloorLamp:floorLamp · lamps.js:buildNightstand:nightstand · props.js:buildProps:null · stringLights.js:buildStringLights:null.
Logika: `mods['./'+file]?.[fn]?.()` → bila `anchorKey` panggil `placeOnAnchor` (impor dari `./primitives.js`) → `scene.add`. Kumpulkan `interactiveRoots` (name diawali `interactive_`), daftar `updatables` (`userData.update`) dan `moders` (`userData.setMode`) lewat `traverse`. Return `{interactiveRoots, update(t,dt), setMode(mode)}`; panggil `setMode('day')` di akhir.

## [U-13] `src/main.js`
Impor `components.css`, `sceneSetup`, `cameraRig`, `environment/index.js`, `events`, `state`, `gsap`. Alur: renderer/scene/camera → `rig` → `env=buildEnvironment(scene)` → `wiring` lewat `Object.values(import.meta.glob('./core/wiring.js',{eager:true}))[0]?.wireInteractions?.({scene,camera,canvas,env,rig})` (opsional bila file belum ada) → `on('theme:set', ({mode})=>{ env.setMode(mode); setBackground(scene,mode); state.mode=mode; })` → resize listener → loop `renderer.setAnimationLoop`: `env.update(clock.elapsedTime, dt)`, `rig.update()`, `render`. Terakhir: `#loading` beri kelas `is-done`.

## [U-14] `src/core/focusController.js`
`createFocusController({camera, rig})` → `{enter(name), exit(), current()}`.
- `target' = FOCUS.target + right·shiftX·viewW`, `viewW=(camera.right−camera.left)/zoom`, `forward=-normalize(dir)`, `right=normalize(-forward.z,0,forward.x)`. `pos = target' + normalize(dir)·CAMERA.dist`.
- Tween objek datar `p={tx,ty,tz,px,py,pz,zoom}` dengan `gsap.to(p,{..., duration:CAMERA.tween, ease:'power3.inOut', onUpdate})`; `onUpdate`: `camera.position.set`, `rig.controls.target.set`, `camera.zoom`, `camera.lookAt`, `updateProjectionMatrix`.
- `enter`: simpan `savedPose=rig.getPose()` (hanya bila belum fokus), `rig.setEnabled(false)`, `state.focus=name`, `emit('focus:enter',{name})`, `onComplete → emit('focus:ready',{name})`. Boleh pindah fokus→fokus.
- `exit`: `emit('focus:exit')` segera; tween ke `savedPose`; `onComplete`: `rig.setPose(savedPose)`, `rig.setEnabled(true)`, `state.focus=null`.
- Dengar `keydown Escape` → `exit()` (abaikan bila `state.modalOpen`); `on('view:reset')` → exit bila fokus, atau tween ke `rig.homePose()` bila tidak.

## [U-15] `src/core/picker.js`
`createPicker(camera, canvas)` → `{pickRoot(ev,roots), pickBook(ev,shelf), pickFrame(ev,group)}`. NDC dari `ev.clientX/Y` & `canvas.getBoundingClientRect()`. Semua hasil abaikan `object.userData.isOutline`.
- `pickRoot`: `intersectObjects(roots,true)`, naik parent hingga `name.startsWith('interactive_')` → `{root,name,point}|null`.
- `pickBook`: `intersectObjects(shelf.userData.books,false)` → `{book}|null`.
- `pickFrame`: `intersectObjects(group.children,true)`, naik parent hingga `userData.frameIndex!==undefined` → `{index,frame}|null`.

## [U-16] `src/core/spineTexture.js`
`makeSpineTexture(title, year, bg)` → `CanvasTexture` 96×384 (`SRGBColorSpace`, anisotropy 4). Isi: warna `bg`; dua garis tipis lebih gelap dekat atas & bawah; kotak tahun `'YY` (mono 18px) di y=h−38…h−10; judul: `translate(w/2, h−58)`, `rotate(-π/2)`, font bold 24px mono, `textAlign left`, dipotong dengan "…" hingga ≤ 290px; warna teks krem/ink menurut luminansi `bg`. Judul kosong (`''`) → hanya garis dekor.

## [U-17] `src/core/bookGenerator.js`
- `buildBooks(shelfGroup, projects)` → array buku. Untuk tiap `DOMAINS[i]`: `anchor=shelfGroup.getObjectByName('row_slot_'+i)`; `list=projects.filter(domain).slice(0,15)`; bila <10 tambah buku dekor (tanpa judul, warna dipudarkan) hingga 10. PRNG ber-seed `i` (stabil).
- Dimensi buku: tebal 0.10–0.19, tinggi 0.46–0.62, dalam 0.52–0.58. Jumlahkan tebal; bila > `SHELF.usableW` skala-kan semua. Susun dari `x=-usableW/2` ke +x. Mesh: `new Mesh(new BoxGeometry(t,h,d), mats)`; `mats` = 6 `toonMat` (sampul = warna domain ±10% lightness); index 4 (+z) = `toonMat('#fff',{map:makeSpineTexture(title,year,color)})`; `addOutline(mesh,0.012)`; posisi `(xCenter,h/2,-0.05)`.
- `mesh.userData={book:true, project, restZ:-0.05, outZ:-0.05+SHELF.slideOut}`; `shelfGroup.userData.books=books`.
- `export function slideBook(mesh,out)`: `gsap.to(mesh.position,{z: out?outZ:restZ, duration:.25, ease:'power2.out', overwrite:true})`.

## [U-18] `src/core/frameContent.js`
`fillFrames(group, items, {kind})`: untuk i < jumlah `frame_*`: `art=group.getObjectByName('frame_'+i+'_art')`; `TextureLoader.load(items[i].image, tex→{tex.colorSpace=SRGB; art.material.map=tex; needsUpdate}, undefined, onError→placeholder)`. Placeholder: `CanvasTexture` 256×256 krem, band atas warna kategori, judul item terbungkus ≤3 baris. `group.userData.kind=kind`.

## [U-19] `src/core/interaction.js`
`initInteraction({canvas, picker, focus, roots, groups})`; `groups={shelf,bedFrames,certFrames}`.
- Lacak `pointerdown` (simpan x,y); `pointerup` jarak <6px → klik; `pointermove` → hover. Abaikan semua bila `state.modalOpen`.
- Mode home (`state.focus===null`): hover `pickRoot` → `canvas.style.cursor='pointer'`, `setOutlineHover(root,true)` (lepas yang lama), `emit('hover:object',{name,x,y})`; keluar → `emit('hover:object',{name:null})`. Klik root → `focus.enter(name)`.
- Mode fokus: teruskan ke `handleFocusMove/Click` (U-20) dengan `{picker,focus,groups,ev}`. Reset outline hover saat fokus masuk.

## [U-20] `src/core/focusInteraction.js`
Ekspor `handleFocusMove(ctx)` dan `handleFocusClick(ctx)` (`ctx={picker,focus,groups,ev}`), berdasarkan `state.focus`:
- `NAMES.bookshelf`: move → `pickBook`; tutup buku sebelumnya `slideBook(prev,false)`, buka `slideBook(hit,true)`, `emit('book:hover',{project,x,y})` / null. Click → buku: `emit('book:click',{id:project.id})` (abaikan buku dekor); bukan buku → `focus.exit()`.
- `NAMES.bedFrames` / `NAMES.certFrames`: move → `pickFrame`, `gsap` skala frame 1.04 (hover) & kursor pointer, `emit('hover:object')` dengan label "Lihat". Click frame → `emit('frame:click',{kind:'bed'|'cert',index})`; tanpa hit → `focus.exit()`.
- `NAMES.character`, `NAMES.wallMap`, `NAMES.laptop`: click pada kanvas (bukan UI) → `focus.exit()`.

## [U-21] `src/ui/hud.js` (+ CSS append)
`initHUD()` mengisi `#hud`: (1) kiri-atas `.cz-badge` "{SITE.title}" + `.cz-iconbtn` ikon rumah (SVG inline sederhana, `aria-label="Reset view"`) → `emit('view:reset')`; (2) kanan-atas `.cz-switch` (`role=switch`, ikon ☀/☾) → toggle `state.mode`, `document.body.classList.toggle('night')`, `emit('theme:set',{mode})`; (3) bawah-tengah `.cz-hint` "Seret: geser · Scroll: zoom · Klik benda untuk menjelajah" (sembunyi saat fokus); (4) kiri-bawah `.cz-back` "← Kembali (Esc)" (tampil saat fokus) → `emit('view:reset')`. Dengar `focus:enter/exit`.
CSS: `#hud` fixed inset 0 pointer-events none; anak `pointer-events:auto`. `.cz-badge/.cz-iconbtn/.cz-switch/.cz-back` memakai gaya `.cz-card` ringkas (radius 12, shadow 4px). Badge font Fraunces 800. `.cz-hint` mono kecil, opacity .75. Tooltip: `.cz-tooltip{position:fixed;z-index:30;pointer-events:none;padding:6px 10px;font:500 13px var(--cz-mono)}` + gaya kartu.

## [U-22] `src/ui/tooltip.js`
`initTooltip()`: dengar `hover:object` (teks `LABELS[name]` atau `label`) dan `book:hover` (`"{title} · {year}"`). Tampilkan `#tooltip` di (x+14,y+14), `hidden=false`; payload null → `hidden=true`.

## [U-23] `src/ui/characterTabs.js`
Impor `profile.json`. Ekspor tiga fungsi yang mengembalikan `HTMLElement`:
- `renderProfileTab()`: kotak dialog `.cz-dialog` (mono, bio, gaya log gambar 2) + baris identitas (Role / Lokasi / Institusi) + chip `highlights` berformat `[FLAG: …]`.
- `renderSkillsTab()`: tiap stat → `.cz-stat` (label, angka, `.cz-bar > .cz-bar__fill` warna `var(--cz-{color})`, `desc`). Isi bar diset `width:0` lalu `requestAnimationFrame` → `width:{value}%`.
- `renderQuestsTab()`: daftar `.cz-quest` dengan penanda ✓/○.

## [U-24] `src/ui/characterPanel.js` (+ CSS append untuk panel & tab)
`showCharacterPanel()`, `hideCharacterPanel()` pada `#panel-root`. Struktur `.cz-card.cz-sheet`: header "★ CHARACTER SHEET" + tombol ×; bagian potret: avatar 96px (border 3px, hard shadow), nama, role, pill `LV. {level}`, bar XP; menu perintah bernomor (gaya gambar 2): `[1] Profil (tekan 1)`, `[2] Skill (tekan 2)`, `[3] Quest (tekan 3)`; area konten tab. Tombol angka 1–3 mengganti tab selama panel terbuka. Animasi masuk `gsap.from(panel,{x:48,opacity:0,duration:.5})`.
CSS: `.cz-sheet` padding 18px, `max-height:100%`, overflow-y auto; `.cz-dialog` bg sedikit lebih gelap dari paper, border 2px, font mono 13px; `.cz-bar{height:12px;border:2px solid var(--cz-line);border-radius:8px;overflow:hidden}`, `.cz-bar__fill{height:100%;transition:width .9s cubic-bezier(.2,.8,.2,1)}`; `.cz-menu` item mono dengan hover bg `--cz-gold`; `.cz-pill` bg terakota.

## [U-25] `src/ui/projectModal.js` (+ CSS append)
`openProjectModal(project)`, `closeProjectModal()` di `#modal-root`. Backdrop `.cz-backdrop` + `.cz-card.cz-project` (maks 640px): judul, chip tahun, chip domain (warna dari `DOMAINS`), ringkasan, bagian "Arsitektur / Metode", grid metrik (`.cz-metric` label kecil + nilai besar mono), chip tag, tombol Repo & Demo (`target="_blank" rel="noopener"`, sembunyikan bila `#`). Tutup via ×, klik backdrop, Esc. Set/clear `state.modalOpen`.
CSS: backdrop fixed inset 0 `rgba(43,27,23,.55)` flex center; kartu animasi `translateY(12px)→0`.

## [U-26] `src/ui/laptopOverlay.js` (+ CSS append)
`showLaptopOverlay(screenMesh, camera)`, `hideLaptopOverlay()`. Hitung 4 sudut bidang layar: `geometry.parameters.width/height` → `mesh.localToWorld(corner)` → `project(camera)` → piksel viewport. `#laptop-overlay` fixed: `left/top/width/height` = kotak min/max sudut. Isi `.cz-os` (`container-type:size`; semua ukuran dalam `cqw`): bar judul "contact.exe" + 3 titik, wallpaper gradien terakota→emas, grid 5 ikon `<a class="cz-os__icon" target="_blank" rel="noopener">` dari `contacts.json` (kotak glyph berwarna + label + handle), taskbar bawah: tombol "▶ Start", tautan email, jam HH:MM (update tiap detik). Hitung ulang saat `resize`. Fade-in gsap; `hide` membersihkan interval.

## [U-27] `src/ui/lightbox.js` (+ CSS append)
`openLightbox(items, index, {kind})`. Backdrop penuh; kiri gambar besar `object-fit:contain` dalam bingkai (border 3px + hard shadow), `onerror` → blok placeholder berwarna; kanan `.cz-card` caption: judul, tanggal, chip kategori (`kind==='cert'` → issuer + tombol "Lihat kredensial" bila `url`), `caption`, `story` (hanya galeri). Kontrol: ◀ ▶ (juga tombol panah), penghitung `2/5`, × & Esc. Set `state.modalOpen`.

## [U-28] `src/ui/mapPanel.js` (+ CSS append)
`showMapPanel()`, `hideMapPanel()` pada `#panel-root`. `.cz-card.cz-map`: judul; `.cz-map__stage` (rasio 10:7) berisi SVG placeholder (`viewBox="0 0 100 70"`: laut `#7FB3C9`, 3 `<path>` pulau `--cz-sage`, rute putus-putus terakota) atau `<img>` bila `map.image`; pin = `<button>` absolut `left:x%; top:y%` berwarna per tipe (home terakota, education denim, competition bata, collab sage) dengan animasi pulse. Chip filter tipe di atas. Klik pin → kartu detail di bawah (label, tahun, tipe, desc). Animasi masuk seperti panel karakter.

## [U-29] `src/ui/uiRouter.js`
`initUIRouter({scene,camera})`. Impor modul UI, `gallery.json`, `certificates.json`, `projects.json`, `FOCUS`, `NAMES`.
- `focus:ready` → `FOCUS[name].ui`: `character`→`showCharacterPanel()`; `laptop`→`showLaptopOverlay(scene.getObjectByName(NAMES.laptop).getObjectByName('screen_surface'),camera)`; `map`→`showMapPanel()`.
- `focus:exit` → sembunyikan semua (`hideCharacterPanel/hideLaptopOverlay/hideMapPanel`).
- `book:click{id}` → `openProjectModal(projects.find(...))`.
- `frame:click{kind,index}` → `openLightbox(kind==='bed'?gallery.items:certs.items, index, {kind})`.

## [U-30] `src/core/wiring.js`
`export function wireInteractions({scene,camera,canvas,env,rig})`:
1. Ambil `shelf/bedFrames/certFrames` dari `env.interactiveRoots` lewat `NAMES`.
2. `buildBooks(shelf, projects)`; `fillFrames(bedFrames, gallery.items,{kind:'bed'})`; `fillFrames(certFrames, certs.items,{kind:'cert'})`.
3. `picker=createPicker(camera,canvas)`; `focus=createFocusController({camera,rig})`; `initInteraction({canvas,picker,focus,roots:env.interactiveRoots,groups})`.
4. `initHUD(); initTooltip(); initUIRouter({scene,camera})`.
