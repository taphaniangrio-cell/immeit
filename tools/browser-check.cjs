// Default: installed Chrome. Set SITE_BROWSER to firefox or webkit for Playwright builds. No live calls or real leads.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, firefox, webkit } = require('playwright-core');
const engine = process.env.SITE_BROWSER || 'chrome';
const origin = 'https://site.test';
const files = ['','methodes-maintenance.html','developpement-web.html','climatisation.html',
  'mentions-legales.html','politique-confidentialite.html','404.html'];

async function check(browser, language) {
  const base = origin + (language === 'fr' ? '/' : '/' + language + '/');
  const context = await browser.newContext({ viewport:{width:390,height:844}, reducedMotion:'reduce' });
  const page = await context.newPage();
  const errors = [], external = [], posts = [];
  let blockScript = false, scenario = 'success';
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => {
    if (/Content Security Policy/i.test(msg.text())) errors.push(msg.text());
  });
  // Serve only the local tree. Intercept both delivery routes and Analytics.
  await page.context().route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'POST') {
      posts.push(request);
      if (scenario === 'lost') return route.abort();
      if (scenario === 'invalid-json') return route.fulfill({body:'Unexpected reply'});
      const status = {limited:429, denied:403, invalid:422, smtp:502}[scenario];
      if (status) return route.fulfill({status,json:{success:false}});
      if (scenario !== 'success' && posts.length === 1)
        return route.fulfill({status:503,json:{success:false}});
      if (scenario === 'lost-backup') return route.abort();
      return route.fulfill({json:{success:scenario !== 'failure'}});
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
  const peer = await page.context().newPage();
  await peer.goto(base+'climatisation.html');
  const disabled = () => window['ga-disable-G-5YZR5ML3JB'];
  assert.equal(await peer.evaluate(disabled),false);
  await page.evaluate(() => document.cookie = '_ga_test=1;path=/');
  await page.locator('footer a[href*="cookies=1"]').first().click();
  await choose('necessary');
  await page.waitForFunction(() => !document.cookie.includes('_ga_test'));
  await peer.bringToFront();
  await peer.waitForFunction(disabled, null, {polling:100,timeout:6000});
  assert.equal(await peer.evaluate(() => {
    const count = window.dataLayer.length;
    window.trackSiteEvent('contact_intent');
    return window.dataLayer.length === count;
  }),true);
  await peer.close();
  assert.deepEqual(external,Array(2).fill('www.googletagmanager.com'));
  external.length = 0;

  blockScript = true;
  await page.goto(base + '#contact');
  assert(await page.locator('#contactForm').isHidden());
  assert(await page.locator('#contactFallback').isVisible());
  assert(await page.locator('#contact a[href^="mailto:"]').isVisible());
  blockScript = false;

  await page.goto(base);
  // WebKit on Windows may skip links with the default keyboard setting.
  if (engine === 'webkit') await page.locator('.skip-link').focus();
  else await page.keyboard.press('Tab');
  assert(await page.locator('.skip-link').evaluate(el => el.matches(':focus')));
  await page.keyboard.press('Enter');
  await page.waitForSelector('main h1:focus');
  const menu = page.locator('#hamburger');
  await menu.press('Enter');
  assert.equal(await menu.getAttribute('aria-expanded'),'true');
  assert(await page.locator('#navLinks a:focus').count());
  await page.keyboard.press('Escape');
  assert.equal(await menu.getAttribute('aria-expanded'),'false');
  assert(await menu.evaluate(el => el.matches(':focus')));

  await page.goto(base + '?cookies=1');
  await choose('all');
  for (const file of files) {
    await page.goto(base+file);
    assert.equal(await page.locator('script[src*="googletagmanager"]').count(),files.indexOf(file)<4 ? 1 : 0);
  }
  await page.goto(base + '#contact');
  const message = page.locator('#message');
  const notice = page.locator('#charCountNotice');
  const labels = JSON.parse(fs.readFileSync('locales/'+language+'.json','utf8'));
  assert.equal(await page.locator('#charCounter .sr-only').textContent(),labels['form.remaining']);
  await message.fill('x'.repeat(1980));
  assert.equal(await page.locator('#charCountValue').textContent(),'20');
  await page.waitForFunction(text=>document.querySelector('#charCountNotice').textContent===text,labels['form.remaining']+' 20');
  await message.fill('x'.repeat(1999));
  await message.fill('x'.repeat(2000));
  await page.waitForFunction(text=>document.querySelector('#charCountNotice').textContent===text,labels['form.limitReached']);
  await message.fill('');
  assert.equal(await notice.textContent(),'');
  assert.equal(await page.locator('#charCountValue').textContent(),'2000');
  assert.equal(posts.length,0);

  const ambiguous = ['smtp','lost','invalid-json','lost-backup'];
  for (const scenarioName of ['empty','success','backup','failure','limited','denied','invalid',...ambiguous]) {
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
      if (fill) form.requestSubmit();
    },scenario !== 'empty');
    if (scenario === 'empty') {
      assert.equal(await page.locator('[aria-invalid=true]').count(),5);
      assert.equal(await page.evaluate(() => document.activeElement.id),'prenom');
      assert.equal(posts.length,0);
      continue;
    }
    await page.waitForFunction(() => !document.querySelector('#submitBtn').disabled);
    const confirmed = ['success','backup'].includes(scenario);
    assert.equal(posts.length,['failure','backup','lost-backup'].includes(scenario) ? 2 : 1,scenario);
    const leads = await page.evaluate(() => Array.from(window.dataLayer || [])
      .filter(item => item[0] === 'event' && item[1] === 'generate_lead').map(item=>item[2]));
    assert.deepEqual(leads, confirmed ? [{language,service:'air'}] : [],scenario);
    if (ambiguous.includes(scenario)) {
      const link = await page.locator('#formStatus a').getAttribute('href');
      assert(!link.includes('body='));
      assert.match(await page.locator('#formStatus').innerText(),/[a-f0-9]{12}/);
    }
    const body = posts[0].postDataJSON();
    if (posts.length === 2) {
      assert.equal(new URL(posts[1].url()).hostname,'api.web3forms.com');
      assert(new URLSearchParams(posts[1].postData()).get('subject').endsWith(body.sujet));
    }
    assert.equal(await page.locator('#message').inputValue(),confirmed ? '' : body.message);
    assert(await page.locator('#formStatus').isVisible());
    assert(!page.url().includes('alice'));
  }
  assert(external.every(host => host==='www.googletagmanager.com'));
  await page.goto(base+'?cookies=1');
  await choose('necessary');
  external.length = 0;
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
  console.log(engine, language, 'OK: consent, keyboard, 11 form scenarios, conversions, catalogue, 49 layouts, 14 axe checks');
  await context.close();
}

(async () => {
  const browser = engine === 'chrome' ? await chromium.launch({channel:'chrome'})
    : await ({firefox,webkit})[engine].launch();
  console.log(engine, browser.version());
  try {
    for (const language of ['fr','en','ar']) await check(browser,language);
  } finally { await browser.close(); }
})().catch(error=>{ console.error(engine,error); process.exitCode=1; });
