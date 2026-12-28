// Run from the repository root. French pages are the templates.
// Resolve text and links before publishing so the locale never depends on JS.
const fs = require('node:fs');
const { parse, parseFragment } = require('parse5');
const read = file => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const assetVersion = 161;
const origin = 'https://www.immeit.com';
const langs = ['fr', 'en', 'ar'];
const ogLocale = {fr:'fr_FR', en:'en_GB', ar:'ar_SA'};
const pages = {
  'index.html': '', 'methodes-maintenance.html': 'mm.', 'developpement-web.html': 'web.',
  'climatisation.html': 'clim.', 'mentions-legales.html': 'legal.',
  'politique-confidentialite.html': 'privacy.', '404.html': '404.'
};
const folder = l => l === 'fr' ? '' : l + '/';
const url = (l, file) => '/' + folder(l) + (file === 'index.html' ? '' : file);
const esc = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const text = node => node.nodeName === '#text' ? node.value : node.childNodes.map(text).join('');
const plain = s => text(parseFragment(s.replace(/<br\s*\/?>/gi,' '))).replace(/\s+/g,' ').trim();
const attr = (node, key) => node.attrs.find(x => x.name === key)?.value;
const keys = ['web.maintenance.title','web.team.title','web.dashboard.title','web.showcase.title', ...Array.from(read('script.js').matchAll(/__\('([^']+)'\)/g), m => m[1])];
const dicts = Object.fromEntries(langs.map(l => [l, JSON.parse(read('locales/' + l + '.json'))]));
const out = new Map();

// Allow the exact boot scripts produced for this page. HTTP-only protections
// (frame-ancestors, HSTS, nosniff) must be configured at the hosting layer.
function protect(html) {
  const hashes = Array.from(html.matchAll(/<script>([\s\S]*?)<\/script>/g), ([,code]) =>
    "'sha256-" + require('node:crypto').createHash('sha256').update(code).digest('base64') + "'");
  const policy = [
    "default-src 'self'", "base-uri 'none'", "object-src 'none'", "frame-src 'none'", "worker-src 'none'", "form-action 'none'",
    "script-src 'self' https://www.googletagmanager.com " + hashes.join(' '),
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com",
    "connect-src 'self' https://immeit-contact.taphaniangrio.workers.dev https://api.web3forms.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com"
  ].join('; ');
  return html.replace(/^ *<meta http-equiv="Content-Security-Policy".*\n/gm,'')
    .replace(/(<meta charset=[^>]+>)/i, '$1\n  <meta http-equiv="Content-Security-Policy" content="' + policy + '">');
}

function schema(obj, l, file, t) {
  const type = obj['@type'];
  const label = k => plain(t[k]);
  const prefix = pages[file];
  const here = origin + url(l, file);
  if (obj['@graph']) obj['@graph'].forEach(x => schema(x,l,file,t));
  if (type === 'Service') {
    const topic = prefix || 'mm.';
    obj.url = prefix ? here : origin + url(l,'methodes-maintenance.html');
    const name = label(topic + 'hero.title');
    if (obj.name) obj.name = name;
    obj.serviceType = topic === 'web.' ? ['apps','sites','data','integration'].map(x => label('web.offer.' + x + '.title')) : name;
    obj.description = label(topic + 'meta.description');
    if (obj.hasOfferCatalog) {
      obj.hasOfferCatalog.name = name;
      obj.hasOfferCatalog.itemListElement.forEach((item,i) => item.itemOffered.name = label('mm.card' + (i+1) + '.title'));
    }
  }
  if (type === 'FAQPage') obj.mainEntity.forEach((q,i) => {
    q.name = label('faq.q'+(i+1));
    q.acceptedAnswer.text = (i === 3 ? 'IMMEITRIX — ' + label('mm.tools.immeitrix') + '. ' + label('faq.immeitrix.description') + ' ' : '') + label('faq.a'+(i+1));
  });
  if (type === 'WebPage') Object.assign(obj, {url:here,inLanguage:l,name:label(prefix+'meta.title'),description:label(prefix+'meta.description')});
  if (type === 'BreadcrumbList') obj.itemListElement.forEach((item,i) => {
    item.item = i ? here : origin + url(l,'index.html');
    item.name = label(i ? prefix+'hero.title' : 'crumb.home');
  });
  if (obj.knowsAbout) {
    obj.description = label('meta.description');
    if (l !== 'fr') obj.knowsAbout = ['mm.hero.title','mm.card2.title','mm.card3.title','mm.card4.title','clim.hero.title','web.hero.title'].map(label).concat(['RCM',l==='en'?'FMECA':'AMDEC']);
  }
  if (l !== 'fr' && obj.areaServed) obj.areaServed = l === 'en' ? ['Senegal','France','Mali','Côte d’Ivoire'] : ['السنغال','فرنسا','مالي','ساحل العاج'];
}

function render(source, file, l) {
  const t = dicts[l], prefix = pages[file];
  const title = plain(t[prefix+'meta.title']), desc = plain(t[prefix+'meta.description']);
  const here = origin + url(l,file);
  const meta = {language:l,description:desc,'og:title':title,'twitter:title':title,
    'og:description':desc,'twitter:description':desc,'og:image:alt':title,'og:url':here,'og:locale':ogLocale[l]};
  const edits = [];
  const replace = (loc,value) => edits.push([loc.startOffset,loc.endOffset,value]);
  const inside = (loc,value) => edits.push([loc.startTag.endOffset,loc.endTag.startOffset,value]);
  function visit(node) {
    const tag = node.tagName, loc = node.sourceCodeLocation;
    if (tag && loc?.startTag) {
      const get = k => attr(node,k);
      const set = (k,v) => {
        if (get(k) === v) return;
        const markup = k + '="' + esc(v) + '"';
        if (loc.attrs?.[k]) replace(loc.attrs[k],markup);
        else {
          const pos = loc.startTag.endOffset - (source[loc.startTag.endOffset-2] === '/' ? 2 : 1);
          edits.push([pos,pos,' '+markup]);
        }
      };
      const key = get('data-i18n');
      if (tag==='html') { set('lang',l); set('dir',l==='ar'?'rtl':'ltr'); }
      if (tag==='title') return inside(loc,esc(title));
      if (tag==='meta') {
        const name = get('name') || get('property');
        if (meta[name]) set('content',meta[name]);
        return;
      }
      if (tag==='link' && get('rel')==='canonical') set('href',here);
      if (tag==='script' && get('type')==='application/ld+json') {
        const obj = JSON.parse(text(node));
        schema(obj,l,file,t);
        return inside(loc,'\n  '+JSON.stringify(obj,null,2).replaceAll('\n','\n  ')+'\n  ');
      }
      if (get('class')==='lang-switcher') {
        const names = {fr:'Français',en:'English',ar:'العربية'};
        set('aria-label',t['nav.language']);
        return inside(loc,'\n'+langs.map(code=>'          <a href="'+url(code,file)+'" lang="'+code+'" hreflang="'+code+'" aria-label="'+names[code]+'"'+(l===code?' aria-current="page"':'')+'>'+code.toUpperCase()+'</a>').join('\n')+'\n        ');
      }
      if (tag==='a' && /^\/(?:$|#|\?|[^/]+\.html)/.test(get('href'))) set('href','/'+folder(l)+get('href').slice(1));
      if (get('class')==='kpi__num') return inside(loc,Number(get('data-target')).toLocaleString(l));
      if (key) {
        const val = t[key];
        if (val == null) throw Error(l+' missing '+key);
        if (get('data-i18n-attr')) set(get('data-i18n-attr'),val);
        else return inside(loc,val.replaceAll('href="/?', 'href="/'+folder(l)+'?'));
      }
    }
    node.childNodes?.forEach(visit);
  }
  visit(parse(source,{sourceCodeLocationInfo:true}));
  for(const [start,end,repl] of edits.sort((a,b)=>b[0]-a[0])) source=source.slice(0,start)+repl+source.slice(end);
  const alternates = [...langs,'x-default'].map(code=>'  <link rel="alternate" hreflang="'+code+'" href="'+origin+url(code==='x-default'?'fr':code,file)+'">').join('\n');
  const runtime = Object.fromEntries(keys.filter(k=>!prefix||k==='services.preview.close').map(k=>[k,k.startsWith('web.') ? plain(t[k]) : t[k]]));
  // Prioritise the fonts used above the fold instead of preloading Latin on Arabic pages.
  if (l === 'ar') {
    source = source.replace(/<link rel="preload" href="\/fonts\/archivo-[^>]*>/,
      [400,600,700].map(weight => '<link rel="preload" href="/fonts/ibm-plex-sans-arabic-'+weight+'.woff2" as="font" type="font/woff2" crossorigin>').join('\n  '));
  }
  if (!source.includes('src="/consent.js')) {
    source = source.replace('</head>', [
      '  <link rel="stylesheet" href="/vendor/cookieconsent-3.0.1/consent.css">',
      '  <script defer src="/vendor/cookieconsent-3.0.1/consent.umd.js"></script>',
      '  <script defer src="/consent.js?v='+assetVersion+'"></script>',
      '</head>'
    ].join('\n'));
  }
  return source
    .replace(/^ *<link rel="alternate" hreflang=.*\n/gm,'')
    .replace(/( *<link rel="canonical" [^>]*>)/,s=>file==='404.html'?s:s+'\n'+alternates)
    .replace(/<script id="messages" type="application\/json">.*?<\/script>\n  /g,'')
    .replace(/<script (?:defer )?src="\/i18n.js[^>]+>/,s=>'<script id="messages" type="application/json">'+JSON.stringify(runtime).replaceAll('<','\\u003c')+'</script>\n  '+s)
    .replace(/(\/(?:style\.css|consent\.js|i18n\.js|script\.js))\?v=\d+/g,'$1?v='+assetVersion);
}

for (const file of Object.keys(pages)) {
  const template = read(file);
  for (const l of langs) out.set(folder(l)+file,render(template,file,l));
}
const entries = [];
for (const file of Object.keys(pages).slice(0,4)) {
  for (const l of langs) {
    const refs = [...langs,'x-default'].map(code=>'    <xhtml:link rel="alternate" hreflang="'+code+'" href="'+origin+url(code==='x-default'?'fr':code,file)+'"/>');
    entries.push(['  <url>','    <loc>'+origin+url(l,file)+'</loc>',...refs,'  </url>'].join('\n'));
  }
}
out.set('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+entries.join('\n')+'\n</urlset>\n');
for (const l of langs) {
  const dest = url(l,'index.html')+'#engagements';
  const label = dicts[l]['nav.commitments'];
  out.set(folder(l)+'engagements.html',[
    '<!doctype html>','<html lang="'+l+'" dir="'+(l==='ar'?'rtl':'ltr')+'">','<head>',
    '  <meta charset="utf-8">','  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>'+label+' | IMMEIT</title>','  <link rel="canonical" href="'+origin+url(l,'index.html')+'">',
     '  <script>location.replace("'+url(l,'index.html')+'" + location.search + "#engagements")</script>',
    '  <meta http-equiv="refresh" content="0; url='+dest+'">',
    '</head>','<body><a href="'+dest+'">'+label+'</a></body>','</html>',''
  ].join('\n'));
}
for (const l of langs.slice(1)) fs.mkdirSync(l,{recursive:true});
for (const [file,content] of out) {
  const output = file.endsWith('.html') ? protect(content) : content;
  if (!fs.existsSync(file) || read(file)!==output) fs.writeFileSync(file,output);
}
