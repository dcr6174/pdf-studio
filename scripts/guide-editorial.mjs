import assert from 'node:assert/strict';

// Limit spelling checks to known guide vocabulary. Inflections and technical
// meanings outside this list need editorial review, not automatic replacement.
const stems = 'ఫైల్ ఫోన్ బ్రౌజర్ టూల్ ఫారమ్ ఫీల్డ్ కోడ్ డాక్యుమెంట్ సైట్ ఇమేజ్ శాంపిల్ ఫాంట్ స్క్రీన్ యాప్ స్కాన్ టెక్స్ట్'.split(' ');
const loanSuffix = new RegExp(
  '(?:' + stems.flatMap((stem) => [stem, stem.slice(0, -1)]).join('|') + ')(?:లో|తో|ను|ని|కు|పై)',
  'u',
);
const wrongObject = new RegExp('(?:' + stems.join('|') + ')\\u200cని', 'u');
const terms = {
  en: /\b(?:utilise|prior to|in order to)\b/iu,
  hi: /(?:फ़ाइल|PDF) का आकार|(?:^|\s)प्रति(?:याँ|यों)?(?=[\s।,.?!]|$)|नमून[ाेों]|पन्न[ाेों]|दस्तावेज|अंतरण|निर्यात|आयात|उपकरण|प्रारूप|पृष्ठ संख्या|चयन करें|सत्यापित करें|अवांछित|संपादित करें|हस्ताक्षर|विलय करें|विभाजित करें|ज़ाँच|गैरज़रूरी|फाइल|फोटो|फॉर्म/u,
  'zh-CN': /檔案|儲存|軟體|解析度|點選|滑鼠|下載|檔名|連結/u,
  'zh-TW': /文件夹|文件夾|保存|软件|分辨率|点击|上传|下载|鼠标|鏈接|简历|簡歷/u,
  te: /అంతర్జాలం|సంగణకం|సంలగ్నం|దస్త్రాన్ని|క్రమం|ఫీల్డ్ల|చెరో\s*పేజ/u,
};

export function checkGuideText(value, path) {
  const tag = path.split('.')[0];
  const match = terms[tag]?.exec(value.normalize('NFC'));
  assert(!match, 'Review word list at ' + path + ' — ' + match?.[0]);
  if (tag !== 'te') return;
  assert(!/(?<!\u0c4d)\u200c|\u200d/u.test(value), 'Misplaced join control ' + path);
  assert(
    !loanSuffix.test(value) && !/వెబ్సైట్|అప్లోడ్|డౌన్లోడ్|ఫారమ్ల|ఫీల్డ్ల/u.test(value),
    'Expected halant and ZWNJ before loanword suffix ' + path,
  );
  assert(
    !wrongObject.test(value) && !/(?:PDF(?: [AB])?|JPG|DOCX|ZIP|PNG|బిల్లు|కార్డు)ని|(?:పేజీ|కాపీ)ను/u.test(value),
    'Review Telugu object suffix ' + path,
  );
}
