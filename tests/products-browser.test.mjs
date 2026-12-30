import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const screenshots = path.join(root, 'test-output/products-browser');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };

test('Products catalog and drafts: Arabic/English mobile and desktop browser QA', { timeout: 120000 }, async () => {
  await mkdir(screenshots, { recursive: true });
  let browser;
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.includes('\\') || pathname.split('/').includes('..') || !pathname.startsWith('/')) { res.writeHead(400); res.end(); return; }
      if (pathname.endsWith('/')) pathname += 'index.html';
      const filepath = path.resolve(dist, '.' + pathname);
      if (!filepath.startsWith(dist + path.sep)) { res.writeHead(404); res.end(); return; }
      const bytes = await readFile(filepath);
      res.writeHead(200, { 'content-type': mime[path.extname(filepath)] || 'application/octet-stream' });
      res.end(bytes);
    } catch { res.writeHead(404); res.end(); }
  });
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    const origin = 'http://127.0.0.1:' + server.address().port;
    browser = await chromium.launch({ headless: true });
    for (const [device, width, height, locale] of [['mobile', 390, 844, 'ar-EG'], ['desktop', 1440, 900, 'en-US']]) {
      const context = await browser.newContext({ viewport: { width, height }, locale });
      await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', err => errors.push(err.message));
      try {
        await page.goto(origin + '/products/');
        await page.locator('.pd-card').first().waitFor();
        assert.equal(await page.locator('.pd-card').count(), 10);
        const raisName = page.locator('.pd-card[href="/products/raiselhay/"] h2');
        assert.equal(await raisName.innerText(), locale.startsWith('ar') ? 'رئيس الحي' : 'Rais El-Hay (District Chief)');
        assert.equal(await page.locator('html').getAttribute('dir'), locale.startsWith('ar') ? 'rtl' : 'ltr');
        assert.equal(await page.locator('.pd-status-draft').count(), 9);
        assert.equal(await page.locator('.pd-card[href="/products/zasnake/"]').count(), 1);
        assert.ok(await page.locator('.pd-card').first().textContent().then(s => s.includes('ZaQuarry')));
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), device + ' catalog overflow');
        await page.locator('.pd-card .pd-visual img').evaluateAll(async images => {
          for (const img of images) { img.loading = 'eager'; await img.decode(); }
        });
        assert.equal(await page.locator('.pd-card .pd-visual img').count(), 10);
        for (const visual of await page.locator('.pd-card .pd-visual').all()) {
          const {width,height} = await visual.boundingBox();
          assert.ok(Math.abs(width / height - 4 / 3) < 0.03, device + ' card ratio');
        }
        await page.screenshot({ path: path.join(screenshots, device + '-catalog.png'), fullPage: true });
        await page.locator('#pd-lang').click();
        assert.equal(await page.locator('html').getAttribute('dir'), locale.startsWith('ar') ? 'ltr' : 'rtl');
        assert.equal(await raisName.innerText(), locale.startsWith('ar') ? 'Rais El-Hay (District Chief)' : 'رئيس الحي');
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), device + ' switched catalog overflow');
        await page.locator('.pd-card[href="/products/zaquarry/"]').click();
        await page.locator('.pd-detail-hero').waitFor();
        assert.match(await page.locator('h1').textContent(), /ZaQuarry/);
        assert.equal(await page.locator('.pd-card[href="/products/raiselhay/"] h3').innerText(), locale.startsWith('ar') ? 'Rais El-Hay (District Chief)' : 'رئيس الحي');
        assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex, follow');
        assert.equal(await page.locator('a.pd-cta').count(), 0);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), device + ' draft overflow');
        assert.equal(await page.locator('.pd-gallery').count(), 0);
        assert.equal(await page.locator('.pd-banner').count(), 1);
        await page.locator('img').evaluateAll(images => Promise.all(images.map(img => {
          img.loading = 'eager';
          return img.decode();
        })));
        await page.screenshot({ path: path.join(screenshots, device + '-zaquarry.png'), fullPage: true });
        await page.locator('.pd-card[href="/products/zasnake/"]').click();
        await page.locator('.pd-banner').evaluate(img => img.decode());
        assert.equal(await page.locator('h1').innerText(), 'ZaSnake');
        for (let i = 0; i < 2; i++) {
          const lang = await page.locator('html').getAttribute('lang');
          assert.equal(await page.locator('.pd-detail-hero .pd-status').innerText(), lang === 'ar' ? 'قيد التجربة المغلقة' : 'Closed testing');
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          await page.screenshot({ path: path.join(screenshots, device + '-zasnake-' + lang + '.png') });
          await page.locator('#pd-lang').click();
        }
        assert.equal(await page.locator('.snake-links a').first().getAttribute('href'), '/zasnake/');
        for (const [slug, name, ar, en] of [
          ['zawallet', 'ZaWallet', 'قيد التجربة', 'In testing'],
          ['zamister', 'ZaMister', 'قريبًا', 'Coming soon'],
          ['zafleet', 'ZaFleet', 'نموذج تجريبي', 'Prototype'],
        ]) {
          await page.locator('.pd-card[href="/products/' + slug + '/"]').click();
          assert.equal(await page.locator('h1').innerText(), name);
          assert.equal(await page.locator('.pd-gallery, .pd-cta').count(), 0);
          assert.equal(await page.locator('.pd-banner').evaluate(async img => {
            await img.decode();
            return img.naturalWidth;
          }), 2520);
          await page.locator('.pd-icon').evaluate(img => img.decode());
          for (let i = 0; i < 2; i++) {
            const lang = await page.locator('html').getAttribute('lang');
            assert.equal(await page.locator('.pd-detail-hero .pd-status').innerText(), lang === 'ar' ? ar : en);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
            await page.screenshot({ path: path.join(screenshots, device + '-' + slug + '-' + lang + '.png') });
            await page.locator('#pd-lang').click();
          }
        }
        for (const [slug, name, ar, en] of [
          ['zaphoto', 'ZaPhoto', 'إصدار محلي', 'Local release'],
          ['raiselhay', 'Rais El-Hay (District Chief)', 'قيد التطوير والتجربة', 'In development and testing'],
          ['zadrive', 'ZaDrive', 'قيد التطوير', 'Under development'],
        ]) {
          await page.locator('.pd-card[href="/products/' + slug + '/"]').click();
          assert.equal(await page.locator('h1').innerText(), slug === 'raiselhay' && await page.locator('html').getAttribute('lang') === 'ar' ? 'رئيس الحي' : name);
          assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'), 'noindex, follow');
          assert.equal(await page.locator('a.pd-cta').count(), slug === 'raiselhay' ? 2 : 0);
          assert.equal(await page.locator('.pd-banner').evaluate(async img => { await img.decode(); return img.naturalWidth; }), 2520);
          await page.locator('.pd-icon').evaluate(img => img.decode());
          for (let i = 0; i < 2; i++) {
            const lang = await page.locator('html').getAttribute('lang');
            assert.equal(await page.locator('.pd-detail-hero .pd-status').innerText(), lang === 'ar' ? ar : en);
            if (slug === 'raiselhay') {
              const expected = lang === 'ar' ? 'رئيس الحي' : 'Rais El-Hay (District Chief)';
              assert.equal(await page.locator('h1').innerText(), expected);
              assert.equal(await page.title(), expected + ' — Zayed Art');
              assert.equal(await page.locator('.pd-banner').getAttribute('alt'), expected);
            }
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
            const summary = await page.locator('[data-i18n="' + slug + '_summary"]').first().innerText();
            assert.match(summary, lang === 'ar' ? /الذكاء الاصطناعي/ : /AI-/i);
            await page.screenshot({ path: path.join(screenshots, device + '-' + slug + '-' + lang + '.png'), fullPage: true });
            await page.locator('#pd-lang').click();
          }
        }
        await page.goto(origin + '/products/zasif/');
        assert.equal(await page.locator('h1').innerText(),'ZaSIF');
        assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'index, follow');
        const sitemap=await context.request.get(origin+'/sitemap.xml');
        assert.match(await sitemap.text(),/https:\/\/zayedart\.com\/products\/zasif\//);
        assert.equal(await page.locator('.pd-gallery img').count(),3);
        const exe='/assets/ZaSIF/downloads/ZaSIF-Setup-v1.8.2.exe';
        assert.equal(await page.locator('a[download][href="'+exe+'"]').count(),1);
        assert.equal(await page.locator('.pd-hero .pd-cta, .pd-hero .pd-download-notice, .pd-hero [data-i18n="zasif_version"], .pd-hero [data-i18n="zasif_tagline"]').count(),0);
        const download=await context.request.get(origin+exe);
        assert.equal(download.status(),200);
        const bytes=await download.body();
        assert.equal(bytes.subarray(0,2).toString(),'MZ');
        const release=JSON.parse(await readFile(path.join(root,'data/products.json'),'utf8')).products.find(p=>p.slug==='zasif');
        assert.equal(createHash('sha256').update(bytes).digest('hex'),release.downloadSha256);
        for(let i=0;i<2;i++){
          const lang=await page.locator('html').getAttribute('lang');
          const notices=await page.locator('.pd-download-notice').allTextContents();
          assert.equal(notices.length,1);
          const banner=await page.locator('.pd-hero .pd-banner').boundingBox();
          assert.ok(banner && banner.height>0);
          for(const selector of ['a[download][href="'+exe+'"]','.pd-download-notice','[data-i18n="zasif_version"]','[data-i18n="zasif_tagline"]']){
            const detail=page.locator('.pd-detail '+selector);
            assert.equal(await detail.count(),1);
            const box=await detail.boundingBox();
            assert.ok(box && box.y>=banner.y+banner.height,selector+' must follow the cover');
          }
          for(const notice of notices){assert.match(notice,/SmartScreen/);assert.doesNotMatch(notice,/checksum|SHA-256|بصمة/i);}
          const visible=await page.locator('body').innerText();
          assert.doesNotMatch(visible,/SHA-256/i);
          assert.ok(!visible.includes(release.downloadSha256));
          assert.equal(await page.locator('.pd-download-notice p').first().evaluate(el=>getComputedStyle(el).color),'rgb(25, 26, 35)');
          assert.equal(await page.locator('[data-i18n="zasif_category"]').innerText(),lang==='ar'?'أدوات ويندوز':'Windows Tools');
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
          await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode();})));
          await page.screenshot({path:path.join(screenshots,device+'-zasif-'+lang+'.png'),fullPage:true});
          await page.locator('#pd-lang').click();
        }
        await page.goto(origin + '/products/zamedia/');
        assert.equal(await page.locator('h1').innerText(),'ZaMedia Player');
        assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex, follow');
        assert.doesNotMatch(await sitemap.text(),/https:\/\/zayedart\.com\/products\/zamedia\//);
        assert.equal(await page.locator('a.pd-cta').count(),0);
        assert.equal(await page.locator('.pd-gallery img').count(),2);
        assert.equal(await page.locator('.pd-banner').evaluate(async img=>{await img.decode();return img.naturalWidth;}),2520);
        for(let i=0;i<2;i++){
          const lang=await page.locator('html').getAttribute('lang');
          assert.equal(await page.locator('.pd-detail-hero .pd-status').innerText(),lang==='ar'?'قيد التحضير للاختبار الداخلي':'Preparing for internal testing');
          const version=await page.locator('[data-i18n="zamedia_version"]').innerText();
          assert.match(version,/7\.2/);
          assert.match(version,lang==='ar'?/مجاني بالكامل/:/Free/);
          assert.equal(await page.locator('.pd-hero [data-i18n="zamedia_version"], .pd-hero [data-i18n="zamedia_tagline"]').count(),0);
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
          await page.locator('img').evaluateAll(images=>Promise.all(images.map(img=>{img.loading='eager';return img.decode();})));
          const gallery=await page.locator('.pd-gallery img').first().boundingBox();
          assert.ok(gallery.height>=360);
          await page.screenshot({path:path.join(screenshots,device+'-zamedia-'+lang+'.png'),fullPage:true});
          await page.locator('#pd-lang').click();
        }
        await page.goto(origin + '/products/raiselhay/');
        for (const [slug, title, other] of [['privacy', /Privacy Policy/, 'terms'], ['terms', /Terms & Conditions/, 'privacy']]) {
          const route = '/products/raiselhay/' + slug + '/';
          const link = page.locator('a.pd-cta[href="' + route + '"]');
          assert.equal(await link.count(), 1);
          const response = await Promise.all([page.waitForNavigation(), link.click()]);
          assert.equal(response[0].status(), 200);
          assert.match(await page.title(), title);
          assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'), 'https://zayedart.com' + route);
          for (const [lang, dir] of [['ar', 'rtl'], ['en', 'ltr']]) {
            const article = page.locator('article#' + lang);
            assert.ok(await article.isVisible());
            assert.equal(await article.getAttribute('lang'), lang);
            assert.equal(await article.getAttribute('dir'), dir);
            assert.equal(await article.locator('a[href="mailto:ahmed@zayedart.com"]').count(), 1);
            await page.locator('.rh-nav a[href="#' + lang + '"]').click();
            assert.equal(new URL(page.url()).hash, '#' + lang);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), device + ' legal overflow');
          }
          assert.ok(await page.locator('.rh-nav a[href="/products/raiselhay/' + other + '/"]').isVisible());
          await page.screenshot({path: path.join(screenshots, device + '-raiselhay-' + slug + '.png'), fullPage: true});
          await page.locator('.rh-header a[href="/products/raiselhay/"]').click();
        }
        assert.deepEqual(errors, [], device + ' browser errors');
      } finally { await context.close(); }
    }
  } finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
});
