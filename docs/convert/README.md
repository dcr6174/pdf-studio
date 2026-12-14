# Universal Converter

The converter on `/convert` uses a small runtime registry. Each direction has one source, one destination and one actual operation. A video storyboard and an audio waveform are derived outputs. Neither is a media transcode.

## Coverage

The 14 December 2026 plan lists 165 blocks on pages 28–52. The separate `candidates.tsv` transcribes those blocks, including the page and block references. Each line pairs every input with every output on that line. The companion ID spreadsheet was unavailable. The script uses the format names in the appendix and leaves evidence unreviewed. There are no inferred certification dates, phases or official row IDs.

Run these from the repository root with Node 22.18 or newer.

```sh
node checks/verify-converter-registry.mjs
node checks/verify-converter-registry.mjs --csv > /tmp/converter-backlog.csv
```

The baseline at `fe287b2` has 29 registered directions. Of those, 20 match the appendix literally. The extended raster worker adds 1,592 matching directions across 48 image inputs and 34 outputs, including the common formats shared with the original worker. Self-conversions and the six original native image conversions are excluded from that addition. Total coverage is 1,621 registered directions, 1,612 in the appendix. Nine existing directions sit outside the matrix. This includes CSV to JSON and JSON to CSV, both in the initial 18. Keep those working paths. Do not infer platform certification from registry membership or a successful single-browser run.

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

A batch runs one conversion at a time. Successful rows remain available after other failures. A batch ZIP has a manifest of successfully saved entries. Multi-page image ZIPs contain the images in page order. New transfers use the existing destination-specific, short-lived ticket. Downloads use the existing Android save bridge. The optional image codec is a versioned local asset loaded by a dedicated worker when a user starts a conversion that needs it. The six common image paths stay on the native engine.

## Extended still images

Run `node checks/verify-converter-images.mjs` after installing the locked dependencies. Two synthetic images exercise every registered extended image direction with even and odd dimensions. The test checks output headers, dimensions, contrast and orientation on the actual encoded preview. It also covers malformed and unsupported requests. The browser suite covers lazy loading, alias search, multi-page consent, alpha, resize, download and reuse. For release checks, reopen outputs separately in native readers. The in-worker reopen uses the same library as the encoder.

- Outputs are flattened still images at 8-bit precision. Scientific formats are intended for visual previews. Original layers, precision, animations, profiles and metadata are lost. Multi-image sources require confirmation before taking the first image or composite.
- Extended decoding is limited to 12 megapixels, 16,384 pixels per edge and 64 MiB of encoded output. Individual readers may have lower limits. An icon is capped at 256 pixels. The worker checks dimensions and requested transparency after writing.
- The browser build could not produce HEIC or animated PNG. CALS had cross-reader problems and some DPX exports had incorrect grayscale pixels. Those exports remain unavailable.
- `scripts/prepare-pdf-assets.mjs` copies the pinned ImageMagick WebAssembly binary, Apache license and bundled notices to `/vendor/convert/magick-0.0.47/`. Change the versioned asset path when upgrading and renew the matrix and browser evidence.

## Release and rollback

To quarantine a direction add its typed key to `disabled` in `lib/convert/formats.ts`, run the registry check and test the remaining routes. Revert the converter change for a full rollback. Keep the candidate data out of client imports and public conversion counts.

Treat physical Android and iOS, Safari, Firefox, native save and low-memory behavior as separate qualification work. The browser suite uses VP9 video fixtures. It does not establish support for every phone codec. Require representative valid, difficult and rejected inputs, output validation, platform evidence, and a license review before enabling a new codec family.
