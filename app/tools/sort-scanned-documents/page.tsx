import {SiteFrame} from '@/components/site-frame';
import {SortScannedDocumentsStudio} from '@/components/sort-scanned-documents-studio';
import {pageMeta} from '@/lib/page-meta';

export const metadata=pageMeta('/tools/sort-scanned-documents','Sort scanned documents — one PDF per document',
  'Sort a mixed pile of scans in your browser. Every page is typed, pages of one document are grouped, and you save one PDF per document named from its contents.');

export default function SortScannedDocumentsPage(){
  return <SiteFrame tool="Sort Scanned Documents"><SortScannedDocumentsStudio/></SiteFrame>;
}
