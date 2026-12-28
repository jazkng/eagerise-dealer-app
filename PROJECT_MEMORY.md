# Project memory

This file is shared by Codex, Claude Code and Antigravity through Git. Read it before continuing work; update important verified results before handing off. Keep entries concise and project-specific. Central rule synchronization creates this file only when absent and never replaces existing content.

## Entry format

Use stable project-scoped IDs. Date format: YYYY-MM-DD; include timezone for precise times. Source should identify a user decision, repository file, PR, commit, build or other inspectable evidence. No secrets or unnecessary personal/customer details.

Statuses: proposed, user-confirmed, verified, pending, completed, superseded. A user-confirmed intention is not proof of installation, a signed agreement, deployment or acceptance.

| ID | Date | Category | Status | Fact / decision | Source | Next action |
|---|---|---|---|---|---|---|
| MAINT-20261118-001 | 2026-11-18 | Repository hygiene | superseded | Add missing .gitignore and PR lint/build workflow; remove unused selectedOrder state and use an ESM-compatible Vite alias. Add docs/MODULE_MAP.md. Preserve static sample business data and UI behavior. | GitHub maintenance request; .gitignore. | Superseded by EXCEDIO-IMPORT-20261123-001: the owner retired the former application. |

## Current work

Record the active goal, verified progress, blockers and next step when known. No project facts have been seeded by the central template.

## Superseded decisions

Retain the old ID, the replacement ID and the reason/date when a material decision changes. Reconcile conflicts explicitly; preserve unrelated entries when merging concurrent updates.

## Excedio replacement

| ID | Date | Category | Status | Fact / decision | Source | Next action |
|---|---|---|---|---|---|---|
| EXCEDIO-IMPORT-20261123-001 | 2026-11-23 | Source migration | user-confirmed | Replace the retired Eagerise application with the Excedio ChatGPT Site source; no legacy backup branch is wanted. Preserve existing Git history. | Owner instruction in ChatGPT on 2026-11-23. | Merge the import PR after checks pass. |
| EXCEDIO-IMPORT-20261123-002 | 2026-11-23 | Provenance | verified | Imported Site appgprj_6aa2cea3ac748191a76481dc36d13648 version 1, source commit cca11c7a2cb2cacbd6aa5f8b722948252442c73f. Root website files, dealer data and images match that source. | Sites version metadata and source checkout. | Keep GitHub and Sites changes explicit; no automatic synchronization is configured. |
| EXCEDIO-IMPORT-20261123-003 | 2026-11-23 | Deployment and acceptance | pending | This migration preserves the client preview, noindex setting, conceptual imagery and existing dealer-data limitations. Vercel deployment and physical-device acceptance are separate from source import. | Source README and hosting manifest. | Inspect CI/Vercel results; do not claim browser/device acceptance from syntax checks. |

| EXCEDIO-IMPORT-20261123-004 | 2026-11-23 | Validation | verified | npm run lint and npm run build passed. All nine root runtime files/images match the imported source byte-for-byte; local asset links and referenced element IDs resolve; no obvious secret patterns were found in the replacement tree. | Local import validation. | Await GitHub CI and deployment results; physical-device behavior remains unverified. |
| EXCEDIO-LINEUP-20261123-001 | 2026-11-23 | Product catalog | pending | Added supplier lineup (APEX 7870, ELITE 7865, VISION T9, CORE T100, WIDE T133, 3D 360° and 6-way 360° cameras) with posters and specs from the supplier Drive folder; model choice carries into the dealer WhatsApp enquiry. ELITE TS10 omitted (no photo/copy). Prices and warranty not supplied. | Supplier Drive folder 1US2SS6wbc352OeXsf_vqDtsIuVHYwM9Y; products.js | Get TS10 assets; owner to confirm product copy before indexing. |
| EXCEDIO-LINEUP-20261123-002 | 2026-11-23 | Product catalog | user-confirmed | 01 / Explore merged with the model lineup: categories became filter chips; Driving Safety and Car Audio show a coming-soon card with a dealer enquiry; the four AI category images were removed. | Jake choice 2026-11-23 | Add models when the supplier provides dashcam/audio products. |
| EXCEDIO-HERO-20261123-001 | 2026-11-23 | Homepage | user-confirmed | Client asked to replace the concept hero illustration; Jake chose a carousel of APEX 7870 13", ELITE 7865 12.3" and 360° camera crops from supplier posters (5s auto-advance, dots, pauses on hover/focus/hidden tab, static for reduced motion). | Jake choice 2026-11-23 | Replace with real installation photos if the client supplies them. |

