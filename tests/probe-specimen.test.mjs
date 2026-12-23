import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {workflow,advance,receipt,passport} from '../public/simulations/foundry/probe-state.js';
import {specimen,processEvidence,applyWear} from '../public/simulations/foundry/probe-specimen.js';
import {view,sweep,recalled,setup} from '../public/simulations/foundry/physics.js';
import {network,readout} from '../public/simulations/foundry/physics-ac.js';
import * as lab from '../src/lib/crystal-palace/foundry/model.js';
import {receiveProbe,probeWear} from '../src/lib/crystal-palace/foundry/handoff.js';
import {selected,wearPath} from '../src/lib/crystal-palace/foundry/device.js';

const copy=x=>JSON.parse(JSON.stringify(x));
function near(a,b){
  assert.ok(Number.isFinite(a)&&Math.abs(a-b)<1e-9*Math.max(1,Math.abs(b)),a+' vs '+b);
}
function build(l,prepare){
  const m=workflow(l),s=m.createBench();
  const act=(key,dir)=>assert.ok(m.operate(s,key,dir).ok,key);
  for(const x of l.steps){
    assert.ok(m.place(s,'probe','chuck',[],true).ok);
    act('lock');
    if(receipt(x))act('align');
    while(s.offset)act('align',-1);
    prepare?.(s,act,x);
    act('run');m.tick(s,3);
    assert.equal(x.ordinal,s.history.length);
    act('lock');m.place(s,'probe','shelf',[],true);
    advance(l,s,false);
  }
  return s;
}

test('Every filed specimen follows its serial through the real Palace register and event replay',()=>{
  let accepted=0,steps=0,aged=0;
  for(const l of lines){
    const s=build(l),host=lab.createBench(),packet=specimen(l,s);
    const restored=workflow(l).restore(copy(s));
    assert.deepEqual(specimen(l,restored),packet,l.key);
    for(const x of l.steps){
      const e=processEvidence(l,s,x.ordinal);
      assert.equal(e.ordinal,x.ordinal);
      assert.equal(e.serial,s.serial);
      assert.ok(e.forecast.id>=1);
      assert.ok(e.materials.every(name=>!name.includes('undefined')&&!name.includes('NaN')),l.key);
      steps++;
    }
    assert.equal(packet.contacts.length,setup(l).n);
    assert.equal(packet.finished,true);
    if(l.id==='09'){
      assert.equal(receiveProbe(host,packet).ok,false);
      assert.ok(packet.contacts.every(c=>c.kind==='logic'&&c.impedanceOhm===null));
      continue;
    }
    assert.ok(receiveProbe(host,packet).ok,l.key);
    const replay=lab.restore(copy(host));
    assert.ok(replay,l.key);accepted++;
    assert.equal(replay.lab.probe.serial,s.serial);
    assert.deepEqual(selected(replay),packet.contacts[packet.channel-1]);
    const path=selected(replay);
    if(path.kind!=='electrode'||!path.widthUm||!path.thicknessNm)continue;
    aged++;
    wearPath(replay,.25);
    const measured=selected(replay);
    assert.ok(applyWear(l,s,probeWear(replay,s.serial)));
    const after=specimen(l,s).contacts[packet.channel-1];
    assert.ok(after.seriesOhm>path.seriesOhm,l.key);
    for(const key of ['seriesOhm','impedanceOhm','gain','phaseDeg'])near(after[key],measured[key]);
    assert.deepEqual(specimen(l,workflow(l).restore(copy(s))).contacts[packet.channel-1],after);
  }
  assert.deepEqual([steps,accepted,aged],[346,28,11]);
});

