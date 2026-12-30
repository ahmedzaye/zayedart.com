# ZayedArt Products

Add one object to `products.json` for each product. Use a unique lowercase slug, name, and `draft: true` until content is approved. Optional `displayName` overrides the fixed name in localized headings and image alternative text; keep `name` as the English fallback. Optional bilingual objects use `en` and `ar`: `category`, `summary`, `tagline`, `overview`, `requirements`, `status`, `version`. Images are real assets: `icon`, `cover`, and `screenshots` (array of `{src, alt: {en, ar}}`). Optional `features` are `{title: {en, ar}, description: {en, ar}}`; `downloads` and `links` use `{label: {en, ar}, url}`. `existingPage` keeps an existing landing page rather than generating a duplicate. To publish a generated product remove `draft: true` after supplying summary, overview and cover. Draft pages are excluded from sitemap and marked noindex; catalog cards are still visible. Run `npm run build` and preview `dist` through an HTTP server. No backend needed.

## Preview locally (before merging)
From a checkout of the feature branch:
```sh
npm install --no-audit --no-fund
npm run build
python -m http.server 8080 --directory dist
```
Open http://localhost:8080/products/ and http://localhost:8080/products/zaquarry/. This basic HTTP server is for local product previews; for Cloudflare clean-URL routing use Wrangler. Check at desktop and mobile widths and switch EN / عربي. The existing GitHub Actions workflow uploads `site-preview` (dist) on successful runs.

## Download integrity metadata
`downloadNote` is a bilingual user-facing safety notice. `downloadSha256` is technical release metadata only: keep the expected lowercase SHA-256 in `products.json` on GitHub, never render it in product pages. The build verifies the copied installer against this value; product and browser tests verify the download bytes and that ZaSIF's notice contains no checksum instructions in either language.

## Fixed product landing hierarchy
Keep the shared hero limited to the back link, icon, category, product name, status, short summary and cover/banner. Additional tagline, version, requirements, download links and safety notices belong below the cover, with a single download section (no duplicated download control or notice above the cover). Preserve the existing ZaSnake-specific links after its banner.
