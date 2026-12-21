import {validatePublicWritings} from '../shared/writings.mjs';
import {blocks,inlineParts} from '../admin/public/writings-format.mjs';

const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const direction = lang => lang === 'ar' ? 'rtl' : 'ltr';
const label = (key,text) => '<span data-i18n="'+key+'">'+escape(text)+'</span>';
const time = date => '<time datetime="'+escape(date)+'">'+escape(date)+'</time>';
const meta = w => '<p class="zw-meta">'+[w.category?'<span>'+escape(w.category)+'</span>':'',w.writtenDate?time(w.writtenDate):''].filter(Boolean).join('<span aria-hidden="true"> · </span>')+'</p>';
const cover = w => w.coverImage ? '<img class="zw-cover" src="'+escape(w.coverImage)+'" alt="" loading="lazy" decoding="async">' : '';
const summary = w => w.excerpt || inlineParts(blocks(w.content)[0]?.text || '').map(part=>part.text).join('').slice(0,180);
const body = w => blocks(w.content).map(block => '<'+block.type+'>'+inlineParts(block.text).map(part => part.type==='text'?escape(part.text):'<'+part.type+'>'+escape(part.text)+'</'+part.type+'>').join('')+'</'+block.type+'>').join('\n');
function shell({title,description,canonical,main,isArticle=false,marker=''}) {
    return '<!doctype html>\n<html lang="en" dir="ltr">\n<head>\n'+
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">\n'+
        '<meta name="robots" content="noindex, nofollow">\n'+(marker?'<meta name="zayedart-writing" content="'+escape(marker)+'">\n':'')+'<title>'+escape(title)+' — Zayed Art</title>\n'+
        '<meta name="description" content="'+escape(description)+'"><meta name="author" content="Ahmed Zayed">\n'+
        '<link rel="canonical" href="https://zayedart.com'+escape(canonical)+'">\n'+
        '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'+
        '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet">\n'+
        '<link rel="icon" type="image/svg+xml" href="/assets/azlogow.svg"><link rel="stylesheet" href="/css/main.css"><link rel="stylesheet" href="/css/writings.css">\n'+
        '<script src="/js/lang.js" defer></script><script src="/js/writings-page.js" defer></script>\n</head>\n'+
        '<body class="zw-page"><a class="zw-skip" href="#zw-main" data-i18n="zwSkip">Skip to content</a>\n'+
        '<header class="zw-top"><a class="za-nav-brand" href="/">ZAYED<span>.</span>ART</a><div class="zw-top-actions">'+
        (isArticle?'<a href="/writings/" data-i18n="zwAll">All writings</a>':'<a href="/" data-i18n="zwHome">Back to studio</a>')+
        '<button class="za-lang-btn" id="zw-language" type="button" aria-label="English / العربية">EN / عربي</button></div></header>\n'+
        main+'\n<footer class="zw-footer"><span>© Zayed.Art</span><span data-i18n="zwFooter">Writings by Ahmed Zayed</span></footer></body></html>\n';
}
export function renderWritings(data) {
    const items = validatePublicWritings(data).sort((a,b)=>b.publishedAt.localeCompare(a.publishedAt)||a.slug.localeCompare(b.slug));
    const categories = [...new Set(items.map(w=>w.category).filter(Boolean))].sort();
    const cards = items.map(w=>'<article class="zw-card" lang="'+w.language+'" dir="'+direction(w.language)+'" data-zw-category="'+escape(w.category)+'" data-zw-language="'+w.language+'">'+cover(w)+'<div class="zw-card-inner">'+meta(w)+'<h2><a href="/writings/'+escape(w.slug)+'">'+escape(w.title)+'</a></h2><p class="zw-excerpt">'+escape(summary(w))+'</p><a class="zw-read" href="/writings/'+escape(w.slug)+'" data-i18n="zwRead">Read writing</a></div></article>').join('\n');
    const index = shell({title:'Writings',description:'Writings by Ahmed Zayed.',canonical:'/writings/',main:
        '<main id="zw-main" class="zw-wrap"><section class="zw-hero"><p class="zw-eyebrow" data-i18n="zwLabel">Personal journal</p><h1 data-i18n="zwTitle">WRITINGS</h1><p class="zw-intro" data-i18n="zwIntro">Thoughts, essays and reflections by Ahmed Zayed.</p></section>'+
        '<section aria-label="Writings"><div class="zw-filters" id="zw-filters" hidden><label>'+label('zwSearch','Search')+'<input id="zw-search" type="search"></label><label>'+label('zwCategory','Category')+'<select id="zw-category"><option value="" data-i18n="zwAllCategories">All categories</option>'+categories.map(c=>'<option value="'+escape(c)+'">'+escape(c)+'</option>').join('')+'</select></label><label>'+label('zwLangFilter','Writing language')+'<select id="zw-lang-filter"><option value="" data-i18n="zwAllLanguages">All languages</option><option value="ar">العربية</option><option value="en">English</option></select></label></div>'+
        '<div class="zw-grid" id="zw-list">'+cards+'</div><p class="zw-empty" id="zw-empty" data-i18n="zwEmpty"'+(items.length?' hidden':'')+'>No writings to show yet.</p><p class="zw-empty" id="zw-no-match" data-i18n="zwNoMatch" hidden>No matching writings.</p></section></main>'});
    const pages = new Map([['index.html',index]]);
    for(const w of items) {
        const article = '<main id="zw-main" class="zw-wrap zw-reader"><article class="zw-paper" lang="'+w.language+'" dir="'+direction(w.language)+'">'+
            '<header class="zw-article-head">'+meta(w)+'<h1>'+escape(w.title)+'</h1><p class="zw-byline">'+(w.language==='ar'?'أحمد زايد':'Ahmed Zayed')+'</p>'+(w.excerpt?'<p class="zw-lead">'+escape(w.excerpt)+'</p>':'')+'</header>'+cover(w)+
            '<div class="zw-body">'+body(w)+'</div>'+(w.tags.length?'<ul class="zw-tags" aria-label="'+(w.language==='ar'?'الكلمات الدلالية':'Tags')+'">'+w.tags.map(t=>'<li>'+escape(t)+'</li>').join('')+'</ul>':'')+'</article><a class="zw-return" href="/writings/" data-i18n="zwAll">All writings</a></main>';
        pages.set(w.slug+'.html',shell({title:w.title,description:summary(w),canonical:'/writings/'+w.slug,main:article,isArticle:true,marker:w.id+':'+w.revision}));
    }
    return {pages,data:{version:1,writings:items}};
}
