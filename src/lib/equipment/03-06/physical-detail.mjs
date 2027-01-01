// Veeco CNT Fiji G2: documentary standard exterior, metres. No process or hardware operation.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const SOURCE=Object.freeze({
 brochure:'https://gammadata.se/wp-content/uploads/2024/01/Fiji-G2-product-sheet-2018.pdf',
 facility:'https://nrf.aux.eng.ufl.edu/_files/documents/19305.pdf#page=2',
 familyManual:'https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2025/12/19-29-02503_C-Fiji-G2-Users-Manual_Veeco-ALD.pdf#page=22',
 familyDoor:'https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2025/12/19-29-02503_C-Fiji-G2-Users-Manual_Veeco-ALD.pdf#page=37',
 facilityListing:'https://wcnt.wisc.edu/all-instrumentation/nfc-instrumentation/nfc-fiji-ald/'
});
export const PINS=Object.freeze({
 direct:{url:'/equipment/03-06/fiji-g2-static.glb',bytes:313712,sha:'dbcfec091d438198cdcbcf9490a91b9cfa1f6b9b2fb20587c1633b10e44b75e3'},
 history:{url:'/simulations/crystal-palace/working-models/03-06.glb.gz',bytes:67446,sha:'7d51ef86e6336cf87b60c92899dfd3a6a05491ed7cb78a572cd9f0e069d035c7',rawBytes:134636,rawSha:'dbef6bd5c361453fc0f4db2b13990eafd51256ac212ddf7668d97fe9ff12fb9a'}
});
export const nominal=Object.freeze({width:1.845,depth:.715,height:1.92,deckTop:1.10,loadLockCentre:[.59,1.266,.015]});
const rad=x=>x*Math.PI/180;export const maxDoor=rad(100),zero=Object.freeze({door:0});
export const hingeSpec=Object.freeze({axis:[.59,1.278,-.162],shellTop:1.264,lidBottom:1.264,opening:[.345,.245],lidSize:[.424,.023,.306],pinRadius:.0045,boreRadius:.0053});
export const views=Object.freeze({
 overview:{p:[2.9,2.5,3.65],t:[0,1.03,.015],span:2.55},
 front:{p:[0,1.02,4],t:[0,1.02,0],span:2.30},
 side:{p:[-3.4,1.55,.24],t:[0,1.02,0],span:2.35},
 rear:{p:[-2.5,2.2,-3.35],t:[0,1.03,0],span:2.50},
 controls:{p:[-.18,1.85,1.85],t:[-.59,1.50,.34],span:.89},
 rack:{p:[-.2,1.43,1.45],t:[-.59,.88,.36],span:.76},
 chamber:{p:[1.03,1.94,1.71],t:[.23,1.38,.02],span:1.05},
 door:{p:[1.00,1.88,1.27],t:[.59,1.39,.015],span:.68},
 lid:{p:[1.0,2.25,.86],t:[.59,1.27,.015],span:.68},
 reactor:{p:[.67,1.97,1.31],t:[.045,1.53,.02],span:.95},
 low:{p:[2.0,.38,2.35],t:[0,.20,.02],span:2.15},
 rearDetail:{p:[-1.85,1.25,-2.2],t:[-.27,.72,-.34],span:1.66}
});
export const descriptions=Object.freeze({
 cabinet:'Nominal manufacturer 1845 × 715 × 1920 mm standard frame; white enamel panels and seams in the manufacturer and Florida photographs. Local dimensions are interpreted, not measured.',
 casters:'Observed floor-mounted swivelling wheels. The illustrated fork, axle and supporting plate are mechanically seated passive geometry.',
 tower:'Tall upper cabinet visibly encloses unknown source equipment. No internal gas path, plumbing, or operating mechanism is modeled.',
 display:'Observed secondary display with a blank glass face, inset bezel and attached perimeter. No recipe or status data are displayed.',
 rack:'Observed black electronics rack with seated module fronts, relief controls and indicator lenses. No control acts on equipment.',
 terminal:'Observed laptop on the front drawer. Keyboard, trackpad, screen and support are passive inferred geometry; no system software is represented.',
 controls:'Observed red emergency-stop hardware silhouette. The virtual relief is inert and does not represent safety behavior.',
 reactor:'Observed exposed metallic/opaque jacketed central reactor exterior. Cover shapes, collars and supports are documentary approximations; no internal process assembly is represented.',
 source:'Observed upper enclosed source module and bracket; no electrical, RF, cooling, heating, or plasma components are reproduced.',
 link:'Observed horizontal connection housing between the reactor and right load-lock. Closed, opaque, no functional passage or internal gate represented.',
 load:'Observed rectangular load-lock enclosure and top access door with dark window and handle. The shallow blind display recess is invented and physically separate from any actual loading or chamber geometry.',
 door:'Only the documentary top lid rotates. Hinge position and angular travel are inferred, not OEM dimensions or operating instructions.',
 window:'Opaque dark documentary viewport insert on the moving lid. No actual optical or vacuum function is represented.',
 hinge:'Illustrative hinge knuckles, pin and retaining heads with explicit radial clearance and mechanically seated support.',
 rear:'Rear skin, passive blind recesses and capped cover details are inferred. No service connection, fluid, electrical or port assignment.',
 legend:'Independently typeset source-observed manufacturer/model words or explicit documentary labels; no operational or safety instruction.'
});
export function fit(c,k,aspect){const q=views[k];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid documentary view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;c.position.fromArray(q.p);c.up.set(0,1,0);c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.lookAt(...q.t);c.updateProjectionMatrix();c.updateMatrixWorld(true)}
const colors={ivory:[0xdadbd6,.12,.50],paint:[0xe5e3dd,.10,.46],frame:[0xb6bbb8,.27,.48],steel:[0xaeb8b9,.76,.32],bright:[0xd4d9d8,.64,.28],edge:[0x697578,.60,.42],black:[0x202425,.06,.74],rack:[0x303537,.17,.58],glass:[0x202c31,.06,.27],viewport:[0x162126,.02,.62],darkblue:[0x2c4658,.1,.43],rubber:[0x161a19,.02,.88],jacket:[0xa4aaa7,.12,.77],jacketDark:[0x8a908c,.12,.81],red:[0xb52e29,.11,.40],yellow:[0xe6b92f,.05,.55],green:[0x405c4e,.10,.55],blue:[0x3e6180,.10,.48],amber:[0x83693d,.09,.56],ink:[0x2d3030,.05,.65]};
const Y=new T.Vector3(0,1,0);
export function createPhysical(){
 const root=new T.Group();root.name='Fiji G2 standard enclosure documentary reconstruction';const owners=new Map(),labels=[];
 const mats=Object.fromEntries(Object.entries(colors).map(([k,[color,metalness,roughness]])=>[k,new T.MeshStandardMaterial({name:k,color,metalness,roughness})]));
 function group(n,p=root,at=[0,0,0]){const g=new T.Group();g.name=n;g.position.fromArray(at);p.add(g);return g}
 function mesh(n,k,g,p,at=[0,0,0],mat='steel',action=null){const o=new T.Mesh(g,mats[mat]);o.name=n;o.position.fromArray(at);o.userData.owner=k;if(action)o.userData.action=action;p.add(o);owners.set(o,k);return o}
 function box(n,k,p,at,s,mat='steel',r=0,action=null){return mesh(n,k,r?new RoundedBoxGeometry(...s,2,Math.min(r,...s.map(x=>x*.45))):new T.BoxGeometry(...s),p,at,mat,action)}
 function disc(n,k,p,at,r,h,mat='steel',axis='y',seg=48,r2=r){const o=mesh(n,k,new T.CylinderGeometry(r2,r,h,seg),p,at,mat);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=-Math.PI/2;return o}
 function rod(n,k,p,a,b,r,mat='steel',seg=40){const va=new T.Vector3(...a),vb=new T.Vector3(...b),d=vb.clone().sub(va),o=mesh(n,k,new T.CylinderGeometry(r,r,d.length(),seg),p,va.clone().add(vb).multiplyScalar(.5).toArray(),mat);o.quaternion.setFromUnitVectors(Y,d.normalize());return o}
 function plate(n,k,p,at,w,h,th,holes=[],mat='steel',axis='z',action=null){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();for(const q of holes){const hole=new T.Path();if(q.length===3)hole.absarc(q[0],q[1],q[2],0,Math.PI*2,true);else{const [x,y,a,b]=q;hole.moveTo(x-a/2,y-b/2);hole.lineTo(x-a/2,y+b/2);hole.lineTo(x+a/2,y+b/2);hole.lineTo(x+a/2,y-b/2);hole.closePath()}s.holes.push(hole)}const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:24});g.translate(0,0,-th/2);const o=mesh(n,k,g,p,at,mat,action);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function ring(n,k,p,at,ro,ri,th,mat='steel',axis='y',segments=64){const pos=[],ix=[];for(let j=0;j<4;j++){const rr=j%2===0?ro:ri,z=j<2?-th/2:th/2;for(let i=0;i<segments;i++){const a=i*Math.PI*2/segments;pos.push(rr*Math.cos(a),rr*Math.sin(a),z)}}for(let i=0;i<segments;i++){const j=(i+1)%segments,a=i,b=j,c=i+segments,d=j+segments,e=i+2*segments,f=j+2*segments,g=i+3*segments,h=j+3*segments;ix.push(a,b,f,a,f,e,d,c,g,d,g,h,b,a,c,b,c,d,e,f,h,e,h,g)}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();const o=mesh(n,k,geo,p,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function head(n,k,p,at,axis='z',r=.004){const o=disc(n,k,p,at,r,.004,'bright',axis,12);return o}
 function label(n,p,at,w,h,lines,ink='#2c3030',side=1){const o=mesh(n,'legend',new T.PlaneGeometry(w,h),p,at,'ink');o.material=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});o.userData.decal=true;o.userData.label={lines,ink,bg:null,transparent:true,w:Math.max(160,Math.round(w*2400)),h:Math.max(60,Math.round(h*2400))};if(side<0)o.rotation.y=Math.PI;labels.push({mesh:o,lines,ink,width:o.userData.label.w,height:o.userData.label.h});return o}
 const cab=group('Nominal closed cabinet and floor frame');
 box('Nominal 1845 by 715 floor plinth','cabinet',cab,[0,.119,0],[1.845,.038,.715],'frame',.004);
 for(const x of [-.899,.899])for(const z of [-.334,.334])box('Seated cabinet corner upright '+x+'/'+z,'cabinet',cab,[x,.607,z],[.036,.94,.036],'frame',.002);
 box('Cabinet top cross-deck','cabinet',cab,[0,1.082,0],[1.835,.036,.704],'paint',.003);
 box('Continuous front recess backing','cabinet',cab,[0,.609,.331],[1.803,.943,.018],'frame');
 box('Continuous rear recess backing','cabinet',cab,[0,.609,-.331],[1.803,.943,.018],'frame');
 for(const sx of [-1,1]){
  box('Closed side infill '+sx,'cabinet',cab,[sx*.911,.609,0],[.016,.94,.667],'ivory',.003);
  for(const z of [-.30,.30])for(const y of [.18,.50,.93])head('Side captive fastener '+sx+'/'+z+'/'+y,'cabinet',cab,[sx*.920,y,z],'x',.0036)
 }
 for(const [name,x,w,y,h]of [['Left lower service door',-.59,.606,.365,.442],['Right large closed service door',.309,1.169,.609,.902]]){
  box(name,'cabinet',cab,[x,y,.345],[w,h,.015],'paint',.003);
  for(const dx of [-w/2+.019,w/2-.019])for(const dy of [-h/2+.019,h/2-.019])head(name+' captive screw '+dx+'/'+dy,'cabinet',cab,[x+dx,y+dy,.354],'z',.0038)
 }
 for(const x of [-.894,-.27,.895])box('Front cabinet vertical white seam '+x,'cabinet',cab,[x,.61,.344],[.016,.938,.021],'ivory',.001);
 // Wheel tread rests on floor; fixed fork straddles the axle outside the
 // dual tread envelopes. Top bridge, swivel plate and plinth are seated.
 const castors=group('Four passive floor caster assemblies',cab);
 for(const x of [-.825,.825])for(const z of [-.273,.273]){
  const p=group('Caster '+x+'/'+z,castors,[x,0,z]);
  for(const side of [-1,1]){
   disc('Wheel tread '+side,'casters',p,[side*.019,.038,0],.038,.022,'rubber','x',48);
   disc('Wheel recessed hub '+side,'casters',p,[side*.031,.038,0],.020,.004,'steel','x',32);
   box('Fork side cheek '+side,'casters',p,[side*.037,.061,0],[.006,.052,.042],'steel',.002);
   disc('Axle retaining cap '+side,'casters',p,[side*.041,.038,0],.007,.004,'bright','x',24)
  }
  rod('Continuous seated axle','casters',p,[-.040,.038,0],[.040,.038,0],.005,'steel',24);
  box('Fork top cross bridge','casters',p,[0,.088,0],[.080,.006,.046],'steel',.001);
  disc('Swivel bearing boss','casters',p,[0,.095,0],.028,.010,'edge','y',32);
  box('Seated swivel mount plate','casters',p,[0,.103,0],[.083,.006,.060],'steel',.001);
 }
 const tower=group('Tall closed left cabinet and secondary display');
 box('Upper tower lower closure','tower',tower,[-.594,1.107,-.003],[.652,.020,.685],'frame',.002);
 for(const x of [-.909,-.279])for(const z of [-.334,.327])box('Upper tower corner support '+x+'/'+z,'tower',tower,[x,1.512,z],[.025,.804,.025],'frame',.002);
 box('Upper tower roof','tower',tower,[-.594,1.908,-.003],[.654,.024,.687],'paint',.002);
 for(const [sx,x]of [[-1,-.913],[1,-.275]])box('Closed tower side '+sx,'tower',tower,[x,1.512,-.005],[.013,.783,.667],'ivory',.002);
 box('Upper rear closed cover','tower',tower,[-.594,1.512,-.342],[.623,.783,.012],'ivory',.002);
 box('Upper front door backing','tower',tower,[-.594,1.512,.327],[.627,.783,.012],'frame');
 box('Observed upper access panel fixed','tower',tower,[-.594,1.512,.339],[.605,.765,.014],'paint',.003);
 for(const y of [1.205,1.801]){
  box('Observed fixed upper hinge leaf plate '+y,'tower',tower,[-.293,y,.350],[.036,.054,.009],'steel',.001);
  disc('Upper hinge pin silhouette '+y,'tower',tower,[-.277,y,.357],.0045,.055,'edge','y',24);
  disc('Upper panel circular fastener '+y,'tower',tower,[-.846,y,.348],.012,.005,'steel','z',32);
  disc('Fixed recessed fastener inset '+y,'tower',tower,[-.846,y,.352],.008,.004,'edge','z',24)
 }
 label('Manufacturer observed Veeco words',tower,[-.594,1.830,.347],.220,.110,['Veeco'],'#a72524');
 // Monitor surround has a true rectangular opening, opaque screen face
 // physically seated against the rear inset; no fake GUI or power.
 const disp=group('Fixed secondary blank display',tower,[-.594,1.510,.347]);
 box('Monitor rear mounting plinth','display',disp,[0,0,.005],[.397,.284,.014],'black',.002);
 plate('Secondary monitor true bezel opening','display',disp,[0,0,.018],.389,.276,.013,[[0,0,.342,.229]],'rack');
 box('Secondary blank screen seated in bezel','display',disp,[0,0,.015],[.342,.229,.007],'glass',.001);
 box('Display lower bezel relief','display',disp,[0,-.124,.026],[.35,.012,.004],'black',.001);
 for(let i=0;i<4;i++)disc('Passive display button '+i,'display',disp,[.125+i*.014,-.126,.03],.0035,.005,'edge','z',18);
 // Rack front enclosure and physically supported module faceplates.
 const rack=group('Fixed closed black front electronics rack');
 box('Rack mounting back panel','rack',rack,[-.594,.812,.337],[.584,.411,.018],'black');
 for(const side of [-1,1])box('Rack face upright '+side,'rack',rack,[-.594+side*.283,.818,.354],[.020,.412,.028],'rack',.001);
 for(const y of [.614,1.020])box('Rack front crossbar '+y,'rack',rack,[-.594,y,.354],[.554,.018,.026],'rack',.001);
 for(const [i,y,h]of [[0,.676,.104],[1,.786,.111],[2,.901,.112]]){
  box('Seated inert rack equipment module '+i,'rack',rack,[-.594,y,.351],[.552,h,.017],'rack',.002);
  for(const sx of [-1,1])for(const dy of [-h/2+.011,h/2-.011])head('Rack captive head '+i+'/'+sx+'/'+dy,'rack',rack,[-.594+sx*.260,y+dy,.3615],'z',.004);
  for(let j=0;j<8;j++){
   const x=-.805+j*.018;
   box('Rack blind vent relief '+i+'/'+j,'rack',rack,[x,y+.027,.361],[.013,.006,.004],'black',.001);
   disc('Blank rack indicator lens '+i+'/'+j,'rack',rack,[-.474+j*.016,y+.012,.361],.0048,.004,'green','z',16);
  }
  box('Inert rack display bezel '+i,'rack',rack,[-.599,y+.004,.363],[.103,.039,.008],'black',.002);
  box('Inert rack dark display '+i,'rack',rack,[-.599,y+.004,.369],[.088,.026,.005],'darkblue',.001);
  for(let j=0;j<5;j++)disc('Passive rack selector relief '+i+'/'+j,'rack',rack,[-.778+j*.022,y-.025,.363],.006,.008,'edge','z',20)
 }
 // Documentary deployed terminal as in facility photograph; tray is
 // seated on rack uprights and projects modestly in front of frame.
 const term=group('Fixed laptop terminal and supported drawer');
 for(const sx of [-1,1]){
  box('Laptop drawer frame support '+sx,'terminal',term,[-.594+sx*.247,1.027,.407],[.027,.027,.162],'rack',.001);
  box('Laptop drawer guide rail '+sx,'terminal',term,[-.594+sx*.237,1.039,.430],[.021,.016,.236],'steel',.001)
 }
 box('Laptop drawer platform','terminal',term,[-.594,1.052,.444],[.499,.012,.266],'black',.002);
 box('Laptop base','terminal',term,[-.594,1.063,.478],[.376,.010,.177],'rack',.002);
 box('Laptop keyboard inset field','terminal',term,[-.594,1.069,.459],[.346,.004,.106],'black',.001);
 for(let row=0;row<5;row++)for(let i=0;i<14;i++)if(row!==4||i<4||i>9)box('Inert laptop key '+row+'/'+i,'terminal',term,[-.751+i*.0237,1.074,.417+row*.020],[.020,.006,.016],'rack',.001);
 box('Inert laptop spacebar','terminal',term,[-.594,1.074,.497],[.123,.006,.013],'rack',.001);
 box('Inert trackpad','terminal',term,[-.594,1.070,.548],[.102,.004,.031],'edge',.002);
 for(const sx of [-1,1])disc('Laptop fixed display hinge '+sx,'terminal',term,[-.594+sx*.140,1.072,.393],.009,.058,'steel','x',24);
 const screen=group('Blank laptop display tilted on seated hinges',term,[-.594,1.072,.393]);screen.rotation.x=-.14;
 box('Laptop display case','terminal',screen,[0,.111,0],[.376,.222,.018],'rack',.004);
 plate('Laptop display bezel true inset opening','terminal',screen,[0,.111,.012],.370,.216,.008,[[0,0,.330,.181]],'black');
 box('Blank laptop display glass','terminal',screen,[0,.111,.011],[.330,.181,.004],'glass',.001);
 // Observed red cap on yellow circular mount; all inert.
 const emo=group('Passive observed front red cap');
 disc('Yellow seated emergency hardware surround','controls',emo,[-.230,1.030,.355],.027,.012,'yellow','z',48);
 disc('Red cap seated stem','controls',emo,[-.230,1.030,.365],.014,.013,'red','z',32);
 disc('Inert red mushroom relief','controls',emo,[-.230,1.030,.377],.021,.016,'red','z',48);
 label('Model observed Fiji G2 words',cab,[.704, .987,.354],.224,.104,['Fiji G2'],'#343434');
 // Central opaque reactor exterior. Only observed exterior morphology;
 // closed shells and collars, not a process chamber or functional fittings.
 const reactor=group('Closed middle reactor and external source cover');
 const cx=.030,cz=.003;
 disc('Seated reactor support flange','reactor',reactor,[cx,1.111,cz],.192,.022,'steel','y',64);
 disc('Opaque jacketed lower reactor shell','reactor',reactor,[cx,1.213,cz],.187,.182,'jacket','y',64,.190);
 disc('Lower visible metal jacket band','reactor',reactor,[cx,1.143,cz],.191,.028,'steel','y',64);
 disc('Upper opaque insulated housing shoulder','reactor',reactor,[cx-.019,1.329,cz],.144,.054,'jacketDark','y',64,.139);
 disc('Upper jacket transition neck','reactor',reactor,[cx-.019,1.371,cz],.101,.046,'jacket','y',64,.121);
 disc('Observed upper collar','reactor',reactor,[cx-.019,1.400,cz],.115,.018,'steel','y',64);
 for(let i=0;i<12;i++){const a=i*Math.PI*2/12;head('Seated upper collar fastener '+i,'reactor',reactor,[cx-.019+.099*Math.cos(a),1.411,cz+.099*Math.sin(a)],'y',.0048)}
 // Neutral seams on exterior jacket only, slight relief seated onto material.
 for(let i=0;i<8;i++){const a=i*Math.PI/4,x=cx+.187*Math.cos(a),z=cz+.187*Math.sin(a);rod('Opaque jacket seam relief '+i,'reactor',reactor,[x,1.157,z],[x,1.277,z],.0021,'jacketDark',16)}
 disc('Opaque upper source column cover','source',reactor,[cx-.019,1.554,cz],.081,.290,'steel','y',48);
 disc('Upper source closed top cap','source',reactor,[cx-.019,1.708,cz],.088,.020,'bright','y',48);
 for(const y of [1.468,1.638])disc('External closed source collar '+y,'source',reactor,[cx-.019,y,cz],.092,.018,'edge','y',48);
 // Rectangular photographed side module hangs from explicit collar
 // bracket with no connected cables or internal assemblies.
 box('Source module upper support strap','source',reactor,[.124,1.648,cz],[.156,.027,.065],'steel',.001);
 box('Source module lower support strap','source',reactor,[.124,1.490,cz],[.156,.024,.065],'steel',.001);
 box('Closed pale external source module','source',reactor,[.205,1.567,cz],[.190,.218,.176],'paint',.004);
 box('Source module seated end cover','source',reactor,[.305,1.567,cz],[.012,.208,.166],'frame',.001);
 const holes=[];for(let j=0;j<6;j++)holes.push([0,-.058+j*.023,.105,.007]);
 plate('Source module blind ventilated side skin','source',reactor,[.312,1.567,cz],.155,.188,.004,holes,'steel','x');
 box('Dark source module vent backing','source',reactor,[.308,1.567,cz],[.004,.180,.148],'black');
 // Opaque closed horizontal link shell. Components seated at both ends.
 rod('Sealed horizontal connection housing','link',reactor,[.173,1.219,cz],[.387,1.219,cz],.057,'steel',48);
 for(const x of [.178,.365])disc('Seated blank connection collar '+x,'link',reactor,[x,1.219,cz],.075,.020,'bright','x',48);
 box('Outer link protective jacket relief','link',reactor,[.274,1.219,cz],[.130,.119,.123],'jacketDark',.008);
 // Right access enclosure. Shallow blind interior is deliberately not
 // an OEM load mechanism. True opening, opaque floor, separate lid.
 const load=group('Right load-lock documentary access housing');
 for(const x of [.402,.775])for(const z of [-.107,.137])box('Seated load-lock support foot '+x+'/'+z,'load',load,[x,1.115,z],[.045,.030,.038],'steel',.002);
 box('Blind recess load-lock foundation','load',load,[.59,1.143,.015],[.446,.026,.334],'steel',.003);
 for(const sx of [-1,1])box('Closed access chamber end wall '+sx,'load',load,[.59+sx*.212,1.203,.015],[.022,.102,.334],'steel',.003);
 for(const sz of [-1,1])box('Closed access chamber long wall '+sz,'load',load,[.59,1.203,.015+sz*.156],[.402,.102,.022],'steel',.003);
 box('Independently inferred blind floor insert','load',load,[.59,1.160,.015],[.398,.009,.286],'edge',.002);
 plate('True rectangular top inspection surround','load',load,[.59,1.253,.015],.446,.334,.018,[[0,0,...hingeSpec.opening]],'bright','y');
 plate('Closed seated thin perimeter land','load',load,[.59,1.263,.015],.424,.306,.002,[[0,0,.365,.255]],'rubber','y');
 for(const x of [.374,.806])for(const z of [-.145,.175])head('Load-lock surround captive head '+x+'/'+z,'load',load,[x,1.264,z],'y',.0043);
 box('Closed right extension mounting shoulder','load',load,[.821,1.205,.015],[.040,.108,.242],'steel',.003);
 box('Right sealed exterior extension','load',load,[.881,1.205,.015],[.082,.076,.231],'steel',.003);
 box('Right exterior end cap','load',load,[.921,1.205,.015],[.003,.081,.236],'frame');
 for(const x of [.852,.908])for(const z of [-.080,.110])head('Extension captive head '+x+'/'+z,'load',load,[x,1.245,z],'y',.004);
 // Fixed and moving interleaved hinges around a real common pin bore.
 // Hinge inferred. All dry action parts share the same exact moving group.
 const hinge=group('Fixed horizontal dry access bearing',load,hingeSpec.axis);
 const door=group('Rigid documentary top lid',load,hingeSpec.axis);
 const [hx,hy,hz]=hingeSpec.axis;
 for(const x of [-.160,0,.160]){
  box('Fixed hinge leaf '+x,'hinge',hinge,[x,-.032,.008],[.043,.052,.010],'steel',.001);
  ring('Fixed concentric knuckle '+x,'hinge',hinge,[x,0,0],.009,.0053,.044,'steel','x',48);
 }
 for(const x of [-.080,.080]){
  // Moving leaf extends from knuckle to seated rear lid edge.
  box('Moving seated hinge leaf '+x,'hinge',door,[x,-.004,.024],[.055,.010,.036],'steel',.001);
  ring('Moving concentric knuckle '+x,'hinge',door,[x,0,0],.009,.0053,.052,'steel','x',48);
 }
 disc('Continuous fixed horizontal hinge pin','hinge',hinge,[0,0,0],hingeSpec.pinRadius,.384,'edge','x',48);
 for(const sx of [-1,1])disc('Hinge axial retaining head '+sx,'hinge',hinge,[sx*.194,0,0],.008,.004,'steel','x',32);
 // Lid rear edge local z=.024; bottom at local y=-.014. The
 // rectangular window aperture, opaque insert, bezel and grip all move
 // rigidly. No functional latch or real pressure interface is modeled.
 const windowX=-.036,windowZ=.148;
 const lid=plate('Moving top inspection lid with true window opening','door',door,[0,-.0025,.177],.424,.306,.023,[[windowX,.177-windowZ,.067]],'steel','y','door');
 ring('Seated viewport outer retaining frame','window',door,[windowX,.012,windowZ],.078,.060,.006,'bright','y',64);
 disc('Opaque dark viewport insert','window',door,[windowX,.009,windowZ],.060,.009,'viewport','y',64);
 ring('Inner window retaining relief','window',door,[windowX,-.012,windowZ],.069,.060,.004,'edge','y',64);
 for(let i=0;i<8;i++){const a=i*Math.PI*2/8;head('Viewport seated captive head '+i,'window',door,[windowX+.069*Math.cos(a),.017,windowZ+.069*Math.sin(a)],'y',.0034)}
 for(const sx of [-1,1])box('Top grip seat '+sx,'door',door,[.118+sx*.054,.023,.231],[.021,.028,.023],'black',.003);
 box('Documentary lid grip bar','door',door,[.118,.039,.231],[.137,.013,.025],'black',.004,'door');
 // Rear is explicitly inferred. True louver openings in passive skin;
 // dark blind backing and closed unassigned bosses, no routing.
 const rear=group('Inferred rear closed service skins');
 for(const [x,w]of [[-.59,.608],[.307,1.174]])box('Rear closed service cover '+x,'rear',rear,[x,.609,-.346],[w,.894,.014],'ivory',.002);
 const vents=[];for(let i=0;i<11;i++)for(let j=0;j<4;j++)vents.push([-.205+i*.041,-.055+j*.036,.028,.010]);
 plate('Rear vent skin true slots','rear',rear,[-.59,.674,-.357],.482,.182,.004,vents,'frame');
 box('Rear dark blind vent backing','rear',rear,[-.59,.674,-.353],[.469,.177,.006],'black');
 for(const sx of [-1,1])for(const sy of [-1,1])head('Rear vent plate fastener '+sx+'/'+sy,'rear',rear,[-.59+sx*.228,.674+sy*.078,-.361],'z',.0037);
 box('Rear closed unassigned service panel','rear',rear,[.557,.350,-.358],[.370,.190,.012],'rack',.002);
 for(let j=0;j<4;j++){const x=.425+j*.087;disc('Rear blank cap surround '+j,'rear',rear,[x,.350,-.365],.023,.007,'steel','z',32);disc('Rear blind passive cap '+j,'rear',rear,[x,.350,-.371],.017,.006,'black','z',32)}
 label('Rear documentary caveat',rear,[.552,.428,-.365],.295,.035,['INERT REAR REFERENCE'],'#e3e0d6',-1);
 function apply(q){if(!q||Object.keys(q).length!==1||!Object.hasOwn(q,'door')||typeof q.door!=='number'||!Number.isFinite(q.door)||q.door<0||q.door>maxDoor)throw Error('Invalid dry documentary lid pose');door.rotation.x=q.door===0?0:-q.door;root.updateMatrixWorld(true)}
 function paint(){for(const l of labels){const c=document.createElement('canvas');c.width=l.width;c.height=l.height;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.fillStyle=l.ink;g.textAlign='center';g.textBaseline='middle';const sz=Math.floor(c.height/(l.lines.length+1)*.88);g.font=`700 ${sz}px "Twentieth Century"`;l.lines.forEach((line,i)=>g.fillText(line,c.width/2,c.height*(i+1)/(l.lines.length+1),c.width*.94));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;l.mesh.material.map=t;l.mesh.material.needsUpdate=true}}
 apply(zero);return {root,owners,labels,door,hinge,apply,paint};
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{if(!h.object.isMesh||h.object.userData.decal)return false;for(let q=h.object;q;q=q.parent){if(!q.visible)return false;if(q===root)return true}return false})||null}
