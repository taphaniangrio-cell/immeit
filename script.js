document.addEventListener('DOMContentLoaded', () => {

  // Copie visuelle pour raccorder les deux extrémités du défilement.
  const featureList = document.querySelector('.immeitrix__features ul');
  if (featureList) {
    const copy = featureList.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    featureList.after(copy);
  }

  // ===== Navigation, Scroll & Retour en haut =====
  const navbar = document.getElementById('navbar');
  const backToTop = document.getElementById('backToTop');
  const contactPanel = document.getElementById('contact');

  let scrollTicking = false;
  function onScroll() {
    navbar?.classList.toggle('is-scrolled', window.scrollY > 24);
    const contactRect = contactPanel?.getBoundingClientRect();
    const onContact = contactRect && contactRect.top < window.innerHeight / 2 && contactRect.bottom > window.innerHeight / 2;
    backToTop?.classList.toggle('visible', window.scrollY > 500 && !onContact);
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
      if (isOpen) navLinks.querySelector('a')?.focus();
    }

    hamburger.addEventListener('click', () => toggleMenu());
    document.addEventListener('focusin', event => {
      if (navLinks.classList.contains('open') && !navLinks.contains(event.target) && event.target !== hamburger) {
        toggleMenu(false);
      }
    });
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

  const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reducedMotion = new EventTarget();
  const toggle = document.querySelector('.motion-control');
  let manual = false;
  try { manual = localStorage.getItem('immeit_reduce_motion') === '1'; } catch {}
  function applyMotion() {
    reducedMotion.matches = manual || systemMotion.matches;
    document.documentElement.classList.toggle('reduce-motion', reducedMotion.matches);
    if (toggle) {
      toggle.hidden = systemMotion.matches;
      toggle.setAttribute('aria-pressed', String(reducedMotion.matches));
      toggle.title = toggle.getAttribute('aria-label');
    }
    reducedMotion.dispatchEvent(new Event('change'));
  }
  toggle?.addEventListener('click', () => {
    manual = !manual;
    try { localStorage.setItem('immeit_reduce_motion', manual ? '1' : '0'); } catch {}
    applyMotion();
  });
  systemMotion.addEventListener('change', applyMotion);
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    try { manual = localStorage.getItem('immeit_reduce_motion') === '1'; } catch {}
    applyMotion();
  });
  applyMotion();
  const gallery = document.querySelector('.hero-gallery');
  if (gallery) {
    const media = gallery.closest('figure');
    const slides = [...media.querySelectorAll('.hero__slide')];
    const choices = [...gallery.querySelectorAll('.hero-gallery__choices button')];
    let inView = false;
    let current = 0;
    let request = 0;
    let timer;
    let preload;
    function prepare(index) {
      const slide = slides[index];
      const img = slide.querySelector('img');
      slide.querySelectorAll('[data-srcset]').forEach(source => {
        source.srcset = source.dataset.srcset;
        delete source.dataset.srcset;
      });
      if (img.dataset.src) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
      img.loading = 'eager';
      return img;
    }

    function schedule() {
      clearTimeout(timer);
      clearTimeout(preload);
      if (inView && !document.hidden && !reducedMotion.matches && !gallery.querySelector(':focus-visible')) {
        preload = setTimeout(() => prepare((current + 1) % slides.length), 3000);
        timer = setTimeout(() => show((current + 1) % slides.length), 5000);
      }
    }

    async function show(index) {
      const token = ++request;
      clearTimeout(timer);
      clearTimeout(preload);
      const img = prepare(index);
      try {
        await img.decode();
      } catch {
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

    choices.forEach((button, index) => button.addEventListener('click', () => show(index)));
    gallery.addEventListener('focusin', schedule);
    gallery.addEventListener('focusout', schedule);
    reducedMotion.addEventListener('change', () => { ++request; schedule(); });
    document.addEventListener('visibilitychange', () => { ++request; schedule(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) ++request;
        schedule();
      }, { threshold: .2 }).observe(media);
    } else {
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
  // Animate sections on direct visits, scrolling and repeat navigation.
  const services = document.getElementById('services');
  if (services && typeof Element.prototype.animate === 'function') {
    const grid = services.querySelector('.services__grid');
    const rules = main.querySelectorAll('.section__rule');
    const effectId = 'section-entrance';
    const pending = new Set();

    function playEntrance(target) {
      if (!target || reducedMotion.matches) return;
      if (document.hidden) { pending.add(target); return; }
      const cards = target === grid;
      const items = cards ? [...grid.children].filter(card => card.getClientRects().length) : [target];
      items.forEach((item, i) => {
        item.getAnimations().filter(animation => animation.id === effectId).forEach(animation => animation.cancel());
        const start = cards ? { opacity: .08, transform: 'translateY(20px)' } : { transform: 'scaleX(0)' };
        if (cards && item.matches(':focus-within')) return;
        item.animate([start, { opacity: 1, transform: 'none' }], {
          id: effectId, duration: cards ? 680 : 1100, delay: cards ? 100 + i * 320 : 80,
          easing: cards ? 'cubic-bezier(.22,.7,.25,1)' : 'ease-in-out', fill: 'backwards'
        });
      });
    }

    function replaySection(section) {
      playEntrance(section.querySelector('.section__rule'));
      if (section === services) playEntrance(grid);
      replayMotion?.(section);
    }

    // Start direct links before paint. The observer handles scrolling on the home page.
    function openSection() {
      pending.clear();
      const section = selectedSection();
      if (section) replaySection(section);
    }
    window.addEventListener('hashchange', openSection);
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
    services.addEventListener('focusin', event => {
      event.target.closest('.svc')?.getAnimations().forEach(animation => {
        if (animation.id === effectId) animation.cancel();
      });
    });
    menuLinks.forEach(link => link.addEventListener('click', event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || link.hash !== location.hash) return;
      const section = document.getElementById(link.hash.slice(1));
      if (section) replaySection(section);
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
      if (catalog.id === 'realisations') {
        document.querySelectorAll('a[href*="request=demo"], a[data-demo]').forEach(link => {
          link.dataset.demo = '';
          const dest = new URL(link.href);
          dest.searchParams.set('request', entries[selected].id);
          link.href = dest.href;
        });
      }
      catalog.setAttribute('data-catalog-ready', '');
      // Keep the choices in view when opening a sheet by name.
      if (position >= 0) catalog.scrollIntoView({ block: 'start', behavior: 'instant' });
    }

    function openEntry(hash) {
      if (location.hash !== hash) history.pushState(null, '', hash);
      selectEntry();
      window.dispatchEvent(new Event('catalogchange'));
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
        '.hero__lead', '.page-intro__lead', '.section__text', '.about__copy > p',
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
        '.founder__quote', '.groups', '.web-projects__intro > a'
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


  // Report only fixed codes. Never send form content, phone numbers or URLs.
  const track = (name, props) => window.trackSiteEvent?.(name, props);
  document.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    const channel = link.protocol === 'tel:' ? (link.href.startsWith('tel:+221') ? 'phone_click_sn' : 'phone_click_fr')
      : link.protocol === 'mailto:' ? 'email_click' : link.hostname === 'wa.me' ? 'whatsapp_click' : '';
    const placement = link.closest('footer') ? 'footer' : link.closest('#contact') ? 'contact'
      : link.closest('#hero') ? 'hero' : 'page';
    if (channel) track(channel, {placement});
    if (link.hash === '#contact') track('contact_intent', {placement});
    if (link.matches('.svc, .svc a')) {
      const service = link.pathname.split('/').pop();
      track('service_open', {service});
    }
  });
  window.addEventListener('catalogchange', () => {
    const item = document.querySelector('[data-catalog] [data-selected]');
    if (item) track('catalog_select', {item_id: item.id});
  });

  // ===== Formulaire de contact =====
  const form = document.getElementById('contactForm');
  if (!form || !window.I18N) return;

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
  const charCountValue = document.getElementById('charCountValue');
  const charCountNotice = document.getElementById('charCountNotice');
  let countTimer;
  const MAX_CHARS = messageInput.maxLength;
  const status = document.getElementById('formStatus');
  const request = new URLSearchParams(location.search).get('request');
  const demo = window.I18N.__('request.demo');
  const subjects = new Map([
    ['maintenance', window.I18N.__('request.maintenance')],
    ['air', window.I18N.__('request.air')],
    ['immeitrix', demo + ' — IMMEITRIX'], ['demo', demo],
    ...['maintenance','team','dashboard','showcase'].map(key =>
      ['web-' + key, demo + ' — ' + window.I18N.__('web.' + key + '.title')])
  ]);
  if (!subjectInput.value && subjects.has(request)) subjectInput.value = subjects.get(request);
  if (request === 'air') {
    document.getElementById('messageHint').hidden = false;
    messageInput.setAttribute('aria-describedby', 'messageError messageLimit messageHint');
  }
  form.addEventListener('input', () => { if (status.textContent) announce(''); });
  form.addEventListener('input', () => track('contact_start'), {once: true});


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

  function validatePrenom(submitting = false) {
    const val = prenomInput.value.trim();
    if (val.length === 0) {
      setFieldState(prenomInput, prenomError, submitting ? false : null,
        window.I18N?.__('toast.firstname') || 'Veuillez saisir votre prénom');
      return submitting ? false : null;
    }
    if (val.length < 2) { setFieldState(prenomInput, prenomError, false, (window.I18N?.__('validation.firstname.required') || 'Le prénom doit contenir au moins 2 caractères')); return false; }
    if (val.length > 50) { setFieldState(prenomInput, prenomError, false, (window.I18N?.__('validation.firstname.max') || 'Le prénom ne peut pas dépasser 50 caractères')); return false; }
    setFieldState(prenomInput, prenomError, true);
    return true;
  }

  function validateNom(submitting = false) {
    const val = nomInput.value.trim();
    if (val.length === 0) {
      setFieldState(nomInput, nomError, submitting ? false : null,
        window.I18N?.__('toast.lastname') || 'Veuillez saisir votre nom');
      return submitting ? false : null;
    }
    if (val.length < 2) { setFieldState(nomInput, nomError, false, (window.I18N?.__('validation.lastname.required') || 'Le nom doit contenir au moins 2 caractères')); return false; }
    if (val.length > 50) { setFieldState(nomInput, nomError, false, (window.I18N?.__('validation.lastname.max') || 'Le nom ne peut pas dépasser 50 caractères')); return false; }
    setFieldState(nomInput, nomError, true);
    return true;
  }

  function validateEmail(submitting = false) {
    const val = emailInput.value.trim();
    if (val.length === 0) {
      setFieldState(emailInput, emailError, submitting ? false : null,
        window.I18N?.__('toast.email') || 'Veuillez indiquer votre adresse e-mail');
      return submitting ? false : null;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(val)) { setFieldState(emailInput, emailError, false, (window.I18N?.__('validation.email.invalid') || 'Adresse e-mail invalide (ex. : nom@domaine.com)')); return false; }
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

  function validateSubject(submitting = false) {
    const val = subjectInput.value.trim();
    if (val.length === 0) {
      setFieldState(subjectInput, subjectError, submitting ? false : null,
        window.I18N?.__('toast.subject') || 'Veuillez indiquer le sujet');
      return submitting ? false : null;
    }
    if (val.length > subjectInput.maxLength) { setFieldState(subjectInput, subjectError, false, (window.I18N?.__('validation.subject.max') || 'Le sujet ne peut pas dépasser 185 caractères')); return false; }
    setFieldState(subjectInput, subjectError, true);
    return true;
  }

  function validateMessage(submitting = false) {
    const val = messageInput.value.trim();
    if (val.length === 0) {
      setFieldState(messageInput, messageError, submitting ? false : null,
        window.I18N?.__('toast.message') || 'Veuillez rédiger votre message');
      return submitting ? false : null;
    }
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
    (charCountValue || charCounter).textContent = remaining;
    // Keep the count readable at any time. Announce only near the limit, after a pause.
    clearTimeout(countTimer);
    if (charCountNotice) {
      charCountNotice.textContent = '';
      if (remaining <= 100) {
        countTimer = setTimeout(() => {
          if (document.activeElement !== messageInput || messageInput.readOnly) return;
          charCountNotice.textContent = remaining === 0
            ? window.I18N.__('form.limitReached')
            : window.I18N.__('form.remaining') + ' ' + remaining;
        }, 800);
      }
    }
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
    fields.forEach(([field]) => { field.readOnly = loading; });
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

  function announce(text, link) {
    status.textContent = text;
    if (link) status.append(link);
    status.classList.toggle('form-banner', !!text);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (submitBtn.disabled) return;
    announce('');
    for (const [, validate] of fields) validate(true);
    const invalid = fields.find(([input]) => input.classList.contains('error'));
    if (invalid) {
      track('contact_error', {stage: 'validation'});
      const [input] = invalid;
      input.focus();
      showToast(document.getElementById(input.getAttribute('aria-describedby').split(' ')[0]).textContent, 'error');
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
    // Both delivery routes carry the same non-personal reference.
    const ref = Array.from(crypto.getRandomValues(new Uint8Array(6)), byte => byte.toString(16).padStart(2,'0')).join('');
    const ticket = '[' + ref + '] ' + sujet;
    const fromName = `${prenom} ${nom}`;

    const WORKER_API  = window.WORKER_API_URL  || '';
    const fallbackKey = form.elements.namedItem('access_key')?.value;

    function buildApiPayload() {
      return { prenom, nom, email, telephone, sujet: ticket, message, botcheck: !!form.querySelector('[name="botcheck"]')?.checked };
    }

    async function readJson(r) {
      const type = (r.headers.get('content-type') || '').toLowerCase();
      if (!type.includes('application/json')) return null;
      try { return await r.json(); } catch { return null; }
    }

    // Only a confirmed pre-delivery outage permits the secondary provider.
    // A dropped reply or SMTP error can occur after the message was accepted.
    let ok = false;
    let uncertain = true;
    let backupAllowed = false;

    if (WORKER_API) {
      try {
        const r = await fetch(WORKER_API, {
          method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(buildApiPayload()),
          signal: AbortSignal.timeout(15000)
        });
        const d = await readJson(r);
        ok = r.ok && d?.success === true;
        backupAllowed = r.status === 503 && d?.success === false;
        uncertain = !backupAllowed && !(r.status >= 400 && r.status < 500 && d?.success === false);
      } catch { /* No reliable acknowledgement. Keep the original text. */ }
    }

    if (backupAllowed && fallbackKey) {
      uncertain = true;
      announce(window.I18N.__('form.retry'));
      try {
        const params = new URLSearchParams({
          access_key: fallbackKey,
          subject: '[IMMEIT - Demande] ' + ticket,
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
          redirect: 'error', headers: { 'Accept': 'application/json' },
          body: params,
          signal: AbortSignal.timeout(15000)
        });
        const d = await readJson(r);
        ok = r.ok && d?.success === true;
        uncertain = !(r.status < 500 && d?.success === false);
      } catch { /* Never retry an unacknowledged delivery. */ }
    }

    if (ok) {
      setLoading(false);
      announce(window.I18N?.__('toast.success') || 'Message envoyé avec succès ! Nous vous répondrons sous 24 heures ouvrées.');
      clearForm();
      track('generate_lead', {service: subjects.has(request) ? request : 'general'});
      return;
    }

    setLoading(false);
    track('contact_error', {stage: uncertain ? 'unconfirmed' : 'delivery'});
    const draft = document.createElement('a');
    draft.textContent = 'contact@immeit.com';
    draft.dir = 'ltr';
    draft.href = 'mailto:contact@immeit.com';
    if (uncertain) {
      // Only offer a status enquiry. Do not send the original message twice.
      draft.href += '?subject=' + encodeURIComponent('IMMEIT [' + ref + ']');
      announce(window.I18N.__('form.unconfirmed').replace('{ref}', '\u2066' + ref + '\u2069'), draft);
      return;
    }
    // A long draft can exceed the limit of some email clients. Keep the
    // original fields in place and create the draft only on explicit click.
    draft.addEventListener('click', event => {
      event.preventDefault();
      const body = [
        [window.I18N.__('form.firstname'), prenom],
        [window.I18N.__('form.lastname'), nom],
        [window.I18N.__('form.email'), email],
        [window.I18N.__('form.phone'), telephone]
      ].filter(([,v]) => v).map(([label,v]) => label + ' – ' + v).join('\n');
      window.location.href = 'mailto:contact@immeit.com?subject=' + encodeURIComponent(ticket)
        + '&body=' + encodeURIComponent(body + '\n\n' + message);
    });
    announce(window.I18N.__('form.copy'), draft);
  });

  // Reveal the form only after registration of its submit handler.
  form.inert = false;
  form.hidden = false;
  submitBtn.disabled = false;
  document.getElementById('contactFallback').hidden = true;
});