test('64D unfiled changes stay out of the physical stack and exact reticle projection',()=>{
  const l=resolve('03'),m=workflow(l),control=specimen(l,build(l));
  const s=build(l,(s,act,x)=>{
    if(x.ordinal===1){
      s.physics.values={dxUm:5,goldNm:80,biasUm:.01};
      const untouched=specimen(l,s);
      assert.deepEqual(untouched.contacts,[]);
      assert.ok(!untouched.materials.length);
      assert.equal(untouched.geometry.thicknessNm,null);
      assert.equal(receiveProbe(lab.createBench(),untouched).ok,false);
    }
    if(x.ordinal===3)assert.ok(!specimen(l,s).materials.some(x=>x.startsWith('Au')));
    if(x.ordinal===4){
      const a=specimen(l,s);
      assert.equal(a.geometry.thicknessNm,80);
      assert.ok(a.materials.includes('Au · 80 nm'));
      assert.equal(a.geometry.metalPolysUm,undefined);
    }
    if(x.ordinal===6)assert.equal(specimen(l,s).geometry.offsetUm,undefined);
    if(x.ordinal===7)assert.deepEqual(specimen(l,s).geometry.offsetUm,[5,0]);
  });
  const packet=specimen(l,s);
  assert.ok(m.restore(copy(s)));
  assert.notDeepEqual(packet.geometry.metalPolysUm,control.geometry.metalPolysUm);
  assert.equal(packet.geometry.metalPolysUm.length,64);
  assert.equal(packet.geometry.thicknessNm,80);
  assert.equal(packet.geometry.bottomNm,400);
  assert.ok(packet.contacts[31].areaUm2<control.contacts[31].areaUm2);
  assert.ok(packet.contacts[31].impedanceOhm>control.contacts[31].impedanceOhm);
  assert.ok(packet.defects.includes('Window reduced'));
  assert.equal(packet.contacts[0].connectorPin,64);
  assert.equal(packet.contacts[0].amplifierZero,32);
  const report=passport(l,s,true);
  assert.deepEqual(report.specimen,packet);
  assert.ok(report.stages[9].evidence.removed.includes('Handle silicon'));
  assert.ok(report.stages[10].evidence.removed.includes('Buried oxide'));
  assert.ok(!packet.materials.includes('Temporary support'));
  assert.equal(report.stages[1].evidence.forecast.id,32);
  s.physics.channel=1;
  assert.equal(processEvidence(l,s,2).forecast.id,32);
  packet.contacts[0].flags.push('untrusted');
  packet.geometry.metalPolysUm[0][0][0]=12345;
  assert.deepEqual(specimen(l,s).contacts[0],report.specimen.contacts[0]);
  assert.deepEqual(specimen(l,s).geometry.metalPolysUm,report.specimen.geometry.metalPolysUm);
});

test('Stress persists once, preserves old captures, respects fracture and rejects mismatched returns',()=>{
  const l=resolve('03'),s=build(l),m=workflow(l);
  const act=key=>assert.ok(m.operate(s,key).ok,key);
  const test=()=>{
    if(!s.locked){
      m.place(s,'probe','chuck',[],true);
      s.physics.page=2;act('lock');
    }
    act('contactTest');act('contactTest');act('lock');m.place(s,'probe','shelf',[],true);
  };
  const wear={...specimen(l,s).wear,revision:1,contacts:[{id:32,addedOhm:12000,open:false}]};
  const original=view(l,s),filed=processEvidence(l,s);
  for(const w of [{...wear,serial:'wrong'},{...wear,key:'02'},{...wear,revision:0},{...wear,contacts:[...wear.contacts,...wear.contacts]},
    ...[{addedOhm:-2},{addedOhm:Infinity},{id:65},{id:1.5},{open:'true'}].map(o=>({...wear,contacts:[{...wear.contacts[0],...o}]}))]){
    assert.equal(applyWear(l,s,w),false);
    assert.equal(m.restore({...s,physics:{...s.physics,wear:w}}),null);
  }
  test();
  assert.ok(applyWear(l,s,wear));
  assert.equal(applyWear(l,s,wear),false);
  const changed=view(l,s);
  near(changed.c.seriesOhm,original.c.seriesOhm+12000);
  assert.ok(changed.ac.totalUv>original.ac.totalUv);
  assert.equal(changed.ref.c.seriesOhm,original.c.seriesOhm);
  assert.deepEqual(processEvidence(l,s),filed);
  assert.ok(recalled(l,s).delta.includes('Durability'));
  test();
  const failure={...wear,revision:2,contacts:[{...wear.contacts[0],open:true}]};
  assert.ok(applyWear(l,s,failure));
  const failed=view(l,s);
  assert.equal(failed.c.open,true);assert.equal(failed.ac.transferUv,0);
  assert.ok(sweep(l,s).points.every(x=>x.open));
  for(const invalid of [[],wear.contacts,[{id:32,addedOhm:1000,open:true}]]){
    assert.equal(applyWear(l,s,{...failure,revision:3,contacts:invalid}),false);
  }
  const loaded=m.restore(copy(s)),report=passport(l,loaded,true);
  assert.ok(report.physics.paths[31].open);
  assert.equal(report.physics.captures[0].c.seriesOhm,original.c.seriesOhm);
  assert.equal(report.physics.captures[1].c.seriesOhm,changed.c.seriesOhm);
  assert.equal(report.physics.captures[1].c.open,false);
  assert.equal(report.specimen.contacts[31].impedanceOhm,null);
  assert.equal(report.specimen.contacts[31].gain,0);
  assert.equal(report.specimen.contacts[30].open,false);
});

