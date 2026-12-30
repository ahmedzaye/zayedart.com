import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';
import { homeStoryProducts } from '../scripts/render-homepage.mjs';
const dist=path.resolve('dist'), output=path.resolve('test-output/homepage-browser');
const catalog=JSON.parse(await readFile('data/products.json','utf8'));
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
test('Homepage: catalog parity, responsive EN/AR, menu, keyboard, links and progressive enhancement', {timeout:120000}, async()=> {
 const server=createServer(async(req,res)=>{
  try {
   let pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   if(pathname.endsWith('/')) pathname+='index.html';
   const file=path.resolve(dist,'.'+pathname);
   if(!file.startsWith(dist+path.sep)) throw Error('unsafe path');
   const bytes=await readFile(file);
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});
   res.end(bytes);
  }catch{res.writeHead(404);res.end();}
 });
 let browser;
 await mkdir(output,{recursive:true});
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  browser=await chromium.launch({headless:true});
  for(const width of [320,390,768,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},locale:'en-US',reducedMotion:'reduce'});
   await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
   const page=await ctx.newPage(), errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(origin+'/');
   await page.locator('body.home-ready').waitFor();
   assert.deepEqual(await page.locator('main section[id]').evaluateAll(els=>els.map(e=>e.id)),['home','services','why','approach','about','contact']);
   assert.equal(await page.locator('#nav a[href*="portfolio"],#nav a[href*="photography"],#mobileMenu a[href*="portfolio"],#mobileMenu a[href*="photography"]').count(),0);
   assert.equal(await page.locator('.home-process-list > li').count(),5);
   assert.equal(await page.locator('a[href="mailto:ahmed@zayedart.com"]').count(),1);
   assert.equal(await page.locator('a[href="tel:+971509737113"]').count(),1);
   for(const lang of ['en','ar']){
    assert.equal(await page.locator('html').getAttribute('lang'),lang);
    assert.equal(await page.locator('html').getAttribute('dir'),lang==='ar'?'rtl':'ltr');
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width+' '+lang);
    assert.equal(await page.locator('#products,.home-products,.home-product-card,.za-hero-actions').count(),0);
    assert.equal(await page.locator('.za-hero-scroll,#about .za-tech-pills,#about .za-domain-grid').count(),0);
    assert.equal(await page.locator('.home-hero-stage > .home-hero-art').count(),2);
    const heroText=await page.locator('.za-hero-content').boundingBox(), heroStage=await page.locator('.home-hero-stage').boundingBox();
    assert.ok(heroText && heroStage && (width>900 ? (heroText.x+heroText.width <= heroStage.x+1 || heroStage.x+heroStage.width<=heroText.x+1) : heroText.y+heroText.height<=heroStage.y+1),'hero action area unobstructed');
    for (const art of await page.locator('.home-hero-art img').all()) {
     assert.ok(await art.evaluate(async img=>{await img.decode(); return img.naturalWidth>0}));
    }
    assert.equal(await page.locator('.za-home-value-title').innerText(),lang==='ar'?'الوضوح ثقة':'Clarity is trust');
    assert.deepEqual(await page.locator('.home-story-chapter h2').evaluateAll(els=>els.map(e=>e.textContent)),lang==='ar'?['تطوير المواقع','تطبيقات الجوال','البرمجيات','التسويق الرقمي']:['Web development','Mobile applications','Software','Digital marketing']);
    assert.equal(await page.locator('details[data-service],.home-service-stage').count(),0);
    assert.ok(await page.evaluate(()=>getComputedStyle(document.getElementById('home')).backgroundColor===getComputedStyle(document.getElementById('services')).backgroundColor),'unified story background');
    assert.equal(await page.locator('.home-story-kpi').count(),4);
    assert.deepEqual(await page.locator('.home-story-kpi strong').allTextContents(),['310','6,517.27','12','6']);
    assert.equal(await page.locator('[data-story-stack="web"] a,[data-story-stack="web"] button,[data-story-stack="web"] .home-story-card-caption').count(),0);
    assert.equal(await page.locator('.home-story-web [data-story-count]').innerText(),'04');
    assert.equal(await page.locator('.home-story-attribution-detail').count(),0);
    const credits=page.locator('.home-story-web-card figure > .home-story-web-credit');
    assert.equal(await credits.count(),4);
    for(const credit of await credits.all()) {
     assert.equal(await credit.innerText(),lang==='ar'?'أعمال نُفذت ضمن العمل المهني، وليست مشاريع لعملاء زايد آرت.':'Work completed in a professional role, not ZayedArt client projects.');
     assert.ok(await credit.evaluate(el=>{const c=el.getBoundingClientRect(),f=el.parentElement.getBoundingClientRect();return getComputedStyle(el).position==='absolute'&&c.top>=f.top&&c.bottom<=f.bottom+1&&c.width<=f.width+1;}),'credit inside image');
    }
    assert.equal(await page.locator('#nav a[href="/products/"],#mobileMenu a[href="/products/"],#home-goo-links a[href="/products/"]').count(),3);
    for(const img of await page.locator('[data-story-stack="web"] img').all()) assert.ok(await img.evaluate(async img=>{img.loading='eager'; await img.decode();return img.naturalWidth>0}));
    assert.equal(await page.locator('[data-story-stack="software"] a[href="/products/zasif/"]').count(),1);
    assert.equal(await page.locator('[aria-labelledby="story-software-title"] [data-story-count]').innerText(),'04');
    for(const [chapter,slugs] of Object.entries(homeStoryProducts)){
     const stack=page.locator('[data-story-stack="'+chapter+'"]');
     const cards=stack.locator('[data-story-card]');
     assert.equal(await cards.count(),slugs.length);
     assert.equal(await stack.locator('..').locator('[data-story-count]').innerText(),String(slugs.length).padStart(2,'0'));
     for(const slug of slugs){
      const product=catalog.products.find(p=>p.slug===slug), card=stack.locator('a[href="/products/'+slug+'/"]');
      assert.equal(await card.locator('.home-story-status').innerText(),product.status[lang]);
      assert.equal(await card.locator('img').getAttribute('src'),product.cover);
      assert.ok(await card.locator('img').evaluate(async img=>{img.loading='eager';await img.decode();return img.naturalWidth>0}));
      const fit=await card.evaluate(el=>{
       const img=el.querySelector('img'), image=el.querySelector('.home-story-image'), caption=el.querySelector('.home-story-card-caption'), name=caption.querySelector('h3');
       const i=img.getBoundingClientRect(), box=image.getBoundingClientRect(), c=caption.getBoundingClientRect(), n=name.getBoundingClientRect();
       return {ratioError:Math.abs(i.height-i.width*img.naturalHeight/img.naturalWidth),imageGap:Math.abs(box.height-i.height),captionGap:Math.abs(c.top-i.bottom),nameGap:n.top-c.top,bottomGap:c.bottom-n.bottom};
      });
      assert.ok(fit.ratioError<=1&&fit.imageGap<=1&&fit.captionGap<=1,'intrinsic artwork and adjacent caption: '+slug+' '+width+' '+lang+' '+JSON.stringify(fit));
      assert.ok(fit.nameGap<=24,'compact caption: '+slug+' '+width+' '+lang);
     }
    }
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'story overflow '+width+' '+lang);

    await page.evaluate(()=>window.scrollTo(0,0));
    await page.waitForFunction(()=>!document.getElementById('nav').inert);
    if(width<=900){
     await page.locator('#menuBtn').click();
     assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'true');
     assert.ok(await page.locator('#mobileMenu').isVisible());
     await page.keyboard.press('Escape');
     assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'false');
     assert.ok(await page.locator('#menuBtn').evaluate(el=>el===document.activeElement));
     await page.locator('#menuBtn').click();
     await page.locator('#mobileMenu a[href="#services"]').click();
     assert.equal(await page.locator('#menuBtn').getAttribute('aria-expanded'),'false');
     assert.ok(await page.locator('#services').evaluate(el=>el===document.activeElement));
    }
    assert.equal(await page.locator('html').evaluate(e=>getComputedStyle(e).scrollBehavior),'auto');
    const backTop=page.locator('#home-back-top');
    await page.evaluate(()=>window.scrollTo(0,0));
    await backTop.waitFor({state:'hidden'});
    await page.evaluate(()=>window.scrollTo(0,Math.round(innerHeight*1.5)));
    await backTop.waitFor({state:'visible'});
    const goo=page.locator('#home-goo'), toggle=page.locator('#home-goo-toggle'), quick=page.locator('#home-goo-links');
    await page.waitForFunction(()=>document.getElementById('nav').inert && !document.getElementById('home-goo').inert);
    assert.equal(await page.locator('#nav').isVisible(),false);
    assert.ok(await toggle.isVisible());
    const gb=await toggle.boundingBox(), bb=await backTop.boundingBox();
    assert.ok(gb.x+gb.width>width-40 && bb.x<40 && bb.x+bb.width<gb.x,'physical right menu and separate left back-to-top');
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'true');
    assert.deepEqual(await quick.locator('a').evaluateAll(els=>els.map(e=>e.getAttribute('href'))),['#home','#services','/products/','#about','#contact']);
    assert.equal(await quick.evaluate(el=>el.inert),false);
    for (const item of await quick.locator('a,button').all()) {
     const box=await item.boundingBox();
     assert.ok(box && box.y>=0 && box.x>=0 && box.x+box.width<=width+1 && box.height>=44,'quick navigation target');
    }
    await page.locator('#home-goo-language').click();
    await page.waitForFunction(expected=>document.documentElement.lang===expected, lang==='en'?'ar':'en');
    await page.locator('#home-goo-language').click();
    await page.waitForFunction(expected=>document.documentElement.lang===expected,lang);
    await page.keyboard.press('Escape');
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.ok(await toggle.evaluate(el=>el===document.activeElement));
    await toggle.click();
    await quick.locator('a[href="#about"]').click();
    assert.equal(await toggle.getAttribute('aria-expanded'),'false');
    assert.ok(await page.locator('#about').evaluate(el=>el===document.activeElement));
    assert.equal(await backTop.getAttribute('aria-label'),lang==='ar'?'العودة إلى أعلى الصفحة':'Back to top');
    const bounds=await backTop.boundingBox();
    assert.ok(bounds && bounds.width>=44 && bounds.height>=44 && bounds.x>=0 && bounds.x+bounds.width<=width,'back-to-top touch target');
    await backTop.click();
    await page.waitForFunction(()=>window.scrollY===0);
    await backTop.waitFor({state:'hidden'});
    await page.waitForFunction(()=>!document.getElementById('nav').inert && document.getElementById('home-goo').inert);
    assert.equal(await goo.isVisible(),false);
    assert.ok(await page.locator('#home').evaluate(el=>el===document.activeElement));
    await page.evaluate(()=>window.scrollTo(0,0));
    await page.screenshot({path:path.join(output,width+'-'+lang+'.png'),fullPage:true});
    await page.locator('#home-language').click();
    await page.waitForFunction(expected=>document.documentElement.lang===expected, lang==='en'?'ar':'en');
   }
   await page.evaluate(()=>window.scrollTo(0,Math.round(innerHeight*1.5)));
   await page.locator('#home-goo-toggle').click();
   await page.locator('#home-goo-links a[href="/products/"]').click();
   await page.waitForURL(origin+'/products/');
   assert.deepEqual(errors,[]);
   await ctx.close();
  }
  const motion=await browser.newContext({viewport:{width:1440,height:900},locale:'en-US',reducedMotion:'no-preference'});
  await motion.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const motionPage=await motion.newPage(); await motionPage.goto(origin+'/');
  await motionPage.locator('body.home-ready').waitFor();
  const motionStack=motionPage.locator('[data-story-stack="mobile"]');
  const motionCards=motionStack.locator('[data-story-card]');
  const motionCount=motionStack.locator('..').locator('[data-story-count]');
  assert.equal(await motionCards.first().evaluate(el=>getComputedStyle(el).position),'sticky');
  assert.equal(await motionCount.innerText(),'00','offscreen counter starts at zero');
  await motionCount.evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-200,behavior:'instant'}));
  const countScroll=await motionPage.evaluate(()=>scrollY);
  await motionPage.waitForFunction(()=>document.querySelector('[aria-labelledby="story-mobile-title"] [data-story-count]').textContent==='03');
  assert.equal(await motionPage.evaluate(()=>scrollY),countScroll,'counter reaches full value without scrolling through cards');
  await motionCards.last().evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-200,behavior:'instant'}));
  const stacked=await motionCards.evaluateAll(els=>els.map(e=>e.getBoundingClientRect().top));
  assert.ok(stacked[1]>stacked[0] && stacked[2]>stacked[1] && stacked[2]-stacked[0]<160,'sticky cards layered with visible offsets');
  const metric=motionPage.locator('[data-story-target="6517.27"]');
  await metric.evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-200,behavior:'instant'}));
  await motionPage.waitForFunction(()=>document.querySelector('[data-story-target="6517.27"]').textContent==='6,517.27');
  await motionPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await motionPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.equal(await motionCount.innerText(),'03','finished chapter count never decreases');
  await motionPage.reload();
  await motionPage.locator('body.home-ready').waitFor();
  assert.equal(await motionCount.innerText(),'00','reload resets offscreen chapter count');
  await motion.close();
  // All KPIs start together at first visibility and finish without further scrolling.
  const mobileMotion=await browser.newContext({viewport:{width:390,height:844},locale:'en-US',reducedMotion:'no-preference'});
  await mobileMotion.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const kpiPage=await mobileMotion.newPage(); await kpiPage.goto(origin+'/');
  await kpiPage.locator('body.home-ready').waitFor();
  const finalKpis=['310','6,517.27','12','6'];
  const kpis=kpiPage.locator('[data-story-target]');
  assert.deepEqual(await kpis.allTextContents(),['0','0.00','0','0']);
  await kpis.first().evaluate(el=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-innerHeight*.55,behavior:'instant'}));
  const paused=await kpiPage.evaluate(()=>scrollY);
  await kpiPage.waitForFunction(()=>[...document.querySelectorAll('[data-story-target]')].every(el=>Number(el.textContent.replaceAll(',',''))>0));
  await kpiPage.waitForFunction(values=>[...document.querySelectorAll('[data-story-target]')].every((el,i)=>el.textContent===values[i]),finalKpis);
  assert.equal(await kpiPage.evaluate(()=>scrollY),paused,'all KPIs finish without further scrolling');
  await kpiPage.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
  await kpiPage.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  assert.deepEqual(await kpis.allTextContents(),finalKpis,'finished KPIs never decrease when scrolling back');
  await kpiPage.reload();
  await kpiPage.locator('body.home-ready').waitFor();
  assert.deepEqual(await kpis.allTextContents(),['0','0.00','0','0'],'reload resets offscreen KPIs');
  await mobileMotion.close();
  const ctx=await browser.newContext({viewport:{width:390,height:844},javaScriptEnabled:false});
  await ctx.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  const page=await ctx.newPage();await page.goto(origin+'/');
  assert.ok(await page.locator('.home-story-card').first().isVisible());
  assert.equal(await page.locator('.home-story-card').first().evaluate(el=>getComputedStyle(el).opacity),'1');
  assert.ok(await page.locator('#nav a[href="#services"]').isVisible());
  assert.equal(await page.locator('#products,.home-products,.home-product-card,.za-hero-actions').count(),0);
  assert.equal(await page.locator('#home-back-top').isVisible(),false);
  assert.equal(await page.locator('#home-goo').isVisible(),false);
  assert.equal(await page.locator('.home-story-card').count(),11);
  assert.equal(await page.locator('.home-story-card').first().evaluate(el=>getComputedStyle(el).position),'relative');
  assert.ok(await page.locator('.home-hero-art').first().isVisible());
  await ctx.close();
 }finally{await browser?.close(); await new Promise(resolve=>server.close(resolve));}
});
