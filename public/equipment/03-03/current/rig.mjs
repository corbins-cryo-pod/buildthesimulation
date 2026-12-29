// Exact frozen glTF primitive mesh decoding, not a substitute model.
import * as THREE from "three";
import {OrbitControls} from "three/addons/controls/OrbitControls.js";
export function decodeModel(g,source){
 const bytes=Uint8Array.from(atob(g.buffers[0].uri.split(",")[1]),c=>c.charCodeAt(0));
 if(g.buffers.length!==1||bytes.length!==g.buffers[0].byteLength||g.nodes.length!==source.nodes.length)throw Error("Unexpected original mesh contract");
 const read=id=>{
  const a=g.accessors[id],v=g.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null;
  if(!C||v.buffer!==0||v.byteStride||!["VEC3","SCALAR"].includes(a.type))throw Error("Unsupported frozen accessor");
  return new C(bytes.buffer,(v.byteOffset||0)+(a.byteOffset||0),a.count*(a.type==="VEC3"?3:1));
 };
 const materials=g.materials.map(m=>{const p=m.pbrMetallicRoughness;return new THREE.MeshStandardMaterial({color:new THREE.Color().setRGB(...p.baseColorFactor.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor})});
 const meshes=g.meshes.map(m=>{if(m.primitives.length!==1)throw Error("Unexpected multi-primitive mesh");const p=m.primitives[0],geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(read(p.attributes.POSITION),3));geo.setAttribute("normal",new THREE.BufferAttribute(read(p.attributes.NORMAL),3));geo.setIndex(new THREE.BufferAttribute(read(p.indices),1));return [geo,materials[p.material]];
 });
 const byName=new Map(),nodes=g.nodes.map(n=>{
  const original=source.nodes.find(x=>x.name===n.name);if(!original||byName.has(n.name))throw Error("Source part missing/duplicate");
  const o=n.mesh===undefined?new THREE.Group():new THREE.Mesh(...meshes[n.mesh]);o.name=n.name;o.position.fromArray(n.translation||[0,0,0]);o.scale.fromArray(n.scale||[1,1,1]);if(n.rotation)o.quaternion.fromArray(n.rotation);
  byName.set(o.name,o);return o;
 });g.nodes.forEach((n,i)=>{for(const j of n.children||[])nodes[i].add(nodes[j])});
 const model=new THREE.Group();model.name="frozen-03-03";for(const i of g.scenes[g.scene].nodes)model.add(nodes[i]);
 return {model,byName};
}
// Exterior motif sources: WashU legacy RF/DC photograph (not PRO or e-beam).
// All added dimensions and materials are authored inference. No source node,
// local transform, geometry or action is replaced; only exterior visibility and
// selected cosmetic materials change. Door detail is rigidly parented to its
// existing hinge. There are no additional moving mechanisms or configurations.
export const EXTERIOR_VARIANTS=Object.freeze(["source","prior","refined"]);
export const METRIC_POSES=Object.freeze({
 front:{position:[0,.9525,4],target:[0,.9525,0],height:2.30},
 rear:{position:[0,.9525,-4],target:[0,.9525,0],height:2.30},
 side:{position:[4,.9525,0],target:[0,.9525,0],height:2.30},
 broad:{position:[2.65,2.12,3.75],target:[0,.9525,0],height:2.30},
 console:{position:[.306,1.34,2],target:[.306,1.34,.48],height:.68},
 viewport:{position:[-.294,1.205,2],target:[-.294,1.205,.49],height:.58},
 rearPanel:{position:[.31,.48,-2],target:[.31,.48,-.445],height:.68}
});
export function firstVisibleHit(ray,roots){
 return ray.intersectObjects(roots,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true});
}
export function projectedVisibleBounds(root,camera){
 const b=new THREE.Box3(),v=new THREE.Vector3();root.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 root.traverseVisible(o=>{if(o.isMesh){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++)b.expandByPoint(v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera));}});
 return {min:b.min.toArray(),max:b.max.toArray()};
}
export function visibleMetricBounds(root){
 const bounds=new THREE.Box3(),box=new THREE.Box3();
 root.updateMatrixWorld(true);
 root.traverseVisible(o=>{if(o.isMesh){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bounds.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));}});
 return {min:bounds.min.toArray(),max:bounds.max.toArray(),size:bounds.getSize(new THREE.Vector3()).toArray()};
}
// Neutral procedural reflection bands, not a photograph / measured environment.
export function makeExteriorStudio(){
 const w=256,h=128,bytes=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,band=(a,b)=>Math.exp(-Math.pow(Math.min(Math.abs(u-a),1-Math.abs(u-a))/b,4));
  const n=28+58*(1-v)+150*Math.sin(Math.PI*v)**.55*(.75*band(.19,.042)+.95*band(.57,.035)+.39*band(.87,.067));
  const i=4*(y*w+x);bytes[i]=Math.min(255,n*1.01);bytes[i+1]=Math.min(255,n);bytes[i+2]=Math.min(255,n*.99);bytes[i+3]=255;
 }
 const t=new THREE.DataTexture(bytes,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true;return t;
}
export function createExterior(model,byName,{screen,badge,textMesh,studio=null}){
 const get=n=>{const o=byName.get(n);if(!o)throw Error("Missing exterior source anchor "+n);return o;};
 const materials=new Map(),hidden=new Map(),anchors=new Map(),details=[];
 const m=(color,roughness=.72,metalness=.06,reflect=false)=>new THREE.MeshStandardMaterial({color,metalness,roughness,...(reflect&&studio?{envMap:studio,envMapIntensity:.8}:{})});
 const paint=m(0x7b8589,.77,.06),header=m(0x8a9395,.72,.1),toe=m(0x343a3b,.78,.2),
  seam=m(0x262b2d,.84,0),rubber=m(0x141819,.87,0),handle=m(0x262c2f,.44,.15),
  stainless=m(0x9ca8ad,.34,.75,true),edge=m(0x646f73,.51,.48,true),glass=m(0x24383e,.18,.5,true),black=m(0x272d30,.67,.12),
  keys=m(0x303a3d,.7,.06),paper=m(0xb9b8aa,.98,0);
 const groups=[];
 function group(parent,name,p=[0,0,0]){const g=new THREE.Group();g.name="refined_"+name;g.position.fromArray(p);parent.add(g);return g;}
 const body=group(model,"cabinet"),door=group(get("door_pivot"),"door_fascia");groups.push(body,door);
 function mesh(parent,name,geometry,material,p=[0,0,0],rotation=[0,0,0]){
  const o=new THREE.Mesh(geometry,material);o.name="refined_"+name;o.position.fromArray(p);o.rotation.fromArray(rotation);o.userData.exteriorInferred=true;parent.add(o);details.push(o.name);return o;
 }
 function box(parent,name,p,size,mat,b=.001){
  const [w,h,d]=size,r=Math.min(b,w/4,h/4,d/4);
  if(!r)return mesh(parent,name,new THREE.BoxGeometry(w,h,d),mat,p);
  const x=w/2-r,y=h/2-r,sh=new THREE.Shape();sh.moveTo(-x,-y);sh.lineTo(x,-y);sh.lineTo(x,y);sh.lineTo(-x,y);sh.closePath();
  const geo=new THREE.ExtrudeGeometry(sh,{depth:d-2*r,bevelEnabled:true,bevelSize:r,bevelThickness:r,bevelSegments:3,steps:1,curveSegments:4});geo.translate(0,0,-d/2+r);
  return mesh(parent,name,geo,mat,p);
 }
 function cyl(parent,name,p,r,d,mat,rotation=[Math.PI/2,0,0]){return mesh(parent,name,new THREE.CylinderGeometry(r,r,d,28,1),mat,p,rotation);}
 function label(parent,name,p,size,lines,style,rotation=[0,0,0]){
  const o=textMesh(size[0],size[1],lines,style);o.name="refined_"+name;o.position.fromArray(p);o.rotation.fromArray(rotation);o.userData.exteriorInferred=true;parent.add(o);details.push(o.name);return o;
 }
 const anchor=(id,o,text)=>anchors.set(id,{object:o,text});
 const recolor=(n,mat)=>{const o=get(n);materials.set(o,{original:o.material,refined:mat});};
 const hide=n=>{const o=get(n);hidden.set(o,o.visible);};
 // Photo-derived shallow front cheeks and separate header/foot relief. All
 // remain inside intact donor width/height and the existing keyboard envelope.
 for(const [i,sgn] of [-1,1].entries()){
  const lip=box(body,"cap_cheek_"+i,[sgn*.298,1.855,.452],[.595,.088,.018],header,.004);lip.rotation.y=sgn*-.025;
  const pl=box(body,"toe_cheek_"+i,[sgn*.298,.044,.449],[.595,.078,.016],toe,.003);pl.rotation.y=sgn*-.019;
 }
 box(body,"cap_lower_seam",[0,1.812,.453],[1.188,.004,.005],seam,.001);
 box(body,"toe_upper_seam",[0,.086,.451],[1.187,.004,.006],seam,.001);
 const leftIdentity=label(body,"plain_model_identity",[-.377,1.858,.469],[.276,.042],["PVD 75"],{ink:"#1f416a"},[0,.025,0]);
 label(body,"plain_maker_identity",[.366,1.859,.469],[.32,.032],["Kurt J. Lesker"],{ink:"#1f416a"},[0,-.025,0]);anchor("identity",leftIdentity,"Legacy PVD 75 · model identity");
 hide("header_badge_pvd75");hide("header_badge_kjl");
 for(const n of ["base_plinth","left_lower_front"])recolor(n,paint);
 for(const n of ["top_header","left_outer_side","right_outer_side","rear_panel","outer_door","right_console_front","right_lower_front"])recolor(n,paint);
 // Cabinet lower seam, inset access panels and narrow service gaps. Recessed
 // pull pockets are static, and are not fake functional door controls.
 box(body,"midline_access_seam",[-.282,.687,.448],[.570,.010,.013],seam,.0015);
 box(body,"left_lower_panel_skin",[-.282,.379,.448],[.557,.536,.012],paint,.004);
 box(body,"left_lower_recess",[-.058,.391,.458],[.039,.143,.008],rubber,.003);
 box(body,"left_lower_pull",[-.058,.391,.465],[.014,.105,.011],handle,.003);
 box(body,"right_lower_panel_skin",[.306,.41,.449],[.510,.604,.012],paint,.003);
 // Tall right panel and true modeled recessed border. Face strips project in
 // front of the original teaching screen, leaving its exact visible plane open.
 for(const [i,x] of [.057,.555].entries()){
  box(body,"console_outer_rail_"+i,[x,1.24,.481],[.038,1.007,.074],paint,.003);
  box(body,"console_vertical_reveal_"+i,[x+(i?-.024:.024),1.32,.476],[.010,.851,.064],black,.002);
 }
 box(body,"console_upper_infill",[.306,1.665,.479],[.458,.156,.075],paint,.004);
 box(body,"console_upper_reveal",[.306,1.582,.473],[.464,.014,.061],black,.002);
 box(body,"console_inner_backing",[.306,1.301,.448],[.46,.63,.009],black,.002);
 box(body,"console_bottom_infill",[.306,.814,.479],[.459,.145,.075],paint,.003);
 box(body,"console_bottom_reveal",[.306,.898,.473],[.464,.012,.060],black,.002);
 // Shape steel surround outside original plane. No decorative cover over
 // dry-teaching-console. Monitor facia stays at source x/y/z.
 recolor("screen_bezel",rubber);recolor("monitor_recess",black);
 for(const [i,x] of [.093,.519].entries())box(body,"monitor_trim_side_"+i,[x,1.43,.487],[.016,.320,.014],edge,.002);
 for(const [i,y] of [1.265,1.595].entries())box(body,"monitor_trim_bar_"+i,[.306,y,.487],[.440,.016,.014],edge,.002);
 const consoleTag=label(body,"console_dry_legend",[.306,1.63,.507],[.29,.025],["DRY STUDY  /  NOT OEM CONTROL"],{ink:"#e7dfce",background:"#263034"});
 anchor("console",consoleTag,"Authored dry console · compare");
 // Native keyboard geometry/keys remain visible (passive, no typing actions).
 recolor("keyboard_shelf",edge);recolor("keyboard",black);
 for(const n of byName.keys())if(n.startsWith("key_"))recolor(n,keys);
 box(body,"keyboard_front_lip",[.306,1.159,.579],[.38,.019,.008],stainless,.002);
 box(body,"keyboard_spacebar",[.305,1.204,.554],[.104,.008,.012],keys,.002);
 for(const [i,x] of [.126,.486].entries())box(body,"keyboard_shelf_end_"+i,[x,1.174,.514],[.019,.026,.126],edge,.003);
 // Document pocket is a plain inert mesh, not a synthesized handbook.
 const pouch=group(body,"document_pocket",[.306,1.014,.479]);
 box(pouch,"pocket_back",[0,.005,0],[.306,.130,.012],black,.003);
 box(pouch,"blank_reference_card",[0,.035,.009],[.259,.102,.006],paper,.002);
 const pocketFront=box(pouch,"pocket_front",[0,-.009,.028],[.306,.091,.018],paint,.003);
 for(const [i,x] of [-.148,.148].entries())box(pouch,"pocket_side_"+i,[x,.005,.014],[.012,.124,.028],edge,.002);
 box(pouch,"pocket_lip",[0,.038,.028],[.306,.009,.023],edge,.002);
 anchor("pouch",pocketFront,"Document pocket · static");
 label(pouch,"blank_reference_legend",[0,.057,.014],[.220,.021],["REFERENCE POCKET"],{ink:"#344042"});
 // Right recessed pulls: dark flat pockets stop before source grab contours.
 for(const [n,y] of [["rack",.94],["lower",.48]]){
  const face=n==="rack"?.523:.460;
  box(body,n+"_pull_well",[.074,y,face],[.042,.149,.009],rubber,.004);
  // The original static grips remain in the source; the inferred pockets
  // are independent passive surfaces on the deeper cosmetic skin.
  recolor(n==="rack"?"rack_handle":"lower_handle",handle);
  box(body,n+"_pull_grip",[.074,y,face+.009],[.015,.106,.012],handle,.002);
  box(body,n+"_pull_end_top",[.074,y+.066,face+.004],[.037,.009,.009],edge,.002);
  box(body,n+"_pull_end_bottom",[.074,y-.066,face+.004],[.037,.009,.009],edge,.002);
 }
 // Single solid original door, with attached skin, gasket edge and layered mask.
 // No claim that the solid donor provides a see-through optical path.
 box(door,"door_leaf_skin",[.278,0,.019],[.538,.976,.013],paint,.004);
 for(const [i,x] of [.008,.548].entries())box(door,"door_leaf_seam_"+i,[x,0,.021],[.005,.974,.006],seam,.001);
 box(door,"door_top_seam",[.278,.489,.021],[.537,.005,.007],seam,.001);
 box(door,"door_bottom_seam",[.278,-.489,.021],[.537,.005,.007],seam,.001);
 box(door,"view_mask_matte",[.266,0,.033],[.280,.418,.020],rubber,.004);
 recolor("door_window_plate",rubber);recolor("viewport_glass",glass);recolor("viewport_flange",stainless);
 for(const [i,x] of [.187,.345].entries())box(door,"viewport_frame_side_"+i,[x,-.03,.052],[.016,.212,.014],stainless,.003);
 for(const [i,y] of [-.136,.076].entries())box(door,"viewport_frame_bar_"+i,[.266,y,.052],[.176,.016,.014],stainless,.003);
 // Layered metallic heads and dark slot details outside source glazing.
 for(const [i,x] of [.180,.352].entries())for(const [j,y] of [-.15,.09].entries()){
  cyl(door,"viewport_retainer_"+i+"_"+j,[x,y,.059],.0065,.005,stainless);
  box(door,"viewport_retainer_slot_"+i+"_"+j,[x,y,.062],[.006,.0015,.0015],seam,.0004);
 }
 anchor("window",get("viewport_glass"),"Viewport mask · inferred glazing");
 // Black pull pocket behind the original active handle centre. No authored
 // mesh may cover the exact original grip's front first-hit ray.
 recolor("door_handle_recess",rubber);recolor("door_handle",handle);
 for(const [i,x] of [.487,.537].entries())box(door,"door_pull_well_side_"+i,[x,-.12,.035],[.006,.145,.008],rubber,.001);
 for(const [i,y] of [-.192,-.048].entries())box(door,"door_pull_well_end_"+i,[.512,y,.035],[.052,.007,.008],rubber,.001);
 // Rendered hold remains its original source binding; passive legend outside
 // mushroom and ring. No claim about a real OEM safety circuit.
 const holdTag=label(body,"hold_teaching_legend",[-.174,.720,.457],[.113,.028],["TEACHING","HOLD"],{ink:"#ece5d8",background:"#333638"});
 anchor("hold",holdTag,"Teaching hold · not a safety interlock");
 // Unseen rear and side: restrained inferred exterior trim, retaining existing
 // authored connector count and bare geometry without assigning standards.
 for(const [i,x] of [-.598,.598].entries()){
  for(const [j,z] of [-.393,.393].entries()){
   box(body,"side_service_seam_"+i+"_"+j,[x,.968,z],[.002,1.570,.005],seam,.0005);
  }
  for(const [j,y] of [.217,1.719].entries())for(const [k,z] of [-.37,.37].entries())
   cyl(body,"side_service_fastener_"+i+"_"+j+"_"+k,[x,y,z],.0045,.002,edge,[0,0,Math.PI/2]);
 }
 for(const [i,x] of [-.55,.55].entries())box(body,"rear_service_seam_"+i,[x,.99,-.446],[.004,1.54,.003],seam,.0005);
 for(const [i,y] of [.235,1.735].entries())box(body,"rear_horizontal_seam_"+i,[0,y,-.446],[1.10,.005,.003],seam,.0005);
 for(const [i,x] of [-.537,.537].entries())for(const [j,y] of [.254,1.716].entries())
  cyl(body,"rear_fastener_"+i+"_"+j,[x,y,-.449],.0045,.004,edge);
 box(body,"rear_vent_surround",[.31,.586,-.449],[.352,.211,.009],edge,.002);
 box(body,"rear_vent_back",[.31,.586,-.455],[.327,.181,.005],rubber,.001);
 for(let i=0;i<5;i++){
  // Same donor slot centres; static louver shade only, no airflow claim.
  recolor("rear_vent_"+i,rubber);
  const l=box(body,"rear_louver_"+i,[.31,.51+.038*i,-.460],[.307,.014,.008],edge,.0015);l.rotation.x=.22;
 }
 anchor("rear",body.getObjectByName("refined_rear_louver_2"),"Rear service detail · inferred");
 box(body,"rear_blank_panel_edge",[.31,.27,-.450],[.292,.179,.007],edge,.002);
 label(body,"rear_unverified_legend",[.31,.378,-.460],[.278,.024],["REAR LAYOUT  /  INFERRED"],{ink:"#e6e0d3",background:"#343d40"},[0,Math.PI,0]);
 let mode="prior";
 function setVariant(next){
  if(!EXTERIOR_VARIANTS.includes(next))throw Error("Unknown exterior comparison");
  mode=next;const refined=mode==="refined";
  for(const g of groups)g.visible=refined;
  for(const [o,v] of materials)o.material=refined?v.refined:v.original;
  for(const [o,v] of hidden)o.visible=refined?false:v;
  screen.visible=mode!=="source";badge.visible=mode==="prior";
  model.updateMatrixWorld(true);return mode;
 }
 setVariant(mode);
 return Object.freeze({setVariant,get variant(){return mode;},details:Object.freeze([...details]),anchors,visibleBounds:()=>visibleMetricBounds(model)});
}

