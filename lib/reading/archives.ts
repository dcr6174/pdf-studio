import JSZip from 'jszip';
import { readZipManifest } from '../zip-manifest-compare';
import { leaf, markup, paginate, picture } from './content';
import { MB, pictures } from './formats';
import type { Block, Leaf } from './model';

class DamagedEntry extends Error {}
type Stream = {
  on(event: 'data', cb: (bytes: Uint8Array) => void): Stream;
  on(event: 'error' | 'end', cb: () => void): Stream;
  resume(): void;
  pause(): void;
};
const natural = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true });
const all = (doc: Document | Element, tag: string) => Array.from(doc.getElementsByTagNameNS('*', tag));
const attr = (el: Element, key: string) => Array.from(el.attributes).find((a) => a.localName === key)?.value;
function resolveLocal(parent: string, ref: string) {
  if (!ref || /^[a-z]+:|^\/|\\/i.test(ref)) return '';
  const parts = parent.split('/').slice(0, -1);
  for (const part of decodeURIComponent(ref.split(/[?#]/)[0]).split('/')) {
    if (part === '..') {
      if (!parts.length) return '';
      parts.pop();
    } else if (part && part !== '.') parts.push(part);
  }
  return parts.join('/');
}
export async function archive(file: File, format: string, urls: string[], signal: AbortSignal) {
  const { entries } = await readZipManifest(file);
  if (entries.some((e) => e.bytes > 32 * MB) || entries.reduce((n, e) => n + e.bytes, 0) > 160 * MB)
    throw Error('This archive expands beyond the 32 MB per item or 160 MB total limit.');
  const sizes = new Map(entries.map((e) => [e.path, e.bytes]));
  const names = [...sizes.keys()];
  const required: Record<string, string> = {
    epub: 'META-INF/container.xml',
    docx: 'word/document.xml',
    odt: 'content.xml',
    xlsx: 'xl/workbook.xml',
    pptx: 'ppt/presentation.xml',
  };
  if (required[format] && !sizes.has(required[format]))
    throw Error(
      'Missing ' + format.toUpperCase() + ' document structure. Check the file type or choose another copy.',
    );
  const zip = await JSZip.loadAsync(file);
  let warning: string | undefined;
  let remaining = 160 * MB,
    xmlBudget = 24 * MB,
    cellBudget = 4000000;
  async function read(path: string) {
    signal.throwIfAborted();
    const size = sizes.get(path),
      entry = zip.file(path);
    if (size === undefined || !entry || entry.unsafeOriginalName !== path)
      throw Error('This document is missing a required part or has an ambiguous name.');
    remaining -= size;
    if (remaining < 0) throw Error('Document extraction limit reached.');
    return new Promise<Uint8Array>((resolve, reject) => {
      const result = new Uint8Array(size);
      let at = 0;
      const stream = (entry as typeof entry & { internalStream(type: 'uint8array'): Stream }).internalStream(
        'uint8array',
      );
      const fail = () => {
        stream.pause();
        reject(new DamagedEntry('A compressed entry is damaged or too large.'));
      };
      stream
        .on('data', (chunk) => {
          if (signal.aborted || at + chunk.length > size) {
            fail();
            return;
          }
          result.set(chunk, at);
          at += chunk.length;
        })
        .on('error', fail)
        .on('end', () => (at === size ? resolve(result) : fail()))
        .resume();
    });
  }
  async function text(path: string) {
    xmlBudget -= sizes.get(path) ?? 0;
    if (xmlBudget < 0) throw Error('This document contains more than 24 MB of markup.');
    return new TextDecoder().decode(await read(path));
  }
  async function xml(path: string) {
    const raw = await text(path);
    if (/<!DOCTYPE|<!ENTITY/i.test(raw)) throw Error('External document definitions are not supported.');
    const doc = new DOMParser().parseFromString(raw, 'application/xml');
    if (doc.querySelector('parsererror')) throw Error('Malformed document structure.');
    return doc;
  }
  const images = new Map<string, string>();
  async function image(path: string) {
    if (!sizes.has(path) || !pictures.test(path)) return;
    if (!images.has(path)) images.set(path, picture(await read(path), path, urls).image);
    return images.get(path);
  }
  let title = '',
    author = '';
  const pages: Leaf[] = [];
  if (format === 'cbz') {
    for (const path of names.filter((n) => pictures.test(n) && !n.startsWith('__MACOSX/')).sort(natural)) {
      let data: Uint8Array | undefined;
      try {
        data = await read(path);
        pages.push({ ...leaf(path.split('/').at(-1)!, []), ...picture(data, path, urls) });
      } catch (error) {
        signal.throwIfAborted();
        // Skip only a damaged stream or unsupported picture. Keep path and archive limits fatal.
        if (!data && !(error instanceof DamagedEntry)) throw error;
        // Keep page numbers stable without attempting to decode invalid pixels.
        pages.push(
          leaf('Unreadable image', [
            { kind: 'p', text: 'Image unavailable. This page is damaged or exceeds the image limits.' },
          ]),
        );
        warning = 'Some comic pages could not be decoded. Other pages are still available.';
      }
    }
    if (!pages.some((p) => p.image))
      throw Error('No readable images in this CBZ. Choose a comic containing PNG, JPEG or WebP pages.');
  } else if (format === 'epub') {
    if (sizes.has('META-INF/encryption.xml'))
      throw Error('This EPUB contains encrypted resources. Choose a DRM-free, unencrypted EPUB.');
    const container = await xml('META-INF/container.xml');
    const opf = all(container, 'rootfile')[0]?.getAttribute('full-path');
    if (!opf) throw Error('Missing EPUB package.');
    const doc = await xml(opf);
    title = all(doc, 'title')[0]?.textContent ?? '';
    author = all(doc, 'creator')[0]?.textContent ?? '';
    const items = new Map(
      all(doc, 'item').map((el) => [el.id, resolveLocal(opf, el.getAttribute('href') ?? '')]),
    );
    const navNames = new Map<string, { name: string; depth: number }>();
    const navItem = all(doc, 'item').find((el) =>
      el.getAttribute('properties')?.split(/\s+/).includes('nav'),
    );
    const tocPath =
      items.get(navItem?.id ?? '') ||
      items.get(all(doc, 'spine')[0]?.getAttribute('toc') ?? '') ||
      items.get(
        all(doc, 'item').find((el) => el.getAttribute('media-type') === 'application/x-dtbncx+xml')?.id ?? '',
      );
    if (tocPath && sizes.has(tocPath)) {
      try {
        const raw = (await text(tocPath)).replace(/<!DOCTYPE[^>]*>/i, '');
        if (!/<!ENTITY/i.test(raw)) {
          const tree = new DOMParser().parseFromString(raw, 'application/xml');
          const toc =
            all(tree, 'nav').find((n) => attr(n, 'type') === 'toc' || n.getAttribute('role') === 'doc-toc') ??
            all(tree, 'navMap')[0] ??
            all(tree, 'nav')[0];
          if (toc)
            for (const el of [...all(toc, 'a'), ...all(toc, 'navPoint')]) {
              const link = el.getAttribute('href') || all(el, 'content')[0]?.getAttribute('src') || '';
              const name = (el.localName === 'a' ? el : all(el, 'navLabel')[0])?.textContent
                ?.replace(/\s+/g, ' ')
                .trim();
              const target = resolveLocal(tocPath, link);
              let depth = 0;
              for (let node = el.parentElement; node && node !== toc; node = node.parentElement)
                if (['ol', 'navPoint'].includes(node.localName)) depth++;
              if (name && target && !navNames.has(target))
                navNames.set(target, {
                  name: name.slice(0, 140),
                  depth: Math.max(0, Math.min(3, depth - (el.localName === 'a' ? 1 : 0))),
                });
            }
        }
      } catch {
        /* A missing navigation resource need not prevent reading the spine. */
      }
    }
    if (all(doc, 'itemref').length > 3000) throw Error('Choose an EPUB with fewer sections.');
    const destinations = new Map<string, number>();
    const chapters: { path: string; first: number; last: number }[] = [];
    for (const part of all(doc, 'itemref')) {
      const path = items.get(part.getAttribute('idref') ?? '');
      if (!path) throw Error('An EPUB chapter is missing.');
      const blocks = markup(await text(path));
      for (const b of blocks) if (b.src) b.src = await image(resolveLocal(path, b.src));
      const chapter = paginate(blocks.filter((b) => b.kind !== 'image' || b.src));
      chapter.forEach((p, i) => {
        if (/^Section \d+$/.test(p.label)) p.label = 'Section ' + (pages.length + i + 1);
      });
      if (chapter[0]) {
        const info = navNames.get(path);
        chapter[0].chapter = info?.name || blocks.find((b) => b.kind === 'h2')?.text.slice(0, 140);
        chapter[0].depth = info?.depth ?? 0;
      }
      if (chapter.length) {
        destinations.set(path, pages.length);
        chapters.push({ path, first: pages.length, last: pages.length + chapter.length });
        chapter.forEach((p, i) => {
          for (const block of p.blocks)
            for (const id of block.ids ?? []) destinations.set(path + '#' + id, pages.length + i);
        });
      }
      pages.push(...chapter);
    }
    for (const { path, first, last } of chapters) {
      for (let i = first; i < last; i++)
        for (const block of pages[i].blocks)
          for (const run of block.runs ?? []) {
            if (!run.href || /^[a-z][a-z0-9+.-]*:/i.test(run.href)) continue;
            try {
              const [file, hash] = run.href.split('#', 2);
              const dest = file ? resolveLocal(path, file) : path;
              run.target =
                destinations.get(dest + '#' + decodeURIComponent(hash ?? '')) ?? destinations.get(dest);
            } catch {
              /* Invalid references remain text. */
            }
            run.href = undefined;
          }
    }
  } else if (format === 'docx' || format === 'odt') {
    const word = format === 'docx',
      path = word ? 'word/document.xml' : 'content.xml';
    const doc = await xml(path),
      blocks: Block[] = [];
    const rels = 'word/_rels/document.xml.rels';
    const targets = new Map<string, string>();
    if (word && sizes.has(rels))
      for (const el of all(await xml(rels), 'Relationship')) {
        if (el.getAttribute('TargetMode') !== 'External')
          targets.set(el.getAttribute('Id') ?? '', el.getAttribute('Target') ?? '');
      }
    for (const p of all(doc, '*').filter((el) => el.localName === 'p' || el.localName === 'h')) {
      if (word && p.parentElement?.localName === 'tc') {
        const row = p.parentElement.parentElement;
        if (row && all(row, 'p')[0] === p) {
          const cells = Array.from(row.children)
            .filter((c) => c.localName === 'tc')
            .map((c) =>
              all(c, 'p')
                .map((item) =>
                  all(item, 't')
                    .map((t) => t.textContent)
                    .join(''),
                )
                .join(' '),
            );
          blocks.push({
            kind: 'p',
            cells,
            text: cells.join('\t'),
            heading: all(row, 'tblHeader').length > 0,
          });
        }
        continue;
      }
      const value = word
        ? all(p, 't')
            .map((t) => t.textContent)
            .join('')
        : p.textContent;
      const heading =
        p.localName === 'h' ||
        /heading|title/i.test(
          all(p, 'pStyle')
            .map((el) => attr(el, 'val'))
            .join(''),
        );
      if (value?.trim()) {
        const runs: NonNullable<Block['runs']> = [];
        let start = 0;
        if (word)
          for (const text of all(p, 't')) {
            const end = start + (text.textContent?.length ?? 0);
            const bold = text.parentElement && all(text.parentElement, 'b')[0];
            if (bold && !['0', 'false', 'off'].includes(attr(bold, 'val') ?? ''))
              runs.push({ start, end, bold: true });
            start = end;
          }
        blocks.push({ kind: heading ? 'h2' : 'p', text: value, runs });
      }
      for (const el of all(p, word ? 'blip' : 'image')) {
        const ref = word ? targets.get(attr(el, 'embed') ?? '') : attr(el, 'href');
        const src = await image(resolveLocal(path, ref ?? ''));
        if (src) blocks.push({ kind: 'image', src, text: '' });
      }
    }
    pages.push(...paginate(blocks));
  } else if (format === 'pptx') {
    for (const path of names.filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n)).sort(natural)) {
      const doc = await xml(path);
      const lines = all(doc, 'p')
        .map((p) =>
          all(p, 't')
            .map((t) => t.textContent)
            .join(''),
        )
        .filter(Boolean);
      if (lines.length)
        pages.push(
          leaf(
            'Slide ' + path.match(/\d+/)?.[0],
            lines.map((text, i) => ({ kind: i ? 'p' : 'h2', text })),
          ),
        );
    }
  } else if (format === 'xlsx') {
    const strings = 'xl/sharedStrings.xml';
    const shared = sizes.has(strings) ? all(await xml(strings), 'si').map((el) => el.textContent) : [];
    for (const path of names.filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n)).sort(natural)) {
      const doc = await xml(path);
      const blocks: Block[] = all(doc, 'row').map((row) => ({
        kind: 'pre',
        text: all(row, 'c')
          .map((c) => {
            const value = all(c, 'v')[0]?.textContent ?? all(c, 'is')[0]?.textContent ?? '';
            const cell =
              (c.getAttribute('r') ?? '') +
              '  ' +
              (c.getAttribute('t') === 's' ? (shared[Number(value)] ?? '') : value);
            cellBudget -= cell.length + 5;
            if (cellBudget < 0) throw Error('Too much expanded spreadsheet text.');
            return cell;
          })
          .join('     '),
      }));
      pages.push(...paginate(blocks, 'Sheet ' + path.match(/\d+/)?.[0] + ' · Part'));
    }
  }
  return { title, author, pages, warning };
}
