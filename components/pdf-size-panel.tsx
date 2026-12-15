import Link from '@/components/browser-link';
import { useState } from 'react';
import type { inspectPdfEncodedSizes } from '@/lib/pdf-resource-audits';
import { activateHandoff, putHandoff } from '@/lib/file-handoff';
type Sizes = ReturnType<typeof inspectPdfEncodedSizes>;
const labels: Record<keyof Sizes['categories'], string> = {
  images: 'Images',
  fontPrograms: 'Embedded fonts',
  pageContents: 'Page content',
  formResources: 'Reusable graphics',
  attachments: 'Attachments',
  other: 'Other streams',
};
export function SizePanel({ file, report }: { file: File; report?: Sizes }) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function compress() {
    setBusy(true);
    try {
      const path = '/tools/compress-pdf';
      const ticket = await putHandoff(file, path);
      activateHandoff(ticket);
      location.assign(ticket.path);
    } catch {
      setBusy(false);
      setFailed(true);
    }
  }
  const rows = report
    ? Object.entries(report.categories)
        .map(([key, value]) => ({ label: labels[key as keyof typeof labels], bytes: value.bytes }))
        .concat({ label: 'Document structure', bytes: report.otherFileBytes })
        .filter((row) => row.bytes > 0)
        .sort((a, b) => b.bytes - a.bytes)
    : [];
  return (
    <section className="inspector-sizes">
      <h3>What takes up space?</h3>
      {report ? (
        rows.map(({ label, bytes }) => (
          <div key={label}>
            <span>{label}</span>
            <span>
              {bytes.toLocaleString()} bytes · {((100 * bytes) / file.size).toFixed(1)}%
            </span>
            <progress aria-label={label} max={file.size} value={bytes} />
          </div>
        ))
      ) : (
        <p>Size details require a supported classic PDF up to 8 MiB. See Encoded stream sizes for details.</p>
      )}
      <button type="button" disabled={busy} className="secondary" onClick={() => void compress()}>
        Open in Compress PDF →
      </button>
      {failed && (
        <p role="alert">
          Transfer unavailable. <Link href="/tools/compress-pdf">Choose the file in Compress PDF</Link>
        </p>
      )}
    </section>
  );
}
