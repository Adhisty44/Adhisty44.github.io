import * as THREE from 'three';
import { STOPS_BY_ID, TOUR_ORDER, TOUR_BOUNDS, type CameraStop } from '../config/cameraStops';
import type { Scene } from '../state/store';

const LAMBDA = 6; // damp lambda (WEB.md §8)
const HOLD = 0.78; // fraction of a scene where the camera rests on its stop
const SHELF_HOLD = 0.88; // keep the camera on the shelf until all 6 rows are viewed

export interface SamplePose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  zoom: number;
  viewOffsetX: number;
  blurPx: number;
  radius: number;
  scene: Scene;
  local: number;
}

function smooth(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

/**
 * Curved tour camera: a CatmullRomCurve3 through the stop positions, with
 * per-frame exponential damping of position/target/zoom/viewOffset.
 */
export function createTourCam(
  camera: THREE.OrthographicCamera,
  rig: any,
  opts: { reduced?: boolean } = {}
) {
  const reduced = !!opts.reduced;
  const stops: CameraStop[] = TOUR_ORDER.map((id) => STOPS_BY_ID[id]);
  const points = stops.map((s) => new THREE.Vector3(s.position[0], s.position[1], s.position[2]));
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.5);
  const targets = stops.map((s) => new THREE.Vector3(s.target[0], s.target[1], s.target[2]));
  const segCount = stops.length - 1;

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  function locate(p: number): { i: number; local: number } {
    const clamped = Math.max(0, Math.min(1, p));
    let i = 0;
    while (i < segCount && clamped > TOUR_BOUNDS[i + 1]) i++;
    const b0 = TOUR_BOUNDS[i];
    const b1 = TOUR_BOUNDS[i + 1];
    const local = b1 > b0 ? (clamped - b0) / (b1 - b0) : 0;
    return { i, local: Math.max(0, Math.min(1, local)) };
  }

  function sample(p: number): SamplePose {
    const { i, local } = locate(p);
    const last = i >= segCount;
    // Blend that keeps the camera on its stop for most of the scene, then eases
    // to the next stop near the boundary (lands exactly at boundary). The shelf
    // holds longer so all 6 rows (incl. Web & Software) are fully viewed before
    // the camera starts moving toward the Experience wall.
    const hold = TOUR_ORDER[i] === 'shelf' ? SHELF_HOLD : HOLD;
    // Reduced motion: hold each stop (no smooth scrub), UI uses cross-fades.
    const blend = reduced || last ? 0 : smooth(local <= hold ? 0 : (local - hold) / (1 - hold));
    const u = last ? 1 : (i + blend) / segCount;
    curve.getPoint(THREE.MathUtils.clamp(u, 0, 1), tmpPos);

    const a = targets[i];
    const b = targets[Math.min(i + 1, segCount)];
    tmpTarget.copy(a).lerp(b, blend);

    const sa = stops[i];
    const sb = stops[Math.min(i + 1, segCount)];
    const zoom = sa.zoom + (sb.zoom - sa.zoom) * blend;
    const viewOffsetX = sa.viewOffsetX + (sb.viewOffsetX - sa.viewOffsetX) * blend;
    const blurPx = sa.blur.px + (sb.blur.px - sa.blur.px) * blend;
    const radius = sa.blur.radius + (sb.blur.radius - sa.blur.radius) * blend;

    return {
      position: tmpPos,
      target: tmpTarget,
      zoom,
      viewOffsetX,
      blurPx,
      radius,
      scene: TOUR_ORDER[i],
      local,
    };
  }

  function applyCamera(s: SamplePose, dt: number, targetBiasY: number): void {
    // < 1024px: disable the horizontal view offset (stacked layout).
    const ox = window.innerWidth >= 1024 ? s.viewOffsetX : 0;
    if (reduced) {
      camera.position.copy(s.position);
      rig.controls.target.set(s.target.x, s.target.y + targetBiasY, s.target.z);
      camera.zoom = s.zoom;
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, s.position.x, LAMBDA, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, s.position.y, LAMBDA, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, s.position.z, LAMBDA, dt);
      rig.controls.target.x = THREE.MathUtils.damp(rig.controls.target.x, s.target.x, LAMBDA, dt);
      rig.controls.target.y = THREE.MathUtils.damp(rig.controls.target.y, s.target.y + targetBiasY, LAMBDA, dt);
      rig.controls.target.z = THREE.MathUtils.damp(rig.controls.target.z, s.target.z, LAMBDA, dt);
      camera.zoom = THREE.MathUtils.damp(camera.zoom, s.zoom, LAMBDA, dt);
    }
    camera.lookAt(rig.controls.target);
    rig.setViewOffset(ox, 0);
    camera.updateProjectionMatrix();
  }

  function snap(p: number): SamplePose {
    const s = sample(p);
    camera.position.copy(s.position);
    rig.controls.target.copy(s.target);
    camera.zoom = s.zoom;
    camera.lookAt(rig.controls.target);
    rig.setViewOffsetNow(s.viewOffsetX, 0);
    camera.updateProjectionMatrix();
    return s;
  }

  // Snap the *actual* camera + rig pose to an explicit target pose so there is
  // zero residual damp delta on the very first frame of the hand-off. Also
  // resyncs the rig's internal damped view-offset state (viewX/viewY).
  function snapPose(pose: {
    position: THREE.Vector3;
    target: THREE.Vector3;
    zoom: number;
    viewOffsetX?: number;
  }): void {
    camera.position.copy(pose.position);
    rig.controls.target.copy(pose.target);
    camera.zoom = pose.zoom;
    camera.lookAt(rig.controls.target);
    rig.setViewOffsetNow(pose.viewOffsetX ?? 0, 0);
    camera.updateProjectionMatrix();
  }

  return { sample, applyCamera, snap, snapPose, curve };
}
