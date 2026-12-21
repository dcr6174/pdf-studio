# Third-party notices

Dependencies retain the licences in their installed packages, as locked in package-lock.json. Application MIT licensing does not replace those licences.

- PDF.js worker, CMaps and standard fonts: Mozilla PDF.js, Apache-2.0. See public/PDFJS-LICENSE.txt and upstream https://github.com/mozilla/pdf.js.
- Reader uses self-hosted DM Sans and Lora under SIL Open Font License 1.1. See [DM Sans](public/licenses/DM-Sans-OFL.txt) and [Lora](public/licenses/Lora-OFL.txt).
- Reader parses inert markup with parse5 and Marked and checks image dimensions with image-size. Their package licences are MIT.
- Reader OCR copies the English, Hindi and Telugu integer models from the pinned @tesseract.js-data packages (MIT package licences) at build time. Tesseract language data is distributed under Apache-2.0.
- Noto Sans Regular: SIL Open Font License 1.1. See public/fonts/OFL.txt and upstream https://github.com/notofonts/notofonts.github.io.
- pdf-lib and @pdf-lib/fontkit: MIT.
- @libpdf/core: MIT.
- React, dnd-kit, Radix UI, jsPDF, docx, pptxgenjs: MIT as declared in their installed package manifests.
- JSZip 3.10.2: dual MIT OR GPL-3.0-or-later; this distribution uses the MIT option.
- Mammoth 1.13.0, including its browser bundle: BSD-2-Clause.
- @napi-rs/canvas 0.1.100: MIT; transitive PDF.js dependency used by the Node validation harness, not added as a browser-processing service.
- Tesseract.js / OCR assets: Apache-2.0 and applicable upstream licences. Model assets are fetched at runtime.
- SheetJS xlsx 0.20.3: Apache-2.0. The upstream tarball and integrity are pinned in package-lock.json; the unmaintained npm 0.18.5 package is not used.
- Vinext/Sites starter and bundled UI primitives retain applicable upstream notices in the source.
- Wondershare PDFelement logo (`public/brand/pdfelement-mark-v1.svg`): Wondershare's own brand asset, served from neveragain.allstatics.com and shown only in the paid sponsor panel.
- Wondershare logo mark (`public/brand/wondershare-mark-v1.svg`): Wondershare's own brand asset from the same published logo set, shown on the sponsor stripe.

## Interaction design attribution

The restrained press-compression and unfolding/reveal patterns in `app/studio-motion.css` were adapted for PDF Studio after inspecting EasyUI's PressButton and UnfoldAccordion source. The implementation uses native CSS rather than EasyUI's Framer Motion components and keeps PDF Studio's existing markup, colors and accessibility behavior.

- Project: https://github.com/Surajmaurya1/easyui
- Website: https://www.easyui.site/
- Reference source: `public/source/press-button.json` and `public/source/unfold-accordion.json`, inspected October 4, 2026.
- Copyright (c) 2026 Suraj Maurya. MIT License: see `licenses/EasyUI-MIT.txt`.

Other component and PDF dependencies retain their package licenses and existing notices.


## Outfit (logo wordmark)

The "pdf studio" wordmark in the v5 logo files is drawn from Outfit Bold, converted to vector outlines. Outfit is licensed under the SIL Open Font License 1.1 (https://openfontlicense.org). A Latin subset of Outfit Bold (public/fonts/Outfit-Bold-subset.woff, about 16 KB) is also shipped as the heading font; its license is in public/fonts/Outfit-OFL.txt.

## gifenc 1.0.3

Animated GIF encoding uses [gifenc](https://github.com/mattdesl/gifenc), Copyright Matt DesLauriers, under the MIT license. The license is included at `public/GIFENC-LICENSE.txt`. It is loaded only for the PDF-to-GIF worker.

## QR tools

- QR Code Generator uses qrcode-generator 2.0.4 (Kazuhiko Arase, MIT). See `public/licenses/qrcode-generator.txt`.
- QR Code Scanner uses jsQR 1.4.0 (Apache-2.0). See `public/licenses/jsqr.txt`.

## Local media export

PDF Studio loads the single-threaded @ffmpeg/core 0.12.10 in a separate worker only when an audio or video export starts. The package is distributed under [GPL-2.0-or-later](/licenses/ffmpeg-gpl-2.txt). The JavaScript and decompressed WebAssembly are unmodified. See the [published package](https://www.npmjs.com/package/@ffmpeg/core/v/0.12.10) and [corresponding source, Dockerfile, dependency versions and build instructions](https://github.com/ffmpegwasm/ffmpeg.wasm/tree/71aa99d37c02a7b4c435275ca9ef50e612f6efa1).

The dedicated HEIC decoder uses [heic-to 1.3.0](https://www.npmjs.com/package/heic-to/v/1.3.0), the CSP build with [libheif 1.20.2](https://github.com/strukturag/libheif/tree/v1.20.2), under [LGPL-3.0](/licenses/heic-lgpl-3.txt). Source and build scripts are available in the package. Replace the dependency and rebuild to relink the worker.
