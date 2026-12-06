import { NAMES } from '../data/layout.js';
import projects from '../data/projects.json';
import gallery from '../data/gallery.json';
import certs from '../data/certificates.json';
import { buildBooks } from './bookGenerator.js';
import { fillFrames } from './frameContent.js';
import { createPicker } from './picker.js';
import { createFocusController } from './focusController.js';
import { initInteraction } from './interaction.js';
import { initHUD } from '../ui/hud.js';
import { initTooltip } from '../ui/tooltip.js';
import { initUIRouter } from '../ui/uiRouter.js';

export function wireInteractions({ scene, camera, canvas, env, rig }) {
  const byName = (n) => env.interactiveRoots.find((r) => r.name === n) || null;
  const shelf = byName(NAMES.bookshelf);
  const bedFrames = byName(NAMES.bedFrames);
  const certFrames = byName(NAMES.certFrames);

  buildBooks(shelf, projects);
  fillFrames(bedFrames, gallery.items, { kind: 'bed' });
  fillFrames(certFrames, certs.items, { kind: 'cert' });

  const picker = createPicker(camera, canvas);
  const focus = createFocusController({ camera, rig, scene });
  initInteraction({
    canvas,
    picker,
    focus,
    roots: env.interactiveRoots,
    groups: { shelf, bedFrames, certFrames },
  });

  initHUD();
  initTooltip();
  initUIRouter({ scene, camera });
}