## Excedio showroom redesign
- Manual carousel with AI-generated APEX installation illustration. Product specifications and supplier posters unchanged. Vercel Web Analytics tracks page loads and Dealer Click events. Production analytics activation and custom event support require verification.

## Dealer enquiry and location
Ask about my car opens a dialog. Only applied vehicle details go into the website-attributed WhatsApp draft. With browser permission, rank matching dealers by straight-line distance on device before pagination. Manual filters stay in place. Only distances are kept in page memory, never customer coordinates. Hide distances restores the default order. No geocoding service.

- DEALERS-20261224-001 (2026-12-24): the 25 km town filter is superseded. No verified store pins in dealers.js yet. Of 139 entries, 66 use a postcode estimate, 53 use an existing town centre, and 20 have no usable area and sort last. For precise distances, add verified numeric lat/lng pairs on the individual records. Never use estimates for navigation.
- DEALERS-20261228-001 (2026-12-28, user-confirmed): the owner asked to remove 17 dealers. 122 remain, 104 with 113 WhatsApp links; 107 have a distance position and 15 do not. LY Layang Accessories Audio & Aircond (M), Seremban, was kept. www.excedio.com.my served the same 139 records as dealers.js before this change.
- app.js postcodeCentres uses a filtered subset of [GeoNames Malaysian postcode data](https://github.com/symerio/postal-codes-data/blob/3a94317a6192e7e576c078538dfe665048d42edf/data/geonames/MY.txt) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain attribution. Excluded suspect points such as 47100 listed as Sungai Buloh instead of Puchong. Test with python tests/shopping.py after building.

## Mobile dealer directory
Removed the requested Puchong listing. 171 stores remain, including 145 with 157 WhatsApp links. Each number has a separate button. Filter reset is beside the result count. Search submit and pagination return to results.

## Compact contacts
Removed 32 exact matches. 139 dealers remain, 119 with 129 WhatsApp links. Dual contacts share a row.

## Brand ranges
Added two brochure-based range entries alongside seven models. Both use AI illustrations. WhatsApp preserves the Clif Designs brand and Excedio website attribution.

## Product size guide
Six entries expose documented screen choices. Optional selections carry through the vehicle form and WhatsApp. Screen sizes do not imply vehicle fit.

## Screen filter
Product size filters use the same sizes as the detail dialog. Selected sizes carry into enquiries. Selecting an incompatible category clears the size and vice versa.

## Dealer maps
Google Maps searches the street address with postcode, city and state, without the registered business name. A street address can resolve to a building rather than a business listing.

## Product comparison, configuration and languages
Compare two catalogue entries, change either column, and configure one to enquire. RAM/storage pairs for five players are grouped by supported screen sizes in products.js. No vehicle matching. Language preference (en, zh, ms) stays in local storage. The model, optional size and memory selection travel together through the existing interest query parameter and into localised WhatsApp drafts. Vehicle details remain on the page. Mobile quick navigation preserves the current dealer area.

## Mobile header
At widths up to 850px the bottom dock replaces Menu. Language stays in the header and Our Brand remains in the footer. Tablet Menu remains available at 851–1050px.

## Mobile catalogue
- CATALOGUE-20261224-001 (2026-12-24, mobile UI, implemented): compact category icons and size controls each occupy one row up to 850px. The dock provides comparison. Keep the original full category names for enquiries. The globe and current language sit under a native select with a 44px touch height. Source: index.html, style.css, app.js and tests/shopping.py. Next check on a physical phone when available.

## Desktop catalogue and dealer directory
- CATALOGUE-20261224-002 (2026-12-24, responsive layout, implemented): all widths share the five category icons and short localized labels. Desktop shows sizes beside categories and Compare next to Products. Dealer results use divided rows with full addresses and direct icon/number links. Desktop puts available distance estimates in a separate column. Source: index.html, app.js, style.css, tests/shopping.py. Next check on a physical phone when available.

## Shared language selector
- HEADER-20261224-001 (2026-12-24, navigation, implemented): desktop, tablet and phone use the same globe, current language and native select. Keep the 44px target and keyboard focus ring. Source: style.css and tests/shopping.py. Check with a physical device when available.

## Responsive visual refresh
- DESIGN-20261225-001 (2026-12-25 MYT, catalogue and brand, pending merge): keep supplier posters in product details. The nine catalogue and comparison thumbnails and three cockpit scenes are illustrations, not installation evidence. The About switcher links to Audio, Screens and 360° and clears any previous size filter. The local Manrope Latin font includes its OFL. Source: index.html, assets, app.js, style.css. Next replace the labeled concept images and captions with owner-supplied installation photography when available.
- DESIGN-20261225-002 (2026-12-25 MYT, browser verification, verified): lint, static build, Chromium shopping flow at 320/390/1440 in all three languages, synthetic swipes, scene navigation, FAQ toggles, original poster handoff, dealer distance fallback and order passed. Source: tests/shopping.py and local checks. Next verify production deployment separately and check real devices when available.

## Shopping and dealer experience
- SHOP-20261228-001 (2026-12-28 MYT, shopping, verified locally). Visitors can compare differences, open 9 product links, select a need, preview a WhatsApp enquiry and look up dealer addresses. Location is opt-in. The new fitting illustration is generated and labelled. The supplier's 12.3″ design list is make-level only. Source: products.js, app.js, scripts/build.mjs and tests/shopping.py. Lint, build and Chromium 320/390/1440 multilingual regression passed. Next check production, real devices and verified installation details separately.
- TYPE-20261228-001 (2026-12-28 MYT, typography, verified locally). Use a local Noto Sans SC variable subset for the Chinese UI and Manrope for Latin names and numerals. Keep Chinese headline upright. Switching languages preserves hero height and reading position. Source: style.css, app.js and tests/shopping.py. Verified multilingual Chromium flows at 320/390/1440. Regenerate the subset for new Chinese copy per README. Check physical devices separately.
- ENQUIRY-20261228-001 (2026-12-28 MYT, shopping, verified locally). Keep car details, editable summary, message preview and opt-in dealer lookup together in the same dialog. Do not jump to the full directory on submit. Preserve the chosen priority in the WhatsApp draft even without a specific product. Source: app.js and tests/shopping.py. Lint, build, Chromium multilingual flows and touch simulation passed. Next verify production and physical devices separately.
- CARS-20261228-001 (2026-12-28 MYT, vehicle entry and motion, verified locally). Share one suggestion list between manual autocomplete and the touch chooser. It contains 57 makes and 578 model or variant entries for enquiries only. Language changes preserve reading position and support rapid switches, reduced motion and browsers without View Transitions. Source: assets/vehicles.js, app.js, style.css and tests/shopping.py. Lint, build, Chromium 320/390/1440 and simulated touch passed. Next verify production and physical devices separately.
- SEO-20261229-001 (2026-12-29 MYT, public indexing, user-confirmed). The owner confirmed the 9 public catalogue entries and 122 dealer records were checked and approved for indexing. This supersedes the draft indexing hold in EXCEDIO-IMPORT-20261123-003 for www.excedio.com.my. Source: owner confirmation. Search Console is deferred by request.
- SEO-20261229-002 (2026-12-29 MYT, search, verified locally). Build 30 self-canonical HTML pages under /, /zh/ and /ms/, reciprocal language links, public schema, robots.txt and sitemap.xml. Only individual products use Product. Source: scripts/build.mjs, tests/seo.py and tests/shopping.py. Static checks, lint, build and Chromium multilingual shopping passed. Next check production responses. Index coverage is a separate Google-side result.
- LANG-20261229-001 (2026-12-29 MYT, localization, verified locally). Public /zh/ served Chinese labels, but replacing text with translation wrappers reproduced stale navigation and buttons on locale changes. Mark all built pages to opt out of automatic translation and restore affected labels on switches. Source: index.html, app.js, tests/seo.py and tests/shopping.py. Chromium simulation passed. Next verify production files. The user's browser and third-party extension behavior are not directly verified.
