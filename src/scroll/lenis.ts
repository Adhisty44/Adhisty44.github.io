import Lenis from 'lenis';
import gsap from 'gsap';

/**
 * Smooth scroll synced with the GSAP ticker (WEB.md §11).
 * Starts immediately STOPPED — the hero locks scrolling until the visitor
 * clicks "Mulai Menjelajah".
 */
export const lenis = new Lenis({
  duration: 1.1,
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 1.6,
  autoRaf: false,
});

gsap.ticker.add((time: number) => {
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);

// Hero starts locked.
lenis.stop();

export function startScroll(): void {
  lenis.start();
}

export function stopScroll(): void {
  lenis.stop();
}

export function scrollToTop(): void {
  try {
    lenis.scrollTo(0, { immediate: true });
  } catch {
    window.scrollTo(0, 0);
  }
}
