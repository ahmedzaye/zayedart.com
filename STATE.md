# ZayedArt — Project State

Last updated: 2026-12-11 (Asia/Dubai)

This file on `main` is the sole authoritative project-state record. See [AGENTS.md](AGENTS.md) for permanent operating rules.

## Branches and confirmed commits
- Stable / production source: `main`. Last functional-code commit: `8972bfbf713a63d9f634a5b8f9ad0f815e33ed1f` (2026-11-22; photography dashboard and validated thumbnail publication).
- Latest production content commit before this documentation update: `87f95d9c15a808c6a16f5f1689c477377d547256` (2026-12-08; one photo plus gallery JSON).
- Active development: `feature/zayedart-products` (inferred from the sole open, draft [PR #6](https://github.com/ahmedzaye/zayedart.com/pull/6)). Last confirmed development code commit: `4eb694c93b9991c00df964b9fb53c4ba289494ec` (2026-12-04; product generation integration tests and catalog navigation). At baseline it was 2 commits ahead and 25 behind main; documentation commits add to the behind count.
- `feature/photography-dashboard` and `feature/photography-dashboard-release`: no unique commits relative to main; already integrated. Retain branches unless owner approves cleanup.

## Delivered / current stopping point
- Main contains the bilingual static site, portfolio, JSON-driven photography gallery, protected dashboard Worker, build-generated thumbnails, and ZaSnake pages (including privacy and terms). Subsequent dashboard commits update gallery content.
- Products branch contains bilingual catalog and reusable generated landing pages, scoped CSS, catalog data/schema and tests, navigation and build integration. ZaSnake retains its existing page; ZaQMAS, ZaWallet and ZaMister remain draft content placeholders, not approved releases.
- Stopped at draft PR #6, awaiting synchronization with current main, full build/validation and desktop/mobile bilingual preview. Gooey Menu is a separate preview discussion, not an approved repository change.

## Next step / decisions
- After owner approval, synchronize the products branch with current main without losing gallery changes or the canonical state; run the checks below and review the generated catalog and landing pages before requesting merge approval.
- Keep current site architecture, shared design tokens and bilingual EN/AR support. Keep reusable static product templates; supply verified product copy/assets/download URLs before publication. No invented product details. Draft products remain noindex and excluded from sitemap.
- Open: owner approval of product preview/content and eventual merge; whether to adopt the Gooey Menu remains undecided.

## Tests, deployment and blockers
- GitHub Actions [run 45010040319](https://github.com/ahmedzaye/zayedart.com/actions/runs/45010040319) succeeded on `8972bfb` (validation, build/tests and dashboard dry-run as defined in workflow).
- Cloudflare GitHub check runs for `87f95d9` report success for both Workers Builds: `zayedart` and `zayedart-admin`. Live version/production runtime not independently verified in this review; actual Cloudflare branch/trigger settings not directly accessible.
- Products head has no reported GitHub check runs/statuses. PR body reports rendering smoke checks but full npm build and browser review remain outstanding; not independently verified here.
- Required checks: Node.js >=22, `npm install --no-audit --no-fund`, `npm run validate`, `npm run build` (includes tests), dashboard Wrangler dry-run as applicable. Use generated `dist` for desktop/mobile and language review.
- Docs-only main updates may trigger both Cloudflare builds and CI; no deployment setting changes or manual deploy. New documentation commit's checks are not yet verified at time of writing. No other confirmed blocker.
