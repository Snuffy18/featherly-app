/* The bin's three steps, played in turn as one story:
   1. three photos are swiped left, each into the bin, its count going 1, 2, 3;
   2. in the bin, the middle photo lifts, shows Keep and leaves to the right: 3 photos become 2; then Hold to
      delete is held, the two photos tremble harder as it fills, and it reads "Deleting";
   3. the iOS prompt for those 2 appears, Delete is tapped, and "Moved to Recently Deleted" shows.
   The Hold to delete button also works for the visitor, as in the app (HoldToDeleteButton.swift): hold it 0.8 s
   and iOS's prompt opens in the card; let go early and the fill drains; a tap shakes it and says to hold. It
   works under reduced motion too (the fill only, nothing trembles or grows).
   A step plays only while its card is mostly on screen (on a phone that is the one card in view); the
   playing card is marked. It stops from its pause button or in a hidden tab. With no script, in the
   checker's headless shots or under reduced motion, each card rests on its still frame as written. */

import { base, t } from './i18n.js';

const section = document.getElementById('bin');
const html = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

/* ---- Hold to delete (card 2) */
function makeHold(fan) {
  const btn = fan && fan.querySelector('[data-hold]');
  if (!btn) return null;
  const wrap = btn.parentElement;
  const fill = btn.querySelector('.bhold__fill');
  const glow = btn.querySelector('.bhold__glow');
  const label = btn.querySelector('[data-hold-label]');
  const set = fan.querySelector('.bfan__set');
  const mid = fan.querySelector('.bfan__mid');
  const prints = [...set.children];
  const cnt = fan.querySelector('[data-count]');
  const mb = fan.querySelector('[data-mb]');
  const ask = fan.querySelector('.bfan__ask');
  const HOLD = 800, TAP = 250, DRAIN = 380, SLIDE = 60;
  let phase = 'idle', since = 0, from = 0, pressedAt = 0, raf = 0, timer = 0, hintTimer = 0, idleTimer = 0;
  let pointerId = null, x0 = 0, y0 = 0, slid = false, keyHeld = false, auto = null, focusLater = null;
  const api = { manual: false };

  const kept = () => mid.classList.contains('is-kept');
  const text = () => (kept() ? 'Hold to delete 2 · 14.2 MB' : 'Hold to delete all · 21.4 MB');
  const ease = (x) => 1 - (1 - x) ** 3;
  function progress(now) {
    if (phase === 'holding') return Math.min(1, Math.max(0, (now - since) / HOLD));
    if (phase === 'draining') return Math.max(0, from * (1 - ease(Math.min(1, (now - since) / DRAIN))));
    return phase === 'fired' ? 1 : 0;
  }
  // one frame: the fill, the growth and glow, and each photo trembling on its own rhythm (Prints.swift, HoldTremble)
  function paint(now) {
    const p = progress(now), still = reduce.matches;
    // held or draining it follows the clock exactly; firing and coming back settle with a spring, as in the app
    const settle = phase === 'fired' || phase === 'idle';
    btn.style.transition = settle && !still ? 'transform .45s cubic-bezier(.34,1.56,.64,1)' : 'none';
    fill.style.transition = settle ? 'transform .45s cubic-bezier(.23,1,.32,1)' : 'none';
    glow.style.transition = settle ? 'opacity .3s cubic-bezier(.23,1,.32,1)' : 'none';
    fill.style.transform = `scaleX(${p})`;
    btn.style.transform = still || phase === 'fired' ? '' : `scale(${1 + 0.05 * p})`;
    glow.style.opacity = String(still ? 0.45 : phase === 'fired' ? 0.6 : 0.4 + 0.4 * p);
    const sec = (now - since) / 1000, turn = 2 * Math.PI * sec, amount = (0.3 + 0.7 * p) * 1.5;
    prints.forEach((el, i) => {
      if (phase !== 'holding' || still || (el === mid && kept())) { el.style.transform = ''; el.style.transition = ''; return; }
      const s = i + 1;
      el.style.transition = 'none';
      el.style.transform = `translate(${(amount * 1.4 * Math.sin(turn * 12 + s * 2.3)).toFixed(2)}px, ${(amount * 0.8 * Math.sin(turn * 10 + s * 0.9)).toFixed(2)}px) rotate(${(amount * 1.6 * Math.sin(turn * 9 + s * 1.7)).toFixed(2)}deg)`;
    });
  }
  function loop() {
    cancelAnimationFrame(raf);
    const tick = () => { paint(performance.now()); if (phase === 'holding' || phase === 'draining') raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
  }
  function setLabel(swap) {
    const next = text();
    if (label.textContent === next) return;
    if (!swap) { label.textContent = next; return; }
    label.classList.add('is-swap');
    setTimeout(() => { label.textContent = next; label.classList.remove('is-swap'); }, 140);
  }

  function begin() {
    clearTimeout(timer);
    const now = performance.now(), start = progress(now);
    // pressed again while it drains: carry on from where the fill is
    phase = 'holding'; since = now - start * HOLD; pressedAt = now; focusLater = null;
    wrap.classList.remove('is-hint');
    timer = setTimeout(fire, (1 - start) * HOLD);
    loop();
  }
  function letGo(wasTap) {
    if (phase !== 'holding') return;
    clearTimeout(timer);
    const now = performance.now();
    from = progress(now); phase = 'draining'; since = now;
    timer = setTimeout(() => { if (phase === 'draining') { phase = 'idle'; paint(performance.now()); settle(); } }, DRAIN + 20);
    loop();
    if (wasTap) nudge();
  }
  // a tap: a short shake and "Hold to delete" above the button for a moment
  function nudge() {
    if (!reduce.matches) { btn.classList.remove('is-shake'); void btn.offsetWidth; btn.classList.add('is-shake'); }
    wrap.classList.add('is-hint');
    clearTimeout(hintTimer);
    hintTimer = setTimeout(() => wrap.classList.remove('is-hint'), 1600);
  }
  function fire() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    phase = 'fired'; paint(performance.now());
    btn.classList.add('is-fired');
    if (auto) { const done = auto; auto = null; done(); return; }
    setTimeout(openAsk, 380);
  }

  // iOS asks, in the card: for 3 photos, or the 2 left when one was kept
  function openAsk() {
    const two = kept();
    ask.querySelector('[data-n="3"]').hidden = two;
    ask.querySelector('[data-n="2"]').hidden = !two;
    ask.querySelector('[data-thumb-mid]').hidden = two;
    ask.hidden = false;
    fan.classList.add('is-asking');
    void ask.offsetWidth;
    ask.classList.add('is-on');
    // focus goes to the safe choice; with Space still held it waits for the key to come up, or that would press it
    const focus = () => { if (!ask.hidden) ask.querySelector('[data-ask="no"]').focus({ preventScroll: true }); };
    if (keyHeld) focusLater = focus; else focus();
  }
  function closeAsk(yes) {
    if (ask.hidden) return;
    focusLater = null;
    ask.classList.remove('is-on');
    fan.classList.remove('is-asking');
    setTimeout(() => { ask.hidden = true; }, 220);
    btn.focus({ preventScroll: true });
    if (!yes) { idle(); settle(); return; }
    // deleted: the photos shrink away, a moment apart (DeleteVanish), then the bin fills again
    set.classList.add('is-vanish');
    fan.classList.add('is-gone');
    setTimeout(() => { rest(true); settle(); }, 2000);
  }
  ask.addEventListener('click', (e) => { const b = e.target.closest('[data-ask]'); if (b) closeAsk(b.dataset.ask === 'yes'); });
  ask.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeAsk(false); }
    if (e.key === 'Tab') { // two buttons: Tab moves between them and stays in the prompt
      const bs = [...ask.querySelectorAll('[data-ask]')];
      e.preventDefault();
      bs[(bs.indexOf(document.activeElement) + 1) % bs.length].focus();
    }
  });

  function idle() {
    clearTimeout(timer); cancelAnimationFrame(raf);
    phase = 'idle';
    btn.classList.remove('is-fired');
    paint(performance.now());
  }
  // the bin as it starts: three photos, none kept, nothing held
  function rest(grow) {
    idle();
    fan.classList.remove('is-gone', 'is-asking');
    ask.classList.remove('is-on'); ask.hidden = true;
    const wasOut = grow || kept() || set.classList.contains('is-vanish');
    set.classList.remove('is-vanish');
    mid.className = 'bfan__mid';
    cnt.textContent = '3'; mb.textContent = '21.4';
    setLabel(false);
    if (wasOut) { set.classList.add('is-back'); void set.offsetWidth; set.classList.remove('is-back'); }
  }
  // the visitor took the button: the story leaves card 2 to them until it has been still for 4 s
  function takeOver() {
    api.manual = true;
    clearTimeout(idleTimer);
    if (auto) { const done = auto; auto = null; done(); }
    if (mid.classList.contains('is-lift') && !kept()) mid.className = 'bfan__mid';
    // the count above says what the button will delete
    cnt.textContent = kept() ? '2' : '3'; mb.textContent = kept() ? '14.2' : '21.4';
    setLabel(false);
  }
  function settle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => { if (phase === 'idle' && ask.hidden) api.manual = false; }, 4000);
  }

  btn.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || phase === 'fired' || pointerId !== null) return;
    pointerId = e.pointerId; x0 = e.clientX; y0 = e.clientY; slid = false;
    try { btn.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer tracks */ }
    takeOver(); begin();
  });
  btn.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pointerId || slid || phase !== 'holding') return;
    // slid well off the button: that is not holding it any more
    if (Math.hypot(e.clientX - x0, e.clientY - y0) > SLIDE) { slid = true; letGo(false); }
  });
  const up = (e) => {
    if (e.pointerId !== pointerId) return;
    pointerId = null;
    if (!slid) letGo(performance.now() - pressedAt < TAP);
  };
  btn.addEventListener('pointerup', up);
  btn.addEventListener('pointercancel', up);
  btn.addEventListener('lostpointercapture', up);
  btn.addEventListener('contextmenu', (e) => e.preventDefault());
  // the keyboard holds Space or Enter the same way
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  btn.addEventListener('keydown', (e) => {
    if (!isKey(e)) return;
    e.preventDefault();
    if (e.repeat || keyHeld || phase === 'fired') return;
    keyHeld = true; takeOver(); begin();
  });
  btn.addEventListener('keyup', (e) => {
    if (!isKey(e) || !keyHeld) return;
    e.preventDefault();
    keyHeld = false;
    if (focusLater) { const f = focusLater; focusLater = null; f(); return; }
    letGo(performance.now() - pressedAt < TAP);
  });
  btn.addEventListener('blur', () => { focusLater = null; if (keyHeld) { keyHeld = false; letGo(false); } });
  // a screen reader's activation has no press to hold: it deletes at once, as VoiceOver does in the app
  btn.addEventListener('click', (e) => {
    if (e.detail !== 0 || keyHeld || pointerId !== null || phase !== 'idle') return;
    takeOver(); fire();
  });

  // the story's own press: the same fill and trembling, resolved when it reads "Deleting"
  api.press = () => new Promise((r) => { if (api.manual) { r(); return; } auto = r; begin(); });
  api.rest = () => { if (!api.manual) rest(false); };
  api.idle = () => { if (!api.manual) idle(); };
  api.label = () => setLabel(true);
  return api;
}
const hold = section && makeHold(section.querySelector('[data-bstep="bin"]'));

if (section && !reduce.matches && !html.classList.contains('is-shot')) {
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
  const src = (n) => `${base}img/photo-${n}-480.webp`;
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

  /* 2: the bin, then Hold to delete; each pause gives way at once when the visitor takes the button */
  const fan = section.querySelector('[data-bstep="bin"]');
  const mid = fan.querySelector('.bfan__mid');
  const cnt = fan.querySelector('[data-count]');
  const mb = fan.querySelector('[data-mb]');
  const go = async (ms) => { await wait(ms); return !hold || !hold.manual; };
  async function bin() {
    if (!hold || hold.manual) { await wait(300); return; }
    hold.rest();
    if (!await go(500)) return;
    mid.classList.add('is-lift');
    if (!await go(800)) return;
    mid.classList.add('is-kept');
    if (!await go(260)) return;
    cnt.textContent = '2'; mb.textContent = '14.2';
    hold.label();
    if (!await go(650)) return;
    await hold.press();
    if (!await go(900)) return;
    hold.idle();
    await wait(300);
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
  function show() { for (const b of buttons) { b.innerHTML = paused ? PLAY : PAUSE; b.setAttribute('aria-label', paused ? t('Play the bin animations') : t('Pause the bin animations')); } }
  show();
}
