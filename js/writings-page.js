/* UI translation follows the site's user_lang preference; writing bodies never translate. */
document.addEventListener('DOMContentLoaded',()=>{
    const button=document.getElementById('zw-language');
    button?.addEventListener('click',()=>setLanguage(document.documentElement.lang==='ar'?'en':'ar'));
    const filters=document.getElementById('zw-filters');
    const cards=[...document.querySelectorAll('.zw-card')];
    if(!filters||!cards.length)return;
    const search=document.getElementById('zw-search'),category=document.getElementById('zw-category'),language=document.getElementById('zw-lang-filter');
    function filter(){
        const term=search.value.trim().toLocaleLowerCase();
        let visible=0;
        for(const card of cards){
            const ok=(!term||card.textContent.toLocaleLowerCase().includes(term))&&(!category.value||card.dataset.zwCategory===category.value)&&(!language.value||card.dataset.zwLanguage===language.value);
            card.hidden=!ok; if(ok)visible++;
        }
        document.getElementById('zw-no-match').hidden=visible!==0;
    }
    for(const field of [search,category,language])field.addEventListener('input',filter);
    filters.hidden=false;
});
