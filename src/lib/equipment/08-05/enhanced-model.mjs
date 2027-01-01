// Source-grounded open-deck reconstruction distinct from both immutable legacy GLBs.
// World coordinates in nominal metres, inherited from the original authored donor.
// All dimensional details are inferred, not OEM CAD or measured travel.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const entries=[
[1000,'Open-deck cabinet','Davis photo: off-white lower housing and accessible exterior panel. Panel thickness, seams and fastener coordinates inferred.','front'],
[1001,'Base and leveling supports','Davis photo and manufacturer brochure p.1: low cabinet support/feet. Exact supports and material unknown.','whole'],
[1002,'Cabinet right service recess','Davis photo: dark right-side service opening and cable routing. Only outer surround and unassigned visible caps; no inferred internal electronics.','side'],
[1003,'Front control plate','Davis photo: inclined light fascia and a prominent red cap, small controls. All switches unassigned, inert.','front'],
[1004,'Open perimeter support frame','Davis photo: upright outer framing and upper span; no claimed enclosure/interlock. Extrusion cross-sections and fastening inferred.','whole'],
[1005,'Optical deck','Davis photo: thick dark raised work platform. Matte graphite/granite-like appearance only; composition and hole pattern unknown.','stage'],
[1006,'Left positioning stack','Davis photo: exposed stacked metal/black assemblies; manufacturer p.3 coupling-engine photograph is a form reference. Exact axes/actuation unknown.','left'],
[1007,'Right positioning stack','Davis photo: exposed right work-area block; separate manufacturer p.3 family module reference. No specific option claimed installed.','right'],
[1008,'Vertical tool support and guides','Davis photo: tall upper tool assembly; manufacturer p.3 stacked guide profile supports a representative rail/carriage construction. Dimensions inferred.','head'],
[1009,'Pickup carriage and inert shaft','Davis institute explicitly identifies pickup tool. Modeled dry inspection displacement only, no contact or calibrated actuation.','head'],
[1010,'Upper camera bracket and objective','Davis description identifies top camera; OEM p.3 camera photo informs representative stepped black/silver barrel and lens ring, not exact installed optic.','head'],
[1011,'Lower camera and opaque mount','Davis description identifies bottom camera. Visible housing/optic surrogate only; placement and optics inferred, no simulated images.','stage'],
[1012,'Central carrier slide and holder','Davis photo: raised central work area, OEM p.3 fixture base form reference. Inert holder geometry and inspection displacement inferred.','stage'],
[1013,'Inert witness coupon','Added fictional display specimen on carrier. Single same-object identity survives local carrier preview; no real material, bonding, processing or sample transport.','coupon'],
[1014,'Visible work-area cable routing','Davis photo: prominent looping dark cable, loose lines and upper loops. Representative routing only, no connector assignment or live connections.','stage'],
[1015,'Two display housings','Davis photo: two adjacent dark, separate front monitor bezels. Blank review screens; no firmware or replica machine interface.','console'],
[1016,'Keyboard and pointing device','Davis photo: keyboard and mouse on projecting tray. Individual key geometry inferred, no electrical/command semantics.','console'],
[1017,'Console column and wheeled base','Davis photo: separate narrow stand, floor legs and casters. Exact count/joints/dimensions inferred.','console'],
[1018,'Console service cable loops','Davis photo: exposed cables descending from monitor/stand to floor. Cable geometry only; no electrical path or protocol asserted.','console'],
[1019,'Inspection identity plate','Plain descriptive FL-300 label added for identification; not a reproduction of the OEM control legend.','front'],
];
export const enhancedParts=Object.freeze(entries.map(([index,label,note,view])=>Object.freeze({index,id:String(index),label,note,view})));
export const enhancedPreview=Object.freeze({pickupInspectionM:.035,carrierInspectionM:.018,minimumNominalGapM:.020});
const color=(rgb,metalness=0,roughness=.45)=>new T.MeshStandardMaterial({color:rgb,metalness,roughness});
const palette={
 powder:[0xe4e2d9,.09,.48],powderSide:[0xd4d2c6,.10,.49],edge:[0xbab9af,.16,.47],seam:[0x373a3b,.16,.48],
 aluminum:[0xb5bdc2,.66,.31],steel:[0x85919a,.75,.31],polished:[0xcbd1d0,.82,.23],darkMetal:[0x242a30,.50,.37],
 graphite:[0x222428,.13,.69],deck:[0x242629,.11,.74],rubber:[0x17191b,.08,.73],black:[0x151a20,.34,.36],
 screen:[0x111b24,.26,.25],screenTrim:[0x31373a,.14,.48],plastic:[0x3b3e42,.08,.55],key:[0x24282c,.07,.54],
 ivory:[0xd8d8ce,.08,.51],red:[0xb92d24,.10,.40],gold:[0xa58b4a,.68,.35],lens:[0x293e4a,.55,.16],
 lensDark:[0x12252e,.43,.18],wire:[0x1a1c20,.07,.60],wireLight:[0xada89d,.05,.61],coupon:[0x527e87,.35,.42],
};
export function createEnhancedModel(){
 const scene=new T.Group();scene.name='FL300 / Davis-photo-informed open-deck reconstruction';
 const nodes=new Map(),owners=new Map(),materials=new Map();
 for(const p of enhancedParts){const g=new T.Group();g.name=p.label;g.userData={partId:p.id,evidence:p.note};scene.add(g);nodes.set(p.index,g)}
 const mat=k=>{if(!materials.has(k)){const m=color(...palette[k]);m.name=k;materials.set(k,m)}return materials.get(k)};
 const G=id=>nodes.get(id);
 function mesh(id,name,g,p,k,q=null,parent=null){const m=new T.Mesh(g,mat(k));m.name=String(id)+' / '+name;m.position.set(...p);if(q)m.rotation.set(...q);(parent||G(id)).add(m);m.userData={partId:String(id),materialClass:k};owners.set(m,String(id));return m}
 function B(id,n,p,d,k='aluminum',r=.002,rot=null,parent=null){
  r=Math.min(r,...d.map(v=>v*.22));return mesh(id,n,r>0?new RoundedBoxGeometry(...d,1,r):new T.BoxGeometry(...d),p,k,rot,parent)
 }
 function C(id,n,p,rad,len,k='steel',ax='y',rad2=rad,z=28,parent=null){let rot=ax==='x'?[0,0,-Math.PI/2]:ax==='z'?[Math.PI/2,0,0]:null;
  return mesh(id,n,new T.CylinderGeometry(rad,rad2,len,z,1,false),p,k,rot,parent)
 }
 function ring(id,n,p,r,t,k='black',ax='y',parent=null){const q=ax==='y'?[Math.PI/2,0,0]:ax==='x'?[0,Math.PI/2,0]:null;
  return mesh(id,n,new T.TorusGeometry(r,t,8,32),p,k,q,parent)
 }
 function tube(id,n,pts,r,k='wire',segments=48,parent=null){const curve=new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)));
  return mesh(id,n,new T.TubeGeometry(curve,segments,r,9,false),[0,0,0],k,null,parent)
 }
 function line(id,n,a,b,width,k='steel',parent=null){const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u),m=mesh(id,n,new T.CylinderGeometry(width,width,d.length(),10),u.add(v).multiplyScalar(.5).toArray(),k,null,parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
 function bolt(id,n,p,r=.005,ax='y',parent=null){
  C(id,n+' head',p,r,r*.38,'steel',ax,r,12,parent);
  const delta=ax==='y'?[0,r*.22,0]:ax==='x'?[r*.22,0,0]:[0,0,r*.22];const q=p.map((v,i)=>v+delta[i]);
  C(id,n+' recessed socket',q,r*.42,r*.08,'black',ax,r*.42,6,parent)
 }
 // Cabinet, seam relief, visible access panels. No interior electronic volume.
 B(1000,'Folded powder-coat cabinet body',[0,.478,0],[.942,.776,.764],'powder',.010);
 B(1000,'Front panel shadow recess',[0,.476,.384],[.914,.681,.012],'seam',.003);
 B(1000,'Wide front removable access panel',[0,.479,.394],[.880,.644,.020],'powder',.006);
 B(1000,'Bottom plinth front return',[0,.099,.382],[.928,.072,.026],'powderSide',.005);
 B(1000,'Front recessed pull pocket',[.331,.521,.407],[.035,.116,.006],'seam',.003);
 B(1000,'Front pull metal insert',[.331,.520,.413],[.017,.087,.012],'steel',.003);
 for(const x of [-.404,.404])for(const y of [.191,.767])bolt(1000,'Access panel cap '+x+' '+y,[x,y,.407],.007,'z');
 B(1000,'Left side outer panel',[-.476,.49,0],[.014,.670,.719],'powderSide',.004);
 B(1000,'Rear cover plate',[0,.491,-.386],[.898,.670,.016],'powderSide',.004);
 for(const x of [-.399,.399])for(const y of [.191,.788])bolt(1000,'Rear plate cap '+x+' '+y,[x,y,-.399],.005,'z');
 // Foot/pedestal geometry remains external.
 B(1001,'Dark lower structural plinth',[0,.077,0],[.900,.045,.732],'darkMetal',.006);
 for(const x of [-.382,.382])for(const z of [-.302,.302]){
  C(1001,'Leveling socket '+x+' '+z,[x,.053,z],.022,.048,'steel');
  C(1001,'Elastomer foot '+x+' '+z,[x,.016,z],.041,.027,'rubber');
 }
 // Right-side service recess from photo: outer geometry only.
 B(1002,'Right access panel shadow',[.474,.475,-.006],[.012,.662,.724],'seam',.003);
 B(1002,'Right panel upper plate',[.484,.704,0],[.019,.178,.719],'powderSide',.005);
 B(1002,'Right panel lower plate',[.484,.218,0],[.019,.153,.719],'powderSide',.005);
 for(const z of [-.345,.345])B(1002,'Right outer service upright '+z,[.484,.463,z],[.019,.392,.035],'powder',.003);
 B(1002,'Opaque service recess back',[.480,.470,-.025],[.012,.305,.480],'black',.002);
 B(1002,'Unassigned visible connector panel',[.497,.568,.142],[.028,.125,.178],'darkMetal',.003);
 for(let i=0;i<3;i++){C(1002,'Unassigned outer circular cap '+i,[.515,.606-i*.034,.142],.011,.010,'steel','x',.011,20);C(1002,'Outer cap center '+i,[.521,.606-i*.034,.142],.005,.004,'rubber','x',.005,12)}
 B(1002,'Visible lower side trim rail',[.489,.303,0],[.016,.024,.673],'aluminum',.003);
 // Inclined independent unpowered control face. Rotation applied to whole fascia.
 const fascia=new T.Group();fascia.name='Inclined fascia local assembly';fascia.position.set(0,.885,.397);fascia.rotation.x=-.24;G(1003).add(fascia);
 B(1003,'Painted control fascia',[0,0,0],[.912,.092,.026],'powder',.005,null,fascia);
 for(const [i,x] of [-.357,-.275,-.184,-.095,.055,.140,.235].entries()){
  C(1003,'Unassigned switch ring '+i,[x,.002,.018],.010,.012,'steel','z',.010,20,fascia);
  C(1003,'Unassigned inert switch cap '+i,[x,.002,.026],.007,.010,i%3===0?'ivory':'black','z',.007,20,fascia);
  B(1003,'Unassigned legend strip '+i,[x,-.024,.015],[.026,.004,.002],'seam',0,null,fascia);
 }
 C(1003,'Red cap dark collar',[.364,.004,.023],.025,.017,'black','z',.025,32,fascia);
 C(1003,'Red mushroom cap stalk',[.364,.004,.039],.015,.021,'red','z',.015,32,fascia);
 C(1003,'Prominent inert red mushroom cap',[.364,.004,.054],.026,.016,'red','z',.021,32,fascia);
 // Plain descriptive identity plate. Stroke geometry, not copied OEM art.
 const identity=G(1019);B(1019,'Identification badge recess',[-.142,.749,.407],[.207,.041,.003],'darkMetal',.003);
 const glyphs={F:[[0,0,0,1],[0,1,.72,1],[0,.55,.57,.55]],L:[[0,1,0,0],[0,0,.72,0]],'-':[[0,.5,.72,.5]],3:[[0,1,.72,1],[.72,1,.72,0],[0,.5,.72,.5],[0,0,.72,0]],0:[[0,0,0,1],[0,1,.72,1],[.72,1,.72,0],[.72,0,0,0]]};
 for(const [i,ch] of [...'FL-300'].entries())for(const [j,[a,b,c,d]]of glyphs[ch].entries())line(1019,'FL-300 identity '+i+' '+j,[-.231+i*.031+a*.027,.736+b*.026,.411],[-.231+i*.031+c*.027,.736+d*.026,.411],.0015,'ivory');
 // Open outer perimeter frame, no fictitious enclosed guard.
 for(const x of [-.438,.438])for(const z of [-.330]){
  B(1004,'Satin structural upright '+x,[x,1.313,z],[.045,.754,.047],'aluminum',.003);
  B(1004,'Inferred extrusion seam '+x,[x,1.313,z+.025],[.006,.694,.002],'seam',.001);
  B(1004,'Upright foot plate '+x,[x,.983,z],[.079,.014,.080],'steel',.002);
  for(const a of [-.024,.024])bolt(1004,'Upright mounting bolt '+x+' '+a,[x+a,.992,z+.022],.005,'y');
  B(1004,'Upper edge rail '+x,[x,1.675,.008],[.046,.042,.705],'aluminum',.003);
  B(1004,'Upper rail dark seam '+x,[x,1.652,.008],[.006,.002,.650],'seam',0);
 }
 for(const z of [-.323,.333]){B(1004,'Upper horizontal span '+z,[0,1.675,z],[.922,.043,.048],'aluminum',.003);B(1004,'Upper span inset channel '+z,[0,1.650,z],[.862,.003,.007],'seam',0)}
 // Dark thick deck and independent finite inferred bolt/slot detail.
 B(1005,'Raised dark optical work platform',[0,.948,.001],[.956,.082,.778],'deck',.006);
 B(1005,'Front optical platform lower seam',[0,.911,.388],[.926,.008,.006],'black',.002);
 B(1005,'Central exposed optical mounting plate',[0,.997,.025],[.698,.022,.585],'graphite',.003);
 for(const x of [-.32,-.24,-.16,-.08,0,.08,.16,.24,.32])for(const z of [-.23,-.15,-.07,.01,.09,.17,.25]){
  if(z>.16||Math.abs(x)>.30)C(1005,'Representative mounting socket '+x+' '+z,[x,1.009,z],.0045,.002,'black','y',.0045,12);
 }
 // Two distinct compact stacked positioning assemblies. Rails, carriage and bolts are
 // visible representative family morphology, not exact kinematics or fitted axes.
 function positioner(id,x,flip){
  B(id,'Dark fixed staging base',[x,1.021,-.036],[.218,.029,.334],'darkMetal',.004);
  B(id,'Satin base mounting plate',[x,1.044,-.036],[.198,.018,.310],'aluminum',.003);
  for(const a of [-.073,.073])for(const z of [-.148,.087])bolt(id,'Base anchor '+a+' '+z,[x+a,1.055,z],.006);
  for(const a of [-.078,.078]){
   B(id,'Long exposed guide rail '+a,[x+a,1.064,-.034],[.019,.025,.272],'steel',.002);
   B(id,'Guide rail polished running land '+a,[x+a,1.0775,-.034],[.011,.004,.263],'polished',.001);
   for(const z of [-.149,.082])B(id,'Guide block '+a+' '+z,[x+a,1.091,z],[.034,.026,.042],'darkMetal',.002);
  }
  B(id,'Lower slide block',[x,1.101,-.046],[.165,.043,.206],'black',.005);
  B(id,'Brushed moving saddle plate',[x,1.131,-.041],[.186,.018,.183],'aluminum',.003);
  for(const zz of [-.103,.029]){
   B(id,'Cross-axis visible guide '+zz,[x,1.144,zz],[.162,.013,.016],'steel',.002);
   for(const dx of [-.05,.05])bolt(id,'Cross guide cap '+dx+' '+zz,[x+dx,1.153,zz],.004);
  }
  B(id,'Upper black precision module',[x,1.181,-.039],[.139,.070,.155],'darkMetal',.004);
  B(id,'Upper stage steel cap',[x,1.223,-.039],[.144,.016,.156],'aluminum',.003);
  B(id,'Stage external motor-shaped housing',[x+flip*.061,1.185,-.129],[.079,.076,.057],'black',.004);
  for(let i=0;i<4;i++)B(id,'Motor casing heat-rib form '+i,[x+flip*.061,1.213-i*.013,-.160],[.071,.005,.008],'steel',.001);
  C(id,'Representative exposed front shaft',[x,1.184,.052],.008,.055,'polished','z');
  C(id,'Stationary external end collar',[x,1.184,.079],.015,.013,'darkMetal','z',.015,24);
  for(const dx of [-.055,.055])for(const zz of [-.093,.017])bolt(id,'Upper plate screw '+dx+' '+zz,[x+dx,1.233,zz],.004);
  B(id,'Stage inward adapter block',[x-flip*.073,1.235,.036],[.087,.040,.066],'aluminum',.004);
  B(id,'Stage inward passive mounting face',[x-flip*.111,1.252,.067],[.029,.065,.061],'darkMetal',.003);
 }
 positioner(1006,-.238,-1);positioner(1007,.236,1);
 // Davis work area is not bilateral mirror CAD: distinguish a higher left
 // bracket from a lower right side-backed fixture in the representative scene.
 B(1006,'Left raised tool adapter foot',[-.238,1.244,-.023],[.089,.018,.112],'steel',.003);
 B(1006,'Left vertical adapter plate',[-.271,1.290,-.061],[.038,.083,.039],'aluminum',.004);
 B(1006,'Left short upper fixture arm',[-.239,1.324,-.040],[.101,.032,.058],'darkMetal',.003);
 for(const y of [1.269,1.304])bolt(1006,'Left exposed bracket cap '+y,[-.250,y,-.061],.004,'x');
 B(1007,'Right lower wide utility fixture plate',[.237,1.241,-.015],[.146,.019,.127],'steel',.003);
 B(1007,'Right low slotted side block',[.283,1.258,.031],[.064,.034,.067],'darkMetal',.003);
 for(const x of [.254,.305])bolt(1007,'Right fixture shoulder screw '+x,[x,1.277,.031],.004,'y');
 // Distinct vertical assembly on dark rear bed. No inaccessible internal mechanics.
 B(1008,'Rear vertical support foot',[.002,1.018,-.220],[.205,.043,.179],'darkMetal',.004);
 B(1008,'Tower lower mounting block',[.002,1.081,-.218],[.170,.099,.145],'aluminum',.004);
 B(1008,'Vertical tower extrusion',[.002,1.303,-.208],[.150,.410,.112],'aluminum',.004);
 B(1008,'Vertical tower front running face',[.002,1.306,-.148],[.130,.387,.012],'darkMetal',.003);
 for(const x of [-.046,.050]){
  B(1008,'Exposed vertical guide rail '+x,[x,1.299,-.135],[.021,.343,.019],'steel',.002);
  B(1008,'Polished guide face '+x,[x,1.299,-.124],[.012,.335,.003],'polished',.001);
  for(const y of [1.153,1.299,1.445])bolt(1008,'Guide bearing plate screw '+x+' '+y,[x,y,-.121],.004,'z');
 }
 B(1008,'Tower top manifold-shaped cover',[.002,1.519,-.205],[.171,.028,.130],'darkMetal',.004);
 for(const x of [-.060,.064])bolt(1008,'Tower top cap screw '+x,[x,1.535,-.205],.005);
 // Pickup mesh travels as one named owner group; independent carrier below retains coupon.
 const pick=G(1009);pick.position.set(.002,1.344,-.117);
 for(const x of [-.048,.048])B(1009,'Vertical travelling saddle bearing '+x,[x,0,.012],[.037,.073,.033],'darkMetal',.004,null,pick);
 B(1009,'Travelling metal carriage plate',[0,0,.029],[.130,.092,.026],'aluminum',.003,null,pick);
 B(1009,'Tool cantilever mounting arm',[0,-.002,.121],[.078,.065,.176],'aluminum',.004,null,pick);
 B(1009,'Cantilever dark front collar',[0,-.016,.191],[.069,.068,.063],'darkMetal',.004,null,pick);
 C(1009,'Pickup upper motor-shaped head',[0,-.041,.247],.028,.071,'darkMetal','y',.028,28,pick);
 C(1009,'Pickup steel mounting sleeve',[0,-.092,.247],.016,.032,'polished','y',.016,24,pick);
 C(1009,'Inert pickup shaft',[0,-.151,.247],.007,.087,'polished','y',.007,24,pick);
 C(1009,'Inert pickup tip',[0,-.203,.247],.004,.017,'black','y',.0025,20,pick);
 for(const x of [-.046,.046])for(const y of [-.026,.026])bolt(1009,'Carriage anchor '+x+' '+y,[x,y,.044],.004,'z',pick);
 // Documented top camera morphology. The family photo supports stepped/knurled barrel
 // and lower annulus; exact size/location and optical internals are intentionally absent.
 B(1010,'Tower-side camera support bracket',[-.091,1.383,-.138],[.080,.049,.055],'steel',.003);
 B(1010,'Upper view camera fixed support rail',[-.107,1.383,.013],[.036,.047,.332],'steel',.004);
 B(1010,'Upper camera side bracket',[-.107,1.378,.151],[.050,.096,.057],'aluminum',.004);
 B(1010,'Upper camera rectangular housing',[-.107,1.357,.184],[.068,.081,.071],'darkMetal',.006);
 C(1010,'Upper camera upper thread-form shoulder',[-.107,1.304,.184],.031,.035,'black','y',.031,32);
 C(1010,'Upper camera focus-ring form',[-.107,1.278,.184],.034,.029,'darkMetal','y',.034,36);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;B(1010,'Camera focus-grip rib '+i,[-.107+.034*Math.cos(a),1.278,.184+.034*Math.sin(a)],[.005,.025,.004],'black',.001,[0,-a,0]);
 }
 C(1010,'Upper camera polished lower barrel',[-.107,1.244,.184],.026,.043,'polished','y',.026,32);
 C(1010,'Upper camera bottom ring',[-.107,1.215,.184],.041,.019,'black','y',.041,36);
 ring(1010,'Upper camera visible rim',[-.107,1.204,.184],.036,.003,'steel','y');
 C(1010,'Opaque dark objective face',[-.107,1.202,.184],.031,.004,'lensDark','y',.031,40);
 C(1010,'Inset dark blue-reflective objective center',[-.107,1.1995,.184],.020,.0015,'lens','y',.020,32);
 // Bottom camera separately identified, not a calibrated image path.
 B(1011,'Bottom camera external dark mounting block',[.116,1.035,.184],[.090,.050,.086],'darkMetal',.004);
 C(1011,'Lower view short barrel',[.116,1.068,.184],.027,.032,'black','y',.027,28);
 C(1011,'Lower camera steel rim',[.116,1.087,.184],.027,.009,'steel','y',.027,32);
 C(1011,'Lower camera opaque optic surrogate',[.116,1.093,.184],.020,.004,'lensDark','y',.020,32);
 for(const x of [.085,.147])for(const z of [.153,.215])bolt(1011,'Lower mount bolt '+x+' '+z,[x,1.062,z],.004);
 // Central stage rails and a single physically parented inert witness coupon.
 B(1012,'Central holder fixed bed',[0,1.021,.143],[.174,.026,.155],'darkMetal',.003);
 for(const z of [.092,.194]){B(1012,'Central fixed guide '+z,[0,1.039,z],[.151,.012,.025],'steel',.002);B(1012,'Guide polished land '+z,[0,1.046,z],[.145,.003,.020],'polished',.001)}
 const carrier=new T.Group();carrier.name='Inert carrier moving local group';carrier.position.set(0,1.054,.143);G(1012).add(carrier);
 B(1012,'Central removable carrier plate',[0,0,0],[.100,.014,.091],'aluminum',.003,null,carrier);
 B(1012,'Carrier dark specimen recess',[0,.009,0],[.054,.016,.047],'black',.001,null,carrier);
 for(const x of [-.036,.036]){
  B(1012,'Carrier visible profiled side jaw '+x,[x,.011,0],[.018,.016,.068],'steel',.002,null,carrier);
  for(const z of [-.024,.024])bolt(1012,'Carrier jaw cap '+x+' '+z,[x,.020,z],.003,'y',carrier);
 }
 const coupon=G(1013);scene.remove(coupon);carrier.add(coupon);coupon.position.set(0,.018,0);
 B(1013,'Single inert witness coupon',[0,0,0],[.028,.004,.024],'coupon',.0004,null,coupon);
 for(const x of [-.008,0,.008])B(1013,'Witness contrasting visual trace '+x,[x,.0022,0],[.002,.0004,.015],'gold',0,null,coupon);
 // Representative loops and restrained segmented cable track. The loop is not a
 // real electrical schedule; cable routing and sizes are visibly inferred.
 const loops=[
 [[.10,1.52,-.23],[.20,1.54,-.18],[.27,1.46,-.13],[.20,1.36,-.13],[.09,1.36,-.16]],
 [[-.107,1.418,.171],[-.18,1.45,-.01],[-.24,1.40,-.14],[-.28,1.31,-.20],[-.299,1.185,-.165]],
 [[.29,1.23,-.11],[.36,1.30,-.12],[.40,1.24,.02],[.36,1.13,.12],[.26,1.09,.08]],
 [[-.36,1.664,.320],[-.37,1.61,.29],[-.34,1.57,.28],[-.30,1.61,.29],[-.31,1.664,.320]],
 [[-.22,1.66,.31],[-.24,1.61,.28],[-.21,1.58,.28],[-.17,1.61,.29],[-.18,1.66,.31]],
 ];
 for(const [i,p]of loops.entries())tube(1014,'Observed-style visible cable loop '+i,p,i===0?.010:.006,i===1?'wireLight':'wire',36);
 // Generic external strain reliefs at visible cable endpoints, not an
 // assignment of electrical signals, specific ports or actual connections.
 B(1014,'Upper loop exterior cable attachment',[.095,1.519,-.230],[.028,.020,.030],'darkMetal',.003);
 B(1014,'Upper loop lower retention clip',[.086,1.360,-.160],[.026,.018,.023],'darkMetal',.003);
 C(1014,'Upper camera anonymous cable sleeve',[-.107,1.407,.171],.010,.023,'rubber','y',.010,20);
 C(1014,'Left motor external cable sleeve',[-.299,1.185,-.164],.010,.020,'rubber','z',.010,20);
 C(1014,'Right top cable retention collar',[.29,1.226,-.110],.009,.018,'rubber','y',.009,20);
 B(1014,'Right lower cable retention clip',[.260,1.090,.080],[.022,.013,.020],'darkMetal',.003);
 B(1014,'Upper chain source-side support bracket',[.105,1.490,-.195],[.065,.030,.037],'aluminum',.003);
 B(1014,'Upper chain return support bracket',[.110,1.405,-.195],[.137,.025,.035],'aluminum',.003);
 const chain=new T.CatmullRomCurve3([[.135,1.49,-.195],[.252,1.49,-.195],[.310,1.45,-.195],[.283,1.405,-.195],[.173,1.405,-.195]].map(p=>new T.Vector3(...p)));
 mesh(1014,'Continuous external cable carrier dark spine',new T.TubeGeometry(chain,48,.009,10,false),[0,0,0],'black');
 for(let i=0;i<21;i++){const t=i/20,p=chain.getPointAt(t),d=chain.getTangentAt(t),m=B(1014,'Inferred external cable carrier link '+i,p.toArray(),[.021,.023,.032],'black',.002);m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize());mesh(1014,'Cable link pin '+i,new T.CylinderGeometry(.005,.005,.036,12),p.toArray(),'steel',[Math.PI/2,0,0])}
 // Separate real console silhouette: two adjacent dark screens, true individual
 // keycaps, a pointing device and stand. No live machine HMI or control input.
 for(const [i,x]of [.628,.984].entries()){
  B(1015,'Monitor '+i+' rear housing',[x,1.420,.008],[.350,.231,.050],'black',.008);
  B(1015,'Monitor '+i+' front outer bezel',[x,1.420,.037],[.349,.230,.014],'screenTrim',.005);
  B(1015,'Monitor '+i+' inset blank dark glass',[x,1.425,.047],[.322,.199,.004],'screen',.002);
  B(1015,'Monitor '+i+' lower bezel lip',[x,1.310,.046],[.340,.010,.006],'black',.002);
  B(1015,'Monitor '+i+' rear mounting boss',[x,1.416,-.023],[.077,.075,.025],'darkMetal',.003);
  for(let j=0;j<7;j++)B(1015,'Monitor '+i+' rear vent '+j,[x-.052+j*.017,1.489,-.0172],[.006,.037,.003],'seam',.0005);
 }
 B(1017,'Console upper crossbeam',[.806,1.400,-.050],[.565,.037,.046],'darkMetal',.004);
 B(1017,'Stand upright outer section',[.806,.737,-.045],[.081,1.235,.092],'aluminum',.005);
 B(1017,'Stand upright front inset',[.806,.737,.005],[.064,1.126,.006],'powderSide',.002);
 B(1017,'Console lower column foot',[.806,.152,-.045],[.111,.143,.142],'darkMetal',.006);
 B(1017,'Console base hub',[.806,.078,-.038],[.174,.060,.155],'aluminum',.005);
 for(const [i,[x,z]]of [[.636,-.224],[.976,-.224],[.626,.193],[.986,.193]].entries()){
  const a=[.806,.071,-.038],b=[x,.059,z];const d=new T.Vector3(...b).sub(new T.Vector3(...a));const m=B(1017,'Stand cast support leg '+i,new T.Vector3(...a).add(new T.Vector3(...b)).multiplyScalar(.5).toArray(),[.062,.033,d.length()],'aluminum',.006);m.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());
  C(1017,'Caster swivel boss '+i,[x,.048,z],.019,.025,'steel','y',.019,20);
  B(1017,'Caster fork '+i,[x,.037,z],[.038,.035,.046],'darkMetal',.004);
  C(1017,'Caster wheel '+i,[x,.023,z],.024,.026,'rubber','x',.024,24);
  C(1017,'Caster visible hub '+i,[x+.014,.023,z],.012,.004,'steel','x',.012,20);
 }
 B(1016,'Projecting rounded keyboard tray',[.804,.997,.113],[.458,.026,.264],'powderSide',.006);
 B(1016,'Keyboard low-profile dark body',[.758,1.018,.119],[.325,.017,.126],'black',.004);
 B(1016,'Keyboard recessed key bed',[.758,1.029,.119],[.311,.005,.113],'plastic',.002);
 // Individual anonymous keycaps, including physically wider space bar and modifiers.
 const lengths=[14,14,13,13,12];for(const [row,n]of lengths.entries()){
  for(let col=0;col<n;col++){
   if(row===4&&col>=3&&col<=7)continue;
   const x=.612+col*.0215+(14-n)*.004,z=.072+row*.023;
   B(1016,'Keyboard keycap '+row+' '+col,[x,1.034,z],[.0185,.007,.0185],row===0?'plastic':'key',.002);
  }
 }
 B(1016,'Keyboard space bar',[.730,1.034,.164],[.103,.007,.0175],'key',.002);
 const mouse=mesh(1016,'Mouse body',new T.SphereGeometry(1,24,12),[.972,1.031,.124],'plastic');mouse.scale.set(.033,.020,.047);
 B(1016,'Mouse upper split',[.972,1.049,.123],[.0014,.002,.030],'seam',.0002);
 C(1016,'Mouse wheel',[.972,1.048,.136],.006,.009,'black','x',.006,16);
 // Passive observed cable descent and floor loops, physically separate from operation.
 for(const [i,x]of [.628,.984].entries())tube(1018,'Monitor harness '+i,[[x,1.416,-.035],[x,1.296,-.071],[.806+(i? .038:-.038),1.255,-.093],[.806+(i?.038:-.038),.912,-.105],[.806,.338,-.109],[.824,.151,-.103]],.004,'wire',38);
 tube(1018,'Keyboard cord visible route',[[.757,1.025,.066],[.754,.991,.005],[.792,.932,-.045],[.797,.697,-.100]],.003,'wire',28);
 B(1018,'Stand lower cable retention bracket',[.805,.173,-.108],[.033,.041,.019],'darkMetal',.003);
 C(1018,'Cabinet outer cable pass-through grommet',[.491,.43,.150],.012,.022,'rubber','x',.012,24);
 tube(1018,'Separation floor cable loop',[[.805,.170,-.113],[.807,.050,-.146],[.92,.012,-.224],[1.10,.012,-.104],[1.066,.012,.126],[.886,.012,.136],[.717,.012,.034],[.550,.012,.035],[.503,.052,.098],[.496,.43,.15]],.006,'wire',72);
 scene.updateMatrixWorld(true);
 return {scene,nodes,owners,carrier,pickup:pick,coupon,poses:{pickup:false,carrier:false}};
}
export function previewEnhanced(record,pickup,carrier){
 if(!record||typeof pickup!=='boolean'||typeof carrier!=='boolean'||!record.pickup||!record.carrier||!record.coupon||record.coupon.parent!==record.carrier)return false;
 record.pickup.position.y=1.344-(pickup?enhancedPreview.pickupInspectionM:0);
 record.carrier.position.x=carrier?enhancedPreview.carrierInspectionM:0;
 record.poses.pickup=pickup;record.poses.carrier=carrier;record.scene.updateMatrixWorld(true);return true
}
export const enhancedViews=Object.freeze({
 whole:[[1.29,1.66,2.72],[.24,.90,.02]],
 front:[[.22,1.36,2.65],[0,.87,0]],
 stage:[[.48,1.68,1.03],[0,1.16,.05]],
 head:[[.32,1.48,.77],[.015,1.18,.115]],
 console:[[1.72,1.64,1.37],[.8,.83,.02]],
 rear:[[.57,1.46,-2.55],[0,.87,0]],
 side:[[2.18,1.35,-1.57],[.45,.64,-.025]],
 left:[[-.65,1.57,.75],[-.23,1.15,-.015]],
 right:[[.65,1.57,.75],[.23,1.15,-.015]],
 coupon:[[.37,1.34,.58],[0,1.07,.14]]
});
export const enhancedBounds=Object.freeze({
 whole:[[-.49,-.002,-.41],[1.162,1.709,.465]],front:[[-.49,-.002,-.41],[.49,1.709,.465]],
 stage:[[-.36,.94,-.31],[.36,1.54,.25]],head:[[-.17,1.08,-.25],[.085,1.54,.22]],
 console:[[.45,-.002,-.25],[1.158,1.54,.254]],rear:[[-.49,-.002,-.41],[.49,1.709,.419]],
 side:[[.43,.07,-.39],[.52,.91,.39]],left:[[-.36,1.0,-.21],[-.11,1.35,.12]],right:[[.11,1.0,-.21],[.36,1.29,.12]],coupon:[[-.09,1.02,.067],[.09,1.11,.22]]
});
export function enhancedViewPlan(view,aspect){if(!Number.isFinite(aspect)||aspect<=0||!Object.hasOwn(enhancedViews,view))return null;const [position,target]=enhancedViews[view],box=enhancedBounds[view],cam=new T.PerspectiveCamera(40,aspect,.006,15);cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tan=0;for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){const p=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),depth=-p.z;if(depth<=0)return null;tan=Math.max(tan,Math.abs(p.x)/(aspect*depth),Math.abs(p.y)/depth)}return {position:[...position],target:[...target],fov:Math.max(40,T.MathUtils.radToDeg(2*Math.atan(tan/.88)))}}

