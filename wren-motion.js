'use strict';
/* Wren motion layer. Vanilla JS, no dependencies. Respects prefers-reduced-motion. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const small = matchMedia('(max-width: 760px)').matches;
  const saveData = navigator.connection && navigator.connection.saveData;
  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const page = document.body.dataset.page || '';

  let scrollY = window.scrollY, scrollVel = 0, lastY = scrollY;
  const pointer = {x: innerWidth * .7, y: innerHeight * .35, tx: innerWidth * .7, ty: innerHeight * .35};
  addEventListener('pointermove', e => { pointer.tx = e.clientX; pointer.ty = e.clientY; }, {passive: true});

  /* ---------- Living background ---------- */
  function ambient() {
    const aurora = document.createElement('canvas');
    const lights = document.createElement('canvas');
    aurora.id = 'ambient-aurora'; lights.id = 'ambient-lights';
    aurora.className = lights.className = 'ambient';
    aurora.setAttribute('aria-hidden', 'true'); lights.setAttribute('aria-hidden', 'true');
    document.body.prepend(lights); document.body.prepend(aurora);
    const a = aurora.getContext('2d'), l = lights.getContext('2d');
    const AURORA_SCALE = .22;
    let W = 0, H = 0, dpr = 1;
    const resize = () => {
      W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
      aurora.width = Math.ceil(W * AURORA_SCALE); aurora.height = Math.ceil(H * AURORA_SCALE);
      lights.width = Math.ceil(W * dpr); lights.height = Math.ceil(H * dpr);
    };
    resize(); addEventListener('resize', resize, {passive: true});

    const blobs = [
      {c: '47,127,134', a: .55, r: .62, sx: .00011, sy: .00017, px: .78, py: .18, ph: 0},
      {c: '157,245,202', a: .20, r: .42, sx: .00019, sy: .00013, px: .25, py: .62, ph: 2},
      {c: '29,78,107', a: .60, r: .70, sx: .00009, sy: .00012, px: .30, py: .15, ph: 4},
      {c: '107,185,215', a: .22, r: .40, sx: .00016, sy: .00021, px: .70, py: .80, ph: 1},
      {c: '58,63,122', a: .32, r: .55, sx: .00013, sy: .00008, px: .10, py: .95, ph: 3}
    ];
    const count = small ? 22 : 46;
    const streaks = Array.from({length: count}, () => spawn(true));
    function spawn(initial) {
      const cool = Math.random();
      return {
        x: initial ? Math.random() * innerWidth : -80 - Math.random() * 300,
        y: Math.random() * innerHeight,
        v: .25 + Math.random() * .9,
        len: 20 + Math.random() * 90,
        w: Math.random() < .2 ? 1.6 : .8,
        o: .08 + Math.random() * .35,
        c: cool < .55 ? '157,245,202' : cool < .85 ? '107,185,215' : '237,243,245',
        tw: Math.random() * 6
      };
    }

    let running = true, last = performance.now();
    function frame(now) {
      const dt = Math.min(48, now - last); last = now;
      pointer.x += (pointer.tx - pointer.x) * .05; pointer.y += (pointer.ty - pointer.y) * .05;
      const sy = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      // Aurora: large drifting light fields, nudged by the pointer and by scroll depth.
      const aw = aurora.width, ah = aurora.height;
      a.globalCompositeOperation = 'source-over';
      a.fillStyle = '#0B1118'; a.fillRect(0, 0, aw, ah);
      a.globalCompositeOperation = 'lighter';
      blobs.forEach((b, i) => {
        const t = now;
        const x = (b.px + Math.sin(t * b.sx + b.ph) * .18 + (pointer.x / W - .5) * .06 * (i % 2 ? 1 : -1)) * aw;
        const y = (b.py + Math.cos(t * b.sy + b.ph) * .16 - sy * .35 * (i % 3 - 1) + (pointer.y / H - .5) * .05) * ah;
        const r = b.r * Math.max(aw, ah) * (1 + Math.sin(t * .0003 + b.ph) * .12);
        const g = a.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, `rgba(${b.c},${b.a * .55})`);
        g.addColorStop(.5, `rgba(${b.c},${b.a * .18})`);
        g.addColorStop(1, `rgba(${b.c},0)`);
        a.fillStyle = g; a.fillRect(0, 0, aw, ah);
      });
      // Pointer glow
      if (finePointer) {
        const px = pointer.x * AURORA_SCALE, py = pointer.y * AURORA_SCALE, pr = 90;
        const g = a.createRadialGradient(px, py, 0, px, py, pr);
        g.addColorStop(0, 'rgba(157,245,202,.10)'); g.addColorStop(1, 'rgba(157,245,202,0)');
        a.fillStyle = g; a.fillRect(0, 0, aw, ah);
      }
      // Light streaks: city lights passing, faster while the page is scrolled.
      l.setTransform(dpr, 0, 0, dpr, 0, 0);
      l.clearRect(0, 0, W, H);
      l.globalCompositeOperation = 'lighter';
      const boost = 1 + Math.min(14, Math.abs(scrollVel) * .6);
      scrollVel *= .9;
      for (const s of streaks) {
        s.x += s.v * boost * dt * .12;
        s.y -= s.v * boost * dt * .012 + (scrollVel * .02);
        if (s.x - s.len * boost > W + 40 || s.y < -40 || s.y > H + 40) Object.assign(s, spawn(false));
        const len = s.len * (1 + (boost - 1) * .6);
        const dx = pointer.x - s.x, dy = pointer.y - s.y;
        const near = finePointer ? clamp(1 - Math.hypot(dx, dy) / 220, 0, 1) : 0;
        const op = s.o * (.65 + Math.sin(now * .002 + s.tw) * .35) + near * .5;
        const g = l.createLinearGradient(s.x - len, s.y + len * .1, s.x, s.y);
        g.addColorStop(0, `rgba(${s.c},0)`); g.addColorStop(1, `rgba(${s.c},${op})`);
        l.strokeStyle = g; l.lineWidth = s.w + near;
        l.beginPath(); l.moveTo(s.x - len, s.y + len * .1); l.lineTo(s.x, s.y); l.stroke();
        l.fillStyle = `rgba(${s.c},${Math.min(.9, op * 1.6)})`;
        l.beginPath(); l.arc(s.x, s.y, s.w * .9 + near, 0, 6.283); l.fill();
      }
      if (running && !reduce) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    document.addEventListener('visibilitychange', () => {
      const was = running; running = !document.hidden;
      if (running && !was && !reduce) { last = performance.now(); requestAnimationFrame(frame); }
    });
  }

  /* ---------- Scroll bookkeeping ---------- */
  const scrollHooks = [];
  const bar = document.createElement('div');
  bar.className = 'scroll-progress'; bar.setAttribute('aria-hidden', 'true'); bar.innerHTML = '<i></i>';
  document.body.append(bar);
  function onScroll() {
    scrollY = window.scrollY;
    scrollVel += (scrollY - lastY) * .15; lastY = scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    bar.style.setProperty('--progress', (scrollY / max).toFixed(4));
    scrollHooks.forEach(fn => fn());
  }
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => { ticking = false; onScroll(); });
  }, {passive: true});
  addEventListener('resize', onScroll, {passive: true});
  const progressOf = el => {
    const r = el.getBoundingClientRect();
    return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  };

  /* ---------- Hero extras ---------- */
  function hero() {
    const h = q('.hero');
    if (!h) return;
    const sweep = document.createElement('div'); sweep.className = 'hero-sweep'; sweep.setAttribute('aria-hidden', 'true');
    const streaks = document.createElement('div'); streaks.className = 'hero-streaks'; streaks.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 12; i++) {
      const s = document.createElement('i');
      s.style.cssText = `--t:${(10 + Math.random() * 85).toFixed(1)}%;--w:${(8 + Math.random() * 22).toFixed(1)}%;--d:${(1.6 + Math.random() * 2.6).toFixed(2)}s;--delay:${(Math.random() * 4).toFixed(2)}s;--c:${Math.random() < .7 ? '#9DF5CA' : '#ff9a6b'}`;
      streaks.append(s);
    }
    h.querySelector('.hero-shade').after(sweep, streaks);
    if (finePointer && !reduce) {
      h.addEventListener('pointermove', e => {
        const r = h.getBoundingClientRect();
        h.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5) * -22 + 'px');
        h.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5) * -14 + 'px');
      });
      h.addEventListener('pointerleave', () => { h.style.setProperty('--px', '0px'); h.style.setProperty('--py', '0px'); });
    }
  }

  /* ---------- Heading word reveals and generic reveals ---------- */
  function splitHeading(el) {
    let i = 0;
    const walk = node => {
      [...node.childNodes].forEach(child => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach(p => {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.append(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.textContent = p; inner.style.setProperty('--i', i++);
            w.append(inner); frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          if (child.children.length || child.tagName === 'SPAN') walk(child);
          else {
            const w = document.createElement('span'); w.className = 'w';
            const inner = document.createElement('span'); inner.style.setProperty('--i', i++);
            child.replaceWith(w); inner.append(child); w.append(inner);
          }
        }
      });
    };
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    qa('.w', el).forEach(w => w.setAttribute('aria-hidden', 'true'));
    el.classList.add('split');
  }
  function reveals() {
    const heads = qa('main h2, .page-opener h1, .reserve-finale h2').filter(h => !h.closest('dialog') && !h.closest('.hero'));
    heads.forEach(splitHeading);
    const fade = qa([
      '.page-opener>div>p', '.page-opener .text-link', '.intro-grid .lead', '.section-heading>p',
      '.systems-grid>div>*', '.shock-copy>*', '.story-layout>*', '.participate>div',
      '.faq-page details', '.contact-page>*', '.ownership-grid>*', '.parking-range>*', '.assembly-copy>*',
      '.reel-head>*', '.reserve-finale>p', '.reserve-finale>.button', '.sequence-heading>*'
    ].join(',')).filter(el => !el.classList.contains('split'));
    fade.forEach((el, n) => { el.dataset.reveal = ''; el.style.setProperty('--rd', ((n % 4) * .08) + 's'); });
    qa('.tech-scenes article img, .vehicle-film [data-scroll-film], .damper-film video, .system-visual, .sequence figure, .gallery, .assembly-stage').forEach(el => {
      el.dataset.reveal = 'clip';
    });
    const targets = [...heads, ...qa('[data-reveal]'), ...qa('.spec-band')];
    if (reduce || !('IntersectionObserver' in window)) { targets.forEach(t => t.classList.add('in')); return; }
    const io = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), {threshold: .18, rootMargin: '0px 0px -6% 0px'});
    targets.forEach(t => io.observe(t));
  }

  /* ---------- Tilt cards, pointer glow and magnetic buttons ---------- */
  function interactions() {
    if (!finePointer || reduce) return;
    qa('.telemetry-panel, .benefits article, .tech-scenes article, .range-scenario, .city-film-media, .system-visual, .opener-stage, .page-opener>img, .faq-page details, .participate>div, .reel-tile').forEach(card => {
      card.classList.add('glow-card');
      const tilt = !card.matches('.faq-page details, .reel-tile, .participate>div');
      if (tilt) card.classList.add('tilt');
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--mx', x * 100 + '%'); card.style.setProperty('--my', y * 100 + '%');
        if (tilt) card.style.transform = `perspective(900px) rotateX(${(.5 - y) * 6}deg) rotateY(${(x - .5) * 8}deg) translateY(-4px)`;
      });
      card.addEventListener('pointerleave', () => { if (tilt) card.style.transform = ''; });
    });
    qa('.book, .button, .outline-action').forEach(btn => {
      btn.addEventListener('pointermove', e => {
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--bx', (e.clientX - r.left - r.width / 2) * .18 + 'px');
        btn.style.setProperty('--by', (e.clientY - r.top - r.height / 2) * .3 + 'px');
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--bx', '0px'); btn.style.setProperty('--by', '0px'); });
    });
  }

  /* ---------- Scroll-spin studio (homepage) ---------- */
  function spin() {
    const sec = q('#spin');
    if (!sec) return;
    const imgs = qa('.spin-frames img', sec);
    const callouts = qa('.spin-callout', sec);
    const count = q('.spin-count b', sec);
    const stage = q('.spin-stage', sec);
    let shown = -1;
    const update = () => {
      const p = reduce ? 0 : progressOf(sec);
      const f = Math.round(p * (imgs.length - 1));
      if (f !== shown) {
        imgs.forEach((img, i) => img.classList.toggle('on', i === f));
        count.textContent = String(f + 1).padStart(2, '0');
        shown = f;
      }
      sec.style.setProperty('--spin', p.toFixed(4));
      stage.style.setProperty('--spin-shift', ((p - .5) * -40) + 'vw');
      callouts.forEach(c => c.classList.toggle('on', reduce || p >= Number(c.dataset.at)));
    };
    scrollHooks.push(update); update();
  }

  /* ---------- Media reel: endless, drifts faster with scroll ---------- */
  function reel() {
    const rows = qa('.reel-row');
    if (!rows.length) return;
    const vids = qa('.reel video');
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => {
        vids.forEach(v => { if (e.isIntersecting && !reduce) v.play().catch(() => {}); else v.pause(); });
        active = e.isIntersecting;
        if (active && !reduce) requestAnimationFrame(tick);
      }, {threshold: .05}).observe(q('.reel'));
    }
    let active = false, last = performance.now();
    const state = rows.map(row => ({row, track: q('.reel-track', row), x: 0, dir: row.dataset.dir === 'right' ? 1 : -1, hover: false}));
    state.forEach(s => {
      s.row.addEventListener('pointerenter', () => { s.hover = true; });
      s.row.addEventListener('pointerleave', () => { s.hover = false; });
      if (s.dir === 1) { // start shifted so right-moving rows have content on the left
        const tiles = [...s.track.children];
        const w = tiles.at(-1).getBoundingClientRect().width + 16;
        s.track.prepend(tiles.at(-1)); s.x = -w;
      }
    });
    function tick(now) {
      const dt = Math.min(48, now - last); last = now;
      const speed = .045 + Math.min(.9, Math.abs(scrollVel) * .02);
      state.forEach(s => {
        const v = (s.hover ? .012 : speed) * dt * s.dir;
        s.x += v;
        const first = s.track.firstElementChild, lastEl = s.track.lastElementChild;
        const gap = 16;
        if (s.dir < 0) {
          const w = first.getBoundingClientRect().width + gap;
          if (-s.x >= w) { s.track.append(first); s.x += w; }
        } else if (s.x >= 0) {
          const w = lastEl.getBoundingClientRect().width + gap;
          s.track.prepend(lastEl); s.x -= w;
        }
        s.track.style.transform = `translate3d(${s.x}px,0,0)`;
      });
      if (active && !reduce) requestAnimationFrame(tick);
    }
  }

  /* ---------- City film widens to full bleed as it scrolls in ---------- */
  function cityFilm() {
    const fig = q('.city-film-media');
    if (!fig || reduce) return;
    const update = () => {
      const r = fig.getBoundingClientRect();
      const p = clamp((innerHeight - r.top) / (innerHeight * .9), 0, 1);
      fig.style.setProperty('--cf', p.toFixed(3));
    };
    scrollHooks.push(update); update();
  }

  /* ---------- Page openers get a quiet background film ---------- */
  function openerFilms() {
    const opener = q('.page-opener');
    if (!opener || reduce || small || saveData) return;
    const films = {about: 'wren2', faq: 'wren1', contact: 'wren2', prebook: 'wren1', technology: 'wren1', vehicle: 'wren2'};
    const name = films[page];
    if (!name) return;
    const v = document.createElement('video');
    v.className = 'opener-film'; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('aria-hidden', 'true'); v.poster = `assets/${name}-video-poster.jpg`;
    v.innerHTML = `<source src="assets/${name}-video.mp4" type="video/mp4"><source src="assets/${name}-video.webm" type="video/webm">`;
    v.addEventListener('playing', () => v.classList.add('ready'));
    opener.prepend(v);
    new IntersectionObserver(([e]) => { if (e.isIntersecting) v.play().catch(() => {}); else v.pause(); }).observe(opener);
  }

  /* ---------- Contained films autoplay silently in view until the visitor takes over ---------- */
  function inlineFilms() {
    if (reduce || saveData) return;
    qa('.vehicle-film video, .damper-film video').forEach(v => {
      let userControlled = false;
      v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
      v.addEventListener('pointerdown', () => { userControlled = true; });
      v.addEventListener('keydown', () => { userControlled = true; });
      new IntersectionObserver(([e]) => {
        if (userControlled) return;
        if (e.isIntersecting) v.play().catch(() => {}); else v.pause();
      }, {threshold: .4}).observe(v);
    });
  }

  /* ---------- Vehicle film: scroll position selects the displayed source frame ---------- */
  function scrollFilm() {
    const section = q('.scroll-film');
    if (!section) return;
    const frame = q('[data-scroll-film]', section);
    if (!frame) return;
    const meter = q('.scroll-film-meter', section);
    const count = Number.parseInt(frame.dataset.frameCount, 10);
    const prefix = frame.dataset.framePrefix;
    if (!Number.isSafeInteger(count) || count < 2 || !prefix) return;

    const urls = Array.from({length: count}, (_, index) => `${prefix}${String(index + 1).padStart(3, '0')}.jpg`);
    const loaded = new Array(count).fill(false);
    let displayed = 0;
    let wanted = 0;
    let activated = false;
    let nextToLoad = 1;
    let activeLoads = 0;

    const render = () => {
      let candidate = wanted;
      if (!loaded[candidate]) {
        for (let distance = 1; distance < count; distance += 1) {
          const before = candidate - distance;
          const after = candidate + distance;
          if (before >= 0 && loaded[before]) { candidate = before; break; }
          if (after < count && loaded[after]) { candidate = after; break; }
        }
      }
      if (loaded[candidate] && candidate !== displayed) {
        frame.src = urls[candidate];
        displayed = candidate;
      }
    };

    const loadNext = () => {
      while (activeLoads < 6 && nextToLoad < count) {
        const index = nextToLoad++;
        const image = new Image();
        image.decoding = 'async';
        activeLoads += 1;
        image.addEventListener('load', () => {
          activeLoads -= 1;
          loaded[index] = true;
          render();
          loadNext();
        }, {once: true});
        image.addEventListener('error', () => {
          activeLoads -= 1;
          loadNext();
        }, {once: true});
        image.src = urls[index];
      }
    };

    const preload = () => {
      if (activated) return;
      activated = true;
      loadNext();
    };
    loaded[0] = true;

    const update = () => {
      const progress = reduce ? 0 : progressOf(section);
      section.style.setProperty('--scroll-film-progress', progress.toFixed(4));
      if (meter) meter.style.setProperty('--scroll-film-progress', progress.toFixed(4));
      wanted = Math.round(progress * (count - 1));
      render();
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        preload();
        observer.disconnect();
      }, {rootMargin: '1200px 0px'}).observe(section);
    } else {
      preload();
    }
    scrollHooks.push(update);
    update();
  }

  /* Studio frames in page openers sit in a showroom spotlight. */
  function openerStage() {
    qa('.page-opener img[src*="wren-turntable"]').forEach(img => {
      const stage = document.createElement('div');
      stage.className = 'opener-stage';
      img.replaceWith(stage); stage.append(img);
    });
  }

  ambient();
  openerStage();
  hero();
  reveals();
  interactions();
  spin();
  reel();
  cityFilm();
  openerFilms();
  inlineFilms();
  scrollFilm();
  onScroll();
})();
