import test from 'node:test';
import assert from 'node:assert/strict';
import {loadSpecimen,labInputs,assembly,project,unproject,preset,surfaceBuffer,modelGLB} from '../src/lib/crystal-palace/imaging/atlas/loader.mjs';
import {positions,terminalTable,stack} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-data.mjs';
import {solve,bend,mutual} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-physics.mjs';
import {cableAxis} from '../src/lib/crystal-palace/imaging/atlas/specimens/time4h-solids.mjs';
import {getContactGeometry,getDeviceModel} from '../src/lib/devices/catalog.js';
import {buildDeviceMesh} from '../src/lib/devices/geometry.js';
import {loadPlateGeometry} from '../src/lib/registry-plate/geometry.js';
import {getPlateRecord} from '../src/lib/registry-plate/records.js';
const s=loadSpecimen('BTSD-0006'),p=s.parameters,l=labInputs(s),a=assembly(s);
const near=(v,r,t=1e-8)=>assert(Math.abs(v-r)<t,v+' vs '+r);
test('each circular face is an exposed oxide top, with a unique identity and a real rim',()=>{
  assert.equal(l.sites.length,232);assert.equal(l.terminals.length,16);
  assert.equal(l.terminals.filter(t=>t.role==='drive').length,14);
  for(const t of l.terminals){
    const n=t.role==='drive'?1:109;
    assert.equal(t.instances.length,n);
    near(t.areaUm2,n*Math.PI*1600);
    for(const id of t.instances){
      const item=a.items.find(o=>o.obj.id===id),o=item.site;
      assert.equal(o.terminal,t.id);assert.equal(o.part,'sirof');assert.equal(o.face,'top');
      const g=item.standard;
      near(item.rot[8],o.normal[2]);near(g.normal[2],1);near(item.at[2]+item.rot[8]*g.v[2],o.center[2],1e-6);
      near(o.areaUm2,5026.548245743669);
      assert(s.parts.find(d=>d.id===o.part).exposed.includes(o.face));
      const rim=a.items.find(k=>k.part.id===(n===1?'active-rim':'return-rim')&&k.at[0]===o.center[0]&&k.at[1]===o.center[1]&&k.obj.side===o.side);
      assert(rim);near(rim.part.shape.radius,40);near(Math.abs(rim.at[2])+rim.part.shape.height-Math.abs(o.center[2]),4.14);
    }
  }
  for(const f of s.parts.filter(x=>x.id!=='sirof'))assert.equal(f.exposed.length,0);
  for(const [i,x] of s.sites.entries())for(const y of s.sites.slice(i+1))if(x.side===y.side)
    assert(Math.hypot(x.center[0]-y.center[0],x.center[1]-y.center[1])>=124.999);
});
test('developed pitch, independent active span and fold identity',()=>{
  for(let i=0;i<7;i++){
    const L=s.sites[i],R=s.sites[i+7];
    near(R.center[1]-L.center[1],375);
    if(i)for(const k of [0,7])near(s.sites[i+k].center[1]-s.sites[i+k-1].center[1],750);
  }
  near(s.sites[6].center[1]-s.sites[0].center[1],4500);
  near(s.sites[13].center[1]-s.sites[0].center[1],4875);
  for(const r of [75,100,200,300]){
    const sites=positions({...p,foldRadius:r});assert.deepEqual(terminalTable(sites),s.terminals);
    const e=bend(r);assert(e.freeUm>p.threadD);
    near(e.outer,(Math.PI*(r+stack().total/2)-e.arcUm)/e.arcUm);
    assert.equal(e.inner,-e.outer);
  }
  near(bend(1e12).outer,0,1e-10);
  near(cableAxis(p).length,100000,.001);
  const thread=a.items.find(i=>i.part.id==='sling').standard.v;
  for(let i=0;i<thread.length;i+=3)if(Math.abs(thread[i])<=p.strip/2&&thread[i+1]>p.run-100&&thread[i+1]<p.run+p.foldRadius+20)
    assert(Math.hypot(Math.max(0,thread[i+1]-p.run),thread[i+2])<=p.foldRadius-stack().neutral+.001);
});
test('signed volume, finite normals and nonempty named solids',()=>{
  for(const d of s.parts){
    assert(d.instances.length>0);
    const {v,idx,normal}=a.items.find(x=>x.part===d).standard;let vol=0;
    for(let k=0;k<idx.length;k+=3){
      const i=3*idx[k],j=3*idx[k+1],m=3*idx[k+2];
      vol+=v[i]*(v[j+1]*v[m+2]-v[j+2]*v[m+1])+v[i+1]*(v[j+2]*v[m]-v[j]*v[m+2])+v[i+2]*(v[j]*v[m+1]-v[j+1]*v[m]);
    }
    assert(vol>0,d.id+' signed volume '+vol);assert(normal.every(Number.isFinite));
  }
});
test('2D conductive graph: no distinct Pt nets touch and every pad reaches its MFI',()=>{
  const pt=a.items.filter(o=>o.part.faces.all==='pt');
  const bounds=pt.map(o=>{
    let A=Infinity,B=Infinity,C=-Infinity,D=-Infinity;
    const v=o.standard.v;for(let k=0;k<v.length;k+=3){
      const x=o.at[0]+v[k],y=o.at[1]+v[k+1]*o.rot[4];
      A=Math.min(A,x);B=Math.min(B,y);C=Math.max(C,x);D=Math.max(D,y);
    }
    return {A,B,C,D,side:o.obj.side,net:o.obj.net,id:o.part.id};
  });
  const parent=pt.map((_,i)=>i),root=i=>parent[i]===i?i:parent[i]=root(parent[i]);
  for(const [i,u] of bounds.entries())for(let j=0;j<i;j++){
    const v=bounds[j];if(u.side!==v.side||u.A>v.C+.002||u.C<v.A-.002||u.B>v.D+.002||u.D<v.B-.002)continue;
    if(u.net!==v.net){
      if(u.id.startsWith('fan-trace')||v.id.startsWith('fan-trace'))continue;
      assert.fail(JSON.stringify([u,v]));
    }
    parent[root(i)]=root(j);
  }
  for(const t of s.terminals){
    const ids=bounds.flatMap((x,i)=>x.net===t.id?[root(i)]:[]);
    assert(ids.length);assert.equal(new Set(ids).size,1,t.id);
    assert.equal(bounds.filter(o=>o.net===t.id&&o.id==='mfi-pt').length,3);
  }
  for(const side of ['L','R']){
    const fan=bounds.filter(o=>o.side===side&&o.id.startsWith('fan-trace'));
    assert.equal(fan.length,8);
    for(let i=1;i<fan.length;i++)for(const x of [0,1]){
      const val=o=>{const item=pt[bounds.indexOf(o)];return item.at[1]+item.standard.v[3*x+1]*item.rot[4]};
      assert(val(fan[i])-val(fan[i-1])>p.trace);
    }
  }
});
test('full normalized return, sign, zero current, conductivity and convergence',()=>{
  for(let i=0;i<14;i++){
    const b=solve(s,i,{currentUA:1});
    near(b.netUA,0,1e-12);near(b.insulationUA,0);near(b.otherReturnUA,0);near(b.residualNC,0);
    assert.equal(b.returns.length,109);assert(b.returns.every(r=>r.fraction<0));
    assert(b.residualOhm<1e-8);near(b.mediumOhm/2,solve(s,i,{sigma:3}).mediumOhm);
    near(b.mediumMV*2,solve(s,i,{currentUA:2}).mediumMV);
    near(solve(s,i,{currentUA:0}).mediumMV,0);
  }
  const b=solve(s);near(b.phaseNC[0],2);near(b.phaseNC[1],-2);
  near(b.mediumOhm,solve(s,3,{terms:14}).mediumOhm,1e-5);
  near(mutual(40,1e9)*1e9,1,1e-10);
  near(solve(s,122).mediumOhm,solve(s,14).mediumOhm);
});
test('front and back surface hits and tilted projection round trips',()=>{
  for(const i of [0,3,6,7,10,13,14,122,123,231]){
    const site=s.sites[i],v={...preset(s,'contact','sem',i),w:81,h:81,sem:true};
    const b=surfaceBuffer(s,v),code=b.hit[40*81+40];assert.equal(code%3,0);assert.equal(b.items[code/3].site.id,site.id);
    for(const tilt of [12,69,132,178]){
      const q={...v,tilt,roll:47},r=unproject(...project(site.center,q),q);
      site.center.forEach((x,j)=>near(x,r[j]));
    }
  }
});
test('ordinary viewer, indexed plate and GLBs retain the same aperture identities',async()=>{
  const m=getDeviceModel(s.id),g=buildDeviceMesh(m),rows=getContactGeometry(m);
  assert.equal(rows.length,14);
  for(const [i,o] of rows.entries()){
    assert.equal(o.id,s.sites[i].id);assert.equal(g.contacts.children[i].userData.site,o.id);
    o.positionMm.forEach((x,j)=>near(1000*x,s.sites[i].center[j]));
  }
  const plate=await loadPlateGeometry(getPlateRecord(s.id));
  for(const q of plate.parts)assert(!q.bounds.isEmpty(),q.id);
  plate.dispose?.();
  for(const index of [-1,3,14]){
    const blob=await modelGLB(s,index!==-1,Math.max(index,0)),buf=Buffer.from(await blob.arrayBuffer());
    const glb=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)));
    const nodes=glb.nodes.filter(x=>x.extras?.site);
    assert.equal(nodes.length,index===-1?232:index===3?1:109);
    near(glb.nodes[0].scale[0],1e-6,1e-14);
    for(const n of nodes){const o=s.sites.find(q=>q.id===n.extras.site);assert.equal(n.extras.terminal,o.terminal);assert.deepEqual(o.center,n.extras.siteCenterUm)}
  }
});

