import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {Miniflare,createFetchMock} from 'miniflare';
import {renderWritings} from '../scripts/render-writings.mjs';

// No secrets, production bindings, actual GitHub writes, or deployments.
// Miniflare's D1 emulation runs in workerd; remote responses are test doubles.
test('local Workers runtime and D1: private draft, interrupted publish, verification and removal', {timeout:60000}, async()=>{
    const mock=createFetchMock();
    mock.disableNetConnect();
    const repo='/repos/example/isolated';
    const github=mock.get('https://api.github.com');
    const site=mock.get('https://example.test');
    const head0='a'.repeat(40),head1='b'.repeat(40),head2='c'.repeat(40);
    const empty={version:1,writings:[]};
    const mf=new Miniflare({
        modules:true,
        modulesRoot:fileURLToPath(new URL('../',import.meta.url)),
        scriptPath:fileURLToPath(new URL('../admin/src/index.js',import.meta.url)),
        modulesRules:[{type:'ESModule',include:['**/*.js'],fallthrough:true}],
        compatibilityDate:'2026-07-30',
        d1Databases:{WRITINGS_DB:'local-writings-test'},
        bindings:{ENVIRONMENT:'development',DEV_BYPASS_AUTH:'1',
            GITHUB_TOKEN:'test-only-not-a-secret',GITHUB_OWNER:'example',GITHUB_REPO:'isolated',
            GITHUB_BRANCH:'feature/writings-test',SITE_ORIGIN:'https://example.test',WRITINGS_PUBLISH_ENABLED:'1'},
        fetchMock:mock,cf:false
    });
    const root='http://localhost:8787';
    const call=(method,path='',body,origin=root,url=root)=>mf.dispatchFetch(url+'/api/writings'+path,{
        method,headers:{Origin:origin,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)
    });
    const read=(path,body)=>github.intercept({method:'GET',path:repo+path}).reply(200,JSON.stringify(body));
    const post=(path,check,response)=>github.intercept({method:'POST',path:repo+path}).reply(options=>{
        check(Buffer.from(options.body).toString('utf8'));
        return {statusCode:200,data:JSON.stringify(response)};
    });
    const live=(path,body,status=200)=>site.intercept({method:'GET',path:p=>p.split('?')[0]===path}).reply(status,typeof body==='string'?body:JSON.stringify(body));
    const ref='/git/ref/heads/feature/writings-test';
    const refEncoded='/git/ref/heads/feature%2Fwritings-test';
    const dataPath='/contents/data/writings.json?ref=';
    const readHead=(head)=>github.intercept({method:'GET',path:p=>p===repo+ref||p===repo+refEncoded}).reply(200,JSON.stringify({object:{sha:head}}));
    function commit(oldHead,newHead,catalog,id,action){
        read('/git/commits/'+oldHead,{tree:{sha:'tree-'+oldHead}});
        post('/git/blobs',body=>{
            const p=JSON.parse(body);
            assert.equal(p.encoding,'utf-8');
            assert.deepEqual(JSON.parse(p.content),catalog);
            return true;
        },{sha:'blob-'+newHead});
        post('/git/trees',body=>{
            const p=JSON.parse(body);
            assert.equal(p.base_tree,'tree-'+oldHead);
            assert.deepEqual(p.tree,[{path:'data/writings.json',mode:'100644',type:'blob',sha:'blob-'+newHead}]);return true;
        },{sha:'new-tree-'+newHead});
        post('/git/commits',body=>{
            const p=JSON.parse(body);assert.deepEqual(p.parents,[oldHead]);
            assert.equal(p.message,'writings: '+action+' '+id);return true;
        },{sha:newHead});
        github.intercept({method:'PATCH',path:p=>p===repo+ref.replace('/ref/','/refs/')||p===repo+refEncoded.replace('/ref/','/refs/'),
            }).reply(options=>{
            assert.deepEqual(JSON.parse(Buffer.from(options.body).toString('utf8')),{sha:newHead,force:false});
            return {statusCode:200,data:'{}'};
        });
    }
    try{
        const db=await mf.getD1Database('WRITINGS_DB');
        for(const name of ['0001_writings.sql','0002_writings_publication.sql']){
            const sql=await readFile(new URL('../admin/migrations/'+name,import.meta.url),'utf8');
            // D1 exec() accepts one SQL statement per line; prepare each complete migration statement instead.
            for(const statement of sql.replace(/^\s*--[^\n]*$/gm,'').split(';').map(x=>x.trim()).filter(Boolean)) await db.prepare(statement).run();
        }
        assert.equal((await call('GET','',undefined,root,'http://untrusted.test')).status,503);
        const draft={title:'اختبار معزول',slug:'runtime-test',content:'  نص تجريبي\n\n**عريض**  ',language:'ar',tags:['test']};
        assert.equal((await call('POST','',draft,'https://other.test')).status,403);
        let response=await call('POST','',draft);
        assert.equal(response.status,200,await response.clone().text());
        const {writing}=await response.json(),path='/'+writing.id;
        assert.equal(writing.status,'draft');assert.equal(writing.content,draft.content);
        assert.equal((await call('GET',path+'/publication')).status,200);
        assert.equal((await call('GET',path)).headers.get('cache-control'),'no-store');

        // Simulate GitHub failure after durable intent creation; the row must stay locked.
        readHead(head0);
        github.intercept({method:'GET',path:repo+dataPath+head0}).reply(503,'{}');
        response=await call('POST',path+'/publish',{revision:1});
        assert.equal(response.status,500);
        const pending=await db.prepare('SELECT * FROM writings WHERE id=?').bind(writing.id).first();
        assert.equal(pending.pending_action,'publish');assert.equal(pending.content,draft.content);
        assert.equal((await call('PATCH',path,{...draft,revision:1})).status,409);
        assert.equal((await call('DELETE',path,{revision:1})).status,409);

        const snapshot={id:writing.id,revision:1,publishedAt:pending.pending_at,title:draft.title,slug:draft.slug,content:draft.content,excerpt:'',category:'',tags:['test'],language:'ar',coverImage:null,writtenDate:null};
        const catalog={version:1,writings:[snapshot]};
        readHead(head0);read(dataPath+head0,empty);commit(head0,head1,catalog,writing.id,'publish');
        response=await call('POST',path+'/publish',{revision:1});
        assert.equal(response.status,200,await response.clone().text());
        assert.equal((await response.json()).publication.status,'pending');
        live('/_site/version.json',{commit:head1});live('/data/writings.json',catalog);
        live('/writings/runtime-test',renderWritings(catalog).pages.get('runtime-test.html'));
        live('/_site/version.json',{commit:head1});
        response=await call('GET',path+'/publication');assert.equal((await response.json()).status,'published');
        readHead(head1);read(dataPath+head1,catalog);commit(head1,head2,empty,writing.id,'unpublish');
        response=await call('POST',path+'/unpublish',{revision:1});
        assert.equal(response.status,200,await response.clone().text());
        const removed=(await response.json()).writing;
        assert.equal(removed.status,'draft');assert.equal(removed.revision,2);assert.equal(removed.content,draft.content);
        assert.equal((await call('POST',path+'/publish',{revision:1})).status,409);
        live('/_site/version.json',{commit:head2});live('/data/writings.json',empty);
        live('/writings/runtime-test','Not found',404);live('/_site/version.json',{commit:head2});
        assert.equal((await (await call('GET',path+'/publication')).json()).status,'unpublished');
        mock.assertNoPendingInterceptors();
    }finally{await mf.dispose();await mock.close();}
});
