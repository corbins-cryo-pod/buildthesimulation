import * as T from 'three';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const seq=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const part=(id,indices,label,view,note)=>Object.freeze({id:String(id),indices:Object.freeze(indices),label,view,note});
export const directParts=Object.freeze([
 part(0,[0,1,3,68],'Cabinet, fascia and maker badge','whole','Primary cover photographs support the rounded enclosure and badge position; original dimensions remain nominal.'),
 part(2,[2,58,59,60,61,62,63,64],'Right recessed side panel','side','Cover photograph supports external panel, slots and lower recess; no electrical connection or internal layout is inferred.'),
 part(4,seq(4,7),'Support feet','feet','Original authored passive rubber foot geometry; exact attachment unknown.'),
 part(8,[8,9,10,11,...seq(12,20)],'Top test-port silhouette','port','Primary drawing supports a raised circular top interface and rectangular surround. Original solid surfaces and fastener counts are not a real connection diagram.'),
 part(21,seq(21,43),'Ribbed left-hand housing','coil','Two primary cover views show the ribbed left external silhouette; function and dimensions not inferred.'),
 part(44,[44,45],'Offset remote housing and mount','control','The OEM photograph shows the slender offset remote assembly. It remains fixed, inactive and documentary.'),
 part(46,[46],'Remote upper cap and paired key-face detail','remote-top','The manufacturer cover shows two small top-face key silhouettes. Optional additive nominal shapes are passive, with no command mapping.'),
 part(47,[47,48,49],'Remote meter face and passive scale detail','control','The OEM photograph shows a vertical bar and adjacent markings. Added unlabeled index ticks are qualitative nominal detail, not calibrated scale.'),
 part(50,[50,51,52,53,54],'Remote front key silhouettes','control','Legacy button names do not establish actual HLT functions; no equipment command is connected.'),
 part(55,[55,56,57],'Three original lamp silhouettes','control','Original colored witness shapes do not indicate machine state.'),
 part(65,[65,66,67],'Rear closed outlines','rear','Original illustrative rear shapes; actual sockets and internal plumbing not established.'),
 part(69,[69,70,71,72],'Removable inert teaching capsule','port','Site-authored solid fictional capsule, not a calibrated leak, gas vessel, port fitting or actual loading procedure.'),
 part(73,[73],'Parked side cord silhouette','cord','Static original cue, never a connection.')
]);
export const installedParts=Object.freeze([
 part(0,[0,46,47],'Historical badges and model identity','whole','Passive archive labels.'),
 part(1,[1,2,48,49],'Historical blind dry pads','port','Site-authored solid shapes; no bore or connection.'),
 part(3,seq(3,20),'Historical rear cooling-slat detail','rear','Eighteen authored blind slats, no inferred air path.'),
 part(21,seq(21,24),'Historical feet','whole','Original modeled support foot geometry.'),
 part(25,[25,43,57,58],'Historical molded enclosure and fascia','whole','Original closed molded case, no verified internal configuration.'),
 part(26,[26,28,35,...seq(70,78),102,103,104,105,106],'Historical upper display and cover','top','Archived cover, hinge silhouettes, inactive display and keys. No current readings or moving cover.'),
 part(27,[27,50,51,101],'Historical left cord recess and coil','coil','Original parked coil and recess shape; no wiring.'),
 part(29,seq(29,34),'Historical remote key silhouettes','control','Six archived passive key faces, never machine commands.'),
 part(36,[36,45,107,108,109,110,111],'Historical dry capped interface and retainer','port','Archive dry solid cap and fictional retainer; no connection, calibration or actual latch procedure.'),
 part(37,seq(37,42),'Historical visible top fasteners','port','Archived nominal fastener detail.'),
 part(44,[44,52,53,54,55,56,59,60,95,96],'Historical side service panel outlines','side','Original blank and plugged external shapes.'),
 part(61,[...seq(61,69),79,86,...seq(89,94)],'Historical remote meter and scale marks','control','Original inactive meter face.'),
 part(80,seq(80,83),'Historical rear enclosure fasteners','rear','Four archived passive fastener silhouettes.'),
 part(84,[84],'Historical upper port recess','port','Original closed recess, no actual connection.'),
 part(85,[85,87,88],'Historical cylindrical remote and cap','control','Original passive remote housing.'),
 part(97,[97,98,99,100],'Historical inert reference token','top','Site-authored solid dry token rather than leak standard.')
]);
export const assets=Object.freeze({
 direct:Object.freeze({url:'/equipment/08-09/hlt160.glb',bytes:533128,sha256:'092656c80f0bed4857309bb369443dc3407ea5041e4ee4a5dc05cc7a8a58b062',nodes:74,meshes:73,triangles:9734}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/08-09.glb.gz',bytes:379788,sha256:'ad6ee76cdfe2b74582783057b7df8776f6d41fa8f4696ac6054321b3d7a5d25f',rawBytes:1289428,rawSHA:'98c6bfca803681da246f1b6f525dc4e9d390d97a10606d658734f923a297bc1f',nodes:112,meshes:112,triangles:30678})
});
const directBounds={whole:[[-.31,0,-.135],[.267,.597,.191]],port:[[-.193,.49,-.03],[-.036,.597,.09]],coil:[[-.31,.225,-.025],[-.197,.51,.12]],control:[[.111,.225,.101],[.207,.51,.192]],'remote-top':[[.116,.475,.101],[.20,.510,.185]],side:[[.258,.042,-.113],[.267,.434,.105]],top:[[-.310,.475,-.135],[.266,.597,.191]],rear:[[-.26,0,-.135],[.267,.506,-.129]],feet:[[-.26,0,-.13],[.26,.03,.13]],cord:[[-.286,.435,.025],[-.197,.509,.12]]};
const historyBounds={whole:[[-.261,.921,-.813],[.269,1.493,-.491]],port:[[-.192,1.4,-.688],[-.04,1.494,-.556]],coil:[[-.262,1.205,-.628],[-.165,1.454,-.522]],control:[[.149,1.156,-.589],[.254,1.433,-.49]],side:[[.253,.967,-.8],[.27,1.381,-.596]],top:[[-.192,1.4,-.802],[.15,1.494,-.556]],rear:[[-.255,.94,-.813],[.261,1.35,-.806]]};
export const directViews=Object.freeze({whole:[[.85,.74,1.13],[0,.29,.025]],port:[[-.23,.90,.46],[-.117,.54,.03]],coil:[[-.78,.58,.49],[-.26,.36,.035]],control:[[.25,.46,.53],[.158,.365,.165]],'remote-top':[[.22,.71,.35],[.158,.50,.143]],side:[[.8,.40,.3],[.262,.23,0]],top:[[.40,1.1,.54],[0,.52,.02]],rear:[[.75,.63,-1.05],[0,.275,-.09]],feet:[[.55,-.22,.65],[0,.012,0]],cord:[[-.27,.72,.32],[-.242,.472,.07]]});
export const historyViews=Object.freeze({whole:[[.83,1.62,.48],[0,1.205,-.65]],port:[[-.24,1.81,-.20],[-.116,1.45,-.624]],coil:[[-.75,1.58,-.08],[-.23,1.32,-.568]],control:[[.30,1.42,-.12],[.205,1.30,-.53]],side:[[.82,1.34,-.34],[.262,1.17,-.69]],top:[[.34,1.99,-.22],[-.02,1.45,-.67]],rear:[[.65,1.52,-1.78],[0,1.18,-.81]]});
// Documentary-only source visibility mask: the original foot bottoms and
// toe guard are coplanar in the authored mesh. No actual disassembly.
export function applyInspectionMask(nodes,asset,view){
 if(asset!=='direct'||!Object.hasOwn(directViews,view)||nodes.get(1)?.name!=='Toe_guard')return false;
 nodes.get(1).visible=view!=='feet';nodes.get(1).updateMatrixWorld(true);return true
}
export function previewPose(nodes,asset,added,_unused,loaded){
 if(asset!=='direct'||typeof added!=='boolean'||typeof loaded!=='boolean'||_unused!==false||nodes.get(72)?.name!=='Virtual_fixture_mount')return false;
 nodes.get(72).visible=loaded;nodes.get(72).updateMatrixWorld(true);return true
}
// Optional additive geometry from two specifically visible cover details.
// Sizes and the tick count are authored nominal estimates, not OEM dimensions.
// No labels, real scale units, electrical/gas functions or movable machine parts.
export function addCoverDetails(gltf,owners){
 const group=new T.Group();group.name='Documentary cover-detail overlay (nominal, inactive)';
 const black=new T.MeshStandardMaterial({color:'#242420',metalness:.02,roughness:.7}),cream=new T.MeshStandardMaterial({color:'#d7d4c7',metalness:.03,roughness:.56}),tick=new T.MeshStandardMaterial({color:'#cabda2',roughness:.8});
 const add=(name,size,p,mat,owner)=>{const o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.set(...p);group.add(o);owners.set(o,owner);return o};
 for(const [i,x]of [[0,.141],[1,.175]]){add('Cover-derived cap key bezel '+i,[.025,.0016,.022],[x,.5048,.143],black,'46');add('Cover-derived cap key passive face '+i,[.020,.0018,.017],[x,.5065,.143],cream,'46')}
 for(let i=0;i<11;i++)add('Cover-derived unnumbered scale index '+i,[i%5===0?.0045:.003,.0014,.001],[.1335,.286+i*.013,.189],tick,'47');
 gltf.scene.add(group);return group
}
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const hist=asset==='history',views=hist?historyViews:directViews;if(!Object.hasOwn(views,view))return null;
 const [position,target]=views[view],box=(hist?historyBounds:directBounds)[view],cam=new T.PerspectiveCamera(38,aspect,.006,15);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){const p=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-p.z;if(depth<=0)return null;tangent=Math.max(tangent,Math.abs(p.x)/(depth*aspect),Math.abs(p.y)/depth)}
 return {position:[...position],target:[...target],fov:Math.max(38,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))}
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null,p=gltf?.parser;
 if(!expected||!p?.json||!p.associations||p.json.nodes.length!==expected.length||!p.json.nodes.every((n,i)=>(n.name??null)===expected[i]))throw Error('Unexpected documentary node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=p.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result
}
export function documentaryOwners(nodes,asset){
 const owners=new Map(),glazing=new Set(),parts=asset==='direct'?directParts:asset==='history'?installedParts:null,seen=new Set();if(!parts)throw Error('Unknown source asset');
 for(const p of parts)for(const index of p.indices){const node=nodes.get(index);if(!node||seen.has(index))throw Error('Missing/ambiguous documentary node');seen.add(index);if(node.isMesh)owners.set(node,p.id);else if(asset!=='direct'||index!==72)throw Error('Unexpected group')}
 if(owners.size!==assets[asset].meshes||seen.size!==nodes.size)throw Error('Incomplete documentary breakdown');return {owners,glazing}
}
export function effectiveVisible(o){for(let p=o;p;p=p.parent)if(p.visible===false)return false;return !!o}
export function pickDocumentary(hits,owners,glazing){const h=hits.find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));return h&&owners.has(h.object)?owners.get(h.object):null}
export function partBounds(nodes,part){const box=new T.Box3();for(const id of part.indices){const o=nodes.get(id);if(o&&effectiveVisible(o))box.union(new T.Box3().setFromObject(o))}return box}

export function visiblePartPoint(scene,camera,owners,glazing,selected){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),ray=new T.Raycaster();
 for(const [o,id]of owners){if(id!==selected||!effectiveVisible(o))continue;
  const b=new T.Box3().setFromObject(o);if(b.isEmpty())continue;
  const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),points=[center];
  for(const dx of [-.38,.38])for(const dy of [-.38,.38])for(const dz of [-.38,.38])points.push(center.clone().add(new T.Vector3(size.x*dx,size.y*dy,size.z*dz)));
  for(const p of points){const ndc=p.clone().project(camera);if(![ndc.x,ndc.y,ndc.z].every(Number.isFinite)||Math.abs(ndc.x)>.88||Math.abs(ndc.y)>.80||Math.abs(ndc.z)>1)continue;
   ray.set(eye,p.clone().sub(eye).normalize());const h=ray.intersectObject(scene,true).find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));if(h&&owners.get(h.object)===selected){const q=h.point.clone().project(camera);if(Math.abs(q.x)<.90&&Math.abs(q.y)<.82&&Math.abs(q.z)<=1)return h.point.clone()}
  }
 }
 return null
}
