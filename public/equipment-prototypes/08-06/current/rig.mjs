import {ORIGINAL,SAMPLE,fetchExact,verifyBytes} from './identity.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
export const AUTHORED=Object.freeze({trayCenterM:Object.freeze([0,.017,.215]),traySizeM:Object.freeze([.080,.010,.055]),trayTopM:.022,trayGripCenterM:Object.freeze([.036,.029,.215]),trayGripSizeM:Object.freeze([.008,.012,.038]),boardRestDeltaYM:-.143,boardRestDeltaZM:.162,joystickTiltDeg:8,sourceHookDropM:-.024,sourceStageLimitM:.015,scope:'Virtual custody rest and joystick teaching mapping; not an acquired machine drawing or physical contact model.'});
export async function decodeOriginal(T,buffer){
 await verifyBytes(buffer,ORIGINAL.geometry);
 const v=new DataView(buffer),n=v.getUint32(12,true),start=20+n+8;
 req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength&&v.getUint32(16,true)===0x4e4f534a&&v.getUint32(20+n+4,true)===0x004e4942,'Unexpected exact source GLB structure.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 req(j.nodes.length===105&&j.meshes.length===15&&j.materials.length===23&&j.buffers.length===1&&!j.images?.length&&!j.animations?.length&&!j.extensionsUsed?.length,'Unexpected original donor topology.');
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,a=p.baseColorFactor[3];return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor,opacity:a,transparent:m.alphaMode==='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide,flatShading:true})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,SCALAR:1}[a.type];req(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected donor accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 let draws=0,triangles=0;
 const nodes=j.nodes.map(d=>{const o=new T.Group();o.name=d.name;o.userData.sourceNode=true;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);
  if(d.mesh!==undefined)for(const [i,p]of j.meshes[d.mesh].primitives.entries()){
   req((p.mode===undefined||p.mode===4)&&Object.keys(p.attributes).join(',')==='POSITION'&&p.indices!==undefined,'Unexpected donor primitive.');const g=new T.BufferGeometry();g.setAttribute('position',attr(p.attributes.POSITION));g.setIndex(attr(p.indices));g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[p.material]);mesh.name=d.name+'__source_'+i;mesh.userData.original=true;o.add(mesh);draws++;triangles+=g.index.count/3
  }return o});
 for(const [i,d] of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);
 const root=new T.Group();root.name='DAGE_legacy_4000_08-06';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 req(draws===98&&triangles===19232,'Original indexed topology mismatch.');
 root.userData.original=Object.freeze({nodes:nodes.length,meshes:j.meshes.length,draws,triangles,materials:materials.length,sourceNormals:false});return root
}
export async function loadOriginal(T,fetcher=fetch){return decodeOriginal(T,await fetchExact(ORIGINAL.geometry,fetcher))}
export function createRig(T,root,solver,{canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const ids=['B1','B2','B3'],names=['Assembly','Base_425w_730d','Top_cover_670','Logo_panel_blank','Stage_X','Seat_coupon','Specimen','Inert_three_bond_board','Hook_pose','Hook_shaft','Hook_tip_vertical','Hook_tip_curve','Hook_tip_return','Pull_WP100g_cartridge','Cartridge_face_insert','Joystick_run','Joystick_knob_-174','Joystick_knob_174','Joystick_stem_-174','Joystick_stem_174','Joystick_boot_-174','Joystick_boot_174','Focus_knob_97','Focus_knob_143','Microscope_stereo_body','Objective_barrel','Rear_panel_power','Rear_panel_data','Rear_panel_vac','Round_stage_disc','XY_stage_carriage','Front_armrest_frame','Clamp_foot_-59','Clamp_foot_59',...ids.flatMap(id=>['Bond_'+id,'Wire_intact_'+id,'Wire_end_'+id+'_46','Wire_end_'+id+'_60','Pad_'+id+'_46','Pad_'+id+'_60'])];
 const find=k=>{const q=[];root.traverse(o=>{if(o.name===k&&o.userData.sourceNode)q.push(o)});req(q.length===1,'Missing/ambiguous source node '+k);return q[0]};
 const nodes=Object.fromEntries(names.map(k=>[k,find(k)])),assembly=nodes.Assembly,stage=nodes.Stage_X,specimen=nodes.Specimen,board=nodes.Inert_three_bond_board,hook=nodes.Hook_pose;
 const box=o=>new T.Box3().setFromObject(o);root.updateMatrixWorld(true);
 const sourceBounds=box(root),baseBox=box(nodes.Base_425w_730d),boardBox=box(board),seatBox=box(nodes.Seat_coupon),hookTipBox=()=>['Hook_tip_vertical','Hook_tip_curve','Hook_tip_return'].map(n=>box(nodes[n])).reduce((a,b)=>a.union(b),new T.Box3()),parkedTip=hookTipBox();
 const original={baseWHDM:baseBox.getSize(new T.Vector3()).toArray(),envelopeM:sourceBounds.getSize(new T.Vector3()).toArray(),baseTopM:baseBox.max.y,coverTopM:box(nodes.Top_cover_670).max.y,seatTopM:seatBox.max.y,boardBottomM:boardBox.min.y,parkedTipYMinM:parkedTip.min.y,stageParent:stage.parent.name,specimenParent:specimen.parent.name,hookParent:hook.parent.name};
 req(specimen.parent===stage&&stage.parent===assembly&&hook.parent===assembly&&board.parent===specimen&&Math.abs(original.seatTopM-original.boardBottomM)<1e-8&&Math.abs(original.baseWHDM[0]-.425)<1e-7&&Math.abs(original.baseWHDM[2]-.730)<1e-7&&Math.abs(original.coverTopM-.670)<1e-7,'Original custody/metric source mismatch.');
 for(const id of ids)req(nodes['Wire_intact_'+id].parent===specimen&&nodes['Wire_end_'+id+'_46'].parent===specimen&&nodes['Wire_end_'+id+'_60'].parent===specimen,'Original connection ancestry mismatch.');
 const starts={specimen:specimen.position.clone(),stage:stage.position.clone(),hook:hook.position.clone(),joy:ids.slice(0,2).map((_,i)=>{const side=i===0?'-174':'174';return {side,pivot:nodes['Joystick_boot_'+side].position.clone(),parts:['Joystick_stem_','Joystick_knob_'].map(k=>({node:nodes[k+side],p:nodes[k+side].position.clone(),q:nodes[k+side].quaternion.clone()}))}})};
 // Original flat gold Bond_B* blocks are targeting annotations, not a second
 // electrical connection. Make them visually distinct without modifying donor.
 const markerMaterial=new T.MeshStandardMaterial({name:'Authored_nonconductive_teaching_region',color:0x374842,metalness:0,roughness:.88,flatShading:true});
 for(const id of ids){const m=nodes['Bond_'+id].children.find(o=>o.userData.original);m.userData.originalMaterial=m.material.name;m.material=markerMaterial}
 const authored=(parent,name,g,m,pos)=>{const mesh=new T.Mesh(g,m);mesh.name='Authored_'+name;mesh.userData.authored=true;mesh.position.fromArray(pos);parent.add(mesh);return mesh};
 const tray=authored(assembly,'inert_custody_rest',new T.BoxGeometry(...AUTHORED.traySizeM),new T.MeshStandardMaterial({color:0x827b69,metalness:.18,roughness:.72}),AUTHORED.trayCenterM);tray.userData.control='tray';
 const trayGrip=authored(assembly,'inert_rest_side_grip',new T.BoxGeometry(...AUTHORED.trayGripSizeM),new T.MeshStandardMaterial({color:0x5d5a4e,metalness:.18,roughness:.72}),AUTHORED.trayGripCenterM);trayGrip.userData.control='tray';
 function plaque(parent,name,label,w,h,pos,back=false){if(!canvasFactory)return;const c=canvasFactory();c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');req(ctx,'Authored label canvas unavailable.');ctx.fillStyle='#292824';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#e8dcc2';ctx.font='bold '+Math.floor(c.height*.56)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,c.width/2,c.height/2,c.width*.94);const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;const m=authored(parent,name,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}),pos);if(back)m.rotation.y=Math.PI}
 plaque(assembly,'legacy_nameplate','DAGE 4000',.083,.013,[.077,.603,-.03335]);
 plaque(hook,'wp100_teaching_label','WP100g · VIRTUAL',.117,.015,[-.012,.306,.1047]);
 for(const [n,label]of [['Rear_panel_power','POWER*'],['Rear_panel_data','DATA*'],['Rear_panel_vac','VAC*']]){const p=nodes[n].position;plaque(assembly,n+'_legend',label,.052,.012,[p.x,p.y,p.z-.0037],true)}
 // Legacy exterior photos support ribbed focus grips and corrugated joystick
 // boots, but not their measured tooth counts. Small authored surface detail
 // on the original nodes, leaving original central control faces accessible.
 const gripMat=new T.MeshStandardMaterial({color:0x4b4c47,metalness:.15,roughness:.7,flatShading:true}),bootMat=new T.MeshStandardMaterial({color:0x202321,metalness:0,roughness:.85});
 for(const k of ['Focus_knob_97','Focus_knob_143'])for(let i=0;i<24;i++){
  const a=i*2*Math.PI/24,m=authored(nodes[k],k+'_rib_'+i,new T.BoxGeometry(.035,.74,.035),gripMat,[.491*Math.cos(a),0,.491*Math.sin(a)]);m.rotation.y=-a
 }
 for(const k of ['Joystick_boot_-174','Joystick_boot_174'])for(let i=0;i<3;i++){
  const m=authored(nodes[k],k+'_corrugation_'+i,new T.TorusGeometry(.445-i*.018,.032,6,32),bootMat,[0,-.30+.30*i,0]);m.rotation.x=Math.PI/2
 }

 const idOf=s=>solver.fixture.bonds.find(b=>b.id===s.selected),stageX=s=>-idOf(s).xMm/1000;
 function setJoy(side,angle){const a=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),angle);for(const part of starts.joy[side].parts){part.node.position.copy(part.p).sub(starts.joy[side].pivot).applyQuaternion(a).add(starts.joy[side].pivot);part.node.quaternion.copy(a).multiply(part.q)}}
 function custody(s){return s.seated?starts.specimen.clone():starts.specimen.clone().add(new T.Vector3(-stageX(s),AUTHORED.boardRestDeltaYM,AUTHORED.boardRestDeltaZM))}
 function wires(s){for(const b of s.assembly.bonds){const broken=b.state==='invalidated';nodes['Wire_intact_'+b.id].visible=!broken;nodes['Wire_end_'+b.id+'_46'].visible=broken;nodes['Wire_end_'+b.id+'_60'].visible=broken}}
 function project(s){
  stage.position.copy(starts.stage);stage.position.x+=stageX(s);
  specimen.position.copy(custody(s));hook.position.copy(starts.hook);hook.position.y+=s.engaged?AUTHORED.sourceHookDropM:0;
  setJoy(0,0);setJoy(1,0);wires(s);root.updateMatrixWorld(true)
 }
 function animateFrom(a,b,k){
  k=Math.max(0,Math.min(1,k));const f=k=>Math.max(0,Math.min(1,k));project(a);
  stage.position.x=starts.stage.x+stageX(a)+(stageX(b)-stageX(a))*k;
  hook.position.y=starts.hook.y+(a.engaged?AUTHORED.sourceHookDropM:0)+((b.engaged?AUTHORED.sourceHookDropM:0)-(a.engaged?AUTHORED.sourceHookDropM:0))*k;
  const p=custody(a),q=custody(b);
  if(a.seated!==b.seated){
   // Slide the inert board toward the authored rest with hook parked, then
   // lower it; reverse sequence on reseating. No physical transfer claim.
   const slide=a.seated?f(k*2):f((k-.5)*2),vertical=a.seated?f((k-.5)*2):f(k*2);
   specimen.position.set(p.x+(q.x-p.x)*slide,p.y+(q.y-p.y)*vertical,p.z+(q.z-p.z)*slide)
  }else specimen.position.lerpVectors(p,q,k);
  if(a.selected!==b.selected){const delta=stageX(b)-stageX(a),side=delta>0?0:1;setJoy(side,Math.sign(delta)*AUTHORED.joystickTiltDeg*Math.PI/180*Math.sin(Math.PI*k))}
  // Canonical replay is atomic. The visible post-replay fragments are shown
  // immediately on committed transition; return of the hook is illustration.
  if(a.assembly.revision!==b.assembly.revision)wires(b);
  root.updateMatrixWorld(true)
 }
 function controlOf(o){
  for(let p=o;p&&p!==root;p=p.parent){if(p.userData.control)return p.userData.control;
   const n=p.name;if(n==='Seat_coupon')return 'seat';if(n==='Joystick_run')return 'run';if(n==='Hook_shaft'||n.startsWith('Hook_tip_'))return 'hook';
   if(n==='Joystick_knob_-174')return 'previous';if(n==='Joystick_knob_174')return 'next';if(n.startsWith('Focus_knob_'))return 'focus';
   const m=n.match(/^(?:Bond_|Pad_|Wire_intact_|Wire_end_|Wire_)(B[123])(?:_|$)/);if(m)return m[1]
  }return null
 }
 function hit(ray){const h=ray.intersectObject(root,true).find(h=>{if(!h.object.isMesh)return false;for(let o=h.object;o;o=o.parent){if(!o.visible)return false;if(o===root)return true}return false});return h?{name:h.object.name,kind:controlOf(h.object),distance:h.distance}:null}
 const samples=[[0,.5,0],[0,0,.5],[.5,0,0],[-.5,0,0],[0,0,-.5],[.4,.5,.4],[-.4,.5,.4],[.4,.5,-.4],[-.4,.5,-.4],[0,.35,.45],[0,0,0]];
 function anchorCandidates(){
  root.updateMatrixWorld(true);const pairs={seat:[nodes.Seat_coupon],tray:[trayGrip,tray],hook:[nodes.Hook_shaft,nodes.Hook_tip_vertical,nodes.Hook_tip_curve],run:[nodes.Joystick_run],previous:[nodes['Joystick_knob_-174']],next:[nodes.Joystick_knob_174],focus:[nodes.Focus_knob_143,nodes.Focus_knob_97]};
  for(const id of ids)pairs[id]=[nodes['Bond_'+id],nodes['Pad_'+id+'_46'],nodes['Pad_'+id+'_60'],...nodes['Wire_intact_'+id].children,nodes['Wire_end_'+id+'_46'],nodes['Wire_end_'+id+'_60']];
  return Object.fromEntries(Object.entries(pairs).map(([kind,list])=>[kind,list.filter(o=>{for(let p=o;p&&p!==root;p=p.parent)if(!p.visible)return false;return true}).flatMap(o=>(o===tray?[[0,.005,0],[.032,.005,.020],[-.032,.005,.020],[.032,.005,-.02],[-.032,.005,-.02],[0,.005,.025]]:o===trayGrip?[[0,.006,0],[.004,0,0],[0,0,.019],[.004,.006,.012],[0,.006,.015]]:samples).map(a=>o.localToWorld(new T.Vector3(...a))))]))
 }
 function inspect(s){
  root.updateMatrixWorld(true);const tip=hookTipBox(),b=box(board),wire=box(nodes['Wire_intact_'+s.selected]),region=tip.clone().intersect(wire),overlap=region.isEmpty()?null:region.getSize(new T.Vector3()).toArray();
  return {topology:root.userData.original,sourceSHA256:ORIGINAL.geometry.sha256,sourceEnvelope:original,authored:AUTHORED,rootScale:root.scale.toArray(),sampleId:SAMPLE.sampleId,bodyCount:(()=>{let n=0;root.traverse(o=>{if(o.userData.sourceNode&&o.name==='Specimen')n++});return n})(),specimenParent:specimen.parent.name,boardParent:board.parent.name,boardCenterM:b.getCenter(new T.Vector3()).toArray(),boardBottomM:b.min.y,seatTopM:box(nodes.Seat_coupon).max.y,restTopM:box(tray).max.y,stageOffsetM:stage.position.x,hookOffsetM:hook.position.y,hookTipBoundsM:{min:tip.min.toArray(),max:tip.max.toArray()},tipToOriginalLoopAABBVerticalGapM:tip.min.y-wire.max.y,illustrativeHookLoopAABBOverlapM:overlap,
   connections:ids.map(id=>({id,intactVisible:nodes['Wire_intact_'+id].visible,fragmentsVisible:[nodes['Wire_end_'+id+'_46'].visible,nodes['Wire_end_'+id+'_60'].visible],pads:[nodes['Pad_'+id+'_46'].name,nodes['Pad_'+id+'_60'].name],parent:nodes['Wire_intact_'+id].parent.name})),fixtureRevision:s.assembly.revision,measured:false,physicalContactModeled:false,clearanceCertified:false,materialModified:false,conductiveEdgeCreated:false}
 }
 return Object.freeze({root,project,animateFrom,inspect,hit,anchorCandidates,specimen,board,hook,stage,sourceBounds});
}
export function command(kind,s){
 if(!s)return null;
 if(kind==='seat')return {type:'seat',seated:!s.seated};
 if(kind==='tray')return s.seated?null:{type:'seat',seated:true};
 if(kind==='hook')return {type:s.engaged?'park':'engage'};
 if(kind==='run')return {type:'replay'};
 if(['B1','B2','B3'].includes(kind))return kind===s.selected?null:{type:'select',bondId:kind};
 if(kind==='previous'||kind==='next'){const ids=['B1','B2','B3'],i=ids.indexOf(s.selected)+(kind==='previous'?-1:1);return i>=0&&i<3?{type:'select',bondId:ids[i]}:null}
 return null
}
