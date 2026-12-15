'use client';
import {useCallback, useRef, useState} from 'react';
import {Download, FileImage, Loader2, Upload} from 'lucide-react';
import './heic-converter.css';

type Mode = 'jpg' | 'pdf';
type Result = {name: string; status: 'waiting' | 'working' | 'done' | 'error'; note: string; url?: string};

const A4: [number, number] = [595.28, 841.89];
const LETTER: [number, number] = [612, 792];
const heicBrands = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'];

/* A real HEIC starts with a box whose type is ftyp and whose brand belongs to the HEIF
   family. Checking that first gives a renamed JPEG a plain answer instead of a decoder
   crash. */
async function looksLikeHeic(file: File) {
  const head = new Uint8Array(await file.slice(0, 32).arrayBuffer());
  const box = String.fromCharCode(...head.slice(4, 8));
  const brand = String.fromCharCode(...head.slice(8, 12)).toLowerCase();
  return box === 'ftyp' && heicBrands.includes(brand);
}

const kb = (bytes: number) => (bytes < 1024 * 1024 ? Math.round(bytes / 1024) + ' KB' : (bytes / 1024 / 1024).toFixed(1) + ' MB');
const base = (name: string) => name.replace(/\.[^.]+$/, '');

export function HeicConverter({mode}: {mode: Mode}) {
  const [files, setFiles] = useState<File[]>([]);
  const [rows, setRows] = useState<Result[]>([]);
  const [quality, setQuality] = useState(0.9);
  const [size, setSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfSize, setPdfSize] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const add = useCallback((list: FileList | null) => {
    if (!list?.length) return;
    const picked = Array.from(list);
    setFiles(prev => [...prev, ...picked]);
    setRows(prev => [...prev, ...picked.map(file => ({name: file.name, status: 'waiting' as const, note: kb(file.size)}))]);
    setMessage('');
  }, []);

  const convert = async () => {
    if (!files.length || busy) return;
    setBusy(true);
    setMessage('');
    setPdfUrl('');
    const next = [...rows];
    let failed = 0;
    let ok = 0;
    const images: {name: string; blob: Blob; width: number; height: number}[] = [];
    const {heicTo} = await import('heic-to/csp');

    for (let index = 0; index < files.length; index++) {
      const file = files[index];
      next[index] = {...next[index], status: 'working', note: 'Reading…'};
      setRows([...next]);
      try {
        if (!(await looksLikeHeic(file))) throw new Error('Not a HEIC or HEIF photo.');
        const bitmap = await heicTo({blob: file, type: 'bitmap'}) as ImageBitmap;
        const width = bitmap.width;
        const height = bitmap.height;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d');
        if (!context) throw new Error('This browser could not draw the photo.');
        context.drawImage(bitmap, 0, 0);
        bitmap.close?.();
        const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', quality));
        if (!blob) throw new Error('The JPEG could not be written.');
        if (mode === 'jpg') {
          next[index] = {name: file.name, status: 'done', note: kb(blob.size) + ' · ' + width + '×' + height, url: URL.createObjectURL(blob)};
        } else {
          images.push({name: file.name, blob, width, height});
          next[index] = {name: file.name, status: 'done', note: 'Page ready · ' + width + '×' + height};
        }
        ok++;
      } catch (error) {
        failed++;
        next[index] = {name: file.name, status: 'error', note: error instanceof Error ? error.message : 'Could not read this photo.'};
      }
      setRows([...next]);
    }

    if (mode === 'pdf' && images.length) {
      const {PDFDocument} = await import('pdf-lib');
      const pdf = await PDFDocument.create();
      for (const image of images) {
        const embedded = await pdf.embedJpg(await image.blob.arrayBuffer());
        const landscape = orientation === 'landscape' || (orientation === 'auto' && image.width > image.height);
        const sheet = size === 'fit' ? ([image.width * 0.75, image.height * 0.75] as [number, number]) : size === 'letter' ? LETTER : A4;
        const [shortSide, longSide] = sheet;
        const pageSize: [number, number] = landscape ? [longSide, shortSide] : [shortSide, longSide];
        const page = pdf.addPage(pageSize);
        const scale = Math.min(pageSize[0] / embedded.width, pageSize[1] / embedded.height);
        const drawWidth = embedded.width * scale;
        const drawHeight = embedded.height * scale;
        page.drawImage(embedded, {x: (pageSize[0] - drawWidth) / 2, y: (pageSize[1] - drawHeight) / 2, width: drawWidth, height: drawHeight});
      }
      const bytes = await pdf.save();
      const blob = new Blob([bytes as unknown as BlobPart], {type: 'application/pdf'});
      setPdfUrl(URL.createObjectURL(blob));
      setPdfSize(blob.size);
      setMessage(images.length + (images.length === 1 ? ' page in one PDF · ' : ' pages in one PDF · ') + kb(blob.size));
    } else if (mode === 'jpg' && ok) {
      setMessage(ok + (ok === 1 ? ' photo converted · download it above' : ' photos converted · download each one above'));
    }
    if (failed) setMessage(prev => (prev ? prev + ' · ' : '') + failed + (failed === 1 ? ' file could not be read' : ' files could not be read'));
    setBusy(false);
  };

  return <section className="heic-tool" aria-label={mode === 'jpg' ? 'HEIC to JPG converter' : 'HEIC to PDF converter'}>
    <div className="heic-drop" onDragOver={event => event.preventDefault()} onDrop={event => {event.preventDefault(); add(event.dataTransfer.files);}}>
      <Upload size={22} aria-hidden="true"/>
      <div><b>Choose HEIC or HEIF photos</b><span>Drop them here or pick them from your phone. Nothing is uploaded.</span></div>
      <button type="button" onClick={() => input.current?.click()}>Choose files</button>
      <input ref={input} type="file" accept=".heic,.heif,image/heic,image/heif" multiple hidden onChange={event => {add(event.target.files); event.currentTarget.value = '';}}/>
    </div>

    <div className="heic-options">
      {mode === 'jpg' ? <label>JPEG quality
        <input type="range" min={0.5} max={1} step={0.05} value={quality} onChange={event => setQuality(Number(event.target.value))}/>
        <output>{Math.round(quality * 100)}%</output>
      </label> : <>
        <label>Page size
          <select value={size} onChange={event => setSize(event.target.value as typeof size)}>
            <option value="a4">A4</option><option value="letter">US Letter</option><option value="fit">Fit the photo</option>
          </select>
        </label>
        <label>Orientation
          <select value={orientation} onChange={event => setOrientation(event.target.value as typeof orientation)}>
            <option value="auto">Match the photo</option><option value="portrait">Portrait</option><option value="landscape">Landscape</option>
          </select>
        </label>
      </>}
      <button type="button" className="heic-go" disabled={!files.length || busy} onClick={() => void convert()}>
        {busy ? <Loader2 size={17} className="heic-spin" aria-hidden="true"/> : <FileImage size={17} aria-hidden="true"/>}
        {busy ? 'Working…' : mode === 'jpg' ? 'Convert to JPG' : 'Convert to PDF'}
      </button>
      {files.length > 0 && <button type="button" className="heic-clear" onClick={() => {setFiles([]); setRows([]); setMessage(''); setPdfUrl('');}}>Clear</button>}
    </div>

    {rows.length > 0 && <ul className="heic-list">
      {rows.map((row, index) => <li key={row.name + index} data-status={row.status}>
        <span className="heic-name">{row.name}</span>
        <span className="heic-note">{row.note}</span>
        {row.url && <a href={row.url} download={base(row.name) + '.jpg'} className="heic-get"><Download size={15} aria-hidden="true"/>JPG</a>}
      </li>)}
    </ul>}

    {mode === 'pdf' && pdfUrl && <a className="heic-download" href={pdfUrl} download="heic-photos.pdf"><Download size={18} aria-hidden="true"/>Download the PDF · {kb(pdfSize)}</a>}
    {message && <p className="heic-message" role="status">{message}</p>}
  </section>;
}
