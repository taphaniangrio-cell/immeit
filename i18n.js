// Each language is a static document. No dictionary request or late DOM swap.
(() => {
  const currentLang = document.documentElement.lang;
  const messages = JSON.parse(document.getElementById('messages').textContent);
  window.I18N = {
    currentLang,
    __: key => messages[key] ?? null,
    onLanguageChange: fn => fn(currentLang)
  };

  // Keep deep links, including catalogue entries updated with pushState.
  function syncLinks() {
    document.querySelectorAll('.lang-switcher a').forEach(link => {
      link.search = location.search;
      link.hash = location.hash;
    });
  }
  for (const event of ['pageshow', 'hashchange', 'popstate', 'catalogchange']) {
    window.addEventListener(event, syncLinks);
  }
  syncLinks();
})();
