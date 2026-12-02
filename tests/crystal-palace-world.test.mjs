import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,Vector3,Raycaster} from 'three';
import {createWorldSession,checkpointInterval} from '../src/lib/crystal-palace/world-session.js';
import {hoursAt} from '../src/lib/crystal-palace/world-clock.js';
import {createEquipmentTargets} from '../src/lib/crystal-palace/equipment-targets.js';
import {navigationFromData} from '../src/lib/crystal-palace/palace-navigation.js';
import {createCoffeeCup,cupView,cupFootprint,cupId} from '../src/lib/crystal-palace/coffee-cup.js';

function storage() {
  const obj=Object.create(null);
  return Object.defineProperties(obj,{
    getItem:{value:k=>obj[k] ?? null},setItem:{value:(k,v)=>{obj[k]=v;}},removeItem:{value:k=>{delete obj[k];}}
  });
}
const initial={version:1,objects:{},environment:{time:'day',weather:'rain',lamps:'auto',clock:true,hour:14,anchor:1000000}};
test('a released cup restores to the saved pose in a fresh scene; a grip in progress stays local',()=>{
  const asset=name=>JSON.parse(readFileSync(new URL('../public/models/crystal-palace-vr/'+name+'.json',import.meta.url)));
  const footprints=asset('equipment-footprints');footprints.stations[cupId]=cupFootprint;
  const nav=navigationFromData(asset('navigation'),footprints);
  const cup=createCoffeeCup();
  const targets=createEquipmentTargets({constrainRelease:(id,b,m)=>nav.constrainStationPlacement(id,b,m,cupView),
    onStationTransform:(...args)=>nav.setStationPose(...args)});
  targets.register(cup);
  const eye=new Vector3(cupView.x,1.62,cupView.z);
  const direction=new Vector3(cupFootprint[0],.95,cupFootprint[1]).sub(eye).normalize();
  const hit=targets.pick(new Raycaster(eye,direction,0,4));
  assert.equal(hit.id,cupId);
  assert.equal(nav.blocksGrab(eye,direction,hit.distance,cupId),false);
  const grip=targets.begin(hit);
  grip.update(new Matrix4().makeTranslation(-.5,.5,.6).multiply(grip.object.matrixWorld));
  assert.deepEqual(targets.snapshot(),{});
  assert.equal(grip.release(),true);
  const state=targets.snapshot(), reopened=createEquipmentTargets(), nextCup=createCoffeeCup();
  reopened.restore(state); reopened.register(nextCup);
  assert.ok(nextCup.children[0].matrix.equals(cup.children[0].matrix));
  reopened.reset(cupId);assert.deepEqual(reopened.snapshot(),{});
});
test('clock resumes across days and can be held at a selected hour',()=>{
  const env=initial.environment, later=env.anchor+(24*5+12)*3600000;
  assert.equal(hoursAt(env,later),2);assert.equal(hoursAt({...env,clock:false},later),14);
});
function harness(role,server,local=storage(),session=storage()) {
  let now=1000000, state, output, timer, transient=false, writes=0;
  const client=createWorldSession({local,session,capture:()=>structuredClone(state),
    apply:w=>{state=structuredClone(w ?? initial);},show:v=>{output=v;},now:()=>now,
    schedule:(fn,n)=>{assert.equal(n,checkpointInterval);timer=fn;return 1;},unschedule:()=>{timer=null;},
    request:async(path,opts)=>{
      if(!opts.method) return Response.json({role,...structuredClone(server),serverTime:now});
      writes++; if(transient){transient=false;throw Error('offline');}
      const sent=JSON.parse(opts.body);assert.equal(role,'owner');
      if(sent.revision!==server.revision) return new Response(null,{status:409});
      server.world=sent.world;server.revision++;server.savedAt=now;
      return Response.json({revision:server.revision,savedAt:now});
    }});
  return {client,edit(x){state.objects[cupId]={pose:[x,0,0,0]};client.edited();},
    async advance(ms){now+=ms;await timer();},fail(){transient=true;},inspect:()=>({state,output,writes})};
}
test('only the owner uploads on five-minute boundaries and a guest reloads the canonical cup',async()=>{
  const server={revision:0,world:null,savedAt:null};
  const owner=harness('owner',server),guest=harness('guest',server);
  await owner.client.start();await guest.client.start();owner.edit(3);guest.edit(8);
  await owner.advance(checkpointInterval-1);assert.equal(server.revision,0);
  await owner.advance(1);await guest.advance(checkpointInterval);assert.equal(server.world.objects[cupId].pose[0],3);
  assert.equal(guest.inspect().writes,0);
  const tomorrow=harness('guest',server);await tomorrow.client.start();assert.equal(tomorrow.inspect().state.objects[cupId].pose[0],3);
  owner.fail();owner.edit(5);await owner.advance(checkpointInterval);assert.equal(server.revision,1);
  await owner.advance(checkpointInterval);assert.equal(server.world.objects[cupId].pose[0],5);
  await owner.advance(checkpointInterval);assert.equal(server.revision,2);
});
test('a closed tab leaves an owner-only draft; concurrent owners cannot overwrite silently',async()=>{
  const server={revision:0,world:null,savedAt:null}, disk=storage(),tab=storage();
  const a=harness('owner',server,disk,tab);await a.client.start();a.edit(3);a.client.dispose();
  const visitor=harness('visitor',server,disk,tab);await visitor.client.start();assert.deepEqual(visitor.inspect().state.objects,{});
  const b=harness('owner',server,disk,tab),c=harness('owner',server);
  await b.client.start();await c.client.start();assert.equal(b.inspect().state.objects[cupId].pose[0],3);
  c.edit(7);await c.advance(checkpointInterval);await b.advance(checkpointInterval);assert.equal(b.inspect().output.conflict,true);
  assert.equal(server.world.objects[cupId].pose[0],7);await b.client.resolve(true);assert.equal(server.revision,1);
  await b.advance(checkpointInterval);assert.equal(server.world.objects[cupId].pose[0],3);
});
