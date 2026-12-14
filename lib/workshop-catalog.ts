// Keep heavy parsers behind the utility worker. This list is also read by the sitemap generator.
const definitions = [
  [
    'json-to-go',
    'JSON to Go',
    'Infer Go structs with sample-based optional fields and JSON tags.',
    'go',
    'JSON',
    'Pointers indicate missing or nullable values. Mixed values use any.',
  ],
  [
    'json-to-graphql',
    'JSON to GraphQL',
    'Generate GraphQL object types from JSON records.',
    'graphql',
    'JSON',
    'Creates type definitions only. Required markers follow the sample. Mixed fields need a JSON scalar.',
  ],
  [
    'json-to-javascript',
    'JSON to JavaScript',
    'Turn data into an escaped JavaScript constant, without running code.',
    'js',
    'JSON',
    'Uses JSON.parse to keep special keys such as __proto__ as ordinary data.',
  ],
  [
    'json-to-mongoose',
    'JSON to Mongoose',
    'Draft a nested schema for a MongoDB collection.',
    'js',
    'JSON',
    'Required fields reflect this sample. Mixed or ambiguous values use Schema.Types.Mixed. Review before use.',
  ],
  [
    'json-to-mysql',
    'JSON to MySQL',
    'Draft a CREATE TABLE statement using safe quoted identifiers.',
    'sql',
    'JSON',
    'Nested values use JSON columns. No database connection is made.',
  ],
  [
    'json-to-php',
    'JSON to PHP',
    'Generate PHP arrays from nested JSON data.',
    'php',
    'JSON',
    'Objects become associative arrays. PHP can coerce numeric keys and combines empty objects and empty lists.',
  ],
  [
    'json-to-toml',
    'JSON to TOML',
    'Write a TOML document from a JSON configuration object.',
    'toml',
    'JSON',
    'The root must be an object. TOML has no null value.',
  ],
  [
    'json-to-xml',
    'JSON to XML',
    'Create escaped XML with a root, typed elements and named fields.',
    'xml',
    'JSON',
    'Uses root, field name and item elements. Types distinguish text, numbers and null.',
  ],
  [
    'json-to-yaml',
    'JSON to YAML',
    'Write readable YAML with safely quoted string values.',
    'yaml',
    'JSON',
    'All strings are quoted to keep scalar types unambiguous.',
  ],
  [
    'yaml-to-json',
    'YAML to JSON',
    'Validate one YAML document and export structured JSON.',
    'json',
    'YAML',
    'Use string keys, no aliases, tags or cycles. Comments are omitted.',
  ],
  [
    'xml-to-json',
    'XML to JSON',
    'Preserve element order, namespaces, attributes and text as JSON.',
    'json',
    'XML',
    'Ordered children include text and repeated elements. Comments are omitted. DTDs are disabled.',
  ],
  [
    'html-to-jsx',
    'HTML to JSX',
    'Convert inert HTML fragments to JSX with React attributes and inline styles.',
    'jsx',
    'HTML',
    'Drops scripts, embedded documents and event handlers. Review URLs, styles and attributes before use.',
  ],
  [
    'regex-tester',
    'Regex tester',
    'Find JavaScript regex matches, positions and capture groups.',
    'json',
    'Text',
    'Runs locally with a time limit. Shows the first 500 matches. Offsets are UTF-16 code units.',
  ],
  [
    'sql-formatter',
    'SQL formatter',
    'Indent SQL locally for MySQL, PostgreSQL, SQLite or standard SQL.',
    'sql',
    'SQL',
    'Formats text only. This does not validate the query or connect to a database.',
  ],
  [
    'lorem-ipsum',
    'Lorem ipsum generator',
    'Generate placeholder words, sentences or paragraphs and save plain text.',
    'txt',
    'Count',
    'Use 1 to 500 units. Longer samples repeat the source passage.',
  ],
] as const;
export const workshopTools = definitions.map(([slug, title, description, extension, input, note]) => ({
  slug,
  title,
  description,
  extension,
  input,
  note,
  category: input === 'Count' ? 'Text' : 'Developer',
}));
export type WorkshopTool = (typeof workshopTools)[number];
export type WorkshopRequest = {
  slug: WorkshopTool['slug'];
  source: string;
  pattern: string;
  flags: string;
  dialect: string;
  unit: string;
  inserts: boolean;
};
export type WorkshopResult = { output: string; ranges?: [number, number][] };
