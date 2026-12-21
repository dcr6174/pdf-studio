import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {LargePrintPdf} from '@/components/large-print-pdf';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['large-print-pdf'];
export const metadata = pageMeta('/tools/large-print-pdf', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><LargePrintPdf/></ToolCheckPage>;
}
