import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ExamFormStudio} from '@/components/exam-form-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['thumb-impression-resize'];
export const metadata = pageMeta('/tools/thumb-impression-resize', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ExamFormStudio mode="thumb-impression"/></ToolCheckPage>;
}
