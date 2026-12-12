document.addEventListener('DOMContentLoaded', function () {
  document.getElementById('currentYear').textContent = new Date().getFullYear();
  // ── SERVICE GALLERY ──
  (function () {

    // Config
    const MAX_IMAGES = 10;
    const IMG_BASE = 'images/services/';
    const EXT = '.webp';
    const imageCache = {};

    // Helpers
    function slugify(name) {
      return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }

    function imgPath(slug, n) {
      return IMG_BASE + slug + '/' + n + EXT;
    }

    // Elements
    const modal = document.getElementById('svcModal');
    const modalPrev = document.getElementById('svcModalPrev');
    const modalNext = document.getElementById('svcModalNext');
    const modalName = document.getElementById('svcModalName');
    const modalBody = document.getElementById('svcModalBody');
    const modalClose = document.getElementById('svcModalClose');
    const modalFoot = document.getElementById('svcModalFoot');
    const modalPage = document.getElementById('svcModalPage');
    const lightbox = document.getElementById('svcLightbox');
    const lbImg = document.getElementById('lbImg');
    const lbCounter = document.getElementById('lbCounter');
    const lbClose = document.getElementById('lbClose');
    const lbPrev = document.getElementById('lbPrev');
    const lbNext = document.getElementById('lbNext');

    let currentImages = [];
    let currentIndex = 0;
    let currentServiceIndex = 0;

    // ── OPEN MODAL ──
    function openModal(cardEl, skipFocus) {
      const name = cardEl.querySelector('.svc-name').textContent.trim();
      const slug = slugify(name);

      // Reset all cards to collapsed state first
      serviceCards.forEach(c => c.setAttribute('aria-expanded', 'false'));

      // Mark this card as expanded
      cardEl.setAttribute('aria-expanded', 'true');

      modalName.textContent = name;
      const page = cardEl.dataset.page;
      modalFoot.hidden = !page;
      if (page) modalPage.href = page;
      modalBody.innerHTML = `
  <div style="display:flex;flex-direction:column;align-items:center;
justify-content:center;padding:4rem;gap:1rem;">
<div style="width:36px;height:36px;border:3px solid rgba(255,255,255,0.08);
  border-top-color:var(--accent);border-radius:50%;
  animation:spin 0.8s linear infinite;flex-shrink:0;"></div>
<div style="color:rgba(255,255,255,0.3);font-family:var(--ff-mono);
  font-size:0.72rem;letter-spacing:0.12em;">Please wait…</div>
  </div>`;
      modal.classList.add('open');
      document.body.style.overflow = 'hidden';

      // Move focus into modal for screen readers
      if (!skipFocus) setTimeout(() => modalClose.focus(), 100);

      loadImages(slug, name);
    }

    // ── OPEN MODAL BY INDEX ──
    function openModalByIndex(dir) {
      const visibleCards = serviceCards.filter(card => !card.classList.contains('hidden'));
      if (visibleCards.length === 0) return;

      const currentVisibleIndex = visibleCards.indexOf(serviceCards[currentServiceIndex]);
      const nextVisibleIndex = (currentVisibleIndex + dir + visibleCards.length) % visibleCards.length;
      const nextCard = visibleCards[nextVisibleIndex];

      currentServiceIndex = serviceCards.indexOf(nextCard);
      openModal(nextCard, true);
    }

    // ── LOAD IMAGES ──
    // Probes each numbered image (1.webp, 2.webp …) and collects the ones that exist
    let activeSlug = null;

    function loadImages(slug, name) {
      activeSlug = slug;

      if (imageCache[slug]) {
        if (activeSlug === slug) renderGrid(imageCache[slug], name);
        return;
      }

      const found = [];
      let probed = 0;
      const thisSlug = slug;

      for (let i = 1; i <= MAX_IMAGES; i++) {
        const src = imgPath(slug, i);
        const img = new Image();

        img.onload = function () {
          found.push({ index: i, src: src });
          probed++;
          if (probed === MAX_IMAGES) {
            imageCache[thisSlug] = found;
            if (activeSlug === thisSlug) renderGrid(found, name);
          }
        };

        img.onerror = function () {
          probed++;
          if (probed === MAX_IMAGES) {
            imageCache[thisSlug] = found;
            if (activeSlug === thisSlug) renderGrid(found, name);
          }
        };

        img.src = src;
      }
    }

    // ── RENDER GRID ──
    function renderGrid(found, name) {
      // Sort by number so they always appear in order
      found.sort((a, b) => a.index - b.index);
      currentImages = found.map(f => f.src);

      if (currentImages.length === 0) {
        modalBody.innerHTML = `
    <div class="svc-coming-soon">
      <i class="fas fa-images"></i>
      <h3>Coming Soon</h3>
      <p>We're preparing sample images for <strong style="color:#fff;">${name}</strong>. Check back soon!</p>
    </div>`;
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'svc-img-grid';

      currentImages.forEach((src, idx) => {
        const thumb = document.createElement('div');
        thumb.className = 'svc-img-thumb';
        thumb.setAttribute('role', 'button');
        thumb.setAttribute('tabindex', '0');
        thumb.setAttribute('aria-label', `View ${name} sample ${idx + 1}`);

        const img = document.createElement('img');
        img.src = src;
        img.alt = `${name} sample ${idx + 1}`;
        img.loading = 'lazy';

        thumb.appendChild(img);
        thumb.addEventListener('click', () => openLightbox(idx));
        thumb.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') openLightbox(idx); });
        grid.appendChild(thumb);
      });

      modalBody.innerHTML = '';
      modalBody.appendChild(grid);
    }

    // ── CLOSE MODAL ──
    function closeModal() {
      modal.classList.remove('open');
      document.body.style.overflow = '';
      currentImages = [];
      modalBody.innerHTML = '';

      // Reset all cards to collapsed state
      serviceCards.forEach(c => c.setAttribute('aria-expanded', 'false'));

      // Return focus to the card that opened the modal
      const lastCard = serviceCards[currentServiceIndex];
      if (lastCard) lastCard.focus();
    }

    window.addEventListener('pagehide', function () {
      document.body.style.overflow = '';
    });
    window.addEventListener('pageshow', function (e) {
      if (e.persisted) {
        document.body.style.overflow = '';
        modal.classList.remove('open');
        lightbox.classList.remove('open');
        document.getElementById('popup').style.display = 'none';
      }
    });

    // ── LIGHTBOX ──
    function openLightbox(idx) {
      currentIndex = idx;
      showLbImage();
      lightbox.classList.add('open');
      setTimeout(() => lbClose.focus(), 50);
    }

    function closeLightbox() {
      lightbox.classList.remove('open');
      const activeThumb = modalBody.querySelector('.svc-img-thumb:focus') || modalBody.querySelector('.svc-img-thumb');
      if (activeThumb) activeThumb.focus();
    }

    function showLbImage() {
      // Fade out smoothly first
      lbImg.style.transition = 'opacity 0.18s ease';
      lbImg.style.opacity = '0';

      const targetSrc = currentImages[currentIndex];
      const tempImg = new Image();

      tempImg.onload = function () {
        // Only swap src once the new image is fully loaded
        lbImg.src = targetSrc;
        lbImg.alt = 'Print sample ' + (currentIndex + 1) + ' - ' + (modalName.textContent || '');
        lbCounter.textContent = (currentIndex + 1) + ' / ' + currentImages.length;

        // Small delay lets the browser paint the new src before fading in
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            lbImg.style.transition = 'opacity 0.25s ease';
            lbImg.style.opacity = '1';
          });
        });
      };

      tempImg.onerror = function () {
        // If image fails to load, still restore opacity gracefully
        lbImg.style.opacity = '1';
      };

      tempImg.src = targetSrc;
    }

    function lbGo(dir) {
      currentIndex = (currentIndex + dir + currentImages.length) % currentImages.length;
      showLbImage();
    }

    // ── EVENT LISTENERS ──

    // Build navigable service list
    const serviceCards = Array.from(document.querySelectorAll('.svc-item')).filter(card => {
      return card.querySelector('.svc-name').textContent.trim() !== '& Much More!';
    });

    serviceCards.forEach(card => {
      const name = card.querySelector('.svc-name').textContent.trim();
      card.setAttribute('aria-label', `${name} - Click to view samples`);
      card.setAttribute('role', 'button');
      card.setAttribute('tabindex', '0');
      card.setAttribute('aria-expanded', 'false');
    });

    // Service cards — click to open
    serviceCards.forEach((card, idx) => {
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => {
        currentServiceIndex = idx;
        openModal(card);
      });
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          currentServiceIndex = idx;
          openModal(card);
        }
      });
    });

    // Modal prev/next
    modalPrev.addEventListener('click', () => openModalByIndex(-1));
    modalNext.addEventListener('click', () => openModalByIndex(1));

    // Modal close
    modalClose.addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    // Lightbox controls
    lbClose.addEventListener('click', closeLightbox);
    lbPrev.addEventListener('click', () => lbGo(-1));
    lbNext.addEventListener('click', () => lbGo(1));

    // Click outside lightbox image = close
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });

    // Keyboard
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        if (lightbox.classList.contains('open')) { closeLightbox(); return; }
        if (modal.classList.contains('open')) { closeModal(); return; }
      }
      if (lightbox.classList.contains('open')) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          if (document.activeElement) document.activeElement.blur();
          const isLeft = e.key === 'ArrowLeft';
          const btn = isLeft ? lbPrev : lbNext;
          btn.classList.add('kb-active');
          setTimeout(() => btn.classList.remove('kb-active'), 200);
          lbGo(isLeft ? -1 : 1);
        }
      } else if (modal.classList.contains('open')) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          if (document.activeElement) document.activeElement.blur();
          const isLeft = e.key === 'ArrowLeft';
          const btn = isLeft ? modalPrev : modalNext;
          btn.classList.add('kb-active');
          setTimeout(() => btn.classList.remove('kb-active'), 200);
          openModalByIndex(isLeft ? -1 : 1);
        }
      }
    });

    // Swipe support for mobile lightbox
    let touchStartX = 0;
    lightbox.addEventListener('touchstart', e => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
    lightbox.addEventListener('touchend', e => {
      const diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) > 50) lbGo(diff > 0 ? 1 : -1);
    });

  })();

  (function () { emailjs.init("vCKSc3VokDoZUjDKd"); })();

  document.getElementById('preloader').addEventListener('click', function () { this.classList.add('hidden'); });

  const navbar = document.getElementById('navbar');
  function updateNav() {
    navbar.classList.toggle('scrolled', window.scrollY > 20);
    const sections = document.querySelectorAll('section[id]');
    const links = document.querySelectorAll('.nav-links a[href^="#"]');
    let current = '';
    sections.forEach(s => { if (window.scrollY >= s.offsetTop - 90) current = s.id; });
    links.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', updateNav); updateNav();

  const ham = document.getElementById('hamburger');
  const drawer = document.getElementById('navDrawer');
  ham.addEventListener('click', function () {
    const open = drawer.classList.toggle('open');
    ham.classList.toggle('open', open);
    ham.setAttribute('aria-expanded', open);
    drawer.setAttribute('aria-hidden', !open);
  });
  drawer.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', function () {
      drawer.classList.remove('open'); ham.classList.remove('open');
      ham.setAttribute('aria-expanded', 'false');
    });
  });
  window.addEventListener('resize', function () { if (window.innerWidth > 900) { drawer.classList.remove('open'); ham.classList.remove('open'); } });

  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const t = document.querySelector(this.getAttribute('href'));
      if (t) {
        e.preventDefault();
        const navHeight = document.getElementById('navbar').getBoundingClientRect().height;
        window.scrollTo({ top: t.offsetTop - navHeight - 8, behavior: 'smooth' });
      }
    });
  });

  const revObs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        revObs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.reveal').forEach(el => revObs.observe(el));

  function animCount(el) {
    const target = parseInt(el.dataset.count);
    const duration = 1600;
    const frameRate = 16;
    const totalFrames = duration / frameRate;
    let frame = 0;

    const t = setInterval(() => {
      frame++;
      // Ease-out curve: starts fast, slows near the end
      const progress = 1 - Math.pow(1 - frame / totalFrames, 3);
      const val = Math.min(Math.round(target * progress), target);
      el.textContent = val + '+';
      if (frame >= totalFrames) {
        el.textContent = target + '+';
        clearInterval(t);
      }
    }, frameRate);
  }
  const cntObs = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.textContent = '0+';
        animCount(e.target);
        cntObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.5 });
  document.querySelectorAll('[data-count]').forEach(el => cntObs.observe(el));

  document.querySelectorAll('.ftab').forEach(tab => {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.ftab').forEach(t => t.classList.remove('active'));
      this.classList.add('active');
      const filter = this.dataset.filter;
      document.querySelectorAll('.svc-item').forEach(item => {
        item.classList.toggle('hidden', !(filter === 'all' || item.dataset.cat === filter || item.dataset.cat === 'all'));
      });

      // Reset modal index to first visible card after filter changes
      const firstVisible = serviceCards.find(card => !card.classList.contains('hidden'));
      if (firstVisible) {
        currentServiceIndex = serviceCards.indexOf(firstVisible);
      } else {
        currentServiceIndex = 0;
      }
    });
  });

  /* ── SLIDERS ("Our Work" and reviews) ──
     Endless loop, auto-slide (paused on hover), dots, arrows, and swipe or mouse drag.
     Uses the same class names as before (owl-stage, owl-item, owl-dots), so the styles still apply. */
  function makeSlider(root, o) {
    const n = root.children.length;
    const outer = document.createElement('div');
    const stage = document.createElement('div');
    const dots = document.createElement('div');
    outer.className = 'owl-stage-outer';
    stage.className = 'owl-stage';
    dots.className = 'owl-dots';
    const real = Array.from(root.children).map(function (el) {
      const item = document.createElement('div');
      item.className = 'owl-item';
      item.appendChild(el);
      return item;
    });
    outer.appendChild(stage);
    root.append(outer, dots);
    root.classList.add('owl-loaded');

    let per = 1, step = 0, index = 0, width = 0, timer = null, hovering = false;

    function perView() {
      let p = 1;
      Object.keys(o.responsive).forEach(function (bp) { if (window.innerWidth >= +bp) p = o.responsive[bp]; });
      return Math.min(p, n);
    }
    function copy(item) {
      const c = item.cloneNode(true);
      c.classList.add('cloned');
      c.setAttribute('aria-hidden', 'true');
      c.querySelectorAll('a, button').forEach(function (a) { a.tabIndex = -1; });
      return c;
    }
    function show(animate, offset) {
      stage.style.transition = animate ? 'transform ' + o.speed + 'ms ease' : 'none';
      stage.style.transform = 'translate3d(' + (-(index + per) * step + (offset || 0)) + 'px,0,0)';
      const page = Math.min(Math.floor((((index % n) + n) % n) / per), dots.children.length - 1);
      Array.from(dots.children).forEach(function (d, k) { d.classList.toggle('active', k === page); });
      Array.from(stage.children).forEach(function (c, k) {
        c.classList.toggle('active', k >= index + per && k < index + 2 * per);
      });
    }
    // After sliding onto a copy at either end, jump to the real card it copies, unseen.
    function settle() {
      if (index >= n || index < 0) {
        index = ((index % n) + n) % n;
        show(false);
        void stage.offsetWidth;
      }
    }
    function go(to) { settle(); index = to; show(true); }
    function next() { go(index + 1); }
    function prev() { go(index - 1); }
    function layout() {
      width = outer.clientWidth;
      per = perView();
      index = ((index % n) + n) % n;
      const before = real.slice(n - per).map(copy), after = real.slice(0, per).map(copy);
      stage.replaceChildren.apply(stage, before.concat(real, after));
      const w = (width - o.margin * (per - 1)) / per;
      step = w + o.margin;
      Array.from(stage.children).forEach(function (c) {
        c.style.width = w + 'px';
        c.style.marginRight = o.margin + 'px';
      });
      const pages = Math.ceil(n / per);
      dots.replaceChildren.apply(dots, Array.from({ length: pages }, function (_, k) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'owl-dot';
        b.setAttribute('aria-label', 'Show slide ' + (k * per + 1));
        b.appendChild(document.createElement('span'));
        b.addEventListener('click', function () { go(k * per); restart(); });
        return b;
      }));
      dots.hidden = pages < 2;
      show(false);
    }
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () {
        if (!hovering && !dragging && !document.hidden) next();
      }, o.autoplay);
    }

    stage.addEventListener('transitionend', function (e) { if (e.target === stage) settle(); });
    root.addEventListener('mouseenter', function () { hovering = true; });
    root.addEventListener('mouseleave', function () { hovering = false; });

    // Swipe (touch) and drag (mouse)
    let startX = null, startY = 0, dx = 0, dragging = false, swallowClick = false;
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      settle();
      startX = e.clientX; startY = e.clientY; dx = 0; dragging = false;
    });
    window.addEventListener('pointermove', function (e) {
      if (startX === null) return;
      dx = e.clientX - startX;
      if (!dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(e.clientY - startY)) {
        dragging = true;
        stage.classList.add('dragging');
      }
      if (dragging) show(false, dx);
    });
    function release() {
      if (startX === null) return;
      startX = null;
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('dragging');
      swallowClick = true;
      setTimeout(function () { swallowClick = false; }, 0);
      if (Math.abs(dx) > Math.min(60, step / 4)) {
        index += dx < 0 ? 1 : -1;
      }
      show(true);
      restart();
    }
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    stage.addEventListener('click', function (e) {
      if (swallowClick) { e.preventDefault(); e.stopPropagation(); }
    }, true);

    let resizeTimer;
    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () { if (outer.clientWidth !== width) layout(); }, 150);
    });

    layout();
    restart();
    return { next: function () { next(); restart(); }, prev: function () { prev(); restart(); } };
  }

  const portSlider = makeSlider(document.querySelector('.portfolio-carousel'), {
    margin: 16, speed: 250, autoplay: 3500,
    responsive: { 0: 1, 600: 2, 960: 3, 1200: 4 }
  });
  document.getElementById('portPrev').addEventListener('click', portSlider.prev);
  document.getElementById('portNext').addEventListener('click', portSlider.next);

  makeSlider(document.querySelector('.testimonials-carousel'), {
    margin: 20, speed: 700, autoplay: 4000,
    responsive: { 0: 1, 640: 2, 1024: 3 }
  });

  function showPopup(msg) {
    document.getElementById('popup-message').innerHTML = msg;
    document.getElementById('popup').style.display = 'flex';
    document.getElementById('popup-close').focus();
  }
  document.getElementById('popup-close').addEventListener('click', function () {
    document.getElementById('popup').style.display = 'none';
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && document.getElementById('popup').style.display === 'flex') {
      document.getElementById('popup').style.display = 'none';
    }
  });

  const form = document.getElementById('contactForm');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (document.getElementById('honeypot').value !== '') return;
      const btn = this.querySelector('.cf-submit');
      btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending…'; btn.disabled = true;
      emailjs.sendForm("service_uujq8h6", "template_0ir66g5", this)
        .then(() => {
          document.querySelector('.form-message').textContent = '✅ Message sent successfully!';
          document.querySelector('.form-message').className = 'form-message success';
          showPopup('✅ Your message has been sent successfully! We will get back to you soon.');
          form.reset();
          // Force clear all native validation states after reset
          form.querySelectorAll('input, textarea').forEach(field => {
            field.setCustomValidity('');
            field.blur();
          });
          btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
          btn.disabled = false;
        }, (err) => {
          document.querySelector('.form-message').textContent = '❌ Failed to send. Please try using WhatsApp or call us directly.';
          document.querySelector('.form-message').className = 'form-message error';

          // Show actionable popup with tappable links
          document.getElementById('popup-message').innerHTML = `
<span style="font-size:1.4rem;">❌</span><br><br>
Message failed to send.<br>
<span style="font-size:0.9rem;font-weight:400;color:var(--muted);">Please reach us directly:</span><br><br>
<a href="https://wa.me/919848179981" 
   style="display:inline-flex;align-items:center;gap:6px;background:#25D366;color:#fff;
          padding:0.6rem 1.4rem;border-radius:4px;font-weight:600;font-size:0.9rem;
          text-decoration:none;margin-bottom:8px;">
  <i class="fab fa-whatsapp"></i> WhatsApp Us
</a><br>
<a href="tel:+919848179981"
   style="display:inline-flex;align-items:center;gap:6px;color:var(--accent);
          font-weight:600;font-size:0.9rem;text-decoration:none;">
  <i class="fas fa-phone-alt"></i> +91 98481 79981
</a>
  `;
          document.getElementById('popup').style.display = 'flex';
          document.getElementById('popup-close').focus();

          btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
          btn.disabled = false;
          console.error('EmailJS error:', err);
        });
    });
  }

  (function () {
    function track(sel, name) { document.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => { if (typeof gtag === 'function') gtag('event', name, { event_category: 'engagement', event_label: el.textContent || el.href }); })); }
    track("a[href^='tel:']", 'phone_click'); track("a[href^='mailto:']", 'email_click');
    track("a[href*='wa.me']", 'whatsapp_click'); track("a[href*='facebook.com']", 'facebook_click');
    track("a[href*='instagram.com']", 'instagram_click'); track("a[href*='g.page']", 'reviews_click');
    track(".wa-float", 'whatsapp_float_click');
  })();
});

