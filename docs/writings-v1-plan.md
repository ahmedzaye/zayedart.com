# Writings V1 — owner-approved 2026-12-21
Goal: Ahmed can publish his first original text from the existing protected dashboard on mobile, without VS Code.

## Scope and acceptance
1. Branch feature/writings from stable main; leave the products PR and photography behavior intact.
2. Private D1 draft storage, validated schema and authenticated same-origin API. Fields: ID, title, slug, content, excerpt, category, tags, language, optional cover, dates, status. Preserve original text. No private text in this public repository or public build.
3. Existing dashboard adds Writings navigation, list/filter, categories, editor, draft save/edit/delete, safe formatting and preview, Arabic RTL and English, mobile. Import WRITING_CORPUS.md as private drafts through authenticated UI; no automatic publication, no invented dates or text.
4. Public /writings and /writings/{slug} use shared css/main.css and accessible, responsive reading layout. No menu/header/footer links or sitemap entries; noindex until owner approves discovery.
5. Publish/unpublish only explicit approved snapshots to data/writings.json using non-forced GitHub writes; preserve photography and concurrent commits. Keep saved, pending and verified live states distinct; verify deployed version AND relevant content. Public Git history may retain previously published text. Preserve recoverability and handle retries/partial failures.
6. Run automated tests, validate, build, Wrangler dry run, isolated D1 and publish/unpublish smoke checks, desktop/mobile RTL/EN previews and photography regression. Never test mutations on production.
7. Owner provisions D1 and grants binding/deployment access if needed; actual database ID must not be invented. Obtain merge approval after successful review. Confirm both Workers and public version/content before declaring deployed.
8. Ahmed opens dashcontrol.zayedart.com, creates and previews a real writing, clicks Publish, and confirms its public page himself (UAT).

Deferred: comments, likes, reading analytics, animation/design refinements, product CMS. Follow canonical main STATE.md for actual progress; this file is the approved plan, not a status log.
