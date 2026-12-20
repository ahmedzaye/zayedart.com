# ZayedArt — Project State

Last updated: 2026-12-21 (Asia/Dubai). Canonical on main; see AGENTS.md.

## Branches / stopping point
- Stable production source: main. Baseline before this documentation update: 3735651c6410517c4400d4749754b24853ba89f7. Last previously confirmed functional production commit 8972bfbf713a63d9f634a5b8f9ad0f815e33ed1f; gallery content commit 87f95d9c15a808c6a16f5f1689c477377d547256.
- Active: feature/writings (owner approved 2026-12-21), based on main baseline. [Draft PR #7](https://github.com/ahmedzaye/zayedart.com/pull/7), confirmed code commit 0e838fbdc1a71086bb83a60335d973cac12e726a.
- Parked: feature/zayedart-products, [draft PR #6](https://github.com/ahmedzaye/zayedart.com/pull/6), head 4eb694c93b9991c00df964b9fb53c4ba289494ec. Needs synchronization, full build and bilingual preview after owner approval. Photography feature branches retained.

## Writings V1
- Owner approved the [implementation plan](https://github.com/ahmedzaye/zayedart.com/blob/feature/writings/docs/writings-v1-plan.md): same protected dashboard, private D1 drafts, archive import as drafts only, shared CSS public reading pages with no navigation/sitemap links and noindex, explicit GitHub publication, verification, then owner publishes first text on mobile.
- Committed migration, input validation, authenticated private draft CRUD API with revision checks, setup notes and SQLite-backed tests wired into npm test. No private texts added, no actual database provisioned, no UI/public pages/publish workflow yet. API fails closed without WRITINGS_DB.
- Next: verify branch CI or run required checks; resolve failures. Then build dashboard Writings UI, import/preview and public reading pages, publish/unpublish with verified deployment. Provision isolated D1 before end-to-end tests; real D1 ID/binding and Cloudflare access require confirmation. No merge/deploy until owner review and approval. Comments, likes, analytics, design refinements and product CMS deferred.

## Tests and deployment
- Writings push/PR workflow and commit status queries returned no runs/statuses at initial check; tests/build/dry-run not independently executed. No claim of successful CI or deployment.
- Main contains bilingual static site, portfolio, photography dashboard and gallery, thumbnail build and ZaSnake pages. Previously successful GitHub Actions run 45010040319 on 8972bfb; Cloudflare checks on 87f95d9 reported success for both Workers. Live version not independently verified.
- Required: Node >=22, npm install --no-audit --no-fund, npm run validate, npm run build (tests), Wrangler dashboard dry run, desktop/mobile bilingual preview, isolated D1/publish tests; verify photography regression and live version/content. No production mutation tests.
- This main update is documentation only; may trigger existing CI and Cloudflare automatic builds. No deployment settings changed or manual deployment requested.