/* ── HERO: stack of real-work sample cards ── */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Every few seconds the front card slides away and goes to the back.
  // Visitors can also pick a card with the service buttons, the arrows or a swipe;
  // the rotation then waits until they have left it alone for RESUME_AFTER.
  const stack = document.querySelector('.hs-stack');
  if (stack) {
    const DELAY = 3500;          // time each card stays in front
    const RESUME_AFTER = 4000;   // after a visitor picks a card, wait this long before rotating again
    const cards = Array.from(stack.querySelectorAll('.hs-card'));
    const chips = Array.from(document.querySelectorAll('.hs-chip'));
    let front = 0;
    let waiting = false; // a visitor just picked a card: hold it for a while
    let paused = false;  // mouse or keyboard focus is on the stack
    let timer = null;
    let waitTimer = null;

    const place = () => cards.forEach((card, i) => {
      const pos = (i - front + cards.length) % cards.length;
      card.dataset.pos = pos < 3 ? pos : 3;
    });

    const markChip = () => chips.forEach(chip => {
      const on = Number(chip.dataset.card) === front;
      chip.classList.toggle('is-active', on);
      chip.classList.remove('is-timing');
      if (on && !waiting && !paused && !reduceMotion) {
        void chip.offsetWidth; // restart the fill animation
        chip.classList.add('is-timing');
      }
    });

    const schedule = () => {
      clearTimeout(timer);
      markChip();
      if (waiting || paused || reduceMotion || cards.length < 2) return;
      timer = setTimeout(() => {
        if (document.hidden || !stack.offsetParent) return schedule();
        goTo((front + 1) % cards.length, 1);
      }, DELAY);
    };

    // dir 1: front card slides away to the back. dir -1: the chosen card slides in from the side.
    const goTo = (i, dir) => {
      if (i === front) return;
      const leaving = cards[front];
      if (dir < 0) {
        const incoming = cards[i];
        incoming.style.transition = 'none';
        incoming.dataset.pos = 'out';
        void incoming.offsetWidth;
        incoming.style.transition = '';
        front = i;
        place();
      } else {
        front = i;
        place();
        leaving.dataset.pos = 'out';
        setTimeout(place, 700);
      }
      schedule();
    };

    // The visitor picked a card: hold it, then rotate again once they leave it alone.
    // The fill on the button starts DELAY before the next card, so they see it coming.
    const pick = (i, dir) => {
      waiting = true;
      clearTimeout(waitTimer);
      waitTimer = setTimeout(() => { waiting = false; schedule(); }, RESUME_AFTER - DELAY);
      goTo(i, dir);
    };
    const step = (dir) => pick((front + dir + cards.length) % cards.length, dir);

    chips.forEach(chip => chip.addEventListener('click', () => {
      const i = Number(chip.dataset.card);
      pick(i, i > front ? 1 : -1);
    }));
    stack.querySelector('.hs-prev')?.addEventListener('click', () => step(-1));
    stack.querySelector('.hs-next')?.addEventListener('click', () => step(1));

    // Swipe on phones: left = next, right = previous. A swipe doesn't open the card's link.
    let startX = 0, startY = 0, swiped = false;
    stack.addEventListener('touchstart', (e) => {
      startX = e.touches[0].clientX; startY = e.touches[0].clientY; swiped = false;
    }, { passive: true });
    stack.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        swiped = true;
        step(dx < 0 ? 1 : -1);
      }
    }, { passive: true });
    stack.addEventListener('click', (e) => {
      if (swiped && e.target.closest('.hs-card')) { e.preventDefault(); swiped = false; }
    });

    const setPaused = (p) => { paused = p; schedule(); };
    stack.addEventListener('mouseenter', () => setPaused(true));
    stack.addEventListener('mouseleave', () => setPaused(false));
    stack.addEventListener('focusin', () => setPaused(true));
    stack.addEventListener('focusout', () => setPaused(false));

    place();
    schedule();
  }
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
