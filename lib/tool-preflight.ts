/**
 * One line a reader should know before they start, for the tools where the wrong
 * file or the wrong setting wastes the attempt. Everything here is a fact about
 * the tool itself: the field choice merge asks for, the resolution choices, the
 * missing password recovery. Tools with nothing to warn about have no entry.
 */
export const toolPreflight:Record<string,string>={
 merge:'If any of the PDFs has fillable fields, decide before you start whether the merged copy should keep them: the tool asks you to protect the fields or make them read-only.',
 compress:'Note the original size and whether the text has to stay selectable. Image modes shrink more, but they remove text, links and forms.',
 split:'Check the printed page numbers against the positions in the file. A cover page shifts every printed number by one.',
 organize:'Decide whether the export should keep fillable fields editable. Copying pages cannot carry interactive fields safely.',
 'native-text':'Click a word first. If nothing selects, the page is a scan: run Recognize text, which rebuilds the edited page as an image.',
 sign:'A visual signature is not a certificate. If the recipient has to verify who signed, this is the wrong tool.',
 images:'Put the images in the order you want the pages and check their orientation first. Each image becomes one page.',
 word:'Select a word in the PDF first. If nothing selects, the page is a scan and will arrive in Word as an image.',
 docx:'This takes the text only. When the layout matters, save as PDF inside Word instead.',
 jpg:'Choose the resolution before you start: 72 DPI for screen, 144 for normal use, 300 for print.',
 png:'Choose the resolution before you start, and expect larger files than JPG: PNG is lossless.',
 rotate:'Decide whether the page is sideways or mirrored. Rotate turns it; Mirror flips it, and flipped text reads backwards.',
 encrypt:'Write the password down before you start. The file is encrypted with AES-256 and there is no recovery.',
 decrypt:'Have the current password ready. The tool cannot open a file whose password you do not know.',
 ocr:'Pick the language of the text. The first run downloads the recognition model to your browser, and pages that already have text can be skipped.',
 redact:'Marking a box is only the start: the export rebuilds every page as an image, so the covered text is gone rather than hidden.',
 watermark:'Decide whether the mark has to sit behind the text. This tool draws it over the page, so lower the opacity when the text must stay readable.',
 numbers:'Check whether the pages already carry a printed number. This adds a new one; it does not replace the old one.',
 xlsx:'A scan has no rows to extract. Run OCR first, and expect to fix columns after the import.',
 form:'Check that the PDF has fillable fields. A flat or scanned form needs Create a fillable form instead.',
};

export const inspectorHref='/tools/pdf-inspector';
export const inspectorLabel='PDF Inspector';

/** The line for a tool, or undefined when the tool has nothing specific to warn about. */
export function preflightFor(id:string):string|undefined{
 return toolPreflight[id];
}
