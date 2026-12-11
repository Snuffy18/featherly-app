/* The closing section opens through the feather: the iris idea of #bin, in the shape of the app's mark.
   A stage inset in the dark footer holds the light ground of the section before it; a feather-shaped
   window opens in the middle of what is on screen and grows, with a hairline outline, until its vane has
   uncovered the whole stage. Each block of the footer (a heading, a line, the button, a link group)
   appears once the vane holds all of it, so the edge never slices a word. Scrubbed to the scrollbar; it
   closes again on the way up. Phones, reduced motion, a screenshot or no script: no stage, the footer as it is. */
import * as lib from '../assets/moments/lib.js';

const html = document.documentElement;
const root = document.querySelector('[data-scrub="feather-reveal"]');

// the feather of the app icon, its vane centred on 50,50 so the window grows from the vane's middle
const T = 'translate(46.2 53.8) rotate(45) scale(1.35)';
const VANE = 'M0 -36C10 -36 17 -28 17 -18L17 5L8.5 10L15 16L15 22Q15 28 9 28L-10 28Q-16 28 -16 22L-16 -7L-8 -12L-16.5 -17C-17 -28 -10 -36 0 -36Z';
const QUILL = 'M0 -23V47';
const shape = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><path d='${VANE}' transform='${T}' fill='black' stroke='black' stroke-width='1.5' stroke-linejoin='round'/><path d='${QUILL}' transform='${T}' stroke='black' stroke-width='3' stroke-linecap='round'/></svg>`;
// the vane holds a circle of about a fifth of the drawing's width round its middle
const INNER = 0.2;

// phones keep the footer as it is, as the bin's circle does: there the footer is taller than the screen
if (root && !lib.still() && !html.classList.contains('is-shot')) {
  root.classList.add('fr');
  const stage = document.createElement('div');
  stage.className = 'fr__stage';
  stage.setAttribute('aria-hidden', 'true');
  const cover = document.createElement('div');
  cover.className = 'fr__cover';
  cover.style.setProperty('--fr-shape', `url("data:image/svg+xml,${encodeURIComponent(shape)}")`);
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  line.setAttribute('viewBox', '0 0 100 100');
  line.setAttribute('class', 'fr__line');
  line.innerHTML = `<path d="${VANE}" transform="${T}"/><path d="${QUILL}" transform="${T}"/>`;
  stage.append(cover, line);
  root.append(stage);
  root.classList.add('is-live');

  const bl = lib.blocks(root, [stage]);
  let open = null;
  const s = lib.scrub(root, (p, r) => {
    // Reduce Motion switched on mid-visit, or keyboard focus inside the footer: the footer as it is, at once
    if (lib.reduced() || root.matches(':focus-within')) {
      if (open !== 'still') { open = 'still'; root.classList.add('is-open'); bl.release(); }
      return;
    }
    const vh = innerHeight;
    // slow at first, so the feather reads as a feather before it opens out; done when the footer's top is a fifth down the screen
    const u = lib.clamp((vh * 0.95 - r.top) / (vh * 0.75));
    const t = u * u * u;
    const sr = stage.getBoundingClientRect();
    const gx = sr.left - r.left, gy = sr.top - r.top, w = sr.width, h = sr.height;
    const v0 = Math.max(0, sr.top), v1 = Math.min(vh, sr.bottom);
    const start = Math.min(140, w * 0.3);
    const cx = w * 0.5;
    const R0 = (cy0 => Math.hypot(Math.max(cx, w - cx), Math.max(cy0, h - cy0)) + 2);
    let cy = (v0 - sr.top) + Math.max(0, v1 - v0) * 0.5;
    const size0 = start + t * (R0(cy) / INNER * 1.08 - start);
    // never closer to the stage's top than the feather is tall, so it is never cut at the start
    cy = Math.max(cy, Math.min(size0 * 0.6, h * 0.5));
    const R = R0(cy);
    const size = start + t * (R / INNER * 1.08 - start);
    const rad = size * INNER;
    stage.style.setProperty('--fr-s', `${size.toFixed(1)}px`);
    stage.style.setProperty('--fr-x', `${(cx - size / 2).toFixed(1)}px`);
    stage.style.setProperty('--fr-y', `${(cy - size / 2).toFixed(1)}px`);
    const done = t >= 0.999;
    if (done !== open) { open = done; root.classList.toggle('is-open', done); if (done) bl.release(); }
    if (done) return;
    const soft = Math.max(48, R * 0.12);
    bl.set(b => {
      const x0 = b.l - gx, x1 = b.r - gx, y0 = b.t - gy, y1 = b.b - gy;
      const d = Math.hypot(Math.max(Math.abs(x0 - cx), Math.abs(x1 - cx)), Math.max(Math.abs(y0 - cy), Math.abs(y1 - cy)));
      return lib.ease.smooth(0, 1, (rad - d) / soft);
    });
  }, { mode: 'view' });

  root.addEventListener('focusin', () => s.update());
  root.addEventListener('focusout', () => requestAnimationFrame(() => s.update()));
  if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => s.update());
  const remeasure = () => { bl.measure(); s.update(); };
  if (typeof ResizeObserver === 'function') new ResizeObserver(remeasure).observe(root);
  lib.fontsReady(1500).then(remeasure);
}
