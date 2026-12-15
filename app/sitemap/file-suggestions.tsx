import { useEffect, useState } from 'react';
import { FilePlus2, ArrowUpRight } from 'lucide-react';
import { activateHandoff, putHandoff } from '@/lib/file-handoff';

function suggestions(files: File[]): string[][] {
  if (!files.length) return [];
  if (files.every((file) => /\.pdf$/i.test(file.name))) {
    if (files.length === 1)
      return [
        ['Compress PDF', '/tools/compress-pdf'],
        ['Edit PDF', '/tools/edit-pdf-text'],
        ['Split PDF', '/tools/split-pdf'],
        ['PDF Inspector', '/tools/pdf-inspector'],
      ];
    const actions = [['Merge PDFs', '/tools/merge-pdf']];
    if (files.length === 2) actions.push(['Compare PDFs', '/tools/compare-pdfs']);
    return actions;
  }
  if (files.length === 1 && /\.(png|jpe?g|webp)$/i.test(files[0].name)) {
    const jpeg = /\.jpe?g$/i.test(files[0].name);
    return [
      ['Resize image', '/lab/image-resizer'],
      ['Compress image', '/lab/image-compressor'],
      jpeg ? ['Convert to PNG', '/lab/jpg-to-png'] : ['Convert to JPG', '/lab/png-to-jpg'],
    ];
  }
  return [];
}
export function FileSuggestions({ remember }: { remember: (href: string) => void }) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const reset = () => setBusy(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);
  const actions = suggestions(files);
  async function open(href: string) {
    setBusy(true);
    try {
      const ticket = await putHandoff(files[0], href, files[0].type, files.slice(1));
      activateHandoff(ticket);
      remember(href);
      location.assign(href);
    } catch {
      setError('Transfer unavailable. Open the tool below and choose your files there.');
      setBusy(false);
    }
  }
  return (
    <section className="explore-intake" aria-label="File suggestions">
      <label>
        <FilePlus2 size={19} />
        Choose files
        <input
          type="file"
          multiple
          disabled={busy}
          accept=".pdf,.png,.jpg,.jpeg,.webp"
          onChange={(event) => {
            setFiles(Array.from(event.target.files ?? []));
            setError('');
            event.target.value = '';
          }}
        />
      </label>
      {!files.length ? (
        <small>Get suggestions for PDFs or a JPG, PNG or WebP image.</small>
      ) : (
        <>
          <span>{files.length} selected</span>
          <button
            disabled={busy}
            onClick={() => {
              setFiles([]);
              setError('');
            }}
          >
            Clear
          </button>
          <div aria-live="polite">
            {actions.length
              ? actions.map(([title, href]) => (
                  <button key={href} disabled={busy} onClick={() => void open(href)}>
                    {title}
                    <ArrowUpRight size={16} />
                  </button>
                ))
              : 'Choose PDFs together or one supported image.'}
          </div>
          {error && <p role="alert">{error}</p>}
        </>
      )}
    </section>
  );
}
