// The hero's two phones drift up at two speeds as the page scrolls, the front one faster, so they part
// in depth. It runs only while the hero is in view, and not at all under reduced motion.
const phones = [...document.querySelectorAll('.hero__phones > .device[data-rate]')];
const hero = document.querySelector('.hero--dark');
if (phones.length && hero && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // the transform goes on each phone itself: a variable would restyle the whole live demo inside it every frame
  const wide = matchMedia('(min-width: 640px)');   // on phones nothing drifts
  let raf = 0, last = -1;
  const update = () => {
    raf = 0;
    if (!wide.matches) {
      if (last !== -1) { for (const p of phones) p.style.transform = ''; last = -1; }
      return;
    }
    const y = Math.min(Math.max(window.scrollY, 0), hero.offsetHeight);
    if (y === last) return;                        // past the hero: no more writes
    last = y;
    for (const p of phones) p.style.transform = `translate3d(0, ${(-y * Number(p.dataset.rate)).toFixed(1)}px, 0)`;
  };
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  wide.addEventListener('change', update);
  update();
}
