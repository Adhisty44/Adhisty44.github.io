import * as THREE from 'three';
import { PALETTE } from '../data/layout.js';
import { box, cyl, sphere as sph, grp, canvasTex } from './primitives.js';

export function buildProps() {
  const g = grp('room_props');

  // 1. Meja Samping Kecil — meja kubus kayu rendah dengan cangkir putih kecil,
  //    di area kanan-depan dekat sorotan cahaya jendela (bebas kursi & floor lamp).
  const sideTable = grp('side_table');
  sideTable.position.set(3.1, 0, 1.6);
  sideTable.rotation.y = 0.1;
  const tableBody = box(0.6, 0.5, 0.48, PALETTE.woodLight, { y: 0.26, outline: false });
  const tableTop = box(0.68, 0.07, 0.56, PALETTE.woodDark, { y: 0.545, outline: false });
  const feet = [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.22], [0.26, 0.22]]
    .map(([fx, fz]) => box(0.08, 0.04, 0.08, PALETTE.woodDark, { x: fx, y: 0.02, z: fz, outline: false }));
  const cup = cyl(0.075, 0.07, 0.15, PALETTE.white, { x: 0.1, y: 0.645, seg: 26, outline: false });
  const cupRim = cyl(0.08, 0.08, 0.03, '#F6EFE0', { x: 0.1, y: 0.72, seg: 26, outline: false });
  sideTable.add(tableBody, tableTop, ...feet, cup, cupRim);
  g.add(sideTable);

  // 2. Bean Bag — sudut depan ruangan (bentuk rounded, tanpa outline).
  const beanBag = grp('bean_bag');
  beanBag.position.set(0.8, 0, 3.4);
  beanBag.rotation.y = -0.35;
  const bagBase = sph(0.7, PALETTE.terracotta, { y: 0.4, sx: 1.08, sy: 0.66, sz: 1.0, outline: false });
  const bagBack = sph(0.54, PALETTE.terracotta, { x: -0.24, y: 0.72, z: -0.18, sx: 0.95, sy: 0.85, sz: 0.9, outline: false });
  const pillow = box(0.34, 0.12, 0.34, PALETTE.cream || 0xf5efe6, {
    x: 0.08, y: 0.74, z: 0.08, rx: 0.25, ry: 0.3, rz: -0.15, outline: false,
  });
  beanBag.add(bagBase, bagBack, pillow);
  g.add(beanBag);

  // 3. Tumpukan Kardus — sisi depan-kanan bean bag (jauh dari rak buku)
  const boxes = grp('storage_boxes');
  boxes.position.set(1.4, 0, 4.45);
  boxes.rotation.y = -0.08;
  const boxBottom = box(0.68, 0.42, 0.56, PALETTE.cardboard || 0xc49a6c, { y: 0.21, ry: 0.06, outline: false });
  const tapeBottom = box(0.69, 0.05, 0.08, PALETTE.woodLight, { y: 0.41, ry: 0.06, outline: false });
  const boxTop = box(0.52, 0.34, 0.44, PALETTE.woodLight, { x: 0.03, y: 0.59, z: -0.02, ry: -0.14, outline: false });
  const tapeTop = box(0.53, 0.04, 0.07, PALETTE.cardboard || 0xc49a6c, {
    x: 0.03, y: 0.75, z: -0.02, ry: -0.14, outline: false,
  });
  boxes.add(boxBottom, tapeBottom, boxTop, tapeTop);
  g.add(boxes);

  // 4. Tanaman Tinggi — sisi kanan tempat tidur, pojok kiri-belakang ruangan
  //    (di kanan headboard, sehingga nakas & lampu tidur bebas tanpa halangan).
  const tallPlant = grp('tall_plant');
  tallPlant.position.set(-4.35, 0, -4.3);
  const pot = cyl(0.34, 0.25, 0.52, PALETTE.terracotta || 0xc86d51, { y: 0.26, seg: 28, outline: false });
  const potRim = cyl(0.37, 0.37, 0.07, PALETTE.terracotta || 0xc86d51, { y: 0.52, seg: 28, outline: false });
  const soil = cyl(0.31, 0.31, 0.04, PALETTE.woodDark, { y: 0.51, seg: 24, outline: false });
  const trunk = cyl(0.045, 0.06, 1.05, PALETTE.woodDark, { y: 0.98, seg: 24, outline: false });
  const foliageA = sph(0.46, PALETTE.leaf || 0x5c8d58, { y: 1.48, sx: 1.05, sy: 0.92, sz: 1.05, outline: false });
  const foliageB = sph(0.36, PALETTE.sage || 0x73a86e, { x: 0.22, y: 1.72, z: -0.12, outline: false });
  const foliageC = sph(0.32, PALETTE.leafDark || 0x4f7a44, { x: -0.2, y: 1.66, z: 0.16, outline: false });
  tallPlant.add(pot, potRim, soil, trunk, foliageA, foliageB, foliageC);
  g.add(tallPlant);

  // 5. Poster Sunset — dinding kanan (wallBack), di kiri deretan sertifikat.
  const posterGrp = grp('sunset_poster');
  posterGrp.position.set(-2.6, 3.1, -4.95);

  const posterTex = canvasTex(256, 340, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, '#3b2d5e');
    sky.addColorStop(0.48, '#d96b43');
    sky.addColorStop(1, '#f6bd60');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.54, w * 0.22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5c374c';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.7);
    ctx.quadraticCurveTo(w * 0.3, h * 0.58, w * 0.62, h * 0.68);
    ctx.quadraticCurveTo(w * 0.84, h * 0.62, w, h * 0.69);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#2b1e38';
    ctx.fillRect(0, h * 0.72, w, h * 0.28);

    ctx.fillStyle = 'rgba(255, 243, 176, 0.45)';
    for (let i = 0; i < 6; i++) {
      const rw = w * (0.28 - i * 0.035);
      ctx.fillRect((w - rw) * 0.5, h * (0.74 + i * 0.04), rw, 4);
    }
  });

  const frame = box(0.98, 1.32, 0.05, PALETTE.woodDark, { cast: false, receive: false, outline: false });
  const matBoard = box(0.84, 1.2, 0.055, PALETTE.cream || 0xf5efe6, {
    y: 0, z: 0.005, cast: false, receive: false, outline: false,
  });
  const artMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 1.1),
    new THREE.MeshBasicMaterial({ map: posterTex })
  );
  // Letakkan artwork di depan papan cream (backing depan = z 0.0325) dengan
  // offset +0.0175 agar ilustrasi sunset tidak tertutup / co-planar.
  artMesh.position.set(0, 0, 0.05);
  artMesh.castShadow = false;
  artMesh.receiveShadow = false;

  posterGrp.add(frame, matBoard, artMesh);
  g.add(posterGrp);

  g.traverse((o) => {
    if (o.userData?.isOutline) o.visible = false;
  });

  return g;
}
