import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-07/summit-11000b.glb',bytes:491112,sha:'eced04ac3088e5e1a313fbab95ec1fcdc3488e687b91e2e4ba32f754480c8809'},history:{url:'/simulations/crystal-palace/working-models/05-07.glb.gz',bytes:109610,sha:'5f677aa1a239eaeb8f6dd3fba51209b0aa6243c018d466efe91fa930de98d35b',rawBytes:557312,rawSha:'934800a0ee03710576d158d5a974e3b838e7e0b107c772d25d856cd24c659cef'}});
export const DIMENSIONS=Object.freeze({width:.862,depth:.831,nominalOpticsHeight:.811,platenWidth:.745,platenDepth:.595,platenThickness:.020,chuckDiameter:.200,center:[.054,.0215],rollout:.400,step:.018,theta:5.7*Math.PI/180});
export const REST=Object.freeze({door:0,drawer:0,x:0,z:0,theta:0,hi:0,lo:0});
export const ACTIONS=Object.freeze(['door','drawer','x-minus','x-plus','z-minus','z-plus','theta','hi','lo']);
export const DURATIONS=Object.freeze({door:1450,drawer:1650,x:1100,z:1100,theta:1250,hi:950,lo:950});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.16,.89,-.86]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.65,1.55,2.82],target:[.12,.40,.25],height:1.94},front:{eye:[.17,.56,2.9],target:[.17,.40,.08],height:1.55},side:{eye:[2.8,.72,.23],target:[.17,.40,.26],height:1.98},rear:{eye:[-1.9,1.35,-2.43],target:[.17,.40,.25],height:2.03},
 chassis:{eye:[1.4,1.24,2.15],target:[0,.38,.06],height:1.16},bay:{eye:[.76,.66,1.8],target:[.054,.205,.26],height:.80},platen:{eye:[.74,1.23,1.33],target:[.054,.325,.0215],height:.77},positioners:{eye:[.45,.82,1.00],target:[.054,.377,.050],height:.54},chuck:{eye:[.42,.73,1.19],target:[.054,.29,.12],height:.50},tips:{eye:[.18,.53,.52],target:[.054,.329,.0215],height:.23},optics:{eye:[.68,.76,1.20],target:[.054,.61,-.05],height:.65},stageControls:{eye:[.054,.295,1.5],target:[.054,.231,.17],height:.45},controls:{eye:[.93,.43,1.12],target:[.386,.192,.32],height:.36},connections:{eye:[-.74,.72,-1.18],target:[.054,.29,-.38],height:.86},bench:{eye:[1.48,.60,.88],target:[.685,.12,-.033],height:.52}
});
export const PARTS=Object.freeze({
 chassis:'Black stationary Summit family frame and grounded feet; nominal external plan, local skin and supports inferred.',platen:'Actual continuous 745 × 595 × 20 mm documentary platen with a genuine circular opening. Not a measured installed opening.',bridge:'Stationary black support bridge and mechanically seated optical mount, source family photo.',optics:'Closed inert microscope housing, supported objective collar and dark lens face; no acquisition or calibrated optical path.',door:'Same dry front shield on a true supported hinge. Local swing and mounting geometry inferred; no real enclosure or interlock operation.',drawer:'Same retained rollout cradle with fitted slide support and an inferred 400 mm full-access dry display stroke, distinct from the original teaching solver. No actual movement or travel certification.',stage:'Nested retained documentary longitudinal/transverse slides; only the bounded dry display moves.',chuck:'Same nominal 200 mm circular chuck, rotary seat and physically supported inert specimen. No vacuum, electrical, thermal or calibrated surface claim.',coupon:'The same inert original teaching-size 8 × 6 mm sample illustration; no electrical connection to the separate simulator.',positioner:'Source-photo-informed pair of dry mounted positioner bodies and passive knob details. No real resolution, forces or calibration.',probe:'Same inert noncontact tip housing and supported exterior arm. At centered dry presentation the tips share the original nominal pad XY; the distal tip remains above the specimen plane. Dry raised position only; never electrically connected.',controls:'Visible passive indicator, knobs, switch and reliefs. No actual machine power, vacuum or safety operation.',connections:'Passive exterior connectors and physically joined cable runs, not actual guarded circuit, electrical ports or calibration.',fixture:'Independent inert external source-measure box illustration retained from the original teaching arrangement, not the real instrument.',fasteners:'Seated mechanical details, inferred local geometry.',plaque:'Author-generated documentary printed legends on physically seated source panels, not copied installed logos.'});
