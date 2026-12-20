/** Resume against a job posting: which of the posting's own words the resume
 * never mentions, and whether the usual sections are there. Plain text in,
 * counts out. No model, no upload, nothing stored. */

export type TermHit = {term: string; count: number; found: boolean};
export type SectionCheck = {id: string; label: string; found: boolean; note: string};
export type MatchReport = {
  terms: TermHit[];
  missing: string[];
  mentioned: number;
  considered: number;
  coverage: number;
  sections: SectionCheck[];
  resumeWords: number;
  postingWords: number;
};

const STOP = new Set(('a about above after again against all am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers herself him himself his how i if in into is it its itself just me more most my myself no nor not of off on once only or other our ours ourselves out over own same she should so some such than that the their theirs them themselves then there these they this those through to too under until up very was we were what when where which while who whom why will with would you your yours yourself yourselves '
  + 'job role position candidate candidates applicant applicants company team teams work working works worked role responsibilities responsibility requirements required require requires preferred plus benefits salary apply application applications please looking seeking join us our you will able strong excellent good great new use using used help support ensure ensuring provide providing including include includes across within also may must should can etc via per year years month months day days time full part remote hybrid office '
  + 'experience experienced knowledge understanding ability skills skill including related relevant field degree equivalent minimum least well plus other others ideal successful demonstrated proven track record opportunity employer equal diversity inclusion accommodation disability veteran status '
  + 'weeks week hourly annual based location located reporting report directly role description posted date start date engineer engineers engineering').split(/\s+/).filter(Boolean));

const GENERIC = new Set(('team work role job company position candidate applicants benefits salary apply application please looking seeking join able strong excellent good great new help support ensure provide including include across within also must should can etc via year years time full part remote hybrid office experience knowledge understanding ability skills related relevant field degree equivalent minimum least well others ideal successful proven track record opportunity employer diversity inclusion status weeks week').split(/\s+/).filter(Boolean));

/** Words that are actions or filler, not skills: a phrase is only kept when it
 * is not built out of them, so "expose rest" or "mentor two" never reach the list. */
const WEAK = new Set(('build built run ran deploy deployed expose exposed review reviewed mentor mentoring own owned work worked use used need needed want want ask asked help helped lead led provide provided manage managed managing support ensure develop developed create created design designed implement implemented maintain maintained collaborate drive drove handle handled deliver delivered write wrote test tested improve improved ship shipped take took get got make made move moving keep keeping give gave set setting put start started join joining looking seeking hire hiring '
  + 'one two three four five six seven eight nine ten first second third next last new').split(/\s+/).filter(Boolean));
const FILLER = new Set('ask behind prior nice plus about within across under over around between during without'.split(/\s+/));

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A light stem so "managing", "managed" and "management" meet in the middle. */
export function stem(word: string): string {
  let value = word.toLowerCase();
  if (value.length > 4 && /ies$/.test(value)) value = value.slice(0, -3) + 'y';
  else if (value.length > 5 && /ing$/.test(value)) value = value.slice(0, -3);
  else if (value.length > 4 && /ed$/.test(value)) value = value.slice(0, -2);
  else if (value.length > 4 && /(es|s)$/.test(value) && !/ss$/.test(value)) value = value.replace(/(es|s)$/, '');
  if (value.length > 5 && /e$/.test(value)) value = value.slice(0, -1);
  return value;
}

