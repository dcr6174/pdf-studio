import { ExternalLink, Plus, RotateCcw } from 'lucide-react';
import { activateHandoff, putHandoff } from '@/lib/file-handoff';
import { isNativeApp } from '@/lib/app-bridge';
import { isSource, limits, type Format } from '@/lib/convert/formats';
import type { Result } from '@/lib/convert/engine';
import { readerExtensions } from '@/lib/reading/formats';

function toolsFor(format: Format) {
  const links: [string, string][] = [];
  if (readerExtensions.includes(format)) links.push(['Open in Reader', '/read']);
  if (format === 'pdf') links.push(['Edit PDF text', '/tools/edit-pdf-text']);
  if (['png', 'webp', 'jpg'].includes(format)) links.push(['Resize image', '/lab/image-resizer']);
  if (format === 'gif') links.push(['Extract frames', '/lab/gif-frame-extractor']);
  if (format === 'wav') links.push(['Trim audio', '/media/wav-trim']);
  return links;
}

export async function openConverterFile(file: File, path: string, notify: (message: string) => void, mime = file.type) {
  const native = isNativeApp();
  const tab = native ? window : window.open('about:blank', '_blank');
  if (!tab) {
    notify('Allow a new tab to open this tool. Your files are still in the converter.');
    return;
  }
  try {
    if (!native) tab.opener = null;
    const ticket = await putHandoff(file, path, mime);
    if (tab.closed) return;
    activateHandoff(ticket, tab.sessionStorage);
    if (native) tab.location.assign(path);
    else tab.location.replace(path);
  } catch {
    if (!native) tab.close();
    notify('Local transfer unavailable. Open the file again in the next tool.');
  }
}

export function NextTools({
  format,
  result,
  busy,
  again,
  chain,
  notify,
}: {
  format: Format;
  result: Result;
  busy: boolean;
  again: () => void;
  chain: (file: File) => void;
  notify: (message: string) => void;
}) {
  const file = () => new File([result.blob], result.name, { type: result.blob.type });
  const zip = result.name.endsWith('.zip');
  return (
    <div className="uc-next">
      <button className="uc-link" disabled={busy} onClick={again}>
        <RotateCcw size={15} />
        Convert again
      </button>
      {!zip && isSource(format) && result.blob.size <= limits[format] * 1024 * 1024 && (
        <button className="uc-link" disabled={busy} onClick={() => chain(file())}>
          <Plus size={16} />
          Use as input
        </button>
      )}
      {!zip &&
        toolsFor(format).map(([name, path]) => (
          <button key={path} className="uc-link" disabled={busy} onClick={() => void openConverterFile(file(), path, notify)}>
            {name}
            <ExternalLink size={14} />
          </button>
        ))}
    </div>
  );
}
