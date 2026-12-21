// Recompute every displayed numerical comparison from unaligned samples.
import assert from 'node:assert/strict';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gzipSync,gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {compare,limits} from '../../src/lib/crystal-palace/fields/verification/compare.js';
import {protocol,baseline} from '../../src/lib/crystal-palace/fields/verification/protocol.js';

const positions=protocol.design.shiftsUm;
const sizes={10:176,5:298,2.5:530,1.25:1002};
const standard=[[10,5],[10,2.5],[10,1.25],[10,.625],[5,1.25],[5,.625],[2.5,1.25],[2.5,.625]];
const extension=[[10,.3125],[10,.15625],[1.25,1.25]];
const steps=[...standard,...extension];
const nominalSteps=[[10,.078125],[10,.0390625],[10,.01953125]];
const all=[0,1,2,3,4,5,6], selected=[0,1,3,6];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const xyz=(a,b)=>a?.length===3 && a.every((v,i)=>Math.abs(v-b[i])<1e-8);
const site='public/simulations/neuron-selectivity/verification/phase-2';
const file=p=>new URL(p,import.meta.url);

export function checkRow(row,mesh,dtUs,position,side=8){
  const control=position===-1,delta=positions[Math.max(0,position)];
  assert.deepEqual([row.meshUm,row.dtMs,row.nodes,row.gridSide??8,row.control,row.deltaUm],
    [mesh,dtUs/1000,sizes[mesh],side,control,delta],'Unexpected trial identity');
  assert.deepEqual([row.valid,row.ampUa,row.sigmaSm,row.overlap,row.issues],
    [true,control?0:25,.3,[],[]],'Ineligible physical trial');
  for(const [k,origin] of [['driveUm',[0,0,-55]],['senseUm',[-16,20,-55]],['referenceUm',[0,120,-55]]])
    assert(xyz(row[k],origin.map((v,i)=>v+delta[i])),k+' has moved.');
  assert.equal(row.cells.length,3);
  assert(compare(row,row).pass,'Incomplete trace or residual outside the original limit.');
  for(const c of row.cells){
    assert.equal(c.fired,c.status==='ap');
    if(control)assert.equal(c.status,'quiet');
    assert(Number.isFinite(c.maxResidualNa) && c.maxResidualNa>=0 && c.maxResidualNa<=limits.currentResidualNa);
    assert.equal(c.neuralUv.length,480);
    assert(c.neuralUv.every(Number.isFinite));
  }
  assert.equal(Math.max(...row.cells.map(c=>c.maxResidualNa)),row.maxResidualNa);
  assert(row.neuralUv.every((v,k)=>Math.abs(v-row.cells.reduce((s,c)=>s+c.neuralUv[k],0))<1e-10),
    'Aggregate is inconsistent with cell currents.');
  const [a,b,c]=row.cells;
  assert.equal(row.targetOnly,control?null:a.fired&&!b.fired&&!c.fired);
}

export function buildLedger(js,native,extraJs,extraNative,nominal=null) {
  const rows=[],trials=[],groups=[];
  const key=(engine,mesh,step,side)=>[engine,mesh,step,side].join('/');
  const lookup=new Map();
  function batch(data,engine,plan,places) {
    let next=0;
    for(const [mesh,step,side=8] of plan){
      const controlId=next;
      const entries=new Map();
      lookup.set(key(engine,mesh,step,side),entries);
      for(const p of [-1,...places]){
        const r=data[next++];
        checkRow(r,mesh,step,p,side);
        assert.equal(r.controlId,controlId);
        entries.set(p,rows.length);
        trials.push({id:rows.length,engine,meshUm:mesh,dtUs:step,grid:side,position:p,ampUa:r.ampUa,
          nodes:r.nodes,deltaUm:r.deltaUm,control:r.control,targetOnly:r.targetOnly,
          labels:r.cells.map(c=>c.status),apMs:r.cells.map(c=>c.apCrossingMs),
          duringDrive:r.cells.map(c=>c.duringDrive),maxResidualNa:r.maxResidualNa,peakUv:r.peakUv});
        rows.push(r);
      }
    }
    assert.equal(next,data.length);
  }
  batch(js.rows,'JS',standard,all);
  batch(extraJs.rows,'JS',extension,selected);
  batch(native.rows,'NEURON',standard,all);
  batch(extraNative.rows,'NEURON',extension,selected);
  batch(js.quadrature,'JS',[[10,5,16],[10,5,32],[10,5,64]],all);
  if(nominal)batch(nominal.rows,'NEURON',nominalSteps,[0]);
  function group(kind,engine,from,to) {
    const end=kind==='solver'?'NEURON':engine;
    const [left,right]=[[engine,from],[end,to]].map(([e,[m,t,g=8]])=>lookup.get(key(e,m,t,g)));
    const pairs=[];
    for(const [position,a] of left){
      if(!right.has(position))continue;
      const b=right.get(position);
      if(kind==='solver') {
        // Independent geometric lead calculations must produce the same
        // physical input, before any response agreement can be interpreted.
        for(let i=0;i<3;i++){
          const x=rows[a].cells[i].phasePotentialMv, y=rows[b].cells[i].phasePotentialMv;
          assert.equal(x.length,2);
          assert(x.every((v,j)=>Math.abs(v-y[j])<1e-6),'Mismatched physical input');
        }
      }
      const result=compare(rows[a],rows[b]);
      assert.notEqual(result.maxRmsMv,null,'Non-comparable trial');
      pairs.push({position,a,b,...result});
    }
    assert(pairs.length>=(kind==='nominal'?2:5) && pairs[0].position===-1);
    const control=pairs.shift();
    groups.push({kind,engine,from,to,control,pairs,passed:pairs.filter(p=>p.pass).length,total:pairs.length});
  }
  for(const item of steps)group('solver','JS',item,item);
  for(const engine of ['NEURON','JS']){
    for(const t of [5,2.5,1.25,.625,.3125])group('time',engine,[10,t],[10,t/2]);
    for(const m of [5,2.5])group('time',engine,[m,1.25],[m,.625]);
    for(const dt of [1.25,.625])for(const m of (dt===1.25?[10,5,2.5]:[10,5]))
      group('mesh',engine,[m,dt],[m/2,dt]);
  }
  for(const n of [8,16,32])group('pad','JS',[10,5,n],[10,5,n*2]);
  if(nominal)for(const [m,t] of nominalSteps)group('nominal','NEURON',[m,t*2],[m,t]);
  assert.equal(trials.length,nominal?188:182);
  assert.equal(groups.length,nominal?41:38);
  return {rows,trials,groups};
}

