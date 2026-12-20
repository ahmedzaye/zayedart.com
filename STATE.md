# ZayedArt — Project State

Last updated: 2026-12-21 (Asia/Dubai). Canonical on main; see AGENTS.md.

## Branches / stopping point
- Stable production source: main. Previous documentation commit 505b1f6750617031f4728fe78601983a02c5edc5; writings branch baseline 3735651c6410517c4400d4749754b24853ba89f7. Previously confirmed functional production commit 8972bfbf713a63d9f634a5b8f9ad0f815e33ed1f; gallery content commit 87f95d9c15a808c6a16f5f1689c477377d547256.
- Active: feature/writings (owner approved 2026-12-21), [draft PR #7](https://github.com/ahmedzaye/zayedart.com/pull/7), confirmed code head aed7c387d6aceb18f630c04bf3aa5f71627f46f8.
- Parked: feature/zayedart-products, [draft PR #6](https://github.com/ahmedzaye/zayedart.com/pull/6), head 4eb694c93b9991c00df964b9fb53c4ba289494ec. Needs synchronization/build/preview after owner approval. Photography feature branches retained.

## Writings V1
- [Approved implementation plan](https://github.com/ahmedzaye/zayedart.com/blob/feature/writings/docs/writings-v1-plan.md). Code committed: private D1 draft CRUD with revision checks, existing protected dashboard Writings UI, mobile editor and text-only preview, local archive import one entry at a time, strict public catalog and generated bilingual noindex reading pages outside nav/sitemap.
- Added migration 0002, durable publication intent, explicit publish/unpublish of the saved snapshot to GitHub with non-forced ref updates and retry, and live verification using deployed commit/descendant, exact catalog, article marker or 404/410, stable version. UI shows GitHub save separately from verified live status. Published text may remain in Git history. Pending intent blocks draft edits/deletion; retry same action. A missing cover/invalid catalog may require operator repair; no automatic cancellation implemented.
- No real D1 provisioned or migrations applied; no archive content imported/committed; empty public catalog; publication gated by WRITINGS_PUBLISH_ENABLED=1 (not configured). No functional merge or deployment.
- Next: full automated checks and review, isolated D1 plus test branch end-to-end publish/unpublish including failure recovery, desktop/mobile RTL and routing/photography regressions. Configure real D1 binding and publication flag only after isolated tests and owner approval; obtain merge/deployment approval. Owner publishes first real text. Comments, likes, analytics, design refinements and product CMS deferred.

## Tests / blockers
- Head aed7c38 had no GitHub check runs or push/PR workflows when queried. Renderer/validation/parser V8 smoke test passed on 34d39f2. Four publication tests passed using fetched source on 0ca5b90 in V8 with imports/exports removed, mock GitHub/live responses and minimal URL/TextEncoder shims (initial unshimmed run lacked these globals). Not Node/Worker/D1 integration. No full npm tests/build/dry-run/browser preview run; local checkout blocked by GitHub DNS in previous attempt.
- Required: Node >=22, npm install --no-audit --no-fund, npm run validate, npm run build (tests), Wrangler dry run, previews and isolated live publication checks; no production mutation tests. Cloudflare account access/real D1 ID and test environment still unconfirmed.
- Both Cloudflare Workers Builds on previous documentation-only main commit 505b1f6 completed successfully (zayedart 156429616001; zayedart-admin 156429973772); live version not independently verified. Earlier production CI run 45010040319 on 8972bfb succeeded. This STATE update is docs-only and may trigger automatic CI/Cloudflare builds; no manual deployment or config change.
