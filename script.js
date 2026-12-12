document.addEventListener('DOMContentLoaded', () => {

  // ===== Navigation, Scroll & Retour en haut =====
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');
  const contactPanel = document.getElementById('contact');
  const whyContact = document.querySelector('.why-section__closing');

  let scrollTicking = false;
  function onScroll() {
    navbar?.classList.toggle('is-scrolled', window.scrollY > 24);
    const contactRect = contactPanel?.getBoundingClientRect();
    const onContact = contactRect && contactRect.top < window.innerHeight / 2 && contactRect.bottom > window.innerHeight / 2;
    const whyContactRect = whyContact?.getBoundingClientRect();
    const onWhyContact = whyContactRect && whyContactRect.top < window.innerHeight && whyContactRect.bottom > 0;
    backToTop?.classList.toggle('visible', window.scrollY > 500 && !onContact && !onWhyContact);
    scrollTicking = false;
  }
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      requestAnimationFrame(onScroll);
      scrollTicking = true;
    }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  backToTop?.addEventListener('click', () => window.scrollTo(0, 0));

  // ===== Menu mobile =====
  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');

  if (hamburger && navLinks) {
    function toggleMenu(open) {
      const isOpen = open !== undefined ? open : !navLinks.classList.contains('open');
      navLinks.classList.toggle('open', isOpen);
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      document.body.style.overflow = isOpen ? 'hidden' : '';
    }

    hamburger.addEventListener('click', () => toggleMenu());
    // Garder le menu en place jusqu'au changement de document.
    navLinks.addEventListener('click', event => {
      const link = event.target.closest('a[href]');
      if (link && link.origin === location.origin && link.pathname === location.pathname &&
          link.search === location.search) toggleMenu(false);
    });
    window.addEventListener('pageshow', event => {
      if (event.persisted) toggleMenu(false);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        toggleMenu(false);
        hamburger.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.matchMedia('(min-width: 64rem)').matches) toggleMenu(false);
    });
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const gallery = document.querySelector('.hero-gallery');
  if (gallery) {
    const media = gallery.closest('figure');
    const slides = [...media.querySelectorAll('.hero__slide')];
    const choices = [...gallery.querySelectorAll('.hero-gallery__choices button')];
    const play = gallery.querySelector('.hero-gallery__play');
    let automatic = !reducedMotion.matches;
    let inView = false;
    let current = 0;
    let request = 0;
    let timer;

    function schedule() {
      clearTimeout(timer);
      play.setAttribute('aria-pressed', String(automatic));
      if (automatic && inView && !document.hidden) {
        timer = setTimeout(() => show((current + 1) % slides.length), 5000);
      }
    }

    async function show(index) {
      const token = ++request;
      clearTimeout(timer);
      const img = slides[index].querySelector('img');
      try {
        img.loading = 'eager';
        await img.decode();
      } catch {
        if (token === request) { automatic = false; schedule(); }
        return;
      }
      if (token !== request) return;
      current = index;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-current', i === index);
        choices[i].setAttribute('aria-pressed', String(i === index));
      });
      schedule();
    }

    choices.forEach((button, index) => button.addEventListener('click', () => {
      automatic = false;
      show(index);
    }));
    play.addEventListener('click', () => {
      ++request;
      automatic = !automatic;
      schedule();
    });
    gallery.addEventListener('focusin', event => {
      if (event.target.matches(':focus-visible')) {
        ++request;
        automatic = false;
        schedule();
      }
    });
    reducedMotion.addEventListener('change', () => {
      ++request;
      automatic = !reducedMotion.matches && !gallery.contains(document.activeElement);
      schedule();
    });
    document.addEventListener('visibilitychange', () => { ++request; schedule(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) ++request;
        schedule();
      }, { threshold: .2 }).observe(media);
    } else {
      automatic = false;
      inView = true;
    }
    gallery.hidden = false;
    schedule();
  }

  // ===== Scroll-Spy (page d'accueil) =====
  const home = document.documentElement.classList.contains('site-home');
  const main = document.querySelector('main');
  const menuLinks = Array.from(document.querySelectorAll('.nav__link[href^="#"]'));

  function markSection(id) {
    menuLinks.forEach(link => {
      const current = link.hash.slice(1) === id;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }

  function selectedSection() {
    return main?.querySelector(':scope > section:is(:target, [data-entry], :has(:target))');
  }
  function selectDestination() {
    const section = selectedSection();
    if (!section) return;
    markSection(section.id);
    if (section.matches(':target')) window.scrollTo(0, 0);
  }
  if (home) {
    window.addEventListener('hashchange', selectDestination);
    selectDestination();
  }

  // Start each sequence when its target actually enters the viewport. A repeat
  // visit, or an explicit replay, has the same timing as a direct link.
  const services = document.getElementById('services');
  const replay = services?.querySelector('.services-replay');
  if (replay && typeof Element.prototype.animate === 'function') {
    const grid = services.querySelector('.services__grid');
    const rules = main.querySelectorAll('.section__rule');
    const effectId = 'section-entrance';
    const pending = new Set();

    function playEntrance(target, manual = false) {
      if (!target || (!manual && reducedMotion.matches)) return;
      if (document.hidden) { pending.add(target); return; }
      const cards = target === grid;
      const items = cards ? [...grid.children].filter(card => card.getClientRects().length) : [target];
      items.forEach((item, i) => {
        item.getAnimations().filter(animation => animation.id === effectId).forEach(animation => animation.cancel());
        let start = cards ? { opacity: .08, transform: 'translateY(20px)' } : { transform: 'scaleX(0)' };
        if (reducedMotion.matches) start = { opacity: .25 };
        if (cards && item.matches(':focus-within')) return;
        item.animate([start, { opacity: 1, transform: 'none' }], {
          id: effectId, duration: cards ? 680 : 1100, delay: cards ? 100 + i * 320 : 80,
          easing: cards ? 'cubic-bezier(.22,.7,.25,1)' : 'ease-in-out', fill: 'backwards'
        });
      });
    }

    function replaySection(section, manual) {
      playEntrance(section.querySelector('.section__rule'), manual);
      if (section === services) playEntrance(grid, manual);
    }

    // Start direct links before paint. The observer handles scrolling on the home page.
    function openSection() {
      pending.clear();
      const section = selectedSection();
      if (section) replaySection(section, false);
    }
    window.addEventListener('hashchange', openSection);
    replay.hidden = false;
    openSection();
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(({target, isIntersecting}) => {
          if (selectedSection()) return;
          if (isIntersecting) playEntrance(target);
          else pending.delete(target);
        });
      });
      [...rules, grid].forEach(target => observer.observe(target));
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      pending.forEach(target => playEntrance(target));
      pending.clear();
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) document.getAnimations().filter(animation => animation.id === effectId).forEach(animation => animation.cancel());
    });
    replay.addEventListener('click', () => replaySection(services, true));
    menuLinks.forEach(link => link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hash !== location.hash) return;
      const section = document.getElementById(link.hash.slice(1));
      if (section) replaySection(section, false);
    }));
  }

  if (home && main && 'IntersectionObserver' in window) {
    const navObserver = new IntersectionObserver(entries => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible && !selectedSection()) markSection(visible.target.id);
    }, { rootMargin: '-25% 0px -55% 0px', threshold: [0, 0.2, 0.5] });

    main.querySelectorAll(':scope > section[id]').forEach(section => navObserver.observe(section));
  }

