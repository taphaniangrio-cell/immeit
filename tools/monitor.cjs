// Read-only production checks. No message, personal data, credential or browser session.
const assert = require('node:assert/strict');
const https = require('node:https');
const {resolveMx} = require('node:dns').promises;
const {setTimeout: wait} = require('node:timers/promises');
const apex = 'https://immeit.com';
const site = 'https://www.immeit.com';
const contact = 'https://immeit-contact.taphaniangrio.workers.dev/api/contact';
const origin = {Origin: site, 'Access-Control-Request-Method':'POST','Access-Control-Request-Headers':'content-type'};

function request(url, preflight = false) {
  return new Promise((resolve,reject) => {
    const req = https.request(url, {agent:false, method:preflight?'OPTIONS':'GET',
      headers: preflight ? origin : {}, signal:AbortSignal.timeout(12000)}, res => {
      const cert = res.socket.getPeerCertificate();
      const days = (Date.parse(cert.valid_to) - Date.now()) / 86400000;
      let html = '';
      res.setEncoding('utf8');
      res.on('error', reject);
      res.on('data', chunk => {
        html += chunk;
        if (html.length > 2000000) res.destroy(Error('Réponse trop volumineuse'));
      });
      res.on('end', () => resolve({status:res.statusCode, headers:res.headers, days, html}));
    });
    req.on('error',reject);
    req.end();
  });
}

function secure(result) {
  // Vercel normally attempts renewal 14 to 30 days before expiry.
  assert(result.days > 10, 'Certificat expirant dans 10 jours ou moins');
  const hsts = result.headers['strict-transport-security'] || '';
  assert(/^max-age=\d+$/i.test(hsts) && Number(hsts.split('=')[1]) >= 2592000, 'Politique HSTS inattendue');
}
function home(page, lang) {
  secure(page);
  assert.equal(page.status,200);
  assert.equal(page.headers['x-frame-options'],'DENY');
  assert.equal(page.headers['x-content-type-options'],'nosniff');
  assert.match(page.headers['content-security-policy']||'',/frame-ancestors 'none'/);
  assert.equal(page.headers['referrer-policy'],'strict-origin-when-cross-origin');
  assert.equal(page.headers['permissions-policy'],'camera=(), microphone=(), geolocation=()');
  assert(!/noindex/i.test(page.headers['x-robots-tag']||''),'Accueil non indexable');
  assert(page.html.includes('lang="'+lang+'"') && page.html.includes('id="contactForm"') &&
    page.html.includes('id="contactFallback"') && page.html.includes(contact),'Accueil ou contact incomplet');
}
function service(r) {
  assert.equal(r.status,204);
  assert.equal(r.headers['access-control-allow-origin'],site);
  assert.match(r.headers['access-control-allow-methods']||'',/\bPOST\b/i);
  assert.match(r.headers['access-control-allow-headers']||'',/content-type/i);
}
function selftest() {
  const ok = {days:45, headers:{'strict-transport-security':'max-age=2592000'}};
  secure(ok);
  assert.throws(()=>secure({...ok,days:9}),/Certificat/);
  assert.throws(()=>secure({...ok,headers:{}}),/HSTS/);
  assert.throws(()=>home({...ok,status:503},'fr'));
  assert.throws(()=>service({status:502}));
  assert.throws(()=>service({status:204,headers:{}}));
  console.log('Détection simulée des incidents OK');
}
async function monitor() {
  const checks = [
    ['Racine',async()=>{
      const r=await request(apex+'/en/');
      secure(r);
      assert.equal(r.status,301);
      assert.equal(r.headers.location,site+'/en/');
      return Math.floor(r.days)+' jours de validité TLS';
    }],
    ...['fr','en','ar'].map(lang=>[lang,async()=>{
      const r=await request(site+(lang==='fr'?'/':'/'+lang+'/'));
      home(r,lang);
      return Math.floor(r.days)+' jours de validité TLS';
    }]),
    ['Service de contact (OPTIONS, sans envoi)',async()=>service(await request(contact,true))],
    ['Réception MX',async()=>{
      const mx=await resolveMx('immeit.com');
      assert(mx.some(x=>x.exchange.toLowerCase()==='mail-fr.securemail.pro' && x.priority===10),'MX AMEN absent ou modifié');
    }]
  ];
  await Promise.all(checks.map(async ([name,check])=>{
    for (const delay of [0,5000,15000]) {
      await wait(delay);
      try { const detail=await check();console.log(name,'OK',detail||'');return; }
      catch(err) {
        if(delay!==15000) continue;
        const msg=String(err.code==='ERR_ASSERTION'?err.message:err.code||'Erreur réseau').split('\n')[0].slice(0,150);
        console.error('::error title=IMMEIT — '+name+'::'+msg.replaceAll('%','%25').replaceAll('\r',''));
        process.exitCode=1;
      }
    }
  }));
}
selftest();
if (!process.argv.includes('--self-test')) monitor().catch(e=>{console.error(e.message);process.exitCode=1});
