/** Positions are zero-based workspace slots, not PDF labels or source-page IDs. */
export function applyPageOrderSelection<T>(
  pages: readonly T[], selectedPositions: readonly number[], mode: 'reverse' | 'duplicate',
): T[] {
  const selected = new Set(selectedPositions);
  if (mode === 'duplicate') {
    return pages.flatMap((page, position) => selected.has(position) ? [page, page] : [page]);
  }
  // Reverse the selected subsequence in physical order, without moving intervening pages.
  const selectedPages = pages.filter((_, position) => selected.has(position)).reverse();
  let i = 0;
  return pages.map((page, position) => selected.has(position) ? selectedPages[i++] : page);
}
