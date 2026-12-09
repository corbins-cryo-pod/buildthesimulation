// Chromium regression for leaving a timed procedure running, closing a panel,
// pausing a bench, and restoring both simulated states after a real page reload.
import {Box3,Group,Raycaster,Scene,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createWorkingDetail} from '../../src/lib/crystal-palace/working-detail.js';
import {createRoomInstruments} from '../../src/lib/crystal-palace/instrument-room.js';

function assert(ok,message){if(!ok)throw Error(message);}
export async function benchSessions(reload) {
  const scene=new Scene(),eye=new Vector3(),stations=new Map(),messages=[];
  const covered=new Set();
  // Production footprint half-extents and heights, with long aisles for LOD tests.
  for(const [id,x,w,d,h] of [
    ['15-06',0,.477,.59525,.94],['02-05',36,1.075,.99075,2.506],
    ['04-02',72,.815,.3915,1.592],['04-04',108,.77375,.54025,1.64]
  ]){
    const group=new Group();group.position.x=x;group.updateMatrixWorld();
    group.userData={equipmentId:id,equipmentLabel:id,equipmentLocalBounds:[-w,0,-d,w,h,d],equipmentBasis:new Group().matrix.toArray()};
    stations.set(id,group);
  }
  const targets={coverInstrument(id,show){if(show)covered.add(id);else covered.delete(id);},portFrame:id=>stations.get(id)};
  const detail=createWorkingDetail({scene,targets,loader:new GLTFLoader(),disposeModel(){}});
  const lab=createRoomInstruments({scene,targets,getDetail:()=>detail,container:document.body,
    announce:s=>messages.push(s),blocked:()=>false});
  const frame=id=>document.querySelector('iframe[data-instrument="'+id+'"]');
  const doc=id=>frame(id).contentDocument;
  const panel=id=>scene.getObjectByName(id+' · Operator panel');
  function advance(){
    const time=performance.now();detail.update(time,eye);lab.update(time,eye);scene.updateMatrixWorld();
  }
  async function until(test){
    const end=performance.now()+20000;
    do{advance();if(test())return;await new Promise(r=>setTimeout(r,20));}while(performance.now()<end);
    throw Error('Timed out: '+messages.join(' / '));
  }
  async function visit(id){
    eye.set(stations.get(id).position.x,1.65,1.1);advance();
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
      for(const y of [42,730,...Array.from({length:6},(_,i)=>116+i*76)]){
        const hit=at(y===42?700:420,y);
        if(hit&&caption.test(hit.label)){hit.press(hand);lab.release(hand);return;}
      }
      const more=at(700,670);if(more?.label!=='Next')break;more.press(hand);
    }
    throw Error('Missing panel button '+caption);
  }
  function meshes(group){
    const result=[];
    group.traverseVisible(node=>{if(node.isMesh)result.push(node);});
    return result;
  }
  // Select the visible cabinet through the same ray picker desktop and XR use.
  // The largest surface gives a reproducible point on the cabinet or its housing.
  function cabinet(handle){
    const extent=new Vector3(),box=new Box3();
    function area(mesh){
      box.setFromObject(mesh).getSize(extent);
      return extent.x*extent.y+extent.y*extent.z+extent.x*extent.z;
    }
    const parts=[];
    handle.group.traverse(node=>{if(node.isMesh&&Number.isInteger(node.userData.benchMeshIndex))parts.push(node);});
    return parts.sort((a,b)=>area(b)-area(a))[0];
  }
  function checkCabinet(id,handle,resting=false){
    // These two cabinets have attached displays and detached exercise fixtures.
    const expected={
      '04-02':['Recessed_blank_monitor_face','Detached_height_gauge_frame'],
      '04-04':['Bundled_captive_display_exterior_cable_0_0','Near_gauge_cross_foot']
    }[id];
    if(!expected)return;
    const names=new Set();
    // Resting opaque parts share draw batches. Their indexed source meshes
    // remain in the model and become individually visible on live binding.
    handle.group[resting?'traverse':'traverseVisible'](node=>names.add(node.name));
    assert(names.has(expected[0]),'Missing native display component on '+id);
    assert(!names.has(expected[1]),'Detached exercise fixture visible on '+id);
  }
  async function openRendered(id){
    const handle=detail.get(id),part=cabinet(handle),bounds=new Box3().setFromObject(part);
    checkCabinet(id,handle,true);
    assert(handle.group.scale.distanceTo(new Vector3(1,1,1))<1e-7,'Cabinet uses a different scale from its metre-authored source: '+id);
    const center=bounds.getCenter(new Vector3()),range=bounds.getSize(new Vector3()).length()+1;
    let selected;
    for(const axis of [[0,0,-1],[1,0,0],[0,-1,0]]){
      const dir=new Vector3(...axis);
      const hit=lab.pick(new Raycaster(center.clone().addScaledVector(dir,-range),dir,0,2*range));
      if(hit?.stationId===id){selected=hit;break;}
    }
    assert(selected,'Cannot point at resting cabinet '+id);
    selected.press(0);lab.release(0);await until(()=>panel(id));
    assert(detail.get(id)===handle&&covered.has(id),'Opening replaced the detail for '+id);
    assert(meshes(handle.group).includes(part),'Opening replaced the visible cabinet mesh for '+id);
    const liveBounds=new Box3().setFromObject(part);
    assert(liveBounds.min.distanceTo(bounds.min)<.001&&liveBounds.max.distanceTo(bounds.max)<.001,
      'Opening changed the cabinet dimensions or location for '+id);
    checkCabinet(id,handle);
    return handle;
  }
  function operateDoorHandle() {
    const host=frame('02-05').palaceBench;
    const group=detail.get('02-05').group;
    for(const mesh of meshes(group)){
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
      for(const id of ['04-02','04-04','15-06']){
        // Thirty-metre room: working detail should arrive at about half its width.
        eye.set(stations.get(id).position.x,1.65,14);
        await until(()=>covered.has(id)&&detail.get(id)?.anchor.visible);
        assert(!frame(id)&&!lab.active&&!panel(id),'Approach launched the simulator or controls for '+id);
        eye.z=1.1;advance();
        await openRendered(id);
        if(id!=='15-06'){
          const handle=detail.get(id),part=cabinet(handle),before=part.matrixWorld.clone();
          const name=id==='04-02'?'Detached_height_gauge_frame':'Near_gauge_cross_foot';
          click(/show training fixture/i,0);
          await until(()=>meshes(handle.group).some(node=>node.name===name));
          assert(part.matrixWorld.equals(before),'Training fixture moved or resized the cabinet for '+id);
          click(/hide training fixture/i,1);
          await until(()=>!meshes(handle.group).some(node=>node.name===name));
          lab.close();
        }
      }
      const model=detail.get('15-06').anchor,original=frame('15-06');
      click(/play archive/i,1);
      assert(doc('15-06').getElementById('read').textContent.includes('playing'),'Archive did not start');
      const message=doc('15-06').getElementById('message').textContent;
      await visit('02-05');click(/confirm dry access/i,0);operateDoorHandle();
      assert(doc('02-05').getElementById('door').textContent.startsWith('OPEN'),'Door did not open');
      await until(()=>!covered.has('15-06')&&!model.visible&&!panel('15-06'));
      await until(()=>doc('15-06').getElementById('message').textContent!==message);
      await visit('15-06');
      assert(frame('15-06')===original&&model===detail.get('15-06').anchor&&model.visible,'Returning replaced the running cabinet or its simulator');
      click(/pause archive/i,0); // Leave the archive on this exact frame.
      const stats=doc('15-06').getElementById('stats').textContent;
      click(/pause & save/i,0);
      assert(frame('15-06')===original&&model.visible&&!lab.isRunning('15-06')&&lab.isRunning('02-05'),'Pause lost the model or affected the other bench');
      await visit('15-06');
      assert(doc('15-06').getElementById('stats').textContent===stats,'Archive checkpoint lost the selected frame');
      sessionStorage.setItem('test.archive.stats',stats);
    }else{
      eye.set(stations.get('02-05').position.x,1.65,1.1);
      await until(()=>frame('02-05')?.contentDocument?.getElementById('door')?.textContent.startsWith('OPEN'));
      assert(!panel('02-05')&&!lab.isRunning('02-05'),'Restoring saved cabinet started it or opened its panel');
      await visit('02-05');
      assert(doc('02-05').getElementById('door').textContent.startsWith('OPEN'),'Reload lost the door or its access review');
      await visit('15-06');
      assert(doc('15-06').getElementById('read').textContent.includes('paused'),'Reload changed playback state');
      assert(doc('15-06').getElementById('stats').textContent===sessionStorage.getItem('test.archive.stats'),'Reload lost the archive frame');
    }
    return messages;
  }finally{lab.dispose();detail.dispose();}
}
