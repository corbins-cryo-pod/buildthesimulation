// Only rigid parts with surveyed datums can replace a support. The physical
// sockets, moving arms, controls and displays remain attached to their own
// authored joints. No part of the live mechanism is fitted by scaling it.
import {Box3,BoxGeometry,Group,Mesh,MeshStandardMaterial,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {instrumentDefinition} from './instrument-definitions.js';

function infill(frame){
  const finish=new MeshStandardMaterial({name:'Enamel · mounting bracket',color:0xc2cbce,metalness:.24,roughness:.37});
  return (x,y,z,w,h,d)=>{
    const plate=new Mesh(new BoxGeometry(w,h,d),finish);
    plate.position.set(x,y,z);
    plate.name='Workflow mounting bracket';
    frame.add(plate);
  };
}

// A support may be made up of closed surfaces and their hardware. Require
// identifiable landmarks from this specific working model before swapping.
export function extractChassis(id,source,variant='device'){
  const profile=instrumentDefinition(id)?.chassis;
  if(!profile)return null;
  const [x,y,z,a,,c]=source.userData.equipmentBounds;
  const group=new Group(),box=new Box3(),centre=new Vector3((x+a)/2,y,(z+c)/2);
  const names=new Set();
  group.name='Installed chassis · '+id;
  source.updateMatrixWorld(true);
  source.traverseVisible(part=>{
    if(!part.isMesh||!profile.select.test(part.name))return;
    if(!part.geometry.boundingBox)part.geometry.computeBoundingBox();
    box.copy(part.geometry.boundingBox).applyMatrix4(part.matrixWorld);
    if(box.max.y>y+profile.limit+.0001||box.min.y<y-.002)return;
    const copy=part.clone(false);
    copy.matrixAutoUpdate=false;
    copy.matrix.copy(part.matrixWorld);
    copy.matrix.setPosition(new Vector3().setFromMatrixPosition(copy.matrix).sub(centre));
    names.add(part.name);
    group.add(copy);
  });
  if(!profile.required.every(name=>names.has(name)))return null;
  group.userData.parts=names.size;
  const panel=infill(group);
  switch(id){
    case '02-01':
      panel(0,.918,0,1.164,.036,1.005);break;
    case '02-03':
      // Keep the chiller and electronics rack separate from the writer legs.
      panel(-.105,.447,-.022,1.295,.774,1.233);
      panel(-1.115,.020,-.275,.444,.040,.50);
      panel(-1.115,.80,-.275,.44,.20,.50);
      panel(0,.918,0,2.7,.036,1.35);break;
    case '02-10':
      panel(0,.893,0,1.194,.014,.791);break;
    case '03-01':
      // The left rack extends above the deck on the free instrument.
      // Support the separate workflow console below its own load plane.
      panel(-.516,.448,-.065,.486,.896,.602);
      panel(0,.898,0,1.517,.004,.762);break;
    case '03-03': {
      const top=variant==='film'?.698:.9;
      panel(0,(top+.07)/2,-.026,1.19,top-.07,.832);
      if(variant!=='film')panel(0,.897,0,1.194,.006,1.054);
      break;
    }
    case '04-01':
      panel(0,.46,-.008,.762,.88,.934);break;
  }
  return group;
}

// A failed or cancelled transfer leaves the existing support in place. All
// retained parts are owned and disposed by the requesting scene.
export async function installChassis(root,id,cancelled,signal){
  const mount=root.getObjectByName('Support · '+id);
  if(!mount||mount.userData.installed)return false;
  const response=await fetch(instrumentDefinition(id).model,{signal});
  if(!response.ok)throw Error('No chassis for '+id);
  let data=await response.arrayBuffer();
  const header=new Uint8Array(data,0,2);
  if(header[0]===31&&header[1]===139)
    data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  if(cancelled())return false;
  const {scene}=await new GLTFLoader().parseAsync(data,'');
  const chassis=extractChassis(id,scene,mount.userData.variant);
  if(!chassis||cancelled()||mount.userData.installed)return false;
  const fallback=mount.children[0];
  // The fallback owns geometry, but shares materials with the upper frame.
  fallback.removeFromParent();
  fallback.traverse(o=>o.geometry?.dispose());
  mount.add(chassis);
  mount.userData.installed=true;
  return true;
}

export function support(api,id,parent,height,depth,variant='device'){
  if(!instrumentDefinition(id)?.chassis)return parent;
  const mount=new Group(),fallback=new Group();
  mount.name='Support · '+id;
  mount.position.set(0,-height,-depth);
  mount.userData.variant=variant;
  fallback.position.set(0,height,depth);
  parent.add(mount);mount.add(fallback);
  if(typeof window!=='undefined'&&!api.inspection)
    installChassis(mount,id,()=>!!api.cancelled?.()).catch(e=>console.warn('Using workflow support',id,e));
  return fallback;
}
