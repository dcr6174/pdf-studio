# Publishing a multilingual guide

The ten guides share the article renderer, language selector, table of contents, diagrams, theme controls, metadata and checks. The original Merge PDF tutorial keeps its page-order exercise. New guides use the worked example and question format.

## Publication scope

Maintain all 50 editions of the ten existing guides. The two Chinese editions are limited to the ten IDs in `chineseGuides`. Do not add general blog posts. Future guides for the selected tools use English, Hindi and Telugu. Use `guideLocales(id)` and `toolLocales` for switchers, routes, social cards, metadata and the XML sitemap. Every language group must link to itself and its siblings, with English as the x-default. Never serve an English fallback at a translated URL.

The 15 tools are the ten guide destinations plus Reader, OCR, Rotate, Protect and Unlock. Hindi and Telugu have task-focused workspaces with three instructions, local file processing, previews where relevant and translated results. The English link provides advanced controls such as the full Reader library and annotation tools. The detailed tutorials quote the English controls and provide a direct link to that interface. Switch before choosing files. Files and passwords do not transfer between URLs.

## Add a guide

1. Use the canonical slug of an English article in the blog directory. Register it once in `routes.ts` with its existing tool slug and ISO revision date. Keep the English path stable. Leave unready articles out of this registry.
2. Add the sample paths, expected sequence and two related guide IDs in `publish.ts`. Use fictional examples and verify the sample against the current tool. The original publication date comes from the English article.
3. Start with the terms in `locales/glossary.json` and reuse `locales/<language>/common.json` for the shared interface. Add `blogs/<id>.json` to the registered language directories using split.json as a template. Keep the zero-based answer index in `publish.ts`. Verify the answer in all editions. Put the English control labels needed for the task in `controls` in `scripts/guide-catalog.mjs`. Code, routes, dates, sample files and link targets stay outside the translation files.
4. Preview locally with `npm run dev`. With Python Playwright, Chromium and fonts for all scripts installed, run `python scripts/render-guide-cards.py http://127.0.0.1:5173 your-slug` using the local port shown by Vite. Review all registered cards and include them with the article. Choose a fresh version in `meta.ts` when replacing an existing card. Use `--out` to preview in a separate directory.
5. Run `npm run lint` and `npm run build:public`. The rendered SEO check automatically exercises every registered edition, including language alternates, schema, social images, selected tool, practice assets, sections, sitemap entries and missing translations. Keep generated sitemap and fixture churn out of the commit.

## Copy review

[Review every edition and all five stylebooks](REVIEW.md). The catalogue uses exact language tags for directory names and HTML. For example, /zh-cn/blog/ reads from locales/zh-CN/blogs/ and /zh-tw/blog/ reads from locales/zh-TW/blogs/. Keep both path prefixes lowercase. The build checks the alternate tags and the destination responses for each article.

1. Work through the sample in English and record the button names, sample markers, limitations and expected output. Keep quoted controls exactly as they appear in the tool.
2. Write from the reader’s point of view. Open with a specific problem. For Telugu, follow [the word list](te-wordlist.md) and check spelling, ఒత్తులు, గుణింతాలు, verb endings and respectful instructions in a separate pass. For Hindi, prefer a short instruction such as “फ़ाइल सेव करें”. In Simplified Chinese use 文件 and 保存. For Traditional Chinese use 檔案 and 儲存. Check each edition independently for meaning and flow.
3. Run `npm run lint:i18n` on Node 22.18+ to check the data and run negative tests. The public build also checks all files for missing, extra or duplicate keys, changed placeholders, markup, suspicious Unicode and missing controls. These checks cannot judge idiom or guarantee spelling.
4. Inspect the rendered pages on small screens and at desktop widths. Both Chinese editions use local Noto Sans CJK subsets with system fallbacks. When adding glyphs, regenerate the appropriate SC or TC WOFF2 from Noto Sans CJK Regular with fontTools, including that language’s blog, interface, glossary and date characters. Bump its asset version in the guide CSS. Hindi uses local Noto Sans Devanagari and Telugu uses the existing local Noto Serif Telugu.

## Browser checks

Run the built Worker locally with `npx wrangler dev --local --config dist/server/wrangler.json`. From a second shell use the Worker's local origin in the following commands.

```sh
python checks/verify-merge-guide.py http://127.0.0.1:8787
python checks/verify-localized-guides.py http://127.0.0.1:8787
python checks/verify-localized-tools.py http://127.0.0.1:8787
```

The browser tests require Playwright, Chromium and PyMuPDF. Set `CHROMIUM_PATH` for a custom Chromium executable and `GUIDE_AXE` to the local axe.min.js file to include accessibility checks. All three suites block external requests on loopback. The guide suite discovers guides in the built sitemap and checks every question, layout, theme, FAQ and section switch. The tool suite opens the actual saved files and checks content, page order, passwords, image placement and OCR. Before publication, run the worked example, open the real download and compare its contents with the article. After release, check the production HTML and sitemap for every new edition.
