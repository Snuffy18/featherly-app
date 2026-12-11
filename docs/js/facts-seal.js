/* The privacy panel under the plans acts out its three facts as it rises: the lock's shackle shuts, the
   slash strikes through the circle, the person rises into place, and the hairlines between the facts
   draw out from their middles. Scrubbed, so it reverses on the way up. Reduced motion, a screenshot or no
   script: everything rests in its final state. */
import { scrub, clamp, ease } from '../assets/moments/lib.js';

const html = document.documentElement;
const row = document.querySelector('[data-scrub="facts-seal"]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('is-shot');

if (row && !still) {
  html.classList.add('seal-js');
  let last = -1;
  scrub(row, (_, r) => {
    const vh = innerHeight;
    const s = Math.round(ease.out(clamp((vh * 0.92 - r.top) / (vh * 0.35))) * 1000) / 1000;
    if (s !== last) { last = s; row.style.setProperty('--seal', s); }
  }, { mode: 'view' });
}