// Select a real visible owner surface, rather than an occluded group-box center.
// Precomputed local geometry samples are transformed on each current pose.
const anchorSamples=new WeakMap();
function sampleVertices(g){
 if(anchorSamples.has(g))return anchorSamples.get(g);
 const a=g.attributes.position,ix=g.index,n=ix?ix.count:a.count,tri=Math.floor(n/3),points=[];
 const box=g.boundingBox|| (g.computeBoundingBox(),g.boundingBox);
 points.push(box.getCenter(new T.Vector3()));
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])points.push(new T.Vector3(x,y,z));
 const stride=Math.max(1,Math.floor(tri/12));
 for(let i=0;i<tri;i+=stride){const p=new T.Vector3();for(let j=0;j<3;j++)p.add(new T.Vector3().fromBufferAttribute(a,ix?ix.getX(3*i+j):3*i+j));points.push(p.multiplyScalar(1/3))}
 anchorSamples.set(g,points);return points;
}
export function visibleEnhancedAnchor(record,id,camera){
 const candidates=[];record.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 for(const [m,owner]of record.owners){if(owner!==String(id)||!m.visible)continue;for(const p of sampleVertices(m.geometry)){
  const world=p.clone().applyMatrix4(m.matrixWorld),q=world.clone().project(camera);if(![q.x,q.y,q.z].every(Number.isFinite)||Math.abs(q.x)>.94||Math.abs(q.y)>.90||Math.abs(q.z)>1)continue;
  candidates.push({q,rank:q.x*q.x+q.y*q.y});
 }}
 candidates.sort((a,b)=>a.rank-b.rank);const r=new T.Raycaster();let used=[];
 for(const {q}of candidates){
  if(used.some(p=>Math.abs(p.x-q.x)<.018&&Math.abs(p.y-q.y)<.018))continue;used.push(q);if(used.length>72)break;
  r.setFromCamera(new T.Vector2(q.x,q.y),camera);const hits=r.intersectObject(record.scene,true);const h=hits.find(h=>h.object.visible);
  if(h&&record.owners.get(h.object)===String(id))return h.point.clone();
 }
 return null;
}
