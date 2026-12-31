import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import * as O from '../../../public/equipment/06-04/solver.mjs';
import * as S from '../../../public/equipment-prototypes/06-04/current/session.mjs';
import {ASSETS,TEXTURE,decodeAsset} from '../../../public/equipment-prototypes/06-04/current/original-model.mjs';
import {createRig,viewFor} from '../../../public/equipment-prototypes/06-04/current/rig.mjs';
const c=S.createCodec(O),sha=b=>createHash('sha256').update(b).digest('hex'),bytes=p=>new Uint8Array(read('public'+p)),need=(q,m)=>{if(!q)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),close=(a,b,t=1e-8)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&a.every((v,i)=>Number.isFinite(v)&&Number.isFinite(b[i])&&Math.abs(v-b[i])<=t);
const [d,h]=await Promise.all(['direct','history'].map(k=>decodeAsset(k,bytes(ASSETS[k].path),async b=>sha(b),async b=>new Uint8Array(gunzipSync(b)))));
const texture=new T.Texture({width:TEXTURE.width,height:TEXTURE.height});texture.colorSpace=T.SRGBColorSpace;texture.flipY=false;texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
const rig=createRig(T,d,h,texture),rootNames={direct:'Original_Form4_direct',history:'Original_Form4_history',build:'Authored nominal maximum build volume',coupon:'Authored magnified coupon ten times'},views={direct:['whole','cabinet','front','rear','detached'],history:['whole','cabinet','front','rear'],build:['build'],coupon:['coupon']},fractions=[.08,.185,.29,.395,.5,.605,.71,.815,.92];
const attr=a=>a?{count:a.count,itemSize:a.itemSize,type:a.array.constructor.name,sha256:sha(new Uint8Array(a.array.buffer,a.array.byteOffset,a.array.byteLength))}:null;
const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
function roster(asset){const arr=[];rig[asset].root.traverse(o=>{
 if(!o.isMesh||!visible(o))return;const g=o.geometry,m=o.material;arr.push({name:o.name,parent:o.parent.name,uuid:o.uuid,matrix:o.matrixWorld.elements.slice(),position:attr(g.attributes.position),index:attr(g.index),normal:attr(g.attributes.normal),uv:attr(g.attributes.uv),material:{name:m.name??'',color:m.color?.toArray()??null,opacity:m.opacity,transparent:m.transparent,depthWrite:m.depthWrite,side:m.side,flatShading:m.flatShading??false,texture:m.map?.image?{width:m.map.image.width,height:m.map.image.height}:null}})
});return arr}
function fixed(view,host){
 need(Number.isInteger(host.clientWidth)&&Number.isInteger(host.clientHeight)&&host.clientWidth>0&&host.clientHeight>0,'integer native host client dimensions');
 const f=viewFor(view),ratio=host.clientWidth/host.clientHeight,w=Math.max(f.width,f.height*ratio),camera=new T.OrthographicCamera(-w/2,w/2,w/ratio/2,-w/ratio/2,f.near,f.far),orbit=new OrbitControls(camera,null);
 camera.position.fromArray(f.eye);orbit.target.fromArray(f.target);orbit.minZoom=.5;orbit.maxZoom=10;camera.zoom=1;camera.updateProjectionMatrix();orbit.update();camera.updateMatrixWorld(true);return camera
}
// Native Chromium/Node24 and pinned Node22 differ by one exact ULP in
// the tangent teaching block's red sRGB-to-linear channel only.
const tangentChromium=[0.6514056374127929,0.4178850708380236,0.09530746662221588],tangentNode22=[0.651405637412793,0.4178850708380236,0.09530746662221588];
function sameNativeMaterial(asset,a,b,raw){
 if(same(a.material,b.material))return true;
 return asset==='direct'&&a.name==='detached_demo_block / 0'&&b.name===a.name&&a.parent==='detached_demo_block'&&b.parent===a.parent&&c.inspection(raw).clearance.status==='touching'&&same(b.material.color,tangentNode22)&&same(a.material,{...b.material,color:tangentChromium});
}
function setup(s,g,view,theme,raw){
 need(s&&views[s.asset]?.includes(view)&&['light','dark'].includes(theme)&&s.raw===raw&&s.rendererCanvas===true,'exact actual source role');
 need(g.canvas.width>0&&g.canvas.height>0&&g.canvas.clientWidth>0&&g.canvas.clientHeight>0&&g.viewport.length===3,'native geometry');
 const pixelRatio=Math.min(g.viewport[2]||1,1.8);need(same(s.backing,[Math.floor(g.host.clientWidth*pixelRatio),Math.floor(g.host.clientHeight*pixelRatio)])&&same(s.framebuffer,s.backing)&&same(s.glViewport,[0,0,...s.framebuffer]),'integer backing vs actual GL framebuffer and viewport; separate from CSS PNG crop');
 need(s.zoom===1&&s.nativeMatte===({'light':'e8dfce','dark':'302f2d'}[theme]),'fixed camera/theme');
 const cam=fixed(view,g.host);need(close(cam.matrixWorld.elements,s.camera)&&close(cam.projectionMatrix.elements,s.projection),'exact fixed metric camera from integer host client (not CSS rect)');
 rig.choose(s.asset);rig.refresh(c.inspection(raw),theme);
 const expectedVisibility=rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()}));
 need(same(expectedVisibility,s.visibility)&&s.visibility.filter(x=>x.visible).length===1&&s.visibility.find(x=>x.visible).name===rootNames[s.asset],'exact documentary/analytic exclusive visibility');
 const expected=roster(s.asset),actual=s.roster;need(actual.length===expected.length&&new Set(actual.map(x=>x.uuid)).size===actual.length&&actual.every(x=>typeof x.uuid==='string'&&/^[a-f0-9-]{36}$/.test(x.uuid)),'exact native mesh roster and unique UUIDs');
 const owners=new Map();
 for(let i=0;i<expected.length;i++){const a=actual[i],b=expected[i];need(a.name===b.name&&a.parent===b.parent&&close(a.matrix,b.matrix),'exact native matrix/name owner');for(const k of ['position','index','normal','uv'])need(same(a[k],b[k]),'exact native geometry '+k+' '+a.name);need(sameNativeMaterial(s.asset,a,b,raw),'exact native material / historical original texture '+a.name);owners.set(b.uuid,a.uuid)}
 cam.matrixWorld.fromArray(s.camera);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();cam.projectionMatrix.fromArray(s.projection);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 return {s,g,cam,owners,raw,view,theme}
}
function reciprocal(w,x,y,hit){
 const b=w.g.canvas;need(Number.isFinite(x)&&Number.isFinite(y)&&x>=b.x&&x<=b.x+b.width&&y>=b.y&&y<=b.y+b.height,'actual fractional CSS ray bounds');
 const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),w.cam);const q=rig.nearest(ray);
 need(!!hit===!!q,'actual nearest owned presence');if(!q)return null;
 const mesh=[...rig[w.s.asset].tags].find(([m])=>m.uuid===q.uuid)?.[0];need(mesh&&w.owners.get(q.uuid)===hit.uuid&&hit.asset===q.asset&&hit.name===mesh.name&&hit.parent===mesh.parent.name&&hit.faceIndex===q.faceIndex&&close(hit.point,q.point,1e-7)&&Math.abs(hit.distance-q.distance)<=1e-7,'actual reciprocal nearest source geometry/owner/world');
 return {asset:q.asset,source:q.source,authored:q.authored,node:q.node,primitive:q.primitive,name:q.name,action:q.action,faceIndex:q.faceIndex,nativeUUID:hit.uuid}
}
function image(row){const w=setup(row.scene,row.geometry,row.view,row.theme,row.snapshot.raw),b=w.g.canvas,[bw,bh]=row.bitmap;need(Number.isInteger(bw)&&Number.isInteger(bh)&&bw>0&&bh>0&&row.samples.length===81,'exact PNG geometry roster');
 const hit=row.samples.map((q,i)=>{const px=Math.round(fractions[i%9]*(bw-1)),py=Math.round(fractions[Math.floor(i/9)]*(bh-1));need(q.px===px&&q.py===py&&q.owner==='f4-model'&&Math.abs(q.cx-(b.x+(px+.5)/bw*b.width))<=1e-8&&Math.abs(q.cy-(b.y+(py+.5)/bh*b.height))<=1e-8,'exact native pixel sample and fractional CSS geometry');return reciprocal(w,q.cx,q.cy,q.hit)});
 return {name:row.name,asset:w.s.asset,view:w.view,theme:w.theme,raw:w.raw,sourceCount:w.s.roster.length,samples:hit}
}
function action(row){
 const w=setup(row.scene,row.geometry,row.view,row.theme,row.before.raw),a=reciprocal(w,row.x,row.y,row.hit);
 need(a?.source===true&&a.asset==='direct'&&a.node===45&&a.primitive===0&&a.name==='detached_position_switch'&&a.action==='clearance-cycle','exact original actionable source switch');
 // State change moves the independent block, not the source switch. Reopen the
 // post-render native scene and require reciprocal same source-hit UUID.
 const u=setup(row.afterScene,row.afterGeometry,row.view,row.theme,row.after.raw),b=reciprocal(u,row.x,row.y,row.afterHit);need(b?.nativeUUID===a.nativeUUID&&b.node===a.node&&b.action===a.action,'same original source switch after native action');
 return {name:row.name,hit:a,afterHit:b}
}
if(process.argv[2]==='--selftest'){
 const g={host:{clientWidth:701,clientHeight:527,width:702.25,height:528.5},canvas:{x:17.375,y:10.25,width:700.625,height:526.875,clientWidth:701,clientHeight:527},viewport:[1000,900,1]};
 const cam=fixed('detached',g.host);rig.choose('direct');rig.refresh(c.inspection(null),'light');
 const actual=roster('direct'),s={asset:'direct',visibility:rig.root.children.map(x=>({name:x.name,visible:x.visible,position:x.position.toArray()})),raw:null,camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),zoom:1,backing:[701,527],framebuffer:[701,527],glViewport:[0,0,701,527],nativeMatte:'e8dfce',rendererCanvas:true,roster:actual};
 function nativeHit(x,y){const b=g.canvas,r=new T.Raycaster();r.setFromCamera(new T.Vector2((x-b.x)/b.width*2-1,1-(y-b.y)/b.height*2),cam);const q=rig.nearest(r);if(!q)return null;const m=[...rig.direct.tags.keys()].find(o=>o.uuid===q.uuid);return{asset:'direct',name:m.name,parent:m.parent.name,uuid:m.uuid,faceIndex:q.faceIndex,point:q.point,distance:q.distance}}
 const w=setup(s,g,'detached','light',null),p=new T.Vector3(.466,.048,.116).project(cam),x=g.canvas.x+(p.x+1)*g.canvas.width/2,y=g.canvas.y+(1-p.y)*g.canvas.height/2,hit=nativeHit(x,y);
 need(reciprocal(w,x,y,hit)?.action==='clearance-cycle','positive modeled reciprocal switch');
 // Model the exact reciprocal pixel grid separately from actual GL backing.
 const bw=701,bh=527,samples=fractions.flatMap(fy=>fractions.map(fx=>{const px=Math.round(fx*(bw-1)),py=Math.round(fy*(bh-1)),cx=g.canvas.x+(px+.5)/bw*g.canvas.width,cy=g.canvas.y+(py+.5)/bh*g.canvas.height;return{px,py,cx,cy,owner:'f4-model',hit:nativeHit(cx,cy)}}));
 const row={name:'fractional modeled',scene:s,geometry:g,view:'detached',theme:'light',snapshot:{raw:null},bitmap:[bw,bh],samples};need(image(row).samples.length===81,'fractional domain modeled reciprocal grid');
 const integral={...g,host:{...g.host,width:g.host.clientWidth,height:g.host.clientHeight},canvas:{...g.canvas,width:g.canvas.clientWidth,height:g.canvas.clientHeight,x:0,y:0}};need(setup(s,integral,'detached','light',null).s.backing[0]===701,'integral client/CSS control');
 const wrong=fixed('detached',{clientWidth:Math.round(g.host.width),clientHeight:Math.round(g.host.height)});
 const tests=[
 ()=>setup({...s,projection:wrong.projectionMatrix.elements.slice()},g,'detached','light',null),
 ()=>image({...row,samples:samples.map(q=>({...q,cx:g.canvas.x+(q.px+.5)/bw*g.canvas.clientWidth,cy:g.canvas.y+(q.py+.5)/bh*g.canvas.clientHeight}))}),
 ()=>setup({...s,framebuffer:[702,527]},g,'detached','light',null),
 ()=>setup({...s,glViewport:[0,0,700,527]},g,'detached','light',null), ()=>setup({...s,projection:s.projection.map((v,i)=>i===0?v+.002:v)},g,'detached','light',null),
 ()=>setup(s,{...g,host:{...g.host,clientWidth:g.host.width}},'detached','light',null),
 ()=>setup({...s,backing:[702,528]},g,'detached','light',null),
 ()=>setup({...s,roster:s.roster.slice(1)},g,'detached','light',null),
 ()=>setup({...s,roster:s.roster.map((m,i)=>i===0?{...m,position:{...m.position,sha256:'0'.repeat(64)}}:m)},g,'detached','light',null),
 ()=>setup({...s,visibility:s.visibility.map(m=>({...m,visible:true}))},g,'detached','light',null),
 ()=>reciprocal(w,x,y,{...hit,uuid:'00000000-0000-4000-8000-000000000000'}),
 ()=>reciprocal(w,x,y,{...hit,point:hit.point.map(v=>v+.001)}),
 ()=>reciprocal(w,x,y,{...hit,faceIndex:hit.faceIndex+1}),
 ()=>reciprocal(w,x,y,null),
 ()=>reciprocal(w,g.canvas.x-1,y,hit)];
 // Model the only exact adjacent floating-point alternative using the
 // observed full material and a source-generated touching journal.
 const touching=c.appendRaw(null,{type:'clearance-cycle',payload:null});rig.choose('direct');rig.refresh(c.inspection(touching),'light');
 const nativeBlock=roster('direct').find(q=>q.name==='detached_demo_block / 0'),native22={...nativeBlock,material:{...nativeBlock.material,color:tangentNode22}},native24={...nativeBlock,material:{...nativeBlock.material,color:tangentChromium}};
 need(sameNativeMaterial('direct',native24,native22,touching),'exact tangent r182 native alternate');
 for(const [asset,a,b,raw]of [
  ['history',native24,native22,touching],['direct',native24,native22,null],
  ['direct',{...native24,name:'another_mesh'},native22,touching],
  ['direct',{...native24,parent:'another_parent'},native22,touching],
  ['direct',{...native24,material:{...native24.material,color:[tangentChromium[0]-Number.EPSILON,...tangentChromium.slice(1)]}},native22,touching],
  ['direct',{...native24,material:{...native24.material,color:[tangentChromium[0],tangentChromium[1]+Number.EPSILON,tangentChromium[2]]}},native22,touching],
  ['direct',{...native24,material:{...native24.material,opacity:.5}},native22,touching],
  ['direct',{...native24,material:{...native24.material,texture:{width:1,height:1}}},native22,touching]
 ])tests.push(()=>need(sameNativeMaterial(asset,a,b,raw),'exact tangent native adverse'));
 let negative=0;for(const f of tests){try{f()}catch{negative++;continue}throw Error('modeled invalid native geometry accepted')};console.log(JSON.stringify({scope:'modeled CPU source/ray evidence only',positive:4,negative}));
}else{
 const folder=process.argv[2],images=JSON.parse(read(folder+'/images.json')),rays=JSON.parse(read(folder+'/rays.json'));console.log(JSON.stringify({images:images.filter(x=>x.kind==='model').map(image),rays:rays.map(action)}));
}
