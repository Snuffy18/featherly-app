/* The hero's phone: Featherly's swipe screen, moving as the app does (from a screen recording of it).
   A drag leans the card a few degrees, turns the screen red or green, fades in DELETE or KEEP beside it
   and lights the matching button; let go past 30% of the card and it fades where it is while the next
   photo grows in from 94%. The same moves play by themselves until someone drags, presses an arrow key
   or taps a button; six seconds after the last touch the play resumes. It pauses off screen, in a hidden
   tab and from its pause button, and does not play at all under reduced motion. */

import { base, t, date as fmtDate, num } from './i18n.js';

const root = document.querySelector('.swipe[data-swipe-demo]');

if (root) {
  const $ = (s) => root.querySelector(s);
  const html = document.documentElement;
  const deck = $('.swipe__deck');
  let top = $('.swipe__card--1');
  let under = $('.swipe__card--2');
  const tint = { del: $('.swipe__tint--del'), keep: $('.swipe__tint--keep') };
  const label = { del: $('.swipe__label--del'), keep: $('.swipe__label--keep') };
  const act = { del: $('.swipe__act--del'), keep: $('.swipe__act--keep'), undo: $('.swipe__act--undo') };
  const undoImg = act.undo.querySelector('img');
  const ambient = $('.swipe__ambient');
  const ghost = $('.swipe__ghost');
  const date = $('[data-date]');
  const size = $('[data-size]');
  const bar = $('.swipe__progress i');
  const bin = $('.swipe__bin');
  const badge = $('.swipe__badge');
  const status = document.querySelector('[data-swipe-status]');

  const PHOTOS = [
    { n: 'concert', alt: t('A crowd at a concert under stage lights'), date: '2026-12-12', mb: 3.2 },
    { n: 'beach', alt: t('A beach at sunset'), date: '2026-12-09', mb: 2.6 },
    { n: 'venice', alt: t('A canal in Venice'), date: '2026-12-07', mb: 4.1 },
    { n: 'tram', alt: t('A yellow tram in Lisbon'), date: '2026-12-05', mb: 2.9 },
    { n: 'latte', alt: t('Latte art in a cup'), date: '2026-12-04', mb: 1.8 },
    { n: 'forest', alt: t('An autumn forest'), date: '2026-12-02', mb: 3.6 },
    { n: 'cat', alt: t('A cat at a window'), date: '2026-12-01', mb: 2.2 },
  ];
  const TOTAL = 27, START_DONE = 11;
  const LEAN = 12;          // degrees of lean across the card's full width (about 4.5° at the release line)
  const LINE = 0.3;         // let go past this share of the card's width and the photo is sorted
  const FULL = 0.35;        // the share of the width at which DELETE or KEEP is fully shown
  const COMMIT_MS = 240, IDLE_MS = 6000;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const shot = html.classList.contains('is-shot');
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  let i = 0, done = START_DONE, binned = 0, freed = 0, dx = 0, busy = false;

  const photo = (k) => PHOTOS[((k % PHOTOS.length) + PHOTOS.length) % PHOTOS.length];
  function show(card, k) {
    const p = photo(k), img = card.querySelector('img');
    img.srcset = `${base}img/photo-${p.n}-300.webp 300w, ${base}img/photo-${p.n}-480.webp 480w`;
    img.src = `${base}img/photo-${p.n}-480.webp`;
    img.alt = p.alt;
  }
  // only the next two photos are fetched ahead, not the whole set: the first screen stays light
  const fetched = new Set();
  function preload() {
    for (const k of [i + 1, i + 2, i + 3]) {
      const n = photo(k).n;
      if (fetched.has(n)) continue;
      fetched.add(n);
      const im = new Image(); im.src = `${base}img/photo-${n}-${innerWidth < 640 ? 300 : 480}.webp`;
      const g = new Image(); g.src = `${base}img/glow-${n}.webp`;
    }
  }
  function head() {
    const p = photo(i);
    date.textContent = fmtDate(p.date);
    size.textContent = `${p.mb.toFixed(1)} MB`; // inside the app screen, which is English
    size.classList.toggle('is-big', p.mb >= 100);
    ambient.style.setProperty('--amb', `url(${base}img/glow-${p.n}.webp)`);
    bar.style.transform = `scaleX(${done / TOTAL})`;
    bin.classList.toggle('is-on', binned > 0);
    badge.textContent = String(binned);
  }

  // the drag's look at an offset: the lean, the screen's colour, the word and the button
  function lean(x, w = deck.offsetWidth || 1) {
    dx = x;
    top.style.transform = x ? `translateX(${x}px) rotate(${(x / w) * LEAN}deg)` : '';
    const d = clamp(-x / (w * FULL)), k = clamp(x / (w * FULL));
    tint.del.style.opacity = label.del.style.opacity = d;
    tint.keep.style.opacity = label.keep.style.opacity = k;
    act.del.classList.toggle('is-hot', d > 0.5);
    act.keep.classList.toggle('is-hot', k > 0.5);
    act.del.style.transform = `scale(${1 + d * 0.08})`;
    act.keep.style.transform = `scale(${1 + k * 0.08})`;
    // the next card peeking above goes while the card is held away from its place
    ghost.style.opacity = 1 - clamp(Math.abs(x) / (w * 0.12));
  }
  function dragging(on) { root.classList.toggle('is-dragging', on); }

  // let go past the line: the card fades a little further on while the next grows in under it
  async function commit(dir) {
    busy = true;
    preload();
    dragging(false);
    const gone = top, w = deck.offsetWidth || 1, p = photo(i);
    const x = dx + dir * w * 0.12;
    gone.classList.add('is-gone');
    gone.style.transform = `translateX(${x}px) rotate(${(x / w) * LEAN}deg)`;
    under.classList.remove('is-under');
    top = under; under = gone; dx = 0;
    lean(0);
    i += 1; done = done >= TOTAL - 1 ? START_DONE : done + 1;
    if (dir < 0) { binned += 1; freed += p.mb; }
    undoImg.src = `${base}img/photo-${p.n}-300.webp`;
    act.undo.classList.add('is-on');
    head();
    status.textContent = `${dir < 0 ? t('Moved to the bin') : t('Kept')}. ${t('{n} in the bin, {mb} MB to free.', { n: binned, mb: num(freed) })}`;
    await wait(reduced() ? 60 : COMMIT_MS);
    // the card that left goes back under the deck with the photo after next, out of sight
    under.classList.add('is-still');
    under.classList.remove('is-gone');
    under.classList.add('is-under');
    under.style.transform = '';
    top.style.zIndex = 2; under.style.zIndex = 1;
    show(under, i + 1);
    void under.offsetWidth;
    under.classList.remove('is-still');
    busy = false;
  }

  // ---- the idle play: the same moves, eased as a thumb would make them
  let run = 0, paused = false, userAt = 0;
  const canPlay = () => !paused && !document.hidden && !root.classList.contains('is-m-off') && !busy && Date.now() - userAt > IDLE_MS;
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  function tween(from, to, ms, my) {
    return new Promise((resolve) => {
      const t0 = performance.now();
      const step = (now) => {
        if (my !== run) return resolve(false);
        const t = Math.min(1, (now - t0) / ms);
        lean(from + (to - from) * ease(t));
        if (t < 1) requestAnimationFrame(step); else resolve(true);
      };
      requestAnimationFrame(step);
    });
  }
  async function play(my) {
    let dir = -1;
    while (my === run) {
      await wait(1100);
      if (my !== run) return;
      if (!canPlay()) continue;
      const w = deck.offsetWidth || 1;
      dragging(true);
      if (!(await tween(0, dir * w * 0.42, 680, my))) return;
      await wait(260);
      if (my !== run) return;
      await commit(dir);
      dir = -dir;
    }
  }
  const startPlay = () => { if (!reduced() && !shot) play(++run); };
  const stopPlay = () => { run += 1; };
  function touched() {
    userAt = Date.now();
    stopPlay();
    preload();
    clearTimeout(touched.t);
    touched.t = setTimeout(startPlay, IDLE_MS);
  }

  // ---- by hand: a sideways drag moves the photo; a vertical one is left to the page's scroll
  let sx = 0, sy = 0, down = false, drag = false, pid = null, w0 = 1, lastX = 0, lastT = 0, vx = 0;
  deck.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || down) return;            // a second finger mid-drag is ignored
    down = true; drag = false; pid = e.pointerId; sx = e.clientX; sy = e.clientY;
    w0 = deck.offsetWidth || 1; lastX = 0; lastT = e.timeStamp; vx = 0;
    try { deck.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
  });
  deck.addEventListener('pointermove', (e) => {
    if (!down || e.pointerId !== pid) return;
    const x = e.clientX - sx, y = e.clientY - sy;
    if (!drag) {
      if (Math.abs(x) < 6) return;
      if (Math.abs(y) > Math.abs(x)) { down = false; pid = null; return; }
      drag = true;
      touched();
      dragging(true);
    }
    const dt = e.timeStamp - lastT;
    if (dt > 0) vx = 0.8 * ((x - lastX) / dt) + 0.2 * vx;   // px per ms, lightly smoothed
    lastX = x; lastT = e.timeStamp;
    lean(x, w0);
  });
  const release = (e) => {
    if (!down || (e && e.pointerId !== pid)) return;
    down = false; pid = null;
    if (!drag) return;
    drag = false;
    touched();
    // a quick flick sorts the photo even short of the line; a slow drag needs the line
    const flick = e && e.type === 'pointerup' && Math.abs(vx) > 0.11 && e.timeStamp - lastT < 80
      && Math.sign(vx) === Math.sign(dx) && Math.abs(dx) > 12;
    if (Math.abs(dx) > w0 * LINE || flick) {
      const d = dx < 0 ? -1 : 1;
      const go = () => (busy ? requestAnimationFrame(go) : commit(d));
      go();
    } else { dragging(false); lean(0); }
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
  deck.addEventListener('lostpointercapture', release);

  // the arrow keys and the round buttons: a quick lean, then the same commit
  let queued = 0;
  async function quick(dir, key = false) {
    if (busy) { queued = dir; return; }          // a press during the exit is kept, not dropped
    touched();
    const my = run, w = deck.offsetWidth || 1;
    dragging(true);
    // the round buttons show the lean; arrow keys are repeated, so they go straight to the exit
    if (!key && !reduced()) await tween(dx, dir * w * 0.36, 170, my);
    else lean(dir * w * 0.36);
    await commit(dir);
    if (queued) { const d = queued; queued = 0; quick(d, key); }
  }
  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); quick(-1, true); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); quick(1, true); }
  });
  act.del.addEventListener('click', () => quick(-1));
  act.keep.addEventListener('click', () => quick(1));

  // ---- pausing: off screen, and from its own button (it moves for longer than 5 s, WCAG 2.2.2)
  new IntersectionObserver((es) => es.forEach((e) => root.classList.toggle('is-m-off', !e.isIntersecting)), { rootMargin: '48px' }).observe(root);
  if (!reduced() && !shot) {
    const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
    const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'loop-pause swipe__pause';
    const showBtn = () => {
      btn.innerHTML = paused ? PLAY : PAUSE;
      btn.setAttribute('aria-label', paused ? t('Play animation') : t('Pause animation'));
      btn.classList.toggle('is-paused', paused);
    };
    showBtn();
    btn.addEventListener('click', () => { paused = !paused; showBtn(); });
    (root.closest('.hero__window') || root).append(btn);
  }

  head();
  bar.style.transform = `scaleX(${done / TOTAL})`;
  startPlay();
}
