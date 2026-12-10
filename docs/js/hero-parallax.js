// The hero's two phones drift up at two speeds as the page scrolls, the front one faster, so they part
// in depth. It runs only while the hero is in view, and not at all under reduced motion.
const phones = [...document.querySelectorAll('.hero__phones > .device[data-rate]')];
const hero = document.querySelector('.hero--dark');
if (phones.length && hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let raf = 0;
  const update = () => {
    raf = 0;
    const y = Math.min(Math.max(window.scrollY, 0), hero.offsetHeight);
    for (const p of phones) p.style.setProperty('--py', `${(-y * Number(p.dataset.rate)).toFixed(1)}px`);
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  update();
}
