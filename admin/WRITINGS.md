# Private writings setup (development only)
The first migration is in admin/migrations/0001_writings.sql. The new API is behind the existing Access verification and Origin checks. Until a real D1 database is provisioned and bound as WRITINGS_DB, it returns 503 and does not affect photography. Do not bind a production database to a development preview. Do not commit private drafts or archives, database dumps or secrets. Production binding/configuration and migration application require Cloudflare account access; no database has been created by this code.
API: GET/POST /api/writings; GET/PATCH/DELETE /api/writings/:id. PATCH and DELETE require current revision. POST/PATCH accept title, slug, content, excerpt, category, tags, language, coverImage (optional public asset path), writtenDate (optional ISO date). Status and publication metadata are server controlled. Content is plain text/Markdown; render safely (never raw HTML). The dashboard navigation links to /writings.html on the same Worker. Draft CRUD, text-only preview and manual archive import are implemented; publication is gated by WRITINGS_PUBLISH_ENABLED=1. Import is local and review-first; do not put the archive in the repo. Search/category filters apply to the current page (50 records).

## Public catalog
Only explicitly approved snapshots belong in data/writings.json (version 1, writings array). Each record has exactly id, revision, publishedAt, title, slug, content, excerpt, category, tags, language, coverImage and writtenDate. No status, private metadata or draft text. The build validates the catalog and generates dist/writings/index.html and dist/writings/<slug>.html; index is reserved. Public URLs are /writings/ and /writings/<slug> under the current Workers static asset routing; actual routing must be checked before release. No navigation or sitemap addition. Pages are noindex, and public data also has an X-Robots-Tag; this is not access control. The seed catalog is empty. Publishing/unpublishing API and live content verification are implemented but require isolated end-to-end tests.

## Publication operations
Apply migrations 0001 and 0002 to an isolated database, then bind it as WRITINGS_DB. Production requires a separate database and real ID; never configure the development Worker to write main or use production D1. Set WRITINGS_PUBLISH_ENABLED=1 only in the approved isolated environment, or production after release approval. The switch is not configured in the repository yet.
POST /api/writings/:id/publish or /unpublish with current revision. A durable pending intent freezes the private row until the same action completes; retrying reuses that intent. GitHub updates the public catalog using a non-forced ref update; it does not touch photography or private D1 text except for the approved snapshot. A lost response may leave a pending intent: reopen and retry the same action. Missing covers or invalid catalog require operator repair before retry. Never clear the intent manually without checking the repository and reconciling public state. After GitHub success, GET /api/writings/:id/publication checks deployed commit/descendant, exact catalog snapshot, article marker (or 404/410 on removal), and a stable deployment version. No live status is inferred from a successful save. A draft with a previously published version cannot be deleted until removal is confirmed. Published content may remain in public Git history.

Successful unpublication increments the private revision so a stale publish request for the previously approved revision cannot republish the text. Reopen the draft and explicitly approve its current revision before publishing again.

Full CI validation is required before production release.

CI validation trigger after enabling GitHub Actions.

Enabling Github Actions is done.

## Local runtime integration test
Run npm run test:runtime (also in CI). This uses Miniflare/workerd and a fresh emulated D1, a test-only compatibility date (2026-07-30), fake GitHub/live-site responses, and locally intercepted outbound requests (unexpected requests denied). It does not provision a Cloudflare database, deploy a Worker, or mutate any repository. Hosted D1 and isolated live deployment are separate release gates.

## Browser acceptance checks
After npm run build, run npx playwright install chromium and npm run test:browser. Chromium tests exercise 390px mobile and 1440px desktop viewports, actual editor with local D1, and synthetic Arabic/English reader fixtures rendered only in memory. All external requests are blocked; publication disabled. Screenshots are in test-output/writings-browser and uploaded by CI. This is not a visual sign-off or a hosted Cloudflare routing test.

Browser fixtures deliberately block external font requests; review typography with normal network access before release. Writing cards, readers and admin previews must align with their own language even when the UI uses the other language.
