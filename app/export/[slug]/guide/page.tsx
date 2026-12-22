import { notFound } from 'next/navigation';
import { SiteFrame } from '@/components/site-frame';
import Link from '@/components/browser-link';
import { pageMeta } from '@/lib/page-meta';
import { exportTool, exportTools } from '@/lib/export-tools';
import '../../export.css';
type Props = { params: Promise<{ slug: string }> };
export function generateStaticParams() {
  return exportTools.map(({ slug }) => ({ slug }));
}
export async function generateMetadata({ params }: Props) {
  const t = exportTool((await params).slug);
  return t ? pageMeta('/export/' + t.slug + '/guide', t.guide + ' — PDF Studio', t.steps[0]) : {};
}
export default async function Tool({ params }: Props) {
  const t = exportTool((await params).slug);
  if (!t) notFound();
  return (
    <SiteFrame>
      <main className="ex ex-guide">
        <Link href="/export">← Export Hub</Link>
        <h1>{t.guide}</h1>
        <ol>
          {t.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <Link href={'/export/' + t.slug}>Open {t.title} →</Link>
      </main>
    </SiteFrame>
  );
}
