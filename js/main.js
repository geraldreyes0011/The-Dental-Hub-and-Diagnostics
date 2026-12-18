/* The Dental Hub — site behaviour */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

const EMAIL = 'thedentalhubcebu@yahoo.com';
const MESSENGER = 'https://m.me/100050173463244';
const OPEN_H = 9, CLOSE_H = 18; // Monday to Sunday, 9 AM – 6 PM

/* Header: shadow on scroll, mobile menu, active link */
const header = $('.site-header'), nav = $('#nav'), menuBtn = $('.menu-btn');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
onScroll();
window.addEventListener('scroll', onScroll, { passive: true });

const setMenu = open => {
  nav.classList.toggle('open', open);
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
};
menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
$$('a', nav).forEach(a => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });

const navLinks = $$('.nav a[href^="#"]:not(.btn)');
const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
sections.forEach(s => spy.observe(s));

/* Open-now badge, in Manila time */
const manilaNow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
const updateOpen = () => {
  const h = manilaNow().getHours();
  const open = h >= OPEN_H && h < CLOSE_H;
  $$('[data-open-state]').forEach(el => {
    el.textContent = open ? 'Open now' : 'Closed now';
    el.className = 'open-state ' + (open ? 'is-open' : 'is-closed');
  });
};
updateOpen();
setInterval(updateOpen, 60000);

/* Reveal on scroll */
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, { rootMargin: '0px 0px -8% 0px' });
$$('.reveal').forEach(el => io.observe(el));

/* Appointment request */
const form = $('#book'), status = $('#status');
const pad = n => String(n).padStart(2, '0');
const today = (() => { const d = manilaNow(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; })();
form.date.min = today;

const checks = {
  name: v => v.trim().length > 1 ? '' : 'Please enter your name.',
  phone: v => /^(\+?63|0)9\d{9}$/.test(v.replace(/[\s()-]/g, '')) ? '' : 'Enter a mobile number like 0917 123 4567.',
  service: v => v ? '' : 'Please choose a service.',
  date: v => !v ? 'Please choose a date.' : v < today ? 'Please choose today or a later date.' : ''
};
const validate = key => {
  const el = form.elements[key], msg = checks[key](el.value);
  $('#e-' + key).textContent = msg;
  el.setAttribute('aria-invalid', !!msg);
  el.setAttribute('aria-describedby', 'e-' + key);
  return !msg;
};
Object.keys(checks).forEach(k => form.elements[k].addEventListener('change', () => validate(k)));

form.addEventListener('submit', async e => {
  e.preventDefault();
  const bad = Object.keys(checks).filter(k => !validate(k));
  if (bad.length) { status.hidden = true; form.elements[bad[0]].focus(); return; }

  const f = form.elements;
  const date = new Date(f.date.value + 'T00:00:00Z').toLocaleDateString('en-PH',
    { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
  const text = [
    'Hello The Dental Hub! I would like to request an appointment.',
    '',
    'Name: ' + f.name.value.trim(),
    'Mobile: ' + f.phone.value.trim(),
    'Visit for: ' + f.who.value,
    'Service: ' + f.service.value,
    'Preferred date: ' + date,
    'Preferred time: ' + f.time.value,
    f.message.value.trim() ? 'Message: ' + f.message.value.trim() : ''
  ].filter((l, i) => l || i === 1).join('\n');

  const viaMessenger = f.via.value === 'messenger';
  if (viaMessenger) {
    let copied = false;
    try { await navigator.clipboard.writeText(text); copied = true; } catch (_) { /* clipboard blocked */ }
    window.open(MESSENGER, '_blank', 'noopener');
    status.textContent = copied
      ? 'Your request is copied. Paste it into the Messenger chat that just opened and send it. The clinic will confirm your schedule.'
      : 'Messenger is opening. Please type your request there, or call 0917 124 8499.';
  } else {
    const url = `mailto:${EMAIL}?subject=${encodeURIComponent('Appointment request: ' + f.name.value.trim())}&body=${encodeURIComponent(text)}`;
    window.location.href = url;
    status.textContent = 'Your email app should open with the request filled in. Press send, and the clinic will confirm your schedule. No email app? Call or text 0917 124 8499.';
  }
  status.hidden = false;
});

/* Gallery lightbox */
const tiles = $$('.tile'), lb = $('#lightbox'), lbImg = $('img', lb), lbCap = $('figcaption', lb);
let idx = 0, lastFocus = null;
const show = i => {
  idx = (i + tiles.length) % tiles.length;
  const t = tiles[idx];
  lbImg.src = t.dataset.full;
  lbImg.alt = $('img', t).alt;
  lbCap.textContent = t.dataset.cap;
};
const openLb = i => { lastFocus = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = 'hidden'; $('.lb-close', lb).focus(); };
const closeLb = () => { lb.hidden = true; document.body.style.overflow = ''; lastFocus && lastFocus.focus(); };
tiles.forEach((t, i) => t.addEventListener('click', () => openLb(i)));
$('.lb-close', lb).addEventListener('click', closeLb);
$('.lb-prev', lb).addEventListener('click', () => show(idx - 1));
$('.lb-next', lb).addEventListener('click', () => show(idx + 1));
lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
document.addEventListener('keydown', e => {
  if (lb.hidden) return;
  if (e.key === 'Escape') closeLb();
  if (e.key === 'ArrowLeft') show(idx - 1);
  if (e.key === 'ArrowRight') show(idx + 1);
  if (e.key === 'Tab') { // keep focus inside the dialog
    const f = $$('button', lb), first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

$('#year').textContent = manilaNow().getFullYear();
