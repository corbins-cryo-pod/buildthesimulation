import test from 'node:test';
import assert from 'node:assert/strict';
import {artwork64D,channelMapping64D} from '../public/simulations/foundry/cleanroom-64d-artwork.js';
import {stageForLab} from '../public/simulations/foundry/cleanroom-data.js';
import {lines,counts,modes,register,resolve,crossChecks,solidSpec} from '../public/simulations/foundry/probe-catalog.js';
import {paths,evaluate,registration} from '../public/simulations/foundry/probe-checks.js';
import {advance,complete,finished,keyFor,nextIssue,passport,receipt,speed,stage,workflow} from '../public/simulations/foundry/probe-state.js';

// Each tuple is [replay stops, identity count]. Identity can mean a lumen,
// site, terminal or symbolic address. Only the selected window is read out.
const expected={
  '01':[5,100], '02':[20,960], '03':[18,64], '04-rigid':[16,128], '04-poly':[16,128],
  '05-3':[11,4], '05-28':[11,29], '06':[8,8], '07':[13,16], '09-np2m':[5,5120],
  '10-square':[19,1024], '10-narrow':[19,1024], '11-32':[10,32], '11-16':[10,16],
  '12-wire150':[14,8], '12-g100':[13,84], '12-g150':[13,59], '12-g50':[13,143],
  '12-open50':[7,143], '12-counter84':[14,8], '13-140':[13,7], '13-70':[13,7],
  '13-280':[13,7], '15-passive':[8,256], '15-oect':[8,2], '16-flat':[6,96],
  '16-slant':[6,96], '17-clear':[12,1], '17-delft':[12,1]
};
const range=n=>Array.from({length:n},(_,i)=>i+1);
const read=key=>paths(resolve(key));
const snapshot=s=>JSON.parse(JSON.stringify(s));
const dock=(m,s,seat='chuck')=>m.place(s,'probe',seat,['probe'],true);
const accept=(m,s,key,dir)=>assert.equal(m.operate(s,key,dir).ok,true,key);
const refuse=(m,s,key)=>assert.equal(m.operate(s,key).ok,false,key);

test('Every device branch has a distinct session, native operation sequence and equipment limits',()=>{
  assert.deepEqual(lines.map(l=>l.key).sort(),Object.keys(expected).sort());
  assert.equal(new Set(lines.map(keyFor)).size,29);
  assert.equal(new Set(lines.map(l=>l.slug)).size,15);
  assert.deepEqual(crossChecks.map(x=>x.label.slice(0,2)),['08','14']);
  assert.equal(lines.reduce((n,l)=>n+l.total,0),346);
  const cited=new Set();
  for(const l of lines){
    assert.equal(resolve(l.key),l);
    assert.equal(resolve(l.slug).id,l.id);
    assert.equal(resolve(l.id).slug,l.slug);
    assert.equal(l.total,l.steps.length);
    assert.deepEqual([l.total,paths(l).length],expected[l.key],l.key);
    assert.ok(l.gap.supports&&l.gap.missing&&l.gap.improve&&l.gap.acceptance);
    assert.equal(Object.values(counts(l)).reduce((a,b)=>a+b),l.total);
    assert.deepEqual(paths(l).map(x=>x.channel),range(expected[l.key][1]));
    assert.equal(l.hypothetical,l.key==='12-counter84');
    assert.equal(solidSpec(l,l.total-1).finished,false);
    assert.equal(solidSpec(l,l.total).finished,true);
    const model=workflow(l);
    for(const [i,x] of l.steps.entries()){
      const original=stageForLab(l.slug,i,{branch:l.branch,phaseId:x.phaseId});
      for(const k of ['operation','machine','equipmentId','before','after','evidence','settings']){
        assert.deepEqual(x[k],original[k],l.key+' #'+(i+1)+' '+k);
      }
      assert.equal(x.ordinal,i+1);
      assert.ok(x.title&&x.limit&&x.evidence&&x.before&&x.after&&x.settings.length);
      assert.ok(Object.hasOwn(modes,x.mode)&&model.stationIds.includes(x.station));
      if(x.equipmentId){
        cited.add(x.equipmentId);
        assert.ok(register[x.equipmentId]?.every(Boolean));
      }
      if(x.mode==='external')assert.equal(x.station,'01-01');
      if(x.mode==='model')assert.equal(register[x.equipmentId][1],'Bounded teaching model');
    }
  }
  assert.equal(cited.size,36);
  assert.deepEqual(cited,new Set(Object.keys(register)));
});

