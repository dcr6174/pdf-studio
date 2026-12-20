import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ResumeMatcher} from '@/components/resume-matcher';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['resume-matcher'];
export const metadata = pageMeta('/tools/resume-matcher', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ResumeMatcher/></ToolCheckPage>;
}
