import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-01/dektakxt.glb',bytes:359004,sha:'f8e8c74e0ec9bf7221a6d7a5723e0c8977e7f4af195a229b1dcea63d48347cef'},history:{url:'/simulations/crystal-palace/working-models/05-01.glb.gz',bytes:113998,sha:'eb6fc8c3bf90439104b8eb5228e391078be71735889e6f9242728eee01313229',rawBytes:757452,rawSha:'e6358739d17f1298752a8419627721bb55208b292079cab53c09b8d97bb92cbc'}});
// Enclosure envelope from the original station's cited legacy facility drawing.
// Dry angle, support sections, slider steps and internal dimensions are estimates.
export const DIMENSIONS=Object.freeze({width:.594,height:.445,depth:.546,nominalOpenHeight:.727,manualFixture:.1016,nominalTipRadius:1e-6});
export const MAX_DOOR=Math.PI/2,STEP=.018,KNOB_SWEEP=.55,REST=Object.freeze({door:0,x:0,z:0});
export const ACTIONS=Object.freeze(['door','x-minus','x-plus','z-minus','z-plus']);
export const VIEWS=Object.freeze({
 overview:{eye:[.88,.66,1.25],target:[-.16,.27,0],height:1.26},front:{eye:[-.16,.33,1.5],target:[-.16,.27,0],height:1.22},side:{eye:[1.35,.45,-.01],target:[-.16,.28,0],height:1.10},rear:{eye:[-.94,.67,-1.22],target:[-.16,.27,0],height:1.30},
 enclosure:{eye:[.62,.53,1.10],target:[0,.29,.03],height:.78},interior:{eye:[.015,.43,.82],target:[0,.235,.03],height:.48},stage:{eye:[.30,.50,.80],target:[0,.16,.03],height:.27},sensor:{eye:[.12,.35,.53],target:[0,.285,.03],height:.13},needle:{eye:[.04,.253,.10],target:[.002,.240,.03],height:.012},tip:{eye:[.018,.236904,.044],target:[.002,.2368995,.03],height:.000030},hinge:{eye:[.39,.66,-.67],target:[0,.433,-.005],height:.32},controls:{eye:[-.65,.38,.84],target:[-.38,.16,.22],height:.49},display:{eye:[-.48,.31,.83],target:[-.54,.245,-.03],height:.53}
});
export const PARTS=Object.freeze({
 enclosure:'Photo-informed white environmental shroud with tapered sides, sloped front and actual bent smoked acrylic lift cover. Legacy closed envelope is documented; individual wall and curved profiles are reconstructed.',
 door:'Same modeled smoked front cover rotates about two upper hinges. Dry visual access only; exact angle and hinge hardware inferred, not an operation or safety procedure.',
 handle:'Fitted passive central pull grip on the same physical cover. Its motion changes the documentary display only.',
 hinge:'Two mounted interleaved hollow sleeve joints with a common axis and finite clearance. Visible hinge placement is documented; hardware sections are inferred.',
 base:'Separate navy profiler casting and visible deck within the independent environmental enclosure. Source-supported external shape; hidden instrument construction is not asserted.',
 feet:'Grounded standard dark base-foot arrangement, not pneumatic isolation simulation. Dimensions and exact mounting inferred.',
 bridge:'Continuous pale C-shaped bridge seated to the navy base, matching the documented manual-stage photographs.',
 head:'Blue hooded measurement-head silhouette on the bridge. Camera, illuminator and sensor are inert visible forms, not functioning measuring electronics.',
 sensor:'Documentary visible sensor carrier and stylus arm. The stylus stays raised throughout dry stage inspection; no contact force, acquisition or calibration.',
 stylus:'One-micrometre nominal radius is the existing register/virtual exercise parameter, a physical model-scale geometric tip, not a measured installed tip. Shank and tapered support are inferred.',
 scan:'Stationary source-informed scan bed and lower guide structure. No scan motor, encoder or actuation is modeled here.',
 yslide:'The same illustrative manual longitudinal slide translates along its dry guide with the sample always below the stationary raised stylus. Travel stops for this display are inferred ±18 mm, not the full equipment specification.',
 xslide:'The actual second nested dry manual cross-slide moves in the independent X direction. Display movement bounds are inferred ±18 mm.',
 fixture:'Source-supported manual 101.6 mm square platform shape, passive leveling supports and the same inert specimen. No vacuum chuck, calibrated surface, real leveling or tilt.',
 specimen:'A flat inert 25 mm square display coupon on the non-vacuum platform; not a traceable calibration standard or the original solver reference.',
 controls:'Photographed manual-positioning lever and knob families. Two named virtual knobs rotate about their own mounted axis and step the associated dry slider visually; their rotation and screw lead are illustrative, not real coarse/fine behavior.',
 rear:'Passive, sealed visible rear panel and connection reliefs. No live connection or instrument internal electronics.',
 workstation:'Source-informed separate blank monitor, passive keyboard and external control silhouettes. Exact accessory variant and construction inferred.',
 safety:'Inert external emergency control box silhouette as documented by Caltech. No electrical or emergency-control function is simulated.',
 fasteners:'Seated visible fastener and support reliefs; exact pitch, mounting details and metallurgy are inferred.',
 plaque:'Source-authored identity or inactive-documentary words, not reproduced manufacturer warning graphics or certified labels.'
});
const MM=x=>x*.001;
const M={ivory:[0xd5d7d0,.56,.14],ivoryEdge:[0xaeb8b4,.50,.22],ivoryDark:[0x939e9b,.65,.20],navy:[0x28465a,.45,.22],navyEdge:[0x203549,.50,.19],navyDark:[0x192d3a,.55,.20],head:[0x284b64,.48,.20],black:[0x222628,.65,.13],rubber:[0x23282a,.88,.02],stage:[0x2b3133,.55,.42],steel:[0xb1b6b4,.35,.72],satin:[0x858f90,.43,.64],darkSteel:[0x4d5e62,.50,.51],brass:[0xa58445,.43,.65],ceramic:[0xc9c8bc,.62,.06],coupon:[0x8b9ba1,.30,.53],screen:[0x17282d,.62,.02],key:[0x3a4142,.73,.08],red:[0xb73735,.52,.04],yellow:[0xd7ae3d,.59,.03],green:[0x3c7059,.55,.08],labelBlue:[0x2f607b,.55,.08],smokeEdge:[0x222d2d,.36,.12]};
const HW=297,HZ=273,PY=439,PZ=-8,TRAVEL=STEP*1000;
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='DektakXT photo-informed documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 mats.smoke=new T.MeshStandardMaterial({name:'Observed dark smoked acrylic',color:0x293c3d,transparent:true,opacity:.57,roughness:.26,metalness:.05,depthWrite:false,side:T.DoubleSide});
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
 // True tapered cover strips and angular bent pane: independent thickness.
 function band(n,m,A,B,d,o,p=root,a=null,inward=1){
  // A/B: [leftX,rightX,y,z] and inward normal toward the shell interior.
  const dy=B[2]-A[2],dz=B[3]-A[3],l=Math.hypot(dy,dz),iy=-dz/l*d*inward,iz=dy/l*d*inward;
  const v=[[A[0],A[2],A[3]],[A[1],A[2],A[3]],[B[1],B[2],B[3]],[B[0],B[2],B[3]]];
  const q=v.concat(v.map(([x,y,z])=>[x,y+iy,z+iz]));
  return solid(n,m,q,[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0],o,p,a)
 }
 function sidePanel(n,m,sign,profile,o,p=root){const W=y=>HW-.30*Math.max(0,y-145),N=profile.length,v=[];
  for(const offset of [0,-8])for(const [y,z]of profile)v.push([sign*(W(y)+offset),y,z]);
  const faces=T.ShapeUtils.triangulateShape(profile.map(([y,z])=>new T.Vector2(y,z)),[]),tri=[];for(const [a,b,c]of faces)tri.push(a,b,c,a+N,c+N,b+N);
  for(let i=0;i<N;i++){const j=(i+1)%N;tri.push(i,j,j+N,i,j+N,i+N)}
  return solid(n,m,v,tri,o,p)
 }
 const bolt=(n,q,o,p=root,axis='y',r=2.1,h=2)=>cyl(n,'steel',q,r,h,o,p,axis,null,6);
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}
 const encl=group('Independent fitted environmental enclosure');parts.enclosure=encl;
 // Source exterior shell, no hidden electrical integration. Closed W594 D546 H445.
 const prof=[[0,273],[137,273],[173,255],[427,57],[435,-12],[438,-72],[434,-181],[418,-233],[386,-255],[290,-269],[0,-273]];
 for(const s of [-1,1]){
  sidePanel('Tapered ivory acrylic side shell '+s,'ivory',s,prof,'enclosure',encl);
  // Matching source sloping front returns: fixed white shoulders form the
  // perimeter of the real hinged glass aperture; the smoky panel is separate.
  for(const [i,A,B]of [[0,[253,297,146,260],[253,288.6,176,248]],[1,[253,288.6,176,248],[208,212.4,427,57]],[2,[208,212.4,427,57],[202,210,435,-12]]]){
   const f=q=>s===1?q:[-q[1],-q[0],q[2],q[3]];band('Fixed sloped white aperture return '+s+' '+i,'ivory',f(A),f(B),5,'enclosure',encl,null,-1)
  }
 }
 box('Grounded white lower front fascia','ivory',[0,70.5,269],[578,141,8],'enclosure',encl);
 for(const s of [-1,1])box('Fitted inner front fascia to side-shell return '+s,'ivoryEdge',[s*286,70.5,259],[7,141,12],'enclosure',encl);
 box('Front fascia upper internal seated rail','ivoryEdge',[0,141.75,266],[506,2.5,12],'enclosure',encl);
 // Arch-shaped narrow roof and back shell connect the side walls physically.
 const roof=[[435,-16.5],[438,-72],[434,-181],[418,-233],[386,-255],[290,-269],[.1,-273]];
 const section=(y,z)=>[-(HW-.30*Math.max(0,y-145)),HW-.30*Math.max(0,y-145),y,z];
 for(let i=0;i<roof.length-1;i++)band('Contiguous fixed ivory roof and rear skin '+i,'ivory',section(...roof[i]),section(...roof[i+1]),7,'enclosure',encl,null,-1);
 // Recessed edge closure with separate clearance slots for both moving hinges.
 for(const [a,b]of [[-202,-113],[-87,87],[113,202]])box('Fixed seated roof front closure lip '+a,'ivoryEdge',[(a+b)/2,427.5,-13.65],[b-a,3,8.3],'enclosure',encl);
 // The fixed back closure ends at the floor; recessed rear service channel is
 // decorative/external rather than asserting internal wiring or ventilation.
 box('Lower rear inner grounded seam support','ivoryEdge',[0,34,-266],[568,68,6],'enclosure',encl);
 for(const s of [-1,1]){
  box('Grounded lower side interior return '+s,'ivoryEdge',[s*289,10,0],[11,20,526],'enclosure',encl);
  for(const z of [-194,194])box('Enclosure dark floor pad '+s+' '+z,'rubber',[s*280,2,z],[22,4,32],'feet',encl);
 }
 label('Documentary DektakXT lower fascia identity',['DektakXT'],'#315971',null,[-171,74,273.15],165,45,encl);
 label('Documentary Bruker lower fascia identity',['BRUKER'],'#283e4e',null,[187,87,273.15],110,37,encl);
 // Source-visible two upper discrete front lift hinges. Moving cover attaches
 // to actual hollow sleeves, not a closed solid cylinder intersecting a hinge.
 const door=group('Same bent smoked acrylic lift cover',root,[0,PY,PZ]);parts.door=door;
 const A=[-199,199,429,-7],T0=[-201,201,429,55],B=[-250,250,176,248],C=[-250,250,146,260];
 const local=q=>[q[0],q[1],q[2]-PY,q[3]-PZ];
 const inset=q=>[q[0]+7,q[1]-7,q[2],q[3]];
 band('Observed smoked acrylic upper crown pane','smoke',local(inset(A)),local(inset(T0)),4,'door',door,'door');
 band('Observed smoked acrylic upper sloped pane','smoke',local(inset(T0)),local(inset(B)),4,'door',door,'door');
 band('Observed smoked acrylic lower lip pane','smoke',local(inset(B)),local(inset(C)),4,'door',door,'door');
 for(const s of [-1,1]){
  const edge=q=>s===1?[q[1]-7,q[1],q[2],q[3]]:[q[0],q[0]+7,q[2],q[3]];
  band('Thick fitted smoked cover edge '+s+' crown','smokeEdge',local(edge(A)),local(edge(T0)),3,'door',door,'door');
  band('Thick fitted smoked cover edge '+s+' upper','smokeEdge',local(edge(T0)),local(edge(B)),3,'door',door,'door');
  band('Thick fitted smoked cover edge '+s+' lower','smokeEdge',local(edge(B)),local(edge(C)),3,'door',door,'door');
 }
 band('Dark seated top cover edge','smokeEdge',local([A[0],A[1],A[2]+.4,A[3]]),local([A[0],A[1],A[2]+.4,A[3]+5]),5,'door',door,'door');
 box('Fitted closed lower cover lip','smokeEdge',[0,146-PY,260-PZ],[500,5,8],'door',door,'door');
 for(const x of [-55,55])box('Black lift-grip seated foot '+x,'smokeEdge',[x,150-PY,268-PZ],[18,12,8],'handle',door,'door');
 tube('Observed lower black U-shaped lifting grip','black',[[-55,150-PY,268-PZ],[-55,149-PY,274-PZ],[-44,148-PY,276-PZ],[44,148-PY,276-PZ],[55,149-PY,274-PZ],[55,150-PY,268-PZ]],3.2,'handle',door,'door');
 for(const x of [-100,100]){
  // Fixed hinge seat occupies the genuine roof at z behind top ridge.
  for(const k of [-1,1]){
   box('Fixed separated hinge roof backing plate '+x+' '+k,'darkSteel',[x+k*15,436,-23],[11,5,27],'hinge',encl);
   box('Fixed hinge leaf grounded cheek '+x+' '+k,'darkSteel',[x+k*15,436,-15],[10,7,14],'hinge',encl);
   annulus('Fixed outer true-bore hinge sleeve '+x+' '+k,'steel',[x+k*15,PY,PZ],6,3.25,10,'hinge',encl,'x');
  }
  cyl('Fixed common hinge pin shaft '+x,'darkSteel',[x,PY,PZ],3,42,'hinge',encl,'x');
  for(const k of [-1,1])cyl('Fixed capped hinge pin end '+x+' '+k,'steel',[x+k*21,PY,PZ],4.8,2,'hinge',encl,'x');
  annulus('Moving central true-bore hinge sleeve '+x,'satin',[x,0,0],6,3.25,18,'hinge',door,'x','door');
  box('Moving cover hinge leaf passive seating '+x,'darkSteel',[x,-8,3],[18,10,13],'hinge',door,'door');
 }
 const base=group('Separate standard navy profiler base with grounded feet');parts.base=base;
 for(const x of [-219,219])for(const z of [-172,166]){
  cyl('Actual floor seated standard rubber foot '+x+' '+z,'rubber',[x,6,z],28,12,'feet',base);cyl('Physically attached lower foot collar '+x+' '+z,'darkSteel',[x,14,z],23,6,'feet',base)
 }
 roundBox('Rounded navy lower main profiler casting','navy',[0,34,0],[549,455,36],18,'base',base,null,'y');
 roundBox('Broad navy upper profiler deck with molded edge','navyEdge',[0,56,0],[543,449,8],17,'base',base,null,'y');
 // Visible central foundation and the actual support deck seat to the cast body.
 box('Dark central recessed scan-bed support','navyDark',[0,66,39],[248,16,263],'scan',base);
 box('Visible central inset dark metal foundation','darkSteel',[0,76,39],[228,4,243],'scan',base);
 for(const x of [-119,119])for(const z of [-63,141])bolt('Central source support screw '+x+' '+z,[x,75.75,z],'fasteners',base,'y',3,4.5);
 for(const x of [-192,192]){
  box('Source-observed left/right small ended deck riser '+x,'navy',[x,66,-33],[75,12,158],'base',base);
  for(let i=0;i<5;i++)box('Seated dark deck slot relief '+x+' '+i,'navyDark',[x-24+12*i,73,-33],[5,2,103],'base',base);
 }
 label('Documentary instrument-base identity',['DektakXT'],'#b6c4ca',null,[-178,35,227.65],112,21,base);
 const bridge=group('Monolithic pale C bridge',base,[0,0,-25]);parts.bridge=bridge;
 // A continuous actual curved arch, not blocks with a detached roof.
 const sc=new T.Shape();sc.moveTo(MM(-238),MM(60));sc.lineTo(MM(-238),MM(175));sc.bezierCurveTo(MM(-238),MM(302),MM(-118),MM(356),0,MM(356));sc.bezierCurveTo(MM(118),MM(356),MM(238),MM(302),MM(238),MM(175));sc.lineTo(MM(238),MM(60));sc.lineTo(MM(190),MM(60));sc.lineTo(MM(190),MM(172));sc.bezierCurveTo(MM(190),MM(267),MM(92),MM(309),0,MM(309));sc.bezierCurveTo(MM(-92),MM(309),MM(-190),MM(267),MM(-190),MM(172));sc.lineTo(MM(-190),MM(60));sc.closePath();
 const ag=new T.ExtrudeGeometry(sc,{depth:MM(78),curveSegments:24,bevelEnabled:false});ag.translate(0,0,MM(-94));mesh('Continuous pale structural bridge with open sample throat',ag,'ivory',null,'bridge',bridge);
 for(const x of [-214,214]){
  box('Bridge stationary grounded heel plate '+x,'ivoryEdge',[x,62,-55],[48,4,103],'bridge',bridge);
  for(const z of [-102,-8])bolt('Bridge heel seat screw '+x+' '+z,[x,65,z],'fasteners',bridge,'y',2.7,3)
 }
 const head=group('Stationary raised measurement head',bridge,[0,0,-15]);parts.head=head;
 // Dark blue rounded hood and actual structural mounting plate.
 roundBox('Hood-to-bridge fixed mounting jacket','darkSteel',[0,330,-11],[146,44,20],5,'head',head);
 roundBox('Observed navy hood-covered measurement head','head',[0,327,65],[181,132,70],20,'head',head,null,'y');
 roundBox('Navy overlapping curved upper head crown','head',[0,367,65],[181,132,10],20,'head',head,null,'y');
 box('Stationary underside metallic sensor support rail','satin',[0,286,61],[132,12,91],'head',head);
 for(const x of [-54,54])for(const z of [31,91])bolt('Sensor housing bottom support screw '+x+' '+z,[x,279.5,z],'fasteners',head,'y',2.5,3);
 label('Observed hood maker identity',['BRUKER'],'#f1f1e5',null,[0,335,131.15],95,27,head);
 const sensor=group('Stationary, raised and unpowered sensor silhouette',head);parts.sensor=sensor;
 box('Visible cream sensor rear housing','ceramic',[-13,271,60],[80,18,56],'sensor',sensor);
 box('Small dark sensor lower seated body','stage',[-12,257,70],[56,10,42],'sensor',sensor);
 for(const x of [-33,9])bolt('Small visible sensor carrier collar '+x,[x,253.5,85],'fasteners',sensor,'y',2.4,3);
 cyl('Passive brass side sensor adjuster backing','satin',[-54,271,64],5,8,'sensor',sensor,'x');
 cyl('Passive brass visible thumbscrew','brass',[-60,271,64],7,7,'sensor',sensor,'x',null,16);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box('Thumbscrew rim relief '+i,'brass',[-61.5,271+6.6*Math.cos(a),64+6.6*Math.sin(a)],[4,1.5,1.5],'sensor',sensor)}
 cyl('Visible dark camera housing','black',[35,269,82],11,25,'sensor',sensor);
 cyl('Passive camera lens retainer ring','steel',[35,255,82],9,3,'sensor',sensor);
 cyl('Inactive black lens surface','screen',[35,252.5,82],7,2,'sensor',sensor);
 cyl('Source-visible illuminator stationary housing','ceramic',[17,266,48],6,18,'sensor',sensor);
 cyl('Inactive pale illuminator face','ivoryEdge',[17,256,48],5,2,'sensor',sensor);
 tube('Seated dark passive sensor cable loop','rubber',[[-52,278,43],[-67,275,39],[-67,263,54],[-54,261,66]],2.3,'sensor',sensor);
 cyl('Small sensor cable entry ring','darkSteel',[-52,278,43],4,5,'sensor',sensor,'x');
 cyl('Small sensor cable lower entry ring','darkSteel',[-54,261,66],3.4,4,'sensor',sensor,'x');
 box('Visible small stylus support arm','brass',[-13,250,70],[32,4,8],'sensor',sensor);
 cyl('Physically attached stylus shank upper receptor','satin',[2,247,70],1.6,4,'stylus',sensor);
 cyl('Inferred fine stylus external stem','steel',[2,241.5,70],.32,7,'stylus',sensor,null,null,32);
 // Actual metric nominal 1 µm radius at the display tip; tapered shape not
 // asserted as original cone. The tip is always safely above the specimen.
 const profTip=[new T.Vector2(0,MM(-1.101)),new T.Vector2(MM(.001),MM(-1.10)),new T.Vector2(MM(.08),MM(-.70)),new T.Vector2(MM(.32),MM(0))];const tg=new T.LatheGeometry(profTip,48);mesh('Illustrative actual-metric tapered stylus tip with nominal radius',tg,'steel',[2,238,70],'stylus',sensor);mesh('Nominal radius one micrometre documentary tip cap',new T.SphereGeometry(1e-6,24,12),'steel',[2,236.9,70],'stylus',sensor);
 // Stationary lower guide frame and same independent nested physical slides.
 const scan=group('Stationary scan bed lower guide frame',base,[0,0,-25]);parts.scan=scan;
 box('Grounded lower scan guide casting','stage',[0,84,55],[196,12,208],'scan',scan);
 for(const x of [-58,58]){
  box('Longitudinal fixed guide support base '+x,'darkSteel',[x,94,55],[17,8,188],'scan',scan);
  box('Longitudinal exposed slide bearing rail '+x,'satin',[x,101,55],[12,6,188],'scan',scan);
  for(const z of [-31,55,141])bolt('Longitudinal rail actual mounted screw '+x+' '+z,[x,103,z],'fasteners',scan,'y',2.5,2);
 }
 for(const z of [-42,152])box('Fixed longitudinal end stop '+z,'stage',[0,92,z],[156,6,11],'scan',scan);
 for(const x of [-85,85])for(const z of [-35,145])bolt('Scan guide casting actual seated fastener '+x+' '+z,[x,91,z],'fasteners',scan,'y',3,2);
 const yslide=group('Same manual longitudinal carriage',scan);parts.yslide=yslide;
 for(const x of [-58,58])box('Longitudinal moving supported bearing shoe '+x,'darkSteel',[x,108,55],[22,8,113],'yslide',yslide);
 box('Longitudinal upper dark moving carriage bridge','stage',[0,117,55],[180,10,120],'yslide',yslide);
 for(const x of [-65,65])for(const z of [3,107])bolt('Longitudinal carriage seat bolt '+x+' '+z,[x,123,z],'fasteners',yslide,'y',3,2);
 for(const z of [17,93]){
  box('Transverse guide grounded support '+z,'darkSteel',[0,125,z],[174,6,14],'xslide',yslide);
  box('Transverse guide actual silver bearing rail '+z,'satin',[0,131,z],[174,6,9],'xslide',yslide);
  for(const x of [-76,0,76])bolt('Transverse guide fixed support bolt '+x+' '+z,[x,133,z],'fasteners',yslide,'y',2,2)
 }
 const xslide=group('Same independent transverse carriage',yslide);parts.xslide=xslide;
 for(const z of [17,93])box('Transverse dry sliding supported bearing shoe '+z,'darkSteel',[0,138,z],[112,8,16],'xslide',xslide);
 box('Upper dark transverse stage casting','stage',[0,150,55],[142,16,122],'xslide',xslide);
 for(const x of [-62,62])for(const z of [5,105])bolt('Upper cast stage seated screw '+x+' '+z,[x,159,z],'fasteners',xslide,'y',2.5,2);
 // Source-visible lever/fine knob families. Physical source stays unpowered;
 // clicks step the corresponding inferred ±18 mm dry slider only.
 const knobs={};
 for(const [name,p,q,axis,action]of [['X',yslide,[-91,119,55],'x','x-plus'],['Y',scan,[76,94,151],'z','z-plus']]){
  cyl(name+' fine knob seated mounting flange','darkSteel',q,9,6,'controls',p,axis);
  const dx=axis==='x'?-1:0,dz=axis==='z'?1:0,r=[q[0]+dx*9,q[1],q[2]+dz*9];
  cyl(name+' fine adjustment exposed shaft','steel',r,3.2,12,'controls',p,axis);
  const k=[q[0]+dx*21,q[1],q[2]+dz*21],knob=group(name+' same physical fine knob rotation joint',p,k);knobs[name]=knob;parts[name.toLowerCase()+'Knob']=knob;cyl(name+' observed black fine adjustment knob','black',[0,0,0],10,12,'controls',knob,axis,action);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;const v=[axis==='z'?9.4*Math.cos(a):0,9.4*Math.sin(a),axis==='x'?9.4*Math.cos(a):0];cyl(name+' seated knurled passive knob rib '+i,'black',v,1,12,'controls',knob,axis,action,10)}
 }
 const xRelease=[-23,151,116];box('Coarse X passive lever pivot seat','darkSteel',[-23,148,113],[13,17,8],'controls',xslide);
 tube('Photographed front coarse X lever silhouette','black',[xRelease,[-23,150,128],[-21,146,143]],3.5,'controls',xslide);
 box('Source-observed black coarse X lever grip','black',[-21,146,146],[16,10,9],'controls',xslide);
 box('Coarse Y passive side lever mounting seat','darkSteel',[77,118,32],[8,14,15],'controls',yslide);
 tube('Photographed side coarse Y passive lever silhouette','black',[[77,118,32],[91,117,32],[109,112,38]],3.5,'controls',yslide);
 box('Coarse Y passive side lever grip','black',[111,112,38],[10,10,16],'controls',yslide);
 // Standard square non-vacuum platform, physically seated leveling assembly.
 const fixture=group('Same non-vacuum manual platform and sample',xslide);parts.fixture=fixture;
 roundBox('Lower supported manual leveling stage plate','satin',[0,163,55],[117,104,10],3,'fixture',fixture,null,'y');
 for(const [x,z]of [[-43,24],[43,24],[0,93]]){cyl('Stationary level support post '+x+' '+z,'steel',[x,172,z],5,8,'fixture',fixture);cyl('Stationary level support cap '+x+' '+z,'darkSteel',[x,177,z],8,2,'fixture',fixture)}
 box('Actual passive front leveling collar support return','darkSteel',[0,167,108],[16,10,5],'fixture',fixture);
 cyl('Passive central manual leveling collar','darkSteel',[0,172,113],8,8,'fixture',fixture,'z');
 cyl('Passive front silver leveling shaft','steel',[0,172,122],4,10,'fixture',fixture,'z');
 cyl('Observed front passive silver leveling knob','steel',[0,172,132],8,10,'fixture',fixture,'z');
 for(let i=0;i<16;i++){const a=i*Math.PI/8;cyl('Seated level knob rib '+i,'steel',[7.7*Math.cos(a),172+7.7*Math.sin(a),132],.8,10,'fixture',fixture,'z',null,8)}
 roundBox('Visible supported square manual fixture platform sides','satin',[0,184,55],[101.6,101.6,12],2.6,'fixture',fixture,null,'y');
 roundBox('Observed square dark non-vacuum chuck top','black',[0,192,55],[101.6,101.6,4],1.8,'fixture',fixture,null,'y');
 for(const x of [-42,42])for(const z of [13,97])bolt('Square fixture passive retaining screw '+x+' '+z,[x,194.5,z],'fasteners',fixture,'y',2.2,1);
 const sample=box('Same inert flat 25 mm documentary specimen','coupon',[0,195,55],[25,2,25],'specimen',fixture);parts.specimen=sample;
 label('Documentary caution on manual stage',['DRY','ONLY'],'#cfb56a',null,[42,150,116.15],26,13,xslide);
 // Source-visible external rear accessories: passive relief, no electrical model.
 for(const [x,n]of [[112,'host'],[147,'power'],[182,'service']]){
  box('Rear recessed sealed blind connector housing '+n,'darkSteel',[x,96,-273.8],[27,19,9],'rear',encl);
  roundBox('Rear opaque dark blind connector face '+n,'black',[x,96,-279],[20,13,2],1.5,'rear',encl);
  for(const k of [-1,1])bolt('Rear connector seated keeper '+n+' '+k,[x+k*10,96,-280.1],'fasteners',encl,'z',1.6,2)
 }
 box('Rear passive external connection panel backing','ivoryEdge',[-39,96,-273],[174,55,5],'rear',encl);
 for(let i=0;i<15;i++)box('Recessed rear passive slot relief '+i,'darkSteel',[-113+i*10,96,-276],[3,38,2],'rear',encl);
 // Separate external accessories shown in the facility workstation photos.
 const work=group('Separate passive external workstation and safety silhouettes');parts.workstation=work;
 roundBox('Monitor floor grounded dark stand base','black',[-537,10,-58],[243,158,20],10,'workstation',work,null,'y');
 roundBox('Monitor stationary upright seated stand','darkSteel',[-537,98,-74],[55,156,35],6,'workstation',work);
 roundBox('Monitor supported dark rear enclosure','black',[-537,307,-70],[381,238,42],8,'workstation',work);
 box('Monitor seated rear mount bracket','darkSteel',[-537,185,-74],[72,24,28],'workstation',work);
 roundBox('Monitor inactive front black bezel','stage',[-537,307,-46],[381,238,7],7,'workstation',work);
 roundBox('Monitor blank unpowered glass insert','screen',[-537,307,-41.5],[356,211,2],4,'workstation',work);
 label('Monitor documentary inactive identity',['DISPLAY OFF'],'#c5c9bd',null,[-537,218,-40.35],110,15,work);
 for(let i=0;i<13;i++)box('Rear monitor passive slot relief '+i,'navyDark',[-677+i*23,351,-91.8],[12,17,2],'workstation',work);
 // Inert keyboard relief; actual workstation placement is approximate.
 roundBox('Keyboard supported lower inert case','black',[-537,7.5,154],[330,109,15],6,'workstation',work,null,'y');
 for(let j=0;j<4;j++)for(let i=0;i<14;i++){if(j===3&&i>=4&&i<=9)continue;roundBox('Keyboard seated inert key '+j+' '+i,'key',[-687+23*i,17,114+24*j],[18,18,4],1.4,'workstation',work,null,'y')}
 roundBox('Keyboard seated inert space bar','key',[-537,17,186],[132,18,4],1.4,'workstation',work,null,'y');
 roundBox('External safety box independent seated pale housing','ivory',[-342,52,236],[75,104,51],6,'safety',work);
 cyl('External EMO inactive yellow bezel','yellow',[-342,84,262],18,5,'safety',work,'z');
 cyl('External EMO inactive red cap','red',[-342,84,266.5],13,4,'safety',work,'z');
 box('External passive green power relief','green',[-342,52,262],[24,12,3],'safety',work);
 box('External passive dark off relief','black',[-342,29,262],[26,16,3],'safety',work);
 // Separate externally visible black power-supply silhouette in Caltech
 // facility photo, no cables connected and no electronic operation.
 roundBox('Separate grounded passive black power-supply case','black',[363,51,-170],[126,102,169],6,'workstation',work);
 for(let i=0;i<7;i++)box('Power supply dark raised passive grille rib '+i,'navyDark',[363,26+i*9,-84.8],[96,3,2],'workstation',work);
 box('Power supply inert dark front switch relief','darkSteel',[396,81,-84.5],[18,12,2.5],'workstation',work);
 label('Power supply documentary inactive label',['INACTIVE'],'#bdc9c6',null,[350,91,-85.35],43,11,work);
 // Actual source open-lid and dry stage positions, no measured device limits.
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid dry documentary pose');state={door:p.door,x:p.x,z:p.z};door.rotation.x=-MAX_DOOR*p.door;xslide.position.x=STEP*p.x;yslide.position.z=STEP*p.z;knobs.X.rotation.x=KNOB_SWEEP*p.x;knobs.Y.rotation.z=KNOB_SWEEP*p.z;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===3&&['door','x','z'].every(k=>Number.isFinite(p[k]))&&p.door>=0&&p.door<=1&&Math.abs(p.x)<=1&&Math.abs(p.z)<=1&&(!terminal||[0,1].includes(p.door)&&[-1,0,1].includes(p.x)&&[-1,0,1].includes(p.z))}
export function transition(p,action){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(action==='door')return {...p,door:1-p.door};if(!p.door||!ACTIONS.includes(action))return null;const k=action[0],d=action.endsWith('plus')?1:-1,v=p[k]+d;if(v<-1||v>1)return null;return {...p,[k]:v}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['interior','stage','sensor','needle','tip'].includes(view)||pose.door===1):['overview','front','side','rear','display'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target,height=v.height;
 // The historical asset is preserved at its exact original Palace world
 // offset, not moved onto the metric donor. Camera target shifts only.
 if(asset==='history'){eye=[eye[0],eye[1]+.86,eye[2]-.78];target=[target[0],target[1]+.86,target[2]-.78]}
 const size=height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:8}
}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','dxt-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','dxt-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','dxt-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','dxt-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','dxt-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='dxt-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='dxt-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
