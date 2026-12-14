# Universal Converter

The converter on `/convert` uses a small runtime registry. Each direction has one source, one destination and one actual operation. A video storyboard and an audio waveform are derived outputs. Neither is a media transcode.

## Coverage

The 14 December 2026 plan lists 165 blocks on pages 28–52. The separate `candidates.tsv` transcribes those blocks, including the page and block references. Each line pairs every input with every output on that line. The companion ID spreadsheet was unavailable. The script uses the format names in the appendix and leaves evidence unreviewed. There are no inferred certification dates, phases or official row IDs.

Run these from the repository root with Node 22.18 or newer.

```sh
node checks/verify-converter-registry.mjs
node checks/verify-converter-registry.mjs --csv > /tmp/converter-backlog.csv
```

Of 2,629 registered directions, 2,600 are in the 10,000-pair appendix. Another 7,400 planned pairs remain. Registry membership counts implemented operations and does not certify any platform.

| Family | Registered | In appendix |
| --- | ---: | ---: |
| Original converter excluding the four table directions | 25 | 18 |
| Extended still images | 2,262 | 2,259 |
| Captions | 60 | 60 |
| Tables and structured records | 195 | 195 |
| Local media and HEIF additions | 87 | 68 |

The still-image worker supports 64 inputs and 36 outputs. Its count excludes self-conversions and the original six native conversions. WBMP, ICNS and ANI to HRZ are outside the appendix, as are seven original directions.

Of the 2,600 matches, 2,486 have literal IDs. A further 114 match a table name to its common file extension. The registry check maps JSON, JSONL, XML and YAML to the four `-records` names, plus MD and HTML to the two `-table` names. This includes the two original CSV to JSON and JSON to CSV routes. These two routes were previously outside the literal match count. Each operation is counted once. Alternate extensions never generate an extra direction.

The registry deliberately excludes 11 same-format editing paths. A registered direction describes the operation, with compatibility depending on the file and device.

The [comparison table](comparison.csv) covers the 131 original task descriptions separately. It uses `7179132` as the integration base and keeps the original missing and partial identifiers. E01 through E53 follow the order of previously matched tasks. Only rows with task-specific output evidence get a verified status. The integration base has 1,781 unique home catalog links. The branch adds 15 developer tools under `/utilities` for a total of 1,796. Each has direct navigation, search and an entry in the generated sitemap.

## Execution and checks

| Source | Local processing | Properties checked by the browser suite |
| --- | --- | --- |
| PNG, JPEG, WebP | Header bounds, native pixel decoder, worker canvas where available, pdf-lib | Dimensions, transparency, matte, EXIF rotation, paper, margins, orientation |
| PDF | PDF.js, local Word conversion with OCR for scans, page ZIP | Text, page selection, resolution, page count, DOCX XML |
| TXT, DOCX | Unicode text, Mammoth, embedded font and pdf-lib | Readable text, PDF reopen |
| CSV, XLSX, flat JSON | Delimited parser and SheetJS in a dedicated worker | Leading zeros, quoted fields, embedded newlines, spreadsheet formula escaping |
| MP4, WebM | Native video seeking, canvas, pdf-lib, gifenc | Frame image, storyboard PDF and multi-frame animation |
| MP3, WAV | Web Audio for waveform rendering | Readable image |
| MP4, MOV, MKV, AVI, WebM, FLV | Dedicated local FFmpeg worker | Video and audio codecs, rotation, timed cues, track selection, mute, cut, resize, corrupt input, cancel and retry |
| MP3, WAV, AAC, M4A, Ogg, FLAC | Dedicated local FFmpeg worker | MP3, PCM, AAC in M4A, Vorbis, lossless FLAC sample comparison |
| HEIC, HEIF | Worker with heic-to and native raster encoder | Portrait pixels, primary still, metadata removal and corrupt input |

Run `python checks/verify-converter-browser.py http://127.0.0.1:5173` with the site running and generated assets present. It uses synthetic data, Playwright Chromium, Pillow, PyMuPDF, openpyxl and ffmpeg. Set `CHROMIUM_PATH` for an existing executable. It also tests an interrupted worker, partial downloads, duplicate names, retry, responsive layouts and request markers.

