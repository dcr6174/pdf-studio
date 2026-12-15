import type { WorkBook } from 'xlsx';

export const SPREADSHEET_PRINT_MAX_BYTES = 16 * 1024 * 1024;

export function spreadsheetPrintChoices(workbook: WorkBook) {
  return workbook.SheetNames.map((name, index) => ({
    name,
    hidden: Boolean(workbook.Workbook?.Sheets?.[index]?.Hidden),
  }));
}

export async function readSpreadsheetPrintChoices(bytes: Uint8Array) {
  if (bytes.length > SPREADSHEET_PRINT_MAX_BYTES) throw Error('Choose a spreadsheet no larger than 16 MiB.');
  const { read } = await import('xlsx');
  // The name-only read does not include worksheet visibility on all formats.
  return spreadsheetPrintChoices(read(bytes, { sheetRows: 1, cellText: false, cellFormula: false }));
}