test('Optional cap, wire and open-strip branches retain their own terminal inspection',()=>{
  const base=['design','base','basePlasma','su8','expose','develop'];
  const cap=['lid','bondPlasma','cap','releaseCap','releaseWeb','roll'];
  for(const l of lines.filter(x=>x.id==='12')){
    const open=l.branch==='open50',wired=['wire150','counter84'].includes(l.branch);
    const sequence=open?[...base,'openQC']:[...base,...cap,...(wired?['wire']:[]),'inspect'];
    assert.deepEqual(l.steps.map(s=>s.phaseId),sequence.map(x=>'roll-'+x));
    const last=l.steps.at(-1);
    assert.equal(last.title,open?'Open strip QC':'Check channels');
    assert.equal(last.equipmentId,open?'05-02':'06-07');
    assert.ok(paths(l).every(x=>x.type===(open?'groove':wired?'wire':'lumen')));
  }
});

test('Connector loads, sensing paths, actuator, grouped returns and physical site counts stay separate',()=>{
  const poly=resolve('04-poly').steps[3];
  assert.equal(poly.effect,'none');
  assert.equal(poly.mode,'review');
  assert.equal(resolve('04-rigid').steps[3].effect,'etch');
  const ecog=read('04-poly');
  assert.deepEqual(ecog.filter(x=>x.net==='reference').map(x=>x.channel),[32,64,96,128]);
  assert.deepEqual(ecog.filter(x=>x.net!=='reference').map(x=>x.net),range(124));
  assert.equal(new Set(ecog.map(x=>x.connector+'-'+x.position)).size,128);
  for(const id of ['05-3','05-28'])assert.deepEqual(read(id).filter(x=>x.net==='actuator'),[read(id).at(-1)]);
  assert.ok(read('06').every(x=>x.scaffoldReturn===false));
  const returns=read('07').filter(x=>x.net==='grouped return');
  assert.deepEqual(returns.map(x=>[x.face,x.channel]),[['A',8],['B',16]]);
  for(const [key,rows,cols] of [['10-square',32,32],['10-narrow',64,16]]){
    const ids=read(key);
    assert.equal(new Set(ids.map(x=>x.row)).size,rows);
    assert.equal(new Set(ids.map(x=>x.column)).size,cols);
  }
  assert.deepEqual(read('15-oect').map(x=>x.type),['source','drain']);
  assert.ok(read('15-passive').every(x=>x.type==='passive site'));
  assert.equal(resolve('17-clear').steps.filter(s=>s.effect==='transfer-film').length,4);
  assert.equal(resolve('17-delft').steps.filter(s=>s.effect==='transfer-film').length,0);
  assert.ok(resolve('09').steps.every(x=>x.mode==='review'));
});

test('A fault outside the 384-ID selection still holds the whole device',()=>{
  for(const key of ['02','09-np2m']){
    const l=resolve(key);
    for(const bank of [0,1]){
      const fault=bank?1:l.sites;
      const q=evaluate(l,{bank,fault});
      assert.equal(q.selected,384);
      assert.equal(q.count,384);
      assert.deepEqual(q.missing,[fault]);
      assert.deepEqual(q.inWindow,[]);
      assert.equal(q.ok,false);
      const alt=evaluate(l,{bank:1-bank,fault});
      assert.equal(alt.count,383);
      assert.deepEqual(alt.inWindow,[fault]);
    }
    const m=workflow(l),s=m.createBench();
    dock(m,s);accept(m,s,'lock');accept(m,s,'face');
    assert.equal(s.bank,1);
    if(receipt(stage(l,s)))accept(m,s,'align');
    accept(m,s,'fault');refuse(m,s,'run');
    assert.deepEqual(s.tests.at(-1).affected,[]);
  }
});

