import {HeicGuidePage,heicGuideMeta,type HeicGuideCopy} from '@/components/heic-guide';
const copy:HeicGuideCopy={
 slug:'heic-to-jpg',
 title:'How to turn iPhone HEIC photos into JPG',
 description:'A step-by-step guide to converting HEIC and HEIF photos from an iPhone into JPG files in the browser, including quality, batch order and the files that fail.',
 intro:'An iPhone camera saves photos as HEIC by default: a HEIF container with an HEVC-coded image. Windows machines without the HEIF extension, older Android galleries and many upload forms will not open one. Converting to JPG takes a few seconds per photo and does not change the picture you see.',
 toolHref:'/heic-to-jpg',toolLabel:'Open HEIC to JPG',
 steps:[
  'Open HEIC to JPG. Choose files, or drag a folder of photos onto the drop area. A batch is converted in one pass and each photo gets its own row.',
  'Leave the quality at 90% for photos you intend to keep. That is visually identical to the original for photographs and usually about a third of the HEIC size. Drop to 75% to 80% when the file is going into an email or a chat.',
  'Press Convert to JPG. Each finished row shows the JPG size and the pixel dimensions, and a JPG button appears on it.',
  'Download the files you need. The originals are untouched, so you can keep the HEIC and the JPG side by side.',
  'Open one converted photo before you send the batch. Check that a portrait shot is still upright and that the detail you care about is sharp.'
 ],
 check:'The row shows the decoded size, such as 1280x854, which should match the photo your phone took. The file you download opens as a normal JPG in any gallery or browser. The camera rotation is applied, so a photo taken in portrait comes out portrait.',
 limits:'This converts a photo to a JPG. It does not keep the depth data, Live Photo video, HDR gain maps or the original metadata, and it cannot recover a photo that was damaged before you started. A file that is not really HEIC is reported by name and skipped, and the rest of the batch still converts.',
 faq:[
  ['Are my photos uploaded?','No. The HEIF decoder and the JPEG encoder both run in this browser tab.'],
  ['Why does one row say it is not a HEIC photo?','The file is a JPEG or another format with a .heic name, or a container this decoder cannot read. Convert that one from its real format.'],
  ['Does converting lose quality?','A JPG at 90% is a re-encode, so it is not mathematically lossless, but for a photograph the difference is not visible. Keep the HEIC if you need the original.'],
  ['Can I convert a whole album?','Add as many files as you like; the limit is the memory of the device, not an upload quota. On a phone, do a few dozen at a time.']
 ],
 sibling:{href:'/guides/heic-to-pdf',title:'Turn iPhone HEIC photos into a PDF'}
};
export const metadata=heicGuideMeta(copy);
export default function Page(){return <HeicGuidePage copy={copy}/>;}
