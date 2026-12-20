// Resume matching must find the posting's own words in the resume, miss what is
// not there, and report the sections a recruiter looks for.
import assert from 'node:assert/strict';
import {build} from 'vite';

await build({configFile:false,logLevel:'error',build:{ssr:'lib/resume-match.ts',outDir:'.resume-check',emptyOutDir:true,rollupOptions:{output:{entryFileNames:'match.mjs'}}}});
const {analyse, mentions, postingTerms, checkSections, stem} = await import('../.resume-check/match.mjs');

const posting = `Senior Backend Engineer.
We need someone who has shipped TypeScript services in production, works with Kubernetes
and REST APIs every day, and can run stakeholder management across three teams.
You will own the deployment pipeline, review code, and mentor two engineers.
Experience with PostgreSQL and observability tooling is required.`;
const resume = `Priya Raman
priya@example.com

Summary
Backend engineer with six years building services.

Experience
Built payment services in typescript and postgres.
Reviewed code for a team of four and ran the release process.

Education
B.Tech, Computer Science

Skills
Node, SQL, Docker, REST APIs`;

const report = analyse(resume, posting);
assert.ok(report.considered >= 8, 'the posting should yield at least eight candidate terms, got ' + report.considered);
assert.ok(report.terms.some((hit) => hit.term === 'typescript'), 'typescript is a single-word term in the posting, not crowded out by phrases');
assert.ok(report.terms.some((hit) => hit.term === 'kubernetes'), 'kubernetes is a single-word term in the posting');
assert.equal(report.terms.find((hit) => hit.term === 'typescript').found, true, 'the resume says typescript, so that term is found');
assert.equal(report.terms.find((hit) => hit.term === 'kubernetes').found, false, 'the resume never says kubernetes');
assert.ok(report.missing.includes('kubernetes'), 'kubernetes is named in the posting and absent from the resume');
assert.ok(!report.missing.includes('typescript'), 'typescript is in the resume in lower case and must count');
assert.ok(!report.missing.some((term) => term.includes(' ') && term.split(' ').every((word) => report.missing.includes(word))), 'a phrase never repeats the words already listed on their own');
assert.equal(new Set(report.missing).size, report.missing.length, 'the missing list has no duplicates');
assert.ok(report.mentioned > 0 && report.mentioned < report.considered, 'some terms match and some do not');
assert.ok(report.terms.filter((hit) => !hit.term.includes(' ')).length >= Math.ceil(report.considered / 2), 'single words carry at least half the list');
assert.equal(report.coverage, Math.round((report.mentioned / report.considered) * 100), 'coverage is the share of terms found');

// Inflected forms count, and a term inside a longer word does not.
assert.ok(mentions('Managed a team, managing budgets', 'manage'), 'manage matches managing');
assert.ok(!mentions('We used a management console', 'managed'), 'a longer word is not the term');
assert.ok(mentions('stakeholder-management experience', 'stakeholder management'), 'a hyphen joins a phrase');

// Sections are read from the resume, not assumed.
const sections = checkSections(resume);
assert.equal(sections.find((s) => s.id === 'contact').found, true, 'the email counts as contact details');
assert.equal(sections.find((s) => s.id === 'experience').found, true, 'the Experience heading is found');
assert.equal(sections.find((s) => s.id === 'projects').found, false, 'there is no Projects heading in this resume');
assert.equal(checkSections('I am a hard worker').find((s) => s.id === 'skills').found, false, 'a resume without headings reports no Skills section');

// The stem keeps related words together.
assert.equal(stem('managing'), stem('managed'), 'managing and managed share a stem');
assert.notEqual(stem('deploy'), stem('developer'), 'unrelated words do not share a stem');

// Posting terms are ranked, deduplicated, and carry their count.
const terms = postingTerms(posting);
assert.equal(new Set(terms.map((t) => t.term)).size, terms.length, 'terms are deduplicated');
assert.ok(terms.every((t) => !/^(we|and|with|the|for)$/.test(t.term)), 'stop words are dropped');
assert.ok(terms.every((t, i) => i === 0 || terms[i - 1].count >= t.count), 'terms are ordered by count');

// Empty or one-word input is refused rather than reported as a perfect match.
assert.throws(() => analyse(resume, 'engineer'), /Paste the job description/, 'a one-word posting is refused');
assert.throws(() => analyse('hello', posting), /Paste your resume text/, 'a one-word resume is refused');

console.log('PASS: resume matching reads the posting terms, finds inflected forms, misses absent skills, and checks the sections.');
