document.addEventListener('DOMContentLoaded', () => {

  if (document.documentElement.classList.contains('site-home')) {
    const redirectEngagement = () => {
      if (window.location.hash !== '#engagement') return false;
      window.location.replace('/engagements.html' + window.location.search);
      return true;
    };
    if (redirectEngagement()) return;
    window.addEventListener('hashchange', redirectEngagement);
  }

  // ===== Navigation =====
  const backToTop = document.getElementById('backToTop');

  const contactPanel = document.getElementById('contact');
  const whyContact = document.querySelector('.why-section__closing');

  let scrollTicking = false;
  function onScroll() {
    // Laisser dégagés le bouton de contact et celui du formulaire.
    const contactRect = contactPanel?.getBoundingClientRect();
    const onContact = contactRect && contactRect.top < window.innerHeight / 2 && contactRect.bottom > window.innerHeight / 2;
    const whyContactRect = whyContact?.getBoundingClientRect();
    const onWhyContact = whyContactRect && whyContactRect.top < window.innerHeight && whyContactRect.bottom > 0;
    backToTop?.classList.toggle('visible', window.scrollY > 600 && !onContact && !onWhyContact);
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

  // ===== Captures des applications =====
  const applicationPreview = document.getElementById('application-preview');
  const previewLink = document.getElementById('application-preview-link');
  if (previewLink && typeof applicationPreview?.showModal === 'function') {
    const choices = applicationPreview.querySelectorAll('[aria-controls]');

    function selectCapture(selected) {
      choices.forEach(choice => {
        const active = choice === selected;
        const panel = document.getElementById(choice.getAttribute('aria-controls'));
        choice.setAttribute('aria-pressed', String(active));
        panel.hidden = !active;
        if (active) {
          const frame = panel.querySelector('.app-preview__frame');
          // Sur un écran étroit, commencer au niveau du contenu de l'application.
          if (!frame.scrollLeft) frame.scrollLeft = frame.scrollWidth * 0.18;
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
    choices.forEach(choice => {
      choice.addEventListener('click', () => selectCapture(choice));
    });
  }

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
    navLinks.querySelectorAll('a').forEach(link => link.addEventListener('click', () => toggleMenu(false)));

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        toggleMenu(false);
        hamburger.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 899) toggleMenu(false);
    });
  }

  // Les rubriques courtes restent entières. Pour les contenus longs, composer
  // chaque écran à partir de blocs de lecture mesurés dans leur vraie mise en page.
  const main = document.querySelector('main');
  const home = document.documentElement.classList.contains('site-home');
  const mobileQuery = window.matchMedia('(max-width: 899px)');
  const controls = document.createElement('nav');
  controls.className = 'container page-controls';
  controls.hidden = true;
  const arrow = '<svg class="icon-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 10h13M11 5l5 5-5 5"/></svg>';
  controls.innerHTML = '<button type="button">' + arrow + '<span></span></button>' +
    '<output aria-live="polite" aria-atomic="true"></output><button type="button"><span></span>' + arrow + '</button>';
  main.after(controls);
  const [previous, next] = controls.querySelectorAll('button');
  const count = controls.querySelector('output');
  previous.setAttribute('aria-controls', main.id);
  next.setAttribute('aria-controls', main.id);

  let screen = null;
  let parts = [];
  let pages = [];
  let page = 0;
  let readingAnchor = null;

  function showRange(first, end) {
    parts.forEach((part, index) => part.toggleAttribute('data-outside-page', index < first || index >= end));
  }

  function showPage(index) {
    const range = pages[index];
    if (!range) return;
    page = index;
    showRange(range.first, range.end);
    previous.disabled = index === 0;
    next.disabled = index === pages.length - 1;
    count.textContent = 'Page ' + (index + 1) + ' / ' + pages.length;
  }

  function chapter(part) {
    // L'index juridique accompagne le texte. Chaque prestation et chaque
    // réalisation garde son propre contexte de lecture dans le catalogue.
    if (!screen.matches('.detail-page') || part.closest('.document-layout')) return null;
    return part.closest('.detail-item, .web-case, .detail-section, .service-contact');
  }

  function destination() {
    // Le fragment existe dès l’ouverture, avant que le navigateur applique :target.
    try { return document.getElementById(decodeURIComponent(location.hash.slice(1))); }
    catch { return null; }
  }

  function layout(preferred) {
    const target = destination();
    const active = home ? target?.closest('main > section') : main;
    const anchor = preferred || target;
    showRange(0, parts.length);
    screen?.removeAttribute('data-paged');
    screen = active;
    parts = [];
    pages = [];
    page = 0;
    controls.hidden = true;
    if (!screen) return;

    // Le navigateur gère le défilement ordinaire, l'impression et le pied de page.
    parts = Array.from(screen.querySelectorAll('[data-page-part]'));
    const height = document.documentElement.clientHeight;
    if (parts.length < 2 || screen.offsetHeight <= height + 1) return;

    screen.setAttribute('data-paged', '');
    controls.hidden = false;
    const available = height - controls.offsetHeight;
    let first = 0;
    function finishPage(end) {
      pages.push({ first, end });
      for (let i = first; i < end; i++) parts[i].setAttribute('data-outside-page', '');
      first = end;
    }
    showRange(0, 0);
    for (let i = 0; i < parts.length; i++) {
      if (i > first && chapter(parts[i]) !== chapter(parts[first])) finishPage(i);
      parts[i].removeAttribute('data-outside-page');
      if (i > first && screen.offsetHeight > available + 1) finishPage(i);
    }
    pages.push({ first, end: parts.length });
    let position = parts.findIndex(part => part.contains(anchor) || anchor?.contains(part));
    if (position < 0 && anchor) {
      position = parts.indexOf(anchor.closest('[data-page-group]')?.querySelector('[data-page-part]'));
    }
    const index = pages.findIndex(range => position >= range.first && position < range.end);
    showPage(Math.max(index, 0));
    if (pages.length === 1) {
      controls.hidden = true;
      screen.setAttribute('data-paged', 'single');
    }
  }

  function goToPage(index) {
    showPage(index);
    readingAnchor = parts[pages[index].first];
    window.scrollTo(0, 0);
    // Laisser le clavier à portée de la commande disponible aux deux extrémités.
    if (previous.disabled) next.focus({ preventScroll: true });
    if (next.disabled) previous.focus({ preventScroll: true });
  }
  previous.addEventListener('click', () => goToPage(page - 1));
  next.addEventListener('click', () => goToPage(page + 1));

  const menuLinks = Array.from(document.querySelectorAll('.nav__link[href^="#"]'));
  function markSection(id) {
    menuLinks.forEach(link => {
      const current = link.hash.slice(1) === id;
      link.classList.toggle('active', current);
      if (current) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  }
  function openDestination() {
    const target = destination();
    readingAnchor = target;
    layout(target);
    if (home) markSection(screen?.id);
    if (target && (screen?.hasAttribute('data-paged') || target === screen)) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', openDestination);
  window.addEventListener('pageshow', event => {
    if (event.persisted) openDestination();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.hash && link.href === location.href && screen) {
      event.preventDefault();
      openDestination();
    }
  });

  let layoutFrame;
  function refreshLayout() {
    cancelAnimationFrame(layoutFrame);
    layoutFrame = requestAnimationFrame(() => {
      const focused = document.activeElement?.closest('[data-page-part]');
      layout(focused || readingAnchor);
    });
  }
  window.addEventListener('resize', refreshLayout);
  document.fonts?.ready.then(refreshLayout);
  function updateControlsLanguage() {
    controls.setAttribute('aria-label', window.I18N?.__('reader.label') || 'Navigation dans cette rubrique');
    previous.querySelector('span').textContent = window.I18N?.__('reader.previous') || 'Précédent';
    next.querySelector('span').textContent = window.I18N?.__('reader.next') || 'Suivant';
    refreshLayout();
  }
  updateControlsLanguage();
  window.I18N?.onLanguageChange(updateControlsLanguage);
  main.addEventListener('toggle', event => {
    if (event.target.matches('.faq__item[open]') && screen?.contains(event.target)) {
      readingAnchor = event.target;
      refreshLayout();
    }
  }, true);
  openDestination();

  document.querySelector('.skip-link')?.addEventListener('click', event => {
    event.preventDefault();
    const scope = screen || main;
    const heading = Array.from(scope.querySelectorAll('h1, h2, h3')).find(el => el.getClientRects().length) || scope;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  });

  if (home) {
    const observer = new IntersectionObserver(entries => {
      if (screen) return;
      const current = entries.find(entry => entry.isIntersecting);
      if (current) markSection(current.target.id);
    }, { rootMargin: '-40% 0px -55% 0px' });
    main.querySelectorAll(':scope > section').forEach(section => observer.observe(section));
  }

  // ===== Indicateurs =====
  const kpiNumbers = document.querySelectorAll('.kpi__num');

  function formatKpi(value, decimals) {
    const lang = window.I18N?.currentLang === 'en' ? 'en-GB' : 'fr-FR';
    return value.toLocaleString(lang, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  window.I18N?.onLanguageChange(() => {
    kpiNumbers.forEach(el => {
      el.textContent = formatKpi(parseFloat(el.dataset.target), parseInt(el.dataset.decimal, 10) || 0);
    });
  });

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

    // Lit une réponse JSON sans propager une erreur de parsing (405/404/HTML)
    async function readJson(r) {
      const type = (r.headers.get('content-type') || '').toLowerCase();
      if (!type.includes('application/json')) return null;
      try { return await r.json(); } catch { return null; }
    }

    let ok = false;

    // 1) Cloudflare Worker — API JSON (prioritaire si configurée)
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

    // 2) Web3Forms — hébergement 100 % statique, aucun serveur requis
    if (!ok && WEB3FORMS_KEY) {
      try {
        // Corps encodé en URL : les noms de champs accentués passent mal en multipart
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

    // 3) Repli mailto: — ouvre le logiciel de messagerie du visiteur
    const mailBody = `Prénom: ${prenom}\nNom: ${nom}\nEmail: ${email}\nTéléphone: ${telephone}\nSujet: ${sujet}\n\n${message}`;
    window.location.href = 'mailto:contact@immeit.com'
      + '?subject=' + encodeURIComponent('[IMMEIT - Demande] ' + sujet)
      + '&body='   + encodeURIComponent(mailBody);

    setLoading(false);
    showConfirmation((window.I18N?.__('toast.fallback') || 'Votre logiciel de messagerie va s\'ouvrir avec le message pré-rempli. Sinon, écrivez-nous à ') + '<a href="mailto:contact@immeit.com">contact@immeit.com</a>');
  });

});
