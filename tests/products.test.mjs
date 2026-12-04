import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateProducts, renderCatalog, renderLanding } from '../shared/products.mjs';
const products = validateProducts(JSON.parse(readFileSync(new URL('../data/products.json', import.meta.url), 'utf8')));
test('catalog links to every product and retains existing ZaSnake URL', () => {
 const html = renderCatalog(products);
 for (const p of products) assert.ok(html.includes(p.existingPage || '/products/' + p.slug + '/'));
 assert.match(html, /\/zasnake\//);
});
test('drafts are noindex and contain no invented download links', () => {
 const p = products.find(p => p.draft);
 const html = renderLanding(p, products);
 assert.match(html, /noindex, follow/);
 assert.doesNotMatch(html, /class="pd-cta"/);
});
test('reject duplicate slugs and unsafe assets', () => {
 assert.throws(() => validateProducts({products:[products[0],products[0]]}));
 assert.throws(() => validateProducts({products:[{...products[0],cover:'//example.com/img'}]}));
});
