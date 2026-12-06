import gsap from 'gsap';

interface HeroOptions {
  onStart: () => void;
  onSkip: () => void;
}

/**
 * Hero left-column editorial layout (WEB.md §6) with a clean line-by-line
 * reveal helper (overflow-mask + yPercent), no SplitType dependency.
 */
export function initHero({ onStart, onSkip }: HeroOptions): {
  el: HTMLElement;
  playIn: () => void;
  playOut: () => Promise<void>;
  hideHero: () => Promise<void>;
  showHero: () => void;
} {
  let el = document.getElementById('hero') as HTMLElement | null;
  if (!el) {
    el = document.createElement('section');
    el.id = 'hero';
    document.body.appendChild(el);
  }
  el.className = 'hero';
  el.setAttribute('aria-label', 'Perkenalan');
  el.innerHTML = `
    <div class="hero__inner">
      <p class="hero__eyebrow">• AI &amp; ML ENGINEER · SURABAYA, INDONESIA</p>
      <h1 class="hero__headline">
        <span class="line"><span class="line__inner">Engineering precise,</span></span>
        <span class="line"><span class="line__inner">efficient AI systems</span></span>
        <span class="line"><span class="line__inner">built for real-world impact.</span></span>
      </h1>
      <p class="hero__subtitle">
        Saya <strong>Adhistya Wildan</strong> — mahasiswa S1 Kecerdasan Artifisial di FMIPA
        Universitas Negeri Surabaya. Berfokus pada machine learning engineering, algoritma
        prediktif, serta pengembangan aplikasi cerdas yang terukur dari tahap riset hingga produksi.
      </p>
      <div class="hero__cta">
        <button type="button" class="btn btn--primary" id="hero-start">Jelajahi Portofolio ↓</button>
        <button type="button" class="hero__skip" id="hero-skip">Hubungi Saya</button>
      </div>
      <p class="hero__hint">Klik objek di dalam ruangan atau gulir untuk memulai tur interaktif</p>
    </div>
  `;

  const inners = el.querySelectorAll('.hero__headline .line__inner');
  const eyebrow = el.querySelector('.hero__eyebrow') as HTMLElement;
  const subtitle = el.querySelector('.hero__subtitle') as HTMLElement;
  const cta = el.querySelector('.hero__cta') as HTMLElement;
  const hint = el.querySelector('.hero__hint') as HTMLElement;

  let started = false;
  const startBtn = el.querySelector('#hero-start') as HTMLButtonElement;
  const skipBtn = el.querySelector('#hero-skip') as HTMLButtonElement;

  startBtn.addEventListener('click', () => {
    if (started) return;
    started = true;
    onStart();
  });
  skipBtn.addEventListener('click', () => {
    if (started) return;
    started = true;
    onSkip();
  });

  // Wipe any leftover exit-animation inline styles (opacity:0 / transforms) so
  // the hero re-appears cleanly when returning Home.
  function resetHeroStyles() {
    const group = el!.querySelectorAll<HTMLElement>('.hero__inner > *');
    gsap.set(group, { clearProps: 'all' });
    gsap.set(inners, { clearProps: 'all' });
    group.forEach((n) => {
      n.style.opacity = '1';
      n.style.visibility = 'visible';
      n.style.transform = 'none';
    });
  }

  function playIn() {
    el!.classList.remove('is-out');
    el!.style.display = '';
    started = false;
    // Kill any in-flight exit tween so it can't re-add `is-out` afterwards.
    gsap.killTweensOf(el!.querySelectorAll('.hero__inner > *'));
    resetHeroStyles();

    gsap.fromTo(eyebrow, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out' });
    gsap.fromTo(
      inners,
      { yPercent: 110 },
      { yPercent: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.12 }
    );
    gsap.fromTo(
      subtitle,
      { y: 18, autoAlpha: 0 },
      { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', delay: 0.5 }
    );
    gsap.fromTo(cta, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', delay: 0.62 });
    gsap.fromTo(hint, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, delay: 0.8 });
  }

  function playOut(): Promise<void> {
    return new Promise((resolve) => {
      const items = Array.from(el!.querySelectorAll('.hero__inner > *'));
      gsap.to(items, {
        x: -80,
        autoAlpha: 0,
        duration: 0.5,
        ease: 'power2.in',
        stagger: 0.05,
        onComplete: () => {
          el.classList.add('is-out');
          resolve();
        },
      });
    });
  }

  // Public helpers for non-tour focus (e.g., opening the Java Map panel from Hero).
  function hideHero(): Promise<void> {
    gsap.killTweensOf(el!.querySelectorAll('.hero__inner > *'));
    return playOut();
  }
  function showHero(): void {
    playIn();
  }

  return { el, playIn, playOut, hideHero, showHero };
}
