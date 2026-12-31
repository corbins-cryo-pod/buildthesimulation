import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import * as T from '../../../public/vendor/three/three.module.js';
import {OrbitControls} from '../../../public/vendor/three/OrbitControls.js';
import * as solver from '../../../public/equipment/12-06/stack.mjs';
import {KEY,SOURCES,createCodec,encodeUnits} from '../../../public/equipment-prototypes/12-06/current/session.mjs';
import {buildRig,fixedView,EXPECTED,HISTORY_OFFSET} from '../../../public/equipment-prototypes/12-06/current/rig.mjs';
const j=p=>JSON.parse(read('public/equipment/12-06/'+p)),c=createCodec(solver,...['reference-plan.json','example-section.json','verification.json','vr-station.json','references.json'].map(j));
const sha=b=>createHash('sha256').update(b).digest('hex'),hex=b=>Buffer.from(b).toString('hex');
const r=buildRig(T,read('public'+SOURCES.model.path),gunzipSync(read('public'+SOURCES.history.path)),j('vr-station.json'));
const qpath='equipment-prototypes/12-06/current/';
const eq=(a,b)=>assert.deepEqual(a,b),close=(a,b,n=1e-10)=>{assert(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=n,JSON.stringify({a,b,n}))};
function sameNumbers(a,b,n=1e-10){assert.equal(a.length,b.length);a.forEach((v,i)=>close(v,b[i],n))}
function camera(asset,view,w,h){const f=fixedView(asset,view),aspect=w/h,field=Math.max(f.width,f.height*aspect),cam=new T.OrthographicCamera(-field/2,field/2,field/aspect/2,-field/aspect/2,f.near,f.far),o=new OrbitControls(cam);cam.position.fromArray(f.eye);o.target.fromArray(f.target);o.minZoom=.5;o.maxZoom=10;o.update();cam.updateProjectionMatrix();cam.updateMatrixWorld(true);return {cam,field}}
function replayGeometry(group){
 const s=group.snapshot.scene,b=group.snapshot.host,a=group.snapshot.canvas;assert(s&&b.width>0&&b.height>0);assert(s.asset==='direct'||s.asset==='history');r.selectAsset(s.asset);
 const {cam,field}=camera(s.asset,s.view,b.width,b.height);
 // Every geometry sample is a fixed native preset. Exact pinned OrbitControls produces near-pole basis.
 close(s.fieldWidth,field,1e-12);assert.equal(s.zoom,1);sameNumbers(s.camera,cam.matrixWorld.elements,1e-12);sameNumbers(s.projection,cam.projectionMatrix.elements,1e-12);sameNumbers(s.worldInverse,cam.matrixWorldInverse.elements,1e-12);
 eq(s.bounds,r.sourceBounds);const src=s.asset==='direct'?r.direct:r.historical;eq(src.counts,EXPECTED[s.asset]);assert.equal(s.source.length,src.meshes.length);assert.equal(new Set(s.source.map(x=>x.uuid)).size,src.meshes.length);eq(s.source.map(x=>x.name),src.meshes.map(x=>x.name));
 // Every surveyed point, including misses, must be reciprocal to the retained native survey and original model.
 const queries=group.geometry;assert(Array.isArray(queries)&&queries.length>=9);
 const roster=[],seen=new Set(),query=(x,y)=>{x=Math.round(x);y=Math.round(y);const k=x+','+y;if(seen.has(k))return;seen.add(k);if(x>=a.left&&x<a.right&&y>=a.top&&y<a.bottom)roster.push([x,y])};
 for(let y=1;y<6;y++)for(let x=1;x<6;x++)query(a.left+a.width*x/6,a.top+a.height*y/6);
 if(group.target){const mesh=r.direct.meshes.find(x=>r.direct.tags.get(x).originalName===group.target.name);assert(mesh);const p=new T.Box3().setFromObject(mesh,true).getCenter(new T.Vector3()).project(cam),cx=a.left+(p.x+1)*a.width/2,cy=a.top+(1-p.y)*a.height/2;for(const dy of [-3,0,3])for(const dx of [-3,0,3])query(cx+dx,cy+dy)}
 eq(queries.map(q=>[q.x,q.y]),roster);
 for(const row of queries){assert(row.x>=a.left&&row.x<a.right&&row.y>=a.top&&row.y<a.bottom);const ray=new T.Raycaster();ray.setFromCamera({x:2*(row.x-a.left)/a.width-1,y:1-2*(row.y-a.top)/a.height},cam);const exp=r.nearest(ray),got=row.hit;
  if(!exp){assert.equal(got,null);continue}assert(got);for(const k of ['asset','nodeIndex','index','primitive','originalName','label','source','authored','action','value','faceIndex'])eq(got[k],exp[k]);close(got.distance,exp.distance,1e-9);sameNumbers(got.world,exp.world,1e-9);
  assert.equal(got.sourceUUID,s.source[src.meshes.findIndex(m=>{const t=src.tags.get(m);return t.nodeIndex===exp.nodeIndex&&t.primitive===exp.primitive})].uuid);
 }
 if(group.target){assert(group.target.query>=0&&group.target.query<queries.length);const h=queries[group.target.query].hit;assert(h&&h.originalName===group.target.name&&h.action===group.target.action);}
 return {asset:s.asset,view:s.view,queries:queries.length,hits:queries.filter(x=>x.hit).length,target:group.target??null,field,sourceDraws:src.meshes.length};
}
function surveyContract(caseName,groups){
 const expected=new Map();
 if(caseName==='geometry_direct'||caseName==='geometry_history'){
  const asset=caseName.split('_')[1];for(const view of ['whole','front','rear','side','top','stand','scanner','stage','desk','controls'])expected.set(asset+'-'+view,{asset,view,target:null});
  expected.set(asset+'-alternate-matte',{asset,view:'whole',target:null});
  if(asset==='history')expected.set('history-passive-before',{asset,view:'controls',target:null});
 }else if(caseName==='pointer'){
  for(const [name,view,target,action] of [['mouse-cycle-before','desk','Workstation_monitor_screen','cyclePlane'],['pen-center-before','stage','Inert_stack_window','center'],['touch-measure-before','controls','Workstation_stack_button','measure'],['negative-before','controls','Workstation_stack_button','measure']])expected.set(name,{asset:'direct',view,target:{name:target,action}});
 }
 const seen=new Set();
 for(const g of groups){
  const e=expected.get(g.name);
  if(!e){assert(!Object.hasOwn(g,'geometry')&&!Object.hasOwn(g,'target'),'unexpected source survey');continue}
  assert(!seen.has(g.name));seen.add(g.name);
  assert(g.snapshot?.scene&&g.snapshot.scene.asset===e.asset&&g.snapshot.scene.view===e.view&&Array.isArray(g.geometry),'missing or wrong source survey');
  if(e.target){assert(g.target&&Object.keys(g.target).sort().join(',')==='action,name,query'&&Number.isSafeInteger(g.target.query)&&g.target.query>=0&&g.target.query<g.geometry.length);assert.equal(g.target.name,e.target.name);assert.equal(g.target.action,e.target.action)}
  else assert(!Object.hasOwn(g,'target'),'unexpected active source target');
 }
 assert.equal(seen.size,expected.size,'missing required source survey groups');
}
function validateRaster(got,m,measured){
 if(!measured?.present){assert.equal(hex(got),hex(m.rgba));return}
 const [x0,y0,x1,y1]=measured.edgeBoundsUm,[dx,dy]=m.spacingUm,a=x0/dx+.5,b=x1/dx+.5,d=y0/dy+.5,e=y1/dy+.5;
 assert([a,b,d,e].every(Number.isInteger)&&a>0&&d>0&&b<m.width&&e<m.height&&b-a>=3&&e-d>=3);
 // A real native .6 px tan stroke spans the two adjacent pixel supports of each
 // integral edge. Quantized alpha can differ slightly across Skia antialiasing;
 // all three channels must share a quantized source-over blend within one 8bit
 // rounding unit. No arbitrary color changes or one-pixel rectangle substitutes.
 const tan=[232,184,117],alpha=new Map();
 for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++){
  const k=(y*m.width+x)*4,base=m.rgba.subarray(k,k+4),out=got.subarray(k,k+4);assert.equal(out[3],255);
  if(hex(out)===hex(base))continue;
  assert((x===a-1||x===a||x===b-1||x===b)&&y>=d-1&&y<=e||(y===d-1||y===d||y===e-1||y===e)&&x>=a-1&&x<=b,'unexpected raster mutation');
  const fits=[];for(let q=1;q<=166;q++)if(tan.every((v,i)=>Math.abs(out[i]-Math.round((base[i]*(255-q)+v*q)/255))<=1))fits.push(q);
  assert(fits.length,'non-tan source-over raster ink');alpha.set(k,fits);
 }
 const occupied=(x,y)=>{const found=alpha.get((y*m.width+x)*4);assert(found?.some(q=>q>=45&&q<=110),JSON.stringify({x,y,reason:'missing actual .6px edge support'}))};
 for(let y=d+1;y<e-1;y++)for(const x of [a-1,a,b-1,b])occupied(x,y);
 for(let x=a+1;x<b-1;x++)for(const y of [d-1,d,e-1,e])occupied(x,y);
}
function snapshot(g){
 const s=g.snapshot;if(!s.report){assert.equal(s.scene,null);assert.equal(s.inspectionRaw,null);return {name:g.name,terminal:s.phase,rawSha:s.raw===null?null:sha(Buffer.from(s.raw,'utf16le'))}}
 const p=c.parseRaw(s.raw),report=c.report(p.state),m=c.raster(p.state);eq(s.inspectionRaw,s.raw);eq(s.report,report);eq(s.scene.raw,s.raw);assert.equal(s.scene.authority,s.authority);eq(s.raster.width,m.width);eq(s.raster.height,m.height);eq(s.raster.aspect,[m.width*m.spacingUm[0],m.height*m.spacingUm[1]]);
 const got=Buffer.from(s.raster.rgba,'hex');assert.equal(got.length,m.rgba.length);
 validateRaster(got,m,report.original.measurement);
 return {name:g.name,sequence:p.state.sequence,rawSha:s.raw===null?null:sha(Buffer.from(s.raw)),reportSha:sha(Buffer.from(JSON.stringify(report))),rasterSha:sha(m.rgba),geometry:g.geometry?replayGeometry(g):null};
}
function append(raw,...events){for(const [action,value=null] of events)raw=c.appendRaw(raw,{action,value});return raw}
const actionCenters=Object.fromEntries(r.direct.meshes.filter(x=>r.direct.tags.get(x).action).map(x=>[r.direct.tags.get(x).originalName,new T.Box3().setFromObject(x,true).getCenter(new T.Vector3()).toArray()]));
const seed=append(null,['plane','XZ'],['measure'],['theoryTransmission',2]),seed2=append(null,['window','high'],['measure'],['theoryExcitation',2]),corrupt='A\u0000\ud800B';
const args=process.argv.slice(2),mode=args[0];
if(mode==='seeds'){write(args[1],JSON.stringify({key:KEY,seed,seed2,corrupt,blank:c.blankRaw(),forensic:hex(encodeUnits(corrupt)),modelDraws:EXPECTED,historyOffset:HISTORY_OFFSET,actionCenters},null,2)+'\n')}
else if(mode==='published'){
 const {adaptStaticDocument,adaptStaticScript}=await import('../../viewer-publication.mjs');
 const {default:postcss}=await import('postcss');
 const dist=args[1],paths=[qpath+'index.html',...['app.mjs','rig.mjs','session.mjs','pointer.mjs','station.css','model-manifest.json'].map(x=>qpath+x),...Object.values(SOURCES).map(x=>x.path.slice(1)),...['scripts/theme.js','scripts/viewer-theme.js','styles/theme.css','styles/viewer-theme.css','styles/technical-publication.css','vendor/three/three.module.js','vendor/three/three.core.js','vendor/three/OrbitControls.js','fonts/urw-base35/URWGothic-Demi.otf','fonts/urw-base35/C059-Roman.otf','fonts/bodoni/BodoniMT-Compressed.ttf','favicon.ico']];
 const out={};for(const p of paths){const raw=read('public/'+p),served=read(dist+'/'+p);let expected=raw;if(p===qpath+'index.html')expected=Buffer.from(adaptStaticDocument(raw.toString(),p).code);if(p==='vendor/three/three.module.js')expected=Buffer.from(adaptStaticScript(raw.toString(),p).code);
 if(p==='styles/technical-publication.css'){
  // Exact committed brandTechnicalPublication transform; no arbitrary served-byte exception.
  const canonical=postcss.parse(read('public/styles/theme.css','utf8'));
  const aliases=canonical.nodes.filter(n=>n.type==='rule'&&[':root','html[data-theme="dark"]'].includes(n.selector)).map(n=>{
   const rule=n.clone();rule.nodes=rule.nodes.filter(d=>d.type==='decl'&&d.prop.startsWith('--'));
   rule.walkDecls(d=>{d.prop='--bts-site-'+d.prop.slice(2);d.value=d.value.replaceAll('var(--','var(--bts-site-');});return rule.toString();
  }).join('\n');
  assert.equal(Buffer.byteLength(aliases),1233);assert.equal(sha(Buffer.from(aliases)),'647afa39919823ec3bfb037e368a7bec79f21032f0d5dbbdac9c85df6148bdec');
  assert.equal(raw.length,5799);assert.equal(sha(raw),'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79');
  expected=Buffer.concat([Buffer.from(aliases+'\n'),raw]);assert.equal(expected.length,7033);assert.equal(sha(expected),'11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb');
  assert.equal(JSON.parse(read(dist+'/technical-publication.json','utf8'))['/'+p],sha(expected));
 }assert.equal(hex(served),hex(expected),p);out['/'+p]={bytes:served.length,sha256:sha(served),rawBytes:raw.length,rawSHA256:sha(raw)};if(p==='vendor/three/OrbitControls.js'){const bomless=served.subarray(served[0]===239&&served[1]===187&&served[2]===191?3:0);Object.assign(out['/'+p],{bomlessBytes:bomless.length,bomlessSHA256:sha(bomless)})}}
 write(args[2],JSON.stringify(out,null,2)+'\n')
}
else if(mode==='selftest'){
 const p=c.parseRaw(null),report=c.report(p.state),m=c.raster(p.state),width=760,height=530,asset='direct',view='whole',a={left:20,top:30,width,height,right:20+width,bottom:30+height},b={width,height},gcam=camera(asset,view,width,height),cam=gcam.cam;
 r.selectAsset(asset);const source=r.direct.meshes.map(x=>({uuid:x.uuid,name:x.name}));
 const scene={asset,view,zoom:1,fieldWidth:gcam.field,camera:cam.matrixWorld.elements.slice(),projection:cam.projectionMatrix.elements.slice(),worldInverse:cam.matrixWorldInverse.elements.slice(),bounds:r.sourceBounds,source,raw:null,authority:true},raster={width:m.width,height:m.height,aspect:[m.width*m.spacingUm[0],m.height*m.spacingUm[1]],rgba:hex(m.rgba)};
 const geometry=[];for(let j=1;j<6;j++)for(let i=1;i<6;i++){const x=Math.round(a.left+width*i/6),y=Math.round(a.top+height*j/6),ray=new T.Raycaster();ray.setFromCamera({x:2*(x-a.left)/a.width-1,y:1-2*(y-a.top)/a.height},cam);geometry.push({x,y,hit:r.nearest(ray)})}
 const g={name:'modeled',snapshot:{report,raw:null,inspectionRaw:null,scene,authority:true,raster,host:b,canvas:a},geometry};const tests=[];const good=snapshot(g);assert(good.geometry.hits>0);tests.push('exact original replay positive');
 const bad=(label,change)=>{const f=structuredClone(g);change(f);assert.throws(()=>snapshot(f),undefined,label);tests.push(label)};
 bad('foreign raw',f=>f.snapshot.raw='foreign');bad('falsified report',f=>f.snapshot.report.sequence=7);bad('changed native raster bytes',f=>f.snapshot.raster.rgba='00'+f.snapshot.raster.rgba.slice(2));bad('wrong camera',f=>f.snapshot.scene.camera[0]+=.001);bad('unowned source UUID',f=>f.geometry.find(q=>q.hit).hit.sourceUUID='foreign');bad('wrong source action',f=>f.geometry.find(q=>q.hit).hit.action='measure');bad('wrong world point',f=>f.geometry.find(q=>q.hit).hit.world[0]+=.001);bad('missing point roster',f=>f.geometry.length=2);bad('impossible query',f=>f.geometry[0].x=-1);bad('false source miss',f=>f.geometry.find(q=>q.hit).hit=null);bad('different source name',f=>f.snapshot.scene.source[0].name='fake');
 const measured=c.parseRaw(c.appendRaw(null,{action:'measure',value:null})),mm=c.raster(measured.state),measurement=c.report(measured.state).original.measurement,marked=Buffer.from(mm.rgba),[x0,y0,x1,y1]=measurement.edgeBoundsUm,[dx,dy]=mm.spacingUm,ax=x0/dx+.5,bx=x1/dx+.5,ay=y0/dy+.5,by=y1/dy+.5;
 const paint=(x,y)=>{const k=(y*mm.width+x)*4;for(let i=0;i<3;i++)marked[k+i]=Math.round((mm.rgba[k+i]*(255-76)+[232,184,117][i]*76)/255)};
 for(let y=ay;y<by;y++)for(const x of [ax-1,ax,bx-1,bx])paint(x,y);
 for(let x=ax;x<bx;x++)for(const y of [ay-1,ay,by-1,by])paint(x,y);
 validateRaster(marked,mm,measurement);tests.push('measured four-edge tan antialias model positive');
 const lone=Buffer.from(mm.rgba);lone[(ay*mm.width+ax)*4]+=1;assert.throws(()=>validateRaster(lone,mm,measurement));tests.push('one arbitrary edge pixel refused');
 const chroma=Buffer.from(marked);chroma[(ay*mm.width+ax)*4+1]=0;assert.throws(()=>validateRaster(chroma,mm,measurement));tests.push('wrong edge chroma refused');
 for(const [label,coords] of [['left',Array.from({length:by-ay},(_,i)=>[[ax-1,ay+i],[ax,ay+i]]).flat()],['right',Array.from({length:by-ay},(_,i)=>[[bx-1,ay+i],[bx,ay+i]]).flat()],['top',Array.from({length:bx-ax},(_,i)=>[[ax+i,ay-1],[ax+i,ay]]).flat()],['bottom',Array.from({length:bx-ax},(_,i)=>[[ax+i,by-1],[ax+i,by]]).flat()]]){
  const missing=Buffer.from(marked);for(const [x,y] of coords){const k=(y*mm.width+x)*4;missing.set(mm.rgba.subarray(k,k+4),k)}assert.throws(()=>validateRaster(missing,mm,measurement));tests.push('missing '+label+' rectangle edge refused');
 }
 for(const asset of ['direct','history']){
  const names=['whole','front','rear','side','top','stand','scanner','stage','desk','controls'].map(view=>({name:asset+'-'+view,snapshot:{scene:{asset,view}},geometry:[{}]}));
  names.push({name:asset+'-alternate-matte',snapshot:{scene:{asset,view:'whole'}},geometry:[{}]});if(asset==='history')names.push({name:'history-passive-before',snapshot:{scene:{asset,view:'controls'}},geometry:[{}]});
  const c='geometry_'+asset;surveyContract(c,names);tests.push(c+' exact survey roster positive');
  const adverse=(label,fn)=>{const v=structuredClone(names);fn(v);assert.throws(()=>surveyContract(c,v),undefined,label);tests.push(c+' '+label)};
  adverse('all rays omitted',v=>v.forEach(g=>delete g.geometry));adverse('one view omitted',v=>v.pop());adverse('duplicate view',v=>v.push(v[0]));adverse('extra geometry',v=>v.push({name:'unowned',geometry:[{}]}));adverse('wrong asset',v=>v[0].snapshot.scene.asset='other');adverse('wrong view',v=>v[0].snapshot.scene.view='other');adverse('unexpected active target',v=>v[0].target={});
 }
 const pointer=[['mouse-cycle-before','desk','Workstation_monitor_screen','cyclePlane'],['pen-center-before','stage','Inert_stack_window','center'],['touch-measure-before','controls','Workstation_stack_button','measure'],['negative-before','controls','Workstation_stack_button','measure']].map(([name,view,target,action])=>({name,snapshot:{scene:{asset:'direct',view}},geometry:[{}],target:{query:0,name:target,action}}));
 surveyContract('pointer',pointer);tests.push('pointer exact four survey targets positive');
 for(const [label,fn] of [['missing negative survey',v=>v.pop()],['missing target',v=>delete v[0].target],['wrong target ID',v=>v[0].target.name='foreign'],['wrong target action',v=>v[0].target.action='measure'],['wrong target index',v=>v[0].target.query=1]]){const v=structuredClone(pointer);fn(v);assert.throws(()=>surveyContract('pointer',v),undefined,label);tests.push(label)}
 write(args[1],JSON.stringify({scope:'modeled only',tests},null,2)+'\n');
}
else if(mode==='replay'){
 const doc=JSON.parse(read(args[1]));assert.equal(Object.keys(doc).sort().join(','),'case,groups');assert(doc.groups.length>0);surveyContract(doc.case,doc.groups);const names=new Set(),out=[];for(const g of doc.groups){assert(!names.has(g.name));names.add(g.name);out.push(snapshot(g))}
 // Exact strict transition list per action group; non-actions may have an explicit expected parent state.
 const by=new Map(doc.groups.map(x=>[x.name,x]));
 for(const g of doc.groups){if(g.transition){const a=by.get(g.transition.before);assert(a);assert.equal(g.snapshot.raw,append(a.snapshot.raw,...g.transition.events));}}
 write(args[2],JSON.stringify({case:doc.case,groups:out},null,2)+'\n')
}else throw Error('mode');
