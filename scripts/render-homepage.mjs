// Render story cards from the same approved catalog as /products/.
// Keep statuses and approved artwork synchronized, with no separate featured-product grid.
import fs from 'node:fs/promises';
import path from 'node:path';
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
  software: ['zaquarry','zafleet','zamister','zasif']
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
  return renderStory(template, catalog);
}
export async function renderHomepage(root,dist) {
  const file = path.join(dist,'index.html');
  const template = await fs.readFile(file,'utf8');
  const catalog = JSON.parse(await fs.readFile(path.join(root,'data/products.json'),'utf8'));
  await fs.writeFile(file,renderHomeProducts(template,catalog));
}
