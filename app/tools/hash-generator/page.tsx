import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {HashText} from '@/components/hash-text';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['hash-generator'];
export const metadata = pageMeta('/tools/hash-generator', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><HashText/></ToolCheckPage>;
}
