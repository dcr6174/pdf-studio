export const dataB42Guides=[
  {
    "tool": "csv-status-dwell-report",
    "slug": "measure-machine-run-time-between-notes",
    "title": "Measure machine run time between notes",
    "input": "Stream: id; state: state; time: time; end: 30.",
    "expected": "A runs for 15 and idles for 15. B runs for 15 and idles for 10.",
    "steps": [
      "Download machines.csv and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "Use a shared minute counter; the tool starts each machine at its first observed row and closes its last state at 30.",
    "sampleAsset": "/samples/data-b42/machines.csv",
    "sampleLabel": "Download machines.csv"
  },
  {
    "tool": "csv-status-dwell-report",
    "slug": "account-for-repeated-status-at-a-service-desk",
    "title": "Account for a repeated service-desk status",
    "input": "Stream: queue; state: stage; time: tick; end: 16.",
    "expected": "East is Open for 8 and Closed for 4. West is Open for 14.",
    "steps": [
      "Download queues.csv and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "Repeated labels do not reset accrual; the unobserved time before each queue starts is excluded.",
    "sampleAsset": "/samples/data-b42/queues.csv",
    "sampleLabel": "Download queues.csv"
  },
  {
    "tool": "csv-pareto-frontier",
    "slug": "shortlist-plans-with-no-better-tradeoff",
    "title": "Shortlist plans with no better trade-off",
    "input": "ID: id; cost: cost; benefit: benefit.",
    "expected": "Small, Balanced, Premium and Clone remain, in original order. Worse is dominated by Balanced.",
    "steps": [
      "Download plans.csv and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "Minimize cost and maximize benefit. Equal cost/benefit rows remain; this is not a weighted recommendation.",
    "sampleAsset": "/samples/data-b42/plans.csv",
    "sampleLabel": "Download plans.csv"
  },
  {
    "tool": "csv-pareto-frontier",
    "slug": "compare-layout-effort-with-exact-decimal-ties",
    "title": "Compare layout effort with exact decimals",
    "input": "ID: option; cost: effort; benefit: capacity.",
    "expected": "L1 and L3 remain. L2 gives no extra capacity at a higher exact cost.",
    "steps": [
      "Download layouts.csv and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "The large decimal effort strings stay exact; choose the comparison columns explicitly.",
    "sampleAsset": "/samples/data-b42/layouts.csv",
    "sampleLabel": "Download layouts.csv"
  },
  {
    "tool": "json-shape-drift-audit",
    "slug": "review-api-field-types-without-sharing-values",
    "title": "Review API field types without sharing values",
    "input": "Use the before/after sample.",
    "expected": "name disappeared, unit appeared, and qty now appears as a number or a string at the same array-item path.",
    "steps": [
      "Download feeds.json and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "A null path segment means any array item. No field values are emitted; review property names before sharing.",
    "sampleAsset": "/samples/data-b42/feeds.json",
    "sampleLabel": "Download feeds.json"
  },
  {
    "tool": "json-shape-drift-audit",
    "slug": "detect-a-glossary-notes-field-changing-to-a-list",
    "title": "Detect glossary notes changing to a list",
    "input": "Use the bilingual before/after sample.",
    "expected": "The Telugu notes path changes from null to array, and its item type is string. Word changes are ignored.",
    "steps": [
      "Download glossary.json and select it in the tool.",
      "Enter the example settings and run the check. Download the JSON report."
    ],
    "interpretation": "This reports per-path type sets across array items, not array lengths, required fields, or value differences.",
    "sampleAsset": "/samples/data-b42/glossary.json",
    "sampleLabel": "Download glossary.json"
  }
];