// Independent winding number cross-check of the even/odd reticle test.
// Offset probes avoid ambiguous points on a polygon boundary.
function contains([x,y],ring){
  let winding=0;
  for(let i=0;i<ring.length;i++){
    const [ax,ay]=ring[i],[bx,by]=ring[(i+1)%ring.length];
    const cross=(bx-ax)*(y-ay)-(by-ay)*(x-ax);
    if(ay<=y&&by>y&&cross>0)winding++;
    if(ay>y&&by<=y&&cross<0)winding--;
  }
  return winding!==0;
}
test('64D center registration uses each channel’s own metal ring and both connector permutations',()=>{
  for(const face of ['top','bottom']){
    const base=registration(0,0,face);
    assert.equal(base.length,64);
    assert.equal(new Set(base.map(x=>x.connectorPin)).size,64);
    assert.equal(new Set(base.map(x=>x.amplifierZero)).size,64);
    assert.ok(base.every(x=>x.site&&x.pad));
    assert.deepEqual(paths(resolve('03'),face),base);
    for(const [dx,dy] of [[0,0],[2.25,.31],[8.13,2.15],[40.7,1.3],[10000,10000]]){
      for(const [i,row] of registration(dx,dy,face).entries()){
        const {site,pad,...mapping}=row;
        assert.deepEqual(mapping,channelMapping64D(i+1,face));
        const metal=artwork64D.metalPolysUm[i];
        const moved=([x,y])=>[x+dx,y+dy];
        assert.equal(site,contains(moved(artwork64D.sitesUm[i]),metal));
        assert.equal(pad,contains(moved(artwork64D.bondPadCentersUm[i]),metal));
      }
    }
  }
  assert.ok(registration(8.13,2.15).every(x=>!x.site&&x.pad));
  assert.ok(registration(10000,10000).every(x=>!x.site&&!x.pad));
  assert.equal(registration()[0].connectorPin,64);
  assert.equal(registration(0,0,'bottom')[0].connectorPin,1);
});

for(const l of lines)test(l.key+' · an uninterrupted serial through every stop, with holds, aborts and reloads',()=>{
  const m=workflow(l);
  let s=m.createBench();
  const serial=s.serial;
  assert.equal(m.pilotKey,keyFor(l));
  assert.equal(passport(l,s).completed,0);
  for(const [i,x] of l.steps.entries()){
    assert.equal(stage(l,s),x);
    assert.equal(s.index,i);
    assert.equal(s.history.length,i);
    assert.equal(advance(l,s,true),false);
    assert.equal(m.home(s),'shelf');
    assert.ok(m.lift(s).ok);
    refuse(m,s,'run');refuse(m,s,'lock');
    assert.equal(m.place(s,'probe','chuck',[],false).ok,true);
    assert.equal(s.seat,'shelf');
    assert.ok(dock(m,s).ok);
    assert.equal(m.operate(s,'lock',1,['probe']).ok,false);
    refuse(m,s,'run');
    accept(m,s,'lock');
    assert.equal(m.lift(s).ok,false);
    assert.equal(dock(m,s,'shelf').ok,false);
    if(l.id==='03'&&i===5)accept(m,s,'face');
    refuse(m,s,'run');
    if(receipt(x)){
      assert.equal(s.ack,false);
      accept(m,s,'align');accept(m,s,'lock');accept(m,s,'lock');
      assert.equal(s.ack,false);
      refuse(m,s,'run');accept(m,s,'align');
    }else{
      if(l.id==='03'&&i===5)assert.equal(s.tests.at(-1).centersInside,0);
      for(let n=s.offset;n>0;n--)accept(m,s,'align',-1);
    }
    accept(m,s,'fault');refuse(m,s,'run');
    assert.equal(s.tests.at(-1).eligible,false);
    assert.equal(s.running,false);
    accept(m,s,'select',-1);
    assert.equal(s.fault,expected[l.key][1]);
    refuse(m,s,'run');
    accept(m,s,'fault');
    accept(m,s,'run');
    for(const bad of [0,-1,NaN,Infinity])m.tick(s,bad);
    assert.equal(s.progress,0);
    m.tick(s,.5*speed(x));
    assert.equal(s.progress,.5);
    refuse(m,s,'lock');refuse(m,s,'align');refuse(m,s,'fault');
    assert.equal(advance(l,s,true),false);
    if(i===0||i===Math.floor(l.total/2)){
      const interrupted=m.restore(snapshot(s));
      assert.ok(interrupted&&!interrupted.running&&!interrupted.progress);
      assert.equal(interrupted.history.length,i);
    }
    accept(m,s,'run'); // STOP
    m.tick(s,8);
    assert.ok(!s.running&&!s.progress&&!complete(s));
    accept(m,s,'run');
    m.tick(s,speed(x));m.tick(s,8);
    assert.ok(complete(s));
    assert.equal(s.history.length,i+1);
    const record=s.history.at(-1);
    assert.equal(record.serial,serial);
    assert.equal(record.mode,x.mode);
    assert.equal(record.alignment,receipt(x)?null:0);
    if(l.id==='03'&&i===5){
      assert.equal(s.tests.at(-1).centersInside,64);
      assert.equal(record.face,'bottom');
    }
    assert.equal(advance(l,s,true),false);
    refuse(m,s,'run');accept(m,s,'lock');refuse(m,s,'lock');
    assert.ok(nextIssue(l,s,false));
    if(i===l.total-1||i===5){
      s=m.restore(snapshot(s));
      assert.ok(s&&complete(s));
    }
    if(i%2===0)assert.ok(dock(m,s,'shelf').ok);
    assert.equal(advance(l,s,i%2===1),i<l.total-1);
  }
  assert.ok(finished(l,s));
  assert.equal(advance(l,s,true),false);
  const out=passport(l,s);
  assert.ok(m.inventory(s).includes(serial));
  assert.equal(out.qualified,false);
  assert.equal(out.completed,l.total);
  assert.equal(out.channelTable.length,expected[l.key][1]);
  assert.deepEqual(out.stages.map(x=>x.record),s.history);
  assert.equal(out.hypothetical,l.hypothetical);
  assert.equal(out.comparison,l.comparison);
});

