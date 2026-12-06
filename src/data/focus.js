// Konfigurasi kamera. dir = arah dari target ke kamera. shiftX = geser subjek ke kiri layar (fraksi lebar viewport).
export const CAMERA = {
  frustum: 16, near: -10, far: 140, dist: 40, zoomMin: 0.8, zoomMax: 2.0, tween: 1.1,
  home: { target: [0, 2.4, 0], dir: [1, 0.82, 1], zoom: 1 },
  panMin: [-3, 1.2, -3], panMax: [3, 3.6, 3],
};
export const FOCUS = {
  interactive_character:  { target: [0.5, 1.0, 0.2],     dir: [1, 0.82, 1],    zoom: 4.0,  shiftX: 0.2, ui: 'character' },
  interactive_bookshelf:  { target: [-4.5, 2.3, 1.8],    dir: [1, 0.18, 0.35], zoom: 3.0,  shiftX: 0,   ui: 'books' },
  interactive_laptop:     { target: [1.8, 1.61, -4.58], dir: [0, 0.26, 0.97], zoom: 13,   shiftX: 0,   ui: 'laptop' },
  interactive_bed_frames: { target: [-4.9, 3.2, -2.8],   dir: [1, 0.08, 0.2],  zoom: 5.5,  shiftX: 0,   ui: 'frames-bed' },
  interactive_cert_frames:{ target: [-0.3, 3.6, -4.9],   dir: [0.2, 0.08, 1],  zoom: 5.0,  shiftX: 0,   ui: 'frames-cert' },
  interactive_wall_map:   { target: [3.9, 3.0, -4.9],    dir: [0, 0.05, 1],    zoom: 5.5,  shiftX: 0.2, ui: 'map' },
};
