import type { PDFDocumentProxy } from 'pdfjs-dist';

// Never send document bytes to a print service. Render original pages independently
// of the virtualized screen, current theme, zoom and annotation overlays.
export async function printOriginal(pdf: PDFDocumentProxy) {
  const popup = window.open('', '_blank');
  if (!popup) throw Error('Allow the print window or download the original PDF to print it.');
  popup.opener = null;
  const doc = popup.document;
  doc.title = 'PDF Studio · Print original';
  const style = doc.createElement('style');
  style.textContent =
    'body{margin:0;font:16px system-ui}section{padding:1rem}img{display:block;width:100%;height:100vh;object-fit:contain;break-inside:avoid}img+img{break-before:page}@media print{section{display:none}}';
  doc.head.appendChild(style);
  const status = doc.createElement('section');
  doc.body.appendChild(status);
  const canvas = doc.createElement('canvas');
  try {
    // Bound the retained print preview separately from the interactive render queue.
    if (pdf.numPages > 150)
      throw Error('For large files, download the original and print it in your PDF viewer.');
    for (let i = 1; i <= pdf.numPages; i++) {
      if (popup.closed) return;
      status.textContent = 'Preparing page ' + i + ' of ' + pdf.numPages + '… Close this window to cancel.';
      const page = await pdf.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const pixels = Math.min(3000000, 90000000 / pdf.numPages);
      const scale = Math.min(
        2.5,
        Math.sqrt(pixels / (base.width * base.height)),
        6000 / Math.max(base.width, base.height),
      );
      const viewport = page.getViewport({ scale });
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      await page.render({ canvasContext: canvas.getContext('2d')!, viewport, intent: 'print' }).promise;
      if (popup.closed) return;
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('Could not prepare a print preview. Download the original PDF to print it.');
      if (popup.closed) return;
      const image = doc.createElement('img');
      image.alt = 'Page ' + i;
      // The preview owns these URLs. Closing it releases them.
      image.src = (popup as Window & typeof globalThis).URL.createObjectURL(blob);
      doc.body.appendChild(image);
      await image.decode();
    }
    status.textContent = 'Original PDF · ';
    const again = doc.createElement('button');
    again.textContent = 'Print';
    again.onclick = () => popup.print();
    status.appendChild(again);
    popup.focus();
    popup.print();
  } catch (e) {
    if (!popup.closed) {
      popup.close();
      throw Error(
        e instanceof Error && e.message.startsWith('For large')
          ? e.message
          : 'Printing failed. Download the original PDF to print it locally.',
      );
    }
  } finally {
    canvas.width = canvas.height = 0;
  }
}
