// Optional Chromium integration check. Install Playwright and its Chromium
// browser separately. This test does not access any external network service.
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
const {resolve,extname,sep}=require('node:path')
const {pathToFileURL}=require('node:url')

async function fixture(page){
  const base=resolve(__dirname,'../../public/nerv')
  await page.route('http://127.0.0.1/nerv/**',r=>{
    const path=resolve(base,new URL(r.request().url()).pathname.slice(6))
    assert(path.startsWith(base+sep))
    const contentType={'.mjs':'application/javascript','.css':'text/css','.jpg':'image/jpeg'}[extname(path)]
    assert(contentType)
    return r.fulfill({status:200,contentType,body:readFileSync(path)})
  })
  await page.route('http://127.0.0.1/test.html',r=>r.fulfill({status:200,contentType:'text/html',body:`
    <!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <style>body{margin:0}</style><div id="test"></div>
    <script type="module">
    import {buildPopulation} from './nerv/population.mjs'
    import {mountRefs,plates} from './nerv/refs.mjs'
    const shadow=document.querySelector('#test').attachShadow({mode:'open'})
    shadow.innerHTML='<link rel="stylesheet" href="/nerv/lab.css"><link rel="stylesheet" href="/nerv/refs.css"><section id="refs"></section>'
    window.plates=plates
    window.api=mountRefs(shadow.querySelector('#refs'),{
      population:buildPopulation({seed:42}),
      onFiber:id=>window.selectedFiber=id,
      onCompare:p=>window.selectedPlate=p.id
    })
    </script>`}))
  await page.goto('http://127.0.0.1/test.html')
}

async function main(){
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true})
  const offline=process.argv[2]
  const page=await browser.newPage({viewport:{width:1280,height:774}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const button=k=>page.locator('[data-nr="'+k+'"]')
  const choose=(k,v)=>page.locator('.nr-root [name="'+k+'"]').selectOption({value:v})
  const lens=page.locator('.nr-lens img')
  const search=page.locator('.nr-find input')
  try{
    if(offline){
      await page.goto(pathToFileURL(resolve(offline)).href)
      await page.waitForFunction(()=>Boolean(window.lab?.app?.d),undefined,{timeout:120000})
      await page.locator('#tabs [data-go="refs"]').click()
    }else await fixture(page)
    await lens.waitFor()
    assert.equal(await page.locator('.nr-list button').count(),44)
    await button('plus').click()
    await button('native').click()
    await button('fit').click()
    await search.fill('radial H&E')
    if(!offline){
      await button('compare').click()
      assert.equal(await page.evaluate(()=>window.selectedPlate),'radial-section')
    }
    await search.fill('absent phrase')
    await button('reset').click()
    await search.fill('Sukumar')
    assert.equal(await page.locator('.nr-list button').count(),2)
    await search.clear()
    for(const item of await page.locator('.nr-list button').all()){
      await item.click()
      assert(await lens.evaluate(async img=>{
        await img.decode()
        return img.naturalWidth===img.width&&img.naturalHeight===img.height
      }))
    }
    await button('record').click()
    await choose('scan','60')
    await choose('row','11')
    await button('forward').click()
    assert.match(await page.locator('.nr-clock').textContent(),/1\/15 digitized spikes/)
    if(!offline){
      await button('fiber').click()
      assert(Number.isInteger(await page.evaluate(()=>window.selectedFiber)))
    }
    await choose('kind','1')
    await choose('metric','peak')
    assert.equal(await page.locator('.nr-group-table tbody tr').count(),8)
    await button('trials').click()
    await button('forward').click()
    assert.equal(await page.locator('.nr-time').inputValue(),'341')
    await button('play').click()
    await page.waitForFunction(()=>Number(document.querySelector('#test,#nerv').shadowRoot.querySelector('.nr-time').value)>350)
    if(await button('play').textContent()==='Pause')await button('play').click()
    await choose('surface','rainoff')
    await choose('direction','U')
    assert.equal(await page.locator('.nr-root select[name=repeat]').inputValue(),'2')
    await choose('unit','U110-06')
    await button('figurepreset').click()
    assert.equal(await page.locator('.nr-root [name=direction]').inputValue(),'R')
    assert.equal(await page.locator('.nr-root [name=repeat]').inputValue(),'1')
    await page.locator('[data-dist=bars] button').first().click()
    await button('nextevent').click()
    await choose('distribution','rate')
    await page.locator('[data-dist=bars] button').first().click()
    const [file]=await Promise.all([page.waitForEvent('download'),button('csv').click()])
    assert.equal(file.suggestedFilename(),'U110-06-trial-11.csv')
    const csv=readFileSync(await file.path(),'utf8').trimEnd().split('\r\n')
    assert.equal(csv.length,6901)
    assert.equal(csv.filter(line=>line.includes('"U110-06-11-')).length,138)
    await button('slip').click()
    assert.equal(await page.locator('.nr-plate h2').textContent(),'Two tactile units under shear')
    await button('serial').click()
    await choose('component','0-4')
    await choose('block','1')
    await choose('pair','7')
    await page.locator('[data-bin="4"]').click()
    await choose('align','0')
    await page.setViewportSize({width:390,height:844})
    await button('forearm').click()
    await button('record').click()
    await button('next').click()
    assert.equal(await page.locator('.nr-root [name=pair]').inputValue(),'8')
    for(const key of ['edges','trials','serial','plates']){
      await button(key).click()
      assert(await page.locator('.nr-root').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    }
    if(!offline)await page.evaluate(()=>window.api.destroy())
    assert.deepEqual(errors,[])
    console.log('Verified all figures, zoom, search, mobile views, serial masks, edge scans, slip replay and CSV.')
  }catch(e){
    if(errors.length)console.error(errors)
    if(offline)console.error('Status',await page.locator('#busy').textContent({timeout:1000}).catch(()=>'unavailable'))
    throw e
  }finally{
    await browser.close()
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
