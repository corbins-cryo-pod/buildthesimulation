// Independent exact actual native pointer roster/owner/authority/canonical
// verification. No browser, source action or extra product getter.
import assert from 'node:assert/strict';
import {verifyDirectProbe,verifyDirectMotion,modeledDirectProbe} from './geometry-proof.mjs';
const KEY='bts.instrument.10-07.inert-coordinate-archive.v1',WRITER='Exclusive writer · exact session',LOST='Graphics restored · explicit lease required';
export const CASES=Object.freeze(['native-mouse-right','native-mouse-middle','native-chord','native-small-same-source-with-synthetic-negatives','native-explicit-view-reset','native-observed-layout-ABA','native-unchanged-layout','native-drag-return','native-touch-cancel','native-two-touch-camera','native-mouse-touch-arbitration','native-held-owner-real-context-loss']);
const eq=(a,b)=>assert.deepEqual(a,b),finite=n=>typeof n==='number'&&Number.isFinite(n),clock=n=>finite(n)&&n>=0,int=n=>Number.isInteger(n)&&n>=0,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function localDoc(ledger,r,state){
 const d=state.native.document;assert.ok(d&&typeof d.documentId==='string'&&d.documentId&&d.topWindow===true&&d.frameName===''&&clock(d.timeOrigin)&&d.documentURL===ledger.origin+'/equipment-prototypes/10-07/current/index.html?evidence=1');
 assert.equal(state.frame.frameURL,d.documentURL);assert.equal(state.frame.frameName,d.frameName);assert.equal(state.frame.isMainFrame,true);
 const docs=ledger.documents.filter(q=>q.page===state.page&&q.frameId===state.frame.frameId&&q.url===d.documentURL&&q.mainFrame===true);assert.equal(docs.length,1);assert.equal(docs[0].commits.length,1);
 const init=r.blobDocumentReceipts.filter(q=>q.pageId===state.page&&q.receipt.documentId===d.documentId&&q.receipt.event==='document-init');assert.equal(init.length,1);
 const x=init[0].receipt;eq([x.documentURL,x.frameName,x.topWindow,x.timeOrigin],[d.documentURL,d.frameName,d.topWindow,d.timeOrigin]);return [docs[0].page,docs[0].frameId,docs[0].ordinal]
}
function verifyState(model,q,initial,writer=true){
 assert.ok(q&&q.native&&q.counts&&q.passive&&q.camera);const n=q.native;assert.ok(int(q.page)&&q.frame&&n.document&&typeof n.document.documentId==='string'&&n.document.documentId&&clock(n.document.timeOrigin)&&clock(n.at)&&typeof q.raw==='string');model.parse(q.raw);
 eq(q.raw,n.raw);eq(q.raw,q.passive.raw);eq(q.camera,n.camera);
 for(const k of ['writes','attempts'])assert.ok(int(q.counts[k])&&q.counts[k]===n[k]&&n[k]===q.passive[k]);
 assert.ok(int(q.counts.reads));eq(n.authorityText,q.passive.authorityText);
 for(const k of ['sourceUUID','groupUUID','cubeUUID','sceneUUID','cameraUUID'])assert.ok(typeof n[k]==='string'&&n[k]);
 if(initial){eq(q.page,initial.page);eq(q.frame,initial.frame);eq(n.document,initial.native.document);for(const k of ['sourceUUID','groupUUID','cubeUUID','sceneUUID','cameraUUID'])eq(n[k],initial.native[k]);assert.ok(n.at>=initial.native.at)}
 if(writer){assert.ok(n.authorityText===WRITER&&q.passive.sourceVisible===true&&q.passive.canvasHidden===false&&n.leases.length===1&&n.leases[0].name===KEY&&n.leases[0].mode==='exclusive'&&typeof n.leases[0].clientId==='string'&&n.leases[0].clientId);if(initial)eq(n.leases,initial.native.leases)}
 else{assert.ok(n.authorityText===LOST&&q.passive.sourceVisible===false&&q.passive.canvasHidden===true);eq(n.leases,[])}
 return q
}
async function verifyTarget(root,model,t,b){
 assert.ok(t&&t.probe&&t.before);const d=t.before,p=t.probe,q=p.chosen,proof=await verifyDirectProbe(root,model,p,'joy_xy'),f=p.nativeFrameBefore;assert.ok(d.ready===true&&d.poseVisible===true&&d.historyMode===false&&d.authority.writer===true&&d.authority.session.raw===b.raw&&q&&q.owned===true&&q.original===true&&q.historical===false&&q.sourceName==='joy_xy'&&q.groupUUID===b.native.groupUUID&&p.groupUUID===q.groupUUID&&p.sourceUUID===b.native.sourceUUID&&p.sceneUUID===b.native.sceneUUID&&p.cameraUUID===b.native.cameraUUID&&d.actual.sourceUUID===b.native.sourceUUID&&d.actual.stationaryCubeUUID===b.native.cubeUUID&&p.meshUUIDs.includes(q.uuid)&&p.camera.view==='controls'&&p.camera.horizontalWidthM===.19&&p.camera.zoom===1);
 assert.ok(p.robust>0&&p.robust<=p.matched&&p.matched<=p.scanned&&p.scanned<=65561&&Number.isInteger(q.x)&&Number.isInteger(q.y)&&q.neighbors.length===9&&[.25,1].includes(p.span));
 eq(new Set(q.neighbors.map(x=>[x.dx,x.dy].join(','))),new Set([-p.span,0,p.span].flatMap(x=>[-p.span,0,p.span].map(y=>[x,y].join(',')))));
 assert.ok(q.neighbors.every(x=>x.owned===true&&x.original===true&&x.historical===false&&x.sourceName==='joy_xy'&&x.uuid===q.uuid&&x.groupUUID===q.groupUUID));
 eq(d.camera,p.camera);eq(d.camera.position,b.camera.position);assert.equal(b.camera.width,.19);
 eq(f.document,b.native.document);eq(f.held,b.native.leases);assert.equal(f.raw,b.raw);assert.equal(f.writes,b.counts.writes);assert.equal(f.sourceUUID,b.native.sourceUUID);assert.equal(f.sceneUUID,b.native.sceneUUID);assert.equal(f.camera.uuid,b.native.cameraUUID);eq(f.camera.world,b.camera.matrix);eq(f.camera.projection,b.camera.projection);eq(f.camera.quaternion,b.camera.target);assert.ok(p.nativeFrameAfter.at<=b.native.at);
 assert.equal(d.authority.session.rawKnown,true);assert.equal(d.authority.session.unknown,false);assert.equal(d.authority.session.invalid,false);assert.equal(d.authority.session.failed,false);return {q,proof}
}
function eventWitness(e,b,a){
 assert.ok(['pointerdown','pointermove','pointerup','pointercancel','gotpointercapture','lostpointercapture'].includes(e.type)&&typeof e.trusted==='boolean'&&int(e.id)&&['mouse','touch','pen'].includes(e.pointerType)&&typeof e.primary==='boolean'&&Number.isInteger(e.button)&&Number.isInteger(e.buttons)&&finite(e.x)&&finite(e.y)&&e.target===true&&e.currentTarget===true&&typeof e.owned==='boolean'&&typeof e.captured==='boolean'&&clock(e.at)&&clock(e.nativeTimeStamp)&&e.nativeTimeStamp<=e.at&&b.native.at<=e.at&&e.at<=a.native.at);
 eq(e.document,b.native.document);for(const k of ['sourceUUID','sourceGroupUUID','sceneUUID','cameraUUID'])eq(e[k],b.native[k==='sourceGroupUUID'?'groupUUID':k]);
 assert.ok(e.raw===b.raw&&e.writes===b.counts.writes&&e.attempts===b.counts.attempts||e.raw===a.raw&&e.writes===a.counts.writes&&e.attempts===a.counts.attempts);
 const phase=e.raw===b.raw&&e.writes===b.counts.writes&&e.attempts===b.counts.attempts?b:a;assert.equal(e.authorityText,phase.native.authorityText);
 const r=e.rect,dom=e.domOwner;assert.ok(r&&['left','right','top','bottom','width','height'].every(k=>finite(r[k])));if(phase.native.authorityText===LOST&&r.width===0&&r.height===0){assert.equal(e.owned,false)}else assert.ok(r.width>0&&r.height>0);eq([r.right,r.bottom],[r.left+r.width,r.top+r.height]);if(dom!==null){assert.ok(dom&&typeof dom.tag==='string'&&dom.tag&&typeof dom.id==='string'&&typeof dom.sameCanvas==='boolean'&&dom.connected===true);if(dom.sameCanvas)eq([dom.tag,dom.id],['CANVAS','model'])}assert.equal(e.owned,dom!==null&&dom.sameCanvas);if(e.owned)assert.ok(e.x>=r.left&&e.x<r.right&&e.y>=r.top&&e.y<r.bottom)
}
function deqDirectOwner(event,frame,q){eq(event.rect,Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,frame.canvas[k]])));eq(event.domOwner,q.domOwner);assert.equal(event.sourceUUID,frame.sourceUUID);assert.equal(event.cameraUUID,frame.camera.uuid);assert.equal(event.sceneUUID,frame.sceneUUID)}
const trusted=(ev,kind,type)=>ev.filter(e=>e.trusted&&e.pointerType===kind&&e.type===type);
function primaryDown(e,q,b){assert.ok(e?.trusted&&e.primary&&e.button===0&&e.buttons===1&&e.target&&e.currentTarget&&e.owned&&e.x===q.x&&e.y===q.y&&e.raw===b.raw&&e.writes===b.counts.writes&&e.attempts===b.counts.attempts)}
function ownerGesture(ev,q,b,kind='mouse'){
 const ds=trusted(ev,kind,'pointerdown'),gs=trusted(ev,kind,'gotpointercapture'),us=trusted(ev,kind,'pointerup');assert.equal(ds.length,1);assert.equal(gs.length,1);assert.equal(us.length,1);
 const d=ds[0],g=gs[0],u=us[0];primaryDown(d,q,b);assert.ok(d.id===g.id&&d.id===u.id&&d.primary&&u.primary&&u.button===0&&u.buttons===0&&u.target&&u.currentTarget&&u.owned&&g.captured&&d.at<=g.at&&g.at<=u.at&&ev.indexOf(d)<ev.indexOf(g)&&ev.indexOf(g)<=ev.indexOf(u)&&!ev.slice(0,ev.indexOf(u)).some(x=>x.trusted&&x.id===d.id&&['pointercancel','lostpointercapture'].includes(x.type)));assert.equal(u.raw,b.raw);assert.equal(u.writes,b.counts.writes);return {d,g,u}
}
function exactChange(model,b,a,type=null){
 if(type){const old=model.parse(b.raw);assert.equal(a.raw,model.serialize([...old.events,{type}]));assert.equal(a.counts.writes,b.counts.writes+1);assert.equal(a.counts.attempts,b.counts.attempts+1)}
 else{assert.equal(a.raw,b.raw);assert.equal(a.counts.writes,b.counts.writes);assert.equal(a.counts.attempts,b.counts.attempts)}
}
function sameAuthorityDiag(d,b){assert.ok(d.ready===true&&d.poseVisible===true&&d.historyMode===false&&d.authority.writer===true&&d.authority.session.raw===b.raw&&d.actual.sourceUUID===b.native.sourceUUID&&d.actual.stationaryCubeUUID===b.native.cubeUUID)}
async function verifyCase(root,model,row,target){
 const b=verifyState(model,row.before),a=verifyState(model,row.after,b,row.name!=='native-held-owner-real-context-loss'),{q,proof}=await verifyTarget(root,model,target,b),ev=row.events;let motionProof=null;
 assert.ok(Array.isArray(ev)&&ev.length>=2);for(const e of ev)eventWitness(e,b,a);assert.ok(ev.every((v,i)=>i===0||v.at>=ev[i-1].at));assert.ok(ev.every(e=>e.trusted===true)); // synthetic document negatives separately recorded
 const input=ev.filter(e=>['pointerdown','pointermove','pointerup','pointercancel'].includes(e.type));assert.ok(input.every((e,i)=>i===0||e.nativeTimeStamp>=input[i-1].nativeTimeStamp)); // actual input clocks, not capture-delivery metadata
 const first=ev.find(e=>e.type==='pointerdown');assert.ok(first&&first.owned===true&&first.x===q.x&&first.y===q.y&&first.raw===b.raw&&first.writes===b.counts.writes&&first.authorityText===WRITER);deqDirectOwner(first,target.probe.nativeFrameBefore,q);
 const mouseDown=trusted(ev,'mouse','pointerdown'),mouseUp=trusted(ev,'mouse','pointerup'),moves=trusted(ev,'mouse','pointermove');
 switch(row.name){
 case 'native-mouse-right':case 'native-mouse-middle':{
  exactChange(model,b,a);const button=row.name.endsWith('right')?2:1,buttons=button===2?2:4;assert.equal(mouseDown.length,1);assert.equal(mouseUp.length,1);const d=mouseDown[0],u=mouseUp[0];assert.ok(d.primary&&u.primary&&d.id===u.id&&d.button===button&&d.buttons===buttons&&u.button===button&&u.buttons===0&&d.owned===true&&u.owned===true&&d.x===q.x&&d.y===q.y&&u.x===q.x+8&&u.y===q.y+8&&moves.some(e=>e.id===d.id&&e.buttons===buttons&&(e.x!==q.x||e.y!==q.y))&&!same(a.camera,b.camera));break
 }
 case 'native-chord':{
  exactChange(model,b,a);assert.equal(mouseDown.length,1);assert.equal(mouseUp.length,1);primaryDown(mouseDown[0],q,b);assert.ok(mouseDown[0].id===mouseUp[0].id&&mouseUp[0].buttons===0&&ev.some(e=>e.id===mouseDown[0].id&&e.buttons===3));break
 }
 case 'native-small-same-source-with-synthetic-negatives':{
  exactChange(model,b,a,'caseNext');const {d,g,u}=ownerGesture(ev,q,b);const h=verifyState(model,row.heldBefore,b),k=verifyState(model,row.heldAfter,b);exactChange(model,b,h);exactChange(model,h,k);assert.ok(!same(h.camera.position,b.camera.position)&&same(h.camera,k.camera));assert.equal(h.counts.reads,k.counts.reads);assert.ok(g.at<=h.native.at&&h.native.at<=k.native.at&&k.native.at<=u.at&&moves.some(e=>e.id===d.id&&(e.x!==q.x||e.y!==q.y)));
  const actualMoves=moves.filter(e=>e.id===d.id&&(e.x!==q.x||e.y!==q.y));assert.ok(actualMoves.length>=1);const last=actualMoves.at(-1);assert.equal(last.x,q.x+1);assert.equal(last.y,q.y);motionProof=await verifyDirectMotion(root,model,row.actualNearestAfterMove,target.probe,b,h,last);eq(row.sourceBefore,q);eq(row.syntheticNegative,[]);const x=row.actualUntrustedDocumentEvents;assert.equal(x.length,5);eq(x.map(z=>z.type),['pointerdown','pointermove','pointermove','pointerup','pointercancel']);eq(x.map(z=>z.id),[123,d.id,d.id,d.id,d.id]);assert.ok(x.every(z=>z.trusted===false&&z.currentDocument===true&&same(z.document,b.native.document)&&z.raw===b.raw&&z.writes===b.counts.writes&&z.attempts===b.counts.attempts&&z.authorityText===WRITER&&clock(z.at)&&clock(z.nativeTimeStamp)&&z.nativeTimeStamp<=z.at&&z.at>=h.native.at&&z.at<=k.native.at));break
 }
 case 'native-explicit-view-reset':{
  exactChange(model,b,a);ownerGesture(ev,q,b);sameAuthorityDiag(row.held,b);sameAuthorityDiag(row.changed,b);eq(row.held.camera,row.changed.camera);assert.equal(row.held.camera.view,'controls');assert.ok(row.changed.projectionEpoch>row.held.projectionEpoch);break
 }
 case 'native-observed-layout-ABA':{
  exactChange(model,b,a);ownerGesture(ev,q,b);for(const d of [row.held,row.changed,row.restored])sameAuthorityDiag(d,b);assert.ok(row.changed.projectionEpoch>row.held.projectionEpoch&&row.restored.projectionEpoch>row.changed.projectionEpoch);assert.ok(row.changed.canvas.width!==row.held.canvas.width||row.changed.canvas.height!==row.held.canvas.height);eq(row.restored.canvas.width,row.held.canvas.width);eq(row.restored.canvas.height,row.held.canvas.height);break
 }
 case 'native-unchanged-layout':{
  exactChange(model,b,a,'caseNext');ownerGesture(ev,q,b);sameAuthorityDiag(row.held,b);sameAuthorityDiag(row.same,b);eq(row.held.projectionEpoch,row.same.projectionEpoch);eq(row.held.canvas,row.same.canvas);eq(row.held.camera,row.same.camera);break
 }
 case 'native-drag-return':{
  exactChange(model,b,a);const {d,u}=ownerGesture(ev,q,b);assert.ok(moves.some(e=>e.id===d.id&&Math.hypot(e.x-q.x,e.y-q.y)>5)&&u.x===q.x&&u.y===q.y);break
 }
 case 'native-touch-cancel':{
  exactChange(model,b,a);const d=trusted(ev,'touch','pointerdown'),z=trusted(ev,'touch','pointercancel');assert.equal(d.length,1);assert.equal(z.length,1);primaryDown(d[0],q,b);assert.ok(d[0].id===z[0].id&&d[0].at<=z[0].at);assert.equal(trusted(ev,'touch','pointerup').length,0);break
 }
 case 'native-two-touch-camera':{
  exactChange(model,b,a);const d=trusted(ev,'touch','pointerdown'),u=trusted(ev,'touch','pointerup');assert.equal(d.length,2);assert.equal(u.length,2);primaryDown(d[0],q,b);assert.ok(d[0].id!==d[1].id&&d[0].primary&&!d[1].primary&&d[1].target&&d[1].currentTarget&&d[1].owned&&d[1].button===0&&d[1].buttons===1&&d[1].at<=Math.min(...u.map(x=>x.at)));eq(new Set(d.map(x=>x.id)),new Set(u.map(x=>x.id)));const mid=verifyState(model,row.middle,b),moved=verifyState(model,row.moved,b);exactChange(model,b,mid);exactChange(model,mid,moved);assert.ok(mid.native.at<=moved.native.at&&moved.camera.zoom!==mid.camera.zoom&&trusted(ev,'touch','pointermove').some(e=>e.id===d[1].id&&e.at>=mid.native.at&&e.at<=moved.native.at));break
 }
 case 'native-mouse-touch-arbitration':{
  const touch=trusted(ev,'touch','pointerdown');assert.equal(mouseDown.length,1);assert.equal(touch.length,1);primaryDown(mouseDown[0],q,b);assert.ok(touch[0].at>=mouseDown[0].at&&touch[0].target&&touch[0].currentTarget);const beforeMouse=row.beforeMouseRelease;assert.ok(beforeMouse.length>0);eq(beforeMouse,ev.slice(0,beforeMouse.length));const cut=ev.indexOf(touch[0]),retired=ev.slice(0,cut).some(e=>e.trusted&&e.id===mouseDown[0].id&&['pointerup','pointercancel','lostpointercapture'].includes(e.type));assert.equal(row.actualOverlapBeforeRetirement,!retired);const middle=verifyState(model,row.afterTouchBeforeMouseRelease,b);if(!retired)exactChange(model,b,middle);assert.ok([0,1].includes(a.counts.writes-b.counts.writes));exactChange(model,b,a,a.counts.writes===b.counts.writes?null:'caseNext');if(!retired&&a.counts.writes>b.counts.writes)assert.ok(mouseUp.some(e=>e.id===mouseDown[0].id&&e.primary&&e.button===0&&e.buttons===0&&e.owned&&e.at>=middle.native.at));break
 }
 case 'native-held-owner-real-context-loss':{
  exactChange(model,b,a,'lost');sameAuthorityDiag(row.held,b);const d=mouseDown[0],g=trusted(ev,'mouse','gotpointercapture')[0];assert.equal(mouseDown.length,1);primaryDown(d,q,b);assert.ok(g&&g.id===d.id&&g.captured&&row.owner===d.id);const loss=row.glEvents.filter(x=>x.trusted===true&&x.actualLost===true&&x.type==='webglcontextlost');assert.equal(loss.length,1);eq(loss[0].document,b.native.document);assert.ok(clock(loss[0].at)&&clock(loss[0].nativeTimeStamp)&&loss[0].nativeTimeStamp<=loss[0].at&&g.at<loss[0].at&&loss[0].at<=a.native.at&&loss[0].raw===b.raw&&loss[0].writes===b.counts.writes&&loss[0].attempts===b.counts.attempts);assert.equal(row.lostRaw,a.raw);assert.ok(row.actualAfterLoss.poseVisible===false&&row.actualAfterLoss.authority.writer===false&&row.actualAfterLoss.authority.session.raw===a.raw);break
 }
 default:throw Error('Unexpected actual pointer case name');
 }
 return {name:row.name,document:b.native.document,sourceUUID:b.native.sourceUUID,sourceGroupUUID:b.native.groupUUID,actualNativeEvents:ev.length,rawChanged:b.raw!==a.raw,sourceWrites:a.counts.writes-b.counts.writes,directGeometry:proof,...(motionProof?{directMovement:motionProof}:{}),...(row.name==='native-mouse-touch-arbitration'?{actualOverlapBeforeRetirement:row.actualOverlapBeforeRetirement}: {})}
}
export async function verifyPointerCases(root,model,r,ledger){
 assert.ok(Array.isArray(r.pointerCases)&&Array.isArray(r.pointerTargets));eq(r.pointerCases.map(x=>x.name),CASES);eq(r.pointerTargets.map(x=>x.index),CASES.map((_,i)=>i));const rows=[];
 for(const [i,row]of r.pointerCases.entries()){assert.equal(row.targetIndex,i);const proof=await verifyCase(root,model,row,r.pointerTargets[i]);const d=localDoc(ledger,r,row.before);eq(localDoc(ledger,r,row.after),d);rows.push({...proof,nativeCurrentDocument:d})}return rows
}
export async function selftestPointer(root,model,raw,p=null){
 await assert.rejects(()=>verifyPointerCases(root,model,{pointerCases:Array(12).fill({}),pointerTargets:Array(12).fill({})},{}));
 p=p??await modeledDirectProbe(root,model,raw);const f=p.nativeFrameBefore,c=f.camera,q=p.chosen,doc=f.document,cam={position:c.position,projection:c.projection,matrix:c.world,target:c.quaternion,zoom:c.zoom,width:.19},passive={raw,writes:f.writes,attempts:f.writes,authorityText:WRITER,sourceVisible:true,canvasHidden:false},n={document:doc,at:3,sourceUUID:f.sourceUUID,groupUUID:p.groupUUID,cubeUUID:f.nodes.find(x=>x.name==='inert_cube').uuid,sceneUUID:f.sceneUUID,cameraUUID:c.uuid,raw,writes:f.writes,attempts:f.writes,authorityText:WRITER,leases:f.held,camera:cam},b={native:n,raw,counts:{reads:3,writes:f.writes,attempts:f.writes},camera:cam,passive,page:1,frame:{frameId:2,frameURL:doc.documentURL,frameName:'',isMainFrame:true}},c2={...cam,position:[1,0,0]},a={...structuredClone(b),native:{...n,at:8,camera:c2},camera:c2};
 const d={ready:true,poseVisible:true,historyMode:false,authority:{writer:true,session:{raw,rawKnown:true,unknown:false,invalid:false,failed:false}},actual:{sourceUUID:f.sourceUUID,stationaryCubeUUID:n.cubeUUID},camera:p.camera},t={before:d,probe:p};
 const rect=Object.fromEntries(['left','right','top','bottom','width','height'].map(k=>[k,f.canvas[k]])),event=(type,at,x,y,button,buttons)=>({type,at,nativeTimeStamp:at,trusted:true,id:1,pointerType:'mouse',primary:true,button,buttons,x,y,target:true,currentTarget:true,owned:true,captured:true,rect,domOwner:{tag:'CANVAS',id:'model',sameCanvas:true,connected:true},document:doc,sourceUUID:n.sourceUUID,sourceGroupUUID:n.groupUUID,sceneUUID:n.sceneUUID,cameraUUID:n.cameraUUID,raw,writes:n.writes,attempts:n.attempts,authorityText:WRITER});
 const row={name:CASES[0],before:b,after:a,events:[event('pointerdown',4,q.x,q.y,2,2),event('pointermove',5,q.x+8,q.y+8,-1,2),event('pointerup',6,q.x+8,q.y+8,2,0)]};assert.equal((await verifyCase(root,model,row,t)).sourceWrites,0);
 const controls=[x=>x.events[0].trusted=false,x=>x.events[0].id=3,x=>x.events[0].at=0,x=>x.events[1].sourceGroupUUID='forged',x=>x.after.native.leases=[],x=>x.after.native.raw='forged',x=>x.events[1].writes=2,x=>x.after.camera=x.before.camera,x=>{x.before.native.authorityText=x.before.passive.authorityText=x.after.native.authorityText=x.after.passive.authorityText='Not Exclusive writer';for(const e of x.events)e.authorityText='NOT WRITER'},x=>x.events[1].nativeTimeStamp=-42,x=>x.events[1].nativeTimeStamp=1,x=>x.events[0].nativeTimeStamp=true,x=>x.events[2].owned=1,x=>{x.events[2].x=9999;x.events[2].y=-9999;x.events[2].owned=false;x.events[2].domOwner=null},x=>x.events[1].authorityText='NOT WRITER'];
 for(const f of controls){const bad=structuredClone(row);f(bad);await assert.rejects(()=>verifyCase(root,model,bad,t))}
 for(const f of [x=>delete x.probe.rows,x=>delete x.probe.matches,x=>x.probe.chosen.original='true',x=>x.probe.chosen.neighbors[0].x=9999,x=>x.probe.chosen.neighbors[0].primitive='fake',x=>x.probe.chosen.neighbors[0].point=[123,456,789],x=>x.probe.chosen.neighbors[0].uv=[1,0]]){const bad=structuredClone(t);f(bad);await assert.rejects(()=>verifyCase(root,model,row,bad))}
 return {modeledCPUOnly:true,oldCountOnlyAdverseRejected:true,positiveCase:row.name,additionalAdversaries:controls.length+7}
}
