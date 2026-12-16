import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ExamFormStudio} from '@/components/exam-form-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['jpg-to-pdf-under-100kb'];
export const metadata = pageMeta('/tools/jpg-to-pdf-under-100kb', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ExamFormStudio mode="jpg-to-pdf"/></ToolCheckPage>;
}
