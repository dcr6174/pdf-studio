export const tableFormats = {
  csv: ['Data', 'Comma-separated values', 'text/csv'],
  xlsx: ['Data', 'Excel workbook', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  json: ['Data', 'JSON records', 'application/json'],
  tsv: ['Data', 'Tab-separated values', 'text/tab-separated-values'],
  ods: ['Data', 'OpenDocument spreadsheet', 'application/vnd.oasis.opendocument.spreadsheet'],
  xlsb: ['Data', 'Excel binary workbook', 'application/vnd.ms-excel.sheet.binary.macroEnabled.12'],
  jsonl: ['Data', 'JSON Lines records', 'application/x-ndjson'],
  xml: ['Data', 'XML records', 'application/xml'],
  yaml: ['Data', 'YAML records', 'application/yaml'],
  fods: ['Data', 'Flat OpenDocument spreadsheet', 'application/vnd.oasis.opendocument.spreadsheet-flat-xml'],
  dbf: ['Data', 'dBASE table', 'application/x-dbf'],
  dif: ['Data', 'Data interchange format', 'application/x-dif'],
  sylk: ['Data', 'Symbolic Link spreadsheet', 'text/spreadsheet'],
  xls: ['Data', 'Excel 97–2003 workbook', 'application/vnd.ms-excel'],
  md: ['Data', 'Markdown table', 'text/markdown'],
  html: ['Data', 'HTML table', 'text/html'],
} as const;
export type Table = keyof typeof tableFormats;
export const tableTypes = Object.keys(tableFormats) as Table[];
export const isTable = (id: string): id is Table => Object.hasOwn(tableFormats, id);
export const tableAliases: Record<string, Table> = {
  ndjson: 'jsonl',
  yml: 'yaml',
  slk: 'sylk',
  htm: 'html',
  markdown: 'md',
  tab: 'tsv',
};
export const isWorkbook = (id: string) => ['xls', 'xlsx', 'xlsb', 'ods', 'fods'].includes(id);
export const binaryTable = (id: string) => ['xlsx', 'xlsb', 'ods', 'xls', 'dbf'].includes(id);
const writers = tableTypes.filter((id) => !['md', 'html', 'xls'].includes(id));
export const tableRoutes = Object.fromEntries(
  tableTypes.map((from) => [from, writers.filter((to) => to !== from)]),
) as Record<Table, Table[]>;
export const tableLimits = Object.fromEntries(
  tableTypes.map((id) => [id, binaryTable(id) ? 8 : 2]),
) as Record<Table, number>;
export function tableInfo(from: Table, to: string) {
  const reading = isWorkbook(from)
    ? 'One sheet of displayed values. Formulas and styling are omitted.'
    : from === 'csv' || from === 'tsv'
      ? 'Use unique headers. Leading zeros are preserved.'
      : from === 'html' || from === 'md'
        ? 'One plain table with a header row. No merged cells.'
        : from === 'xml'
          ? 'Use repeated records with flat fields.'
          : from === 'jsonl'
            ? 'One flat JSON object per line.'
            : from === 'yaml' || from === 'json'
              ? 'Use a list of flat records. Missing and null values become blank cells.'
              : 'Converts a single table of values.';
  const writing =
    to === 'dbf'
      ? 'Use short ASCII field names and plain ASCII cells.'
      : to === 'dif' || to === 'sylk'
        ? 'Legacy output requires plain ASCII cells without line breaks.'
        : to === 'tsv' || to === 'csv'
          ? 'Formula-like text is protected.'
          : 'Exports cell values as text.';
  return reading + ' ' + writing;
}
