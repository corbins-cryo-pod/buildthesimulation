"""Exercise the built atlas with Playwright. Set SITE_ORIGIN and optionally REGISTRY_BROWSER.
Add --webgl for a real renderer test (software WebGL works on a headless host).
"""
import json
import os
import sys
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright

BASE = os.getenv('SITE_ORIGIN', 'http://127.0.0.1:4321').rstrip('/') + '/simulations/finger-pathway-atlas/'
CHROME = os.getenv('REGISTRY_BROWSER')
issues = []

def new_page(browser, phone=False):
    size = dict(width=390, height=844) if phone else dict(width=1366, height=850)
    page = browser.new_page(viewport=size, has_touch=phone, is_mobile=phone, reduced_motion='reduce')
    page.set_default_timeout(60000)
    page.on("pageerror", lambda error: issues.append(str(error)))
    page.on("response", lambda r: issues.append((r.status,r.url)) if r.url.startswith(BASE.split('/simulations/')[0]) and r.status >= 400 else None)
    return page

def state(page):
    return {k:v[0] for k,v in parse_qs(urlparse(page.url).query).items()}

def paper(page):
    page.goto(BASE)
    page.wait_for_selector('#contacts button')
    assert state(page)['mode']=='section'
    assert not page.evaluate("performance.getEntriesByType('resource').some(e=>e.name.includes('/v4/cells/') || e.name.includes('scaffold.json'))")
    for identifier in ['merkel','meissner','pacinian','sa2','free']:
        label=page.locator('#sheet [data-receptor='+identifier+']')
        label.press('Enter')
        assert label.get_attribute('aria-pressed')=='true'
        assert page.locator('#contacts [aria-pressed=true]').get_attribute('data-type')==identifier
    page.locator('button[data-family=proprioception]').click()
    for identifier in ['golgi','nmj','spindle']:
        page.locator('#contacts [data-type='+identifier+']').click()
        assert page.locator('#sheet [aria-pressed=true]').get_attribute('data-receptor')==identifier
    page.locator('button[data-family=touch]').click()
    page.locator('#lab').click()
    before=page.inner_text('#latency')
    page.locator('#velocity').press('Home')
    assert '36.0 m/s' in page.inner_text('#latency') and page.inner_text('#latency')!=before
    page.locator('#hold').press('End')
    assert '600 ms' in page.inner_text('#hold-label')
    page.locator('#experiment button[data-open=wrist]').click()
    assert page.locator('#wrist select option').count()==60
    page.select_option('#wrist select','route-sensory-056')
    page.locator('.wrist-go').click()
    assert state(page)['route']=='route-sensory-056' and state(page)['view']=='nerve'
    assert not page.locator('dialog[open]').count()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.locator('#wrist-open').click()
    peer=page.locator('.wrist-peer')
    prior=peer.inner_text()
    peer.click()
    assert prior!=peer.inner_text()
    page.keyboard.press('Escape')
    page.locator('button[data-mode=map]').click()
    page.locator('#sheet [data-region=spinal]').nth(1).press('Enter')
    assert state(page)['stop']=='5'
    page.reload()
    page.wait_for_selector('#sheet [aria-current=step]')
    assert state(page)['stop']=='5' and 'crossing' in page.inner_text('#stop-title').lower()
    page.locator('#play').click()
    page.wait_for_function("!document.querySelector('#signal-point').hasAttribute('hidden')")
    page.locator('#play').click()
    assert not page.locator('#play.playing').count()
    page.locator('#next').click()
    assert state(page)['stop']=='6'
    page.locator('#figure-grow').click()
    assert page.locator('#drawing.zoomed').count()
    page.locator('#recenter').click()
    assert not page.locator('#drawing.zoomed').count()
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