// Each catalogue opens on its first sheet. The fragment also identifies a
  // sheet when arriving from an offer, a bookmark or the browser history.
  document.querySelectorAll('[data-catalog]').forEach(catalog => {
    const index = catalog.querySelector('.detail-index');
    const links = Array.from(index.querySelectorAll('a[href^="#"]'));
    const entries = links.map(link => document.getElementById(link.hash.slice(1)));
    if (!links.length || entries.some(entry => !catalog.contains(entry))) return;

    const picker = document.createElement('select');
    picker.className = 'catalog-picker';
    picker.setAttribute('data-i18n', index.dataset.i18n);
    picker.setAttribute('data-i18n-attr', 'aria-label');
    picker.setAttribute('aria-label', index.getAttribute('aria-label'));
    links.forEach(link => {
      const option = new Option(link.textContent, link.hash);
      option.dataset.i18n = link.dataset.i18n;
      picker.add(option);
    });
    index.after(picker);

    function selectEntry() {
      const target = document.getElementById(location.hash.slice(1));
      const position = entries.findIndex(entry => entry.contains(target));
      const selected = position < 0 ? 0 : position;
      entries.forEach((entry, i) => {
        entry.toggleAttribute('data-selected', i === selected);
        if (i === selected) links[i].setAttribute('aria-current', 'location');
        else links[i].removeAttribute('aria-current');
      });
      picker.selectedIndex = selected;
      catalog.setAttribute('data-catalog-ready', '');
      // Keep the choices in view when opening a sheet by name.
      if (position >= 0) catalog.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    function openEntry(hash) {
      if (location.hash !== hash) history.pushState(null, '', hash);
      selectEntry();
    }

    // Select before the browser tries to scroll to an inactive sheet.
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const link = event.target.closest('a[href^="#"]');
      if (!link || !links.some(item => item.hash === link.hash)) return;
      event.preventDefault();
      openEntry(link.hash);
      if (!index.contains(link)) {
        const heading = catalog.querySelector('[data-selected] h3');
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
    });
    picker.addEventListener('change', () => openEntry(picker.value));
    window.addEventListener('hashchange', selectEntry);
    // On a deep link the initial native fragment scroll can run after DOMContentLoaded.
    window.addEventListener('pageshow', event => {
      if (!event.persisted) requestAnimationFrame(selectEntry);
    }, { once: true });
    selectEntry();
  });

  // ===== Skip link focus =====
  document.querySelector('.skip-link')?.addEventListener('click', event => {
    event.preventDefault();
    const scope = selectedSection() || main;
    const heading = scope?.querySelector('h1, h2, h3') || scope;
    if (!heading) return;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: 'start' });
  });

  // ===== Captures des applications (Modale Accueil) =====
  const applicationPreview = document.getElementById('application-preview');
  const previewLink = document.getElementById('application-preview-link');
  if (previewLink && typeof applicationPreview?.showModal === 'function') {
    const choices = applicationPreview.querySelectorAll('[aria-controls]');

    function selectCapture(selected) {
      choices.forEach(choice => {
        const active = choice === selected;
        const panel = document.getElementById(choice.getAttribute('aria-controls'));
        choice.setAttribute('aria-pressed', String(active));
        if (panel) panel.hidden = !active;
        if (active && panel) {
          const frame = panel.querySelector('.app-preview__frame');
          if (frame && !frame.scrollLeft) frame.scrollLeft = frame.scrollWidth * 0.12;
        }
      });
    }

    previewLink.setAttribute('aria-haspopup', 'dialog');
    previewLink.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      applicationPreview.showModal();
      selectCapture(applicationPreview.querySelector('[aria-pressed="true"]'));
    });
    choices.forEach(choice => choice.addEventListener('click', () => selectCapture(choice)));
    applicationPreview.addEventListener('click', event => {
      if (event.target === applicationPreview) applicationPreview.close();
    });
  }

  // ===== Lightbox des captures (Page Développement Web) =====
  const zoomLinks = Array.from(document.querySelectorAll('.web-shot figcaption a, .web-hero__proof figcaption > a, .web-shot__phone'));
  if (zoomLinks.length && typeof HTMLDialogElement === 'function') {
    const lightbox = document.createElement('dialog');
    lightbox.className = 'app-preview on-ink';
    lightbox.setAttribute('aria-labelledby', 'lightbox-title');
    lightbox.innerHTML = `
      <div class="app-preview__header">
        <h2 id="lightbox-title"></h2>
        <form method="dialog"><button type="submit" class="btn btn--ghost" autofocus></button></form>
      </div>
      <div class="app-preview__frame lightbox-frame">
        <img alt="">
      </div>
    `;
    document.body.appendChild(lightbox);
    const lbTitle = lightbox.querySelector('#lightbox-title');
    const lbClose = lightbox.querySelector('button');
    const lbImg = lightbox.querySelector('img');

    function syncLightboxLabels() {
      lbClose.textContent = window.I18N?.__('services.preview.close') || 'Fermer';
    }
    syncLightboxLabels();
    window.I18N?.onLanguageChange(syncLightboxLabels);

    zoomLinks.forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const figure = link.closest('figure');
        const sourceImg = link.querySelector('img') || figure?.querySelector('img');
        const caption = figure?.querySelector('figcaption span')?.textContent?.trim()
          || figure?.querySelector('.web-hero__caption')?.textContent?.trim()
          || sourceImg?.alt
          || '';
        lbImg.src = link.href;
        lbImg.alt = sourceImg?.alt || caption;
        lbTitle.textContent = caption;
        lightbox.showModal();
      });
    });

    lightbox.addEventListener('click', event => {
      if (event.target === lightbox) lightbox.close();
    });
  }

  // ===== Animations d'apparition & Indicateurs KPI =====
  const kpiNumbers = document.querySelectorAll('.kpi__num');

  function formatKpi(value, decimals) {
    const lang = window.I18N?.currentLang === 'en' ? 'en-GB' : 'fr-FR';
    return value.toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function animateKpi(el) {
    const target = parseFloat(el.dataset.target);
    const decimals = parseInt(el.dataset.decimal, 10) || 0;
    if (isNaN(target)) return;
    if (reducedMotion.matches || !('IntersectionObserver' in window)) {
      el.textContent = formatKpi(target, decimals);
      el.dataset.animated = '1';
      return;
    }
    if (el.dataset.animated) return;
    el.dataset.animated = '1';
    const duration = 900;
    const start = performance.now();
    function tick(now) {
      const progress = reducedMotion.matches ? 1 : Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = formatKpi(target * eased, decimals);
      if (progress < 1) requestAnimationFrame(tick);
      else el.textContent = formatKpi(target, decimals);
    }
    requestAnimationFrame(tick);
  }

  window.I18N?.onLanguageChange(() => {
    kpiNumbers.forEach(el => {
      el.textContent = formatKpi(parseFloat(el.dataset.target), parseInt(el.dataset.decimal, 10) || 0);
    });
  });

  const revealTargets = document.querySelectorAll('.reveal, .kpi');
  if ('IntersectionObserver' in window) {
    const revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        const kpiNum = entry.target.querySelector('.kpi__num');
        if (kpiNum) animateKpi(kpiNum);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    revealTargets.forEach(el => revealObserver.observe(el));
  } else {
    revealTargets.forEach(el => el.classList.add('is-visible'));
    kpiNumbers.forEach(animateKpi);
  }

  // ===== Toast =====
  function showToast(message, type) {
    document.querySelector('.toast')?.remove();
    const toast = document.createElement('div');
    toast.className = 'toast toast--' + type;
    toast.setAttribute('role', 'alert');
    toast.textContent = message;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('toast--visible'));
    setTimeout(() => {
      toast.classList.remove('toast--visible');
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  }

  // ===== GA — liens de contact =====
  document.querySelectorAll('.contact__links a').forEach(el => {
    el.addEventListener('click', function () {
      if (typeof gtag !== 'function') return;
      const href = this.getAttribute('href') || '';
      if (href.startsWith('tel:+221')) {
        gtag('event', 'phone_click_sn', { event_category: 'Contact', event_label: 'Téléphone Sénégal' });
      } else if (href.startsWith('tel:+33')) {
        gtag('event', 'phone_click_fr', { event_category: 'Contact', event_label: 'Téléphone France' });
      } else if (href.startsWith('mailto:')) {
        gtag('event', 'email_click', { event_category: 'Contact', event_label: 'Email cliqué' });
      }
    });
  });

  // ===== Formulaire de contact =====
  const form = document.getElementById('contactForm');
  if (!form) return;

  const mobileQuery = window.matchMedia('(max-width: 899px)');
  const prenomInput = document.getElementById('prenom');
  const nomInput = document.getElementById('nom');
  const emailInput = document.getElementById('email');
  const telephoneInput = document.getElementById('telephone');
  const subjectInput = document.getElementById('subject');
  const messageInput = document.getElementById('message');
  const prenomError = document.getElementById('prenomError');
  const nomError = document.getElementById('nomError');
  const emailError = document.getElementById('emailError');
  const telephoneError = document.getElementById('telephoneError');
  const subjectError = document.getElementById('subjectError');
  const messageError = document.getElementById('messageError');
  const submitBtn = document.getElementById('submitBtn');
  const submitLabel = submitBtn.querySelector('.btn__text');

  const charCounter = document.getElementById('charCounter');
  const MAX_CHARS = 2000;

  updateCharCounter();

  function setFieldState(input, errorEl, isValid, message) {
    input.classList.remove('error', 'success');
    input.removeAttribute('aria-invalid');
    errorEl.textContent = '';
    if (isValid === true) {
      input.classList.add('success');
    } else if (isValid === false) {
      input.classList.add('error');
      input.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
    }
  }

  function validatePrenom() {
    const val = prenomInput.value.trim();
    if (val.length === 0) { setFieldState(prenomInput, prenomError, null); return null; }
    if (val.length < 2) { setFieldState(prenomInput, prenomError, false, (window.I18N?.__('validation.firstname.required') || 'Le prénom doit contenir au moins 2 caractères')); return false; }
    if (val.length > 50) { setFieldState(prenomInput, prenomError, false, (window.I18N?.__('validation.firstname.max') || 'Le prénom ne peut pas dépasser 50 caractères')); return false; }
    setFieldState(prenomInput, prenomError, true);
    return true;
  }

  function validateNom() {
    const val = nomInput.value.trim();
    if (val.length === 0) { setFieldState(nomInput, nomError, null); return null; }
    if (val.length < 2) { setFieldState(nomInput, nomError, false, (window.I18N?.__('validation.lastname.required') || 'Le nom doit contenir au moins 2 caractères')); return false; }
    if (val.length > 50) { setFieldState(nomInput, nomError, false, (window.I18N?.__('validation.lastname.max') || 'Le nom ne peut pas dépasser 50 caractères')); return false; }
    setFieldState(nomInput, nomError, true);
    return true;
  }

  function validateEmail() {
    const val = emailInput.value.trim();
    if (val.length === 0) { setFieldState(emailInput, emailError, null); return null; }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) { setFieldState(emailInput, emailError, false, (window.I18N?.__('validation.email.invalid') || 'Email invalide (ex: nom@domaine.com)')); return false; }
    setFieldState(emailInput, emailError, true);
    return true;
  }

  function validateTelephone() {
    const val = telephoneInput.value.trim();
    if (val.length === 0) { setFieldState(telephoneInput, telephoneError, null); return null; }
    const phoneRegex = /^[+]?[\d\s\-().]{6,20}$/;
    if (!phoneRegex.test(val)) { setFieldState(telephoneInput, telephoneError, false, (window.I18N?.__('validation.phone.invalid') || 'Numéro de téléphone invalide')); return false; }
    setFieldState(telephoneInput, telephoneError, true);
    return true;
  }

  function validateSubject() {
    const val = subjectInput.value.trim();
    if (val.length === 0) { setFieldState(subjectInput, subjectError, null); return null; }
    if (val.length > 200) { setFieldState(subjectInput, subjectError, false, (window.I18N?.__('validation.subject.max') || 'Le sujet ne peut pas dépasser 200 caractères')); return false; }
    setFieldState(subjectInput, subjectError, true);
    return true;
  }

  function validateMessage() {
    const val = messageInput.value.trim();
    if (val.length === 0) { setFieldState(messageInput, messageError, null); return null; }
    if (val.length < 10) { setFieldState(messageInput, messageError, false, (window.I18N?.__('validation.message.required') || 'Le message doit contenir au moins 10 caractères')); return false; }
    if (val.length > 2000) { setFieldState(messageInput, messageError, false, (window.I18N?.__('validation.message.max') || 'Le message ne peut pas dépasser 2000 caractères')); return false; }
    setFieldState(messageInput, messageError, true);
    return true;
  }

  [
    [prenomInput, validatePrenom],
    [nomInput, validateNom],
    [emailInput, validateEmail],
    [telephoneInput, validateTelephone],
    [subjectInput, validateSubject],
    [messageInput, validateMessage],
  ].forEach(([input, validate]) => {
    input.addEventListener('blur', validate);
    input.addEventListener('input', function () {
      if (this.classList.contains('error') || this.classList.contains('success')) validate();
    });
  });

  messageInput.addEventListener('input', function () {
    updateCharCounter();
    if (mobileQuery.matches) autoResize(this);
  });

  function updateCharCounter() {
    if (!charCounter) return;
    const remaining = MAX_CHARS - messageInput.value.length;
    charCounter.textContent = remaining;
    charCounter.classList.remove('form__char-counter--warn', 'form__char-counter--danger');
    if (remaining <= 20) charCounter.classList.add('form__char-counter--danger');
    else if (remaining <= 100) charCounter.classList.add('form__char-counter--warn');
  }

  function autoResize(el) {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  }

  function setLoading(loading) {
    submitLabel.textContent = loading
      ? (window.I18N?.__('form.sending') || 'Envoi en cours...')
      : (window.I18N?.__('form.send') || 'Envoyer');
    submitBtn.disabled = loading;
  }

  function clearForm() {
    form.reset();
    [prenomInput, nomInput, emailInput, telephoneInput, subjectInput, messageInput].forEach(el => {
      el.classList.remove('success', 'error');
      el.removeAttribute('aria-invalid');
    });
    [prenomError, nomError, emailError, telephoneError, subjectError, messageError].forEach(el => el.textContent = '');
    updateCharCounter();
    messageInput.style.height = '';
  }

  function showConfirmation(bannerHtml) {
    const banner = document.createElement('div');
    banner.className = 'form-banner';
    banner.setAttribute('role', 'status');
    banner.innerHTML = bannerHtml;
    submitBtn.closest('.form__foot').before(banner);
    setTimeout(() => { banner.classList.add('form-banner--hide'); setTimeout(() => banner.remove(), 400); }, 8000);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const isPrenomValid = validatePrenom();
    const isNomValid = validateNom();
    const isEmailValid = validateEmail();
    const isTelephoneValid = validateTelephone();
    const isSubjectValid = validateSubject();
    const isMessageValid = validateMessage();

    const __t = (k, fb) => window.I18N?.__(k) || fb;
    if (!isPrenomValid || !isNomValid || !isEmailValid || isTelephoneValid === false || !isSubjectValid || !isMessageValid) {
      if (prenomInput.classList.contains('error')) {
        prenomInput.focus();
        showToast(__t('toast.firstname', 'Veuillez remplir votre prénom'), 'error');
      } else if (nomInput.classList.contains('error')) {
        nomInput.focus();
        showToast(__t('toast.lastname', 'Veuillez remplir votre nom'), 'error');
      } else if (emailInput.classList.contains('error')) {
        emailInput.focus();
        showToast(__t('toast.email', 'Veuillez remplir votre email'), 'error');
      } else if (telephoneInput.classList.contains('error')) {
        telephoneInput.focus();
        showToast(__t('toast.phone', 'Numéro de téléphone invalide'), 'error');
      } else if (subjectInput.classList.contains('error')) {
        subjectInput.focus();
        showToast(__t('toast.subject', 'Veuillez remplir le sujet'), 'error');
      } else if (messageInput.classList.contains('error')) {
        messageInput.focus();
        showToast(__t('toast.message', 'Veuillez remplir votre message'), 'error');
      } else {
        const req = __t('toast.required', 'Veuillez remplir tous les champs obligatoires');
        if (!prenomInput.value.trim()) {
          prenomInput.focus();
        } else if (!nomInput.value.trim()) {
          nomInput.focus();
        } else if (!emailInput.value.trim()) {
          emailInput.focus();
        } else if (!subjectInput.value.trim()) {
          subjectInput.focus();
        } else {
          messageInput.focus();
        }
        showToast(req, 'error');
      }
      form.classList.add('shake');
      setTimeout(() => form.classList.remove('shake'), 500);
      return;
    }

    setLoading(true);

    const prenom = prenomInput.value.trim();
    const nom = nomInput.value.trim();
    const email = emailInput.value.trim();
    const telephone = telephoneInput.value.trim();
    const sujet = subjectInput.value.trim() || (window.I18N?.__('form.subject') || 'Nouveau message');
    const message = messageInput.value.trim();
    const fromName = `${prenom} ${nom}`;

    const WORKER_API  = window.WORKER_API_URL  || '';
    const WEB3FORMS_KEY = window.WEB3FORMS_KEY || '';

    function buildApiPayload() {
      return { prenom, nom, email, telephone, sujet, message, botcheck: !!form.querySelector('[name="botcheck"]')?.checked };
    }

    async function readJson(r) {
      const type = (r.headers.get('content-type') || '').toLowerCase();
      if (!type.includes('application/json')) return null;
      try { return await r.json(); } catch { return null; }
    }

    let ok = false;

    if (!ok && WORKER_API) {
      try {
        const r = await fetch(WORKER_API, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildApiPayload()),
          signal: AbortSignal.timeout(15000)
        });
        const d = await readJson(r);
        if (d && d.success) ok = true;
      } catch (e) { console.warn('Worker API failed:', e); }
    }

    if (!ok && WEB3FORMS_KEY) {
      try {
        const params = new URLSearchParams({
          access_key: WEB3FORMS_KEY,
          subject: '[IMMEIT - Demande] ' + sujet,
          from_name: fromName,
          email,
          Prenom: prenom,
          Nom: nom,
          Telephone: telephone,
          Sujet: sujet,
          Message: message
        });
        if (form.querySelector('[name="botcheck"]')?.checked) params.append('botcheck', 'true');
        const r = await fetch('https://api.web3forms.com/submit', {
          method: 'POST',
          headers: { 'Accept': 'application/json' },
          body: params,
          signal: AbortSignal.timeout(15000)
        });
        const d = await readJson(r);
        if (r.ok && d && d.success) ok = true;
        else console.warn('Web3Forms failed:', r.status, d && d.message);
      } catch (e) { console.warn('Web3Forms failed:', e); }
    }

    if (ok) {
      setLoading(false);
      showConfirmation(window.I18N?.__('toast.success') || 'Message envoyé avec succès ! Nous vous répondrons sous 24h.');
      clearForm();
      if (typeof gtag === 'function') gtag('event', 'generate_lead', { value: 1, currency: 'EUR', event_category: 'Contact', event_label: sujet, subject: sujet, lead_source: 'Formulaire site web' });
      return;
    }

    const mailBody = `Prénom: ${prenom}\nNom: ${nom}\nEmail: ${email}\nTéléphone: ${telephone}\nSujet: ${sujet}\n\n${message}`;
    window.location.href = 'mailto:contact@immeit.com'
      + '?subject=' + encodeURIComponent('[IMMEIT - Demande] ' + sujet)
      + '&body='   + encodeURIComponent(mailBody);

    setLoading(false);
    showConfirmation((window.I18N?.__('toast.fallback') || 'Votre logiciel de messagerie va s\'ouvrir avec le message pré-rempli. Sinon, écrivez-nous à ') + '<a href="mailto:contact@immeit.com">contact@immeit.com</a>');
  });

});