A batch runs one conversion at a time. Successful rows remain available after other failures. A batch ZIP has a manifest of successfully saved entries. Multi-page image ZIPs contain the images in page order. New transfers use the existing destination-specific, short-lived ticket. Downloads use the existing Android save bridge. The optional image codec is a versioned local asset loaded by a dedicated worker when a user starts a conversion that needs it. The six common image paths stay on the native engine.

## Local audio, video and photo exports

The single-threaded encoder starts on demand. The first export needs a same-origin 9.8 MiB compressed core, a 110 KiB loader, WebAssembly, workers and gzip DecompressionStream. Input limits are 64 MiB for video, 32 MiB for audio and 20 MiB for HEIF. A video output can span five minutes and audio can span thirty. Outputs must be smaller than 96 MiB. Compression targets are estimates. The export selects one audio track, starting at 1. Muting removes it entirely. A missing audio stream prevents audio-only export. A native playback failure can leave preview unavailable even for a supported transcode.

The HEIF worker uses the first still image, converts to 8-bit SDR and omits source metadata, depth and motion. Browser support for OffscreenCanvas and ImageBitmap is required. TIFF uses the existing worker's 8-bit output and preserves alpha. The tested TIFF files use uncompressed strips (compression tag 1), with top-left pixels after orientation correction. GIF and BMP use the selected background matte. Other pages and animated frames require a separate workflow.

The developer tools run transformations in a disposable worker with a 120,000-character input limit and a shorter timeout for regular expressions. Source text and results stay in the browser. Schema inference is sample-based. Review generated code and SQL before use. No generated code is executed by the tool.

### Reproducing checks

Use Node 24 with the locked dependencies. The Python suites need Playwright Chromium, ffmpeg 7 with ffprobe, Pillow, pillow-heif, PyMuPDF and openpyxl. Set CHROMIUM_PATH to use an existing browser. Set SCREEN_DIR to an existing directory for layout captures. Point BASE_URL at the running local server.

```sh
node checks/verify-converter-registry.mjs
node checks/verify-converter-images.mjs
node checks/verify-workshop.mjs
python3 checks/verify-workshop-browser.py "$BASE_URL"
python3 checks/verify-converter-photos.py "$BASE_URL"
python3 checks/verify-media-exports.py "$BASE_URL" --matrix
python3 checks/verify-converter-browser.py "$BASE_URL"
python3 checks/verify-local-downloads.py "$BASE_URL"
python3 checks/verify-non-pdf-workspaces-browser.py "$BASE_URL"
```

The matrix exercises six video sources against eleven destinations and six audio sources against five destinations. Independent FFmpeg and Pillow reads check the saved downloads. The bridge test uses a simulated Capacitor receiver. It cannot certify storage permissions on a physical Android device. See THIRD_PARTY_NOTICES.md for FFmpeg and HEIF source and license details. The developer workspaces use yaml 2.9.1 (ISC), smol-toml 1.9.1 (BSD-3-Clause) and sql-formatter 15.10.0 (MIT). Roll back this release by reverting the merge commit and rebuilding, preserving the image engine in #476. There is no data migration.

## Extended still images

Run `node checks/verify-converter-images.mjs` after installing the locked dependencies and Python with Pillow. Set `DUMP_IMAGES` to an existing directory to keep inputs and encoded outputs for independent checks. Two synthetic images exercise every registered extended image direction with even and odd dimensions. The test checks output headers, dimensions, contrast and orientation on the actual encoded preview. It also covers malformed and unsupported requests. The browser suite covers lazy loading, alias search, multi-page consent, alpha, resize, download and reuse. For release checks, reopen outputs separately in native readers. The in-worker reopen uses the same library as the encoder.

