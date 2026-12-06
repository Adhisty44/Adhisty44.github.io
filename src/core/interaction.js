import { setOutlineHover } from '../environment/toon.js';
import { emit, on } from './events.js';
import { state } from './state.js';
import { NAMES } from '../data/layout.js';
import { store } from '../state/store';
import { slideBook } from './bookGenerator.js';
import { handleFocusMove, handleFocusClick } from './focusInteraction.js';

// Map an interactive 3D root → its scroll-tour scene id.
const SCENE_BY_ROOT = {
  [NAMES.character]: 'character',
  [NAMES.bookshelf]: 'shelf',
  [NAMES.bedFrames]: 'experience',
  [NAMES.certFrames]: 'certs',
  [NAMES.laptop]: 'laptop',
};

export function initInteraction({ canvas, picker, focus, roots, groups }) {
  let downPos = null;
  let hoveredRoot = null;
  let hoveredBook = null;
  let hoveredCertIndex = -1;

  const inShelf = () =>
    store.get().mode === 'FREE_EXPLORE' || store.get().activeScene === 'shelf';
  const inCerts = () =>
    store.get().mode === 'FREE_EXPLORE' || store.get().activeScene === 'certs';

  function clearBookHover() {
    if (hoveredBook) {
      slideBook(hoveredBook, false);
      hoveredBook = null;
      emit('book:hover', null);
    }
  }
  function clearRootHover() {
    if (hoveredRoot) setOutlineHover(hoveredRoot, false);
    hoveredRoot = null;
  }
  function clearHomeHover() {
    clearBookHover();
    clearRootHover();
    canvas.style.cursor = '';
    emit('hover:object', { name: null });
  }

  on('focus:enter', clearHomeHover);
  on('focus:exit', clearBookHover);

  // Reset per-scene hover state when leaving the shelf / certs scenes.
  let lastScene = store.get().activeScene;
  store.subscribe((next) => {
    if (next.activeScene !== lastScene) {
      lastScene = next.activeScene;
      if (next.activeScene !== 'shelf') clearBookHover();
      if (next.activeScene !== 'certs') {
        hoveredCertIndex = -1;
        emit('cert:hover', null);
      }
    }
  });

  canvas.addEventListener('pointerdown', (ev) => {
    if (state.modalOpen) return;
    downPos = { x: ev.clientX, y: ev.clientY };
  });

  canvas.addEventListener('pointermove', (ev) => {
    if (state.modalOpen) return;
    if (state.focus) {
      handleFocusMove({ picker, focus, groups, ev, canvas });
      return;
    }

    // Individual book spines (shelf scene or free explore).
    if (inShelf() && groups.shelf) {
      const bh = picker.pickBook(ev, groups.shelf);
      if (bh?.book) {
        // Only (re)trigger the pull-out when the hovered spine actually changes,
        // so the slide tween can run to completion without restarting.
        if (hoveredBook !== bh.book) {
          if (hoveredBook) slideBook(hoveredBook, false);
          hoveredBook = bh.book;
          slideBook(hoveredBook, true);
        }
        clearRootHover();
        canvas.style.cursor = 'pointer';
        const project = hoveredBook.userData.project;
        emit('book:hover', project ? { project, x: ev.clientX, y: ev.clientY } : null);
        return;
      }
      // Still over the shelf but momentarily between spines: keep the current
      // book pulled out (prevents slide/pick oscillation).
      if (hoveredBook && picker.pickRoot(ev, [groups.shelf])) {
        clearRootHover();
        canvas.style.cursor = 'pointer';
        const project = hoveredBook.userData.project;
        emit('book:hover', project ? { project, x: ev.clientX, y: ev.clientY } : null);
        return;
      }
      clearBookHover();
    } else if (hoveredBook) {
      clearBookHover();
    }

    // Individual certificates (certs scene or free explore).
    if (inCerts() && groups.certFrames) {
      const ch = picker.pickFrame(ev, groups.certFrames);
      if (ch) {
        hoveredCertIndex = ch.index;
        emit('cert:hover', { index: ch.index });
        clearRootHover();
        canvas.style.cursor = 'pointer';
        emit('hover:object', { label: `Sertifikat ${ch.index + 1} · Lihat`, x: ev.clientX, y: ev.clientY });
        return;
      }
      emit('cert:hover', null);
    }

    // Whole-object hover (root).
    const hit = picker.pickRoot(ev, roots);
    if (hit) {
      if (hoveredRoot && hoveredRoot !== hit.root) setOutlineHover(hoveredRoot, false);
      hoveredRoot = hit.root;
      setOutlineHover(hoveredRoot, true);
      canvas.style.cursor = 'pointer';
      emit('hover:object', { name: hit.name, x: ev.clientX, y: ev.clientY });
    } else if (hoveredRoot) {
      clearHomeHover();
    }
  });

  canvas.addEventListener('pointerup', (ev) => {
    if (state.modalOpen || !downPos) return;
    const dist = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
    downPos = null;
    if (dist >= 6) return;

    if (state.focus) {
      handleFocusClick({ picker, focus, groups, ev });
      return;
    }

    // Book → project detail modal (fall back to the currently hovered spine,
    // because it may have slid out from under the cursor since pointerdown).
    if (inShelf() && groups.shelf) {
      const bh = picker.pickBook(ev, groups.shelf);
      const book = bh?.book || hoveredBook;
      if (book?.userData?.project) {
        slideBook(book, true);
        emit('book:click', { id: book.userData.project.id });
        return;
      }
    }

    // Certificate → lightbox / verification detail (with hover fallback).
    if (inCerts() && groups.certFrames) {
      const ch = picker.pickFrame(ev, groups.certFrames);
      const idx = ch ? ch.index : hoveredCertIndex;
      if (idx >= 0) {
        emit('frame:click', { kind: 'cert', index: idx });
        return;
      }
    }

    const hit = picker.pickRoot(ev, roots);
    if (!hit) return;
    if (store.get().mode === 'FREE_EXPLORE') {
      focus.enter(hit.name);
      return;
    }
    const scene = SCENE_BY_ROOT[hit.name];
    if (scene) emit('scene:jump', { scene });
    else focus.enter(hit.name);
  });
}
