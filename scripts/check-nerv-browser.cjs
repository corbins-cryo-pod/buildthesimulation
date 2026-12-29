// Optional browser test. Supply NERV_URL or a locally built offline file.
// Requires Playwright and Chromium. CHROMIUM_PATH selects an installed browser.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const url=process.env.NERV_URL||pathToFileURL(process.argv[2]||'Nerve-Laboratory.html').href
const captures=process.env.NERV_SCREENSHOTS
const stat=x=>{
  const v=x.slice().sort((a,b)=>a-b),at=p=>v[Math.floor(p*(v.length-1))]
  return {n:v.length,median:at(.5),p95:at(.95),max:at(1)}
}
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,
   args:process.env.NERV_CPU?['--disable-gpu','--disable-webgl','--disable-dev-shm-usage']:[]})
 try{
   const p=await browser.newPage({viewport:{width:1440,height:1024},acceptDownloads:true})
   p.setDefaultTimeout(120000)
   const errors=[]
   p.on('pageerror',e=>errors.push(e.message))
   const start=Date.now()
   await p.goto(url)
   const ready=()=>p.waitForFunction(()=>{window.nl=document.querySelector('#nerv')?.laboratory;return !!window.nl?.app.pair&&!nl.app.loading})
   await ready()
   const screenshot=async name=>{
     if(captures){fs.mkdirSync(captures,{recursive:true});await p.screenshot({path:captures+'/'+name+'.jpg',type:'jpeg',quality:93})}
   }
   const go=view=>p.locator('#tabs [data-go='+view+']').click()
   const t0=Date.now(),opened=await p.evaluate(()=>({parent:nl.app.id,profiles:nl.app.s.n,playing:nl.app.playing,t:nl.app.t,userAgent:navigator.userAgent}))
   assert.equal(opened.profiles,42811)
   assert.equal(opened.parent,8035)
   assert(opened.playing)
   await p.evaluate(()=>nl.app.perf.frames.length=0)
   await p.waitForTimeout(6500)
   const perf=await p.evaluate(()=>{
     const {app:a,main:v}=nl
     const events=a.tr.times.length+a.pair.tr.times.length
     const frames=a.perf.frames.slice(),selections=[]
     nl.seek(2650)
     for(let j=0;j<40;j++){
       const i=(j*757)%a.s.n,vp=v.pose.xy(a.s.x[i],a.s.y[i])
       let now=performance.now()
       const result=v.hit(...vp)
       if(!result)throw Error('Empty tissue pick at '+i)
       selections.push(performance.now()-now)
     }
     return {first:a.perf.first,paired:a.perf.paired,frames,selections,events}
   })
   const {first,paired,frames,selections,events}=perf
   console.log(JSON.stringify({userAgent:opened.userAgent,firstDraw_ms:first,bothReady_ms:paired,
     launchToReady_ms:t0-start,intervals_ms:stat(frames),pick_ms:stat(selections),events,biologicalEventsPerSecond:events/6},null,2))
   await screenshot('01-section')
   await p.locator('#find').click()
   await p.waitForTimeout(550);await screenshot('02-fascicle')
   await p.locator('#home').click()
   await go('pop')
   await p.locator('#class').selectOption('0');await p.locator('#finger').selectOption('2')
   await p.locator('#startT').fill('2500');await p.locator('#endT').fill('2900')
   await p.locator('#cutFilter').click()
   await p.locator('#rank').click();await p.locator('#showRanks').waitFor()
   await screenshot('03-population')
   for(let [key,total] of [['csv',1199],['events',7389],['save',1199]]){
     const [f]=await Promise.all([p.waitForEvent('download'),p.locator('#'+key).click()])
     const src=fs.readFileSync(await f.path(),'utf8')
     assert.equal(key==='save'?JSON.parse(src).selected.length:src.trim().split('\n').length-1,total)
   }
   await p.locator('#copy').click()
   await p.reload()
   await ready()
   assert.deepEqual(await p.evaluate(()=>[nl.app.sel.active,nl.app.sel.events,nl.app.sel.profiles]),[1008,7389,1199])
   await go('lab')
   await p.locator('#clearMask').click()
   await p.locator('#style').selectOption('tissue')
   await p.locator('#station').selectOption('wrist');await ready()
   await p.waitForTimeout(650);await screenshot('04-wrist')
   assert.equal(await p.evaluate(()=>nl.app.s.n),99083)
   await p.locator('#station').selectOption('drgC7');await ready()
   await p.waitForTimeout(500);await screenshot('05-ganglion')
   await p.locator('#inspect').click();await p.waitForTimeout(3300)
   await screenshot('06-microscope')
   await go('route');await p.waitForSelector('.at-label')
   await p.waitForTimeout(900);await screenshot('07-route')
   await p.locator('[data-camera=roots]').click();await p.waitForTimeout(450);await screenshot('08-roots')
   await go('refs')
   for(let key of ['plates','trials','edges','serial']){
     await p.locator('[data-nr='+key+']').first().click();await p.waitForTimeout(500);await screenshot(key)
   }
   await go('lab'); await p.locator('#digit').selectOption('5');await ready()
   assert.equal(await p.evaluate(()=>nl.app.key),'ulnar')
   await p.setViewportSize({width:390,height:844})
   await p.waitForTimeout(600)
   assert(await p.evaluate(()=>document.documentElement.scrollWidth<=390))
   await screenshot('09-mobile')
   // The diagram and the complete directory share the primary section selector.
   const clickCut=async (selector,key)=>{
     await p.locator(selector).click()
     await p.waitForFunction(k=>!nl.app.loading&&nl.app.s.key===k&&nl.app.pair,key)
     assert.equal(await p.locator('#station').inputValue(),key)
   }
   await p.locator('#allCuts').click()
   const keys=selector=>p.locator(selector).evaluateAll(list=>list.map(b=>b.dataset.cut||b.value).sort())
   const inMap=await keys('#cutDialog [data-cut]')
   assert.equal(inMap.length,58)
   assert.deepEqual(inMap,await keys('#station option'))
   await clickCut('#cutDialog [data-cut=tips3]','tips3')
   assert.equal(await p.locator('#cutDialog').isVisible(),false)
   assert.equal(await p.locator('#digit').inputValue(),'5')
   await clickCut('.leader[data-site=digital3]','digital3')
   await clickCut('.landmark[data-site=tips1]','tips1')
   await clickCut('.leader[data-site=thenar]','thenar')
   await clickCut('.leader[data-site=radial]','radial')
   assert.equal(await p.locator('#backFace').getAttribute('aria-pressed'),'true')
   await clickCut('.leader[data-site=branchRadial2]','branchRadial2')
   await p.locator('#palmFace').click()
   await clickCut('.leader[data-site=median]','median')
   await clickCut('#wristCut','wrist')
   assert.equal(await p.evaluate(()=>nl.app.s.n),99083)
   await p.setViewportSize({width:1440,height:1024})
   await p.locator('#allCuts').click()
   await clickCut('#cutDialog [data-cut=drgC7]','drgC7')
   await p.locator('#seePath').click()
   await p.locator('[data-camera=roots][aria-pressed=true]').waitFor()
   await go('lab')
   await p.locator('#allCuts').click()
   await p.keyboard.press('Escape')
   await p.locator('#mapDock #hand').waitFor()
   assert.deepEqual(errors,[])
   console.log('Nerve browser check passed.')
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})

