import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DEFAULT_CONFIG} from '../src/lib/microfabrication/model.js';
import {createActiveCable} from '../src/lib/cortex/active-cable.js';
import {release,field} from '../src/lib/crystal-palace/validation/device.js';
import {axonIds} from '../src/lib/crystal-palace/validation/propagation.js';
import {commandsFor,contrast,defaults,designFields,designSchema,fixedCenter,mixedPeak,
  modes,poses,recipeFor,runSearch,unitResponse} from '../src/lib/crystal-palace/validation/design.js';
import {validateDesign} from '../src/lib/crystal-palace/validation/design-active.js';

const study={anchors:[[128,170],[192,170],[256,170]],config:DEFAULT_CONFIG,settings:defaults};
const reference={id:'ref',pitch:64,opening:36,x:0,y:0,mode:'single'};
const recipe=recipeFor(study,reference);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b);

// Synthetic electrical fixture. A second terminal is placed near E02 in
// cell C to isolate a response outside the three probes on the long branch.
const models=axonIds.map(specimenId=>{
  const nodes=[0,5,10,15,-128].map((x,i)=>({
    sectionType:i?'axon':'soma',parent:i===4?1:i-1,areaUm2:i?20:400,edgeUs:i?.02:0,
    lengthUm:i===4?10:20,centerUm:[x,0,0],pathUm:[[x,0,0]],pathDiameterUm:[1]
  }));
  const genome=['soma','axon'].flatMap(section=>Object.entries({cm:1,e_pas:-75,g_pas:.0001})
    .map(([name,value])=>({section,name,value})));
  return {schema:'palace-arbor/1',specimenId,dx:20,nodes,terminals:2,fit:{conditions:[{v_init:-75}],genome}};
});
const cable=m=>createActiveCable(m.nodes,m.fit);

test('pitch moves exposed sites while the three cell anchors remain fixed',()=>{
  const row={...reference,pitch:72,opening:24,x:-20,y:20,mode:'outer'};
  const changed=recipeFor(study,row);
  assert.deepEqual(changed.config,{...DEFAULT_CONFIG,pitchUm:72,openingDiameterUm:24});
  const {sites}=release(changed);
  assert.deepEqual(sites.map(s=>s.xUm),[52,124,196,268]);
  assert.ok(sites.every(s=>s.exposedAreaUm2===480&&s.points.length===120));
  const pose=[5,-5];
  for(const [i,x] of [143,207,271].entries()){
    assert.deepEqual(fixedCenter(study,row,pose,i),{xUm:x,siteYUm:155});
  }
  const pads=sites.map(s=>field(models[0].nodes,s,{xUm:143,siteYUm:155},10));
  const [a,b]=designFields(models[0],0,study,row,pose);
  a.forEach((v,i)=>{
    close(v,.75*pads[1][i]-.25*pads[0][i]);
    close(b[i],.75*pads[2][i]-.25*pads[3][i]);
  });
  assert.deepEqual(study.config,recipe.config);
});

test('the original single-contact design reproduces E02 and E03 on every cell',()=>{
  const {sites}=release(recipe);
  for(const [i,model] of models.entries()){
    const pair=designFields(model,i,study,reference,[0,0]);
    assert.deepEqual(pair.map(v=>[...v]),sites.slice(1,3).map(s=>field(model.nodes,s,sites[i+1],10)));
  }
  assert.throws(()=>designFields(models[1],0,study,reference,[0,0]),/cell order/);
});

test('invalid masks, mismatched meshes and unsupported search ranges stop before scoring',()=>{
  for(const defect of ['open','bridge','pinhole']){
    const invalid={...study,config:{...study.config,defect}};
    assert.throws(()=>designFields(models[0],0,invalid,reference,[0,0]),/blocked release/);
  }
  assert.throws(()=>release(recipeFor(study,{...reference,pitch:88})),/fabrication range/);
  for(const bad of [{drive:0},{drive:101},{drive:NaN},{gap:0},{range:40},{dx:10},{dt:.01}]){
    assert.throws(()=>runSearch(models,recipe,{...defaults,...bad}),/Unsupported search/);
  }
  assert.throws(()=>runSearch(models,recipe,defaults,()=>{},.04),/Unsupported search/);
  assert.throws(()=>runSearch(models.slice(1),recipe),/Unsupported search/);
  assert.throws(()=>runSearch([...models].reverse(),recipe),/reconstruction/);
  assert.throws(()=>validateDesign(models,study,reference,[[0,NaN]]),/finite XY/);
  assert.throws(()=>validateDesign(models,{...study,settings:{...defaults,dt:.01}},reference,poses),/5 µs/);
});

