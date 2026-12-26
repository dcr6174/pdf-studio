import type {CheckPageCopy} from '@/components/tool-check-page';

/**
 * Page copy for the stored-property check pages. The checks themselves live in the
 * file-tool registry; this file only holds the words around them.
 */
export const toolCheckPages:Record<string,CheckPageCopy>={
 'poster-tiler':{
  slug:'poster-tiler',
  title:'Poster Tiler',
  subtitle:'One oversized page in, ordinary sheets out, at true size.',
  heading:'Print a large PDF page on A4 or Letter sheets',
  intro:'A poster, a site plan or a sewing pattern is often saved as one oversized page that no home printer can take. This cuts that page into a grid of ordinary sheets at true size, with a small overlap at every join and crop marks in the corners, so the printed pieces line up when you tape them together.',
  steps:[
   'Choose the PDF, or drop it on the page. Nothing is uploaded.',
   'Pick A4 or US Letter. The grid and the number of sheets update before you download.',
   'Print every sheet at 100% or Actual size, with Fit to page turned off, then trim along the crop marks and join the overlap.'
  ],
  detail:'Each sheet carries the same part of the page at its real printed size, so a 50 mm label on the poster measures 50 mm on the paper. The overlap is 5 mm: it is the strip you trim or glue over, and it is why a join never leaves a hairline gap.',
  checks:'Count the sheets against the grid shown (for example 3 × 2 = 6 sheets) and confirm the first sheet shows the top-left corner of the poster. If a sheet is blank, the printer scaled the page; print it again at 100%.',
  related:[
   {href:'/tools/merge-pdf',title:'Merge PDF',description:'Join the tiled sheets, or any other documents, into one file.'},
   {href:'/tools/compress-pdf',title:'Compress PDF',description:'Make the tiled file smaller before you email it to a print shop.'},
   {href:'/tools/rotate-pdf',title:'Rotate PDF',description:'Turn the page before tiling when the poster is meant to be landscape.'}
  ],
  faq:[
   ['Does the print stay at the right size?','Yes. Sheets are cut at their real size with no scaling, so a measurement on the poster matches the paper. The only thing that changes the scale is your printer dialog, which is why it must stay at 100%.'],
   ['Why is there an overlap?','A 5 mm strip is repeated at every join. Paper edges are never perfectly straight, so you trim inside the overlap and the two sheets meet without a white line.'],
   ['Is my file uploaded?','No. The page is split in this browser tab and the file never leaves the device.'],
   ['What about a PDF with several pages?','Every page is tiled, in order, with the same grid. Use the first sheet of each page as the start of that page.']
  ]
 },
 'resume-matcher':{
  slug:'resume-matcher',
  title:'Resume Match',
  subtitle:'Which of the posting\u2019s own words your resume never says.',
  heading:'Check a resume against a job description',
  intro:'A posting lists the words it is screening for. This reads the posting and your resume, shows which of those words your resume never mentions, and checks that the sections a recruiter looks for are there. It is a word count, not a model: nothing is uploaded, nothing is scored against other applicants, and no account is needed.',
  steps:[
   'Paste your resume text, or read it from a PDF or TXT file.',
   'Paste the job description, requirements list included.',
   'Check the match, then look at the words marked missing and the sections marked not found.'
  ],
  detail:'The words come from the posting itself: the vocabulary it repeats, and two-word phrases it writes together such as a job title or a named practice. A word counts as mentioned when your resume uses it, including ordinary variations like manage and managing. Nothing is rewritten for you and no text leaves the browser tab.',
  checks:'Treat a missing word as a question, not a verdict: either the work is there and the resume does not say it in the posting\u2019s words, or it is not part of your history and belongs nowhere near the resume. The section list is a reminder of what a first reader looks for, not a rule about layout.',
  related:[
   {href:'/tools/merge-pdf',title:'Merge PDF',description:'Put the resume and its attachments into one file for an application.'},
   {href:'/tools/compress-pdf',title:'Compress PDF',description:'Bring the file under a portal\u2019s upload limit.'},
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'Check what a PDF actually contains before you send it.'}
  ],
  faq:[
   ['Is this an AI review?','No. There is no model and no scoring of your experience. The tool counts the words the posting uses and reports which ones your resume does not contain.'],
   ['Do I need an account?','No, and nothing is uploaded. The two texts are compared in this browser tab and then dropped when you close it.'],
   ['Should I add every missing word?','Only where it is true. A word you cannot defend in an interview is worse than a gap the posting notices.'],
   ['Why does it miss a skill I have?','Because the posting names it differently, or the resume hides it in a sentence rather than saying it plainly. Use the posting\u2019s word where it fits.']
  ]
 },
 'printable-paper':{
  slug:'printable-paper',
  title:'Printable Paper',
  subtitle:'A sheet of paper you can actually write on, at the size it says.',
  heading:'Print dot grid, hex, isometric, Cornell or stave paper',
  intro:'Pick the paper you need and print it: 5 mm graph, 5 mm dots, 6 mm hexagons, isometric triangles, a Cornell notes page or twelve music staves. Every line is drawn as a vector at the sheet\u2019s real size, so the squares measure 5 mm on the paper and the staves sit where a musician expects them.',
  steps:[
   'Choose the paper type on the right. The preview updates before you download.',
   'Choose A4 or US Letter.',
   'Download the PDF and print it at 100% or Actual size, with Fit to page turned off.'
  ],
  detail:'The page is drawn in the browser with millimetres as the unit, so nothing is scaled on the way to the printer. A 12 mm margin is left on every side because most printers cannot reach the edge of the sheet. The preview and the PDF come from the same geometry, which is why the sheet you see is the sheet you get.',
  checks:'Hold a ruler against the print: five squares should measure 25 mm. If they do not, the printer dialog scaled the page and the sheet needs printing again at 100%.',
  related:[
   {href:'/tools/poster-tiler',title:'Poster Tiler',description:'Print one oversized page across several sheets.'},
   {href:'/tools/merge-pdf',title:'Merge PDF',description:'Put several printed sheets into one file.'},
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'Check what a PDF contains before you send it.'}
  ],
  faq:[
   ['Is the paper really 5 mm?','Yes. The PDF is drawn at the sheet\u2019s true size with a 12 mm margin, so the grid measures 5 mm on the printed page as long as the printer dialog is set to 100%.'],
   ['Why is there a margin?','Most printers cannot print to the edge of the sheet. The 12 mm margin keeps every line on the paper instead of half of them missing.'],
   ['Can I get a different paper size?','A4 and US Letter are the two offered. For anything larger, print the sheet on the bigger paper your printer takes, or use Poster Tiler to spread a page across several sheets.'],
   ['Is anything uploaded?','No. The page is drawn in this browser tab as vector lines and the PDF is made on your device.']
  ]
 },
 'signature-generator':{
  slug:'signature-generator',
  title:'Signature Generator',
  subtitle:'Draw or type a signature, get a transparent PNG sized in millimetres.',
  heading:'Make a signature image for a form',
  intro:'Forms ask for a signature image, usually with a width in millimetres and a background that must be transparent. Draw the signature with a finger or a mouse, or type your name in a handwriting style, then download a PNG with no background at 300 dpi, cut to the ink.',
  steps:[
   'Draw in the box, or switch to Type and write your name in one of the four styles.',
   'Pick the ink, the pen weight and the printed width the form asks for.',
   'Download the PNG. The background is transparent and the file is cut to the edge of the ink.'
  ],
  detail:'The export is sized from the ink itself: a 50 mm signature is 591 pixels wide at 300 dpi, and the height follows the shape of your signature rather than a fixed box. A small margin is kept around the stroke so a form does not clip the first or last letter.',
  checks:'Check the reported pixel size against the form. Open the PNG on a white page and on a dark one: a transparent background shows the page through, while a white rectangle means the form will print a box around your signature.',
  related:[
   {href:'/tools/signature-cleaner',title:'Signature Cleaner',description:'Turn a photo of a signature into a clean black-on-transparent image.'},
   {href:'/tools/signature-resizer',title:'Signature Resizer',description:'Bring a signature file under the exact size a portal asks for.'},
   {href:'/tools/sign-pdf',title:'Sign PDF',description:'Place the signature on a document and export it.'}
  ],
  faq:[
   ['Is this a digital signature?','No. It is a picture of your signature. Certificate-based signing is a different job; Sign PDF places a drawn signature on a document.'],
   ['Why is the background transparent?','Because a form prints what is in the file. A transparent PNG shows the paper behind it, so no white box appears around the signature.'],
   ['What size should I choose?','Whatever the form states. A 30 to 50 mm width covers most Indian bank, exam and passport forms; the tool reports the exact pixel size it produced at 300 dpi.'],
   ['Is my signature uploaded?','No. The drawing and the export happen in this browser tab.']
  ]
 },
 'large-print-pdf':{
  slug:'large-print-pdf',
  title:'Large Print PDF',
  subtitle:'The same words, set big enough to read comfortably.',
  heading:'Reflow a PDF into large print pages',
  intro:'A document set in 9 pt type is hard work for anyone with tired eyes, and impossible for some readers. This takes the text of a PDF and reflows it onto new pages at 18, 24 or 30 pt, with every output page marked with the page it came from.',
  steps:[
   'Choose the PDF. A file with selectable text works best; a scan needs OCR first.',
   'Pick the size and the paper. The new file is built as soon as you choose.',
   'Download and print, or read it on screen. Each page starts with the original page number.'
  ],
  detail:'The text is reflowed to the width of the page, so a line is never cut off and a word is never split. Images, tables, colours and form fields are not carried over: this makes a readable copy of the words, not a copy of the design.',
  checks:'Open the first page and compare it with the original: the opening words should match, and the marker should name the page they came from. If a page says it has no selectable text, that page is a scan and needs OCR before it can be set in large print.',
  related:[
   {href:'/tools/ocr-pdf',title:'Searchable PDF',description:'Add a text layer to a scan so it can be reflowed.'},
   {href:'/tools/pdf-text-by-page',title:'PDF Text by Page',description:'Read the plain text of each page instead of reflowing it.'},
   {href:'/tools/printable-paper',title:'Printable Paper',description:'Print your own note paper for writing by hand.'}
  ],
  faq:[
   ['Does it keep images and tables?','No. Only the words are carried over, which is what makes the larger type possible. Keep the original for anything where the layout matters.'],
   ['Why does a page say it has no text?','That page is a picture of text, usually a scan. Run it through the OCR tool first, then set the result in large print.'],
   ['Which size should I choose?','18 pt is comfortable large print, 24 pt suits reading on screen or at arm\u2019s length, and 30 pt is for posters, low vision or reading across a room.'],
   ['Is the file uploaded?','No. The text is extracted and the new PDF is built in this browser tab.']
  ]
 },
 'pdf-to-audio':{
  slug:'pdf-to-audio',
  title:'PDF to Audio',
  subtitle:'Have a document read aloud by the voice your device already has.',
  heading:'Listen to a PDF read aloud',
  intro:'Reading on a screen is tiring, and a long document is easier to hear while you do something else. This takes the text of a PDF and reads it aloud with the speech your device already provides, from the pages you choose. Nothing is uploaded, no audio file is produced, and no account is needed.',
  steps:[
   'Choose the PDF. A file with selectable text works; a scan needs OCR first.',
   'Type the pages you want, or leave the box empty for the whole document.',
   'Pick a voice from the list your device offers, then Play. Pause and Stop are beside it.'
  ],
  detail:'The reading is done by your device\u2019s own speech engine, the same one a screen reader uses. That is why the voice list, the accent and the quality depend on the phone or computer rather than on this page, and why the text is spoken while the tab is open instead of being turned into a file you can keep.',
  checks:'Start with a short page and listen to the first sentence against the page on screen. If nothing is spoken and the page says there are no voices, the device has no speech voice installed; if a page reads as empty, it is a scan and needs OCR first.',
  related:[
   {href:'/tools/ocr-pdf',title:'Searchable PDF',description:'Add a text layer to a scan so it can be read aloud.'},
   {href:'/tools/large-print-pdf',title:'Large Print PDF',description:'Read the same document in bigger type instead.'},
   {href:'/tools/pdf-text-by-page',title:'PDF Text by Page',description:'Read the plain text of each page yourself.'}
  ],
  faq:[
   ['Can I download the audio?','No. The words are spoken by your device while the tab is open, and no audio file is created. That is also why nothing needs uploading.'],
   ['Why does the voice sound different on my phone?','The voice belongs to the device, not to this page. Phones with a better speech voice installed, or a different browser, will sound different.'],
   ['Why does it say there are no voices?','The browser or the operating system has no speech voice installed or exposed. On Android, install a text-to-speech voice in the system settings, then reload this page.'],
   ['What about a scanned PDF?','A scan is a picture of text, so there is nothing to read. Run the OCR tool first and listen to the searchable copy.']
  ]
 },
 'screenshot-beautifier':{
  slug:'screenshot-beautifier',
  title:'Screenshot Beautifier',
  subtitle:'Frame a screenshot with padding, rounded corners and a soft shadow.',
  heading:'Make a screenshot look finished',
  intro:'A raw capture usually arrives with hard edges and a colour that clashes with whatever it sits next to. This puts the picture in a frame: padding around it, rounded corners, a background colour and a soft shadow, exported as a PNG at the size you see. It runs in this tab, so nothing is uploaded and no account is needed.',
  steps:[
   'Choose a screenshot, a photo or a scan.',
   'Set the padding, the corner radius and the shadow, and pick a background colour. The preview updates as you drag.',
   'Download the PNG. The name carries the picture and the framed size.'
  ],
  detail:'The frame is drawn on a canvas in this browser tab at the picture\u2019s own resolution, with the padding, shadow and background added around it. Anything wider than 4000 pixels is scaled down so a very large capture still exports, and the size under the button always says what you will get. This changes the frame, not the picture: nothing inside the screenshot is edited, cropped or sharpened.',
  checks:'Compare the download against the preview at the same zoom: the padding should match on all four sides and the corners should curve the same way. On a very wide capture, check the size line before downloading, because the frame is scaled to stay inside the limit.',
  related:[
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Make the finished picture smaller for a chat or a form.'},
   {href:'/tools/image-resizer',title:'Image Resizer',description:'Resize to an exact width and height instead.'},
   {href:'/tools/passport-photo',title:'Passport Photo',description:'Cut a photo to a document size with the right margins.'}
  ],
  faq:[
   ['Is my screenshot uploaded?','No. The picture is drawn on a canvas in this tab, which is why there is no upload, no account and no size limit from a server.'],
   ['Which background should I choose?','Pick one that matches where the picture will sit. White suits a document, lavender suits this site, slate makes light screenshots read clearly, and sand or mint warm up a light page.'],
   ['Does it change what is in the screenshot?','No. It adds padding, corners, a background and a shadow around the picture. The pixels inside are untouched apart from the corner rounding.'],
   ['Why is the download smaller than my capture?','A capture wider or taller than 4000 pixels is scaled down to that limit so the export stays reliable. The size under the button is the exact size you get.'],
   ['What format is the download?','PNG, so the rounded corners and the background stay sharp. Nothing is compressed away.']
  ]
 },
 'photo-booth':{
  slug:'photo-booth',
  title:'Photo Booth',
  subtitle:'Take one photo or a strip of four with your camera, and download it without an upload.',
  heading:'A photo booth that keeps the pictures on your device',
  intro:'Sometimes the photo you need is the one you take now: a passport-style shot to crop later, a strip for a card, a picture of yourself for a form. This opens the camera in this tab, counts you down, and gives you a single photo or a strip of four with the site\u2019s name at the bottom. Nothing is uploaded, nothing is stored, and closing the tab ends it.',
  steps:[
   'Choose one photo or a strip of four, then start the camera and allow it when the browser asks.',
   'Press take. Each shot counts three, two, one first, so you have time to change pose.',
   'Download the photo or the strip as a PNG, or retake it.'
  ],
  detail:'The camera feed is drawn straight onto a canvas in this tab, so the picture never travels anywhere. A strip is four shots stacked with a small gap, a white margin and the site name at the foot, which is what makes it look like a booth strip rather than four loose files. The camera itself is the device\u2019s, so the quality, the mirroring and the field of view depend on your phone or computer rather than on this page.',
  checks:'Take one photo first and check it looks like the preview before taking a strip. If the preview is black, the camera is blocked or in use by another app: close that app, allow the camera in the address bar, and start again.',
  related:[
   {href:'/tools/passport-photo',title:'Passport Photo',description:'Cut a photo to a document size with the right margins.'},
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Bring the photo under a size limit before you upload it.'},
   {href:'/tools/screenshot-beautifier',title:'Screenshot Beautifier',description:'Frame a picture with padding and a shadow.'}
  ],
  faq:[
   ['Where are the photos stored?','Nowhere. Each shot is drawn in this tab and the download is made here. Nothing is uploaded and nothing is kept after you close the page.'],
   ['Why does the camera not open?','Either the browser is blocking it, another app is using it, or the device has no camera. Allow the camera in the address bar, close the other app, then try again.'],
   ['Can I use a front and a back camera?','This opens whichever camera the browser offers first, usually the front one on a phone. Switch cameras in your device settings if you need the other.'],
   ['What size is the download?','Each shot is scaled to 640 pixels wide and the strip is assembled at that size, which keeps the file small enough to send. The PNG is not compressed further.']
  ]
 },
 'unit-converter':{
  slug:'unit-converter',
  title:'Unit Converter',
  subtitle:'Convert length, weight, temperature, volume, data, time and speed with the exact definitions.',
  heading:'One amount, every unit that measures it',
  intro:'A recipe in cups, a parcel in pounds, a file in megabytes, a run in kilometres: the amount is the same, only the unit changes. This converts between the units of a category using their exact definitions, with temperature handled the way temperature actually works rather than by a factor. It runs in this tab and nothing is sent anywhere.',
  steps:[
   'Choose what you are converting: length, weight, temperature, volume, data, time or speed.',
   'Type the amount, then pick the unit you have and the unit you want.',
   'Copy the result, or use the swap button to convert the other way.'
  ],
  detail:'Each unit is defined once against a base unit, so every pair in a category converts the same way and the round trip returns your number. Length, weight and volume use the exact international definitions, so a mile is 1609.344 metres and a pound is 0.45359237 kilograms. Data uses the 1024 reading of a kilobyte, which is what a file manager shows, with bits offered separately. Temperature is affine: 0 Celsius is 32 Fahrenheit, and minus forty is the same number in both.',
  checks:'Try one conversion you already know in both directions: 1 kilogram should read 2.2046226218 pounds, and 0 Celsius should read 32 Fahrenheit. Then swap the units and confirm you get the original amount back.',
  related:[
   {href:'/tools/timestamp-converter',title:'Timestamp Converter',description:'Turn an epoch into a readable date and back.'},
   {href:'/tools/hash-generator',title:'Hash Generator',description:'Get a digest of a file or a text.'},
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Bring a picture under a size limit.'}
  ],
  faq:[
   ['Is a kilobyte 1000 or 1024 here?','1024, because that is what a file manager and a phone show for a file. Bits are listed separately, so megabits and megabytes are not confused.'],
   ['Why is temperature different?','Celsius and Fahrenheit do not share a zero, so they cannot be converted by multiplying. Each one is converted to Celsius first and then to the unit you want, which is why 0 Celsius is 32 Fahrenheit.'],
   ['How exact are the numbers?','Length, weight and volume use the exact international definitions. Results are shown to ten significant digits, which is more than any of these units is usually measured to.'],
   ['Can I type a comma or a space in the amount?','Yes. A thousands separator and spaces are ignored, and a minus sign is allowed.'],
   ['Is anything uploaded?','No. The conversion happens in this tab.']
  ]
 },
 'timestamp-converter':{
  slug:'timestamp-converter',
  title:'Timestamp Converter',
  subtitle:'Turn an epoch timestamp into a readable date, or a date into a timestamp.',
  heading:'The same instant, written every way you need it',
  intro:'A log line, an API response and a database row each write the same moment differently, and a bare number tells you nothing at a glance. This reads an epoch or a written date and shows the instant in UTC, in India time and in your own zone, with the ISO form, both epoch forms and how long ago it was. Nothing is sent anywhere.',
  steps:[
   'Paste a timestamp or type a date. Ten digits or fewer is read as seconds, more as milliseconds.',
   'Read the same instant in your zone, UTC and India time.',
   'Copy any row: the ISO form for an API, seconds or milliseconds for a database, or the relative line for a message.'
  ],
  detail:'Every row is the same instant, formatted by the browser\u2019s own internationalisation, so the zones are real rather than assumed. UTC and India time are always shown; your own zone comes from this device and follows its settings, which is why a colleague in another country sees a different local line for the same value. A date typed without a zone is read in your own zone, so a bare date near midnight can fall on a different day for someone else.',
  checks:'Try 1700000000: it must read 14 Nov 2023, 22:13:20 UTC and 15 Nov 2023, 03:43:20 IST, which is the half-hour offset India keeps. Paste the same value as milliseconds and every row must stay the same except the epoch rows.',
  related:[
   {href:'/tools/hash-generator',title:'Hash Generator',description:'Get a digest of a file or a text.'},
   {href:'/tools/text-case',title:'Text Case Converter',description:'Change the case of text you are pasting into a log.'},
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'Check a document\u2019s dates and metadata.'}
  ],
  faq:[
   ['Is it seconds or milliseconds?','Both are accepted. Ten digits or fewer is read as seconds, more as milliseconds, which covers what logs and APIs paste. The Seconds and Milliseconds rows show both forms for the value you entered.'],
   ['Why does my time zone differ from a colleague\u2019s?','Your local row comes from this device. UTC and India time are fixed and will match for everyone, so compare those two when a time matters across countries.'],
   ['What does a date without a zone mean?','It is read in your own zone. Near midnight that can put the same written date on a different day for someone elsewhere, so add a zone when the exact instant matters.'],
   ['Is anything sent to a server?','No. The conversion happens in this tab.'],
   ['Can it handle a date before 1970?','Yes, a negative epoch is read as a moment before 1970, as long as it is inside the range a date can hold.']
  ]
 },
 'hash-generator':{
  slug:'hash-generator',
  title:'Hash Generator',
  subtitle:'Get the SHA-256, SHA-512, SHA-384 or SHA-1 digest of a text or a file, in this tab.',
  heading:'Check that a file is the file you think it is',
  intro:'A digest is a short fingerprint of a file: change one byte and it comes out different, which is how a download page proves the file you got is the one that was published. This computes it here, from text you paste or a file you choose, and offers the four digests a browser can actually produce. Nothing is uploaded and no account is needed.',
  steps:[
   'Pick the algorithm. SHA-256 is what most download pages publish.',
   'Paste the text and choose Hash the text, or choose a file and let it hash.',
   'Copy the digest, or download it as a small .txt that names the file and the algorithm.'
  ],
  detail:'The digest is computed by the browser\u2019s own cryptography, so the result is the standard value for those bytes and can be compared with any published checksum. MD5 is not offered: browsers no longer provide it, and a hand-written implementation on a page people use to verify a download would be worse than not offering it. Change the algorithm and the digest starts again, because two digests only compare when they were made the same way.',
  checks:'Hash a file you already have a published checksum for and compare character by character; the first and last eight characters are enough to catch a wrong file. Hashing the same file twice must give the same digest, and editing a single character of the text must change it completely.',
  related:[
   {href:'/tools/text-case',title:'Text Case Converter',description:'Change the case of the text you are hashing.'},
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'Check what is inside a PDF before you trust it.'},
   {href:'/utilities/base64-encode',title:'Base64 Encode',description:'Encode text or bytes for a form or an API.'}
  ],
  faq:[
   ['Is my file uploaded?','No. The digest is computed in this tab from the bytes of the file, which is why there is no upload and no size limit from a server. A very large file takes as long as the device needs to read it.'],
   ['Why is there no MD5?','Browsers no longer provide MD5 in their cryptography, and writing one by hand on a page people use to verify downloads is not worth the risk of it being subtly wrong.'],
   ['Which algorithm should I use?','SHA-256 unless the page you are comparing with says otherwise. SHA-1 is offered for old checksums only; it is no longer considered secure.'],
   ['Does a matching digest mean the file is safe?','No. It proves the bytes are the same as the ones the digest was made from. Whether that file is safe to open is a separate question.'],
   ['Can I compare two files?','Hash each one and compare the digests. If they differ anywhere, the files differ.']
  ]
 },
 'text-case':{
  slug:'text-case',
  title:'Text Case Converter',
  subtitle:'Change the capitalisation of any text, or turn a sentence into camelCase, snake_case or kebab-case.',
  heading:'One text, eight ways to write it',
  intro:'A heading wants Title Case, a paragraph wants sentence case, and a variable name wants snake_case or camelCase. This changes the capitalisation and the joins between words without changing the words themselves, so nothing is lost and nothing is invented. It runs in this tab, and the text is never uploaded.',
  steps:[
   'Paste or type the text.',
   'Choose the case you want. The result updates as you type.',
   'Copy the result, or clear the box and start again.'
  ],
  detail:'Every case starts from the same list of words, so they cannot disagree about where a word begins: punctuation between words is dropped, an apostrophe stays inside its word, and letters from any script are kept. Sentence case and Title Case keep the spaces; camelCase, PascalCase, snake_case and kebab-case join the words the way code and file names want. The character counts under the result refer to your original text.',
  checks:'Try a sentence with a hyphen, a comma and an apostrophe and confirm every word survives in each case. If a word looks joined that should not be, the separator was part of the text rather than between words.',
  related:[
   {href:'/utilities/slug-generator',title:'Slug Generator',description:'Turn a title into a URL slug.'},
   {href:'/tools/pdf-word-counter',title:'PDF Word Counter',description:'Count the words in a PDF instead of a text box.'},
   {href:'/utilities/lorem-ipsum',title:'Lorem Ipsum',description:'Fill a layout with placeholder text.'}
  ],
  faq:[
   ['Is my text uploaded?','No. The conversion happens in this tab, which is why there is no upload, no account and no limit on how much text you paste.'],
   ['Does it change the words?','No. It changes capitalisation and the characters between words. The letters and digits you paste are the letters and digits you get back.'],
   ['Which case should I use for code?','camelCase for variables in JavaScript, PascalCase for types and classes, snake_case for Python and database columns, kebab-case for file names and URLs.'],
   ['What happens to punctuation?','In the four joined cases the punctuation between words is dropped, because it would break the name. Sentence case and Title Case keep the spaces but still drop the punctuation, so check a sentence with commas before you copy it.']
  ]
 },
 'image-to-text':{
  slug:'image-to-text',
  title:'Image to Text',
  subtitle:'Read the words in a photo, a screenshot or a scan and copy them as text.',
  heading:'Copy the text out of a picture',
  intro:'A screenshot of a receipt, a photographed page, a scan of a letter: the words are in there but nothing can select them. This reads the picture on this device and puts the words back as lines you can edit, copy or download. Nothing is uploaded, no account is needed, and the reading works offline once the page has loaded.',
  steps:[
   'Choose a photo, a screenshot or a scan. A straight, well-lit picture reads far better than a crooked or dim one.',
   'Say which language the picture is in, then choose Read the text.',
   'Check the words against the picture, fix anything the reader got wrong, then copy the text or download it as a .txt file.'
  ],
  detail:'The reading is done in this browser tab by an on-device text-recognition engine, the same one this site uses to make a scanned PDF searchable. Printed text in a straight, well-lit picture is what it handles well; handwriting, curved pages, small type and shadow are where it makes mistakes, and names, numbers and dates are worth checking by eye. The eight languages offered are the ones this site already carries, so a picture in another language needs a different tool. Nothing about the picture is sent anywhere, which is also why a large picture takes as long as the device needs.',
  checks:'Start with a screenshot that has crisp text and confirm every word comes back. Then try the same picture photographed at an angle to see the difference light and perspective make. If the result is empty, the engine found no text at all: check the language choice, then retake the picture straighter and brighter.',
  related:[
   {href:'/tools/ocr-pdf',title:'Searchable PDF',description:'Make a whole scanned PDF searchable instead of one picture.'},
   {href:'/tools/pdf-text-by-page',title:'PDF Text by Page',description:'Read the text of a PDF that already has it.'},
   {href:'/tools/jpg-to-pdf',title:'JPG to PDF',description:'Turn the picture into a PDF first, then make that searchable.'}
  ],
  faq:[
   ['Is my picture uploaded?','No. The picture is read in this browser tab and never sent to a server, which is why the page works with no account and no upload limit.'],
   ['Why are some words wrong?','Text recognition is a guess at shapes. Handwriting, small type, curved pages, glare and low light all make it worse. Printed text in a straight, well-lit picture is what it reads reliably.'],
   ['Can it read handwriting?','Poorly, and not reliably enough to trust. Treat a handwritten result as a rough draft to correct by hand.'],
   ['Which languages work?','English, Hindi, Telugu, Tamil, Kannada, Malayalam, Spanish and French. Pick the language in the picture before reading; the wrong choice makes the result unusable.'],
   ['What can I do with the text?','Edit it in the box, copy it to the clipboard, or download it as a plain .txt file. Nothing is saved on this site.']
  ]
 },
 'image-compressor':{
  slug:'image-compressor',
  title:'Image Compressor',
  subtitle:'Smaller photos, with the real size in front of you.',
  heading:'Compress images by quality',
  intro:'Lowering the quality of a photo is the quickest way to make it small enough for a form, an email or a website. This compresses a batch in the browser and shows the actual size of every result, so you decide with numbers instead of a guess.',
  steps:[
   'Choose the images, or drop a batch of them. JPG, PNG and WebP are read the same way.',
   'Set the quality. Higher keeps more detail; lower makes the file smaller.',
   'Compress, then read the before and after size on each row before you download.'
  ],
  detail:'Compression runs on this device with the browser canvas. A batch keeps going when one file cannot be read, and that file is named so you can deal with it separately.',
  checks:'Compare the reported size against the limit you have to meet, and open one result at full size to check fine detail. A photo that was already compressed may barely shrink.',
  related:[
   {href:'/tools/image-resizer',title:'Image Resizer',description:'Change the pixel size instead of the quality.'},
   {href:'/lab/guides/image-compressor',title:'Guide: compress an image',description:'What the quality setting does to a photograph.'},
   {href:'/tools/images-to-pdf',title:'Images to PDF',description:'Put the compressed images into one document.'}
  ],
  faq:[
   ['Are my images uploaded?','No. Compression happens in this browser tab.'],
   ['Why is my file not smaller?','It was already compressed, or it is a PNG with flat colour that gains little from quality settings. Try the Image Resizer to reduce pixels instead.'],
   ['Does it remove metadata?','Re-encoding a photo drops most camera metadata, including location. Use the metadata tools when you need to inspect or remove it deliberately.']
  ]
 },
 'image-resizer':{
  slug:'image-resizer',
  title:'Image Resizer',
  subtitle:'Exact pixels, or fit, fill and stretch.',
  heading:'Resize an image by pixels',
  intro:'Forms ask for a width and height in pixels, not a file size. This resizes one image or a batch to the numbers you type, and lets you choose whether the picture keeps its proportions, fills the box or stretches to it.',
  steps:[
   'Choose the images. The first one is shown in the workspace while you set the size.',
   'Type the width and height in pixels, then pick Fit to keep proportions inside the box, Fill to cover it, or Stretch to force both numbers.',
   'Resize, then check the reported output size on each row before downloading.'
  ],
  detail:'Resizing happens on the canvas in this browser. Larger inputs are held in memory, so a very large batch on a phone is better done in two passes.',
  checks:'The output should report exactly the pixel size you asked for. Open it and check that faces and text are still sharp, and that nothing important was cropped when you chose Fill.',
  related:[
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Shrink the file size at the quality you keep.'},
   {href:'/lab/guides/image-resizer',title:'Guide: resize an image',description:'Choosing between fit, fill and stretch.'},
   {href:'/lab/image-crop',title:'Image Crop',description:'Cut the frame instead of scaling it.'}
  ],
  faq:[
   ['Does resizing make the file smaller?','Usually, because fewer pixels are stored. Use the Image Compressor when quality is the lever you want.'],
   ['What is the difference between fit and fill?','Fit keeps the whole picture inside the box and leaves empty space. Fill covers the box and crops the overflow. Stretch distorts it to both numbers.'],
   ['Are my images uploaded?','No. The resize runs in this browser tab.']
  ]
 },
 'passport-photo':{
  slug:'passport-photo',
  title:'Passport Photo Layout',
  subtitle:'One photo, a sheet of them, at the size the form asks for.',
  heading:'Crop a photo to a passport size and print a sheet',
  intro:'A passport or visa form asks for a head at a precise size in millimetres, and a shop asks for money. This crops your own photo to the millimetre size you set and lays copies out on a printable sheet, all in the browser.',
  steps:[
   'Choose the photo you want to use. A plain wall behind you and even light give the best result.',
   'Set the photo size in millimetres, then move and zoom the crop until the head fills the frame the way the form requires.',
   'Create the sheet and check the crop preview before you download and print it.'
  ],
  detail:'The crop and the sheet are drawn on the canvas here. Printing at 100% keeps the millimetre size; a printer that scales to fit will change it.',
  checks:'Measure the printed photo with a ruler before you send it. The head height, the plain background and the millimetre size are the three things a counter checks, and this tool cannot check the last one for you.',
  related:[
   {href:'/lab/guides/passport-photo',title:'Guide: passport photo sheet',description:'Crop, size and print checks that matter.'},
   {href:'/tools/image-resizer',title:'Image Resizer',description:'Resize by pixels when a portal asks for numbers.'},
   {href:'/tools/images-to-pdf',title:'Images to PDF',description:'Send the photo as a document instead of a sheet.'}
  ],
  faq:[
   ['Is this accepted for an official application?','That depends on the form and the country. This gives you a correctly sized photo; the rules about background, expression and head height are yours to check.'],
   ['Can I print it at home?','Yes. Print at 100% on photo paper and measure the result, because a scaled print changes the size.'],
   ['Are my photos uploaded?','No. Everything runs in this browser tab.']
  ]
 },
 'signature-cleaner':{
  slug:'signature-cleaner',
  title:'Signature Cleaner',
  subtitle:'A phone photo of your signature, ready for a form.',
  heading:'Clean a photographed signature',
  intro:'A signature photographed on paper comes out grey, with the paper showing and the edges soft. This crops the paper away, lifts the dark strokes and gives you a clean signature image for a form or a document.',
  steps:[
   'Choose a photo of your signature, taken straight on in good light.',
   'Crop to the signature, then adjust the cleaning until the background is white and the strokes are solid.',
   'Download the cleaned image and open it once at full size before you attach it.'
  ],
  detail:'The cleaning is a brightness and contrast pass on the canvas in this browser, not a redraw. That keeps your own hand intact, which is what a form is asking for.',
  checks:'Look at the thinnest strokes at full size: they are the first thing to disappear. Check that the background is white rather than grey, and that no part of the signature was cropped away.',
  related:[
   {href:'/lab/guides/signature-cleaner',title:'Guide: clean a signature',description:'Lighting, cropping and the stroke check.'},
   {href:'/tools/sign-pdf',title:'Sign PDF',description:'Place a signature on a document.'},
   {href:'/lab/image-background-remover',title:'Remove plain background',description:'Cut the paper away from other scans too.'}
  ],
  faq:[
   ['Does this create a signature for me?','No. It cleans a photo of a signature you already made. A drawn or typed signature is a different thing and some forms do not accept it.'],
   ['Will it work on a blue or grey pen?','Dark ink cleans best. Very light ink can fade when the background is pushed to white.'],
   ['Are my images uploaded?','No. The cleaning runs in this browser tab.']
  ]
 },
 'heic-to-jpg':{
  slug:'heic-to-jpg',
  title:'HEIC to JPG',
  subtitle:'Turn iPhone photos into JPGs that open anywhere.',
  heading:'Convert HEIC and HEIF photos to JPG',
  intro:'iPhone and iPad cameras save photos as HEIC: a HEIF container with HEVC-coded images. Plenty of websites, older Windows machines and some Android galleries will not open them. This converts them to ordinary JPG in your browser, one photo or a whole batch, with the rotation the camera recorded kept in place.',
  steps:[
   'Choose the .heic or .heif files, or drop a folder of them. Batch conversion works the same way.',
   'Set the JPEG quality. 90% is visually identical to the original for photographs and roughly a third of the size.',
   'Convert, then download each JPG. Nothing is uploaded and no account is needed.'
  ],
  detail:'The HEIF decoder runs on this device. A file that is not really HEIC is reported by name instead of failing silently, and a mixed batch keeps going so one bad photo does not stop the rest.',
  checks:'The result is a baseline JPEG with the same pixel dimensions as the decoded photo, with the camera rotation applied so a portrait shot stays portrait. Colour is converted to sRGB, which is what browsers and printers expect.',
  related:[
   {href:'/heic-to-pdf',title:'HEIC to PDF',description:'The same photos as a multi-page PDF, on A4, Letter or their own size.'},
   {href:'/guides/heic-to-jpg',title:'Guide: iPhone HEIC to JPG',description:'Step by step, with the quality setting and batch order to check.'},
   {href:'/convert',title:'Universal Converter',description:'HEIC, images, documents and spreadsheets in one place.'},
   {href:'/lab/image-compressor',title:'Image compressor',description:'Make the JPGs smaller before sending them.'}
  ],
  faq:[
   ['Do my photos get uploaded?','No. The HEIC decoder and the JPEG encoder both run in this browser tab.'],
   ['What quality should I choose?','90% for photos you keep, 75% to 80% for email and chat where size matters more than detail.'],
   ['Why did one file fail?','It was not a real HEIC, or it is an HDR or burst variant this decoder cannot read. The row names the file; the rest still convert.']
  ]
 },
 'heic-to-pdf':{
  slug:'heic-to-pdf',
  title:'HEIC to PDF',
  subtitle:'iPhone photos into one PDF, ready to send.',
  heading:'Convert HEIC photos into a PDF',
  intro:'Turn the HEIC photos from an iPhone into a single PDF: a receipt, a signed page, a set of documents photographed at a desk. Choose the paper size and whether the pages follow each photo shape or stay upright. The photos never leave the device.',
  steps:[
   'Choose the .heic or .heif photos. Their order in the list is the page order.',
   'Pick A4, US Letter, or Fit the photo so the page matches the image exactly.',
   'Convert, then download one PDF with one page per photo.'
  ],
  detail:'Each page carries the photo at full resolution, centred and scaled to fit inside the margins of the chosen paper, so nothing is cropped. Rotation recorded by the camera is applied before the page is built.',
  checks:'The PDF opens in any reader, has one page per photo in the order you added them, and the page count and sizes are reported next to the download. Scanned text is an image, so it is not selectable: run OCR on the PDF if you need searchable text.',
  related:[
   {href:'/heic-to-jpg',title:'HEIC to JPG',description:'One JPG per photo, with a quality control.'},
   {href:'/guides/heic-to-pdf',title:'Guide: iPhone photos to PDF',description:'Paper size, page order and the checks before you send it.'},
   {href:'/tools/ocr-pdf',title:'OCR a PDF',description:'Make the text in a photographed page selectable.'},
   {href:'/tools/merge-pdf',title:'Merge PDFs',description:'Combine this PDF with pages you already have.'}
  ],
  faq:[
   ['How many photos can I convert at once?','A batch is limited by this device memory, not by an upload limit. A few dozen phone photos convert comfortably on a laptop or a recent phone.'],
   ['Will the PDF be searchable?','No. Each page is a photo. Use OCR after converting if you need selectable text.'],
   ['Does the order matter?','Yes. Pages follow the order of the files in the list, so add them in the order you want them.']
  ]
 },
 'word-file-check':{
  slug:'word-file-check',
  title:'Word file check',
  subtitle:'Read what a .docx stores, not what it looks like.',
  heading:'Check a Word document’s stored properties',
  intro:'One DOCX upload runs every stored-property check at once: page setup, sections and headers, page breaks, line numbering, paragraph borders, tab stops, lists, repeating table headers, table grids, content controls, fields, bookmarks, hyperlinks, comment anchors, tracked revisions, hidden runs and proofing language.',
  steps:[
   'Choose the .docx you want to inspect, or run the sample to see what a report looks like.',
   'Run the check. Every property is read from the package itself, on this device.',
   'Copy the report or download the JSON when another tool or a colleague needs the numbers.'
  ],
  detail:'The report describes stored structure only. It never prints document text, author names, comment bodies or rendered pages, and it does not judge whether the document looks right.',
  checks:'Each property reports the count, the positions or the settings that are actually declared in the file. A property the file does not use reports nothing rather than an error.',
  related:[
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'The same idea for a PDF: stored structure, print and link properties.'},
   {href:'/utilities/excel-file-check',title:'Excel file check',description:'Stored properties of a workbook: sheets, names, panes and protection.'},
   {href:'/utilities/powerpoint-file-check',title:'PowerPoint file check',description:'Slides, layouts, placeholders and media references in a deck.'}
  ],
  faq:[
   ['Does the document leave my device?','No. The file is read in the browser and nothing is uploaded.'],
   ['Will it tell me if the document looks wrong?','No. It reports what the file declares. Layout, fonts and pagination depend on the program that opens it.']
  ]
 },
 'excel-file-check':{
  slug:'excel-file-check',
  title:'Excel file check',
  subtitle:'See how a workbook is built before you trust it.',
  heading:'Check a workbook’s stored properties',
  intro:'One XLSX upload reports the workbook structure that decides how it behaves when it opens: sheets and their state, defined names and their scope, merged ranges, panes, print breaks and margins, conditional formats, validations, protection, tab colours, row heights, gridline settings and saved errors.',
  steps:[
   'Choose the .xlsx file, or run the sample workbook.',
   'Run the check to read every stored property at once.',
   'Download the JSON when you need to compare two versions of the same workbook.'
  ],
  detail:'Values, formulas and cell text are not printed. The report covers stored settings only, so it cannot tell you whether a formula is correct.',
  checks:'Each property reports what the workbook declares and where it applies: sheet names, ranges, counts and the settings that were saved.',
  related:[
   {href:'/utilities/csv-inspector',title:'CSV inspector',description:'Shape, headers and per-column profile for a plain CSV.'},
   {href:'/utilities/word-file-check',title:'Word file check',description:'Stored structure of a .docx in one report.'},
   {href:'/utilities/json-file-check',title:'JSON file check',description:'Repeated keys, key whitespace and field shapes in JSON.'}
  ],
  faq:[
   ['Are my cell values read?','No. The checks report settings and positions, not cell contents.'],
   ['Does it open macros?','No. Only the stored parts of the workbook are read, and nothing runs.']
  ]
 },
 'powerpoint-file-check':{
  slug:'powerpoint-file-check',
  title:'PowerPoint file check',
  subtitle:'Inspect a deck’s structure without opening it.',
  heading:'Check a deck’s stored properties',
  intro:'One PPTX upload reports the parts of a deck that are easy to lose track of: slide order and visibility, sections, layouts in use, placeholders, picture descriptions, crops, table merges, media relationships, embedded charts, transitions, show setup, master artwork, legacy comments and animated slides.',
  steps:[
   'Choose the .pptx file, or run the sample deck.',
   'Run the check to read every stored property at once.',
   'Copy the report into a review thread, or download the JSON for a record.'
  ],
  detail:'Speaker notes, slide text and image bytes are not printed. The report describes stored structure, so it does not preview how a slide renders.',
  checks:'Each property reports counts and the slides or layouts it applies to, so a missing description or a hidden slide is easy to find.',
  related:[
   {href:'/utilities/word-file-check',title:'Word file check',description:'Stored properties of a .docx, from page setup to revisions.'},
   {href:'/utilities/excel-file-check',title:'Excel file check',description:'Sheets, names, panes and protection in a workbook.'},
   {href:'/utilities/image-file-check',title:'Image file check',description:'PNG and JPEG metadata and encoding in one report.'}
  ],
  faq:[
   ['Can it find slides with no alt text?','Yes. Picture descriptions are one of the checks, reported per slide.'],
   ['Does it change the deck?','No. The file is read only and nothing is uploaded.']
  ]
 },
 'csv-inspector':{
  slug:'csv-inspector',
  title:'CSV inspector',
  subtitle:'Read a CSV’s shape before you import it.',
  heading:'Check a CSV’s shape and columns',
  intro:'Inspect one comma-delimited file for quoting, uneven rows, duplicate headings, padding and possible formulas. The column profile counts observed types, blanks, distinct values and the longest cell.',
  steps:[
   'Choose a CSV file, paste the source, or try the sample.',
   'Run the check to see the shape and the per-column profile.',
   'Download the JSON when a loader or a colleague needs the column facts.'
  ],
  detail:'The normal report includes heading labels and review positions, not data-row values. The separate repair export includes the original cells from uneven rows.',
  checks:'Read Structure for uneven rows and repeated headings, Formula review for the cells flagged for review, and Padded cell review for leading or trailing spaces.',
  related:[
   {href:'/utilities/excel-file-check',title:'Excel file check',description:'The same idea for a workbook’s stored settings.'},
   {href:'/utilities/json-file-check',title:'JSON file check',description:'Field presence and types across a JSON array.'},
   {href:'/utilities',title:'All utilities',description:'Browse the rest of the file and data tools.'}
  ],
  faq:[
   ['Does it repair a broken CSV?','It does not edit the CSV. Repair an uneven CSV can export the affected rows for manual review.'],
   ['How large a file can I check?','The CSV parser accepts up to 180,000 characters and 5,001 records, including the header.']
  ]
 },
 'json-file-check':{
  slug:'json-file-check',
  title:'JSON file check',
  subtitle:'Catch the JSON problems a parser hides.',
  heading:'Check a JSON or JSON Lines file',
  intro:'One upload reports the properties that need no setting: repeated keys inside an object, one JSON record per line, keys with leading or trailing whitespace, field presence and types across an array of objects, and plain integers outside the safe range.',
  steps:[
   'Choose a JSON or JSON Lines file, paste the source, or try the sample.',
   'Run the check. A single document and a line-delimited file each get the checks that apply to them.',
   'Copy the report, or download the JSON for a diff.'
  ],
  detail:'Property values are not printed, only names, counts and positions. A check that does not apply to the file says so and the rest still report.',
  checks:'Repeated keys report their object path, line and column. The line check reports each bad line number. Field shape reports presence, missing counts and observed types per field.',
  related:[
   {href:'/utilities/csv-inspector',title:'CSV inspector',description:'Shape and per-column profile for a delimited file.'},
   {href:'/utilities/srt-file-check',title:'SRT file check',description:'Cue numbers, tags and direction marks in subtitles.'},
   {href:'/utilities',title:'All utilities',description:'Browse the rest of the file and data tools.'}
  ],
  faq:[
   ['Why do only some checks report?','A single document and a line-delimited file need different checks. The ones that do not apply say so.'],
   ['Does it print my values?','No. Names, counts and positions only.']
  ]
 },
 'image-file-check':{
  slug:'image-file-check',
  title:'Image file check',
  subtitle:'What a PNG or JPEG stores beyond the pixels.',
  heading:'Check an image’s stored properties',
  intro:'One PNG or JPEG upload reports the properties that need no setting: PNG text, colour and animation chunks, PNG opacity levels, JPEG EXIF, and JPEG scan mode and sampling.',
  steps:[
   'Choose the .png or .jpg file, or run the sample.',
   'Run the check. PNG checks report on a PNG and JPEG checks on a JPEG.',
   'Download the JSON when you need a record of what was embedded.'
  ],
  detail:'Pixel colours and file contents are not printed. The report describes stored properties, so it does not judge how the image looks.',
  checks:'Each property reports the chunks or markers present, the values they declare and where they sit in the file.',
  related:[
   {href:'/utilities/jpeg-grid-seam-audit',title:'JPEG grid seam audit',description:'Measure 8-pixel grid seams in a JPEG without EXIF.'},
   {href:'/utilities/powerpoint-file-check',title:'PowerPoint file check',description:'Picture descriptions and crops across a deck.'},
   {href:'/utilities',title:'All utilities',description:'Browse the rest of the image and file tools.'}
  ],
  faq:[
   ['Does it strip metadata?','No. It reads and reports; removing metadata is a separate tool.'],
   ['Why do the JPEG checks decline my PNG?','Each check reads the format it targets. The ones that do not apply say so.']
  ]
 },
 'srt-file-check':{
  slug:'srt-file-check',
  title:'SRT file check',
  subtitle:'Catch subtitle problems before the player does.',
  heading:'Check an SRT’s stored structure',
  intro:'One SRT upload reports the properties that need no setting: cue number repeats, descents and gaps, legacy position coordinates, unclosed or unsupported inline tags, Unicode direction marks, and uppercase speaker labels.',
  steps:[
   'Choose the .srt file, or run the sample.',
   'Run the check to read every property at once.',
   'Copy the report into the caption review, or download the JSON.'
  ],
  detail:'Caption text is not printed. The report describes cue identifiers and counts, so it does not judge the translation or the timing.',
  checks:'Cue numbers report duplicates, descents and the ranges that are missing. Tag and direction checks report the cue they occur in. The speaker inventory counts labels and lists unlabelled cues.',
  related:[
   {href:'/utilities/srt-drift-correction',title:'SRT drift correction',description:'Correct timing drift across a subtitle track.'},
   {href:'/utilities/json-file-check',title:'JSON file check',description:'Shape and key problems in a JSON export.'},
   {href:'/utilities',title:'All utilities',description:'Browse the rest of the caption and data tools.'}
  ],
  faq:[
   ['Does it fix the cues?','No. It reports what is wrong; the correction tools do the editing.'],
   ['Does it read the dialogue?','It reads structure and marks, and never prints caption text.']
  ]
 },
 'pdf-inspector':{
  slug:'pdf-inspector',
  title:'PDF Inspector',
  subtitle:'What a PDF declares, before you send it.',
  heading:'Check a PDF’s stored properties',
  intro:'One upload runs every stored-property check at once and groups the report as Structure, Print, Links, Forms and Text: page labels, initial view, layers, transparency groups, fonts, image sizes, markup geometry, print boxes, image color spaces, output intent, link actions, attachments, form widgets and searchable text.',
  steps:[
   'Choose the PDF, up to the limit shown on the card.',
   'The checks run in one pass on this device and report as they finish.',
   'Download the JSON report when an accessibility or print review needs the numbers.'
  ],
  detail:'Each check reports what the file declares, never page text, annotation contents or attachment bytes. The report does not certify accessibility, print output or safety.',
  checks:'Structure covers labels, view state, layers and transparency. Print covers boxes, declared image color spaces and output intent. Links and Forms cover actions and widgets. Text covers searchable text and reading order on the first 25 pages.',
  related:[
   {href:'/tools/pdf-reading-order-review',title:'PDF reading order review',description:'Review a page’s reading order against its tag tree.'},
   {href:'/utilities/pdf-form-structure-compare',title:'PDF form structure compare',description:'Compare the form structure of two PDFs.'},
   {href:'/guides',title:'PDF guides',description:'Worked examples for the properties this report covers.'}
  ],
  faq:[
   ['Can this tell me how the PDF will print?','No. The image color-space report lists stored declarations, such as RGB or CMYK, including images that might not be drawn. It does not decode profiles or predict print color. The resource checks require an unlocked classic PDF up to 8 MiB.'],
   ['Does it certify accessibility?','No. It reports declared structure. A conformance claim needs a full audit.'],
   ['Why only the first 25 pages for reading order?','That is the review limit for a quick pass. The dedicated review page covers any page in detail.']
  ]
 },
 'audio-inspector':{
  slug:'audio-inspector',
  title:'Audio Inspector',
  subtitle:'Format, levels and stored properties of one audio file.',
  heading:'Check an audio file’s format and stored properties',
  intro:'One WAV or MP3 upload reports the container and format: duration, sample rate, channels, bit depth, bitrate and text tags. A PCM16 WAV also gets the checks that need no setting: peak, RMS and clipping, stereo correlation and mono fold, DC bias per channel, and sample bit use.',
  steps:[
   'Choose the .wav or .mp3 file, or run one of the stereo examples.',
   'Read the format report, then the stored-property checks underneath it.',
   'Download the JSON report when a mix review needs the levels recorded.'
  ],
  detail:'Sample values, waveform and audio are not printed. The report describes measurements, not how the file sounds, and it does not play or change the audio.',
  checks:'Peak and clipping report per channel with RMS and rail counts. Stereo reports correlation and the mono fold-down. DC bias reports the signed mean per channel. Bit use reports trailing zero bits per channel.',
  related:[
   {href:'/media/wav-quiet-audit',title:'WAV pause finder',description:'Find quiet passages with your own threshold and minimum length.'},
   {href:'/media/wav-spectrogram',title:'WAV spectrogram',description:'See how frequencies change through a recording.'},
   {href:'/media',title:'Media Studio',description:'Browse the rest of the audio and video tools.'}
  ],
  faq:[
   ['Why do only some checks report?','The stored-property checks read PCM16 WAV samples. An MP3 or a float WAV still gets the format report.'],
   ['Is this LUFS or true peak?','No. Peak and RMS are sample measurements, not broadcast loudness standards.']
  ]
 },
 'thumb-impression-resize':{
  slug:'thumb-impression-resize',
  title:'Thumb Impression Resize',
  subtitle:'A left thumb impression at the exact size the form asks for.',
  heading:'Resize a thumb impression to 240 x 240 px',
  intro:'IBPS asks for the left thumb impression on white paper, saved as a JPG at 240 x 240 pixels, which is 3 x 3 cm at 200 dpi, between 20 KB and 50 KB. This puts your scan into that box and tells you whether the result passes the two numbers the form checks: the pixel size and the file size.',
  steps:[
   'Put the impression on plain white paper with black or blue ink and scan or photograph it straight on, with the whole impression inside the frame.',
   'Choose the file. It is fitted into a 240 x 240 white square without stretching, and the quality is lowered only as far as the 50 KB ceiling needs.',
   'Read the pass or check badge, then compare the dimensions and size against your own notice before you upload.'
  ],
  detail:'The resize runs in this tab with the browser canvas. The output is a JPG on a white background, because a transparent PNG turned into a JPG can arrive with a black background on some portals.',
  checks:'The badge is a check of the two stated numbers, not a judgement of the impression itself. A faint or smudged impression can pass the size check and still be rejected by the examiner, so look at the result at full size before uploading.',
  related:[
   {href:'/tools/signature-resizer',title:'Signature Resizer',description:'The signature sizes for IBPS, SBI, SSC and UPSC.'},
   {href:'/tools/image-to-20-50-100-kb',title:'Image to 20, 50 or 100 KB',description:'Hit a stated file size when only the size matters.'},
   {href:'/tools/image-resizer',title:'Image Resizer',description:'Any other width and height in pixels.'}
  ],
  faq:[
   ['Which thumb is it?','The left thumb. IBPS allows the right thumb when the left is missing, and a finger of the left hand when both thumbs are missing.'],
   ['Why 240 x 240 pixels?','That is the IBPS specification: 240 x 240 pixels at 200 dpi, which is 3 x 3 cm, with a file between 20 KB and 50 KB.'],
   ['Is my scan uploaded?','No. The image is resized in this browser tab and never leaves the device.']
  ]
 },
 'signature-resizer':{
  slug:'signature-resizer',
  title:'Signature Resizer',
  subtitle:'IBPS, SBI, SSC and UPSC sizes, with a pass or fail on the numbers.',
  heading:'Resize a signature for an exam form',
  intro:'Each commission states its own signature size, and the portal refuses the upload until the file matches. IBPS and SBI ask for 140 x 60 pixels between 10 KB and 20 KB, SSC asks for about 6.0 x 2.0 cm between 10 KB and 20 KB, and UPSC asks for a JPG between 20 KB and 100 KB. Pick the commission, choose the scan, and read the result against those numbers.',
  steps:[
   'Sign on plain white paper with black ink, in your normal hand, and scan or photograph the strip straight on.',
   'Pick IBPS, SBI, SSC or UPSC. The size box and the file ceiling change with the choice, and the note under the buttons names the source of the numbers.',
   'Read the badge. It passes when the pixel size matches and the file is inside the range, and it warns when the scan had to be scaled up or the file came out under the stated minimum.'
  ],
  detail:'The signature is fitted into the size box on a white background and saved as a JPG. Scaling up from a small scan is allowed but shows as a warning, because an enlarged signature looks soft next to the printed form.',
  checks:'A signature in capital letters is refused by IBPS and SBI. Keep the signature inside the box and large enough to read; SSC rejects what it calls miniature signatures, where the writing fills only a small part of the frame.',
  related:[
   {href:'/tools/thumb-impression-resize',title:'Thumb Impression Resize',description:'240 x 240 pixels at 20 to 50 KB for IBPS.'},
   {href:'/tools/signature-cleaner',title:'Signature Cleaner',description:'Crop blank paper and darken a faint signature scan.'},
   {href:'/tools/image-to-20-50-100-kb',title:'Image to 20, 50 or 100 KB',description:'Bring an existing file down to a stated size.'}
  ],
  faq:[
   ['Which size should I pick?','The one your notice states. IBPS and SBI use 140 x 60 pixels at 10 to 20 KB, SSC about 6.0 x 2.0 cm at 10 to 20 KB, UPSC a JPG at 20 to 100 KB.'],
   ['My form is not one of these four.','Use the Image Resizer for the pixel box and the image size tool for the file ceiling, and read the numbers from your own notice.'],
   ['Does it sign anything for me?','No. It only resizes a signature you already wrote and scanned.']
  ]
 },
 'image-to-20-50-100-kb':{
  slug:'image-to-20-50-100-kb',
  title:'Image to 20, 50 or 100 KB',
  subtitle:'Hit a stated file size instead of guessing at a quality slider.',
  heading:'Compress an image under 20, 50 or 100 KB',
  intro:'Forms usually state a ceiling in kilobytes and nothing else. This compresses an image to the target you pick, adjusts the quality itself until the file fits, and shows the size it reached so you can see how much room is left.',
  steps:[
   'Choose one image or a batch. JPG, PNG and WebP are read the same way.',
   'Pick 20, 50 or 100 KB, or type your own ceiling in the notice.',
   'Read the before and after size on each row. A file that cannot reach the target at any quality is marked as a check rather than reported as a pass.'
  ],
  detail:'The compressor lowers the JPEG quality in small steps until the file fits under the ceiling, keeping the largest quality that does. Nothing is uploaded, and a batch keeps going when one file cannot be read.',
  checks:'A very small ceiling on a large photo costs detail. Open the result at full size before uploading it as a photograph, and if the face or the text has gone soft, crop closer and compress again rather than lowering the quality further.',
  related:[
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Compress a batch by choosing the quality yourself.'},
   {href:'/tools/image-resizer',title:'Image Resizer',description:'Reduce the pixel size, which also reduces the file.'},
   {href:'/tools/jpg-to-pdf-under-100kb',title:'JPG to PDF Under 100 KB',description:'Put a photo into a PDF that has to stay under 100 KB.'}
  ],
  faq:[
   ['Why does my file not reach 20 KB?','A detailed photograph has a floor. Cropping to the part that matters, or reducing the pixel size first, usually gets further than dropping the quality again.'],
   ['Does it change the pixel size?','No. Only the JPEG quality changes, so the dimensions stay as they were.'],
   ['Is the image uploaded?','No. Compression happens in this tab.']
  ]
 },
 'jpg-to-pdf-under-100kb':{
  slug:'jpg-to-pdf-under-100kb',
  title:'JPG to PDF Under 100 KB',
  subtitle:'A photo in a PDF that stays inside the upload ceiling.',
  heading:'Turn a JPG into a PDF under 100 KB',
  intro:'Some portals accept only a PDF, with a ceiling of 100 KB for a photograph, a signature or a single certificate page. This puts the image on an A4 page, re-encodes it until the document fits, and tells you the size it reached.',
  steps:[
   'Choose the JPG. One image makes one page, placed at the top of an A4 sheet with its proportions kept.',
   'Leave the ceiling at 100 KB, or set the number your notice states.',
   'Read the size on the row. If the document could not be brought under the ceiling, the row is marked as a check and the size it stopped at is shown.'
  ],
  detail:'The PDF is built in this tab with the image embedded as a JPEG. The encoder steps down until the document fits, so a detailed photo may lose sharpness at a very low ceiling.',
  checks:'Open the PDF before uploading and check that the whole face, signature or stamp is visible and readable at the size the portal will print or display it.',
  related:[
   {href:'/tools/image-to-20-50-100-kb',title:'Image to 20, 50 or 100 KB',description:'Compress the image before it goes into a PDF.'},
   {href:'/tools/pdf-to-500kb',title:'Compress PDF to 500 KB',description:'Shrink a PDF that is already built.'},
   {href:'/tools/signature-resizer',title:'Signature Resizer',description:'Resize a signature before it goes into the document.'}
  ],
  faq:[
   ['Does it keep the photo proportions?','Yes. The image is scaled to fit the page width without stretching.'],
   ['Can I add more than one image?','This page takes one image per PDF. Use Images to PDF when you need several pages in one document.'],
   ['Is the file uploaded?','No. The PDF is assembled in this tab.']
  ]
 },
 'pdf-to-500kb':{
  slug:'pdf-to-500kb',
  title:'Compress PDF to 500 KB',
  subtitle:'Bring a document under the portal ceiling without losing the text.',
  heading:'Compress a PDF under 500 KB',
  intro:'A 500 KB ceiling is common for certificates, marksheets and single-page scans. This compresses the document in the browser, keeps the text selectable, and reports the size it reached against the ceiling you set.',
  steps:[
   'Choose the PDF. The first attempt repacks the file and optimises the embedded images.',
   'If the document is still above the ceiling, the next attempt reduces the images harder, then drops image quality to the minimum that keeps the page readable.',
   'Read the badge and the before and after sizes. A scanned document that cannot reach 500 KB without becoming unreadable is marked as a check.'
  ],
  detail:'Compression runs in this tab. Text, links and form fields are kept; only the embedded images are re-encoded. A document that is already mostly text has little left to remove.',
  checks:'Open the compressed PDF and read the smallest print on the page. A marksheet that passes the size check but cannot be read is worse than one that needs a different route, such as splitting the document.',
  related:[
   {href:'/tools/jpg-to-pdf-under-100kb',title:'JPG to PDF Under 100 KB',description:'Build a small PDF from a single image.'},
   {href:'/tools/image-compressor',title:'Image Compressor',description:'Shrink the images before they go into a document.'},
   {href:'/tools/pdf-inspector',title:'PDF Inspector',description:'See what is taking the space in a PDF.'}
  ],
  faq:[
   ['Why did my PDF not shrink?','It was already compressed, or it is mostly text, which cannot be reduced much without removing content.'],
   ['Does it keep the text selectable?','Yes. The text layer is untouched; the images are what gets smaller.'],
   ['Is the PDF uploaded?','No. It is compressed in this browser tab.']
  ]
 }
};

