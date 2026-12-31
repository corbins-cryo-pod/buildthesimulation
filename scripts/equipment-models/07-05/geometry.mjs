import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import {ASSETS,SOLVER,decodeAsset} from '../../../public/equipment-prototypes/07-05/current/original-model.mjs';
import {buildRig,fixedView} from '../../../public/equipment-prototypes/07-05/current/rig.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),bytes=p=>new Uint8Array(read('public'+p)),need=(q,m)=>{if(!q)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),close=(a,b,t=1e-8)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=t);
const [d,h]=await Promise.all(['direct','history'].map(k=>decodeAsset(k,bytes(ASSETS[k].path),async b=>sha(b),async b=>new Uint8Array(gunzipSync(b)))));
import * as S from '../../../public/equipment-prototypes/07-05/current/session.mjs';
import * as O from '../../../public/equipment/07-05/graphic.mjs';
const codec=S.createCodec(O,JSON.parse(read('public/equipment/07-05/example-review.json')),{model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,masks:sha(bytes('/equipment-prototypes/07-05/current/masks.mjs')),example:sha(bytes('/equipment/07-05/example-review.json')),interaction:sha(bytes('/equipment/07-05/xr.json'))});
const rig=buildRig(T,d,h);const raster={width:608,height:400,id:'s3mask-raster'};rig.addGraphic(raster);const rootNames={direct:'Original_S3_direct',history:'Original_S3_history'},views={direct:['whole','front','rear','side','top','microscope','controller','detached'],history:['whole','front','rear','side','top']},fractions=[.08,.185,.29,.395,.5,.605,.71,.815,.92];
function matte32(theme){const c=new T.Color(theme==='dark'?'#302f2d':'#e8dfce'),v=c.getRGB({r:0,g:0,b:0},T.SRGBColorSpace);return [Math.fround(v.r),Math.fround(v.g),Math.fround(v.b),1]}

