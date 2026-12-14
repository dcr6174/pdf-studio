type Row = Record<string, unknown>;
const record = (v: unknown): v is Row => !!v && typeof v === 'object' && !Array.isArray(v);
const quote = (v: unknown) => JSON.stringify(v);
const field = (name: string) =>
  name.replace(/[^A-Za-z0-9_]/g, '_').replace(/^(\d|__)/, 'field_$1') || 'field';
const capitalize = (name: string) =>
  'Field' + field(name).replace(/(^|_)([a-z])/g, (_, p, c) => c.toUpperCase());
function unique(base: string, names: Set<string>) {
  let candidate = base,
    i = 2;
  while (names.has(candidate)) candidate = base + i++;
  names.add(candidate);
  return candidate;
}
function columns(rows: Row[]) {
  const keys = [...new Set(rows.flatMap((row) => Object.keys(row)))];
  if (!keys.length || keys.length > 256 || keys.length * rows.length > 100000)
    throw Error('Use 1–256 fields and fewer than 100,000 cells per table.');
  return keys.map((key) => {
    const values = rows.map((r) => (Object.hasOwn(r, key) ? r[key] : null));
    const defined = values.filter((x) => x != null);
    return { key, values: defined, required: defined.length === rows.length };
  });
}
function kind(values: unknown[]) {
  const kinds = new Set(values.map((v) => (record(v) ? 'object' : Array.isArray(v) ? 'list' : typeof v)));
  if (kinds.size !== 1) return 'mixed';
  if (values.every(Number.isSafeInteger)) return 'integer';
  return [...kinds][0];
}

export function schema(data: unknown, format: string, inserts: boolean) {
  const rows = Array.isArray(data) ? data : [data];
  if (!rows.length || !rows.every(record)) throw Error('Enter an object or a non-empty array of objects.');
  if (format === 'mysql') {
    const cols = columns(rows),
      names = new Set<string>();
    function identifier(k: string) {
      if (!k.trim() || k.length > 64 || /[\u0000-\u001f]| $/u.test(k) || names.has(k.toLowerCase()))
        throw Error('Use distinct column names of 1–64 characters without trailing spaces.');
      names.add(k.toLowerCase());
      return '\x60' + k.replaceAll('\x60', '\x60\x60') + '\x60';
    }
    const fields = cols.map((c) => identifier(c.key));
    const types = cols.map(
      (c) =>
        (
          ({ integer: 'BIGINT', number: 'DOUBLE', string: 'LONGTEXT', boolean: 'BOOLEAN' }) as Record<
            string,
            string
          >
        )[kind(c.values)] || 'JSON',
    );
    const def = cols
      .map((c, i) => '  ' + fields[i] + ' ' + types[i] + (c.required ? ' NOT NULL' : ' NULL'))
      .join(',\n');
    const create = 'CREATE TABLE records (\n' + def + '\n) DEFAULT CHARSET=utf8mb4;';
    if (!inserts) return create;
    // Hex literals keep both SQL modes safe, even with arbitrary quotes and backslashes.
    function literal(value: unknown, i: number) {
      if (value == null) return 'NULL';
      if (types[i] !== 'JSON' && typeof value !== 'string') return String(value);
      const text = types[i] === 'JSON' ? quote(value) : String(value);
      const hex = Array.from(new TextEncoder().encode(text), (n) => n.toString(16).padStart(2, '0')).join('');
      const string = "CONVERT(X'" + hex + "' USING utf8mb4)";
      return types[i] === 'JSON' ? 'CAST(' + string + ' AS JSON)' : string;
    }
    return (
      create +
      '\n\nINSERT INTO records (' +
      fields.join(', ') +
      ') VALUES\n' +
      rows
        .map(
          (row) =>
            '  (' +
            cols.map(({ key }, i) => literal(Object.hasOwn(row, key) ? row[key] : null, i)).join(', ') +
            ')',
        )
        .join(',\n') +
      ';'
    );
  }
  const go = format === 'go',
    gql = format === 'graphql';
  const definitions: string[] = [],
    names = new Set<string>();
  let mixed = false;
  const type = (items: unknown[], base: string): string => {
    const t = kind(items);
    if (t === 'object') {
      const name = unique(base, names);
      const fields = new Set<string>();
      const content = columns(items as Row[])
        .map(({ key, values, required }) => {
          const prop = unique(go ? capitalize(key) : field(key), fields);
          const nested = type(values, name + capitalize(key));
          if (go) {
            if (/[,"]|[\x00-\x1f\\]|^-$/u.test(key) || !key)
              throw Error(
                'A JSON key cannot be represented by a Go encoding/json tag. Rename it before generating.',
              );
            return '  ' + prop + ' ' + (required ? '' : '*') + nested + ' ' + quote('json:' + quote(key));
          }
          if (gql)
            return (
              (prop !== key ? '  # JSON key ' + quote(key) + '\n' : '') +
              '  ' +
              prop +
              ': ' +
              nested +
              (required ? '!' : '')
            );
          if (/^[\x24]|[.\0]/.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key))
            throw Error('Rename keys that are reserved or unsafe in MongoDB.');
          return '  ' + quote(key) + ': { type: ' + nested + ', required: ' + required + ' }';
        })
        .join(go || gql ? '\n' : ',\n');
      if (go) definitions.push('type ' + name + ' struct {\n' + content + '\n}');
      if (gql) definitions.push('type ' + name + ' {\n' + content + '\n}');
      if (!go && !gql)
        definitions.push(
          'const ' + name + ' = new Schema({\n' + content + '\n}, { _id: ' + (name === 'RecordData') + ' });',
        );
      return name;
    }
    if (t === 'list') {
      const flat = items.flat().filter((v) => v != null);
      const item = type(flat, base + 'Item');
      return go ? '[]' + item : '[' + item + ']';
    }
    const scalar: Record<string, string[]> = {
      boolean: ['bool', 'Boolean', 'Boolean'],
      string: ['string', 'String', 'String'],
      integer: ['int64', items.every((v) => Math.abs(Number(v)) <= 2147483647) ? 'Int' : 'Float', 'Number'],
      number: ['float64', 'Float', 'Number'],
    };
    if (!scalar[t]) mixed = true;
    return (scalar[t] || ['any', 'JSON', 'Schema.Types.Mixed'])[go ? 0 : gql ? 1 : 2];
  };
  type(rows, 'RecordData');
  if (go) return 'package records\n\n' + definitions.join('\n\n');
  if (gql) return (mixed ? 'scalar JSON\n\n' : '') + definitions.join('\n\n');
  return (
    'import { Schema } from "mongoose";\n\n' + definitions.join('\n\n') + '\n\nexport default RecordData;'
  );
}