/** The card copy each check workspace needs: what it accepts and what the dropzone says. */
export const checkWorkspaceProps:Record<string,{accept:string;dropTitle:string;dropNote:string;action?:string;mode?:'file'|'text'}>={
 'word-file-check':{accept:'.docx',dropTitle:'Choose your Word document',dropNote:'DOCX · Stays on your device'},
 'excel-file-check':{accept:'.xlsx',dropTitle:'Choose your workbook',dropNote:'XLSX · Stays on your device'},
 'powerpoint-file-check':{accept:'.pptx',dropTitle:'Choose your presentation',dropNote:'PPTX · Stays on your device'},
 'csv-inspector':{accept:'.csv,.txt,text/csv,text/plain',dropTitle:'Choose your CSV',dropNote:'UTF-8 CSV · Up to 180,000 characters · Stays on your device',mode:'text'},
 'json-file-check':{accept:'.json,.jsonl,.ndjson,.txt,application/json,application/x-ndjson,text/plain',dropTitle:'Choose your JSON file',dropNote:'JSON or JSON Lines · Stays on your device'},
 'image-file-check':{accept:'.png,.jpg,.jpeg,image/png,image/jpeg',dropTitle:'Choose your image',dropNote:'PNG or JPEG · Stays on your device'},
 'srt-file-check':{accept:'.srt',dropTitle:'Choose your subtitles',dropNote:'SRT · Stays on your device'}
};