const attr=a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
function roster(asset){const arr=[];(asset==='direct'?rig.direct:rig.historical).root.traverse(o=>{
 if(!o.isMesh||!visible(o))return;const g=o.geometry,m=o.material;arr.push({name:o.name,parent:o.parent.name,uuid:o.uuid,matrix:o.matrixWorld.elements.slice(),position:attr(g.attributes.position),index:attr(g.index),normal:attr(g.attributes.normal),uv:attr(g.attributes.uv),material:{name:m.name??'',color:m.color?.toArray()??null,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,flatShading:m.flatShading??false,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height,sourceCanvas:m.map.image===raster,sourceCanvasId:m.map.image.id??null}:null}})
});return arr}
function fixed(asset,view,host){
 need(Number.isFinite(host.width)&&Number.isFinite(host.height)&&host.width>0&&host.height>0&&Number.isInteger(host.clientWidth)&&Number.isInteger(host.clientHeight),'separate real CSS and client host domains');
 const f=fixedView(asset,view),ratio=host.width/host.height,w=Math.max(f.width,f.height*ratio),camera=new T.OrthographicCamera(-w/2,w/2,w/ratio/2,-w/ratio/2,f.near,f.far),orbit=new OrbitControls(camera,null);
 camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=10;camera.zoom=1;camera.updateProjectionMatrix();orbit.update();camera.updateMatrixWorld(true);return camera
}
function setup(s,g,view,theme,raw){
 need(s&&views[s.asset]?.includes(view)&&['light','dark'].includes(theme)&&s.raw===raw&&s.rendererCanvas===true,'exact actual source role');
 need(g.canvas.width>0&&g.canvas.height>0&&Number.isInteger(g.canvas.clientWidth)&&Number.isInteger(g.canvas.clientHeight)&&g.canvas.clientWidth>0&&g.canvas.clientHeight>0&&g.viewport.length===3,'native geometry');
 if(g.scroll){const [sx,sy,doc,body,client,bodyClient]=g.scroll;need(g.scroll.length===6&&sx===0&&Number.isInteger(client)&&Number.isInteger(bodyClient)&&doc<=client&&body<=bodyClient&&bodyClient<=client&&g.canvas.x>=-.5&&g.canvas.x+g.canvas.width<=client+.5,'exact native client gutter/scroll and full canvas bounds')}
 const pixelRatio=Math.min(g.viewport[2]||1,1.5),backing=[Math.floor(g.canvas.clientWidth*pixelRatio),Math.floor(g.canvas.clientHeight*pixelRatio)];
 need(same(s.backing,backing)&&same(s.framebuffer,s.backing)&&same(s.glViewport,[0,0,...s.framebuffer]),'integer native client backing vs GL framebuffer and viewport; separate PNG crop');
 need(s.zoom===1&&s.nativeMatte===({'light':'#e8dfce','dark':'#302f2d'}[theme]),'fixed camera/theme');
 const cam=fixed(s.asset,view,g.canvas);need(close(cam.matrixWorld.elements,s.camera)&&close(cam.projectionMatrix.elements,s.projection),'exact fixed metric camera from fractional host CSS rect, not backing/client');
 rig.selectAsset(s.asset);codec.parseRaw(raw);
 const expectedVisibility=rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()}));
 need(same(expectedVisibility,s.visibility)&&s.visibility.filter(x=>x.visible).length===1&&s.visibility.find(x=>x.visible).name===rootNames[s.asset],'exact documentary exclusive visibility');
 if(s.product){const f=fixedView(s.asset,view),field=Math.max(f.width,f.height*g.canvas.width/g.canvas.height);need(s.product.asset===s.asset&&s.product.view===view&&s.product.raw===raw&&s.product.authority===true&&close(s.product.camera,s.camera)&&close(s.product.projection,s.projection)&&close(s.product.worldInverse,cam.matrixWorldInverse.elements)&&same(s.product.bounds,rig.sourceBounds)&&Math.abs(s.product.fieldWidth-field)<1e-12&&same([...s.product.source].sort((a,b)=>a.uuid.localeCompare(b.uuid)),s.roster.map(x=>({uuid:x.uuid,name:x.name})).sort((a,b)=>a.uuid.localeCompare(b.uuid))),'exact product read-only inspection, field and source owner corroboration');}
 const expected=roster(s.asset),actual=s.roster;need(actual.length===expected.length&&new Set(actual.map(x=>x.uuid)).size===actual.length&&actual.every(x=>typeof x.uuid==='string'&&/^[a-f0-9-]{36}$/.test(x.uuid)),'exact native mesh roster and unique UUIDs');
 const owners=new Map();
 for(let i=0;i<expected.length;i++){const a=actual[i],b=expected[i];need(a.name===b.name&&a.parent===b.parent&&close(a.matrix,b.matrix),'exact native matrix/name owner');for(const k of ['position','index','normal','uv'])need(same(a[k],b[k]),'exact native geometry '+k+' '+a.name);need(same(a.material,b.material),'exact native material / historical original texture '+a.name);owners.set(b.uuid,a.uuid)}
 cam.matrixWorld.fromArray(s.camera);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.projectionMatrix.fromArray(s.projection);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 return {s,g,cam,owners,raw,view,theme}
}
function reciprocal(w,x,y,hit){
 const b=w.g.canvas;need(Number.isFinite(x)&&Number.isFinite(y)&&x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height,'actual fractional CSS ray bounds');
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),w.cam);const q=rig.nearest(ray);
 need(!!hit===!!q,'actual nearest owned presence');if(!q)return null;
 const mesh=[...(w.s.asset==='direct'?rig.direct:rig.historical).tags].find(([m])=>m.uuid===q.sourceUUID)?.[0];need(mesh&&w.owners.get(q.sourceUUID)===hit.uuid&&hit.asset===q.asset&&hit.name===mesh.name&&hit.parent===mesh.parent.name&&hit.faceIndex===q.faceIndex&&close(hit.point,q.world,1e-7)&&Math.abs(hit.distance-q.distance)<=1e-7,'actual reciprocal nearest source geometry/owner/world');
 return {asset:q.asset,source:q.source,authored:q.authored,node:q.nodeIndex,primitive:q.primitive,name:q.originalName,action:q.action,value:q.value,faceIndex:q.faceIndex,nativeUUID:hit.uuid}
}
function image(row){if(row.native)need(row.geometry.scroll&&row.scene.product&&row.afterScene.product,'actual product inspection source geometry present');const w=setup(row.scene,row.geometry,row.view,row.theme,row.snapshot.raw),b=w.g.canvas,[bw,bh]=row.bitmap;need(Number.isInteger(bw)&&Number.isInteger(bh)&&bw>0&&bh>0&&row.samples.length===81,'exact PNG geometry roster');
 const hit=row.samples.map((q,i)=>{const px=Math.round(fractions[i%9]*(bw-1)),py=Math.round(fractions[Math.floor(i/9)]*(bh-1));need(q.px===px&&q.py===py&&q.owner==='s3mask-model'&&Math.abs(q.cx-(b.x+(px+.5)/bw*b.width))<=1e-8&&Math.abs(q.cy-(b.y+(py+.5)/bh*b.height))<=1e-8,'exact native pixel sample and fractional CSS geometry');return reciprocal(w,q.cx,q.cy,q.hit)});
 return {name:row.name,asset:w.s.asset,view:w.view,theme:w.theme,raw:w.raw,sourceCount:w.s.roster.length,expectedClear:matte32(w.theme),samples:hit}
}
function action(row){
 need(row.geometry.scroll&&row.scene.product&&row.afterScene.product,'actual product inspection source geometry present');const w=setup(row.scene,row.geometry,row.view,row.theme,row.before.raw),a=reciprocal(w,row.x,row.y,row.hit);
 need(a?.source===true&&a.asset==='direct'&&[77,78,79,84,85,86].includes(a.node)&&a.primitive===0&&a.action==='review'&&a.value===row.action,'exact original actionable detached reader key or lettering');
 // State change moves the independent block, not the source switch. Reopen the
 // post-render native scene and require reciprocal same source-hit UUID.
 const u=setup(row.afterScene,row.afterGeometry,row.view,row.theme,row.after.raw),b=reciprocal(u,row.x,row.y,row.afterHit);need(b?.nativeUUID===a.nativeUUID&&b.node===a.node&&b.action===a.action&&b.value===a.value,'same original source switch after native action');
 return {name:row.name,hit:a,afterHit:b}
}
function initialAction(row){const w=setup(row.beforeScene,row.geometry,'detached',row.before.theme,row.before.raw);need(row.beforeScene.product,'actual source inspection witness');const hit=reciprocal(w,...row.point,row.hit);need(hit?.asset==='direct'&&hit.source===true&&[78,85].includes(hit.node)&&hit.primitive===0&&hit.action==='review'&&hit.value==='B','exact native original initial B key');return{name:row.name,hit}}
function plaqueProof(w,anchor,uuid,plaque){
 const n=new T.Vector3(...anchor).project(w.cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),w.cam);const h=rig.nearest(ray);
 need(!plaque.hidden&&h&&w.owners.get(h.sourceUUID)===uuid&&close(h.world,anchor,1e-6)&&plaque.text===h.label,'actual exact native world-anchored passive label');
 const x=(n.x+1)*w.g.host.width/2,y=(1-n.y)*w.g.host.height/2,L=Math.max(4,Math.min(w.g.host.width-plaque.width-4,x-plaque.width/2)),T0=Math.max(4,Math.min(w.g.host.height-plaque.height-4,y-plaque.height-7));
 need(Math.abs(parseFloat(plaque.left)-L)<.05&&Math.abs(parseFloat(plaque.top)-T0)<.05,'actual source label projected CSS position');
 return {left:L,top:T0,uuid}
}
function viewportProof(actions){
 const r=actions.find(x=>x.kind==='passive-selection');if(!r)return [];
 const w=setup(r.beforeScene,r.geometry,'whole',r.before.theme,r.before.raw),q=reciprocal(w,r.x,r.y,r.hit);need(q?.source===true&&q.asset==='direct'&&q.action===null,'exact native original passive selection')
 const a=plaqueProof(w,r.hit.point,r.hit.uuid,r.plaque),out=[{name:r.name,asset:q.asset,node:q.node,hitUUID:q.nativeUUID,plaque:a}];
 for(const v of actions.filter(x=>x.kind==='viewport-external')){
  const e=v.receipt;
  if(v.name==='viewport-zero'){need(e.requested.canvas.width===0&&e.requested.canvas.height===0&&e.after.viewportState==='parked'&&e.afterPlaque.hidden===true&&v.afterScene.product===null,'actual zero extent and no product scene projection');out.push({name:v.name,parked:true});continue}
  const s=v.afterScene,j=setup(s,e.afterGeometry,'whole',v.after.theme,v.after.raw);need(s.product&&s.product.fieldWidth===Math.max(1.64,.86*e.afterGeometry.canvas.width/e.afterGeometry.canvas.height),'actual live exact native field');
  out.push({name:v.name,fieldWidth:s.product.fieldWidth,plaque:plaqueProof(j,r.hit.point,r.hit.uuid,e.afterPlaque),backing:s.backing});
 }
 return out
}
if(process.argv[2]==='--selftest'){
 const g={host:{clientWidth:701,clientHeight:527,width:702.25,height:528.5},canvas:{x:17.375,y:10.25,width:702.25,height:528.5,clientWidth:702,clientHeight:529},viewport:[1000,900,1],scroll:[0,0,985,985,985,985]};
 const cam=fixed('direct','detached',g.canvas);rig.selectAsset('direct');
 const actual=roster('direct'),s={asset:'direct',visibility:rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),raw:null,camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),zoom:1,backing:[702,529],framebuffer:[702,529],glViewport:[0,0,702,529],nativeMatte:'#e8dfce',rendererCanvas:true,roster:actual};
 function nativeHit(x,y){const b=g.canvas,r=new T.Raycaster();r.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),cam);const q=rig.nearest(r);if(!q)return null;const m=[...rig.direct.tags.keys()].find(o=>o.uuid===q.sourceUUID);return{asset:'direct',name:m.name,parent:m.parent.name,uuid:m.uuid,faceIndex:q.faceIndex,point:q.world,distance:q.distance}}
 const w=setup(s,g,'detached','light',null),p=new T.Vector3(.724,.137,.1775).project(cam),x=g.canvas.x+(p.x+1)*g.canvas.width/2,y=g.canvas.y+(1-p.y)*g.canvas.height/2,hit=nativeHit(x,y);
 need(reciprocal(w,x,y,hit)?.action==='review','positive modeled reciprocal panel');
 const bw=702,bh=529,samples=fractions.flatMap(fy=>fractions.map(fx=>{const px=Math.round(fx*(bw-1)),py=Math.round(fy*(bh-1)),cx=g.canvas.x+(px+.5)/bw*g.canvas.width,cy=g.canvas.y+(py+.5)/bh*g.canvas.height;return{px,py,cx,cy,owner:'s3mask-model',hit:nativeHit(cx,cy)}}));
 const row={name:'fractional modeled',scene:s,geometry:g,view:'detached',theme:'light',snapshot:{raw:null},bitmap:[bw,bh],samples};need(image(row).samples.length===81,'fractional domain modeled reciprocal grid');
 const integral={...g,host:{...g.host,width:g.host.clientWidth,height:g.host.clientHeight},canvas:{...g.canvas,width:g.host.clientWidth,height:g.host.clientHeight,clientWidth:g.host.clientWidth,clientHeight:g.host.clientHeight,x:0,y:0}},ic=fixed('direct','detached',integral.host),si={...s,camera:ic.matrixWorld.elements.slice(),projection:ic.projectionMatrix.elements.slice(),backing:[701,527],framebuffer:[701,527],glViewport:[0,0,701,527]};need(setup(si,integral,'detached','light',null).s.backing[0]===701,'integral client/CSS control');
 const wrong=fixed('direct','detached',{...g.canvas,width:g.canvas.clientWidth,height:g.canvas.clientHeight});
 const tests=[
 ()=>setup({...s,projection:wrong.projectionMatrix.elements.slice()},g,'detached','light',null),
 ()=>image({...row,samples:samples.map(q=>({...q,cx:g.canvas.x+(q.px+.5)/bw*g.canvas.clientWidth,cy:g.canvas.y+(q.py+.5)/bh*g.canvas.clientHeight}))}),
 ()=>setup({...s,framebuffer:[702,527]},g,'detached','light',null),
 ()=>setup({...s,glViewport:[0,0,700,527]},g,'detached','light',null), ()=>setup({...s,projection:s.projection.map((v,i)=>i===0?v+.002:v)},g,'detached','light',null),
 ()=>setup(s,{...g,canvas:{...g.canvas,clientWidth:g.canvas.width}},'detached','light',null),
 ()=>setup({...s,backing:[703,528]},g,'detached','light',null),
 ()=>setup({...s,roster:s.roster.slice(1)},g,'detached','light',null),
 ()=>setup({...s,roster:s.roster.map((m,i)=>i===0?{...m,position:{...m.position,sha256:'0'.repeat(64)}}:m)},g,'detached','light',null),
 ()=>setup({...s,visibility:s.visibility.map(m=>({...m,visible:true}))},g,'detached','light',null),
 ()=>reciprocal(w,x,y,{...hit,uuid:'00000000-0000-4000-8000-000000000000'}),
 ()=>reciprocal(w,x,y,{...hit,point:hit.point.map(v=>v+.001)}),
 ()=>reciprocal(w,x,y,{...hit,faceIndex:hit.faceIndex+1}),
 ()=>reciprocal(w,x,y,null),
 ()=>reciprocal(w,g.canvas.x-1,y,hit)];
 // Exact original passive display overlay cannot be dropped or relabeled.
 const oldPose=s.roster,raw=codec.appendRaw(null,{action:'review',value:'U'}),sameScene={...s,raw};need(setup(sameScene,g,'detached','light',raw).s.roster.length===86,'original geometry remains unchanged by review');
 tests.push(()=>setup({...sameScene,roster:oldPose.filter(x=>x.name!=='Original detached graphic display overlay')},g,'detached','light',raw));tests.push(()=>setup(s,{...g,scroll:[0,0,996,985,985,985]},'detached','light',null),()=>setup(s,{...g,scroll:[1,0,985,985,985,985]},'detached','light',null));
 let negative=0;for(const f of tests){try{f()}catch{negative++;continue}throw Error('modeled invalid native geometry accepted')};console.log(JSON.stringify({scope:'modeled CPU source/ray evidence only',positive:4,negative}));
}else{
 const folder=process.argv[2],images=JSON.parse(read(folder+'/images.json')),rays=JSON.parse(read(folder+'/rays.json')),actions=JSON.parse(read(folder+'/actions.json'));console.log(JSON.stringify({images:images.filter(x=>x.kind==='model').map(image),rays:rays.map(action),initials:actions.filter(x=>['pointer-inert','focus-departure','synthetic-blur'].includes(x.kind)).map(initialAction),viewport:viewportProof(actions)}));
}
