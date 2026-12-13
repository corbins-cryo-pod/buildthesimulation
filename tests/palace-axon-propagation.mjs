import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
import {projectCell} from '../src/lib/crystal-palace/validation/xr.js';
import {axonIds,assetPath,loadArbor,validateGeometry,tracePath,commands,simulateAxon,defaultProtocol,eventTracker,classify} from '../src/lib/crystal-palace/validation/propagation.js';
import {bundle,csv,describe} from '../src/lib/crystal-palace/validation/axon-view.js';

const dir='public/models/cortex/propagation/';
const compressed=file=>JSON.parse(gunzipSync(readFileSync(file)));
const get=(id,dx=20)=>compressed('public'+assetPath(id,dx));
const fixture=file=>JSON.parse(readFileSync(dir+file+'.json'));
const runs=(dx=20,dt=.005)=>axonIds.map(id=>compressed(dir+'replay-'+id+'-'+dx+'-'+dt+'.json.gz'));
const models=dx=>axonIds.map(id=>get(id,dx));
const recipe={config:DEFAULT_CONFIG,schema:'microfabrication-1',stage:9};

test('retains the SWC hashes, axon origins, branch tips and path markers at both mesh settings',()=>{
  for(const dx of [20,10])for(const [j,id] of axonIds.entries()){
    const m=validateGeometry(get(id,dx),id,dx),tree=tracePath(m.nodes);
    for(const [name,sha] of Object.entries(m.sources)){
      assert.equal(sha,createHash('sha256').update(readFileSync('public/models/cortex/human-eap/'+name)).digest('hex'));
    }
    assert.equal(m.attachment,j===1?'dend[4]':'soma[0]');
    assert.equal(tree.tips.length,[73,3,75][j]);
    assert.equal(tree.tips.length,new Set(tree.tips).size);
    assert.equal(m.type2Points,[13499,488,9345][j]);
    assert.ok(Math.abs(tree.axon.reduce((sum,i)=>sum+m.nodes[i].lengthUm,0)-m.axonLengthUm)<.0001);
    tree.probes.forEach((i,k)=>{
      assert.ok(tree.route.includes(i));
      assert.ok(Math.abs(tree.distance[k]-[.1,.5,.9][k]*tree.length)<=dx/2);
    });
    const image=projectCell(m.nodes,tree);
    assert.equal(image.root.children[0].children.length,5);
    image.dispose();
    assert.throws(()=>validateGeometry(m,id,dx===20?10:20));
  }
});

test('network decoding accepts gzip as stored or decoded by a server and rejects mismatched models',async t=>{
  const [id]=axonIds;
  const bytes=readFileSync('public'+assetPath(id,20));
  const f=t.mock.method(globalThis,'fetch',async()=>new Response(bytes));
  assert.equal((await loadArbor(id,20)).specimenId,id);
  f.mock.mockImplementation(async()=>new Response(gunzipSync(bytes)));
  assert.equal((await loadArbor(id,20)).specimenId,id);
  await assert.rejects(loadArbor(id,10),/reconstruction/);
  f.mock.mockImplementation(async()=>new Response('',{status:404}));
  await assert.rejects(loadArbor(id,20),/connection/);
});

test('flags pre-onset, nonpositive, late-peak, unrecovered and repeated crossings',()=>{
  function read(v,start=1){
    const t=eventTracker(1);
    v.slice(1).forEach((x,j)=>t.sample(0,v[j],x,start+j*.1,.1));
    return t.event(0);
  }
  assert.deepEqual(read([-70,-40,-72]),{status:'silent',time:null});
  const v=[-35,-15,21,-50];
  assert.equal(read(v).time,1.05);
  assert.equal(read(v).status,'event');
  assert.equal(read(v,0).status,'uncertain');
  assert.equal(read([-70,-5,-70]).status,'uncertain');
  assert.equal(read([-70,...Array(35).fill(-20),20,-70]).status,'uncertain');
  assert.equal(read([-40,5,-30]).status,'uncertain');
  assert.equal(read([...v,...v]).multiple,true);
  assert.equal(read([...v,...v]).status,'uncertain');
});

