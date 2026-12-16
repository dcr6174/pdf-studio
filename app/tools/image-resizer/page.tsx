import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ImageLabStudio} from '@/components/image-lab-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';
import type {ImageToolSlug} from '@/lib/image-tools';

const copy = toolCheckPages['image-resizer'];
export const metadata = pageMeta('/tools/image-resizer', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ImageLabStudio mode={'image-resizer' as ImageToolSlug} chrome={false}/></ToolCheckPage>;
}
