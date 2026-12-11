/* Two finishing touches.
   The FAQ: one answer open at a time; a question's button opens it and closes the one before. With no
   script every answer shows, as written.
   The reveal: below the hero, each section's pieces rise gently into place the first time they come on
   screen, one after another. Skipped under reduced motion and in the checker's shots (the head script
   then never sets html.rv-js), and the head script shows everything if this file never runs. */

window.__rv = true;
/* iOS Safari shows :active on a tapped link or button only when a touch listener exists: without this no press shows on iPhone */
addEventListener('touchstart', () => {}, { passive: true });
const html = document.documentElement;

/* the FAQ */
const qs = [...document.querySelectorAll('.faq__q')];
if (qs.length) {
  html.classList.add('faq-js');
  const set = (q, open) => {
    q.setAttribute('aria-expanded', String(open));
    document.getElementById(q.getAttribute('aria-controls'))?.classList.toggle('is-open', open);
  };
  for (const q of qs) {
    q.addEventListener('click', () => {
      const open = q.getAttribute('aria-expanded') !== 'true';
      for (const other of qs) if (other !== q) set(other, false);
      set(q, open);
    });
  }
}

/* the reveal */
if (html.classList.contains('rv-js')) {
  const groups = [
    '#swipe .feats-head, #swipe h2', '#swipe .feat',
    '#pricing .span-4 > *', '#pricing .card--plan', '#pricing .facts-row > div',
    '#faq .span-5 > *', '#faq .faq__item',
    'footer .wrap > *',
  ];
  const seen = new Set();
  const items = [];
  for (const sel of groups) {
    for (const el of document.querySelectorAll(sel)) {
      if (seen.has(el) || el.closest('.hero')) continue;
      seen.add(el);
      el.classList.add('rv');
      items.push(el);
    }
  }
  // the stagger counts the pieces that arrive together, so a piece that comes on screen alone never waits
  const show = (el, n) => { el.style.setProperty('--rv-i', String(Math.min(n, 6))); el.classList.add('is-in'); io.unobserve(el); };
  const io = new IntersectionObserver((es) => {
    let n = 0;
    for (const e of es) if (e.isIntersecting && !e.target.classList.contains('is-in')) show(e.target, n++);
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((el) => io.observe(el));
  // a fast scroll or a jump can pass a piece between two observer checks: anything whose top is already
  // on screen or above it is shown on the next frame, so nothing is ever left hidden
  let ticking = false;
  const sweep = () => {
    ticking = false;
    let n = 0;
    for (const el of items) if (!el.classList.contains('is-in') && el.getBoundingClientRect().top < innerHeight) show(el, n++);
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(sweep); } }, { passive: true });
  addEventListener('load', sweep, { once: true });
  sweep();
}
