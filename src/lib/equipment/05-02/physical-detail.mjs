import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-02/contour-gt-k.glb',bytes:732700,sha:'773539ddddf7188b340d78384a69f1ff06e8fbab4bf0ca0e08b93f0727d734b4'},history:{url:'/simulations/crystal-palace/working-models/05-02.glb.gz',bytes:267606,sha:'f46f248a4d679f83ac22c34ed30a2983f7adc9248db3ab928fbf04fbe772669a',rawBytes:1494140,rawSha:'016ae9b77b589cf5730a03960b15e31efbe3515ff1608b8045c45d8692f829c3'}});
export const DIMENSIONS=Object.freeze({width:.492,depth:.534,height:.754,baseWidth:.451,stageTop:.219,headDryTravel:.018,stageDryTravel:.018,nominalCoupon:.04});
export const STEP=.018,HEAD_TRAVEL=.018,TURRET_ANGLE=Math.PI,REST=Object.freeze({turret:0,head:0,x:0,z:0});
export const HISTORY_CAMERA_OFFSET=Object.freeze([.0535,.89,-.91]);
export const ACTIONS=Object.freeze(['turret','head','x-minus','x-plus','z-minus','z-plus']);
export const VIEWS=Object.freeze({
 overview:{eye:[1.02,.94,1.58],target:[-.17,.39,0],height:1.48},front:{eye:[-.17,.47,1.7],target:[-.17,.38,0],height:1.42},side:{eye:[1.5,.60,0],target:[-.17,.39,0],height:1.20},rear:{eye:[-1.02,.94,-1.55],target:[-.17,.39,0],height:1.48},
 instrument:{eye:[.72,.77,1.20],target:[.018,.37,0],height:.94},stage:{eye:[.36,.51,.84],target:[0,.19,.094],height:.34},optics:{eye:[.31,.41,.83],target:[0,.327,.045],height:.24},frontOptics:{eye:[.012,.38,.85],target:[0,.319,.094],height:.18},lens:{eye:[.02,.10,.55],target:[0,.278,.094],height:.115},guide:{eye:[.43,.51,-.48],target:[0,.446,-.088],height:.36},controls:{eye:[.79,.45,.77],target:[.35,.11,.105],height:.43},display:{eye:[-.57,.42,.96],target:[-.575,.27,-.06],height:.56},base:{eye:[.57,.28,.85],target:[0,.085,.057],height:.38}
});
export const PARTS=Object.freeze({
 base:'Low rounded ivory cast base and dark-blue recessed deck, matching the documented GT-K bench family. Local cast sections and mounting reliefs are inferred.',
 feet:'Grounded unpowered standard feet and seats; no active isolation, air connection or vibration model.',
 stand:'White tapered rear support and accessible guide face. Only external shape is represented; hidden structure not asserted.',
 guide:'Fixed guide rails and retained sliding head carriage, source-informed visible mount. The mechanical sections and bounded travel are schematic.',
 head:'Sealed tall blue tapered optical-metrology-module shroud. No hidden instrument optics, illumination or camera operation is modeled.',
 optics:'Same retained objective mount, visible barrels and inert glass surfaces, not a calibrated or measured optical train.',
 turret:'Illustrative four-position retained objective ring with two occupied seats and two inert empty sockets. Dry half-turn swaps the shown 5× and 20× locations only.',
 objective:'Source-documented option family, not verified installed magnification, focal length or working distance; illustrative barrel sections and front glass.',
 scan:'Stationary support beneath the moving sample stage. Dry model only, no motors, encoder or focus control.',
 zslide:'Same retained longitudinal carriage moves through an inferred ±18 mm dry inspection range; not equipment travel or actual control.',
 xslide:'Same independently moving transverse carriage on a retained fitted guide. ±18 mm documentary display range only.',
 stage:'Visible square-ish perforated dark specimen plate, two support rails and seated black lower positioning deck. This reconstruction assumes the original exercise’s optional motorized XY family and passive manual tilt reliefs.',
 specimen:'Same inert 40 mm flat sample tile, mounted on the visible stage. No certified standard or profiled sample.',
 controls:'Passive source-supported manual tilt reliefs and external control surfaces, no actual instrument actuation.',
 safety:'Separate inert automated-family pendant with documented button/joystick silhouettes. No electrical or safety operation.',
 rear:'Source-informed blind passive rear service reliefs, inferred mounting positions and no live connections.',
 workstation:'Separate blank workstation and passive external supply, approximate accessory variant only.',
 fasteners:'Visible seated mechanical reliefs; local details, pitch and material inferred.',
 plaque:'Source-authored passive documentary identity typography, not OEM logo artwork, live display, or calibrated designation.'
});
const MM=x=>x*.001;
const M={ivory:[0xd7d9d2,.55,.11],ivoryEdge:[0xa9b2af,.56,.20],navy:[0x293f51,.48,.22],navyDark:[0x1f303e,.55,.19],navyEdge:[0x354d61,.42,.20],steel:[0xc4c6c0,.35,.70],satin:[0x879192,.43,.62],darkSteel:[0x4d5b5e,.50,.49],black:[0x232728,.64,.14],rubber:[0x252829,.86,.03],plate:[0x282e31,.53,.40],brass:[0xae935b,.40,.66],green:[0x467456,.58,.11],red:[0xb84940,.53,.04],yellow:[0xd1ad43,.55,.04],screen:[0x17272b,.62,.02],key:[0x383e40,.74,.06],glass:[0x536b6a,.24,.30],specimen:[0x8fa1a3,.41,.52],panel:[0x424d54,.66,.12]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='ContourGT-K photo-informed documentary reconstruction';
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

 // Faceted rounded footprint loft with 12 exact perimeter samples per ring.
 function loft(n,m,rings,o,p=root,a=null){
  const all=[],ii=[],N=12;
  for(const [y,w,d,c,x,z]of rings){const A=w/2,B=d/2,k=c,j=k*.2928932188134524;for(const [u,v]of [[-A+k,-B],[A-k,-B],[A-j,-B+j],[A,-B+k],[A,B-k],[A-j,B-j],[A-k,B],[-A+k,B],[-A+j,B-j],[-A,B-k],[-A,-B+k],[-A+j,-B+j]])all.push([u+x,y,v+z]);}
  for(let k=0;k<rings.length-1;k++)for(let i=0;i<N;i++){const q=k*N+i,b=k*N+(i+1)%N;ii.push(q,b,b+N,q,b+N,q+N)}
  for(let i=1;i<N-1;i++){ii.push(0,i+1,i);const k=(rings.length-1)*N;ii.push(k,k+i,k+i+1)}
  // closed exact triangle shell; smooth side normals with separate shaded cap
  const v=all.map(q=>new T.Vector3(...q.map(MM)));let vol=0;for(let i=0;i<ii.length;i+=3)vol+=v[ii[i]].dot(v[ii[i+1]].clone().cross(v[ii[i+2]]))/6;if(vol<0)for(let i=0;i<ii.length;i+=3)[ii[i+1],ii[i+2]]=[ii[i+2],ii[i+1]];
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v.flatMap(a=>a.toArray()),3));g.setIndex(ii);g.computeVertexNormals();return mesh(n,g,m,null,o,p,null,a)
 }
 // True perforated specimen plate. No generated texture holes or through
 // solid body disguised as drill holes; backing below plate remains separate.
 function perforated(n,m,w,d,h,holes,q,o,p=root){
  const S=new T.Shape();S.moveTo(MM(-w/2+3),MM(-d/2));S.lineTo(MM(w/2-3),MM(-d/2));S.lineTo(MM(w/2),MM(-d/2+3));S.lineTo(MM(w/2),MM(d/2-3));S.lineTo(MM(w/2-3),MM(d/2));S.lineTo(MM(-w/2+3),MM(d/2));S.lineTo(MM(-w/2),MM(d/2-3));S.lineTo(MM(-w/2),MM(-d/2+3));S.closePath();
  for(const [x,z,r]of holes){const H=new T.Path();H.absarc(MM(x),MM(-z),MM(r),0,Math.PI*2,true);S.holes.push(H)}
  const g=new T.ExtrudeGeometry(S,{depth:MM(h),curveSegments:12,bevelEnabled:false});g.translate(0,0,MM(-h/2));g.rotateX(-Math.PI/2);return mesh(n,g,m,q,o,p)
 }
 function perforatedDisk(n,m,R,h,q,o,p=root,a=null){
  const S=new T.Shape();S.absarc(0,0,MM(R),0,Math.PI*2,false);for(const [x,z,r]of [[0,0,29.4],[64,0,14],[-64,0,14],[0,64,14],[0,-64,14]]){const H=new T.Path();H.absarc(MM(x),MM(-z),MM(r),0,Math.PI*2,true);S.holes.push(H)}
  const g=new T.ExtrudeGeometry(S,{depth:MM(h),curveSegments:24,bevelEnabled:false});g.translate(0,0,MM(-h/2));g.rotateX(-Math.PI/2);return mesh(n,g,m,q,o,p,null,a)
 }
 const base=group('Separate grounded cast profiler base');parts.base=base;
 for(const x of [-174,174])for(const z of [-220,220]){cyl('Grounded black isolation foot '+x+' '+z,'rubber',[x,7,z],20,14,'feet',base);cyl('Seated foot upper metal collar '+x+' '+z,'darkSteel',[x,16,z],17,8,'feet',base)}
 loft('Source-visible low rounded ivory cast base','ivory',[[18,423,508,19,0,0],[25,451,534,28,0,0],[76,451,534,35,0,0],[105,423,507,35,0,-3],[113,402,478,33,0,-6]],'base',base);
 loft('Dark navy inset raised stage foundation','navy',[[111,331,301,25,0,41],[126,322,292,24,0,41],[140,288,263,20,0,41]],'base',base);
 // Thin seated front identity badge (legible without branding artwork).
 box('Front passive blue identity plaque backing','navyEdge',[-115,53,268],[146,35,2],'base',base);label('Documentary front Contour identity',['ContourGT-K'],'#e5e7e0',null,[-115,53,269.15],138,30,base);
 for(const x of [-177,177])for(const z of [-64,150])bolt('Seated ivory deck fixing screw '+x+' '+z,[x,113.6,z],'fasteners',base,'y',3.4,2.8);
 // The right side protrusion is documented for the family envelope.
 // This inferred fixed blind external relief is not a live focus knob.
 cyl('Right-side passive family projection mounting collar','navyDark',[229.5,61,-25],19,8,'controls',base,'x');
 cyl('Right-side passive family relief sleeve','black',[248,61,-25],16,29,'controls',base,'x');cyl('Right-side inert outer relief cap','black',[264.5,61,-25],13,4,'controls',base,'x');
 // Visible rear connections represented as sealed reliefs only.
 box('Rear passive dark connection panel backing','navyDark',[0,52,-267],[182,44,4],'rear',base);
 for(const [x,n]of [[-55,'HOST'],[0,'CONTROL'],[55,'DC']]){box('Rear sealed blind receptacle '+n,'black',[x,51,-270],[36,17,4],'rear',base);for(const k of [-1,1])bolt('Rear seated keeper '+n+' '+k,[x+16*k,51,-272],'fasteners',base,'z',1.5,1.8);label('Rear inactive port identity '+n,[n],'#e4e2d7',null,[x,65,-269.15],32,9,base,[0,Math.PI,0])}
 for(let i=0;i<9;i++)box('Rear passive grille relief '+i,'navyDark',[-72+i*18,83,-264.6],[5,5,3],'rear',base);
 // White tapered rear support. External structure only, not OMM internals.
 const stand=group('Stationary fitted white rear support',base);parts.stand=stand;
 loft('Continuous tapered ivory rear stand casting','ivory',[[111,313,166,21,0,-159],[136,304,160,21,0,-159],[224,280,148,18,0,-165],[351,245,131,15,0,-174],[469,208,115,13,0,-180],[475,194,105,11,0,-180]],'stand',stand);
 for(const s of [-1,1]){
  loft('White sloped forward support shoulder '+s,'ivory',[[111,44,106,5,s*139,-106],[164,41,100,5,s*135,-116],[313,33,70,4,s*116,-140],[473.5,19,40,3,s*91,-161]],'stand',stand);
  box('Seated lower stand heel '+s,'ivoryEdge',[s*113,115,-145],[82,8,109],'stand',stand);
  for(const z of [-181,-104])bolt('Stand heel recessed cap '+s+' '+z,[s*113,119,z],'fasteners',stand,'y',3,3);
 }
 // Guide face and real dry head travel. Fixed support legs seat to
 // casting; moving shoes maintain direct bearing face contact.
 const guide=group('Stationary exposed optical head mechanical guide',stand);parts.guide=guide;
 box('Fixed central guide mounting backing','satin',[0,365,-103],[137,220,24],'guide',guide);
 for(const x of [-49,49]){
  box('Fixed optical guide mount '+x,'darkSteel',[x,423,-88],[21,222,12],'guide',guide);
  box('Fixed optical guide bearing rail '+x,'steel',[x,423,-80],[13,222,4],'guide',guide);
  for(const y of [325,384,443,502])bolt('Fixed optical rail seat screw '+x+' '+y,[x,y,-82],'fasteners',guide,'z',2.4,2);
 }
 for(const y of [319,511])box('Fixed guide cross tie '+y,'darkSteel',[0,y,-89],[77,10,10],'guide',guide);
 // Actual same head bounded documentary 18 mm downward travel only.
 const head=group('Retained sealed navy optical head',root);parts.head=head;
 for(const x of [-49,49])box('Moving optical guide bearing shoe '+x,'darkSteel',[x,441,-72],[22,78,12],'guide',head);
 box('Moving optical guide carriage bridge','satin',[0,441,-59],[126,80,14],'guide',head);
 box('Fitted carriage-to-head structural mount','darkSteel',[0,448,-42],[144,79,20],'head',head);
 loft('Sealed contoured navy OMM cover','navy',[[387,246,260,24,0,62],[397,248,263,25,0,61],[490,230,251,25,0,55],[644,204,230,23,0,43],[739,179,206,21,0,35],[754,168,194,19,0,34]],'head',head,'head');
 // Source inferred lower opaque mounting interface and visible surface screws.
 roundBox('Lower head mounting trim casting','navyDark',[0,383,62],[228,246,8],12,'head',head,null,'y');
 box('Head front passive identity badge backing','ivory',[0,420,192.5],[90,34,6],'head',head);
 label('Documentary head Bruker identity',['BRUKER'],'#293b49',null,[0,420,195.65],84,28,head);
 for(const x of [-86,86])bolt('Lower navy cover seated cap screw '+x,[x,401,191],'fasteners',head,'z',2.2,2.5);
 for(const x of [-61,61])for(const z of [-22,145])bolt('Lower head trim seated screw '+x+' '+z,[x,378.5,z],'fasteners',head,'y',2.4,2);
 // Mechanical nose mount and four-position turret. Only two source-supported
 // named options populated; remaining two are genuine open inert sockets.
 const optic=group('Retained optical mounting adapter',head,[0,0,30]);parts.optics=optic;
 cyl('Fixed OMM lower annular mount solid adapter','darkSteel',[0,373,0],69,16,'optics',optic);
 cyl('Fixed central turret shaft back shoulder','steel',[0,353.35,0],29,23.3,'optics',optic);cyl('Fixed axial turret retaining cap','steel',[0,340.75,0],35,2,'optics',optic);
 const turret=group('Same four-position dry rotating objective plate',head,[0,0,30]);parts.turret=turret;
 perforatedDisk('Dark rotary turret carrier true four-seat top disk','black',98,10,[0,355,0],'turret',turret,'turret');
 perforatedDisk('Visible seated steel rotary turret true four-seat lower disk','satin',95,8,[0,346,0],'turret',turret,'turret');
 for(let i=0;i<24;i++){const a=i*Math.PI/12;cyl('Rotary ring seated grip rib '+i,'black',[97*Math.cos(a),355,97*Math.sin(a)],2.2,8,'turret',turret,'y','turret',8)}
 for(const [x,z,k]of [[-64,0,'left'],[64,0,'right']]){
  annulus('Empty inert objective seating socket '+k,'steel',[x,339,z],22,15,6,'objective',turret);
  annulus('Empty socket recessed inner thread relief '+k,'darkSteel',[x,335,z],15.3,13.6,2,'objective',turret);
 }
 for(const [z,name,barrel,R,len,band,side]of [[64,'5×','satin',25,52,'brass',1],[-64,'20×','steel',23,66,'green',-1]]){
  const g=group('Same physical '+name+' objective barrel',turret,[0,0,z]);
  annulus(name+' objective seated mounting flange','steel',[0,338,0],R+3,15,8,'objective',g);
  const lo=334-len;
  annulus(name+' opaque cylindrical barrel with true bore',barrel,[0,(334+lo)/2,0],R,16,len,'objective',g);
  annulus(name+' source-colored passive identity band',band,[0,lo+15,0],R+.5,R,6,'objective',g);
  annulus(name+' lower black lens retaining ring','black',[0,lo-2,0],R-2,13,4,'objective',g);
  annulus(name+' fitted internal lens shoulder','steel',[0,lo-2.75,0],13,11,1.5,'objective',g);
  cyl(name+' inert recessed glass lens surface','glass',[0,lo-1.25,0],12.8,1.5,'objective',g);
  const Z=side*(R-.8);box(name+' seated exterior metal identity badge','steel',[0,lo+31,Z],[27,16,3],'objective',g);
  label('Documentary '+name+' objective identity',[name],'#27383d',null,[0,lo+31,side*(R+.85)],23,13,g,side===1?null:[0,Math.PI,0]);
  for(const x of [-13,13])bolt(name+' badge seated screw '+x,[x,lo+31,side*(R+.55)],'fasteners',g,'z',1.1,1.5);
 }
 // Stationary stage support and two retained mechanically independent guides.
 const scan=group('Fixed specimen stage bed',base,[0,0,94]);parts.scan=scan;
 roundBox('Seated stationary dark stage lower casting','plate',[0,146,0],[244,209,12],9,'scan',scan,null,'y');
 for(const x of [-68,68]){
  box('Fixed longitudinal rail support '+x,'darkSteel',[x,155,0],[21,6,184],'scan',scan);
  box('Fixed longitudinal silver guide bearing rail '+x,'satin',[x,161,0],[13,6,184],'scan',scan);
  for(const z of [-75,75])bolt('Fixed longitudinal rail seated fastener '+x+' '+z,[x,163,z],'fasteners',scan,'y',2.1,2)
 }
 const zslide=group('Same retained dry longitudinal slide',scan);parts.zslide=zslide;
 for(const x of [-68,68])box('Moving longitudinal bearing shoe '+x,'darkSteel',[x,168,0],[22,8,116],'zslide',zslide);
 roundBox('Moving longitudinal dark casting','plate',[0,176,0],[211,139,8],6,'zslide',zslide,null,'y');
 for(const z of [-46,46]){
  box('Transverse guide retained support '+z,'darkSteel',[0,183,z],[185,6,16],'xslide',zslide);
  box('Transverse silver guide actual bearing rail '+z,'satin',[0,189,z],[185,6,9],'xslide',zslide);
 }
 const xslide=group('Same retained transverse dry slide',zslide);parts.xslide=xslide;
 for(const z of [-46,46])box('Moving transverse bearing shoe '+z,'darkSteel',[0,196,z],[116,8,15],'xslide',xslide);
 roundBox('Moving upper specimen stage casting','plate',[0,205,0],[214,181,10],5,'stage',xslide,null,'y');
 // Separate plate bolted above backer, visible true bore to shallow backing.
 const fixture=group('Same perforated optical stage and sample',xslide);parts.fixture=fixture;
 roundBox('Seated dark steel stage plate backing','satin',[0,211,0],[214,181,2],4,'stage',fixture,null,'y');
 const holes=[];for(const z of [-55,55])for(const x of [-80,-60,-40,-20,0,20,40,60,80])holes.push([x,z,2.15]);
 for(const x of [-83,83])for(const z of [-30,-10,10,30])holes.push([x,z,2.15]);
 perforated('Visible true perforated dark specimen plate','black',214,181,7,holes,[0,215.5,0],'stage',fixture);
 for(const x of [-96,96])for(const z of [-72,72])bolt('Plate corner seated fastener '+x+' '+z,[x,219.3,z],'fasteners',fixture,'y',2.7,1.4);
 const sample=box('Same inert flat documentary specimen tile','specimen',[0,221,0],[40,4,40],'specimen',fixture);parts.specimen=sample;
 label('Front passive stage marking',['DRY ONLY'],'#d4c898',null,[45,205,90.65],54,8,xslide);
 // Visible stage side/front tilt controls remain passive. Both systems are
 // documented with manual tip/tilt; no actual tilt or pitch simulated.
 for(const [name,axis,q,shaftLength]of [['Front','z',[0,132,177],25],['Left','x',[-146,132,69],26]]){
  const sign=axis==='z'?1:-1;const qq=(d)=>[q[0]+(axis==='x'?sign*d:0),q[1],q[2]+(axis==='z'?sign*d:0)];
  cyl(name+' inactive tilt knob seating collar','darkSteel',q,8,8,'controls',base,axis);
  cyl(name+' inactive tilt knob exposed shaft','steel',qq(4+shaftLength/2),6,shaftLength,'controls',base,axis);
  const knobOffset=4+shaftLength+6;cyl(name+' observed inactive black tilt knob','black',qq(knobOffset),17,12,'controls',base,axis);
  for(let i=0;i<20;i++){const a=i*Math.PI/10,v=qq(knobOffset);if(axis==='z'){v[0]+=16*Math.cos(a);v[1]+=16*Math.sin(a)}else{v[1]+=16*Math.sin(a);v[2]+=16*Math.cos(a)}cyl(name+' seated knurl relief '+i,'black',v,1.2,12,'controls',base,axis,null,8)}
 }
 // Separate grounded external workstation and optional automated family
 // pendant. No live cables, motor control or calibration user interface.
 const work=group('Separate passive workstation',root);parts.workstation=work;
 roundBox('Monitor grounded dark stand base','black',[-575,10,-88],[237,146,20],9,'workstation',work,null,'y');
 roundBox('Monitor seated stand upright','darkSteel',[-575,101,-100],[53,162,33],6,'workstation',work);
 box('Monitor seated rear mount bracket','darkSteel',[-575,189,-99],[68,22,28],'workstation',work);
 roundBox('Monitor blank rear shell','black',[-575,315,-100],[421,250,40],8,'workstation',work);
 roundBox('Monitor blank front bezel','plate',[-575,315,-77],[421,250,6],7,'workstation',work);
 roundBox('Monitor inactive glass screen','screen',[-575,315,-73],[395,223,2],5,'workstation',work);
 label('Monitor inactive status identity',['DISPLAY OFF'],'#c4cbbf',null,[-575,218,-71.85],123,14,work);
 for(let i=0;i<13;i++)box('Monitor rear passive slot relief '+i,'navyDark',[-746+i*26,351,-120],[12,15,2],'workstation',work);
 roundBox('Separate keyboard grounded case','black',[-575,7.5,138],[350,112,15],6,'workstation',work,null,'y');
 for(let j=0;j<4;j++)for(let i=0;i<14;i++){if(j===3&&i>=4&&i<=9)continue;roundBox('Keyboard seated passive key '+j+' '+i,'key',[-731+24*i,17,99+25*j],[19,19,4],1.3,'workstation',work,null,'y')}
 roundBox('Keyboard seated passive spacebar','key',[-575,17,174],[132,19,4],1.4,'workstation',work,null,'y');
 const pendant=group('Separate inert automated-family external pendant',work,[360,0,152]);parts.pendant=pendant;
 loft('Grounded dark molded pendant case','panel',[[0,152,142,11,0,0],[10,158,148,13,0,0],[43,152,143,13,0,-3],[49,143,132,12,0,-5]],'safety',pendant);
 box('Recessed inactive black operator panel','black',[0,49,4],[123,5,105],'safety',pendant);
 cyl('Passive joystick seated bellows flange','darkSteel',[32,54,20],21,5,'safety',pendant);cyl('Passive joystick stationary stem','black',[32,69,20],8,25,'safety',pendant);roundBox('Inactive joystick grounded grip','black',[32,88,20],[28,16,28],6,'safety',pendant);
 cyl('Separate red inactive EMO yellow mounted bezel','yellow',[38,54,-34],17,5,'safety',pendant);cyl('Inactive red EMO cap','red',[38,62,-34],13,11,'safety',pendant);
 cyl('Inactive green power relief','green',[-18,54,-38],9,5,'safety',pendant);cyl('Inactive dark off relief','black',[-45,54,-38],9,5,'safety',pendant);
 cyl('Passive dark circular control dial','black',[-30,56,25],17,9,'safety',pendant);
 box('Pendant passive seated identity backing','panel',[0,24,73],[91,16,6],'safety',pendant);label('Pendant passive inactive identity',['INACTIVE'],'#d8dcd1',null,[0,24,76.15],86,13,pendant);
 const supply=group('Separate grounded passive external supply',work,[365,0,-165]);
 roundBox('Grounded passive external supply case','black',[0,47,0],[143,94,175],5,'workstation',supply);
 for(let i=0;i<7;i++)box('Power supply seated vent rib '+i,'navyDark',[0,20+i*8,88],[107,3,2],'workstation',supply);
 box('Passive supply exterior switch relief','darkSteel',[48,78,88],[19,11,3],'workstation',supply);
 label('Power supply inactive legend',['POWER OFF'],'#d4d9cc',null,[-20,78,87.65],67,12,supply);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded dry documentary pose');state={turret:p.turret,head:p.head,x:p.x,z:p.z};head.position.y=-HEAD_TRAVEL*p.head;turret.rotation.y=TURRET_ANGLE*p.turret;xslide.position.x=STEP*p.x;zslide.position.z=STEP*p.z;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===4&&['turret','head','x','z'].every(k=>Number.isFinite(p[k]))&&p.turret>=0&&p.turret<=1&&p.head>=0&&p.head<=1&&Math.abs(p.x)<=1&&Math.abs(p.z)<=1&&(!terminal||[0,1].includes(p.turret)&&[0,1].includes(p.head)&&[-1,0,1].includes(p.x)&&[-1,0,1].includes(p.z))}
export function transition(p,action){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(action==='head')return {...p,head:1-p.head};if(p.head!==0)return null;if(action==='turret')return {...p,turret:1-p.turret};if(!ACTIONS.includes(action))return null;const k=action[0],d=action.endsWith('plus')?1:-1,v=p[k]+d;if(v<-1||v>1)return null;return {...p,[k]:v}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear','display'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:8}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','gtk-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','gtk-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','gtk-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','gtk-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','gtk-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',turret:'BUTTON',head:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='gtk-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='gtk-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
