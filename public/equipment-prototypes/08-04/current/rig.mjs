import {ORIGINAL,SAMPLE,LIMIT,fetchExact,verifyBytes} from './identity.mjs';
import {poseFor} from './state.mjs';
const req=(a,m)=>{if(!a)throw Error(m)};
const D=Math.PI/180;
export const CORRECTION=Object.freeze({couponSeatOffsetM:.0027,nominalStageDropM:.0031,authoredOpticsParkM:.113,nominalDieBodyGapM:.0001,featureOffsetM:.000001,authoredGripLocalM:Object.freeze([.065,.114,.037]),reason:'Donor coupon sits inside central insert; dry virtual seating and positive dry clearance only. Not OEM calibration.'});
export async function decodeOriginal(T,buffer){
 await verifyBytes(buffer,ORIGINAL.geometry);
 const v=new DataView(buffer),n=v.getUint32(12,true),start=20+n+8;
 req(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength&&v.getUint32(16,true)===0x4e4f534a&&v.getUint32(20+n+4,true)===0x004e4942,'Unexpected source GLB structure.');
 const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 req(j.nodes.length===100&&j.meshes.length===97&&j.materials.length===10&&j.buffers.length===1&&!j.images?.length&&!j.animations?.length&&!j.extensionsUsed?.length,'Unexpected donor topology.');
 const mat=j.materials.map(m=>{const p=m.pbrMetallicRoughness;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];req(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected donor accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 let draws=0,triangles=0;
 const nodes=j.nodes.map(d=>{const o=new T.Group();o.name=d.name;o.userData.sourceNode=true;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);if(d.matrix)o.applyMatrix4(new T.Matrix4().fromArray(d.matrix));
  if(d.mesh!==undefined)for(const [i,p]of j.meshes[d.mesh].primitives.entries()){
   req(p.mode===undefined||p.mode===4,'Unexpected donor primitive.');const g=new T.BufferGeometry();for(const [k,a]of Object.entries(p.attributes)){const label={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];req(label,'Unexpected donor attribute.');g.setAttribute(label,attr(a))}
   req(p.indices!==undefined,'Expected indexed donor.');g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();const mesh=new T.Mesh(g,mat[p.material]);mesh.name=d.name+'__source_'+i;mesh.userData.original=true;o.add(mesh);draws++;triangles+=g.index.count/3;
  }return o});
 for(const [i,d] of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);
 const root=new T.Group();root.name='FINEPLACER_lambda_A7_08-04';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 req(draws===97&&triangles===2900,'Original indexed topology mismatch.');
 root.userData.original=Object.freeze({nodes:nodes.length,meshes:j.meshes.length,draws,triangles,materials:mat.length});return root;
}
export async function loadOriginal(T,fetcher=fetch){return decodeOriginal(T,await fetchExact(ORIGINAL.geometry,fetcher))}
export function createRig(T,root,solver,{canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const names=['baseplate','rear_frame','support_bridge','bridge_front_bezel','placer_arm','arm_toggle','vacuum_tool_tip','virtual_die','carrier_stage','air_bearing_table','carrier_platen','carrier_teaching_coupon','central_insert','micrometer_front','micrometer_right','micrometer_z','optical_carriage','optics_toggle','prism_window','side_illumination_bezel','controller_case','controller_front','controller_display','controller_button','rear_port_mains','rear_port_aux','rear_port_fmi','rear_port_rs232','rear_port_footswitch','rear_port_pivot','rear_port_support'];
 const find=k=>{const q=[];root.traverse(o=>{if(o.name===k&&o.userData.sourceNode)q.push(o)});req(q.length===1,'Missing/ambiguous source node '+k);return q[0]};
 const nodes=Object.fromEntries(names.map(k=>[k,find(k)])),box=o=>new T.Box3().setFromObject(o);
 const originalBounds=box(root),size=originalBounds.getSize(new T.Vector3()),arm=nodes.placer_arm,die=nodes.virtual_die,stage=nodes.carrier_stage,coupon=nodes.carrier_teaching_coupon,optics=nodes.optical_carriage;
 const starts={arm:arm.quaternion.clone(),optics:optics.position.clone(),stage:stage.position.clone(),stageQ:stage.quaternion.clone(),coupon:coupon.position.clone(),die:die.position.clone()};
 req(die.parent===arm&&coupon.parent===stage&&Math.abs(arm.position.y-.175)<1e-7&&Math.abs(arm.position.z+.096)<1e-7,'Original custody/pivot mismatch.');
 req(Math.abs(box(nodes.baseplate).getSize(new T.Vector3()).x-.62)<1e-7&&Math.abs(box(nodes.baseplate).getSize(new T.Vector3()).z-.42)<1e-7&&Math.abs(size.y-.7)<1e-7,'Original metric dimensions mismatch.');
 const originalCouponBox=box(coupon),originalInsertBox=box(nodes.central_insert),originalStageBase=box(nodes.air_bearing_table).min.y,baseTop=box(nodes.baseplate).max.y;
 arm.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2));root.updateMatrixWorld(true);const originalDownDie=box(die);arm.quaternion.copy(starts.arm);
 const original={stageOriginM:starts.stage.toArray(),couponLocalM:starts.coupon.toArray(),dieLocalM:starts.die.toArray(),hiddenOriginalArmToggleLocalM:nodes.arm_toggle.position.toArray(),pivotM:arm.position.toArray(),opticsOriginM:starts.optics.toArray(),couponTopM:originalCouponBox.max.y,insertTopM:originalInsertBox.max.y,downDieBottomM:originalDownDie.min.y,couponOverlapM:originalCouponBox.max.y-originalDownDie.min.y,stageUndersideM:originalStageBase,baseTopM:baseTop,fullEnvelopeM:size.toArray()};
 req(Math.abs(original.couponOverlapM-.0003)<1e-7&&Math.abs(original.insertTopM-originalCouponBox.min.y-CORRECTION.couponSeatOffsetM)<1e-7,'Unexpected source coupon datum.');
 coupon.position.y+=CORRECTION.couponSeatOffsetM;
 const mat=(color,metalness=.25,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const metal=mat(0xaaa8a0,.65,.3),ink=mat(0x262625,.15,.48),gold=mat(0xc6a056,.45,.28),teal=mat(0x6d9ba1,.45,.35),fidMat=mat(0xe8d9b7,.2,.4);
 const add=(parent,name,geometry,material,pos=[0,0,0])=>{const o=new T.Mesh(geometry,material);o.name='Authored_'+name;o.position.fromArray(pos);o.userData.authored=true;parent.add(o);return o};
 const slab=(p,n,sz,xyz,m)=>add(p,n,new T.BoxGeometry(...sz),m,xyz);
 function plaque(p,name,label,w,h,pos,{back=false}={}){
  if(!canvasFactory)return;
  const c=canvasFactory();c.width=1024;c.height=Math.max(96,Math.round(1024*h/w));const ctx=c.getContext('2d');req(ctx,'Label texture unavailable.');ctx.fillStyle='#292824';ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(c.height*.56)+'px sans-serif';ctx.fillStyle='#e8dcc2';ctx.fillText(label,c.width/2,c.height/2,c.width*.94);
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=add(p,name,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t}),pos);if(back)m.rotation.y=Math.PI;
 }
 plaque(root,'manufacturer_legend','FINETECH  /  FINEPLACER lambda A7',.265,.018,[.005,.375,.0465]);
 plaque(root,'separate_control_legend','PLACER CONTROL  /  INSPECTION ONLY',.222,.013,[.500,.116,.178]);
 let displayCanvas=null,displayTexture=null;
 if(canvasFactory){
  displayCanvas=canvasFactory();displayCanvas.width=512;displayCanvas.height=116;displayTexture=new T.CanvasTexture(displayCanvas);displayTexture.colorSpace=T.SRGBColorSpace;
  add(nodes.controller_display,'virtual_teaching_status',new T.PlaneGeometry(.113,.025),new T.MeshBasicMaterial({map:displayTexture}),[0,0,.0018]);
 }
 function displayStatus(s){if(!displayCanvas)return;const ctx=displayCanvas.getContext('2d');ctx.fillStyle='#262a24';ctx.fillRect(0,0,512,116);ctx.fillStyle='#e0dcb2';ctx.font='bold 31px sans-serif';ctx.fillText('VIRTUAL / '+(s.light?'VAS ON':'VAS OFF'),16,43);ctx.font='bold 23px sans-serif';ctx.fillText(s.armDown?'DRY ARM DOWN':'ARM RAISED',16,85);displayTexture.needsUpdate=true}
 
 for(const [k,label]of [['rear_port_mains','MAINS'],['rear_port_aux','AUX'],['rear_port_fmi','FMI'],['rear_port_rs232','RS232'],['rear_port_footswitch','FOOT'],['rear_port_pivot','PIVOT'],['rear_port_support','SUPPORT']]){
  const p=nodes[k].position;plaque(root,k+'_legend',label,.032,.008,[p.x,p.y+.018,p.z-.004],{back:true});
 }
 // The original source knobs and rear ports stay intact. Authored grip ridges are
 // local exterior detail, not an asserted OEM tooth count.
 for(const k of ['micrometer_front','micrometer_right','micrometer_z']){
  const o=nodes[k];for(let i=0;i<24;i++){const a=i*2*Math.PI/24;const q=slab(o,k+'_ridge_'+i,[.0011,.028,.0011],[.009*Math.cos(a),0,.009*Math.sin(a)],metal);q.rotation.y=-a}
 }
 // One physical die and one carrier. Markers are distinct authored planar annotations
 // on their original source surfaces; no additional specimen body or bond.
 for(const p of solver.pads){
  const c=add(coupon,'pad_'+p.id,new T.CircleGeometry(solver.padRadiusUm*1e-6,24),new T.MeshBasicMaterial({color:0xe6c783,side:T.DoubleSide}),[p.xUm*1e-6,.0005+CORRECTION.featureOffsetM,-p.yUm*1e-6]);c.rotation.x=-Math.PI/2;
  const x=(p.xUm+(p.id==='E'?SAMPLE.defectEUm:0))*1e-6,y=-p.yUm*1e-6;
  add(die,'bump_'+p.id,new T.CircleGeometry(solver.bumpRadiusUm*1e-6,24),new T.MeshBasicMaterial({color:0x74c2c7,side:T.DoubleSide}),[x,y,.0005+CORRECTION.featureOffsetM]);
 }
 for(const p of solver.fiducials){
  const x=p.xUm*1e-6,y=p.yUm*1e-6;
  for(const [sx,sy]of [[.000055,.000008],[.000008,.000055]]){
   slab(coupon,'carrier_fiducial_'+p.id,[sx,.000001,sy],[x,.0005+CORRECTION.featureOffsetM,-y],fidMat);
   slab(die,'die_fiducial_'+p.id,[sx,sy,.000001],[x,-y,.0005+CORRECTION.featureOffsetM],teal);
  }
 }
 // The original arm-toggle proxy is occluded when raised. Retain it untouched,
 // with no through-click. This small explicit teaching grip moves with the same
 // original arm; its offset and connecting stem are authored, not OEM geometry.
 const grip=new T.Group();grip.name='Authored_accessible_pivot_grip';grip.position.fromArray(CORRECTION.authoredGripLocalM);arm.add(grip);
 const gripColor=mat(0xb78a42,.4,.36);
 add(grip,'pivot_grip_cap',new T.CylinderGeometry(.013,.013,.008,32),gripColor);
 slab(arm,'pivot_grip_offset_stem',[.015,.006,.020],[.039,.114,.025],metal);
 slab(arm,'pivot_grip_outer_stem',[.025,.006,.006],[.055,.114,.037],metal);
 const controls={optics:nodes.optics_toggle,arm:grip,light:nodes.side_illumination_bezel,x:nodes.micrometer_right,y:nodes.micrometer_front,z:nodes.micrometer_z},knobStarts=Object.fromEntries(['x','y','z'].map(k=>[k,controls[k].quaternion.clone()]));
 for(const [kind,o]of Object.entries(controls))o.traverse(x=>{if(x.isMesh)x.userData.control=kind});
 const faceLight=new T.PointLight(0xf0e2bc,0,.19,2);faceLight.position.set(-.092,.165,.016);root.add(faceLight);
 const lightWitness=add(nodes.side_illumination_bezel,'light_witness',new T.CircleGeometry(.014,32),new T.MeshBasicMaterial({color:0x35382f,side:T.DoubleSide}),[0,.0068,0]);lightWitness.rotation.x=-Math.PI/2;lightWitness.userData.control='light';
 const anchor={...controls,die,coupon,prism:nodes.prism_window,controlBox:nodes.controller_display};for(const k of names.filter(k=>k.startsWith('rear_port_')))anchor[k]=nodes[k];
 function desired(s){
  const carrier=s.aligned?{xUm:0,yUm:0,deg:0}:solver.inverse(poseFor(s.input));
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),carrier.deg*D);
  const local=coupon.position.clone();local.y=0;local.applyQuaternion(q);
  const p=starts.stage.clone();p.x=starts.stage.x+starts.coupon.x+carrier.xUm*1e-6-local.x;p.z=starts.stage.z+starts.coupon.z-carrier.yUm*1e-6-local.z;p.y-=s.clearanceUm*1e-6;
  return {armQ:starts.arm.clone().multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),s.armDown?Math.PI/2:0)),opticsP:starts.optics.clone().add(new T.Vector3(s.opticsParked?CORRECTION.authoredOpticsParkM:0,0,0)),stageQ:q,stageP:p};
 }
 function project(s){
  const t=desired(s);arm.quaternion.copy(t.armQ);optics.position.copy(t.opticsP);stage.position.copy(t.stageP);stage.quaternion.copy(t.stageQ);
  for(const [k,val]of [['x',s.aligned?0:s.input.xNm],['y',s.aligned?0:s.input.yNm],['z',s.clearanceUm-LIMIT.zMinUm]]){controls[k].quaternion.copy(knobStarts[k]).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),val*(k==='z'?.004:.00001)))}
  lightWitness.material.color.set(s.light?0xe5cf95:0x35382f);faceLight.intensity=s.light?.6:0;displayStatus(s);root.updateMatrixWorld(true);
 }
 function animateFrom(from,to,t){const a=desired(from),b=desired(to);arm.quaternion.copy(a.armQ).slerp(b.armQ,t);optics.position.copy(a.opticsP).lerp(b.opticsP,t);stage.position.copy(a.stageP).lerp(b.stageP,t);stage.quaternion.copy(a.stageQ).slerp(b.stageQ,t);root.updateMatrixWorld(true)}
 function inspect(s){
  root.updateMatrixWorld(true);const db=box(die),cb=box(coupon),ib=box(nodes.central_insert),ab=box(nodes.air_bearing_table),bb=box(nodes.baseplate),dieBody=box(die.children.find(x=>x.userData.original)),carrierBody=box(coupon.children.find(x=>x.userData.original));
  const center=carrierBody.getCenter(new T.Vector3()),dieCenter=dieBody.getCenter(new T.Vector3());
  return {topology:root.userData.original,sourceSHA256:ORIGINAL.geometry.sha256,original,authored:CORRECTION,rootScale:root.scale.toArray(),dieId:SAMPLE.dieId,carrierId:SAMPLE.carrierId,dieParent:die.parent.name,carrierParent:coupon.parent.name,dieCenterM:dieCenter.toArray(),carrierCenterM:center.toArray(),dieBodyBottomM:dieBody.min.y,carrierBodyTopM:carrierBody.max.y,carrierBodyBottomM:carrierBody.min.y,insertTopM:ib.max.y,
   bodyGapM:s.armDown?dieBody.min.y-carrierBody.max.y:null,annotatedGapM:s.armDown?db.min.y-cb.max.y:null,tableBaseGapM:ab.min.y-bb.max.y,stagePositionM:stage.position.toArray(),stageRotationRad:stage.rotation.y,opticsPositionM:optics.position.toArray(),armRotationRad:arm.rotation.x,teachingGripLocalM:grip.position.toArray(),originalProxyInteractive:false,teachingGripBottomM:box(grip).min.y,
   sourceDieBodyCount:(()=>{let n=0;root.traverse(x=>{if(x.userData.sourceNode&&x.name==='virtual_die')n++});return n})(),sourceCarrierBodyCount:(()=>{let n=0;root.traverse(x=>{if(x.userData.sourceNode&&x.name==='carrier_teaching_coupon')n++});return n})(),physicalBond:false,conductiveEdge:null,fullCollisionCertification:false};
 }
 function hit(ray){const hits=ray.intersectObject(root,true).filter(h=>{if(!h.object.isMesh)return false;for(let x=h.object;x;x=x.parent){if(!x.visible)return false;if(x===root)return true}return false});const h=hits[0];return h?{name:h.object.name,kind:h.object.userData.control??null,distance:h.distance}:null}
 function anchors(){root.updateMatrixWorld(true);const p=Object.fromEntries(Object.entries(anchor).map(([k,o])=>[k,o.getWorldPosition(new T.Vector3())]));
  // Local visible faces on controls; candidate rays are verified against full model.
  for(const k of ['x','y','z'])p[k]=controls[k].localToWorld(new T.Vector3(0,.018,0));
  p.arm=controls.arm.localToWorld(new T.Vector3(0,.004,0));p.optics=controls.optics.localToWorld(new T.Vector3(0,.0055,0));p.light=controls.light.localToWorld(new T.Vector3(0,.0068,0));return p;
 }
 return Object.freeze({root,project,animateFrom,inspect,hit,anchors,die,coupon,sourceModelBounds:originalBounds,desired});
}
export function command(kind,s,{step=1000,sign=1}={}){
 if(!s)return null;
 switch(kind){case 'optics':return {type:s.opticsParked?'restore-optics':'park-optics'};case 'arm':return {type:s.armDown?'raise-arm':'lower-arm'};case 'light':return {type:'light',on:!s.light};case 'x':case 'y':return {type:'jog',axis:kind==='x'?'xNm':'yNm',step:step*sign};case 'z':return {type:'z',clearanceUm:s.clearanceUm+sign*LIMIT.zStepUm};default:return null}
}
