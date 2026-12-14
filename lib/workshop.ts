import { parseDocument, stringify, isMap, isScalar, visit } from 'yaml';
import { stringify as toml } from 'smol-toml';
import { format } from 'sql-formatter';
import { parseFragment, type DefaultTreeAdapterMap } from 'parse5';
import { DOMParser } from '@xmldom/xmldom';
import type { WorkshopRequest, WorkshopResult } from './workshop-catalog';
import { schema } from './workshop-schema.ts';

const pretty = (v: unknown) => JSON.stringify(v, null, 2);
function validate(value: unknown, depth = 0) {
  if (depth > 32) throw Error('Use at most 32 levels of nesting.');
  if (
    typeof value === 'number' &&
    (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value)))
  )
    throw Error('Quote large numbers as strings to preserve precision.');
  if (typeof value === 'object' && value !== null)
    for (const v of Object.values(value)) validate(v, depth + 1);
}
function php(v: unknown, depth = 0): string {
  if (typeof v === 'string') return "'" + v.replaceAll('\\', '\\\\').replaceAll("'", "\\'") + "'";
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  const indent = '  '.repeat(depth);
  const rows = Object.entries(v).map(
    ([k, x]) => indent + '  ' + (Array.isArray(v) ? '' : php(k) + ' => ') + php(x, depth + 1),
  );
  return rows.length ? '[\n' + rows.join(',\n') + '\n' + indent + ']' : '[]';
}
function xml(value: unknown, tag = 'root', attr = '', depth = 0): string {
  function escape(s: string) {
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/u.test(s) || /[\ud800-\udfff]/u.test(s))
      throw Error('Remove characters unsupported in XML 1.0.');
    return s
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll('\r', '&#13;')
      .replaceAll('\n', '&#10;')
      .replaceAll('\t', '&#9;');
  }
  const pad = '  '.repeat(depth);
  const kind = Array.isArray(value) ? 'array' : value === null ? 'null' : typeof value;
  const body =
    value != null && typeof value === 'object'
      ? '\n' +
        Object.entries(value)
          .map(([key, x]) =>
            Array.isArray(value)
              ? xml(x, 'item', '', depth + 1)
              : xml(x, 'field', ' name="' + escape(key) + '"', depth + 1),
          )
          .join('\n') +
        '\n' +
        pad
      : escape(String(value ?? ''));
  return pad + '<' + tag + attr + ' type="' + kind + '">' + body + '</' + tag + '>';
}
function readXML(input: string) {
  if (/<!DOCTYPE|<!ENTITY/i.test(input)) throw Error('Remove the document type and entity declarations.');
  let invalid = false;
  const doc = new DOMParser({
    errorHandler: () => {
      invalid = true;
    },
  }).parseFromString(input, 'application/xml');
  if (
    invalid ||
    !doc.documentElement ||
    Array.from(doc.childNodes).filter((n) => n.nodeType === 1).length !== 1
  )
    throw Error('Enter one well-formed XML document.');
  function read(el: Element, depth: number): unknown {
    if (depth > 32) throw Error('XML nesting exceeds 32 levels.');
    return {
      name: el.tagName,
      attributes: Object.fromEntries(Array.from(el.attributes).map((a) => [a.name, a.value])),
      children: Array.from(el.childNodes)
        .filter((n) => [1, 3, 4].includes(n.nodeType))
        .map((n) => (n.nodeType === 1 ? read(n as Element, depth + 1) : n.nodeValue)),
    };
  }
  return pretty(read(doc.documentElement, 0));
}
function jsx(input: string) {
  const attributes: Record<string, string> = {
    class: 'className',
    for: 'htmlFor',
    tabindex: 'tabIndex',
    readonly: 'readOnly',
    maxlength: 'maxLength',
    colspan: 'colSpan',
    rowspan: 'rowSpan',
    autocomplete: 'autoComplete',
    srcset: 'srcSet',
    crossorigin: 'crossOrigin',
    autofocus: 'autoFocus',
    contenteditable: 'contentEditable',
    charset: 'charSet',
    httpEquiv: 'httpEquiv',
  };
  const voids = 'area base br col embed hr img input link meta param source track wbr'.split(' ');
  function emit(n: DefaultTreeAdapterMap['childNode'], depth: number): string {
    if (depth > 32) throw Error('Use at most 32 nesting levels.');
    if ('value' in n) return '{' + JSON.stringify(n.value) + '}';
    if (!('tagName' in n) || /^(script|style|iframe|object|embed|template|link|base|meta)$/i.test(n.tagName))
      return '';
    const values = n.attrs
      .filter((a) => !/^on|^srcdoc$/i.test(a.name) && !/^\s*javascript:/i.test(a.value))
      .map(({ name, value }) => {
        if (!/^[a-zA-Z_][\w-]*$/.test(name)) throw Error('Unsupported JSX attribute name.');
        if (name === 'style') {
          const styles = value
            .split(';')
            .filter((d) => d.trim())
            .map((d) => {
              const index = d.indexOf(':');
              if (index <= 0) throw Error('Use simple name and value pairs in inline styles.');
              let property = d.slice(0, index).trim();
              if (!property.startsWith('--'))
                property = property.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
              return [property, d.slice(index + 1).trim()];
            });
          return 'style={' + JSON.stringify(Object.fromEntries(styles)) + '}';
        }
        const prop = Object.hasOwn(attributes, name) ? attributes[name] : name;
        if (/^(disabled|required|readOnly|autoFocus|checked|selected|multiple|hidden)$/.test(prop))
          return prop;
        return prop + '={' + JSON.stringify(value) + '}';
      });
    const start = '<' + [n.tagName, ...values].join(' ');
    return voids.includes(n.tagName)
      ? start + ' />'
      : start + '>' + n.childNodes.map((c) => emit(c, depth + 1)).join('') + '</' + n.tagName + '>';
  }
  return (
    '<>\n' +
    parseFragment(input)
      .childNodes.map((n) => emit(n, 0))
      .join('') +
    '\n</>'
  );
}
function regex({ pattern, flags, source }: WorkshopRequest): WorkshopResult {
  if (!pattern || pattern.length > 2048 || !/^[gimsuy]*$/.test(flags))
    throw Error('Enter a pattern up to 2,048 characters with standard JavaScript flags.');
  const re = new RegExp(pattern, flags);
  const ranges: [number, number][] = [];
  const matches = [];
  const all = flags.includes('g') ? source.matchAll(re) : [re.exec(source)];
  for (const m of all) {
    if (!m) continue;
    const start = m.index ?? 0;
    ranges.push([start, start + m[0].length]);
    matches.push({ start, text: m[0], captures: m.slice(1), named: m.groups });
    if (matches.length === 500) break;
  }
  return { output: pretty(matches), ranges };
}
function lorem(count: number, unit: string) {
  if (!Number.isInteger(count) || count < 1 || count > 500) throw Error('Choose a quantity from 1 to 500.');
  const text =
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed ut perspiciatis unde omnis iste natus error sit voluptatem. Aenean euismod magna non neque auctor, sed dictum erat efficitur. Nulla facilisi, curabitur cursus dolor ut sem interdum. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.';
  const parts =
    unit === 'paragraphs'
      ? [text]
      : unit === 'sentences'
        ? text.split('. ').map((x) => x.replace(/\.$/, '') + '.')
        : text.replace(/[,.]/g, '').split(' ');
  return Array.from({ length: count }, (_, i) => parts[i % parts.length]).join(
    unit === 'paragraphs' ? '\n\n' : ' ',
  );
}
export function transform(request: WorkshopRequest): WorkshopResult {
  const { slug, source, dialect, unit, inserts } = request;
  if (!source.trim()) throw Error('Add input or load an example first.');
  if (source.length > 120000) throw Error('Use fewer than 120,000 characters per run.');
  if (slug === 'regex-tester') return regex(request);
  if (slug === 'lorem-ipsum') return { output: lorem(Number(source), unit) };
  if (slug === 'sql-formatter') {
    if (dialect !== 'mysql' && dialect !== 'postgresql' && dialect !== 'sqlite' && dialect !== 'sql')
      throw Error('Choose a supported SQL dialect.');
    return { output: format(source, { language: dialect, keywordCase: 'upper' }) };
  }
  if (slug === 'html-to-jsx') return { output: jsx(source) };
  if (slug === 'xml-to-json') return { output: readXML(source) };
  if (slug === 'yaml-to-json') {
    const doc = parseDocument(source, { schema: 'core', uniqueKeys: true });
    if (doc.errors.length || doc.warnings.length)
      throw Error(
        'Check YAML syntax, indentation and tags at line ' +
          (doc.errors[0]?.linePos?.[0]?.line || doc.warnings[0]?.linePos?.[0]?.line || 1) +
          '.',
      );
    visit(doc, (_, node) => {
      if (node && typeof node === 'object' && 'tag' in node && node.tag)
        throw Error('Explicit YAML tags are unsupported.');
      if (isMap(node) && node.items.some((p) => !isScalar(p.key) || typeof p.key.value !== 'string'))
        throw Error('Provide string keys for JSON objects.');
    });
    const data = doc.toJS({ maxAliasCount: 0 });
    validate(data);
    return { output: pretty(data) };
  }
  const value: unknown = JSON.parse(source);
  validate(value);
  switch (slug) {
    case 'json-to-toml':
      if (!value || Array.isArray(value) || typeof value !== 'object')
        throw Error('TOML requires an object at the root.');
      JSON.stringify(value, (_, v) => {
        if (v === null) throw Error('Replace null values before exporting TOML.');
        return v;
      });
      return { output: toml(value) };
    case 'json-to-yaml':
      return { output: stringify(value, { defaultStringType: 'QUOTE_DOUBLE', lineWidth: 0 }) };
    case 'json-to-xml':
      return { output: xml(value) };
    case 'json-to-php':
      return { output: '<?php\nreturn ' + php(value) + ';\n' };
    case 'json-to-javascript':
      return {
        output:
          'const data = JSON.parse(' +
          JSON.stringify(JSON.stringify(value)).replaceAll('<', '\\u003c') +
          ');\n',
      };
    default:
      return { output: schema(value, slug.slice(8), inserts) };
  }
}
