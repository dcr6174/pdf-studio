import {SiteFrame} from '@/components/site-frame';
import {DeskewStudio} from '@/components/deskew-studio';
import {pageMeta} from '@/lib/page-meta';

export const metadata=pageMeta('/tools/deskew-pdf','Deskew PDF — straighten scanned pages online',
  'Straighten crooked scans in your browser. Detect page tilt, fine-tune the angle and save a PDF with original images and searchable text preserved.');

export default function DeskewPage(){
  return <SiteFrame tool="Deskew PDF"><DeskewStudio/></SiteFrame>;
}
