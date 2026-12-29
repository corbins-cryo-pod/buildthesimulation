import * as T from 'three';
import {OrbitControls} from '/vendor/three/OrbitControls.js';
import {FIXTURE,initial,reduce,receipt,restore,importSessionWithAuthority,nextSerialAction,inventory,section,projection,fit,MATERIAL} from './state.mjs';
import {loadArchivedRig,updateRig,setCutaway,nodeAction} from './rig.mjs';
import {surface} from './geometry.mjs';
import {layoutStageCallouts,screenPlaneSize} from './callouts.mjs';
const $=id=>document.getElementById(id), key='bts.instrument.13-02.geometry.v1';
let s=initial(),writer=false,lease=null,contextEpoch=0,release,renderer,scene,camera,controls,rig,macro,macroScene,physical,xrMacro,xrSection,xrMacroLabel,sectionTexture,mode='whole',dirty=true,activeRevision=-1,activeFixture='',preview=null,ext,viewReset=false,contextAvailable=true,lastSelection=null;
const palette=['#292721','#797367','#b19c80','#e8d0a9'];
function msg(text,ok=true){$('status').textContent=text;$('status').dataset.ok=String(ok);dirty=true}
function displayTheme(){if(scene){const dark=matchMedia('(prefers-color-scheme: dark)').matches;scene.background.set(dark?'#302d28':'#e3d8c5');macroScene.background.copy(scene.background);dirty=true;}paint()}
function save(next){try{localStorage.setItem(key,JSON.stringify(receipt(next)));return true}catch(e){msg('Persistence failed; state was not changed: '+e.message,false);return false}}
function dispatch(a){
 if(!contextAvailable){msg('Rendering context is unavailable; station input locked.',false);return false}
 if(!writer){msg('This session is read-only; close the other station tab or reopen with Web Locks support.',false);return false}
 const r=reduce(s,a);if(!r.ok){msg(r.reason,false);return false}
 if(!save(r.state))return false;s=r.state;preview=null;if(a.type==='cut')syncCutFields();render();msg(a.type==='cut'?'Virtual material removed; specimen revision '+s.revision+'.':'Accepted: '+a.type);return true
}
function boxFromUI(){return Object.fromEntries(['x0','x1','y0','y1','z0','z1'].map(k=>[k,$(k).valueAsNumber/2]))}
const presetBox={x0:10,x1:50,y0:0,y1:10,z0:10,z1:30};
function action(a){if(a.type==='cut')return dispatch({...a,...boxFromUI()});return dispatch(a)}
function syncCutFields(){
 const b=s.cuts.at(-1)||presetBox;
 for(const k of ['x0','x1','y0','y1','z0','z1'])$(k).value=b[k]*2;
 $('slice').value=b.y1*2-1;
}
function serial(){
 try{return dispatch(nextSerialAction(s))}
 catch(e){msg(e.message,false);return false}
}
function table(id,rows){const tbody=$(id);tbody.replaceChildren(...rows.map(row=>{const tr=document.createElement('tr');for(const v of row){const td=document.createElement('td');td.textContent=v;tr.append(td)}return tr}))}
function paint(){
 const y=(Number($('slice').value)-1)/2, pixels=section(s.cuts,y), counts=inventory(s.cuts), start=inventory([]), ctx=$('section').getContext('2d'),x0=55,y0=28,cell=8;
 ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--panel');ctx.fillRect(0,0,600,340);
 pixels.forEach((row,z)=>row.forEach((m,x)=>{ctx.fillStyle=palette[m];ctx.fillRect(x0+x*cell,y0+z*cell,cell,cell)}));
 if(preview&&y>=preview.y0&&y<preview.y1){ctx.strokeStyle='#e06a48';ctx.lineWidth=2;ctx.setLineDash([5,3]);ctx.strokeRect(x0+preview.x0*cell,y0+(30-preview.z1)*cell,(preview.x1-preview.x0)*cell,(preview.z1-preview.z0)*cell);ctx.setLineDash([])}
 ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--ink');ctx.font='15px Georgia';ctx.fillText('z 60 µm',4,18);ctx.fillText('0',35,268);ctx.fillText('x 120 µm',480,286);ctx.fillRect(55,296,80,3);ctx.fillText('20 µm',55,319);
 if(sectionTexture)sectionTexture.needsUpdate=true;
 $('slice-label').textContent=(2*y+1)+' µm';let areas=[0,0,0,0];pixels.flat().forEach(m=>areas[m]+=4);
 table('materials',MATERIAL.map((m,i)=>[m,areas[i].toLocaleString(),(counts[i]*8).toLocaleString()]));
 $('change').textContent='Material removed: '+((counts[0]-start[0])*8).toLocaleString()+' µm³ · Output revision r'+s.revision+' · '+s.cuts.length+' subtraction events';
 const p=$('plot').getContext('2d'),ink=getComputedStyle(document.documentElement).getPropertyValue('--ink'),line=getComputedStyle(document.documentElement).getPropertyValue('--line');
 p.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--panel');p.fillRect(0,0,600,340);const marks=s.custody==='mounted'&&s.drawer==='closed'?projection(s.fixture,s.pose,s.crop,s.cropWidth):[];
 const scale=Math.min(30,130/Math.max(s.cropWidth,s.crop,...marks.map(m=>Math.max(Math.abs(m.uMm),Math.abs(m.vMm)))));
 p.strokeStyle=line;p.strokeRect(300-s.cropWidth*scale,170-s.crop*scale,2*s.cropWidth*scale,2*s.crop*scale);p.beginPath();p.moveTo(25,170);p.lineTo(575,170);p.moveTo(300,20);p.lineTo(300,320);p.stroke();p.fillStyle=ink;p.font='15px Georgia';p.fillText('u (mm)',527,161);p.fillText('v (mm)',310,26);
 marks.forEach(m=>{const x=300+m.uMm*scale,y=170-m.vMm*scale;p.beginPath();p.strokeStyle=m.clipped?'#ba6041':ink;p.arc(x,y,5,0,Math.PI*2);p.stroke();p.fillText(m.id,x+8,y-7)});
 table('marks',marks.map(m=>[m.id,m.uMm.toFixed(3),m.vMm.toFixed(3),m.clipped?'Clipped':'Visible']));
}
function render(){
 $('summary').textContent=s.fixture.id+' · r'+s.revision+' · '+s.custody+' · '+s.drawer+' drawer · '+s.mode+' · nominal fit margin '+fit(s.fixture).toFixed(3)+' mm';
 $('yaw').value=s.pose.yaw;$('tilt').value=s.pose.tilt;$('crop').textContent='Crop: ±'+s.cropWidth+' mm u / ±'+s.crop+' mm v';
 $('captures').replaceChildren(...s.captures.map(c=>{const li=document.createElement('li');li.textContent='r'+c.revision+' / '+c.pose.yaw+'° / '+c.pose.tilt+'° / ±'+c.crop+' mm / '+c.markers.filter(m=>m.clipped).length+' clipped';return li}));
 $('preview-data').textContent='';paint();if(rig){syncFixture();syncSurface();drawPanel()}dirty=true
}
function previewCut(){const b={type:'cut',...boxFromUI()},r=reduce(s,b);if(!r.ok)return msg(r.reason,false);preview=b;$('preview-data').textContent='Preview: '+((inventory(r.state.cuts)[0]-inventory(s.cuts)[0])*8).toLocaleString()+' µm³ occupied material; nothing committed.';paint();msg('Preview only.');}
function syncFixture(){
 const signature=JSON.stringify(s.fixture);if(signature===activeFixture)return;activeFixture=signature;
 const q=rig.named.CouponRoot;
 physical.visible=s.fixture.widthMm>=.12&&s.fixture.lengthMm>=.08;physical.position.set(Math.min(.0018,Math.max(0,s.fixture.widthMm/2000-.00006)),0,Math.min(.002,Math.max(0,s.fixture.lengthMm/2000-.00004)));
 const nominal=signature===JSON.stringify(FIXTURE);
 for(const child of q.children)if(child!==physical)child.visible=nominal;
 if(q.userData.custom){q.remove(q.userData.custom);q.userData.custom.traverse(n=>{n.geometry?.dispose();n.material?.dispose()})}
 if(nominal){q.userData.custom=null;return}
 const group=new T.Group();group.name='CouponGeometry';q.add(group);q.userData.custom=group;
 const plate=new T.Mesh(new T.BoxGeometry(s.fixture.widthMm/1000,.001,s.fixture.lengthMm/1000),new T.MeshStandardMaterial({color:0x96938b,metalness:.25,roughness:.5}));plate.position.y=-.00051;group.add(plate);
 for(const m of s.fixture.markers){if(m.hMm>0){const post=new T.Mesh(new T.CylinderGeometry(.000067,.000067,m.hMm/1000,12),new T.MeshStandardMaterial({color:0xaaa9a6}));post.position.set(m.xMm/1000,m.hMm/2000,-m.yMm/1000);group.add(post)}const pin=new T.Mesh(new T.CylinderGeometry(.00016,.00016,.000024,12),new T.MeshStandardMaterial({color:0xc9a365,metalness:.5}));pin.position.set(m.xMm/1000,m.hMm/1000,-m.yMm/1000);group.add(pin)}
}
function syncSurface(){
 const sig=JSON.stringify(s.cuts);if(sig===activeRevision)return;activeRevision=sig;
 for(const group of [physical,macro,xrMacro])while(group.children.length){const child=group.children[0];group.remove(child);if(group===physical){child.geometry.dispose();child.material.dispose()}}
 const data=surface(s.cuts);
 for(let m=1;m<4;m++){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(data[m].vertices,3));g.setAttribute('normal',new T.Float32BufferAttribute(data[m].normals,3));const material=new T.MeshStandardMaterial({color:palette[m],roughness:.76});physical.add(new T.Mesh(g,material));macro.add(new T.Mesh(g,material));xrMacro.add(new T.Mesh(g,material))}
}
let panelCanvas,panelTexture;
function drawPanel(){if(!panelCanvas)return;const c=panelCanvas.getContext('2d');c.fillStyle='#2b2824';c.fillRect(0,0,1024,760);c.fillStyle='#e8d3aa';c.font='bold 46px Georgia';c.fillText('13-02 / GEOMETRIC LAB',32,58);c.font='30px monospace';c.fillText(s.fixture.id+' / r'+s.revision,32,108);c.fillText(s.drawer+' / '+s.custody,32,154);c.fillText(s.mode,32,200);const buttons=['ACCESS','MOUNT / RECOVER','VIRTUAL READY / VENT','HOME','PRESET REMOVE','CAPTURE','SERIAL +4 µm','SECTION +2 µm'];buttons.forEach((v,i)=>{const x=24+i%2*500,y=248+Math.floor(i/2)*117;c.strokeStyle='#d2baa0';c.strokeRect(x,y,480,98);c.fillStyle='#e8d3aa';c.font='bold 28px Georgia';c.fillText(v,x+18,y+58)});panelTexture.needsUpdate=true}
function panelAction(i){if(i===0)return dispatch({type:s.drawer==='open'?'close':'open'});if(i===1)return dispatch({type:s.custody==='mounted'?'recover':'load'});if(i===2)return dispatch({type:s.mode==='virtual-ready'?'vent':'pump'});if(i===3)return dispatch({type:'home'});if(i===4)return dispatch({type:'cut',...presetBox});if(i===5)return dispatch({type:'capture'});if(i===6)return serial();if(i===7){$('slice').value=Math.min(79,Number($('slice').value)+2);paint()}}
function setupPanel(){panelCanvas=document.createElement('canvas');panelCanvas.width=1024;panelCanvas.height=760;panelTexture=new T.CanvasTexture(panelCanvas);panelTexture.colorSpace=T.SRGBColorSpace;ext=new T.Mesh(new T.PlaneGeometry(.40,.297),new T.MeshBasicMaterial({map:panelTexture}));ext.position.set(1.09,1.13,.50);ext.name='GeometryTeachingPanel';scene.add(ext);drawPanel()}
const labels=[],stageCallouts=[];let stageLabelReport=null;
function annotation(text,position,parent,views){
 const c=document.createElement('canvas');c.width=768;c.height=150;const ctx=c.getContext('2d');ctx.fillStyle='#302d28';ctx.fillRect(0,0,768,150);ctx.strokeStyle='#dec79f';ctx.lineWidth=5;ctx.strokeRect(3,3,762,144);ctx.fillStyle='#f4e6ce';ctx.font='bold 42px Georgia';ctx.textAlign='center';ctx.fillText(text,384,65);ctx.font='27px Georgia';ctx.fillText('13-02 / geometric model',384,111);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false}));sprite.position.set(...position);sprite.scale.set(.28,.055,1);sprite.renderOrder=5;parent.add(sprite);labels.push({sprite,views});return sprite;
}
function setupLabels(){
 annotation('Drawer and access',[.14,1.25,.58],rig.named.DrawerRoot,['whole']);
 // The stage labels use actual source nodes, camera-sized callouts and leaders rather than world-size banners.
 makeStageCallout('stage','Eucentric stage',rig.named.YawRoot,[.035,0,0]);
 makeStageCallout('sem','SEM landmark',rig.named.SemLandmarkNose,[0,0,0]);
 makeStageCallout('fib','FIB landmark / 54°',rig.named.FibLandmarkNose,[0,0,0]);
 annotation('Teaching controls',[.68,1.29,.49],scene,['console']);
}
function makeStageCallout(id,text,node,anchor){
 if(!node)throw Error('Missing original stage annotation node: '+id);
 const c=document.createElement('canvas');c.width=512;c.height=96;
 const ctx=c.getContext('2d');ctx.fillStyle='#302d28';ctx.fillRect(0,0,512,96);ctx.strokeStyle='#dec79f';ctx.lineWidth=4;ctx.strokeRect(2,2,508,92);
 ctx.fillStyle='#f4e6ce';ctx.font='bold 43px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,48,490);
 const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:true,depthWrite:false,toneMapped:false}));sprite.name='StageCallout:'+id;sprite.renderOrder=5;sprite.visible=false;scene.add(sprite);
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));
 const leader=new T.Line(geometry,new T.LineBasicMaterial({color:0xdec79f,depthTest:true,depthWrite:false,toneMapped:false}));leader.name='StageLeader:'+id;leader.frustumCulled=false;leader.visible=false;scene.add(leader);
 stageCallouts.push({id,text,node,local:new T.Vector3(...anchor),sprite,leader});
}
function canvasPoint(world,width,height){
 const depth=-camera.worldToLocal(world.clone()).z,p=world.clone().project(camera);
 return {x:(p.x+1)*width/2,y:(1-p.y)*height/2,depth,inFrame:depth>camera.near&&p.z>=-1&&p.z<=1&&Math.abs(p.x)<=1&&Math.abs(p.y)<=1};
}
function paddedCouponBounds(width,height){
 // Actual named source coupon or socket bounds projected through the actual camera.
 const target=s.custody==='mounted'?rig.named.CouponRoot:rig.named.LoadingSocket;
 const b=new T.Box3().setFromObject(target),points=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
  const p=canvasPoint(new T.Vector3(x,y,z),width,height);if(p.depth>camera.near&&Number.isFinite(p.x)&&Number.isFinite(p.y))points.push(p);
 }
 const fallback={left:width*.4,right:width*.6,top:height*.4,bottom:height*.6};
 if(!points.length)return fallback;
 const b2={left:Math.max(0,Math.min(...points.map(p=>p.x))-14),right:Math.min(width,Math.max(...points.map(p=>p.x))+14),
 top:Math.max(0,Math.min(...points.map(p=>p.y))-14),bottom:Math.min(height,Math.max(...points.map(p=>p.y))+14)};
 return b2.left<b2.right&&b2.top<b2.bottom?b2:fallback;
}
function screenWorld(x,y,depth,width,height){
 const plane=screenPlaneSize({width,height,aspect:camera.aspect,fovDeg:camera.fov,depth,pixelWidth:0,pixelHeight:0});
 return camera.localToWorld(new T.Vector3((2*x/width-1)*plane.halfW,(1-2*y/height)*plane.halfH,-depth));
}
function actualSpriteBounds(sprite,width,height){
 const center=sprite.getWorldPosition(new T.Vector3()),scale=sprite.getWorldScale(new T.Vector3()),q=camera.getWorldQuaternion(new T.Quaternion()),corners=[];
 for(const x of [-.5,.5])for(const y of [-.5,.5])corners.push(canvasPoint(center.clone().add(new T.Vector3(x*scale.x,y*scale.y,0).applyQuaternion(q)),width,height));
 return {left:Math.min(...corners.map(p=>p.x)),right:Math.max(...corners.map(p=>p.x)),top:Math.min(...corners.map(p=>p.y)),bottom:Math.max(...corners.map(p=>p.y))};
}
function updateStageCallouts(){
 const canvas=$('model'),width=canvas.clientWidth,height=canvas.clientHeight;
 for(const c of stageCallouts){c.sprite.visible=false;c.leader.visible=false}
 stageLabelReport=null;
 if(mode!=='stage'||renderer.xr.isPresenting||width<100||height<80)return;
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const protectedBounds=paddedCouponBounds(width,height),anchors=stageCallouts.map(c=>{const world=c.node.localToWorld(c.local.clone());return {id:c.id,world,...canvasPoint(world,width,height)}});
 const placed=layoutStageCallouts({width,height,protectedBounds,anchors});
 for(const placement of placed){
  const c=stageCallouts.find(q=>q.id===placement.id),a=anchors.find(q=>q.id===placement.id),b=placement.box;
  // Bring only the annotation plane forward; the leader remains connected to the real world anchor.
  const depth=Math.max(camera.near*4,Math.min(a.depth*.25,.025)),size=screenPlaneSize({width,height,aspect:camera.aspect,fovDeg:camera.fov,depth,pixelWidth:b.right-b.left,pixelHeight:b.bottom-b.top});
  c.sprite.position.copy(screenWorld((b.left+b.right)/2,(b.top+b.bottom)/2,depth,width,height));c.sprite.scale.set(size.worldWidth,size.worldHeight,1);c.sprite.visible=true;
  const end=screenWorld(placement.leaderEnd.x,placement.leaderEnd.y,depth,width,height),positions=c.leader.geometry.attributes.position;
  positions.setXYZ(0,a.world.x,a.world.y,a.world.z);positions.setXYZ(1,end.x,end.y,end.z);positions.needsUpdate=true;c.leader.visible=true;
 }
 scene.updateMatrixWorld(true);
 stageLabelReport={canvas:{width,height},camera:{position:camera.getWorldPosition(new T.Vector3()).toArray(),fov:camera.fov,aspect:camera.aspect},protectedSource:s.custody==='mounted'?'CouponRoot':'LoadingSocket',protectedBounds,labels:stageCallouts.map(c=>{
  const a=anchors.find(q=>q.id===c.id),positions=c.leader.geometry.attributes.position;
  const leaderEndpoints=c.leader.visible?[0,1].map(i=>{
   const p=canvasPoint(c.leader.localToWorld(new T.Vector3().fromBufferAttribute(positions,i)),width,height);return {x:p.x,y:p.y};
  }):null;
  return {id:c.id,text:c.text,visible:c.sprite.visible,anchor:{x:a.x,y:a.y,depth:a.depth,inFrame:a.inFrame},sourceNode:c.node.name,leaderVisible:c.leader.visible,leaderEndpoints,bounds:c.sprite.visible?actualSpriteBounds(c.sprite,width,height):null};
 })};
}
const views={whole:[[2,1.55,2.98],[.3,.83,.21]],stage:[[.085,1.20,.65],[0,1.07,.57]],console:[[1.28,1.4,1.55],[.83,1.05,.47]],macro:[[.48,.36,.52],[0,.09,0]]};
function selectView(v){if(!renderer||renderer.xr.isPresenting)return;mode=v;const a=views[v];camera.position.fromArray(a[0]);controls.target.fromArray(a[1]);if(v==='stage'&&s.drawer==='closed'){camera.position.z-=.34;controls.target.z-=.34}setCutaway(rig,v==='stage');for(const l of labels)l.sprite.visible=l.views.includes(v);controls.update();updateStageCallouts();document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===v)));$('model-status').textContent=v==='macro'?'Specimen macro / 3000× display scale / geometry only':v==='stage'?'Authored chamber cutaway; access state unchanged.':'Original detailed geometry / teaching console, not OEM panel.';dirty=true}
function visible(n){for(;n;n=n.parent)if(!n.visible)return false;return true}
function pick(ray,source){
 if(mode==='macro')return;scene.updateMatrixWorld(true);
 const hit=ray.intersectObjects([rig.root,ext],true).find(h=>h.object.isMesh&&visible(h.object));if(!hit){lastSelection={source,node:null,accepted:false};return}
 if(hit.object===ext&&hit.uv){let px=hit.uv.x*1024,py=(1-hit.uv.y)*760;if(py>=248&&py<716){let col=px<512?0:1,row=Math.floor((py-248)/117);if((py-248)%117<=98){const result=panelAction(row*2+col);lastSelection={source,node:ext.name,key:row*2+col,accepted:result===true};return}}}
 const a=nodeAction(hit.object,s);let result=false;if(a?.type==='view'){selectView(mode==='stage'?'console':'stage');result=true}else if(a)result=dispatch(a);
 lastSelection={source,node:hit.object.name,action:a?.type||null,accepted:result};
}
function projectedPoints(){
 if(!rig||!camera||renderer.xr.isPresenting)return {};
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const result={};
 for(const name of ['DoorHandle','LoadingSocket','CaptureKey','PoseKey','ZeroKey','CropKey']){
   const n=rig.named[name];if(!n||!visible(n))continue;const p=n.getWorldPosition(new T.Vector3()).project(camera);result[name]={x:(p.x+1)/2,y:(1-p.y)/2,z:p.z};
 }
 return result;
}
async function setup(){
 const canvas=$('model');canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();contextAvailable=false;contextEpoch++;msg('Rendering context lost. Station input locked until restoration.',false)});canvas.addEventListener('webglcontextrestored',()=>{contextAvailable=true;contextEpoch++;msg('Rendering restored. Inspect the specimen before continuing.')});renderer=new T.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));renderer.xr.enabled=true;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 scene=new T.Scene();scene.background=new T.Color();macroScene=new T.Scene();macroScene.background=new T.Color();
 for(const sc of [scene,macroScene]){sc.add(new T.HemisphereLight(0xfff7e5,0x8c8073,2));for(const [color,intensity,pos] of [[0xffecd4,3,[1.8,3,2.7]],[0xe3eaf4,1.5,[-1.8,2.6,-1.6]]]){const l=new T.DirectionalLight(color,intensity);l.position.fromArray(pos);sc.add(l)}}
 const floor=new T.Mesh(new T.CircleGeometry(3,96),new T.MeshStandardMaterial({color:0x7f7464,roughness:.9}));floor.rotation.x=-Math.PI/2;floor.position.y=-.006;scene.add(floor);
 camera=new T.PerspectiveCamera(36,1,.0001,30);const cameraRig=new T.Group();cameraRig.add(camera);scene.add(cameraRig);controls=new OrbitControls(camera,canvas);controls.minDistance=.015;controls.maxDistance=8;controls.addEventListener('change',()=>dirty=true);
 const response=await fetch('./instrument.glb');if(!response.ok)throw Error('Archive unavailable '+response.status);rig=await loadArchivedRig(T,await response.arrayBuffer());scene.add(rig.root);physical=new T.Group();physical.name='SpecimenVolume';physical.position.set(.0018,0,.002);rig.named.CouponRoot.add(physical);macro=new T.Group();macro.scale.setScalar(3000);macroScene.add(macro);xrMacro=new T.Group();xrMacro.name='XR-MagnifiedSpecimen';xrMacro.scale.setScalar(2000);xrMacro.position.set(1.10,.78,.46);xrMacro.visible=false;scene.add(xrMacro);sectionTexture=new T.CanvasTexture($('section'));sectionTexture.colorSpace=T.SRGBColorSpace;xrSection=new T.Mesh(new T.PlaneGeometry(.40,.227),new T.MeshBasicMaterial({map:sectionTexture}));xrSection.name='XR-SyntheticSection';xrSection.position.set(1.09,1.42,.50);xrSection.visible=false;scene.add(xrSection);setupPanel();setupLabels();xrMacroLabel=annotation('Specimen / 2000×',[1.10,.99,.48],scene,[]);xrMacroLabel.visible=false;syncFixture();syncSurface();updateRig(rig,s);selectView('whole');displayTheme();
 const resize=()=>{if(renderer.xr.isPresenting)return;renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();dirty=true};new ResizeObserver(resize).observe(canvas);resize();
 const ray=new T.Raycaster();let down;
 canvas.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0)down=[e.clientX,e.clientY]});canvas.addEventListener('pointerup',e=>{if(!down)return;const old=down;down=null;if(Math.hypot(e.clientX-old[0],e.clientY-old[1])>6)return;const b=canvas.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),camera);pick(ray,'pointer')});
 for(let i=0;i<2;i++){let c=renderer.xr.getController(i);cameraRig.add(c);c.add(new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(0,0,-1)]),new T.LineBasicMaterial({color:0xe6c391})));c.addEventListener('selectstart',()=>{ray.setFromXRController(c);pick(ray,'xr')})}
 if(navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false)){const b=$('xr');b.disabled=false;b.textContent='Start XR';b.onclick=async()=>{try{if(renderer.xr.isPresenting){await renderer.xr.getSession().end();return}selectView('whole');let xr=await navigator.xr.requestSession('immersive-vr',{requiredFeatures:['local-floor'],optionalFeatures:['hand-tracking']});renderer.xr.setReferenceSpaceType('local-floor');cameraRig.position.set(0,0,1.3);controls.enabled=false;xr.addEventListener('end',()=>{cameraRig.position.set(0,0,0);controls.enabled=true;xrMacro.visible=false;xrSection.visible=false;xrMacroLabel.visible=false;b.textContent='Start XR';resize();selectView('whole')},{once:true});await renderer.xr.setSession(xr);xrMacro.visible=true;xrSection.visible=true;xrMacroLabel.visible=true;b.textContent='Exit XR'}catch(e){msg('XR could not start: '+e.message,false)}}}
 let last=0;renderer.setAnimationLoop(t=>{const a=1-Math.exp(-Math.min(.1,(t-last)/1000)*22);last=t;const moving=updateRig(rig,s,a);controls.update();if(dirty||moving||renderer.xr.isPresenting){updateStageCallouts();dirty=false;renderer.render(mode==='macro'?macroScene:scene,camera)}});
}
function download(){const b=new Blob([JSON.stringify(receipt(s),null,2)],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=s.fixture.id+'-r'+s.revision+'-crossbeam.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
function currentAuthority(){return {state:s,writer,lease,contextAvailable,contextEpoch,raw:localStorage.getItem(key)}}
async function storage(){
 try{const raw=localStorage.getItem(key);if(raw)s=restore(JSON.parse(raw));syncCutFields();render()}catch(e){msg('Saved session not loaded: '+e.message,false);return}
 if(!navigator.locks){$('storage').textContent='Web Locks unavailable: inspection only.';return}
 navigator.locks.request(key,{ifAvailable:true},async lock=>{
 if(!lock){$('storage').textContent='Read-only: another station tab owns this session.';return}
 const owned=Symbol('13-02 exclusive lease');
 try{const raw=localStorage.getItem(key);if(raw)s=restore(JSON.parse(raw));lease=owned;writer=true;syncCutFields();$('storage').textContent='This tab owns the replayable station session.';render();await new Promise(r=>release=r)}
 finally{if(lease===owned){writer=false;lease=null;release=null}}
 })
}
document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{let type=b.dataset.action;action(type==='pose'?{type,yaw:$('yaw').valueAsNumber,tilt:$('tilt').valueAsNumber}:type==='crop'?{type,halfHeight:s.crop===1.5?5:1.5,halfWidth:s.cropWidth}:{type})});
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>selectView(b.dataset.view));$('preset').onclick=()=>dispatch({type:'pose',yaw:90,tilt:60});$('serial').onclick=serial;$('preview').onclick=previewCut;$('slice').oninput=paint;$('export').onclick=download;
$('reset').onclick=()=>{if(!writer||!contextAvailable)return msg('Read-only or rendering context unavailable.',false);if(!confirm('Start a new session? Export first to retain this specimen.'))return;let n=initial();if(save(n)){s=n;preview=null;syncCutFields();render();msg('New session.')}};
$('import').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{if(f.size>500000)throw Error('Import exceeds 500 kB.');
 await importSessionWithAuthority({
 read:()=>f.text(),getAuthority:currentAuthority,
 confirm:()=>confirm('Replace this local session with imported content?'),
 commit:n=>{if(!save(n))return false;s=n;preview=null;syncCutFields();render();msg('Imported validated session/fixture.');return true}
 });
 }catch(e){msg(e.message,false)}finally{$('import').value=''}
};
addEventListener('pagehide',()=>{writer=false;lease=null;const done=release;release=null;done?.()});addEventListener('pageshow',e=>{if(e.persisted)storage()});addEventListener('storage',e=>{if(e.key===key&&!writer&&e.newValue){try{s=restore(JSON.parse(e.newValue));syncCutFields();render()}catch(err){msg('Other session did not replay: '+err.message,false)}}});matchMedia('(prefers-color-scheme: dark)').addEventListener('change',displayTheme);
render();storage();setup().catch(e=>{$('model-status').textContent='3D unavailable: '+e.message;msg('3D could not initialize. Numerical views remain available.',false)});
Object.defineProperty(window,'crossbeamStationStatus',{value:()=>({ready:!!rig,writer,contextAvailable,mode,stageCallouts:stageLabelReport,lastSelection,projectedPoints:projectedPoints(),state:receipt(s),named:rig?Object.keys(rig.named):[],model:{archive:true,physicalCalibration:false,operationQualified:false},drawerZ:rig?.named.DrawerRoot.position.z,tiltRad:rig?.named.TiltRoot.rotation.x,yawRad:rig?.named.YawRoot.rotation.y,macroTriangles:macro?.children.reduce((sum,m)=>sum+m.geometry.attributes.position.count/3,0)})});
