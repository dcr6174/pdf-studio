import { ToolLanguages, toolAlternates } from '@/components/local-tools/languages';
import { pageMeta } from '@/lib/page-meta';
import { ReadingRoom } from '@/components/reading/ReadingRoom';
import '@fontsource-variable/dm-sans';
import '@fontsource/lora/latin-400.css';
import '@fontsource/lora/latin-500.css';
import '@fontsource/lora/latin-400-italic.css';
import './reader.css';

export const metadata = {
  ...pageMeta(
    '/read',
    'PDF Studio Reader | Read anything. Your way.',
    'Open PDFs, EPUB books, Word documents and comics privately. Read with smooth auto-scroll, comfortable themes, local voices, highlights and notes for free.',
  ),
  alternates: toolAlternates('reader', 'en'),
};

export default function ReadPage() {
  return (
    <>
      <ToolLanguages id="reader" />
      <ReadingRoom />
    </>
  );
}