test('linear projection sums simultaneous signed voltages before taking the peak',()=>{
  assert.equal(mixedPeak([[8,0],[0,8],[0,0],[0,0]],[1,1,0,0]),8);
  assert.equal(mixedPeak([[8,2],[8,2],[0,0],[0,0]],[1,-1,0,0]),0);
  assert.throws(()=>mixedPeak([[NaN],[1],[2],[3]],[1,1,1,1]),/Passive voltage/);
  const c=cable(models[0]);
  c.watch=[0,1,2,3,4];
  c.restMv=0;
  const pads=[[3,2,1,1,4],[4,3,2,2,1],[1,1,7,2,2],[2,2,3,5,3]];
  for(const step of [.02,.01]){
    const basis=pads.map(p=>unitResponse(c,p,step));
    assert.equal(basis[0].length,Math.round(.8/step)*c.watch.length);
    for(const mode of Object.keys(modes)){
      const commands=commandsFor(mode),[a,b]=modes[mode];
      assert.deepEqual(commands,[[0,0,0,0],a,b,a.map((w,j)=>w+b[j])]);
      for(const weights of commands){
        const input=pads[0].map((_,i)=>weights.reduce((sum,w,k)=>sum+w*pads[k][i],0));
        close(mixedPeak(basis,weights),Math.max(0,...unitResponse(c,input,step)));
      }
    }
  }
});

test('contrast uses the weakest requested cell and strongest unrequested cell in each command',()=>{
  const zero=[0,0,0],a=[10,1,0],b=[1,10,0],both=[10,10,1];
  for(const [peaks,command,weak,spill] of [
    [[zero,[5,7,2],b,both],'10',5,7],
    [[zero,a,[2,6,8],both],'01',6,8],
    [[zero,a,b,[10,4,3]],'11',4,3],
    [[zero,a,b,[1,10,4]],'11',1,4]
  ])assert.deepEqual(contrast(peaks),{peaks,command,weak,spill,margin:weak-spill});
});

test('archived screen ranks the full grid and tests only the frozen shortlist and baseline at offsets',()=>{
  const screen=JSON.parse(readFileSync('public/models/cortex/validation/design.json'));
  assert.equal(screen.schema,designSchema);
  assert.deepEqual(screen.sources.map(s=>s.id),axonIds);
  assert.deepEqual(screen.anchors,study.anchors);
  assert.deepEqual(screen.poses,poses);
  assert.deepEqual(screen.patterns,modes);
  assert.deepEqual(screen.settings,defaults);
  const rows=screen.rows,baseline=rows.find(r=>r.id===screen.baselineId);
  assert.deepEqual(recipeFor(screen,baseline),recipe);
  assert.deepEqual([baseline.x,baseline.y,baseline.mode],[0,0,'single']);
  assert.equal(rows.length,(9-screen.rejected.length)*9*4);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.equal(new Set(rows.map(r=>[r.pitch,r.opening,r.x,r.y,r.mode].join(','))).size,rows.length);
  const nominal=(a,b)=>b.margin-a.margin||a.id.localeCompare(b.id);
  const finalists=[...new Set([...rows.slice(0,8),baseline])];
  for(const [i,r] of rows.entries()){
    assert.equal(r.rank,i+1);
    if(i)assert.ok(nominal(rows[i-1],r)<=0);
    assert.deepEqual(r.peaks[0],[0,0,0]);
    assert.ok(r.peaks.length===4&&r.peaks.every(p=>p.length===3&&p.every(v=>Number.isFinite(v)&&v>=0)));
    const {weak,spill,command,margin}=contrast(r.peaks);
    assert.deepEqual([r.weak,r.spill,r.command,r.margin],[weak,spill,command,margin]);
    if(finalists.includes(r)){
      assert.equal(r.margins.length,poses.length);
      assert.ok(r.margins.every(Number.isFinite));
      assert.equal(r.margins[0],r.margin);
      assert.equal(r.worst,Math.min(...r.margins));
    }else assert.ok(!('margins' in r)&&!('worst' in r));
  }
  finalists.sort((a,b)=>b.worst-a.worst||nominal(a,b));
  assert.deepEqual(screen.finalists,finalists.map(r=>r.id));
  assert.equal(screen.bestId,finalists[0].id);
});

test('silent probes do not hide unrequested branch crossings or double-count a terminal',()=>{
  const warm=models.map(cable),log=[];
  const result=validateDesign(models,{...study,settings:{...defaults,drive:5}},reference,[[0,0]],f=>log.push(f),warm);
  assert.deepEqual(result.commands,['00','10','01','11']);
  const [r]=result.checks;
  assert.deepEqual(r.errors,[]);
  assert.deepEqual(r.path,['000','000','000','000']);
  assert.deepEqual(r.uncertainTips[1],[1,0,1]);
  assert.deepEqual(r.outside,[0,1,0,1]);
  assert.equal(log.at(-1),1);
  assert.ok(log.every((f,i)=>!i||f>=log[i-1]));
  assert.ok(warm.every(c=>c.voltageMv.every(v=>v===-75)));
});

test('out-of-domain voltage fails that trial explicitly and preserves unaffected cell results',()=>{
  const [r]=validateDesign(models,study,reference,[[0,0]],()=>{},models.map(cable)).checks;
  assert.equal(r.soma[0],'000');
  assert.equal(r.soma[1],'!0!');
  assert.equal(r.path[1],'!0!');
  assert.equal(r.outside[1],null);
  assert.deepEqual(r.axon[1],[null,0,null]);
  assert.ok(r.errors.some(e=>e.cell==='C'&&e.command==='10'&&/voltage domain/.test(e.reason)));
  assert.equal(r.outside[2],1);
});
