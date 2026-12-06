import * as THREE from 'three';

export function createPicker(camera, canvas) {
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  function setRay(ev) {
    const rect = canvas.getBoundingClientRect();
    ndc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
  }

  function firstHit(objects, recursive) {
    const hits = raycaster.intersectObjects(objects, recursive);
    return hits.find((h) => !h.object.userData?.isOutline) || null;
  }

  function pickRoot(ev, roots) {
    if (!roots?.length) return null;
    setRay(ev);
    const hit = firstHit(roots, true);
    if (!hit) return null;
    let cur = hit.object;
    while (cur && !cur.name?.startsWith('interactive_')) cur = cur.parent;
    return cur ? { root: cur, name: cur.name, point: hit.point } : null;
  }

  function pickBook(ev, shelf) {
    const books = shelf?.userData?.books;
    if (!books?.length) return null;
    setRay(ev);
    const hit = firstHit(books, false);
    return hit ? { book: hit.object } : null;
  }

  function pickFrame(ev, group) {
    if (!group?.children?.length) return null;
    setRay(ev);
    const hit = firstHit(group.children, true);
    if (!hit) return null;
    let cur = hit.object;
    while (cur && cur.userData?.frameIndex === undefined) cur = cur.parent;
    return cur ? { index: cur.userData.frameIndex, frame: cur } : null;
  }

  return { pickRoot, pickBook, pickFrame };
}
