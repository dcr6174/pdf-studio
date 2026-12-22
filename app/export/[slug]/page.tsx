import { notFound } from 'next/navigation';
import { SiteFrame } from '@/components/site-frame';
import Link from '@/components/browser-link';
import { pageMeta } from '@/lib/page-meta';
import { exportTool, exportTools } from '@/lib/export-tools';
import { ExportWorkspace } from '@/components/export-workspace';
import '../export.css';
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return exportTools.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const t = exportTool((await params).slug);
  return t ? pageMeta('/export/' + t.slug, t.title + ' — PDF Studio', t.description) : {};
}
export default async function Tool({ params }: Props) {
  const t = exportTool((await params).slug);
  if (!t) notFound();
  return (
    <SiteFrame>
      <main className="ex">
        <Link href="/export">← Export Hub</Link>
        <h1>{t.title}</h1>
        <p>{t.description} Files stay on this device. Leaving clears your work.</p>
        <ExportWorkspace key={t.slug} slug={t.slug} />
        <p>
          <Link href={'/export/' + t.slug + '/guide'}>{t.guide} →</Link>
        </p>
        <p>
          Review all details before sharing. PDF Studio does not certify origin or submit customs filings.
        </p>
      </main>
    </SiteFrame>
  );
}
