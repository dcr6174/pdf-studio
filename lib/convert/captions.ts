import {
  captionFormats,
  captionRoutes,
  isCaption,
  clock,
  type Caption,
  type Cue,
  type Track,
} from './caption-formats.ts';
import type { Settings } from './formats';
type Timing = Pick<Settings, 'offsetMs' | 'captionFps'>;
const bad = (message = 'Check the timestamps and text. Use a supported UTF-8 subtitle file.'): never => {
  throw Error(message);
};
const time = (raw: string) => {
  const s = raw.trim();
  if (/^\d+(?:\.\d+)?m?s$/.test(s)) return Math.round(parseFloat(s) * (s.endsWith('ms') ? 1 : 1000));
  const m = /^(?:(\d{1,3}):)?(\d{1,4}):([0-5]\d)(?:[.,](\d{1,6}))?$/.exec(s);
  if (!m || (m[1] && +m[2] >= 60)) return bad();
  return Math.round((+(m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + Number('0.' + (m[4] || 0))) * 1000);
};
const normalize = (s: string) => s.replace(/\r\n?/g, '\n').trim();
const entities = (s: string) =>
  s.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#x[\da-f]{1,6});/gi, (v) => {
    const key = v.slice(1, -1).toLowerCase();
    if (key.startsWith('#')) {
      const n = key.startsWith('#x') ? parseInt(key.slice(2), 16) : Number(key.slice(1));
      if (!n || n > 1114111 || (n >= 55296 && n <= 57343)) return bad();
      return String.fromCodePoint(n);
    }
    return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' } as Record<string, string>)[key];
  });
const plain = (s: string) =>
  entities(
    s
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(
        /<\/?(?:b|i|u|c|v|ruby|rt|font|lang|span|p|sync|time|clear|window|body|sami)(?:[\s.][^<>]*)?\/?>/gi,
        '',
      )
      .replace(/<[\d:.]+>/g, ''),
  ).trim();
const escapeText = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const lastDuration = 3000;

function xmlCues(s: string): Cue[] {
  if (/<!DOCTYPE|<!ENTITY/i.test(s)) return bad('External definitions are unsupported.');
  const doc = new DOMParser().parseFromString(s, 'application/xml');
  if (doc.documentElement.localName !== 'tt' || doc.getElementsByTagName('parsererror').length) return bad();
  const cues: Cue[] = [];
  for (const node of Array.from(doc.getElementsByTagName('*'))) {
    if (node.hasAttribute('timeContainer') && node.getAttribute('timeContainer') !== 'par') return bad();
    if (node.localName !== 'p') {
      if (['begin', 'end', 'dur'].some((a) => node.hasAttribute(a)))
        return bad('Use TTML with explicit times on each paragraph.');
      continue;
    }
    if (node.parentElement?.closest('p')) return bad();
    const start = time(node.getAttribute('begin') || '');
    const end = node.hasAttribute('end')
      ? time(node.getAttribute('end') || '')
      : start + time(node.getAttribute('dur') || '');
    let text = '';
    const walk = doc.createTreeWalker(
      node,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT | NodeFilter.SHOW_CDATA_SECTION,
    );
    while (walk.nextNode()) {
      const child = walk.currentNode;
      if (child.nodeType === 1) {
        if ((child as Element).localName === 'br') text += '\n';
      } else text += child.nodeValue;
    }
    cues.push({ start, end, text: text.trim() });
  }
  return cues;
}

function blocks(s: string, id: Caption): Cue[] {
  const groups = s.split(/\n[ \t]*\n+/);
  if (id === 'vtt') {
    if (!/^WEBVTT(?:[ \t]|$|\n)/.test(groups[0]) || groups[0].includes('-->')) return bad();
    groups.shift();
  }
  const cues: Cue[] = [];
  for (const block of groups) {
    if (id === 'vtt' && /^(?:NOTE|STYLE|REGION)(?:\s|$)/.test(block)) continue;
    const lines = block.split('\n');
    if (id !== 'sbv' && !lines[0].includes('-->') && (id === 'vtt' || /^\d+\s*$/.test(lines[0])))
      lines.shift();
    const times = lines
      .shift()
      ?.trim()
      .split(id === 'sbv' ? ',' : '-->');
    if (times?.length !== 2) return bad();
    cues.push({
      start: time(times[0]),
      end: time(times[1].trim().split(/\s+/)[0]),
      text: plain(lines.join('\n')),
    });
  }
  return cues;
}

