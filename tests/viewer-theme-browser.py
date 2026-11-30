"""Use SITE_ORIGIN and REGISTRY_BROWSER to exercise published pages in Chromium."""
from collections import Counter
from io import BytesIO
import os
from PIL import Image
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SITE_ORIGIN','http://127.0.0.1:4326').rstrip('/')
CHROME = os.environ.get('REGISTRY_BROWSER')
MATTE = {'light': (232,223,206), 'dark': (48,47,45)}
SCENES = [
 ('device registry', '/devices/73-bisc-wireless-subdural-cmos-array/#instrument-plate', '#instrument-plate canvas[data-bts-3d]', '#instrument-plate [data-load]'),
 ('equipment simulator', '/simulations/equipment/02-03/simulator/', 'canvas[data-bts-3d]', None),
 ('revised equipment bundle', '/equipment-revised/07-14/', 'canvas[data-bts-3d]', None),
 ('phase-4 equipment bundle', '/equipment-phase4/03-08/', 'canvas[data-bts-3d]', None),
 ('Foundry walkthrough', '/simulations/neuropixels-foundry/', 'canvas.cr-world-canvas[data-bts-3d]', None),
 ('Finger Atlas V3', '/simulations/finger-pathway-atlas/v3-viewer/', '#viewport[data-bts-3d]', None),
 ('Finger Atlas V4', '/simulations/finger-pathway-atlas/viewer/', '#viewport[data-bts-3d]', None),
 ('standalone Neuropixels', '/models/neuropixels-engineering/neuropixels-3d-viewer.html', '#gl[data-bts-3d]', None),
]

def count_matte(image, target):
    return sum(n for pixel,n in Counter(image.getdata()).items()
               if max(abs(a-b) for a,b in zip(pixel,target))<=3)

def check(s, page, mode):
    canvas = page.locator(s).first
    canvas.wait_for(state='visible', timeout=14000)
    page.wait_for_function('m=>document.documentElement.dataset.theme===m',arg=mode)
    def pixels():
        return Image.open(BytesIO(canvas.screenshot(timeout=12000))).convert('RGB')
    most = 0
    for _ in range(3):
        page.wait_for_timeout(220)
        image = pixels()
        matched = count_matte(image,MATTE[mode])
        most = max(most,matched)
        if matched > image.width*image.height*.011:
            return
    raise AssertionError((mode, page.url, most, image.size, Counter(image.getdata()).most_common(4)))

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True, executable_path=CHROME, args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    context=browser.new_context(viewport={'width':1350,'height':950},color_scheme='light')
    page=context.new_page()
    for label,route,sel,opener in SCENES:
        if os.environ.get('VIEWER_FILTER') and os.environ['VIEWER_FILTER'].lower() not in label.lower(): continue
        page.goto(BASE+route,wait_until='domcontentloaded',timeout=45000)
        if page.locator('html').get_attribute('data-theme') != 'light':
            page.locator('[data-theme-toggle]').first.click()
        if opener: page.locator(opener).click()
        if label=='Finger Atlas V3':
            page.wait_for_function('window.atlas?.ready',timeout=90000)
        if label=='Finger Atlas V4':
            page.wait_for_function('window.fingerAtlasV4?.diagnostics.scaffoldLoaded',timeout=90000)
        if label.startswith('Foundry'):
            page.get_by_role('button',name='Play workflow',exact=True).first.click()
            button=page.locator('[data-cr-view="inspect"]').first
            button.wait_for(state='visible',timeout=14000)
            if button.is_enabled(): button.click()
            pause=page.get_by_role('button',name='Pause workflow',exact=True).first
            if pause.is_visible(): pause.click()
        check(sel,page,'light')
        toggle=page.locator('[data-theme-toggle]').first
        toggle.click()
        check(sel,page,'dark')
        if label=='standalone Neuropixels':
            assert page.locator('body').evaluate('(b)=>b.classList.contains("dark")')
        toggle.click()
        check(sel,page,'light')
        print(label+': continuous canvas changed ivory → graphite → ivory',flush=True)
        if label=='Finger Atlas V4':
            page.evaluate("window.fingerAtlasV4.goRegion('cortex', {animate:false})")
            page.locator('#cortical-sections').wait_for(state='visible')
            for mode in ('dark','light'):
                toggle.click()
                check(sel,page,mode)
                panes=page.locator('#cortical-sections .cortical-pane')
                assert panes.count()==2
                for pane in panes.all():
                    image=Image.open(BytesIO(pane.screenshot(timeout=12000))).convert('RGB')
                    assert count_matte(image,MATTE[mode]) > image.width*image.height*.011, (mode, Counter(image.getdata()).most_common(4))
            print('Finger Atlas V4: both cortical panes redraw in both themes',flush=True)
    if os.environ.get('VIEWER_FILTER'):
        browser.close()
        raise SystemExit(0)
    mobile=browser.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,color_scheme='dark')
    mp=mobile.new_page()
    mp.goto(BASE+'/devices/04-neuropixels-probe/#instrument-plate',wait_until='domcontentloaded')
    mp.locator('#instrument-plate [data-load]').click()
    check('#instrument-plate canvas[data-bts-3d]',mp,'dark')
    mp.locator('[data-theme-toggle]').first.click()
    check('#instrument-plate canvas[data-bts-3d]',mp,'light')
    print('mobile registry explicit toggle and system default pass',flush=True)
    browser.close()
