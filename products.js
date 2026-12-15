/* Products page: suspension principle demonstration and decorative card pointer depth.
   Loaded only on products.html. Self-contained; no shared handlers are replaced. */
(() => {
  'use strict';
  const demo = document.getElementById('principle');
  if (!demo) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const $ = (sel, root = demo) => root.querySelector(sel);
  const $$ = (sel, root = demo) => [...root.querySelectorAll(sel)];

  const CAPTIONS = {
    compression: 'A road input brings the wheel closer to the vehicle body.',
    rebound: 'The wheel and body move apart as the suspension extends.',
    recovery: 'A regenerative mechanism could convert some suspension motion into electrical energy.'
  };

  // Geometry (SVG user units, see products.html)
  const WHEEL_X = 218, GROUND = 394, TRAVEL = 46, BODY_LIFT = 8;
  const PERIOD = 320, BUMP = 0.36, SPEED = 92;          // road profile repeats every PERIOD px
  const TRACE_W = 420, TRACE_HEAD = 140, TRACE_TOP = 14, TRACE_BASE = 80;

  const bump = u => {
    const f = u - Math.floor(u);
    return f < BUMP ? (1 - Math.cos(2 * Math.PI * f / BUMP)) / 2 : 0;
  };
  const travelAt = pos => bump(pos / PERIOD);           // 0 = at rest, 1 = fully compressed

  const bodies = $$('.pd-body');
  const piston = $('.pd-piston');
  const wheel = $('.pd-wheel');
  const spokes = $('.pd-spokes');
  const road = $('.pd-road');
  const ground = $('.pd-ground');
  const arrowUp = $('.pd-arrow-up');
  const arrowDown = $('.pd-arrow-down');
  const cable = document.getElementById('pd-cable');
  const pulseLayer = $('.pd-pulses');
  const store = $('.pd-store-glow');
  const traceBase = $('.pd-trace-base');
  const traceUp = $('.pd-trace-up');
  const traceDown = $('.pd-trace-down');
  const traceDot = $('.pd-trace-dot');
  const caption = document.getElementById('pd-caption');
  const modeButtons = $$('[data-demo-mode]');
  const playButton = $('.pd-play');
  const playLabel = playButton.querySelector('span');
  const cableLength = cable.getTotalLength();
  const SVGNS = 'http://www.w3.org/2000/svg';

  let mode = 'compression';
  let wantsPlay = !reduce.matches;   // the visitor's choice; reduced motion starts paused
  let visible = false;
  let raf = 0;
  let last = 0;
  let scroll = 0;
  let pending = 0;                    // fractional pulse accumulator
  let storeLevel = 0;
  const pulses = [];

  // Representative still frames used when paused before any playback.
  const STILL = {compression: PERIOD * BUMP * 0.36, rebound: PERIOD * BUMP * 0.78, recovery: PERIOD * BUMP * 0.25};
  scroll = STILL.compression - WHEEL_X;

  function velocityAt(pos) {
    return (travelAt(pos + 1) - travelAt(pos - 1)) / 2;  // per px of road
  }

  function roadPath() {
    let d = '';
    for (let x = 0; x <= 560; x += 8) {
      const y = GROUND - TRAVEL * travelAt(x + scroll);
      d += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
    }
    road.setAttribute('d', d);
    ground.setAttribute('d', d + 'L560 430L0 430Z');
  }

  function tracePaths() {
    let base = '', up = '', down = '';
    let prevX = null, prevY = null;
    for (let x = 0; x <= TRACE_W; x += 4) {
      const pos = x - TRACE_HEAD + WHEEL_X + scroll;
      const y = TRACE_BASE - (TRACE_BASE - TRACE_TOP) * travelAt(pos);
      base += (x ? 'L' : 'M') + x + ' ' + y.toFixed(1);
      if (prevX !== null) {
        const seg = 'M' + prevX + ' ' + prevY.toFixed(1) + 'L' + x + ' ' + y.toFixed(1);
        if (y < prevY - 0.05) up += seg;
        else if (y > prevY + 0.05) down += seg;
      }
      prevX = x; prevY = y;
    }
    traceBase.setAttribute('d', base);
    traceUp.setAttribute('d', up || 'M0 0');
    traceDown.setAttribute('d', down || 'M0 0');
  }

  function spawnPulse() {
    const c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('r', '7');
    pulseLayer.appendChild(c);
    pulses.push({el: c, s: 0});
  }

  function placePulse(p) {
    const pt = cable.getPointAtLength(Math.min(p.s, cableLength));
    p.el.setAttribute('cx', pt.x.toFixed(1));
    p.el.setAttribute('cy', pt.y.toFixed(1));
  }

  function clearPulses() {
    pulses.splice(0).forEach(p => p.el.remove());
    pending = 0;
  }

  function stillPulses() {
    // A static explanation for paused recovery: energy shown in transit only while the wheel is moving.
    clearPulses();
    if (mode !== 'recovery' || Math.abs(velocityAt(WHEEL_X + scroll)) < 1e-4) return;
    [0.2, 0.5, 0.8].forEach(f => { spawnPulse(); const p = pulses[pulses.length - 1]; p.s = f * cableLength; placePulse(p); });
  }

  function render(dt) {
    const pos = WHEEL_X + scroll;
    const travel = travelAt(pos);
    const v = velocityAt(pos);
    const body = -travel * BODY_LIFT;
    const wheelY = -travel * TRAVEL;
    bodies.forEach(g => g.setAttribute('transform', 'translate(0 ' + body.toFixed(2) + ')'));
    piston.setAttribute('transform', 'translate(0 ' + wheelY.toFixed(2) + ')');
    wheel.setAttribute('transform', 'translate(0 ' + wheelY.toFixed(2) + ')');
    spokes.setAttribute('transform', 'rotate(' + ((scroll / 38) * 57.2958 % 360).toFixed(1) + ' 218 352)');
    roadPath();
    tracePaths();
    traceDot.setAttribute('cy', (TRACE_BASE - (TRACE_BASE - TRACE_TOP) * travel).toFixed(1));

    const moving = Math.abs(v) > 2e-4;
    arrowUp.classList.toggle('is-on', moving && v > 0);
    arrowDown.classList.toggle('is-on', moving && v < 0);
    arrowUp.classList.toggle('is-muted', mode === 'rebound');
    arrowDown.classList.toggle('is-muted', mode === 'compression');

    if (dt > 0) {
      if (mode === 'recovery' && moving) {
        // Pulse rate follows suspension speed: no movement, no pulses.
        pending += Math.abs(v) * SPEED * dt * 3;
        while (pending >= 1) { pending -= 1; spawnPulse(); }
      }
      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.s += 170 * dt;
        if (p.s >= cableLength) { p.el.remove(); pulses.splice(i, 1); storeLevel = Math.min(1, storeLevel + 0.35); continue; }
        placePulse(p);
      }
      storeLevel = Math.max(0, storeLevel - dt * 0.9);
    }
    store.style.setProperty('--store', mode === 'recovery' ? storeLevel.toFixed(2) : '0');
  }

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    scroll += SPEED * dt;
    if (scroll > PERIOD * 1000) scroll -= PERIOD * 1000;
    render(dt);
    raf = requestAnimationFrame(frame);
  }

  function running() { return raf !== 0; }

  function sync() {
    const shouldRun = wantsPlay && visible && !document.hidden;
    if (shouldRun && !running()) { last = 0; raf = requestAnimationFrame(frame); }
    if (!shouldRun && running()) { cancelAnimationFrame(raf); raf = 0; }
    playButton.setAttribute('aria-pressed', String(wantsPlay));
    playLabel.textContent = wantsPlay ? 'Pause animation' : 'Play animation';
  }

  function setMode(next) {
    if (!CAPTIONS[next]) return;
    mode = next;
    demo.dataset.mode = next;
    modeButtons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.demoMode === next)));
    caption.textContent = CAPTIONS[next];
    if (next !== 'recovery') clearPulses();
    if (!wantsPlay) {
      scroll = STILL[next] - WHEEL_X;
      render(0);
      stillPulses();
    }
  }

  modeButtons.forEach(b => b.addEventListener('click', () => setMode(b.dataset.demoMode)));

  playButton.addEventListener('click', () => {
    wantsPlay = !wantsPlay;
    if (!wantsPlay) stillPulses();
    else clearPulses();
    sync();
  });

  // Card shortcuts: choose a phase, then bring the demonstration into view.
  document.querySelectorAll('[data-demo-select]').forEach(button => button.addEventListener('click', () => {
    setMode(button.dataset.demoSelect);
    demo.scrollIntoView({behavior: reduce.matches ? 'auto' : 'smooth', block: 'start'});
    const target = modeButtons.find(b => b.dataset.demoMode === button.dataset.demoSelect);
    if (target) target.focus({preventScroll: true});
  }));

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(e => e.isIntersecting);
      sync();
    }, {threshold: 0.15}).observe(demo);
  } else {
    visible = true;
  }
  document.addEventListener('visibilitychange', sync);
  reduce.addEventListener?.('change', () => { if (reduce.matches && wantsPlay) { wantsPlay = false; stillPulses(); sync(); } });

  render(0);
  sync();

  // Decorative pointer depth on product images: fine pointers only, never with reduced motion.
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  document.querySelectorAll('.pr-card').forEach(card => {
    const img = card.querySelector('.pr-media img');
    if (!img) return;
    card.addEventListener('pointermove', event => {
      if (!fine.matches || reduce.matches || event.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width - 0.5;
      const y = (event.clientY - r.top) / r.height - 0.5;
      img.style.setProperty('--px', (x * -10).toFixed(1) + 'px');
      img.style.setProperty('--py', (y * -6).toFixed(1) + 'px');
    });
    card.addEventListener('pointerleave', () => { img.style.removeProperty('--px'); img.style.removeProperty('--py'); });
  });
})();
