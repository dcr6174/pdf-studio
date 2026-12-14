import { imageSize } from 'image-size';
import { parse, type DefaultTreeAdapterTypes } from 'parse5';
import type { Leaf, Block } from './model';
import { MB } from './formats';

export function picture(bytes: Uint8Array, name: string, urls: string[]) {
  const actual = imageSize(bytes);
  const type = name.split('.').at(-1)?.toLowerCase().replace('jpeg', 'jpg');
  if (!['jpg', 'png', 'webp'].includes(actual.type ?? '') || type !== actual.type)
    throw Error('This image does not match its file extension.');
  const { width, height } = actual;
  if (
    !width ||
    !height ||
    width * height > 30000000 ||
    Math.max(width, height) > 16000 ||
    bytes.length > 30 * MB
  )
    throw Error('Use an image up to 30 megapixels and 30 MB.');
  const url = URL.createObjectURL(
    new Blob([new Uint8Array(bytes)], { type: 'image/' + (type === 'jpg' ? 'jpeg' : type) }),
  );
  urls.push(url);
  return { image: url, ratio: width / height };
}

export function leaf(label: string, blocks: Block[]): Leaf {
  return { label, blocks, text: blocks.map((b) => b.text).join('\n') };
}

export function paginate(blocks: Block[], label = 'Section') {
  const pages: Leaf[] = [];
  let part: Block[] = [],
    size = 0;
  function flush() {
    if (!part.length) return;
    const heading = part.find((b) => b.kind === 'h2')?.text;
    pages.push(leaf(heading?.slice(0, 90) || label + ' ' + (pages.length + 1), part));
    part = [];
    size = 0;
  }
  for (const block of blocks) {
    if (block.kind === 'h2' && size > 1300) flush();
    let text = block.text;
    do {
      if (size >= 5600 || part.length >= 160) flush();
      const split = text.lastIndexOf(' ', 5600);
      let take = text.length > 5600 ? (split > 3600 ? split : 5600) : text.length;
      if (take < text.length && /[\uD800-\uDBFF]/.test(text[take - 1])) take--;
      const offset = block.text.length - text.length;
      const runs = block.runs
        ?.filter((r) => r.start < offset + take && r.end > offset)
        .map((r) => ({ ...r, start: Math.max(0, r.start - offset), end: Math.min(take, r.end - offset) }));
      part.push({
        ...block,
        ids: offset ? undefined : block.ids,
        runs,
        cells: take === block.text.length ? block.cells : undefined,
        text: text.slice(0, take),
      });
      size += take;
      text = text.slice(take);
    } while (text);
  }
  flush();
  return pages;
}

export function paragraphs(text: string, pre = false): Block[] {
  const lines = text.replace(/\r\n?/g, '\n').split(pre ? /\n/ : /\n\s*\n/);
  if (lines.length > 100000) throw Error('This document has too many paragraphs.');
  if (pre) {
    const blocks: Block[] = [];
    for (let i = 0; i < lines.length; i += 40)
      blocks.push({ kind: 'pre', text: lines.slice(i, i + 40).join('\n') });
    return blocks;
  }
  return lines.filter((s) => s.trim()).map((s) => ({ kind: 'p', text: s.trim() }));
}

// Parse into plain data, never browser HTML. No scripts, stylesheet URLs,
// event handlers, frames, fetches or document-provided actions survive.
export function markup(source: string): Block[] {
  if (source.length > 4 * MB) throw Error('This chapter exceeds the 4 MB markup limit.');
  const blocks: Block[] = [];
  let buffer = '',
    kind: Block['kind'] = 'p';
  let ids: string[] = [],
    runs: NonNullable<Block['runs']> = [];
  let href: string | undefined,
    bold = false;
  let cells: string[] | undefined;
  let header = false;
  function flush() {
    const text = cells?.length ? cells.join('\t') : buffer.trimEnd();
    if (text) {
      blocks.push({ kind, text, ids, runs: cells ? undefined : runs, cells, heading: header });
      ids = [];
    }
    cells = undefined;
    header = false;
    runs = [];
    buffer = '';
  }
  function visit(node: DefaultTreeAdapterTypes.Node, depth: number) {
    if (depth > 100) throw Error('This document is nested too deeply.');
    if ('value' in node) {
      const start = buffer.length;
      let value = node.value;
      if (kind !== 'pre') {
        value = value.replace(/[ \t\r\n]+/g, ' ');
        if (!start || buffer.endsWith(' ')) value = value.trimStart();
      }
      buffer += value;
      if ((href || bold) && value) runs.push({ start, end: buffer.length, href, bold });
      return;
    }
    const tag = node.nodeName;
    if (
      [
        'script',
        'style',
        'head',
        'template',
        'noscript',
        'form',
        'object',
        'iframe',
        'audio',
        'video',
        'canvas',
      ].includes(tag)
    )
      return;
    const attribute = (name: string) =>
      'attrs' in node ? node.attrs.find((a) => a.name === name)?.value : undefined;
    const id = attribute('id') || (tag === 'a' && attribute('name'));
    if (id) {
      if (buffer.trim()) flush();
      ids.push(id);
    }
    if (tag === 'img' || tag === 'image') {
      flush();
      const src = 'attrs' in node ? node.attrs.find((a) => a.name === 'src' || a.name === 'href')?.value : '';
      if (src) blocks.push({ kind: 'image', src, text: '', ids });
      ids = [];
      return;
    }
    if (tag === 'br') {
      if (kind === 'pre') buffer += '\n';
      else flush();
      return;
    }
    if (tag === 'th' || tag === 'td') {
      cells ??= [];
      header ||= tag === 'th';
      buffer = '';
    }
    const previousLink = href,
      previousBold = bold;
    if (tag === 'a') href = attribute('href')?.trim();
    if (tag === 'strong' || tag === 'b') bold = true;
    const boundary = /^(h[1-6]|blockquote|div|p|pre|li|section|tr|article|header|footer|figure|main)$/.test(
      tag,
    );
    const prior = kind;
    if (boundary) {
      flush();
      if (/^h\d/.test(tag)) kind = 'h2';
      else if (tag === 'pre' || tag === 'li' || tag === 'blockquote') kind = tag;
    }
    if ('childNodes' in node) for (const child of node.childNodes) visit(child, depth + 1);
    if (tag === 'th' || tag === 'td') {
      cells?.push(buffer.trim());
      buffer = '';
    }
    href = previousLink;
    bold = previousBold;
    if (boundary) {
      flush();
      kind = prior;
    }
  }
  visit(parse(source), 0);
  flush();
  if (blocks.length > 50000) throw Error('Too many text blocks in this chapter.');
  return blocks;
}
