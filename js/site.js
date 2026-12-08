// Shared by the gallery and service pages: navbar, jump links, footer year and a full-size image viewer.
// The photos themselves are plain HTML in gallery.html (built by tools/build-gallery.py),
// so they work and get indexed even without this script.
(function () {
  // ── NAVBAR ──
  const navbar = document.getElementById('navbar');
  function updateNav() { navbar.classList.toggle('scrolled', window.scrollY > 20); }
  window.addEventListener('scroll', updateNav); updateNav();

  const ham = document.getElementById('hamburger');
  const drawer = document.getElementById('navDrawer');
  function setDrawer(open) {
    drawer.classList.toggle('open', open);
    ham.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', open);
    drawer.setAttribute('aria-hidden', !open);
  }
  ham.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
  drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
  window.addEventListener('resize', () => { if (window.innerWidth > 900) setDrawer(false); });

  // Jump links: scroll below the fixed navbar
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const t = document.querySelector(this.getAttribute('href'));
      if (!t) return;
      e.preventDefault();
      const top = t.getBoundingClientRect().top + window.scrollY - navbar.getBoundingClientRect().height - 16;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  document.getElementById('currentYear').textContent = new Date().getFullYear();

  // ── LIGHTBOX ──
  const items = Array.from(document.querySelectorAll('.gal-item'));
  const lightbox = document.getElementById('svcLightbox');
  const lbImg = document.getElementById('lbImg');
  const lbCounter = document.getElementById('lbCounter');
  const lbClose = document.getElementById('lbClose');
  let current = 0;
  let lastFocus = null;

  function show(idx) {
    current = (idx + items.length) % items.length;
    const img = items[current].querySelector('img');
    lbImg.style.opacity = '0';
    const pre = new Image();
    pre.onload = pre.onerror = function () {
      lbImg.src = items[current].getAttribute('href');
      lbImg.alt = img.alt;
      lbCounter.textContent = (current + 1) + ' / ' + items.length;
      requestAnimationFrame(() => { lbImg.style.transition = 'opacity 0.25s ease'; lbImg.style.opacity = '1'; });
    };
    pre.src = items[current].getAttribute('href');
  }
  function open(idx) {
    lastFocus = document.activeElement;
    show(idx);
    lightbox.classList.add('open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => lbClose.focus(), 50);
  }
  function close() {
    lightbox.classList.remove('open');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  items.forEach((a, i) => a.addEventListener('click', e => { e.preventDefault(); open(i); }));
  lbClose.addEventListener('click', close);
  document.getElementById('lbPrev').addEventListener('click', () => show(current - 1));
  document.getElementById('lbNext').addEventListener('click', () => show(current + 1));
  lightbox.addEventListener('click', e => { if (e.target === lightbox || e.target.classList.contains('lb-img-wrap')) close(); });
  document.addEventListener('keydown', e => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(current - 1);
    else if (e.key === 'ArrowRight') show(current + 1);
  });

  // Swipe on phones
  let startX = null;
  lightbox.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
  lightbox.addEventListener('touchend', e => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) show(current + (dx < 0 ? 1 : -1));
    startX = null;
  });
})();

/* ── WhatsApp links: on computers, open the chat in WhatsApp Web directly ──
   wa.me links open the WhatsApp app straight away on phones, but on a computer they
   show an extra "Open app / Continue to WhatsApp Web" page. Skip that page on computers. */
(function () {
  var ua = navigator.userAgent;
  var isPhoneOrTablet = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) ||
    (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPad asking for the desktop site
  if (isPhoneOrTablet) return;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="https://wa.me/"]');
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var link = new URL(a.href);
    var text = link.searchParams.get('text');
    var url = 'https://web.whatsapp.com/send?phone=' + link.pathname.slice(1) +
      (text ? '&text=' + encodeURIComponent(text) : '');
    e.preventDefault();
    window.open(url, '_blank', 'noopener');
  });
})();