export function makeRig(canvas,g,source,onPick,onLoss,onRestore,onFrame=()=>{}){
 const scene=new THREE.Scene(),renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:"high-performance"});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75));renderer.outputColorSpace=THREE.SRGBColorSpace;
 const perspective=new THREE.PerspectiveCamera(35,1,.03,25),ortho=new THREE.OrthographicCamera(-1,1,1,-1,.03,25);
 let camera=perspective,metricHeight=2.30,namedPose="oblique";
 const controls=new OrbitControls(camera,canvas);controls.enableDamping=true;controls.minDistance=.45;controls.maxDistance=6;controls.minZoom=.4;controls.maxZoom=20;
 const {model,byName}=decodeModel(g,source);scene.add(model);const key=n=>{const o=byName.get(n);if(!o)throw Error("Missing registered part: "+n);return o};
 const door=key("door_pivot"),stage=key("stage_pivot"),shutter=key("shutter_pivot"),coupon=key("sample_wafer");
 const mountedPosition=coupon.position.clone(),mountedScale=coupon.scale.clone(),mountedQuaternion=coupon.quaternion.clone();
 const rack=new THREE.Group();rack.name="authored-inert-rack";rack.position.set(.78,.97,.5);scene.add(rack);
 const mesh=(geometry,color,x,y,z,name)=>{let o=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.56,metalness:.20}));o.position.set(x,y,z);o.name=name;rack.add(o);return o};
 mesh(new THREE.BoxGeometry(.32,.035,.28),0x5b5752,0,-.035,0,"rack-base");
 mesh(new THREE.BoxGeometry(.14,.015,.14),0xb8a17b,0,-.011,0,"rack-inert-seat");
 function plaque(width,height,draw){
  const c=document.createElement("canvas");c.width=1024;c.height=512;const ctx=c.getContext("2d");const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex}));return {m,update:(...args)=>{draw(ctx,c,...args);tex.needsUpdate=true;}};
 }
 const screen=plaque(.354,.244,(ctx,c,s)=>{
  ctx.fillStyle="#23221e";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#ecddbb";ctx.font='bold 43px "BTS Gothic", sans-serif';
  ctx.fillText("PVD 75  /  DRY STUDY",45,68);ctx.fillStyle="#b9ad91";ctx.fillRect(45,90,934,4);
  ctx.font='34px "BTS Gothic",sans-serif';for(const [i,line] of [
   "CHAMBER       "+(s.door?"OPEN":"CLOSED"),
   "BODY          "+s.bodyId+" / "+s.custody.toUpperCase(),
   "SHUTTER       "+(s.shutter?"INSPECT":"PARK"),
   "STAGE         "+s.angle+" DEG  /  INERT",
   "STATUS        "+(s.held?"HELD":"NO POWER"),
   "MAP           "+s.map.toUpperCase()
  ].entries())ctx.fillText(line,45,146+i*56);
 });screen.m.name="dry-teaching-console";screen.m.position.set(.306,1.43,.506);model.add(screen.m);
 const badge=plaque(.259,.038,(ctx,c)=>{ctx.fillStyle="#252522";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#f0e9dc";ctx.font='bold 188px "BTS Gothic",sans-serif';ctx.fillText("KJL   PVD 75",80,330)});
 badge.m.name="prior-identity-badge";badge.m.position.set(-.39,1.856,.452);model.add(badge.m);badge.update();document.fonts.ready.then(()=>badge.update());
 const textMesh=(w,h,lines,style)=>{
  const c=document.createElement("canvas");c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const ctx=c.getContext("2d"),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  function draw(){ctx.clearRect(0,0,c.width,c.height);if(style.background){ctx.fillStyle=style.background;ctx.fillRect(0,0,c.width,c.height);}
   ctx.fillStyle=style.ink;ctx.textAlign="center";ctx.textBaseline="middle";const line=c.height/lines.length;ctx.font='bold '+Math.round(line*.72)+'px "BTS Gothic",Arial,sans-serif';
   lines.forEach((v,i)=>ctx.fillText(v,c.width/2,(i+.5)*line,c.width*.95));tex.needsUpdate=true;}
  draw();document.fonts.ready.then(draw);
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:!style.background,toneMapped:false}));
 };
 const exterior=createExterior(model,byName,{screen:screen.m,badge:badge.m,textMesh,studio:makeExteriorStudio()});exterior.setVariant("refined");
 const rackLabel=plaque(.26,.056,(ctx,c)=>{ctx.fillStyle="#4b453c";ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle="#f3e5c8";ctx.font='bold 135px "BTS Gothic",sans-serif';ctx.fillText("INERT WITNESS",36,309)});
 rackLabel.m.position.set(0,-.025,.145);rack.add(rackLabel.m);rackLabel.update();document.fonts.ready.then(()=>rackLabel.update());
 const floor=new THREE.GridHelper(7,28,0x807466,0x756e66);floor.position.y=-.002;floor.material.opacity=.23;floor.material.transparent=true;scene.add(floor);
 scene.add(new THREE.HemisphereLight(0xfff7e5,0x686b70,2.4));const light=new THREE.DirectionalLight(0xfff3e4,3);light.position.set(2,4,5);scene.add(light);
 const fill=new THREE.DirectionalLight(0xe5eefa,1.5);fill.position.set(-3,2,-2);scene.add(fill);
 const labels={
  door_handle:["door","Door handle · inferred pivot"],sample_wafer:["transfer","Same 100 mm witness body · move"],substrate_platen:["rotate","Stage platen · dry orientation"],source_shutter:["shutter","Source shutter · dry position"],
  emergency_stop:["stop","Emergency stop rendering · teaching hold"],emergency_stop_ring:["stop","Hold"],dry_teaching_console:["compare","Teaching console · synthetic comparison"]
 };labels["dry-teaching-console"]=labels.dry_teaching_console;
 const parts=[...byName.keys()].filter(n=>["door_handle","substrate_platen","sample_wafer","source_shutter","target_face_0","qcm_sensor","pressure_gauge_body","turbo_pump","emergency_stop"].includes(n));
 function theme(dark){scene.background=new THREE.Color(dark?0x292825:0xe5ded1);}
 const poses={front:[[0,1.12,3.4],[.12,1.03,0]],rear:[[0,1.12,-3.4],[0,1.03,0]],side:[[3.5,1.12,0],[0,1.03,0]],oblique:[[2.35,1.85,3.0],[.1,1.03,0]],chamber:[[-.18,1.38,1.67],[-.28,1.29,.06]],rack:[[1.22,1.48,1.27],[.78,.97,.5]],console:[[.35,1.56,1.70],[.25,1.25,.42]]};
 function view(name){const p=poses[name];if(!p)throw Error("Unknown view");namedPose=name;camera=perspective;controls.object=camera;controls.enableDamping=true;camera.position.fromArray(p[0]);controls.target.fromArray(p[1]);resize();controls.update();}
 function metricView(name){const p=METRIC_POSES[name];if(!p)throw Error("Unknown metric view");namedPose="metric-"+name;camera=ortho;controls.object=camera;controls.enableDamping=false;metricHeight=p.height;camera.zoom=1;camera.position.fromArray(p.position);controls.target.fromArray(p.target);resize();controls.update();}
 const annotationRoot=canvas.parentElement.querySelector("#exterior-labels"),annotations=new Map();let labelsOn=false;
 function setLabels(on){labelsOn=!!on;if(annotationRoot)annotationRoot.hidden=!labelsOn;return labelsOn;}
 function updateLabels(){
  if(!annotationRoot)return;
  annotationRoot.hidden=!labelsOn||exterior.variant!=="refined";if(annotationRoot.hidden)return;
  const placed=[],w=canvas.clientWidth,h=canvas.clientHeight;
  // Selected-part annotation and optional exterior annotations share the
  // figure; reserve its actual visible box to prevent overlap.
  const selected=canvas.parentElement.querySelector("#float-label");
  if(selected&&!selected.hidden&&selected.offsetWidth&&selected.offsetHeight)placed.push({x:selected.offsetLeft,y:selected.offsetTop,w:selected.offsetWidth,h:selected.offsetHeight});
  for(const e of annotations.values())e.hidden=true;
  for(const [id,a] of exterior.anchors){
   const p=a.object.getWorldPosition(new THREE.Vector3()).project(camera);if(p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)continue;
   const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(p.x,p.y),camera);
   if(firstVisibleHit(r,[model,rack])?.object!==a.object)continue;
   let e=annotations.get(id);if(!e){e=document.createElement("span");e.className="exterior-label";e.textContent=a.text;annotationRoot.append(e);annotations.set(id,e);}
   e.hidden=false;const ew=e.offsetWidth,eh=e.offsetHeight,x=(p.x+1)*w/2,y=(1-p.y)*h/2;
   const left=Math.max(3,Math.min(w-ew-3,x-ew/2));
   const top=[y-18-eh,y+18,y-28-2*eh,y+28+eh].map(v=>Math.max(3,Math.min(h-eh-3,v))).find(t=>placed.every(b=>left+ew+4<=b.x||b.x+b.w+4<=left||t+eh+4<=b.y||b.y+b.h+4<=t));
   if(top===undefined){e.hidden=true;continue;}placed.push({x:left,y:top,w:ew,h:eh});e.style.left=left+"px";e.style.top=top+"px";
  }
 }
 function setVariant(name){return exterior.setVariant(name);}
 function firstHit(name,local=[0,0,0]){
  const o=byName.get(name)||scene.getObjectByName(name);if(!o)return null;
  scene.updateMatrixWorld(true);const p=o.localToWorld(new THREE.Vector3(...local)).project(camera),r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(p.x,p.y),camera);
  return firstVisibleHit(r,[model,rack])?.object.name??null;
 }
 view("oblique");
 let context=true,raf=0,latest=null,targetDoor=0,targetStage=0,targetShutter=0;
 function resize(){const w=canvas.clientWidth,h=canvas.clientHeight;if(w>0&&h>0){renderer.setSize(w,h,false);
  if(camera.isOrthographicCamera){camera.top=metricHeight/2;camera.bottom=-metricHeight/2;camera.left=-metricHeight*w/h/2;camera.right=metricHeight*w/h/2;}
  else camera.aspect=w/h;camera.updateProjectionMatrix();}}
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(canvas);resize();
 function pose(s){
  latest=s;targetDoor=s.door?-1.9:0;targetStage=s.angle*Math.PI/180;targetShutter=s.shutter?-1.45:0;
  if(s.custody==="stage"&&coupon.parent!==stage){stage.add(coupon);coupon.position.copy(mountedPosition);coupon.scale.copy(mountedScale);coupon.quaternion.copy(mountedQuaternion);}
  if(s.custody==="rack"&&coupon.parent!==rack){rack.add(coupon);coupon.position.set(0,0,0);coupon.scale.copy(mountedScale);coupon.quaternion.copy(mountedQuaternion);}
  screen.update(s);
 }
 function frame(){if(!context)return;try{
  if(renderer.getContext().isContextLost())throw Error("Context lost");
  door.rotation.y+=(targetDoor-door.rotation.y)*.22;stage.rotation.y+=(targetStage-stage.rotation.y)*.22;shutter.rotation.y+=(targetShutter-shutter.rotation.y)*.22;controls.update();renderer.render(scene,camera);onFrame();updateLabels();raf=requestAnimationFrame(frame);
 }catch(e){context=false;onLoss();}}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();
 let start=null;
 canvas.addEventListener("pointerdown",e=>{start=[e.clientX,e.clientY]});
 canvas.addEventListener("pointerup",e=>{
  if(!context||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
  const b=canvas.getBoundingClientRect();pointer.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);ray.setFromCamera(pointer,camera);
  const hit=firstVisibleHit(ray,[model,rack]);if(hit){const n=hit.object.name,action=labels[n]?.[0];onPick(action||null,n);}
 });
 canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();context=false;cancelAnimationFrame(raf);onLoss();});
 canvas.addEventListener("webglcontextrestored",()=>{context=true;try{resize();if(latest)pose(latest);renderer.render(scene,camera);frame();onRestore();}catch{context=false;onLoss();}});
 frame();
 return {pose,view,metricView,setVariant,setLabels,firstHit,theme,ready:()=>context&&!renderer.getContext().isContextLost(),parts,object:name=>byName.get(name)||scene.getObjectByName(name),get camera(){return camera;},scene,renderer,
  metrics(){scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);return {variant:exterior.variant,labelsOn,pose:namedPose,bounds:exterior.visibleBounds(),projectedBounds:projectedVisibleBounds(model,camera),
   details:[...exterior.details],position:camera.position.toArray(),target:controls.target.toArray(),projection:camera.projectionMatrix.toArray(),view:camera.matrixWorldInverse.toArray(),zoom:camera.zoom,
   height:camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:null,width:camera.isOrthographicCamera?(camera.right-camera.left)/camera.zoom:null,
   couponUUID:coupon.uuid,couponParent:coupon.parent.name,doorAngle:door.rotation.y,stageAngle:stage.rotation.y,shutterAngle:shutter.rotation.y};}};
}
