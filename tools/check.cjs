// Static regression checks for GitHub Pages. Run from the repository root.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { parse } = require('parse5');
const read = f => fs.readFileSync(f,'utf8');
const base = 'https://www.immeit.com';
const sitemap = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
assert.equal(new Set(sitemap).size,12);
const ids = new Map(), links = [];
const langs = ['fr','en','ar'];
const route = (lang,file) => (lang === 'fr' ? '/' : '/'+lang+'/') + (file==='index.html'?'':file);
assert.equal(sitemap.length,12);
assert.equal(new Set(sitemap).size,12);
const files = ['index.html','methodes-maintenance.html','climatisation.html','developpement-web.html','mentions-legales.html','politique-confidentialite.html','404.html'];
for (const lang of langs) {
  const messages = JSON.parse(read('locales/'+lang+'.json'));
  for (const [index,file] of files.entries()) {
    const path = route(lang,file);
    const html = read((lang==='fr'?'':lang+'/')+file);
    const nodes = [];
    function collect(node) {
      if (node.tagName) nodes.push({tag:node.tagName, ...Object.fromEntries(node.attrs.map(a=>[a.name,a.value])), contentText:node.childNodes[0]?.value});
      node.childNodes?.forEach(collect);
    }
    collect(parse(html));
    const one = tag => nodes.find(n=>n.tag===tag);
    const meta = key => nodes.find(n=>(n.name||n.property)===key)?.content;
    const canon = nodes.find(n=>n.rel==='canonical').href;
    assert.equal(canon,base+path);
    assert.equal(one('html').lang,lang);
    assert.equal(one('html').dir,lang==='ar'?'rtl':'ltr');
    assert.equal(nodes.filter(n=>n.tag==='h1').length,1);
    assert.equal(sitemap.includes(canon),index<4);
    assert.equal(meta('robots').includes('noindex'),index>=4);
    assert(meta('description') && one('title').contentText);
    if (index<6) {
      for (const code of [...langs,'x-default']) {
        const alt = nodes.find(n=>n.tag==='link'&&n.hreflang===code);
        assert.equal(alt.href,base+route(code==='x-default'?'fr':code,file));
      }
      assert.equal(meta('twitter:title'),one('title').contentText);
      assert.equal(meta('og:title'),one('title').contentText);
      assert.equal(meta('og:url'),canon);
      assert.deepEqual(nodes.filter(n=>n.property==='og:locale').map(n=>n.content),
        [{fr:'fr_FR',en:'en_GB',ar:'ar_SA'}[lang]],path+' Open Graph locale');
      const schema = nodes.filter(n=>n.type==='application/ld+json').map(n=>JSON.parse(n.contentText));
      assert(schema.length);
      if (!index) schema.find(n=>n['@type']==='FAQPage').mainEntity.forEach((q,i)=>assert.equal(q.name,messages['faq.q'+(i+1)]));
    }
    const policy = nodes.find(n=>n['http-equiv']==='Content-Security-Policy')?.content;
    for (const directive of ['form-action','object-src','base-uri','frame-src','worker-src','script-src-attr']) {
      assert(policy?.split('; ').includes(directive+" 'none'"), path+' '+directive);
    }
    for (const n of nodes.filter(n=>n.tag==='script' && n.src)) {
      assert(n.src.startsWith('/') && fs.existsSync(n.src.slice(1).split('?')[0]), path+' local script '+n.src);
    }
    if (!index) {
      const form = nodes.find(n=>n.id==='contactForm');
      assert.equal(form.method,'post');
      assert('hidden' in form && 'inert' in form);
      assert('disabled' in nodes.find(n=>n.id==='submitBtn'));
      assert(nodes.some(n=>n.id==='contactFallback'));
      assert(nodes.some(n=>n.href===route(lang,'politique-confidentialite.html')));
    }
    ids.set(path,new Set(nodes.map(n=>n.id).filter(Boolean)));
    for (const n of nodes) {
      if (n.tag==='img') assert.notEqual(n.alt,undefined);
      if (n.tag!=='a'||!n.href) continue;
      const dest = new URL(n.href,canon);
      if (dest.origin!==base || dest.pathname.startsWith('/img/')) continue;
      if (!n.hreflang) assert.equal(dest.pathname.split('/')[1]===lang,lang!=='fr',path+' → '+dest.pathname);
      links.push([path,dest]);
    }
  }
}
for (const [path,dest] of links) {
  assert(ids.has(dest.pathname),path+' → '+dest.pathname);
  if (dest.hash) assert(ids.get(dest.pathname).has(dest.hash.slice(1)),path+' → '+dest.href);
}
console.log(ids.size+' pages, '+links.length+' internal links checked.');
