/* #streak: the medal row starts locked (grey) and the glow behind the phone cold. As the stage rises,
   bronze, silver, gold and ember light up one whole medal at a time, left to right, and the glow warms.
   Scrubbed, so it runs back on the way up. Reduced motion, a screenshot or no script: every medal in
   colour, the glow full. */
import { scrub, clamp, ease } from '../assets/moments/lib.js';

const html = document.documentElement;
const stage = document.querySelector('[data-scrub="medals-earned"]');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('is-shot');

if (stage && !still) {
  html.classList.add('earn-js');
  let n0 = -1, g0 = -1;
  const row = stage.querySelector('.streak__medals') || stage;
  scrub(stage, (_, r) => {
    const vh = innerHeight;
    // the glow warms as the stage comes up; the medals are earned while their own row is on screen
    const p = clamp((vh - r.top) / (vh * 0.8));
    const m = row.getBoundingClientRect();
    const q = clamp((vh * 0.98 - m.bottom) / (vh * 0.4));
    const n = Math.min(4, Math.floor(q * 5));
    const g = Math.round(ease.out(p) * 100) / 100;
    if (n !== n0) { n0 = n; stage.style.setProperty('--earn', n / 4); }
    if (g !== g0) { g0 = g; stage.style.setProperty('--glow', g); }
  }, { mode: 'view' });
}
