// Analytics is optional. Do not create a Google connection until explicit consent.
(() => {
  const lang = document.documentElement.lang;
  const prefix = lang === 'fr' ? '' : '/' + lang;
  const settings = new URLSearchParams(location.search).has('cookies');
  const measurement = 'G-5YZR5ML3JB';
  const commercial = /\/(?:index\.html|methodes-maintenance\.html|climatisation\.html|developpement-web\.html)?$/.test(location.pathname);
  let loaded = false;
  const disabled = 'ga-disable-' + measurement;
  window[disabled] = true;
  function tag() { window.dataLayer.push(arguments); }

  function reject() {
    window[disabled] = true;
    if (loaded) tag('consent', 'update', { analytics_storage: 'denied' });
    // Clear legacy Google cookies on the host and on the parent domain.
    for (const item of document.cookie.split(';')) {
      const name = item.trim().split('=')[0];
      if (!/^_ga(?:_|$)/.test(name)) continue;
      for (const domain of ['', location.hostname, 'immeit.com']) {
        document.cookie = name + '=; Max-Age=0; Path=/' + (domain ? '; Domain=' + domain : '');
      }
    }
  }
  function accept() {
    if (!commercial) return;
    window[disabled] = false;
    if (loaded) {
      tag('consent', 'update', { analytics_storage: 'granted' });
      return;
    }
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    tag('consent', 'default', {
      analytics_storage: 'granted', ad_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    tag('js', new Date());
    tag('config', measurement, {
      page_location: document.querySelector('link[rel=canonical]').href,
      page_referrer: document.referrer ? new URL(document.referrer).origin : '',
      allow_google_signals: false, allow_ad_personalization_signals: false
    });
    const script = document.createElement('script');
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
    script.async = true;
    document.head.append(script);
  }
  window.trackSiteEvent = (name, properties = {}) => {
    if (!loaded) return;
    checkWithdrawal();
    if (!window[disabled]) tag('event', name, {language: lang, ...properties});
  };
  // Keep the existing three translations and previous consent choices.
  const language = {
    default: lang,
    rtl: ['ar'],
    translations: {
      ar: {
        consentModal: {
          title: 'نستخدم ملفات تعريف الارتباط',
          description: 'بموافقتكم، تقيس خدمة Google Analytics الزيارات والتفاعلات على هذا الموقع.',
          acceptAllBtn: 'قبول الكل',
          acceptNecessaryBtn: 'رفض',
          showPreferencesBtn: 'تخصيص',
          footer: '<a href="/mentions-legales.html">البيانات القانونية</a> · <a href="/politique-confidentialite.html">سياسة الخصوصية</a>'
        },
        preferencesModal: {
          title: 'تفضيلات ملفات تعريف الارتباط',
          closeIconLabel: 'إغلاق',
          acceptAllBtn: 'قبول الكل',
          acceptNecessaryBtn: 'رفض ملفات تعريف الارتباط الاختيارية',
          savePreferencesBtn: 'حفظ',
          sections: [
            { title: 'الملفات الضرورية', description: 'هذه الملفات ضرورية لتشغيل الموقع.', linkedCategory: 'necessary' },
            { title: 'ملفات قياس الزيارات', description: 'تقيس خدمة Google Analytics الزيارات والتفاعلات بهدف تحسين الموقع.', linkedCategory: 'analytics' }
          ]
        }
      },
      en: {
        consentModal: {
          title: 'We use cookies',
          description: 'With your consent, Google Analytics measures visits and interactions on this site.',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject',
          showPreferencesBtn: 'Customise',
          footer: '<a href="/mentions-legales.html">Legal notice</a> · <a href="/politique-confidentialite.html">Privacy policy</a>'
        },
        preferencesModal: {
          title: 'Cookie preferences',
          closeIconLabel: 'Close',
          acceptAllBtn: 'Accept all',
          acceptNecessaryBtn: 'Reject optional cookies',
          savePreferencesBtn: 'Save preferences',
          sections: [
            { title: 'Necessary cookies', description: 'These cookies are essential for the site to work.', linkedCategory: 'necessary' },
            { title: 'Analytics cookies', description: 'Google Analytics measures visits and interactions to help improve the site.', linkedCategory: 'analytics' }
          ]
        }
      },
      fr: {
        consentModal: {
          title: 'Nous utilisons des cookies',
          description: 'Avec votre accord, Google Analytics mesure les visites et les interactions sur ce site.',
          acceptAllBtn: 'Tout accepter',
          acceptNecessaryBtn: 'Refuser',
          showPreferencesBtn: 'Personnaliser',
          footer: '<a href="/mentions-legales.html">Mentions légales</a> · <a href="/politique-confidentialite.html">Politique de confidentialité</a>'
        },
        preferencesModal: {
          title: 'Préférences relatives aux cookies',
          acceptAllBtn: 'Tout accepter',
          acceptNecessaryBtn: 'Refuser les cookies facultatifs',
          savePreferencesBtn: 'Enregistrer',
          sections: [
            {
              title: 'Cookies nécessaires',
              description: 'Ces cookies sont indispensables au fonctionnement du site.',
              linkedCategory: 'necessary'
            },
            {
              title: 'Cookies de mesure d\'audience',
              description: 'Google Analytics mesure les visites pour améliorer le site.',
              linkedCategory: 'analytics'
            }
          ]
        }
      }
    }
  };
  const translations = language.translations[lang];
  translations.consentModal.footer = translations.consentModal.footer.replaceAll('href="/', 'href="' + prefix + '/');
  const cc = window.CookieConsent;
  if (!cc) {
    reject();
    if (settings) location.replace(prefix + '/politique-confidentialite.html#cookies');
    return;
  }
  // A refusal in another tab must also stop measurement on this page.
  let channel;
  try { channel = new BroadcastChannel('immeit-consent'); } catch { /* check on focus and events */ }
  function checkWithdrawal() {
    if (!loaded || window[disabled]) return;
    const choice = cc.getCookie();
    if (!choice?.services?.analytics?.includes('ga4')) reject();
  }
  // Cookies may reach a second browser process after the notification.
  // Act immediately on withdrawals. Never grant consent via a broadcast.
  if (channel) channel.onmessage = ({data}) => {
    if (data === 'withdraw' && loaded && !window[disabled]) reject();
  };
  function withdraw() {
    reject();
    channel?.postMessage('withdraw');
  }
  window.addEventListener('pageshow', checkWithdrawal);
  window.addEventListener('focus', checkWithdrawal);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) checkWithdrawal();
  });
  const ready = cc.run({
    hideFromBots: false,
    autoShow: !settings,
    guiOptions: { consentModal: { layout: 'box', position: 'bottom right' } },
    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: { services: { ga4: { label: 'Google Analytics 4', onAccept: accept, onReject: withdraw } } }
    },
    language
  });
  ready.then(() => {
    if (settings) cc.showPreferences();
    document.addEventListener('click', event => {
      const link = event.target.closest('a[href*="?cookies=1"]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      cc.showPreferences();
    });
  });
})();
