import { parseReconcileCsv } from '../csv-key-reconcile';
import type { Work } from './raster';
import { formats } from './formats';
import * as xlsx from 'xlsx';

type Request = Work;
const asText = async (file: File) =>
  new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());

function csvBlob(rows: string[][]) {
  let escaped = false;
  function field(value: string) {
    // CSV has no cell types. Avoid interpreting untrusted text as spreadsheet formulas.
    if (/^[\s\uFEFF]*[=+@-]/.test(value) && !/^-?\d+(\.\d+)?$/.test(value)) {
      value = "'" + value;
      escaped = true;
    }
    return '"' + value.replace(/"/g, '""') + '"';
  }
  const lines = rows.map((row) => row.map(field).join(',')).join('\r\n');
  return {
    blob: new Blob(['\uFEFF', lines], { type: 'text/csv' }),
    note: escaped ? 'Formula-like text was prefixed with an apostrophe.' : '',
  };
}

export async function convertTable({ file, from, to, options }: Request) {
  if (from === 'csv') {
    const { rows, headers } = parseReconcileCsv(await asText(file), false, options.separator);
    if (to === 'json') {
      const records = rows.map((row) => Object.fromEntries(headers.map((h, i) => [h, row[i]])));
      if (!records.length) throw Error('Add a data row below the header to create JSON.');
      return { blob: new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' }) };
    }
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet([headers, ...rows]), 'Data');
    const bytes = xlsx.write(book, { type: 'array', bookType: 'xlsx' });
    const saved = xlsx.read(bytes, { type: 'array', sheetRows: 5 });
    const preview = xlsx.utils.sheet_to_json<string[]>(saved.Sheets.Data, { header: 1, defval: '' });
    if (!preview.length || preview[0].length !== headers.length)
      throw Error('Workbook verification failed. Check the column headers.');
    return {
      blob: new Blob([bytes], { type: formats.xlsx[2] }),
      preview: preview.map((r) => r.slice(0, 8).map((c) => String(c).slice(0, 120))),
      note: rows.length + ' records · ' + headers.length + ' columns',
    };
  }
  if (from === 'json') {
    let data;
    try {
      data = JSON.parse(await asText(file));
    } catch {
      throw Error('Use valid UTF-8 JSON.');
    }
    if (!Array.isArray(data) || !data.length || data.length > 10000)
      throw Error('Choose an array of 1 to 10,000 flat records.');
    const keys = new Set<string>();
    for (const row of data) {
      if (!row || typeof row !== 'object' || Array.isArray(row)) throw Error('Each row must be an object.');
      for (const [k, v] of Object.entries(row)) {
        if (!k.trim() || (v !== null && typeof v === 'object'))
          throw Error('Use named fields without nested objects or arrays.');
        if (
          typeof v === 'number' &&
          (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v)))
        )
          throw Error('Quote large numbers as strings before exporting.');
        keys.add(k);
      }
    }
    if (!keys.size || keys.size > 50) throw Error('Use 1 to 50 columns.');
    const head = Array.from(keys);
    return csvBlob([
      head,
      ...data.map((row) => head.map((key) => (Object.hasOwn(row, key) ? String(row[key] ?? '') : ''))),
    ]);
  }
  const book = xlsx.read(await file.arrayBuffer(), { type: 'array', cellFormula: true });
  const sheet = book.Sheets[book.SheetNames[options.sheet - 1]];
  if (!sheet) throw Error('Choose a sheet between 1 and ' + book.SheetNames.length + '.');
  if (!sheet['!ref']) throw Error('This sheet is empty.');
  const { s, e } = xlsx.utils.decode_range(sheet['!ref']);
  if (e.r - s.r >= 10000 || e.c - s.c >= 100)
    throw Error('Use a sheet with up to 10,000 rows and 100 columns.');
  for (const cell of Object.values(sheet)) {
    if (cell?.f && cell.v == null) throw Error('Save the workbook with calculated values first.');
  }
  return csvBlob(
    xlsx.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '', blankrows: true }),
  );
}

self.onmessage = async (e: MessageEvent<Request>) => {
  try {
    const { jobId, generation, version } = e.data;
    self.postMessage({ jobId, generation, version, ...(await convertTable(e.data)) });
  } catch (error) {
    const { jobId, generation, version } = e.data;
    self.postMessage({
      jobId,
      generation,
      version,
      error: error instanceof Error ? error.message : 'Could not read the table.',
    });
  }
};
