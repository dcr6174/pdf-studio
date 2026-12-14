import { activeRows, explicitColumns } from './legacy-table.ts';
import { DOMParser } from '@xmldom/xmldom';
import { JSON_SCHEMA, dump, load } from 'js-yaml';
import * as xlsx from 'xlsx';
import { parseReconcileCsv } from '../csv-key-reconcile.ts';
import { isTable, isWorkbook, type Table } from './table-formats.ts';
import { formats, matches } from './formats.ts';
import type { Work } from './raster';

type Grid = string[][];
const fail = (message: string): never => {
  throw Error(message);
};
const unique = (fields: string[]) =>
  fields.length > 0 &&
  new Set(fields).size === fields.length &&
  fields.every((f) => f.trim() && f.length <= 256);
const xmlEscape = (value: string) =>
  value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll('\r', '&#13;');
const stringFile = async (file: Blob) =>
  new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
const mismatch = 'Some values would change in this format. Choose XLSX or JSON instead.';
function recordGrid(data: unknown): Grid {
  if (!Array.isArray(data) || !data.length || data.length > 10000)
    return fail('Choose 1 to 10,000 flat records.');
  const keys = new Set<string>();
  for (const row of data) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) return fail('Each record must be an object.');
    for (const [k, v] of Object.entries(row)) {
      if (!k.trim() || k.length > 256 || (v !== null && typeof v === 'object'))
        return fail('Use named fields without nested objects or arrays.');
      if (typeof v === 'number' && (!Number.isFinite(v) || (Number.isInteger(v) && !Number.isSafeInteger(v))))
        return fail('Quote large numbers as strings before exporting.');
      keys.add(k);
      if (keys.size > 50) return fail('Use up to 50 columns.');
    }
  }
  if (!keys.size) return fail('Include at least one field.');
  const labels = [...keys];
  return [
    labels,
    ...data.map((row) => labels.map((k) => (Object.hasOwn(row, k) ? String(row[k] ?? '') : ''))),
  ];
}
function xmlTable(text: string, html: boolean): Grid {
  if (/<!DOCTYPE|<!ENTITY/i.test(text) || text.split('<', 110001).length > 110000)
    return fail('Use plain records without document declarations.');
  let invalid = false;
  const report = () => {
    invalid = true;
  };
  const doc = new DOMParser({
    errorHandler: { warning: report, error: report, fatalError: report },
  }).parseFromString(text, 'application/xml');
  if (invalid || !doc.documentElement) return fail('Check the document syntax.');
  const children = (el: Element) =>
    Array.from(el.childNodes).filter((n): n is ChildNode & Element => n.nodeType === 1);
  if (html) {
    const tables = doc.getElementsByTagName('table');
    if (tables.length !== 1) return fail('Choose one HTML table.');
    return Array.from(tables[0].getElementsByTagName('tr'), (tr) =>
      children(tr).map((cell) => {
        if (
          !['th', 'td'].includes(cell.tagName) ||
          cell.hasAttribute('colspan') ||
          cell.hasAttribute('rowspan') ||
          children(cell).length
        )
          return fail('Use simple table cells without formatting or merged cells.');
        return (cell.textContent ?? '').trim();
      }),
    );
  }
  const records = children(doc.documentElement);
  if (!records.length || records.some((r) => r.tagName !== records[0].tagName || r.attributes.length))
    return fail('Use repeated XML rows without attributes.');
  return recordGrid(
    records.map((row) => {
      const entries = children(row).map((field) => {
        const named = field.tagName === 'field' && field.hasAttribute('name');
        if (children(field).length || field.attributes.length !== Number(named))
          return fail('Use plain XML fields without nested elements.');
        return [named ? field.getAttribute('name')! : field.tagName, field.textContent ?? ''] as const;
      });
      if (!unique(entries.map(([name]) => name))) return fail('Use unique field names in every XML row.');
      return Object.fromEntries(entries);
    }),
  );
}
function markdown(text: string) {
  const grid = text
    .trim()
    .split(/\r?\n/)
    .map((row) =>
      row
        .trim()
        .replace(/^\|/, '')
        .replace(/(?<!\\)\|$/, '')
        .split(/(?<!\\)\|/)
        .map((cell) => cell.replaceAll('\\|', '|').trim()),
    );
  if (grid.length < 3 || grid[1].length !== grid[0].length || !grid[1].every((v) => /^:?-{3,}:?$/.test(v)))
    return fail('Choose one Markdown table with a header and separator row.');
  grid.splice(1, 1);
  return grid;
}
const legacy = (id: string) => ['sylk', 'dif', 'dbf'].includes(id);
function workbook(bytes: ArrayBuffer, from: Table, sheetNumber: number): Grid {
  const raw =
    from === 'sylk' || from === 'dif' || from === 'fods'
      ? new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      : bytes;
  if (typeof raw === 'string') {
    if (
      (from === 'dif' && !/^TABLE\s*\r?\n/.test(raw)) ||
      (from === 'sylk' && !/^ID;/.test(raw)) ||
      (from === 'fods' &&
        (!raw.includes('<office:document') ||
          !raw.includes('office:spreadsheet') ||
          /<!DOCTYPE|<!ENTITY/i.test(raw)))
    )
      return fail('Check the spreadsheet format.');
    if (legacy(from) && /[^ -~\r\n\t]/.test(raw))
      return fail('Use a plain ASCII legacy table or switch to XLSX.');
  }
  const book = xlsx.read(raw, {
    type: typeof raw === 'string' ? 'string' : 'array',
    cellFormula: true,
    bookVBA: true,
    raw: true,
    cellHTML: false,
  });
  if (book.vbaraw) return fail('Choose a workbook without macros.');
  const sheet = book.Sheets[book.SheetNames[sheetNumber - 1]];
  if (!sheet) return fail('Choose a sheet between 1 and ' + book.SheetNames.length + '.');
  if (!sheet['!ref']) return fail('This sheet is empty.');
  const { s, e } = xlsx.utils.decode_range(sheet['!ref']);
  if (e.r - s.r >= 10000 || e.c - s.c >= 100)
    return fail('Use a sheet with up to 10,000 rows and 100 columns.');
  for (const cell of Object.values(sheet))
    if (cell?.f && cell.v == null) return fail('Save the workbook with calculated values first.');
  return xlsx.utils.sheet_to_json<string[]>(sheet, { header: 1, raw: false, defval: '', blankrows: true });
}
async function read(file: Blob, from: Table, sheet: number, separator: string): Promise<Grid> {
  if (isWorkbook(from) || legacy(from)) return workbook(await file.arrayBuffer(), from, sheet);
  const text = await stringFile(file);
  if (from === 'csv' || from === 'tsv') {
    const { headers, rows } = parseReconcileCsv(text, false, from === 'tsv' ? '\t' : separator);
    return [headers, ...rows];
  }
  if (from === 'html' || from === 'xml') return xmlTable(text, from === 'html');
  if (from === 'md') return markdown(text);
  let data: unknown;
  try {
    data =
      from === 'yaml'
        ? load(text, { schema: JSON_SCHEMA, maxDepth: 6 })
        : from === 'jsonl'
          ? text
              .trim()
              .split(/\r?\n/)
              .map((line) => JSON.parse(line))
          : JSON.parse(text);
  } catch {
    return fail('Check the ' + from.toUpperCase() + ' syntax and use a flat list of records.');
  }
  return recordGrid(data);
}
function checkGrid(rows: Grid) {
  const cols = rows[0]?.length;
  if (!cols || cols > 100 || rows.length > 10001 || rows.some((row) => row.length !== cols))
    return fail('Use a rectangular table with up to 10,000 records and 100 columns.');
  let size = 0;
  for (const row of rows)
    for (const cell of row) {
      size += cell.length;
      if (size > 12000000 || cell.length > 32767) return fail('Split the table or shorten very long cells.');
    }
}
async function serialize(grid: Grid, to: Table, compact: boolean) {
  const [head, ...data] = grid;
  if (to === 'csv' || to === 'tsv') {
    const sep = to === 'csv' ? ',' : '\t';
    return (
      '\uFEFF' + grid.map((row) => row.map((v) => '"' + v.replaceAll('"', '""') + '"').join(sep)).join('\r\n')
    );
  }
  if (to === 'json' || to === 'yaml' || to === 'jsonl' || to === 'xml') {
    if (!unique(head) || head.length > 50 || !data.length)
      return fail('Include unique column names and at least one data row, up to 50 columns.');
    if (head.join('').length * data.length > 8000000)
      return fail('Shorten column names or split the file before exporting records.');
    if (to === 'xml')
      return (
        '<?xml version="1.0" encoding="UTF-8"?>\n<records>\n' +
        data
          .map(
            (row) =>
              '  <record>' +
              row
                .map((s, i) => '<field name="' + xmlEscape(head[i]) + '">' + xmlEscape(s) + '</field>')
                .join('') +
              '</record>',
          )
          .join('\n') +
        '\n</records>\n'
      );
    const records = data.map((row) => Object.fromEntries(head.map((name, i) => [name, row[i]])));
    if (to === 'yaml')
      return dump(records, { schema: JSON_SCHEMA, forceQuotes: true, noRefs: true, lineWidth: -1 });
    if (to === 'jsonl') return records.map((row) => JSON.stringify(row)).join('\n') + '\n';
    return JSON.stringify(records, null, compact ? 0 : 2);
  }
  if (legacy(to) && grid.some((row) => row.some((value) => /[^ -~]/.test(value))))
    return fail(
      'This legacy format requires plain ASCII text. Use XLSX or JSON for Unicode or multiline cells.',
    );
  if (
    to === 'dbf' &&
    (!unique(head.map((s) => s.toUpperCase())) ||
      head.some((s) => !/^[_a-z][_a-z0-9]{0,9}$/i.test(s)) ||
      data.some((row) => row.some((v) => v.length > 254)))
  )
    return fail('DBF needs unique field names up to 10 characters and values up to 254 characters.');
  if (to === 'dif') {
    const lines = [
      'TABLE',
      '0,1',
      '"Data"',
      'VECTORS',
      '0,' + head.length,
      '""',
      'TUPLES',
      '0,' + grid.length,
      '""',
      'DATA',
      '0,0',
      '""',
    ];
    for (const row of grid) {
      lines.push('-1,0', 'BOT');
      for (const value of row) lines.push('1,0', '"' + value.replaceAll('"', '""') + '"');
    }
    return [...lines, '-1,0', 'EOD', ''].join('\r\n');
  }
  if (to === 'xlsx' || to === 'xlsb' || to === 'ods' || to === 'fods' || to === 'dbf' || to === 'sylk') {
    const book = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(book, xlsx.utils.aoa_to_sheet(grid), 'Data');
    const bytes = xlsx.write(book, { type: 'array', bookType: to, bookSST: to === 'xlsb' }) as ArrayBuffer;
    if (to === 'xlsb') return explicitColumns(bytes, grid.length, head.length);
    if (to === 'dbf') return activeRows(bytes, data.length);
    return bytes;
  }
  return fail('Choose a supported table output.');
}
export async function convertTable({
  file,
  from,
  to,
  options,
}: Pick<Work, 'file' | 'from' | 'to' | 'options'>) {
  if (!isTable(from) || !isTable(to) || !matches(from, to))
    return fail('Choose a supported table conversion.');
  let rows = await read(file, from, options.sheet, options.separator);
  checkGrid(rows);
  const before = rows.length;
  if (options.skipEmptyRows) rows = rows.filter((row, i) => !i || row.some((s) => s.trim()));
  const removed = before - rows.length;
  let escaped = 0;
  if (to === 'csv' || to === 'tsv')
    rows = rows.map((row) =>
      row.map((v) => {
        if (/^[\s\uFEFF]*[=+@-]/.test(v) && !/^-?\d+(\.\d+)?$/.test(v)) {
          escaped++;
          return "'" + v;
        }
        return v;
      }),
    );
  const blob = new Blob([await serialize(rows, to, options.compactRecords)], { type: formats[to][2] });
  if (!blob.size || blob.size > 48 * 1024 * 1024)
    return fail('Split the file to keep the output below 48 MiB.');
  if (to !== 'csv' && to !== 'tsv') {
    let saved: Grid;
    try {
      saved = await read(blob, to, 1, ',');
    } catch {
      return fail(mismatch);
    }
    if (
      saved.length !== rows.length ||
      saved.some((row, i) => row.length !== rows[i].length || row.some((v, j) => v !== rows[i][j]))
    )
      return fail(mismatch);
  }
  return {
    blob,
    preview: rows.slice(0, 6).map((r) => r.slice(0, 8).map((s) => s.slice(0, 120))),
    note: [
      rows.length - 1 + ' rows',
      rows[0].length + ' columns',
      removed ? removed + ' empty rows skipped' : '',
      escaped ? 'Formula-like text was prefixed with an apostrophe.' : '',
    ]
      .filter(Boolean)
      .join(' · '),
  };
}
