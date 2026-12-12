"""Re-run the release evidence. Use a new output directory and a built Worker."""
from pathlib import Path
import sys, json, subprocess, shutil
root=Path(sys.argv[1]).resolve()
if root.exists() and any(root.iterdir()):
    raise SystemExit('Use a fresh directory to avoid mixing test builds')
root.mkdir(parents=True,exist_ok=True)
checks=Path('checks')
def run(*args):
    subprocess.run(args,check=True)
def worker(*args):
    run('node',checks/'platform-worker.mjs',root,*args)
def browser(suite):
    worker(sys.executable,checks/('platform-'+suite+'.py'))
run('node',checks/'platform-inventory.mjs',root)
worker('capture')
run(sys.executable,checks/'platform-art.py',root)
run(sys.executable,checks/'platform-layout.py',root)
for name in ('browser','flows','intake','specialist-entry','editor','typing','special','standalone','media','presets'):
    browser(name)
suites='''home-revamp home-theme mobile-no-bottom-nav studio-directory filename-audit studio-forms archives business-documents expense-report salary-slip rent-receipt purchase-order qr-generator qr-scanner scientific-ui audio-ui video-ui csv-chart image-prep design-studio exam-seating folder-inspector planning-ui file-handoff qr-label-sheet xlsx-inventory local-design local-comparisons retail-label linear-barcode omr-sheet classroom-sheets csv-key-reconcile markdown-png text-favicon image-proof image-compare video-spatial video-trim audio-tempo audio-join audio-inspector audio-waveform wav-quiet-audit wav-peak-audit wav-stereo-audit spectrogram wav-session wav-channel sprite-sheet app-icon gif-extractor photo-caption batch22-data office-batch22 pdf-b22 raster-b22 text-structure-b22 batch23-data batch24-data batch25-data batch26-data media-workflow-b26 office-b26 practical-b26 raster-b26 design-b23 editorial-access-b24 education-b24 interactive-b25 link-review-b23 pdf-b23 pdf-b24 pdf-b25 raster-b24 raster-b25 raster-generator-b23 text-practical-b25'''.split()
worker(sys.executable,checks/'platform-regressions.py',*suites)
native={}
for name in '''online-text text-advanced text-worker-build editor-controls inline-text native-text paragraph-text horizontal-flow processing-stages responsive-layout homepage shared-chrome site-maintenance lab-navigation accent-themes tool-navigation tool-expectations engine studio ocr-correction creative-pdf image-lab image-proof planning-tools local-media extra-pdf workflow-interface saved-workflows signing-page-placement pdf-reading-order printables daily-mood-canvas handwriting lab lab-visual lab-design watermark-removal gif-worker wav-audio image-size video-frames video-spatial design-canvas signatures settings-validation device-layout form-workspace form-appearance reader-navigation reader-password reader-queue blank-output sign-edit-wiring audit-interactions page-embedding color-workshop batch22-data office-batch22 pdf-b22 raster-b22 text-structure-b22 batch23-data batch24-data batch25-data batch26-data media-workflow-b26 office-b26 practical-b26 raster-b26 design-b23 editorial-access-b24 education-b24 interactive-b25 link-review-b23 pdf-b23 pdf-b24 pdf-b25 raster-b24 raster-b25 raster-generator-b23 text-practical-b25 jpeg-optimization compression-targets filename-audit'''.split():
    native[name]=subprocess.run(['node','--experimental-strip-types',checks/('verify-'+name+'.mjs')]).returncode
    (root/'native.json').write_text(json.dumps(native))
shutil.copy('work/validation/results.json',root/'processing.json')
if any(native.values()) or any(dict(map(json.loads,(root/'suites.ndjson').open())).values()):
    raise SystemExit('Review native.json and suites.ndjson for failures')