test('edge fill clears all conductor footprints at strip and fan seams',()=>{
  const bounds=o=>{
    const xy=[Infinity,Infinity,-Infinity,-Infinity],v=o.standard.v;
    for(let i=0;i<v.length;i+=3)for(let j=0;j<2;j++){
      const z=o.at[j]+v[i+j]*o.rot[4*j];
      xy[j]=Math.min(xy[j],z);xy[j+2]=Math.max(xy[j+2],z);
    }
    return xy;
  };
  const edges=a.items.filter(o=>o.part.faces.all==='base'&&Math.abs(o.part.shape.height-(stack().track-p.base))<1e-8);
  assert(edges.length>20);
  const traces=a.items.filter(o=>o.part.faces.all==='pt').map(o=>[o,bounds(o)]);
  for(const e of edges){
    const b=bounds(e);
    for(const [t,r] of traces)if(t.obj.side===e.obj.side){
      const overlap=j=>Math.min(b[j+2],r[j+2])-Math.max(b[j],r[j]);
      assert(Math.min(overlap(0),overlap(1))<.001,e.obj.id+' meets '+t.obj.id);
    }
  }
});
test('sixteen insulated wires track the hose, retain bore clearance and reach the mount',()=>{
  const wires=a.items.filter(o=>o.part.id.startsWith('jacket-'));
  assert.equal(wires.length,p.wireCount);
  const axis=cableAxis(p).path;
  const inside=(p.windRadius+p.jacketRadius+15)*Math.cos(Math.PI/20);
  const point=(v,i)=>[v[i*3],v[i*3+1],v[i*3+2]];
  const d=(u,v)=>Math.hypot(...u.map((x,j)=>x-v[j]));
  let free=Infinity,gap=Infinity;
  for(const [i,c] of axis.entries()){
    const centres=wires.map(w=>{
      const v=w.standard.v;
      const ring=Array.from({length:6},(_,j)=>point(v,i*6+j));
      for(const pt of ring)free=Math.min(free,inside-d(pt,c));
      return c.map((_,j)=>ring.reduce((s,x)=>s+x[j]/6,0));
    });
    for(const [k,u] of centres.entries())for(const v of centres.slice(0,k))gap=Math.min(gap,d(u,v)-2*p.jacketRadius);
  }
  assert(free>6&&gap>160);console.log('Minimum sampled bore and jacket gaps in µm',free,gap);
  const hose=a.items.find(o=>o.part.id==='hose'),mount=a.items.find(o=>o.part.id==='mount');
  const end=axis.at(-1).map((x,i)=>x+hose.at[i]);
  near(d(end.slice(0,2),mount.at.slice(0,2)),mount.part.shape.radius);
});

test('all 232 registry opening IDs survive GPU batching and select the original XYZ in both inspectors',async()=>{
  const {modelView}=await import('../src/lib/devices/model-view.js');
  const plate=await loadPlateGeometry(getPlateRecord(s.id)),model=getDeviceModel(s.id);
  const items=plate.parts.flatMap(part=>part.group.children.flatMap(m=>m.userData.instanceMap??[m.userData])).filter(t=>t.site);
  assert.equal(items.length,232);
  const table=new Map(items.map(t=>[t.site,t])),sites=getContactGeometry(model);
  for(const o of s.sites){
    const u=table.get(o.id);assert.equal(u.terminal,o.terminal);assert.deepEqual(u.centerUm,o.center);
    const v=modelView(model,{min:[0,0,0],max:[1,1,1]},sites,'detail',1.5,o.index);
    for(const k of [0,1,2])near(v.target[k]*1000,o.center[k]);
    assert(v.direction[2]*o.normal[2]>0);
  }
  plate.dispose();
});
