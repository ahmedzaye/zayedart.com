import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSnapshot,changeCatalog,commitWriting,verifyWritingPublication} from '../admin/src/writings-publication.js';
import {renderWritings} from '../scripts/render-writings.mjs';
const id='11111111-1111-4111-8111-111111111111';
const row={id,revision:1,pending_action:'publish',pending_at:'2026-12-21T01:00:00.000Z',title:'نص',slug:'first-writing',content:'  النص الأصلي  ',excerpt:'',category:'خواطر',tags_json:'["فكرة"]',language:'ar',cover_image:null,written_date:null,published_at:null,privateNote:'never public'};
const empty=()=>({version:1,writings:[]});
const env={GITHUB_BRANCH:'feature/writings-test',WRITINGS_PUBLISH_ENABLED:'1',SITE_ORIGIN:'https://example.test'};
const a='a'.repeat(40),b='b'.repeat(40),c='c'.repeat(40),d='d'.repeat(40);
class HttpError extends Error{constructor(status,message){super(message);this.status=status;}}
function mock({conflict=false,initial=empty(),coverExists=true}={}){
    let head=a,catalog=initial,blob=null,attempts=0,changedPaths=[],parents=[];
    const ghJson=async(_env,path,init)=>{
        if(path.startsWith('/git/ref/heads/'))return {object:{sha:head}};
        if(path.startsWith('/git/commits/')&&!init)return {tree:{sha:'tree'}};
        if(path.startsWith('/contents/assets/')){if(!coverExists)throw new HttpError(404,'missing');return {type:'file'};}
        const data=JSON.parse(init.body);
        if(path==='/git/blobs'){blob=JSON.parse(data.content);return {sha:'blob'};}
        if(path==='/git/trees'){changedPaths.push(...data.tree.map(t=>t.path));return {sha:'tree2'};}
        if(path==='/git/commits'){parents.push(data.parents[0]);return {sha:head===a?c:d};}
        throw Error('Unexpected '+path);
    };
    const gh=async(_env,path,init)=>{
        if(path.startsWith('/contents/data/writings.json?ref='))return {text:async()=>JSON.stringify(catalog)};
        if(path.startsWith('/git/refs/heads/')){
            const body=JSON.parse(init.body);assert.equal(body.force,false);attempts++;
            if(conflict&&attempts===1){head=b;catalog={version:1,writings:[{...makeSnapshot(row),id:'22222222-2222-4222-8222-222222222222',slug:'other'}]};throw new HttpError(422,'conflict');}
            head=body.sha;catalog=blob;return {};
        }
        throw Error('Unexpected '+path);
    };
    return {gh,ghJson,get head(){return head;},get catalog(){return catalog;},get attempts(){return attempts;},changedPaths,parents};
}
test('public snapshot is explicit, stable and excludes private fields',()=>{
    const snap=makeSnapshot(row);
    assert.equal(snap.content,row.content);
    assert.equal(Object.hasOwn(snap,'privateNote'),false);
    assert.equal(Object.hasOwn(snap,'pending_action'),false);
    const change=changeCatalog(empty(),row,'publish');
    assert.equal(change.changed,true);
    assert.equal(changeCatalog(change.catalog,row,'publish').changed,false);
    assert.equal(changeCatalog(change.catalog,row,'unpublish').catalog.writings.length,0);
});
test('publication uses non-forced updates, retries conflict and preserves other writings',async()=>{
    const m=mock({conflict:true});
    const result=await commitWriting(env,row,'publish',{...m,HttpError,assertPending:async()=>{}});
    assert.equal(result.commit,d);
    assert.deepEqual(m.parents,[a,b]);
    assert.equal(m.attempts,2);
    assert.deepEqual(m.changedPaths,['data/writings.json','data/writings.json']);
    assert.equal(m.catalog.writings.length,2);
    const retry=await commitWriting(env,row,'publish',{...m,HttpError,assertPending:async()=>{}});
    assert.equal(retry.commit,d);assert.equal(m.attempts,2);
    await commitWriting(env,row,'unpublish',{...m,HttpError,assertPending:async()=>{}});
    assert.equal(m.catalog.writings.length,1);
    assert.equal(m.catalog.writings[0].slug,'other');
});
test('disabled publishing, invalid cover and lost intent block branch update',async()=>{
    const m=mock({coverExists:false});
    await assert.rejects(()=>commitWriting({...env,WRITINGS_PUBLISH_ENABLED:'0'},row,'publish',{...m,HttpError,assertPending:async()=>{}}),e=>e.status===503);
    await assert.rejects(()=>commitWriting(env,{...row,cover_image:'/assets/missing.webp'},'publish',{...m,HttpError,assertPending:async()=>{}}),e=>e.status===409);
    await assert.rejects(()=>commitWriting(env,row,'publish',{...m,HttpError,assertPending:async()=>{throw new HttpError(409,'lost intent');}}),e=>e.status===409);
    assert.equal(m.attempts,0);
});
test('verification requires correct commit, exact catalog and article marker, then confirmed removal',async()=>{
    const snapshot=makeSnapshot(row);
    const saved={...row,status:'published',pending_action:null,publication_commit:a,published_revision:1,publication_slug:row.slug,published_snapshot:JSON.stringify(snapshot)};
    let live=a, catalog={version:1,writings:[snapshot]}, articleStatus=200, marker=true;
    const fetcher=async url=>{
        if(url.pathname==='/_site/version.json')return {ok:true,json:async()=>({commit:live})};
        if(url.pathname==='/data/writings.json')return {ok:true,json:async()=>catalog};
        return {status:articleStatus,ok:articleStatus===200,text:async()=>marker?renderWritings({version:1,writings:[snapshot]}).pages.get(row.slug+'.html'):'wrong page'};
    };
    const deps={ghJson:async()=>({status:'behind'}),HttpError,fetcher};
    assert.equal((await verifyWritingPublication(env,saved,deps)).status,'published');
    live=b;assert.equal((await verifyWritingPublication(env,saved,deps)).status,'pending');live=a;
    marker=false;assert.equal((await verifyWritingPublication(env,saved,deps)).status,'pending');marker=true;
    catalog={version:1,writings:[{...snapshot,content:'different'}]};
    assert.equal((await verifyWritingPublication(env,saved,deps)).status,'pending');
    catalog=empty();articleStatus=404;
    assert.equal((await verifyWritingPublication(env,{...saved,status:'draft',published_snapshot:null},deps)).status,'unpublished');
    articleStatus=200;assert.equal((await verifyWritingPublication(env,{...saved,status:'draft',published_snapshot:null},deps)).status,'pending');
});
