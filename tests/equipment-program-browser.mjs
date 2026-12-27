/** Opt-in built-site graphics gate. The normal numerical test pool must not
 * start competing browsers. Run after a production build in dedicated CI. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,mkdirSync,writeFileSync,readFileSync,rmSync,statSync,createReadStream} from 'node:fs';
import {spawn} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join,resolve,extname,sep} from 'node:path';
import {createServer as createTCPServer} from 'node:net';
import {createServer as createHTTPServer} from 'node:http';

const required=process.env.EQUIPMENT_REQUIRE_BROWSER==='1';
const chrome=[process.env.CHROME_BIN,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium'].filter(Boolean).find(existsSync);
const dist=resolve('dist'),entry='/simulations/equipment/prototypes/';
const available=chrome&&existsSync(join(dist,entry,'index.html'));
if(required&&!available)throw Error('Required equipment browser verification needs Chrome and a production build');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function port(){const s=createTCPServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await new Promise(r=>s.close(r));return p;}
async function wait(fn,limit=45000){const start=Date.now();let last;while(Date.now()-start<limit){try{const value=await fn();if(value)return value;}catch(e){last=e;}await sleep(120);}throw Error('Timed out'+(last?': '+last.message:''));}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.json':'application/json','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.glb':'model/gltf-binary','.gz':'application/octet-stream'};
function staticSite(){
  const server=createHTTPServer((req,res)=>{
    try{
      const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
      let path=resolve(dist,'.'+pathname);
      if(path!==dist&&!path.startsWith(dist+sep)){res.writeHead(403).end();return;}
      if(statSync(path).isDirectory())path=join(path,'index.html');
      const stat=statSync(path);if(!stat.isFile()){res.writeHead(404).end();return;}
      // A .glb.gz is a raw compressed asset; the archive loader owns decompression.
      res.writeHead(200,{'Content-Type':mime[extname(path)]??'application/octet-stream','Content-Length':stat.size,'Cache-Control':'no-store'});
      if(req.method==='HEAD')res.end();else createReadStream(path).pipe(res);
    }catch{res.writeHead(404).end();}
  });
  return new Promise(r=>server.listen(0,'127.0.0.1',()=>r(server)));
}
test('built directory retains all stations and original prototypes, actual GLBs, filters, keyboard, mobile and lifecycle',
 {skip:required?false:'Dedicated graphics gate; run with EQUIPMENT_REQUIRE_BROWSER=1 after production build',timeout:300000},async()=>{
  const ledger=JSON.parse(readFileSync('src/data/equipment-program/ledger.json','utf8'));
  const expected=ledger.phases.flatMap(p=>p.stations).length, original=ledger.phases.slice(0,4).flatMap(p=>p.stations).length;
  const server=await staticSite(),http=server.address().port,debug=await port(),profile=mkdtempSync(join(tmpdir(),'bts-equip-dir-'));
  const artifactDir=process.env.EQUIPMENT_QA_DIR||profile;mkdirSync(artifactDir,{recursive:true});
  const browser=spawn(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
    '--disable-background-networking','--remote-debugging-port='+debug,'--user-data-dir='+profile,'about:blank'],{stdio:'ignore'});
  let socket,diagnosticSnapshot,screenshot;const errors=[],network=[],consoleMessages=[];
  try{
    const target=await wait(async()=>{const t=await(await fetch('http://127.0.0.1:'+debug+'/json')).json();return t.find(x=>x.type==='page');});
    socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((yes,no)=>{socket.addEventListener('open',yes,{once:true});socket.addEventListener('error',no,{once:true});});
    let id=0;const pending=new Map();socket.addEventListener('message',({data})=>{
      const m=JSON.parse(data);
      if(m.id){const p=pending.get(m.id);if(p){pending.delete(m.id);m.error?p.reject(Error(JSON.stringify(m.error))):p.resolve(m.result);}}
      else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text+' '+(m.params.exceptionDetails.exception?.description??''));
      else if(m.method==='Runtime.consoleAPICalled'&&['warning','error'].includes(m.params.type))consoleMessages.push({type:m.params.type,args:m.params.args.map(a=>a.value??a.description??a.type)});
      else if(m.method==='Network.responseReceived')network.push({url:m.params.response.url,status:m.params.response.status});
    });
    const command=(method,params={})=>new Promise((resolve,reject)=>{const i=++id;pending.set(i,{resolve,reject});socket.send(JSON.stringify({id:i,method,params}));});
    const evaluate=async expression=>{const r=await command('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text+': '+(r.exceptionDetails.exception?.description??''));return r.result.value;};
    const open=async suffix=>{
      await command('Page.navigate',{url:'http://127.0.0.1:'+http+entry+suffix});
      await wait(()=>evaluate('document.querySelector("#program-filter")&&!document.querySelector("#program-filter").hidden'));
    };
    const count=()=>evaluate('document.querySelectorAll("[data-station]:not([hidden])").length');
    const expectedCount=async n=>{await wait(async()=>await count()===n);assert.equal(await count(),n);};
    const filter=async(name,value)=>evaluate('(()=>{const e=document.querySelector('+JSON.stringify('[name="'+name+'"]')+');e.value='+JSON.stringify(value)+';e.dispatchEvent(new Event("input",{bubbles:true}));e.dispatchEvent(new Event("change",{bubbles:true}));return true})()');
    const clear=async()=>{await evaluate('document.querySelector("#program-filter").reset();true');await expectedCount(expected);};
    // CDP printable/control characters require an explicit text-bearing keyDown.
    // A textless Enter can reach onkeydown without invoking native button activation.
    const key=async(key,code,virtualKey,text='')=>{
      const common={key,code,windowsVirtualKeyCode:virtualKey,nativeVirtualKeyCode:virtualKey};
      await command('Input.dispatchKeyEvent',{...common,type:text?'keyDown':'rawKeyDown',...(text?{text,unmodifiedText:text}:{})});
      await command('Input.dispatchKeyEvent',{...common,type:'keyUp'});
    };
    const shot=async name=>{const result=await command('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});assert.ok(result.data.length>10000);writeFileSync(join(artifactDir,name),Buffer.from(result.data,'base64'));};
    screenshot=shot;
    diagnosticSnapshot=()=>evaluate('(()=>({url:location.href,active:{id:document.activeElement?.id,name:document.activeElement?.name,station:document.activeElement?.dataset?.previewId},hidden:document.querySelector("#program-preview")?.hidden,plates:document.querySelector("#preview-plates")?.textContent,caption:document.querySelector("#preview-caption")?.textContent,deletions:window.__equipmentDeletes,keyboardEvents:window.__equipmentKeyboardEvents,scroll:{x:scrollX,y:scrollY,width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth}}))()');
    const geometryReady=()=>evaluate('(()=>{const s=document.querySelector("#preview-plates span")?.textContent||"";return /\\d/.test(s)&&s.includes("×")&&!/unavailable|loading/i.test(s)})()');
    const clickPreview=async id=>{await evaluate('document.querySelector('+JSON.stringify('#prototype-'+id+' .preview-button')+').click();true');await wait(geometryReady,90000);};
    const pixelPoint=async(x,y)=>{await command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});await command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});};
    await command('Runtime.enable');await command('Page.enable');await command('Network.enable');
    await command('Emulation.setDeviceMetricsOverride',{width:1366,height:900,deviceScaleFactor:1,mobile:false});
    await open('');await expectedCount(expected);
    assert.equal(await evaluate('document.querySelectorAll("[data-station]").length'),expected);
    assert.equal(await evaluate('document.querySelectorAll("#program-preview canvas").length'),1);
    await shot('equipment-directory-desktop.png');
    await filter('scope','prototype');await expectedCount(original);
    assert.equal(await evaluate('document.querySelectorAll("[data-station]:not([hidden]) a[aria-label*=prototype]").length'),original);
    await clear();
    await evaluate('document.querySelector("[name=q]").focus();true');await command('Input.insertText',{text:'08-02'});
    await expectedCount(1);
    assert.equal(await evaluate('document.querySelector("[data-station]:not([hidden])").dataset.station'),'08-02');
    assert.ok((await evaluate('location.search')).includes('q=08-02'));
    await key('Tab','Tab',9);
    assert.equal(await evaluate('document.activeElement.name'),'manufacturer');
    await clear();
    const zeiss=await evaluate('JSON.parse(document.querySelector("#program-data").textContent).filter(r=>r.model.toLowerCase().includes("zeiss")).length');
    assert.ok(zeiss>0);await filter('manufacturer','ZEISS');await expectedCount(zeiss);await clear();
    const foundry=await evaluate('JSON.parse(document.querySelector("#program-data").textContent).filter(r=>r.routes.some(x=>x.group==="Foundry")).length');
    assert.ok(foundry>0&&foundry<expected);await filter('workflow','Foundry');await expectedCount(foundry);await clear();
    await filter('q','impossible-station-search');await expectedCount(0);
    assert.equal(await evaluate('document.querySelector("#program-empty").hidden'),false);await clear();

    // Frozen links may be bookmarked with a stale search. Station anchors win.
    await open('?q=04-05#prototype-08-02');await expectedCount(expected);
    assert.equal(await evaluate('location.hash'),'#prototype-08-02');
    assert.equal(await evaluate('document.querySelector("#prototype-08-02").hidden'),false);
    assert.equal(await evaluate('document.querySelector("[name=q]").value'),'');
    await filter('q','04-05');await expectedCount(1);
    await evaluate('location.hash="prototype-04-05";true');
    await wait(()=>evaluate('location.hash==="#prototype-04-05"&&!document.querySelector("#prototype-04-05").hidden'));
    await evaluate('location.hash="prototype-08-02";true');
    await expectedCount(expected);
    assert.equal(await evaluate('document.querySelector("#prototype-08-02").hidden'),false);

    await open('?q=08-02');await expectedCount(1);
    assert.equal(await evaluate('document.querySelector("[name=q]").value'),'08-02');
    // Observe real graphics resource deletion, without changing renderer behavior.
    await evaluate('(()=>{window.__equipmentDeletes={buffers:0,textures:0};for(const type of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(type)for(const [method,key] of [["deleteBuffer","buffers"],["deleteTexture","textures"]]){const p=type.prototype,o=p[method];if(o)p[method]=function(...a){window.__equipmentDeletes[key]++;return Reflect.apply(o,this,a)}}return true})()');
    await clickPreview('08-02');
    assert.ok(network.some(r=>r.url.includes('/working-models/08-02.glb.gz')&&r.status===200));
    assert.equal(await evaluate('document.querySelector("#program-preview").hidden'),false);
    const installed=await evaluate('document.querySelector("#preview-plates span").textContent');
    await evaluate('document.querySelector("#program-preview").scrollIntoView({block:"center"});true');
    await shot('equipment-08-02-installed.png');
    await evaluate('document.querySelector("[data-preview-kind=original]").click();true');await wait(geometryReady,90000);
    const originalURL=await evaluate('document.querySelector("#prototype-08-02 .preview-button").dataset.original');
    assert.ok(network.some(r=>new URL(r.url).pathname===originalURL&&r.status===200));
    assert.equal(await evaluate('document.querySelector("[data-preview-kind=original]").getAttribute("aria-pressed")'),'true');
    await evaluate('document.querySelector("[data-preview-pose=front]").click();document.querySelector("#program-preview").scrollIntoView({block:"center"});true');
    await shot('equipment-08-02-original.png');
    const rect=await evaluate('(()=>{const r=document.querySelector("#preview-canvas").getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}})()');
    // Pick rendered geometry with actual mouse events. A nominal center can be
    // empty for an open assembly, so try a compact central grid.
    let picked=false;
    for(const [rx,ry] of [[.5,.5],[.45,.55],[.55,.55],[.5,.65],[.4,.6],[.6,.6],[.5,.4]]){
      const x=Math.round(rect.x+rect.w*rx),y=Math.round(rect.y+rect.h*ry);
      await pixelPoint(x,y);if((await evaluate('document.querySelector("#preview-caption").textContent')).trim()){picked=true;break;}
    }
    assert.equal(picked,true,'Pick an original model component');
    // Compare pixels clipped to the same real canvas (not DOM labels or screen chrome).
    // A real pointer drag must orbit; the actual Zoom + control must change the view.
    await evaluate('document.querySelector("#program-preview").scrollIntoView({block:"center"});true');
    const canvasPixels=async()=>{
      const c=await evaluate('(()=>{const r=document.querySelector("#preview-canvas").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');
      assert.ok(c.width>100&&c.height>100);
      const result=await command('Page.captureScreenshot',{format:'png',clip:c,captureBeyondViewport:true});
      assert.ok(result.data.length>1000);
      return result.data;
    };
    const beforeOrbit=await canvasPixels();
    const pos=await evaluate('(()=>{const r=document.querySelector("#preview-canvas").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await command('Input.dispatchMouseEvent',{type:'mouseMoved',x:pos.x,y:pos.y});
    await command('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',buttons:1,clickCount:1,x:pos.x,y:pos.y});
    for(let i=1;i<=5;i++)await command('Input.dispatchMouseEvent',{type:'mouseMoved',button:'left',buttons:1,x:pos.x+i*12,y:pos.y+i*5});
    await command('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',buttons:0,clickCount:1,x:pos.x+60,y:pos.y+25});
    const afterOrbit=await wait(async()=>{const pixels=await canvasPixels();return pixels!==beforeOrbit?pixels:null;},6000);
    const zoomPoint=await evaluate('(()=>{const r=document.querySelector("#preview-plus").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await pixelPoint(zoomPoint.x,zoomPoint.y);
    await wait(async()=>(await canvasPixels())!==afterOrbit,6000);
    await shot('equipment-08-02-orbit-and-zoom.png');
    const buffersBefore=await evaluate('window.__equipmentDeletes.buffers');
    // Programmatically focusing the title mirrors the entry click; use real
    // keyboard navigation to close the viewer and return focus to the caller.
    await evaluate('document.querySelector("#preview-title").focus();true');
    await key('Tab','Tab',9);assert.equal(await evaluate('document.activeElement.id'),'preview-close');
    // Record native event trust and activation separately from the model cleanup.
    // This distinguishes a CDP input error from an application exception.
    await evaluate('(()=>{const records=window.__equipmentKeyboardEvents=[];const b=document.querySelector("#preview-close");for(const type of ["keydown","keypress","keyup","click"])b.addEventListener(type,e=>{const record={type:e.type,key:e.key,detail:e.detail,trusted:e.isTrusted};records.push(record);queueMicrotask(()=>{record.defaultPrevented=e.defaultPrevented;record.active=document.activeElement?.id;record.hidden=document.querySelector("#program-preview").hidden;})},{capture:true});return true})()');
    await key('Enter','Enter',13,'\r');
    await wait(async()=>{
      if(errors.length)throw Error(errors.join('; '));
      return await evaluate('document.querySelector("#program-preview").hidden');
    },6000);
    assert.ok((await evaluate('window.__equipmentKeyboardEvents')).some(e=>e.type==='click'&&e.trusted&&e.detail===0),'Close must activate through native keyboard-generated click');
    assert.equal(await evaluate('document.activeElement.dataset.previewId'),'08-02');
    assert.equal(await evaluate('document.querySelector("#preview-plates").children.length'),0);
    await wait(()=>evaluate('window.__equipmentDeletes.buffers>'+buffersBefore));

    // A second instrument reuses exactly one renderer canvas, and lifecycle
    // disposal must clear the environment before that viewer can be recreated.
    await clear();await filter('q','04-05');await expectedCount(1);await clickPreview('04-05');
    assert.equal(await evaluate('document.querySelectorAll("#program-preview canvas").length'),1);
    assert.ok(network.some(r=>r.url.includes('/working-models/04-05.glb.gz')&&r.status===200));
    const texturesBefore=await evaluate('window.__equipmentDeletes.textures');
    await evaluate('window.dispatchEvent(new PageTransitionEvent("pagehide",{persisted:false}));true');
    assert.equal(await evaluate('document.querySelector("#preview-plates").children.length'),0);
    await wait(()=>evaluate('window.__equipmentDeletes.textures>'+texturesBefore));
    await clickPreview('04-05');
    assert.equal(await evaluate('document.querySelectorAll("#program-preview canvas").length'),1);

    const background=await evaluate('getComputedStyle(document.querySelector("#program-preview")).backgroundColor');
    await evaluate('document.querySelector("#themeToggle").click();true');
    await wait(async()=>await evaluate('getComputedStyle(document.querySelector("#program-preview")).backgroundColor')!==background);
    await shot('equipment-directory-alternate-theme.png');
    await evaluate('document.querySelector("#preview-close").click();true');
    await clear();await filter('q','08-02');await expectedCount(1);
    await command('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
    await wait(()=>evaluate('innerWidth===390'));
    assert.ok(await evaluate('document.documentElement.scrollWidth<=document.documentElement.clientWidth+2'),'Mobile directory overflow');
    await shot('equipment-directory-mobile.png');
    await clickPreview('08-02');
    assert.ok(await evaluate('document.querySelector("#preview-canvas").getBoundingClientRect().width<=innerWidth'));
    await evaluate('document.querySelector("#program-preview").scrollIntoView({block:"center"});true');
    await shot('equipment-08-02-mobile.png');
    assert.equal(await evaluate('document.querySelector("#prototype-08-02 a[aria-label*=prototype]").getAttribute("href")'),'/equipment-prototypes/08-02/');
    console.log(JSON.stringify({stations:expected,originalPrototypes:original,foundryStations:foundry,zeiss,installedBounds:installed,verifiedGLBResponses:network.filter(r=>/\.glb(?:\.gz)?(?:$|\?)/.test(r.url)&&r.status===200).length,mode:'built page · Chrome software WebGL; not a hardware headset test'}));
    assert.deepEqual(errors,[]);
  }catch(error){
    const diagnostic={message:error.message,stack:error.stack,errors,consoleMessages,network:network.filter(r=>r.status>=400||/\.glb(?:\.gz)?(?:$|\?)/.test(r.url)),page:undefined};
    try{diagnostic.page=await diagnosticSnapshot?.();}catch(e){diagnostic.pageError=e.message;}
    try{await screenshot?.('equipment-directory-failure.png');}catch(e){diagnostic.screenshotError=e.message;}
    writeFileSync(join(artifactDir,'equipment-directory-failure.json'),JSON.stringify(diagnostic,null,2));
    console.error(JSON.stringify(diagnostic));
    throw error;
  }finally{
    socket?.close();browser.kill('SIGTERM');await new Promise(r=>server.close(r));await sleep(200);rmSync(profile,{recursive:true,force:true});
  }
});
