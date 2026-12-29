const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-gpu']});
 const url=pathToFileURL(path.resolve('dist/Atlas-Microscope.html')).href;
 try{
 const p=await browser.newPage({viewport:{width:1080,height:760},hasTouch:true,acceptDownloads:true});
 const errors=[],requests=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',req=>{if(/^https?:/.test(req.url()))requests.push(req.url())});
 await p.context().setOffline(true);
 const state=()=>p.evaluate(()=>instrument.state());
 const ready=()=>p.waitForFunction(()=>window.instrument?.state().ready,null,{timeout:60000});
 const shot=async name=>{await ready();await p.waitForTimeout(260);await p.screenshot({path:'Review/'+name+'.png'})};
 const site=async i=>{await p.fill('#station',String(i));await p.press('#station','Enter');await ready();assert.equal((await state()).chosen,i)};
 const button=async(mode,value)=>{await p.click('[data-'+mode+'="'+value+'"]');await ready()};
 const read=()=>p.evaluate(()=>{
    const c=document.querySelector('figure:not([hidden]) canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let hash=1;for(let i=0;i<d.length;i+=4)hash=Math.imul(hash^d[i],16777619);
    return hash;
 });
 const dl=async id=>{const [d]=await Promise.all([p.waitForEvent('download'),p.click(id)]);
    const bytes=fs.readFileSync(await d.path());console.log(d.suggestedFilename(),bytes.length);return bytes};
 const start=Date.now();await p.goto(url);await ready();
 console.log('Desktop offline first final image (ms)',Date.now()-start);
 await shot('01-SEM');const firstHash=await read(),initial=await state();assert.equal(initial.workers,1);
 await button('mode','both');await button('view','contact');await shot('02-Compare');
 await site(959);
 const compare=await state();
 assert.equal(compare.workers,2);for(const k of ['w','h','cx','cy','tilt','roll','span'])assert.equal(compare.frames[0][k],compare.frames[1][k]);
 const bar=await p.evaluate(()=>[...document.querySelectorAll('figure:not([hidden])')].map(el=>{
   const span=instrument.state().stage.span;
   const [v,unit]=el.querySelector('.scale span').textContent.split(' '),um=Number(v)*({'nm':.001,'µm':1,'mm':1000}[unit]);
   return Math.abs(el.querySelector('.line').getBoundingClientRect().width-um/span*el.querySelector('canvas').getBoundingClientRect().width);
 }));
 assert(bar.every(v=>v<1));console.log('Compare CSS scale error (px)',bar);
 const png=await dl('#save');assert.equal(png.readUInt32BE(16),2*compare.frames[0].w+2);
 await p.click('#models');const glb=await dl('#shank'),detail=await dl('#single');
 for(const b of [glb,detail]){assert.equal(b.toString('ascii',0,4),'glTF');assert.equal(b.readUInt32LE(8),b.length)}
 const rec=JSON.parse((await dl('#record')).toString());assert.equal(rec.sites.length,960);await p.click('#dismiss');
 await button('mode','3d');assert.deepEqual((await state()).stage,compare.stage);
 const box=await p.locator('figure:visible canvas').boundingBox();await p.mouse.move(box.x+170,box.y+140);await p.mouse.down();await p.mouse.move(box.x+245,box.y+210,{steps:4});await p.mouse.up();
 await ready();const rot=await state();assert.notEqual(rot.stage.tilt,compare.stage.tilt);
 await shot('03-3D');await button('mode','sem');assert.deepEqual((await state()).stage,rot.stage);assert.equal((await state()).chosen,959);
 await p.locator('figure:visible canvas').press('ArrowRight');await p.keyboard.press('=');await ready();const moved=await state();assert(moved.stage.span<rot.stage.span&&moved.stage.cx!==rot.stage.cx);
 await p.locator('figure:visible canvas').press('Home');await ready();
 await p.selectOption('#specimen','TEST-01');await ready();assert.equal((await state()).chosen,0);assert.equal((await state()).field,'full');
 await shot('04-Fixture');const before=await read();await p.click('#detector');await ready();assert.notEqual(await read(),before);
 await p.selectOption('#specimen','BTSD-0004');await ready();
 assert.equal(await read(),firstHash);assert.deepEqual((await state()).stage,initial.stage);assert.equal((await state()).chosen,1);
 assert(!await p.evaluate(()=>instrument.register({id:'bad',format:'broken'})));
 assert(await p.locator('#error').isVisible());assert.equal(await read(),firstHash);
 await p.selectOption('#specimen','TEST-01');await ready();assert(!await p.locator('#error').isVisible());
 for(const width of [320,365,390,550,551,735,888,889,920,1080,1150,1280]){
    await p.setViewportSize({width,height:810});await p.waitForTimeout(40);
    const dims=await p.evaluate(()=>[document.documentElement.scrollWidth,document.querySelector('header').scrollWidth]);
    assert(dims.every(w=>w<=width+1),width+'px overflow '+dims);
 }
 await p.setViewportSize({width:390,height:844});await p.selectOption('#specimen','BTSD-0004');
 await button('mode','both');await button('view','array');await shot('05-Phone');
 const cd=await p.context().newCDPSession(p);
 const touch=async(type,points)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))});
 const prior=await state();
 await touch('touchStart',[[130,160],[235,160]]);await touch('touchMove',[[85,160],[285,160]]);await touch('touchEnd',[]);
 await ready();assert((await state()).stage.span<prior.stage.span);
 await p.click('#theme');await p.click('#sources');assert(await p.locator('#notes').isVisible());await p.click('#close');
 await button('mode','light');await button('view','tip');await shot('06-Light');
 const mem=[];
 for(let i=0;i<8;i++){
   await p.selectOption('#specimen',i%2?'BTSD-0004':'TEST-01');await ready();
   await cd.send('HeapProfiler.collectGarbage');await p.waitForTimeout(75);
   const m=await cd.send('Runtime.getHeapUsage');
   mem.push({iteration:i+1,heap:m.usedSize+ m.backingStorageSize,workers:p.workers().length});
   assert.equal((await state()).workers,1);
 }
 console.log('Post-GC main frame heap + backing storage (bytes)',mem);
 assert(mem.every(m=>m.workers===1));assert(mem[7].heap<mem[1].heap+3000000);
 await p.evaluate(()=>instrument.dispose());await p.waitForTimeout(100);assert.equal(p.workers().length,0);
 await p.addInitScript(()=>{delete window.Worker});await p.goto(url+'?id=missing');await ready();
 assert.equal((await state()).id,'BTSD-0004');assert.equal((await state()).workers,0);assert(await p.locator('#error').isVisible());
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
 console.log('PASS. Desktop, phone viewport, pinch, keyboard, selection, Compare, 3D orbit, detector reversal, pose, downloads, offline, cleanup and recovery.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
