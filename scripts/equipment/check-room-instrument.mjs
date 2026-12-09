// Browser fixture for test-room-instrument-controls.py. Uses the production
// adapter and the exhibit's original geometry, ray selection and command code.
import {HemisphereLight,PerspectiveCamera,Raycaster,Scene,Vector3,WebGLRenderer} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {loadInstrumentDocument} from '../../src/lib/crystal-palace/instrument-package.js';
import {createInstrumentHost,createInstrumentMirror} from '../../src/lib/crystal-palace/instrument-host.js';
import {createInstrumentPanel} from '../../src/lib/crystal-palace/instrument-panel.js';
import records from '../../src/lib/crystal-palace/instrument-packages.json' with {type:'json'};

export {benchSessions} from './check-bench-sessions.mjs';
export const ids=Object.keys(records);
const scene=new Scene(),camera=new PerspectiveCamera(48,1,.001,500);
const renderer=new WebGLRenderer({antialias:false});
renderer.setSize(160,160);
scene.add(new HemisphereLight(0xffffff,0xaeb5b8,2));
const directions=[[0,0,1],[0,1,0],[1,0,0],[0,0,-1],[-1,0,0]];

// The point is on the visible trim where its supporting face used to coincide.
// Use source keys because the live and exported meshes can have different names.
const surfaceChecks={
  '03-09':['Assembly:Nominal_lower_alumina_chassis',8,2,[.068,.074,.1397],[0,0,1]],
  '04-01':['Assembly:Structural_nominal_762x940_cabinet',11,2,[.255,.975,.285],[0,1,0]],
  '04-10':['Assembly:LPKF_R4_candidate_photo_anchored_dormant_exterior',61,3,[.455,.790,.036],[1,0,0]],
  '12-03':['12-03__placement:12-03_%C2%B7_11_placement',42,28,[-.65,1.0,-1.035],[0,0,1]],
  '14-02':['14-02__placement:base_coupling',44,43,[.15,.979997,-1.15],[0,1,0]]
};
async function checkFacingSurfaces(id,live){
  if(!surfaceChecks[id])return;
  const [prefix,trim,backing,point,normal]=surfaceChecks[id];
  const response=await fetch('/simulations/crystal-palace/working-models/'+id+'.glb.gz');
  const bytes=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const resting=(await new GLTFLoader().parseAsync(bytes,'')).scene;
  for(const group of [resting,live]){
    group.updateMatrixWorld(true);
    const part=index=>group.children.find(n=>n.userData.benchMeshKey===prefix+':'+index);
    const outer=part(trim),inner=part(backing);
    if(!outer||!inner)throw Error(id+' surface check lost its model parts');
    const tangent=normal[0]?[0,0,1]:[1,0,0];
    for(const angle of [-70,-35,0,35,70]){
      const view=new Vector3(...normal).addScaledVector(new Vector3(...tangent),Math.tan(angle*Math.PI/180)).normalize();
      const origin=new Vector3(...point).addScaledVector(view,1);
      const ray=new Raycaster(origin,view.negate(),0,2);
      const a=ray.intersectObject(outer,false)[0],b=ray.intersectObject(inner,false)[0];
      if(!a||!b||b.distance-a.distance<.0002)throw Error(id+' surface depth at '+angle+' degrees: '+a?.distance+' versus '+b?.distance);
    }
  }
}

function sampleControls(host) {
  const targets=new Map(),origin=new Vector3(),direction=new Vector3(),center=new Vector3(),size=new Vector3();
  host.scene.traverse(mesh=>{
    // Several instruments deliberately use separate invisible picking volumes.
    if(!mesh.isMesh||!host.isEquipment(mesh))return;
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

// Regression examples from the pinned source scenes. The operator tablet can
// sit in the same group as the equipment LCD or consist of individual tiles.
function checkStudioGeometry(id,host,mirror) {
  const expected={
    '02-03':{menu:540}, '05-03':{menu:1024,lcd:512,slab:5},
    '07-14':{menu:640,slab:4.1}, '12-02':{menu:1024,slab:1.3},
    '14-01':{menu:1200,lcd:500,slab:1.32}
  }[id];
  if(!expected)return;
  const visible=new Set(mirror.group.children.filter(n=>n.visible).map(n=>n.geometry));
  const seen=new Set();
  host.scene.traverseVisible(node=>{
    const canvas=node.material?.map?.isCanvasTexture && node.material.map.image;
    let role;
    if(canvas?.width===expected.menu)role='menu';
    if(expected.lcd && canvas?.width===expected.lcd)role='lcd';
    if(node.geometry?.type==='BoxGeometry' && node.geometry.parameters.width===expected.slab)role='slab';
    if(!role)return;
    seen.add(role);
    if(visible.has(node.geometry)!==(role==='lcd'))throw Error('Incorrect room visibility for '+role);
  });
  for(const role of Object.keys(expected))if(!seen.has(role))throw Error('Missing source fixture: '+role);
}

// Use rays against the same panel mesh and button handlers as the Palace.
// Both pointer indices must reach a real exhibit control through this panel.
async function operatePanel(panel,hand,host,commandCount) {
  const ray=new Raycaster(new Vector3(),new Vector3(0,0,-1));
  function pick(x,y) {
    const point=new Vector3((x/840-.5)*.46,(.5-y/760)*.46*760/840,1);
    ray.ray.origin.copy(point);
    return panel.pick(ray);
  }
  function tryControls() {
    do {
      for(let row=0;row<6;row++) {
        const hit=pick(420,116+row*76);
        if(!hit)continue;
        const before=commandCount();
        hit.press(hand)?.(false);
        if(commandCount()>before)return hit.label;
      }
      const next=pick(695,670);
      if(next?.label!=='Next')break;
      next.press(hand);
    }while(true);
  }
  const first=tryControls();
  if(first)return first;
  // Moving mechanisms can disable their controls until travel finishes.
  for(let i=0;i<40;i++){await new Promise(resolve=>setTimeout(resolve,40));host.tick();}
  panel.render();
  let previous;
  while((previous=pick(135,670))?.label==='Previous')previous.press(hand);
  const afterTravel=tryControls();
  if(afterTravel)return afterTravel;
  throw Error('No shared panel control dispatched on pointer '+hand);
}

export async function check(id) {
  const frame=document.createElement('iframe');
  frame.style.cssText='position:absolute;left:-2000px;width:960px;height:720px';
  const host=createInstrumentHost(frame,id),mirror=createInstrumentMirror(host);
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
    await checkFacingSurfaces(id,mirror.group);
    checkStudioGeometry(id,host,mirror);
    if(host.hasFixture){
      host.setFixtureVisible(true);mirror.sync();
      if(!mirror.modelBounds().equals(bounds))throw Error('Showing the training fixture changed machine fitting bounds');
    }
    const targets=sampleControls(host);
    if(['08-05','08-06','08-07','08-08','08-09','08-10','08-12'].includes(id)&&!targets.size){
      throw Error('No physical mechanism reached its linked exhibit control');
    }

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
      if(!targets.size)break;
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
    const panels=[];
    for(const hand of [0,1]){
      const panel=createInstrumentPanel(id,host.doc,()=>{});
      try{
        scene.add(panel.mesh);panel.mesh.updateMatrixWorld();
        panels.push(await operatePanel(panel,hand,host,()=>dispatched));
      }finally{panel.dispose();}
    }
    return {triangles,labels:targets.size,actions:attempts[0]+attempts[1],panels};
  }finally{mirror.dispose();frame.remove();source.dispose();}
}