const MM=x=>x*.001;
const M={black:[0x25282a,.65,.12],rubber:[0x202325,.88,.03],navy:[0x26323a,.57,.19],iron:[0x353d40,.61,.24],steel:[0xc2c8c8,.32,.76],satin:[0x899599,.44,.63],dark:[0x161b1e,.62,.16],gray:[0x687477,.49,.49],lens:[0x263d47,.28,.25],brass:[0xb69351,.42,.52],red:[0xb33d31,.56,.11],orange:[0xc08039,.64,.10],green:[0x47745d,.65,.08],ivory:[0xbfc5bd,.55,.20],sample:[0x41656c,.40,.30],gold:[0xc8a65e,.49,.44],blue:[0x3e6282,.56,.18]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Cascade Microtech Summit 11000B-AP documentary reconstruction';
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

 // The documented metric platform plan is kept in the original coordinate frame.
 // The actual main black enclosure is an open structural frame, not a solid box.
 const base=group('Stationary grounded Summit chassis');parts.base=base;
 for(const x of [-376,376])for(const z of [-365,365]){
  cyl('Grounded black isolation foot '+x+' '+z,'rubber',[x,10,z],28,20,'chassis',base,'y',null,40);
  cyl('Visible seated steel foot upper shoulder '+x+' '+z,'satin',[x,23,z],18,6,'chassis',base,'y',null,32);
 }
 roundBox('Nominal 862 × 831 mm continuous lower formed black frame','black',[0,53.75,0],[862,831,55.5],8,'chassis',base,null,'y');
 // Foot upper shoulder ends at y26 and base lower face is y26.
 roundBox('Back structural lower bed','iron',[54,90,-103],[680,558,17],5,'chassis',base,null,'y');
 // The open working bay is shadowed by real side walls and a separate rear.
 for(const [x,w]of [[-337.5,39],[410.5,31]]){
  box('Continuous fixed vertical bay side rail '+x,'black',[x,190,-23],[w,220,719],'chassis',base);
  for(const z of [-245,278]){
   box('Fixed vertical corner post '+x+' '+z,'iron',[x,192,z],[w+10,216,54],'chassis',base);
   box('Seated broad corner platen bearing '+x+' '+z,'satin',[x,295,z],[w+20,10,62],'chassis',base);
  }
 }
 box('Continuous black rear bay wall','black',[54,190,-365],[744,220,23],'chassis',base);
 // True removable side skin with actual blind vent openings and seated screws.
 for(const sign of [-1,1]){
  const x=sign<0?-358:427,inner=sign<0?-357:426;
  box('Side dark recessed passive baffle '+sign,'dark',[inner,198,-188],[3,158,244],'chassis',base);
  const s=planeShape(254,164,5);
  for(let k=0;k<12;k++)slot(s,-96+k*17,0,5,100);
  extrude('Folded black external side cover with open slot relief '+sign,'navy',s,2,[x,198,-188],'chassis',base,'x');
  for(const z of [-304,-72])for(const y of [124,272])bolt('Side skin seated keeper '+sign+' '+z+' '+y,[x+sign*1.4,y,z],'fasteners',base,'x',3,0.8);
 }
 // Main platen continuous solid with true through-opening, not overlapping ring strips.
 const platen=group('Stationary brushed nominal platen',base);parts.platen=platen;
 const plane=planeShape(745,595,6);hole(plane,0,0,128);
 extrude('One continuous actual 745 × 595 × 20 mm platen with circular through-opening','steel',plane,20,[54,310,21.5],'platen',platen,'y');
 // Bearing bridge plates touch the underside. Toe screws seat on the same top surface.
 for(const x of [-304,412])for(const z of [-239,278]){
  cyl('Visible platen corner screw head '+x+' '+z,'steel',[x,321.1,z],8,2.2,'fasteners',platen,'y',null,32);
  cyl('Platen corner screw dark blind recess '+x+' '+z,'dark',[x,322.4,z],3,0.4,'fasteners',platen,'y',null,24);
 }
 // Source visible platen markings are small relief dots, not claimed functional attachment holes.
 for(const x of [-280,-249,-220,328,359,390])for(const z of [-205,-151,-97,-43,11,65,119,173,227]){
  cyl('Passive flush platen locator relief '+x+' '+z,'gray',[x,320.15,z],2.2,.3,'platen',platen,'y',null,12);
 }
 annulus('Same real open upper TopHat perimeter collar','satin',[54,324,21.5],144,113,8,'platen',platen,'y');
 for(let i=0;i<10;i++){
  const a=i*2*Math.PI/10,x=54+132*Math.cos(a),z=21.5+132*Math.sin(a);
  cyl('TopHat perimeter seated keeper '+i,'steel',[x,329,z],4,2,'fasteners',platen,'y',null,24);
 }
 // The visible right separate accessory ring is open and mechanically supported;
 // no undocumented installed tool or operational port is asserted.
 const accessory=group('Passive source-family separate right platen fixture',platen);
 annulus('Separate illustrated open right silver ring seat','satin',[332,325,-72],58,38,10,'platen',accessory,'y');
 annulus('Separate illustrated raised hollow right fixture','steel',[332,347,-72],55,39,34,'platen',accessory,'y');
 annulus('Separate illustrated upper perimeter shoulder','steel',[332,366,-72],58,40,4,'platen',accessory,'y');
 for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl('Right fixture outer relief fastener '+i,'steel',[332+49*Math.cos(a),369,-72+49*Math.sin(a)],3.4,2,'fasteners',accessory,'y',null,18)}
 // The stationary rear support bridge is a genuinely seated pair of legs and beam.
 const bridge=group('Stationary optical support bridge',platen);parts.bridge=bridge;
 for(const x of [-247,355]){
  roundBox('Bridge black lower seated foot '+x,'iron',[x,327,-197],[96,88,14],7,'bridge',bridge,null,'y');
  roundBox('Stationary black bridge column '+x,'black',[x,406,-197],[66,144,75],4,'bridge',bridge);
  for(const z of [-225,-170])bolt('Bridge foot keeper '+x+' '+z,[x+38,335,z],'fasteners',bridge,'y',4,2);
 }
 roundBox('Continuous rectangular black bridge crossbeam','navy',[54,510,-197],[690,64,95],5,'bridge',bridge);
 for(const x of [-247,-157,-67,175,265,355])for(const z of [-227,-167])bolt('Bridge top fastener '+x+' '+z,[x,543,z],'fasteners',bridge,'y',3.5,2);
 // Rear connector banks, sourced visible external fittings. Local pitch inferred.
 for(const side of [-1,1]){
  const x=54+side*221;
  roundBox('Fixed bridge connector bank mounting foot '+side,'satin',[x,548,-213],[130,48,12],3,'connections',bridge,null,'y');
  roundBox('Seated rear bridge silver connector bank '+side,'satin',[x,576,-213],[130,45,12],4,'connections',bridge);
  for(const dx of [-44,0,44])for(const y of [566,587]){
   annulus('Visible passive connector threaded surround '+side+' '+dx+' '+y,'brass',[x+dx,y,-204],7,3.1,6,'connections',bridge,'z');
   cyl('Recessed blind dark connector insert '+side+' '+dx+' '+y,'dark',[x+dx,y,-206],3,2,'connections',bridge,'z',null,24);
  }
 }
 // External microscope body: modern family visible form, not an asserted serial.
 const optics=group('Fixed closed optical head and objective mounting',bridge);parts.optics=optics;
 roundBox('Rear black vertical optics mounting post','black',[54,674,-190],[100,264,88],5,'optics',optics);
 roundBox('Seated bridge optical forward support bracket','iron',[54,548,-116],[112,104,80],7,'optics',optics);
 roundBox('Fixed dark optic linear rail housing','dark',[54,638,-90],[98,202,49],5,'optics',optics);
 // The silhouette uses the OEM photo-style tapered polygon, with separate skin.
 const silhouette=[[-49,470],[49,470],[57,502],[57,676],[39,751],[-39,751],[-57,710],[-57,508]];
 polygon('Closed black tapered documentary microscope housing','black',silhouette,84,[54,0,-36],'optics',optics);
 const face=[[-46,500],[46,500],[49,530],[49,675],[32,742],[-32,742],[-49,690],[-49,531]];
 polygon('Visible black microscope front inset skin','navy',face,3,[54,0,7.5],'optics',optics);
 // Objective collar and lens are fitted axial solids with a real open nose ring.
 cyl('Fixed optical lower mounting cylinder','iron',[54,448,-36],36,44,'optics',optics,'y',null,56);
 cyl('Visible seated bright lower objective shoulder','steel',[54,407,-36],29,38,'optics',optics,'y',null,56);
 annulus('Objective genuine lower annular nose with blind glass recess','satin',[54,383,-36],25,18.5,10,'optics',optics,'y');
 cyl('Inert dark objective disk seated inside nose bore','lens',[54,382,-36],18.5,2.8,'optics',optics,'y',null,64);
 for(const sign of [-1,1]){
  cyl('Microscope visible side knob collar '+sign,'satin',[54+sign*58.5,611,-35],16,3,'optics',optics,'x',null,40);
  cyl('Passive dark microscope side knob '+sign,'black',[54+sign*72,611,-35],24,24,'controls',optics,'x',null,48);
  for(let j=0;j<18;j++){const a=j*Math.PI/9;cyl('Optics knob visible relief '+sign+' '+j,'black',[54+sign*72,611+23*Math.cos(a),-35+23*Math.sin(a)],1.1,22,'controls',optics,'x',null,8)}
 }
 // Seated top electrical-looking visible cabinet is passive, no actual routing.
 roundBox('Nominal-height upper mounted dark cap','iron',[54,808.5,-190],[96,77,5],4,'optics',optics,null,'y');
 label('Upper optical housing documentary legend',['MICROSCOPE'],'#d5d9d3',null,[54,625,9.15],80,14,optics);
 // Side tall passive lever is anchored into the steel mount and not a live Z actuator.
 roundBox('Left external lever mounting bracket','iron',[-378,161,237],[44,88,50],5,'controls',base);
 cyl('External tall lever pivot collar','satin',[-405,161,237],15,12,'controls',base,'x',null,32);
 tube('Physically continuous inert tall black lever shaft','black',[[-411,161,237],[-411,221,237],[-407,294,251],[-401,335,258],[-397,399,258]],7,'controls',base);
 cyl('Seated external tall black handle grip','rubber',[-397,446,258],10,94,'controls',base,'y',null,36);
 // The fixed panel lower axis rail supports the moving rollout on exact sliding faces.
 const fixed=group('Fixed rollout bearing and cabinet guide seats',base);parts.fixed=fixed;
 for(const x of [-166,274]){
  box('Stationary continuous ground rail seat '+x,'iron',[x,92,-10],[38,21,538],'drawer',fixed);
  box('Stationary raised rollout bearing guide '+x,'steel',[x,104.75,-10],[30,4.5,538],'drawer',fixed);
 }
 // Same rollout cradle; supported overlap remains positive through the full dry stroke.
 const drawer=group('One retained rolling carriage and specimen cradle',base);parts.drawer=drawer;
 for(const x of [-166,274]){
  box('Moving captured rolling guide underside '+x,'satin',[x,111,26],[32,8,468],'drawer',drawer);
 }
 roundBox('Moving full support rollout deck','steel',[54,126,46],[570,420,22],5,'drawer',drawer,null,'y');
 // Plate backside bears directly against the guide top and the deck underside.
 for(const x of [-166,274])box('Moving rail deck mounting seat '+x,'iron',[x,115.5,46],[34,1,420],'drawer',drawer);
 // Front visible latch is solid but a passive dry documentary control.
 roundBox('Rollout front grip backing block','iron',[54,141,254],[172,27,18],4,'drawer',drawer,null,'drawer');
 for(const x of [4,104])box('Rollout actual handle end foot '+x,'steel',[x,142,274],[18,24,22],'drawer',drawer,null,'drawer');
 shaft('Rollout actual seated horizontal dry handle','steel',[4,142,285],[104,142,285],9,'drawer',drawer,'drawer',48);
 // Orthogonal dry carriage exact retained axes; each underside sits on guide, not floats.
 const stage=group('Moving rollout stage base',drawer);parts.stage=stage;
 roundBox('Wide fixed-to-rollout nested carriage plinth','iron',[54,151,21.5],[270,272,28],5,'stage',stage,null,'y');
 for(const z of [-49,92])box('Stationary transverse rail seat '+z,'steel',[54,167, z],[262,4,23],'stage',stage);
 const xslide=group('Same transverse X slide retained on steel rail pair',stage);parts.xslide=xslide;
 roundBox('Dry X-stage carriage body','satin',[54,178,21.5],[220,212,18],4,'stage',xslide,null,'y');
 for(const x of [-8,116])box('Moving X-carriage upper longitudinal guide '+x,'steel',[x,190,21.5],[19,6,206],'stage',xslide);
 const zslide=group('Same longitudinal Z slide retained above X carriage',xslide);parts.zslide=zslide;
 roundBox('Dry Z-stage nest carried by X slide','gray',[54,207,21.5],[198,185,28],3,'stage',zslide,null,'y');
 // Exact annular stationary support and moving coaxial rotor. Axial/radial seat
 // separate, no cylinder occupying the same shaft volume.
 cyl('Fixed circular pedestal below rotary joint','iron',[54,238.5,21.5],79,35,'chuck',zslide,'y',null,64);
 cyl('Same rotary shaft seated lower shoulder','steel',[54,262.5,21.5],36,13,'chuck',zslide,'y',null,64);
 annulus('Stationary true annular rotary bearing seat','satin',[54,262.5,21.5],78,36.5,13,'chuck',zslide,'y');
 const rotor=group('Same rotary chuck and specimen assembly',zslide,[54,0,21.5]);parts.rotor=rotor;
 cyl('Rotating dry lower plate seated on bearing top','steel',[0,272,0],100,6,'chuck',rotor,'y',null,64);
 annulus('Same nominal 200 mm outer metallic chuck rim','satin',[0,284.5,0],100,87,19,'chuck',rotor,'y');
 cyl('Same fitted dark central chuck platter','gray',[0,284.5,0],86.8,19,'chuck',rotor,'y',null,96);
 // Shallow documentary concentric reliefs on actual top, no vacuum path or holes.
 for(const r of [24,43,61,79])annulus('Passive concentric chuck engraved-look relief '+r,'dark',[0,294.15,0],r+.28,r,.3,'chuck',rotor,'y');
 for(let j=0;j<24;j++){const a=j*Math.PI/12;cyl('Same outer rim seated radial tick '+j,'steel',[94*Math.cos(a),294.2,94*Math.sin(a)],.6,.4,'chuck',rotor,'y',null,10)}
 const coupon=group('Same inert original teaching-sized coupon',rotor);parts.coupon=coupon;
 roundBox('Exact 8 × 6 mm inert teaching coupon body','sample',[0,294.6,0],[8,6,1.2],.35,'coupon',coupon,null,'y');
 for(const x of [-.5,.5])box('Exact 100 µm documentary gold pad '+x,'gold',[x,295.23,0],[.1,.06,.1],'coupon',coupon);
 // Rotary manual exterior control is present for dry inspection only.
 cyl('Same seated exterior theta knob collar','satin',[54,247,104],14,8,'stage',zslide,'z',null,32);
 cyl('Visible black theta knob','black',[54,247,118],18,20,'stage',zslide,'z','theta',40);
 for(let j=0;j<18;j++){const a=j*Math.PI/9;cyl('Theta knob grip relief '+j,'black',[54+17*Math.cos(a),247+17*Math.sin(a),118],1.0,20,'stage',zslide,'z','theta',8)}
 // Dry carriage knobs are fixed on exterior stationary source mount, not actual actuators.
 for(const [x,z,key,sign]of [[-105,233,'x-minus',-1],[213,233,'x-plus',1],[-55,199,'z-minus',-1],[163,199,'z-plus',1]]){
  box('Carriage external knob supported mount '+key,'iron',[x,143,z],[27,29,24],'stage',stage);
  cyl('Carriage external axis seated knob collar '+key,'satin',[x,143,z+15],10,6,'stage',stage,'z',null,28);
  cyl('Carriage exterior dry selector knob '+key,'black',[x,143,z+27],14,18,'stage',stage,'z',key,36);
 }
 // Actual supported dry hinge. Pin and annular sleeves occupy separate axial intervals.
 const hinge=group('Stationary true front shield hinge joint',base);parts.hinge=hinge;
 const HX=-308,HZ=333;
 for(const y of [120,265]){
  box('Fixed shield hinge support web '+y,'iron',[-329,y,326],[23,21,26],'door',hinge);
  annulus('Fixed true hollow hinge sleeve '+y,'steel',[HX,y,HZ],10,4.7,20,'door',hinge,'y');
 }
 cyl('One fixed real hinge pin','steel',[HX,192.5,HZ],4.5,171,'door',hinge,'y',null,40);
 for(const y of [105,280])cyl('Fixed hinge pin retaining head '+y,'satin',[HX,y,HZ],7,4,'door',hinge,'y',null,32);
 const door=group('Same dry access shield with true retained hinge',base,[HX,192,HZ]);parts.door=door;
 for(const y of [-46,47]){
  annulus('Moving shield exact hollow hinge knuckle '+y,'satin',[0,y,0],10,4.7,30,'door',door,'y','door');
  box('Moving shield hinge leaf seated at outside of sleeve '+y,'steel',[13,y,0],[8,24,8],'door',door,'door');
 }
 // Flat panel with genuine rounded contour, supported by both hinge leaves.
 roundBox('Same formed black front access shield panel','black',[337,0,0],[640,188,10],7,'door',door,'door');
 roundBox('Shield visible seated charcoal exterior face','navy',[337,0,6.5],[618,166,3],5,'door',door,'door');
 for(const x of [34,638])for(const y of [-71,71])bolt('Shield face keeper '+x+' '+y,[x,y,8.5],'fasteners',door,'z',4,1);
 for(const x of [493,590])box('Dry shield actual handle foot '+x,'iron',[x,21,16],[18,24,16],'door',door,'door');
 shaft('Dry shield seated bright horizontal grip','steel',[493,21,28],[590,21,28],9,'door',door,'door',40);
 label('Shield documentary source identity',['SUMMIT 11000B-AP'],'#dbded3',null,[175,45,8.15],225,24,door);
 label('Shield documentary dry designation',['DRY DISPLAY'],'#c4c9bf',null,[175,13,8.15],144,13,door);
 // Seated front-right passive panel, matching family external controls visually.
 const controls=group('Stationary passive operator face',base);parts.controls=controls;
 box('Right front panel fixed support seat','iron',[410,199,333],[38,179,16],'controls',controls);
 roundBox('Right front dark operator control plate','black',[410,199,344],[42,174,6],3,'controls',controls);
 cyl('Visible passive red emergency-form cap collar','satin',[410,256,352],15,10,'controls',controls,'z',null,32);
 cyl('Unpowered passive red emergency-form cap','red',[410,256,364],17,14,'controls',controls,'z',null,48);
 for(const [y,col]of [[216,'orange'],[187,'black'],[158,'black']]){
  cyl('Passive front control mount '+y,'satin',[410,y,350],8,6,'controls',controls,'z',null,32);
  cyl('Unpowered front control face '+y,col,[410,y,355],7,4,'controls',controls,'z',null,32);
 }
 label('Front operator passive warning',['INERT'],'#e6e9dc',null,[410,127,347.15],35,10,controls);
 // Two detailed exterior manipulators, each seat is supported directly on the platen.
 const probeGroups=[];
 for(const sign of [-1,1]){
  const key=sign<0?'hi':'lo',X=54+sign*211,Z=66;
  const holder=group('Fixed seated '+key+' documentary positioner',platen);parts[key+'Body']=holder;
  roundBox('Actual seated bright positioner base '+key,'steel',[X,327,Z],[110,118,14],4,'positioner',holder,null,'y');
  for(const x of [X-44,X+44])for(const z of [Z-46,Z+46])bolt('Positioner base keeper '+key+' '+x+' '+z,[x,335,z],'fasteners',holder,'y',4,2);
  roundBox('Actual fixed black positioner main housing '+key,'black',[X,365,Z],[77,62,92],5,'positioner',holder);
  // Visible fixed body knob collars seat against its actual faces.
  cyl('Exterior positioner fixed front bright knob collar '+key,'satin',[X,366,Z+50],22,8,'positioner',holder,'z',null,48);
  cyl('Exterior actual large silver circular knob face '+key,'steel',[X,366,Z+62],27,16,'positioner',holder,'z',null,56);
  cyl('Exterior dark positioner central knob inset '+key,'iron',[X,366,Z+70.5],9,1,'positioner',holder,'z',null,40);
  for(let j=0;j<22;j++){const a=j*Math.PI/11;cyl('Positioner knob relief '+key+' '+j,'satin',[X+26*Math.cos(a),366+26*Math.sin(a),Z+62],1,15,'positioner',holder,'z',null,8)}
  cyl('Positioner external side knob collar '+key,'satin',[X+sign*42,366,Z],15,7,'positioner',holder,'x',null,36);
  cyl('Positioner external side dry adjustment knob '+key,'black',[X+sign*53,366,Z],20,16,'positioner',holder,'x',null,40);
  cyl('Positioner passive vertical relief screw stem '+key,'steel',[X,404,Z-16],5,16,'positioner',holder,'y',null,24);
  cyl('Positioner top passive knob '+key,'satin',[X,418,Z-16],13,12,'positioner',holder,'y',null,40);
  // The moving inward carrier touches a vertical fixed guide face, preserving
  // a physical seat throughout its small noncontact inspection lift.
  const g=group('Same retained noncontact raised probe carrier '+key,holder);parts[key]=g;probeGroups.push([key,g]);
  box('Moving retained vertical probe slider '+key,'satin',[X-sign*46.5,376,Z],[16,32,47],'probe',g,key);
  box('Moving inward-supported arm saddle '+key,'iron',[X-sign*62.5,381,Z],[16,22,30],'probe',g,key);
  const A=[X-sign*70.5,381,Z],B=[54+sign*72,344,35],C=[54+sign*21,307,21.5],D=[54+sign*.5,304.5,21.5];
  shaft('Same thick external supported insulated probe arm '+key,'brass',A,B,5,'probe',g,key,40);
  shaft('Same passive tapered metal probe shaft '+key,'steel',B,C,1.25,'probe',g,key,32);
  shaft('Same sealed inert distal tip, above the specimen plane '+key,'gold',C,D,.42,'probe',g,key,24);
  // End collar on fixed outer face; passive external cable from rear bank.
  cyl('Positioner passive external lead socket '+key,'satin',[X,376,Z-49],6,7,'connections',holder,'z',null,32);
  cyl('Positioner external lead strain relief '+key,'rubber',[X,376,Z-56],4,7,'connections',holder,'z',null,24);
  // Exterior cable ends on the corresponding fixed mounted connector.
  const bx=54+sign*221;
  cyl('External fitted bridge cable coupling '+key,'satin',[bx,566,-197],4.8,8,'connections',bridge,'z',null,32);
  cyl('External fitted bridge lead strain relief '+key,'rubber',[bx,566,-190],3.7,6,'connections',bridge,'z',null,24);
  tube('One continuous closed external positioner lead '+key,'black',[[bx,566,-187],[bx,566,-170],[bx+sign*25,522,-123],[X+sign*27,462,-74],[X,397,-29],[X,376,Z-73],[X,376,Z-59.5]],3.1,'connections',base);
 }
 // Rear passive connector plate is seated against the actual back wall.
 const rear=group('Stationary passive rear connector face',base);parts.rear=rear;
 roundBox('Rear actual exterior inset connector panel','iron',[109,180,-378],[480,143,3],4,'connections',rear);
 for(const x of [-91,-41,9,59,109,159,209,259,309]){
  annulus('Rear passive connector rim '+x,'steel',[x,190,-383],10,4.2,7,'connections',rear,'z');
  cyl('Rear passive blind connector dark interior '+x,'dark',[x,190,-381],4.1,2,'connections',rear,'z',null,24);
 }
 for(const x of [-107,325])for(const y of [119,240])bolt('Rear source face keeper '+x+' '+y,[x,y,-380.1],'fasteners',rear,'z',3,1.2);
 label('Rear independent documentary designation',['CASCADE MICROTECH'],'#d4d9cf',null,[109,231,-379.65],232,18,rear,[0,Math.PI,0]);
 label('Rear passive connector identity',['PASSIVE CONNECTIONS'],'#d4d9cf',null,[109,138,-379.65],215,13,rear,[0,Math.PI,0]);
 // External, distinctly separate teaching box, old donor arrangement. No live cable/net.
 const fixture=group('Independent passive external teaching box');parts.fixture=fixture;
 for(const x of [598,772])for(const z of [-147,81])cyl('Grounded external box foot '+x+' '+z,'rubber',[x,5,z],13,10,'fixture',fixture,'y',null,28);
 roundBox('Separate teaching source shell','iron',[685,73,-33],[238,126,293],5,'fixture',fixture);
 roundBox('Separate teaching box front dark panel','black',[685,73,115],[228,116,4],4,'fixture',fixture);
 roundBox('External blank unpowered display inset','lens',[643,78,118],[111,68,2],3,'fixture',fixture);
 for(const x of [735,770]){
  annulus('Separate teaching box passive connector surround '+x,x===735?'red':'black',[x,72,121],11,5,8,'fixture',fixture,'z');
  cyl('Separate teaching box sealed blind center '+x,'dark',[x,72,119],4.8,2,'fixture',fixture,'z',null,24);
 }
 label('External separate fixture legend',['EXTERNAL DC SOURCE'],'#d7ddd2',null,[685,121,117.15],183,12,fixture);
 label('External separate documentary legend',['INACTIVE / NO LINK'],'#c6cec2',null,[685,24,117.15],171,10,fixture);
 let state={...REST};
 function displayPose(p){
  if(!poseValid(p,false))throw Error('Invalid bounded dry source pose');
  state={...p};door.rotation.y=-1.50*p.door;drawer.position.z=DIMENSIONS.rollout*p.drawer;
  xslide.position.x=DIMENSIONS.step*p.x;zslide.position.z=DIMENSIONS.step*p.z;rotor.rotation.y=DIMENSIONS.theta*p.theta;
  for(const [k,g]of probeGroups)g.position.y=.008*p[k];root.updateMatrixWorld(true);return {...state}
 }
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}

