import { FOCUS } from '../data/focus.js';
import { NAMES } from '../data/layout.js';
import { on } from '../core/events.js';
import gallery from '../data/gallery.json';
import certs from '../data/certificates.json';
import projects from '../data/projects.json';
import { showCharacterPanel, hideCharacterPanel } from './characterFocusPanel.js';
import { showLaptopOverlay, syncLaptopOverlay, hideLaptopOverlay } from './laptopOverlay.js';
import { showMapPanel, hideMapPanel } from './mapPanel.js';
import { openProjectModal } from './projectModal.js';
import { openLightbox } from './lightbox.js';

export function initUIRouter({ scene, camera }) {
  const getScreen = () => scene.getObjectByName(NAMES.laptop)?.getObjectByName('screen_surface');

  on('focus:progress', ({ name, progress }) => {
    if (name === NAMES.laptop) syncLaptopOverlay(getScreen(), camera, progress);
  });

  on('focus:ready', ({ name }) => {
    const ui = FOCUS[name]?.ui;
    if (ui === 'character') showCharacterPanel();
    else if (ui === 'laptop') showLaptopOverlay(getScreen(), camera, 1);
    else if (ui === 'map') showMapPanel();
  });

  on('focus:exit', () => {
    hideCharacterPanel();
    hideLaptopOverlay();
    hideMapPanel();
  });

  on('book:click', ({ id }) => {
    const project = projects.find((p) => p.id === id);
    if (project) openProjectModal(project);
  });

  on('frame:click', ({ kind, index }) => {
    const items = kind === 'bed' ? gallery.items : certs.items;
    openLightbox(items, index, { kind });
  });
}
