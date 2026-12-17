// The localized OCR page and the English OCR studio make the same decision from
// the same per-page facts: pages that gained text, pages that already had it, and
// pages that produced nothing. Keep the mapping in one place so the two pages
// cannot drift into different answers for the same file.
export type OcrOutcomeClass = 'ready' | 'partial' | 'existing' | 'empty';
export function localizedOcrOutcome(counts: { added: number; existing: number; empty: number }): OcrOutcomeClass {
  const { added, existing, empty } = counts;
  const missing = empty;
  if (added && missing) return 'partial';
  if (added) return 'ready';
  if (existing && !missing) return 'existing';
  if (existing) return 'partial';
  return 'empty';
}
