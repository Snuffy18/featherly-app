/* The bin's three steps, played in turn as one story:
   1. three photos are swiped left, each into the bin, its count going 1, 2, 3;
   2. in the bin, the middle photo lifts, shows Keep and leaves to the right: 3 photos become 2;
   3. the iOS prompt appears, Delete is tapped, and "Moved to Recently Deleted" shows.
   A step plays only while its card is mostly on screen (on a phone that is the one card in view); the
   playing card is marked. It stops from its pause button or in a hidden tab. With no script, in the
   checker's headless shots or under reduced motion, each card rests on its still frame as written. */

const section = document.getElementById('bin');
const html = document.documentElement;

if (section && !matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('is-shot')) {
  // a step's pauses hold while paused or in a hidden tab, so the pause button stops the story at once
  const wait = async (ms) => {
    let left = ms;
    while (left > 0) {
      const t0 = performance.now();
      await new Promise((r) => setTimeout(r, Math.min(left, 100)));
      if (!paused && !document.hidden) left -= performance.now() - t0;
    }
  };
  const panels = [...section.querySelectorAll('[data-bstep]')];
  const cards = panels.map((p) => p.closest('.card'));
  const ratio = new Map(cards.map((c) => [c, 0]));
  let paused = false;

  const io = new IntersectionObserver((es) => { for (const e of es) ratio.set(e.target, e.intersectionRatio); },
    { threshold: [0, 0.25, 0.5, 0.75, 1] });
  cards.forEach((c) => io.observe(c));
  const live = (c) => !paused && !document.hidden && ratio.get(c) >= 0.5;

  /* 1: the swipe */
  const sw = section.querySelector('[data-bstep="swipe"]');
  const PHOTOS = ['concert', 'tram', 'beach'];
  const src = (n) => `img/photo-${n}-480.webp`;
  const binPill = sw.querySelector('.bpill');
  const binN = sw.querySelector('[data-bin]');
  const swipeRest = () => {
    const [under, top] = sw.querySelectorAll('.bswipe__card');
    top.className = 'bswipe__card is-top';
    under.className = 'bswipe__card is-under';
    top.querySelector('img').src = src(PHOTOS[0]);
    under.querySelector('img').src = src(PHOTOS[1]);
    binN.textContent = '0';
  };
  async function swipe() {
    swipeRest();
    await wait(300);
    for (let i = 0; i < PHOTOS.length; i++) {
      const cardsNow = sw.querySelectorAll('.bswipe__card');
      const top = sw.querySelector('.is-top'), under = [...cardsNow].find((c) => c !== top);
      top.classList.add('is-lean');
      await wait(520);
      top.classList.add('is-gone');
      under.style.transition = 'transform .3s cubic-bezier(.3,.7,.25,1), opacity .3s';
      under.classList.remove('is-under');
      binN.textContent = String(i + 1);
      binPill.classList.add('is-bump');
      setTimeout(() => binPill.classList.remove('is-bump'), 200);
      await wait(460);
      // the gone card goes back under, carrying the next photo
      top.style.transition = 'none';
      top.className = 'bswipe__card is-under';
      const next = PHOTOS[i + 2];
      if (next) top.querySelector('img').src = src(next); else top.style.visibility = 'hidden';
      under.classList.add('is-top');
      void top.offsetWidth;
      top.style.transition = '';
      under.style.transition = '';
      await wait(380);
    }
    await wait(700);
    // the first photo grows back in, ready for the next round
    swipeRest();
    const first = sw.querySelector('.is-top');
    first.classList.add('is-under');
    sw.querySelectorAll('.bswipe__card').forEach((c) => { c.style.visibility = ''; });
    void first.offsetWidth;
    first.classList.remove('is-under');
    await wait(400);
  }

  /* 2: the bin */
  const fan = section.querySelector('[data-bstep="bin"]');
  const mid = fan.querySelector('.bfan__mid');
  const cnt = fan.querySelector('[data-count]');
  const mb = fan.querySelector('[data-mb]');
  async function bin() {
    mid.className = 'bfan__mid';
    cnt.textContent = '3'; mb.textContent = '21.4';
    await wait(600);
    mid.classList.add('is-lift');
    await wait(900);
    mid.classList.add('is-kept');
    await wait(260);
    cnt.textContent = '2'; mb.textContent = '14.2';
    await wait(1500);
    mid.className = 'bfan__mid is-back';
    void mid.offsetWidth;
    mid.className = 'bfan__mid';
    await wait(500);
  }

  /* 3: the iOS prompt */
  const ask = section.querySelector('[data-bstep="ask"]');
  async function prompt() {
    ask.classList.remove('is-press', 'is-done');
    ask.classList.add('is-off');
    await wait(400);
    ask.classList.remove('is-off');
    await wait(1300);
    ask.classList.add('is-press');
    await wait(260);
    ask.classList.remove('is-press');
    ask.classList.add('is-done');
    await wait(1800);
    ask.classList.add('is-off');
    ask.classList.remove('is-done');
    await wait(400);
    ask.classList.remove('is-off');
  }

  const steps = [swipe, bin, prompt];
  (async () => {
    for (let i = 0; ; i = (i + 1) % steps.length) {
      // wait until some step can play, then play the next one that can
      let tries = 0;
      while (!live(cards[i])) {
        if (++tries >= steps.length) { tries = 0; await wait(250); }
        i = (i + 1) % steps.length;
      }
      cards.forEach((c) => c.classList.toggle('is-playing', c === cards[i]));
      await steps[i]();
      cards[i].classList.remove('is-playing');
      await wait(300);
    }
  })();

  // it moves for longer than 5 s: one pause button for the three cards (WCAG 2.2.2)
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
  const buttons = panels.map((p) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'loop-pause';
    b.addEventListener('click', () => { paused = !paused; show(); });
    p.append(b);
    return b;
  });
  function show() { for (const b of buttons) { b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} the bin animations`); } }
  show();
}
