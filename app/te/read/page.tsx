import { LocalTool, metadataFor } from '@/components/local-tools/page';

export const metadata = metadataFor('te', 'reader');
export default function Reader() {
  return <LocalTool id="reader" lang="te" />;
}
