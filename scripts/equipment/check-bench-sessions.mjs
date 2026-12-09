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
    ['04-02',72,.815,.3915,1.592],['04-04',108,.77375,.54025,1.64],['09-02',144,.7,.6,.85],['06-12',180,.4,.4,.6]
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
  function exteriorRay(id,name) {
    const group=detail.get(id).group,part=group.getObjectByName(name);
    assert(part,'Missing '+name+' on '+id);
    const center=new Box3().setFromObject(part).getCenter(new Vector3());
    for(const axis of [[0,0,-1],[1,0,0],[-1,0,0],[0,-1,0],[0,0,1]]){
      const direction=new Vector3(...axis),origin=center.clone().addScaledVector(direction,-1.4);
      const ray=new Raycaster(origin,direction,0,2),partHit=ray.intersectObject(part,false)[0];
      const visible=detail.pick(ray);
      if(visible?.stationId===id&&partHit&&Math.abs(visible.distance-partHit.distance)<.001)return ray;
    }
    throw Error('No exterior sightline to '+id+' '+name);
  }
  async function walkUpFixture(){
    const id='06-12';eye.set(stations.get(id).position.x,1.65,1.1);
    await until(()=>covered.has(id));
    const ray=exteriorRay(id,'Complete_560_long_documentary_dark_bed');
    const cabinet=lab.pick(ray,1);
    assert(cabinet?.fixtureAction&&!panel(id),'Missing optional fixture action on cabinet');
    cabinet.fixtureAction(1);lab.release(1);
    const handle=detail.get(id),paddle='Abstract_dry_press_carrier_knuckle';
    await until(()=>meshes(handle.group).some(node=>node.name===paddle));
    const press=lab.pick(exteriorRay(id,paddle),0);
    assert(press?.motion==='pull'&&!lab.active,'Fixture paddle is not directly operable');
    press.press(0);lab.release(0);
    await until(()=>/Touch/i.test(doc(id).querySelector('button[data-action="select"][aria-pressed="true"]')?.textContent));
    lab.pick(ray,1).fixtureAction(1);advance();
    assert(!meshes(handle.group).some(node=>node.name===paddle),'Fixture did not hide');
  }
  async function walkUpAnalyzer(){
    const id='09-02';
    eye.set(stations.get(id).position.x,1.65,1.1);
    await until(()=>covered.has(id));
    const ray=exteriorRay(id,'front_standby');
    lab.pick(ray,0).prepare();
    await until(()=>lab.pick(ray,0)?.physical&&!lab.pick(ray,0)?.prepare);
    const hit=lab.pick(ray,0);
    assert(!lab.isRunning(id)&&!panel(id),'Hover started or opened the analyzer');
    hit.press(0);lab.release(0);
    assert(/select the installed module/i.test(doc(id).getElementById('status').textContent),'Physical standby button did not power the analyzer: '+hit.label);
    const dial=lab.pick(exteriorRay(id,'rotary_encoder'),1);
    assert(dial?.motion==='turn','Rotary encoder missing twist affordance: '+dial?.label);
    dial.press(1,true);lab.release(1);
    assert(/capture a sweep/i.test(doc(id).getElementById('status').textContent),'Physical encoder did not reach measurement state');
    hit.press(0);lab.release(0);
    const status=()=>doc(id).getElementById('status').textContent;
    function usePart(name,expected) {
      advance();
      const control=lab.pick(exteriorRay(id,name),0);
      assert(control?.physical,'No physical target on '+name+' ('+control?.label+')');
      control.press(0);lab.release(0);
      assert(expected.test(status()),name+': '+status());
    }
    for(const name of ['force_contact','sense_contact','common','Interlock'])usePart(name,/seated/i);
    usePart('front_standby',/select the installed module/i);
    usePart('Probe_trim_grip_hi',/HI seated/i);
    usePart('Probe_trim_grip_lo',/LO seated/i);
    usePart('Shield_pull_handle',/shield closed/i);
    advance();
    // The analyzer's on-device display owns the Single softkey and its UV hit map.
    const lcd=detail.get(id).group.getObjectByName('display_panel');
    const bounds=new Box3().setFromObject(lcd),center=bounds.getCenter(new Vector3());
    const size=bounds.getSize(new Vector3());
    let single;
    for(let x=.6;x<1&&!single;x+=.025)for(let y=.15;y<.85&&!single;y+=.025){
      const origin=center.clone().add(new Vector3((x-.5)*size.x,(y-.5)*size.y,1));
      const button=lab.pick(new Raycaster(origin,new Vector3(0,0,-1),0,2),0);
      if(button?.physical&&/single|\brun\b/i.test(button.label))single=button;
    }
    assert(single,'Single softkey missing from the analyzer screen');
    single.press(0);lab.release(0);
    await until(()=>/single sweep finished/i.test(status()));
    assert(!doc(id).getElementById('csv').disabled,'Completed trace unavailable');
    const turn=lab.pick(exteriorRay(id,'rotary_encoder'),1);
    turn.press(1);lab.release(1);const forward=status();
    turn.press(1,true);lab.release(1);
    assert(/marker at commanded bias/i.test(status())&&status()!==forward,'Reverse dial did not move the sweep marker back');
    sessionStorage.setItem('test.analyzer.marker',status());
    assert(!lab.active&&!panel(id),'Direct buttons or knobs opened the panel');
  }
  async function walkUpDoor() {
    const id='02-05';
    eye.set(stations.get(id).position.x,1.65,1.1);
    await until(()=>covered.has(id));
    const ray=exteriorRay(id,'handle');
    const first=lab.pick(ray,1);
    assert(first?.physical&&!frame(id),'Expected a cold handle before the first click');
    first.press(1);lab.release(1);
    await until(()=>docIfReady()?.body.dataset.blocked==='true');
    function docIfReady(){return frame(id)?.contentDocument;}
    assert(!panel(id)&&!lab.active,'First handle click opened the menu');
    const confirm=lab.pick(ray,1);
    assert(/confirm dry access/i.test(confirm?.label),'Door did not offer its required access check at the handle: '+confirm?.label);
    confirm.press(1);lab.release(1);
    const handle=lab.pick(ray,0);
    assert(handle?.motion==='pull','Missing pull affordance on door');
    handle.press(0);lab.release(0);
    assert(!panel(id)&&doc(id).getElementById('door').textContent.startsWith('OPEN'),'Direct door operation failed');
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
      await walkUpFixture();await walkUpAnalyzer();await walkUpDoor();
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
      eye.set(stations.get('09-02').position.x,1.65,1.1);
      await until(()=>frame('09-02')?.contentDocument?.getElementById('status')?.textContent===sessionStorage.getItem('test.analyzer.marker'));
      assert(!panel('09-02')&&!doc('09-02').getElementById('csv').disabled,'Reload lost the analyzer trace');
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
