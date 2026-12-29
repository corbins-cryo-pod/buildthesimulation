// QA-only exact vertex projection. No model edits, browser substitution or physical claim.
import fs from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import * as T from '../../../public/vendor/three/three.module.js';
import {engine,empty,PINS} from '../../../public/equipment/03-01/current/state.mjs';
import {sha} from '../../../public/equipment/03-01/current/session.mjs';
import {loadRig,pose,applyPose,VIEWS} from '../../../public/equipment/03-01/current/rig.mjs';
import {makeExterior,actuallyVisible,EXTERIOR_VIEWS} from '../../../public/equipment/03-01/current/exterior.mjs';
const args=Object.fromEntries(Array.from({length:Math.floor((process.argv.length-2)/2)},(_,i)=>[process.argv[2+2*i],process.argv[3+2*i]]));
assert.ok(args['--out'],'--out is required');
const root=new URL('../../../public/equipment/03-01/',import.meta.url);
const model=await fs.readFile(new URL('bjd-1800-witness.glb',root)),source=await fs.readFile(new URL('solver.mjs',root)),visual=await fs.readFile(new URL('current/exterior.mjs',root));
assert.equal(await sha(model),PINS.modelSha256);assert.equal(await sha(source),PINS.solverSha256);assert.equal(await sha(visual),'35818db518d75aee0880ef7755d012041757d1a92d6a1c14453c0a436b9e2923');
const solver=await import('data:text/javascript;base64,'+source.toString('base64')),r=await loadRig(T,model.buffer.slice(model.byteOffset,model.byteOffset+model.byteLength)),fx=makeExterior(T,r);
applyPose(r,pose(r,engine(solver).replay(empty())));
const WHOLE_ZOOM=.95**4,views=['front','rear','side','quarter','overview'],macros=['rack','module','cabinet','chamber'];
function plannedCamera(v,zoom=1){
 const h=v.span,w=h*4/3,c=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,30);c.position.fromArray(v.p);c.lookAt(new T.Vector3(...v.t));c.zoom=zoom;c.updateProjectionMatrix();c.updateMatrixWorld(true);
 return {position:c.position.toArray(),target:v.t,zoom:c.zoom,left:c.left,right:c.right,top:c.top,bottom:c.bottom,projection:c.projectionMatrix.toArray(),worldInverse:c.matrixWorldInverse.toArray(),effectiveVerticalSpanM:h/zoom,effectiveHorizontalSpanM:w/zoom};
}
function project(camera){
 const world=new T.Matrix4().fromArray(camera.worldInverse),projection=new T.Matrix4().fromArray(camera.projection),q=new T.Vector3(),bounds=new T.Box3();let vertexCount=0;
 r.root.updateMatrixWorld(true);
 r.root.traverse(o=>{if(o.isMesh&&actuallyVisible(o,r.root)){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){
  q.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).applyMatrix4(world).applyMatrix4(projection);bounds.expandByPoint(q);vertexCount++;
 }}});
 const min=bounds.min.toArray(),max=bounds.max.toArray(),maxAbsXY=Math.max(Math.abs(min[0]),Math.abs(min[1]),Math.abs(max[0]),Math.abs(max[1]));
 return {min,max,vertexCount,maxAbsXY,clipsXY:min[0]<-1||min[1]<-1||max[0]>1||max[1]>1,depthInRange:min[2]>=-1&&max[2]<=1};
}
const plan={},report={source:{model:PINS.modelSha256,solver:PINS.solverSha256,exterior:await sha(visual)},coordinate:'metres, +Y up, +Z operator',canvas:[1600,1200],declaredCommonOverviewZoom:WHOLE_ZOOM,declaredCommonEffectiveVerticalSpanM:1.9/WHOLE_ZOOM,planned:plan,errors:[]};
for(const mode of ['source','refined']){
 fx.setMode(mode);plan[mode]={};
 for(const v of views){const camera=plannedCamera(VIEWS[v]),ndc=project(camera);plan[mode][v]={camera,ndc,knownClippedOverview:v==='overview'};
  assert.equal(ndc.clipsXY,v==='overview',mode+' '+v);assert.ok(ndc.depthInRange)}
 const camera=plannedCamera(VIEWS.overview,WHOLE_ZOOM),ndc=project(camera);
 plan[mode]['overview-whole']={camera,ndc,commonWholeBodySupplement:true};
 assert.ok(!ndc.clipsXY&&ndc.maxAbsXY<.95&&ndc.depthInRange,mode+' supplemental whole body');
 for(const name of macros){const camera=plannedCamera(EXTERIOR_VIEWS[name]),ndc=project(camera);plan[mode][name]={camera,ndc,targetedMacro:true}}
}
function err(s){report.errors.push(s)}
function near(a,b,tol=1e-10){return a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=tol)}
function numericCamera(a,b){
 return near(a.position,b.position,1e-12)&&near(a.target,b.target,1e-12)&&near(a.projection,b.projection,1e-12)&&near(a.worldInverse,b.worldInverse,1e-12)&&['zoom','left','right','top','bottom'].every(k=>Math.abs(a[k]-b[k])<=1e-12);
}
function metricLayout(l){
 const want={left:0,top:0,right:1600,bottom:1200,width:1600,height:1200,docLeft:0,docTop:0,docRight:1600,docBottom:1200};
 return l&&Object.entries(want).every(([k,v])=>l.viewport[k]===v&&l.canvas[k]===v)&&
 l.dpr===1&&l.scrollX===0&&l.scrollY===0&&JSON.stringify(l.backing)==='[1600,1200]'&&JSON.stringify(l.client)==='[1600,1200]'&&
 l.noAdjacentOverlap&&l.elementOwned&&l.hits.length===9&&l.hits.every(x=>x.inside)&&l.canvasVisible;
}
if(args['--actual']){
 const input=args['--actual'];let evidence;
 try{evidence=JSON.parse(await fs.readFile(input,'utf8'))}catch(ex){err('Actual browser evidence missing or unreadable: '+ex.message)}
 const actual=[];report.actual=actual;
 if(evidence){
  if(evidence.pass!==true)err('Exterior actual harness did not pass');
  if(evidence.source.modelSha256!==PINS.modelSha256||evidence.source.solverSha256!==PINS.solverSha256||evidence.source.exteriorSha256!==await sha(visual))err('Actual source pins mismatch');
  const records=new Map((evidence.captures??[]).map(c=>[c.file,c]));
  for(const mode of ['source','refined']){
   fx.setMode(mode);
   const pairs=[...views.map(v=>['metric-'+mode+'-'+v+'.png',v]),['metric-'+mode+'-overview-whole.png','overview-whole'],
    ...macros.map(v=>['macro-'+mode+'-'+v+'.png',v]),['metric-dark-'+mode+'.png','overview'],['metric-dark-'+mode+'-overview-whole.png','overview-whole']];
   for(const [file,key] of pairs){
    const c=records.get(file),p=plan[mode][key];if(!c){err('Missing actual matched capture '+file);continue}
    if(c.mode!==mode||!c.metricCanvas||c.width!==1600||c.height!==1200||!metricLayout(c.layoutBefore)||!metricLayout(c.layoutAfter))err('Actual integral/layout proof mismatch '+file);
    if(!numericCamera(c.camera,p.camera))err('Actual camera differs from common planned pose '+file);
    if(!near(c.sourceBody,r.park.toArray(),1e-12)||!near(c.sourceCover,r.coverBase.toArray(),1e-12))err('Matched closed pose was not the original parked/closed datum '+file);
    if(c.commonWholeBodySupplement!==Boolean(p.commonWholeBodySupplement)||c.knownClippedOverview!==Boolean(p.knownClippedOverview))err('Capture clip/supplement label mismatch '+file);
    const ndc=project(c.camera),n=p.ndc;
    if(ndc.vertexCount!==n.vertexCount||!near(ndc.min,n.min,1e-10)||!near(ndc.max,n.max,1e-10)||ndc.clipsXY!==n.clipsXY)err('Actual camera projected geometry differs from planned bounds '+file);
    if(p.commonWholeBodySupplement&&(!ndc.depthInRange||ndc.clipsXY||ndc.maxAbsXY>=.95))err('Supplemental common whole body clipped or lacks margin '+file);
    if(macros.includes(key)&&(!c.labels?.length||c.labels.some(x=>!x.inside||x.fontPx<14)))err('Macro labels missing, clipped or too small '+file);
    try{const png=await fs.readFile(path.join(path.dirname(input),file));if(png.readUInt32BE(16)!==1600||png.readUInt32BE(20)!==1200||await sha(png)!==c.sha256)err('Actual PNG dimensions/hash mismatch '+file)}
    catch(ex){err('Actual PNG unavailable '+file+': '+ex.message)}
    actual.push({file,mode,key,actualCamera:c.camera,actualNdc:ndc,plannedNdc:n,layoutBefore:c.layoutBefore,layoutAfter:c.layoutAfter,sha256:c.sha256,knownClippedOverview:Boolean(p.knownClippedOverview),wholeBodySupplement:Boolean(p.commonWholeBodySupplement),targetedMacro:Boolean(p.targetedMacro)});
   }
  }
 }
 report.pass=report.errors.length===0&&actual.length===24;
}else report.pass=true;
await fs.writeFile(args['--out'],JSON.stringify(report,null,2)+'\n');
if(!report.pass){console.error(JSON.stringify(report.errors));process.exitCode=1}
else console.log(JSON.stringify({pass:report.pass,actual:report.actual?.length??0,initialClip:plan.source.overview.ndc,whole:plan.source['overview-whole'].ndc,commonEffectiveVerticalSpanM:report.declaredCommonEffectiveVerticalSpanM}));
