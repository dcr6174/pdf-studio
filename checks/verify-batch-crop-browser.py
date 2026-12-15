"""Validate old free/active scopes and locked mixed-size crops via decoded ZIPs."""
import io, os, sys, zipfile
from PIL import Image
from playwright.sync_api import sync_playwright, expect

origin=sys.argv[1].rstrip('/')
proxy=os.environ.get('HTTPS_PROXY') if origin.startswith('https://') else None

def fixture(name,dims):
    out=io.BytesIO()
    im=Image.new('RGB',dims,(46,120,229))
    if name=='Tall':
        im.paste((246,77,91),(0,0,dims[0],100))
        im.paste((78,205,145),(0,300,dims[0],dims[1]))
    im.save(out,format='PNG')
    return dict(name=name+'.png',mimeType='image/png',buffer=out.getvalue())

files=[fixture('Wide',(400,200)),fixture('Tall',(200,400))]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ['CHROMIUM_PATH'],args=['--no-sandbox','--disable-dev-shm-usage'],proxy={'server':proxy} if proxy else None)
    for width in (360,1366):
        ctx=browser.new_context(viewport={'width':width,'height':900},is_mobile=width==360,has_touch=width==360,service_workers='block',ignore_https_errors=bool(proxy),accept_downloads=True)
        def guard(route):
            q=route.request
            if q.method in ('GET','HEAD') and not q.post_data_buffer and q.url.startswith(origin+'/'):
                route.continue_()
            else:
                route.abort()
        ctx.route('**/*',guard)

        def setup():
            page=ctx.new_page()
            assert page.goto(origin+'/lab/image-crop',timeout=45000).ok
            page.wait_for_selector('html[data-ready]')
            page.locator('input[type=file][multiple]').set_input_files(files)
            if width==360:
                page.get_by_role('group',name='Image actions').get_by_role('button',name='Settings',exact=True).click()
            aspect=page.get_by_role('combobox',name='Aspect ratio').filter(visible=True)
            expect(aspect).to_be_visible(timeout=20000)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            return page,aspect

        def crop(page):
            page.get_by_role('button',name='Create crop',exact=True).filter(visible=True).first.click()
            zip_button=page.get_by_role('button',name='Download all (2) · ZIP',exact=True).filter(visible=True).first
            expect(zip_button).to_be_visible(timeout=30000)
            with page.expect_download() as out: zip_button.click()
            with zipfile.ZipFile(out.value.path()) as archive:
                entries=[n for n in archive.namelist() if n.lower().endswith('.png')]
                assert len(entries)==2,entries
                return [Image.open(io.BytesIO(archive.read(n))).convert('RGB') for n in entries]

        page,aspect=setup()
        aspect.select_option('1')
        first,second=crop(page)
        assert first.size==(200,200) and second.size==(100,100),(first.size,second.size)
        assert set(second.getdata())=={(46,120,229)},'center crop should not stretch or preserve colored edges'
        page.close()

        page,aspect=setup()
        aspect.select_option('1.7777777777777777')
        first,second=crop(page)
        assert all(im.width*9==im.height*16 for im in (first,second)),(first.size,second.size)
        assert set(second.getdata())=={(46,120,229)}
        page.close()

        page,aspect=setup()
        aspect.select_option('0.8')
        first,second=crop(page)
        assert first.size==(160,200) and second.size==(80,100),(first.size,second.size)
        assert set(second.getdata())=={(46,120,229)}
        page.close()

        page,aspect=setup()
        aspect.select_option('1')
        aspect.select_option('0')
        if width==360:
            page.get_by_role('button',name='Close settings',exact=True).click()
        page.get_by_role('button',name='Undo last change',exact=True).click()
        if width==360:
            page.get_by_role('group',name='Image actions').get_by_role('button',name='Settings',exact=True).click()
        expect(aspect).to_have_value('1')
        aspect.select_option('0')
        first,second=crop(page)
        assert first.size==(200,200) and second.size==(100,400),(first.size,second.size)
        assert len(set(second.getdata()))==3,'free mode keeps original relative placement'
        page.close()

        page,aspect=setup()
        aspect.select_option('1')
        page.get_by_role('combobox',name='Apply settings to').filter(visible=True).select_option('active')
        page.get_by_role('button',name='Create crop',exact=True).filter(visible=True).first.click()
        one=page.get_by_role('link',name='Download PNG',exact=True).filter(visible=True).first
        expect(one).to_be_visible(timeout=30000)
        with page.expect_download() as out: one.click()
        with Image.open(out.value.path()) as result: assert result.size==(200,200),result.size
        ctx.close()
        print(f'PASS {width}: locked mixed-size crop, centered pixels, free mode, Undo, active-only.',flush=True)
    browser.close()
