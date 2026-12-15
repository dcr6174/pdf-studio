# Publishing a multilingual guide

The ten guides share the article renderer, language selector, table of contents, diagrams, theme controls, metadata and checks. The original Merge PDF tutorial keeps its page-order exercise. New guides use the worked example and question format.

## Add a guide

1. Use the canonical slug of an English article in the blog directory. Register it once in `routes.ts` with its existing tool slug and ISO revision date. Keep the English path stable. Leave unready articles out of this registry.
2. Add the sample paths, expected sequence and two related guide IDs in `publish.ts`. Use fictional examples and verify the sample against the current tool. The original publication date comes from the English article.
3. Add the same ID in each of the five books under `lessons/`. TypeScript checks their keys and required fields. The answer index starts at zero. Write instructions against current button labels, proofread local vocabulary and check that all five editions give the same answer. Keep these data modules free of runtime imports so the sitemap builder can read them.
4. Preview locally with `npm run dev`. With Python Playwright, Chromium and fonts for all scripts installed, run `python scripts/render-guide-cards.py http://127.0.0.1:5173 your-slug` using the local port shown by Vite. Review all five cards and include them with the article. Choose a fresh version in `meta.ts` when replacing an existing card. Use `--out` to preview in a separate directory.
5. Run `npm run lint` and `npm run build:public`. The rendered SEO check automatically exercises every registered edition, including language alternates, schema, social images, selected tool, practice assets, sections, sitemap entries and missing translations. Keep generated sitemap and fixture churn out of the commit.

## Browser checks

Run the built Worker locally with `npx wrangler dev --local --config dist/server/wrangler.json`. From a second shell use the Worker's local origin in both commands.

```sh
python checks/verify-merge-guide.py http://127.0.0.1:8787
python checks/verify-localized-guides.py http://127.0.0.1:8787
```

The browser tests require Playwright, Chromium and PyMuPDF. Set `CHROMIUM_PATH` for a custom Chromium executable and `GUIDE_AXE` to the local axe.min.js file to include accessibility checks. Both suites block external requests on loopback. The new suite discovers guides in the built sitemap and checks every question, layout, theme, FAQ and section switch. Before publication, run the worked example, open the real download and compare its contents with the article. After release, check the production HTML and sitemap for every new edition.