test('Restoration rejects invalid sessions and edited custody records',()=>{
  const l=resolve('06'),m=workflow(l),s=m.createBench();
  assert.equal(m.restore(null),null);
  for(const patch of [
    {key:'01'}, {version:-1}, {serial:'CP-01-FAKE'}, {index:-1}, {index:1}, {index:l.total},
    {seat:'void'}, {history:[null]}, {tests:null}, {offset:4}, {bank:3}, {face:'side'},
    {fault:-1}, {fault:9}, {locked:true}, {offset:1}, {ack:true}, {face:'bottom'}, {bank:1}
  ])assert.equal(m.restore({...s,...patch}),null,JSON.stringify(patch));
  assert.equal(workflow(resolve('04-rigid')).restore(workflow(resolve('04-poly')).createBench()),null);
  dock(m,s);accept(m,s,'lock');accept(m,s,'align');accept(m,s,'run');m.tick(s,5);
  for(const patch of [
    {id:'01-05'}, {ordinal:8}, {title:'wrong label'}, {serial:'another tray'}, {mode:'model'},
    {reference:false}, {alignment:0}, {from:1}, {to:2}, {face:'side'}, {bank:3}
  ]){
    const edited=snapshot(s);
    Object.assign(edited.history[0],patch);
    assert.equal(m.restore(edited),null,JSON.stringify(patch));
  }
  assert.equal(m.restore({...s,fault:1}),null);
  for(const patch of [
    {eligible:false}, {stage:2}, {offset:4}, {affected:[1]}, {centersInside:64}, {fault:9}
  ]){
    const edited=snapshot(s);
    Object.assign(edited.tests[0],patch);
    assert.equal(m.restore(edited),null,JSON.stringify(patch));
  }
});

test('Text strings cannot silently close the lock or accept an outside handoff',()=>{
  const m=workflow(resolve('06'));
  for(const patch of [{locked:'false',ack:false},{locked:true,ack:'false'}]){
    const malformed={...m.createBench(),seat:'chuck',...patch};
    assert.equal(m.restore(malformed),null);
  }
});
test('Finished reference stays separate from the serialized carrier',()=>{
  for(const l of lines){
    const m=workflow(l),s=m.createBench(),before=snapshot(s);
    accept(m,s,'model');
    assert.ok(s.preview);assert.equal(dock(m,s,'chuck').ok,false);
    refuse(m,s,'lock');refuse(m,s,'run');assert.ok(!advance(l,s,true));
    assert.equal(m.restore(snapshot(s)).preview,false);
    accept(m,s,'model');assert.deepEqual(s,before);
  }
});
