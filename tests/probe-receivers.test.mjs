import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {nativeStep,nativeModel,nativePose} from '../public/simulations/foundry/probe-native-map.js';
import {receiversIX} from '../public/simulations/foundry/probe-receivers.js';
import {receiverReady,summitPath} from '../src/lib/crystal-palace/instrument-probe.js';
import {createProbeTransport} from '../public/simulations/foundry/probe-transport.js';
import {workflow} from '../public/simulations/foundry/probe-state.js';

const steps=lines.flatMap(l=>l.steps);
const sample=id=>steps.find(s=>s.station===id&&nativeStep(s).seat);
function machine(id){
  const root=new T.Group(),r=receiversIX[id];
  root.position.set(.4,1,.8);root.rotation.y=1.7;
  for(const name of [r.node,...r.required,...r.hide]){
    const o=new T.Group();o.name=name;root.add(o);
    if(name===r.node)o.position.set(...r.centre);
  }
  return root;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);

test('All five stations require a complete assembly, correct route and motion permission',()=>{
  const totals={};
  for(const id of Object.keys(receiversIX)){
    const model=machine(id),seat=receiversIX[id],step=sample(id);
    assert.equal(nativeModel(step,[model]),model);
    for(const name of [seat.node,...seat.required,...seat.hide]){
      const node=model.getObjectByName(name),other=new T.Group();other.add(node);
      assert.equal(nativeModel(step,[model,other]),null,name);
      model.add(node);
    }
    for(const extra of [{allowModelMotion:false},{sizeMm:350},{thicknessMm:34},{mode:'review'},
      {routeKey:'missing'},{nativeHold:'Stop'},{operation:'unregistered part'}]){
      assert.equal(nativePose({...step,...extra},1),null,id);
    }
    const visits=steps.filter(x=>x.station===id);
    totals[id]=visits.filter(x=>nativeStep(x).seat).length;
    for(const x of visits.filter(x=>nativeStep(x).kind==='fixture'))assert.equal(x.allowModelMotion,false);
  }
  assert.deepEqual(totals,{'03-01':6,'03-08':5,'03-12':11,'04-06':17,'05-07':9});
  assert.equal(nativeStep(resolve('03').steps[2]).kind,'record');
});

test('Incoming and filed solids stay inside the registered plan and height on all 48 visits',()=>{
  let n=0;
  for(const line of lines){
    const visits=line.steps.filter(s=>nativeStep(s).seat);
    if(!visits.length)continue;
    const kit=createProbeTransport(T,line,{slot(parent){const g=new T.Group();parent.add(g);return g;}});
    const article=kit.item.group.getObjectByName('Current article');
    const s=workflow(line).createBench();
    for(const step of visits){
      const info=nativeStep(step);
      for(const i of [step.ordinal-1,step.ordinal]){
        s.history=Array.from({length:i},()=>({fabrication:{values:{},targets:{}}}));
        s.index=step.ordinal-1;
        kit.update(s,[],{});
        article.updateWorldMatrix(true,true);
        const b=new T.Box3();
        article.traverseVisible(o=>{if(o.geometry)b.union(new T.Box3().setFromObject(o));});
        const [w,d,h]=info.seat.envelopeMm;
        const label=line.key+' / '+step.title+' / '+i;
        assert.ok(2000*Math.max(b.max.x,-b.min.x)<=w+.001,label+' width');
        assert.ok(2000*Math.max(b.max.z,-b.min.z)<=d+.001,label+' depth');
        assert.ok(1000*b.max.y<=h+.001,label+' height');
        near(b.min.y,0);
        assert.equal(article.userData.serial,s.serial);
        n++;
      }
    }
    kit.dispose();
  }
  assert.equal(n,96);
});

test('Access, travel and process positions are checked independently of the panel acknowledgement',()=>{
  const ready=(root,id,phase)=>receiverReady(id,phase,[root]);
  const wet=machine('04-06'),tile=wet.getObjectByName(receiversIX['04-06'].node);
  assert.equal(ready(wet,'04-06','load'),false);
  tile.rotation.y=Math.PI/2;
  assert.equal(ready(wet,'04-06','load'),true);
  for(let i=0;i<=50;i++){
    tile.position.y=.894-.0745*i/50;
    const p=nativePose(sample('04-06'),1,'04-06',wet);
    near(p.position[1],tile.position.y+.004);near(p.rotation[1],Math.PI/2);
    assert.ok(tile.position.y-.004>.815);
    assert.equal(ready(wet,'04-06','run'),i===50);
  }
  const coater=machine('03-08'),lid=coater.getObjectByName('Removable_empty_lid_pivot_Y');
  lid.position.y=1.248;
  assert.ok(!ready(coater,'03-08','load')&&ready(coater,'03-08','run'));
  lid.position.y+=.168;
  assert.ok(ready(coater,'03-08','free')&&!ready(coater,'03-08','run'));
  const plasma=machine('03-12'),visor=plasma.getObjectByName('Independent_ruler_visor_hinge_X');
  assert.ok(!ready(plasma,'03-12','load')&&ready(plasma,'03-12','run'));
  visor.rotation.x=-102*Math.PI/180;
  assert.ok(ready(plasma,'03-12','load')&&!ready(plasma,'03-12','run'));
  const evaporator=machine('03-01'),carrier=evaporator.getObjectByName('carrier');
  carrier.position.set(.565,.936,.153);
  const pocket=evaporator.getObjectByName('recess_1');evaporator.updateMatrixWorld(true);carrier.attach(pocket);
  assert.ok(ready(evaporator,'03-01','load'));
  carrier.position.set(.34,.963,-.07);
  assert.ok(ready(evaporator,'03-01','run')&&!ready(evaporator,'03-01','free'));
  const p=nativePose(sample('03-01'),1,'03-01',evaporator);
  [.34,.9755,.048].forEach((v,i)=>near(v,p.position[i]));
});

test('Coater clears the rim, visor clears the slide and Summit clears the lifted front lip',()=>{
  for(const [id,key] of [['03-08','17-clear'],['03-12','12-wire150'],['05-07','02']]){
    const step=resolve(key).steps.find(s=>s.station===id&&nativeStep(s).seat);
    const root=machine(id);
    for(let j=0;j<=100;j++){
      const {position:[,y,z],nodeOps}=nativePose(step,j/100,id,root,{height:.001});
      if(id==='03-08'){
        if(z+.0508>-.037+.14)assert.ok(y>1.25);
        assert.ok(y+.001<1.416&&y>=1.14249);
      }
      if(id==='03-12'&&j===100)assert.ok(y+.0043<.068);
      if(id==='05-07'){
        if(z-.1<.319)assert.ok(y+.001<.308);
        assert.ok(y>=.30479);
        if(j===100){
          near(nodeOps[0].position[1],.001);
          near(nodeOps[1].position[1],.001);
          near(root.getObjectByName('coupon').position.y,0);
        }
      }
    }
  }
});

test('Summit cannot substitute the exercise resistor for an open or unidentified path',()=>{
  const path={serial:'CP-03-X',channel:32,open:false,seriesOhm:1234};
  assert.equal(summitPath(path).sampleId,'CP-03-X-CH32');
  assert.equal(summitPath(path).resistors[0].ohm,1234);
  assert.deepEqual(summitPath({...path,open:true}).resistors,[]);
  for(const extra of [{channel:0},{serial:null},{seriesOhm:NaN},{seriesOhm:0},{seriesOhm:null}])
    assert.throws(()=>summitPath({...path,...extra}));
});
