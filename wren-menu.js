'use strict';
/* Wren site menu: focus management and destination previews. Loaded after wren.js. */
(() => {
const $ = selector => document.querySelector(selector);
const menu = $('#menu');
const toggle = $('#menu-toggle');
if (!menu || !toggle) return;
let menuOpener = toggle;
toggle.addEventListener('click', () => {
  menuOpener = toggle;
  const close = $('#menu-close');
  if (close) close.focus();
});
// Keep Tab and Shift+Tab inside the open menu (the browser would otherwise move focus to its own toolbar).
menu.addEventListener('keydown', event => {
  if (event.key !== 'Tab') return;
  const focusable = [...menu.querySelectorAll('a[href], button:not([disabled])')]
    .filter(el => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
  if (!focusable.length) return;
  const first = focusable[0], last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
menu.addEventListener('close', () => {
  const target = menuOpener && menuOpener.isConnected ? menuOpener : toggle;
  if (!document.querySelector('dialog[open]')) target.focus({preventScroll:true});
});
// Menu preview: hovering or focusing a destination crossfades its image and copy.
// The preview selection (.is-previewed) is separate from aria-current, which marks the real current page.
{
  const previewLinks = [...menu.querySelectorAll('.menu-primary a[data-preview], .menu-secondary a[data-preview]')];
  const shots = [...menu.querySelectorAll('.menu-shot')];
  const copies = [...menu.querySelectorAll('.menu-copy')];
  const count = menu.querySelector('.menu-count');
  const fallback = 'vehicle';
  const initial = (menu.querySelector('.menu-primary a[aria-current=page]') || {}).dataset?.preview || fallback;
  const show = key => {
    if (!shots.some(shot => shot.dataset.preview === key)) key = fallback;
    shots.forEach(shot => shot.classList.toggle('is-active', shot.dataset.preview === key));
    copies.forEach(copy => {
      const on = copy.dataset.preview === key;
      copy.classList.toggle('is-active', on);
      if (on && count) count.textContent = copy.dataset.index;
    });
    previewLinks.forEach(link => link.classList.toggle('is-previewed', link.dataset.preview === key));
  };
  previewLinks.forEach(link => {
    link.addEventListener('pointerenter', () => show(link.dataset.preview));
    link.addEventListener('focus', () => show(link.dataset.preview));
  });
  toggle.addEventListener('click', () => show(initial));
  // Warm the preview images before the menu is first opened.
  const warm = () => shots.forEach(shot => { const img = shot.querySelector('img'); if (img) img.loading = 'eager'; });
  toggle.addEventListener('pointerenter', warm, {once:true});
  toggle.addEventListener('focus', warm, {once:true});
}
})();
