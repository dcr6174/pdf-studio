import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ExamFormStudio} from '@/components/exam-form-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['pdf-to-500kb'];
export const metadata = pageMeta('/tools/pdf-to-500kb', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ExamFormStudio mode="pdf-kb"/></ToolCheckPage>;
}
