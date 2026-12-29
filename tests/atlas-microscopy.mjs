import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {loadSpecimen,registerSpecimen,validate,assembly,preset,renderAtlas,project,unproject,
        surfaceBuffer,scaleBar,sitePoint,modelGLB,labInputs,atlasDetector} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {toSiteMM,fromMetres} from '../src/lib/crystal-palace/imaging/atlas/schema.mjs';
import {coupon} from '../src/lib/crystal-palace/imaging/atlas/specimens/coupon.mjs';
import {buildMicroscope} from '../scripts/build-microscopy.mjs';
const s=loadSpecimen('BTSD-0004'),c=loadSpecimen('TEST-01');
const near=(a,b,tol=1e-5)=>assert(Math.abs(a-b)<=tol,a+' vs '+b);
function frame(spec,field='contact',extra={}){
  return {...preset(spec,field,'sem'),w:256,h:256,sem:true,...extra};
}
function parse(buffer){
  const b=Buffer.from(buffer);
  assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(8),b.length);
  const len=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,len+20));
  for(const view of g.bufferViews)assert(view.byteOffset+view.byteLength<=g.buffers[0].byteLength);
  assert.equal(len+28+g.buffers[0].byteLength,b.length);
  return g;
}
test('Registration is atomic. Reject invalid transforms, masks, units, routing, provenance and site links',()=>{
  for(const mutate of [
    r=>r.units='mm',r=>r.axes=[],r=>r.pose.rotation[0]=NaN,r=>r.materials[0].optical.rgb=[1,1],
    r=>r.parts[0].faces.all='missing',r=>r.sites[0].terminal='invented',
    r=>r.parts[0].instances[0].at[0]=Infinity,r=>r.parts[1].instances[0].id='well',
    r=>r.provenance=[],r=>r.circuit.routing=[[['W',0],['W',0]]],r=>r.circuit.references=['W'],
    r=>r.fields[0].span=-1,r=>r.openings[0].part='missing',r=>r.sites[0].face='wall'
  ]){
    const r=coupon();r.id='BROKEN';mutate(r);assert.throws(()=>registerSpecimen(r));assert.throws(()=>loadSpecimen('BROKEN'));
  }
  const extra=coupon();extra.id='LOCAL';extra.pose.translation=[1,2,3];extra.pose.rotation=[0,0,90];
  const registered=registerSpecimen(extra);assert.equal(loadSpecimen('LOCAL'),registered);
  const q=sitePoint(registered,0);near(q[0],1);near(q[1],16);near(q[2],-2);
  assert.equal(loadSpecimen(c.id),c);assert(Object.isFrozen(s.sites[0]));
  const lab=labInputs(s);assert.equal(lab.circuit.impedanceOhm,null);assert.equal(lab.sites[0].index,0);
  assert.equal(lab.circuit.maxChannels,384);assert(lab.terminals.every(t=>t.channel===null));
});
test('All 960 locations vs independent Engineering CSV, persistent instance map and detail preset',()=>{
  const source=existsSync('tests/fixtures/np1.csv')?'tests/fixtures/np1.csv':'public/models/neuropixels-engineering/electrode-coordinates.csv';
  const rows=readFileSync(source,'utf8').trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(Number));
  const batch=assembly(s).batches.find(b=>b.part==='sites');
  assert.equal(rows.length,960);assert.equal(batch.ids.length,960);
  for(const [i,row,x,y,z,size] of rows){
    const a=s.sites[i],p=preset(s,'contact','sem',i);
    assert.equal(batch.ids[i].site,a.id);assert.equal(i,a.index);
    near(p.cx,x,1e-8);near(p.cy,y,1e-8);near(z,s.dimensions.thickness/2,1e-8);
    assert.equal(size,s.dimensions.size);assert.equal(row,Math.floor(i/2));
    assert.equal(s.terminals[i].instance,a.instance);assert.equal(s.terminals[i].id,a.terminal);
  }
});
test('Shared GLB root, instance IDs, 70 × 24 µm section, 10 mm length, 12 µm pad and local cutout',async()=>{
  const full=parse(await modelGLB(s).arrayBuffer()),detail=parse(await modelGLB(s,true,959).arrayBuffer());
  const scale=full.nodes[0].scale[0];assert.equal(scale,1e-6);
  const xyz=full.accessors[0];[70,10000,24].forEach((l,i)=>{
    const m=(xyz.max[i]-xyz.min[i])*scale;near(fromMetres(m),l);near(m*1000,toSiteMM(l));
  });
  const nodes=full.nodes.filter(o=>o.extras?.site);
  assert.equal(nodes.length,960);assert.equal(new Set(nodes.map(n=>n.mesh)).size,1);
  for(const [i,o] of nodes.entries()){
    assert.equal(o.extras.site,s.sites[i].id);near(o.matrix[12],s.sites[i].center[0]);near(o.matrix[13],s.sites[i].center[1]);
  }
  const a=detail.accessors[0];near(a.max[0]-a.min[0],12);assert.equal(detail.nodes[2].extras.site,'S959');
  assert.deepEqual(detail.nodes[2].extras.sourceOffsetUm,[24,9780,0]);
  assert.equal(parse(await modelGLB(c).arrayBuffer()).meshes.length,4);
});
test('Aperture, floor and 3D occlusion are derived from the solid mesh',()=>{
  const p=frame(c,'full',{cx:0,cy:0,span:80,roll:0,tilt:0,w:400,h:400});
  function count(angle){
    const {hit,items}=surfaceBuffer(c,{...p,tilt:angle});
    let n=0;for(const v of hit)if(v>=0&&items[Math.floor(v/3)].obj.id==='disk')n++;
    return n/(Math.cos(angle*Math.PI/180)*25);
  }
  const area=count(0),tilted=count(65);near(area,Math.PI*121,3);
  assert(tilted<area*.65&&tilted>0);
  const read=atlasDetector(c);assert.equal(read(-20,0),0);
  read(14,0);near(read.top,-5);read(0,0);near(read.top,0);
  console.log('Visible disk area µm² (foreshortening corrected)',{area,tilted});
});
test('Independent pixel checks at known landmarks, compare alignment and projected bars',()=>{
  let maxError=0,barError=0;
  for(const angle of [0,21,47,65]){
    const p=frame(c,'full',{w:501,h:501,span:84,roll:0,tilt:angle});
    const {hit}=surfaceBuffer(c,p),y=Math.floor(p.h/2);
    const start=hit.subarray(y*p.w,(y+1)*p.w).findIndex(v=>v>=0);
    const analytic=p.w/2+(-34*Math.cos(angle*Math.PI/180)-8*Math.sin(angle*Math.PI/180))*p.w/p.span;
    maxError=Math.max(maxError,Math.abs(start-analytic));
    const [u,v,z]=project([14,0,-5],p);const round=unproject(u,v,z,p);near(round[0],14);near(round[2],-5);
    const bar=scaleBar(p.span,p.w);
    barError=Math.max(barError,Math.abs(Math.round(bar.px)-p.w*bar.um/p.span));
  }
  // Recover the disk center independently from color and from SE intensity.
  const t=frame(c,'contact',{roll:0,tilt:0,w:257,h:257,span:32});
  const centers=[];
  for(const sem of [true,false]){
    // The SE detector shadows one edge of the well. Locate both boundaries
    // of the emitting disk, not the centroid of the illuminated portion.
    const out=renderAtlas(c,{...t,sem}),profile=new Float64Array(t.w);
    for(let j=120;j<=136;j++)for(let i=0;i<t.w;i++){
      const k=4*(j*t.w+i);profile[i]+=(sem?out[k]:out[k]-out[k+2])/17;
    }
    const mean=v=>v.reduce((a,b)=>a+b,0)/v.length;
    const bg=mean(profile.slice(0,20)),mid=mean(profile.slice(100,157));
    const threshold=bg+(mid-bg)*(sem?.1:.5);
    const left=profile.findIndex(v=>v>threshold),right=profile.findLastIndex(v=>v>threshold);
    const center=(left+right+1)/2;near(center,128.5,1);centers.push(center);
  }
  console.log('Measured px',{maxError,barError,centers,registration:Math.abs(centers[0]-centers[1])});
  assert(maxError<=1&&barError<=1&&Math.abs(centers[0]-centers[1])<=1);
});
test('Resolution, depth focus, detector reversal and selection invariance',()=>{
  const p=frame(s,'grain',{tilt:0,roll:0,w:240,h:170,span:4.6});
  const diff=a=>{let d=0;for(let i=4;i<a.length;i+=4)if(i%(4*p.w))d+=Math.abs(a[i]-a[i-4]);return d*4/a.length};
  const se=diff(renderAtlas(s,p)),light=diff(renderAtlas(s,{...p,sem:false}));
  assert(se>light*1.7);
  const contrast=a=>{let m=0,z=0;for(let i=0;i<a.length;i+=4){m+=a[i];z+=a[i]**2}return Math.sqrt(z*4/a.length-(m*4/a.length)**2)};
  const sharp=contrast(renderAtlas(s,{...p,sem:false})),soft=contrast(renderAtlas(s,{...p,sem:false,na:.17}));
  assert(sharp>soft);
  const f=frame(c,'contact',{roll:0,tilt:0,sem:false});
  const focused=contrast(renderAtlas(c,f)),blurred=contrast(renderAtlas(c,{...f,focus:15}));assert(focused>blurred);
  const t=frame(c,'hole',{tilt:51}),a=renderAtlas(c,t),b=renderAtlas(c,{...t,detector:-1});
  const delta=a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/a.length;
  console.log('Spatial gradients / contrast / detector change',{se,light,sharp,soft,focused,blurred,delta});
  assert(delta>1);assert.deepEqual(a,renderAtlas(c,t));
});
test('65,536 indexed instances share one mesh. Small fields cull unused geometry.',()=>{
  const r=coupon(),p=r.parts[2];p.shape={type:'prism',xy:[[0,0],[1,0],[1,1],[0,1]],height:1};
  p.instances=Array.from({length:65536},(_,i)=>({id:i?'d'+i:'disk',at:[2*(i%256),2*Math.floor(i/256),0]}));
  r.sites[0].center=[.5,.5,1];r.id='COUNT';r.openings=[];r.parts=[p];
  const record=registerSpecimen(r),a=assembly(record);
  assert.equal(a.batches[0].ids[65535].instance,'d65535');assert.equal(a.items[0].standard,a.items[65535].standard);
  const f=surfaceBuffer(record,frame(record,'contact',{span:6,w:48,h:48}));
  assert(f.visible>0&&f.visible<100);console.log('Visible / total',f.visible,a.items.length);
});
test('Offline packer is deterministic and has no external dependencies',()=>{
  const a=buildMicroscope(),b=buildMicroscope();assert.equal(a.hash,b.hash);
  assert(!a.html.includes('@@'));assert(!/<script[^>]+src=/.test(a.html));
  assert.equal(a.html.split('function renderAtlas(').length,2);
});
test('Unmeasured electrical values stay null, electrical edits cannot affect a pixel, material changes stay modality specific',()=>{
  const spec=coupon(),p=frame(spec,'contact',{w:96,h:96});
  const lo=renderAtlas(spec,{...p,sem:false}),se=renderAtlas(spec,p);
  assert.equal(labInputs(spec).circuit.impedanceOhm,null);
  const variant=coupon();variant.circuit.impedanceOhm=0;
  assert.equal(labInputs(variant).circuit.impedanceOhm,0);
  assert.deepEqual(renderAtlas(variant,p),se);
  variant.materials[1].sem.yield=70;
  assert.notDeepEqual(renderAtlas(variant,p),se);
  assert.deepEqual(renderAtlas(variant,{...p,sem:false}),lo);
  const empty=coupon();empty.id='EMPTY';empty.parts[0].shape={type:'prism',xy:[[0,0],[0,0],[1,0]],height:2};
  assert.throws(()=>registerSpecimen(empty));assert.throws(()=>loadSpecimen('EMPTY'));
});