test('direction requires ordered peaks and a continuous resolved path between probes',()=>{
  const path={probes:[0,2,4],route:[0,1,2,3,4],distance:[100,200,300]};
  const call=(times,peaks=times)=>classify(path,times.map((time,i)=>({
    time,peakAt:peaks[i]+.1,status:time===null?'silent':'event'
  })),.005);
  const times=[1,1.5,2,2.5,3];
  assert.deepEqual(call(times),{direction:'outward',speed:.1});
  assert.deepEqual(call(times.slice().reverse()),{direction:'inward',speed:.1});
  for(const v of [[1,2,2,3,2],[1,null,2,2.5,3],[1,2.1,2,2.5,3],[1,1,1.005,2,3]]){
    assert.deepEqual(call(v),{direction:'uncertain',speed:null});
  }
  assert.equal(call(times,[3,2,1,1,1]).direction,'uncertain');
  assert.equal(call(Array(5).fill(null)).direction,'silent');
});

test('the live B solve recreates all five saved trials and rejects invalid drive and unreleased designs',()=>{
  const m=get(axonIds[1]);
  const r=simulateAxon(m,recipe,defaultProtocol);
  assert.deepEqual(JSON.parse(JSON.stringify(r)),runs()[1]);
  assert.throws(()=>simulateAxon(m,recipe,{...defaultProtocol,drive:Infinity}),/settings/);
  assert.throws(()=>simulateAxon(m,{...recipe,stage:1},defaultProtocol),/Release/);
});

test('fixed-drive screen, soma checks, controls and downloadable probes agree across refinements',()=>{
  for(const [dx,dt] of [[20,.005],[20,.0025],[10,.005]]){
    const ms=models(dx),rs=runs(dx,dt),p={...defaultProtocol,dx,dt};
    const baseline=dx===20&&dt===.005;
    const doc=bundle(ms,rs,p,'precomputed',DEFAULT_CONFIG,baseline?fixture('height'):null);
    for(const [i,r] of doc.cells.entries()){
      assert.deepEqual(r.cases.map(c=>c.command),commands);
      for(const c of r.cases.slice(0,4)){
        assert.equal(c.readings[0].status,'silent');
        assert.ok(c.arrivals.every(x=>x===null));
      }
      const q=r.cases[4];
      assert.equal(q.direction,['outward','uncertain','silent'][i]);
      assert.equal(q.readings[0].status,['event','uncertain','event'][i]);
      assert.equal(q.tips,[73,0,0][i]);
      assert.equal(q.unknownTips,[0,3,0][i]);
      assert.equal(csv(r,4).split('\n').length,1202);
    }
    const html=describe(doc,0,4,()=>'',null).html;
    assert.match(html,/Speed depends/);
    assert.equal(html.includes('Check the effect'),baseline);
    if(baseline){
      const b=doc.controls.rows[1];
      assert.ok(Math.abs(b.tracedHeight-doc.cells[1].somaHeightUm)<1e-6);
      assert.deepEqual(b.sameGap.map(c=>c.status),['silent','event','uncertain','event']);
      assert.deepEqual(b.sameHeight.map(c=>c.status),['silent','silent','event','silent']);
    }
    assert.throws(()=>bundle(ms,rs,p,'cache',{...DEFAULT_CONFIG,siteDiameterUm:-1}),/Inconsistent/);
    rs[0].cases[0].arrivals[0]=99;
    assert.throws(()=>bundle(ms,rs,p,'cache',DEFAULT_CONFIG),/Inconsistent/);
  }
});

test('native reference covers all 72,060 samples and confirms the speed sensitivity',()=>{
  let n=0,max=0;
  for(const r of runs()){
    const check=fixture('check-'+r.id);
    assert.deepEqual(check.sources,r.sources);
    assert.deepEqual(check.probes,[0,...r.probes]);
    for(const [j,c] of check.cases.entries()){
      assert.equal(c.command,r.cases[j].command);
      assert.deepEqual(c.nativeCounts,c.webCounts);
      for(const [k,line] of r.cases[j].traces.entries()){
        assert.equal(c.webCounts[k],line.filter((v,i)=>v>=-25&&line[i-1]<-25).length);
        n+=line.length;
        max=Math.max(max,c.maxAbsMv[k]);
      }
    }
  }
  assert.equal(n,72060);
  assert.ok(max<.000051);
  const speeds=[20,10,5,2.5].map(dx=>fixture('spatial-'+dx).probeSpeedMps);
  assert.ok(speeds[1]/speeds[0]>1.29);
  for(const [i,dx] of [20,10].entries())assert.ok(Math.abs(runs(dx)[0].cases[4].speed-speeds[i])<.00005);
});
