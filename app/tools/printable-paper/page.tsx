import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {PaperStudio} from '@/components/paper-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['printable-paper'];
export const metadata = pageMeta('/tools/printable-paper', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><PaperStudio/></ToolCheckPage>;
}
