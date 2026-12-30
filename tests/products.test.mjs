import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProducts, renderCatalog, renderLanding } from '../shared/products.mjs';
const products = validateProducts(JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url), 'utf8')));
test('catalog links to every product including the ZaSnake introduction', () => {
 const html = renderCatalog(products);
 for (const p of products) assert.ok(html.includes(p.existingPage || '/products/' + p.slug + '/'));
 assert.ok(html.includes('href="/products/zasnake/"'));
});
test('ZaSnake retains its detailed page and legal links without a public download', () => {
 const game = products.find(p => p.slug === 'zasnake');
 const html = renderLanding(game, products);
 assert.ok(game.draft);
 for (const url of ['/zasnake/', '/zasnakeprivacy', '/zasnaketerms', 'mailto:ahmed@zayedart.com']) {
  assert.ok(html.includes('href="' + url + '"'));
 }
 assert.doesNotMatch(html, /class="pd-gallery"|class="pd-cta"|play\.google\.com/);
});
test('bilingual product cards have content and clear availability status', () => {
 const html = renderCatalog(products);
 for (const p of products) {
  assert.ok(p.summary?.en && p.summary?.ar && p.status?.en && p.status?.ar);
  assert.ok(html.includes('data-i18n="'+p.slug+'_summary"'));
  assert.ok(html.includes('data-i18n="'+p.slug+'_status"'));
 }
 assert.match(html,/pd-status-draft/);
 assert.doesNotMatch(html,/ZaQMAS/);
});
test('drafts are noindex and contain no invented download links', () => {
 const p = products.find(p => p.draft);
 const html = renderLanding(p, products);
 assert.match(html, /noindex, follow/);
 assert.doesNotMatch(html, /class="pd-cta"/);
});
test('reject duplicate slugs and unsafe assets', () => {
 assert.throws(() => validateProducts({products:[products[0],products[0]]}));
 assert.throws(() => validateProducts({products:[{...products[0],cover:'//example.com/img'}]}));
});

