import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import {ASSETS,SOLVER,decodeAsset} from '../../../public/equipment-prototypes/07-06/current/original-model.mjs';
import {buildRig,fixedView} from '../../../public/equipment-prototypes/07-06/current/rig.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),bytes=p=>new Uint8Array(read('public'+p)),need=(q,m)=>{if(!q)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),close=(a,b,t=1e-8)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=t);
const [d,h]=await Promise.all(['direct','history'].map(k=>decodeAsset(k,bytes(ASSETS[k].path),async b=>sha(b),async b=>new Uint8Array(gunzipSync(b)))));
import * as S from '../../../public/equipment-prototypes/07-06/current/session.mjs';
import * as O from '../../../public/equipment/07-06/solver.mjs';
const codec=S.createCodec(O,{model:ASSETS.direct.sha256,history:ASSETS.history.sha256,solver:SOLVER.sha256,example:sha(bytes('/equipment/07-06/diagram-example.json')),interaction:sha(bytes('/equipment/07-06/xr-manifest.json'))});
const rig=buildRig(T,d,h,new T.Texture({width:660,height:450}),()=>new T.Texture({width:128,height:96})),rootNames={direct:'Original_Eppendorf5810R_direct',history:'Original_Eppendorf5810R_history',teaching:'Independent dimensionless rotor illustration'},views={direct:['whole','front','rear','side','top','detail','monitor'],history:['whole','front','rear','side','top','detail'],teaching:['whole','top']},fractions=[.08,.185,.29,.395,.5,.605,.71,.815,.92],edgeX=[.005,.02,.05],edgeY=[.90,.95,.98];
const samplePairs=(asset,view)=>[...fractions.flatMap(y=>fractions.map(x=>[x,y])),...(['direct','history'].includes(asset)&&view==='detail'?edgeY.flatMap(y=>edgeX.map(x=>[x,y])):[])];
function matte32(theme){const c=new T.Color(theme==='dark'?'#302f2d':'#e8dfce'),v=c.getRGB({r:0,g:0,b:0},T.SRGBColorSpace);return [Math.fround(v.r),Math.fround(v.g),Math.fround(v.b),1]}