def all_routes(page):
    count,stops=page.evaluate("""()=>{
      const find=s=>document.querySelector(s);
      const ids=new Set();
      let stops=0;
      for(const family of document.querySelectorAll('button[data-family]')){
        family.click();
        const select=find('#route-select');
        for(const option of select.options){
          select.value=option.value;
          select.dispatchEvent(new Event('change'));
          ids.add(select.value);
          const marks=Array.from(document.querySelectorAll('#sheet [data-region]'));
          if(marks.length!==document.querySelectorAll('#route-stops button').length)throw Error(select.value);
          marks.forEach((mark,i)=>{
            mark.dispatchEvent(new MouseEvent('click',{bubbles:true}));
            const q=new URLSearchParams(location.search);
            if(mark.getAttribute('aria-current')!=='step'||find('#route-stops [aria-current=step]').dataset.index!=i||
              q.get('route')!==select.value||q.get('stop')!=i+1||q.get('view')!==mark.dataset.region)
              throw Error(select.value+' stop '+(i+1));
            stops++;
          });
        }
      }
      return [ids.size,stops];
    }""")
    assert (count,stops)==(78,684)
    print(page.viewport_size, count, 'routes,',stops,'selectable stops')

def throttled_history(page):
    # Simulate a browser temporarily refusing a History write. The copied
    # route still reflects the on-screen selection, even before a retry.
    page.evaluate("""()=>{
        const replace = history.replaceState;
        history.replaceState = function(...args){
            history.replaceState = replace;
            throw new DOMException('Too many updates','SecurityError');
        };
        Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
            writeText:async text=>{window.copied=text}
        }});
    }""")
    page.locator('#previous').click()
    page.locator('#copy').click()
    copied=page.evaluate('window.copied')
    assert parse_qs(urlparse(copied).query)['stop']==['5']
    assert state(page)['stop']=='6'
    page.locator('#next').click()


def references(page):
    page.goto(BASE+'references/#plate-7')
    page.wait_for_selector('#plate-dialog[open]')
    assert 'Pacinian' in page.inner_text('#plate-dialog-title')
    page.keyboard.press('ArrowRight')
    page.wait_for_url('**/#plate-8')
    page.keyboard.press('Escape')
    page.wait_for_selector('#plate-dialog',state='hidden')
    page.fill('#reference-query','Pacinian')
    assert 0 < page.locator('#reference-grid article:visible').count() < 50
    page.locator('#reference-filters button[type=reset]').click()
    page.wait_for_function("document.querySelectorAll('#reference-grid article:not([hidden])').length===50")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')

def inspect(page):
    page.goto(BASE+'viewer/?view=tip')
    page.wait_for_function('window.fingerAtlasV4?.diagnostics.scaffoldLoaded')
    page.locator('#focus-detail').click()
    page.wait_for_function('window.fingerAtlasV4?.diagnostics.visibleDetails>0 && document.querySelector("#load-state").hidden')
    assert state(page)['detail']=='terminal'
    page.locator('button[data-open=display]').click()
    page.check('#isolate')
    page.keyboard.press('Escape')
    page.select_option('#regions','cortex')
    page.wait_for_selector('#cortical-sections')
    page.locator('button[data-cortex-preset=layers]').click()
    page.locator('#cortex-back').click()
    assert state(page)['view']=='overview'
    page.locator('button[data-mode=map]').click()
    assert page.locator('#sheet svg').first.is_visible()
    print('WebGL scene, ending detail, route isolation, paired cortex, full body and return passed')

with sync_playwright() as driver:
    args=['--no-sandbox','--disable-dev-shm-usage']
    browser=driver.chromium.launch(executable_path=CHROME,args=args+['--disable-gpu','--disable-webgl'])
    for phone in [False,True]:
        page=new_page(browser,phone)
        paper(page)
        throttled_history(page)
        all_routes(page)
        if not phone:
            page.locator('#cells-open').click()
            with page.expect_download() as download:
                page.locator('#export-map').click()
            data=json.loads(download.value.path().read_text())
            assert len(data['cells'])==306 and len(data['routes'])==78
            page.keyboard.press('Escape')
            page.locator('button[data-mode=model]').click()
            page.locator('#fallback-map').click()
            assert state(page)['mode']=='map'
        references(page)
        page.close()
    browser.close()
    if '--webgl' in sys.argv:
        browser=driver.chromium.launch(executable_path=CHROME,args=args+[
            '--disable-gpu-rasterization','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        inspect(new_page(browser))
        browser.close()
    assert not issues, issues
    print('Finger atlas browser checks passed.')
