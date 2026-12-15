import {socialCard} from './social-card';
import type {Metadata} from 'next';
// Editorial alternatives for long article headings. Keep the H1 and social cards intact.
const searchTitles:Record<string,string>={
  "/blog/create-a-small-fillable-questionnaire-from-labels": "Build a fillable PDF questionnaire from labels",
  "/blog/arrange-pdf-files-and-pages-before-merging": "Arrange files and pages before merging PDFs",
  "/blog/combine-front-and-back-pdf-scans": "Combine front and back scans into a PDF",
  "/blog/combine-job-application-documents": "Combine your CV and certificates into one PDF",
  "/blog/find-possible-blank-pages-common-problems-and-how-to-fix-them": "Troubleshoot blank page detection in PDFs",
  "/blog/fix-alternating-pdf-page-order": "Fix mixed PDF page order, reversed scans and gaps",
  "/blog/fix-booklet-printing-order-and-upside-down-backs": "Fix booklet page order, blank pages and upside-down backs",
  "/blog/fix-pdf-merge-order-forms-and-missing-pages": "Fix PDF merge order, missing pages and form fields",
  "/blog/how-to-alternate-and-mix": "Alternate pages from two PDFs in order",
  "/blog/how-to-merge-pdf-files": "How to merge PDF files into one document",
  "/blog/reading-layout-preference-common-problems-and-how-to-fix-them": "Troubleshoot PDF reading layout preferences",
  "/business/rent-receipt/guides/record-a-late-partial-rent-payment": "Record a partial rent payment after the month ends",
  "/compare/adobe-acrobat-alternative": "PDF Studio and Adobe Acrobat online compared",
  "/guides": "PDF guides for editing, merging, signing and scanning",
  "/media/guides/compare-left-right-wav-peak-headroom": "Compare left and right channel headroom in a stereo WAV",
  "/media/guides/compare-one-sided-wav-level-in-mono": "Check off-centre audio before converting to mono",
  "/media/guides/fit-spoken-audio-to-a-time-slot": "Fit speech to a time slot without raising pitch",
  "/media/guides/locate-overloaded-wav-microphone": "Find where a WAV recording first hits full scale",
  "/media/guides/review-stereo-room-tone-without-missing-one-active-channel": "Find quiet stereo passages across both channels",
  "/planning": "Planning tools for study, work and engineering",
  "/utilities/atmospheres-to-psi": "Convert standard atmospheres to PSI",
  "/utilities/audit-latin-greek-cyrillic-boundaries": "Audit Latin, Greek and Cyrillic letter boundaries",
  "/utilities/guides/audit-conflicting-desk-assignments-with-a-composite-key": "Check duplicate desk assignments by day and desk",
  "/utilities/guides/catch-a-type-and-export-change-in-an-approval-form": "Compare approval form field types and export flags",
  "/utilities/guides/catch-repeated-words-in-a-short-work-note": "Catch accidental repeated words in a work note",
  "/utilities/guides/check-a-high-numbered-caption-excerpt-without-flagging-early-ids": "Validate caption excerpts with high starting IDs",
  "/utilities/guides/check-for-format-only-word-revisions": "Find tracked formatting changes in a Word draft",
  "/utilities/guides/check-future-due-and-month-end-invoice-balances": "Separate future and overdue balances at month-end",
  "/utilities/guides/check-punctuation-and-styling-edits-in-a-bilingual-caption-handoff": "Check bilingual caption punctuation privately",
  "/utilities/guides/check-whether-a-course-target-is-still-reachable": "Check if a 75% target is reachable from a 60% grade",
  "/utilities/guides/check-whether-two-pages-reference-one-image-resource": "Check if PDF pages share a header image",
  "/utilities/guides/combine-a-midnight-session-without-rounding-each-row": "Split overnight sessions without rounding each minute",
  "/utilities/guides/compare-a-cover-group-with-an-undeclared-body-page": "Compare PDF cover and body transparency groups",
  "/utilities/guides/compare-a-transparent-tile-on-light-and-dark-mattes": "Check transparent tile seams on dark backgrounds",
  "/utilities/guides/compare-recurring-three-word-status-text": "Find repeated three-word phrases within sentences",
  "/utilities/guides/compare-two-declared-image-sizes-without-viewing-pixels": "Compare stored image dimensions before requesting artwork",
  "/utilities/guides/confirm-an-embedded-subset-stream-is-present": "Verify embedded font subset streams before printing",
  "/utilities/guides/convert-padded-labels-with-comma-and-multilingual-text": "Split fixed-width text with multilingual labels",
  "/utilities/guides/csv-pseudonymizer-group-support-events": "Group support events without exposing customer IDs",
  "/utilities/guides/distinguish-an-unusual-coordinate-order-from-broken-legacy-settings": "Check coordinate order and unsupported settings",
  "/utilities/guides/distinguish-hidden-worksheet-headings-from-an-unset-gridline-switch": "Check worksheet headings and gridline settings",
  "/utilities/guides/exclude-code-and-image-alt-from-link-label-review": "Exclude code and image alt text from link reviews",
  "/utilities/guides/exclude-example-links-from-a-porting-checklist": "Separate real links from fenced code examples",
  "/utilities/guides/extract-untrimmed-texturepacker-hash-frames": "Extract artwork and shadows from JSON Hash atlases",
  "/utilities/guides/find-a-draft-comment-layer-set-off-by-default": "Find hidden draft comment layers in a PDF",
  "/utilities/guides/find-a-stereo-edit-and-extra-tail-in-an-export": "Check stereo frame and length changes in an export",
  "/utilities/guides/find-an-external-manual-and-unset-links": "Review external manual links and flagged references",
  "/utilities/guides/find-backwards-booking-date-ranges": "Find reversed dates and invalid booking days",
  "/utilities/guides/find-full-screen-without-a-forced-page-layout": "Check full-screen PDF settings and page layout",
  "/utilities/guides/find-highlight-points-outside-the-annotation-rectangle": "Find highlights outside PDF annotation bounds",
  "/utilities/guides/fit-an-edited-telugu-script-to-existing-cues": "Fit Telugu translations into existing caption timings",
  "/utilities/guides/halve-a-recipe-with-decimal-and-fraction-quantities": "Halve a batch while keeping fractional ingredients",
  "/utilities/guides/hex-byte-xor-compare-byte-pattern": "Compare synthetic patterns without editing the originals",
  "/utilities/guides/inspect-blue-in-a-translucent-label-without-flattening-it": "Measure the blue channel of a translucent label",
  "/utilities/guides/isolate-a-sign-outline-by-switching-backgrounds": "Check a white sign against dark and light backgrounds",
  "/utilities/guides/keep-an-audible-stereo-channel-from-being-gated": "Keep quiet channels intact in stereo audio",
  "/utilities/guides/keep-fractional-chapter-points-and-literal-title-text": "Preserve frame timing and punctuation in chapter tracks",
  "/utilities/guides/locate-a-loop-discontinuity-on-one-side-of-a-stereo-bed": "Check each channel of a stereo loop separately",
  "/utilities/guides/locate-editorial-marks-before-sharing": "Find review notes and pending PDF redactions",
  "/utilities/guides/locate-where-a-shared-font-is-listed": "Identify shared and form-only fonts in a PDF",
  "/utilities/guides/mac-normalize-hyphen-export": "Normalize hyphenated MAC addresses for comparison",
  "/utilities/guides/make-a-binary-mask-from-a-soft-edged-sprite": "Make sprites with binary transparency",
  "/utilities/guides/mask-email-review-international": "Review multilingual address lists for manual masking",
  "/utilities/guides/match-a-mono-delivery-rate-by-interpolating-new-samples": "Prepare a 16 kHz audio delivery copy",
  "/utilities/guides/measure-a-clap-on-each-side-before-aligning-stereo": "Compare slate clap onset across stereo channels",
  "/utilities/guides/measure-a-transparent-overlay-on-two-mattes": "Check overlay brightness on different backgrounds",
  "/utilities/guides/move-green-and-blue-in-opposite-directions-for-a-filter-proof": "Adjust green and blue channels in opposite directions",
  "/utilities/guides/moving-average-two-sample-temperature-sensor": "Smooth alternating temperature sensor readings",
  "/utilities/guides/prepare-a-sqlite-filter-for-stock-codes-with-leading-zeros": "Filter stock codes with leading zeros in SQLite",
  "/utilities/guides/preserve-and-reduce-an-existing-soft-edge": "Reduce sprite opacity while retaining transparency",
  "/utilities/guides/preserve-fast-caption-when-trim-too-short": "Keep short, fast captions readable",
  "/utilities/guides/preserve-quoted-notes-when-changing-pipe-to-csv": "Keep multiline notes in pipe-delimited data",
  "/utilities/guides/publish-a-word-workshop-checklist-with-searchable-headings": "Turn workshop notes into a searchable web handout",
  "/utilities/guides/recolor-a-translucent-overlay-without-flattening-it": "Recolour overlays while retaining opacity levels",
  "/utilities/guides/record-embedded-profile-declarations-before-preflight": "Check embedded colour profiles before preflight",
  "/utilities/guides/recover-two-assets-from-a-pdf-studio-sprite-sheet": "Extract artwork and transparent tiles from sprite sheets",
  "/utilities/guides/recover-visible-colors-from-a-transparent-icon": "Sample icon colours without transparent pixels",
  "/utilities/guides/reflect-a-stripe-to-make-its-edges-match": "Repeat a horizontal stripe without a colour jump",
  "/utilities/guides/resample-stereo-to-a-smaller-rate-without-speeding-it-up": "Lower the WAV sample rate without changing speed",
  "/utilities/guides/resolve-a-duplicate-appendix-label-by-position": "Resolve duplicate PDF appendix labels before citing",
  "/utilities/guides/retime-a-translated-track-after-a-lead-in-edit": "Correct caption start offsets and playback rates",
  "/utilities/guides/reuse-a-multilingual-wall-label-without-losing-spacing": "Preserve paragraph spacing in multilingual labels",
  "/utilities/guides/review-blue-yellow-overlay-with-transparency": "Check transparency in blue and yellow overlays",
  "/utilities/guides/review-caption-wording-while-ignoring-a-retime": "Compare dialogue changes while ignoring caption timing",
  "/utilities/guides/select-a-nested-review-result-with-literal-symbols": "Select nested keys containing slashes and tildes",
  "/utilities/guides/separate-an-explicit-master-artwork-switch-from-an-undeclared-one": "Check master artwork settings in a presentation",
  "/utilities/guides/separate-handbook-navigation-from-web-links": "Separate handbook navigation from external links",
  "/utilities/guides/separate-missing-quad-points-from-a-flat-markup-quad": "Check missing underlines and flat strikeout geometry",
  "/utilities/guides/separate-subzero-and-positive-reading-bands": "Group temperature readings into uneven intervals",
  "/utilities/guides/share-an-event-link-without-newsletter-tracking": "Remove tracking and keep event link anchors",
  "/utilities/guides/silence-a-stereo-tail-and-retain-the-slot": "Silence a stereo tail without changing track length",
  "/utilities/guides/spherical-cap-volume-hemisphere-mold": "Check a hemispherical mould using its radius",
  "/utilities/guides/spot-a-multilingual-duplicate-after-an-emoji": "Find repeated Telugu words after emoji",
  "/utilities/guides/spot-a-thumbnail-that-points-to-the-wrong-kind-of-stream": "Identify a PDF preview that points to a vector form",
  "/utilities/guides/spot-an-automatic-print-layer-rule-before-proofing": "Check PDF layer rules for screen and print",
  "/utilities/guides/spot-conflicting-handbook-reference-definitions": "Check handbook references outside code samples",
  "/utilities/guides/spot-mixed-word-paper-sizes-before-printing": "Find mixed A4 and Letter pages in a Word document",
  "/utilities/guides/spot-unaccepted-word-edits-before-sharing": "Check pending Word insertions and deletions",
  "/utilities/guides/test-unicode-dates-and-empty-notes-in-a-csv-importer": "Test CSV imports with Unicode, dates and empty notes",
  "/utilities/guides/torus-volume-gasket-outer-inner-diameters": "Estimate gasket volume from inner and outer diameters",
  "/utilities/guides/url-path-segments-separate-path-query": "Read a URL path without its query or fragment",
  "/utilities/psi-to-atmospheres": "Convert PSI to standard atmospheres"
};

