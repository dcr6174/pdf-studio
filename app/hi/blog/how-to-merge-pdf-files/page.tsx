import { MergeGuide } from '@/components/merge-guide/article';
import { guideMeta } from '@/lib/merge-guide/meta';
import { copy } from '@/lib/merge-guide/hi';

export const metadata = guideMeta('hi', copy);
export default function Page() {
  return <MergeGuide locale="hi" copy={copy} />;
}
