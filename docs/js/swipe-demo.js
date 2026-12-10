/* The hero's phone: a swipe you can try. Drag the photo (or press the arrow keys, or tap the round
   buttons): left deletes, right keeps, and the month's count and the space freed update as in the
   app. Until someone touches it, the CSS loop plays; nine seconds after the last swipe it plays again. */

const root = document.querySelector('.swipe[data-swipe-demo]');

if (root) {
  const $ = (s) => root.querySelector(s);
  const deck = $('.swipe__deck');
  const c1 = $('.swipe__card--1');
  const c2 = $('.swipe__card--2');
  const tint = { del: $('.swipe__tint--del'), keep: $('.swipe__tint--keep') };
  const label = { del: $('.swipe__label--del'), keep: $('.swipe__label--keep') };
  const act = { del: $('.swipe__act--del'), keep: $('.swipe__act--keep') };
  const sub = $('.swipe__sub');
  const bar = $('.swipe__progress i');
  const pill = $('.swipe__pill');
  const status = document.querySelector('[data-swipe-status]');

  const PHOTOS = [
    { n: 'concert', alt: 'A crowd at a concert under stage lights', mb: 3.2 },
    { n: 'beach', alt: 'A beach at sunset', mb: 2.6 },
    { n: 'venice', alt: 'A canal in Venice', mb: 4.1 },
    { n: 'tram', alt: 'A yellow tram in Lisbon', mb: 2.9 },
    { n: 'latte', alt: 'Latte art in a cup', mb: 1.8 },
    { n: 'forest', alt: 'An autumn forest', mb: 3.6 },
    { n: 'cat', alt: 'A cat at a window', mb: 2.2 },
  ];
  const TOTAL = 27, START_LEFT = 16, START_MB = 21.4, IDLE_MS = 9000, FLY_MS = 300;
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let top = c1, under = c2, i = 0, left = START_LEFT, mb = START_MB, freed = 0;
  let live = false, busy = false, idle = 0, pillTimer = 0, preloaded = false;

  const photo = (k) => PHOTOS[k % PHOTOS.length];
  function show(card, k) {
    const p = photo(k), img = card.querySelector('img');
    img.srcset = `img/photo-${p.n}-300.webp 300w, img/photo-${p.n}-480.webp 480w`;
    img.src = `img/photo-${p.n}-480.webp`;
    img.alt = p.alt;
  }
  function preload() {
    if (preloaded) return;
    preloaded = true;
    PHOTOS.forEach((p) => { const im = new Image(); im.src = `img/photo-${p.n}-${innerWidth < 640 ? 300 : 480}.webp`; });
  }
  function render() {
    sub.textContent = `${left} of ${TOTAL} left · ${mb.toFixed(1)} MB`;
    bar.style.width = `${((TOTAL - left) / TOTAL) * 100}%`;
  }
  function feedback(dx) {
    const w = Math.max(80, deck.offsetWidth * 0.45);
    const d = Math.min(1, Math.max(0, -dx / w)), k = Math.min(1, Math.max(0, dx / w));
    tint.del.style.opacity = label.del.style.opacity = d;
    tint.keep.style.opacity = label.keep.style.opacity = k;
    act.del.style.transform = `scale(${1 + d * 0.12})`;
    act.keep.style.transform = `scale(${1 + k * 0.12})`;
    act.keep.classList.toggle('is-on', k > 0.6);
  }
  function place(card, z, transform, animate) {
    card.classList.toggle('is-still', !animate);
    card.style.zIndex = z;
    card.style.transform = transform;
  }

  function goLive() {
    if (live) return;
    live = true;
    preload();
    root.classList.add('is-live');
    place(top, 2, 'none', false);
    place(under, 1, 'none', false);
    feedback(0);
  }
  function goIdle() {
    if (busy) { idle = setTimeout(goIdle, 1000); return; }
    live = false;
    i = 0; left = START_LEFT; mb = START_MB; freed = 0;
    top = c1; under = c2;
    show(c1, 0); show(c2, 1);
    [c1, c2].forEach((c) => { c.style.zIndex = ''; c.style.transform = ''; c.classList.remove('is-still', 'is-dragging'); });
    [tint.del, tint.keep, label.del, label.keep].forEach((e) => { e.style.opacity = ''; });
    [act.del, act.keep].forEach((e) => { e.style.transform = ''; e.classList.remove('is-on'); });
    pill.classList.remove('is-on');
    root.classList.remove('is-live');
    sub.textContent = `${START_LEFT} of ${TOTAL} left · ${START_MB.toFixed(1)} MB`;
    bar.style.width = '';
  }
  function poke() { clearTimeout(idle); idle = setTimeout(goIdle, IDLE_MS); }

  function fling(dir) {
    if (busy) return;
    goLive(); poke();
    busy = true;
    const p = photo(i), gone = top;
    feedback(dir * deck.offsetWidth);
    place(gone, 2, `translateX(${dir * 150}%) rotate(${dir * 22}deg)`, true);
    setTimeout(() => {
      top = under; under = gone;
      place(top, 2, 'none', false);
      place(under, 1, 'none', false);
      show(under, i + 2);
      i += 1; left -= 1; mb = Math.max(0, mb - p.mb);
      if (dir < 0) {
        freed += p.mb;
        pill.textContent = `${freed.toFixed(1)} MB freed`;
        pill.classList.add('is-on');
        clearTimeout(pillTimer);
        pillTimer = setTimeout(() => pill.classList.remove('is-on'), 1600);
      }
      if (left <= 0) { left = START_LEFT; mb = START_MB; }
      render();
      feedback(0);
      status.textContent = `${dir < 0 ? 'Deleted' : 'Kept'}. ${left} of ${TOTAL} left, ${freed.toFixed(1)} MB freed.`;
      busy = false;
    }, reduced() ? 60 : FLY_MS);
  }

  // dragging: horizontal moves drag the photo; a vertical move is left to the page's scroll
  let sx = 0, sy = 0, dx = 0, drag = false, down = false;
  deck.addEventListener('pointerdown', (e) => {
    if (busy || e.button > 0) return;
    down = true; drag = false; sx = e.clientX; sy = e.clientY; dx = 0;
    try { deck.setPointerCapture(e.pointerId); } catch { /* the pointer is gone already */ }
  });
  deck.addEventListener('pointermove', (e) => {
    if (!down) return;
    dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!drag) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) { down = false; return; }
      drag = true;
      goLive(); poke();
    }
    place(top, 2, `translateX(${dx}px) rotate(${dx * 0.06}deg)`, false);
    feedback(dx);
  });
  const release = () => {
    if (!down) return;
    down = false;
    if (!drag) return;
    drag = false;
    if (Math.abs(dx) > deck.offsetWidth * 0.3) fling(dx < 0 ? -1 : 1);
    else { place(top, 2, 'none', true); feedback(0); poke(); }
  };
  deck.addEventListener('pointerup', release);
  deck.addEventListener('pointercancel', release);
  deck.addEventListener('lostpointercapture', release);

  deck.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); fling(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); fling(1); }
  });
  // phones: the kit's motion layer holds card loops on one still frame below 640px. The hero's loop is
  // the product itself, so it plays there too: paused off screen, with its own pause button (WCAG 2.2.2)
  const phone = matchMedia('(max-width: 639px)');
  if (phone.matches && !reduced()) {
    root.classList.add('is-phone-play');
    new IntersectionObserver((es) => es.forEach((e) => root.classList.toggle('is-m-off', !e.isIntersecting)), { rootMargin: '48px' }).observe(root);
    const win = root.closest('.hero__window');
    if (win && !win.querySelector(':scope > .loop-pause')) {
      const PAUSE = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.25" y="3.25" width="2.75" height="9.5" rx="0.9"/><rect x="9" y="3.25" width="2.75" height="9.5" rx="0.9"/></svg>';
      const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.25 3.7v8.6c0 .62.68 1 1.2.66l6.5-4.3c.47-.31.47-1 0-1.32l-6.5-4.3c-.52-.34-1.2.04-1.2.66Z"/></svg>';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'loop-pause swipe__pause';
      const showBtn = (paused) => {
        btn.innerHTML = paused ? PLAY : PAUSE;
        btn.setAttribute('aria-label', `${paused ? 'Play' : 'Pause'} animation`);
        btn.classList.toggle('is-paused', paused);
      };
      showBtn(false);
      // motion.js reads .is-paused after this click and pauses the loop in the frame to match
      btn.addEventListener('click', () => showBtn(!btn.classList.contains('is-paused')));
      win.append(btn);
    }
  }

  act.del.addEventListener('click', () => fling(-1));
  act.keep.addEventListener('click', () => fling(1));
}
