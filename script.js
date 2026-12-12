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

  let replayMotion;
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
      replayMotion?.(section);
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
    services.addEventListener('focusin', event => {
      event.target.closest('.svc')?.getAnimations().forEach(animation => {
        if (animation.id === effectId) animation.cancel();
      });
    });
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
      replayMotion?.(catalog.querySelector('[data-selected]'));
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
    const lang = window.I18N?.currentLang || 'fr';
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

  // Entrées éditoriales. Les éléments restent dans le flux et visibles sans JS.
  // Les cartes Services et leur commande de relecture ont leur propre séquence.
  function setupMotion(gsap) {
    if (!gsap || !('IntersectionObserver' in window)) return;

    const profiles = {
      title: '.hero__title, .page-intro__title, .section__title, .band__title, .detail-item h3, .web-case__copy h3',
      label: '.hero__kicker, .band__eyebrow, .section__tag, .why-section__subheading, .error-page__code',
      text: [
        '.hero__lead', '.page-intro__lead', '.section__text', '.about__copy > p', '.founder__name',
        '.founder__paragraph', '.band__text', '.detail-feature__lead', '.detail-feature__text',
        '.web-case__copy > p', '.tools__note'
      ].join(','),
      media: [
        '.page-intro__frame', '.founder__portrait', '.photo-section__image', '.engagement-page__visual',
        '.band__media', '.detail-feature__media', '.web-shot'
      ].join(','),
      panel: '.sheet, .why-approach',
      form: '.contact__form > :is(.form__row, .field, .form__foot)',
      card: '.pillar, .commitment, .why-benefit, .web-offer, .clim-service, .tool, .quote, .kpi',
      step: '.step, .web-support__steps > li',
      point: '.detail-item li, .web-case__features li',
      row: [
        '.hero__rail > *', '.footer__grid > *', '.contact__links > a', '.faq__item',
        '.document-copy h2', '.document-index', '.error-page__services li', '.service-nav__list li'
      ].join(','),
      action: [
        '.hero__actions', '.page-intro__actions', '.band__actions', '.service-contact .btn', '.section__action',
        '.objective', '.why-section__closing', '.founder__quote', '.groups', '.web-projects__intro > a'
      ].join(',')
    };
    const targets = new Map();
    for (const [kind, selector] of Object.entries(profiles)) {
      document.querySelectorAll(selector).forEach(el => targets.set(el, kind));
    }
    const visible = new Set();
    const running = new Map();
    const compact = window.matchMedia('(max-width: 48rem)');

    // Restaurer aussi les styles d'origine si une autre rubrique est ouverte
    // avant la fin du mouvement, ou si le clavier atteint un lien en cours d'entrée.
    function finish(el) {
      const sequence = running.get(el);
      if (!sequence) return;
      running.delete(el);
      sequence.revert();
    }

    function enter(el, kind, index) {
      finish(el);
      if (el.matches(':focus-within')) return;
      const sequence = gsap.timeline({
        defaults: { ease: 'power3.out', duration: .72 },
        onComplete: () => finish(el)
      });
      running.set(el, sequence);
      const wave = Math.min(.5, index * (el.matches('.pillar, .why-benefit') ? .065 : .11));

      if (kind === 'title') {
        sequence.fromTo(el,
          { opacity: .2, y: 24, clipPath: 'inset(-12% -3% 95% -3%)' },
          { opacity: 1, y: 0, clipPath: 'inset(-12% -3% -12% -3%)', duration: .85 }, 0);
      } else if (kind === 'panel') {
        sequence.from(el, { opacity: .2, y: 18 }, .08);
        sequence.from(el.querySelectorAll('.sheet__stats > div, .why-approach__steps li'),
          { y: 12, opacity: .12, stagger: .09, duration: .6 }, .28);
      } else if (kind === 'form') {
        sequence.from(el, { opacity: .4, duration: .45 }, .08 + Math.min(.24, index * .06));
      } else if (kind === 'media') {
        sequence.fromTo(el,
          { opacity: .25, scale: .95, clipPath: 'inset(0% 28% 0% 0% round 16px)' },
          { opacity: 1, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 0px)', duration: 1, ease: 'power2.out' }, .08);
      } else if (kind === 'card' || kind === 'step') {
        const start = .1 + wave;
        const number = el.querySelector('.item__num');
        const copy = el.querySelector(':scope > p:not(.kpi__value), blockquote');
        sequence.from(el, { opacity: .08, y: kind === 'step' ? 14 : 24 }, start);
        if (number) sequence.from(number, { scale: .55, duration: .55, ease: 'back.out(1.55)' }, start);
        if (copy) sequence.from(copy, { opacity: .35, y: 8, duration: .55 }, start + .09);
        if (el.matches('.pillar, .why-benefit, .commitment, .web-offer')) {
          sequence.fromTo(el, { '--stroke': 0 }, { '--stroke': 2.4, duration: .42 }, start)
            .to(el, { '--stroke': 1, duration: .48, ease: 'power2.inOut' }, start + .42);
        }
      } else if (kind === 'point') {
        sequence.from(el, { x: -14, opacity: .1, duration: .56 }, .1 + Math.min(.42, index * .075));
      } else if (kind === 'row') {
        sequence.from(el, { opacity: .35, y: 10, duration: .52 }, Math.min(.3, index * .07));
      } else if (kind === 'label') {
        sequence.from(el, { opacity: .3, x: -10, duration: .6 }, 0);
      } else {
        sequence.from(el, { opacity: .15, y: 16 }, kind === 'action' ? .32 : .12 + wave);
      }
      if (compact.matches) sequence.timeScale(1.25);
    }

    // Mesurer la cascade sur les éléments qui entrent ensemble. Sur téléphone,
    // la dernière carte qui apparaît au défilement démarre ainsi sans longue attente.
    let pending = document.hidden;
    function play(items) {
      if (reducedMotion.matches || !items.length) return;
      if (document.hidden) { pending = true; return; }
      const order = new Map();
      for (const el of items) {
        const parent = el.parentElement;
        const kind = targets.get(el);
        const group = order.get(parent);
        const index = group?.kind === kind ? group.count : 0;
        enter(el, kind, index);
        order.set(parent, { kind, count: index + 1 });
      }
    }

    const observer = new IntersectionObserver(entries => {
      const arrivals = [];
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting && !visible.has(target)) {
          visible.add(target);
          arrivals.push(target);
        }
      }
      play(arrivals);
    }, { rootMargin: '0px 0px 12px' });
    // La zone de sortie dépasse la course des animations. Un élément au bord
    // de l'écran ne peut donc pas relancer sa propre entrée en se déplaçant.
    const exit = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) continue;
        visible.delete(target);
        finish(target);
      }
    }, { rootMargin: '72px 0px' });
    targets.forEach((_, el) => {
      observer.observe(el);
      exit.observe(el);
    });

    // Les liens directs et les clics répétés peuvent conserver la même intersection.
    function open(scope) {
      if (!scope || reducedMotion.matches || document.hidden) return;
      const items = [...targets.keys()].filter(el => {
        if (!scope.contains(el)) return false;
        const box = el.getBoundingClientRect();
        return box.width && box.bottom > 0 && box.top < innerHeight;
      });
      items.forEach(el => visible.add(el));
      play(items);
    }
    if (!home) {
      const destination = () => document.getElementById(location.hash.slice(1));
      window.addEventListener('hashchange', () => open(destination()));
      document.querySelectorAll('.page-intro__actions a, .service-nav__list a, .document-index a').forEach(link => {
        link.addEventListener('click', event => {
          if (!event.button && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey &&
              link.hash === location.hash) open(destination());
        });
      });
    }
    document.addEventListener('focusin', event => {
      for (const el of running.keys()) if (el.contains(event.target)) finish(el);
    });
    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) running.forEach((_, el) => finish(el));
    });
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && pending) {
        pending = false;
        open(document);
      }
    });
    open(document);
    return open;
  }
  replayMotion = setupMotion(window.gsap);

  const kpiCards = document.querySelectorAll('.kpi');
  if ('IntersectionObserver' in window) {
    const kpiObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        const kpiNum = entry.target.querySelector('.kpi__num');
        if (kpiNum) animateKpi(kpiNum);
        kpiObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    kpiCards.forEach(el => kpiObserver.observe(el));
  } else {
    kpiCards.forEach(el => el.classList.add('is-visible'));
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

  // Accepter aussi les chiffres saisis avec un clavier arabe.
  function phoneNumber() {
    return telephoneInput.value.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));
  }

  function validateTelephone() {
    const val = phoneNumber();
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

  const fields = [
    [prenomInput, validatePrenom],
    [nomInput, validateNom],
    [emailInput, validateEmail],
    [telephoneInput, validateTelephone],
    [subjectInput, validateSubject],
    [messageInput, validateMessage],
  ];
  window.I18N?.onLanguageChange(() => {
    for (const [input, validate] of fields) {
      if (input.classList.contains('error')) validate();
    }
    if (submitBtn.disabled) setLoading(true);
  });
  fields.forEach(([input, validate]) => {
    input.addEventListener('blur', event => {
      // La soumission valide déjà les champs. Une erreur affichée entre
      // l’appui et le relâchement déplacerait le bouton sous le pointeur.
      if (event.relatedTarget !== submitBtn && !submitBtn.matches(':active')) validate();
    });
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
    const telephone = phoneNumber();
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
