import { MergeGuide } from '@/components/merge-guide/article';
import { guideMeta } from '@/lib/merge-guide/meta';
import { copy } from '@/lib/merge-guide/te';

export const metadata = guideMeta('te', copy);
export default function Page() {
  return <MergeGuide locale="te" copy={copy} />;
}
