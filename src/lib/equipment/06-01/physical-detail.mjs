import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-01/gt2-documentary.glb',bytes:36676,sha:'b3895f614a75e5544dc7c5c322dd922113d6497a84ad14b08e710302711e73e2'},history:{url:'/simulations/crystal-palace/working-models/06-01.glb.gz',bytes:34658,sha:'010f50a36b6a570c9927379f936f3c3e89c88109e773ae56dab2c32529a69a41',rawBytes:122680,rawSha:'3f7f84417fca6972c8712e33a2c400bac0f5e0c5fb26b31d0f51ef88d85de97b'}});
export const DIMENSIONS=Object.freeze({width:.9,depth:.9,height:1.42,lidAngle:Math.PI*78/180,stageAngle:Math.PI*76/180,holderTravel:.022,couponWidth:.025,couponThickness:.0007}); // inherited legacy enclosure proxy; local dry dimensions inferred
export const LID_ANGLE=-DIMENSIONS.lidAngle,STAGE_ANGLE=-DIMENSIONS.stageAngle,HOLDER_TRAVEL=DIMENSIONS.holderTravel;
export const REST=Object.freeze({lid:0,tilt:0,holder:0}),ACTIONS=Object.freeze(['lid','tilt','holder']),HISTORY_CAMERA_OFFSET=Object.freeze([0,0,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[2.75,2.3,3.5],target:[-.12,.91,0],height:2.85},front:{eye:[-.17,1.03,4.2],target:[-.17,.94,0],height:2.9},side:{eye:[4.0,1.55,0],target:[-.12,.94,0],height:2.25},rear:{eye:[2.35,2.0,-3.4],target:[-.12,.94,0],height:2.85},
 instrument:{eye:[1.6,1.85,2.2],target:[.01,.91,-.04],height:1.85},lid:{eye:[1.1,2.4,1.9],target:[.15,1.39,0],height:1.26},bay:{eye:[.85,1.79,1.15],target:[.145,1.13,.01],height:.68},stage:{eye:[.51,1.56,.66],target:[.145,1.153,.04],height:.40},holder:{eye:[.35,1.47,.53],target:[.145,1.156,.065],height:.248},objective:{eye:[.25,1.30,.35],target:[.145,1.095,.02],height:.15},controls:{eye:[-.62,1.44,.66],target:[-.286,.99,.18],height:.36},rack:{eye:[.82,.91,1.28],target:[.035,.38,.27],height:.82},host:{eye:[-.62,1.79,1.8],target:[-1.03,.98,.13],height:1.54},console:{eye:[-.43,1.53,.65],target:[-.75,.85,.06],height:.54},focus:{eye:[-.55,1.35,.22],target:[-.748,.866,-.076],height:.28}
});
export const PARTS=Object.freeze({
 frame:'Grounded legacy-scale isolation table and real supported structural frame. Nominal dimensions are the predecessor proxy, not verified GT2 installation dimensions.',
 rack:'Lower closed white electronics cabinet, passive opaque panel seams and unlit status faces; no real utilities or control electronics modeled.',
 electronics:'Observed low left-hand equipment casing, opaque panels and seated passive visible control reliefs.',
 controls:'Observed passive emergency cap, rotary relief and four inactive controls; no functioning electrical switch or interlock.',
 chamber:'Observed right printing cabinet; opaque sealed lower enclosure, visible bay surfaces and illustrative supporting structure only.',
 hinge:'Physically retained dry inspection lid and stage hinge joints, inferred local dimensions.',
 lid:'Same retained hinged black-front top lid with pale side sheets and supported grip, bounded illustrative dry pose only.',
 stage:'Same retained tilting source-family stage and aperture frame, with real supported rails and independent fixed white clamp forms. No motor, positioning calibration or operating instructions.',
 holder:'Same retained dry documentary black apertured holder, source-family photo arrangement, illustrative captured slide; not an actual exchange sequence.',
 specimen:'Same inert 25 mm square documentary coupon seated on actual holder aperture ledges. No material exposure.',
 objective:'Inert upward-facing source-family metal objective silhouette with opaque dark insert, no optical design or illumination.',
 host:'Separate documented optional workstation table, unpowered screen, keyboard, passive joystick and blank focus panel.',
 fasteners:'Source-informed inferred seated visible fastening details.',
 plaque:'Authored plain documentary text, not manufacturer graphical artwork or operational labels.'
});
const MM=x=>x*.001;
const M={ivory:[0xd5d8db,.48,.08],ivoryEdge:[0xb4b9bd,.55,.14],graphite:[0x30363c,.55,.15],black:[0x24282c,.68,.10],rubber:[0x1e2022,.86,.02],blue:[0x326da8,.48,.12],blueDark:[0x245482,.53,.16],silver:[0xc8cdd0,.33,.69],satin:[0x9da5a9,.43,.64],steel:[0xb7bfc2,.35,.75],darkSteel:[0x657276,.48,.5],glass:[0x273e45,.32,.15],diamond:[0x859da1,.32,.35],coupon:[0xbda883,.56,.10],tile:[0x605646,.60,.12],film:[0x9daea9,.65,.05],panel:[0x24282b,.64,.16],red:[0xa82f38,.43,.08],teal:[0x456c73,.55,.18],cyan:[0x398fb0,.55,.05],navy:[0x252e45,.55,.08],cream:[0xddd9c8,.54,.04],amber:[0xbfa36a,.47,.12]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Nanoscribe Photonic Professional GT2 dry documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const labels=[],parts={};let count=0;
 const group=(name,p=root,xyz=[0,0,0])=>{const g=new T.Group();g.name=name;g.position.set(...xyz.map(MM));p.add(g);return g};
 function mesh(name,geo,mat,xyz,owner,p=root,rot=null,action=null){const o=new T.Mesh(geo,typeof mat==='string'?mats[mat]:mat);o.name=name;if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;count++;return o}
 const box=(n,m,q,sz,o,p=root,a=null)=>mesh(n,new T.BoxGeometry(...sz.map(MM)),m,q,o,p,null,a);
 function profile(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](MM(x),MM(y)));s.closePath();return s}
 function plane(w,h,r=0){const s=new T.Shape(),x=w/2,y=h/2,k=Math.min(r,x,y);s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));s.closePath();return s}
 function hole(s,x,y,r){const h=new T.Path();h.absarc(MM(x),MM(y),MM(r),0,Math.PI*2,true);s.holes.push(h)}
 function slot(s,x,y,w,h){const a=new T.Path();a.moveTo(MM(x-w/2),MM(y-h/2));a.lineTo(MM(x-w/2),MM(y+h/2));a.lineTo(MM(x+w/2),MM(y+h/2));a.lineTo(MM(x+w/2),MM(y-h/2));a.closePath();s.holes.push(a)}
 function extrude(n,m,s,d,q,o,p=root,axis='z',a=null,segments=16){const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:segments});g.translate(0,0,-MM(d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function rounded(n,m,q,sz,r,o,p=root,axis='z',a=null){return extrude(n,m,plane(sz[0],sz[1],r),sz[2],q,o,p,axis,a,8)}
 function cyl(n,m,q,r,h,o,p=root,axis='y',a=null,N=48){const g=new T.CylinderGeometry(MM(r),MM(r),MM(h),N);if(axis==='x')g.rotateZ(-Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function annulus(n,m,q,outer,inner,d,o,p=root,axis='y',a=null){const s=new T.Shape();s.absarc(0,0,MM(outer),0,2*Math.PI,false);hole(s,0,0,inner);return extrude(n,m,s,d,q,o,p,axis,a,32)}
 function screw(n,q,o,p=root,axis='z',radius=2){cyl(n,'steel',q,radius,1.3,o,p,axis,null,24)}
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}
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
 // Grounded isolation frame: inherited 900×900×1420 mm documentary
 // proxy scale, no OEM GT2 measured installation specification.
 const frame=group('Fixed grounded GT2 source-family isolation table');parts.frame=frame;
 for(const x of [-390,390])for(const z of [-360,360]){
  const id=x+' '+z;
  cyl('Fixed grounded dark leveling foot '+id,'rubber',[x,12,z],40,24,'frame',frame);
  cyl('Fixed seated stainless leveling column '+id,'steel',[x,34,z],23,22,'frame',frame);
  rounded('Fixed positive foot socket '+id,'satin',[x,52,z],[75,75,18],4,'frame',frame,'y');
  rounded('Fixed grounded vertical square isolation post '+id,'satin',[x,421,z],[110,110,740],6,'frame',frame,'y');
  rounded('Fixed isolation post upper plate '+id,'steel',[x,797,z],[118,118,14],4,'frame',frame,'y');
  for(const dx of [-30,30])for(const dz of [-30,30])screw('Fixed seated post deck keeper '+id+' '+dx+' '+dz,[x+dx,792,z+dz],'fasteners',frame,'y',4);
 }
 for(const x of [-390,390])for(const y of [215,605]){
  rounded('Fixed slotted side structural brace '+x+' '+y,'satin',[x,y,0],[82,72,620],4,'frame',frame);
  for(const z of [-302,302]){
   rounded('Fixed side brace positive socket plate '+x+' '+y+' '+z,'darkSteel',[x+Math.sign(x)*39,y,z],[95,90,8],3,'frame',frame,'x');
   for(const dy of [-24,24])screw('Fixed brace seat fastener '+x+' '+y+' '+z+' '+dy,[x+Math.sign(x)*43,y+dy,z],'fasteners',frame,'x',4);
  }
 }
 for(const y of [245,615])rounded('Fixed rear cross support beam '+y,'satin',[0,y,-360],[690,65,80],4,'frame',frame);
 rounded('Fixed silver full depth isolation deck','satin',[0,817,0],[900,900,38],7,'frame',frame,'y');
 rounded('Fixed black tabletop equipment seating slab','graphite',[0,839,0],[872,862,10],5,'frame',frame,'y');
 // Lower independent but grounded electronics cabinet, actual source
 // visible face and five unlit fascia reliefs.
 const rack=group('Fixed lower white electronics cabinet');parts.rack=rack;
 for(const x of [-228,282])for(const z of [-75,291])cyl('Fixed grounded electronics rack foot '+x+' '+z,'rubber',[x,16,z],21,32,'rack',rack);
 rounded('Fixed inner rack closed opaque metal shell','satin',[27,345,108],[565,498,626],10,'rack',rack,'y');
 rounded('Fixed lower white forward electronics rack panel','ivory',[27,345,360],[553,617,12],6,'rack',rack);
 rounded('Fixed rack left shallow passive inset seam','graphite',[-242,343,366.75],[5,600,1.5],1,'rack',rack);
 label('Fixed lower rack source family documentary identity',['Photonic Professional GT2'],'#273247',null,[7,619,366.15],435,41,rack);
 for(let i=0;i<5;i++){
  rounded('Fixed rack unlit indicator seated bezel '+i,'darkSteel',[-218,594-i*24,366.6],[23,10,1.2],3,'rack',rack);
  rounded('Fixed rack matte unpowered status face '+i,i===0?'teal':i===1?'cream':'graphite',[-218,594-i*24,367.55],[16,5,1.1],2,'rack',rack);
 }
 // Simple authored narrow angular reliefs echo the observed two colors,
 // without copying the OEM trademark artwork.
 for(const [i,[a,b,c]]of [[[224,47],[133,217],'cyan'],[[133,217],[62,73],'cyan'],[[81,48],[39,170],'navy'],[[39,170],[185,455],'navy'],[[185,455],[277,455],'navy']].entries()){
  const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,L=Math.hypot(b[0]-a[0],b[1]-a[1]),r=Math.atan2(b[1]-a[1],b[0]-a[0]);
  mesh('Fixed descriptive narrow angular facade relief '+i,new T.BoxGeometry(MM(L+4),MM(5),MM(.8)),c,[x,y,366.38],'rack',rack,[0,0,r]);
 }
 // Inferred passive rear recessed ventilation panel with true slots
 // backed by closed source cabinet, not airflow or operating services.
 const rv=plane(458,188,6);for(let j=0;j<4;j++)for(let i=0;i<19;i++)slot(rv,(i-9)*22,(j-1.5)*34,15,5);
 extrude('Fixed rack rear passive recessed panel actual slots','graphite',rv,3,[27,430,-142.2],'rack',rack);
 box('Fixed rack rear opaque slot backing','black',[27,430,-140.5],[458,188,1.4],'rack',rack);
 for(const x of [-188,242])for(const y of [345,515])screw('Fixed rack rear panel keeper '+x+' '+y,[x,y,-144.1],'fasteners',rack,'z',3.2);
 label('Fixed rack rear documentary context',['PASSIVE / SEALED'],'#d7d4cd',null,[27,509,-143.85],150,17,rack,[0,Math.PI,0]);
 // Observed low-profile left electronics box and passive control deck.
 const electronics=group('Fixed observed left electronics cabinet',frame);parts.electronics=electronics;
 rounded('Fixed left low ivory electronics enclosure','ivory',[-286,926,-34],[306,656,164],7,'electronics',electronics,'y');
 rounded('Fixed left low black face shell','graphite',[-286,926,301],[306,164,14],5,'electronics',electronics);
 rounded('Fixed left passive top seam return','black',[-286,1008,-143],[301,9,1.4],1,'electronics',electronics,'y');
 for(const z of [-314,-110,124,274])for(const y of [865,985])screw('Fixed left casing flush keeper '+z+' '+y,[-439.45,y,z],'fasteners',electronics,'x',3);
 const controls=group('Fixed passive exterior controls',electronics);parts.controls=controls;
 rounded('Fixed actual pale exterior control seating panel','ivoryEdge',[-288,1009.1,184],[260,190,2.2],7,'controls',controls,'y');
 cyl('Fixed mushroom passive mounting collar','darkSteel',[-366,1013,237],17,6,'controls',controls);
 cyl('Fixed mushroom passive seated stem','red',[-366,1023.5,237],13.5,15,'controls',controls);
 cyl('Fixed mushroom passive red cap','red',[-366,1035,237],22,8,'controls',controls,'y',null,64);
 for(const [name,x,z,c]of [['ATTENTION',-280,151,'teal'],['PROCESS',-217,151,'graphite'],['RESET',-280,237,'cream'],['OPEN',-217,237,'cream']]){
  annulus('Fixed inactive '+name+' control outer bezel','satin',[x,1012.2, z],12,8,4,'controls',controls,'y');
  cyl('Fixed inactive '+name+' matte control face',c,[x,1012.5,z],7.9,4.6,'controls',controls);
  label('Fixed '+name+' descriptive passive legend',[name],'#30363c',null,[x,1010.35,z+23],48,9,controls,[-Math.PI/2,0,0]);
 }
 label('Fixed passive exterior control caption',['DOCUMENTARY / INACTIVE'],'#394754',null,[-288,1010.35,99],170,13,controls,[-Math.PI/2,0,0]);
 cyl('Fixed left passive side rotary seat','satin',[-441,925,208],21,4,'controls',controls,'x');
 cyl('Fixed left red rotary relief inactive','red',[-447,925,208],15,12,'controls',controls,'x');
 rounded('Fixed rotary relief passive black handle','black',[-448,925,208],[8,28,11],2,'controls',controls);
 // Right printing cabinet fixed lower opaque body, observed dark front
 // regions and white middle source-family fascia. No hidden optical path.
 const chamber=group('Fixed right printing cabinet and observation bay',frame);parts.chamber=chamber;
 rounded('Fixed lower right opaque printing cabinet body','graphite',[145,955,-7],[570,674,222],7,'chamber',chamber,'y');
 rounded('Fixed right central white source-family front panel','ivory',[192,955,337],[314,210,15],6,'chamber',chamber);
 label('Fixed white central cabinet documentary manufacturer identity',['NANOSCRIBE'],'#357e9c',null,[192,975,344.65],220,49,chamber);
 for(const x of [51,333])for(const y of [865,1042])screw('Fixed white panel keeper '+x+' '+y,[x,y,345],'fasteners',chamber,'z',3.5);
 // True open top chamber and seated fixed lower visible platform.
 rounded('Fixed dark observation chamber bottom deck','black',[145,1072,-18],[550,620,12],5,'chamber',chamber,'y');
 for(const x of [-131,421]){
  rounded('Fixed opaque observation bay lateral inner wall '+x,'graphite',[x,1116,-18],[620,76,14],4,'chamber',chamber,'x');
  box('Fixed opaque side closure lip '+x,'black',[x,1156.75,-18],[14,5.5,620],'chamber',chamber);
 }
 box('Fixed opaque observation cabinet back closure','graphite',[145,1111,-324],[540,70,14],'chamber',chamber);
 box('Fixed rear opaque cabinet folded closure return','graphite',[145,1141,-347.5],[540,36,22],'chamber',chamber);
 box('Fixed rear closure positive lower folded seat','darkSteel',[145,1138,-333.5],[540,12,10],'chamber',chamber);
 box('Fixed opaque front chamber shallow closure rail','black',[145,1148,298],[550,24,16],'chamber',chamber);
 box('Fixed front opaque chamber seated closure infill','graphite',[145,1107,298],[550,58,16],'chamber',chamber);
 for(const x of [-131,421])box('Fixed rear corner opaque seated folded side return '+x,'graphite',[x,1121.5,-332.5],[14,75,16],'chamber',chamber);
 label('Fixed bay rear documentary context',['DRY INSPECTION','NO OPTICAL SOURCE'],'#d1d2ce',null,[145,1128,-316.85],190,30,chamber);
 // Retained top lid hinge: separate fixed barrels and moving sleeves
 // around the same stationary continuous shaft. All dimensions inferred.
 const hinge=group('Fixed top inspection lid hinge support',chamber,[145,1160,-324]);parts.hinge=hinge;
 cyl('Fixed continuous top lid hinge pin','steel',[0,0,0],5.5,542,'hinge',hinge,'x',null,64);
 for(const [i,x]of[-210,210].entries()){
  annulus('Fixed outer top lid hinge barrel '+i,'satin',[x,0,0],11,6.1,62,'hinge',hinge,'x');
  box('Fixed top lid rear positive hinge support '+i,'darkSteel',[x,-12,-8],[60,18,21],'hinge',hinge);
  for(const dx of [-19,19])screw('Fixed hinge support visible keeper '+i+' '+dx,[x+dx,-18,-18],'fasteners',hinge,'z',3.2);
 }
 for(const x of [-273,273])cyl('Fixed retained top lid end pin cap '+x,'satin',[x,0,0],9,4,'hinge',hinge,'x');
 const lid=group('Same retained rigid source-family top lid',chamber,[145,1160,-324]);parts.lid=lid;
 for(const [i,x]of[-91,91].entries()){
  annulus('Same top lid moving hinge sleeve '+i,'graphite',[x,0,0],11,6.1,96,'lid',lid,'x','lid');
  box('Same top lid positive moving hinge leaf '+i,'darkSteel',[x,7,17],[91,14,22],'lid',lid,'lid');
  // Rigid upper leaf extension retained by the same rotating side frame.
  box('Same top lid lower rear hinge frame tie '+i,'graphite',[x,14,28],[91,8,36],'lid',lid,'lid');
 }
 box('Same top lid actual rear transverse structural frame','graphite',[0,22,35],[574,18,34],'lid',lid,'lid');
 // True joined lid shell, pale side sheets as observed OEM; no body fill.
 rounded('Same top lid broad black upper cover plate','graphite',[0,254,315],[580,646,12],7,'lid',lid,'y','lid');
 rounded('Same main black top lid front fascia','black',[0,125,638],[580,246,12],6,'lid',lid,'z','lid');
 for(const x of [-284,284]){
  rounded('Same retained pale lid lateral side sheet '+x,'ivory',[x,124,321],[622,248,12],5,'lid',lid,'x','lid');
  box('Same lid side-to-upper actual fitted continuous rail '+x,'darkSteel',[Math.sign(x)*276,246,315],[14,16,632],'lid',lid,'lid');
  box('Same lid rear side vertical fitted support '+x,'graphite',[x,132,26],[14,230,20],'lid',lid,'lid');
  for(const z of [45,300,595])for(const y of [28,226])screw('Same lid lateral source visible keeper '+x+' '+z+' '+y,[x+Math.sign(x)*6.35,y,z],'fasteners',lid,'x',3);
 }
 box('Same lid concealed front-to-roof continuous upper fitted rail','darkSteel',[0,246,630],[550,16,20],'lid',lid,'lid');
 box('Same lid rear opaque upper transverse join','graphite',[0,244,10],[565,20,20],'lid',lid,'lid');
 rounded('Same upper lid rear opaque shell','ivory',[0,128,20],[568,252,8],5,'lid',lid,'z','lid');
 rounded('Same inner opaque lid backing plate','ivoryEdge',[0,247,315],[544,600,3],4,'lid',lid,'y','lid');
 label('Same inner top lid passive documentary context',['DOCUMENTARY','INACTIVE'],'#334852',null,[0,245.35,315],220,45,lid,[Math.PI/2,0,0]);
 // Retained full-width handgrip with two shaped end mounts and seated
 // silver crossbar, no active interlock semantics.
 for(const x of [-236,236]){
  rounded('Same top lid front handle positive mounting block '+x,'graphite',[x,39,647],[40,47,24],4,'lid',lid,'z','lid');
  box('Same top lid grip seated forward arm '+x,'black',[x,26,674],[39,22,44],'lid',lid,'lid');
 }
 cyl('Same full width top lid passive silver horizontal handgrip','silver',[0,26,694],11,484,'lid',lid,'x','lid',64);
 for(const x of [-245,245])cyl('Same lid handgrip dark end cap '+x,'black',[x,26,694],12,8,'lid',lid,'x','lid',40);
 // Actual inserted stage support system. Main objective is a sealed
 // inert metal silhouette below the holder opening; no optical train.
 const objective=group('Fixed opaque upward-facing inactive objective',chamber);parts.objective=objective;
 cyl('Fixed objective seated black circular foundation','graphite',[145,1086,20],38,17,'objective',objective,'y',null,64);
 cyl('Fixed objective stainless lower body','satin',[145,1097,20],24,18,'objective',objective,'y',null,64);
 cyl('Fixed objective tapered shoulder base','silver',[145,1107.5,20],19,5,'objective',objective,'y',null,64);
 annulus('Fixed objective front protective opaque seating annulus','cream',[145,1111.5,20],17,9,3,'objective',objective,'y');
 annulus('Fixed objective upper metal lip actual central bore','silver',[145,1111.5,20],9,5.0,3,'objective',objective,'y');
 cyl('Fixed objective inactive dark lens insert','glass',[145,1111.5,20],4.9,3,'objective',objective,'y',null,64);
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12;
  mesh('Fixed objective seated upper cylindrical rib '+i,new T.BoxGeometry(MM(2),MM(12),MM(2.1)),'darkSteel',[145+23.5*Math.cos(a),1097,20+23.5*Math.sin(a)],'objective',objective,[0,-a,0]);
 }
 // Two fixed natural pale clamp silhouettes match installed-source
 // images; the actual lock mechanism is deliberately not modeled.
 const stageFixed=group('Fixed stage supports and paired dry clamp forms',chamber);parts.stageFixed=stageFixed;
 for(const x of [5,285]){
  rounded('Fixed stage side rail base '+x,'darkSteel',[x,1084,20],[38,244,12],4,'stage',stageFixed,'y');
  rounded('Fixed stage side pedestal '+x,'graphite',[x,1101,-105],[35,42,38],3,'stage',stageFixed);
  rounded('Fixed pale source-family clamping upright '+x,'cream',[x,1111,80],[24,44,45],4,'stage',stageFixed);
  rounded('Fixed pale source-family clamp horizontal head '+x,'ivory',[x,1135,80],[34,44,10],4,'stage',stageFixed,'y');
  for(const z of [-70,110])screw('Fixed stage side rail seated keeper '+x+' '+z,[x,1090.35,z],'fasteners',stageFixed,'y',3.0);
 }
 const stagePivot=group('Fixed retained stage tilt hinge',chamber,[145,1120,-105]);
 cyl('Fixed stage tilt actual continuous pin','steel',[0,0,0],4.5,277,'hinge',stagePivot,'x',null,64);
 for(const [i,x]of[-125,125].entries())annulus('Fixed outer stage hinge barrel '+i,'satin',[x,0,0],9,5.1,24,'hinge',stagePivot,'x');
 const stage=group('Same retained tilting rectangular piezo stage documentary assembly',chamber,[145,1120,-105]);parts.stage=stage;
 for(const [i,x]of[-78,78].entries()){
  annulus('Same moving stage tilt hinge sleeve '+i,'darkSteel',[x,0,0],9,5.1,57,'stage',stage,'x','tilt');
  box('Same stage hinge positive leaf-seat '+i,'darkSteel',[x,5,14],[55,8,16],'stage',stage,'tilt');
 }
 const stageFrame=plane(242,226,6);slot(stageFrame,0,0,178,174);
 extrude('Same stage solid frame actual central opening','graphite',stageFrame,12,[0,8,132],'stage',stage,'y','tilt');
 for(const x of [-99.5,99.5]){
  box('Same stage holder passive durable side guide '+x,'satin',[x,18.15,125],[8,8.3,228],'stage',stage,'tilt');
  box('Same retained stage holder guide upper lip '+x,'darkSteel',[x,23.7,125],[12,3,228],'stage',stage,'tilt');
 }
 box('Same stage front structural hand relief','silver',[0,10.35,244],[149,6.7,14],'stage',stage,'tilt');
 // Captured black tray has nine actual apertures and one retained inert
 // 25 mm square teaching coupon; no resin, sample preparation or exposure.
 const holder=group('Same retained multi-aperture documentary holder',stage);parts.holder=holder;
 const plate=plane(190,188,4);for(const x of [-46,0,46])for(const z of [-48,0,48])slot(plate,x,z,22,22);
 extrude('Same retained black nine-aperture sample holder','black',plate,8,[0,18,125],'holder',holder,'y','holder');
 rounded('Same retained holder passive front pull tab','graphite',[0,17.8,222],[42,21,7.6],4,'holder',holder,'y','holder');
 label('Same holder documentary identity',['INERT HOLDER'],'#cdd3d1',null,[0,22.15,201],96,10,holder,[-Math.PI/2,0,0]);
 const specimen=group('Same retained inert nominal 25 mm documentary coupon',holder);parts.specimen=specimen;
 rounded('Same inert 25 mm nominal square coupon','coupon',[0,22.35,125],[25,25,.7],.6,'specimen',specimen,'y');
 label('Same coupon identity',['INERT'],'#62523c',null,[0,22.85,125],15,5,specimen,[-Math.PI/2,0,0]);
 for(const x of [-15,15])for(const z of [110,140])box('Same passive specimen capture shoulder '+x+' '+z,'satin',[x,22.6,z],[6,1.2,5],'holder',holder);
 // Source-family optional workstation shown in the OEM paired photograph.
 // It is independent grounded context, not part of proxy equipment envelope.
 const host=group('Separate optional GT2 source-family inactive host workstation',root,[-1070,0,18]);parts.host=host;
 for(const x of [-480,480])for(const z of [-255,255]){
  rounded('Independent workstation foot '+x+' '+z,'rubber',[x,7,z],[48,48,14],4,'host',host,'y');
  rounded('Independent grounded workstation leg '+x+' '+z,'satin',[x,382,z],[45,45,738],3,'host',host,'y');
 }
 rounded('Fixed grounded workstation table upper desktop','graphite',[0,768,0],[1040,590,34],5,'host',host,'y');
 box('Workstation rear supported cross rail','satin',[0,250,-255],[960,45,45],'host',host);
 for(const x of [-480,480])box('Workstation side lower supported brace '+x,'satin',[x,250,0],[45,45,510],'host',host);
 rounded('Workstation monitor stable grounded desk foot','graphite',[-145,794,-68],[274,170,18],5,'host',host,'y');
 rounded('Workstation seated monitor riser','darkSteel',[-145,923,-110],[48,48,246],4,'host',host,'y');
 rounded('Workstation screen rear captive mount','graphite',[-145,1051,-102],[95,76,32],5,'host',host);
 rounded('Workstation passive display opaque case','graphite',[-145,1123,-73],[478,286,42],8,'host',host);
 const screenFrame=plane(466,274,7);slot(screenFrame,0,0,443,250);
 extrude('Workstation front display bezel actual opening','black',screenFrame,3,[-145,1123,-49.5],'host',host);
 const rearScreen=plane(466,274,7);slot(rearScreen,0,0,445.2,252.2);
 extrude('Workstation rear display stepped bezel shoulder','black',rearScreen,1,[-145,1123,-51.5],'host',host);
 rounded('Workstation fixed dark blank screen pane','glass',[-145,1123,-51.5],[445,252,1],3,'host',host);
 label('Workstation passive screen documentary context',['DISPLAY OFF','DOCUMENTARY'],'#c4d0cc',null,[-145,1123,-50.85],310,69,host);
 rounded('Fixed inactive keyboard base','graphite',[-160,791,180],[388,136,12],6,'host',host,'y');
 for(let j=0;j<5;j++)for(let i=0;i<16;i++){
  if(j===4&&i>=5&&i<=10)continue;
  rounded('Fixed keyboard passive key '+j+' '+i,'black',[-334+i*22,799,129+j*23],[19,19,6],2,'host',host,'y');
 }
 rounded('Fixed keyboard passive spacebar','black',[-160,799,221],[128,19,6],2,'host',host,'y');
 rounded('Fixed passive host mouse case','darkSteel',[100,797,194],[55,82,24],13,'host',host,'y');
 box('Fixed passive mouse center relief','graphite',[100,809,185],[2,1,43],'host',host);
 // Documented joystick and focus touch-panel with no electrical behavior.
 rounded('Fixed joystick passive desk support casing','ivoryEdge',[328,800,185],[172,135,30],7,'host',host,'y');
 cyl('Fixed joystick passive mounting socket','graphite',[328,819,181],22,9,'host',host);
 cyl('Fixed joystick passive upright grip stem','darkSteel',[328,853,181],8.5,59,'host',host);
 cyl('Fixed joystick passive capped knob','black',[328,883,181],16,20,'host',host,'y',null,48);
 rounded('Fixed focus touchscreen passive base cabinet','ivoryEdge',[322,806,-95],[178,154,42],6,'host',host,'y');
 rounded('Fixed focus display positive rear cradle','darkSteel',[322,834,-120],[145,78,14],4,'host',host,'y');
 const touch=group('Fixed inactive angled focus display',host,[322,840,-95]);touch.rotation.x=-.25;
 rounded('Fixed angled focus display opaque housing','graphite',[0,15,0],[172,120,10],4,'host',touch,'y');
 const touchRing=plane(160,106,4);slot(touchRing,0,0,146,90);
 extrude('Fixed passive focus display aperture bezel','black',touchRing,3,[0,21.5,0],'host',touch,'y');
 rounded('Fixed passive focus display opaque insert','glass',[0,20.75,0],[145.5,89.5,1.5],2,'host',touch,'y');
 label('Fixed focus panel documentary legend',['FOCUS DISPLAY','INACTIVE'],'#c1d2d2',null,[0,21.65,0],133,38,touch,[-Math.PI/2,0,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};lid.rotation.x=LID_ANGLE*p.lid;stage.rotation.x=STAGE_ANGLE*p.tilt;holder.position.z=HOLDER_TRAVEL*p.holder;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===3&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))&&(!(p.tilt||p.holder)||p.lid===1)&&(!p.tilt||!p.holder)}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(!ACTIONS.includes(a))return null;const next={...p,[a]:1-p[a]};return poseValid(next,true)?next:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['bay','stage','holder','objective'].includes(view)||pose.lid===1)&&(view!=='objective'||pose.tilt===1)&&(view!=='holder'||pose.tilt===0):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=v.height*Math.max(1,1/aspect);return {eye:[...v.eye],target:[...v.target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','gt2-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','gt2-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','gt2-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','gt2-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','gt2-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',tilt:'BUTTON',holder:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='gt2-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='gt2-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
