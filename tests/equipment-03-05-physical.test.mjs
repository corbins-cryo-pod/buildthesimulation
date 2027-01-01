import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {createPhysical,D,zero,guardPose,views,fit,pickVisible,PINS,currentPhysicalOwner,currentPhysicalControl,currentStationControls} from '../src/lib/equipment/03-05/physical-detail.mjs';
import {loadSources} from '../scripts/equipment-models/03-05/source-geometry.mjs';
const model=createPhysical(),eps=2e-7,v=(...a)=>new T.Vector3(...a),byName=n=>{const o=model.root.getObjectByName(n);assert(o,n);return o},bound=o=>new T.Box3().setFromObject(o,true);
const sha=b=>createHash('sha256').update(b).digest('hex');
function glb(b){assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);return JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())}
function descendants(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false}
function actualTriangles(o){
 const p=o.geometry.attributes.position,ind=o.geometry.index,c=ind?.count??p.count,out=[];
 for(let i=0;i<c;i+=3){const a=[0,1,2].map(j=>v().fromBufferAttribute(p,ind?ind.getX(i+j):i+j).applyMatrix4(o.matrixWorld)),e=a[1].clone().sub(a[0]),f=a[2].clone().sub(a[0]),n=e.clone().cross(f);if(n.lengthSq()<1e-22)continue;out.push({a,edges:[e,a[2].clone().sub(a[1]),a[0].clone().sub(a[2])],n:n.normalize(),b:new T.Box3().setFromPoints(a),o})}
 return out
}
function cross(a,b){
 // Exact world indexed triangle separation. Exclude coplanar/tangent contact; nonzero sidedness is required on both actual planes.
 if(!a.b.intersectsBox(b.b))return false;
 const side=(A,B)=>{const vals=B.a.map(z=>z.clone().sub(A.a[0]).dot(A.n));return Math.min(...vals)<-eps&&Math.max(...vals)>eps};
 if(!side(a,b)||!side(b,a))return false;
 for(const e of a.edges)for(const f of b.edges){const ax=e.clone().cross(f);if(ax.lengthSq()<1e-22)continue;ax.normalize();const x=a.a.map(z=>z.dot(ax)),y=b.a.map(z=>z.dot(ax));if(Math.max(...x)<Math.min(...y)-eps||Math.max(...y)<Math.min(...x)-eps)return false}
 return true
}
const step=.018;
function cells(b,fn){for(let x=Math.floor(b.min.x/step);x<=Math.floor(b.max.x/step);x++)for(let y=Math.floor(b.min.y/step);y<=Math.floor(b.max.y/step);y++)for(let z=Math.floor(b.min.z/step);z<=Math.floor(b.max.z/step);z++)fn(x+','+y+','+z)}
function indexedSweep(group,path,exclude=[]){
 const motion=model.parts.filter(o=>descendants(o,group)),fixed=model.parts.filter(o=>!descendants(o,group)&&!exclude.some(g=>descendants(o,g)));
 model.apply(path[0]);const grid=new Map(),fixedBounds=new Map();
 for(const o of fixed){fixedBounds.set(o,bound(o));for(const t of actualTriangles(o))cells(t.b,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(t)})}
 let count=0,comparisons=0;const hits=[],pairs={};
 for(const [i,q] of path.entries()){model.apply(q);for(const o of motion){const b=bound(o);if(![...fixedBounds.values()].some(x=>x.intersectsBox(b)))continue;
   for(const a of actualTriangles(o)){const near=new Set();cells(a.b,k=>{for(const h of grid.get(k)??[])near.add(h)});for(const z of near){if(!a.b.intersectsBox(z.b))continue;comparisons++;if(cross(a,z)){count++;const key=o.name+' ↔ '+z.o.name;pairs[key]=(pairs[key]??0)+1;if(hits.length<30)hits.push([i,o.name,z.o.name])}}}
 }}
 model.apply({...zero});return {count,comparisons,hits,pairs};
}
test('Pinned original direct and compressed/decompressed historical assets and offline source paths unchanged',()=>{
 const a=readFileSync('public'+PINS.direct.url),b=readFileSync('public'+PINS.history.url),c=gunzipSync(b);
 assert.deepEqual([a.length,sha(a),b.length,sha(b),c.length,sha(c)],[PINS.direct.bytes,PINS.direct.sha,PINS.history.bytes,PINS.history.sha,PINS.history.rawBytes,PINS.history.rawSha]);
 const x=glb(a),y=glb(c);assert.equal(x.nodes.length,12);assert.equal(x.nodes[10].name,'dummy');assert.equal(x.images?.length??0,0);assert.equal(y.nodes.length,165);assert.equal(y.images.length,2);
});
test('All physical owned indexed source triangles, cabinet and genuine support contact',()=>{
 model.apply({...zero});const b=bound(model.root);assert(Math.abs(b.min.y)<eps);assert.equal(model.parts.length,196);assert.equal(model.owners.size,model.parts.length);assert.equal(model.metrics().triangles,81520);
 for(const o of model.parts){assert.equal(model.owners.get(o),o.userData.part);assert(o.geometry.attributes.position.count>0);assert([...o.matrixWorld.elements].every(Number.isFinite));assert(bound(o).min.toArray().every(Number.isFinite))}
 for(const x of [-.2325,.2325])for(const z of [-.227,.227]){const b=bound(byName('Folded side supporting return '+x+':'+z)),sheet=bound(byName(x<0?'Satin side sheet -0.2325':'Right side upper sheet')),sign=Math.sign(x),outer=sign>0?b.max.x-D.cx:D.cx-b.min.x,innerSkin=sign>0?sheet.min.x-D.cx:D.cx-sheet.max.x,outerSkin=sign>0?sheet.max.x-D.cx:D.cx-sheet.min.x;assert(Math.abs(outer-.2235)<eps);assert(Math.abs(outer-innerSkin-.001)<eps);assert(outerSkin-outer>.0189)}
 const deck=bound(byName('Rounded polished top/deck edge'));
 for(const i of [1,4,6,9]){const f=bound(byName('Guard lower supporting foot '+i));assert(Math.abs(f.min.y-deck.max.y)<eps)}
 const lid=bound(byName('Polished circular lid underside')),seat=bound(byName('Lid recessed supporting seat'));assert(Math.abs(lid.min.y-seat.max.y)<eps);
 for(const x of [-.08,.08]){const sock=byName('Blind socket bottom '+x),floor=byName('Blind central support floor');assert(Math.abs(bound(sock).min.y-bound(floor).max.y)<eps);}
 const ann=byName('Fixed inner seat annulus with genuine blind socket openings'),check=(x,z)=>{const ray=new T.Raycaster(v(D.cx+x,D.deck+.059,z),v(0,-1,0),0,.03);return ray.intersectObject(ann).length};assert.equal(check(-.080,0),0);assert.equal(check(.080,0),0);assert(check(.080,.018)>0);
 for(const x of [-.062,.062]){const f=byName('Fixed hinge foot '+x);assert(Math.abs(bound(f).min.y-deck.max.y)<eps)}
 const dp=byName('Inset satin access door with true circular opening'),pr=new T.Raycaster(v(D.doorX+.373,.443+.118,D.doorZ+.080),v(0,0,-1),0,.15);assert.equal(pr.intersectObject(dp).length,0);assert(pr.intersectObject(byName('Recessed circular pull backing')).length>0);
 const sideRay=new T.Raycaster(v(.4,.25-.080+.008,-.022),v(-1,0,0),0,.4);assert.equal(sideRay.intersectObject(byName('Right side front vent return')).length,0);assert(sideRay.intersectObject(byName('Side vent blind recessed backing')).length>0);
 for(let col=0;col<11;col++)for(let row=0;row<3;row++){const rearRay=new T.Raycaster(v(-.374+.030*col,.105+.035*row,-.50),v(0,0,1),0,.5);assert(rearRay.intersectObject(byName('Rear passive dark recessed vent backing')).length>0);assert.equal(rearRay.intersectObject(byName('Rear satin casing with 33 exact inherited low vent openings')).length,0);}
 const identity=byName('Exact inherited documentary front identity');assert.equal(identity.material.opacity,0);const nominal=identity.geometry.clone(),texture=new T.Texture({width:720,height:135}),mat=new T.MeshBasicMaterial({map:texture,transparent:true});const src=new T.Mesh(nominal,mat);src.userData.benchMeshIndex=163;const mock={children:Array(164)};mock.children[163]=src;assert.equal(model.attachIdentity(mock),identity);assert.equal(identity.material,src.material);const oldPos=src.geometry.attributes.position.array[0];src.geometry.attributes.position.array[0]+=.001;assert.throws(()=>model.attachIdentity(mock));src.geometry.attributes.position.array[0]=oldPos;src.userData.benchMeshIndex=162;assert.throws(()=>model.attachIdentity(mock));src.userData.benchMeshIndex=163;identity.material=new T.MeshBasicMaterial({transparent:true,opacity:0});
 const id=model.guard.uuid;model.apply({guard:1,lid:0,door:0});assert.equal(model.guard.uuid,id);
 const hoop=byName('Guard parking loop flat supporting bridge'),hook=byName('Side parking hook retaining lower support');
 const a=new T.Raycaster(v(D.parkX+.009,D.parkY+.140,0),v(0,1,0),0,.04),hh=a.intersectObject(hoop);assert(hh.length);const low=Math.min(...hh.map(x=>x.point.y));assert(Math.abs(low-bound(hook).max.y)<eps,[low,bound(hook).max.y].join(' '));model.apply({...zero});
});
test('Exact dry guard path has no sampled transformed indexed triangle penetrations',()=>{
 const phases=[0,.23,.46,.63,.80,.94,1],p=new Set(phases);for(let i=0;i<=80;i++)p.add(i/80);
 const result=indexedSweep(model.guard,[...p].sort((a,b)=>a-b).map(guard=>({guard,lid:0,door:0})));console.log('guard indexed',JSON.stringify(result));assert.equal(result.count,0,JSON.stringify(result.hits));
});
test('Exact dry hinged lid and access door have no transformed indexed triangle penetrations',()=>{
 const lid=indexedSweep(model.lid,Array.from({length:51},(_,i)=>({guard:1,lid:i/50,door:0})));
 console.log('lid indexed',JSON.stringify(lid));assert.equal(lid.count,0,JSON.stringify(lid.hits));
 const door=indexedSweep(model.door,Array.from({length:41},(_,i)=>({guard:1,lid:1,door:i/40})));
 console.log('door indexed',JSON.stringify(door));assert.equal(door.count,0,JSON.stringify(door.hits));
});
test('Dry discrete source poses retain same meshes and exact original transforms on return; invalid interpose rejected',()=>{
 model.apply({...zero});const rows=model.parts.map(o=>[o.uuid,o.matrixWorld.elements.slice()]),guard=model.guard.uuid,lid=model.lid.uuid,door=model.door.uuid;
 for(const q of [{guard:1,lid:0,door:0},{guard:1,lid:1,door:0},{guard:1,lid:1,door:1},{guard:1,lid:0,door:1},{guard:0,lid:0,door:1},{...zero}])model.apply(q);
 assert.deepEqual(model.parts.map(o=>[o.uuid,o.matrixWorld.elements.slice()]),rows);assert.deepEqual([model.guard.uuid,model.lid.uuid,model.door.uuid],[guard,lid,door]);
 for(const q of [{guard:.5,lid:1,door:0},{guard:0,lid:.1,door:0},{guard:0,lid:0,door:NaN},{guard:0,lid:0,door:-1},{guard:0,lid:0,door:0,extra:3}])assert.throws(()=>model.apply(q));
 for(const t of [-1,1.1,NaN,Infinity])assert.throws(()=>guardPose(t));
});
test('Independent source named camera at representative desktop and narrow aspect, actual selected owner rays',()=>{
 const sizes=[[1328,680],[255,460],[325,460],[703,460]];
 for(const [w,h] of sizes)for(const [name,q] of Object.entries(views)){const camera=new T.OrthographicCamera(-1,1,1,-1,.003,10);fit(camera,name,w/h);assert(camera.matrixWorld.elements.every(Number.isFinite));assert(camera.projectionMatrix.elements.every(Number.isFinite));const p=v(...q.t).project(camera);assert(Math.abs(p.x)<eps&&Math.abs(p.y)<eps)}
 const cases=[['guard','guard',{...zero}],['parking','guard',{guard:1,lid:0,door:0}],['chamber','seat',{guard:1,lid:1,door:0}],['hinge','hinge',{guard:1,lid:1,door:0}],['door','door',{guard:0,lid:0,door:0}]];
 for(const [name,owner,q] of cases)for(const [w,h] of sizes){model.apply(q);const camera=new T.OrthographicCamera(-1,1,1,-1,.003,10);fit(camera,name,w/h);const ray=new T.Raycaster();let count=0;for(let y=0;y<31;y++)for(let x=0;x<31;x++){ray.setFromCamera(new T.Vector2(-.98+1.96*x/30,-.98+1.96*y/30),camera);if(model.owners.get(pickVisible(ray,model.root)?.object)===owner)count++}assert(count>=1,[name,owner,w,count].join(' '))}
 model.apply({...zero});
});
test('Shared overview contains every actual original, historical and enhanced source vertex at five native/offline aspect ratios',async()=>{
 const {direct,history,physical,images}=await loadSources();const identity=physical.root.getObjectByName('Exact inherited documentary front identity');assert.equal(identity.material,history.children[163].material);assert.equal(identity.material.map.image.sourceImage,0);assert.deepEqual([images[0].width,images[0].height],[720,135]);
 for(const [w,h] of [[1050,820],[1328,680],[255,460],[325,460],[703,460]]){const camera=new T.OrthographicCamera(-1,1,1,-1,.003,30);fit(camera,'overview',w/h);for(const root of [direct,history,physical.root]){root.updateMatrixWorld(true);let max=0;root.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const q=v().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld).project(camera);max=Math.max(max,Math.abs(q.x),Math.abs(q.y));assert(Number.isFinite(q.z));}});assert(max<=.96,[root.name,w,max].join(' '))}}
});
test('Exact current station canvas, frame, label, ancestor and source controls reject former or foreign DOM owners',()=>{
 const ids=new Map(),doc={getElementById:id=>ids.get(id)??null};
 function node(id,tagName,parentElement){const o={id,tagName,parentElement,ownerDocument:doc,isConnected:true,getRootNode:()=>doc,contains(n){for(let p=n;p;p=p.parentElement)if(p===this)return true;return false}};if(id)ids.set(id,o);return o}
 const parent=node('', 'MAIN',null),root=node('sav-doc-root','ARTICLE',parent),section=node('','SECTION',root),frame=node('sav-doc-frame','DIV',section),cv=node('sav-doc-canvas','CANVAS',frame),label=node('sav-doc-label','SPAN',frame),foreign=node('','SECTION',parent);
 const own=()=>currentPhysicalOwner(doc,root,parent,section,frame,cv,label),ctl=o=>currentPhysicalControl(doc,root,o);
 assert(own());const select=node('sav-doc-asset','SELECT',section),button=node('sav-doc-guard','BUTTON',section),viewGroup=node('sav-doc-views','DIV',section),viewButtons=Object.keys(views).map(name=>{const o=node('','BUTTON',viewGroup);o.dataset={view:name};return o});viewGroup.children=viewButtons;const view=viewButtons[0];assert(ctl(select)&&ctl(button)&&ctl(view));
 const records={asset:select,labels:node('sav-doc-labels','INPUT',section),guard:button,lid:node('sav-doc-lid','BUTTON',section),door:node('sav-doc-door','BUTTON',section),views:viewGroup,status:node('sav-doc-status','P',section),part:node('sav-doc-part','P',section)};
 const station=()=>currentStationControls(doc,root,section,records,viewButtons);assert(station());
 for(const [o,k,bad] of [[cv,'parentElement',foreign],[frame,'parentElement',foreign],[label,'parentElement',section],[section,'parentElement',foreign],[root,'parentElement',foreign],[frame,'isConnected',false],[cv,'id','former-canvas'],[label,'id','foreign-label'],[cv,'ownerDocument',{}],[label,'getRootNode',()=>foreign],[root,'tagName','DIV']]){const old=o[k];o[k]=bad;assert.equal(own(),false,k);o[k]=old;assert(own())}
 for(const o of [root,frame,cv,label]){ids.set(o.id,{...o});assert.equal(own(),false,o.id);ids.set(o.id,o);assert(own())}
 for(const o of [select,button,view]){const old=o.parentElement;o.parentElement=foreign;assert.equal(ctl(o),false);o.parentElement=old;assert(ctl(o))}
 ids.set(select.id,{...select});assert.equal(ctl(select),false);ids.set(select.id,select);assert(ctl(select));button.id='foreign-control';assert.equal(ctl(button),false);button.id='sav-doc-guard';assert(ctl(button));view.tagName='SPAN';assert.equal(ctl(view),false);view.tagName='BUTTON';assert(ctl(view));
 for(const o of Object.values(records)){const old=o.parentElement;o.parentElement=foreign;assert.equal(station(),false,o.id);o.parentElement=old;assert(station())}
 for(const o of Object.values(records)){ids.set(o.id,{...o});assert.equal(station(),false,o.id);ids.set(o.id,o);assert(station())}
 const oldView=view.dataset.view;view.dataset.view='foreign';assert.equal(station(),false);view.dataset.view=oldView;assert(station());viewGroup.children=[...viewButtons].reverse();assert.equal(station(),false);viewGroup.children=viewButtons;assert(station());
 const client=readFileSync('src/lib/equipment/03-05/physical-client.mjs','utf8');assert.equal([...client.matchAll(/sourceViews\.forEach/g)].length,2);assert.doesNotMatch(client,/document\.querySelectorAll\('#sav-doc-views button'\)/);assert.match(client,/function hide\(\)\{if\(!owns\(\)\)return/);assert.match(client,/function controls\(ok\)\{if\(!owns\(\)\)return/);assert.match(client,/function invalidate\(message\)\{clear\(\);if\(!owns\(\)\)return/);assert.match(client,/if\(departed\|\|lost\|\|!owns\(\)\|\|!renderer/);assert.match(client,/owns\(\)&&currentPhysicalControl\(document,root,e\.currentTarget\)/);assert.match(client,/if\(currentFrame\(\)\)use\(a\);e\.currentTarget\.value=asset/);
});
test('Source controls stay documentary, exact original solver routes separate and native trusted input/GL retained',()=>{
 const page=readFileSync('src/pages/simulations/equipment/03-05/review.astro','utf8'),client=readFileSync('src/lib/equipment/03-05/physical-client.mjs','utf8');
 assert.match(page,/Original dry geometric gauge/);assert.match(page,/No gas lines, chemicals, heaters, controls, pressure, deposition, vacuum, actual safety or calibration function/);assert.match(client,/e\.isTrusted===true&&!departed&&!document\.hidden/);assert.match(client,/r\.arrayBuffer\(\)/);assert.match(client,/await sha\(b\)!==p\.rawSha/);assert.match(client,/!renderer\.getContext\(\)\.isContextLost\(\)/);assert.match(client,/camera\.matrixWorld\.elements\.slice\(\)/);assert.doesNotMatch(client,/localStorage|sessionStorage|indexedDB|fetch\([^\n]+POST/);
});
