import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {PosterTiler} from '@/components/poster-tiler';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['poster-tiler'];
export const metadata = pageMeta('/tools/poster-tiler', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><PosterTiler/></ToolCheckPage>;
}
