# Excedio website V1

Local, responsive brand website. Open index.html directly, or serve this directory with any static web server. No build step, third-party scripts, API key or backend is required.

Includes brand homepage, four provisional category entry points, brand introduction, dealer search with dependent state/city filters and pagination, phone links, Google Maps search links for fuller addresses, support FAQs and mobile navigation.

Data: 122 listed stores (17 removed on owner request, 2026-12-28), excluding the unnamed account and consolidating the three old-account pairs. The original five reports remain authoritative; the later consolidated workbook omitted some contact data. Only name, address, state, city, postcode and primary phone candidate are exposed. Private account codes, salesperson data and credit terms are excluded. WhatsApp buttons follow the owner-approved mobile-prefix rule (01 numbers), including secondary mobile numbers. Active WhatsApp accounts have not been independently checked. Precise coordinates and current authorised status remain unverified.

Product categories and conceptual CSS illustrations are V1 design content based on the prior brief, not a confirmed product catalogue. Supply current models, specifications and product photos before public release. The actual supplied Excedio PDF logo is used. No office address or brand phone is displayed.

For updates edit dealers.js. Store phone as +60 digits. Store mobile numbers in mobiles. 01 numbers open WhatsApp with a prefilled enquiry; primary landlines open the phone dialler. Product category selection carries into the enquiry. Filters persist in the URL; more complete addresses sort first. Missing cities/states are blank. Maps links perform a search, not verified navigation. Latitude/longitude slots are reserved; nearby ranking and embedded map are not enabled until positions are verified.

Published as a client preview at https://excedio-preview.jazkng2012.chatgpt.site. noindex is intentional for this draft. Before release confirm public dealer list, phone types, brand/product copy, asset rights and intended hosting/domain, then change indexing settings. No form sends messages or stores visitors' location.

Category images updated using built-in image_gen: unbranded photorealistic multimedia dashboard, surround-view parking display, windshield dashcam and component audio set. AI illustrations, not verified Excedio product photos. The original prompt file was outside the imported source and is not included here.

## Repository and source

Imported from ChatGPT Sites on 2026-11-23 (Asia/Kuala_Lumpur), replacing the retired Eagerise application at the owner's request. The repository name remains `jazkng/eagerise-dealer-app`; its current application is Excedio.

Source Site: `appgprj_6aa2cea3ac748191a76481dc36d13648`, published version 1. Imported source commit: `cca11c7a2cb2cacbd6aa5f8b722948252442c73f`.

The website HTML, CSS, JavaScript, dealer data and five images are imported without changes. The former React/Vite application and its obsolete dependencies have been removed. Existing Git history is retained; no legacy backup branch is created.

## Development

No dependencies or API keys are required. Use Node.js 22 or newer:

```sh
npm run lint
npm run build
python3 -m http.server 8000 --directory dist
```

Edit root source files; the build copies them into `dist/`. Commit source and generated output together. See [deployment guide](DEPLOYMENT_GUIDE.md), [module map](docs/MODULE_MAP.md) and [project memory](PROJECT_MEMORY.md).

ChatGPT Sites and GitHub keep separate source repositories. This import does not set up automatic synchronization. Existing public-preview indexing settings and business behavior are preserved.

### Shopping interface checks

After building, run `python3 tests/shopping.py` with Python Playwright and Chromium installed. The optional test serves dist on a temporary loopback port and inspects WhatsApp URLs without sending messages. It checks comparison, RAM/storage restrictions, size choices, language persistence, dealer navigation and enquiry drafts. Maintain translations in assets/languages.js alongside the English interface copy. Product posters and registered business details keep their original language.

### Product links and recommendations

Serve the built dist directory to test individual product URLs. Each static page opens the shared configurator, including the original supplier posters. The new fitting scene is an AI illustration. Selecting an upgrade priority suggests catalogue products. The 12.3-inch designs are shown only for the makes listed in the supplier specifications. These suggestions do not establish compatibility for a particular year or trim. Dealers confirm fit, installed price and warranty terms.

### Vehicle suggestions and motion

Edit assets/vehicles.js to update both the touch chooser and input suggestions. Keep common options first and allow free text for other makes and trims. These entries help prepare an enquiry. Dealers must confirm fitment. Language changes use the View Transitions API where available, with a short fade as fallback. The new effects respect the device's reduced motion setting.

### Multilingual type

Manrope covers Latin lettering and numbers. The Chinese UI uses a local variable subset of [Noto Sans SC](https://github.com/google/fonts/tree/main/ofl/notosanssc) under the SIL Open Font License in assets/fonts/noto-sans-sc-license.txt. The subset contains the Han text and Chinese punctuation from assets/languages.js. Other input falls back to the device fonts. When adding Chinese characters, regenerate the subset with FontTools and Brotli using the upstream NotoSansSC[wght].ttf, then rebuild dist.

```sh
python3 -c 'from pathlib import Path; import re; print("".join(sorted(set(re.findall(r"[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]", Path("assets/languages.js").read_text())))), end="")' > /tmp/excedio-glyphs.txt
pyftsubset 'NotoSansSC[wght].ttf' --text-file=/tmp/excedio-glyphs.txt --flavor=woff2 --output-file=assets/fonts/noto-sans-sc-ui.woff2 --no-hinting --name-IDs=0,1,2,3,4,5,6,13,14
npm run build
```