// Lay out the selected destination in complete, readable groups on short screens.
// Wider layouts and the continuous service catalogue use their native document flow.
document.addEventListener('DOMContentLoaded', () => {
  const main = document.querySelector('main');
  const header = document.getElementById('navbar');
  if (!main || !header || main.classList.contains('service-page')) return;

  const controls = document.createElement('nav');
  controls.className = 'reader-controls';
  controls.innerHTML = '<button type="button"></button><output aria-live="polite" aria-atomic="true"></output><button type="button"></button>';
  const [previous, counter, next] = controls.children;
  let scope;
  let pages = [];
  let current = 0;
  let frame = 0;
  const branches = new Map();

  function fragment() {
    return document.getElementById(location.hash.slice(1));
  }

  function destination(target) {
    if (main.querySelector('.document-layout')) return target?.closest('.document-copy section') || main;
    if (main.querySelector('#hero')) {
      return main.querySelector(':scope > section:is(:target, [data-entry], :has(:target))') || main.querySelector('#hero');
    }
    return main.querySelector('.page-intro');
  }

  function labelControls() {
    const en = document.documentElement.lang === 'en';
    controls.setAttribute('aria-label', en ? 'Reading navigation' : 'Navigation de lecture');
    previous.textContent = en ? '← Previous' : '← Précédent';
    next.textContent = en ? 'Next →' : 'Suivant →';
    counter.textContent = en ? 'View ' + (current + 1) + ' of ' + pages.length : 'Vue ' + (current + 1) + ' sur ' + pages.length;
    previous.disabled = current === 0;
    next.disabled = current >= pages.length - 1;
  }

  function clearView() {
    scope?.querySelectorAll('[data-read-omit]').forEach(el => el.removeAttribute('data-read-omit'));
    scope?.removeAttribute('data-read-view');
    scope?.style.removeProperty('min-height');
    controls.remove();
    branches.clear();
    pages = [];
    current = 0;
  }

  // Split at a structural boundary only if the entire article, card or group
  // cannot fit by itself. Inline text, controls and their labels stay together.
  function childrenOf(el) {
    if (!el.matches('main, section, div, article, aside, header, nav, ul, ol, dl, form, li') ||
        el.matches('.field, .form__foot, .svc__media, [data-i18n]') ||
        Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim())) return [];
    const children = Array.from(el.children).filter(child =>
      !child.matches('script, style, template, dialog, [hidden], .form__trap') && getComputedStyle(child).display !== 'none');
    if (el.id === 'hero') children.sort((a, b) => Number(b.matches('.hero__inner')) - Number(a.matches('.hero__inner')));
    return children;
  }

  function show(parts) {
    const ancestors = new Set();
    for (const part of parts) {
      for (let node = part; node && node !== scope; node = node.parentElement) ancestors.add(node);
    }
    for (const [parent, children] of branches) {
      // A selected parent includes its entire subtree, even if it was split earlier.
      const whole = parts.some(part => part.contains(parent));
      for (const child of children) child.toggleAttribute('data-read-omit', !whole && !ancestors.has(child));
    }
  }

  function pageFor(element) {
    if (!element || element === scope) return 0;
    return Math.max(0, pages.findIndex(parts => parts.some(part => part.contains(element) || element.contains(part))));
  }

  function turnTo(index, moveFocus) {
    if (!pages[index]) return;
    current = index;
    show(pages[index]);
    labelControls();
    if (moveFocus) {
      followFragment = false;
      const part = pages[index][0];
      const heading = Array.from(part.querySelectorAll('h1,h2,h3,h4')).find(h => h.getClientRects().length);
      const start = heading || part;
      if (start.tabIndex < 0) start.setAttribute('tabindex', '-1');
      start.focus({preventScroll:true});
      align();
    }
  }

  function align() {
    const top = window.scrollY + scope.getBoundingClientRect().top - header.getBoundingClientRect().height;
    window.scrollTo({top: Math.max(0, top), behavior:'instant'});
  }

  function layout(navigating = false) {
    const target = fragment();
    const focused = scope?.contains(document.activeElement) && document.activeElement !== scope;
    const before = focused ? document.activeElement : pages[current]?.[0];
    clearView();
    scope = destination(target);
    if (!scope) return;
    const room = document.documentElement.clientHeight - header.getBoundingClientRect().height;
    const shouldAlign = target && (navigating || followFragment);
    // At high zoom the replay button must stay in the same document flow as the cards.
    if (scope.id === 'services' || scope.getBoundingClientRect().height <= room + 1) {
      if (shouldAlign) align();
      return;
    }

    labelControls();
    scope.after(controls);
    const available = room - controls.getBoundingClientRect().height;
    scope.style.setProperty('min-height', '0px', 'important');
    scope.setAttribute('data-read-view', '');
    let group = [];
    function fits(parts) {
      show(parts);
      return scope.getBoundingClientRect().height <= available + 1;
    }
    function pack(part) {
      if (fits([...group, part])) { group.push(part); return; }
      if (!fits([part])) {
        const children = childrenOf(part);
        if (children.length) {
          branches.set(part, children);
          children.forEach(pack);
          return;
        }
      }
      if (group.length) pages.push(group);
      group = [part];
    }
    const first = childrenOf(scope);
    branches.set(scope, first);
    first.forEach(pack);
    if (group.length) pages.push(group);
    if (pages.length < 2) {
      clearView();
      if (shouldAlign) align();
      return;
    }
    scope.style.setProperty('min-height', Math.max(0, available) + 'px', 'important');
    turnTo(pageFor(shouldAlign ? target : before || target), false);
    if (shouldAlign) align();
  }

  let pendingNavigation = false, followFragment = Boolean(location.hash);
  function schedule(navigating = false) {
    pendingNavigation ||= navigating;
    if (navigating) followFragment = true;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const alignToLink = pendingNavigation;
      pendingNavigation = false;
      layout(alignToLink);
    });
  }
  previous.addEventListener('click', () => turnTo(current - 1, true));
  next.addEventListener('click', () => turnTo(current + 1, true));
  window.addEventListener('hashchange', () => schedule(true));
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (link && link.origin === location.origin && link.pathname === location.pathname &&
        link.hash && link.hash === location.hash && !event.defaultPrevented) schedule(true);
  });
  window.addEventListener('resize', () => schedule());
  window.addEventListener('load', () => schedule());
  window.addEventListener('wheel', () => { followFragment = false; }, {passive:true});
  window.addEventListener('touchmove', () => { followFragment = false; }, {passive:true});
  window.addEventListener('keydown', () => { followFragment = false; });
  window.addEventListener('beforeprint', clearView);
  window.addEventListener('afterprint', () => schedule());
  document.fonts.ready.then(() => schedule());
  window.I18N?.onLanguageChange(() => schedule());
  main.addEventListener('toggle', e => { if (e.target.matches('details') && scope?.contains(e.target)) schedule(); }, true);
  // The form's validation runs first. Reveal its first incomplete field even
  // when the phone layout puts that field on an earlier view.
  main.addEventListener('submit', e => {
    const input = e.target.querySelector('[aria-invalid="true"], :required:invalid');
    if (input && pages.length && scope.contains(input)) {
      turnTo(pageFor(input), false);
      input.focus();
    }
  });
  layout(Boolean(location.hash));
});
