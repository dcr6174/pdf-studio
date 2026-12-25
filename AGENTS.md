# PDF Studio implementation rules

## Content rules

- A new tool ships as a tool page, one guide, a catalogue entry and a search entry. Nothing else. Why: tool pages are what people search for; extra pages dilute them.
- No blog per tool. A blog is written only when it answers a question the guide cannot, and it must name the tool it serves. Why: two pages answering one question compete with each other.
- Never two pages for the same question. If a guide covers it, the blog is not written. Why: duplicates split the ranking and confuse the reader.
- No generated page families. A page that exists only because a script could make it is not made. Why: thin generated pages are what search engines demote, and they are what fills a sitemap with orphans.
- Every page must be linked from somewhere real, or it does not ship. Why: an unlinked page is invisible to readers and shows up as an orphan in the sitemap.

- Stack: React 19 + TypeScript, Next-compatible routing through Vite + vinext (`vite.public.config.ts`), deployed to Cloudflare Workers with optional D1 owner analytics. It is not a static export; do not add Next-only APIs vinext does not shim.
- `app/page.tsx` is the Studio monolith and is risky to edit. Prefer standalone components/routes; file intake goes through `lib/file-handoff.ts` + `components/handoff-injector.tsx` (putHandoff -> navigate -> drop into the first PDF input). Why: small monolith edits have repeatedly broken unrelated tools.
- The tool catalogue lives in `lib/tools.ts`; public routes in `lib/seo-tools.ts`; the "100+ tools" count is always `PDF_TOOL_COUNT`, never a hardcoded number. Image Studio and Lab collections are separate. Why: hardcoded counts drift from the registry and ship lies in marketing copy.
- Document processing is on-device (pdf-lib, PDF.js, PDFium WASM, vendored Tesseract cores in `public/vendor/ocr`). Never upload document bytes, filenames or text to the server; analytics events exclude them by schema. Why: the privacy promise is the product.
- Brand assets live in `public/brand/` under versioned names (`*-v10.png`, `*-v11.svg`). Never overwrite a published brand file in place: Cloudflare caches `/brand/*` for 7 days, so changed bytes need a new filename and updated references. The wordmark text inside `pdf-studio-lockup*v9.svg` is owner-approved; keep its paths byte-identical.
- Build regenerates `public/social/*`, `public/test-fixtures/*`, and `scripts/site-assets-state.json`. Do not commit that drift; commit only intentional source changes. `npm run build` runs `tsc --noEmit` plus `checks/` verifiers first - a green build is the bar before any PR.
- Deploys: merging to `main` triggers Cloudflare Workers Builds (auto build + deploy). Manual deploy needs the D1 id via `scripts/configure-public.mjs` and Cloudflare API credentials in env; never commit either. Always work on a branch + PR, never push to local `main` directly.
- PDF Studio is a website and installable web app. Preserve mobile browser file selection, downloads, touch navigation and offline behavior.
- The offline service worker (`public/sw.js`) registers only on the production host. Test offline behavior against the live site, not localhost.
- Generated download names keep `pdf-studio` branding, including ZIPs. My files (the shelf) is browser-local IndexedDB only: no uploads, no hosted links - keep the privacy wording accurate.

## Localization rules for all agents

Apply these rules before changing a tool, its guide, translated copy, routing or SEO. They govern new work even where older pages use different patterns.

1. **Use one implementation.** Render the same tool component in English, Hindi and Telugu. Pass translated strings into it. Share state, validation, defaults, engine options, processing, errors and downloads. Never fork a tool by locale. When fixing an existing split implementation, move the affected behavior into shared code and test every language.
2. **Translate into Hindi and Telugu only.** English (`en`) is the source. The only translation targets are Hindi (`hi`) and Telugu (`te`). Do not add Chinese or other language editions. Retiring existing URLs is a separate migration decision.
3. **Limit scope to tool pages and their usage guides.** Never translate general blog posts or bulk-translate the utilities catalogue. An existing guide under `/blog/` is not permission to expand blog coverage.
4. **Use traffic to choose tools.** Start with the top 15 by measured traffic. Record the source and date range before claiming a ranking. Expand only after existing translations pass the checks below, work in production and show demand.
5. **Make real-file parity a build requirement.** Run the same end-to-end test with the same fixture and options in English and every published locale. Exercise the controls and reopen downloads to compare content, page order and outcomes. For Reader, verify the same reading tasks. A missing or failing locale test blocks publication. A successful HTTP response alone proves nothing about processing.
6. **Publish reciprocal language links.** Each English and translated page must have a self-canonical URL and a complete, identical set of alternate links in its HTML head and XML sitemap. Include itself, every published counterpart and `x-default` pointing to English. Verify final URLs return 200 directly and declare the correct document language.
7. **Prevent orphan translations.** Require a working English original with visible links to each translation. Every switcher must link back and offer only published versions of that exact page. Derive routing, switchers, alternates and sitemap entries from the [route registry](lib/merge-guide/routes.ts). Never send readers to a missing page, a homepage or an English fallback under a translated URL.
8. **Require native review before release.** Have a fluent native reader check the rendered copy, controls, errors and instructions against the actual workflow on mobile and desktop. Record the review in the PR. Never publish raw machine translation or claim a human review that did not happen.

### Files to read before editing

- [Hindi stylebook](lib/merge-guide/hi-wordlist.md) · [Telugu stylebook](lib/merge-guide/te-wordlist.md) · [Shared glossary](locales/glossary.json). Follow each language’s spelling, everyday vocabulary and typography rules. Preserve JSON keys, placeholders, markup and engine identifiers.
- [English tool strings](locales/en/tools.json) · [Hindi tool strings](locales/hi/tools.json) · [Telugu tool strings](locales/te/tools.json). Shared labels live in each locale’s `common.json`. See the [guide review index](lib/merge-guide/REVIEW.md) for existing guide files.
- [Catalogue validation](scripts/guide-catalog.mjs) · [Editorial checks](scripts/guide-editorial.mjs) · [Rendered SEO checks](checks/verify-guide-editions.mjs). Run `npm run lint:i18n` and `npm run build:public`. Verify real-file coverage separately wherever the build does not yet exercise all languages.

### Regression cases to keep

- **Analytics consent** — GTM, GA and Clarity load only after Accept, and never after Decline. `checks/verify-analytics-consent-browser.py` fails if a tracker fires before the choice, if the prompt lacks Decline, or if it returns after a decline. Why: the privacy copy promises this and a broken gate is invisible in the UI.
- **Compress** — use [shared presets](lib/compression-presets.ts). Check every level and the default. A known compressible fixture must shrink when English shrinks it. Preserve a legitimate unchanged result when compression would increase size.
- **Merge** — give Add files and Merge distinct, visible labels. Load two PDFs, merge and verify the pages in the requested order.
- **OCR** — check selectable text, scans, mixed pages and blank pages against English. An already searchable PDF must return the original download with an accurate message. Verify searchability after recognition.
- Extend the [tool checks](checks/verify-localized-tools.mjs), [OCR parity checks](checks/verify-ocr-parity.mjs) and [browser tests](checks/verify-localized-tools.py) when fixing drift. Record fixtures, languages and actual results in the PR.
