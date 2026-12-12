"""Run the repository's existing interaction suites against one isolated Worker."""
from pathlib import Path
import os,subprocess,sys,json,playwright
root=Path(os.environ['STUDIO_QA'])
suites=sys.argv[1:] or ['home-revamp','home-theme','archives','business-documents','expense-report','salary-slip','rent-receipt','purchase-order','qr-generator','qr-scanner','scientific-ui','audio-ui','video-ui','csv-chart','image-prep','design-studio','exam-seating','folder-inspector','planning-ui','file-handoff']
with (root/'suites.ndjson').open('a') as stream:
 for name in suites:
    test=Path(f'checks/verify-{name}-browser.py')
    cmd=[sys.executable]
    if not test.is_file():
        test=test.with_suffix('.mjs')
        cmd=['node','--experimental-strip-types']
    if not test.is_file():raise ValueError(name)
    try:
        result=subprocess.run([*cmd,str(test),os.environ['STUDIO_TEST_URL']],text=True,capture_output=True,timeout=160,env={'PLAYWRIGHT_MODULE':str(Path(playwright.__file__).parent/'driver/package'),**os.environ,'PDF_TEST_ORIGIN':os.environ['STUDIO_TEST_URL'],'BASE_URL':os.environ['STUDIO_TEST_URL'],'SCREENSHOT_DIR':str(root)})
        status=result.returncode
        (root/f'{name}.log').write_text(result.stdout+result.stderr)
    except subprocess.TimeoutExpired:
        status=124
    stream.write(json.dumps([name,status])+'\n')
    stream.flush()
    print(name,status,flush=True)
