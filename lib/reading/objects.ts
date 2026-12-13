import { PDFDocument, PDFName, PDFDict, PDFRawStream, PDFString, PDFHexString } from 'pdf-lib';
import { download } from './workspace';
const key = PDFName.of;
export async function pageObjects(file: File, index: number) {
  const document = await PDFDocument.load(await file.arrayBuffer(), { updateMetadata: false });
  const page = document.getPage(index);
  const annotations = page.node.Annots();
  const links: { index: number; url: string }[] = [];
  for (let i = 0; i < (annotations?.size() ?? 0); i++) {
    const link = annotations!.lookupMaybe(i, PDFDict);
    if (link?.get(key('Subtype')) !== key('Link')) continue;
    const action = link.lookupMaybe(key('A'), PDFDict);
    if (action?.get(key('S')) !== key('URI')) continue;
    const uri = action.lookup(key('URI'));
    if (uri instanceof PDFString || uri instanceof PDFHexString)
      links.push({ index: i, url: uri.decodeText() });
  }
  const resources = page.node.Resources();
  const objects = resources?.lookupMaybe(key('XObject'), PDFDict);
  const images = (objects?.entries() ?? []).flatMap(([id]) => {
    const image = objects!.lookup(id);
    if (
      !(image instanceof PDFRawStream) ||
      image.dict.get(key('Subtype')) !== key('Image') ||
      image.dict.has(key('ImageMask'))
    )
      return [];
    return [
      {
        id: id.decodeText(),
        size: String(image.dict.get(key('Width'))) + ' × ' + String(image.dict.get(key('Height'))),
      },
    ];
  });
  return {
    links,
    images,
    async save(urls: string[], replacements: Record<number, File>) {
      for (const [i, link] of links.entries()) {
        if (link.url === urls[i]) continue;
        const next = new URL(urls[i]);
        if (!['https:', 'http:'].includes(next.protocol)) throw Error('Enter an HTTP or HTTPS address.');
        const original = annotations!.lookup(link.index, PDFDict).clone();
        original.set(
          key('A'),
          document.context.obj({
            S: 'URI',
            URI: PDFString.of(next.href.replace(/[()]/g, (c) => (c === '(' ? '%28' : '%29'))),
          }),
        );
        const local = page.node.Annots()!.clone();
        local.set(link.index, document.context.register(original));
        page.node.set(key('Annots'), local);
      }
      if (objects && resources && Object.keys(replacements).length) {
        const local = resources.clone(),
          updated = objects.clone();
        for (const [i, file] of Object.entries(replacements)) {
          if (file.size > 20 * 1024 * 1024) throw Error('Choose an image under 20 MB.');
          const buffer = await file.arrayBuffer();
          const replacement =
            file.type === 'image/png' ? await document.embedPng(buffer) : await document.embedJpg(buffer);
          updated.set(key(images[+i].id), replacement.ref);
        }
        local.set(key('XObject'), updated);
        page.node.set(key('Resources'), local);
      }
      download(
        new Blob([new Uint8Array(await document.save())], { type: 'application/pdf' }),
        'edited-page.pdf',
      );
    },
  };
}
