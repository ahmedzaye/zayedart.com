# ZayedArt — Project State

Last updated: 2026-12-21 (Asia/Dubai). Canonical on main; see AGENTS.md.

## Branches / stopping point
- Stable production source: main. Latest preceding documentation commit: 8a958bb7ff259d364019fb4718f90aba01fa1b03; writings branch baseline 3735651c6410517c4400d4749754b24853ba89f7. Last previously confirmed functional production commit 8972bfbf713a63d9f634a5b8f9ad0f815e33ed1f; gallery content commit 87f95d9c15a808c6a16f5f1689c477377d547256.
- Active: feature/writings (owner approved 2026-12-21), based on main baseline. [Draft PR #7](https://github.com/ahmedzaye/zayedart.com/pull/7), confirmed code commit 054030719cc698c287a2524e926ba66ee817018e.
- Parked: feature/zayedart-products, [draft PR #6](https://github.com/ahmedzaye/zayedart.com/pull/6), head 4eb694c93b9991c00df964b9fb53c4ba289494ec. Needs synchronization, full build and bilingual preview after owner approval. Photography feature branches retained.

## Writings V1
- Owner approved the [implementation plan](https://github.com/ahmedzaye/zayedart.com/blob/feature/writings/docs/writings-v1-plan.md): same protected dashboard, private D1 drafts, archive import as drafts only, shared CSS public reading pages with no navigation/sitemap links and noindex, explicit GitHub publication, verification, then owner publishes first text on mobile.
- Committed migration, input validation, authenticated private draft CRUD API with revision checks and SQLite-backed tests. Added Writings section on existing protected dashboard: navigation (including mobile), list/filter, editor, private save/edit/delete, text-only formatting preview, and local WRITING_CORPUS.md import one entry at a time with explicit save. Added formatting/import tests to npm test. Search/category filters apply to current page. No archive contents committed or imported; no D1 provisioned; no public pages or publication workflow yet. API fails closed without WRITINGS_DB.
- Next: verify branch CI or run required checks and review dashboard desktop/mobile; resolve failures. Then implement public reading pages and publish/unpublish with verified deployment. Provision isolated D1 before end-to-end tests; real D1 ID/binding and Cloudflare access require confirmation. No merge/deploy until owner review and approval. Comments, likes, analytics, design refinements and product CMS deferred.

## Tests and deployment
- Both writings commits had no check runs or push/PR workflow runs when checked. Local Node v22.16.0 available but git ls-remote could not resolve github.com; full tests/build/dry-run and browser previews not executed. No claim of successful writings CI/deployment. Cloudflare Workers Builds for documentation-only main commit 8a958bb both completed successfully (zayedart 156426843816; zayedart-admin 156427140804); live version not verified.
- Main contains bilingual static site, portfolio, photography dashboard and gallery, thumbnail build and ZaSnake pages. Previously successful GitHub Actions run 45010040319 on 8972bfb; Cloudflare checks on 87f95d9 reported success for both Workers. Live version not independently verified.
- Required: Node >=22, npm install --no-audit --no-fund, npm run validate, npm run build (tests), Wrangler dashboard dry run, desktop/mobile bilingual preview, isolated D1/publish tests; verify photography regression and live version/content. No production mutation tests.
- This main update is documentation only; may trigger existing CI and Cloudflare automatic builds. No deployment settings changed or manual deployment requested.
