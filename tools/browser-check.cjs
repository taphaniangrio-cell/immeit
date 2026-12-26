// Run from the repository root with Chrome installed. No live calls or real leads.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright-core');
const origin = 'https://site.test';
const files = ['','methodes-maintenance.html','developpement-web.html','climatisation.html',
  'mentions-legales.html','politique-confidentialite.html','404.html'];

async function check(browser, language) {
  const base = origin + (language === 'fr' ? '/' : '/' + language + '/');
  const page = await browser.newPage({ viewport:{width:390,height:844}, reducedMotion:'reduce' });
  const errors = [], external = [], posts = [];
  let blockScript = false, scenario = 'success';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (/Content Security Policy/i.test(msg.text())) errors.push(msg.text());
  });
  // Serve only the local tree. Intercept both delivery routes and Analytics.
  await page.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'POST') {
      posts.push(request);
      const success = scenario === 'success' || (scenario === 'backup' && posts.length === 2);
      return route.fulfill({json:{success}});
    }
    if (url.origin !== origin) {
      external.push(url.hostname);
      return route.fulfill({contentType:'text/javascript',body:''});
    }
    if (blockScript && url.pathname === '/script.js') return route.abort();
    const file = url.pathname === '/axe.min.js' ? require.resolve('axe-core/axe.min.js')
      : path.resolve('.' + url.pathname.replace(/\/$/, '/index.html'));
    if (!file.startsWith(process.cwd() + path.sep) || !fs.existsSync(file)) {
      errors.push('Missing asset ' + url.pathname);
      return route.abort();
    }
    return route.fulfill({path:file});
  });
  page.setDefaultTimeout(10000);
  const choose = role => page.locator('#cc-main [data-role="'+role+'"]:visible').last().click();
  await page.goto(base);
  await choose('necessary');
  assert.deepEqual(external, []);
  await page.goto(base + '?cookies=1');
  await choose('all');
  await page.waitForSelector('script[src*="googletagmanager"]',{state:'attached'});
  await page.evaluate(() => document.cookie = '_ga_test=1;path=/');
  await page.locator('footer a[href*="cookies=1"]').first().click();
  await choose('necessary');
  await page.waitForFunction(() => !document.cookie.includes('_ga_test'));
  assert.deepEqual(external,['www.googletagmanager.com']);
  external.length = 0;

  blockScript = true;
  await page.goto(base + '#contact');
  assert(await page.locator('#contactForm').isHidden());
  assert(await page.locator('#contactFallback').isVisible());
  assert(await page.locator('#contact a[href^="mailto:"]').isVisible());
  blockScript = false;

  for (const scenarioName of ['empty','success','backup','failure']) {
    scenario = scenarioName;
    posts.length = 0;
    await page.goto(base + '?request=air&case=' + scenario + '#contact');
    assert(await page.locator('#messageHint').isVisible());
    assert(await page.locator('#subject').inputValue());
    await page.evaluate(fill => {
      const form = document.querySelector('#contactForm');
      if (fill) {
        for (const [id,value] of Object.entries({prenom:'Alice',nom:'Test',email:'alice@example.com',message:'Message fictif de test'}))
          document.getElementById(id).value = value;
      } else document.querySelector('#subject').value = '';
      form.requestSubmit();
    },scenario !== 'empty');
    if (scenario === 'empty') {
      assert.equal(await page.locator('[aria-invalid=true]').count(),5);
      assert.equal(await page.evaluate(() => document.activeElement.id),'prenom');
      assert.equal(posts.length,0);
      continue;
    }
    await page.waitForFunction(() => !document.querySelector('#submitBtn').disabled);
    assert.equal(posts.length,scenario === 'success' ? 1 : 2);
    const body = posts[0].postDataJSON();
    if (posts.length === 2) {
      assert.equal(new URL(posts[1].url()).hostname,'api.web3forms.com');
      assert(new URLSearchParams(posts[1].postData()).get('subject').endsWith(body.sujet));
    }
    assert.equal(await page.locator('#message').inputValue(),scenario === 'failure' ? body.message : '');
    assert(await page.locator('#formStatus').isVisible());
    assert(!page.url().includes('alice'));
  }
  await page.goto(base+'developpement-web.html#web-team');
  await page.locator('a[data-demo]').first().click();
  await page.locator('#subject').waitFor();
  const subject = await page.locator('#subject').inputValue();
  assert(subject.includes(JSON.parse(fs.readFileSync('locales/'+language+'.json'))['web.team.title']));
  assert(await page.locator('#subject').isEditable());
  for (const code of ['web-maintenance','web-dashboard','web-showcase','immeitrix','maintenance','unknown']) {
    await page.goto(base+'?request='+code+'#contact');
    const value = await page.locator('#subject').inputValue();
    assert.equal(!!value,code !== 'unknown');
    assert(!/[<>]|null|undefined/.test(value));
  }

  for (const file of files) {
    await page.goto(base+file);
    await page.addScriptTag({url:'/axe.min.js'});
    for (const width of [320,390,768,1024,1280,1440,1920]) {
      await page.setViewportSize({width,height:900});
      await page.evaluate(() => document.fonts.ready);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), file+' '+width);
      if (width !== 390 && width !== 1440) continue;
      const violations = await page.evaluate(async () => {
        const result = await axe.run(document, {runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations']});
        return result.violations.map(v => [v.id,v.nodes[0].target]);
      });
      assert.deepEqual(violations, [], file+' '+width+': '+JSON.stringify(violations));
    }
  }
  assert.deepEqual(external, []);
  await page.goto(base+'developpement-web.html');
  assert.equal(await page.locator('.web-hero__proof img').evaluate(el => getComputedStyle(el).aspectRatio),'16 / 10');
  assert.deepEqual(errors, []);
  console.log(language, 'OK: consent, contact, catalogue, 49 layouts, 14 axe checks');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    for (const language of ['fr','en','ar']) await check(browser,language);
  } finally { await browser.close(); }
})();
