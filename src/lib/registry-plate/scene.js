import {cmSites} from '../crystal-palace/imaging/atlas/specimens/connexus.mjs';
import {clipGrid,gridMatrix,gridIndex} from '../devices/ptnr-adapter.js';
import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {loadPlateGeometry} from './geometry.js';
import {makeContext} from './context.js';
import {fitModelView,modelScaleBar} from '../devices/model-view.js';

const fmt=(v)=>v<.001?Number((v*1e6).toPrecision(3))+' nm':v<1?Number((v*1000).toPrecision(3))+' µm':Number(v.toPrecision(3))+' mm';
const V=()=>new T.Vector3();
const ns='http://www.w3.org/2000/svg';
const svg=(tag)=>document.createElementNS(ns,tag);
const mid=b=>b.getCenter(V());
export async function createScene(el,record,status){
 const q=s=>el.querySelector(s),qa=s=>[...el.querySelectorAll(s)];
 const stage=q('[data-stage]'),host=q('[data-canvas]'),pinHost=q('[data-pins]'),lines=q('[data-lines]');
 let renderer=new T.WebGLRenderer({antialias:record.id!=='BTSD-ACAD-0051',alpha:true,powerPreference:'low-power',preserveDrawingBuffer:false});
 const freeRenderer=()=>{renderer.dispose();renderer.domElement.remove();};
 let geo;
 try{geo=await loadPlateGeometry(record);}catch(e){freeRenderer();throw e;}
 const root=geo.root,parts=geo.parts, allBox=new T.Box3().setFromObject(root), size=allBox.getSize(V()),extent=size.length();
 if(!Number.isFinite(extent)||!extent){geo.dispose();freeRenderer();throw Error('The model is empty');}
 const ptGrid=record.id==='BTSD-ACAD-0051';
 const reg=new Map(parts.map(p=>[p.id,p]));
 renderer.setPixelRatio(Math.min(2,ptGrid ? Math.max(1.5,window.devicePixelRatio||1) : window.devicePixelRatio||1));renderer.setClearColor(0x292824,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=ptGrid ? .76 : 1.15;
 const canvas=renderer.domElement;host.append(canvas);canvas.tabIndex=0;canvas.setAttribute('role','img');canvas.setAttribute('aria-label',record.name+'. Drag to rotate, pinch to zoom or use the labeled camera controls.');
 const scene=new T.Scene();scene.add(root);
 const lights=new T.HemisphereLight(0xf4e6d3,0x928774,2.05);scene.add(lights);
 for(const [pos,color,power] of [[[.55,-1.6,2.5],0xffefcf,2.6],[[-1.3,.9,.7],0xf6e5cd,1.3],[[.8,1.2,-.65],0xffeacc,1.15]]){const l=new T.DirectionalLight(color,power);l.position.set(...pos);scene.add(l);}
 // Small procedural neutral environment; no remote images or textures.
 const envScene=new T.Scene();envScene.background=new T.Color(0x625b4e);const envMats=[],envGeoms=[];
 for(const [x,y,z,rx,ry] of [[1.5,2,2.4,0,.5],[-2.1,.5,1.5,0,.6],[0,2,-2,0,0]]){
  const gg=new T.PlaneGeometry(2.3,1.6),mm=new T.MeshBasicMaterial({color:0xf0dfc8,side:T.DoubleSide});const p=new T.Mesh(gg,mm);p.position.set(x,y,z);p.lookAt(0,0,0);envScene.add(p);envMats.push(mm);envGeoms.push(gg);}
 let envTarget;try{const pm=new T.PMREMGenerator(renderer);try{envTarget=pm.fromScene(envScene,ptGrid ? .035 : .06);scene.environment=envTarget.texture;scene.environmentIntensity=ptGrid ? .45 : .7;}finally{pm.dispose();}}catch{}finally{envMats.forEach(x=>x.dispose());envGeoms.forEach(x=>x.dispose());}
 const context=makeContext(record,allBox,parts);if(context){context.object.visible=false;scene.add(context.object);q('[data-act=context]').hidden=false;}
 const camera=new T.PerspectiveCamera(34,1,1e-6,1000);
 const orbit=new OrbitControls(camera,canvas);orbit.enableDamping=false;orbit.screenSpacePanning=true;orbit.zoomSpeed=.78;orbit.rotateSpeed=.8;orbit.minDistance=Math.max(extent*1e-7,1e-8);orbit.maxDistance=extent*25;
 let selected=null,isolated=false,exploded=false,labelled=true,lastMode='home',currentFit=allBox,ended=false,raf=0;
 const buttons=new Map(),callouts=new Map();
 for(const [i,p] of parts.entries()){
  const button=el.querySelector('[data-part="'+p.id+'"]');buttons.set(p.id,button);
  const pin=document.createElement('button');pin.type='button';pin.className='reg-pin';pin.textContent=String(i+1).padStart(2,'0')+' · '+p.title;pin.setAttribute('aria-label','Select '+p.title);pin.setAttribute('aria-pressed','false');pin.tabIndex=-1;pin.addEventListener('click',()=>select(p.id));pinHost.append(pin);
  const path=svg('path'),dot=svg('circle');dot.setAttribute('r','2.8');lines.append(path,dot);callouts.set(p.id,{pin,path,dot});
 }
 const displaced=part=>part.bounds.clone().translate(part.group.position);
 const assembled=()=>exploded?parts.reduce((b,p)=>b.union(displaced(p)),new T.Box3()):allBox;
 const applyExplode=()=>{
  const layers={back:-1.5,die:-.75,metal:0,surface:.75,contacts:1.5,controller:1.5,telemetry:1.5,power:1.5};
  for(const [i,p] of parts.entries()){
   p.group.position.set(0,0,0);if(!exploded)continue;
   let factor=(i/(parts.length-1)-.5)*.60;const spread=Math.max(...size.toArray());
   if(record.kind==='bisc')p.group.position.z=(layers[p.id]??0)*spread*.13;
   else if(record.flat||['time4h','surface-grid','rice-ecog','nanochap-retinal','prima','argus','edura','net50','dust','stimdust','laminate','orion','neurocam','npx-assembly'].includes(record.kind))p.group.position.z=factor*spread*.65;
   else p.group.position.x=factor*spread*.76;
  }
  root.updateMatrixWorld(true);q('[data-act=explode]')?.setAttribute('aria-pressed',String(exploded));
 };
 const canAnnotate=p=>!isolated||p===selected;
 const project=p=> {const v=p.clone().project(camera);return {x:(v.x+1)*stage.clientWidth/2,y:(1-v.y)*stage.clientHeight/2,z:v.z};};
 const choosePoint=p=>{
  const w=stage.clientWidth,h=stage.clientHeight;
  // Reproject true feature vertices; switching representative is acceptable for
  // repeated geometry. Never attach a label to the centre of an empty cavity.
  const candidates=p.samples.map(sample=>({...project(sample.p.clone().add(p.group.position)),sample})).filter(c=>c.z>=-1&&c.z<=1&&c.x>=0&&c.x<=w&&c.y>0&&c.y<=h);
  candidates.sort((a,b)=>(Math.hypot(a.x-w/2,a.y-h/2)-Math.hypot(b.x-w/2,b.y-h/2))||a.z-b.z);return candidates[0];
 };
 function drawLabels(w,h){
  const available=[];
  for(const p of parts){const a=callouts.get(p.id);const pt=labelled&&canAnnotate(p)?choosePoint(p):null;
   if(!pt){a.pin.hidden=true;a.path.style.display='none';a.dot.style.display='none';continue;}
   available.push({p,a,pt});}
  // Use both margins; avoid overlapping text even when multiple components share an anchor.
  available.sort((a,b)=>a.pt.x-b.pt.x);
  for(const [side,arr] of [available.slice(0,Math.ceil(available.length/2)),available.slice(Math.ceil(available.length/2))].entries()){
   arr.sort((a,b)=>a.pt.y-b.pt.y);let yPrev=36;
   for(const it of arr){it.a.pin.hidden=false;const ph=it.a.pin.offsetHeight||23;it.ph=ph;it.y=Math.max(yPrev,it.pt.y-ph/2);yPrev=it.y+ph+8;}
   let bottom=h-36;for(let i=arr.length-1;i>=0;i--){const it=arr[i];it.y=Math.min(it.y,bottom-it.ph);bottom=it.y-7;}
   for(const {a,pt,y,ph} of arr){const pad=w<480?4:9,pw=a.pin.offsetWidth||68,x=side?w-pad-pw:pad;
    a.pin.style.left=x+'px';a.pin.style.top=Math.max(29,y)+'px';const ty=Math.max(29,y)+ph/2,tx=side?x:x+pw,ex=tx+(side?-5:5);
    a.path.setAttribute('d','M '+pt.x+' '+pt.y+' L '+ex+' '+ty+' H '+tx);a.dot.setAttribute('cx',pt.x);a.dot.setAttribute('cy',pt.y);a.path.style.display='';a.dot.style.display='';
   }
  }
 }
 function render(){
  raf=0;if(ended)return;const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
  const distance=camera.position.distanceTo(orbit.target);camera.near=Math.max(distance*(ptGrid ? .15 : .0007),extent*1e-10);camera.far=distance+extent*8;camera.updateProjectionMatrix();camera.updateMatrixWorld();
  if(ptGrid)clipGrid(root,camera,distance);
  renderer.render(scene,camera);drawLabels(w,h);const scale=modelScaleBar(distance,h,Math.min(80,w*.2)),wrap=q('[data-scale]');wrap.hidden=record.kind==='arc'||record.unscaled===true;wrap.querySelector('span').style.width=scale.pixels+'px';wrap.querySelector('small').textContent=fmt(scale.mm)+' · focal plane';
 }
 const request=()=>{if(!ended&&!raf)raf=requestAnimationFrame(render);};
 function orient(mode,box=allBox,keep=false){
   lastMode=mode;currentFit=box;
   let dir=[.7,-1.35,1.1],up=[0,0,1];
   if(['utah','connexus'].includes(record.kind))dir=[.7,-1.2,.9];
   if(['cylindrical-lead','altius','inspire','octrode','stentrode','nerve-cuff','flat-cuff','exposed-wire'].includes(record.kind))dir=[.55,-1.4,.52];
   if(['neuropixels','planar-probe','ultra'].includes(record.kind))dir=[.25,-1,.12];
   if(record.kind==='npx-assembly'){dir=[.23,-.22,1];up=[0,1,0];}
   if(['time4h','surface-grid','rice-ecog','nanochap-retinal','prima','argus','dust','microchannel','arc','abi541','neurocam','orion','mnis','merf','wh01a','bisc','wimagine-cranial','inbrain-gci','pressure-cavity','neo-epidural','ci1032','flex28','slimj','net50','edura','revi','chip-envelope'].includes(record.kind)){dir=[.4,-.8,1.65];up=[0,1,0];}
   if([159,253,258,260].includes(record.study))dir=[1.56,-.54,1.25];
   if(record.flat){dir=[.32,-.61,1.33];up=[0,1,0];}
   if(record.kind==='flex-isms')dir=[.16,-1,.75];
   if(mode==='front'){dir=record.flat||['time4h','npx-assembly','surface-grid','rice-ecog','nanochap-retinal','prima','argus','dust','microchannel','arc','abi541','neurocam','orion','mnis','merf','wh01a','bisc','wimagine-cranial','inbrain-gci','pressure-cavity','neo-epidural','ci1032','flex28','slimj','net50','edura','revi'].includes(record.kind)?[0,0,1]:[0,-1,0];up=dir[2]?[0,1,0]:[0,0,1];}
   if(record.kind==='time4h'&&mode==='focus'&&box.getCenter(V()).z<0)dir=[.4,-.8,-1.65];
   if(mode==='side'){dir=[1,0,0];up=record.kind==='npx-assembly'?[0,1,0]:[0,0,1];}
   if(keep){dir=camera.position.clone().sub(orbit.target).normalize().toArray();up=camera.up.toArray();}
   const pose=fitModelView({min:box.min.toArray(),max:box.max.toArray()},dir,up,camera.aspect,1.36);
   orbit.target.fromArray(pose.target);camera.up.fromArray(pose.up);camera.position.copy(orbit.target).addScaledVector(new T.Vector3(...pose.direction),Math.max(pose.distance,extent*1e-6));camera.lookAt(orbit.target);orbit.update();request();
 }
 const resize=()=>{const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();orient(lastMode,currentFit,true);};
 function reflect(){
   for(const [id,p] of reg){p.group.visible=canAnnotate(p);buttons.get(id)?.setAttribute('aria-pressed',String(p===selected));callouts.get(id).pin.setAttribute('aria-pressed',String(p===selected));}
   q('[data-inspector]').hidden=!selected;q('[data-act=isolate]').setAttribute('aria-pressed',String(isolated));q('[data-act=labels]').setAttribute('aria-pressed',String(labelled));
   if(selected){q('[data-readout]').textContent=selected.title+' · '+selected.detail;}
   if(context){const on=q('[data-act=context]').getAttribute('aria-pressed')==='true';context.object.visible=on&&!isolated;}
   request();
 }
 function select(key){const p=reg.get(key);if(!p)return;selected=p;reflect();
  // Keep a user's manually chosen view when just selecting a label. Refit only if isolated.
  if(isolated)orient('selected',displaced(p),true);else request();}
 const isUltra=record.id==='BTSD-ACAD-0056';
 const microscope=()=>{
   const api=el.ownerDocument.querySelector('iframe[data-atlas]')?.contentWindow?.instrument;
   return api?.state().id===record.id?api:null;
 };
 function ultraField(site){
   isolated=false;exploded=false;labelled=false;applyExplode();reflect();
   const box=new T.Box3();
   if(site==null)box.setFromCenterAndSize(new T.Vector3(0,0,.151),new T.Vector3(.077,.024,.302));
   else{
    const mesh=reg.get('contacts').group.children.find(o=>site>=o.geometry.userData.firstSite&&site<o.geometry.userData.firstSite+o.count);
    const matrix=new T.Matrix4();mesh.getMatrixAt(site-mesh.geometry.userData.firstSite,matrix);
    box.setFromCenterAndSize(new T.Vector3().setFromMatrixPosition(matrix),new T.Vector3(.014,.001,.014));
    status('U'+String(site).padStart(4,'0')+' centered. Pick a contact to update the microscope selection.');
   }
   orient('detail',box);
 }
 function act(mode){
  if(isUltra&&mode==='ultra-tip'){ultraField(null);return;}
  if(isUltra&&mode==='ultra-site'){const api=microscope();if(api)ultraField(api.state().chosen);else status('Choose Neuropixels Ultra in the microscope first.');return;}
  if(mode==='expand'){const on=el.classList.toggle('reg-expanded');const b=q('[data-act=expand]');b.textContent=on?'Exit expanded view':'Expand view';b.setAttribute('aria-pressed',String(on));if(on)el.scrollTop=0;requestAnimationFrame(resize);return;}
  if(['home','front','side'].includes(mode)){if(mode==='home'){if(isUltra)labelled=true;isolated=false;exploded=false;selected=null;applyExplode();reflect();status(context?.object.visible?'Assembled view restored. '+context.note:'Whole model shown in its assembled reference pose.');}orient(mode,isolated&&selected?displaced(selected):assembled());return;}
  if(mode==='in'||mode==='out'){const v=camera.position.clone().sub(orbit.target),d=T.MathUtils.clamp(v.length()*(mode==='in'?.7:1/.7),orbit.minDistance,orbit.maxDistance);camera.position.copy(orbit.target).add(v.normalize().multiplyScalar(d));orbit.update();request();return;}
  if(mode==='explode'&&parts.length>1){exploded=!exploded;isolated=false;applyExplode();if(context)q('[data-act=context]').setAttribute('aria-pressed','false');reflect();orient('exploded',assembled(),true);status(exploded?'*Components have been separated for inspection; gaps are not assembly distances or an indication of disassembly order.*':'Assembled reference pose restored.');return;}
  if(mode==='labels'){labelled=!labelled;reflect();return;}if(mode==='clear'){selected=null;isolated=false;exploded=false;applyExplode();reflect();orient('home');return;}
  if(mode==='focus'&&selected){
    if(record.kind==='time4h'&&['active','ground'].includes(selected.id)){
      const key=microscope()?.state().chosen;
      const items=selected.group.children.flatMap(m=>m.userData.instanceMap??[m.userData]).filter(x=>x.site);
      const o=items.find(x=>x.siteIndex===key)??items.find(x=>x.site===selected.lastSite)??items.find(x=>x.site===(selected.id==='active'?'L4':'GL-2-21'))??items[0];
      if(o){
        isolated=false;exploded=false;applyExplode();reflect();microscope()?.selectSite(o.site);
        const p=V().fromArray(o.centerUm).multiplyScalar(.001);
        const size=selected.id==='active'?[.24,.24,.025]:[.92,.51,.028];
        orient('focus',new T.Box3().setFromCenterAndSize(p,new T.Vector3(...size)));
        q('[data-readout]').textContent=o.site+' · '+o.terminal+' · '+o.centerUm.map(x=>+x.toFixed(3)).join(' / ')+' µm';
        status('Selected '+o.site+'. The assembled layers remain visible.');return;
      }
    }
    if(record.kind==='connexus'&&['contacts','wires'].includes(selected.id)){
      const t=cmSites()[microscope()?.state().chosen??0];
      isolated=false;exploded=false;applyExplode();reflect();
      const pos=V().fromArray(selected.id==='contacts'?t.center:t.rootUm).multiplyScalar(.001);
      orient('focus',new T.Box3().setFromCenterAndSize(pos,new T.Vector3(.26,.26,.23)));
      status(t.id+' · '+t.terminal+' · '+t.center.join(', ')+' µm at the tip. Select another site in the microscope or on the model.');
      return;
    }
    if(ptGrid&&selected.id==='contacts'){
      const mesh=selected.group.children.find(m=>m.userData.part==='pt');
      const index=microscope()?.state().chosen??selected.siteIndex??mesh.userData.instances.findIndex(o=>o.site==='r15-c15');
      const ref=mesh.userData.instances[index],matrix=gridMatrix(mesh,index);
      mesh.geometry.computeBoundingBox();
      const box=mesh.geometry.boundingBox.clone().applyMatrix4(matrix);
      const p=box.getCenter(V());p.z=box.max.z;
      isolated=false;exploded=false;applyExplode();reflect();
      const xyz=p.toArray().map(x=>Math.round(x*1000)).join(' / ');
      q('[data-readout]').textContent=ref.site+' · '+ref.terminal+' · '+xyz+' µm';
      status('PtNR floor with surrounding parylene and buried metal. Choose Whole model to return.');
      orient('focus',new T.Box3().setFromCenterAndSize(p,new T.Vector3(.061,.061,.008)));return;
    }
    const hit=choosePoint(selected)?.sample||selected.samples[0];isolated=true;reflect();status('Feature close-up: other components hidden. Choose Whole model to restore the assembly.');const box=hit.bounds.clone().translate(selected.group.position),pad=Math.max(box.getSize(V()).length()*.48,extent*1e-6);box.expandByScalar(pad);orient('focus',box,true);return;
  }
  if(mode==='isolate'&&selected){isolated=!isolated;reflect();orient('selected',isolated?displaced(selected):assembled(),true);return;}
  if(mode==='context'&&context){const b=q('[data-act=context]'),on=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(on));isolated=false;if(exploded){exploded=false;applyExplode();orient('home');}reflect();status(on?context.note:'Schematic tissue hidden. The structural model is unchanged.');}
 }
 // A short pointer tap selects the actual intersected component. Orbit and
 // two-finger gestures must never accidentally change the inspection target.
 let press=null,touches=new Set(),multiple=false;
 const onPress=e=>{touches.add(e.pointerId);if(touches.size>1)multiple=true;press=[e.clientX,e.clientY,e.pointerId];};
 const pick=e=>{const start=press,wasMulti=multiple;touches.delete(e.pointerId);if(!touches.size)multiple=false;press=null;
  if(wasMulti||e.button!==0||!start||start[2]!==e.pointerId||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
  const rect=canvas.getBoundingClientRect(),pt=new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);
  const ray=new T.Raycaster();ray.setFromCamera(pt,camera);
  const visible=parts.filter(p=>p.group.visible);const hits=ray.intersectObjects(visible.flatMap(p=>p.group.children),false);
  if(hits.length){const part=visible.find(p=>p.group===hits[0].object.parent);if(part){
    if(ptGrid&&part.id==='contacts'){
      part.siteIndex=gridIndex(hits[0].object,hits[0].instanceId);
      microscope()?.selectSite(part.siteIndex);
    }
    if(record.kind==='neuralink'&&part.id==='contacts'){
      const hit=hits[0],marks=hit.object.userData.marks;
      microscope()?.selectSite(Array.isArray(marks)?marks[hit.instanceId]:marks);
    }
    selected=part;reflect();

    const meta=hits[0].object.userData.physical?.[hits[0].instanceId];
    if(record.kind==='connexus'&&Number.isInteger(meta?.siteIndex)){
      const i=meta.siteIndex;microscope()?.selectSite(i);status('Selected site-'+i+' · T'+i+'. Use Single feature to inspect it.');return;
    }

    if(record.kind==='time4h'){
      const h=hits[0],o=h.object.userData.instanceMap?.[h.instanceId]??h.object.userData;
      if(o.site){
        part.lastSite=o.site;microscope()?.selectSite(o.site);
        q('[data-readout]').textContent=o.site+' · '+o.terminal+' · '+o.centerUm.map(x=>+x.toFixed(3)).join(' / ')+' µm';
        status('Selected '+o.site+'. Use Single feature to inspect it.');return;
      }
    }
    if(record.kind==='stentrode'){
      const h=hits[0],u=h.object.userData.instanceMap?.[h.instanceId]??h.object.userData;
      if(u.site){
        microscope()?.selectSite(u.site);
        q('[data-readout]').textContent=u.site+' · '+u.terminal+' · Atlas XYZ '+u.centerUm.map(t=>(t*.001).toFixed(3)).join(', ')+' mm';
        status('Selected '+u.site+' on the nominal scaffold.');return;
      }
    }

   if(isUltra&&part.id==='contacts'&&Number.isInteger(hits[0].instanceId)){
    const i=hits[0].object.geometry.userData.firstSite+hits[0].instanceId;
    const linked=microscope()?.locate(i);
    status('U'+String(i).padStart(4,'0')+' · row '+Math.floor(i/8)+', column '+i%8+(linked?' · microscope updated.':' · select Ultra in the microscope to link.'));
    return;
   }

   const site=hits[0].object.userData.instanceSites?.[hits[0].instanceId];
   if(site)microscope()?.selectSite(site);
   status('Selected '+part.title+(site?' · '+site:'')+'. Use Single feature or Isolate component to inspect it.');}}
 };
 canvas.addEventListener('pointerdown',onPress,{passive:true});canvas.addEventListener('pointerup',pick,{passive:true});
 canvas.addEventListener('pointercancel',e=>{press=null;touches.delete(e.pointerId);if(!touches.size)multiple=false;});
 const keydown=e=>{if(e.key==='Home'){e.preventDefault();act('home');return;}if(['=','+','-','_'].includes(e.key)){e.preventDefault();act(e.key==='-'||e.key==='_'?'out':'in');return;}
  if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();const d=camera.position.clone().sub(orbit.target);const side=camera.getWorldDirection(V()).cross(camera.up).normalize();d.applyAxisAngle(e.key==='ArrowLeft'||e.key==='ArrowRight'?camera.up:side,(e.key==='ArrowLeft'||e.key==='ArrowUp'?1:-1)*Math.PI/14);camera.position.copy(orbit.target).add(d);orbit.update();request();};
 canvas.addEventListener('keydown',keydown);canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();status('Graphics context interrupted. Reload the page to restart 3D; the component index remains available.');});
 renderer.setSize(stage.clientWidth,stage.clientHeight,false);camera.aspect=stage.clientWidth/stage.clientHeight;if(isUltra)ultraField(null);else orient('home');orbit.addEventListener('change',request);
 const obs=new ResizeObserver(resize);obs.observe(stage);render();
 return {select,act,focusCanvas:()=>canvas.focus({preventScroll:true}),dispose(){ended=true;cancelAnimationFrame(raf);obs.disconnect();orbit.dispose();geo.dispose();context?.dispose();envTarget?.dispose();freeRenderer();lines.replaceChildren();pinHost.replaceChildren();}};
}
