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
// Preserve links shared before the sections became individual pages.
const legacyPages = {explore:'vehicle',engineering:'technology',story:'about',faq:'faq',contact:'contact',prebook:'prebook',shock:'technology',careers:'about',feedback:'about',ownership:'vehicle'};
if (document.body.dataset.page === 'index') {
  const fragment = location.hash.slice(1);
  if (Object.hasOwn(legacyPages,fragment)) location.replace(legacyPages[fragment]+'.html'+location.hash);
}
function styleHeader() { document.body.classList.toggle('past-top',window.scrollY>32); }
window.addEventListener('scroll',styleHeader,{passive:true});
styleHeader();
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
if ($('#gallery')) {
const front = ['front','Front three-quarter studio view'];
const side = ['side','Side profile with enclosed cabin'];
const exterior = [front,side,['head-on','Front grille and headlamps'],['rear','Rear view'],['above','Roof and vehicle footprint']];
const views = {
  exterior: [exterior,'A character all its own.','Explore the Wren prototype from five angles.'],
  interior: [[['cabin','Green and yellow seats seen through the Wren windscreen']],'Inside the cabin.','A closer look through the windscreen.'],
  '360': [[side,exterior[4],exterior[3],front],'Design views.','Explore the profile, roof, rear and front.'],
  dimensions: [[side],'Sized for city travel.','Approximate prototype dimensions.']
};
let items = exterior, index = 0;
const box = $('#lightbox');
function renderGallery() {
  const [name,alt] = items[index];
  for (const img of [$('#gallery-image'),box.querySelector('img')]) {
    img.src = 'assets/wren-' + name + '.webp';
    img.alt = alt;
  }
  all('[data-photo]').forEach(button=>button.setAttribute('aria-pressed',String(items===exterior && Number(button.dataset.photo)===index)));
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
  el.addEventListener('touchstart',e => {start = e.touches[0];swiped = false;},{passive:true});
  el.addEventListener('touchend',e => {
    if (!start) return;
    const x = e.changedTouches[0].clientX-start.clientX;
    if (Math.abs(x)>50 && Math.abs(e.changedTouches[0].clientY-start.clientY)<40) {
      step(x<0 ? 1 : -1);
      swiped = true;
    }
    start = null;
  },{passive:true});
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
all('[data-photo]').forEach(button=>button.onclick=()=>{
  selectTab(tabs[0]);
  index=Number(button.dataset.photo);
  renderGallery();
});
}
const captions = {compression:'A road input brings the wheel closer to the vehicle body.',rebound:'The wheel and body move apart as the suspension extends.',recovery:'A regenerative mechanism could convert some suspension motion into electrical energy.'};
all('[data-motion]').forEach(button => button.onclick = () => {
  all('[data-motion]').forEach(el => el.setAttribute('aria-pressed',String(el===button)));
  $('.shock-art').dataset.state = button.dataset.motion;
  $('#shock-caption').textContent = captions[button.dataset.motion];
});

const enquiry = $('#enquiry-form');
const titles = {careers:'Build with Wren.',feedback:'Share your perspective.',contact:'Contact Wren.',prebook:'Pre-book interest.'};
let kind = 'contact';
const demo = 'Demo mode. Your information was not sent or stored.';
if (window.wrenForms?.intake) {
  all('.newsletter .small').forEach(note => {
    if (note.textContent.includes('Demo mode')) note.textContent = 'Your subscription is saved when a reference appears.';
  });
}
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
    if (form !== enquiry) {
      if (!window.wrenForms?.intake) {status.textContent=demo;return;}
      const data = Object.fromEntries(new FormData(form));
      const submit = form.querySelector('[type=submit]');
      submit.disabled=true;
      status.textContent='Sending…';
      try {
        const response=await fetch(window.wrenForms.intake,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({kind:'subscription',email:data.email,full_name:'',city:'',mobile:'',message:'',role_interest:'',product:'',consent:data.newsletter_consent==='on',submission_key:form.dataset.key ||= crypto.randomUUID(),website:''})});
        const result=await response.json();
        if (!response.ok || result.ok!==true) throw Error(result.message || 'Could not save your subscription.');
        status.textContent='Subscribed. Your reference is '+result.reference+'.';
        form.reset();delete form.dataset.key;
      } catch (error) {status.textContent=error.message || 'Please try again.';}
      finally {submit.disabled=false;}
      return;
    }
    if (!endpoint()) {status.textContent=demo;return;}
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
