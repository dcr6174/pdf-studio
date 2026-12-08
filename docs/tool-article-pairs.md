# Two distinct articles per tool

The action page answers “do this now.” Keep its controls and canonical URL separate from educational pages. An article pair covers two tasks that the same tool can help with, not two phrasings of the same query.

- Scope: inventory the PDF, image, utility and Lab tool registries. List preset/alias URLs separately so their coverage is visible. Use links to a shared guide where the same example genuinely answers multiple preset URLs; don't automatically publish near-identical variants.
- Start with the existing guides. Choose two jobs with different inputs, decisions or success checks. Rewrite strong existing URLs before adding new ones. Keep existing links working and don't redirect, remove or deindex legacy pieces merely to hit a count.
- Prioritize using Search Console query and landing-page data where available: check relevant impressions, clicks, average position and result intent together. A 28-day comparison to the preceding comparable period is a starting point, not a verdict. If not available, use product relevance and the existing coverage gaps as the starting point and label them as editorial priorities, not measured demand.
- Give each article a tool link, precise controls, a different reproducible example, a checkable output and tool-specific limits. Record what was actually tested. Keep samples and teaching content out of the working interface. Follow the existing article format and release checklist.
- Before indexing, compare each pair and adjacent content. Ask whether both would help a person who arrived directly, without a search engine. Link the pages to one another only when the next task is useful. Monitor performance separately rather than attributing a traffic change to publication by default.

## First pair: Rotate PDF

| Existing URL | Job | Worked example |
| --- | --- | --- |
| /blog/fix-sideways-pdf-pages | Save a whole scan that opens upright for another person, instead of only turning a viewer | Two sideways pages; save both upright, reopen |
| /blog/fix-one-sideways-page-in-an-otherwise-upright-pdf | Fix an isolated sideways receipt without disturbing the rest of the packet | Three pages; only the second page changes |

Both samples are tested with the actual export engine by `node checks/verify-rotation-article-examples.mjs`. The check reopens the PDFs and verifies their rotation and text order. It does not stand in for testing on a phone or in production. The existing troubleshooting URL remains untouched. No new indexable URLs were added.
