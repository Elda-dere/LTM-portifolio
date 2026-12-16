const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

$$('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));

// Light / dark theme (the initial theme is set by a small script in <head>)
const themeBtn = $('#theme-toggle');
const themeMeta = $('meta[name="theme-color"]');
function syncTheme() {
  const dark = document.documentElement.dataset.theme !== 'light';
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  themeMeta.content = dark ? '#10271F' : '#F5F0E5';
}
themeBtn.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem('theme', next);
  } catch {}
  syncTheme();
});
syncTheme();

// Header background after scrolling past the top
const header = $('#site-header');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 24);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Mobile menu
const menuBtn = $('#menu-toggle');
const menu = $('#mobile-menu');
menu.inert = true;

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menu.setAttribute('aria-hidden', String(!open));
  menu.inert = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('menu-open', open);
  header.classList.toggle('is-scrolled', open || window.scrollY > 24);
}
menuBtn.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
$$('a', menu).forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    menuBtn.focus();
  }
});
window.matchMedia('(min-width: 768px)').addEventListener('change', (e) => e.matches && setMenu(false));

// Highlight the nav link for the section in view
const navLinks = $$('.nav-link');
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) =>
        link.setAttribute('aria-current', String(link.getAttribute('href') === `#${entry.target.id}`))
      );
    });
  },
  { rootMargin: '-45% 0px -50% 0px' }
);
$$('main > section[id]').forEach((s) => sectionObserver.observe(s));

// Events: read from the carousel slides in the HTML
const slides = $$('[data-event]');
const events = slides.map((slide) => ({
  src: slide.dataset.src,
  alt: $('img', slide).alt,
  category: $('[data-category]', slide).textContent.trim(),
  title: $('[data-title]', slide).textContent.trim(),
  details: $('[data-details]', slide).textContent.trim()
}));

// Lightbox
const lb = $('#lightbox');
const lbImg = $('#lb-img');
let lbIndex = 0;
let lbOpener = null;

function renderLightbox(index, animate = true) {
  lbIndex = (index + events.length) % events.length;
  const ev = events[lbIndex];
  const apply = () => {
    lbImg.src = ev.src;
    lbImg.alt = ev.alt;
    $('#lb-category').textContent = ev.category;
    $('#lb-count').textContent = `${lbIndex + 1} / ${events.length}`;
    $('#lb-title').textContent = ev.title;
    $('#lb-details').textContent = ev.details;
  };
  if (!animate || reducedMotion.matches) return apply();
  lbImg.classList.add('is-swapping');
  setTimeout(() => {
    apply();
    const done = () => lbImg.classList.remove('is-swapping');
    if (lbImg.complete) requestAnimationFrame(done);
    else lbImg.addEventListener('load', done, { once: true });
  }, 150);
}

function openLightbox(index, opener) {
  lbOpener = opener || document.activeElement;
  renderLightbox(index, false);
  lb.showModal();
  $('[data-lb-close]', lb).focus();
}

lb.addEventListener('close', () => {
  if (lbIndex !== carIndex) goToSlide(lbIndex, 'auto');
  lbOpener?.focus?.({ preventScroll: true });
});
$$('[data-lb-close]', lb).forEach((b) => b.addEventListener('click', () => lb.close()));
$$('[data-lb-prev]', lb).forEach((b) => b.addEventListener('click', () => renderLightbox(lbIndex - 1)));
$$('[data-lb-next]', lb).forEach((b) => b.addEventListener('click', () => renderLightbox(lbIndex + 1)));
lb.addEventListener('click', (e) => {
  if (e.target.hasAttribute('data-lb-backdrop')) lb.close();
});
lb.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') renderLightbox(lbIndex - 1);
  if (e.key === 'ArrowRight') renderLightbox(lbIndex + 1);
});

let touchX = null;
lb.addEventListener('touchstart', (e) => (touchX = e.touches[0].clientX), { passive: true });
lb.addEventListener('touchend', (e) => {
  if (touchX === null) return;
  const dx = e.changedTouches[0].clientX - touchX;
  if (Math.abs(dx) > 50) renderLightbox(lbIndex + (dx < 0 ? 1 : -1));
  touchX = null;
});

slides.forEach((slide, i) => {
  $('[data-open]', slide).addEventListener('click', (e) => openLightbox(i, e.currentTarget));
});

// Services: hovering (desktop) or tapping (mobile) a service shows a photo from our work
const svcItems = $$('[data-svc]');
const svcImgs = $$('[data-svc-img]');
const svcLink = $('#svc-link');
const svcEvents = [0, 5, 4, 1, 3]; // carousel slide shown for each service
const desktop = window.matchMedia('(min-width: 1024px)');

