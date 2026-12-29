// PDS2010 exterior-only interpretation. Source geometry remains byte-exact;
// no added control is a machine control, no process state or data is changed.
import * as T from "../../../vendor/three/three.module.js";
export const EXTERIOR_SOURCES=Object.freeze({
 brochure:"https://scscoatings.com/wp-content/uploads/2020/03/2010_labcoater2.pdf#page=1",
 specification:"https://scscoatings.com/wp-content/uploads/2020/03/2010_labcoater2.pdf#page=2",
 manual:"https://bionium.miami.edu/_assets/pdf/manuals/from-vendors-3/scs-coter.pdf#page=23",
 installedComparison:"https://www.nanofab.utah.edu/wp-content/uploads/2022/11/Parylene-Deposition-SOP.pdf#page=4"
});
export const VARIANTS=Object.freeze(["source","prior","refined"]);
// IDs identify authored visual details, not actual serial-specific components.
export const REFINED_PARTS=Object.freeze({
 "static-legacy-fascia":"Brochure p1 / manual Fig3-3; shallow, inferred slope over unchanged cabinet",
 "static-controller-furnace":"Manual Fig3-3; blank unpowered housing",
 "static-controller-chamber-gauge":"Manual Fig3-3; blank unpowered housing",
 "static-controller-vaporizer":"Manual Fig3-3; blank unpowered housing",
 "static-controller-vacuum":"Manual Fig3-3; blank unpowered housing",
 "static-power-cap":"Manual Fig3-3; appearance only",
 "static-emergency-cap":"Manual Fig3-3; appearance only",
 "static-alarm-cap":"Manual Fig3-3; appearance only",
 "static-start-cap":"Manual Fig3-3; appearance only",
 "static-furnace-gauge-selector":"Manual Fig3-3; appearance only, no setting",
 "static-vaporizer-selector":"Manual Fig3-3; appearance only, no setting",
 "static-vacuum-selector":"Manual Fig3-3; appearance only, no setting",
 "static-access-door":"Brochure p1 and other installation; geometry inferred",
 "static-access-latch":"Brochure p1 and other installation; geometry inferred",
 "static-nameplate":"Plain identifying text, not OEM artwork",
 "static-viewport-lip":"Brochure p1 / other installation; exact source rim diameter retained",
 "static-viewport-gasket":"Other installation and source rim; inferred visible motif",
 "static-side-loop-left":"Brochure p1; inferred geometry",
 "static-side-loop-right":"Brochure p1; inferred geometry",
 "static-caster-1":"Brochure p1; limited to existing foot clearance, not measured",
 "static-caster-2":"Brochure p1; limited to existing foot clearance, not measured",
 "static-caster-3":"Brochure p1; limited to existing foot clearance, not measured",
 "static-caster-4":"Brochure p1; limited to existing foot clearance, not measured",
 "static-rear-cover-outline":"Authored inference; no rear photo, existing louvers retained"
});
const mat=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const m={
 cream:mat(0xe0dfd3,.11,.42), creamShadow:mat(0xc6c9bf,.15,.5), reveal:mat(0x343632,.05,.8),
 fascia:mat(0x263a4b,.16,.43), bezel:mat(0x161a1b,.16,.48), screen:mat(0x283031,.12,.26),
 black:mat(0x222522,.08,.58), graphite:mat(0x414542,.12,.5),
 metal:mat(0xc5c9ca,.82,.29), darkSteel:mat(0x8e9395,.75,.38), steel:mat(0xc6cacc,.90,.24),
 gasket:mat(0x202827,.02,.8), glass:mat(0x162628,.31,.18),
 red:mat(0xb22b25,.05,.38), yellow:mat(0xe2bd42,.08,.42), green:mat(0x426c45,.06,.42), white:mat(0xe0e3dc,.04,.38)
};
function detail(o,name,parent,xyz=[0,0,0]){
 o.name=name;o.position.fromArray(xyz);o.userData={...o.userData,refinedExterior:true,staticExterior:true};parent.add(o);return o;
}
function box(parent,name,xyz,size,material){return detail(new T.Mesh(new T.BoxGeometry(...size),material),name,parent,xyz);}
function cyl(parent,name,xyz,r,h,material,axis="z",sides=40){
 const o=detail(new T.Mesh(new T.CylinderGeometry(r,r,h,sides),material),name,parent,xyz);
 if(axis==="z")o.rotation.x=Math.PI/2;else if(axis==="x")o.rotation.z=Math.PI/2;return o;
}
function ring(parent,name,xyz,r,t,material,axis="z"){
 const o=detail(new T.Mesh(new T.TorusGeometry(r,t,12,72),material),name,parent,xyz);
 if(axis==="x")o.rotation.y=Math.PI/2;else if(axis==="y")o.rotation.x=Math.PI/2;return o;
}
function group(parent,name,xyz=[0,0,0]){return detail(new T.Group(),name,parent,xyz);}
function roundedBox(parent,name,xyz,size,material,radius=.002){
 const [w,h,d]=size,r=Math.min(radius,w/3,h/3),x=-w/2,y=-h/2,s=new T.Shape();
 s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
 const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:6});g.translate(0,0,-d/2);
 return detail(new T.Mesh(g,material),name,parent,xyz);
}
// Plane inscriptions are optional renderer-side textures, never copied artwork.
// Label geometry is not a pick target and does not block the actual face behind it.
function inscription(parent,name,xyz,w,h,lines,makeText){
 if(!makeText)return;
 const tex=makeText(lines,w/h),o=detail(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false})),name,parent,xyz);
 o.userData.visualInscription=true;o.raycast=()=>{};return o;
}
const shapeNames=["furnace","chamber-gauge","vaporizer","vacuum"];
const shapeLabels=["FURNACE","CHAMBER GAUGE","VAPORIZER","VACUUM"];
export function makeExterior(root,get,extra,makeText=null){
 const donor=root.getObjectByName("SCS_PDS2010_LABCOTER2"),cover=get("CHAMBER_PANE");
 if(!donor||extra.length!==32)throw Error("Exact donor or compatible detail set unavailable");
 const shell=group(donor,"refined-static-exterior"),coverDetail=group(cover,"refined-static-cover");
 const anchorMap=new Map(),keepMaterial=new Map(),keepVisibility=new Map();
 const addAnchor=(id,o,text)=>{anchorMap.set(id,{object:o,text});return o;};
 const override=(name,material)=>{const o=get(name);keepMaterial.set(o,{original:o.material,refined:material})};
 const hide=(name)=>{const o=get(name);keepVisibility.set(o,o.visible)};
 // Original solid front face is at +302 mm. An inferred shallow tilted
 // surface sits outside it; exact source panel remains inspectable in donor mode.
 const fascia=addAnchor("fascia",group(shell,"static-legacy-fascia",[0,.787,.306]),"Static legacy fascia · inactive");
 fascia.rotation.x=-.106;
 roundedBox(fascia,"fascia-mount",[0,0,0],[.466,.102,.010],m.creamShadow,.004);
 roundedBox(fascia,"fascia-dark-reveal",[0,0,.006],[.455,.094,.004],m.bezel,.003);
 roundedBox(fascia,"fascia-navy-face",[0,0,.009],[.446,.086,.003],m.fascia,.002);
 for(const x of [-.161,.08,.137])box(fascia,"fascia-division-"+x,[x,0,.011],[.001,.082,.0008],m.darkSteel);
 for(let i=0;i<4;i++){
  const x=[-.132,-.070,-.008,.054][i],name=shapeNames[i];
  const unit=addAnchor(name,group(fascia,"static-controller-"+name,[x,.013,.012]),shapeLabels[i]+" · static");
  roundedBox(unit,name+"-recess",[0,0,.001],[.055,.046,.004],m.black,.002);
  roundedBox(unit,name+"-housing",[0,0,.005],[.050,.041,.008],m.graphite,.001);
  roundedBox(unit,name+"-screen-bezel",[0,.007,.0095],[.043,.020,.002],m.bezel,.001);
  roundedBox(unit,name+"-blank-screen",[0,.007,.011],[.038,.015,.001],m.screen,.001);
  // No digit segments, values, indicators or settings: blank unpowered face.
  for(let k=0;k<4;k++)roundedBox(unit,name+"-key-"+k,[-.015+k*.010,-.012,.010],[.008,.007,.0025],m.black,.0008);
  inscription(unit,name+"-legend",[0,.029,.012],.058,.009,[shapeLabels[i]],makeText);
 }
 const cap=(name,x,y,r,material,label,collar=m.darkSteel)=>{
  const g=group(fascia,"static-"+name,[x,y,.011]);cyl(g,name+"-bezel",[0,0,0],r+.0025,.0035,collar);
  cyl(g,name+"-base",[0,0,.003],r,.006,m.black);
  cyl(g,name+"-button",[0,0,.007],r*.82,.003,material, "z",48);
  if(name==="emergency-cap")cyl(g,name+"-mushroom",[0,0,.0095],r*.82,.005,material);
  inscription(g,name+"-legend",[0,y<0?-.018:.017,.002],.043,.008,[label],makeText);
  addAnchor(name,g,label+" · static");
 };
 cap("power-cap",-.198,.021,.010,m.white,"POWER");
 cap("emergency-cap",-.198,-.021,.014,m.red,"STOP",m.yellow);
 cap("alarm-cap",.105,.021,.010,m.red,"ALARM");
 cap("start-cap",.105,-.021,.010,m.green,"START / STOP");
 for(const [name,x,label] of [["furnace-gauge",-.101,"FURNACE / GAUGE"],["vaporizer",-.008,"VAPORIZER"],["vacuum",.054,"VACUUM"]]){
  const g=group(fascia,"static-"+name+"-selector",[x,-.026,.013]);
  cyl(g,name+"-selector-ring",[0,0,.001],.010,.003,m.darkSteel);
  cyl(g,name+"-selector-body",[0,0,.004],.008,.006,m.black);
  // Plain neutral no-direction grip; no operating positions depicted.
  roundedBox(g,name+"-selector-grip",[0,0,.008],[.011,.008,.004],m.graphite,.002);
  inscription(g,name+"-selector-legend",[0,-.014,.002],.06,.007,[label],makeText);
 }
 inscription(fascia,"fascia-model-text",[.180,.004,.012],.077,.034,["PDS 2010","LABCOTER 2","STATIC"],makeText);
 // Recess outlines / panels: no duplication of the visible donor lower handle.
 const door=addAnchor("access-door",group(shell,"static-access-door",[0,.312,.304]),"Lower access door · static");
 roundedBox(door,"door-shadow",[0,0,0],[.463,.466,.003],m.reveal,.004);
 roundedBox(door,"door-face",[0,0,.003],[.453,.456,.004],m.cream,.003);
 const latch=addAnchor("latch",group(door,"static-access-latch",[-.179,.128,.0065]),"Lower latch · static");
 roundedBox(latch,"latch-recess",[0,0,0],[.029,.071,.004],m.reveal,.004);
 roundedBox(latch,"latch-body",[0,0,.004],[.022,.064,.006],m.black,.004);
 roundedBox(latch,"latch-grip",[0,.003,.010],[.015,.041,.006],m.graphite,.003);
 // The existing teaching panel occupies y=.545–.645, z=.316. No exterior
 // detail intrudes on that rectangle or tray/panel/holder ray corridor.
 roundedBox(shell,"upper-seam-shadow",[0,.695,.3035],[.463,.079,.002],m.reveal,.003);
 roundedBox(shell,"upper-face",[0,.695,.306],[.453,.071,.003],m.cream,.003);
 const plate=addAnchor("nameplate",group(shell,"static-nameplate",[0,.695,.310]),"SCS PDS 2010 Labcoter 2");
 roundedBox(plate,"nameplate-base",[0,0,-.001],[.207,.036,.0015],m.bezel,.002);
 inscription(plate,"plain-name",[0,0,.0005],.205,.035,["SCS PDS 2010","LABCOTER 2"],makeText);
 // The existing 78 mm rim, 64 mm window, and functional source nodes stay.
 // Inferred perimeter bolts and narrow gasket outside the actual clear aperture.
 const port=get("view_rim").position.clone();
 const lip=group(coverDetail,"static-viewport-lip",[port.x,port.y,.1608]);
 ring(lip,"port-steel-lip",[0,0,0],.0371,.00165,m.metal);
 const gasket=group(coverDetail,"static-viewport-gasket",[port.x,port.y,.1614]);
 ring(gasket,"port-black-gasket",[0,0,0],.0326,.00065,m.gasket);
 for(let k=0;k<8;k++){
  const a=(k+.5)*Math.PI/4,x=.0356*Math.cos(a),y=.0356*Math.sin(a);
  cyl(lip,"inferred-port-bolt-"+k,[x,y,.0007],.0017,.0022,m.darkSteel,"z",6);
 }
 addAnchor("viewport",get("view_window"),"Original viewport · select for visual cutaway");
 // Side loop handles, rounded rectangular silhouette, parented to the same
 // sleeve as source cover. They are visual-only and have no action binding.
 for(const [suffix,sign] of [["left",-1],["right",1]]){
  const loop=group(coverDetail,"static-side-loop-"+suffix,[sign*.145,.157,0]);
  const pts=[[0,-.031,0],[sign*.021,-.031,0],[sign*.030,-.025,0],[sign*.030,.025,0],[sign*.021,.031,0],[0,.031,0]].map(a=>new T.Vector3(...a));
  const curve=new T.CatmullRomCurve3(pts,false,"centripetal");detail(new T.Mesh(new T.TubeGeometry(curve,36,.0031,10,false),m.metal),"loop-tube-"+suffix,loop);
  for(const y of [-.031,.031])cyl(loop,"loop-mount-"+suffix+"-"+y,[sign*.002,y,0],.006,.006,m.darkSteel,"x",24);
 }
 // Compact caster motifs fitted strictly inside the existing 28 mm clearance;
 // not transplanting the taller historical caster or changing floor datum.
 for(const [i,name] of ["trolley_foot","trolley_foot.001","trolley_foot.002","trolley_foot.003"].entries()){
  const f=get(name),g=group(shell,"static-caster-"+(i+1),[f.position.x,.0135,f.position.z]);
  cyl(g,"caster-wheel-"+i,[0,0,0],.0135,.026,m.black,"x",48);
  for(const side of [-1,1]){
   cyl(g,"caster-hub-"+i+"-"+side,[side*.014,0,0],.006,.002,m.darkSteel,"x",24);
   roundedBox(g,"caster-bracket-"+i+"-"+side,[side*.019,.006,0],[.006,.015,.029],m.darkSteel,.0015);
  }
  box(g,"caster-top-"+i,[0,.014,0],[.044,.004,.034],m.darkSteel);
  hide(name);
 }
 const back=group(shell,"static-rear-cover-outline",[0,.545,-.3035]);
 // Restrained inferred seams and fasteners, not new appliance ports/pipes.
 for(const x of [-.236,.236])box(back,"rear-side-seam-"+x,[x,0,-.001],[.002,.583,.002],m.reveal);
 for(const y of [-.291,.291])box(back,"rear-horizontal-seam-"+y,[0,y,-.001],[.472,.002,.002],m.reveal);
 for(const x of [-.226,.226])for(const y of [-.275,.275])cyl(back,"rear-fastener-"+x+"-"+y,[x,y,-.003],.003,.002,m.darkSteel);
 const sideVent=m.reveal.clone();sideVent.flatShading=true;sideVent.polygonOffset=true;sideVent.polygonOffsetFactor=-2;sideVent.polygonOffsetUnits=-2;
 for(const name of ["CABINET_FOOTPRINT","front_door_plate","rear_cover","rear_blank_panel","bottom_apron"])override(name,m.cream);
 for(const name of ["workdeck","chamber_plinth","foot_ring","steel_top_band","secondary_access_cap"])override(name,m.metal);
 override("NOMINAL_CHAMBER",m.steel);override("view_rim",m.metal);override("view_window",m.glass);
 override("rear_secondary_jacket",m.darkSteel);
 for(const n of ["rear_service_louver",...Array.from({length:9},(_,i)=>"rear_service_louver."+String(i+1).padStart(3,"0"))])override(n,m.reveal);
 for(const n of extra)override(n,sideVent);
 for(const n of ["cabinet_handle","control_panel","INACTIVE_SCREEN","DISPLAY_NOTE","model_plate","logo_plate","SCS_badge","view_fastener","CHAMBER_VIEW_HANDLE","handle_foot","handle_foot.001",...["inactive_key",...Array.from({length:7},(_,i)=>"inactive_key."+String(i+1).padStart(3,"0"))]])hide(n);
 let mode="prior";
 const sourceNodes=[shell,coverDetail],oldVents=extra.map(get);
 function setVariant(next){
  if(!VARIANTS.includes(next))throw Error("Unknown exterior variant");
  mode=next;const refined=mode==="refined";
  for(const o of sourceNodes)o.visible=refined;
  for(const o of oldVents)o.visible=mode!=="source";
  for(const [o,x] of keepMaterial)o.material=refined?x.refined:x.original;
  for(const [o,v] of keepVisibility)o.visible=refined?false:v;
  root.updateMatrixWorld(true);
  return mode;
 }
 function visibleBounds(){
  const b=new T.Box3(),temp=new T.Box3();
  root.updateMatrixWorld(true);donor.traverseVisible(o=>{if(o.isMesh&&!o.userData.visualInscription){
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   b.union(temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
  }});
  for(const o of oldVents)if(o.visible){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();b.union(temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));}
  return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()};
 }
 setVariant(mode);
 for(const id of Object.keys(REFINED_PARTS))if(!root.getObjectByName(id))throw Error("Missing authored exterior part "+id);
 return Object.freeze({setVariant,get variant(){return mode},anchors:anchorMap,visibleBounds,detailIds:Object.keys(REFINED_PARTS),shell,coverDetail});
}
// Authored neutral reflection studio, not a measured environment or image.
// Same geometric camera/background/light positions; the refined metal material
// alone adds procedural reflected bands. No photographs or external assets.
export function makeStudio(){
 const w=256,h=128,data=new Uint8Array(w*h*4);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const u=x/w,v=y/h,band=(center,width)=>Math.exp(-Math.pow(Math.min(Math.abs(u-center),1-Math.abs(u-center))/width,4));
  const vertical=Math.sin(Math.PI*v)**.55,level=30+55*(1-v)+150*vertical*(.75*band(.19,.045)+.90*band(.57,.034)+.38*band(.87,.065));
  const i=4*(y*w+x);data[i]=Math.min(255,level*1.02);data[i+1]=Math.min(255,level);data[i+2]=Math.min(255,level*.98);data[i+3]=255;
 }
 const tex=new T.DataTexture(data,w,h,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;return tex;
}
