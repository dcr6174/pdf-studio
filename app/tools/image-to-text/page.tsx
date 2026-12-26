import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ImageToText} from '@/components/image-to-text';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['image-to-text'];
export const metadata = pageMeta('/tools/image-to-text', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ImageToText/></ToolCheckPage>;
}
