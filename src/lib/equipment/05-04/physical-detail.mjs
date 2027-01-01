import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-04/alpha-se.glb',bytes:322616,sha:'fed44bde8f8d5ed55192577c255ffb9737b2c57bb9b20716f1b87f79e02061d5'},history:{url:'/simulations/crystal-palace/working-models/05-04.glb.gz',bytes:97153,sha:'808329d788ecb5334440006b22b2fbab05a028f8353bab2d93c75541c0cc9e83',rawBytes:606164,rawSha:'a76ee78bf63930a71c6335c4e172a57d5a0bb23b88f9936b00efe7a05987f3ca'}});
export const DIMENSIONS=Object.freeze({width:.480,height:.300,depth:.310,baseTop:.048,stageTop:.087,couponDiameter:.082,sourceAxisY:.089,sourceAxisZ:.037});
export const REST=Object.freeze({source:70,detector:70}), ANGLES=Object.freeze([65,70,75,90]), ACTIONS=Object.freeze(['source','detector']);
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.20,.89,-.74501]);
export const VIEWS=Object.freeze({
 overview:{eye:[.53,.37,.77],target:[0,.145,0],height:.64},front:{eye:[0,.22,.93],target:[0,.15,0],height:.59},side:{eye:[.75,.30,.03],target:[0,.145,0],height:.48},rear:{eye:[-.44,.34,-.70],target:[0,.15,0],height:.64},
 chuck:{eye:[.19,.30,.48],target:[0,.081,.040],height:.22},optics:{eye:[.015,.19,.58],target:[0,.108,.037],height:.25},source:{eye:[-.40,.30,.49],target:[-.138,.172,-.018],height:.28},detector:{eye:[.40,.30,.49],target:[.138,.172,-.018],height:.28},index:{eye:[.025,.38,.7],target:[0,.233,-.056],height:.44},base:{eye:[.18,.22,.46],target:[0,.042,.067],height:.355},fittings:{eye:[.27,.24,-.48],target:[.035,.12,-.144],height:.28}
});
export const PARTS=Object.freeze({
 base:'Cast silver base and continuous real carry-slot apertures, with separately seated black feet. Overall nominal legacy drawing; small sections inferred from photographs.',
 feet:'Inert grounded supports and front adjustment reliefs; no leveling calibration or suspension model.',
 panel:'Legacy rounded silver rear upright and sealed rear cover. Local dimensions and hidden structure are inferred.',
 column:'Central fixed exterior sample support and passive vertical front plate; no camera, focusing box, or hidden motion assumed.',
 source:'Left sealed source housing and physically retained documentary index arm. Inferred external geometry only; no lamp, optical signal or operation.',
 detector:'Right sealed detector housing and physically retained documentary index arm. No acquisition, sensor calibration or optical simulation.',
 guide:'Inferred continuously retained dry sector guide behind each visible arm, external representation only. Not a claim of actual internal linkage.',
 index:'Visible black passive index knob and fixed arc marks. The nominal printed detents 65, 70, 75 and 90 degrees are documentary display states, not calibrated incidence.',
 optics:'Visible collar, recessed inert glass and retaining ring, not an optical path or calibrated working distance.',
 chuck:'Removable standard reflection chuck silhouette, keyed recess and fitted lower pedestal. Small details/diameters inferred; dry fixture only.',
 specimen:'Same inert 82 mm illustrative sample as the old exercise dimensional cue; no film, calibration, certified standard or measured optical constants.',
 vacuum:'Visible passive gold fitting and short dark chuck hose. No pump, vacuum simulation, electrical connection or instructions.',
 controls:'Passive source-observed green switch relief, no electrical operation or live light.',
 rear:'Sealed passive rear utility reliefs from family evidence; exact connector configuration, pinout and serial revision unknown.',
 fasteners:'Seated visible machine reliefs and local support sections, approximate exterior detail.',
 plaque:'Source-authored documentary typography only; not copied vendor logo artwork or calibrated scale.'
});
const MM=x=>x*.001;
const M={silver:[0xb7b9b6,.40,.58],silverEdge:[0x9ba09f,.42,.62],satin:[0x858c8c,.45,.57],steel:[0xcad0cd,.31,.74],charcoal:[0x343b3e,.51,.35],black:[0x202426,.67,.12],rubber:[0x232628,.85,.04],glass:[0x29434a,.24,.30],green:[0x42794e,.55,.08],brass:[0xc0a165,.43,.68],wafer:[0x505b61,.23,.68],plaque:[0x616968,.62,.20]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Legacy alpha-SE photo-informed documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const labels=[],parts={};let count=0;
 const group=(name,p=root,xyz=[0,0,0])=>{const g=new T.Group();g.name=name;g.position.set(...xyz.map(MM));p.add(g);return g};
 function mesh(name,geo,mat,xyz,owner,p=root,rot=null,action=null){const o=new T.Mesh(geo,typeof mat==='string'?mats[mat]:mat);o.name=name;if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;count++;return o}
 const box=(n,m,q,sz,o,p=root,a=null)=>mesh(n,new T.BoxGeometry(...sz.map(MM)),m,q,o,p,null,a);
 function roundBox(n,m,q,sz,r,o,p=root,a=null,axis='z'){
  const [w,h,d]=sz,x=w/2,y=h/2,k=Math.min(r,x,y),s=new T.Shape();s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:8});g.translate(0,0,-MM(d/2));if(axis==='y')g.rotateX(-Math.PI/2);return mesh(n,g,m,q,o,p,null,a)
 }
 function cyl(n,m,q,r,h,o,p=root,axis='y',a=null,N=40){const g=new T.CylinderGeometry(MM(r),MM(r),MM(h),N);if(axis==='x')g.rotateZ(-Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function annulus(n,m,q,outer,inner,d,o,p=root,axis='y',a=null){const s=new T.Shape();s.absarc(0,0,MM(outer),0,2*Math.PI,false);const h=new T.Path();h.absarc(0,0,MM(inner),0,2*Math.PI,true);s.holes.push(h);const g=new T.ExtrudeGeometry(s,{depth:MM(d),curveSegments:32,bevelEnabled:false});g.translate(0,0,-MM(d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function tube(n,m,pts,r,o,p=root,a=null){const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q.map(MM))),false,'centripetal');return mesh(n,new T.TubeGeometry(curve,Math.max(24,pts.length*8),MM(r),10,false),m,null,o,p,null,a)}
 function solid(n,m,pts,tri,o,p=root,a=null){
  const vv=pts.map(q=>new T.Vector3(...q.map(MM)));let volume=0;for(let i=0;i<tri.length;i+=3)volume+=vv[tri[i]].dot(vv[tri[i+1]].clone().cross(vv[tri[i+2]]))/6;
  if(volume<0){for(let i=0;i<tri.length;i+=3)[tri[i+1],tri[i+2]]=[tri[i+2],tri[i+1]]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv.flatMap(v=>v.toArray()),3));g.setIndex(tri);const flat=g.toNonIndexed();flat.computeVertexNormals();return mesh(n,flat,m,null,o,p,null,a)
 }
 const bolt=(n,q,o,p=root,axis='y',r=2.1,h=2)=>cyl(n,'steel',q,r,h,o,p,axis,null,6);
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}


 // Extruded rounded plate with genuine through holes. Coordinates mm in local plane.
 function roundedShape(w,h,r){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(MM(-x+r),MM(-y));s.lineTo(MM(x-r),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+r));s.lineTo(MM(x),MM(y-r));s.quadraticCurveTo(MM(x),MM(y),MM(x-r),MM(y));s.lineTo(MM(-x+r),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-r));s.lineTo(MM(-x),MM(-y+r));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+r),MM(-y));s.closePath();return s}
 function extruded(n,m,s,d,q,o,p=root,axis='z',a=null){const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:10});g.translate(0,0,MM(-d/2));if(axis==='y')g.rotateX(-Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function apertureRect(s,x,y,w,h,r){const p=new T.Path(),a=x-w/2,b=x+w/2,c=y-h/2,d=y+h/2;p.moveTo(MM(a+r),MM(c));p.quadraticCurveTo(MM(a),MM(c),MM(a),MM(c+r));p.lineTo(MM(a),MM(d-r));p.quadraticCurveTo(MM(a),MM(d),MM(a+r),MM(d));p.lineTo(MM(b-r),MM(d));p.quadraticCurveTo(MM(b),MM(d),MM(b),MM(d-r));p.lineTo(MM(b),MM(c+r));p.quadraticCurveTo(MM(b),MM(c),MM(b-r),MM(c));p.closePath();s.holes.push(p)}
 function hole(s,x,y,r){const p=new T.Path();p.absarc(MM(x),MM(y),MM(r),0,Math.PI*2,true);s.holes.push(p)}
 function polygon(n,m,pts,d,q,o,p=root,axis='z',a=null){const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](MM(x),MM(y)));s.closePath();return extruded(n,m,s,d,q,o,p,axis,a)}
 function cap(n,m,q,o,p=root,axis='z',r=3.3,h=1.6){return cyl(n,m,q,r,h,o,p,axis,null,20)}
 function arc(n,m,q,inner,outer,a0,a1,depth,o,p=root){const s=new T.Shape(),l=32,at=(r,a)=>[MM(r*Math.cos(a)),MM(r*Math.sin(a))];for(let i=0;i<=l;i++)s[i?'lineTo':'moveTo'](...at(outer,a0+(a1-a0)*i/l));for(let i=l;i>=0;i--)s.lineTo(...at(inner,a0+(a1-a0)*i/l));s.closePath();return extruded(n,m,s,depth,q,o,p)}
 const base=group('Grounded legacy alpha-SE chassis');parts.base=base;
 for(const x of [-211,211])for(const z of [-127,127]){cyl('Grounded black cylindrical foot '+x+' '+z,'rubber',[x,13,z],19,26,'feet',base,'y',null,40);cyl('Seated foot metal upper washer '+x+' '+z,'silverEdge',[x,28,z],16.5,4,'feet',base)}
 const deck=roundedShape(480,310,18);for(const x of [-209,209])apertureRect(deck,x,-3,34,103,10);
 extruded('One continuous cast deck with two real open carry slots','silver',deck,18,[0,39,0],'base',base,'y');
 // Front right visible passive leveling screw and true projecting bracket.
 roundBox('Front right passive leveling lug','silverEdge',[177,19,144],[23,25,17],4,'feet',base);
 annulus('Front right passive leveling screw collar','steel',[177,17,152.6],6.7,4.3,4,'feet',base,'z');
 cyl('Front right stationary leveling screw shaft','black',[177,17,152.6],4.05,4.5,'feet',base,'z',null,28);
 // Fixed round-corner upright and fitted closed rear cover.
 const panel=group('Fixed rounded rear instrument panel');parts.panel=panel;
 roundBox('Source-visible rounded silver structural upright','silver',[0,174,-83],[480,252,28],18,'panel',panel);
 roundBox('Seated rounded rear service shell','satin',[0,166,-121],[454,232,48],16,'panel',panel);
 roundBox('Separate inset rear finish panel','silverEdge',[0,166,-147.25],[432,210,5.5],12,'panel',panel);
 for(const x of [-213,213])for(const y of [67,269])cap('Front seated frame fastener '+x+' '+y,'steel',[x,y,-68.5],'fasteners',panel,'z',3.2,1.7);
 for(const x of [-196,196])for(const y of [70,262])cap('Rear seated cover screw '+x+' '+y,'steel',[x,y,-150.3],'fasteners',panel,'z',3.0,1.6);
 // Small observed top handle-like relief; no hidden electrical internals.
 roundBox('Passive top rear raised bridge body','silverEdge',[101,285,-121],[92,6,19],3,'panel',panel);
 for(const x of [65,137])cap('Top seated bridge fixing '+x,'steel',[x,288,-121],'fasteners',panel,'y',2.7,1.4);
 // Front central vertical cover and supporting lower block, visible in family images.
 const column=group('Fixed central exterior support');parts.column=column;
 roundBox('Central stationary exterior lower upright','satin',[0,103.5,-50.5],[71,111,37],7,'column',column);
 roundBox('Central vertical front passive aluminum cover','silverEdge',[0,225,-50.4],[48,132,37.2],5,'column',column);
 for(const x of [-34,34]){cyl('Seated central lower bright anchor '+x,'steel',[x,158,-28],8.5,8,'fasteners',column,'z');cap('Central anchor screw face '+x,'satin',[x,158,-23.5],'fasteners',column,'z',4,1.4)}
 for(const [x,y] of [[-73,152],[73,152],[33,215]])cap('Front passive blind recess '+x+' '+y,'black',[x,y,-68.55],'controls',panel,'z',1.55,1);
 // Green source-family switch, explicitly inert, neither emissive nor an action.
 roundBox('Observed passive power switch dark bezel','black',[-130,266,-66],[21,21,6],2,'controls',panel);
 roundBox('Observed inactive green square switch face','green',[-130,266,-62.2],[15,15,2],1.1,'controls',panel);
 label('Passive power switch printed legend',['POWER'],'#333c3e',null,[-104,266,-68.85],20,7,panel);
 // Rear blind interface silhouettes only. Family photos show the label and utility
 // connectors, but serial-specific power supply details vary.
 roundBox('Rear passive inset utility panel','charcoal',[97,105,-150.2],[176,73,2],5,'rear',panel);
 for(const [x,w,n]of [[49,33,'HOST'],[101,35,'POWER'],[152,24,'SERVICE']]){
  roundBox('Rear blind exterior port bezel '+n,'black',[x,102,-152.1],[w,21,3],2,'rear',panel);roundBox('Rear recessed port face '+n,'satin',[x,102,-154],[w-6,13,1.4],1,'rear',panel);
  label('Rear passive identity '+n,[n],'#e2e4dc',null,[x,129,-151.35],42,8,panel,[0,Math.PI,0]);
 }
 label('Rear legacy instrument identity',['J.A. WOOLLAM','alpha-SE'],'#e0e3db',null,[-104,218,-150.15],142,34,panel,[0,Math.PI,0]);
 for(let i=0;i<8;i++)roundBox('Rear passive shallow vent relief '+i,'charcoal',[-166+12*i,109,-150.2],[4,54,1],1,'rear',panel);
 // True chuck lower support: pedestal fixed to deck, vertical docking holes and
 // actual cylindrical pins. No hidden stepper, vacuum pump or live actuator.
 const chuck=group('Standard removable reflection chuck dry assembly');parts.chuck=chuck;
 roundBox('Chuck stationary dark lower support','charcoal',[0,51.5,37],[106,92,7],5,'chuck',chuck,null,'y');
 const socket=roundedShape(108,106,7);for(const x of [-36,36])for(const z of [-28,28])hole(socket,x,z,4.15);
 extruded('Chuck lower silver socket deck with four true docking bores','silverEdge',socket,11,[0,60.5,37],'chuck',chuck,'y');
 for(const x of [-36,36])for(const z of [-28,28]){cyl('Retained standard chuck docking pin '+x+' '+z,'steel',[x,62,37+z],3.85,12,'chuck',chuck,'y',null,28)}
 roundBox('Chuck fitted lower carrier','silver',[0,69.5,37],[111,112,7],5,'chuck',chuck,null,'y');
 // The visible standard chuck plate is a D-like front silhouette with a real
 // open keyed relief at front, backed by separate plate. This is NOT the
 // optional transmission holder or optional focused optical assembly.
 const D=[[-74,-47],[74,-47],[78,-39],[78,33],[73,52],[58,67],[39,74],[-39,74],[-58,67],[-73,52],[-78,33],[-78,-39]];
 extruded('Standard solid lower chuck backing plate','silverEdge',chuckPath(D),6,[0,76,37],'chuck',chuck,'y');
 const U=[[-74,-47],[74,-47],[78,-39],[78,33],[73,52],[58,67],[39,74],[25,74],[25,54],[13,54],[13,43],[-13,43],[-13,54],[-25,54],[-25,74],[-39,74],[-58,67],[-73,52],[-78,33],[-78,-39]];
 // x plane second coordinate is -z after rotateX, so invert polygon local depth.
 function chuckPath(P){const S=new T.Shape();P.forEach(([x,z],i)=>S[i?'lineTo':'moveTo'](MM(x),MM(-z)));S.closePath();return S}
 const upper=chuckPath(U);
 for(const [x,z] of [[-57,-24],[57,-24],[-57,17],[57,17],[-45,44],[45,44],[0,-35]])hole(upper,x,-z,2.4);
 extruded('Standard reflection chuck upper D plate with keyed edge relief and actual screw bores','silver',upper,8,[0,83,37],'chuck',chuck,'y');
 // Separate lower plate backing under keyed notch is real, not a dark decal.
 for(const [x,z]of [[-57,-24],[57,-24],[-57,17],[57,17],[-45,44],[45,44],[0,-35]]){cyl('Recessed chuck screw '+x+' '+z,'steel',[x,80.2,37+z],2.1,2.4,'fasteners',chuck,'y',null,20)}
 for(const x of [-42,42]){cyl('Front chuck retaining thumb screw '+x,'steel',[x,69.5,90],6.2,7,'fasteners',chuck,'z',null,32);cyl('Front retaining screw recessed head '+x,'charcoal',[x,69.5,93.8],2.5,.8,'fasteners',chuck,'z',null,16)}
 const sample=group('Same inert flat nominal82mm illustrative specimen');parts.sample=sample;
 cyl('Seated inert unmarked circular specimen','wafer',[0,88,37],41,2,'specimen',sample,'y',null,64);
 // Actual physically routed short visible chuck hose, terminating at fitted
 // brass barb and seated chuck body. Distinct sections do not model vacuum.
 const vacuum=group('Passive fixed chuck hold-down hose and coupling');parts.vacuum=vacuum;
 cyl('Base right passive brass fitting riser','brass',[103,53.5,69],5,11,'vacuum',vacuum,'y',null,28);
 cyl('Base fitting elbow horizontal seat','brass',[100,59,69],4.8,8,'vacuum',vacuum,'x',null,28);
 for(const [x,r,l]of [[93,5.7,6],[87,4.4,6],[81,4.8,6]])cyl('Passive brass fitting stepped barb '+x,'brass',[x,59,69],r,l,'vacuum',vacuum,'x',null,18);
 cyl('Hose receiving collar at chuck right underside','brass',[58,65,54],4,8,'vacuum',vacuum,'x',null,24);
 tube('Observed short passive dark chuck hold-down hose', 'rubber',[[78,59,69],[72,59,69],[67,55,77],[63,53,74],[61,53,60],[66,58,54],[67,65,54],[62,65,54]],2.35,'vacuum',vacuum);
 // Two individually retained source and detector sectors. Actual motion is
 // source model nominal angular display only. The photo exposes front black
 // plates and knobs; the back sector guides are inferred concealed supports.
 const axes=group('Independent dry nominal angle display arms');parts.axes=axes;
 const armParts=[];
 for(const sign of [-1,1]){
  const own=sign<0?'source':'detector',title=sign<0?'Left source':'Right detector',pivot=[0,89,37],fixed=group(title+' stationary fitted guide',axes,pivot);
  // Radial support arcs on rear panel; mirrored local +X coordinate layout.
  const fg=group(title+' mirrored sector support',fixed);fg.scale.x=sign;
  // Z positions: back plate front -69, rail rear -69, rail front -63,
  // slider rear -63, slider front -59, moving plate rear -59. Coaxial contact.
  arc(title+' continuous concealed retained sector guide','satin',[0,0,-103],147,173,.30,1.02,6,'guide',fg);
  const arm=group(title+' actual moving documentary arm',axes,pivot);parts[own]=arm;
  const g=group(title+' local mirrored plate and head',arm);g.scale.x=sign;
  // Plate is a broad swept charcoal silhouette, as documented in OEM front.
  const P=[[47,-31],[60,-37],[184,-39],[222,-30],[223,47],[201,87],[173,90],[87,58],[55,22]];
  polygon(title+' solid charcoal external rotating sector plate','charcoal',P,9,[0,0,-91.5],own,g,'z');
  // Retained running shoes continuously contact the fixed sector (local
  // radial angle ~.47 rad). The shoes and plate move as one rigid owner.
  const shoeX=143,shoeY=72;roundBox(title+' seated retained rear slide shoe','silverEdge',[shoeX,shoeY,-98],[22,17,4],3,'guide',g);
  cyl(title+' rear slide retaining stud','steel',[shoeX,shoeY,-96.5],6.1,4,'guide',g,'z');
  // Rounded brushed optical housing, sealed; charcoal support has exact rear
  // contact to housing on common z=-87. No separate fictitious internal motor.
  roundBox(title+' sealed rounded silver optical housing','silver',[159,-1,-32],[124,78,102],7,own,g);
  roundBox(title+' narrow dark rear housing edge','charcoal',[159,-1,-85],[121,76,4],5,own,g);
  // Source optics point toward the common virtual sample anchor, but no rays
  // or measuring light are displayed. Glass is a separately retained disk.
  cyl(title+' sealed nose seating flange','satin',[93,0,0],19,8,'optics',g,'x',null,40);
  annulus(title+' machined visible optical nose ring','steel',[84,0,0],17,11.0,10,'optics',g,'x',null);
  annulus(title+' dark inner optic aperture rim','charcoal',[82,0,0],11,8.1,6,'optics',g,'x',null);
  annulus(title+' internal optical glass axial seating shoulder','satin',[84.75,0,0],8.1,7.6,.5,'optics',g,'x',null);cyl(title+' recessed inert optical glass','glass',[83.6,0,0],8.06,1.8,'optics',g,'x',null,64);
  // Visible locking index knob on upper outer plate; the shaft physically
  // seats in underlying moving plate and travels with that same owner.
  const kx=183,ky=67;
  cyl(title+' black index knob mounting collar','steel',[kx,ky,-83],10.5,8,'index',g,'z',own,40);
  cyl(title+' passive index knob stem','black',[kx,ky,-77],6.3,4,'index',g,'z',own,32);
  cyl(title+' observed dark knurled index grip','black',[kx,ky,-68],12,14,'index',g,'z',own,48);
  for(let j=0;j<20;j++){const a=j*Math.PI/10;roundBox(title+' integral external index knurl '+j,'black',[kx+11.5*Math.cos(a),ky+11.5*Math.sin(a),-68],[2.0,2.0,12],.5,'index',g,own)}
  cap(title+' housing upper seated screw','steel',[166,38.3,-17],'fasteners',g,'y',2.4,1.4);
  for(const x of [112,190])cap(title+' seated plate fixing '+x,'steel',[x,-33,-86],'fasteners',g,'z',3,1.8);
  // Small fixed arc marks are independent of the traveling knob. Text
  // identifies nominal dry positions only; no physical calibration claimed.
  for(const deg of ANGLES){
   const a=(90-deg)*Math.PI/180,rad=Math.hypot(kx,ky)+19,ph=Math.atan2(ky,kx)+a,x=sign*rad*Math.cos(ph),y=rad*Math.sin(ph);
   const tick=box(title+' nominal index engraved mark '+deg,'charcoal',[x,y,-105.65],[11,1.1,1.1],'index',fixed);
   tick.rotation.z=sign*ph;
   const lr=rad+13,lx=sign*lr*Math.cos(ph),ly=lr*Math.sin(ph);
   label(title+' nominal dry index '+deg,[String(deg)+'°'],'#30383a',null,[lx,ly,-105.85],17,9,fixed);
  }
  armParts.push({arm,g,own,sign,fixed});
 }
 // Source-authored legible typography fitted on the same deck and back panel.
 label('Front base documentary legacy identity',['J.A. WOOLLAM','alpha-SE'],'#e5e7df',null,[-128,48.15,122],110,29,base,[-Math.PI/2,0,0]);
 label('Front base passive fixture caption',['DRY VIEW'],'#343c3e',null,[151,48.15,128],75,13,base,[-Math.PI/2,0,0]);
 label('Central column documentary identity',['alpha-SE'],'#444c4e',null,[0,244,-31.65],41,11,column);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={source:p.source,detector:p.detector};for(const {arm,sign,own} of armParts)arm.rotation.z=sign*(90-p[own])*Math.PI/180;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,armParts,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&['source','detector'].every(k=>Number.isFinite(p[k])&&p[k]>=65&&p[k]<=90&&(!terminal||ANGLES.includes(p[k])))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical angle display');if(!ACTIONS.includes(a))return null;return {...p,[a]:ANGLES[(ANGLES.indexOf(p[a])+1)%ANGLES.length]}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:8}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','ase-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','ase-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','ase-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','ase-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','ase-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',source:'BUTTON',detector:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='ase-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='ase-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
