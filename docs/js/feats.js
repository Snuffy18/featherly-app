/* The feature grid's three cards, each showing the app at one job.
   Swipe: the photo card leans left to delete, rises to Favorites, leans right to keep, as the app moves it.
   Decks: the next month's Up next deck is dealt to the front. Freed: the app icon tries on the icons that
   feathers unlock.

   One card moves at a time. On a desktop the Swipe card plays by itself, while Decks and Freed play
   only while the pointer or focus rests on them. On a phone the card most on screen plays. Nothing plays
   while the hero's own swipe phone is on screen, in a hidden tab or after the pause button. Every change
   takes 300 ms or so, and each card rests at least 0.7 s after it is allowed to move before its first
   change, so it is never seen to start because the page scrolled. With no script, in the checker's
   headless shots or under reduced motion each card rests on the still written in its markup. */

const sec = document.querySelector('.feats');
const html = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

if (sec && !reduced && !html.classList.contains('is-shot')) {
  const phone = matchMedia('(max-width: 639px)');
  const heroSwipe = document.querySelector('.swipe[data-swipe-demo]');
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const next = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  let paused = false;

  // ---- Swipe
  function swipeLoop(card) {
    const stage = card.querySelector('.fswipe');
    const glow = stage.querySelector('.fswipe__glow');
    const [glowA, glowB] = glow.querySelectorAll('img');
    const wash = { del: stage.querySelector('.fswipe__wash--del'), keep: stage.querySelector('.fswipe__wash--keep') };
    const label = { del: stage.querySelector('.fswipe__label--del'), keep: stage.querySelector('.fswipe__label--keep') };
    const act = { del: stage.querySelector('.fswipe__act--del'), fav: stage.querySelector('.fswipe__act--fav'), keep: stage.querySelector('.fswipe__act--keep') };
    const key = { del: card.querySelector('.feat__key--del'), fav: card.querySelector('.feat__key--fav'), keep: card.querySelector('.feat__key--keep') };
    const ghost = stage.querySelector('.fswipe__ghost');
    let top = stage.querySelector('.fswipe__card.is-top');
    let under = stage.querySelector('.fswipe__card.is-under');
    const PHOTOS = ['venice', 'latte', 'lake', 'tram', 'forest', 'pasta', 'cat', 'beach', 'concert'];
    const MOVES = ['del', 'fav', 'keep'];
    let i = 0, m = 0, onB = false;
    const src = (k) => `img/photo-${PHOTOS[k % PHOTOS.length]}-480.webp`;

    // from the written still (leaning to delete) to the photo at rest
    stage.classList.remove('is-still-del');
    key.del.classList.remove('is-on');

    return {
      card, auto: true, rest: 1500,
      async step() {
        const move = MOVES[m % MOVES.length];
        // the lean: 0.42 s, with the screen's colour, the word and the lit button and gesture
        if (move === 'fav') top.style.transform = 'translateY(-11%) scale(.96)';
        else top.style.transform = `translateX(${move === 'del' ? -36 : 36}%) rotate(${move === 'del' ? -4.3 : 4.3}deg)`;
        ghost.style.opacity = '0';
        key[move].classList.add('is-on');
        if (move !== 'fav') { wash[move].style.opacity = '1'; label[move].style.opacity = '1'; }
        await wait(180);
        act[move].classList.add('is-hot');
        await wait(400);
        // let go: the card fades where it is while the next grows in from 94%, as in the app
        const gone = top;
        gone.style.opacity = '0';
        under.style.transition = 'transform .3s cubic-bezier(.2,.8,.2,1), opacity .3s cubic-bezier(.2,.8,.2,1)';
        under.classList.remove('is-under');
        top = under; under = gone;
        i += 1;
        (onB ? glowA : glowB).src = src(i);
        onB = !onB;
        glow.classList.toggle('is-b', onB);
        for (const k of ['del', 'keep']) { wash[k].style.opacity = ''; label[k].style.opacity = ''; }
        act[move].classList.remove('is-hot');
        key[move].classList.remove('is-on');
        ghost.style.opacity = '';
        await wait(320);
        // the card that left goes back under the deck with the photo after next, out of sight
        under.classList.add('is-still', 'is-under');
        under.style.transform = '';
        under.style.opacity = '';
        top.style.transition = '';
        under.querySelector('img').src = src(i + 1);
        top.classList.add('is-top'); under.classList.remove('is-top');
        await next();
        under.classList.remove('is-still');
        m += 1;
      },
    };
  }

  // ---- Decks
  function decksLoop(card) {
    const decks = [...card.querySelectorAll('.fdeck')];
    return {
      card, auto: false, rest: 1400,
      async step() {
        const front = decks.find((d) => d.dataset.pos === '0');
        front.dataset.pos = 'out';
        for (const d of decks) if (d !== front) d.dataset.pos = String(Number(d.dataset.pos) - 1);
        await wait(340);
        front.classList.add('is-still');
        front.dataset.pos = '3';
        await next();
        front.classList.remove('is-still');
      },
    };
  }

  // ---- Freed: twelve icons in the sprite, four columns by three rows; the default red one first
  function freedLoop(card) {
    const layers = [...card.querySelectorAll('.ficon i')];
    let n = 0, cur = 0;
    return {
      card, auto: false, rest: 1300,
      async step() {
        n = (n + 1) % 12;
        const inc = layers[1 - cur];
        inc.style.setProperty('--x', n % 4);
        inc.style.setProperty('--y', Math.floor(n / 4));
        inc.classList.add('is-on');
        layers[cur].classList.remove('is-on');
        cur = 1 - cur;
        await wait(320);
      },
    };
  }

  const loops = [];
  const make = { swipe: swipeLoop, decks: decksLoop, freed: freedLoop };
  for (const card of sec.querySelectorAll('.feat[data-feat]')) {
    const f = make[card.dataset.feat];
    if (f) loops.push(Object.assign(f(card), { ratio: 0, hover: false, since: 0 }));
  }

  // how much of each card is on screen, and the pointer or focus resting on it
  const io = new IntersectionObserver((es) => {
    for (const e of es) { const L = loops.find((l) => l.card === e.target); if (L) L.ratio = e.isIntersecting ? e.intersectionRatio : 0; }
  }, { threshold: [0, 0.25, 0.4, 0.5, 0.6, 0.75, 0.9, 1] });
  for (const L of loops) {
    io.observe(L.card);
    const on = () => { L.hover = true; }, off = () => { L.hover = false; };
    L.card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') on(); });
    L.card.addEventListener('pointerleave', off);
    L.card.addEventListener('focusin', on);
    L.card.addEventListener('focusout', off);
  }

  // the hero's swipe phone counts only where it shows: its window clips it at the hero's foot
  const heroWindow = heroSwipe && (heroSwipe.closest('.hero__window') || heroSwipe);
  const heroOn = () => {
    if (!heroSwipe) return false;
    const r = heroSwipe.getBoundingClientRect(), w = heroWindow.getBoundingClientRect();
    return Math.min(r.bottom, w.bottom) > 56 && r.top < innerHeight;
  };
  function allowed(L) {
    if (paused || document.hidden || heroOn()) return false;
    if (phone.matches) {
      // the card most on screen, and at least half of it
      const best = loops.reduce((a, b) => (b.ratio > a.ratio ? b : a));
      return L === best && L.ratio >= 0.5;
    }
    return L.ratio >= 0.4 && (L.auto || L.hover);
  }

  async function run(L) {
    for (;;) {
      if (!allowed(L)) { L.since = 0; await wait(200); continue; }
      if (!L.since) L.since = performance.now();
      if (performance.now() - L.since < 700) { await wait(100); continue; }
      await L.step();
      await wait(L.rest);
    }
  }
  loops.forEach(run);

  // ---- pausing: the kit's disc on each card that may move by itself (CSS shows the Swipe one only on
  // a desktop); one state for all three (WCAG 2.2.2)
  const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
  const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
  const buttons = loops.map((L) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'loop-pause';
    b.addEventListener('click', () => { paused = !paused; buttons.forEach(show); });
    L.card.append(b);
    return b;
  });
  function show(b) {
    b.innerHTML = paused ? PLAY : PAUSE;
    b.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} the animations`);
  }
  buttons.forEach(show);
}
