import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
const LABELS = {
  snakeMore: { en: "Full game page", ar: "صفحة اللعبة التفصيلية" },
  snakePrivacy: { en: "Privacy", ar: "الخصوصية" },
  snakeTerms: { en: "Terms", ar: "شروط الاستخدام" },
  snakeSupport: { en: "Support", ar: "الدعم" },
  "pdHome": {
    "en": "Home",
    "ar": "الرئيسية"
  },
  "pdBack": {
    "en": "All products",
    "ar": "جميع المنتجات"
  },
  "pdEyebrow": {
    "en": "ZAYEDART / DIGITAL PRODUCTS",
    "ar": "ZAYEDART / المنتجات الرقمية"
  },
  "pdTitle": {
    "en": "Products",
    "ar": "المنتجات"
  },
  "pdIntro": {
    "en": "Explore a growing collection of software, applications and digital experiences by ZayedArt.",
    "ar": "اكتشف مجموعة متنامية من البرمجيات والتطبيقات والتجارب الرقمية من ZayedArt."
  },
  "pdExplore": {
    "en": "Explore product",
    "ar": "استكشف المنتج"
  },
  "pdPending": {
    "en": "Product details will be available here.",
    "ar": "ستتوفر تفاصيل المنتج هنا."
  },
  "pdPreview": {
    "en": "Product preview",
    "ar": "معاينة المنتج"
  },
  "pdImagePending": {
    "en": "Screenshots not yet available",
    "ar": "صور الواجهة غير متوفرة بعد"
  },
  "pdOverview": {
    "en": "Overview",
    "ar": "نبذة عن المنتج"
  },
  "pdFeatures": {
    "en": "Key features",
    "ar": "أبرز المميزات"
  },
  "pdScreens": {
    "en": "Screenshots",
    "ar": "صور الواجهة"
  },
  "pdRequirements": {
    "en": "System requirements",
    "ar": "متطلبات التشغيل"
  },
  "pdDownload": {
    "en": "Get the product",
    "ar": "احصل على المنتج"
  },
  "pdLegal": {
    "en": "Support & legal",
    "ar": "الدعم والمعلومات القانونية"
  },
  "pdFooter": {
    "en": "Digital products by ZayedArt.",
    "ar": "منتجات رقمية من ZayedArt."
  },
  "pdMore": {
    "en": "Explore more products",
    "ar": "استكشف المزيد من المنتجات"
  }
};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}

function localUrl(s){return typeof s==="string"&&/^\/(?!\/)[a-zA-Z0-9._~/%()-]+$/.test(s)&&!s.split("/").includes("..")&&!/%2e|%2f|%5c/i.test(s);}

function safeUrl(s){if(localUrl(s))return true;try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password;}catch{return false;}}

function validateProducts(data){if(!Array.isArray(data.products)||!data.products.length)throw new Error("Products must be a non-empty array");const seen=new Set();const localized=(v)=>v&&typeof v.en==="string"&&typeof v.ar==="string"&&v.en.trim()&&v.ar.trim();for(const p of data.products){if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug)||seen.has(p.slug)||typeof p.name!=="string"||!p.name.trim())throw new Error("Invalid product: "+p.slug);seen.add(p.slug);for(const k of ["displayName","summary","category","tagline","overview","requirements","status","version","downloadNote"])if(p[k]&&!localized(p[k]))throw new Error("Invalid localized field: "+k);for(const k of ["cover","banner","projectCover","icon","existingPage"])if(p[k]&&!localUrl(p[k]))throw new Error("Invalid local URL: "+k);if(!p.draft&&!p.existingPage&&(!p.summary||!p.overview||!p.cover))throw new Error("Published products require summary, overview and cover: "+p.slug);if(p.downloadSha256&&(!/^[a-f0-9]{64}$/.test(p.downloadSha256)||p.downloads?.length!==1||!localUrl(p.downloads[0].url)))throw new Error("Invalid local download checksum: "+p.slug);for(const f of p.features??[])if(!localized(f.title)||!localized(f.description))throw new Error("Invalid feature");for(const s of p.screenshots??[])if(!localUrl(s.src)||!localized(s.alt))throw new Error("Invalid screenshot");for(const l of [...(p.downloads??[]),...(p.links??[])])if(!safeUrl(l.url)||!localized(l.label))throw new Error("Invalid link");}return data.products;}

function href(p){return p.existingPage||"/products/"+p.slug+"/";}

function dictionaries(products){const all={...LABELS};for(const p of products){for(const k of ["displayName","summary","category","tagline","overview","requirements","status","version","downloadNote"])if(p[k])all[p.slug+"_"+k]=p[k];if(p.displayName)all[p.slug+"_pageTitle"]={en:p.displayName.en+" — Zayed Art",ar:p.displayName.ar+" — Zayed Art"};for(const [i,f] of (p.features??[]).entries()){all[p.slug+"_ft"+i]=f.title;all[p.slug+"_fd"+i]=f.description;}for(const [i,s] of (p.screenshots??[]).entries())all[p.slug+"_ss"+i]=s.alt;for(const [k,links] of [["dl",p.downloads??[]],["ln",p.links??[]]])for(const [i,l] of links.entries())all[p.slug+"_"+k+i]=l.label;}return all;}

