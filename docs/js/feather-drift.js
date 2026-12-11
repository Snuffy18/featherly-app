/* The feather drifts down from the hero into the head of #swipe ("How Featherly clears your camera
   roll") and comes to rest above the heading, the way the app's icon draws it. Around the heading sits a
   dim camera roll: rows of photo tiles. As the feather falls, the rows clear from the top down, each tile
   leaving with the app's Delete motion (down to the left, turning anticlockwise); four tiles stay and
   take a green ring, the app's Keep. Scrubbed to the scrollbar, so it runs back when you scroll up.
   Reduced motion, a screenshot or no script: no wall, the feather rests above the heading. */
import { scrub, clamp } from '../assets/moments/lib.js';
import { base } from './i18n.js';

const html = document.documentElement;
const head = document.querySelector('[data-scrub="feather"]');
const feather = head && head.querySelector('.feats__feather');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('is-shot');

if (head && feather && !still) {
  html.classList.add('roll-js');
  const wall = document.createElement('div');
  wall.className = 'rollwall';
  wall.setAttribute('aria-hidden', 'true');
  head.prepend(wall);

  const names = ['beach', 'cat', 'concert', 'forest', 'lake', 'latte', 'pasta', 'tram', 'venice'];
  const easeOut = t => 1 - (1 - t) ** 3;
  let tiles = [], width = 0, kept = null;

  // the same seeded order every time, so the wall clears the same way on every visit
  const seeded = s => () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;

  const build = () => {
    const w = head.clientWidth, h = head.clientHeight;
    if (!w || w === width) return;
    width = w;
    const phone = innerWidth < 640;
    const tile = phone ? 44 : 64, gap = phone ? 8 : 12;
    const cols = Math.max(4, Math.floor((w + gap) / (tile + gap)));
    const rows = Math.max(2, Math.floor((h + gap) / (tile + gap)));
    wall.style.setProperty('--tile', `${tile}px`);
    wall.style.setProperty('--gap', `${gap}px`);
    wall.textContent = '';
    const rnd = seeded(7);
    const keep = new Set([`0:1`, `0:${cols - 2}`, `${rows - 1}:2`, `${rows - 1}:${Math.max(3, cols - 3)}`]);
    tiles = [];
    const frag = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const el = document.createElement('i');
        el.style.setProperty('--t', `url(${base}img/thumb-${names[(c * 2 + r * 5) % names.length]}-200.webp)`);
        const isKept = keep.has(`${r}:${c}`);
        if (isKept) el.className = 'is-kept';
        // rows clear top to bottom behind the falling feather, each tile a little early or late
        const at = 0.2 + 0.6 * (r / Math.max(1, rows - 1)) + (rnd() - 0.5) * 0.16;
        tiles.push({ el, kept: isKept, at: clamp(at, 0.12, 0.8), k: -1 });
        frag.append(el);
      }
    }
    wall.append(frag);
    kept = null;
    s && s.update();
  };

  const frame = (_, r) => {
    const vh = innerHeight;
    // 0 until the head's top is just inside the screen, 1 once it is at 30% of the screen
    const t = clamp((vh * 0.95 - r.top) / (vh * 0.65));
    const e = 1 - (1 - t) * (1 - t);
    const fall = vh * 0.7, sway = Math.min(160, innerWidth * 0.28);
    const left = 1 - e;
    const y = -fall * left;
    const x = sway * Math.sin(t * Math.PI * 2.4) * left;
    const rot = 32 * Math.sin(t * Math.PI * 2.4 + 0.9) * left;
    feather.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
    feather.style.opacity = clamp(t * 5).toFixed(3);
    for (const p of tiles) {
      if (p.kept) continue;
      const k = Math.round(easeOut(clamp((t - p.at) / 0.18)) * 100) / 100;
      if (k === p.k) continue;
      p.k = k;
      p.el.style.transform = k ? `translate(${(-10 * k).toFixed(1)}px, ${(12 * k).toFixed(1)}px) rotate(${(-8 * k).toFixed(1)}deg) scale(${(1 - 0.4 * k).toFixed(3)})` : '';
      p.el.style.setProperty('--k', k);
    }
    const done = t >= 0.98;
    if (done !== kept) { kept = done; wall.classList.toggle('is-kept-on', done); }
  };

  let s = null;
  build();
  s = scrub(head, frame, { mode: 'view' });
  let timer = 0;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(build, 150); });
}