- Outputs are flattened still images at 8-bit precision. Scientific formats are intended for visual previews. Original layers, precision, animations, profiles and metadata are lost. Multi-image sources require confirmation before taking the first image or composite.
- Extended decoding is limited to 12 megapixels, 16,384 pixels per edge and 64 MiB of encoded output. Individual readers may have lower limits. An icon is capped at 256 pixels. The worker checks dimensions and requested transparency after writing.
- The browser build could not produce HEIC or animated PNG. CALS had cross-reader problems and some DPX exports had incorrect grayscale pixels. Those exports remain unavailable.
- `scripts/prepare-pdf-assets.mjs` copies the pinned ImageMagick WebAssembly binary, Apache license and bundled notices to `/vendor/convert/magick-0.0.47/`. Change the versioned asset path when upgrading and renew the matrix and browser evidence.
- For Krita and OpenRaster projects, only the saved `mergedimage.png` is unpacked. It must be intact and at most 16 MiB. ICNS selects the largest embedded PNG. ANI uses the first displayed icon. APNG takes the default image. CUT uses grayscale without an external palette.
- CUR and ICO export one image with a selectable maximum size. CUR preserves the chosen click point. HRZ uses a padded 256 × 240 frame with 6-bit channels.

## Subtitles and lyrics

Run `python checks/verify-converter-captions.py http://127.0.0.1:5173` using the same Playwright setup. This verifies all 60 downloads, timestamp adjustments, multilingual text, parser failures, recovery, frame rates and the cursor output. Subtitle parsing loads on demand. No remote player or file service is required.

- SRT, VTT, SBV, ASS, TTML and LRC convert to the other five formats. MicroDVD, MPL2, SubViewer, SAMI, RealText and JACOsub convert to those outputs except LRC. The converter distinguishes frame-based MicroDVD files from SubViewer files sharing the `.sub` extension.
- Use UTF-8, up to 1 MiB, 50,000 lines and 10,000 cues. Output contains timing and plain text. Original styling, positioning and effects are discarded. Each result is parsed again to check text, cue count and timing.
- MicroDVD defaults to 25 fps when the file supplies no rate. Select the video's frame rate before converting. TTML requires explicit timing on each paragraph. JACOsub supports the timer-resolution directive. ASS times must be below ten hours. ASS and LRC use 10 ms precision.
- LRC keeps start times and joins lines within each lyric. Reading LRC infers each end time from the next lyric. SAMI and RealText use the next cue for missing end times. A final open cue lasts three seconds. A shift that puts a cue before the start of the video must be corrected before downloading.

## Tables and structured records

Run `python checks/verify-converter-tables.py http://127.0.0.1:5173` with Chromium, Playwright, openpyxl, PyYAML, python-calamine and dbfread. It runs 195 conversions from the interface, reopens the downloads, and checks leading zeros, Unicode rejection in legacy formats, formula protection, compact JSON, empty rows, invalid inputs and request markers. The XLSB test uses Calamine and the DBF test uses dbfread to catch reader-specific issues outside SheetJS.

- Thirteen formats read and write a single table. These are CSV, TSV, XLSX, XLSB, ODS, FODS, DBF, DIF, SYLK, JSON, JSON Lines, XML and YAML. XLS, simple HTML tables and Markdown tables are additional inputs. No formulas or styling are exported. All exported cells are text. The source sheet selector starts at one.
- Delimited files use unique column headings. CSV detects semicolons, commas and tabs, and lets the user change the selection. Formula-like values in CSV and TSV output are prefixed with an apostrophe. The optional empty-row filter preserves the header.
- Records are flat objects with up to 50 fields. Missing and null values become empty strings. XML expects repeated rows containing text fields. Exported XML uses `<field name="…">` to preserve headings. HTML requires one well-formed table with unmerged text cells. Markdown requires a header separator.
- Legacy writers require single-line ASCII text. DBF limits names to ten characters and values to 254. XLSB uses explicit column indices for compatibility. For workbooks and records, the worker reads the output and compares cell values before handing the file to the download control.
- The table worker loads only for data conversions. SheetJS, js-yaml and xmldom use the versions pinned in the lockfile. The two parsers are now direct runtime dependencies with MIT licenses.

## Release and rollback

To quarantine a direction add its typed key to `disabled` in `lib/convert/formats.ts`, run the registry check and test the remaining routes. Revert the converter change for a full rollback. Keep the candidate data out of client imports and public conversion counts.

Treat physical Android and iOS, Safari, Firefox, native save and low-memory behavior as separate qualification work. The browser suite uses VP9 video fixtures. It does not establish support for every phone codec. Require representative valid, difficult and rejected inputs, output validation, platform evidence, and a license review before enabling a new codec family.