export function poseValid(p,terminal=true){
 if(!p||Object.keys(p).length!==7||!Object.keys(REST).every(k=>Number.isFinite(p[k])))return false;
 if(!['door','drawer','theta','hi','lo'].every(k=>p[k]>=0&&p[k]<=1)||!['x','z'].every(k=>Math.abs(p[k])<=1))return false;
 if(terminal&&(!['door','drawer','theta','hi','lo'].every(k=>[0,1].includes(p[k]))||!['x','z'].every(k=>[-1,0,1].includes(p[k]))))return false;
 return p.drawer===0||p.door===1&&p.x===0&&p.z===0&&p.theta===0&&p.hi===1&&p.lo===1;
}
export function transition(p,a){
 if(!poseValid(p,true))throw Error('Invalid current canonical dry pose');
 if(a==='door')return p.drawer===0?{...p,door:1-p.door}:null;
 if(a==='drawer')return p.door===1&&p.x===0&&p.z===0&&p.theta===0&&p.hi===1&&p.lo===1?{...p,drawer:1-p.drawer}:null;
 if(a==='hi'||a==='lo'||a==='theta')return p.drawer===0?{...p,[a]:1-p[a]}:null;
 if(!ACTIONS.includes(a)||p.drawer!==0)return null;
 const k=a[0],d=a.endsWith('plus')?1:-1,v=p[k]+d;return Math.abs(v)<=1?{...p,[k]:v}:null;
}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){
 if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');
 const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;
 if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}
 const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}
}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','sum-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','sum-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','sum-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','sum-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','sum-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',drawer:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',theta:'BUTTON',hi:'BUTTON',lo:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='sum-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='sum-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