function events(s: string): Cue[] {
  const section = s.split(/^\s*\[Events\]\s*$/im)[1];
  if (!section) return bad('Choose an ASS file with an Events section.');
  const cues: Cue[] = [];
  let fields = ['layer', 'start', 'end', 'style', 'name', 'marginl', 'marginr', 'marginv', 'effect', 'text'];
  for (const line of section.trim().split('\n')) {
    if (line.startsWith('[')) break;
    if (/^Format:/i.test(line)) {
      fields = line
        .slice(7)
        .toLowerCase()
        .split(',')
        .map((v) => v.trim());
      continue;
    }
    if (!/^Dialogue:/i.test(line)) continue;
    if (fields.at(-1) !== 'text' || fields.length > 40) return bad();
    const data = line.slice(9).split(',');
    const text = data
      .slice(fields.length - 1)
      .join(',')
      .replace(/\{\\[^{}]*\}/g, '')
      .replace(/\\[nN]/g, '\n')
      .replace(/\\h/g, ' ')
      .trim();
    cues.push({
      start: time(data[fields.indexOf('start')] || ''),
      end: time(data[fields.indexOf('end')] || ''),
      text,
    });
  }
  return cues;
}

function tagged(s: string, id: 'realtext' | 'sami') {
  const cues: Cue[] = [];
  const parts = s.split(id === 'sami' ? /<sync\b([^>]*)>/gi : /<time\b([^>]*)>/gi);
  for (let i = 1; i < parts.length; i += 2) {
    const at = (a: string) => new RegExp('\\b' + a + '\\s*=\\s*["\\x27]?([\\d:.]+)', 'i').exec(parts[i])?.[1];
    const timestamp = at(id === 'sami' ? 'start' : 'begin');
    if (!timestamp) return bad();
    const start =
      id === 'sami' ? Number(timestamp) : time(timestamp.includes(':') ? timestamp : timestamp + 's');
    const end = at('end');
    const prev = cues.at(-1);
    if (prev && !prev.end) prev.end = start;
    const text = plain(parts[i + 1]);
    if (text) cues.push({ start, end: end ? time(end.includes(':') ? end : end + 's') : 0, text });
  }
  const last = cues.at(-1);
  if (last && !last.end) last.end = last.start + lastDuration;
  return cues;
}

