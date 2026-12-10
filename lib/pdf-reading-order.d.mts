type ExtractedItem = { type?: string; id?: string; tag?: string; str?: string }
export interface ReadingOrderReport {
  extraction: Array<{ text: string; artifact: boolean; id?: string }>
  tags: Array<{ role: string; id: string; kind: 'content' | 'unresolved' | 'ambiguous' | 'annotation' | 'object' | 'empty'; indexes: number[] }>
  treeAvailable: boolean
  inversion: boolean
  unlinked: number
  linked: number
}
export function compareReadingOrder(items: ExtractedItem[], tree: unknown): ReadingOrderReport;
