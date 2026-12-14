'use strict';
/* Wren spatial showroom (vehicle.html#explore).
   Adds only: per-frame hotspot anchors, hotspot selection/close/focus behaviour, and restrained
   decorative depth. The turntable, tabs, thumbnails, finishes and lightbox stay in wren.js. */
(() => {
  const explore = document.getElementById('explore');
  const gallery = document.getElementById('gallery');
  const image = document.getElementById('gallery-image');
  const card = document.getElementById('feature-card');
  if (!explore || !gallery || !image || !card) return;

  /* Illustrative anchor points (percent of the frame) for each supplied turntable view.
     Component positions are not confirmed engineering locations. A frame without an entry,
     or a component missing from an entry, hides that marker. */
  const ANCHORS = {
    'frame-001.jpg': {battery: [63, 64], motor: [44, 57], suspension: [48, 76]},
    'frame-002.jpg': {battery: [61, 66], motor: [38, 58], suspension: [41, 75]},
    'frame-003.jpg': {battery: [57, 67], motor: [32, 58], suspension: [36, 76]},
    'frame-004.jpg': {battery: [56, 66], motor: [31, 60], suspension: [35, 74]},
    'frame-005.jpg': {battery: [57, 66], motor: [31, 60], suspension: [36, 74]},
    'frame-006.jpg': {battery: [54, 67], motor: [27, 61], suspension: [30, 74]},
    'frame-007.jpg': {battery: [54, 67], motor: [28, 61], suspension: [30, 75]},
    'frame-008.jpg': {battery: [53, 67], motor: [26, 61], suspension: [28, 75]},
    'frame-009.jpg': {battery: [51, 68], motor: [25, 62], suspension: [26, 77]}
  };
  const hotspots = [...gallery.querySelectorAll('[data-hotspot]')];
  const link = document.getElementById('feature-link');
  const LINKS = {suspension: {href: 'technology.html#shock', text: 'Explore regenerative suspension'}};
  let active = null;

  function placeHotspots() {
    const file = (image.getAttribute('src') || '').split('/').pop();
    const map = ANCHORS[file] || null;
    hotspots.forEach(button => {
      const point = map && map[button.dataset.hotspot];
      if (!point) {
        button.hidden = true;
        if (button === active) closeCard(false);
        return;
      }
      button.hidden = false;
      button.style.setProperty('--hx', point[0] + '%');
      button.style.setProperty('--hy', point[1] + '%');
    });
  }
  new MutationObserver(placeHotspots).observe(image, {attributes: true, attributeFilter: ['src']});
  placeHotspots();

  function closeCard(returnFocus) {
    card.hidden = true;
    const last = active;
    hotspots.forEach(b => { b.setAttribute('aria-expanded', 'false'); b.classList.remove('is-active'); });
    active = null;
    if (returnFocus && last && !last.hidden) last.focus({preventScroll: true});
  }

  // wren.js fills and opens the card; here we mark the selected marker and add the contextual link.
  hotspots.forEach(button => button.addEventListener('click', () => {
    active = button;
    hotspots.forEach(b => {
      const on = b === button;
      b.setAttribute('aria-expanded', String(on));
      b.classList.toggle('is-active', on);
    });
    const target = LINKS[button.dataset.hotspot];
    if (link) {
      link.hidden = !target;
      if (target) { link.href = target.href; link.firstChild.textContent = target.text + ' '; }
    }
  }));
  // wren.js hides the card on close; return focus to the marker that opened it.
  document.getElementById('feature-close').addEventListener('click', () => closeCard(true));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || card.hidden) return;
    if (document.querySelector('dialog[open]')) return; // the lightbox/menu handle their own Escape
    event.preventDefault();
    closeCard(true);
  });

  /* Restrained depth: fine pointers only, never with reduced motion or touch. */
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stage = explore.querySelector('.spatial-stage');
  if (!stage) return;
  let frame = 0;
  const reset = () => {
    cancelAnimationFrame(frame);
    stage.style.setProperty('--sp-x', '0');
    stage.style.setProperty('--sp-y', '0');
  };
  stage.addEventListener('pointermove', event => {
    if (!finePointer.matches || reduced.matches || event.pointerType !== 'mouse') return;
    if (event.buttons) return; // dragging the turntable: keep everything still
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const r = stage.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((event.clientX - r.left) / r.width - .5) * 2));
      const y = Math.max(-1, Math.min(1, ((event.clientY - r.top) / r.height - .5) * 2));
      stage.style.setProperty('--sp-x', x.toFixed(3));
      stage.style.setProperty('--sp-y', y.toFixed(3));
    });
  });
  stage.addEventListener('pointerleave', reset);
  stage.addEventListener('pointerdown', reset);
  reduced.addEventListener('change', reset);
})();
