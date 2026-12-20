import { blocks, inlineParts, parseCorpus } from './writings-format.mjs';

const $ = id => document.getElementById(id);
const el = (tag, text, cls) => {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
};
let writings = [], page = 1, editing = null, dirty = false, busy = false, ready = false;
const fields = ['title-input','slug','lang','category','date','tags','cover','excerpt','content'];
const status = (id,message,error=false) => { const target=$(id); target.textContent=message; target.classList.toggle('err',error); };
async function api(method,path='',body) {
    const response=await fetch('/api/writings'+path,{method,credentials:'same-origin',cache:'no-store',headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
    if (!(response.headers.get('content-type')||'').includes('application/json')) throw new Error('انتهت جلسة الدخول. أعد تحميل الصفحة لتسجيل الدخول.');
    const result=await response.json();
    if (!response.ok) throw new Error(result.error || 'Request failed ('+response.status+')');
    return result;
}
function controls() {
    $('w-new').disabled=busy||!ready;
    $('w-refresh').disabled=busy;
    $('w-prev').disabled=busy||page===1;
    $('w-next').disabled=busy||writings.length<50;
    for(const control of $('w-form').querySelectorAll('input,textarea,button,select')) control.disabled=busy;
    for(const control of document.querySelectorAll('.w-list button')) control.disabled=busy||!ready;
}
async function task(fn,target='w-status') {
    if (busy) return;
    busy=true; controls();
    try { await fn(); }
    catch(error) { status(target,error.message||'تعذر تنفيذ العملية',true); }
    finally { busy=false; controls(); }
}
function updateCategories() {
    const cats=[...new Set(writings.map(w=>w.category).filter(Boolean))].sort();
    const current=$('w-category-filter').value;
    $('w-category-filter').replaceChildren(new Option('كل التصنيفات',''),...cats.map(c=>new Option(c,c)));
    $('w-category-filter').value=cats.includes(current)?current:'';
    $('w-category-options').replaceChildren(...cats.map(c=>new Option(c,c)));
}
function renderList() {
    const search=$('w-search').value.trim().toLocaleLowerCase(), state=$('w-filter').value, category=$('w-category-filter').value;
    const list=writings.filter(w=>(!state||w.status===state)&&(!category||w.category===category)&&(!search||[w.title,w.slug,w.excerpt,w.category].some(s=>(s||'').toLocaleLowerCase().includes(search))));
    $('w-list').replaceChildren();
    for(const w of list) {
        const row=el('div',undefined,'w-row'), info=el('div'), name=el('strong',w.title);
        name.dir='auto';
        const meta=el('p',[w.status==='published'?'منشورة':'مسودة',w.category,w.written_date].filter(Boolean).join(' · '));
        info.append(name,meta);
        const button=el('button','تحرير','btn ghost'); button.type='button';
        button.addEventListener('click',()=>{ if (!canLeave()) return; task(async()=>{ const {writing}=await api('GET','/'+encodeURIComponent(w.id)); openEditor(writing); }); });
        row.append(info,button); $('w-list').append(row);
    }
    if(!list.length) $('w-list').append(el('p',ready?'لا توجد كتابات مطابقة في هذه الصفحة.':'لم يتم تحميل الكتابات.','empty-state'));
    $('w-page').textContent=String(page); controls();
}
async function load(targetPage=page) {
    const {writings:items}=await api('GET','?page='+targetPage);
    writings=items; page=targetPage; ready=true;
    updateCategories(); renderList(); status('w-status','تم تحميل الكتابات الخاصة.');
}
function canLeave() { return !dirty || confirm('لديك تعديلات غير محفوظة. هل تريد تجاهلها؟'); }
function updateDirection() {
    $('w-content').dir=$('w-lang').value==='ar'?'rtl':'ltr';
    $('w-count').textContent=$('w-content').value.length+' / 60000';
}
function defaultSlug() { return 'writing-'+crypto.randomUUID(); }
function openEditor(w=null, imported=false) {
    editing=w?.id?w:null;
    $('w-title-input').value=w?.title||'';
    $('w-slug').value=w?.slug||defaultSlug();
    $('w-lang').value=w?.language||'ar';
    $('w-category').value=w?.category||'';
    $('w-date').value=w?.written_date||'';
    $('w-tags').value=(w?.tags||[]).join(', ');
    $('w-cover').value=w?.cover_image||'';
    $('w-excerpt').value=w?.excerpt||'';
    $('w-content').value=w?.content||'';
    $('w-editor-heading').textContent=editing?'تحرير الكتابة':'كتابة جديدة';
    $('w-editor-state').textContent=editing?.status==='published'?'منشورة — تعديل النسخة الخاصة':'مسودة';
    $('w-delete').hidden=!editing||editing.status!=='draft';
    $('w-preview-box').hidden=true;
    status('w-save-status',imported?'نص مستورد للمراجعة؛ لم يُحفظ بعد.':'');
    dirty=imported; updateDirection(); $('w-editor').hidden=false;
    $('w-editor').scrollIntoView({block:'start'}); $('w-title-input').focus({preventScroll:true});
}
function payload() {
    return {title:$('w-title-input').value,slug:$('w-slug').value,language:$('w-lang').value,category:$('w-category').value,writtenDate:$('w-date').value||null,tags:$('w-tags').value.split(/[,،]/).map(x=>x.trim()).filter(Boolean),coverImage:$('w-cover').value.trim()||null,excerpt:$('w-excerpt').value,content:$('w-content').value,...(editing?{revision:editing.revision}:{})};
}
function showPreview() {
    const data=payload(), box=$('w-preview-box');
    box.dir=data.language==='ar'?'rtl':'ltr'; box.lang=data.language;
    const title=el('h2',data.title||'بدون عنوان'), meta=el('p',[data.category,data.writtenDate].filter(Boolean).join(' · '),'w-meta');
    box.replaceChildren(title,meta);
    if(data.excerpt) box.append(el('p',data.excerpt));
    for (const block of blocks(data.content)) {
        const node=el(block.type);
        for(const part of inlineParts(block.text)) node.append(part.type==='text'?document.createTextNode(part.text):el(part.type,part.text));
        box.append(node);
    }
    box.hidden=false; box.scrollIntoView({block:'nearest'});
}
function format(kind) {
    const t=$('w-content'),start=t.selectionStart,end=t.selectionEnd,selected=t.value.slice(start,end);
    const wrappers={bold:['**','**'],italic:['*','*'],heading:['\n## ','\n'],quote:['\n> ','\n']};
    const [prefix,suffix]=wrappers[kind]; const result=prefix+selected+suffix;
    if(t.value.length-(end-start)+result.length>60000) return;
    t.setRangeText(result,start,end,'end'); t.focus(); dirty=true; updateDirection(); $('w-preview-box').hidden=true;
}
$('w-new').addEventListener('click',()=>{if(canLeave())openEditor();});
$('w-refresh').addEventListener('click',()=>task(()=>load(page)));
$('w-prev').addEventListener('click',()=>{if(page>1)task(()=>load(page-1));});
$('w-next').addEventListener('click',()=>task(()=>load(page+1)));
for(const id of ['w-search','w-filter','w-category-filter']) $(id).addEventListener('input',renderList);
for(const name of fields) $('w-'+name).addEventListener('input',()=>{dirty=true; updateDirection(); $('w-preview-box').hidden=true;});
$('w-close').addEventListener('click',()=>{if(canLeave()){$('w-editor').hidden=true;dirty=false;editing=null;}});
$('w-preview').addEventListener('click',showPreview);
for(const btn of document.querySelectorAll('[data-format]')) btn.addEventListener('click',()=>format(btn.dataset.format));
$('w-form').addEventListener('submit',event=>{
    event.preventDefault();
    if (!ready||busy) return;
    task(async()=>{
        const {writing}=await api(editing?'PATCH':'POST',editing?'/'+encodeURIComponent(editing.id):'',payload());
        openEditor(writing); dirty=false;
        status('w-save-status','تم الحفظ الخاص بنجاح.');
        try {await load(1);} catch(error){status('w-status','تم الحفظ، لكن تعذر تحديث القائمة: '+error.message,true);}
    },'w-save-status');
});
$('w-delete').addEventListener('click',()=>{
    if(!editing||editing.status!=='draft'||!confirm('حذف هذه المسودة نهائيًا؟'))return;
    task(async()=>{
        await api('DELETE','/'+encodeURIComponent(editing.id),{revision:editing.revision});
        editing=null;dirty=false;$('w-editor').hidden=true;
        status('w-status','تم حذف المسودة.');
        try{await load(page);}catch(error){status('w-status','تم الحذف، لكن تعذر تحديث القائمة: '+error.message,true);}
    },'w-save-status');
});
$('w-import-file').addEventListener('change',async event=>{
    const file=event.target.files[0]; $('w-import-list').replaceChildren();
    if(!file)return;
    if(file.size>2*1024*1024){status('w-import-status','الملف أكبر من 2 MB.',true);return;}
    try{
        const entries=parseCorpus(await file.text());
        status('w-import-status',entries.length?'تم العثور على '+entries.length+' نص. اختر نصًا للمراجعة والحفظ الخاص.':'لم يتم العثور على نصوص بالعلامات المعتمدة.',!entries.length);
        for(const entry of entries){
            const row=el('div',undefined,'w-row'),info=el('div'),title=el('strong',entry.title);title.dir='auto';
            info.append(title,el('p',entry.content.slice(0,160)));
            const button=el('button','مراجعة النص','btn ghost');button.type='button';
            button.addEventListener('click',()=>{if(canLeave())openEditor(entry,true);});
            row.append(info,button);$('w-import-list').append(row);
        }
        controls();
    }catch(error){status('w-import-status',error.message,true);}
});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
controls(); task(()=>load(1));
