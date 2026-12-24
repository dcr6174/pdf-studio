import {accepted,tools} from './tools';

/**
 * Tool-specific answers for the three standard questions, for the tools where a
 * generic answer would be vague or misleading. Every entry keeps the same three
 * questions so the pages and their structured data stay consistent, and may add
 * one more where a tool has a real caveat a reader needs.
 * A tool with no entry keeps the general answer: a made-up specific one would be
 * worse than a true general one.
 */
const toolFaq:Record<string,[string,string][]>={
 merge:[
  ['Which files can I use?','PDFs, two or more. A PDF with fillable fields needs a choice first: protect the fields, or make them read-only so the merged copy keeps the filled values.'],
  ['Is this free?','Yes. No account, no watermark, and the merged file downloads straight away.'],
  ['Do my documents leave my device?','No. Pages are copied and combined in this browser, and nothing is uploaded.'],
  ['Why do I get a form warning?','Copying pages between files cannot carry interactive fields safely. Fill the forms first, then choose protect or make read-only.']],
 compress:[
  ['Which files can I use?','One PDF at a time. A scan or a photo-heavy file shrinks most; a PDF that is already optimised may barely change, and the result reports the new size.'],
  ['Is this free?','Yes. No account and no watermark, at every quality level.'],
  ['Do my documents leave my device?','No. Compression runs in this browser, including the image modes that rebuild pages.']],
 split:[
  ['Which files can I use?','One PDF. Page numbers are positions in the file, so a cover page can shift the numbers printed on the pages.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Pages are copied into a new file in this browser; the original is untouched.']],
 organize:[
  ['Which files can I use?','One or more PDFs. Pages can be reordered, rotated, duplicated and deleted before you export.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The workspace is local to this browser, and nothing is uploaded.']],
 'native-text':[
  ['Which files can I use?','A PDF with real, selectable text, such as one exported from Word or Google Docs. A scan needs Recognize text first, and the edited page is then rebuilt as an image.'],
  ['Is this free?','Yes. No account and no watermark, including the recognition path for scans.'],
  ['Do my documents leave my device?','No. Editing and recognition run in this browser. The recognition model is downloaded to the browser, not your file.']],
 sign:[
  ['Which files can I use?','A PDF. You can draw, type or upload a signature, then place it on one page or apply it to several.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The signature is placed in this browser and the file is not uploaded.'],
  ['Is this a certificate signature?','No. It is a visual signature: it looks signed but carries no certificate and does not verify identity. Use a signing service when the signature has to be provable.']],
 images:[
  ['Which files can I use?','JPG, PNG and WebP images, mixed in one document if you like. Each image becomes one page, in the order you arrange.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Images are read and assembled into a PDF in this browser; nothing is uploaded.']],
 word:[
  ['Which files can I use?','A PDF with selectable text. Pages that are only a scan are kept as images, and text inside those images cannot be edited.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The .docx is built in this browser, and the PDF is not uploaded.']],
 docx:[
  ['Which files can I use?','A .docx file. An older .doc has to be saved as .docx first, and the conversion takes the text only: images and tables are not carried over.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The document is read and rebuilt as a PDF in this browser.']],
 jpg:[
  ['Which files can I use?','A PDF. Every page becomes a JPG at the resolution you pick, 72, 144 or 300 DPI, in one ZIP.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Pages are rendered to images in this browser.']],
 png:[
  ['Which files can I use?','A PDF. Every page becomes a lossless PNG at 72, 144 or 300 DPI, in one ZIP.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Rendering happens in this browser.']],
 rotate:[
  ['Which files can I use?','One or more PDFs. Each page turns 90 degrees clockwise per tap, and a page range covers a set of pages at once.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Rotation is written into a new copy in this browser.']],
 encrypt:[
  ['Which files can I use?','A PDF, with a password of at least eight characters. If the file is already protected, enter its current password first.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Encryption is applied in this browser with AES-256.'],
  ['Can I recover a forgotten password?','No. There is no recovery, so keep the password and an unprotected original somewhere safe.']],
 decrypt:[
  ['Which files can I use?','A password-protected PDF whose password you know. The tool does not guess or break a password.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The file is unlocked in this browser with the password you type.'],
  ['Is the unlocked copy still private?','No. It opens for anyone who has it, so send it the way you would send any unencrypted file.']],
 ocr:[
  ['Which files can I use?','A PDF, including scans and photographed pages. Choose the recognition language; pages that already have text can be skipped.'],
  ['Is this free?','Yes. No account and no watermark. The recognition model is downloaded to your browser the first time you use a language.'],
  ['Do my documents leave my device?','No. Recognition runs in this browser with a local model; the page images are not uploaded.']],
 redact:[
  ['Which files can I use?','A PDF. Mark the areas to remove; the export rebuilds every page as an image so the covered text is gone, not just hidden.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Redaction is applied in this browser.']],
 watermark:[
  ['Which files can I use?','One PDF at a time. The text can be up to 120 characters, and you choose all pages or a page range.'],
  ['Is this free?','Yes. No account, and no watermark is added to the result beyond the one you typed.'],
  ['Do my documents leave my device?','No. The watermark is drawn into a new copy in this browser.']],
 numbers:[
  ['Which files can I use?','A PDF. Choose a position, a number format, a starting number and the pages to number.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Numbers are written into a new copy in this browser.']],
 xlsx:[
  ['Which files can I use?','A PDF with selectable text. Rows come from text lines, so a scan needs OCR first and complex tables need cleanup.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. The spreadsheet is built in this browser from the extracted text.']],
 form:[
  ['Which files can I use?','A PDF that already has fillable fields. A flat or scanned form has nothing to fill; use Create a fillable form for a new one.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave my device?','No. Field values are read and written in this browser, and nothing is submitted anywhere.']],
 resize:[
  ['Which files can I use?','One PDF at a time. Choose A4, US Letter or a custom width and height in millimetres, in portrait or landscape. A page range narrows the job; pages you leave out keep their original size.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave your device?','No. The pages are rebuilt in this browser and nothing is uploaded.'],
  ['Does Fill cut my content away?','No. Fill scales the page to cover the sheet and hides the edges; the hidden content stays in the PDF, so it is not redaction. Fit keeps the whole page inside a 20-point margin instead. Resized pages can also lose links and form fields, so keep the original.']],
 nup:[
  ['Which files can I use?','One PDF. Choose 2, 4, 6, 9 or 16 pages per sheet, landscape or portrait, and a sheet margin in points: 20 by default, 0 to 100.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave your device?','No. The sheets are built in this browser and nothing is uploaded.'],
  ['What happens to links and form fields?','They are not kept. Bookmarks, links and editable fields are dropped when pages are placed on a sheet, so print the sheets and keep the original for anything interactive.'],
  ['Why is the last sheet only partly filled?','That is arithmetic, not a missing page. The sheet count updates as you change the number per sheet: 6 pages at 4 per sheet is 2 sheets, and the last one is half full.']],
 flatten:[
  ['Which files can I use?','One PDF. The default mode makes its form fields read-only and keeps the text; the image mode turns every page into a picture.'],
  ['Is this free?','Yes. No account and no watermark.'],
  ['Do my documents leave your device?','No. The file is rebuilt in this browser and nothing is uploaded.'],
  ['Does flattening stop someone editing my PDF?','Not completely. The read-only mode removes editable fields but keeps selectable text, and other annotations stay in place; the image mode removes text, links and fields because each page becomes a picture. Neither mode protects the file. Use Protect PDF with a password when you need that.'],
  ['My PDF has no form fields. What does it do?','The read-only mode has nothing to change in a PDF without form fields. Use the image mode when you need a flat picture of each page instead.']],

};

/** Standard questions appended to Studio tool pages so structured data matches the visible list. */
export function studioGenericFaq(id:string):[string,string][]{
 const specific=toolFaq[id];
 if(specific)return specific;
 const tool=tools.find(x=>x.id===id);
 const formats=accepted(id).replaceAll('.','').toUpperCase();
 return [
  ['Which files can I use?',`Supported inputs: ${formats}. ${tool?.note??tool?.description??''}`],
  ['Is this free?','Core tools require no account or subscription and add no watermark.'],
  ['Do my documents leave my device?','Document processing runs in your browser. PDF Studio does not upload document files. Explicitly saved drafts and My files remain in this browser until deleted. Read aloud may use network-backed browser voices.']
 ];
}

/** The two standard questions the standalone tool page shows after its own list. */
export const newToolGenericFaq:[string,string][]=[
 ['Is this free?','Yes. It needs no account and adds no watermark.'],
 ['Do my documents leave my device?','No. The file is processed in your browser and is not uploaded. Closing the tab clears it.'],
];