function tr(dict,key){return 'data-i18n="'+esc(key)+'">'+esc(dict[key].en);}

function page({title,titleKey,description,url,image,robots,body,dict}){return `<!doctype html>
<html lang="en" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title${titleKey?` data-i18n="${esc(titleKey)}"`:""}>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${robots}"><link rel="canonical" href="https://zayedart.com${esc(url)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="https://zayedart.com${esc(url)}"><meta property="og:image" content="https://zayedart.com${esc(image||"/og-image.png")}"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#191A23"><link rel="icon" href="/assets/azlogow.svg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Tajawal:wght@400;500;700;800&display=swap" rel="stylesheet"><link rel="stylesheet" href="/css/main.css"><link rel="stylesheet" href="/css/products.css"><script src="/js/lang.js" defer></script><script src="/js/products-i18n.js" defer></script></head>
<body class="products-page"><header class="pd-header"><div class="pd-container pd-header-inner"><a class="za-nav-brand" href="/" aria-label="Zayed Art">ZAYED<span>.</span>ART</a><nav aria-label="Navigation"><a href="/" ${tr(dict,"pdHome")}</a><a href="/products/" ${tr(dict,"pdBack")}</a><button type="button" class="pd-lang" id="pd-lang" aria-label="English / العربية">EN / عربي</button></nav></div></header><main id="main">${body}</main><footer class="pd-footer"><div class="pd-container"><p ${tr(dict,"pdFooter")}</p></div></footer></body></html>`;
}

function nameMarkup(p,dict){return p.displayName?`dir="auto" ${tr(dict,p.slug+"_displayName")}`:`dir="ltr">${esc(p.name)}`;}
function nameAlt(p){return p.displayName?` data-product-alt="${esc(p.slug+"_displayName")}"`:"";}

function visual(p,dict){return p.cover?`<div class="pd-visual"><img src="${esc(p.cover)}" alt="${esc(p.name)}"${nameAlt(p)} loading="lazy" decoding="async"></div>`:`<div class="pd-visual pd-placeholder"><strong ${nameMarkup(p,dict)}</strong><span ${tr(dict,"pdImagePending")}</span></div>`;}

function card(p,dict,heading="h2"){return `<a class="pd-card" href="${esc(href(p))}">${visual(p,dict)}<div class="pd-card-info"><div class="pd-product-name">${p.icon?`<img src="${esc(p.icon)}" alt="" width="44" height="44" loading="lazy">`:""}<${heading} ${nameMarkup(p,dict)}</${heading}></div>${p.category?`<p class="pd-category" ${tr(dict,p.slug+"_category")}</p>`:""}${p.status?`<span class="pd-status${p.draft?" pd-status-draft":""}" ${tr(dict,p.slug+"_status")}</span>`:""}<p ${tr(dict,p.summary?p.slug+"_summary":"pdPending")}</p><span class="pd-action"><span ${tr(dict,"pdExplore")}</span><span aria-hidden="true">↗</span></span></div></a>`;}

function renderCatalog(products){const dict=dictionaries(products);return page({title:"Products — Zayed Art",description:LABELS.pdIntro.en,url:"/products/",robots:"index, follow",dict,body:`<section class="pd-hero"><div class="pd-container"><p class="pd-eyebrow" ${tr(dict,"pdEyebrow")}</p><h1 ${tr(dict,"pdTitle")}</h1><p class="pd-lead" ${tr(dict,"pdIntro")}</p></div></section><section class="pd-container pd-catalog" aria-label="Products"><div class="pd-grid">${products.map(p=>card(p,dict)).join("")}</div></section>`});}

