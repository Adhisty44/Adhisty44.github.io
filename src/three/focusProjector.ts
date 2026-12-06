import * as THREE from 'three';

const tmp = new THREE.Vector3();

/**
 * Project a world-space anchor point to normalized screen coordinates (0..1,
 * origin top-left). Used to keep the blur focus hole locked on the active 3D
 * object as the camera moves (WEB.md §9).
 */
export function projectToScreen(
  camera: THREE.Camera,
  world: THREE.Vector3
): { x: number; y: number } {
  tmp.copy(world).project(camera);
  const x = tmp.x * 0.5 + 0.5;
  const y = -tmp.y * 0.5 + 0.5;
  return {
    x: Math.max(0, Math.min(1, x)),
    y: Math.max(0, Math.min(1, y)),
  };
}
