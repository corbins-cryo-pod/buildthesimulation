/** Exact existing 02-12 donor and named, metric reference-control projection.
 * Added knob texture, specimen tray and etched surface are authored reconstructions.
 * No source topology replacement, hidden real mechanism, or installed clearance claim.
 */
import {SOURCE_SHA,SAMPLE,parked,optics} from './state.mjs';
export const SOURCE=Object.freeze({url:'/equipment/02-12/lv100nd.glb',bytes:263704,sha256:SOURCE_SHA,nodes:70,meshes:68,materials:9,triangles:3928});
const hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadOriginal(T,fetcher=fetch){
 const r=await fetcher(SOURCE.url);if(!r.ok)throw Error('Original Nikon geometry unavailable.');
 const b=await r.arrayBuffer();return decodeOriginal(T,b);
}
export async function decodeOriginal(T,b){
 if(!(b instanceof ArrayBuffer)||b.byteLength!==SOURCE.bytes||!globalThis.crypto?.subtle||hex(await crypto.subtle.digest('SHA-256',b))!==SOURCE.sha256)throw Error('Original Nikon GLB integrity mismatch.');
 const v=new DataView(b);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==b.byteLength||v.getUint32(16,true)!==0x4e4f534a)throw Error('Invalid original GLB.');
 const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),start=20+n+8;
 if(v.getUint32(20+n+4,true)!==0x004e4942||j.nodes.length!==70||j.meshes.length!==68||j.materials.length!==9||j.extensionsUsed?.length||j.images?.length||j.animations?.length||j.buffers.length!==1)throw Error('Unexpected original Nikon GLB structure.');
 const attr=i=>{const a=j.accessors[i],bv=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||bv.buffer!==0||bv.byteStride||a.sparse||a.normalized)throw Error('Unexpected original accessor.');return new T.BufferAttribute(new C(b,start+(bv.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let triangles=0;
 const nodes=j.nodes.map(d=>{
  let o=new T.Group();if(d.mesh!==undefined){const ps=j.meshes[d.mesh].primitives;if(ps.length!==1)throw Error('Unexpected donor mesh primitive.');const p=ps[0];if(p.mode!==undefined&&p.mode!==4)throw Error('Unexpected donor topology.');const g=new T.BufferGeometry();
   for(const[k,a]of Object.entries(p.attributes)){const label={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];if(!label)throw Error('Unexpected donor vertex attribute.');g.setAttribute(label,attr(a))}
   if(p.indices!==undefined)g.setIndex(attr(p.indices));triangles+=(g.index?.count??g.attributes.position.count)/3;
   g.computeBoundingBox();g.computeBoundingSphere();o=new T.Mesh(g,materials[p.material]);}
  o.name=d.name;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);if(d.matrix)o.applyMatrix4(new T.Matrix4().fromArray(d.matrix));return o});
 if(triangles!==SOURCE.triangles)throw Error('Original Nikon topology mismatch.');
 j.nodes.forEach((d,i)=>d.children?.forEach(k=>nodes[i].add(nodes[k])));
 const root=new T.Group();root.name='Nikon_ECLIPSE_LV100ND_LED_02-12';j.scenes[j.scene].nodes.forEach(i=>root.add(nodes[i]));root.updateMatrixWorld(true);return root;
}
const required=['base_footprint','c_stand_rear','stand_neck_dovetail','front_cube_housing','stage_translation','stage_insert','metal_stage','inert_micrometer_coupon','objective_turret','objective_10x','objective_20x','objective_front','objective_front.001','objective_action','turret_index_plate','left_focus_knob','focus_knob','fine_focus_cap','fine_focus_cap.001','stage_position_handle.001','illumination_adjust.001','base_light_switch'];
export function createRig(T,root,{canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const find=name=>{const matches=[];root.traverse(o=>{if(o.name===name)matches.push(o)});if(matches.length!==1)throw Error('Original named part unavailable/ambiguous: '+name);return matches[0]};
 required.forEach(find);root.updateMatrixWorld(true);
 const stage=find('stage_translation'),turret=find('objective_turret'),body=find('inert_micrometer_coupon'),insert=find('stage_insert');
 const left=find('left_focus_knob'),right=find('focus_knob'),fineL=find('fine_focus_cap'),fineR=find('fine_focus_cap.001'),xy=find('stage_position_handle.001'),illum=find('illumination_adjust.001');
 const starts=new Map([left,right,fineL,fineR,xy,illum,turret].map(o=>[o,o.quaternion.clone()]));
 const mark=(o,kind)=>{o.traverse(n=>{if(n.isMesh)n.userData.nikonControl=kind})};
 const paint=(color,metalness=.1,roughness=.45)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const charcoal=paint(0x272622,.19,.47),edge=paint(0x4a4741,.33,.34),metal=paint(0xa6a095,.64,.32),tan=paint(0xd6c8a9,.20,.42),dim=paint(0x84745c,.31,.48);
 // Keep material topology and original source color rings; only neutralize author's cyan accent in this station projection.
 root.traverse(o=>{if(o.isMesh&&o.material.name==='focus knob accents')o.material.color.set(0x7b7263)});
 const addMesh=(parent,name,geom,mat,pos=[0,0,0])=>{const o=new T.Mesh(geom,mat);o.name=name;o.position.fromArray(pos);parent.add(o);return o};
 const cube=(parent,name,size,pos,mat)=>addMesh(parent,name,new T.BoxGeometry(...size),mat,pos);
 const cylinder=(parent,name,r,h,pos,mat,n=64)=>addMesh(parent,name,new T.CylinderGeometry(r,r,h,n),mat,pos);
 // Knurled grips with individual teeth as compact instanced meshes, on source knob axes.
 function teeth(parent,name,r,y,h,count,kind){
  const g=new T.BoxGeometry(.0013,h,.0019),m=new T.InstancedMesh(g,edge,count),o=new T.Object3D();m.name=name;
  for(let i=0;i<count;i++){const a=i*2*Math.PI/count;o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);o.rotation.set(0,a,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
  m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();parent.add(m);if(kind)mark(m,kind);return m;
 }
 function grad(parent,name,r,y,count,kind){
  const g=new T.BoxGeometry(.0008,.0007,.0026),m=new T.InstancedMesh(g,tan,count),o=new T.Object3D();m.name=name;
  for(let i=0;i<count;i++){const a=i*2*Math.PI/count;o.position.set(Math.sin(a)*r,y,Math.cos(a)*r);o.rotation.set(0,a,0);o.updateMatrix();m.setMatrixAt(i,o.matrix)}
  m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();parent.add(m);mark(m,kind);
 }
 mark(left,'coarse');mark(right,'fine');mark(fineL,'fine');mark(fineR,'fine');
 teeth(left,'Authored_left_coarse_knurls',.0311,0,.028,62,'coarse');teeth(right,'Authored_right_fine_grip',.0311,0,.028,62,'fine');
 teeth(fineL,'Authored_left_fine_knurls',.0221,0,.010,48,'fine');teeth(fineR,'Authored_right_fine_knurls',.0221,0,.010,48,'fine');
 // Source axes both point toward -X in local +Y; outer tick faces differ by side.
 grad(fineL,'Authored_left_fine_tick_ring',.0188,.0068,50,'fine');grad(fineR,'Authored_right_fine_tick_ring',.0188,-.0068,50,'fine');
 mark(turret,'objective');teeth(find('turret_index_plate'),'Authored_turret_index_knurl',.0631,0,.009,84,'objective');
 // Only turret rim and grip are active; actual optical barrels occlude hidden controls.
 for(const name of ['objective_10x','objective_20x','objective_front','objective_front.001','objective_color_ring','objective_color_ring.001','unused_mount_cap','unused_mount_cap.001','unused_mount_cap.002']){
  find(name).traverse(o=>{delete o.userData.nikonControl});
 }
 mark(find('objective_action'),'objective');
 mark(xy,'x');teeth(xy,'Authored_stage_X_grip',.0102,.014,.013,32,'x');
 const yGrip=cylinder(root,'Authored_stage_Y_grip',.012,.010,[.121,.137,.065],charcoal,48);mark(yGrip,'y');teeth(yGrip,'Authored_stage_Y_knurls',.0122,0,.008,36,'y');starts.set(yGrip,yGrip.quaternion.clone());
 mark(illum,'intensity');teeth(illum,'Authored_episcopic_intensity_knurls',.0102,0,.018,32,'intensity');
 const lightSwitch=find('base_light_switch');mark(lightSwitch,'light');
 const pilot=addMesh(root,'Authored_reflected_light_indicator',new T.SphereGeometry(.0027,20,12),paint(0x49402e),[.083,.065,.149]);
 const tray=cube(root,'Authored_inert_coupon_tray',[.046,.003,.035],[-.070,.0645,.150],charcoal);mark(tray,'tray');
 for(const [name,size,p]of [['left',[.0025,.0025,.035],[-.09175,.067,.150]],['right',[.0025,.0025,.035],[-.04825,.067,.150]],
  ['rear',[.046,.0025,.0025],[-.07,.067,.13375]],['front',[.046,.0025,.0025],[-.07,.067,.16625]]])mark(cube(root,'Authored_tray_'+name,size,p,edge),'tray');
 mark(insert,'seat');
 // Reuse one actual authored body and its original engraving nodes. Historical oversized engraving is kept in archive, hidden in this projection.
 const specimen=new T.Group();specimen.name='BTS-LV100ND-CARRIER-A';stage.add(specimen);root.updateMatrixWorld(true);
 const oldMarks=stage.children.filter(o=>o.name.startsWith('engraving_display'));specimen.attach(body);
 for(const m of oldMarks){specimen.attach(m);m.visible=false}mark(body,'coupon');
 const localBody=body.geometry.boundingBox,bodyTop=body.position.y+localBody.max.y,bodyBottom=body.position.y+localBody.min.y;
 // True 40 µm period in physical texture, sampled at about 12.7 µm/texel; fine patch is visible only in the exact original optical solver.
 let surfaceMat=paint(0x9b845e,.52,.34);
 if(canvasFactory){
  const c=canvasFactory();c.width=2048;c.height=1536;const ctx=c.getContext('2d');if(!ctx)throw Error('Physical specimen texture unavailable.');
  ctx.fillStyle='#ab9470';ctx.fillRect(0,0,c.width,c.height);const period=40/(26000/c.width),phase=13/(26000/c.width);
  ctx.fillStyle='#716451';for(let x=c.width/2+phase-Math.ceil(c.width/period)*period;x<c.width;x+=period)ctx.fillRect(x,0,.40*period,c.height);
  const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;surfaceMat=new T.MeshStandardMaterial({map:texture,metalness:.42,roughness:.4,side:T.DoubleSide});
 }
 const surface=addMesh(specimen,'Authored_metric_40um_grating_surface',new T.PlaneGeometry(.026,.019),surfaceMat,[body.position.x,bodyTop+.000002,body.position.z]);surface.rotation.x=-Math.PI/2;mark(surface,'coupon');
 const plate=cube(root,'Authored_model_nameplate',[.100,.022,.0012],[0,.365,.1755],charcoal);
 if(canvasFactory){
  const c=canvasFactory();c.width=1024;c.height=224;const ctx=c.getContext('2d');ctx.fillStyle='#262522';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#e9dfc9';ctx.textAlign='center';ctx.font='bold 77px sans-serif';ctx.fillText('NIKON ECLIPSE',512,93);ctx.font='45px sans-serif';ctx.fillText('LV100ND LED   /   02-12',512,168);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;addMesh(root,'Authored_model_text',new T.PlaneGeometry(.098,.0204),new T.MeshBasicMaterial({map:tex}),[0,.365,.1762]);
 }
 root.updateMatrixWorld(true);
 const stage0=stage.position.clone(),box=o=>new T.Box3().setFromObject(o),front10=find('objective_front'),front20=find('objective_front.001');
 const plane10=box(front10).min.y-optics[10].workingMm/1000,plane20=box(front20).min.y-optics[20].workingMm/1000;
 if(Math.abs(plane10-plane20)>5e-7)throw Error('Original objective parfocal datum diverges.');
 const datum=plane10-bodyTop;
 if(Math.abs(datum-stage0.y-.0005)>5e-7)throw Error('Unexpected authored stage reference offset.');
 const anchors={coarse:left,fine:fineR,x:xy,y:yGrip,objective:find('objective_action'),light:lightSwitch,intensity:illum,coupon:body,tray,seat:insert};
 const setTurn=(o,a)=>o.quaternion.copy(starts.get(o)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),a));
 function project(s){
  stage.position.set(stage0.x-s.xUm*1e-6,datum+s.zUm*1e-6,stage0.z-s.yUm*1e-6);
  turret.quaternion.copy(starts.get(turret)).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),s.objective===20?-2*Math.PI/5:0));
  const turns=parked(s)?0:s.zUm/100,coarse=s.zUm/14000;
  setTurn(left,2*Math.PI*coarse);setTurn(right,2*Math.PI*turns);setTurn(fineL,2*Math.PI*turns);setTurn(fineR,2*Math.PI*turns);
  // XY knob pitch is not specified; angle is a clearly authored visual indication of the fine virtual carriage.
  setTurn(xy,s.xUm*.025);setTurn(yGrip,s.yUm*.025);setTurn(illum,2*Math.PI*(s.intensityPercent-5)/135*.75);
  pilot.material.emissive.set(s.light?0xe8bb6c:0x332b22);pilot.material.emissiveIntensity=s.light?.28:0;
  if(s.custody==='seated'){if(specimen.parent!==stage)stage.add(specimen);specimen.position.set(0,0,0)}
  else{if(specimen.parent!==root)root.add(specimen);specimen.position.set(-.070,(s.custody==='tray'?.066:.133)-bodyBottom,.150)}
  specimen.quaternion.identity();root.updateMatrixWorld(true);
 }
 function inspect(s){
  root.updateMatrixWorld(true);const sample=box(body),lens=box(s.objective===20?front20:front10),bb=box(find('base_footprint'));
  return {sourceSHA256:SOURCE.sha256,rootScale:root.scale.toArray(),stageDatumM:datum,stagePositionM:stage.position.toArray(),
   specimenId:SAMPLE.fixtureId,bodyParent:specimen.parent.name,bodyWorldCenterM:sample.getCenter(new T.Vector3()).toArray(),
   modelBaseWidthM:bb.max.x-bb.min.x,modelBaseDepthM:bb.max.z-bb.min.z,workingGapM:s.custody==='seated'?lens.min.y-sample.max.y:null,
   objective:s.objective,objectiveAxisM:lens.getCenter(new T.Vector3()).toArray(),specimenTopM:sample.max.y,
   authoredAddedGeometry:true,fullInstalledClearance:false};
 }
 function hit(ray){
  const all=ray.intersectObject(root,true).filter(h=>{for(let n=h.object;n;n=n.parent){if(!n.visible)return false;if(n===root)return true}return false});
  const h=all[0];return h?{name:h.object.name,kind:h.object.userData.nikonControl??null,distance:h.distance}:null;
 }
 function anchorPoints(){return Object.fromEntries(Object.entries(anchors).map(([k,o])=>[k,o.getWorldPosition(new T.Vector3())]))}
 return {root,project,inspect,hit,anchorPoints,sourceSHA:SOURCE.sha256,originalNodes:SOURCE.nodes};
}
export function command(kind,s,{direction=1,step=10}={}){
 if(![-1,1].includes(direction)||![1,10,30].includes(step))throw Error('Invalid operator step.');
 switch(kind){
 case 'coupon':return {type:s.custody==='tray'?'pick':s.custody==='seated'?'lift':'return'};
 case 'tray':return {type:s.custody==='held'?'return':'pick'};
 case 'seat':return {type:'seat'};
 case 'coarse':return {type:'coarse'};
 case 'fine':return {type:'fine',deltaUm:direction*(step===1?1:10)};
 case 'x':case 'y':return {type:'xy',axis:kind,deltaUm:direction*step};
 case 'objective':return {type:'objective',value:s.objective===10?20:10};
 case 'light':return {type:'light',on:!s.light};
 case 'intensity':return {type:'intensity',percent:s.intensityPercent+direction*10};
 default:return null;
 }
}
