import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {SignatureMaker} from '@/components/signature-maker';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['signature-generator'];
export const metadata = pageMeta('/tools/signature-generator', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><SignatureMaker/></ToolCheckPage>;
}
