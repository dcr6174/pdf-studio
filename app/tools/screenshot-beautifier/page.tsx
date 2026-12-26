import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {ScreenshotBeautifier} from '@/components/screenshot-beautifier';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['screenshot-beautifier'];
export const metadata = pageMeta('/tools/screenshot-beautifier', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><ScreenshotBeautifier/></ToolCheckPage>;
}
