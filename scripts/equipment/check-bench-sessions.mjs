// Chromium regression for leaving a timed procedure running, closing a panel,
// pausing a bench, and restoring both simulated states after a real page reload.
import {Group,Raycaster,Scene,Vector3} from 'three';
import {createRoomInstruments} from '../../src/lib/crystal-palace/instrument-room.js';

function assert(ok,message){if(!ok)throw Error(message);}
export async function benchSessions(reload) {
  const scene=new Scene(),eye=new Vector3(),stations=new Map(),messages=[];
  for(const [id,x] of [['15-06',0],['02-05',12]]){
    const group=new Group();group.position.x=x;group.updateMatrixWorld();
    group.userData={equipmentLocalBounds:[-.4,0,-.4,.4,.8,.4],equipmentBasis:new Group().matrix.toArray()};
    stations.set(id,group);
  }
  const lab=createRoomInstruments({scene,container:document.body,announce:s=>messages.push(s),blocked:()=>false,
    targets:{coverInstrument(){},portFrame:id=>stations.get(id)}});
  const frame=id=>document.querySelector('iframe[data-instrument="'+id+'"]');
  const doc=id=>frame(id).contentDocument;
  const panel=id=>scene.getObjectByName(id+' · Operator panel');
  function advance(){lab.update(performance.now(),eye);}
  async function until(test){
    const end=performance.now()+20000;
    do{advance();if(test())return;await new Promise(r=>setTimeout(r,20));}while(performance.now()<end);
    throw Error('Timed out: '+messages.join(' / '));
  }
  async function visit(id){
    eye.set(stations.get(id).position.x,1.65,1.1);
    await lab.open({stationId:id,label:id});await until(()=>panel(id));
    assert(scene.children.filter(n=>n.name.endsWith(' · Operator panel')).length===1,'Duplicate operator panels');
  }
  function click(caption,hand){
    const p=panel(lab.active);
    function at(x,y){
      const point=new Vector3((x/840-.5)*.46,(.5-y/760)*.46*760/840,0);
      p.localToWorld(point);
      const direction=new Vector3(0,0,-1).applyQuaternion(p.quaternion);
      return lab.pick(new Raycaster(point.clone().addScaledVector(direction,-.008),direction,0,.02),hand);
    }
    for(let page=0;page<15;page++){
      for(const y of [42,...Array.from({length:6},(_,i)=>116+i*76)]){
        const hit=at(y===42?700:420,y);
        if(hit&&caption.test(hit.label)){hit.press(hand);lab.release(hand);return;}
      }
      const more=at(700,670);if(more?.label!=='Next')break;more.press(hand);
    }
    throw Error('Missing panel button '+caption);
  }
  function operateDoorHandle() {
    const host=frame('02-05').palaceBench;
    const group=scene.getObjectByName('02-05 · Working instrument').children[0];
    for(const mesh of group.children){
      if(!mesh.isMesh||!mesh.visible)continue;
      mesh.geometry.computeBoundingBox();
      const center=mesh.geometry.boundingBox.getCenter(new Vector3()).applyMatrix4(mesh.matrixWorld);
      for(const axis of [[1,0,0],[-1,0,0],[0,1,0],[0,0,1],[0,0,-1]]){
        const direction=new Vector3(...axis),origin=center.clone().addScaledVector(direction,-.12);
        const ray=new Raycaster(origin,direction,0,.24),source=ray.ray.clone().applyMatrix4(group.matrixWorld.clone().invert());
        if(!/handle.*door/i.test(host.input(source,1,true)?.label))continue;
        const hit=lab.pick(ray,1);
        if(/handle.*door/i.test(hit?.label)){hit.press(1);lab.release(1);return;}
      }
    }
    throw Error('Physical door handle was not operable');
  }
  try{
    if(!reload){
      await visit('15-06');click(/play archive/i,1);
      assert(doc('15-06').getElementById('read').textContent.includes('playing'),'Archive did not start');
      const original=frame('15-06'), message=doc('15-06').getElementById('message').textContent;
      await visit('02-05');click(/confirm dry access/i,0);operateDoorHandle();
      assert(doc('02-05').getElementById('door').textContent.startsWith('OPEN'),'Door did not open');
      await until(()=>doc('15-06').getElementById('message').textContent!==message);
      await visit('15-06');
      assert(frame('15-06')===original,'Leaving the bench replaced its running simulator');
      click(/pause archive/i,0); // Leave the archive on this exact frame.
      const stats=doc('15-06').getElementById('stats').textContent;
      click(/pause & save/i,0);
      assert(!frame('15-06')&&frame('02-05'),'Pausing the archive affected the other bench');
      await visit('15-06');
      assert(doc('15-06').getElementById('stats').textContent===stats,'Archive checkpoint lost the selected frame');
      sessionStorage.setItem('test.archive.stats',stats);
    }else{
      await visit('02-05');
      assert(doc('02-05').getElementById('door').textContent.startsWith('OPEN'),'Reload lost the door or its access review');
      await visit('15-06');
      assert(doc('15-06').getElementById('read').textContent.includes('paused'),'Reload changed playback state');
      assert(doc('15-06').getElementById('stats').textContent===sessionStorage.getItem('test.archive.stats'),'Reload lost the archive frame');
    }
    return messages;
  }finally{lab.dispose();}
}
