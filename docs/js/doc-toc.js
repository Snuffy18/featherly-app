/* Privacy and Terms: the contents list beside the text marks the section being read. */
const links = [...document.querySelectorAll('.doc__toc a')];
if (links.length) {
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const sections = [...byId.keys()].map((id) => document.getElementById(id)).filter(Boolean);
  const mark = () => {
    const line = innerHeight * 0.3;
    let here = sections[0];
    for (const s of sections) if (s.getBoundingClientRect().top <= line) here = s;
    // at the very bottom the last section is the one being read, however short
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) here = sections[sections.length - 1];
    for (const [id, a] of byId) a.classList.toggle('is-here', id === here.id);
  };
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; mark(); }); } }, { passive: true });
  mark();
}
