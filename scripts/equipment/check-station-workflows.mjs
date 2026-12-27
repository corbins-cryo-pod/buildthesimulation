// Run in the disposable browser profile created by test-room-instrument-controls.py.
// Exercise the real room and controls. The callbacks stand in for the navigator
// and the separate installed-model renderer, which have their own checks.
import {Scene,Vector3} from 'three';
import {createCultureRoom} from '../../src/lib/crystal-palace/culture/room.js';
import {createApprovedPalaceLayout} from '../../src/lib/crystal-palace/table-layout.js';
import {navigationFromData} from '../../src/lib/crystal-palace/palace-navigation.js';
import {instrumentDefinition,stationIds} from '../../src/lib/crystal-palace/instrument-definitions.js';
import {previousRuns,retainRun} from '../../src/lib/crystal-palace/instrument-history.js';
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
  let feet,housing,at,note,waitArchive=null,archiveCalls=0;
  const room=createCultureRoom({scene,plan,nav,layout,stage,canvas,
    async archiveRun(...args){archiveCalls++;if(waitArchive)await waitArchive;return retainRun(...args);},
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
      room.save();
      const before=localStorage.getItem(pilotKey);
      // Prove the actual IndexedDB transaction, not the add request, decides
      // whether replacement is permitted. The browser profile is disposable.
      const add=IDBObjectStore.prototype.add;
      IDBObjectStore.prototype.add=function(...args){
        const request=Reflect.apply(add,this,args);
        request.addEventListener('success',()=>this.transaction.abort(),{once:true});
        return request;
      };
      try{
        room.command('reset');
        check(await room.command('reset')===false,'aborted archive allowed replacement');
        check(localStorage.getItem(pilotKey)===before&&state()?.signal.output,'archive failure lost the active specimen');
        check((await previousRuns('09-06')).length===0,'aborted archive unexpectedly committed');
        check(/current run retained/.test(note),'failure did not explain retained run');
      }finally{IDBObjectStore.prototype.add=add;}
      // The actual route bar exports the active normal-format JSON, including
      // pending/previous station provenance. Suppress only the file download.
      let exported;
      const createURL=URL.createObjectURL;
      const click=HTMLAnchorElement.prototype.click;
      HTMLAnchorElement.prototype.click=function(){if(!this.download.startsWith('palace-run-'))return Reflect.apply(click,this,[]);};
      URL.createObjectURL=b=>{exported=b;return createURL.call(URL,b);};
      try{q('[data-route=runExport]').click();
        check(exported instanceof Blob,'active run export unavailable');
        const recovery=JSON.parse(await exported.text());
        check(restore(recovery)?.signal.output&&recovery.visited.includes('09-06'),'export lacks active run or station provenance');
      }finally{URL.createObjectURL=createURL;HTMLAnchorElement.prototype.click=click;}
      // A held archive leaves controls, ticks, routes and active storage frozen.
      let finish;
      waitArchive=new Promise(resolve=>{finish=resolve;});
      room.command('reset');const pending=room.command('reset');
      const calls=archiveCalls,position=at;
      room.command('reset');room.command('next');room.start('lift');tick();
      check(at===position&&archiveCalls===calls,'double reset or navigation escaped the archive gate');
      check(room.holding&&room.save()===false&&localStorage.getItem(pilotKey)===before,'active save changed before archive commit');
      finish();waitArchive=null;
      check(await pending===true,'successful archive did not install new run');
      const snapshots=await previousRuns('09-06');
      check(snapshots.length===1&&restore(snapshots[0].snapshot)?.signal.output,'archive did not retain active generator');
      const earlier=await previousRuns('09-05');
      check(earlier.some(r=>r.key===snapshots[0].key),'lost prior scope stop after reload');
      room.save();check(!state().signal.output,'reset did not clear current generator');

      // A successful archive followed by a quota error must retain the current
      // active state. Retrying the same snapshot is idempotent.
      room.start('signal',1);tick();
      const second=open('09-06');
      second.querySelector('button[aria-label="Output 1"]').click();tick();room.save();
      check(state()?.signal.output,'second run not active');
      const active=localStorage.getItem(pilotKey),set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(key,value){
        if(this===localStorage&&key===pilotKey)throw new DOMException('Injected quota error','QuotaExceededError');
        return Reflect.apply(set,this,[key,value]);
      };
      try{
        room.command('reset');check(await room.command('reset')===false,'unsaved replacement incorrectly installed');
        check(localStorage.getItem(pilotKey)===active&&state()?.signal.output,'replacement save failure discarded active run');
      }finally{Storage.prototype.setItem=set;}
      const afterFailure=await previousRuns('09-06');
      check(afterFailure.length===2,'successful archive was not retained after save error');
      room.command('reset');check(await room.command('reset')===true,'retry failed');
      check((await previousRuns('09-06')).length===afterFailure.length,'identical retry created a duplicate archive');
      check(!state().signal.output,'retry did not install new run');
      // Escape and the actual route Exit control cannot be trapped behind
      // an archive. An abandoned deferred archive must not complete a reset
      // after the operator makes a fresh attempt or leaves the workbench.
      room.start('signal',1);tick();
      const third=open('09-06');third.querySelector('button[aria-label="Output 1"]').click();tick();room.save();
      check(state()?.signal.output,'third run not active');
      const retained=localStorage.getItem(pilotKey),escapePosition=at;
      let finishEscape,finishExit;
      waitArchive=new Promise(resolve=>{finishEscape=resolve;});
      room.command('reset');const escaping=room.command('reset');
      room.command('cancel');
      check(room.active&&!room.holding&&at===escapePosition&&localStorage.getItem(pilotKey)===retained,'Escape failed to cancel delayed archive safely');
      waitArchive=new Promise(resolve=>{finishExit=resolve;});
      room.command('reset');const exiting=room.command('reset');
      check(room.holding,'new retry blocked by abandoned archive');
      finishEscape();
      check(await escaping===false&&room.holding,'old archive completion changed new ticket');
      q('[data-route=exit]').click();
      check(!room.active&&localStorage.getItem(pilotKey)===retained,'Exit failed to retain active bytes');
      finishExit();waitArchive=null;
      check(await exiting===false&&!room.active&&localStorage.getItem(pilotKey)===retained,'exited workbench installed a late replacement');

      // Invoke the production pagehide handoff with persisted lifecycle
      // events, then resume in the same document. This is a deterministic
      // emulation of the BFCache lifecycle, not an assertion Chrome used BFCache.
      room.start('signal',1);tick();room.save();check(state()?.signal.output,'retained run not restored after Exit');
      const hideRaw=localStorage.getItem(pilotKey),hidePosition=at;
      let finishHide;
      waitArchive=new Promise(resolve=>{finishHide=resolve;});
      room.command('reset');const hiding=room.command('reset');
      const checkpoint=()=>{room.cancelReset();room.pauseProbe();if(room.active)room.save();};
      window.addEventListener('pagehide',checkpoint,{once:true});
      window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
      check(room.active&&!room.holding&&at===hidePosition&&localStorage.getItem(pilotKey)===hideRaw,'persisted pagehide failed to retain state');
      finishHide();waitArchive=null;
      check(await hiding===false&&at===hidePosition&&localStorage.getItem(pilotKey)===hideRaw,'hidden archive installed replacement on return');
      check(state()?.signal.output,'active generator lost after persisted hide/show');
      return {restored:true,archived:snapshots.length,archiveAbortRetained:true,downloadVerified:true,blockedRaces:true,quotaRetry:true,escapeExitRetained:true,persistedLifecycleRetained:true,retainedRaw:hideRaw};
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