function timedLines(s: string, id: Caption, fps: number) {
  const cues: Cue[] = [];
  let rate = fps,
    embeddedRate = false,
    ticks = 30,
    offset = 0,
    lyricLength = 0;
  if (id === 'lrc') offset = Number(s.match(/^\[offset:([+-]?\d+)\]/im)?.[1] || 0);
  const source =
    id === 'subviewer'
      ? s
          .split(/\[SUBTITLE\]/i)
          .at(-1)!
          .trim()
      : s;
  const lines = source.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    if (id === 'lrc') {
      if (/^\[[a-z]+:/i.test(line)) continue;
      const labels = line.match(/^(?:\[\d+:\d\d(?:[.:]\d{1,3})?\])+/)?.[0];
      if (!labels) return bad();
      const text = line.slice(labels.length).trim();
      if (!text) continue;
      // One lyric may have many timestamps. Bound the expanded text before sorting or encoding.
      for (const match of labels.matchAll(/\[([^\]]+)\]/g)) {
        lyricLength += text.length;
        if (lyricLength > 1048576 || cues.length >= 10000)
          return bad('Use up to 10,000 lyrics with 1 MiB or less of expanded text.');
        cues.push({ start: time(match[1].replace(/^(\d+:\d\d):/, '$1.')) + offset, end: 0, text });
      }
    } else if (id === 'microdvd' || id === 'mpl2') {
      const match = (id === 'microdvd' ? /^\{(\d+)\}\{(\d+)\}(.*)$/ : /^\[(\d+)\]\[(\d+)\](.*)$/).exec(line);
      if (!match) return bad();
      if (
        id === 'microdvd' &&
        !cues.length &&
        match[1] === match[2] &&
        +match[1] <= 1 &&
        /^\d+(\.\d+)?$/.test(match[3])
      ) {
        rate = +match[3];
        if (rate <= 0 || rate > 240) return bad();
        embeddedRate = true;
        continue;
      }
      const mult = id === 'mpl2' ? 100 : 1000 / rate;
      cues.push({
        start: Math.round(+match[1] * mult),
        end: Math.round(+match[2] * mult),
        text: match[3]
          .split('|')
          .map((v) => v.replace(/^(?:\{[a-z]:[^}]+\}|\/)/i, ''))
          .join('\n')
          .trim(),
      });
    } else if (id === 'subviewer') {
      const [a, b] = line.split(',');
      if (!a || !b) return bad();
      const body: string[] = [];
      while (i + 1 < lines.length && lines[i + 1].trim() && !/^\d+:\d+:\d+[.]\d+,/.test(lines[i + 1]))
        body.push(lines[++i]);
      cues.push({ start: time(a), end: time(b), text: plain(body.join('\n').replace(/\[br\]/gi, '\n')) });
    } else if (id === 'jacosub') {
      const directive = /^#T(?:IMERES)?\s*(\d+)$/i.exec(line);
      if (directive) {
        ticks = +directive[1];
        if (!ticks) return bad();
        continue;
      }
      if (line.startsWith('#')) return bad('Only the JACOsub timer-resolution directive is supported.');
      const parts = /^(\S+)\s+(\S+)\s+(.+)$/.exec(line);
      if (!parts) return bad();
      const read = (val: string) => {
        if (/^@\d+$/.test(val)) return Math.round((+val.slice(1) * 1000) / ticks);
        const pieces = /^(\d+:\d+:\d+)\.(\d+)$/.exec(val);
        if (!pieces) return bad();
        return time(pieces[1]) + Math.round((+pieces[2] * 1000) / ticks);
      };
      cues.push({
        start: read(parts[1]),
        end: read(parts[2]),
        text: parts[3]
          .replace(/^(?:JL|JR|JC|JD)\s+/i, '')
          .replace(/\\n/g, '\n')
          .replaceAll('~', ' '),
      });
    } else return bad();
  }
  if (id === 'lrc') {
    cues.sort((a, b) => a.start - b.start);
    for (let i = 0; i < cues.length; i++) cues[i].end = cues[i + 1]?.start ?? cues[i].start + lastDuration;
  }
  return { cues, fps: id === 'microdvd' ? rate : undefined, embeddedRate };
}

export function parseCaptions(source: string, id: Caption, fps = 25) {
  const s = normalize(source);
  if (!s || s.length > 1048576 || s.split('\n').length > 50000)
    return bad('Choose a subtitle file up to 1 MiB with 50,000 lines or fewer.');
  const track =
    id === 'ass'
      ? { cues: events(s) }
      : id === 'ttml'
        ? { cues: xmlCues(s) }
        : id === 'sami' || id === 'realtext'
          ? { cues: tagged(s, id) }
          : id === 'srt' || id === 'vtt' || id === 'sbv'
            ? { cues: blocks(s, id) }
            : timedLines(s, id, fps);
  const { cues } = track;
  if (!cues.length || cues.length > 10000) return bad('Use between 1 and 10,000 timed captions.');
  let last = 0;
  for (const [index, c] of cues.entries()) {
    if (
      !c.text ||
      c.text.length > 8192 ||
      !Number.isInteger(c.start) ||
      !Number.isInteger(c.end) ||
      c.start < 0 ||
      c.end <= c.start ||
      c.end >= 360000000
    )
      return bad('Check caption ' + (index + 1) + '. Include text and an end time after its start.');
    last = Math.max(last, c.end);
  }
  const summary: Track = {
    count: cues.length,
    first: cues[0],
    last,
    ...('fps' in track ? { fps: track.fps, embeddedRate: track.embeddedRate } : {}),
  };
  return { cues, summary };
}
const assHeader =
  '[Script Info]\nScriptType: v4.00+\nPlayResX: 1280\nPlayResY: 720\n\n[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding\nStyle: Default,Arial,36,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,0,0,0,0,100,100,0,0,1,2,0,2,24,24,30,1\n\n[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n';
