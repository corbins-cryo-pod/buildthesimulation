// Browser fixture for test-room-instrument-controls.py. Uses the production
// adapter and the exhibit's original geometry, ray selection and command code.
import {HemisphereLight,PerspectiveCamera,Scene,Vector3,WebGLRenderer} from 'three';
import {loadInstrumentDocument} from '../../src/lib/crystal-palace/instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from '../../src/lib/crystal-palace/instrument-host.js';
import records from '../../src/lib/crystal-palace/instrument-packages.json' with {type:'json'};

export const ids=Object.keys(records);
const scene=new Scene(),camera=new PerspectiveCamera(48,1,.001,500);
const renderer=new WebGLRenderer({antialias:false});
renderer.setSize(160,160);
scene.add(new HemisphereLight(0xffffff,0xaeb5b8,2));
const directions=[[0,0,1],[0,1,0],[1,0,0],[0,0,-1],[-1,0,0]];

function sampleControls(host) {
  const targets=new Map(),origin=new Vector3(),direction=new Vector3(),center=new Vector3(),size=new Vector3();
  host.scene.traverse(mesh=>{
    // Several instruments deliberately use separate invisible picking volumes.
    if(!mesh.isMesh)return;
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
    const box=mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    box.getCenter(center);
    const distance=Math.max(.002,box.getSize(size).length()*.52);
    for(const axis of directions){
      direction.fromArray(axis);
      origin.copy(center).addScaledVector(direction,distance);
      direction.negate();
      const hit=host.input({origin,direction},0,true);
      if(hit?.label&&!targets.has(hit.label))targets.set(hit.label,{origin:origin.clone(),direction:direction.clone()});
    }
  });
  return targets;
}

export async function check(id) {
  const frame=document.createElement('iframe');
  frame.style.cssText='position:absolute;left:-2000px;width:960px;height:720px';
  const host=createInstrumentHost(frame),mirror=createInstrumentMirror(host);
  const source=await loadInstrumentDocument(id,records[id]);
  frame.palaceBench=host;frame.srcdoc=source.html;document.body.append(frame);
  try{
    const deadline=performance.now()+20000;
    while(!host.scene||!host.models.some(root=>root.parent)){
      if(host.error||performance.now()>deadline)throw Error(host.error||'Model timed out');
      await new Promise(resolve=>setTimeout(resolve,30));host.tick();
    }
    // Allow independent companion GLBs and operator screens to attach.
    await new Promise(resolve=>setTimeout(resolve,100));host.tick();mirror.sync();
    const bounds=mirror.modelBounds(),center=bounds.getCenter(new Vector3()),span=bounds.getSize(new Vector3()).length();
    camera.position.copy(center).add(new Vector3(.35*span,.35*span,span));camera.lookAt(center);
    scene.add(mirror.group);renderer.render(scene,camera);
    const triangles=renderer.info.render.triangles;
    if(!triangles)throw Error('No instrument geometry rendered');
    const targets=sampleControls(host);
    if(!targets.size)throw Error('No labeled direct control');
    let dispatched=0;
    const dispatch=host.command;
    host.command=(args,name)=>{dispatch(args,name);dispatched++;}; // A hover returns by throwing before this increment.
    const attempts=[0,0];
    function operate(ray,index){
      if(!host.input(ray,index,true))return;
      const before=dispatched;
      host.input(ray,index,false);host.release(index);host.tick();
      if(dispatched===before)throw Error('Displayed target did not reach its native command');
      attempts[index]++;
    }
    let index=0;
    for(const ray of targets.values())operate(ray,index++%2);
    for(const hand of [0,1]){
      // An action can replace a panel or move its hit volumes. Reacquire its
      // current targets after the next animation frame before testing that hand.
      const deadline=performance.now()+3500;
      while(!attempts[hand]&&performance.now()<deadline){
        for(let i=0;i<6;i++){await new Promise(resolve=>setTimeout(resolve,35));host.tick();}
        for(const ray of sampleControls(host).values()){
          operate(ray,hand);if(attempts[hand])break;
        }
      }
      if(!attempts[hand])throw Error('Controller '+hand+' had no operable target');
    }
    return {triangles,labels:targets.size,actions:attempts[0]+attempts[1]};
  }finally{mirror.dispose();frame.remove();source.dispose();}
}
