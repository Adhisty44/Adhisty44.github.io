export interface BlurTarget {
  px: number;
  fx: number;
  fy: number;
  rx: number;
  ry: number;
}

/**
 * DOM overlay with backdrop-filter blur + a radial "spotlight" mask cut out at
 * the active 3D object (WEB.md §9). Values are damped every frame.
 */
export function createBlurMask(): {
  el: HTMLElement;
  set: (target: BlurTarget, dt: number) => void;
  hide: () => void;
} {
  let el = document.getElementById('blur-mask') as HTMLElement | null;
  if (!el) {
    el = document.createElement('div');
    el.id = 'blur-mask';
    document.body.appendChild(el);
  }

  const cur: BlurTarget = { px: 0, fx: 0.5, fy: 0.5, rx: 0.6, ry: 0.6 };

  function write() {
    el.style.setProperty('--blur-px', `${cur.px.toFixed(2)}px`);
    el.style.setProperty('--fx', `${(cur.fx * 100).toFixed(2)}%`);
    el.style.setProperty('--fy', `${(cur.fy * 100).toFixed(2)}%`);
    el.style.setProperty('--r-x', `${(cur.rx * 100).toFixed(2)}%`);
    el.style.setProperty('--r-y', `${(cur.ry * 100).toFixed(2)}%`);
  }

  function set(target: BlurTarget, dt: number) {
    const a = 1 - Math.exp(-8 * Math.min(dt, 0.05));
    cur.px += (target.px - cur.px) * a;
    cur.fx += (target.fx - cur.fx) * a;
    cur.fy += (target.fy - cur.fy) * a;
    cur.rx += (target.rx - cur.rx) * a;
    cur.ry += (target.ry - cur.ry) * a;
    if (Math.abs(cur.px) < 0.05) cur.px = 0;
    write();
  }

  function hide() {
    cur.px = 0;
    write();
  }

  // Hard-set the damped blur state (used on a direct-transition hand-off so the
  // blur has no residual delta → no pop).
  function snap(target: BlurTarget) {
    cur.px = target.px;
    cur.fx = target.fx;
    cur.fy = target.fy;
    cur.rx = target.rx;
    cur.ry = target.ry;
    write();
  }

  write();
  return { el, set, hide, snap };
}
