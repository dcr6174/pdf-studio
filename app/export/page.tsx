import {
  FileSpreadsheet,
  Files,
  FileText,
  PackageOpen,
  ReceiptText,
  FileCheck2,
  FolderArchive,
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { SiteFrame } from '@/components/site-frame';
import Link from '@/components/browser-link';
import { pageMeta } from '@/lib/page-meta';
import { exportTools } from '@/lib/export-tools';
import './export.css';
export const metadata = pageMeta(
  '/export',
  'Export Hub — PDF Studio',
  'Create commercial and proforma invoices, prepare packing lists, compare quantities and package shipment PDFs on your device.',
);
const icons = [FileSpreadsheet, Files, ReceiptText, PackageOpen, FileText, FileCheck2, FolderArchive];
export default function Hub() {
  return (
    <SiteFrame>
      <main className="ex">
        <Link href="/business">← Business documents</Link>
        <header className="ex-hero">
          <small>PDF STUDIO / INTERNATIONAL TRADE</small>
          <h1>Export Hub</h1>
          <p>
            From the first quote to the final shipment. Prepare your documents, check quantities and send a
            tidy handover pack.
          </p>
          <strong>
            <ShieldCheck size={19} /> Files stay on your device
          </strong>
        </header>
        <section className="ex-grid">
          {exportTools.map((t, i) => {
            const Icon = icons[i];
            return (
              <Link key={t.slug} href={'/export/' + t.slug}>
                <span>
                  <Icon />
                  <ArrowUpRight size={18} />
                </span>
                <h2>{t.title}</h2>
                <p>{t.description}</p>
              </Link>
            );
          })}
        </section>
        <p>
          Preparing an India–EU shipment? Confirm origin evidence, tariff eligibility and filing requirements
          with your broker. These tools do not issue certificates or submit declarations.
        </p>
      </main>
    </SiteFrame>
  );
}
