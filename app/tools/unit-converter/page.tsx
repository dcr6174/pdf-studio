import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {UnitConverterTool} from '@/components/unit-converter-tool';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['unit-converter'];
export const metadata = pageMeta('/tools/unit-converter', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><UnitConverterTool/></ToolCheckPage>;
}
