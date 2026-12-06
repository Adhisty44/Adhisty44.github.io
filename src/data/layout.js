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
  desk: { pos: [1.8, 0, -4.34], rotY: 0 },
  chair: { pos: [1.8, 0, -3.15], rotY: Math.PI },
  laptop: { pos: [1.8, 1.2, -4.04], rotY: 0 },
  rug: { pos: [0.5, 0.02, 0.2], rotY: 0 },
  character: { pos: [0.5, 0.02, 0.2], rotY: Math.PI / 4 },
  bookshelf: { pos: [-4.5, 0, 1.8], rotY: H },
  bedFrames: { pos: [-4.9, 3.2, -2.8], rotY: H },
  certFrames: { pos: [-0.3, 3.6, -4.9], rotY: 0 },
  wallMap: { pos: [3.9, 3.0, -4.9], rotY: 0 },
  window: { pos: [1.8, 3.95, -4.9], rotY: 0 },
  floorLamp: { pos: [4.2, 0, -4.1], rotY: 0 },
  nightstand: { pos: [-4.64, 0, -1.45], rotY: H },
  sideTable: { pos: [3.9, 0, -1.4], rotY: 0 },
  beanbag: { pos: [2.6, 0, 1.8], rotY: 0 },
  boxes: { pos: [4.0, 0, 2.4], rotY: 0 },
};
export const SHELF = { w: 2.4, d: 0.9, rows: 6, pitch: 0.74, board: 0.06, baseY: 0.10, topY: 4.54, usableW: 2.2, slideOut: 0.45 };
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
