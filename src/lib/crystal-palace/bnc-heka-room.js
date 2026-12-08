// Optional Detailed Palace panel only. OEM EPC 10 USB Single, Fig. 3.2, names
// the four modeled sockets in the distinct, high-detail room panel. The
// standalone asset has a different schematic layout and is not patched.
import { Group, InstancedMesh, LatheGeometry, Matrix4, MeshStandardMaterial, Vector2, Vector3 } from 'three';

const DEVICE='10-04',CELL='cell-54',SOURCE='https://www.heka.com/downloads/hardware/manual/m_epc10.pdf#page=22';
const MODEL='/models/crystal-palace-vr/equipment-grab/'+CELL+'.glb';
const REBUILD='HEKA EPC 10 USB Single | reconstructed documentary BNCs';
const TOKEN='heka-epc10-single-monitor-v1',CAP='mesh_8',MOUTH=.15180;
const marks=Object.freeze([
  {id:'v-monitor',label:'Voltage monitor output',direction:'output',signal:'analog',x:-.264,y:.052},
  {id:'i-monitor-filter-1',label:'Current monitor · Filter 1 output',direction:'output',signal:'analog',x:-.220,y:.052},
  {id:'i-monitor-filter-2',label:'Current monitor · Filter 2 output',direction:'output',signal:'analog',x:-.174,y:.052},
  {id:'trigger-in',label:'Trigger input',direction:'input',signal:'trigger',x:-.192,y:.103},
].map(Object.freeze));
const vec=(...n)=>Object.freeze(n);

export const BNC_HEKA_ROOM_PORTS=Object.freeze({
  [DEVICE]:Object.freeze(marks.map(({id,label,direction,signal,x,y})=>{
    const point=vec(x,y,MOUTH);
    return Object.freeze({
      deviceId:DEVICE,deviceName:'HEKA EPC 10 USB Single',id,portId:id,label,direction,signal,signalKinds:vec(signal),
      connector:'BNC',gender:'female',position:point,stationPosition:point,normal:vec(0,0,1),
      modelNode:'Station_10-04/'+REBUILD+'/HEKA monitor and trigger rims',modelPath:MODEL,
      coordinateSpace:'palace-equipment-basis',stationCell:CELL,source:SOURCE,placementConfidence:'reconstructed',
      requiredReconstruction:TOKEN,detailOnly:true,routable:false,supportedFixture:null,
      simulation:'Virtual cable placement only. No electrical, acquisition, stimulation, or trigger behavior.',
      notes:'Reconstructed from the individually named HEKA Single front-panel positions in Detailed mode. The separate standalone model has a different schematic panel.',
    });
  })),
});

function profile(points){
  const g=new LatheGeometry(points.map(([r,z])=>new Vector2(r,z)),24);
  g.rotateX(Math.PI/2);return g;
}
function bank(group,name,data,color,metalness){
  const mesh=new InstancedMesh(profile(data),new MeshStandardMaterial({name,color,metalness,roughness:.34}),marks.length);
  mesh.name=name;
  for(const [i,{x,y}] of marks.entries())mesh.setMatrixAt(i,new Matrix4().makeTranslation(x,y,0));
  mesh.instanceMatrix.needsUpdate=true;
  mesh.computeBoundingSphere();group.add(mesh);
}
function sockets(station,basis){
  const group=new Group();group.name=REBUILD;group.matrixAutoUpdate=false;
  group.matrix.copy(station.matrixWorld).invert().multiply(basis);
  // The source cabinet's original metal barrels and bayonet details stay in
  // place. A raised annular lip surrounds a real cavity above the old front
  // face; the darker insulator and female contact sit within that cavity.
  bank(group,'HEKA monitor and trigger rims',[
    [.00440,.14787],[.00695,.14787],[.00702,.14962],[.00694,.15141],
    [.00655,MOUTH],[.00464,MOUTH],[.00448,.15145],[.00440,.14787],
  ],0xbac0c0,.74);
  bank(group,'HEKA recessed dielectrics',[
    [0,.14855],[.00440,.14855],[.00440,.14908],[.00429,.14920],[.00105,.14920],
    [.00080,.14905],[0,.14905],[0,.14855],
  ],0x242b2e,.07);
  bank(group,'HEKA recessed contact rings',[
    [.00036,.14905],[.00088,.14905],[.00093,.14923],[.00078,.15015],
    [.00042,.15025],[.00036,.14905],
  ],0x9c8151,.78);
  return group;
}

function isolateCaps(mesh,basis){
  const g=mesh.geometry,idx=g.index,position=g.attributes.position,color=g.attributes.color;
  if(!position||!color||!idx||position.count!==9216||idx.count!==17295||
    g.groups.length||g.drawRange.start!==0||g.drawRange.count!==Infinity)return null;
  const map=basis.clone().invert().multiply(mesh.matrixWorld);
  const marker=new Int8Array(position.count).fill(-1),p=new Vector3();
  for(let i=0;i<position.count;i++){
    if(color.getX(i)>.052||color.getY(i)>.052||color.getZ(i)>.052)continue;
    p.fromBufferAttribute(position,i).applyMatrix4(map);
    if(p.z<.14655||p.z>.15195)continue;
    marker[i]=marks.findIndex(({x,y})=>(x-p.x)**2+(y-p.y)**2<=.0051**2);
  }
  const removed=[0,0,0,0],keep=[];
  for(let i=0;i<idx.count;i+=3){
    const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2),classId=marker[a];
    if(classId>=0&&marker[b]===classId&&marker[c]===classId)removed[classId]++;
    else keep.push(a,b,c);
  }
  return removed.every(n=>n===92)?{keep,total:removed.reduce((n,r)=>n+r,0)}:null;
}

export function prepareHekaRoomBnc(scene){
  const untouched={applied:false,removedTriangles:0};
  if(!scene?.updateWorldMatrix)return untouched;
  scene.updateWorldMatrix(true,true);
  let station;scene.traverse(o=>{if(o.userData.equipmentId===DEVICE)station=o;});
  if(!station||station.getObjectByName(REBUILD))return untouched;
  const native=station.userData.equipmentBasis,cap=station.getObjectByName(CAP);
  if(!cap?.isMesh||!Array.isArray(native)||native.length!==16||!native.every(Number.isFinite))return untouched;
  const basis=new Matrix4().fromArray(native);
  if(Math.abs(basis.determinant()-1)>.001)return untouched;
  const plan=isolateCaps(cap,basis);
  if(!plan)return untouched;
  const old=cap.geometry,replacement=old.clone();
  replacement.setIndex(plan.keep);
  const geometry=sockets(station,basis);
  cap.geometry=replacement;
  station.add(geometry);
  station.userData.bncReconstruction=TOKEN;
  let shared=false;scene.traverse(o=>{if(o.geometry===old)shared=true;});
  if(!shared)old.dispose();
  station.updateWorldMatrix(true,true);
  return {applied:true,removedTriangles:plan.total};
}
