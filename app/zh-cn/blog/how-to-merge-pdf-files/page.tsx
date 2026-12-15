import { MergeGuide } from '@/components/merge-guide/article';
import { guideMeta } from '@/lib/merge-guide/meta';
import { copy } from '@/lib/merge-guide/zh-cn';

export const metadata = guideMeta('zh-cn', copy);
export default function Page() {
  return <MergeGuide locale="zh-cn" copy={copy} />;
}
