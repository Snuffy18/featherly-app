/* The pricing cards' deletions meters, counted together: Free fills to 50 and stops there, its count
   turning red; Pro runs on past the free limit to 125. Each round counts up for 2.4 s, holds 2.5 s and
   starts again. It plays only while the plans are on screen, rests 0.7 s before its first round, and
   stops from its pause button or in a hidden tab. With no script, in the checker's headless shots or
   under reduced motion both meters rest full, as the markup writes them. */
import { t } from './i18n.js';


const meters = [...document.querySelectorAll('[data-pmeter]')];
const html = document.documentElement;

if (meters.length && !matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('is-shot')) {
  const FREE = 50, PRO = 125, COUNT = 2400, HOLD = 2500;
  const parts = meters.map((m) => ({ m, n: m.querySelector('[data-n]'), bar: m.querySelector('.pmeter__bar i'), pro: m.dataset.pmeter === 'pro' }));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const ease = (t) => 1 - (1 - t) ** 3;
  let seen = false, since = 0, paused = false;

  function draw(t) {
    const total = PRO * t;
    for (const p of parts) {
      const n = p.pro ? total : Math.min(FREE, total);
      p.n.textContent = String(Math.round(n));
      p.bar.style.setProperty('--p', (p.pro ? n / PRO : n / FREE).toFixed(4));
      if (!p.pro) p.m.classList.toggle('is-full', n >= FREE);
    }
  }
  const count = () => new Promise((resolve) => {
    let done = 0, last = performance.now();
    const step = (now) => {
      // pause, scroll away or hide the tab: the count holds where it is (the clamp covers frames skipped while hidden)
      if (allowed()) done += Math.min(now - last, 50);
      last = now;
      const t = Math.min(1, done / COUNT);
      draw(ease(t));
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });

  const card = meters[0].closest('.grid') || meters[0];
  new IntersectionObserver((es) => { seen = es[0].isIntersecting; }, { threshold: 0.4 }).observe(card);
  const allowed = () => seen && !paused && !document.hidden;

  (async () => {
    for (;;) {
      if (!allowed()) { since = 0; await wait(200); continue; }
      if (!since) since = performance.now();
      if (performance.now() - since < 700) { await wait(100); continue; }
      // the full bars fade out before they reset, so a new round starts quietly
      for (const p of parts) p.bar.style.opacity = '0';
      await wait(180);
      draw(0);
      for (const p of parts) p.bar.style.opacity = '';
      await wait(260);
      await count();
      await wait(HOLD);
    }
  })();

  // it moves for longer than 5 s: the kit's pause disc on the Pro card (WCAG 2.2.2)
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'loop-pause';
  const show = () => { btn.innerHTML = paused ? PLAY : PAUSE; btn.setAttribute('aria-label', paused ? t('Play the meters') : t('Pause the meters')); };
  btn.addEventListener('click', () => { paused = !paused; show(); });
  show();
  (meters[meters.length - 1].closest('.card--plan') || card).append(btn);
}
