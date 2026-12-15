import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {PdfInspector} from '@/components/pdf-inspector';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy=toolCheckPages['pdf-inspector'];
export const metadata=pageMeta('/tools/pdf-inspector',copy.title,copy.intro);
export default function PdfInspectorPage(){
 return <ToolCheckPage copy={copy}><PdfInspector/></ToolCheckPage>;
}
