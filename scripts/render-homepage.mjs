// Render the featured products from the same approved catalog as /products/.
// No duplicate status or full description data; concise homepage-specific copy only.
import fs from 'node:fs/promises';
import path from 'node:path';
export const homeProductBlurbs = {
  zaquarry: {en:'Manage quarry operations and accounts.', ar:'إدارة عمليات المحاجر والحسابات.'},
  zawallet: {en:'Track spending and plan your budget.', ar:'تابع مصروفاتك وخطّط لميزانيتك.'},
  zamister: {en:'Organize lessons, students and payments.', ar:'نظّم الدروس والطلاب والمدفوعات.'},
  raiselhay: {en:'Run a fictional neighborhood and see the impact of your decisions.', ar:'أدر حيًا خياليًا واكتشف نتائج قراراتك.'}
};
const featured = Object.keys(homeProductBlurbs);
const homeArtworkNote = {
  raiselhay: {en:'AI-assisted marketing mockup based on game screenshots.',ar:'موك أب تسويقي من لقطات اللعبة، بمعالجة الذكاء الاصطناعي.'}
};
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const localized = (tag, cls, value) => {
  if (!value?.en || !value?.ar) throw new Error('Missing bilingual home product field');
  return `<${tag} class="${cls}" data-home-en="${esc(value.en)}" data-home-ar="${esc(value.ar)}">${esc(value.en)}</${tag}>`;
};
export const homeStoryProducts = {
  mobile: ['zawallet','zasnake','raiselhay'],
  software: ['zaquarry','zafleet','zamister']
};
function renderStory(template, catalog) {
  for (const [chapter, slugs] of Object.entries(homeStoryProducts)) {
    const key = chapter.toUpperCase();
    const marker = name => new RegExp('<!-- HOME_STORY_' + name + '_START -->[\\s\\S]*?<!-- HOME_STORY_' + name + '_END -->');
    const cards = slugs.map((slug,index) => {
      const product = catalog.products.find(p => p.slug === slug);
      if (!product || !product.cover?.startsWith('/assets/')) throw new Error('Missing story product: ' + slug);
      const name = product.displayName || {en:product.name, ar:product.name};
      const note = homeArtworkNote[slug];
      return `<article class="home-story-card" data-story-card style="--story-index:${index}">
    <a href="/products/${slug}/" class="home-story-card-link">
      <div class="home-story-image"><img src="${esc(product.cover)}" width="800" height="600" alt="" loading="lazy" decoding="async"></div>
      <div class="home-story-card-caption">
        ${localized('h3','home-story-name',name)}
        ${localized('span','home-story-status',product.status)}
        ${note ? localized('span','home-story-art-note',note) : ''}
      </div>
    </a>
  </article>`;
    }).join('\n');
    if (!marker(key).test(template) || !marker(key+'_COUNT').test(template)) throw new Error('Missing story slot: ' + chapter);
    template = template.replace(marker(key), '<!-- HOME_STORY_'+key+'_START -->\n'+cards+'\n<!-- HOME_STORY_'+key+'_END -->');
    template = template.replace(marker(key+'_COUNT'), '<!-- HOME_STORY_'+key+'_COUNT_START --><span class="home-story-number" data-story-count="'+slugs.length+'">'+String(slugs.length).padStart(2,'0')+'</span><!-- HOME_STORY_'+key+'_COUNT_END -->');
  }
  return template;
}
export function renderHomeProducts(template, catalog) {
  const marker = /<!-- HOME_FEATURED_PRODUCTS_START -->[\s\S]*?<!-- HOME_FEATURED_PRODUCTS_END -->/;
  if (!marker.test(template)) throw new Error('Missing homepage featured catalog slot');
  const cards = featured.map(slug => {
    const product = catalog.products.find(p => p.slug === slug);
    if (!product || !product.cover?.startsWith('/assets/')) throw new Error('Missing featured product: ' + slug);
    const name = product.displayName || {en:product.name, ar:product.name};
    const url = '/products/' + slug + '/';
    return `<article class="home-product-card za-reveal">
  <a class="home-product-link" href="${url}">
    <div class="home-product-visual"><img src="${esc(product.cover)}" alt="" width="800" height="600" loading="lazy" decoding="async"></div>
    <div class="home-product-info">
      ${localized('p','home-product-status',product.status)}
      ${localized('h3','home-product-name',name)}
      ${localized('p','home-product-summary',homeProductBlurbs[slug])}
      ${homeArtworkNote[slug] ? localized('p','home-product-artwork-note',homeArtworkNote[slug]) : ''}
      ${localized('span','home-product-more',{en:'Explore product',ar:'استكشف المنتج'})}
    </div>
  </a>
</article>`;
  }).join('\n');
  return renderStory(template.replace(marker, '<!-- HOME_FEATURED_PRODUCTS_START -->\n'+cards+'\n<!-- HOME_FEATURED_PRODUCTS_END -->'),catalog);
}
export async function renderHomepage(root,dist) {
  const file = path.join(dist,'index.html');
  const template = await fs.readFile(file,'utf8');
  const catalog = JSON.parse(await fs.readFile(path.join(root,'data/products.json'),'utf8'));
  await fs.writeFile(file,renderHomeProducts(template,catalog));
}
