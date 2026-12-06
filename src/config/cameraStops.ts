import * as THREE from 'three';
import { CAMERA, FOCUS } from '../data/focus.js';
import type { Scene } from '../state/store';

export interface BlurConfig {
  px: number;
  focus: [number, number];
  radius: number;
}

export interface CameraStop {
  id: Scene;
  position: [number, number, number];
  target: [number, number, number];
  zoom: number;
  viewOffsetX: number;
  viewOffsetY: number;
  blur: BlurConfig;
}

/** Position = target + normalized dir * CAMERA.dist (same math as focusController). */
function poseFromFocus(focusKey: string) {
  const cfg = (FOCUS as Record<string, { target: number[]; dir: number[]; zoom: number }>)[focusKey];
  const dir = new THREE.Vector3(cfg.dir[0], cfg.dir[1], cfg.dir[2]).normalize();
  const target = new THREE.Vector3(cfg.target[0], cfg.target[1], cfg.target[2]);
  const pos = target.clone().addScaledVector(dir, CAMERA.dist);
  return {
    position: pos.toArray() as [number, number, number],
    target: target.toArray() as [number, number, number],
    zoom: cfg.zoom,
  };
}

function poseFromHome() {
  const target = new THREE.Vector3(CAMERA.home.target[0], CAMERA.home.target[1], CAMERA.home.target[2]);
  const dir = new THREE.Vector3(CAMERA.home.dir[0], CAMERA.home.dir[1], CAMERA.home.dir[2]).normalize();
  const pos = target.clone().addScaledVector(dir, CAMERA.dist);
  return {
    position: pos.toArray() as [number, number, number],
    target: target.toArray() as [number, number, number],
    zoom: 1,
  };
}

/**
 * Single source of truth for the 6 camera stops. Positions/targets/zoom are
 * extracted verbatim from the existing prototype presets (data/focus.js +
 * focusController.js). viewOffsetX / blur come from WEB.md §8.
 */
export const STOPS: CameraStop[] = [
  { id: 'hero', ...poseFromHome(), viewOffsetX: -0.18, viewOffsetY: 0, blur: { px: 0, focus: [0.5, 0.5], radius: 1.0 } },
  { id: 'character', ...poseFromFocus('interactive_character'), viewOffsetX: 0.1, viewOffsetY: 0, blur: { px: 2.5, focus: [0.4, 0.55], radius: 0.5 } },
  { id: 'shelf', ...poseFromFocus('interactive_bookshelf'), viewOffsetX: -0.06, viewOffsetY: 0, blur: { px: 3.5, focus: [0.42, 0.5], radius: 0.52 } },
  { id: 'experience', ...poseFromFocus('interactive_bed_frames'), viewOffsetX: 0.1, viewOffsetY: 0, blur: { px: 4, focus: [0.4, 0.5], radius: 0.5 } },
  { id: 'certs', ...poseFromFocus('interactive_cert_frames'), viewOffsetX: -0.08, viewOffsetY: 0, blur: { px: 4, focus: [0.45, 0.5], radius: 0.5 } },
  { id: 'laptop', ...poseFromFocus('interactive_laptop'), viewOffsetX: 0, viewOffsetY: 0, blur: { px: 6, focus: [0.5, 0.5], radius: 0.55 } },
];

export const STOPS_BY_ID = STOPS.reduce((acc, s) => {
  acc[s.id] = s;
  return acc;
}, {} as Record<Scene, CameraStop>);

/** Order + normalized scroll boundaries (total scroll = 700vh). */
export const TOUR_ORDER: Scene[] = ['character', 'shelf', 'experience', 'certs', 'laptop'];
export const TOUR_VH = [0, 120, 300, 440, 560, 700];
export const TOUR_TOTAL_VH = 700;
export const TOUR_BOUNDS = TOUR_VH.map((v) => v / TOUR_TOTAL_VH);

/** Scene ranges used by the UI (progress 0..1). */
export const SCENE_RANGES: { scene: Scene; start: number; end: number }[] = [
  { scene: 'character', start: 0, end: 120 / 700 },
  { scene: 'shelf', start: 120 / 700, end: 300 / 700 },
  { scene: 'experience', start: 300 / 700, end: 440 / 700 },
  { scene: 'certs', start: 440 / 700, end: 560 / 700 },
  { scene: 'laptop', start: 560 / 700, end: 1 },
];

// Tolerance so a progress landing exactly on (or a hair below) a boundary is
// attributed to the LATER scene — e.g. landing on 440/700 must be 'certs', never
// 'experience' (avoids cert/experience panel flapping at the seam).
const SCENE_EPS = 1e-4;

export function sceneAtProgress(p: number): { scene: Scene; local: number } {
  const clamped = Math.max(0, Math.min(1, p));
  for (let i = 0; i < SCENE_RANGES.length; i++) {
    const r = SCENE_RANGES[i];
    const isLast = i === SCENE_RANGES.length - 1;
    const startsHere = clamped >= r.start - (i === 0 ? 0 : SCENE_EPS);
    const endsHere = isLast || clamped < r.end - SCENE_EPS;
    if (startsHere && endsHere) {
      const local = r.end > r.start ? (clamped - r.start) / (r.end - r.start) : 1;
      return { scene: r.scene, local: Math.max(0, Math.min(1, local)) };
    }
  }
  return { scene: 'character', local: 0 };
}
