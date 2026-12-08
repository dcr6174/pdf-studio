# PDF Studio: 1,200+ utility catalogue goal

## Inventory and counting

Count unique functional routes from their registries. Report PDF tools, independent utility tasks, directional conversion presets, Image Studio and Creative Studio separately; avoid counting aliases, guides or duplicate pages as tools. A larger catalogue is not a substitute for quality.

Baseline: 102 PDF tasks and 564 everyday utility entries (including 424 conversion directions). Batch 2 adds 51 independent tasks, bringing that subtotal to 717 entries. Lab collections are separate. Counts must be recalculated when registries change.

## Staged delivery

1. Stabilize the existing catalogue: fix regression failures, protect file ownership and local data, confirm working production routes, and preserve sponsorship behavior at zoom and mobile widths.
2. Expand text, data, developer, calculators and design tools in small tested batches. Provide clearly labeled inputs, representative samples, deterministic outputs, copy/export and reset behavior.
3. Extend image and document processing with meaningful new workflows. Verify pixel dimensions, export files, color handling, metadata and memory limits; never silently upload.
4. Build media utilities with worker-backed processing where supported. Check codecs, file compatibility, cancellation, progress and decoded output; avoid listing formats that cannot be processed.
5. Add practical productivity, education, accessibility and business tools with honest limitations. Do not use stale tax/legal/financial rules or unverified live data.
6. Reach 1,000 then 1,200+ validated entries without padding the inventory with aliases. Audit the catalogue for overlap, discoverability, accessible UI and output correctness.

## Release gates

- A tool must have actual processing logic, valid metadata, a stable canonical URL and a sample with a known result.
- Test empty, invalid, large and multilingual inputs where relevant. Use bounded input/output sizes and guard asynchronous stale results.
- Run all repository quality checks, output tests and actual browser flows. No claims of successful deployment until the production URL is verified.
- Support keyboard and screen-reader navigation, light/dark themes, responsive phone/tablet/desktop layouts and browser zoom through 200%. Keep upload, search and download actions unobstructed.
- Keep expensive engines lazy loaded, maintain a searchable and paginated directory, and never store or send private document content to analytics.
- Target LCP under 2.5 s, INP under 200 ms and CLS below 0.1; measure actual results rather than treating targets as measured performance.
- Merge through reviewed pull requests after validation. Preserve existing functionality and rollback paths.

