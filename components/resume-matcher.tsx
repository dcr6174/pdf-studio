'use client';

import {useRef,useState} from 'react';
import {ArrowLeft,FileUp,ShieldCheck,Sparkles} from 'lucide-react';
import {analyse,type MatchReport} from '@/lib/resume-match';
import Link from './browser-link';
import './resume-matcher.css';

const countWords = (text: string) => (text.trim().match(/\S+/g) ?? []).length;

async function pdfText(file: File): Promise<string> {
  const {renderer} = await import('@/lib/pdf-engine');
  const doc = await renderer(new Uint8Array(await file.arrayBuffer()));
  try {
    const pages: string[] = [];
    for (let index = 1; index <= doc.numPages; index += 1) {
      const page = await doc.getPage(index);
      const content = await page.getTextContent();
      pages.push(content.items.map((item) => ('str' in item ? item.str : '')).join(' '));
      page.cleanup();
    }
    return pages.join('\n\n');
  } finally {
    await doc.destroy();
  }
}

export function ResumeMatcher() {
  const [resume, setResume] = useState('');
  const [posting, setPosting] = useState('');
  const [report, setReport] = useState<MatchReport>();
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  async function open(file?: File) {
    if (!file) return;
    setBusy(true); setError(''); setStatus('Reading ' + file.name + '…');
    try {
      const text = /\.pdf$/i.test(file.name) || file.type === 'application/pdf'
        ? await pdfText(file)
        : await file.text();
      if (countWords(text) < 20) throw new Error('No readable text came out of that file. If it is a scan, the words are pictures: paste the text instead.');
      setResume(text);
      setReport(undefined);
      setStatus('Read ' + countWords(text) + ' words from ' + file.name + '.');
    } catch (e) {
      setStatus('');
      setError(e instanceof Error ? e.message : 'Could not read that file. Paste the resume text instead.');
    } finally {
      setBusy(false);
    }
  }

  function check() {
    setError(''); setStatus('');
    try {
      setReport(analyse(resume, posting));
    } catch (e) {
      setReport(undefined);
      setError(e instanceof Error ? e.message : 'Could not read that text.');
    }
  }

  const ready = countWords(resume) >= 20 && countWords(posting) >= 15;
  return <main className="rm-main">
    <nav><Link href="/tools"><ArrowLeft size={16} /> PDF tools</Link></nav>
    <div className="rm-inputs">
      <section className="rm-card">
        <div className="rm-head"><label htmlFor="rm-resume">Your resume</label>
          <span>{countWords(resume)} words</span></div>
        <textarea id="rm-resume" value={resume} spellCheck={false}
          onChange={(e) => { setResume(e.target.value); setReport(undefined); }}
          placeholder="Paste the text of your resume here." />
        <input hidden ref={picker} type="file" accept=".pdf,.txt,.md,application/pdf,text/plain" aria-label="Choose a resume file"
          onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
        <button type="button" className="rm-file" disabled={busy} onClick={() => picker.current?.click()}>
          <FileUp size={17} /> Read a PDF or TXT instead
        </button>
      </section>
      <section className="rm-card">
        <div className="rm-head"><label htmlFor="rm-posting">The job description</label>
          <span>{countWords(posting)} words</span></div>
        <textarea id="rm-posting" value={posting} spellCheck={false}
          onChange={(e) => { setPosting(e.target.value); setReport(undefined); }}
          placeholder="Paste the posting, including the list of requirements." />
      </section>
    </div>
    <div className="rm-run">
      <button className="rm-cta" disabled={!ready || busy} onClick={check}>
        <Sparkles size={18} /> Check the match
      </button>
      <p>{ready ? 'Compared in this browser tab.' : 'Paste both texts to start: the resume and the posting.'}</p>
    </div>
    <div className="rm-status" role="status">{status}</div>
    {error && <p className="rm-error" role="alert">{error}</p>}
    {report && <section className="rm-report" aria-label="Result">
      <div className="rm-score">
        <strong>{report.coverage}%</strong>
        <div>
          <p>{report.mentioned} of {report.considered} terms the posting names appear in your resume.</p>
          <div className="rm-bar" aria-hidden="true"><span style={{width: report.coverage + '%'}} /></div>
        </div>
      </div>
      <h2>Not mentioned in your resume</h2>
      {report.missing.length
        ? <ul className="rm-missing">{report.missing.map((term) => <li key={term}>{term}</li>)}</ul>
        : <p className="rm-none">Every term the posting names appears somewhere in your resume. Check that each one is used in a sentence, not only listed.</p>}
      <p className="rm-hint">Add the ones you can honestly claim, in the words the posting uses, where you actually did the work.</p>
      <h2>Sections</h2>
      <ul className="rm-sections">
        {report.sections.map((section) => <li key={section.id} data-found={section.found}>
          <b>{section.label}</b>
          <span>{section.found ? 'Found' : 'Not found'}</span>
          <small>{section.note}</small>
        </li>)}
      </ul>
      <details className="rm-terms">
        <summary>Every term the posting uses, and whether the resume says it</summary>
        <ul>
          {report.terms.map((hit) => <li key={hit.term} data-found={hit.found}>
            <span>{hit.term}</span><small>{hit.found ? 'in the resume' : 'missing'} · {hit.count} in the posting</small>
          </li>)}
        </ul>
      </details>
    </section>}
    <footer><p><ShieldCheck size={19} /> Nothing is uploaded, stored or sent. No account, no model: the comparison is a word count.</p>
      <p>A match is not a judgement of you. The list shows the posting&rsquo;s own vocabulary so you can use it where it is true, not invent experience you do not have.</p></footer>
  </main>;
}
