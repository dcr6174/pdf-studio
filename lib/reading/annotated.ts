import { PDFDocument, PDFHexString, degrees } from 'pdf-lib';
import type { PDFPageProxy } from 'pdfjs-dist';
import type { Book, Mark } from './model';
import { paintStroke } from './ink';

// Use the same PDF.js text layout as the original view so reflow selections can
// be anchored to their source text even when the page isn't mounted.
async function locate(page: PDFPageProxy, marks: Mark[]) {
  const result = new Map<string, number[][]>();
  const { TextLayer } = await import('pdfjs-dist');
  const layer = document.createElement('div'),
    viewport = page.getViewport({ scale: 1 });
  layer.className = 'reader-text-layer';
  Object.assign(layer.style, {
    position: 'fixed',
    left: '0',
    top: '0',
    visibility: 'hidden',
    pointerEvents: 'none',
    width: viewport.width + 'px',
    height: viewport.height + 'px',
  });
  layer.style.setProperty('--scale-factor', '1');
  document.body.appendChild(layer);
  try {
    const text = new TextLayer({ container: layer, viewport, textContentSource: page.streamTextContent() });
    await text.render();
    for (const br of layer.querySelectorAll('br')) br.replaceWith(document.createTextNode('\n'));
    const walker = document.createTreeWalker(layer, NodeFilter.SHOW_TEXT);
    const nodes: { start: number; end: number; node: Node }[] = [];
    let offset = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const end = offset + (node.nodeValue?.length ?? 0);
      nodes.push({ start: offset, end, node });
      offset = end;
    }
    const box = layer.getBoundingClientRect();
    for (const m of marks) {
      const a = nodes.find((o) => o.end > m.start),
        b = nodes.find((o) => o.end >= m.end);
      if (!a || !b || layer.textContent?.slice(m.start, m.end) !== m.quote) continue;
      const range = new Range();
      range.setStart(a.node, m.start - a.start);
      range.setEnd(b.node, m.end - b.start);
      const quads = Array.from(range.getClientRects())
        .filter((r) => r.height && r.width)
        .map((r) => {
          const l = r.left - box.left,
            t = r.top - box.top,
            right = r.right - box.left,
            bottom = r.bottom - box.top;
          return [l, t, right, bottom];
        });
      if (quads.length) result.set(m.id, quads);
    }
  } finally {
    layer.remove();
  }
  return result;
}

export async function annotatedPDF(book: Book, marks: Mark[]) {
  const pdf = book.pdf;
  if (!pdf) throw Error('A PDF is required');
  const output = await PDFDocument.load(await book.file.arrayBuffer(), { updateMetadata: false });
  let unplaced = 0;
  for (const n of new Set(marks.map((m) => m.page))) {
    const page = output.getPage(n),
      source = await pdf.getPage(n + 1);
    const viewport = source.getViewport({ scale: 1 });
    const { width, height } = viewport;
    const all = marks.filter((m) => m.page === n);
    const passages = all.filter((m) => m.quote);
    const locations = passages.length ? await locate(source, passages) : new Map<string, number[][]>();
    const context = output.context;
    const point = (x: number, y: number) => viewport.convertToPdfPoint(x, y);
    const bounds = (coords: number[]) => {
      const xs = coords.filter((_, i) => i % 2 === 0),
        ys = coords.filter((_, i) => i % 2 === 1);
      return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    };
    function note(m: Mark, label: string, x: number, y: number) {
      const l = Math.max(0, Math.min(x, width - 20)),
        t = Math.max(0, Math.min(y, height - 20));
      const item = context.obj({
        Type: 'Annot',
        Subtype: 'Text',
        Name: 'Note',
        Rect: bounds([...point(l, t), ...point(l + 20, t + 20)]),
        Contents: PDFHexString.fromText(label),
        T: PDFHexString.fromText('PDF Studio Reader'),
        NM: PDFHexString.fromText(m.id + '-note'),
        F: 4,
        C: [1, 0.84, 0.21],
      });
      page.node.addAnnot(context.register(item));
    }
    let noteCount = 0;
    for (const m of all) {
      const rects = locations.get(m.id);
      if (rects) {
        const quad = rects.flatMap(([l, t, r, b]) => [
          ...point(l, t),
          ...point(r, t),
          ...point(l, b),
          ...point(r, b),
        ]);
        const color = [1, 3, 5].map((i) => parseInt(m.color.slice(i, i + 2), 16) / 255);
        const item = context.obj({
          Type: 'Annot',
          Subtype:
            m.kind === 'underline' ? 'Underline' : m.kind === 'strikethrough' ? 'StrikeOut' : 'Highlight',
          Rect: bounds(quad),
          QuadPoints: quad,
          C: color,
          CA: 0.74,
          F: 4,
          NM: PDFHexString.fromText(m.id),
          Contents: PDFHexString.fromText(m.note || m.quote),
        });
        page.node.addAnnot(context.register(item));
      } else if (m.quote) unplaced++;
      if ((!rects && (m.note || m.quote)) || m.kind === 'bookmark' || m.drawing?.tool === 'Sticky note') {
        const anchor = m.drawing?.points[0];
        const content =
          [m.kind === 'bookmark' ? 'Bookmark' : '', m.note, m.quote].filter(Boolean).join('\n') || 'Note';
        note(
          m,
          content,
          anchor ? anchor.x * width : 12,
          anchor ? anchor.y * height : 12 + ((noteCount++ * 24) % Math.max(24, height - 40)),
        );
      }
    }
    const strokes = all.filter((m) => m.drawing && m.drawing.tool !== 'Sticky note');
    if (strokes.length) {
      const canvas = document.createElement('canvas');
      const scale = Math.min(3, Math.sqrt(6000000 / (width * height)), 6800 / width, 6800 / height);
      canvas.width = Math.ceil(width * scale);
      canvas.height = Math.ceil(height * scale);
      const ctx = canvas.getContext('2d')!;
      for (const m of strokes) paintStroke(ctx, m);
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(Error('Drawing export failed'))), 'image/png'),
      );
      const image = await output.embedPng(await blob.arrayBuffer());
      const [x, y] = point(0, height),
        [endX, endY] = point(width, height),
        [topX, topY] = point(0, 0);
      page.drawImage(image, {
        x,
        y,
        width: Math.hypot(endX - x, endY - y),
        height: Math.hypot(topX - x, topY - y),
        rotate: degrees(viewport.rotation),
      });
      canvas.width = canvas.height = 0;
    }
  }
  const bytes = await output.save();
  return { blob: new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), unplaced };
}
