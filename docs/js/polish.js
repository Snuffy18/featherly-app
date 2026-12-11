/* Two finishing touches.
   The FAQ: one answer open at a time; a question's button opens it and closes the one before. With no
   script every answer shows, as written.
   The reveal: below the hero, each section's pieces rise gently into place the first time they come on
   screen, one after another. Skipped under reduced motion and in the checker's shots (the head script
   then never sets html.rv-js), and the head script shows everything if this file never runs. */

import { t } from './i18n.js';

window.__rv = true;
/* the kit's menu names each group's expand button in English ("Show Decks links", assets/system.js, which
   runs before this file); on a translated page it is said again in the page's language */
document.querySelectorAll('.nav__expand').forEach((b) => {
  const label = b.parentElement.querySelector('.nav__link')?.textContent.trim();
  if (label) b.setAttribute('aria-label', t('Show {label} links', { label }));
});
/* the phone menu sheet covers the page, so while it is open the page behind it is inert: VoiceOver's
   swipes and Tab stay in the header (the logo, the sheet, its actions, the close button) and never
   read the hidden hero underneath. The kit (assets/system.js) owns opening and closing and says so on
   the menu button's aria-expanded; this only follows it. Each element's own inert is put back on close
   (the kit's phone action bar sets its own while hidden). */
const menuBtn = document.querySelector('.nav .nav__toggle');
const header = menuBtn?.closest('.nav');
if (menuBtn && header) {
  // the header is a direct child of <body> on every page; everything else beside it goes inert
  const behind = () => [...document.body.children].filter((el) => el !== header && !el.contains(header) && !/^(SCRIPT|LINK|STYLE)$/.test(el.tagName));
  const was = new Map();
  const follow = () => {
    const open = menuBtn.getAttribute('aria-expanded') === 'true';
    if (open) {
      for (const el of behind()) if (!was.has(el)) { was.set(el, el.inert); el.inert = true; }
    } else {
      for (const [el, v] of was) el.inert = v;
      was.clear();
      // Escape already hands focus back to the menu button (the kit). If focus is left on a control of
      // the sheet that is now hidden (a group's expand button), it goes there too, not to the page's top.
      // A tapped link keeps it: an #anchor's jump starts the next Tab at its section.
      const a = document.activeElement;
      if (a && a !== menuBtn && a.tagName !== 'A' && header.contains(a) && !a.getClientRects().length) menuBtn.focus();
    }
  };
  new MutationObserver(follow).observe(menuBtn, { attributes: true, attributeFilter: ['aria-expanded'] });
  follow();
}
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
    '#swipe .feat',
    '#pricing .span-4 > *', '#pricing .card--plan',
    '#faq .span-5 > *', '#faq .faq__item',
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
