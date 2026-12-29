// Authored manual-load MLA150 family exterior. Exact source and installed
// donor stay separate; no source photography or OEM art is embedded.
export const EXTERIOR_REV="mla150-manual-load-exterior-v1";
export const EXTERIOR_MODES=Object.freeze(["source","prior","refined"]);
export const REFERENCE_URLS=Object.freeze({
  manual:"https://www.bu.edu/photonics/files/2024/02/User_manual-MLA-150-01613.pdf#page=25",
  right:"https://www.bu.edu/photonics/files/2024/02/User_manual-MLA-150-01613.pdf#page=26",
  nist:"https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-mla150-maskless-aligner",
  kth:"https://www.nanophys.kth.se/nanolab/mla150/outer-box.jpg",
  stanford:"https://snfguide.stanford.edu/guide/equipment/heidelberg-mla-150-heidelberg"
});
const GLYPHS={
 A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',
 D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',
 G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'111/010/010/010/010/010/111',
 J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',
 M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',
 P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',
 S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',
 V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',
 Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
 '0':'01110/10001/10011/10101/11001/10001/01110','1':'010/110/010/010/010/010/111','2':'01110/10001/00001/00010/00100/01000/11111',
 '3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110',
 '6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110',
 '9':'01110/10001/10001/01111/00001/00001/01110','-':'000/000/000/111/000/000/000','/':'00001/00001/00010/00100/01000/10000/10000',
 ' ':'000/000/000/000/000/000/000','·':'0/0/0/1/0/0/0'
};
function bitmapText(T,text){
 const rows=[...text.toUpperCase()].map(c=>(GLYPHS[c]??GLYPHS[' ']).split('/')),unit=3,w=rows.reduce((n,r)=>n+r[0].length+1,0)+1,h=9;
 const bytes=new Uint8Array(w*unit*h*unit*4);let x=1;
 for(const chars of rows){for(let i=0;i<7;i++)for(let j=0;j<chars[i].length;j++)if(chars[i][j]==='1')for(let py=0;py<unit;py++)for(let px=0;px<unit;px++){
   const index=4*((((h-2-i)*unit+py)*w*unit)+(x+j)*unit+px);bytes[index]=bytes[index+1]=bytes[index+2]=bytes[index+3]=255;
 }x+=chars[0].length+1}
 const tex=new T.DataTexture(bytes,w*unit,h*unit,T.RGBAFormat);tex.needsUpdate=true;tex.magFilter=T.NearestFilter;tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;
 return {tex,aspect:w/h};
}
function brushedRoughness(T){
 const w=128,h=32,bytes=new Uint8Array(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   // Directional roughness only: a deterministic fine finish, no photographic texture.
   const k=4*(y*w+x),v=181+Math.round(20*Math.sin(x*2.1)+9*Math.sin(x*.37+y*.11));
   bytes[k]=bytes[k+1]=bytes[k+2]=v;bytes[k+3]=255;
 }
 const tex=new T.DataTexture(bytes,w,h,T.RGBAFormat);tex.needsUpdate=true;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,1);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;return tex;
}
function bevelBox(T,w,h,d,b=.002){
 b=Math.min(b,w*.13,h*.13,d*.24);const x=w/2-b,y=h/2-b,s=new T.Shape();
 s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);s.closePath();
 const depth=d-2*b,g=new T.ExtrudeGeometry(s,{depth,steps:1,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:2,curveSegments:1});
 g.translate(0,0,-depth/2);g.computeBoundingBox();return g;
}
export function visibleHit(ray,root){
 return ray.intersectObject(root,true).find(h=>{for(let p=h.object;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false})??null;
}
export function makeExterior(T,geometry,{priorOnly=[],shared=[]}={}){
 const {root,n,extra}=geometry,source=n("MLA150"),window=n("loading_window"),work=n("electronics_workstation"),cool=n("external_chiller");
 const native=extra.map(n),baseVisibility=native.map(o=>o.visible),replace=[],swap=[],all=[],features=[],targets={};
 const qX=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI/2);
 const qNegX=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-Math.PI/2);
 const qRear=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
 const qFrontCylinder=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),Math.PI/2);
 const qSideCylinder=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 const rough=brushedRoughness(T);
 const mat=(name,color,metalness,roughness,more={})=>new T.MeshStandardMaterial({name,color,metalness,roughness,...more});
 const M={silver:mat("Light satin enclosure / inferred",0xc6c7c5,.27,.47),edge:mat("Satin aluminium edge",0xb2bab8,.42,.31,{roughnessMap:rough}),
  trim:mat("Brushed trim",0x8c9797,.39,.37),red:mat("Source-family red powder coat",0xad1c24,.10,.43),
  shadow:mat("Inset panel edge",0x2e3332,.16,.62),gasket:mat("Dark rubber window seal",0x181916,.03,.8),
  amber:mat("Dark amber inspection glazing / not calibrated",0x39240c,.13,.23,{opacity:.77,transparent:true,depthWrite:false,side:T.DoubleSide}),
  steel:mat("Satin metal face",0xaab5b5,.43,.35,{roughnessMap:rough}),steelDark:mat("Dark machined metal",0x626d6d,.45,.40),
  zinc:mat("Fastener metal",0xc3c9c2,.40,.30),black:mat("Dark polymer recess",0x171d1c,.05,.68),
  graphite:mat("Graphite housing",0x383e3b,.10,.62),display:mat("Unlit screen glass / no readout",0x0c1916,.10,.24),
  key:mat("Keyboard key caps",0x2b2d2a,.03,.64),lamp:mat("Passive inspection-light strip",0x9b8459,.10,.48,{emissive:0x000000}),
  yellow:mat("Safety ring surround",0xc2a436,.14,.42)};
 const group=(parent,name)=>{const g=new T.Group();g.name=name;g.userData.authoredExterior=true;parent.add(g);return g};
 const fixed=group(source,"Authored exterior / fixed casing"),moving=group(window,"Authored exterior / existing moving window"),wk=group(work,"Authored exterior / existing workstation"),ch=group(cool,"Authored exterior / existing chiller");
 function add(p,name,g,m,pos,q){
  const o=new T.Mesh(g,m);o.name="EXT / "+name;o.userData.authoredExterior=true;o.position.fromArray(pos);if(q)o.quaternion.copy(q);p.add(o);all.push(o);return o;
 }
 function box(p,name,pos,w,h,d,m,b=.002,q=null){return add(p,name,bevelBox(T,w,h,d,b),m,pos,q)}
 function disc(p,name,pos,r,d,m,q=qFrontCylinder,segments=32){return add(p,name,new T.CylinderGeometry(r,r,d,segments),m,pos,q)}
 function torus(p,name,pos,r,tube,m,q=null){return add(p,name,new T.TorusGeometry(r,tube,8,48),m,pos,q)}
 function text(p,name,str,pos,h,maxW,color=0x262b29,q=null){
  const {tex,aspect}=bitmapText(T,str),w=Math.min(maxW,h*aspect),o=add(p,name,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,color,side:T.FrontSide}),pos,q);
  o.userData.authoredLegend=str;return o;
 }
 function target(id,node,local=[0,0,0]){targets[id]={node,local};}
 function feature(id,location,basis){features.push(Object.freeze({id,location,basis,qualification:"Authored inferred detail; no physical survey, operation or calibration."}));}
 function replaceBox(name,m,b=.003){
  const old=n(name);if(!old.isMesh||old.parent.name!=="housing")throw Error("Exact housing source mesh absent: "+name);
  replace.push({node:old,visible:old.visible});return box(fixed,name+" rounded enclosure",old.position.toArray(),...old.scale.toArray(),m,b);
 }
 function material(name,m){const o=n(name);if(!o.isMesh)throw Error("Exact source material target absent: "+name);swap.push({node:o,prior:o.material,refined:m});}
 function screw(p,name,pos,r=.005,q=qFrontCylinder){
  const head=disc(p,name,pos,r,.002,M.zinc,q,24);
  for(const end of [-1,1]){
   const cut=new T.Mesh(new T.BoxGeometry(r*1.2,.0005,r*.17),M.shadow);cut.name="EXT / "+name+" slot";cut.userData.authoredExterior=true;
   cut.position.set(0,end*.0011,0);head.add(cut);all.push(cut);
  }return head;
 }
 // Replace only static source casing faces with nominal same-size eased edges.
 // Old meshes remain in the hierarchy and are restored exactly in prior/source.
 for(const name of ["left_side","right_side","rear_panel","upper_fascia","lower_fascia"])replaceBox(name,M.silver,.004);
 for(const name of ["roof","lower_sill","upper_sill","front_corner_-0.6","front_corner_0.6","window_guide_-0.47","window_guide_0.47"])replaceBox(name,M.edge,.003);
 for(const name of ["left_red_strip","right_control_strip"])replaceBox(name,M.red,.002);
 // Fine surrounds and fastener layout observed in manual Fig. 5 and family
 // photographs. The authored fastener offsets are not surveyed dimensions.
 for(const [y,h] of [[1.75,.324],[.43,.719]]){
  for(const x of [-.594,.594])box(fixed,"front fascia side seam",[x,y,.651],.003,h,.0016,M.shadow,.0003);
  for(const Y of [y-h/2,y+h/2])box(fixed,"front fascia horizontal seam",[0,Y,.651],1.19,.003,.0016,M.shadow,.0003);
 }
 for(const x of [-.37,.37])for(const y of [1.619,1.878])screw(fixed,"upper fascia fastener",[x,y,.6528],.0055);
 for(const x of [-.577,.577])for(const y of [.095,.764])screw(fixed,"lower casing fastener (inferred)",[x,y,.6528],.0044);
 const badge=text(fixed,"identity plain text","HEIDELBERG INSTRUMENTS",[-.242,1.79,.652],.039,.62);
 text(fixed,"family model plain text","MLA 150",[.435,1.79,.652],.037,.25);
 target("fascia",badge);feature("fascia","Front enclosure, four upper fasteners and edge reveals","Manual Fig.5 and NIST family illustration / KTH family image");
 // Side/rear narrow removable-panel seams, not invented internal assemblies.
 for(const side of [-1,1]){
  const q=side===1?qX:qNegX,x=side*.6515;
  for(const z of [-.609,.609])box(fixed,"side vertical reveal",[x,1.004,z],.003,1.815,.002,M.trim,.0003,q);
  for(const z of [-.56,.56])for(const y of [.115,1.86])screw(fixed,"side panel fastener",[side*.6528,y,z],.0045,qSideCylinder);
  for(const y of [.087,1.918])box(fixed,"side frame horizontal",[x,y,0],1.22,.010,.0025,M.edge,.0005,q);
 }
 for(const x of [-.585,.585])box(fixed,"rear perimeter reveal",[x,1.005,-.6515],.003,1.82,.002,M.trim,.0003,qRear);
 for(const y of [.088,1.922])box(fixed,"rear frame horizontal",[0,y,-.6515],1.18,.009,.003,M.edge,.0005,qRear);
 const ventFrame=box(fixed,"rear ventilation surround",[0,.32,-.6525],.49,.177,.003,M.shadow,.001,qRear);
 for(let i=0;i<7;i++){
  const old=n("rear_vent_"+i);material(old.name,M.black);
  // Slim outer louver lip, no additional holes or internal airflow model.
  box(fixed,"rear louver lip",[0,old.position.y+.006,-.655],.449,.004,.003,M.steelDark,.0006,qRear);
 }
 for(const x of [.255,.465])for(const y of [.145,.355])screw(fixed,"rear service plate fastener",[x,y,-.6535],.004,qFrontCylinder);
 for(let i=0;i<3;i++){const old=n("utility_port_"+i);material(old.name,M.steel);torus(fixed,"static utility-port rim",[old.position.x,old.position.y,-.678],.014,.0017,M.steel);}
 target("rear",ventFrame,[0,.065,0]);feature("rear","Rear cover, source seven louvers and three passive port motifs","Exact source locations; panel treatment inferred");
 // Window material only plus trim on the original movable parent. Dark amber
 // tint is appearance, not measured spectral transmission or exposure lighting.
 material("amber_glazing",M.amber);for(const x of [-.462,.462])material("window_edge_"+x,M.edge);
 for(const x of [-.451,.451]){
  box(moving,"vertical glazing gasket",[x,1.185,.633],.012,.705,.009,M.gasket,.001);
  box(moving,"vertical satin window bead",[x+(x<0?-.006:.006),1.185,.637],.006,.705,.005,M.edge,.0007);
 }
 for(const y of [.835,1.535]){
  box(moving,"horizontal glazing gasket",[0,y,.633],.912,.012,.009,M.gasket,.001);
  box(moving,"horizontal satin window bead",[0,y+(y<1?-.005:.005),.637],.922,.006,.005,M.edge,.0007);
  for(const x of [-.25,0,.25])screw(moving,"window bead fastener",[x,y,.6398],.003);
 }
 const lamp=box(fixed,"existing chamber inspection-light appearance",[0,1.535,.54],.84,.023,.015,M.lamp,.001);
 feature("window","Original loading-window moving hierarchy, dark amber and thin frame","Manual Fig.5, NIST / KTH family imagery, Stanford actual manual-load photograph");
 // Bezel rings are static, outside the source active faces. The named source
 // buttons are untouched, and each exact surface remains the first active hit.
 torus(fixed,"EMO outer trim",[.54,1.23,.655],.045,.0025,M.steelDark);
 torus(fixed,"EMO ring outer edge",[.54,1.23,.659],.040,.0018,M.yellow);
 for(const y of [.99,.93])torus(fixed,"source control outer bezel",[.54,y,.657],.0175,.0028,M.steel);
 const emoLegend=text(fixed,"EMO physical legend","EMO",[.54,1.287,.6518],.014,.09,0xf0e5d9);
 text(fixed,"Light physical legend","LIGHT",[.54,1.015,.6518],.010,.091,0xf0e5d9);
 text(fixed,"Window physical legend","WINDOW",[.54,.904,.6518],.010,.10,0xf0e5d9);
 const controlScrew=screw(fixed,"operator strip passive fastener",[.54,1.508,.6528],.0045);
 target("operatorTrim",emoLegend);feature("controls","Original EMO, light and window buttons; static outside bezels","Manual Fig.5; no added physical action or actual interlock");
 // Side controller geometry is passive. Original display and reset remain
 // unlit and static; no installed temperature value or reset semantics.
 material("temperature_panel",M.graphite);material("temperature_display",M.display);material("temperature_reset",M.edge);
 for(const z of [.356,.484])box(fixed,"temperature controller vertical bezel",[.6518,1.77,z],.006,.078,.003,M.edge,.0005,qX);
 for(const y of [1.735,1.805])box(fixed,"temperature controller horizontal bezel",[.6518,y,.42],.14,.006,.003,M.edge,.0005,qX);
 torus(fixed,"passive temperature reset bezel",[.657,1.752,.37],.0105,.0017,M.steel,qX);
 const tempTitle=text(fixed,"temperature enclosure legend","TEMP",[.6538,1.825,.424],.012,.12,0x414542,qX);
 text(fixed,"temperature reset legend","RESET",[.6538,1.738,.37],.0075,.045,0xd9ded7,qX);
 target("temperature",tempTitle);feature("temperature","Original passive right upper controller and reset","Manual Fig.6–7; no actual temperature, readout, reset or operating authority");
 // Existing adjustable feet remain; collars meet the old stems and avoid
 // adding unsupported castor/leveling movement or changing cabinet height.
 for(const x of [-.56,.56])for(const z of [-.54,.54]){
  material("leveling_foot_"+x+"_"+z,M.gasket);material("foot_stem_"+x+"_"+z,M.steel);
  disc(fixed,"hex foot stem collar",[x,.049,z],.019,.012,M.steelDark,new T.Quaternion(),6);
  disc(fixed,"thin leveling washer",[x,.041,z],.024,.004,M.steel,new T.Quaternion(),36);
 }
 feature("feet","Four exact source feet, inferred collars","Manual Fig.5 and KTH family image; no measured floor mounting");
 // Passive material finish on the exact existing working area and the
 // twenty already-reviewed detail meshes, no new optical train or rail geometry.
 for(const name of ["main_unit_plate","interior_back","interior_floor","exposure_optics","operator_panel"])material(name,M.graphite);
 for(const name of ["stage_rail_-0.32","stage_rail_0.23","cross_stage","vacuum_chuck","pneumatic_clamp_-0.14","pneumatic_clamp_0.14","write_head"])material(name,M.steel);
 for(const o of native)if(o.isMesh&&!swap.some(s=>s.node===o))swap.push({node:o,prior:o.material,refined:/groove/.test(o.name)?M.steelDark:M.steel});
 feature("working-area","Original stage, source optics and twenty existing nonduplicate detail meshes","Exact prior candidate geometry and material-only treatment; inspection illumination is not laser emission");
 // Existing workstation placement is authored and remains unchanged.
 for(const name of ["rack","rack_front","desktop","keyboard","mouse","monitor_column","monitor_1.17","monitor_1.5"])material(name,name==="desktop"?M.edge:name==="rack"?M.graphite:M.black);
 for(const x of [-.273,.273])box(wk,"rack side fascia seam",[x,.47,.347],.006,.79,.004,M.edge,.001);
 for(const y of [.071,.869])box(wk,"rack horizontal fascia seam",[0,y,.347],.546,.006,.004,M.edge,.001);
 for(let i=0;i<15;i++){
  const o=n("rack_vent_"+i);material(o.name,M.steelDark);box(wk,"rack source vent thin outer lip "+i,[0,o.position.y+.004,.350],.45,.003,.003,M.edge,.0004);
 }
 for(const x of [-.244,.244])for(const y of [.105,.84])screw(wk,"rack face fastener",[x,y,.350],.004);
 for(const y of [1.17,1.5]){
  material("display_"+y,M.display);
  // Exact teaching plane ±.28 × ±.14 stays entirely clear.
  for(const x of [-.291,.291])box(wk,"monitor outer vertical bezel",[x,y,-.060],.012,.313,.008,M.graphite,.001);
  for(const Y of [y-.152,y+.152])box(wk,"monitor outer horizontal bezel",[0,Y,-.060],.58,.012,.008,M.graphite,.001);
  for(const x of [.245,.263])disc(wk,"monitor inactive indicator",[x,y-.153,-.054],.0025,.001,M.steelDark);
 }
 // Inactive keyboard caps, all within original keyboard footprint and off
 // source transfer tray/coupon. No virtual OS, telemetry or physical command.
 for(let row=0;row<5;row++)for(let col=0;col<14;col++){
  if(row===0&&col>=4&&col<=9)continue;
  box(wk,"keyboard passive cap",[(col-6.5)*.025,.971,.22+(row-2)*.025],.022,.005,.021,M.key,.0007);
 }
 box(wk,"keyboard passive spacebar",[0,.971,.17],.145,.005,.021,M.key,.0007);
 target("workstation",wk.getObjectByName("EXT / rack source vent thin outer lip 14"));feature("workstation","Source rack, monitor bezels, inactive caps","Manual equipment arrangement, existing source placement; no OS or powered auxiliary");
 // Existing separate source chiller gets only casing, louvers and blank face.
 material("chiller_shell",M.silver);material("chiller_display",M.display);
 for(const x of [-.232,.232])box(ch,"chiller face seam",[x,.37,.273],.004,.64,.0025,M.trim,.0005);
 for(const z of [-.244,.244])for(const y of [.055,.68])screw(ch,"chiller passive panel fastener",[z*.88,y,.2745],.0037);
 for(let i=0;i<13;i++){
  const o=n("chiller_grille_"+i);material(o.name,M.black);box(ch,"chiller original louver rim",[0,o.position.y+.006,.280],.38,.004,.004,M.steelDark,.0007);
 }
 for(const x of [.031,.189])box(ch,"chiller screen vertical edge",[x,.62,.280],.006,.048,.006,M.graphite,.0008);
 for(const y of [.594,.646])box(ch,"chiller screen horizontal edge",[.11,y,.280],.16,.005,.006,M.graphite,.0008);
 const chillLabel=text(ch,"blank chiller legend","CHILLER",[-.09,.62,.2738],.024,.17);
 target("chiller",chillLabel);feature("chiller","Original source chiller with passive face and louver rims","Original separate chiller and manual auxiliary class; unknown configuration and no fluid system");
 const priorFlags=priorOnly.map(o=>o.visible),sharedFlags=shared.map(o=>o.visible);
 let mode="prior";
 function setMode(next){
  if(!EXTERIOR_MODES.includes(next))throw Error("Unknown exterior mode");
  mode=next;const refined=mode==="refined",original=mode==="source";
  for(const {node,visible} of replace)node.visible=refined?false:visible;
  for(const {node,prior,refined:material} of swap)node.material=refined?material:prior;
  native.forEach((o,i)=>o.visible=!original&&baseVisibility[i]);
  priorOnly.forEach((o,i)=>o.visible=!original&&priorFlags[i]&&!(refined&&o.name==="authored_prior_nameplate"));
  shared.forEach((o,i)=>o.visible=sharedFlags[i]);
  for(const g of [fixed,moving,wk,ch])g.visible=refined;
  root.updateMatrixWorld(true);return mode;
 }
 function setLight(active){M.lamp.emissive.setHex(active?0x8b5928:0x000000);M.lamp.emissiveIntensity=active?1.1:0;}
 function summary(){return {revision:EXTERIOR_REV,mode,meshes:all.length,triangles:all.reduce((sum,o)=>sum+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),
  replacements:replace.map(({node})=>({name:node.name,visible:node.visible})),materials:swap.map(({node,prior,refined})=>({name:node.name,prior:prior.name,authored:refined.name,active:node.material.name})),
  native:extra.map((name,i)=>({name,visible:native[i].visible})),features,sourceGeometryUnchanged:true};}
 setMode("refined");
 return Object.freeze({setMode,setLight,summary,targets,groups:[fixed,moving,wk,ch],get mode(){return mode}});
}
