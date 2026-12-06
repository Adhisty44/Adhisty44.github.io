import { placeOnAnchor } from './primitives.js';

const mods = import.meta.glob('./*.js', { eager: true });

const MANIFEST = [
  ['room.js', 'buildRoomShell', null],
  ['window.js', 'buildWindow', 'window'],
  ['lighting.js', 'buildLighting', null],
  ['lightShafts.js', 'buildLightShafts', null],
  ['dust.js', 'buildDustMotes', null],
  ['bed.js', 'buildBed', 'bed'],
  ['desk.js', 'buildDesk', 'desk'],
  ['chair.js', 'buildChair', 'chair'],
  ['laptop.js', 'buildLaptop', 'laptop'],
  ['rug.js', 'buildRug', 'rug'],
  ['character.js', 'buildCharacter', 'character'],
  ['bookshelfFrame.js', 'buildBookshelfFrame', 'bookshelf'],
  ['bedFrames.js', 'buildBedFrames', 'bedFrames'],
  ['certFrames.js', 'buildCertFrames', 'certFrames'],
  ['wallMap.js', 'buildWallMap', 'wallMap'],
  ['lamps.js', 'buildFloorLamp', 'floorLamp'],
  ['lamps.js', 'buildNightstand', 'nightstand'],
  ['props.js', 'buildProps', null],
  ['stringLights.js', 'buildStringLights', null],
];

export function buildEnvironment(scene) {
  const interactiveRoots = [];
  const updatables = [];
  const moders = [];

  for (const [file, fn, anchorKey] of MANIFEST) {
    const obj = mods[`./${file}`]?.[fn]?.();
    if (!obj) continue;
    if (anchorKey) placeOnAnchor(obj, anchorKey);
    scene.add(obj);
    obj.traverse((child) => {
      if (child.name?.startsWith('interactive_')) interactiveRoots.push(child);
      if (typeof child.userData?.update === 'function') updatables.push(child.userData.update);
      if (typeof child.userData?.setMode === 'function') moders.push(child.userData.setMode);
    });
  }

  function update(t, dt) {
    for (const fn of updatables) fn(t, dt);
  }

  function setMode(mode) {
    for (const fn of moders) fn(mode);
  }

  setMode('day');
  return { interactiveRoots, update, setMode };
}
