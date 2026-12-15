import { MergeGuide } from '@/components/merge-guide/article';
import { guideMeta } from '@/lib/merge-guide/meta';
import { copy } from '@/lib/merge-guide/zh-tw';

export const metadata = guideMeta('zh-tw', copy);
export default function Page() {
  return <MergeGuide locale="zh-tw" copy={copy} />;
}
