import gsap from 'gsap';
import { NAMES } from '../data/layout.js';
import { slideBook } from './bookGenerator.js';
import { emit, on } from './events.js';
import { state } from './state.js';

let prevBook = null;
let prevFrame = null;

function resetFocusHover(canvas) {
  if (prevBook) {
    slideBook(prevBook, false);
    prevBook = null;
    emit('book:hover', null);
  }
  if (prevFrame) {
    gsap.to(prevFrame.scale, { x: 1, y: 1, z: 1, duration: 0.18, overwrite: true });
    prevFrame = null;
    emit('hover:object', { name: null });
  }
  if (canvas) canvas.style.cursor = '';
}

on('focus:exit', () => resetFocusHover());

export function handleFocusMove({ picker, groups, ev, canvas }) {
  if (state.focus === NAMES.bookshelf) {
    const hit = picker.pickBook(ev, groups.shelf);
    if (prevBook && prevBook !== hit?.book) slideBook(prevBook, false);
    prevBook = hit?.book || null;
    if (prevBook) {
      slideBook(prevBook, true);
      canvas.style.cursor = 'pointer';
      const project = prevBook.userData.project;
      emit('book:hover', project ? { project, x: ev.clientX, y: ev.clientY } : null);
    } else {
      canvas.style.cursor = '';
      emit('book:hover', null);
    }
    return;
  }

  if (state.focus === NAMES.bedFrames || state.focus === NAMES.certFrames) {
    const group = state.focus === NAMES.bedFrames ? groups.bedFrames : groups.certFrames;
    const hit = picker.pickFrame(ev, group);
    if (prevFrame && prevFrame !== hit?.frame) {
      gsap.to(prevFrame.scale, { x: 1, y: 1, z: 1, duration: 0.18, overwrite: true });
    }
    prevFrame = hit?.frame || null;
    if (prevFrame) {
      gsap.to(prevFrame.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.18, overwrite: true });
      canvas.style.cursor = 'pointer';
      emit('hover:object', { label: 'Lihat', x: ev.clientX, y: ev.clientY });
    } else {
      canvas.style.cursor = '';
      emit('hover:object', { name: null });
    }
  }
}

export function handleFocusClick({ picker, focus, groups, ev }) {
  if (state.focus === NAMES.bookshelf) {
    const hit = picker.pickBook(ev, groups.shelf);
    if (hit) {
      const p = hit.book.userData.project;
      if (p) emit('book:click', { id: p.id });
    } else {
      focus.exit();
    }
    return;
  }

  if (state.focus === NAMES.bedFrames || state.focus === NAMES.certFrames) {
    const isBed = state.focus === NAMES.bedFrames;
    const hit = picker.pickFrame(ev, isBed ? groups.bedFrames : groups.certFrames);
    if (hit) emit('frame:click', { kind: isBed ? 'bed' : 'cert', index: hit.index });
    else focus.exit();
    return;
  }

  if ([NAMES.character, NAMES.wallMap, NAMES.laptop].includes(state.focus)) {
    focus.exit();
  }
}
