import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {HeicConverter} from '@/components/heic-converter';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['heic-to-pdf'];
export const metadata = pageMeta('/heic-to-pdf', copy.title, copy.intro);
export default function HeicToPdfPage() {
  return <ToolCheckPage copy={copy}><HeicConverter mode="pdf"/></ToolCheckPage>;
}