function setService(i) {
  svcItems.forEach((li, k) => {
    li.classList.toggle('is-active', k === i);
    $('button', li).setAttribute('aria-expanded', String(k === i));
  });
  svcImgs.forEach((img) => img.classList.toggle('is-active', Number(img.dataset.svcImg) === i));
  svcLink.dataset.slide = svcEvents[i];
  $('#svc-label').textContent = events[svcEvents[i]].title;
}
svcItems.forEach((li, i) => {
  li.addEventListener('mouseenter', () => desktop.matches && setService(i));
  $('button', li).addEventListener('click', () => setService(i));
  $('button', li).addEventListener('focus', () => desktop.matches && setService(i));
});
svcLink.addEventListener('click', () => {
  goToSlide(Number(svcLink.dataset.slide), 'auto');
  $('#events').scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
});

// Events carousel: scroll-snap track, prev/next, counter, progress bar and tabs
const track = $('#car-track');
const carTabs = $$('#carousel [role="tab"]');
let carIndex = 0;

function showSlide(i) {
  carIndex = i;
  $('#car-i').textContent = String(i + 1).padStart(2, '0');
  $('#car-bar').style.width = `${((i + 1) / slides.length) * 100}%`;
  carTabs.forEach((t, k) => t.setAttribute('aria-selected', String(k === i)));
  const tab = carTabs[i];
  const row = tab.parentElement;
  row.scrollTo({ left: tab.offsetLeft - row.clientWidth / 2 + tab.clientWidth / 2, behavior: 'smooth' });
}

function goToSlide(i, behavior = reducedMotion.matches ? 'auto' : 'smooth') {
  const n = (i + slides.length) % slides.length;
  track.scrollTo({ left: slides[n].offsetLeft - slides[0].offsetLeft, behavior });
}

$$('#carousel [data-car]').forEach((b) => b.addEventListener('click', () => goToSlide(carIndex + Number(b.dataset.car))));
carTabs.forEach((t) => t.addEventListener('click', () => goToSlide(Number(t.dataset.go))));
track.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') {
    e.preventDefault();
    goToSlide(carIndex + 1);
  }
  if (e.key === 'ArrowLeft') {
    e.preventDefault();
    goToSlide(carIndex - 1);
  }
});

// Work out the current slide from the scroll position (covers swipes too)
let carRaf = 0;
track.addEventListener(
  'scroll',
  () => {
    cancelAnimationFrame(carRaf);
    carRaf = requestAnimationFrame(() => {
      const step = slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : 1;
      const i = Math.round(track.scrollLeft / step);
      if (i !== carIndex && slides[i]) showSlide(i);
    });
  },
  { passive: true }
);
showSlide(0);

// Contact form
const form = $('#contact-form');
const statusEl = $('#form-status');
const submitBtn = $('button[type="submit"]', form);
const submitLabel = $('[data-label]', submitBtn);
const PHONE_LINK = '<a class="underline" href="tel:+251908310176">+251 908 310 176</a>';

const today = new Date();
today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
$('#eventDate', form).min = today.toISOString().slice(0, 10);

function showStatus(type, html) {
  const styles = {
    success: 'border-gold/40 bg-gold/10 text-cream',
    error: 'border-red-400/40 bg-red-500/10 text-red-100',
    info: 'border-cream/15 bg-deep/60 text-cream/85'
  };
  statusEl.className = `mt-5 rounded-md border px-4 py-3 text-sm leading-relaxed ${styles[type]}`;
  statusEl.innerHTML = html;
}

function escapeHtml(s) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function buildMailto(data, to) {
  const lines = [`Name: ${data.name}`, `Email: ${data.email}`, `Phone: ${data.phone}`, `Type of event: ${data.service}`];
  if (data.event_date) lines.push(`Date: ${data.event_date}`);
  if (data.guests) lines.push(`Guests: ${data.guests}`);
  lines.push('', data.message);
  const subject = `Inquiry: ${data.service} (${data.name})`;
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  if (!form.checkValidity()) {
    form.reportValidity();
    $(':invalid', form)?.focus();
    return;
  }

  const data = Object.fromEntries(new FormData(form).entries());
  if (data._gotcha) return;

  const endpoint = form.dataset.endpoint.trim();
  const to = form.dataset.email;
  const emailLink = `<a class="underline" href="mailto:${to}">${to}</a>`;

  // No form service configured: open the visitor's email app with the inquiry filled in
  if (!endpoint) {
    window.location.href = buildMailto(data, to);
    showStatus('info', `Your email app should open with the message ready to send. If it doesn't, email ${emailLink} or call ${PHONE_LINK}.`);
    return;
  }

  submitBtn.disabled = true;
  submitLabel.textContent = 'Sending…';
  try {
    const res = await fetch(endpoint, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    form.reset();
    const first = escapeHtml(data.name.trim().split(/\s+/)[0]);
    showStatus('success', `Thanks, ${first}. We got your message and will be in touch soon.`);
  } catch {
    showStatus('error', `The message didn't go through. Please call ${PHONE_LINK} or email ${emailLink}.`);
  } finally {
    submitBtn.disabled = false;
    submitLabel.textContent = 'Send message';
  }
});