function encode(cues: Cue[], to: Caption) {
  const body = cues
    .map(({ start, end, text }, i) => {
      const a = clock(start),
        b = clock(end);
      if (to === 'ttml')
        return '<p begin="' + a + '" end="' + b + '">' + escapeText(text).replaceAll('\n', '<br/>') + '</p>';
      if (to === 'ass') {
        if (/[{}]|\\[nhN]/.test(text) || end >= 36000000)
          return bad('ASS needs times below 10 hours and plain text without override codes.');
        return (
          'Dialogue: 0,' +
          a.slice(1, -1) +
          ',' +
          b.slice(1, -1) +
          ',Default,,0,0,0,,' +
          text.replaceAll('\n', '\\N')
        );
      }
      if (to === 'lrc') {
        if (/^\[\d+:/.test(text)) return bad('Avoid time tags at the start of a lyric.');
        return (
          '[' +
          String(Math.floor(start / 60000)).padStart(2, '0') +
          ':' +
          a.slice(6, -1) +
          ']' +
          text.replaceAll('\n', ' ')
        );
      }
      const line =
        to === 'sbv'
          ? a + ',' + b
          : to === 'srt'
            ? i + 1 + '\n' + a.replace('.', ',') + ' --> ' + b.replace('.', ',')
            : a + ' --> ' + b;
      return line + '\n' + escapeText(text);
    })
    .join(['ass', 'lrc', 'ttml'].includes(to) ? '\n' : '\n\n');
  if (to === 'ttml')
    return (
      '<?xml version="1.0" encoding="UTF-8"?>\n<tt xmlns="http://www.w3.org/ns/ttml" xml:lang="" xml:space="preserve"><body><div>\n' +
      body +
      '\n</div></body></tt>\n'
    );
  return (to === 'vtt' ? 'WEBVTT\n\n' : to === 'ass' ? assHeader : '') + body + '\n';
}

export function convertCaptions(s: string, from: string, to: string, { offsetMs, captionFps }: Timing) {
  if (!isCaption(from) || !isCaption(to) || !captionRoutes[from].some((id) => id === to))
    return bad('Choose a supported subtitle output.');
  if (!Number.isSafeInteger(offsetMs) || Math.abs(offsetMs) > 3600000)
    return bad('Choose a shift within one hour.');
  const { cues } = parseCaptions(s, from, captionFps);
  const factor = to === 'ass' || to === 'lrc' ? 10 : 1;
  const shift = (value: number) => {
    const ms = value + offsetMs;
    if (ms < 0) return bad('This shift puts a caption before the video starts. Move the captions later.');
    if (ms >= 360000000) return bad('Shifted times must stay below 100 hours.');
    return Math.round(ms / factor) * factor;
  };
  for (const c of cues) {
    c.start = shift(c.start);
    c.end = shift(c.end);
    if (c.end <= c.start) return bad('A caption is too short for this format. Choose SRT or VTT.');
  }
  const output = encode(cues, to);
  const check = parseCaptions(output, to).cues;
  if (
    check.length !== cues.length ||
    check.some(
      (v, i) =>
        v.start !== cues[i].start ||
        (to !== 'lrc' && v.end !== cues[i].end) ||
        v.text !== (to === 'lrc' ? cues[i].text.replaceAll('\n', ' ') : cues[i].text),
    )
  )
    return bad('Could not preserve every caption. Try another output.');
  return {
    blob: new Blob([output], { type: captionFormats[to][2] }),
    note:
      check.length +
      (check.length === 1 ? ' caption' : ' captions') +
      (offsetMs ? ' · ' + (offsetMs > 0 ? '+' : '') + offsetMs + ' ms' : ''),
    preview: [
      to === 'lrc' ? ['Start', 'Lyric'] : ['Start', 'End', 'Caption'],
      ...check
        .slice(0, 5)
        .map((c) => [clock(c.start), ...(to === 'lrc' ? [] : [clock(c.end)]), c.text.slice(0, 160)]),
    ],
  };
}
