# ZayedArt Homepage Experience — approved roadmap
Approved by Ahmed, 2026-12-29. Canonical project status: root STATE.md on main. This document is the scope baseline, not a second STATE file. Use task IDs in commits and PRs; record execution evidence in STATE.md and PRs. Change scope only with owner approval.

## Non-negotiable rules
- No company headquarters, location, geographic positioning, or geographic target market in either language or metadata. Any visitor may be a potential client. Geographic descriptions of photographs/certificates are not company positioning.
- Competitive pricing and professional quality without geographic references or invented prices, project totals, client counts, or performance figures.
- Published product catalog is the only company project showcase. Do not add Selected Work, client logos, or personal experience as company projects.
- Product status must match approved catalog; no invented sales/download availability; retain AI artwork disclosures, draft noindex rules and existing routes.
- Remove Portfolio and Photography from desktop/mobile header; preserve pages. Footer links may remain secondary. No changes to photography, personal portfolio, product implementations, admin, writings, infrastructure or unrelated features unless separately approved. Remove explicit location positioning in personal portfolio only if separately scoped; flag existing references for owner review.
- Preserve visual identity, existing static stack, bilingual RTL/LTR, accessibility and responsive design. No new dependencies without approval.
- No merge or production publication without owner review and explicit approval for each phase.

## Scope and acceptance checklist
Each phase: implement on approved development branch, inspect diff, validate/build/test, EN/AR desktop/mobile preview, owner acceptance, merge with explicit authorization, verify live version. Checklist completion means verified, not merely authored. Record blockers instead of inventing evidence.

### P01 — Content and positioning (P0)
- [ ] P01.1 Remove company/market geography and unsupported counts from homepage copy and metadata; audit shared translations without changing unrelated historical material.
- [ ] P01.2 Preserve hero wordmark and add concise bilingual value proposition, competitive pricing without geography, project and product CTAs.
- [ ] P01.3 Remove company-wide development/launch-soon status; distinguish services and products; revise About and metadata.
- [ ] P01.4 Verify no new claims, language parity, and current contact channels; do not invent or alter phone number without approval.
Reason: clarity and credibility before decoration.

### P02 — Navigation and structure (P1)
- [ ] P02.1 Desktop/mobile header: Home, Services, Products, About, persistent language switch and Start a Project CTA. No portfolio/photography header links; no misleading Our Work link.
- [ ] P02.2 Section order: Hero, Services, Our Products, Why ZayedArt, How We Work, About, Contact, Footer. Integrate sections incrementally; no empty/broken anchors.
- [ ] P02.3 Test menu, keyboard, focus, responsive RTL/LTR and anchor navigation.
Reason: direct visitor journey and discoverability.

### P03 — Services and products (P1)
- [ ] P03.1 Rewrite service copy around customer outcomes; retain only supported capabilities and secondary technical details.
- [ ] P03.2 Homepage product showcase from existing catalog data, proposed featured ZaQuarry, ZaWallet, ZaMister, Rais El-Hay; link to full catalog. Preserve approved artwork, localized titles and truthful statuses; use Explore/Learn More where not available.
- [ ] P03.3 Verify catalog links, status, images, draft/index rules, no fabricated availability. No separate Selected Work section.
Reason: real products demonstrate capability.

### P04 — Trust and working process (P1)
- [ ] P04.1 Why ZayedArt: value, integrated expertise, tailored solutions, clear communication, without unsupported claims.
- [ ] P04.2 How We Work: discovery, planning/design, development, review/testing, delivery; no invented guarantees.
Reason: explain value and reduce uncertainty.

### P05 — Contact and footer (P1)
- [ ] P05.1 Clear project inquiry CTA, existing verified contact channels; no dummy form or new backend unless approved.
- [ ] P05.2 Footer links to services, products, about, contact and secondary photography/portfolio pages; no location or invented social links.
Reason: reduce conversion friction.

### P06 — Visual and motion (P2)
- [ ] P06.1 Select only purposeful patterns from private HQ Creative Playground, Header, Layout, Hero, Typography, Scroll labs; retain existing identity.
- [ ] P06.2 Nonblocking intro, restrained hero motion, product micro-interactions, varied section compositions and viewport-timed reveal.
- [ ] P06.3 Progressive enhancement, reduced motion, no-JS readable content, fix anchor mismatch, defer noncritical assets.
Reason: distinctive experience without sacrificing usability.

### P07 — Final audit and analytics (P2)
- [ ] P07.1 Full EN/AR copy, RTL/LTR, desktop/tablet/mobile, keyboard, reduced-motion, no-JS, links and SEO/OG audit.
- [ ] P07.2 Run existing validate/build/runtime/browser tests; record exact evidence; review performance and regressions.
- [ ] P07.3 Propose privacy-conscious analytics and events for products, services, language and inquiries; provider selection and deployment require approval.
- [ ] P07.4 Owner final approval and live version verification.
Reason: measurable, reliable release.

## Out of scope / change control
No new product development, CMS, backend, unrelated redesign, new libraries, fabricated content, or automatic merge/deployment. Report issues outside scope in STATE/PR and defer. Do not treat approval of roadmap as approval of a production release.
