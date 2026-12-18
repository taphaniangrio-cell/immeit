(function () {
  const STORAGE_KEY = 'immeit_lang';
  const DEFAULT_LANG = 'fr';

  const languages = ['fr', 'en', 'ar'];
  let currentLang = getInitialLang();
  let requestId = 0;
  let translations = {};
  let loaded = false;

  const listeners = [];

  function getInitialLang() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (languages.includes(stored)) return stored;
    } catch { /* Le stockage local peut être désactivé. */ }
    const lang = navigator.language?.split('-')[0];
    return languages.includes(lang) ? lang : DEFAULT_LANG;
  }

  async function loadLang(lang) {
    if (!languages.includes(lang)) return;
    const id = ++requestId;
    let data;
    try {
      const resp = await fetch('/locales/' + lang + '.json?v=25');
      if (!resp.ok) throw new Error('Locale unavailable');
      data = await resp.json();
    } catch {
      if (id === requestId && !loaded && lang !== DEFAULT_LANG) return loadLang(DEFAULT_LANG);
      return;
    }
    if (id !== requestId) return;
    translations = data;
    currentLang = lang;
    loaded = true;
    try { localStorage.setItem(STORAGE_KEY, lang); } catch { /* Traduction sans persistance. */ }
    applyTranslations();
    listeners.forEach(fn => fn(lang));
  }

  // Points de césure facultatifs pour les termes métier, y compris quand
  // le navigateur n'a pas de dictionnaire de césure pour la langue active.
  const hyphenation = {
    fr: [
      'équi-pe-ments', 'main-te-nance', 'pro-fes-sion-na-lisme', 'effi-ca-ce-ment',
      'dis-po-ni-bi-lité', 'per-for-mance', 'per-for-mances', 'dé-pla-ce-ments',
      'per-for-mants', 'mé-thodes', 'pré-dic-tive', 'pré-ven-tive', 'con-ti-nue',
      'in-dus-trielle', 'in-dus-trielles', 'ex-ploi-tables', 'con-tri-bué',
      'in-ter-ven-tion', 'fonc-tion-nelles', 'men-suels', 'fonc-tion-ne-ment',
      'com-pé-tences', 'ré-cur-rences', 'op-ti-mi-sa-tion', 'dé-ve-lop-pe-ment',
      'dé-ploie-ment', 'ac-com-pa-gne-ment', 'par-te-na-riat', 'ex-ploi-ta-tion',
      'ca-ta-logues', 'modi-fi-ca-tions', 'assis-tants', 'res-sources',
      'cli-ma-ti-seur', 'numé-riques', 'tech-niques', 'pla-ni-fi-ca-tion',
    ],
    en: [
      'main-te-nance', 'sup-ported', 'man-age-ment', 'fur-ther-more', 'meth-ods',
      'avail-abil-ity', 'sus-tain-able', 'com-plete', 'con-trib-ute', 'per-for-mance',
      'equip-ment', 're-li-abil-ity', 'be-tween', 'di-ag-no-sis', 'ef-fi-cient',
      'com-pet-i-tive-ness', 'part-ner-ship', 'ad-min-is-tra-tor', 'op-er-a-tions',
      'in-ter-ven-tions', 'strength-en-ing', 're-sched-ul-ing', 're-duc-tion',
    ],
  };

  function addSoftHyphens(el, terms) {
    if (!el.matches('main p, main blockquote, .faq__answer, .document-copy li, .detail-item li, .web-case__features li, .footer__brand p')) return;
    if (el.matches('.section__tag, .hero__kicker, .band__eyebrow, .founder__name, .kpi__value')) return;
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (node.parentElement.closest('a, abbr, code, strong')) continue;
      const value = node.data.replace(/\p{L}{7,}/gu, word => {
        const part = terms.get(word[0].toLowerCase() + word.slice(1));
        return part ? word[0] + part.slice(1) : word;
      });
      if (value !== node.data) node.data = value;
    }
  }

  function applyTranslations() {
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.querySelector('meta[name="language"]')?.setAttribute('content', currentLang);
    const terms = new Map((hyphenation[currentLang] || []).map(term => [
      term.replaceAll('-', ''), term.replaceAll('-', '\u00ad'),
    ]));

    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      const attr = el.getAttribute('data-i18n-attr');
      const value = get(key);
      if (value === null || value === undefined) return;
      if (attr) {
        el.setAttribute(attr, value);
      } else {
        el.innerHTML = value;
        if (terms.size) addSoftHyphens(el, terms);
      }
    });

    const metaDesc = document.querySelector('meta[name="description"]');
    const ogTitle = document.querySelector('meta[property="og:title"]');
    const ogDesc = document.querySelector('meta[property="og:description"]');
    const twitterDesc = document.querySelector('meta[name="twitter:description"]');
    const titleEl = document.querySelector('title');

    document.querySelectorAll('.lang-switcher button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.lang === currentLang));
    });

    // Les pages légales et la 404 gardent leur propre titre et description
    if (document.body.hasAttribute('data-static-meta')) return;

    const page = getPagePrefix();

    if (titleEl) {
      const t = get(page + 'meta.title') || get('meta.title');
      if (t) titleEl.innerHTML = t;
    }
    if (metaDesc) {
      const d = get(page + 'meta.description') || get('meta.description');
      if (d) metaDesc.setAttribute('content', d);
    }
    if (ogTitle) {
      const t = get(page + 'meta.ogTitle') || get(page + 'meta.title') || get('meta.ogTitle');
      if (t) ogTitle.setAttribute('content', t);
    }
    if (ogDesc) {
      const d = get(page + 'meta.ogDescription') || get(page + 'meta.description') || get('meta.ogDescription');
      if (d) ogDesc.setAttribute('content', d);
    }
    if (twitterDesc) {
      const d = get(page + 'meta.twitterDescription') || get(page + 'meta.description') || get('meta.twitterDescription');
      if (d) twitterDesc.setAttribute('content', d);
    }
  }

  function getPagePrefix() {
    const path = window.location.pathname;
    if (path.includes('methodes-maintenance')) return 'mm.';
    if (path.includes('climatisation')) return 'clim.';
    if (path.includes('developpement-web')) return 'web.';
    if (path.includes('engagements')) return 'engagement.';
    return '';
  }

  // null si la traduction manque : les appelants fournissent alors leur texte de secours
  function get(key) {
    return translations[key] !== undefined ? translations[key] : null;
  }

  function onLanguageChange(fn) {
    listeners.push(fn);
    if (loaded) fn(currentLang);
  }

  window.I18N = {
    get currentLang() { return currentLang; },
    __: get,
    onLanguageChange,
  };

  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    const lang = getInitialLang();
    if (lang !== currentLang) loadLang(lang);
  });

  document.addEventListener('DOMContentLoaded', async () => {
    document.querySelectorAll('.lang-switcher button').forEach(button => {
      button.addEventListener('click', () => loadLang(button.lang));
    });
    await loadLang(currentLang);
  });
})();
