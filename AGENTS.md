# AGENTS.md — ZayedArt

These are permanent repository operating instructions for all agents. Project status belongs only in `STATE.md` on `main`; do not duplicate it here.

## Mandatory workflow
1. Before every task, read the canonical `STATE.md` directly from remote `main`, regardless of the working branch. Also read the current `AGENTS.md` from main; do not rely on a stale local branch copy. With Git: `git fetch origin main`, then `git show origin/main:STATE.md` and `git show origin/main:AGENTS.md`; a GitHub API read with ref=main is equivalent. If access fails, report the blocker and do not guess.
2. At the start, tell the owner in two lines: last confirmed stopping point and next step. Wait for explicit approval before any functional code edit. An explicit implementation request is approval for its stated scope only.
3. Review, analysis and diagnosis requests are read-only; propose changes without modifying functional code, configuration or branches.
4. At task completion, update canonical `STATE.md` on main with actual verified work, date, current branches/commits, stopping point, next action, decisions/open questions, blockers and test/deployment evidence. Remove obsolete completed tasks. Clearly distinguish verified facts from plans and unverified reports.
5. Never claim a test, fix, deployment or data migration succeeded without actual verification. Record exact commands/results or CI/deployment evidence and disclose what was not run.
6. Never create independent per-branch STATE.md files. A stale inherited copy is not authoritative.
7. When merging or synchronizing, preserve the latest canonical main STATE.md and AGENTS.md; never replace them with stale development copies. Re-read main before updating; avoid overwriting concurrent documentation changes. Do not force-push.
8. Make functional changes on the owner-approved development branch recorded in STATE.md. Do not merge functional changes to main or deploy them without explicit owner approval. Do not switch the active branch or delete branches without approval.
9. Canonical STATE.md and owner-approved documentation may be updated directly on main without merging functional code. Inspect automatic build/deployment behavior first, disclose possible triggers, keep the commit documentation-only, and check its resulting status. Do not change deployment settings or manually trigger deployment without approval.
10. After each change, report changed files, actual work, remaining items and verification status. Keep the owner's approval gate separate from documentation maintenance.

## Technical rules (existing project conventions)
- Static bilingual EN/AR HTML, CSS and JavaScript; preserve shared tokens in `css/main.css`, existing language behavior and responsive layout. Scope new component CSS. Node.js >=22; use existing package scripts, not a new stack.
- Run `npm install --no-audit --no-fund`, `npm run validate`, `npm run build` (includes `npm test`). Preview `dist` over HTTP; use Wrangler for Cloudflare routing checks. Existing CI uploads a site-preview artifact and dry-runs the admin Worker. Do not commit generated dist or thumbnails.
- Photography: follow [admin/README.md](admin/README.md) and existing validators. Keep original WebP assets intact; build creates 640px thumbnails. Mutations must atomically update the image files and data/photography.json; preserve path limits and validation, bilingual category names and reserved IDs. Never test mutations against main; use isolated disposable branch/config and owner-approved test environment.
- Dashboard is a separate Cloudflare Worker (`zayedart-admin`); public site is `zayedart`. Preserve Access JWT validation, fail-closed auth and disabled public preview URLs; never commit or disclose tokens/secrets. Local bypass only with existing localhost/development safeguards. Follow admin/README.md for configuration, deploy commands and recovery. Public build uses `npm run build`, output `dist`. Keep production branch main and preview builds disabled as documented; do not assume the dashboard settings are verified.
- Distinguish GitHub save from publication; confirm live `/_site/version.json` commit or descendant when verifying public publication. A successful build check alone is not runtime verification.
- Products (when working on the approved products branch): follow `data/products.README.md`, keep static reusable bilingual templates and real assets/links, preserve existing ZaSnake landing page. Draft generated pages stay noindex and excluded from sitemap until required content is approved. Run product regression tests and desktop/mobile language review before requesting merge.

For a new agent or conversation, start at main STATE.md rather than reconstructing state from old chats.
