"""Render publication previews from the integrated /devices/ inspector itself.
Start Astro locally first. Requires Playwright Python, Chromium and Pillow; no
external service, fonts, photos, or approximate mesh renderer is used.
BTS_BASE_URL=http://127.0.0.1:4321 BTS_CHROMIUM=/path/to/chrome python scripts/registry-plate/render-posters.py
Optional BTS_FORCE_POSTERS=1 replaces existing previews. Positional args restrict by device ID.
"""
import asyncio, io, json, os, re, pathlib, subprocess, sys
from PIL import Image
from playwright.async_api import async_playwright
ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=pathlib.Path(os.getenv('BTS_POSTER_OUTPUT',ROOT/'public/models/registry-plates'))
BASE=os.getenv('BTS_BASE_URL','http://127.0.0.1:4321').rstrip('/')
IDS=set(sys.argv[1:])
WIDTH,HEIGHT=800,468
# Real, reproducible camera crops keep very high-aspect-ratio probes legible
# in a 150 px directory card; measurements have never been enlarged geometrically.
REGIONS={'BTSD-ACAD-0057':(12,0),'BTSD-ACAD-0058':(7,0),'BTSD-ACAD-0067':(7,0),'BTSD-ACAD-0066':(7,0),'BTSD-ACAD-0015':(7,0),'BTSD-ACAD-0056':(10,.16),'BTSD-ACAD-0112':(8,.09),'BTSD-FDA-0012':(5,0),'BTSD-FDA-0019':(5,0),'BTSD-FDA-0020':(5,0),'BTSD-ACAD-0068':(5,0)}
async def run():
 data=subprocess.check_output(['node','--input-type=module','-e',"""import {readFileSync,readdirSync} from 'node:fs';import {hasPlate,getPlateRecord} from './src/lib/registry-plate/records.js';
 const p='src/content/designs/';const out=[];for(const name of readdirSync(p).filter(s=>s.endsWith('.md'))){const raw=readFileSync(p+name,'utf8').split('---')[1]||'';
 const id=raw.match(/^device_id:\\s*["']?([^"'\\s]+)/m)?.[1];if(!id||!hasPlate(id)||/^draft:\\s*true/m.test(raw))continue;const r=getPlateRecord(id);if(!r.parts)continue;out.push({id,slug:name.slice(0,-3),name:r.name,kind:r.kind,parts:r.parts.map(p=>p[0]),source:r.sources[0]?.url});}console.log(JSON.stringify(out));"""],cwd=ROOT)
 all_rows=sorted(json.loads(data),key=lambda m:m['id']);rows=[x for x in all_rows if not IDS or x['id'] in IDS]
 OUT.mkdir(parents=True,exist_ok=True)
 failed=[]
 async with async_playwright() as p:
  browser=await p.chromium.launch(executable_path=os.getenv('BTS_CHROMIUM') or None,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
  async def worker(batch,worker_no):
   context=await browser.new_context(viewport={'width':1150,'height':850},device_scale_factor=1,reduced_motion='reduce')
   # QA is local-only. External trackers, if any exist elsewhere on a page, are unnecessary.
   async def local_only(route):
    if route.request.url.startswith((BASE,'data:','blob:')):await route.continue_()
    else:await route.abort()
   await context.route('**/*',local_only)
   for row in batch:
    path=OUT/(row['id']+'.webp')
    if path.exists() and not os.getenv('BTS_FORCE_POSTERS'):continue
    page=await context.new_page()
    try:
     await page.goto(BASE+'/devices/'+row['slug']+'/',wait_until='domcontentloaded',timeout=100000)
     plate=page.locator('#instrument-plate');await plate.locator('[data-load]').click(timeout=55000)
     await plate.locator('[data-controls]').wait_for(state='visible',timeout=60000)
     assert await plate.locator('canvas').count()>=1, row['slug']
     await plate.locator('[data-act=labels]').click()
     await page.add_style_tag(content=f"""html,body,#instrument-plate,#instrument-plate [data-stage],#instrument-plate canvas{{background:transparent!important}}#instrument-plate [data-stage]::before{{display:none!important}}#instrument-plate [data-stage]{{width:{WIDTH}px!important;height:{HEIGHT}px!important;margin:0!important;border:none!important}}#instrument-plate .reg-stage-id,#instrument-plate [data-scale]{{display:none!important}}""")
     stage=plate.locator('[data-stage]');await stage.scroll_into_view_if_needed();await page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
     main=Image.open(io.BytesIO(await stage.screenshot(omit_background=True))).convert('RGBA')
     # Inset photograph of the same geometry at its own camera scale, not a crop
     # fabricated from a stock icon. Skip for non-metric and single-part models.
     pref=['contacts','pixels','pads','pairs','single','electrodes','tips','walls','wires','shank']
     feature=next((x for x in pref if x in row['parts']),None)
     detail=None
     if row['id'] in REGIONS:
      # Whole-device inset; main camera narrows onto the real fabrication-scale
      # structure. In extreme high-aspect cases, a whole-model main view can be
      # less than one pixel thick even though the coordinates are correct.
      detail=main.copy();clicks,pan=REGIONS[row['id']];await plate.locator('[data-act=front]').click()
      if pan:
       await stage.scroll_into_view_if_needed();bb=await stage.bounding_box();cx=bb['x']+bb['width']*.5;cy=bb['y']+bb['height']*.5
       await page.mouse.move(cx,cy);await page.keyboard.down('Shift');await page.mouse.down();await page.mouse.move(cx,cy+pan*bb['height'],steps=5);await page.mouse.up();await page.keyboard.up('Shift')
      for _ in range(clicks):await plate.locator('[data-act=in]').evaluate('(b)=>b.click()')
      await page.evaluate('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');main=Image.open(io.BytesIO(await stage.screenshot(omit_background=True))).convert('RGBA')
     elif feature and row['kind'] not in ['arc','component-index'] and len(row['parts'])>1:
      await plate.locator('[data-part="'+feature+'"]').click(); await plate.locator('[data-act=focus]').click();await page.evaluate("new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))")
      detail=Image.open(io.BytesIO(await stage.screenshot(omit_background=True))).convert('RGBA')
     if detail is not None:
      # Captions and scales inside this inset are omitted intentionally: no shared
      # scale between views. A fine rule physically separates the two framings.
      sw,sh=178,112;d=detail.resize((sw,sh),Image.Resampling.LANCZOS);main.paste((164,141,107,210),(WIDTH-sw-15,HEIGHT-sh-15,WIDTH-10,HEIGHT-10));main.paste((0,0,0,0),(WIDTH-sw-14,HEIGHT-sh-14,WIDTH-11,HEIGHT-11));main.alpha_composite(d,(WIDTH-sw-12,HEIGHT-sh-12))
     dest=path.with_suffix('.rendering.webp'); main.save(dest,'WEBP',quality=88,method=5); dest.replace(path)
     print('OK',row['id'],row['slug'],flush=True)
    except Exception as e:
     try:msg=await page.locator('[data-status]').inner_text(timeout=2000)
     except:msg=''
     failed.append((row['id'],str(e)[:200],msg));print('FAIL',row['id'],str(e)[:120],msg[:120],flush=True)
    finally:await page.close()
   await context.close()
  concurrency=int(os.getenv('BTS_POSTER_WORKERS','2'))
  await asyncio.gather(*(worker(rows[i::concurrency],i) for i in range(concurrency)));await browser.close()
 manifest={'description':'Actual local 3D viewer. For very thin probes, the main view is a contact-neighborhood crop with the whole model in the inset. Other entries show the whole modeled structure and, where present, a magnified feature. No shared scale. No tissue or electrical field rendered. Photos, anatomy and dimensions are not inferred from these previews.', 'records':[dict(id=r['id'],name=r['name'],framing='Contact-neighborhood crop; whole structure inset' if r['id'] in REGIONS else 'Whole structure; optional feature inset',source=r['source'],file=r['id']+'.webp') for r in all_rows if (OUT/(r['id']+'.webp')).exists()]}
 (OUT/'index.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n')
 if failed:print(failed,file=sys.stderr);return 1
 return 0
if __name__=='__main__':sys.exit(asyncio.run(run()))
