import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-08/dsa100b.glb',bytes:42912,sha:'01b35e1e138d5522b667ed820e9cf730e1213159b117d47d545cecce98eb823c'},history:{url:'/simulations/crystal-palace/working-models/05-08.glb.gz',bytes:9047,sha:'f3f544d238cca998521a712732f07516c93eb286199d3f287204f7055981b889',rawBytes:43684,rawSha:'8e7f2aecc641960e13eca2edba163b298143ce38a573af207a25f61f736fdd55'}});
export const DIMENSIONS=Object.freeze({width:.555,depth:.375,height:.490,stageTravel:.045,axisZ:.036,needleTip:.337,stageTop:.277,couponTop:.283});
export const REST=Object.freeze({lift:0});
export const ACTIONS=Object.freeze(['lift']);
export const DURATIONS=Object.freeze({lift:1650});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.035,.905,-.67]);
export const VIEWS=Object.freeze({
 overview:{eye:[.81,.61,1.19],target:[0,.24,0],height:.91},front:{eye:[0,.31,1.45],target:[0,.24,0],height:.76},side:{eye:[1.42,.34,0],target:[0,.24,0],height:.76},rear:{eye:[-.77,.50,-1.25],target:[0,.24,0],height:.91},
 optics:{eye:[.32,.43,.77],target:[0,.338,.037],height:.47},camera:{eye:[.10,.41,.56],target:[-.155,.323,.036],height:.25},light:{eye:[-.10,.42,.58],target:[.155,.323,.036],height:.25},dosing:{eye:[.17,.48,.49],target:[0,.410,.037],height:.23},stage:{eye:[.37,.33,.64],target:[0,.18,.036],height:.42},specimen:{eye:[.085,.36,.37],target:[0,.300,.036],height:.145},controls:{eye:[.35,.20,.65],target:[-.120,.040,.155],height:.30},fittings:{eye:[-.43,.25,-.72],target:[.12,.055,-.17],height:.32}
});
export const PARTS=Object.freeze({base:'Grounded open-frame instrument base, source family external form and nominal footprint.',frame:'Stationary twin-column supporting structure, light sheet skins and actual bridge; inferred local metal thicknesses.',camera:'Closed, inactive camera and concentric manual optic barrel; no imaging, calibration or verified installed optical configuration.',light:'Opposed backed illumination head with an inert face; no light emission or optical performance.',dosing:'Single supported manual dosing family geometry, empty transparent glass barrel and capped dry stem. No fluid, actuation or dispensing.',guard:'Transparent fixed documentary needle protection shield, source family form; no safety performance.',lift:'Manual lifting-only source model with actual retained shaft in fixed hollow guide and same platform. The 45 mm display travel refers to the OEM nominal family travel, not measured hardware.',coupon:'Same inert 60 × 32 mm teaching coupon on a physically seated sample plate; no liquid or measurement.',controls:'Passive external controls, inactive indicators and reliefs. No actual operation.',fittings:'Illustrative blank captive exterior fittings and recessed ventilation, not verified model-specific connections.',fasteners:'Seated visible documentary fasteners and support details.',plaque:'Original author-generated documentary titles, not copied manufacturer artwork.'});
const MM=x=>x*.001;
const M={white:[0xe2e4df,.52,.18],silver:[0xc4c9c8,.43,.62],blackpaint:[0x262b2d,.62,.20],blueglass:[0x365c77,.25,.13],black:[0x25282a,.65,.12],rubber:[0x202325,.88,.03],navy:[0x26323a,.57,.19],iron:[0x353d40,.61,.24],steel:[0xc2c8c8,.32,.76],satin:[0x899599,.44,.63],dark:[0x161b1e,.62,.16],gray:[0x687477,.49,.49],lens:[0x263d47,.28,.25],brass:[0xb69351,.42,.52],red:[0xb33d31,.56,.11],orange:[0xc08039,.64,.10],green:[0x47745d,.65,.08],ivory:[0xbfc5bd,.55,.20],sample:[0x41656c,.40,.30],gold:[0xc8a65e,.49,.44],blue:[0x3e6282,.56,.18]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='KRÜSS DSA100B Basic documentary reconstruction';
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
 function tube(n,m,pts,r,o,p=root,a=null){
  const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q.map(MM))),false,'centripetal'),segments=Math.max(24,pts.length*8),N=10,src=new T.TubeGeometry(curve,segments,MM(r),N,false);
  // Exact source tube surface plus two closed end faces, with separate cap
  // normals. This ensures actual solid cable occupancy in indexed tests.
  const P=Array.from(src.attributes.position.array),Q=Array.from(src.attributes.normal.array),U=Array.from(src.attributes.uv.array),I=Array.from(src.index.array);
  for(const end of [0,1]){const c=curve.getPointAt(end),normal=curve.getTangentAt(end).normalize().multiplyScalar(end?1:-1),first=P.length/3;P.push(...c.toArray());Q.push(...normal.toArray());U.push(.5,.5);const ring=end?segments*(N+1):0;
   for(let k=0;k<N;k++){const v=new T.Vector3().fromBufferAttribute(src.attributes.position,ring+k);P.push(...v.toArray());Q.push(...normal.toArray());U.push(.5+.5*Math.cos(k*2*Math.PI/N),.5+.5*Math.sin(k*2*Math.PI/N))}
   for(let k=0;k<N;k++){const u=first+1+k,v=first+1+(k+1)%N,A=new T.Vector3(...P.slice(u*3,u*3+3)).sub(c),B=new T.Vector3(...P.slice(v*3,v*3+3)).sub(c);if(A.cross(B).dot(normal)>=0)I.push(first,u,v);else I.push(first,v,u)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return mesh(n,g,m,null,o,p,null,a)
 }
 function solid(n,m,pts,tri,o,p=root,a=null){
  const vv=pts.map(q=>new T.Vector3(...q.map(MM)));let volume=0;for(let i=0;i<tri.length;i+=3)volume+=vv[tri[i]].dot(vv[tri[i+1]].clone().cross(vv[tri[i+2]]))/6;
  if(volume<0){for(let i=0;i<tri.length;i+=3)[tri[i+1],tri[i+2]]=[tri[i+2],tri[i+1]]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv.flatMap(v=>v.toArray()),3));g.setIndex(tri);const flat=g.toNonIndexed();flat.computeVertexNormals();return mesh(n,flat,m,null,o,p,null,a)
 }
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}


 // Genuine solid profiles, closed extrusions and fitted external sections.
 function profile(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](MM(x),MM(y)));s.closePath();return s}
 function extrude(n,m,s,d,q,o,p=root,axis='z',a=null,segments=12){
  const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:segments});g.translate(0,0,MM(-d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)
 }
 function polygon(n,m,pts,d,q,o,p=root,axis='z',a=null){return extrude(n,m,profile(pts),d,q,o,p,axis,a)}
 function planeShape(w,h,r){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(MM(-x+r),MM(-y));s.lineTo(MM(x-r),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+r));s.lineTo(MM(x),MM(y-r));s.quadraticCurveTo(MM(x),MM(y),MM(x-r),MM(y));s.lineTo(MM(-x+r),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-r));s.lineTo(MM(-x),MM(-y+r));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+r),MM(-y));s.closePath();return s}
 function hole(s,x,y,r){const p=new T.Path();p.absarc(MM(x),MM(y),MM(r),0,2*Math.PI,true);s.holes.push(p)}
 function slot(s,x,y,w,h){const p=new T.Path();p.moveTo(MM(x-w/2),MM(y-h/2));p.lineTo(MM(x-w/2),MM(y+h/2));p.lineTo(MM(x+w/2),MM(y+h/2));p.lineTo(MM(x+w/2),MM(y-h/2));p.closePath();s.holes.push(p)}
 function bolt(n,q,o,p=root,axis='y',r=2.4,h=1.7){return cyl(n,'steel',q,r,h,o,p,axis,null,18)}
 function shaft(n,m,A,B,r,o,p=root,a=null,N=40){const a0=new T.Vector3(...A.map(MM)),b0=new T.Vector3(...B.map(MM)),d=b0.clone().sub(a0),mid=a0.clone().add(b0).multiplyScalar(.5),g=new T.CylinderGeometry(MM(r),MM(r),d.length(),N),ob=mesh(n,g,m,null,o,p,null,a);ob.position.copy(mid);ob.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return ob}
 function shaftRing(n,m,A,B,r,ri,o,p=root){const a0=new T.Vector3(...A.map(MM)),b0=new T.Vector3(...B.map(MM)),d=b0.clone().sub(a0),mid=a0.clone().add(b0).multiplyScalar(.5),s=new T.Shape();s.absarc(0,0,MM(r),0,2*Math.PI,false);hole(s,0,0,ri);const g=new T.ExtrudeGeometry(s,{depth:d.length(),curveSegments:32,bevelEnabled:false});g.translate(0,0,-d.length()/2);let ob=mesh(n,g,m,null,o,p);ob.position.copy(mid);ob.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());return ob}


 // The nominal B family open-front structural frame; no optional X/Y stages.
 const base=group('Grounded stationary Basic chassis');parts.base=base;
 for(const x of [-238,238])for(const z of [-150,150]){
  cyl('Grounded rubber support foot '+x+' '+z,'rubber',[x,6,z],16,12,'base',base);
  cyl('Foot steel axial shoulder '+x+' '+z,'steel',[x,14,z],11,4,'base',base);
 }
 // Thin actual front/rear formed panels on a closed lower seat. Backplate
 // is one perforated piece, not black decals masquerading as open slots.
 roundBox('Grounded graphite lower plinth','blackpaint',[0,18.5,0],[555,375,5],5,'base',base,null,'y');
 box('Front fixed plinth side return','blackpaint',[0,38,184.5],[547,34,6],'base',base);
 for(const x of [-274.5,274.5])box('Fixed base side return '+x,'blackpaint',[x,38,0],[6,34,363],'base',base);
 for(const x of [-274.5,274.5])box('Concealed folded rear corner closure '+x,'blackpaint',[x,38,-182.5],[6,34,2],'base',base);
 const rearShape=planeShape(547,34,2);
 for(let i=0;i<18;i++)slot(rearShape,-182+i*9,0,3,12);
 slot(rearShape,198,0,24,13);slot(rearShape,242,0,12,8);
 extrude('Actual perforated recessed rear cover','blackpaint',rearShape,4,[0,38,-185.5],'base',base);
 box('Rear blind dark passive recess backing','dark',[0,38,-179],[547,34,3],'base',base);
 roundBox('True graphite continuous top deck','blackpaint',[0,58,0],[555,375,6],3,'base',base,null,'y');
 for(const x of [-254,254])for(const z of [-163,163])bolt('Top deck countersunk-looking screw '+x+' '+z,[x,61.5,z],'fasteners',base,'y',2.8,1);
 // OEM photo left/right silver stacked housings, full dark inner columns and
 // thin rear sheet return; actual fixed bridge seats both inner faces.
 const frame=group('Stationary paired columns and transverse supported optical bridge',base);parts.frame=frame;
 for(const sign of [-1,1]){
  const x=sign*245;
  box('Stationary upright dark continuous structure '+sign,'blackpaint',[x,237,-78],[56,352,78],'frame',frame);
  box('Silver outer vertical column skin '+sign,'silver',[sign*275,241,-78],[4,360,78],'frame',frame);
  box('Silver rear folded column skin '+sign,'white',[x,241,-119],[56,360,4],'frame',frame);
  box('Inner dark optical mount support rail '+sign,'iron',[sign*207,306.5,-79],[20,41,76],'frame',frame);
  polygon('Actual tapered triangular lower optical support '+sign,'iron',[[81,327],[36,327],[-26,349],[81,349]],20,[sign*207,0,0],'frame',frame,'x');
  for(const y of [83,176,273,373])bolt('Exterior rear column fitted fastener '+sign+' '+y,[x,y,-121.6],'fasteners',frame,'z',2.3,1.2);
  const cx=sign*235;
  // Two fixed silver housing tiers, distinct dark seam separator.
  roundBox('Observed upper silver optical cover '+sign,'white',[cx,451,6],[81,66,154],2,'frame',frame);
  roundBox('Observed lower silver optics cover '+sign,'white',[cx,382.5,22],[81,67,122],2,'frame',frame);
  box('Observed thin dark horizontal housing joint '+sign,'dark',[cx,417,22],[80,2,122],'frame',frame);
  // Closed rear ventilation recess inside a separate real slotted panel;
  // no overlaid stripes presented as openings in solid wall.
  const panel=planeShape(62,34,1.5);
  for(let j=0;j<7;j++)slot(panel,0,-12+j*4,48,1.5);
  box('Silver upper cover rear recess dark back '+sign,'iron',[cx,451,-72.5],[62,34,3],'frame',frame);
  extrude('Rear actual louver slot cover '+sign,'silver',panel,2,[cx,451,-75],'frame',frame);
  for(const dx of [-27,27])for(const dy of [-14,14])bolt('Rear upper louver fastener '+sign+' '+dx+' '+dy,[cx+dx,451+dy,-76.6],'fasteners',frame,'z',1.7,1.2);
 }
 for(const sign of [-1,1])box('Stationary beam-to-column dark axial support '+sign,'iron',[sign*207,393,-62],[20,57,42],'frame',frame);
 box('Actual fixed full-width rear optical beam','iron',[0,393,-62],[394,57,42],'frame',frame);
 box('Stationary upper bright beam face','silver',[0,405,-39.5],[394,31,3],'frame',frame);
 box('Stationary lower optical beam inner face','blackpaint',[0,368,-40],[394,19,2],'frame',frame);
 for(const x of [-177,-133,133,177])bolt('Fixed beam exterior face screw '+x,[x,406,-37.4],'fasteners',frame,'z',2.4,1.2);
 // Opposed camera and light, axis along X. Actual annular bodies and blank
 // seated optical disks, not a fake optical simulation. All ends butt.
 const camera=group('Stationary closed camera and manual optical barrel',frame);parts.camera=camera;
 box('Observed black camera hanging mounting seat','blackpaint',[-181,350,36],[46,2,71],'camera',camera);
 roundBox('Supported inactive camera housing','iron',[-177,322,36],[62,54,62],3,'camera',camera);
 // body inner x=-146; cylinder intervals directly seat to next.
 cyl('Camera fitted metal barrel rear shoulder','satin',[-143,327,36],27,6,'camera',camera,'x');
 cyl('Camera fixed black concentric barrel','blackpaint',[-129,327,36],29,22,'camera',camera,'x');
 cyl('Camera knurled focus annular collar core','iron',[-111,327,36],24,14,'camera',camera,'x');
 for(let i=0;i<36;i++){const a=i*Math.PI/18;box('Camera focus circumferential relief '+i,'blackpaint',[-111,327+24*Math.cos(a),36+24*Math.sin(a)],[12,2.0,2.0],'camera',camera).rotation.x=a;}
 cyl('Camera front polished barrel shoulder','steel',[-101,327,36],22,6,'camera',camera,'x');
 annulus('True camera open inner optical retaining rim','blackpaint',[-95,327,36],21,15,6,'camera',camera,'x');
 cyl('Inactive dark seated circular camera lens','lens',[-96,327,36],14.9,2,'camera',camera,'x');
 // A closed concentric blank referenced against rear body, true rim aperture.
 cyl('Camera lens interior solid backing','dark',[-98.5,327,36],15,3,'camera',camera,'x');
 cyl('Observed upper manual optical knob metal collar','satin',[-245,485,6],11,2,'camera',camera);
 cyl('Observed upper manual optical knurled knob','iron',[-245,488,6],9,4,'camera',camera); // top remains 490
 for(let i=0;i<18;i++){const a=i*Math.PI/9;cyl('Upper optical knob small relief '+i,'silver',[-245+9*Math.cos(a),488,6+9*Math.sin(a)],.8,4,'camera',camera,'y',null,10)}
 const light=group('Stationary opposed inactive illumination assembly',frame);parts.light=light;
 box('Observed black light hanging mounting seat','blackpaint',[181,350,36],[46,2,71],'light',light);
 roundBox('Supported opposed illumination housing','iron',[177,327,36],[62,44,66],3,'light',light);
 cyl('Light exterior metal barrel shoulder','steel',[142,327,36],28,8,'light',light,'x');
 annulus('Opposed actual inactive field retaining ring','blackpaint',[135,327,36],27,23,6,'light',light,'x');
 cyl('Blue-gray inactive field blank face','blueglass',[136,327,36],22.8,2,'light',light,'x');
 cyl('Light recessed closed interior support','iron',[137.5,327,36],23,1,'light',light,'x');
 for(const y of [310,344])for(const z of [18,54])bolt('Light side fitting fastener '+y+' '+z,[208.6,y,z],'fasteners',light,'x',2,1.2);
 // Single manual dosing mechanism. Fixed source geometry, dry, capped,
 // no internal actuation or material deposition. Backplate seats beam.
 const dosing=group('Stationary single manual syringe support',frame);parts.dosing=dosing;
 box('Documentary dosing exterior fixed carriage backplate','iron',[0,403,-26],[53,125,28],'dosing',dosing);
 box('Actual seated bright dosing guide plate','steel',[0,410,-8],[36,110,8],'dosing',dosing);
 for(const x of [-13,13])for(const y of [365,455])bolt('Dosing guide exterior fitted screw '+x+' '+y,[x,y,-3.4],'fasteners',dosing,'z',2,1.2);
 const support=planeShape(40,60,2);hole(support,0,-24,4.25);extrude('Fixed upper manual dosing support bridge','silver',support,12,[0,458,12],'dosing',dosing,'y');
 cyl('Inert fixed manual adjustment spindle','steel',[0,471,36],4,14,'dosing',dosing);
 cyl('Observed upper manual knurled syringe knob','silver',[0,484,36],9,12,'dosing',dosing);
 for(let i=0;i<22;i++){const a=i*Math.PI/11;cyl('Manual syringe knob seated relief '+i,'iron',[9*Math.cos(a),484,36+9*Math.sin(a)],.7,12,'dosing',dosing,'y',null,10)}
 // Glass body is actually hollow with two fitted terminal rings. This is an
 // empty display barrel, not a liquid or working syringe.
 const glass=new T.MeshStandardMaterial({name:'Empty clear documentary barrel',color:0x97c9cc,roughness:.22,metalness:0,transparent:true,opacity:.32,depthWrite:false,side:T.DoubleSide});
 const glassRing=annulus('True hollow empty single glass syringe barrel',glass,[0,418,36],7.3,6.1,56,'dosing',dosing);glassRing.userData.passThrough=true;
 annulus('Syringe upper exterior retaining collar','steel',[0,448,36],9,4,4,'dosing',dosing);
 cyl('Fixed inert plunger stem','steel',[0,455,36],3.8,18,'dosing',dosing);
 cyl('Empty syringe upper closed piston face','satin',[0,444,36],5.9,4,'dosing',dosing);
 annulus('Lower syringe exterior metal retaining collar','steel',[0,388,36],8.4,4.8,4,'dosing',dosing);
 cyl('Lower syringe dry closed ferrule','satin',[0,382,36],5.1,8,'dosing',dosing);
 cyl('Fixed capped inert distal stem connector','steel',[0,376,36],3,4,'dosing',dosing);
 cyl('Fixed sealed dry distal needle depiction','steel',[0,355.5,36],.65,37,'dosing',dosing);
 // Collar fixation at beam front via two source-photo-informed external
 // cantilever brackets, actual annular opening retaining glass.
 for(const y of [446,390]){
  box('Fixed syringe guide cantilever '+y,'iron',[0,y,10],[21,4,33],'dosing',dosing);
  annulus('Fixed actual syringe clamp collar '+y,'satin',[0,y,36],10,7.4,4,'dosing',dosing);
 }
 for(let i=0;i<8;i++){
  const y=397+i*5.5;const a=.42;box('Passive unnumbered syringe scale stroke '+i,'iron',[7.30*Math.sin(a),y,36+7.30*Math.cos(a)],[3,.45,.34],'dosing',dosing).rotation.y=a;
 }
 const guard=group('Stationary transparent documentary needle protection',dosing);parts.guard=guard;
 const clear=new T.MeshStandardMaterial({name:'Clear inert protective shield',color:0xc7dbd9,roughness:.30,metalness:0,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide});
 box('Fixed needle shield transverse support','silver',[20,450,12],[40,4,8],'guard',guard);
 box('Fixed right needle shield mounting upright','silver',[39,400,12],[6,112,8],'guard',guard);
 box('Fixed upper right shield attachment bar','silver',[39,448,54],[6,9,76],'guard',guard);
 box('Fixed lower right shield attachment bar','silver',[39,352,54],[6,9,76],'guard',guard);
 const pane=roundBox('Actual clear stationary needle shield pane',clear,[39,400,93],[61,96,2],2,'guard',guard);pane.userData.passThrough=true;
 for(const y of [355,445])bolt('Shield front passive captive screw '+y,[39,y,94.6],'fasteners',guard,'z',2.2,1.2);
 // Manual Z stage only. A grounded hollow guide with a genuine axial bore.
 // Same moving shaft/platform/coupon retained throughout 45 mm interval.
 const guide=group('Fixed grounded manual Z lift foundation',base);parts.guide=guide;
 box('Grounded white stage foundation foot','white',[0,67,36],[102,12,103],'lift',guide);
 // Stationary outer housing as four actual independent walls, centered bore.
 for(const x of [-46,46])box('Fixed stage white side wall '+x,'white',[x,111,36],[10,76,103],'lift',guide);
 for(const z of [-10.5,82.5])box('Fixed stage front rear foundation wall '+z,'white',[0,111,z],[82,76,10],'lift',guide);
 box('Fixed stage internal seat floor','iron',[0,76,36],[82,6,83],'lift',guide);
 // Fixed upper shaft guide is true cylindrical bore. Actual shaft radius
 // 17.8; polygon inradius of 18.2 remains >17.8 around full circle.
 box('Stage guide upper fixed dark collar seat','iron',[0,151,36],[94,6,94],'lift',guide);
 // replace center solid collar with true annular supported top seat below.
 const fixed=guide.children.at(-1);fixed.geometry.dispose();fixed.geometry=new T.ExtrudeGeometry((()=>{const s=planeShape(94,94,2);hole(s,0,0,18.2);return s})(),{depth:.006,bevelEnabled:false,curveSegments:32});fixed.geometry.translate(0,0,-.003);fixed.geometry.rotateX(-Math.PI/2);
 annulus('Actual fixed linear lift hollow sleeve','satin',[0,177,36],27,18.2,46,'lift',guide);
 // Shaft bottom115 at rest, at full travel160, always inside sleeve 154..200.
 const lift=group('Same retained dry vertical stage and specimen',guide);parts.lift=lift;
 cyl('Same moving linear guide shaft','steel',[0,178,36],17.8,126,'lift',lift);
 cyl('Same moving seated upper shaft flange','satin',[0,246,36],29,10,'lift',lift);
 // Hollow-look rectangular body surrounds separate fixed sleeve only above
 // its current top; shoulder remains positively seated at y251.
 box('Same moving white elevation column','white',[0,257,36],[59,12,60],'lift',lift);
 box('Same moving dark stage platform frame','blackpaint',[0,268,36],[92,10,87],'lift',lift);
 box('Same moving bright flat sample plate','silver',[0,275,36],[116,4,99],'lift',lift);
 box('Same inert teaching-size sample coupon','sample',[0,280,36],[60,6,32],'coupon',lift);
 // Fixed manual knob is a supported captive dry display selector; rotates
 // with the view stage only, not an actual gear ratio.
 box('Stationary manual knob side supporting block','iron',[54,143,36],[10,36,27],'lift',guide);
 cyl('Fixed side knob exterior collar','satin',[61,143,36],10,4,'lift',guide,'x');
 const knob=group('Same dry manual selector knob',guide,[63,143,36]);parts.knob=knob;
 cyl('Visible black manual Z lift selector knob','blackpaint',[9,0,0],17,18,'lift',knob,'x','lift');
 for(let i=0;i<24;i++){const a=i*Math.PI/12;box('Seated stage selector knurl '+i,'iron',[9,17*Math.cos(a),17*Math.sin(a)],[16,2,2],'lift',knob,'lift').rotation.x=a;}
 cyl('Manual Z selector inactive central cap','silver',[19,0,0],7,2,'lift',knob,'x','lift');
 // Fixed front passive indicator and recessed rear captive illustrative fittings.
 roundBox('Passive front blue indicator inset','blue',[ -203,38,188],[8,4,1],1,'controls',base);
 for(const x of [-235,235])bolt('Base front face keeper '+x,[x,38,188.1],'fasteners',base,'z',2,1.2);
 // Recessed connectors do not model functional contacts. Actual backing and
 // surrounding flanges at exact rear panel openings.
 const fittings=group('Stationary passive rear fitting plate and blind recesses',base);parts.fittings=fittings;
 const socket=planeShape(32,19,2);slot(socket,0,0,24,13);
 extrude('Rear external power blank surrounding frame','satin',socket,2,[198,38,-188.5],'fittings',fittings);
 const usb=planeShape(18,13,1.5);slot(usb,0,0,12,8);
 extrude('Rear external data blank surrounding frame','satin',usb,2,[242,38,-188.5],'fittings',fittings);
 box('Rear blind closed power recess face','dark',[198,38,-181],[23,12,1],'fittings',fittings);
 box('Rear blind closed data recess face','dark',[242,38,-181],[11,7,1],'fittings',fittings);
 for(const x of [181,215,231,253])bolt('Rear plate attached small screw '+x,[x,38,-188.1],'fasteners',fittings,'z',1.5,1.2);
 // Source-derived independent documentary typography, seated supported faces.
 label('Upper left documentary manufacturer designation',['KRÜSS'],'#24384b',null,[-235,450,83.2],53,13,frame);
 label('Front instrument title',['DROP SHAPE ANALYZER'],'#d5d7d1',null,[152,38,187.7],150,8,base);
 label('Front passive indicator title',['INERT DISPLAY'],'#d5d7d1',null,[-160,38,187.7],65,7,base);
 label('Manual dosing documentary legend',['MANUAL DOSING'],'#24384b',null,[0,458,42.2],31,5,dosing);
 label('Lift stage documentary designation',['MANUAL Z'],'#24384b',null,[0,105,87.7],62,11,guide);
 label('Rear passive blank fitting title',['PASSIVE FITTINGS'],'#d5d7d1',null,[80,49,-187.7],90,7,base,[0,Math.PI,0]);
 let state={...REST};function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded dry source pose');state={...p};lift.position.y=p.lift*DIMENSIONS.stageTravel;knob.rotation.x=p.lift*1.38;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===1&&Number.isFinite(p.lift)&&p.lift>=0&&p.lift<=1&&(!terminal||[0,1].includes(p.lift))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');return a==='lift'?{lift:1-p.lift}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label&&!h.object.userData.passThrough)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){
 if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');
 const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;
 if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}
 const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}
}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','dsa-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','dsa-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','dsa-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','dsa-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','dsa-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',lift:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='dsa-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='dsa-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}

