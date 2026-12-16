import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ImageLabStudio} from '@/components/image-lab-studio';
import {toolCheckPages} from '@/lib/tool-check-pages';
import type {ImageToolSlug} from '@/lib/image-tools';

const copy = toolCheckPages['signature-cleaner'];
export const metadata = pageMeta('/tools/signature-cleaner', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ImageLabStudio mode={'signature-cleaner' as ImageToolSlug} chrome={false}/></ToolCheckPage>;
}
