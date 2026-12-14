'use strict';
/* Wren homepage upgrade: content configuration, jump navigation and the illustrative savings calculator.
   Depends on wren-savings.js (pure arithmetic). No network requests, storage or analytics. */

/* ---------- Content configuration ----------
   Every unconfirmed value is null and renders as the literal [TBD] already in the HTML.
   Replace null only with values the engineering team has confirmed. Never copy calculator
   example values (6 kWh, 100 km) into this object. */
window.WREN_CONTENT = Object.freeze({
  engineering: Object.freeze({
    socket: null,              // e.g. '15A 3-pin (confirmed)'; HTML shows the '15A 3-pin' target until then
    charge0to80Hours: null,    // number of hours, from test results only
    charge0to100Hours: null,   // number of hours, from test results only
    batteryKWh: null,          // { usable: n, gross: n }
    batteryWarranty: null,     // { years: n, km: n }
    batteryArchitecture: null, // 'fixed' | 'swappable' | 'modular'
    seatingLayout: null,       // e.g. '1+2'
    storageLitres: null,       // usable litres
    weatherSealing: null,      // short confirmed statement including tested scope
    ventilation: null,
    cabinAC: null,
    demister: null
  }),
  // Allowed: 'completed' | 'in-progress' | 'upcoming'. null shows "Status to confirm".
  milestones: Object.freeze({ prototype: null, homologation: null, pilot: null, deliveries: null }),
  roadmapLastUpdated: null // explicit editorial date string, e.g. '2027-01-15'; null hides "Last updated"
});

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- Render confirmed configuration values ---------- */
  function renderConfig() {
    const e = window.WREN_CONTENT.engineering;
    const fmt = {
      charge0to80Hours: v => `${v} hours`,
      charge0to100Hours: v => `${v} hours`,
      batteryKWh: v => `${v.usable} kWh usable${v.gross ? ` (${v.gross} kWh gross)` : ''}`,
      batteryWarranty: v => `${v.years} years / ${new Intl.NumberFormat('en-IN').format(v.km)} km`,
      storageLitres: v => `${v} litres`
    };
    $$('[data-wu-config]').forEach(node => {
      const value = e[node.dataset.wuConfig];
      if (value === null || value === undefined) return;
      node.textContent = fmt[node.dataset.wuConfig] ? fmt[node.dataset.wuConfig](value) : String(value);
    });
    const labels = {completed: 'Completed', 'in-progress': 'In Progress', upcoming: 'Upcoming'};
    $$('[data-wu-milestone]').forEach(item => {
      const status = window.WREN_CONTENT.milestones[item.dataset.wuMilestone];
      if (!labels[status]) return;
      const badge = $('.wu-status', item);
      badge.dataset.status = status;
      $('.wu-status-text', badge).textContent = labels[status];
    });
    const updated = window.WREN_CONTENT.roadmapLastUpdated;
    if (updated) {
      const node = $('#wu-roadmap-updated');
      node.textContent = 'Last updated ' + updated;
      node.hidden = false;
    }
  }

  /* ---------- Jump navigation ---------- */
  function jumpNav() {
    const nav = $('#wu-jump');
    if (!nav) return;
    const header = $('.nav');
    const root = document.documentElement;
    const measure = () => {
      const headerBottom = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
      root.style.setProperty('--wu-header-h', Math.round(headerBottom + 8) + 'px');
      root.style.setProperty('--wu-jump-h', Math.round(nav.offsetHeight) + 'px');
    };
    measure();
    addEventListener('resize', measure, {passive: true});
    if ('ResizeObserver' in window && header) new ResizeObserver(measure).observe(header);
    // Existing scroll-pinned animations measured before these sections existed: refresh once.
    if (window.ScrollTrigger && typeof window.ScrollTrigger.refresh === 'function') {
      requestAnimationFrame(() => window.ScrollTrigger.refresh());
    }

    const links = $$('a', nav);
    const targets = links.map(a => document.getElementById(a.hash.slice(1))).filter(Boolean);
    const setCurrent = id => links.forEach(a => {
      if (a.hash === '#' + id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
    if ('IntersectionObserver' in window) {
      const visible = new Map();
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => visible.set(entry.target.id, entry.isIntersecting ? entry.intersectionRect.height : 0));
        let best = null, bestH = 0;
        targets.forEach(t => { const h = visible.get(t.id) || 0; if (h > bestH) { best = t.id; bestH = h; } });
        setCurrent(best); // null clears it when none of the listed sections is on screen
      }, {rootMargin: '-30% 0px -45% 0px', threshold: [0, .1, .25, .5, .75, 1]});
      targets.forEach(t => io.observe(t));

      // Hide (without changing page geometry) at the finale/footer; restore when scrolling back.
      const endZone = [$('#interest'), $('footer.wren-footer')].filter(Boolean);
      const ends = new Set();
      const endIo = new IntersectionObserver(entries => {
        entries.forEach(entry => entry.isIntersecting ? ends.add(entry.target) : ends.delete(entry.target));
        nav.classList.toggle('wu-jump-hidden', ends.size > 0);
      });
      endZone.forEach(el => endIo.observe(el));
      // Before #intro it is not stuck yet, so nothing to hide.
    }
    // Keep the current link visible inside the horizontally scrollable bar (no vertical scroll jump).
    links.forEach(a => a.addEventListener('focus', () => {
      const bar = $('ul', nav);
      const r = a.getBoundingClientRect(), b = bar.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) bar.scrollLeft += r.left - b.left - 16;
    }));
  }

  /* ---------- Savings calculator ---------- */
  function calculator() {
    const box = $('#wu-calc');
    if (!box || typeof window.calculateWrenSavings !== 'function') return;
    box.hidden = false;
    const D = window.WREN_SAVINGS_DEFAULTS;
    const money = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0, minimumFractionDigits: 0});
    const perKm = new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2});
    const int = new Intl.NumberFormat('en-IN', {maximumFractionDigits: 0});
    const one = new Intl.NumberFormat('en-IN', {minimumFractionDigits: 1, maximumFractionDigits: 1});
    const two = new Intl.NumberFormat('en-IN', {minimumFractionDigits: 2, maximumFractionDigits: 2});

    const f = {
      range: $('#wu-daily-range'), daily: $('#wu-daily'), petrol: $('#wu-petrol'), tariff: $('#wu-tariff'),
      kmpl: $('#wu-kmpl'), battery: $('#wu-battery'), rangeKm: $('#wu-range'), eff: $('#wu-eff')
    };
    const mileage = {scooter: String(D.mileageKmpl.scooter), hatchback: String(D.mileageKmpl.hatchback)}; // raw text per baseline
    let baseline = D.baseline;
    const names = {scooter: 'Petrol scooter', hatchback: 'Entry petrol hatchback'};

    const setError = (input, message) => {
      const box = document.getElementById(input.id + '-error');
      box.textContent = message;
      input.setAttribute('aria-invalid', message ? 'true' : 'false');
      return !message;
    };
    // Read a number field with valueAsNumber; blank or invalid never becomes zero.
    function read(input, {min, max, exclusiveMin = false, integer = false, label}) {
      const v = input.valueAsNumber;
      if (input.value.trim() === '' || input.validity.badInput) { setError(input, `Enter ${label}.`); return NaN; }
      if (!Number.isFinite(v)) { setError(input, `Enter ${label} as a number.`); return NaN; }
      if (exclusiveMin ? v <= min : v < min) { setError(input, exclusiveMin ? `Enter a value above ${min}.` : `Enter ${min} or more.`); return NaN; }
      if (max !== undefined && v > max) { setError(input, `Enter ${max} or less.`); return NaN; }
      if (integer && !Number.isInteger(v)) { setError(input, 'Use whole kilometres.'); return NaN; }
      setError(input, '');
      return v;
    }
    const radio = name => { const r = $(`input[name="${name}"]:checked`); return r ? r.value : null; };

    function gather() {
      const dailyKm = read(f.daily, {min: 10, max: 80, integer: true, label: 'a daily distance between 10 and 80 km'});
      const petrolPerLitre = read(f.petrol, {min: 0, label: 'a petrol price'});
      const electricityPerKWh = read(f.tariff, {min: 0, label: 'an electricity tariff'});
      const kmpl = read(f.kmpl, {min: 0, exclusiveMin: true, label: 'a mileage above 0'});
      const usableBatteryKWh = read(f.battery, {min: 0, exclusiveMin: true, label: 'a usable battery above 0'});
      const targetRangeKm = read(f.rangeKm, {min: 0, exclusiveMin: true, label: 'a range above 0'});
      const effPct = read(f.eff, {min: 0, max: 100, exclusiveMin: true, label: 'a charging efficiency above 0 and up to 100'});
      const daysPerMonth = Number(radio('wu-days'));
      const base = radio('wu-baseline');
      const values = [dailyKm, petrolPerLitre, electricityPerKWh, kmpl, usableBatteryKWh, targetRangeKm, effPct];
      if (values.some(v => !Number.isFinite(v))) return null;
      return {dailyKm, daysPerMonth, baseline: base, petrolPerLitre, electricityPerKWh, kmpl,
        usableBatteryKWh, targetRangeKm, chargingEfficiency: effPct / 100};
    }

    const out = id => document.getElementById(id);
    const dash = '—';
    const setText = (id, text) => { out(id).textContent = text; };
    const labelFor = (kind, saving, extra, equal) => kind === 'saving' ? saving : kind === 'extra' ? extra : equal;
    let lastAnnouncement = '';
    let announceTimer = 0;

    function announce(text, immediate) {
      clearTimeout(announceTimer);
      const fire = () => { if (text !== lastAnnouncement) { out('wu-live').textContent = text; lastAnnouncement = text; } };
      if (immediate) fire(); else announceTimer = setTimeout(fire, 350);
    }

    function renderCompare(params) {
      // Same model and inputs as the calculator; each baseline uses its own mileage.
      const cells = {wren: $('[data-wu-energy="wren"]'), scooter: $('[data-wu-energy="scooter"]'), hatchback: $('[data-wu-energy="hatchback"]')};
      if (!cells.wren) return;
      if (!params) { Object.values(cells).forEach(c => { c.textContent = dash; }); return; }
      try {
        const scoot = window.calculateWrenSavings({...params, baseline: 'scooter', kmpl: Number(mileage.scooter)});
        const hatch = window.calculateWrenSavings({...params, baseline: 'hatchback', kmpl: Number(mileage.hatchback)});
        const price = int.format(params.petrolPerLitre);
        cells.wren.textContent = `Approximately ${perKm.format(scoot.wrenPerKm)}/km in the example calculator`;
        cells.scooter.textContent = `Approximately ${perKm.format(scoot.petrolPerKm)}/km at ${two.format(Number(mileage.scooter)).replace(/\.00$/, '')}km/L and ₹${price}/L`;
        cells.hatchback.textContent = `Approximately ${perKm.format(hatch.petrolPerKm)}/km at ${two.format(Number(mileage.hatchback)).replace(/\.00$/, '')}km/L and ₹${price}/L`;
      } catch {
        Object.values(cells).forEach(c => { c.textContent = dash; });
      }
    }

    function clearResults(message) {
      ['wu-monthly', 'wu-3y', 'wu-wren-km', 'wu-petrol-km', 'wu-elec-month', 'wu-petrol-month', 'wu-km-month', 'wu-km-year', 'wu-litres', 'wu-co2', 'wu-net']
        .forEach(id => setText(id, dash));
      out('wu-bar-wren').style.width = '0%';
      out('wu-bar-petrol').style.width = '0%';
      setText('wu-calc-error', message);
      box.dataset.state = 'invalid';
    }

    function render(committed) {
      // Mirror the mileage field into the active baseline's store before reading.
      mileage[baseline] = f.kmpl.value;
      const params = gather();
      if (!params) {
        clearResults('Some entries need attention. Results will appear when every value is valid.');
        renderCompare(null);
        announce('Results unavailable until the highlighted entries are fixed.', committed);
        return;
      }
      let r;
      try { r = window.calculateWrenSavings(params); }
      catch (error) {
        clearResults(error.message + ' Check the assumptions.');
        renderCompare(null);
        announce('Results unavailable. ' + error.message, committed);
        return;
      }
      setText('wu-calc-error', '');
      const mKind = window.differenceKind(r.monthlySavings);
      const yKind = window.differenceKind(r.threeYearSavings);
      setText('wu-monthly-label', labelFor(mKind, 'Estimated monthly energy-cost savings', 'Estimated additional energy cost per month', 'No energy-cost difference per month'));
      setText('wu-3y-label', labelFor(yKind, 'Estimated energy-cost savings over 3 years', 'Estimated additional energy cost over 3 years', 'No energy-cost difference over 3 years'));
      setText('wu-monthly', mKind === 'equal' ? money.format(0) : money.format(Math.abs(r.monthlySavings)));
      setText('wu-3y', yKind === 'equal' ? money.format(0) : money.format(Math.abs(r.threeYearSavings)));
      box.dataset.state = mKind;
      setText('wu-wren-km', perKm.format(r.wrenPerKm) + '/km');
      setText('wu-petrol-km', perKm.format(r.petrolPerKm) + '/km');
      const maxKm = Math.max(r.wrenPerKm, r.petrolPerKm);
      out('wu-bar-wren').style.width = maxKm > 0 ? (r.wrenPerKm / maxKm * 100) + '%' : '0%';
      out('wu-bar-petrol').style.width = maxKm > 0 ? (r.petrolPerKm / maxKm * 100) + '%' : '0%';
      setText('wu-elec-month', money.format(r.monthlyWrenCost));
      setText('wu-petrol-month', money.format(r.monthlyPetrolCost));
      setText('wu-km-month', int.format(r.monthlyKm) + ' km');
      setText('wu-km-year', int.format(r.annualKm) + ' km');
      setText('wu-litres', one.format(r.annualPetrolLitresAvoided) + ' L/year');
      setText('wu-co2', int.format(r.annualTailpipeCO2KgAvoided) + ' kg/year');
      out('wu-net-row').hidden = r.annualOperationalCO2DifferenceKg === null;
      if (r.annualOperationalCO2DifferenceKg !== null) {
        const nKind = window.differenceKind(r.annualOperationalCO2DifferenceKg);
        setText('wu-net', nKind === 'equal' ? 'No difference' : int.format(Math.abs(r.annualOperationalCO2DifferenceKg)) + (nKind === 'saving' ? ' kg/year lower' : ' kg/year higher'));
      }
      renderCompare(params);
      const lead = mKind === 'saving' ? `Estimated savings ${money.format(Math.abs(r.monthlySavings))} a month`
        : mKind === 'extra' ? `Estimated additional energy cost ${money.format(Math.abs(r.monthlySavings))} a month`
          : 'No energy-cost difference';
      announce(`${lead}, ${money.format(Math.abs(r.threeYearSavings))} over 3 years, versus ${names[params.baseline].toLowerCase()}.`, committed);
    }

    // Coalesce rapid input into one render per frame.
    let frame = 0, pendingCommit = false;
    const schedule = committed => {
      pendingCommit = pendingCommit || committed;
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; const c = pendingCommit; pendingCommit = false; render(c); });
    };

    // Slider and number field stay in sync; the number field never silently clamps.
    f.range.addEventListener('input', () => {
      f.daily.value = f.range.value;
      f.range.setAttribute('aria-valuetext', f.range.value + ' km per day');
      schedule(false);
    });
    f.range.addEventListener('change', () => schedule(true));
    f.daily.addEventListener('input', () => {
      const v = f.daily.valueAsNumber;
      if (Number.isInteger(v) && v >= 10 && v <= 80) {
        f.range.value = String(v);
        f.range.setAttribute('aria-valuetext', v + ' km per day');
      }
      schedule(false);
    });
    [f.petrol, f.tariff, f.kmpl, f.battery, f.rangeKm, f.eff].forEach(input => input.addEventListener('input', () => schedule(false)));
    [f.daily, f.petrol, f.tariff, f.kmpl, f.battery, f.rangeKm, f.eff].forEach(input => input.addEventListener('change', () => schedule(true)));
    $$('input[name="wu-days"]').forEach(r => r.addEventListener('change', () => schedule(true)));
    $$('input[name="wu-baseline"]').forEach(r => r.addEventListener('change', () => {
      mileage[baseline] = f.kmpl.value;            // keep what was typed for the previous baseline
      baseline = r.value;
      f.kmpl.value = mileage[baseline];
      $('#wu-kmpl-name').textContent = names[baseline];
      $('#wu-petrol-name').textContent = names[baseline] + ' example';
      schedule(true);
    }));
    $('#wu-reset').addEventListener('click', () => {
      f.petrol.value = String(D.petrolPerLitre);
      f.tariff.value = String(D.electricityPerKWh);
      mileage.scooter = String(D.mileageKmpl.scooter);
      mileage.hatchback = String(D.mileageKmpl.hatchback);
      f.kmpl.value = mileage[baseline];
      f.battery.value = String(D.usableBatteryKWh);
      f.rangeKm.value = String(D.targetRangeKm);
      f.eff.value = String(D.chargingEfficiency * 100);
      render(true); // focus stays on the Reset button
    });
    $('#wu-calc-form').addEventListener('submit', e => e.preventDefault());
    render(false);
    reduceMotion.addEventListener('change', () => box.classList.toggle('wu-no-motion', reduceMotion.matches));
    box.classList.toggle('wu-no-motion', reduceMotion.matches);
  }

  renderConfig();
  jumpNav();
  calculator();
})();
