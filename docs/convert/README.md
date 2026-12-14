# Universal Converter

The converter on `/convert` uses a small runtime registry. Each direction has one source, one destination and one actual operation. A video storyboard and an audio waveform are derived outputs. Neither is a media transcode.

## Coverage

The 14 December 2026 plan lists 165 blocks on pages 28–52. The separate `candidates.tsv` transcribes those blocks, including the page and block references. Each line pairs every input with every output on that line. The companion ID spreadsheet was unavailable. The script uses the format names in the appendix and leaves evidence unreviewed. There are no inferred certification dates, phases or official row IDs.

Run these from the repository root with Node 22.18 or newer.

```sh
node checks/verify-converter-registry.mjs
node checks/verify-converter-registry.mjs --csv > /tmp/converter-backlog.csv
```

The baseline at `699d4c6` has 29 registered directions and the same count is retained by this change. Only 20 match the appendix literally. Nine existing directions sit outside the matrix. This includes CSV to JSON and JSON to CSV, both in the initial 18. Keep those working paths. Do not infer platform certification from registry membership or a successful single-browser run.

## Execution and checks

| Source | Local processing | Properties checked by the browser suite |
| --- | --- | --- |
| PNG, JPEG, WebP | Header bounds, native pixel decoder, worker canvas where available, pdf-lib | Dimensions, transparency, matte, EXIF rotation, paper, margins, orientation |
| PDF | PDF.js, local Word conversion with OCR for scans, page ZIP | Text, page selection, resolution, page count, DOCX XML |
| TXT, DOCX | Unicode text, Mammoth, embedded font and pdf-lib | Readable text, PDF reopen |
| CSV, XLSX, flat JSON | Delimited parser and SheetJS in a dedicated worker | Leading zeros, quoted fields, embedded newlines, spreadsheet formula escaping |
| MP4, WebM | Native video seeking, canvas, pdf-lib, gifenc | Frame image, storyboard PDF and multi-frame animation |
| MP3, WAV | Web Audio, PCM writer, waveform renderer | WAV sample rate and length, readable image |

Run `python checks/verify-converter-browser.py http://127.0.0.1:5173` with the site running and generated assets present. It uses synthetic data, Playwright Chromium, Pillow, PyMuPDF, openpyxl and ffmpeg. Set `CHROMIUM_PATH` for an existing executable. It also tests an interrupted worker, partial downloads, duplicate names, retry, responsive layouts and request markers.

A batch runs one conversion at a time. Successful rows remain available after other failures. A batch ZIP has a manifest of successfully saved entries. Multi-page image ZIPs contain the images in page order. New transfers use the existing destination-specific, short-lived ticket. Downloads use the existing Android save bridge. No new dependencies or remote codecs are needed.

## Release and rollback

To quarantine a direction add its typed key to `disabled` in `lib/convert/formats.ts`, run the registry check and test the remaining routes. Revert the converter change for a full rollback. Keep the candidate data out of client imports and public conversion counts.

Treat physical Android and iOS, Safari, Firefox, native save and low-memory behavior as separate qualification work. The browser suite uses VP9 video fixtures. It does not establish support for every phone codec. Require representative valid, difficult and rejected inputs, output validation, platform evidence, and a license review before enabling a new codec family.
