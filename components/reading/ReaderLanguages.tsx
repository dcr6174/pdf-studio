import { ToolLanguages } from '@/components/local-tools/languages';

export function ReaderLanguages({ reading = false }: { reading?: boolean }) {
  return (
    <div
      className="rr-languages"
      onClick={(event) => {
        const link = (event.target as Element).closest('a');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        if (link.hasAttribute('aria-current') ||
            (reading && !window.confirm('Changing language closes your open documents. Continue?'))) {
          event.preventDefault();
        }
      }}
    >
      <strong>Reader language</strong>
      <ToolLanguages id="reader" />
    </div>
  );
}
