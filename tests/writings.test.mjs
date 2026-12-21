import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from '../admin/src/index.js';
import { validateWriting } from '../shared/writings.mjs';

const valid = {title:'نص',slug:'first-writing',content:'  نص\n\nآخر  ',language:'ar',tags:['فكرة'],category:'خواطر'};
function setup() {
    const db = new DatabaseSync(':memory:');
    db.exec(fs.readFileSync(new URL('../admin/migrations/0001_writings.sql', import.meta.url), 'utf8'));
    db.exec(fs.readFileSync(new URL('../admin/migrations/0002_writings_publication.sql', import.meta.url), 'utf8'));
    const binding = { prepare(sql) { return { bind(...args) { const st = db.prepare(sql); return {
        first: async () => st.get(...args) ?? null,
        all: async () => ({results:st.all(...args)}),
        run: async () => ({meta:{changes:Number(st.run(...args).changes)}})
    }; } }; } };
    const env = {ENVIRONMENT:'development', DEV_BYPASS_AUTH:'1', WRITINGS_DB:binding};
    const call = (method, path='', body, config=env, origin='http://localhost:8787') => worker.fetch(new Request('http://localhost:8787/api/writings'+path,{method,headers:{Origin:origin,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)}),config);
    return {db,env,call};
}
test('validation preserves original content and rejects unsafe fields', () => {
    assert.equal(validateWriting(valid).content, valid.content);
    assert.throws(()=>validateWriting({...valid,slug:'../bad'}));
    assert.throws(()=>validateWriting({...valid,coverImage:'javascript:alert(1)'}));
    assert.throws(()=>validateWriting({...valid,writtenDate:'2026-02-30'}));
});
test('private API requires auth, origin and binding', async () => {
    const {call,env,db}=setup();
    try {
        assert.equal((await call('GET','',undefined,{})).status,503);
        assert.equal((await call('POST','',valid,env,'https://other.example')).status,403);
        assert.equal((await call('GET','',undefined,{...env,WRITINGS_DB:undefined})).status,503);
    } finally {db.close();}
});
test('draft lifecycle, duplicate slug, revision conflict, status protected', async () => {
    const {call,db}=setup();
    try {
        let res=await call('POST','',{...valid,status:'published'});
        assert.equal(res.status,200);
        const {writing}=await res.json(); assert.equal(writing.status,'draft'); assert.equal(writing.content,valid.content);
        const path='/'+writing.id;
        assert.equal((await call('POST','',valid)).status,409);
        assert.equal((await call('GET')).status,200);
        assert.equal((await (await call('GET',path)).json()).writing.content,valid.content);
        res=await call('PATCH',path,{...valid,title:'Updated',revision:1,status:'published'});
        assert.equal(res.status,200); assert.equal((await res.json()).writing.revision,2);
        assert.equal((await call('PATCH',path,{...valid,revision:1})).status,409);
        assert.equal((await call('DELETE',path,{revision:1})).status,409);
        assert.equal((await call('DELETE',path,{revision:2})).status,200);
        assert.equal((await call('GET',path)).status,404);
    } finally {db.close();}
});

test('unpublishing invalidates stale publication requests and retains the private text', async () => {
    const {call,db,env}=setup();
    const originalFetch=globalThis.fetch;
    const a='a'.repeat(40),b='b'.repeat(40),c='c'.repeat(40);
    let head=a, catalog={version:1,writings:[]}, blob, nextCommit=b, writes=0;
    const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
    globalThis.fetch=async(input,init={})=>{
        const path=new URL(input).pathname;
        if(path.endsWith('/git/ref/heads/feature/writings-test'))return response({object:{sha:head}});
        if(path.endsWith('/contents/data/writings.json'))return response(catalog);
        if(path.endsWith('/git/commits/'+head))return response({tree:{sha:'tree'}});
        const body=JSON.parse(init.body||'{}');
        if(path.endsWith('/git/blobs')){blob=JSON.parse(body.content);return response({sha:'blob'});}
        if(path.endsWith('/git/trees')){assert.deepEqual(body.tree.map(t=>t.path),['data/writings.json']);return response({sha:'tree2'});}
        if(path.endsWith('/git/commits')){assert.deepEqual(body.parents,[head]);return response({sha:nextCommit});}
        if(path.endsWith('/git/refs/heads/feature/writings-test')){assert.equal(body.force,false);head=body.sha;catalog=blob;writes++;return response({});}
        throw Error('Unexpected URL: '+path);
    };
    try {
        const config={...env,GITHUB_TOKEN:'mock',GITHUB_OWNER:'example',GITHUB_REPO:'site',GITHUB_BRANCH:'feature/writings-test',WRITINGS_PUBLISH_ENABLED:'1'};
        let res=await call('POST','',valid,config);
        assert.equal(res.status,200);
        const {writing}=await res.json(),path='/'+writing.id;
        res=await call('POST',path+'/publish',{revision:1},config);
        assert.equal(res.status,200);
        assert.equal(catalog.writings[0].content,valid.content);
        assert.equal((await res.json()).writing.published_revision,1);
        nextCommit=c;
        res=await call('POST',path+'/unpublish',{revision:1},config);
        assert.equal(res.status,200);
        const removed=(await res.json()).writing;
        assert.equal(removed.status,'draft');
        assert.equal(removed.content,valid.content);
        assert.equal(removed.revision,2);
        assert.equal(catalog.writings.length,0);
        assert.equal((await call('POST',path+'/publish',{revision:1},config)).status,409);
        assert.equal(writes,2);
        assert.equal(catalog.writings.length,0);
    } finally {globalThis.fetch=originalFetch;db.close();}
});