function snakeLinks(dict) {
  return `<nav class="snake-links">
    <a href="/zasnake/" ${tr(dict,"snakeMore")}</a>
    <a href="/zasnakeprivacy" ${tr(dict,"snakePrivacy")}</a>
    <a href="/zasnaketerms" ${tr(dict,"snakeTerms")}</a>
    <a href="mailto:ahmed@zayedart.com" ${tr(dict,"snakeSupport")}</a>
  </nav>`;
}
function renderLanding(p,products){const dict=dictionaries(products);const key=k=>p.slug+"_"+k;const section=(label,content)=>content?`<section class="pd-section"><h2 ${tr(dict,label)}</h2>${content}</section>`:"";const text=k=>p[k]?`<p ${tr(dict,key(k))}</p>`:"";const links=(items,k)=>items?.length?`<div class="pd-links">${items.map((l,i)=>`<a class="pd-cta" href="${esc(l.url)}"${k==="dl"&&localUrl(l.url)&&/\.exe$/i.test(l.url)?" download":""} ${tr(dict,key(k+i))}</a>`).join("")}</div>`:"";const downloadNotice=()=>p.downloadNote?`<div class="pd-download-notice"><p ${tr(dict,key("downloadNote"))}</p>${p.downloadSha256?`<p dir="ltr">SHA-256: <code>${esc(p.downloadSha256)}</code></p>`:""}</div>`:"";const body=`<section class="pd-hero"><div class="pd-container"><a class="pd-back" href="/products/" ${tr(dict,"pdBack")}</a><div class="pd-detail-hero"><div>${p.icon?`<img class="pd-icon" src="${esc(p.icon)}" alt="" width="70" height="70">`:""}<p class="pd-eyebrow" ${tr(dict,p.category?key("category"):"pdPreview")}</p><h1 ${nameMarkup(p,dict)}</h1>${p.tagline?`<p class="pd-lead" ${tr(dict,key("tagline"))}</p>`:""}${p.status?`<span class="pd-status${p.draft?" pd-status-draft":""}" ${tr(dict,key("status"))}</span>`:""}${text("version")}${text("summary")||`<p ${tr(dict,"pdPending")}</p>`}${links(p.downloads,"dl")}${downloadNotice()}</div>${p.banner?`<img class="pd-banner" src="${esc(p.banner)}" alt="${esc(p.name)}"${nameAlt(p)} fetchpriority="high">`:visual(p,dict)}${p.slug==="zasnake"?snakeLinks(dict):""}</div></div></section><div class="pd-container pd-detail">${section("pdOverview",text("overview"))}${section("pdFeatures",p.features?.length?`<div class="pd-feature-grid">${p.features.map((f,i)=>`<article><h3 ${tr(dict,key("ft"+i))}</h3><p ${tr(dict,key("fd"+i))}</p></article>`).join("")}</div>`:"")}${section("pdScreens",p.screenshots?.length?`<div class="pd-gallery">${p.screenshots.map((s,i)=>`<figure><img src="${esc(s.src)}" alt="${esc(s.alt.en)}" data-product-alt="${esc(key("ss"+i))}" loading="lazy" decoding="async"><figcaption ${tr(dict,key("ss"+i))}</figcaption></figure>`).join("")}</div>`:"")}${section("pdRequirements",text("requirements"))}${section("pdDownload",p.downloads?.length?links(p.downloads,"dl")+downloadNotice():"")}${section("pdLegal",links(p.links,"ln"))}<section class="pd-section"><h2 ${tr(dict,"pdMore")}</h2><div class="pd-grid">${products.filter(x=>x.slug!==p.slug).map(x=>card(x,dict,"h3")).join("")}</div></section></div>`;return page({title:p.name+" — Zayed Art",titleKey:p.displayName?key("pageTitle"):undefined,description:p.summary?.en||"Explore "+p.name+" by ZayedArt.",url:href(p),image:p.projectCover??p.cover,robots:p.draft?"noindex, follow":"index, follow",dict,body});}

async function generateProducts(root,dist){const products=validateProducts(JSON.parse(await fs.readFile(path.join(root,"data/products.json"),"utf8")));for(const p of products){for(const v of [p.cover,p.banner,p.projectCover,p.icon,...(p.screenshots??[]).map(s=>s.src)].filter(Boolean))await fs.access(path.join(root,decodeURIComponent(v.slice(1))));}for(const p of products){if(p.downloadSha256){const file=await fs.readFile(path.join(dist,decodeURIComponent(p.downloads[0].url.slice(1))));if(createHash("sha256").update(file).digest("hex")!==p.downloadSha256)throw new Error("Download checksum mismatch: "+p.slug);}}const out=path.join(dist,"products");await fs.mkdir(out,{recursive:true});await fs.writeFile(path.join(out,"index.html"),renderCatalog(products));for(const p of products.filter(p=>!p.existingPage)){const folder=path.join(out,p.slug);await fs.mkdir(folder,{recursive:true});await fs.writeFile(path.join(folder,"index.html"),renderLanding(p,products));}const dict=dictionaries(products);const langMap=Object.fromEntries(["en","ar"].map(l=>[l,Object.fromEntries(Object.entries(dict).map(([k,v])=>[k,esc(v[l])]))]));await fs.writeFile(path.join(dist,"js/products-i18n.js"),"Object.assign(translations.en, "+JSON.stringify(langMap.en)+");\nObject.assign(translations.ar, "+JSON.stringify(langMap.ar)+");\nfunction updateProductAlt(){ const lang = document.documentElement.lang === 'ar' ? 'ar' : 'en'; document.querySelectorAll('[data-product-alt]').forEach(img => { const value = translations[lang][img.dataset.productAlt]; if(value){ const decoder = document.createElement('textarea'); decoder.innerHTML = value; img.alt = decoder.value; } }); }\ndocument.addEventListener('DOMContentLoaded', updateProductAlt);\ndocument.getElementById('pd-lang').addEventListener('click', () => { setLanguage(document.documentElement.lang === 'ar' ? 'en' : 'ar'); updateProductAlt(); });\n");return ["/products/",...products.filter(p=>!p.existingPage&&!p.draft).map(href)];}
export { validateProducts, renderCatalog, renderLanding, generateProducts };
