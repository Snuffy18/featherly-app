/* Pictures below the hero wait until their section comes within about a screen of view, so the first
   screen loads only what it shows (Chrome's own lazy loading fetches up to ~2,500px ahead on a slow
   connection, which is the whole next section and more). Once the hero has loaded, a section that comes near gets .is-near: its
   <img data-src> get their src, and its CSS backgrounds (gated on .is-near) start. The menu's pictures
   wait for the first hover, focus or tap on the header. The checker's headless shots load everything. */
(() => {
  const load = (root) => {
    root.classList?.add('is-near');
    for (const img of root.querySelectorAll('img[data-src]')) {
      if (img.dataset.srcset) img.srcset = img.dataset.srcset;
      img.src = img.dataset.src;
      img.removeAttribute('data-src');
      img.removeAttribute('data-srcset');
    }
  };
  const sections = [...document.querySelectorAll('main > section:not(.hero), body > footer')];
  const header = document.querySelector('.nav, header');
  if (document.documentElement.classList.contains('is-shot') || !('IntersectionObserver' in window)) {
    sections.forEach(load);
    if (header) load(header);
    return;
  }
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { io.unobserve(e.target); load(e.target); }
  }, { rootMargin: '0px 0px 100% 0px' });
  // the hero has the connection to itself until the page has loaded; then sections within a screen follow
  const watch = () => sections.forEach((s) => io.observe(s));
  if (document.readyState === 'complete') watch(); else addEventListener('load', watch, { once: true });
  // a jump link or a restored scroll needs nothing more: the observer loads the sections it lands near
  if (header) {
    const menu = () => { load(header); ['pointerover', 'focusin', 'click'].forEach((t) => header.removeEventListener(t, menu)); };
    ['pointerover', 'focusin', 'click'].forEach((t) => header.addEventListener(t, menu, { passive: true }));
  }
  // print shows every picture
  addEventListener('beforeprint', () => { sections.forEach(load); if (header) load(header); });
})();
