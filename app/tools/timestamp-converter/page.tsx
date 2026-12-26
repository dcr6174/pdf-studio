import {pageMeta} from '@/lib/page-meta';
import {ToolCheckPage} from '@/components/tool-check-page';
import {TimestampConverter} from '@/components/timestamp-converter';
import {toolCheckPages} from '@/lib/tool-check-pages';

const copy = toolCheckPages['timestamp-converter'];
export const metadata = pageMeta('/tools/timestamp-converter', copy.title, copy.intro);
export default function Page() {
  return <ToolCheckPage copy={copy}><TimestampConverter/></ToolCheckPage>;
}
