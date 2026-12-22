import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '@/lib/convert/engine';
import type { Format } from '@/lib/convert/formats';

function Media({ blob }: { blob: Blob }) {
  const [unsupported, setUnsupported] = useState(false);
  const bind = useCallback(
    (node: HTMLImageElement | HTMLAudioElement | HTMLVideoElement | null) => {
      if (!node) return;
      const url = URL.createObjectURL(blob);
      node.src = url;
      return () => {
        node.removeAttribute('src');
        URL.revokeObjectURL(url);
      };
    },
    [blob],
  );
  if (unsupported)
    return <small>Preview unavailable in this browser. Download and open in a compatible app.</small>;
  if (blob.type.startsWith('video/'))
    return (
      <video
        playsInline
        controls
        preload="metadata"
        onError={() => setUnsupported(true)}
        ref={bind}
        aria-label="Converted video"
      />
    );
  if (blob.type.startsWith('audio/'))
    return (
      <audio
        onError={() => setUnsupported(true)}
        controls
        preload="metadata"
        ref={bind}
        aria-label="Converted audio"
      />
    );
  // Local output must stay in this tab and cannot use a remote image optimizer.
  // eslint-disable-next-line @next/next/no-img-element
  return <img onError={() => setUnsupported(true)} ref={bind} alt="Converted image preview" loading="lazy" />;
}

function Page({ blob }: { blob: Blob }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [label, setLabel] = useState('Rendering first page…');
  useEffect(() => {
    let dead = false;
    let stop: (() => void) | undefined;
    const canvas = ref.current!;
    async function load() {
      const { renderer } = await import('@/lib/pdf-engine');
      if (dead) return;
      const pdf = await renderer(new Uint8Array(await blob.arrayBuffer()));
      try {
        if (dead) return;
        const page = await pdf.getPage(1);
        if (dead) return;
        const box = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: Math.min(750 / box.width, 460 / box.height) });
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        const task = page.render({ canvasContext: canvas.getContext('2d')!, viewport, background: '#fff' });
        stop = () => task.cancel();
        await task.promise;
        if (!dead) setLabel('Page 1 of ' + pdf.numPages);
      } finally {
        await pdf.destroy();
      }
    }
    void load().catch(() => {
      if (!dead) setLabel('Preview unavailable. Open the PDF in Reader.');
    });
    return () => {
      dead = true;
      stop?.();
      canvas.width = canvas.height = 0;
    };
  }, [blob]);
  return (
    <>
      <canvas ref={ref} aria-label="First page of the converted PDF" />
      <small>{label}</small>
    </>
  );
}

function Excerpt({ blob, word }: { blob: Blob; word: boolean }) {
  const [text, setText] = useState('Loading preview…');
  useEffect(() => {
    let dead = false;
    async function load() {
      if (!word) return (await blob.slice(0, 2048).text()).trim();
      const { default: JSZip } = await import('jszip');
      const archive = await JSZip.loadAsync(blob);
      const xml = await archive.file('word/document.xml')?.async('string');
      if (!xml) return '';
      const parts = xml.slice(0, 128000).match(/<w:t(?:\s[^>]*)?>[^<]*<\/w:t>/g);
      return (
        parts
          ?.map((v) => v.replace(/<[^>]*>/g, ''))
          .join(' ')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&amp;/g, '&')
          .trim() || 'Image-based document. Open in Reader to review the pages.'
      );
    }
    void load()
      .then((value) => {
        if (!dead) setText(value.slice(0, 1400));
      })
      .catch(() => {
        if (!dead) setText('Preview unavailable. Open the downloaded file to review it.');
      });
    return () => {
      dead = true;
    };
  }, [blob, word]);
  return <pre>{text}</pre>;
}

export function Preview({ result, format }: { result: Result; format: Format }) {
  const { blob, preview } = result;
  return (
    <div className="uc-preview" aria-label="Output preview" role="region">
      {Array.isArray(preview) ? (
        <table>
          <tbody>
            {preview.map((row, i) => (
              <tr key={i}>
                {row.map((text, k) => (
                  <td key={k}>{text}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      ) : preview instanceof Blob ? (
        <>
          <Media blob={preview} />
          <small>{result.name.endsWith('.zip') ? 'First image in ZIP' : 'Converted image preview'}</small>
        </>
      ) : format === 'pdf' ? (
        <Page blob={blob} />
      ) : blob.type.startsWith('image/') ||
        blob.type.startsWith('audio/') ||
        blob.type.startsWith('video/') ? (
        <Media blob={blob} />
      ) : (
        <Excerpt blob={blob} word={format === 'docx'} />
      )}
    </div>
  );
}
