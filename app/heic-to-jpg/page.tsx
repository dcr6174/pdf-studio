import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {HeicConverter} from '@/components/heic-converter';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['heic-to-jpg'];
export const metadata = pageMeta('/heic-to-jpg', copy.title, copy.intro);
export default function HeicToJpgPage() {
  return <ToolCheckPage copy={copy}><HeicConverter mode="jpg"/></ToolCheckPage>;
}
