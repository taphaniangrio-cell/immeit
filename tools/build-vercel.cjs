// Build the public site without exposing the repository, local audits or tools.
// GitHub Pages continues serving the original emergency copy during migration.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'dist');
const countries = {fr:'États-Unis', en:'United States', ar:'الولايات المتحدة'};
const privacy = {
  fr: 'Pour diffuser et sécuriser ce site, Vercel Inc. (États-Unis) traite des données techniques, notamment votre adresse IP.',
  en: 'To deliver and secure this site, Vercel Inc. (United States) processes technical data, including your IP address.',
  ar: 'لتوفير هذا الموقع وتأمينه، تعالج شركة Vercel Inc. (الولايات المتحدة) بيانات تقنية تشمل عنوان بروتوكول الإنترنت الخاص بكم.'
};

function render(file, lang) {
  let html = fs.readFileSync(path.join(root, file), 'utf8');
  const replace = (key, value) => {
    const tag = '<p data-i18n="' + key + '">';
    assert(html.includes(tag), key);
    const start = html.indexOf(tag) + tag.length;
    html = html.slice(0, start) + value + html.slice(html.indexOf('</p>', start));
  };
  if (file.endsWith('mentions-legales.html')) {
    replace('legal.hebergeur.1','<strong dir="ltr">Vercel Inc.</strong>');
    replace('legal.hebergeur.2','<bdi>440 N Barranca Avenue #4133, Covina, CA 91723</bdi> — ' + countries[lang]);
    replace('legal.hebergeur.3','<a dir="ltr" href="https://vercel.com" target="_blank" rel="noopener noreferrer">https://vercel.com</a>');
  }
  if (file.endsWith('politique-confidentialite.html')) {
    const before = '<p data-i18n="privacy.partage.1">';
    assert(html.includes(before));
    html = html.replace(before, '<p>' + privacy[lang] + '</p>\n        ' + before);
  }
  fs.writeFileSync(path.join(out,file),html);
}

fs.mkdirSync(out,{recursive:true});
for (const dir of ['fonts','img','vendor']) {
  fs.cpSync(path.join(root,dir),path.join(out,dir),{recursive:true});
}
for (const f of fs.readdirSync(root)) {
  if (/^(?:logo-[\w-]+\.(?:webp|jpeg)|og-[\w-]+\.png|(?:consent|i18n|script)\.js|style\.css|robots\.txt|sitemap\.xml)$/.test(f))
    fs.copyFileSync(path.join(root,f),path.join(out,f));
}
for (const lang of Object.keys(countries)) {
  const folder = lang==='fr' ? '' : lang;
  fs.mkdirSync(path.join(out,folder),{recursive:true});
  for (const page of ['index','404','climatisation','developpement-web','methodes-maintenance','engagements','mentions-legales','politique-confidentialite'])
    render(path.join(folder,page+'.html'),lang);
}