const attr=a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
function roster(asset){const arr=[];(asset==='direct'?rig.direct.root:asset==='history'?rig.historical.root:rig.diagram).traverse(o=>{
 if(!o.isMesh||!visible(o))return;const g=o.geometry,m=o.material;arr.push({name:o.name,parent:o.parent.name,uuid:o.uuid,matrix:o.matrixWorld.elements.slice(),position:attr(g.attributes.position),index:attr(g.index),normal:attr(g.attributes.normal),uv:attr(g.attributes.uv),material:{name:m.name??'',color:m.color?.toArray()??null,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,flatShading:m.flatShading??false,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height}:null}})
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
 rig.selectAsset(s.asset);rig.refresh(codec.report(codec.parseRaw(raw).state));
 const expectedVisibility=rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()}));
 need(same(expectedVisibility,s.visibility)&&s.visibility.filter(x=>x.visible).length===1&&s.visibility.find(x=>x.visible).name===rootNames[s.asset],'exact documentary exclusive visibility');

 const expected=roster(s.asset),actual=s.roster;need(actual.length===expected.length&&new Set(actual.map(x=>x.uuid)).size===actual.length&&actual.every(x=>typeof x.uuid==='string'&&/^[a-f0-9-]{36}$/.test(x.uuid)),'exact native mesh roster and unique UUIDs');
 const owners=new Map();
 for(let i=0;i<expected.length;i++){const a=actual[i],b=expected[i];need(a.name===b.name&&a.parent===b.parent&&close(a.matrix,b.matrix),'exact native matrix/name owner');for(const k of ['position','index','normal','uv'])need(same(a[k],b[k]),'exact native geometry '+k+' '+a.name);const ma={...a.material},mb={...b.material};if(ma.texture){need(mb.texture&&ma.texture.width===mb.texture.width&&ma.texture.height===mb.texture.height&&(!s.product||/^[a-f0-9]{64}$/.test(ma.texture.sha256)),'exact native authored canvas size and pixel digest');ma.texture={width:ma.texture.width,height:ma.texture.height}}need(same(ma,mb),'exact native material / historical original texture '+a.name);owners.set(b.uuid,a.uuid)}
 if(s.product){
  const f=fixedView(s.asset,view),field=Math.max(f.width,f.height*(g.canvas.width/g.canvas.height)),tags=rig.meshes[s.asset],source=s.product.source,visibleUUIDs=new Set(actual.map(x=>x.uuid)),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  need(s.product.asset===s.asset&&s.product.view===view&&s.product.raw===raw&&s.product.authority===true&&close(s.product.camera,s.camera)&&close(s.product.projection,s.projection)&&close(s.product.worldInverse,cam.matrixWorldInverse.elements)&&same(s.product.bounds,rig.sourceBounds)&&s.product.fieldWidth===field,'exact product read-only inspection field/camera/state');
  need(Array.isArray(source)&&source.length===tags.length&&new Set(source.map(x=>x.uuid)).size===source.length,'exact native product insertion-order source roster');
  for(let i=0;i<tags.length;i++){const m=tags[i],a=source[i];need(a&&Object.keys(a).sort().join(',')==='name,uuid,visible'&&a.name===m.name&&typeof a.visible==='boolean'&&a.visible===m.visible&&typeof a.uuid==='string'&&uuid.test(a.uuid),'exact source rig tag insertion order, local visibility and native UUID');
   if(visible(m))need(a.visible===true&&owners.get(m.uuid)===a.uuid&&visibleUUIDs.has(a.uuid),'exact visible source tag UUID joined to independently verified native scene traversal');
   else need(!owners.has(m.uuid)&&!visibleUUIDs.has(a.uuid),'invisible source tag exact local visibility and unique UUID disjoint from visible scene');
  }
  need(source.filter(x=>x.visible).length===actual.length,'complete visible source membership without aliases');
 }
 cam.matrixWorld.fromArray(s.camera);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.projectionMatrix.fromArray(s.projection);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 return {s,g,cam,owners,raw,view,theme}
}
function reciprocal(w,x,y,hit){
 const b=w.g.canvas;need(Number.isFinite(x)&&Number.isFinite(y)&&x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height,'actual fractional CSS ray bounds');
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),w.cam);const q=rig.nearest(ray);
 need(!!hit===!!q,'actual nearest owned presence');if(!q)return null;
 const mesh=rig.meshes[w.s.asset].find(m=>m.uuid===q.sourceUUID);need(mesh&&w.owners.get(q.sourceUUID)===hit.uuid&&hit.asset===q.asset&&hit.name===mesh.name&&hit.parent===mesh.parent.name&&hit.faceIndex===q.faceIndex&&close(hit.point,q.world,1e-7)&&Math.abs(hit.distance-q.distance)<=1e-7,'actual reciprocal nearest source geometry/owner/world');
 return {asset:q.asset,source:q.source,authored:q.authored,node:q.nodeIndex,primitive:q.primitive,name:q.originalName,action:q.action,faceIndex:q.faceIndex,nativeUUID:hit.uuid}
}
function image(row){if(row.native)need(row.geometry.scroll&&row.scene.product&&row.afterScene.product,'actual product inspection source geometry present');const w=setup(row.scene,row.geometry,row.view,row.theme,row.snapshot.raw),b=w.g.canvas,[bw,bh]=row.bitmap;need(Number.isInteger(bw)&&Number.isInteger(bh)&&bw>0&&bh>0&&row.samples.length===samplePairs(w.s.asset,row.view).length,'exact PNG geometry roster');
 const hit=row.samples.map((q,i)=>{const [fx,fy]=samplePairs(w.s.asset,row.view)[i],px=Math.round(fx*(bw-1)),py=Math.round(fy*(bh-1));need(q.px===px&&q.py===py&&q.owner==='ep0706-model'&&Math.abs(q.cx-(b.x+(px+.5)/bw*b.width))<=1e-8&&Math.abs(q.cy-(b.y+(py+.5)/bh*b.height))<=1e-8,'exact native pixel sample and fractional CSS geometry');return reciprocal(w,q.cx,q.cy,q.hit)});
 return {name:row.name,asset:w.s.asset,view:w.view,theme:w.theme,raw:w.raw,sourceCount:w.s.roster.length,expectedClear:matte32(w.theme),samples:hit}
}
function ownerHit(a,asset,action){const slot=['cycleE','cycleN','cycleW','cycleS'].indexOf(action);return !!a&&a.asset===asset&&a.action===action&&(asset==='direct'?a.source===true&&!a.authored&&a.node===43&&a.primitive===0&&a.name==='detached_statics_badge':asset==='teaching'&&slot>=0&&!a.source&&a.authored===true&&a.node===slot&&a.primitive===null&&a.name===action.slice(5)+' virtual mass pad')}
function productHit(q,hit){return q&&q.asset===hit.asset&&q.source===hit.source&&q.authored===hit.authored&&q.nodeIndex===hit.node&&q.primitive===hit.primitive&&q.originalName===hit.name&&q.action===hit.action&&q.faceIndex===hit.faceIndex&&q.sourceUUID===hit.nativeUUID}
function action(row){
 need(row.geometry.scroll&&row.scene.product&&row.afterScene.product,'actual product inspection source geometry present');const w=setup(row.scene,row.geometry,row.view,row.theme,row.before.raw),a=reciprocal(w,row.x,row.y,row.hit);
 need(ownerHit(a,w.s.asset,row.action)&&productHit(row.productHit,a),'exact native original badge or separate authored carrier action, product and independent native ray agree');
 const u=setup(row.afterScene,row.afterGeometry,row.view,row.theme,row.after.raw),b=reciprocal(u,row.x,row.y,row.afterHit);need(ownerHit(b,w.s.asset,row.action)&&b.nativeUUID===a.nativeUUID&&productHit(row.afterProductHit,b),'same exact native source switch or authored pad after action');
 return {name:row.name,hit:a,afterHit:b}
}
function initialAction(row){const w=setup(row.beforeScene,row.geometry,'monitor',row.before.theme,row.before.raw);need(row.beforeScene.product,'actual source inspection witness');const hit=reciprocal(w,...row.point,row.hit);need(ownerHit(hit,'direct','cycle'),'exact native original initial detached badge ray');return{name:row.name,hit}}
function plaqueProof(w,anchor,uuid,plaque){
 const n=new T.Vector3(...anchor).project(w.cam),ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(n.x,n.y),w.cam);const h=rig.nearest(ray);
 need(!plaque.hidden&&h&&w.owners.get(h.sourceUUID)===uuid&&close(h.world,anchor,1e-6)&&plaque.text===h.label,'actual exact native world-anchored passive label');
 const x=(n.x+1)*w.g.host.width/2,y=(1-n.y)*w.g.host.height/2,L=Math.max(4,Math.min(w.g.host.width-plaque.width-4,x-plaque.width/2)),T0=Math.max(4,Math.min(w.g.host.height-plaque.height-4,y-plaque.height-7));
 need(Math.abs(parseFloat(plaque.left)-L)<.05&&Math.abs(parseFloat(plaque.top)-T0)<.05,'actual source label projected CSS position');
 return {left:L,top:T0,uuid}
}
// Exact source evaluation order: the source computes aspect from the CSS
// rect first and then multiplies its fixed minimum height. Native IEEE-754
// equality is retained, including a one-ULP difference from reassociation.
function exactViewportField(asset,canvas,product){
 const f=fixedView(asset,'whole'),field=Math.max(f.width,f.height*(canvas.width/canvas.height));
 need(product&&product.fieldWidth===field,'actual live exact native field');return field
}
function viewportProof(actions){
 const r=actions.find(x=>x.kind==='passive-selection');if(!r)return [];
 const w=setup(r.beforeScene,r.geometry,'whole',r.before.theme,r.before.raw),q=reciprocal(w,r.x,r.y,r.hit);need(q?.source===true&&q.asset==='direct'&&q.action===null,'exact native original passive selection')
 const a=plaqueProof(w,r.hit.point,r.hit.uuid,r.plaque),out=[{name:r.name,asset:q.asset,node:q.node,hitUUID:q.nativeUUID,plaque:a}];
 for(const v of actions.filter(x=>x.kind==='viewport-external')){
  const e=v.receipt;
  if(v.name==='viewport-zero'){need(e.requested.canvas.width===0&&e.requested.canvas.height===0&&e.after.viewportState==='parked'&&e.afterPlaque.hidden===true&&v.afterScene.product===null,'actual zero extent and no product scene projection');out.push({name:v.name,parked:true});continue}
  const s=v.afterScene,j=setup(s,e.afterGeometry,'whole',v.after.theme,v.after.raw);exactViewportField(s.asset,e.afterGeometry.canvas,s.product);
  out.push({name:v.name,fieldWidth:s.product.fieldWidth,plaque:plaqueProof(j,r.hit.point,r.hit.uuid,e.afterPlaque),backing:s.backing});
 }
 return out
}
if(process.argv[2]==='--selftest'){
 const g={host:{clientWidth:701,clientHeight:527,width:702.25,height:528.5},canvas:{x:17.375,y:10.25,width:702.25,height:528.5,clientWidth:702,clientHeight:529},viewport:[1000,900,1],scroll:[0,0,985,985,985,985]};
 const cam=fixed('direct','monitor',g.canvas);rig.selectAsset('direct');
 rig.refresh(codec.report(codec.parseRaw(null).state));const actual=roster('direct'),s={asset:'direct',visibility:rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),raw:null,camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),zoom:1,backing:[702,529],framebuffer:[702,529],glViewport:[0,0,702,529],nativeMatte:'#e8dfce',rendererCanvas:true,roster:actual};
 function nativeHit(x,y){const b=g.canvas,r=new T.Raycaster();r.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),cam);const q=rig.nearest(r);if(!q)return null;const m=[...rig.direct.tags.keys()].find(o=>o.uuid===q.sourceUUID);return{asset:'direct',name:m.name,parent:m.parent.name,uuid:m.uuid,faceIndex:q.faceIndex,point:q.world,distance:q.distance}}
 const w=setup(s,g,'monitor','light',null),p=new T.Vector3(.614,.053,.126).project(cam),x=g.canvas.x+(p.x+1)*g.canvas.width/2,y=g.canvas.y+(1-p.y)*g.canvas.height/2,hit=nativeHit(x,y);
 need(reciprocal(w,x,y,hit)?.action==='cycle','positive modeled reciprocal panel');
 const bw=702,bh=529,samples=fractions.flatMap(fy=>fractions.map(fx=>{const px=Math.round(fx*(bw-1)),py=Math.round(fy*(bh-1)),cx=g.canvas.x+(px+.5)/bw*g.canvas.width,cy=g.canvas.y+(py+.5)/bh*g.canvas.height;return{px,py,cx,cy,owner:'ep0706-model',hit:nativeHit(cx,cy)}}));
 const row={name:'fractional modeled',scene:s,geometry:g,view:'monitor',theme:'light',snapshot:{raw:null},bitmap:[bw,bh],samples};need(image(row).samples.length===81,'fractional domain modeled reciprocal grid');
 const integral={...g,host:{...g.host,width:g.host.clientWidth,height:g.host.clientHeight},canvas:{...g.canvas,width:g.host.clientWidth,height:g.host.clientHeight,clientWidth:g.host.clientWidth,clientHeight:g.host.clientHeight,x:0,y:0}},ic=fixed('direct','monitor',integral.host),si={...s,camera:ic.matrixWorld.elements.slice(),projection:ic.projectionMatrix.elements.slice(),backing:[701,527],framebuffer:[701,527],glViewport:[0,0,701,527]};need(setup(si,integral,'monitor','light',null).s.backing[0]===701,'integral client/CSS control');
 const wrong=fixed('direct','monitor',{...g.canvas,width:g.canvas.clientWidth,height:g.canvas.clientHeight});
 const wide={width:1200,height:400},sourceWide=fixedView('direct','whole'),wideField=Math.max(sourceWide.width,sourceWide.height*(wide.width/wide.height));
 need(wideField===2.07&&exactViewportField('direct',wide,{fieldWidth:wideField})===wideField,'actual-shaped 1200×400 exact source field');
 const tests=[
 ()=>exactViewportField('direct',wide,{fieldWidth:wideField+.0001}),
 ()=>setup({...s,projection:wrong.projectionMatrix.elements.slice()},g,'monitor','light',null),
 ()=>image({...row,samples:samples.map(q=>({...q,cx:g.canvas.x+(q.px+.5)/bw*g.canvas.clientWidth,cy:g.canvas.y+(q.py+.5)/bh*g.canvas.clientHeight}))}),
 ()=>setup({...s,framebuffer:[702,527]},g,'monitor','light',null),
 ()=>setup({...s,glViewport:[0,0,700,527]},g,'monitor','light',null), ()=>setup({...s,projection:s.projection.map((v,i)=>i===0?v+.002:v)},g,'monitor','light',null),
 ()=>setup(s,{...g,canvas:{...g.canvas,clientWidth:g.canvas.width}},'monitor','light',null),
 ()=>setup({...s,backing:[703,528]},g,'monitor','light',null),
 ()=>setup({...s,roster:s.roster.slice(1)},g,'monitor','light',null),
 ()=>setup({...s,roster:s.roster.map((m,i)=>i===0?{...m,position:{...m.position,sha256:'0'.repeat(64)}}:m)},g,'monitor','light',null),
 ()=>setup({...s,visibility:s.visibility.map(m=>({...m,visible:true}))},g,'monitor','light',null),
 ()=>reciprocal(w,x,y,{...hit,uuid:'00000000-0000-4000-8000-000000000000'}),
 ()=>reciprocal(w,x,y,{...hit,point:hit.point.map(v=>v+.001)}),
 ()=>reciprocal(w,x,y,{...hit,faceIndex:hit.faceIndex+1}),
 ()=>reciprocal(w,x,y,null),
 ()=>reciprocal(w,g.canvas.x-1,y,hit)];
 // Source cabinet is immutable while authored carrier counts and radius change.
 const oldPose=s.roster,runRaw=codec.appendRaw(null,{action:'cycleE',value:null});rig.refresh(codec.report(codec.parseRaw(runRaw).state));const moved=roster('direct');need(same(oldPose,moved),'original direct source unchanged by authored count');
 rig.selectAsset('teaching');const tc=fixed('teaching','top',g.canvas),tRaw=codec.appendRaw(runRaw,{action:'radius',value:3});rig.refresh(codec.report(codec.parseRaw(tRaw).state));const tRoster=roster('teaching'),ts={...s,asset:'teaching',raw:tRaw,camera:tc.matrixWorld.elements.slice(),projection:tc.projectionMatrix.elements.slice(),visibility:rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),roster:tRoster};
 const tw=setup(ts,g,'top','light',tRaw);need(tRoster.some(x=>x.name==='E abstract mass token 3')&&tRoster.some(x=>x.name==='S cardinal label'),'exact authored point geometry and permanent labels');
 const pos=new T.Vector3(.33-.036,.056,.036).project(tc),tx=g.canvas.x+(pos.x+1)*g.canvas.width/2,ty=g.canvas.y+(1-pos.y)*g.canvas.height/2,rr=new T.Raycaster();rr.setFromCamera({x:(tx-g.canvas.x)/g.canvas.width*2-1,y:1-(ty-g.canvas.y)/g.canvas.height*2},tc);const hitT=rig.nearest(rr);need(hitT?.action==='cycleE'&&hitT.authored&&!hitT.source,'independent authored pad exact reciprocal');
 const tm=rig.meshes.teaching.find(x=>x.uuid===hitT.sourceUUID),tn={asset:'teaching',name:tm.name,parent:tm.parent.name,uuid:tm.uuid,faceIndex:hitT.faceIndex,point:hitT.world,distance:hitT.distance};need(ownerHit(reciprocal(tw,tx,ty,tn),'teaching','cycleE'),'authored reciprocal exact pad');
 tests.push(()=>setup({...ts,roster:ts.roster.filter(x=>x.name!=='E abstract mass token 3')},g,'top','light',tRaw),()=>setup({...ts,raw:null},g,'top','light',null));
 tests.push(()=>setup(s,{...g,scroll:[0,0,996,985,985,985]},'monitor','light',null),()=>setup(s,{...g,scroll:[1,0,985,985,985,985]},'monitor','light',null));
 function modelProduct(q,w){return {asset:q.asset,view:w,raw:q.raw,authority:true,camera:q.camera,projection:q.projection,worldInverse:fixed(q.asset,w,g.canvas).matrixWorldInverse.elements.slice(),bounds:rig.sourceBounds,fieldWidth:Math.max(fixedView(q.asset,w).width,fixedView(q.asset,w).height*(g.canvas.width/g.canvas.height)),source:rig.meshes[q.asset].map(m=>({uuid:m.uuid,name:m.name,visible:m.visible}))}}
 rig.selectAsset('direct');rig.refresh(codec.report(codec.parseRaw(null).state));const withModelTexture=q=>({...q,roster:q.roster.map(m=>m.material.texture?{...m,material:{...m.material,texture:{...m.material.texture,sha256:'0'.repeat(64)}}}:m)});const sp={...withModelTexture(s),product:modelProduct(s,'monitor')};need(setup(sp,g,'monitor','light',null).owners.size===s.roster.length,'exact modeled product insertion vs traversal visible UUID join');need(!same(sp.product.source.map(x=>x.uuid),s.roster.map(x=>x.uuid)),'source insertion and scene traversal independently differ');
 tests.push(()=>setup({...sp,product:{...sp.product,source:sp.product.source.slice().reverse()}},g,'monitor','light',null),()=>setup({...sp,product:{...sp.product,source:s.roster.map(x=>({uuid:x.uuid,name:x.name,visible:true}))}},g,'monitor','light',null),()=>setup({...sp,product:{...sp.product,source:sp.product.source.map((x,i,a)=>i===0?{...x,uuid:a[1].uuid}:i===1?{...x,uuid:a[0].uuid}:x)}},g,'monitor','light',null),()=>setup({...sp,product:{...sp.product,source:sp.product.source.map((x,i)=>i===0?{...x,visible:false}:x)}},g,'monitor','light',null));
 rig.selectAsset('teaching');rig.refresh(codec.report(codec.parseRaw(tRaw).state));const tp={...withModelTexture(ts),product:modelProduct(ts,'top')};need(setup(tp,g,'top','light',tRaw).owners.size===ts.roster.length,'exact modeled product invisible source tags');
 const ii=tp.product.source.findIndex(x=>!x.visible),vi=tp.product.source.findIndex(x=>x.visible);need(ii>=0&&vi>=0,'modeled invisible source tag fixture');
 tests.push(()=>setup({...tp,product:{...tp.product,source:tp.product.source.map((x,i)=>i===ii?{...x,uuid:tp.product.source[vi].uuid}:x)}},g,'top','light',tRaw),()=>setup({...tp,product:{...tp.product,source:tp.product.source.map((x,i)=>i===ii?{...x,name:'foreign'}:x)}},g,'top','light',tRaw),()=>setup({...tp,product:{...tp.product,source:tp.product.source.map((x,i)=>i===ii?{...x,uuid:'-'.repeat(36)}:x)}},g,'top','light',tRaw));
 const dc=fixed('direct','detail',g.canvas);rig.selectAsset('direct');rig.refresh(codec.report(codec.parseRaw(null).state));const ds={...s,visibility:rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),camera:dc.matrixWorld.elements.slice(),projection:dc.projectionMatrix.elements.slice(),roster:roster('direct')},detailNative=(x,y)=>{const b=g.canvas,r=new T.Raycaster();r.setFromCamera({x:(x-b.x)/b.width*2-1,y:1-(y-b.y)/b.height*2},dc);const q=rig.nearest(r);if(!q)return null;const m=rig.meshes.direct.find(m=>m.uuid===q.sourceUUID);return{asset:'direct',name:m.name,parent:m.parent.name,uuid:m.uuid,faceIndex:q.faceIndex,point:q.world,distance:q.distance}};
 const detailRow={...row,scene:ds,view:'detail',samples:samplePairs('direct','detail').map(([fx,fy])=>{const px=Math.round(fx*(bw-1)),py=Math.round(fy*(bh-1)),cx=g.canvas.x+(px+.5)/bw*g.canvas.width,cy=g.canvas.y+(py+.5)/bh*g.canvas.height;return{px,py,cx,cy,owner:'ep0706-model',hit:detailNative(cx,cy)}})};
 need(image(detailRow).samples.length===90&&samplePairs('direct','whole').length===81&&samplePairs('history','detail').length===90&&samplePairs('teaching','top').length===81,'exact source detail-only supplementary native grid domain');
 tests.push(()=>image({...detailRow,samples:detailRow.samples.slice(0,81)}),()=>image({...detailRow,samples:detailRow.samples.map((q,i)=>i===81?{...q,owner:'foreign'}:q)}),()=>image({...detailRow,samples:detailRow.samples.map((q,i)=>i===82?{...q,px:q.px+1}:q)}),()=>image({...row,samples:detailRow.samples}));
 let negative=0;for(const f of tests){try{setup(s,g,'monitor','light',null);f()}catch{negative++;continue}throw Error('modeled invalid native geometry accepted')};console.log(JSON.stringify({scope:'modeled CPU source/ray evidence only',positive:10,negative}));
}else{
 const folder=process.argv[2],images=JSON.parse(read(folder+'/images.json')),rays=JSON.parse(read(folder+'/rays.json')),actions=JSON.parse(read(folder+'/actions.json'));console.log(JSON.stringify({images:images.filter(x=>x.kind==='model').map(image),rays:rays.map(action),initials:actions.filter(x=>['pointer-inert','focus-departure','synthetic-blur'].includes(x.kind)).map(initialAction),viewport:viewportProof(actions)}));
}