const WORD = /[a-z][a-z0-9+#-]*(?:\.[a-z0-9]+)*/g;
/** A word, and the separator that ran into the next one. */
const PAIR = /([a-z][a-z0-9+#-]*(?:\.[a-z0-9]+)*)([ \t\n]*[,.;:!?()\[\]|/]*[ \t\n-]*)/g;

function words(text: string): string[] {
  return (text.toLowerCase().replace(/[\u2019']/g, '').match(WORD) ?? []).filter((w) => w.length > 1 && !/^\d+$/.test(w));
}

function useful(token: string): boolean {
  return token.length > 2 && !STOP.has(token) && !GENERIC.has(token) && !FILLER.has(token) && !/^\d/.test(token);
}

/** The posting's own vocabulary, most specific first. Single words carry the
 * list, because a skill is a word; two-word phrases are kept for things a
 * posting really writes as a pair, and only when the two words sit next to
 * each other in the same sentence rather than across a full stop or a bullet. */
export function postingTerms(posting: string, limit = 30): TermHit[] {
  const text = posting.toLowerCase().replace(/[\u2019']/g, '');
  const counts = new Map<string, number>();
  const bump = (key: string, by: number) => counts.set(key, Math.min(9, (counts.get(key) ?? 0) + by));
  const singles: string[] = [];
  const pairs: string[] = [];
  for (const match of text.matchAll(PAIR)) {
    const [, word, separator] = match;
    if (!/^[a-z]/.test(word) || word.length < 2 || /^\d+$/.test(word)) continue;
    singles.push(word);
    const joins = /^[ \t]*$/.test(separator) || /^[ \t]*-[ \t]*$/.test(separator);
    const next = text.slice(match.index + match[0].length).match(/^([a-z][a-z0-9+#-]*(?:\.[a-z0-9]+)*)/);
    if (joins && next && useful(word) && useful(next[1]) && !WEAK.has(word) && !WEAK.has(next[1])) pairs.push(word + ' ' + next[1]);
  }
  for (const word of singles) if (useful(word) && !WEAK.has(word)) bump(word, 2);
  for (const pair of pairs) bump(pair, 3);
  const ranked = (keys: string[]) => keys
    .filter((key) => counts.has(key))
    .sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || a.localeCompare(b));
  const phraseQuota = Math.max(2, Math.floor(limit / 3));
  const picked = [
    ...ranked([...new Set(singles)]).slice(0, Math.max(0, limit - phraseQuota)),
    ...ranked([...new Set(pairs)]).slice(0, phraseQuota)
  ];
  return picked
    .map((term) => ({term, count: counts.get(term) ?? 0, found: false}))
    .sort((a, b) => b.count - a.count || a.term.localeCompare(b.term))
    .slice(0, limit);
}

/** Does the resume say this term? Whole words, with the light stem so inflected
 * forms still count, and two-word phrases may be separated by a hyphen. */
export function mentions(resume: string, term: string): boolean {
  const text = resume.toLowerCase();
  if (term.includes(' ')) {
    const parts = term.split(' ');
    const pattern = new RegExp('\\b' + escape(parts[0]).replace(/e$/, 'e?') + '[a-z]{0,3}[\\s-]+' + escape(parts[1]).replace(/e$/, 'e?') + '[a-z]{0,3}\\b', 'i');
    if (pattern.test(text)) return true;
    const stems = new Set(words(text).map(stem));
    return parts.every((part) => stems.has(stem(part)));
  }
  if (new RegExp('\\b' + escape(term) + '(?:s|es|ed|ing)?\\b', 'i').test(text)) return true;
  const target = stem(term);
  return words(text).some((word) => stem(word) === target);
}

const SECTIONS: {id: string; label: string; pattern: RegExp; note: string}[] = [
  {id: 'contact', label: 'Contact details', pattern: /[\w.+-]+@[\w-]+\.[\w.]+|(?:\+?\d[\d ()-]{7,}\d)/, note: 'An email or phone number the recruiter can reach.'},
  {id: 'summary', label: 'Summary or objective', pattern: /^\s*(summary|profile|objective|about me)\b/im, note: 'Two or three lines that say what role you want.'},
  {id: 'experience', label: 'Experience', pattern: /^\s*(work experience|experience|employment( history)?|professional experience)\b/im, note: 'The heading a recruiter looks for first.'},
  {id: 'education', label: 'Education', pattern: /^\s*(education|qualifications?|academic)\b/im, note: 'Degree, school and year.'},
  {id: 'skills', label: 'Skills', pattern: /^\s*(skills|technical skills|core skills|technologies|tools)\b/im, note: 'The list the posting is scanned against.'},
  {id: 'projects', label: 'Projects', pattern: /^\s*(projects?|portfolio|selected work)\b/im, note: 'Evidence for the skills the posting names.'},
  {id: 'certifications', label: 'Certifications', pattern: /^\s*(certifications?|licences?|licenses?|courses?)\b/im, note: 'Only when the posting asks for one.'}
];

export function checkSections(resume: string): SectionCheck[] {
  return SECTIONS.map(({id, label, pattern, note}) => ({id, label, found: pattern.test(resume), note}));
}

/** One gap per idea. A phrase whose words are each missing on their own is
 * dropped in favour of the plain words, and a word that only appears inside a
 * kept phrase is folded into it, so "kubernetes" and "hands-on kubernetes" are
 * never both on the list. */
function pruneMissing(missing: string[]): string[] {
  const singles = new Set(missing.filter((term) => !term.includes(' ')));
  const keptPhrases = missing.filter((term) => term.includes(' ') && term.split(' ').some((word) => !singles.has(word)));
  const folded = new Set(keptPhrases.flatMap((term) => term.split(' ')));
  return missing.filter((term) => term.includes(' ') ? keptPhrases.includes(term) : !folded.has(term));
}

export function analyse(resume: string, posting: string): MatchReport {
  const resumeWords = words(resume).length;
  const postingWords = words(posting).length;
  if (postingWords < 15) throw new Error('Paste the job description. A few lines of the posting are enough.');
  if (resumeWords < 20) throw new Error('Paste your resume text. Copy it from the document you send to employers.');
  const terms = postingTerms(posting).map((hit) => ({...hit, found: mentions(resume, hit.term)}));
  const mentioned = terms.filter((hit) => hit.found).length;
  const considered = terms.length;
  return {
    terms,
    missing: pruneMissing(terms.filter((hit) => !hit.found).map((hit) => hit.term)),
    mentioned,
    considered,
    coverage: considered ? Math.round((mentioned / considered) * 100) : 0,
    sections: checkSections(resume),
    resumeWords,
    postingWords
  };
}
