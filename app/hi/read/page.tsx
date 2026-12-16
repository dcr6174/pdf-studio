import { LocalTool, metadataFor } from '@/components/local-tools/page';

export const metadata = metadataFor('hi', 'reader');
export default function Reader() {
  return <LocalTool id="reader" lang="hi" />;
}