test('a fully populated product renders localized sections, real links and SEO metadata', () => {
 const p = {slug:'test-fixture',name:'Test Fixture',summary:{en:'Summary',ar:'ملخص'},overview:{en:'Overview',ar:'نبذة'},cover:'/assets/fixture.png',features:[{title:{en:'Feature',ar:'ميزة'},description:{en:'Description',ar:'وصف'}}],screenshots:[{src:'/assets/fixture.png',alt:{en:'Screenshot',ar:'لقطة شاشة'}}],downloads:[{url:'https://example.com/download',label:{en:'Download',ar:'تحميل'}}]};
 validateProducts({products:[p]});
 const html = renderLanding(p,[p,...products]);
 assert.match(html,/content="index, follow"/);
 assert.match(html,/https:\/\/zayedart\.com\/products\/test-fixture\//);
 assert.match(html,/https:\/\/example\.com\/download/);
 assert.match(html,/data-product-alt="test-fixture_ss0"/);
 assert.match(html,/<h3 dir="ltr">ZaQuarry<\/h3>/);
 assert.throws(()=>validateProducts({products:[{...p,downloads:[{url:'javascript:alert(1)',label:{en:'Download',ar:'تحميل'}}]}]}));
});
test('build emits a catalog, individual pages and translations into a temporary directory', async () => {
 const {mkdtemp,mkdir,writeFile,readFile,rm,access} = await import('node:fs/promises');
 const {tmpdir} = await import('node:os');
 const {join} = await import('node:path');
 const {generateProducts} = await import('../shared/products.mjs');
 const root = await mkdtemp(join(tmpdir(),'za-products-'));
 try {
  const dist=join(root,'dist');
  await mkdir(join(root,'data'),{recursive:true});
  await mkdir(join(dist,'js'),{recursive:true});
  const fixture={slug:'ready-fixture',name:'Ready Fixture',summary:{en:'Summary',ar:'ملخص'},overview:{en:'Overview',ar:'نبذة'},cover:'/assets/fixture.png'};
  await mkdir(join(root,'assets'),{recursive:true});
  await writeFile(join(root,'assets','fixture.png'),'asset fixture');
  await writeFile(join(root,'data','products.json'),JSON.stringify({products:[{slug:'draft-fixture',name:'Draft Fixture',draft:true},fixture,{slug:'existing-fixture',name:'Existing Fixture',existingPage:'/existing/'}]}));
  const urls=await generateProducts(root,dist);
  assert.deepEqual(urls,['/products/','/products/ready-fixture/']);
  assert.match(await readFile(join(dist,'products','index.html'),'utf8'),/\/existing\//);
  assert.match(await readFile(join(dist,'products','draft-fixture','index.html'),'utf8'),/noindex, follow/);
  assert.match(await readFile(join(dist,'products','ready-fixture','index.html'),'utf8'),/index, follow/);
  assert.match(await readFile(join(dist,'js','products-i18n.js'),'utf8'),/ملخص/);
  await assert.rejects(access(join(dist,'products','existing-fixture','index.html')));
 } finally { await rm(root,{recursive:true,force:true}); }
});

test('ZaQuarry keeps the testing label, distinct campaign assets and concise introduction', () => {
 const p = products.find(item => item.slug === 'zaquarry');
 const html = renderLanding(p, products);
 assert.equal(p.status.ar, 'قيد التجربة');
 assert.equal(p.status.en, 'In testing');
 assert.ok(p.draft);
 assert.ok(renderCatalog(products).includes('/ZaQuarry/02-product-card.webp'));
 assert.ok(html.includes('/ZaQuarry/03-hero-banner.webp'));
 assert.ok(html.includes('/ZaQuarry/01-project-cover.webp'));
 assert.doesNotMatch(html, /class="pd-cta"|class="pd-gallery"/);
});

test('ZaQuarry uses its official brand symbol in catalog and landing', () => {
 const quarry = products.find(p => p.slug === 'zaquarry');
 assert.equal(quarry.icon, '/assets/ZaQuarry/mark-gold.svg');
 assert.ok(renderCatalog(products).includes('src="' + quarry.icon + '"'));
 assert.ok(renderLanding(quarry, products).includes('class="pd-icon" src="' + quarry.icon + '"'));
});

test('Rais El-Hay has localized display names and retains its stable route', () => {
 const p = products.find(p => p.slug === 'raiselhay');
 assert.deepEqual(p.displayName, {en:'Rais El-Hay (District Chief)',ar:'رئيس الحي'});
 assert.match(renderCatalog(products), /href="\/products\/raiselhay\//);
 assert.ok(renderCatalog(products).includes('data-i18n="raiselhay_displayName">Rais El-Hay (District Chief)'));
 const html = renderLanding(p, products);
 assert.ok(html.includes('<h1 dir="auto" data-i18n="raiselhay_displayName">Rais El-Hay (District Chief)</h1>'));
 assert.ok(html.includes('<title data-i18n="raiselhay_pageTitle">Rais El-Hay (District Chief) — Zayed Art</title>'));
 assert.throws(() => validateProducts({products:[{...p,displayName:{en:p.name}}]}));
});

test('Rais El-Hay links both bilingual legal documents without a public download', () => {
 const game = products.find(p => p.slug === 'raiselhay');
 const html = renderLanding(game, products);
 assert.ok(game.draft);
 assert.equal(game.downloads, undefined);
 for (const [slug, other] of [['privacy', 'terms'], ['terms', 'privacy']]) {
  const route = '/products/raiselhay/' + slug + '/';
  assert.ok(html.includes('href="' + route + '"'));
  const doc = readFileSync(new URL('../products/raiselhay/' + slug + '/index.html', import.meta.url), 'utf8');
  assert.ok(doc.includes('rel="canonical" href="https://zayedart.com' + route + '"'));
  assert.match(doc, /id="ar" lang="ar" dir="rtl"/);
  assert.match(doc, /id="en" lang="en" dir="ltr"/);
  assert.equal((doc.match(/<bdi>com\.zayedart\.raiselhay<\/bdi>/g) || []).length, 2);
  assert.doesNotMatch(doc, /com\.raiselhay\.app/);
  assert.ok(doc.includes('mailto:ahmed@zayedart.com'));
  assert.ok(doc.includes('href="/products/raiselhay/' + other + '/"'));
  assert.doesNotMatch(doc, /<script|\[contact email\]|\[developer name/);
 }
});

import { createHash } from 'node:crypto';
test('ZaSIF offers a checksum-verified local Windows installer', () => {
 const p=products.find(p=>p.slug==='zasif');
 assert.equal(p.category.en,'Windows Tools');assert.ok(!p.draft);
 const html=renderLanding(p,products);
 assert.match(html,/SmartScreen/);assert.doesNotMatch(html,/downloadSha256|SHA-256/i);assert.ok(!html.includes(p.downloadSha256));
 for(const lang of ["en","ar"]){assert.match(p.downloadNote[lang],/SmartScreen/);assert.doesNotMatch(p.downloadNote[lang],/checksum|SHA-256|بصمة/i);}
 assert.match(html,/content="index, follow"/);
 const [hero,details]=html.split('<div class="pd-container pd-detail">');
 assert.ok(hero.includes(p.banner));
 assert.doesNotMatch(hero,/pd-download-notice|class="pd-cta"|data-i18n="zasif_(?:version|tagline)"/);
 assert.equal(details.split('href="'+p.downloads[0].url+'" download').length-1,1);
 assert.equal(details.split('class="pd-download-notice"').length-1,1);
 assert.ok(details.includes('data-i18n="zasif_version"'));
 assert.ok(details.includes('data-i18n="zasif_tagline"'));
 const bytes=readFileSync(new URL('..'+p.downloads[0].url,import.meta.url));
 assert.equal(bytes.subarray(0,2).toString(),'MZ');
 assert.equal(createHash('sha256').update(bytes).digest('hex'),p.downloadSha256);
 assert.equal(p.screenshots.length,3);
 assert.throws(()=>validateProducts({products:[{...p,downloadSha256:'bad'}]}));
});

test('ZaMedia is the tenth product, bilingual, with real screenshots and no public download', () => {
 const p=products.find(p=>p.slug==='zamedia');
 assert.equal(products.length,10);
 assert.equal(p.name,'ZaMedia Player');
 assert.equal(p.draft,true);
 assert.equal(p.status.en,'Preparing for internal testing');
 assert.equal(p.status.ar,'قيد التحضير للاختبار الداخلي');
 assert.match(p.version.en,/7\.2/);
 assert.match(p.version.ar,/مجاني بالكامل/);
 assert.equal(p.screenshots.length,2);
 assert.equal(p.downloads,undefined);
 assert.equal(p.links,undefined);
 const html=renderLanding(p,products);
 assert.match(html,/noindex, follow/);
 assert.doesNotMatch(html,/class="pd-cta"|href="https:\/\/play\.google\.com/);
 const [hero,detail]=html.split('<div class="pd-container pd-detail">');
 assert.ok(hero.includes(p.banner));
 assert.doesNotMatch(hero,/data-i18n="zamedia_(?:tagline|version)"/);
 assert.ok(detail.includes('data-i18n="zamedia_version"'));
 assert.ok(detail.includes('data-i18n="zamedia_tagline"'));
 assert.ok(detail.includes('com.zayedart.zamedia'));
 for(const asset of [p.icon,p.banner,p.cover,p.projectCover,...p.screenshots.map(s=>s.src)]){
  assert.ok(readFileSync(new URL('..'+asset,import.meta.url)).length>0);
 }
 assert.ok(renderCatalog(products).includes('href="/products/zamedia/"'));
});