test('Series wear outside on-die leakage matches the closed form for impedance, loading and thermal noise',()=>{
  const c={channel:1,z1k:1e5,alpha:0,area:1,seriesOhm:2e4,leakOhm:1e5,parasiticPf:0,
    terminalWear:{open:false,originalOhm:0,originalOpen:false,addedOhm:2e4}};
  const report=readout(network([c]),1,1000,{inputMeg:1,inputPf:0});
  const z=70000,gain=1e6/(1e6+z);
  near(report.point.impedanceOhm,z);
  near(report.point.gain,.5*gain);
  near(report.point.thermalOhm,z*gain*gain);
});

test('Cuff sensor and actuator films follow their distinct source stops, without invalidating prior saves',()=>{
  const l=resolve('05-3'),m=workflow(l);
  const s=build(l,s=>{s.physics.values={drive:80,coverage:85};s.physics.targets={coverage:1};});
  assert.deepEqual(s.history[5].fabrication.values,{coverage:85});
  assert.deepEqual(s.history[8].fabrication.values,{drive:80,coverage:85});
  assert.ok(m.restore(copy(s)));
  const old=copy(s);
  for(const rec of old.history){
    delete rec.channel;
    if(rec.ordinal===6)rec.title='Actuator film';
    if(rec.ordinal===9)rec.title='Interface film';
    if(rec.ordinal>=6&&rec.ordinal<9)rec.fabrication={values:{drive:80},targets:{},rework:[]};
  }
  assert.ok(m.restore(old));
  old.history[6].title='Actuator film';
  assert.equal(m.restore(old),null);
});

test('Removed supports, open grooves and distributed return nets remain distinct from physical sites',()=>{
  const packet=key=>{const line=resolve(key);return specimen(line,build(line));};
  const open=packet('12-open50');
  assert.deepEqual(open.materials,['Glass support','PDMS floor','SU-8 · 100 µm']);
  for(const key of ['12-g100','12-wire150']){
    const closed=packet(key);
    assert.ok(closed.materials.includes('PDMS roof'));
    assert.ok(!closed.materials.some(x=>x.includes('support')));
    assert.equal(closed.materials.some(x=>x.includes('wires')),key==='12-wire150');
  }
  const cuff=packet('05-28');
  near(cuff.contacts[0].xUm,840);
  near(cuff.contacts[1].xUm,-840);
  near(cuff.contacts[27].yUm,10250);
  assert.equal(cuff.contacts[28].kind,'actuator');
  assert.equal(cuff.contacts[28].xUm,null);
  const flex=packet('07');
  near(flex.contacts[0].xUm,-830);
  near(flex.contacts[8].xUm,830);
  near(flex.contacts[8].yUm-flex.contacts[0].yUm,375);
  assert.equal(flex.contacts[7].xUm,null);
  near(flex.contacts[7].areaUm2,109*flex.contacts[0].areaUm2);
  const discs=packet('06');
  near(discs.contacts[0].xUm,750*Math.PI);
  near(discs.contacts[0].yUm,-31100/3);
  assert.equal(new Set(discs.contacts.map(c=>c.yUm)).size,8);
});
