import test from 'node:test';
import assert from 'node:assert/strict';
import {renderWritings} from '../scripts/render-writings.mjs';
import {validatePublicWritings,validateWriting} from '../shared/writings.mjs';

const entry = {id:'11111111-1111-4111-8111-111111111111',revision:1,publishedAt:'2026-12-21T00:00:00.000Z',slug:'example',title:'نص <script>',content:'## عنوان\n\n**عريض**\n\n<script>alert(1)</script>',excerpt:'مقتطف',category:'تأملات',tags:['<img>'],language:'ar',coverImage:null,writtenDate:null};
const catalog = writings => ({version:1,writings});
test('empty catalog produces only its noindex listing',()=>{
    const {pages,data}=renderWritings(catalog([]));
    assert.deepEqual([...pages.keys()],['index.html']);
    assert.match(pages.get('index.html'),/noindex, nofollow/);
    assert.match(pages.get('index.html'),/No writings to show yet/);
    assert.deepEqual(data.writings,[]);
});
test('published page is static, escaped and independently RTL',()=>{
    const {pages}=renderWritings(catalog([entry]));
    const list=pages.get('index.html'),article=pages.get('example.html');
    assert.match(list,/href="\/writings\/example"/);
    assert.match(article,/class="zw-paper" lang="ar" dir="rtl"/);
    assert.match(article,/<strong>عريض<\/strong>/);
    assert.match(article,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(article,/<script>alert/);
    assert.match(article,/noindex, nofollow/);
    assert.match(article,/&lt;img&gt;/);
    assert.doesNotMatch(list,/alert\(1\)/);
});
test('public catalog rejects private fields, empty body, duplicates and reserved paths',()=>{
    for(const item of [{...entry,status:'draft'},{...entry,privateNote:'secret'},{...entry,slug:'index'},{...entry,slug:'../secret'},{...entry,content:'  '},{...entry,publishedAt:'2026-02-30T00:00:00.000Z'}]) assert.throws(()=>validatePublicWritings(catalog([item])));
    assert.throws(()=>validatePublicWritings(catalog([entry,entry])));
    assert.throws(()=>validateWriting({...entry,slug:'index'}));
});