function searchTitle(path:string,title:string){
 const short=searchTitles[path]??title;
 if(short.length+' | PDF Studio'.length<=60&&!/\|\s*PDF Studio(?: Lab)?$/.test(short))return short;
 const absolute=short.length<=60?short:short.replace(/ \| PDF Studio(?: Lab)?$/,'').replace(/ — free online$/,'');
 return {absolute};
}

const searchDescriptions:Readonly<Record<string,string>>={
 "/utilities/image-file-check":"Inspect PNG metadata and transparency or JPEG EXIF and encoding. Open one image and download a report without uploading your file.",
 "/utilities/json-file-check":"Find duplicate JSON keys, invalid JSON Lines, and missing fields or unexpected types. Check pasted text or a file without uploading it.",
 "/utilities/srt-file-check":"Find missing cue numbers, unclosed tags, direction marks and speaker labels in an SRT file. Review and save a report on your device.",
};

function searchDescription(path:string,title:string,description:string){
 if(Object.hasOwn(searchDescriptions,path))return searchDescriptions[path];
 const subject=title.replace(/ \| PDF Studio(?: Lab)?$/,'').replace(/ — free online$/,'');
 if(description.length<60){
  if(path.includes('/guides/'))return subject+'. '+description;
  const tip=path.startsWith('/media/')?'Choose your media file, review the settings and save the result on your device.':
   path.startsWith('/lab/')?'Work directly in your browser and review the result before saving a copy on your device.':
   'Use '+subject+' in PDF Studio. Work in your browser without creating an account.';
  return description+' '+tip;
 }
 if(description.length<=160)return description;
 // Preserve complete sentences, including decimals, abbreviations and file extensions.
 const sentences=description.split(/(?<=[.!?]) (?=[A-Z0-9])/u);
 let best='';
 for(let i=0;i<sentences.length;i++){
  const candidate=sentences.slice(0,i+1).join(' ');
  if(candidate.length<=160)best=candidate;
 }
 if(best.length>=60)return best;
 return sentences.find(s=>s.length>=60&&s.length<=160)??description;
}

/** Page-specific search and social tags. Without this, a page inherits the home page's og:url/og:title and every share shows the home page. */
export function pageMeta(path:string,title:string,description:string):Metadata{
 const url='https://pdf-studio.in'+path;
 const image={url:socialCard(),width:1200,height:630,alt:'PDF Studio — Free PDF, image and everyday tools'};
 return {
   title:searchTitle(path,title),description:searchDescription(path,title,description),alternates:{canonical:path},
  openGraph:{type:'website',siteName:'PDF Studio',locale:'en_IN',url,title,description,images:[image]},
  twitter:{card:'summary_large_image',title,description,images:[image.url]},
 };
}
