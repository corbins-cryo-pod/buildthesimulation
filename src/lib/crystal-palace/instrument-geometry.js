import {fitInstrumentSurface} from './instrument-surfaces.js';
import fixtures from './instrument-fixtures.json' with {type:'json'};

// Most exhibits attach their live readouts and mechanisms to the loaded GLB.
// These pinned exhibits mount a second canvas directly in the studio scene.
// Identify the instrument screen by its authored backing resolution. The XR
// tablet is a different canvas, sometimes attached to the very same parent.
const mountedDisplays = {
  '02-04':[1024,696], '02-08':[720,400], '02-09':[800,470], '03-01':[900,440],
  '05-02':[512,292], '05-03':[512,296], '09-02':[1210,910], '09-03':[1024,592],
  '09-04':[1024,576], '09-06':[992,511], '09-07':[992,511], '09-08':[1060,655],
  '09-09':[948,535], '09-11':[640,480], '14-01':[500,420], '14-02':[500,420],
  '14-04':[800,440], '14-05':[760,364], '14-06':[620,290], '14-09':[640,480],
  '14-10':[640,480], '14-11':[850,312]
};

// These two studio props were exported inside the GLB itself. Match their
// original node names so optical tables, machine plinths and fixtures survive.
const bakedStudioProps = {
  '07-10':'ORIGINAL_GENERIC_NO_BD_BENCH',
  '15-10':'nonfunctional_display_mat'
};

export function createEquipmentGeometry(id) {
  const roots = new Set();
  const mounted = mountedDisplays[id];
  const studioProp = bakedStudioProps[id];

  const profile=fixtures[id],fixtureRoots=new WeakSet(),keys=new WeakMap(),fitExcluded=new WeakSet();
  const groupNames=new Set(profile?.groups);
  let fixtureVisible=false,hasFixture=false;

  function register(root) {
    roots.add(root);
    // Capture ownership before the exhibit can rename or reparent loaded parts.
    // The glTF loader preserves the raw, unsanitized node name in userData.
    const first=root.children[0];
    const prefix=[first?.name,first?.children[0]?.name].map(name=>encodeURIComponent(name||'')).join(':');
    let next=0;
    root.traverse(node=>{
      const key=prefix+':'+next++;
      keys.set(node,key);
      fitInstrumentSurface(id,key,node);
      const name=node.userData.name||node.name;
      if(profile?.modelMarker===name){fixtureRoots.add(root);hasFixture=true;}
      if(groupNames.has(name)){fixtureRoots.add(node);hasFixture=true;}
      if(id==='08-07'&&name==='DUMMY_TRANSFER_POSITION')fitExcluded.add(node);
      if(id==='03-08'&&name==='Rev48_brochure_optional_chiller_envelope')fitExcluded.add(root);
    });
    // Preserve membership if a running simulation reattaches a moving part.
    root.traverse(node=>{
      if(fixtureRoots.has(node.parent))fixtureRoots.add(node);
      if(fitExcluded.has(node.parent))fitExcluded.add(node);
    });
  }

  function meshKey(node) {
    if(keys.has(node))return keys.get(node);
    // Generated screens and readouts have no GLB node index. Use the authored
    // hierarchy, ignoring the insertion order of asynchronously attached GLBs.
    const path=[];
    for(let part=node;part;part=part.parent){
      if(keys.has(part)){path.push(keys.get(part));break;}
      let index=0;
      for(const sibling of part.parent?.children||[]){
        if(sibling===part)break;
        if(!keys.has(sibling)&&sibling.type===part.type&&sibling.name===part.name)index++;
      }
      path.push(encodeURIComponent(part.name||part.type)+':'+index);
    }
    return 'generated/'+path.reverse().join('/');
  }

  function includes(node,forFit=false) {
    // This exhibit adds the external gauge's live LCD beside its original
    // backplate, under the shared machine/fixture parent.
    if(id==='03-05'&&node.userData.screen&&node.geometry?.parameters.width===.205
      &&node.geometry.parameters.height===.155)return !forFit&&fixtureVisible;
    for (let ancestor = node; ancestor; ancestor = ancestor.parent) {
      if (studioProp && ancestor.name === studioProp) return false;
      if (forFit&&fitExcluded.has(ancestor))return false;
      if (fixtureRoots.has(ancestor))return !forFit&&fixtureVisible;
      if (roots.has(ancestor)) return true;
    }
    if(forFit)return false;
    // Standalone rooms also create floors, tables, freestanding tablets and
    // transparent action tiles. Only admit the known off-model components.
    const map = node.material?.map;
    if (mounted && map?.isCanvasTexture) {
      return map.image.width === mounted[0] && map.image.height === mounted[1];
    }
    const geometry = node.geometry;
    switch (id) {
      case '01-03': // Stage switch picking volumes
      case '02-08': // Wafer, end effector and gripper
      case '03-04': // Translating carrier
        return !!node.parent?.isGroup && ['BoxGeometry','CylinderGeometry'].includes(geometry?.type);
      case '03-08': // Two gauge endpoints and their measurement line
        return fixtureVisible && (geometry?.type === 'SphereGeometry' || (node.isLine && node.parent?.children.some(child => child.geometry?.type === 'SphereGeometry')));
      case '09-12': return geometry?.type === 'CylinderGeometry'; // Cable segments
      case '10-05': return geometry?.type === 'CircleGeometry'; // Optical spot
      case '11-06': // Collision volume and outline
        return (geometry?.type === 'BoxGeometry' && geometry.parameters.width === 1) || geometry?.type === 'EdgesGeometry';
      case '14-10': return node.isMesh && geometry?.type === 'BufferGeometry'; // Measured profile
      case '14-11': return geometry?.type === 'BoxGeometry' && Math.abs(geometry.parameters.width - .142) < .0001; // Sample indicators
      default: return false;
    }
  }
  return {register,includes,meshKey,setFixtureVisible(value){fixtureVisible=!!value;},get hasFixture(){return hasFixture;}};
}
