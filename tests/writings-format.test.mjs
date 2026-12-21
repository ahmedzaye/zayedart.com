import test from 'node:test';
import assert from 'node:assert/strict';
import {blocks,inlineParts,parseCorpus} from '../admin/public/writings-format.mjs';
test('preview uses a constrained text-only model',()=>{
    assert.deepEqual(blocks('## عنوان\n\n> اقتباس\n\n<script>alert(1)</script>'),[{type:'h3',text:'عنوان'},{type:'blockquote',text:'اقتباس'},{type:'p',text:'<script>alert(1)</script>'}]);
    assert.deepEqual(inlineParts('a **bold** *italic* <img>'),[{type:'text',text:'a '},{type:'strong',text:'bold'},{type:'text',text:' '},{type:'em',text:'italic'},{type:'text',text:' <img>'}]);
});
test('archive import extracts original text and does not infer dates',()=>{
    const corpus='### 07. Sample\n\n- **التاريخ:** 2026-12-21\n\n<!-- بداية النص -->\n\n  نص\n\nآخر  \n\n<!-- نهاية النص -->\n';
    assert.deepEqual(parseCorpus(corpus),[{number:'07',title:'Sample',content:'  نص\n\nآخر  ',slug:'archive-07',language:'ar'}]);
    assert.deepEqual(parseCorpus('### 08. incomplete\n<!-- بداية النص -->\nno end'),[]);
});
