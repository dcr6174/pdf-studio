import { render, type Loaded } from '@/lib/pdf-client';

// Compare corresponding rendered pages, never the PDF object stream or extracted text.
export async function comparePage(
  original: Loaded,
  revised: Loaded,
  page: number,
  signal: AbortSignal,
  preview: boolean,
) {
  const canvases: HTMLCanvasElement[] = [];
  try {
    for (const doc of [original, revised]) {
      if (page < doc.pages) canvases.push(await render(doc.bytes, page, 1.2, undefined, 0, signal));
    }
    signal.throwIfAborted();
    const [a, b] = canvases;
    const before = page < original.pages ? a : undefined;
    const after = page < revised.pages ? (b ?? a) : undefined;
    let changed = !b || a.width !== b.width || a.height !== b.height;
    let difference = '';
    if (b && !changed) {
      const ctx = a.getContext('2d')!;
      const other = b.getContext('2d')!;
      const output = preview ? document.createElement('canvas') : null;
      if (output) {
        output.width = a.width;
        output.height = a.height;
        canvases.push(output);
      }
      // Bound working memory even on large pages.
      for (let y = 0; y < a.height; y += 64) {
        const height = Math.min(64, a.height - y);
        const block = ctx.getImageData(0, y, a.width, height);
        const left = block.data,
          right = other.getImageData(0, y, a.width, height).data;
        for (let i = 0; i < left.length; i += 4) {
          const differs =
            Math.max(
              Math.abs(left[i] - right[i]),
              Math.abs(left[i + 1] - right[i + 1]),
              Math.abs(left[i + 2] - right[i + 2]),
            ) > 12;
          if (differs) changed = true;
          if (output) {
            const shade = 190 + Math.round(right[i] / 4);
            left[i] = differs ? 195 : shade;
            left[i + 1] = differs ? 18 : shade;
            left[i + 2] = differs ? 53 : shade;
          }
        }
        if (changed && !preview) break;
        output?.getContext('2d')?.putImageData(block, 0, y);
      }
      if (output) difference = output.toDataURL();
    }
    return {
      page,
      changed,
      difference,
      before: preview ? before?.toDataURL() : undefined,
      after: preview ? after?.toDataURL() : undefined,
      ratio: a.width / a.height,
    };
  } finally {
    for (const canvas of canvases) canvas.width = canvas.height = 0;
  }
}
