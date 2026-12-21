import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chromium} from 'playwright';
import {Miniflare} from 'miniflare';
import {renderWritings} from '../scripts/render-writings.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const screenshotDir=path.join(root,'test-output/writings-browser');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg'};
const sample={revision:1,publishedAt:'2026-12-21T00:00:00.000Z',excerpt:'',tags:[],coverImage:null,writtenDate:null};
const fixture={version:1,writings:[
    {...sample,id:'11111111-1111-4111-8111-111111111111',slug:'ui-ar',title:'نص تجريبي عربي',category:'تأملات',language:'ar',content:'هذه مادة اختبار فقط.\n\n**عنوان عريض**\n\n<script>alert(1)</script>'},
    {...sample,id:'22222222-2222-4222-8222-222222222222',slug:'ui-en',title:'English test writing',category:'Essays',language:'en',content:'Synthetic test content.\n\n> A quotation.'}
]};
const generated=renderWritings(fixture).pages;

test('Chromium mobile and desktop: public reader and private dashboard', {timeout:120000},async()=>{
    await mkdir(screenshotDir,{recursive:true});
    const mf=new Miniflare({
        modules:true,modulesRoot:root,scriptPath:path.join(root,'admin/src/index.js'),
        modulesRules:[{type:'ESModule',include:['**/*.js'],fallthrough:true}],
        compatibilityDate:'2026-07-30',
        d1Databases:{WRITINGS_DB:'browser-test-local'},
        bindings:{ENVIRONMENT:'development',DEV_BYPASS_AUTH:'1',WRITINGS_PUBLISH_ENABLED:'0'},
        outboundService:async()=>new Response('Outbound disabled',{status:599}),cf:false
    });
    let browser,server;
    try{
        const db=await mf.getD1Database('WRITINGS_DB');
        for(const name of ['0001_writings.sql','0002_writings_publication.sql']){
            const sql=await readFile(path.join(root,'admin/migrations',name),'utf8');
            for(const stmt of sql.replace(/^\s*--[^\n]*$/gm,'').split(';').map(s=>s.trim()).filter(Boolean))await db.prepare(stmt).run();
        }
        const adminFiles=new Set(['/writings.html','/style.css','/writings.css','/writings.js','/writings-format.mjs']);
        server=createServer(async(req,res)=>{
            try{
                const url=new URL(req.url,'http://127.0.0.1');
                const pathname=url.pathname;
                if(pathname.startsWith('/api/writings')){
                    const chunks=[];for await(const chunk of req)chunks.push(chunk);
                    const body=chunks.length?Buffer.concat(chunks).toString('utf8'):undefined;
                    const headers=new Headers();
                    for(const [k,v] of Object.entries(req.headers))if(v!==undefined)headers.set(k,Array.isArray(v)?v.join(', '):v);
                    const result=await mf.dispatchFetch('http://'+req.headers.host+req.url,{method:req.method,headers,body});
                    res.writeHead(result.status,Object.fromEntries(result.headers));res.end(Buffer.from(await result.arrayBuffer()));return;
                }
                if(pathname==='/writings/'||pathname==='/writings/ui-ar'||pathname==='/writings/ui-en'){
                    const key=pathname==='/writings/'?'index.html':pathname.split('/').at(-1)+'.html';
                    res.writeHead(200,{'Content-Type':mime['.html']});res.end(generated.get(key));return;
                }
                let file;
                if(adminFiles.has(pathname))file=path.join(root,'admin/public',pathname.slice(1));
                else if(/^\/(css|js|assets)\/[A-Za-z0-9_./-]+$/.test(pathname)&&!pathname.split('/').includes('..'))file=path.join(root,'dist',pathname.slice(1));
                if(!file){res.writeHead(404);res.end();return;}
                const data=await readFile(file);
                res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);
            }catch(error){res.writeHead(500);res.end('Local test server error');console.error(error);}
        });
        await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve);});
        const origin='http://127.0.0.1:'+server.address().port;
        browser=await chromium.launch({headless:true});
        for(const [name,width,height,locale] of [['mobile',390,844,'ar-EG'],['desktop',1440,1000,'en-US']]){
            const context=await browser.newContext({viewport:{width,height},locale});
            // Browser requests cannot reach real external sites or fonts.
            await context.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
            const page=await context.newPage(),errors=[];
            page.on('pageerror',error=>errors.push(error.message));
            const noOverflow=async(label)=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),name+' '+label+' horizontal overflow');
            const assertReadingAlignment=async(selector,dir)=>{
                const styles=await page.locator(selector).evaluateAll(els=>els.map(el=>({dir:getComputedStyle(el).direction,align:getComputedStyle(el).textAlign})));
                assert.ok(styles.length,name+' '+selector+' missing');
                for(const style of styles){
                assert.equal(style.dir,dir,name+' '+selector+' direction');
                assert.ok(style.align==='start'||style.align===(dir==='rtl'?'right':'left'),name+' '+selector+' alignment: '+style.align);
                }
            };
            try{
                await page.goto(origin+'/writings/');
                await page.locator('#zw-filters').waitFor({state:'visible'});
                assert.equal(await page.locator('html').getAttribute('dir'),locale.startsWith('ar')?'rtl':'ltr');
                assert.equal(await page.locator('.zw-card:visible').count(),2);
                await assertReadingAlignment('.zw-card[lang=ar] h2','rtl');
                await assertReadingAlignment('.zw-card[lang=en] h2','ltr');
                await noOverflow('public list');
                await page.screenshot({path:path.join(screenshotDir,name+'-list.png'),fullPage:true});
                await page.locator('#zw-lang-filter').selectOption('ar');
                assert.equal(await page.locator('.zw-card:visible').count(),1);
                await page.locator('#zw-search').fill('no-match-123');
                await page.locator('#zw-no-match').waitFor({state:'visible'});
                await page.locator('#zw-search').fill('');
                await page.locator('a[href="/writings/ui-ar"]').first().click();
                await page.locator('.zw-paper').waitFor();
                assert.equal(await page.locator('.zw-paper').getAttribute('dir'),'rtl');
                assert.equal(await page.locator('.zw-body strong').textContent(),'عنوان عريض');
                assert.equal(await page.locator('.zw-body script').count(),0);
                assert.match(await page.locator('.zw-body').textContent(),/<script>alert\(1\)<\/script>/);
                await assertReadingAlignment('.zw-paper h1','rtl');
                await assertReadingAlignment('.zw-body p','rtl');
                await noOverflow('Arabic article');
                await page.screenshot({path:path.join(screenshotDir,name+'-reader-ar.png'),fullPage:true});
                await page.locator('#zw-language').click();
                assert.equal(await page.locator('html').getAttribute('dir'),locale.startsWith('ar')?'ltr':'rtl');
                assert.equal(await page.locator('.zw-paper').getAttribute('dir'),'rtl');
                await assertReadingAlignment('.zw-paper h1','rtl');
                await assertReadingAlignment('.zw-body p','rtl');
                await page.goto(origin+'/writings/ui-en');
                assert.equal(await page.locator('.zw-paper').getAttribute('dir'),'ltr');
                await assertReadingAlignment('.zw-paper h1','ltr');
                await assertReadingAlignment('.zw-body p','ltr');
                await assertReadingAlignment('.zw-body blockquote','ltr');
                await noOverflow('English article');
                await page.screenshot({path:path.join(screenshotDir,name+'-reader-en.png'),fullPage:true});
                await page.goto(origin+'/writings.html');
                await page.locator('#w-new').click();
                const dimensions=async(id)=>page.locator(id).evaluate(el=>({height:el.getBoundingClientRect().height,client:el.clientHeight,scroll:el.scrollHeight,line:parseFloat(getComputedStyle(el).lineHeight)}));
                for(const id of ['#w-excerpt','#w-content']){
                    const initial=await dimensions(id);
                    assert.ok(initial.height<80,name+' compact empty '+id);
                    await page.locator(id).fill('First line\nSecond line\nThird line\nFourth line');
                    const expanded=await dimensions(id);
                    assert.ok(expanded.height>initial.height+20,name+' grows '+id);
                    assert.ok(expanded.scroll<=expanded.client+1,name+' no clipped text '+id);
                    await page.locator(id).fill('');
                    assert.ok(Math.abs((await dimensions(id)).height-initial.height)<=2,name+' shrinks '+id);
                }
                await page.locator('#w-title-input').fill('مسودة تجريبية '+name);
                await page.locator('#w-slug').fill('browser-'+name);
                const content='نص اختبار خاص\n\n**عريض**';
                await page.locator('#w-content').fill(content);
                await page.locator('#w-preview').click();
                await page.locator('#w-preview-box').waitFor({state:'visible'});
                assert.equal(await page.locator('#w-preview-box strong').textContent(),'عريض');
                assert.equal(await page.locator('#w-publication-actions').isVisible(),false);
                await assertReadingAlignment('#w-preview-box p:last-child','rtl');
                await page.locator('#w-lang').selectOption('en');
                await page.locator('#w-preview').click();
                await assertReadingAlignment('#w-preview-box p:last-child','ltr');
                await page.locator('#w-lang').selectOption('ar');
                await page.locator('#w-preview').click();
                await noOverflow('editor preview');
                await page.screenshot({path:path.join(screenshotDir,name+'-editor.png'),fullPage:true});
                await page.locator('#w-form button[type=submit]').click();
                await page.getByText('تم الحفظ الخاص بنجاح.',{exact:true}).waitFor();
                const row=await db.prepare('SELECT * FROM writings WHERE slug=?').bind('browser-'+name).first();
                assert.equal(row.status,'draft');assert.equal(row.content,content);assert.equal(row.published_at,null);
                await page.locator('#w-close').click();
                await page.locator('#w-list .w-row').filter({hasText:'مسودة تجريبية '+name}).getByRole('button',{name:'تحرير'}).click();
                await page.waitForFunction(value=>document.getElementById('w-content').value===value,content);
                assert.equal(await page.locator('#w-content').inputValue(),content);
                await noOverflow('saved draft');
                const reopened=await dimensions('#w-content');
                assert.ok(reopened.scroll<=reopened.client+1,name+' reopened content fits');
                await page.locator('#w-close').click();
                await page.locator('#w-import-file').setInputFiles({name:'synthetic.md',mimeType:'text/markdown',buffer:Buffer.from('### 9001. عربي\n<!-- بداية النص -->\nنص عربي\n<!-- نهاية النص -->\n### 9002. English\n<!-- بداية النص -->\nEnglish text\nSecond line\nThird line\n<!-- نهاية النص -->')});
                await page.locator('#w-import-list .w-row').nth(1).waitFor();
                await assertReadingAlignment('#w-import-list [lang=ar] p','rtl');
                await assertReadingAlignment('#w-import-list [lang=en] p','ltr');
                await page.locator('#w-import-list .w-row').nth(1).getByRole('button').click();
                const imported=await dimensions('#w-content');
                assert.ok(imported.scroll<=imported.client+1,name+' imported content fits');
                await noOverflow('imported editor');
                await page.screenshot({path:path.join(screenshotDir,name+'-import.png'),fullPage:true});
                assert.deepEqual(errors,[]);
            }finally{await context.close();}
        }
        assert.equal((await db.prepare('SELECT COUNT(*) AS n FROM writings').first()).n,2);
        // Synthetic public fixtures are rendered in memory; dist remains the actual build.
        const publicCatalog=JSON.parse(await readFile(path.join(root,'dist/data/writings.json'),'utf8'));
        assert.equal(publicCatalog.writings.some(w=>['ui-ar','ui-en','browser-mobile','browser-desktop'].includes(w.slug)),false);
    }finally{
        if(browser)await browser.close();
        if(server)await new Promise(resolve=>server.close(resolve));
        await mf.dispose();
    }
});
