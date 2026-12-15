'use client';
import { useEffect, useState } from 'react';
import type { Loaded, Options } from '@/lib/pdf-client';
import { readSpreadsheetPrintChoices } from '@/lib/spreadsheet-print-sheets';

export function SpreadsheetSheets({ file, options, onChange }: {
  file?: Loaded;
  options: Options;
  onChange: (o: Options | ((prev: Options) => Options)) => void;
}) {
  const [state, setState] = useState<{
    id: string;
    choices: Awaited<ReturnType<typeof readSpreadsheetPrintChoices>>;
    error?: string;
  }>();
  useEffect(() => {
    if (!file) return;
    let active = true;
    onChange((prev) => ({ ...prev, sheetNames: undefined }));
    readSpreadsheetPrintChoices(file.bytes)
      .then((choices) => { if (active) setState({ id: file.id, choices }); })
      .catch(() => {
        if (active) setState({
          id: file.id,
          choices: [],
          error: 'Could not read sheet names. Choose a readable XLSX, XLS or CSV.',
        });
      });
    return () => { active = false; };
  }, [file, onChange]);
  if (!file) return null;
  if (state?.id !== file.id) return <p role="status">Reading spreadsheet sheets…</p>;
  if (state.error) return <p role="alert">{state.error}</p>;
  const selected = options.sheetNames ?? state.choices.filter((sheet) => !sheet.hidden).map((sheet) => sheet.name);
  return (
    <>
    <fieldset className="sheet-selection">
      <legend>Sheets to include</legend>
      {state.choices.map(({ name, hidden }) => (
        <label key={name}>
          <input
            type="checkbox"
            checked={selected.includes(name)}
            onChange={(event) => {
              const checked = event.currentTarget.checked;
              onChange((prev) => {
                const current = prev.sheetNames ?? selected;
                return { ...prev, sheetNames: checked ? [...current, name] : current.filter((n) => n !== name) };
              });
            }}
          />
          {name}{hidden && ' (hidden)'}
        </label>
      ))}
      <p className="muted">
        {selected.length} of {state.choices.length} sheets selected. Hidden sheets are off by default.
        Formulas are not recalculated; charts, images and original styling are not included.
      </p>
    </fieldset>
    <fieldset className="sheet-selection sheet-print-layout">
      <legend>Print layout</legend>
      <label>
        Paper size
        <select value={options.sheetPaper ?? 'a4'} onChange={(event) => {
          const sheetPaper = event.currentTarget.value === 'letter' ? 'letter' : 'a4';
          onChange((prev) => ({ ...prev, sheetPaper }));
        }}>
          <option value="a4">A4</option>
          <option value="letter">US Letter</option>
        </select>
      </label>
      <label>
        Orientation
        <select value={options.sheetOrientation ?? 'landscape'} onChange={(event) => {
          const sheetOrientation = event.currentTarget.value === 'portrait' ? 'portrait' : 'landscape';
          onChange((prev) => ({ ...prev, sheetOrientation }));
        }}>
          <option value="landscape">Landscape</option>
          <option value="portrait">Portrait</option>
        </select>
      </label>
      <p className="muted">Wide sheets are split across pages to keep the text readable and searchable.</p>
    </fieldset>
    </>
  );
}
