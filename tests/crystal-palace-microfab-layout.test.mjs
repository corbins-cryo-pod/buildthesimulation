import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRevisedPalaceLayout,inMicrofabSector} from '../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
const load=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const f=load('../public/models/crystal-palace-vr/equipment-footprints.json');
const n=load('../public/models/crystal-palace-vr/navigation.json');
const controls=load('../src/lib/crystal-palace/control-viewpoints.json');
const p=createRevisedPalaceLayout(f,n,controls);
test('all 50 cleanroom stations remain, with their IDs and physical dimensions',()=>{
  assert.equal(p.audit.sectorStations,50);assert.equal(p.audit.floorStations,31);assert.equal(p.audit.benchtopStations,19);
  assert.deepEqual(Object.keys(p.revisedFootprints.stations).sort(),Object.keys(f.stations).sort());
  for(const [id,row] of Object.entries(f.stations)){
    const moved=p.revisedFootprints.stations[id];
    assert.deepEqual([moved[2],moved[3],moved[5],moved[6]],[row[2],row[3],row[5],row[6]]);
    if(!inMicrofabSector(row))assert.deepEqual(moved,row);
    else assert.ok(p.defaultPoses[id]);
  }
});
test('one horseshoe and one clear workstation replace nineteen small benches',()=>{
  const t=p.tables.filter(t=>t.id.startsWith('microfab-'));
  assert.equal(t.length,2);assert.equal(p.audit.oldBenches,19);
  assert.equal(t[0].modules.length,10);assert.ok(t[0].modules.some(m=>m.lamp));assert.ok(t[1].modules.every(m=>m.lamp));
  for(const [id,r] of Object.entries(p.revisedFootprints.stations)){
    if(!p.defaultPoses[id]||r[6]<.89)continue;
    const [x,z,w,d,a]=r;
    const outline=[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
    assert.ok(p.supportsOutline(outline),id);
  }
  const nav=navigationFromData(n,p.sourceFootprints,p,p.revisedFootprints.stations);
  assert.notEqual(nav.floorAt(-4.37,-4.37,0),null);
});

test('the compact C has independent curved arms, a broader middle, and outward-facing rear machines',()=>{
  const t=p.tables.find(t=>t.id==='microfab-horseshoe');
  const center=[3.25*Math.cos(225*Math.PI/180),3.25*Math.sin(225*Math.PI/180)];
  const area=Math.abs(t.polygon.reduce((sum,a,i)=>{const b=t.polygon[(i+1)%t.polygon.length];return sum+a[0]*b[1]-b[0]*a[1];},0)/2);
  assert.ok(area>17 && area<19);
  for(const id of ['04-12','03-06','04-10','03-11']){
    const [x,z,w,d,a]=p.revisedFootprints.stations[id];
    const outward=(x-center[0])*Math.sin(a)+(z-center[1])*Math.cos(a);
    assert.ok(outward/Math.hypot(x-center[0],z-center[1])>.98,id+' faces away from bench');
  }
});
test('chair-clearance routes connect the private workstation, all eight doors and all floor machine fronts',()=>{
  const nav=navigationFromData(n,p.sourceFootprints,p,p.revisedFootprints.stations);
  const step=.15,sz=207,off=103,cushion=.36,ok=new Uint8Array(sz*sz),seen=new Uint8Array(sz*sz);
  const key=(i,j)=>i+j*sz;
  for(let j=0;j<sz;j++)for(let i=0;i<sz;i++)ok[key(i,j)]=nav.floorAt((i-off)*step,(j-off)*step,0,cushion)!==null?1:0;
  const seed=[Math.round(-4.37/step)+off,Math.round(-4.37/step)+off];
  assert.ok(ok[key(...seed)]);
  const queue=[seed];seen[key(...seed)]=1;
  for(let k=0;k<queue.length;k++){
    const [i,j]=queue[k];
    for(const [u,v] of [[i+1,j],[i-1,j],[i,j+1],[i,j-1]])if(u>=0&&u<sz&&v>=0&&v<sz&&ok[key(u,v)]&&!seen[key(u,v)]){seen[key(u,v)]=1;queue.push([u,v]);}
  }
  function reachable(x,z){const i=Math.round(x/step)+off,j=Math.round(z/step)+off;return i>=0&&i<sz&&j>=0&&j<sz&&!!seen[key(i,j)];}
  for(const [x,z,X,Z] of f.doorways)assert.ok(reachable((x+X)/2,(z+Z)/2),'doorway');
  for(const [id,r] of Object.entries(p.revisedFootprints.stations)){
    if(!p.defaultPoses[id]||r[6]>=.89)continue;
    const [x,z,w,d,a]=r;
    const clear=[.3,.45,.6,.75,.9,1.05,1.2].some(s=>[-w*.6,0,w*.6].some(u=>{
      const X=x+Math.sin(a)*(d+s)+Math.cos(a)*u,Z=z+Math.cos(a)*(d+s)-Math.sin(a)*u;
      return reachable(X,Z)&&nav.floorAt(X,Z,0,cushion)!==null;
    }));
    assert.ok(clear,id+' operating face is accessible');
  }
});

test('large tabletop instruments are behind the smaller row, with clear end clusters and side wall rows',()=>{
  const center=[3.25*Math.cos(225*Math.PI/180),3.25*Math.sin(225*Math.PI/180)];
  const size=r=>r[2]*r[3]+.15*(r[5]-r[6]);
  const bench=Object.entries(f.stations).filter(([id,r])=>p.defaultPoses[id]&&r[6]>=.89).sort((a,b)=>size(b[1])-size(a[1])||a[0].localeCompare(b[0]));
  for(let i=0;i<bench.length;i++){
    const [x,z,w,d,yaw]=p.revisedFootprints.stations[bench[i][0]],dx=x-center[0],dz=z-center[1],radius=Math.hypot(dx,dz);
    assert.ok(i<10?radius>4.55:radius<4.55,bench[i][0]+' correct row');
    assert.ok((dx*Math.sin(yaw)+dz*Math.cos(yaw))/radius<-.98,bench[i][0]+' faces inner working aisle');
  }
  for(const [ids,orientation] of [
    [['04-12','03-06','04-05','03-08','04-01'],'end A'],
    [['04-10','03-11','02-01','03-03'],'end B'],
    [['02-09','04-08','04-11','04-07','04-09','03-05','16-14'],'side walls'],
  ])for(const id of ids)assert.ok(p.defaultPoses[id],orientation+' '+id);
});
