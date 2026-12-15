import {HeicGuidePage,heicGuideMeta,type HeicGuideCopy} from '@/components/heic-guide';
const copy:HeicGuideCopy={
 slug:'heic-to-pdf',
 title:'How to turn iPhone HEIC photos into a PDF',
 description:'A step-by-step guide to putting HEIC and HEIF photos from an iPhone into one PDF, with the paper size, page order and photo orientation to check before you send it.',
 intro:'Photographing a form, a receipt or a signed page with an iPhone leaves you with a HEIC file per shot. A recipient usually wants one PDF. This puts each photo on its own page, keeps the order you added them in, and does the work on your device.',
 toolHref:'/heic-to-pdf',toolLabel:'Open HEIC to PDF',
 steps:[
  'Open HEIC to PDF and choose the photos. Add them in the order you want the pages, because the list order is the page order.',
  'Choose the page size. A4 is the safe choice for printing in most of the world, US Letter for the United States and Canada, and Fit the photo when the page should match the image exactly with no paper around it.',
  'Set Orientation to Match the photo so a portrait photo gets a portrait page, or force Portrait or Landscape when the recipient expects a fixed page shape.',
  'Press Convert to PDF. Every row reports Page ready with the pixel size, and the page count and file size are shown next to the download button.',
  'Open the PDF and look at the first and last page. Check that the page order matches the paper, that nothing is cropped, and that the smallest writing is readable.'
 ],
 check:'The download reports the page count, and it should equal the number of photos that converted. Each page carries the photo at full resolution, centred inside the margins of the paper you chose, so nothing is cut off. A portrait photo stays portrait.',
 limits:'The pages are photographs, so the text on them is not selectable and cannot be searched. Run OCR on the PDF if the recipient needs searchable text. Very large batches are limited by the memory of the device, and a file that is not a real HEIC is reported and skipped.',
 faq:[
  ['Are the photos uploaded anywhere?','No. The photos are decoded and assembled into the PDF inside this browser tab.'],
  ['How many photos can go into one PDF?','A few dozen phone photos convert comfortably on a laptop or a recent phone. The limit is device memory, not an upload quota.'],
  ['Can I reorder pages after converting?','Not on this page. Add the photos in the order you want, or use the PDF tools to reorder pages afterwards.'],
  ['Will the PDF be searchable?','No. Each page is a photo. Use OCR after converting when the text needs to be selectable.']
 ],
 sibling:{href:'/guides/heic-to-jpg',title:'Turn iPhone HEIC photos into JPG'}
};
export const metadata=heicGuideMeta(copy);
export default function Page(){return <HeicGuidePage copy={copy}/>;}
