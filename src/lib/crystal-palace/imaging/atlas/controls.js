(()=>{
'use strict';
const {version,loadSpecimen,catalog,sitePoint,preset,modelGLB,scaleBar,lengthLabel,renderAtlas,registerSpecimen}=Atlas;
const $=id=>document.getElementById(id),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const url=new URL(location.href),startup=document.documentElement.dataset;
const hash=location.hash?location.hash.slice(1).split('/'):url.searchParams.has('id')?[]:[startup.startMode,startup.startField];
let mode=['light','sem','both','3d'].includes(hash[0])?hash[0]:'sem';
let spec,field,chosen,stage,focus=0,autoFrame=true,serial=0,settle,workerURL,workers=0,closed=false,epoch=0;
let displayPose,accessories,themeObserver,panelKey,unmount,extension;
const panel=document.createElement('section');
document.querySelector('main').after(panel);
const jump=document.createElement('button');
jump.textContent='Readout ↓';jump.onclick=()=>panel.scrollIntoView({block:'start'});
document.querySelector('footer').insertBefore(jump,$('theme'));
function instrumentPanel(){
  const key=spec.id+'@'+chosen;
  if(key===panelKey)return;
  panelKey=key;
  const render=catalog.find(c=>c.id===spec.id)?.readoutPanel;
  panel.hidden=jump.hidden=!render;panel.replaceChildren();
  render?.(panel,spec,chosen,centerSite);
}
function syncTheme(){
  try{
    const t=parent.document.documentElement.dataset.theme;
    if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;
  }catch{}
}
syncTheme();
try{if(parent!==window){themeObserver=new MutationObserver(syncTheme);themeObserver.observe(parent.document.documentElement,{attributes:true,attributeFilter:['data-theme']})}}catch{}
$('theme').onclick=()=>document.documentElement.dataset.theme=getComputedStyle(document.documentElement).colorScheme==='dark'?'light':'dark';
// Workers receive only registered records or trusted derived views. Reuse
// immutable factory geometry for the very large instanced array.
const workerCode=$('runtime').textContent+';let specimen;onmessage=({data:m})=>{if(m.factory){specimen=Atlas.catalog.find(row=>row.id===m.factory).create("raster");return}if(m.spec){specimen=m.spec;return}const p=m.p,pixels=Atlas.renderAtlas(specimen,p);postMessage({p,pixels},[pixels.buffer])}';
function stop(){
  clearTimeout(settle);
  ++serial;++epoch;
  for(const pane of panes){
    pane.queue?.close();pane.queue=null;pane.frame=null;pane.done=0;
    pane.canvas.width=pane.canvas.height=1;
  }
  if(workerURL)URL.revokeObjectURL(workerURL);
  workerURL=null;
}
function message(t=''){$('error').hidden=!t;$('error').textContent=t}
// One coalescing queue per visible field. Never accept data from an old epoch.
// Transfer a camera window, never the full electrical table or detail-only
// export solids. Typed copies leave the immutable source available to the UI.
function postView(worker,view){
  const buffers=[];
  function mesh(g){
    if(g?.type!=='mesh')return g;
    const xyz=new Float64Array(g.xyz),indices=new Uint32Array(g.indices);
    buffers.push(xyz.buffer,indices.buffer);
    return {...g,xyz,indices,detail:undefined,fine:mesh(g.fine),draft:mesh(g.draft)};
  }
  const parts=view.parts.map(p=>({...p,shape:mesh(p.shape),coarseShape:mesh(p.coarseShape)}));
  const {id,pose,fields,dimensions,lod,materials,hiddenSide,neutralTransmission,hasWindow,showBuried,mergeCoplanar}=view;
  const spec={id,pose,fields,dimensions,lod,materials,hiddenSide,neutralTransmission,hasWindow,showBuried,mergeCoplanar,parts,sites:[]};
  worker.postMessage({spec},buffers);
}
function queue(accept){
  let worker,busy=false,pending,dead=false,loaded;
  const entry=catalog.find(e=>e.id===spec.id);
  const source=p=>displayPose??entry?.windowFor?.(spec,p,p.site)??Atlas.viewSpecimen(spec,p.field,p.site);
  const retire=()=>{if(worker){worker.terminate();worker=null;workers--}};
  function finished({data}){if(dead)return;busy=false;accept(data);if(pending)send(pending)}
  function send(p){
    if(dead)return;
    pending=p;if(busy)return;
    busy=true;pending=null;
    if(worker){
      worker.onerror=e=>{e.preventDefault();retire();busy=false;send(pending??p)};
      const visibleSpec=source(p);
      if(loaded!==visibleSpec){
        if(entry?.owned)worker.postMessage({factory:spec.id});
        else if(entry?.primary||entry?.atlasPreview)postView(worker,visibleSpec);
        else worker.postMessage({spec:visibleSpec});
        loaded=visibleSpec;
      }
      worker.postMessage({p});
    }else setTimeout(()=>{
      if(dead)return;
      try{finished({data:{p,pixels:renderAtlas(source(p),p)}})}
      catch(e){busy=false;message(e.message)}
    },0);
  }
  try{
    if(!workerURL)workerURL=URL.createObjectURL(new Blob([workerCode],{type:'text/javascript'}));
    worker=new Worker(workerURL);workers++;worker.onmessage=finished;
  }catch{retire()}
  return {send,close(){dead=true;pending=null;retire()}};
}
function makePane(){
  const el=document.createElement('figure');
  el.innerHTML='<div class="screen"><canvas tabindex="0"></canvas><span class="load">Scanning…</span></div><figcaption class="strip"><b><span class="title"></span><em> · Simulated</em></b><span class="secondary"></span><span class="scale"><i class="line"></i><span></span></span></figcaption>';
  $('views').append(el);
  const canvas=el.querySelector('canvas');
  const pane={el,canvas,done:0,queue:null};
  pane.accept=({p,pixels})=>{
    if(el.hidden||p.epoch!==epoch||pane.done===serial||p.key<(pane.frame?.key??0))return;
    if(p.key!==serial&&(!p.draft||p.mode!==mode||p.field!==field))return;
    const bar=scaleBar(p.span,canvas.getBoundingClientRect().width);
    el.querySelector('.line').style.width=bar.px+'px';
    el.querySelector('.scale span').textContent=bar.label;
    el.querySelector('.secondary').textContent=(p.sem?'SE':p.model?'Solid':'NA '+p.na.toFixed(2))+' / '+p.tilt+'°';
    canvas.width=p.w;canvas.height=p.h;
    canvas.getContext('2d',{alpha:false}).putImageData(new ImageData(pixels,p.w,p.h),0,0);
    pane.frame=p;
    if(!p.draft){
      pane.done=serial;el.classList.remove('busy');
      $('save').disabled=visible().some(t=>t.done!==serial);
    }
  };
  bindStage(canvas);return pane;
}
const panes=[makePane(),makePane()];
const visible=()=>panes.filter(p=>!p.el.hidden);
function setup(){
  panes[0].el.hidden=mode==='sem';panes[1].el.hidden=mode==='light'||mode==='3d';
  $('views').classList.toggle('paired',mode==='both');
  for(const [i,p] of panes.entries()){
    p.title=i?'SEM':mode==='3d'?'3D':'Reflected light';
    p.el.querySelector('.title').textContent=p.title;
    p.canvas.setAttribute('aria-label',p.title+' simulation. Arrow keys move. Plus and minus zoom.');
    if(p.el.hidden){p.queue?.close();p.queue=null;p.frame=null;p.canvas.width=p.canvas.height=1}
  }
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
  $('stop').hidden=mode!=='light';$('aperture').hidden=mode==='sem'||mode==='3d';$('exposure').hidden=mode==='light'||mode==='3d';
  $('focus').closest('label').hidden=mode==='3d';
  $('incline').min=spec.axialStage?-89:0;
  $('incline').max=spec.axialStage?89:spec.orbit360?360:mode==='3d'||spec.orbitSite?180:Math.max(78,stage?.tilt??0);
  const entry=catalog.find(e=>e.id===spec.id);
  if(entry?.tiltLimit&&mode!=='3d')$('incline').max=entry.tiltLimit;
  $('na').min=entry?.minNA??spec.minNA??.15;
  document.querySelector('.hint').textContent=mode==='3d'?'Drag to orbit   /   Shift-drag to pan   /   Scroll to zoom':'Drag to pan   /   Scroll to zoom   /   Double-click a site';
}
const currentField=()=>spec.fields.find(f=>f.id===field);
const eye=()=>mode==='light'&&$('eye').checked;
function defaults(){
  const c=visible()[0].canvas;
  stage=preset(spec,field,mode,chosen,c.clientWidth/Math.max(c.clientHeight,1),eye());
}
function update(){
  instrumentPanel();
  const {span,roll,tilt,na,gain,detector}=stage,[lo,hi]=spec.limits;
  const label=(id,v,t)=>{$(id).value=v;$(id+'Val').textContent=t};
  label('field',1000*Math.log(span/lo)/Math.log(hi/lo),lengthLabel(span));
  label('incline',tilt,tilt+'°');label('angle',roll,roll+'°');
  label('na',na,na.toFixed(2));label('gain',gain,gain.toFixed(2)+'×');label('focus',focus,focus>0?'+'+focus:focus);
  $('detector').textContent=detector>0?'Detector ←':'Detector →';
  const site=spec.sites[chosen];
  const locationLabel=site.rootUm?site.terminal:spec.readXYZ?site.center.join(', ')+' µm':lengthLabel(site.sUm??site.center[spec.detailGroup?2:1]);
  $('distance').textContent=site.id+' · '+locationLabel;
  window.dispatchEvent(new CustomEvent('atlas-selection',{detail:{id:spec.id,chosen,field}}));
  if(spec.readXYZ)document.dispatchEvent(new CustomEvent('atlas-site',{detail:{id:spec.id,chosen}}));
  extension?.update(chosen);
  accessories?.update();
  if(spec.axialStage)label('spin',stage.spin,stage.spin+'°');
  if(spec.orbitSite){
    if(site.role==='return')$('distance').textContent=site.id+' · '+site.terminal+' / 109';
    $('stamp').textContent='Simulated · '+(stage.layout?'Separate faces · spacing for display':['fold','film','full'].includes(field)?'Estimated pose':spec.title);
  }
  if(document.activeElement!==$('station'))$('station').value=chosen;
  document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===field));
}
function schedule(){
  if(closed||!spec)return;
  if(stage.focusOffset){
    const m=Atlas.camera(stage);
    stage.focus=stage.focusOffset.reduce((v,x,i)=>v+m[6+i]*x,0);
  }
  const key=++serial;
  update();clearTimeout(settle);$('save').disabled=true;
  const jobs=[],first=visible()[0].canvas,W=first.clientWidth,H=first.clientHeight;
  if(!W||!H)return;
  for(const pane of visible()){
    const sem=pane===panes[1];
    pane.el.classList.add('busy');
    const offset=focus*.01*(stage.rangeUm??(sem?Math.max(85,stage.span*1.3):(currentField().focusRange??Math.max(6,4/stage.na))));
    const params={...stage,mode,field,site:chosen,eye:eye(),model:mode==='3d',sem,focus:stage.focus+offset,gain:sem?stage.gain:1,key,epoch};
    const job=(scale,draft)=>({...params,draft,w:Math.max(1,Math.round(W*scale)),h:Math.max(1,Math.round(H*scale))});
    pane.queue??=queue(pane.accept);
    pane.queue.send(job(Math.min(1,Math.sqrt(49000/(W*H))),true));
    jobs.push(()=>pane.queue.send(job(Math.min(Math.max(1,devicePixelRatio),2,Math.sqrt((spec.lod.livePixels?spec.lod.livePixels/visible().length:1550000)/(W*H))),false)));
  }
  settle=setTimeout(()=>{if(key===serial)jobs.forEach(f=>f())},115);
}
function select(id,keepSite=false){
  if(displayPose){displayPose=null;$('stamp').textContent='Simulated · '+spec.title}
  const landmark=spec.fields.find(f=>f.id===id);
  if(!keepSite&&landmark?.index!=null)chosen=landmark.index;
  field=id;autoFrame=true;focus=0;
  if(spec.orbitSite){
    const f=currentField();
    if(f.target!=null)chosen=f.target;
    if(f.side)chosen=spec.sites.findIndex(s=>s.id===f.side+(spec.sites[chosen].role==='drive'?spec.sites[chosen].id.slice(1):'4'));
  }
  defaults();setup();schedule();
}
function centerSite(i){
  chosen=clamp(Math.round(Number.isFinite(i)?i:chosen),0,spec.sites.length-1);
  $('station').value=chosen;
  const entry=catalog.find(e=>e.id===spec.id);
  if(entry?.view||spec.axialStage||displayPose){
    select(currentField().follow==='site'||currentField().section?field:entry?.siteField??'contact',true);return;
  }
  if(spec.orbitSite&&!currentField().follow){select('contact');return}
  if(!spec.fields.find(f=>f.id===field)?.follow){select(spec.fields.find(f=>f.follow==='site')?.id??spec.fields[0].id);return}
  const f=spec.fields.find(f=>f.id===field);
  if(f.radial){select(field,true);return}
  const c=visible()[0].canvas;
  const p=preset(spec,field,mode,chosen,c.clientWidth/Math.max(1,c.clientHeight),eye());
  if(spec.orbitSite&&(stage.tilt>90)!==(p.tilt>90))stage.tilt=180-stage.tilt;
  Object.assign(stage,{cx:p.cx,cy:p.cy,cz:p.cz,focus:p.focus,isolate:p.isolate,focusOffset:p.focusOffset});
  autoFrame=false;schedule();
}
function showPose(model,id,tilt,roll){
  stop();displayPose=model;mode='3d';field=id;autoFrame=false;focus=0;
  $('stamp').textContent='Simulated · '+spec.title+(model?' · R '+model.radiusUm/1000+' mm · assumed':'');
  setup();defaults();Object.assign(stage,{tilt,roll,axis:0});schedule();
}
// Each optional instrument is scoped to the active registration.
function mountAccessories(entry){
  const dialog=$('experiment'),button=$('experimentButton'),host=$('extension');
  const api={spec,choose:centerSite,select,schedule,download,getField:()=>field,getChosen:()=>chosen};
  const teardown=entry?.install?.({spec,state:window.instrument.state,showPose,
    position:(index,view)=>{centerSite(index);if(view)select(view)}});
  const strip=entry?.attach?.(api);
  const sieve=entry?.mountSieve?.(window.instrument,Atlas);
  const array=entry?.mountArray?.(spec,centerSite);
  host.hidden=!entry?.mountWire;
  const wire=entry?.mountWire?.(host,spec,{select,lab:Atlas.labInputs(spec),
    move(values){autoFrame=false;Object.assign(stage,values);schedule()}});
  $('spindle').hidden=!spec.axialStage;
  $('spin').oninput=()=>{stage.spin=+$('spin').value;autoFrame=false;schedule()};
  button.hidden=!(entry?.accessory||entry?.bench||entry?.cuffBench||entry?.inspectPixel||entry?.analysis);
  button.textContent=entry?.inspectPixel?'Pixel bench':entry?.analysis?'Recording & bend':'Bench';
  button.onclick=()=>{
    if(entry.accessory)entry.accessory(dialog,spec,chosen,centerSite);
    if(entry.bench){entry.bench(dialog,spec,chosen);dialog.showModal()}
    entry.cuffBench?.(spec,chosen,dialog,centerSite);
    entry.inspectPixel?.(spec,chosen,$('runtime').textContent);
    entry.analysis?.(spec,chosen);
  };
  return {
    update(){
      if(entry?.measure)$('distance').textContent=entry.measure(spec,chosen);
      strip?.update({chosen,field,stage,focus});array?.update(chosen);wire?.update({field,stage,chosen,mode});
      if(teardown)window.dispatchEvent(new CustomEvent('atlas-site'));
      if(currentField().section)$('stamp').textContent='Simulated · '+spec.title+' · Cutaway';
      else if(!displayPose&&!spec.orbitSite)$('stamp').textContent='Simulated · '+spec.title;
    },
    dispose(){
      dialog.close();dialog.replaceChildren();button.onclick=null;teardown?.();sieve?.();
      array?.remove();strip?.dispose();wire?.dispose();host.replaceChildren();
      for(const el of document.querySelectorAll('#ng-readout,#prima-bench')){
        el.close();el.remove();
      }
    }
  };
}
function switchSpecimen(id,first=false){
  try{
    const next=loadSpecimen(id);
    stop();unmount?.();accessories?.dispose();accessories=null;displayPose=null;
    if(spec&&spec.id!==id)Atlas.releaseSpecimen(spec.id);
    spec=next;chosen=spec.initial;
    unmount=catalog.find(e=>e.id===id)?.mount?.(spec,Atlas);
    const entry=catalog.find(row=>row.id===id);
    if(!first||!['light','sem','both','3d'].includes(hash[0]))mode=entry?.mode??next.startMode??'sem';
    $('eye').checked=entry?.eyepiece??next.eyepiece??true;
    extension?.dispose();
    extension=entry?.panel?.({spec,centerSite,download,host:document.querySelector('aside'),labInputs:Atlas.labInputs});
    $('bench').hidden=!entry?.readout;
    accessories=mountAccessories(entry);
    $('single').textContent=spec.detailSet?'Array · GLB ↓':'Detail · GLB ↓';
    $('originNote').textContent=spec.detailSet?'Full and array GLBs use the same frame in metres.':'GLBs use metres. Detail files identify the selected site and preserve source coordinates.';
    document.dispatchEvent(new CustomEvent('atlas-loaded',{detail:{id}}));
    $('gridBench')?.remove();
    if(entry?.showBench){
      const b=document.createElement('button');
      b.textContent='Section & bench';b.id='gridBench';b.className='export';
      b.onclick=()=>entry.showBench(spec,chosen);
      document.querySelector('aside .controls').before(b);
    }
    $('specimen').value=id;document.title=spec.title+' · Shared microscope';
    $('stamp').textContent='Simulated · '+spec.title;
    $('station').max=spec.sites.length-1;$('station').setAttribute('aria-label','Site index from 0 to '+(spec.sites.length-1));
    $('station').value=chosen;
    const inspect=catalog.find(e=>e.id===id)?.inspect;
    $('inspect').hidden=!inspect;
    $('inspect').onclick=()=>inspect(spec,chosen,$('readout'),download);
    $('exportInfo').textContent=spec.scope+' · '+spec.revision;
    $('sampleInfo').textContent=spec.id+' / '+spec.scope+'. '+spec.circuit.conditions;
    $('archive').hidden=!spec.assembly;
    if(spec.assembly)$('archive').href=spec.assembly;
    $('refs').replaceChildren();
    for(const src of spec.provenance){
      const li=document.createElement('li'),a=document.createElement('a');
      if(/^https:\/\//.test(src.source)){a.href=src.source;a.target='_blank';a.rel='noopener'}
      a.textContent=src.status;li.append(a,' · '+src.note);$('refs').append(li);
    }
    const nav=document.querySelector('.presets');nav.replaceChildren();
    for(const [i,f] of spec.fields.entries()){
      const button=document.createElement('button');button.dataset.view=f.id;
      for(const [tag,t] of [['b','0'+(i+1)],['span',f.label],['span',f.caption]]){
        const el=document.createElement(tag);el.textContent=t;button.append(el);
      }
      button.onclick=()=>select(f.id);nav.append(button);
    }
    message();setup();select(first&&spec.fields.some(f=>f.id===hash[1])?hash[1]:entry?.field??spec.fields[0].id);return true;
  }catch(e){message(e.message);if(spec)$('specimen').value=spec.id;return false}
}
function changeMode(value){
  if(mode===value)return;
  if(displayPose&&value!=='3d'){displayPose=null;$('stamp').textContent='Simulated · '+spec.title}
  mode=value;autoFrame=false;setup();schedule();
}
function change(x,y,fieldWidth){
  autoFrame=false;
  stage.span=clamp(fieldWidth,...spec.limits);stage.cx=x;stage.cy=y;
  schedule();
}
function offset(canvas,dx,dy){
  const m=(stage.axis||0)*Math.PI/180,a=stage.roll*Math.PI/180+m,b=stage.tilt*Math.PI/180,q=stage.span/canvas.clientWidth;
  const u=(Math.cos(a)*dx-Math.sin(a)*dy)*q/((Math.cos(b)<0?-1:1)*Math.max(.10,Math.abs(Math.cos(b)))),v=(-Math.sin(a)*dx-Math.cos(a)*dy)*q;
  return [Math.cos(m)*u-Math.sin(m)*v,Math.sin(m)*u+Math.cos(m)*v];
}
function zoom(canvas,factor,x=0,y=0){
  const ratio=clamp(stage.span*factor,...spec.limits)/stage.span;
  const [dx,dy]=offset(canvas,x,y);
  change(stage.cx+dx*(1-ratio),stage.cy+dy*(1-ratio),stage.span*ratio);
}
function bindStage(canvas){
  const points=new Map();
  const rel=e=>{const b=canvas.getBoundingClientRect();return [e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2]};
  canvas.onwheel=e=>{
    e.preventDefault();zoom(canvas,Math.exp(clamp(e.deltaY*(e.deltaMode ? .032:.00165),-.5,.5)),...rel(e));
  };
  canvas.ondblclick=e=>{
    const [x,y]=rel(e);
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const params={...stage,w,h};
    const picking=Atlas.viewSpecimen(displayPose??spec,field,chosen);
    if(spec.detailGroup){
      const {hit,items}=Atlas.surfaceBuffer(spec,{...params,model:true});
      const code=hit[Math.floor(y+h/2)*w+Math.floor(x+w/2)];
      const item=code>=0?items[Math.floor(code/3)]:null;
      const index=spec.sites.findIndex(a=>a.id===(item?.site?.id??item?.obj.siteId));
      if(index>=0){chosen=index;select(spec.fields.find(f=>f.follow==='site')?.id??field);return}
      zoom(canvas,.5,x,y);return;
    }
    let nearest=Infinity,front=-Infinity,idx=-1;
    for(let i=0;i<spec.sites.length;i++){
      if(picking.visibleIndices&&(i<picking.visibleIndices[0]||i>picking.visibleIndices[1]))continue;
      if(stage.isolate!=null&&spec.sites[i].detailGroup!==stage.isolate)continue;
      const site=spec.sites[i],alt=stage.layout&&site.layouts?.[stage.layout];
      if(stage.layout&&!alt)continue;
      if(spec.orbitSite&&!alt&&site.normal?.[2]*Math.cos(stage.tilt*Math.PI/180)<0)continue;
      const [u,v,depth]=Atlas.project(alt??sitePoint(picking,i).map((x,k)=>x*(stage.stretch?.[k]??1)),params);
      const d=Math.hypot(u-w/2-x,v-h/2-y);
      if(d<nearest-1e-6||(Math.abs(d-nearest)<1e-6&&depth>front)){nearest=d;idx=i;front=depth}
    }
    if(idx>=0&&nearest<Math.max(6,(spec.sites[idx].locationOnly?spec.sites[idx].widthUm/2:.78*Math.sqrt(spec.sites[idx].areaUm2||0))*w/stage.span)){
      if(catalog.find(e=>e.id===spec.id)?.view){centerSite(idx);return}
      chosen=idx;$('station').value=idx;select(spec.orbitSite?'contact':spec.fields.find(f=>f.follow==='site')?.id??field);
    }else zoom(canvas,.5,x,y);
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,rel(e));};
  canvas.onpointermove=e=>{
    if(!points.has(e.pointerId))return;
    const [x,y]=points.get(e.pointerId),[u,v]=rel(e);
    points.set(e.pointerId,[u,v]);
    if(points.size===2){
      const [a,b]=Array.from(points.entries()).find(([id])=>id!==e.pointerId)[1];
      const ratio=Math.hypot(x-a,y-b)/Math.max(5,Math.hypot(u-a,v-b));
      zoom(canvas,ratio,(u+a)/2,(v+b)/2);
    }else{
      if(mode==='3d'&&!e.shiftKey){
        autoFrame=false;stage.tilt=spec.orbit360?(Math.round(stage.tilt+(v-y)*.5)%360+360)%360:clamp(Math.round(stage.tilt+(v-y)*.5),0,180);
        stage.roll=Math.round((stage.roll+(u-x)*.45+540)%360-180);schedule();return;
      }
      const [dx,dy]=offset(canvas,u-x,v-y);
      change(stage.cx-dx,stage.cy-dy,stage.span);
    }
  };
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>points.delete(e.pointerId);
  canvas.onkeydown=e=>{
    if(['+','=','-'].includes(e.key))zoom(canvas,e.key==='-'?1.25:.8);
    else if(e.key==='Home')select(field);
    else if(e.key.startsWith('Arrow')){
      const step=canvas.clientWidth*.055;
      const [dx,dy]=offset(canvas,(Number(e.key==='ArrowRight')-Number(e.key==='ArrowLeft'))*step,
        (Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp'))*step);
      change(stage.cx+dx,stage.cy+dy,stage.span);
    }else return;
    e.preventDefault();
  };
}
function save(){
  const {span,tilt,na}=stage;
  const frames=visible(),first=frames[0].frame,w=first.w,h=first.h;
  const out=document.createElement('canvas'),c=out.getContext('2d');
  const fontSize=clamp(Math.floor(w/54),11,23),foot=fontSize*4,sep=2;
  out.width=w*frames.length+sep*(frames.length-1);out.height=h+foot;
  c.fillStyle='#151515';c.fillRect(0,0,out.width,out.height);
  for(let i=0;i<frames.length;i++){
    const x=i*(w+sep),pane=frames[i],bar=scaleBar(span,w),m=fontSize;
    c.drawImage(pane.canvas,x,0,w,h);
    c.fillStyle='#fff';c.textBaseline='middle';c.font=m+'px monospace';
    c.fillText(spec.title.toUpperCase()+'  /  '+pane.title.toUpperCase(),x+m,h+1.35*m,w-bar.px-3*m);
    c.fillStyle='#c6c6c6';
    c.fillText('SIMULATED  ·  '+tilt+'°'+(pane===panes[1]?'  SE':mode==='3d'?'':'  NA '+na.toFixed(2)),x+m,h+2.67*m);
    c.fillStyle='#fff';c.textAlign='right';
    c.fillText(bar.label,x+w-m,h+1.35*m);
    c.fillRect(x+w-m-bar.px,h+2.6*m,bar.px,Math.max(2,.2*m));
    c.textAlign='left';
  }
  const filename=spec.id+'-'+field+'-'+mode+'-simulated.png';
  out.toBlob(blob=>{
    if(!blob)return;
    const a=document.createElement('a');
    a.download=filename;
    a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  });
}

function download(blob,name){
  const a=document.createElement('a');
  a.download=name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>changeMode(b.dataset.mode));
$('eye').onchange=()=>{if(autoFrame)defaults();schedule()};
$('field').oninput=e=>{const [a,b]=spec.limits;change(stage.cx,stage.cy,a*(b/a)**(+e.target.value/1000))};
for(const [id,k] of [['incline','tilt'],['angle','roll'],['na','na'],['gain','gain']]){
  $(id).oninput=e=>{stage[k]=+e.target.value;autoFrame=false;schedule()};
}
$('detector').onclick=()=>{stage.detector*=-1;autoFrame=false;schedule()};
$('focus').oninput=e=>{focus=+e.target.value;schedule()};
$('station').onchange=e=>centerSite(e.target.valueAsNumber);
$('station').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
$('prev').onclick=()=>centerSite(chosen-1);
$('next').onclick=()=>centerSite(chosen+1);
$('reset').onclick=()=>select(field);
$('models').onclick=()=>$('files').showModal();
$('dismiss').onclick=()=>$('files').close();
$('record').onclick=()=>download(new Blob([JSON.stringify(spec)],{type:'application/json'}),spec.id+'.json');
for(const id of ['shank','single'])$(id).onclick=()=>{
  const detail=id==='single';
  $(id).disabled=true;
  setTimeout(()=>{
    try{download(modelGLB(spec,detail,chosen),spec.id+(detail?'-'+spec.sites[chosen].id:'-full')+'.glb')}
    finally{$(id).disabled=false}
  },0);
};
$('sources').onclick=()=>$('notes').showModal();
$('close').onclick=()=>$('notes').close();
$('save').onclick=save;
// Optional specimen analysis stays outside the image and is evaluated on a copy.
$('bench').onclick=()=>{
  const entry=catalog.find(e=>e.id===spec.id),control=entry.parameter;
  const input=$('trial');
  Object.assign(input,{min:control.min,max:control.max,step:control.step,value:spec.parameters[control.key]});
  $('trialLabel').textContent=control.label;
  let trial;
  function compute(){
    const n=Number(input.value);
    trial=entry.create(n);
    const report=entry.readout(trial,chosen);
    $('trialValue').textContent=n+' '+control.units;
    $('analysisTitle').textContent=report.heading;
    $('analysisText').textContent=report.subtitle;
    $('results').replaceChildren();
    for(const [label,value] of report.rows){
      const row=$('results').insertRow();
      row.insertCell().textContent=label;row.insertCell().textContent=value;
    }
    $('limits').textContent=report.limits;
  }
  input.oninput=compute;compute();
  $('applyTrial').onclick=()=>{
    const next=Atlas.validate(trial);
    stop();spec=next;setup();select(field);
    $('exportInfo').textContent=spec.scope+' · '+spec.revision;
    $('analysis').close();
  };
  $('dismissTrial').onclick=()=>$('analysis').close();
  $('analysis').showModal();
};
for(const entry of catalog){
  $('specimen').add(new Option(entry.title??entry.id,entry.id))
}
$('specimen').onchange=e=>switchSpecimen(e.target.value);
const resize=new ResizeObserver(()=>{
  if(!spec||closed)return;
  if(autoFrame)defaults();schedule();
});
window.instrument={
  select:switchSpecimen,
  selectSite(key){
    const i=typeof key==='string'?spec.sites.findIndex(t=>t.id===key):key;
    if(!Number.isInteger(i)||!spec.sites[i])return false;
    centerSite(i);return true;
  },
  locate(index,region='contact'){
    if(!Number.isInteger(index)||!spec.sites[index]||!spec.fields.some(f=>f.id===region))return false;
    chosen=index;select(region);return true;
  },
  register(record){
    try{const s=registerSpecimen(record);$('specimen').add(new Option(s.title,s.id));return switchSpecimen(s.id)}
    catch(e){message(e.message);return false}
  },
  state:()=>({id:spec?.id,pose:displayPose?.radiusUm,chosen,stage:{...stage},mode,field,workers,epoch,version,serial,ready:!$('save').disabled,
    frames:visible().map(p=>p.frame)}),
  dispose(){closed=true;accessories?.dispose();extension?.dispose();unmount?.();stop();resize.disconnect();themeObserver?.disconnect()}
};
const startupId=url.searchParams.get('id')??startup.startSpecimen??startup.specimen??document.body.dataset.defaultSpecimen??
  document.querySelector('meta[name="default-specimen"],meta[name="initial-specimen"]')?.content??catalog[0].id;
if(!switchSpecimen(startupId,true)){
  const issue=$('error').textContent;
  for(const entry of catalog)if(switchSpecimen(entry.id,true))break;
  message(issue+' · Showing the first available specimen.');
}
for(const t of panes)resize.observe(t.canvas.parentNode);
addEventListener('pagehide',()=>{closed=true;stop()});
addEventListener('pageshow',()=>{if(closed){closed=false;schedule()}});
})();
