import { SiteFrame } from '@/components/site-frame';
import { Converter } from '@/components/convert/Converter';
import { pageMeta } from '@/lib/page-meta';
import '@fontsource-variable/dm-sans';
import './convert.css';

export const metadata = pageMeta(
  '/convert',
  'Universal File Converter | PDF Studio',
  'Choose input and output formats or drop files to convert images, PDFs, Word documents, simple PowerPoint slides, data, audio and video on your device.',
);

export default function ConvertPage() {
  return (
    <SiteFrame tool="Universal Converter">
      <Converter />
    </SiteFrame>
  );
}
