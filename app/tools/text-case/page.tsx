import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {TextCase} from '@/components/text-case';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['text-case'];
export const metadata = pageMeta('/tools/text-case', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><TextCase/></ToolCheckPage>;
}
