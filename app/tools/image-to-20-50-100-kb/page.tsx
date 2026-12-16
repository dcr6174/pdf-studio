import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ExamFormStudio} from '@/components/exam-form-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['image-to-20-50-100-kb'];
export const metadata = pageMeta('/tools/image-to-20-50-100-kb', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ExamFormStudio mode="image-kb"/></ToolCheckPage>;
}
