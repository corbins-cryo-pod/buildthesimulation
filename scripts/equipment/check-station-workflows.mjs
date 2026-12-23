// Run in the disposable browser profile created by test-room-instrument-controls.py.
// Exercise the real room and controls. The callbacks stand in for the navigator
// and the separate installed-model renderer, which have their own checks.
import {Scene,Vector3} from 'three';
import {createCultureRoom} from '../../src/lib/crystal-palace/culture/room.js';
import {createApprovedPalaceLayout} from '../../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../../src/lib/crystal-palace/palace-navigation.js';
import {instrumentDefinition,stationIds} from '../../src/lib/crystal-palace/instrument-definitions.js';
import {previousRuns} from '../../src/lib/crystal-palace/instrument-history.js';
import {pilotKey,restore} from '../../src/lib/crystal-palace/pilot/bench.js';
import layout from '../../public/models/crystal-palace-vr/navigation.json' with {type:'json'};
import footprints from '../../public/models/crystal-palace-vr/equipment-footprints.json' with {type:'json'};
import saved from '../../src/lib/crystal-palace/approved-furniture-layout.json' with {type:'json'};
import controls from '../../src/lib/crystal-palace/control-viewpoints.json' with {type:'json'};

function check(ok,message){if(!ok)throw Error(message);}
export async function verify(reloaded){
  const plan=createApprovedPalaceLayout(footprints,layout,controls,saved);
  const nav=navigationFromData(layout,plan.sourceFootprints,plan,plan.revisedFootprints.stations);
  const stage=document.createElement('section'),canvas=document.createElement('canvas');
  stage.append(canvas);document.body.append(stage);
  const scene=new Scene(),eye=new Vector3(),direction=new Vector3(),covered=new Set();
  const noop=()=>{};
  let feet,housing,at,note;
  const room=createCultureRoom({scene,plan,nav,layout,stage,canvas,
    go(p){feet=p;eye.set(p.x,1.62,p.z);direction.set(-Math.sin(p.yaw),0,-Math.cos(p.yaw));},
    cover(id,on){if(on)covered.add(id);else covered.delete(id);},
    presentHousing(id,on){
      check(covered.has(id),'missing ownership '+id);
      if(on)check(!housing,'double housing '+id);else check(housing===id,'wrong housing '+id);
      housing=on?id:null;return true;
    },
    announce:t=>{note=t;},disposeModel:noop,onRoute:(key,index)=>{at=key+'/'+(index+1);},
    view:()=>({xr:false,feet,direction,eye,yaw:feet.yaw})});
  function tick(){room.update(.2,true,[]);scene.updateMatrixWorld(true);}
  const q=selector=>stage.querySelector(selector);
  const state=()=>restore(JSON.parse(localStorage.getItem(pilotKey)));
  function open(id){
    const button=q('[data-route=controls]');
    check(!button.hidden,'controls unavailable '+at);
    button.click();tick();
    const pane=q('.palace-workflow-panel');
    check(pane?.querySelector('strong').textContent.startsWith(id+' '),'wrong instrument '+at+' '+id+' '+note);
    return pane;
  }
  try{
    room.start('signal',1);tick();
    const panel=open('09-06');
    if(reloaded){
      check(state()?.signal.output,'signal missing after reload');
      room.command('reset');room.command('reset');tick();
      const snapshots=await previousRuns('09-06');
      check(snapshots.length===1&&restore(snapshots[0].snapshot)?.signal.output,'archive did not retain active generator');
      const earlier=await previousRuns('09-05');
      check(earlier.some(r=>r.key===snapshots[0].key),'lost prior scope stop after reload');
      room.save();check(!state().signal.output,'reset did not clear current generator');
      return {restored:true,archived:snapshots.length};
    }
    panel.querySelector('nav button:last-child').click();tick();
    check(housing==='09-06','no housing');
    const output=panel.querySelector('button[aria-label="Output 1"]');
    check(output,'missing output control');
    output.click();tick();
    check(state()?.signal.output,'installed view failed to update generator');
    panel.querySelector('nav button:first-child').click();tick();
    check(!housing&&state().signal.output,'lost signal on change of view');
    const visits=stationIds.flatMap(id=>instrumentDefinition(id).routes.map(r=>({...r,id})))
      .sort((a,b)=>a.key.localeCompare(b.key)||a.stop-b.stop);
    let actions=0,screens=0;
    for(const {key,stop,id} of visits){
      room.start(key,stop-1);tick();
      check(at===key+'/'+stop,'blocked route '+key+'/'+stop);
      const pane=open(id);
      actions+=pane.querySelectorAll('.station-actions button').length;
      screens+=pane.querySelectorAll('.station-outputs canvas').length;
      pane.querySelector('nav button:last-child').click();tick();
      check(housing===id,'installed view failed '+at);
      await Promise.resolve();
    }
    room.end();
    check(!housing&&!covered.size,'lingering station ownership');
    return {stations:new Set(visits.map(r=>r.id)).size,visits:visits.length,actions,screens};
  }finally{room.dispose();stage.remove();}
}
