import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {PdfAudio} from '@/components/pdf-audio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['pdf-to-audio'];
export const metadata = pageMeta('/tools/pdf-to-audio', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><PdfAudio/></ToolCheckPage>;
}
