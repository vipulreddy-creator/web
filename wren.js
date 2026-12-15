'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const menu = $('#menu');
const toggle = $('#menu-toggle');
function openDialog(dialog) {
  dialog.showModal();
  document.body.classList.add('modal-open');
}
for (const dialog of all('dialog')) {
  dialog.addEventListener('close', () => {
    document.body.classList.toggle('modal-open', Boolean($('dialog[open]')));
    toggle.setAttribute('aria-expanded', String(menu.open));
  });
}
toggle.onclick = () => {
  openDialog(menu);
  toggle.setAttribute('aria-expanded', 'true');
};
$('#menu-close').onclick = () => menu.close();
menu.onclick = event => {
  const link = event.target.closest('a');
  if (!link) return;
  menu.close();
  const target = document.getElementById(link.hash.slice(1));
  if (target) {
    target.tabIndex = -1;
    target.focus({preventScroll:true});
  }
};
const menuPreview = menu.querySelector('.menu-vehicle img');
if (menuPreview) {
  const menuFrames = {
    'index.html':'001',
    'vehicle.html':'001',
    'technology.html':'006',
    'products.html':'006',
    'about.html':'003',
    'faq.html':'002',
    'contact.html':'004',
    'prebook.html':'009'
  };
  menu.querySelectorAll('nav a').forEach(link => {
    const showPreview = () => {
      const page = link.getAttribute('href').split('#')[0] || 'index.html';
      const frame = menuFrames[page];
      if (!frame) return;
      menuPreview.classList.add('preview-changing');
      window.setTimeout(() => {
        menuPreview.src = 'assets/wren-turntable/frame-' + frame + '.jpg';
        menuPreview.alt = 'Wren studio preview for ' + link.textContent.trim();
        menuPreview.classList.remove('preview-changing');
      }, motion.matches ? 0 : 120);
    };
    link.addEventListener('pointerenter', showPreview);
    link.addEventListener('focus', showPreview);
  });
}
// Preserve links shared before the sections became individual pages.
const legacyPages = {explore:'vehicle',engineering:'products',story:'about',faq:'faq',contact:'contact',prebook:'prebook',shock:'products',careers:'about',feedback:'about',ownership:'vehicle'};
if (document.body.dataset.page === 'index') {
  const fragment = location.hash.slice(1);
  if (Object.hasOwn(legacyPages,fragment)) location.replace(legacyPages[fragment]+'.html'+location.hash);
}
function styleHeader() { document.body.classList.toggle('past-top',window.scrollY>32); }
window.addEventListener('scroll',styleHeader,{passive:true});
styleHeader();
function formatCounter(value, decimals, prefix, suffix) {
  return prefix + value.toLocaleString('en-IN',{minimumFractionDigits:decimals,maximumFractionDigits:decimals}) + suffix;
}
function initCounters() {
  const counters = all('[data-counter]');
  if (!counters.length || motion.matches) return;
  const startCounter = counter => {
    if (counter.dataset.animated === 'true') return;
    counter.dataset.animated = 'true';
    const target = Number(counter.dataset.counter);
    const decimals = Number(counter.dataset.decimals || 0);
    const prefix = counter.dataset.prefix || '';
    const suffix = counter.dataset.suffix || '';
    const state = {value: 0};
    const render = () => {counter.textContent = formatCounter(state.value,decimals,prefix,suffix);};
    render();
    if (window.gsap) {
      window.gsap.to(state,{value:target,duration:1.35,ease:'power2.out',onUpdate:render});
      return;
    }
    const startedAt = performance.now();
    const tick = now => {
      state.value = target * Math.min((now-startedAt)/1350,1);
      render();
      if (state.value < target) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (!('IntersectionObserver' in window)) {
    counters.forEach(startCounter);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      startCounter(entry.target);
      observer.unobserve(entry.target);
    });
  },{threshold:.6});
  counters.forEach(counter => observer.observe(counter));
}
function initTelemetryChart() {
  const canvas = $('#telemetry-chart');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  let animationFrame;
  let active = !motion.matches;
  const draw = timestamp => {
    const bounds = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    const width = Math.max(1,Math.round(bounds.width*dpr));
    const height = Math.max(1,Math.round(bounds.height*dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(dpr,0,0,dpr,0,0);
    context.clearRect(0,0,bounds.width,bounds.height);
    const progress = (timestamp || 0) / 1300;
    const lines = [
      {color:'#bfe967',offset:0,amplitude:.16},
      {color:'#73cad3',offset:1.7,amplitude:.12},
      {color:'#ff915d',offset:3.5,amplitude:.09}
    ];
    lines.forEach(line => {
      context.beginPath();
      for (let x=0;x<=bounds.width;x+=4) {
        const point = x/bounds.width;
        const y = bounds.height*(.5+Math.sin(point*10+progress+line.offset)*line.amplitude+Math.sin(point*23+progress*.65+line.offset)*.035);
        if (x === 0) context.moveTo(x,y);
        else context.lineTo(x,y);
      }
      context.strokeStyle = line.color;
      context.lineWidth = 2;
      context.stroke();
    });
    if (active) animationFrame = requestAnimationFrame(draw);
  };
  const redraw = () => draw(performance.now());
  const setActive = shouldAnimate => {
    if (active === shouldAnimate) return;
    active = shouldAnimate;
    if (active) animationFrame = requestAnimationFrame(draw);
    else {
      cancelAnimationFrame(animationFrame);
      redraw();
    }
  };
  draw(performance.now());
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => setActive(entry.isIntersecting && !motion.matches),{threshold:.12}).observe(canvas);
  }
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(canvas);
  else window.addEventListener('resize',redraw,{passive:true});
  motion.addEventListener('change', () => setActive(!motion.matches));
}
function initGsapMotion() {
  const intro = $('#site-intro');
  if (motion.matches) {
    if (intro) intro.hidden = true;
    return;
  }
  if (!window.gsap || !window.ScrollTrigger) {
    if (intro) setTimeout(() => {intro.hidden = true;},2000);
    return;
  }
  const {gsap,ScrollTrigger} = window;
  gsap.registerPlugin(ScrollTrigger);
  if (intro) {
    intro.style.animation = 'none';
    gsap.timeline({defaults:{ease:'power3.out'}})
      .from('.site-intro .eyebrow',{y:14,opacity:0,duration:.45})
      .from('.site-intro-word',{y:32,opacity:0,duration:.7},'<.08')
      .from('.site-intro span',{y:12,opacity:0,duration:.35},'<.25')
      .to(intro,{opacity:0,duration:.45,delay:.15,onComplete:() => {intro.hidden = true;}});
  }
  const hero = $('#home');
  if (hero) {
    gsap.to(all('.cinematic-car'),{
      scale:1.13,
      xPercent:-3,
      ease:'none',
      scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}
    });
    gsap.to(hero.querySelector('.hero-shade'),{
      opacity:.65,
      ease:'none',
      scrollTrigger:{trigger:hero,start:'top top',end:'bottom top',scrub:true}
    });
  }
  all('.spec-band dl>div,.intro-grid,.benefits article,.telemetry-copy,.telemetry-panel,.city-film-copy,.city-film-media,.reserve-finale h2').forEach(node => {
    gsap.from(node,{
      y:28,
      opacity:0,
      duration:.7,
      ease:'power2.out',
      scrollTrigger:{trigger:node,start:'top 84%',once:true}
    });
  });
}
initCounters();
initTelemetryChart();
initGsapMotion();
if ($('#hero-video')) {
const video = $('#hero-video');
const play = $('#play');
let autoPlay = !motion.matches;
function playbackLabel() {
  play.textContent = video.paused ? 'Play film' : 'Pause film';
  play.setAttribute('aria-label', play.textContent);
}
function startFilm() { video.play().catch(playbackLabel); }
video.addEventListener('playing', () => {video.classList.add('ready'); playbackLabel();});
video.addEventListener('pause', playbackLabel);
video.addEventListener('error', () => {
  video.classList.remove('ready');
  play.hidden = true;
});
play.onclick = () => {
  autoPlay = false;
  if (video.paused) startFilm(); else video.pause();
};
new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) video.pause();
  else if (autoPlay && !motion.matches) startFilm();
}).observe(video);
playbackLabel();
const ticker = $('.ticker');
let tickerPaused = motion.matches;
function updateTicker() {
  ticker.classList.toggle('paused',tickerPaused);
  $('#ticker-toggle').textContent = tickerPaused ? 'Resume ticker' : 'Pause ticker';
}
$('#ticker-toggle').onclick = () => {tickerPaused = !tickerPaused; updateTicker();};
motion.addEventListener('change', () => {
  tickerPaused = motion.matches;
  if (motion.matches) {autoPlay = false; video.pause();}
  updateTicker();
});
updateTicker();

}
if ($('#city-film-video')) {
const cityFilm = $('#city-film-video');
const startCityFilm = () => cityFilm.play().catch(() => {});
if (!motion.matches && 'IntersectionObserver' in window) {
  const cityFilmObserver = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) startCityFilm();
    else cityFilm.pause();
  }, {threshold: .2});
  cityFilmObserver.observe(cityFilm);
} else if (!motion.matches) {
  startCityFilm();
}
motion.addEventListener('change', () => {
  if (motion.matches) cityFilm.pause();
});
}
if ($('#gallery')) {
const turntableFrames = Array.from({length:9},(_,frame) => {
  const number = String(frame+1).padStart(3,'0');
  return ['assets/wren-turntable/frame-'+number+'.jpg','Wren studio turntable view '+(frame+1)+' of 9'];
});
const exterior = turntableFrames;
const closeView = [turntableFrames[4]];
const views = {
  exterior: [exterior,'A character all its own.','Drag, swipe or use the controls to explore the supplied studio turntable views.'],
  interior: [closeView,'A closer look.','A nearer studio view of the supplied Wren turntable sequence.'],
  '360': [turntableFrames,'The supplied views.','Explore the nine supplied studio views, progressing from front three-quarter toward the left profile.'],
  dimensions: [[turntableFrames.at(-1)],'Sized for city travel.','Approximate prototype dimensions.']
};
// Each concept finish has its own studio photograph; the turntable views exist in teal only.
const finishSets = {
  teal: [['assets/wren-finish-teal.webp','Wren concept in the Teal finish, front three-quarter studio view']],
  silver: [['assets/wren-finish-silver.webp','Wren concept in the Silver finish, front three-quarter studio view']],
  sunset: [['assets/wren-finish-sunset.webp','Wren concept in the Sunset orange finish, front three-quarter studio view']]
};
const finishNames = {teal:'Teal',silver:'Silver',sunset:'Sunset'};
let items = exterior, index = 0;
const box = $('#lightbox');
function renderGallery() {
  const [source,alt] = items[index];
  for (const img of [$('#gallery-image'),box.querySelector('img')]) {
    img.src = source;
    img.alt = alt;
  }
  all('[data-photo]').forEach(button=>button.setAttribute('aria-pressed',String(items===exterior && Number(button.dataset.photo)===index)));
  const finish = Object.keys(finishSets).find(name => finishSets[name] === items);
  $('#gallery').dataset.source = finish ? 'finish' : 'turntable';
  $('#gallery').dataset.finish = box.dataset.finish = finish || 'teal';
  all('button[data-finish]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.finish === (finish || 'teal'))));
  const count = (index + 1) + ' / ' + items.length;
  $('#gallery-count').textContent = count;
  $('#light-caption').textContent = count + ' · ' + alt;
  for (const el of all('#previous,#next,#light-prev,#light-next')) el.disabled = items.length === 1;
}
function step(amount) {
  index = (index + amount + items.length) % items.length;
  renderGallery();
}
for (const id of ['#next','#light-next']) $(id).onclick = () => step(1);
for (const id of ['#previous','#light-prev']) $(id).onclick = () => step(-1);
$('#expand').onclick = () => openDialog(box);
$('#close-lightbox').onclick = () => box.close();
for (const el of [$('#gallery'),box]) {
  el.addEventListener('keydown',e => {
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    step(e.key === 'ArrowLeft' ? -1 : 1);
  });
  let start, swiped = false;
  const canDrag = event => {
    const button = event.target.closest('button');
    return !button || button.id === 'expand';
  };
  el.addEventListener('pointerdown',e => {
    if (!canDrag(e)) return;
    start = {x:e.clientX,y:e.clientY};
    swiped = false;
  });
  // Capture only once a drag has started, so a plain click still reaches #expand and opens the lightbox.
  el.addEventListener('pointermove',e => {
    if (start && !el.hasPointerCapture?.(e.pointerId) && Math.abs(e.clientX-start.x)>8) el.setPointerCapture?.(e.pointerId);
  });
  el.addEventListener('pointerup',e => {
    if (!start) return;
    const x = e.clientX-start.x;
    if (Math.abs(x)>32 && Math.abs(e.clientY-start.y)<60) {
      step(x<0 ? 1 : -1);
      swiped = true;
    }
    start = null;
  });
  el.addEventListener('pointercancel',() => {start = null;});
  el.addEventListener('dragstart',e => e.preventDefault()); // no native image drag; the turntable handles dragging
  el.addEventListener('click',e => {if (swiped) {swiped=false;e.stopPropagation();}},true);
}
const tabs = all('[data-view]');
function selectTab(tab) {
  const [photos,title,description] = views[tab.dataset.view];
  items = photos;
  index = 0;
  $('#gallery-title').textContent = title;
  $('#gallery-description').textContent = description;
  $('#dimensions').hidden = tab.dataset.view !== 'dimensions';
  $('#vehicle-panel').setAttribute('aria-labelledby', tab.id);
  tabs.forEach(el => {el.tabIndex = el === tab ? 0 : -1;el.setAttribute('aria-selected',String(el===tab));});
  renderGallery();
}
tabs.forEach((tab,i) => {
  tab.onclick = () => selectTab(tab);
  tab.onkeydown = e => {
    const positions = {ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1};
    if (!(e.key in positions)) return;
    e.preventDefault();
    const next = tabs[positions[e.key]];
    selectTab(next);
    next.focus();
  };
});
selectTab(tabs[0]);
all('button[data-finish]').forEach(button=>button.addEventListener('click',()=>{
  const name = button.dataset.finish;
  if (!finishSets[name]) return;
  items = finishSets[name];
  index = 0;
  $('#gallery-title').textContent = finishNames[name] + ' finish.';
  $('#gallery-description').textContent = 'A front three-quarter studio view of the ' + finishNames[name] + ' concept finish. Production finishes are not confirmed.';
  $('#dimensions').hidden = true;
  renderGallery();
}));
all('[data-photo]').forEach(button=>button.onclick=()=>{
  selectTab(tabs[0]);
  index=Number(button.dataset.photo);
  renderGallery();
});
}
if ($('#gallery')) {
  const interactiveGallery = $('#gallery');
  const xrayRange = $('#xray-range');
  const xrayValue = $('#xray-value');
  const featureCard = $('#feature-card');
  const featureContent = {
    battery: {
      kicker:'ENERGY STORAGE',
      title:'Battery zone',
      copy:'Illustrative package location. Final architecture is unconfirmed.'
    },
    motor: {
      kicker:'DRIVETRAIN',
      title:'Motor zone',
      copy:'Illustrative location only. Final architecture is unconfirmed.'
    },
    suspension: {
      kicker:'RIDE SYSTEM',
      title:'Suspension zone',
      copy:'Explore the regenerative suspension principle on the Products page.'
    }
  };
  function renderXray() {
    const value = Number(xrayRange.value);
    interactiveGallery.style.setProperty('--xray-progress', value / 100);
    xrayValue.textContent = value + '%';
  }
  xrayRange.addEventListener('input', renderXray);
  renderXray();
  $('#night-toggle').addEventListener('click', event => {
    const active = interactiveGallery.dataset.night !== 'true';
    interactiveGallery.dataset.night = String(active);
    event.currentTarget.setAttribute('aria-pressed', String(active));
    event.currentTarget.textContent = active ? 'Day studio' : 'Night studio';
  });
  $('#layout-toggle').addEventListener('click', event => {
    const active = interactiveGallery.dataset.layout !== 'true';
    interactiveGallery.dataset.layout = String(active);
    event.currentTarget.setAttribute('aria-pressed', String(active));
    event.currentTarget.textContent = active ? 'Exterior view' : 'See inside';
  });
  all('[data-hotspot]').forEach(button => button.addEventListener('click', () => {
    const detail = featureContent[button.dataset.hotspot];
    $('#feature-kicker').textContent = detail.kicker;
    $('#feature-title').textContent = detail.title;
    $('#feature-copy').textContent = detail.copy;
    featureCard.hidden = false;
    featureCard.querySelector('#feature-close').focus();
  }));
  $('#feature-close').addEventListener('click', () => { featureCard.hidden = true; });
  const assemblyStage = $('#assembly-stage');
  const assemblyRange = $('#assembly-range');
  const assemblyToggle = $('#assembly-toggle');
  function renderAssembly() {
    const value = Number(assemblyRange.value);
    assemblyStage.style.setProperty('--assembly-progress', value / 100);
    const exploded = value > 50;
    assemblyToggle.textContent = exploded ? 'Assemble the view' : 'Explode the view';
    assemblyToggle.setAttribute('aria-pressed', String(exploded));
  }
  function animateAssembly(target) {
    const start = Number(assemblyRange.value);
    if (motion.matches || start === target) {
      assemblyRange.value = target;
      renderAssembly();
      return;
    }
    const started = performance.now();
    const tick = now => {
      const progress = Math.min((now - started) / 520, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      assemblyRange.value = String(start + (target - start) * eased);
      renderAssembly();
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  assemblyRange.addEventListener('input', renderAssembly);
  assemblyToggle.addEventListener('click', () => {
    animateAssembly(Number(assemblyRange.value) > 50 ? 0 : 100);
  });
  renderAssembly();
  const parkingStage = $('#parking-stage');
  const parkingRange = $('#parking-range');
  function renderParking() {
    parkingStage.style.setProperty('--parking-position', parkingRange.value + '%');
  }
  parkingRange.addEventListener('input', renderParking);
  renderParking();
  const speedRange = $('#speed-range');
  const passengerRange = $('#passenger-range');
  const acToggle = $('#ac-toggle');
  function renderRangeScenario() {
    const speed = Number(speedRange.value);
    const passengers = Number(passengerRange.value);
    const range = Math.max(30, Math.round(100 - (speed - 20) * .6 - (passengers - 1) * 7 - (acToggle.checked ? 9 : 0)));
    $('#speed-value').textContent = speed + ' km/h';
    $('#passenger-value').textContent = passengers;
    $('#range-value').textContent = range + ' km';
    $('#range-arc').style.setProperty('--range-percent', range + '%');
  }
  [speedRange, passengerRange, acToggle].forEach(control => control.addEventListener('input', renderRangeScenario));
  renderRangeScenario();
}
const captions = {compression:'A road input brings the wheel closer to the vehicle body.',rebound:'The wheel and body move apart as the suspension extends.',recovery:'A regenerative mechanism could convert some suspension motion into electrical energy.'};
all('[data-motion]').forEach(button => button.onclick = () => {
  all('[data-motion]').forEach(el => el.setAttribute('aria-pressed',String(el===button)));
  $('.shock-art').dataset.state = button.dataset.motion;
  $('#shock-caption').textContent = captions[button.dataset.motion];
});
if ($('#road-bump')) {
  const roadBump = $('#road-bump');
  const shockArt = $('.shock-art');
  const roadOutput = $('#road-bump-value');
  function renderRoadBump() {
    const value = Number(roadBump.value);
    shockArt.style.setProperty('--damper-shift', (50 - value) * .36 + 'px');
    shockArt.style.setProperty('--wheel-shift', (value - 50) * .16 + 'px');
    roadOutput.textContent = value + '%';
  }
  roadBump.addEventListener('input', renderRoadBump);
  renderRoadBump();
}
if (all('[data-energy-mode]').length) {
  const energyCaptions = {
    drive:'Illustrative drive mode: stored energy moves toward the motor.',
    coast:'Illustrative coast mode: the energy path settles while the vehicle rolls.',
    brake:'Illustrative brake mode: recovered energy is shown returning toward storage.',
    charge:'Illustrative charge mode: external energy is shown moving toward storage.'
  };
  all('[data-energy-mode]').forEach(button => button.addEventListener('click', () => {
    all('[data-energy-mode]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    $('.shock-art').dataset.energyMode = button.dataset.energyMode;
    $('#energy-mode-caption').textContent = energyCaptions[button.dataset.energyMode];
  }));
}

const enquiry = $('#enquiry-form');
const titles = {careers:'Build with Wren.',feedback:'Share your perspective.',contact:'Contact Wren.',prebook:'Pre-book interest.'};
let kind = 'contact';
const demo = 'Demo mode. Your information was not sent or stored.';
function endpoint() {return window.wrenForms?.[kind === 'prebook' ? kind : 'contact'];}
function fieldError(input) {
  if (input.disabled) return '';
  if (input.validity.valueMissing) return input.type === 'checkbox' ? 'Please confirm your consent.' : 'Please complete this field.';
  if (input.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) return 'Enter an email address such as name@example.com.';
  if (input.validity.patternMismatch) return 'Enter a 10-digit mobile number using digits only.';
  if (input.minLength > 0 && input.value.trim().length < input.minLength) return 'Enter at least ' + input.minLength + ' characters.';
  return input.validity.valid ? '' : input.validationMessage;
}
function setError(input,message) {
  const hint = document.getElementById(input.getAttribute('aria-describedby'));
  hint.textContent = message;
  input.setAttribute('aria-invalid',String(Boolean(message)));
}
for (const form of [enquiry,$('#newsletter')]) {
  const fields = [...form.querySelectorAll('input,textarea,select')];
  for (const field of fields) {
    const hint = document.createElement('small');
    hint.className = 'field-error';
    hint.id = form.id+'-'+field.name+'-error';
    field.closest('label').after(hint);
    field.setAttribute('aria-describedby',hint.id);
    field.addEventListener('input',() => {
      if (field.getAttribute('aria-invalid')==='true') setError(field,fieldError(field));
      form.querySelector('[role=status]').textContent = '';
      delete form.dataset.key;
    });
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (form.getAttribute('aria-busy')==='true') return;
    const status = form.querySelector('[role=status]');
    let first;
    for (const field of fields) {
      const message = fieldError(field);
      setError(field,message);
      if (message && !first) first = field;
    }
    if (first) {status.textContent='Please check the highlighted fields.';first.focus();return;}
    if (form !== enquiry || !endpoint()) {status.textContent=demo;return;}
    const data = Object.fromEntries(new FormData(form));
    const payload = {full_name:data.full_name.trim(),email:data.email.trim(),city:data.city.trim(),mobile:data.mobile,product_interest:'vehicle',privacy_consent:true,updates_consent:false,website:'',message:''};
    if (kind !== 'prebook') Object.assign(payload,{category:'general',company:'',submission_key:form.dataset.key ||= crypto.randomUUID(),message:'['+kind+' / '+data.query+' / '+data.city+'] '+data.message.trim()});
    form.setAttribute('aria-busy','true');
    for (const field of fields) field.readOnly=true;
    const submit = form.querySelector('[type=submit]');
    submit.disabled=true;
    status.textContent='Sending…';
    try {
      const response = await fetch(endpoint(),{method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(payload)});
      const result = await response.json();
      if (!response.ok || result.ok!==true || !result.reference) throw Error();
      status.textContent='Received. Your reference is '+result.reference+'.';
      form.reset();
      delete form.dataset.key;
    } catch {
      status.textContent='Receipt could not be confirmed. Your entries are still here.';
    } finally {
      form.removeAttribute('aria-busy');
      submit.disabled=false;
      fields.forEach(field=>field.readOnly=false);
    }
  };
}
all('[data-enquiry]').forEach(button => button.onclick = () => {
  if (enquiry.getAttribute('aria-busy')==='true') {openDialog($('#enquiry-dialog'));return;}
  if (kind !== button.dataset.enquiry) {enquiry.reset();delete enquiry.dataset.key;}
  kind=button.dataset.enquiry;
  $('#form-title').textContent=titles[kind];
  $('#form-intro').textContent=kind==='prebook' ? 'Expression of interest only. No payment or guaranteed delivery slot.' : 'Tell us what’s on your mind.';
  for (const label of [$('#query-label'),$('#message-label')]) {
    label.hidden = kind==='prebook';
    label.querySelector('textarea,select').disabled = label.hidden;
  }
  all('#enquiry-form [aria-describedby]').forEach(field=>setError(field,''));
  $('#connection-note').textContent=endpoint() ? 'A reference will appear when your submission is confirmed.' : demo;
  enquiry.querySelector('[type=submit]').textContent=kind==='prebook' ? 'Register interest' : 'Send message';
  $('#form-status').textContent='';
  openDialog($('#enquiry-dialog'));
});
$('.close-dialog').onclick=()=>$('#enquiry-dialog').close();

const chapterList = all('.benefits article');
if (chapterList.length && 'IntersectionObserver' in window) {
  const scenes = all('.stage-image');
  const observer = new IntersectionObserver(entries => {
    const current = entries.find(entry => entry.isIntersecting);
    if (!current) return;
    const position = chapterList.indexOf(current.target);
    scenes.forEach((img,i) => img.classList.toggle('current',i===position));
    $('.stage-meter i').style.width = (position+1)*25+'%';
    $('.chapters').dataset.chapter = position;
  },{rootMargin:'-30% 0px -35% 0px'});
  chapterList.forEach(article=>observer.observe(article));
}
if ('IntersectionObserver' in window) {
  const entrances = new IntersectionObserver(entries=>{
    for (const entry of entries) if (entry.isIntersecting) {
      entry.target.classList.add('entered');
      entrances.unobserve(entry.target);
    }
  });
  all('.reserve-finale h2,.tech-scenes article div').forEach(node=>entrances.observe(node));
}
