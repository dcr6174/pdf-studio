# Utility migration for 16 December 2026

The production sitemap contained 2,466 paths. Its 1,634 paths beginning with `/utilities/` consisted of 990 tools and 644 guides. The directory itself remains at `/utilities`. This release keeps 150 utility pages and adds Deskew PDF. The image size reducer keeps its original URL. The migration changes no other URLs. Applied to the original inventory alone this leaves 983 entries. Count any new language variants added to main separately.

## Selection and destinations

Search Console data was unavailable. The selection is based on recognizable tasks, established destinations, high-use conversion directions and coverage of each family of related tools. These are editorial choices. Check clicks and impressions in Search Console by source and destination when evaluating the release.

- [Utility groups](../lib/utility-groups.ts) lists the 150 pages and 840 other tasks. A task opens in the corresponding page using a URL fragment. For instance, `/utilities/bits-to-kb` goes to `/utilities/mb-to-kb#mode-bits-to-kb`. The page selector, site search and saved favourites still reach individual tasks.
- [Example destinations](../lib/utility-examples.ts) maps 644 guide URLs to the appropriate worked examples, including the examples for PDF Inspector and audio tools.
- The [Worker redirect](../lib/utility-redirect.ts) handles only explicitly listed paths. GET and HEAD requests receive a 301 with the query string preserved. The fragment selects content on the destination. Existing retirement rules and presets outside this inventory are separate.
- [Sitemap generation](../scripts/generate-site-assets.mjs) refuses to omit an audited utility without a destination. The regression check compares the entire list against the hash of the original sitemap paths.

## Release and checks

Ship the maps, task switcher, examples, Worker and XML together. Run the following checks locally.

```sh
npm ci
npm run lint
npm run build
node --experimental-strip-types checks/verify-utility-migration.mjs
node --experimental-strip-types checks/verify-deskew.mjs
node checks/verify-image-size.mjs
```

After deployment, check the published XML counts and sample JSON, unit, Office and guide links with redirects disabled. Confirm the exact 301 Location, then request it directly and check for HTTP 200 and the clean canonical. In a browser, run an example and check the selected task after refreshing or going back. Check a retained page and a made-up slug as negative controls.

For a wrong destination, correct the explicit owner and ship the same checks. For a broken release, revert the release commit through a PR and redeploy the previous maps, Worker and sitemap together. Browsers and search engines may retain cached permanent redirects. Keep the destinations functional during recovery.

## Fragment and navigation regression checks

Run these from the repository root after the production build. The build checks rendered .bin files against the sitemap. Keep the two 511 JSON fixtures fixed to the original PR so later catalogue changes cannot silently redefine expected destinations.

```sh
node --test checks/migration-audit.test.mjs
node checks/verify-utility-discovery.mjs
node checks/verify-utility-search.mjs
node checks/verify-utility-production.mjs --local
```

For browser coverage, install Playwright and Chromium in a separate test directory or use an existing installation. Set PLAYWRIGHT_PACKAGE to the absolute path of the playwright package and CHROMIUM_PATH to the browser executable if they are outside the default locations.

```sh
node checks/verify-utility-navigation.mjs --sweep
```

The browser runs against the local Worker. It writes browser.json for individual scenarios and sweep.json for the full fragment traversal. Omit --sweep for the scenarios alone.

Run the following read-only production checks after deployment. The sample exercises 13 sources with query and HEAD variants. The second command checks all historical sources with GET. Omit --get-only for all variants.

```sh
node checks/verify-utility-production.mjs --sample
node checks/verify-utility-production.mjs --get-only
```

Inspect production-sample.json and get-production.json for individual responses. Exit code 1 indicates a failed assertion and 2 indicates an incomplete run. HTTP checks inspect the Location header and clean destination HTML. Only the browser checks verify hydrated selection and interactions. Keep generated reports out of commits.
