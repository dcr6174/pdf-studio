import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {PhotoBooth} from '@/components/photo-booth';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['photo-booth'];
export const metadata = pageMeta('/tools/photo-booth', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><PhotoBooth/></ToolCheckPage>;
}