export async function archive(dir,out=site,includeNominal=true) {
  const provenance={};
  async function read(name){
    const bytes=await readFile(dir+'/'+name);
    provenance[name]=hash(bytes);
    return JSON.parse(gunzipSync(bytes));
  }
  const [js,native,extraJs,extraNative]=await Promise.all(['js-reference.json.gz','reference.json.gz',
    'js-extension.json.gz','reference-extension.json.gz'].map(read));
  for(const [j,n,extra] of [[js,native,false],[extraJs,extraNative,true]]){
    assert.equal(j.schema,'bts.selectivity-refinement'+(extra?'-extension':'')+'/1');
    assert.deepEqual(j.protocol,protocol);
    assert.deepEqual(j.inputs,baseline);
    assert.equal(n.schema,'bts.selectivity-native'+(extra?'-extension':'')+'/1');
    const filename=extra?'extension':'native';
    const code=await readFile(file('../palace-selectivity-'+filename+'.py'));
    assert.equal(hash(code),n.generatorSha256);
    assert(n.sourceCommit && protocol.model.source.endsWith('/'+n.sourceCommit));
    assert.deepEqual([n.neuronVersion,n.specimenId,n.offsetsUm,n.sigmaSm,n.temperatureC,n.initialMv,n.padSamples],
      ['9.0.1',601927090,protocol.model.offsetsUm,.3,34,-80,64]);
    assert.deepEqual(n.timing,{settleMs:100,durationMs:12,sampleMs:.025,endMs:[.2,.7,1.2,12],amplitudesUa:[0,-25,25,0]});
    for(const [m,v] of Object.entries(n.meshes)){
      assert.equal(j.meshes[m],v.sha256);
      assert.equal(v.nodes,sizes[m]);
    }
  }
  assert.equal(extraNative.nativeReferenceSha256,native.generatorSha256);
  assert.equal(native.meshes['10'].sha256,protocol.model.sha256[10]);
  const final=includeNominal?await read('reference-nominal.json.gz'):null;
  if(final){
    assert.equal(final.schema,'bts.selectivity-native-nominal/1');
    assert.equal(final.generatorSha256,hash(await readFile(file('../palace-selectivity-nominal.py'))));
    assert.equal(final.nativeReferenceSha256,native.generatorSha256);
    for(const k of ['specimenId','neuronVersion','timing','offsetsUm','temperatureC','initialMv','sigmaSm','padSamples'])
      assert.deepEqual(final[k],native[k]);
    assert.equal(final.meshes['10'].sha256,protocol.model.sha256[10]);
  }
  const {rows,trials,groups}=buildLedger(js,native,extraJs,extraNative,final);
  const {diagnostic}=js;
  assert.equal(diagnostic.length,18);
  await mkdir(out,{recursive:true});
  async function store(label,obj){
    const bytes=gzipSync(JSON.stringify(obj),{level:9});
    const name=label+'.json.gz';
    await writeFile(out+'/'+name,bytes);
    return {name,sha256:hash(bytes),bytes:bytes.length};
  }
  const signals=[];
  for(const [a,b] of [[0,64],[64,79],[79,143],[143,158],[158,rows.length]]){
    const block=rows.slice(a,b).map((r,k)=>({id:a+k,somaMv:r.cells.map(c=>c.somaMv),neuralUv:r.neuralUv}));
    signals.push({a,b,...await store('signals-'+a,block)});
  }
  const diagnosticAsset=await store('sodium-controls',diagnostic);
  const report={schema:'bts.selectivity-comparison/1',evidence:'Simulation only',limits,positions,protocol,
    stoppingRule:final?.stoppingRule??null,solverVersion:native.neuronVersion,provenance,signals,diagnosticAsset,
    meshes:{...native.meshes,...extraNative.meshes},trials,groups};
  await writeFile(out+'/numerics.json',JSON.stringify(report)+'\n');
  for(const g of groups)console.log(g.kind,g.engine,g.from.join('/'),g.to.join('/'),g.passed+'/'+g.total);
  return report;
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  if(!process.argv[2])throw Error('Supply directory of four full solver exports.');
  await archive(process.argv[2],process.argv[3]);
}
