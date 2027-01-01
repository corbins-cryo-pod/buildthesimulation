import * as T from 'three';
export const PINS=Object.freeze({
 direct:{url:'/equipment/04-03/cobra.gltf',bytes:61252,sha:'3b35d1d6b0c1f6e759d6ce6855fd612d22de87fc0ec15cd630c7a81782974591'},
 binary:{url:'/equipment/04-03/cobra.glb',bytes:56796,sha:'99463785389e9b0d919718760203c3fcb8210bc8ddf6cebd2f8f0149b1d37282'},
 history:{url:'/simulations/crystal-palace/working-models/04-03.glb.gz',bytes:27752,sha:'c7f1b6c855d4d57c88dac4014b330ecd934328b15825e26042fea4c8350dc43f',rawBytes:59144,rawSha:'133dfa46bf3f82c268e56feccc3c06068a7c4b0b46f392eaa3102134a885b507'}
});
export const DIMENSIONS=Object.freeze({width:.786,height:1.738,depth:1.749,nominalWafer:.150,rackWidth:.612,rackDepth:.639,rackHeight:1.096});
export const REST=Object.freeze({lid:0,transfer:0,seat:0,clamp:0,cut:0});
export const VIEWS=Object.freeze({
 overview:{eye:[-2.8,2.5,4.4],target:[.15,.88,0],height:2.38,width:3.50},
 front:{eye:[.1,1.0,4.5],target:[.1,1,0],height:2.20,width:2.82},
 side:{eye:[-4,1.5,.25],target:[0,.9,0],height:2.30,width:2.60},
 rear:{eye:[2.7,2,-4],target:[.3,.9,0],height:2.30,width:3.70},
 controls:{eye:[1.7,1.85,2.6],target:[.97,.99,.38],height:1.54},
 load:{eye:[-1.18,2.08,2.25],target:[0,1.2,.57],height:1.02},
 chamber:{eye:[1.04,1.45,1.75],target:[0,1.14,.04],height:.67},
 coil:{eye:[1.13,2.03,1.42],target:[0,1.43,.02],height:.75},
 carrier:{eye:[-1.1,1.58,1.67],target:[0,1.09,.29],height:.97},
 clamp:{eye:[.66,1.45,.88],target:[0,1.11,.02],height:.44},
 services:{eye:[-1.64,1.22,-2.4],target:[0,.6,-.66],height:1.20}
});
export const PARTS=Object.freeze({
 cabinet:'Photo-informed process pedestal and rear service extension. Nominal family envelope, not an installation survey.',
 vents:'True holes in the passive vent panels; pitches inferred from the UCSD photograph.',
 load:'Projecting stainless load lock, fixed well, metal rim and real hinged circular-window lid.',
 hinge:'Shared pin with alternating annular sleeves and documentary articulated side support struts.',
 carrier:'One persistent inert wafer witness on an illustrative fork and rail arrangement, not an OEM robot.',
 wafer:'Nominal 150 mm inert specimen on a separate persistent illustrative circular platen, supported by the OEM family description; dimensions of that platen are inferred.',
 chuck:'Illustrative annular lower support, real central tri-lobed dry lift and vertically moving annular clamp, not a powered electrode or calibrated mechanism.',
 vessel:'Circular chamber with a real side aperture. Section visibility is a drawing aid, not a servicing operation.',
 coil:'Passive source surround and dielectric silhouette. Inferred hidden geometry, no electrical design or settings.',
 shield:'Photo-informed lower metallic chamber collar and upper white source housing/name band.',
 rack:'Separate right-hand mobile rack based on the selected UCSD installation; exact modules not established.',
 control:'Unpowered rack switches, handles and passive front mushroom. No commands or indications of a physical system.',
 console:'Blank mounted rack monitor and black keyboard, independent accessory.',
 plaque:'Source-informed identity and dry review captions, not certified markings.'
});
const mm=n=>n/1000;
const M={
 pale:[0xd8d8ce,.58,.1],paleEdge:[0xb8bdbb,.51,.19],ivory:[0xe6e2d8,.64,.06],blue:[0x182e69,.46,.33],blueDark:[0x31536c,.54,.26],
 steel:[0xb8c0bf,.31,.76],steelEdge:[0x798487,.39,.72],darkSteel:[0x424d51,.48,.56],trim:[0x353b3b,.63,.19],black:[0x252a2b,.73,.07],rubber:[0x202526,.91,.02],
 lens:[0x243638,.34,.10],glass:[0x7498a1,.22,.04],ceramic:[0xdfd8bc,.68,.03],wafer:[0x697c89,.28,.62],coil:[0xb67d44,.45,.5],
 red:[0x9b3026,.54,.15],yellow:[0xd6af3f,.67,.05],green:[0x38694d,.56,.08],key:[0x303536,.66,.03],ink:[0x151f27,.75,.01]
};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Cobra family documentary reconstruction';
 const materials=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const transparent=new T.MeshStandardMaterial({name:'Passive translucent load window',color:0x607e84,roughness:.20,metalness:.04,opacity:.30,transparent:true,depthWrite:false,side:T.DoubleSide});
 const labels=[],parts={},cutMeshes=[],seatContacts=[];let meshCount=0;
 const group=(name,p=root,xyz=[0,0,0])=>{const o=new T.Group();o.name=name;o.position.set(...xyz.map(mm));p.add(o);return o};
 function mesh(name,geo,mat,p,xyz,owner,action=null,rot=null){const o=new T.Mesh(geo,typeof mat==='string'?materials[mat]:mat);o.name=name;o.userData={owner,action,docComponent:true};if(xyz)o.position.set(...xyz.map(mm));if(rot)o.rotation.set(...rot);p.add(o);meshCount++;return o}
 const box=(name,mat,p,xyz,size,owner,action=null)=>mesh(name,new T.BoxGeometry(...size.map(mm)),mat,p,xyz,owner,action);
 function round(name,mat,p,xyz,size,r,owner,action=null){
  let [w,h,d]=size;w/=2;h/=2;r=Math.min(r,w,h);let s=new T.Shape();
  s.moveTo(mm(-w+r),mm(-h));s.lineTo(mm(w-r),mm(-h));s.quadraticCurveTo(mm(w),mm(-h),mm(w),mm(-h+r));s.lineTo(mm(w),mm(h-r));s.quadraticCurveTo(mm(w),mm(h),mm(w-r),mm(h));s.lineTo(mm(-w+r),mm(h));s.quadraticCurveTo(mm(-w),mm(h),mm(-w),mm(h-r));s.lineTo(mm(-w),mm(-h+r));s.quadraticCurveTo(mm(-w),mm(-h),mm(-w+r),mm(-h));let g=new T.ExtrudeGeometry(s,{depth:mm(d),bevelEnabled:false,curveSegments:6});g.translate(0,0,-mm(d/2));return mesh(name,g,mat,p,xyz,owner,action);
 }
 function cyl(name,mat,p,xyz,r,d,owner,axis='y',action=null,n=40){const rot=axis==='x'?[0,0,-Math.PI/2]:axis==='nx'?[0,0,Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:axis==='nz'?[-Math.PI/2,0,0]:null;return mesh(name,new T.CylinderGeometry(mm(r),mm(r),mm(d),n),mat,p,xyz,owner,action,rot)}
 function ring(name,mat,p,xyz,outer,inner,h,owner,axis='y',action=null){
  if(!(outer>inner&&inner>0&&h>0))throw Error('Physical annular dimensions');
  const s=new T.Shape();s.absarc(0,0,mm(outer),0,2*Math.PI,false);const hole=new T.Path();hole.absarc(0,0,mm(inner),0,2*Math.PI,true);s.holes.push(hole);
  const g=new T.ExtrudeGeometry(s,{depth:mm(h),bevelEnabled:false,curveSegments:32});g.translate(0,0,-mm(h/2));
  let rot=null;if(axis==='y')rot=[-Math.PI/2,0,0];else if(axis==='x')rot=[0,Math.PI/2,0];
  return mesh(name,g,mat,p,xyz,owner,action,rot)
 }
 function arc(name,mat,p,xyz,outer,inner,h,a,b,owner){
  const shape=new T.Shape();shape.moveTo(mm(outer*Math.cos(a)),mm(outer*Math.sin(a)));shape.absarc(0,0,mm(outer),a,b,false);shape.lineTo(mm(inner*Math.cos(b)),mm(inner*Math.sin(b)));shape.absarc(0,0,mm(inner),b,a,true);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:mm(h),bevelEnabled:false,curveSegments:32});g.translate(0,0,-mm(h/2));
  return mesh(name,g,mat,p,xyz,owner,null,[-Math.PI/2,0,0])
 }
 function tube(name,mat,p,coords,r,owner,action=null){const pts=coords.map(v=>new T.Vector3(...v.map(mm)));return mesh(name,new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(16,pts.length*10),mm(r),12,false),mat,p,null,owner,action)}
 function plate(name,mat,p,xyz,w,h,d,holes,owner,action=null,rot=null){
  const s=new T.Shape();s.moveTo(mm(-w/2),mm(-h/2));s.lineTo(mm(w/2),mm(-h/2));s.lineTo(mm(w/2),mm(h/2));s.lineTo(mm(-w/2),mm(h/2));s.closePath();
  for(const [x,y,rad]of holes){const q=new T.Path();q.absarc(mm(x),mm(y),mm(rad),0,2*Math.PI,true);s.holes.push(q)}
  const g=new T.ExtrudeGeometry(s,{depth:mm(d),bevelEnabled:false,curveSegments:8});g.translate(0,0,-mm(d/2));return mesh(name,g,mat,p,xyz,owner,action,rot)
 }
 function vents(name,mat,p,xyz,w,h,d,cols,rows,pitch,rad,owner='vents',rot=null){
  const holes=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)holes.push([(i-(cols-1)/2)*pitch,(j-(rows-1)/2)*pitch,rad]);
  return plate(name,mat,p,xyz,w,h,d,holes,owner,null,rot)
 }
 function screw(name,p,xyz,owner,axis='z',r=3){
  const o=cyl(name,'steel',p,xyz,r,1.8,owner,axis,null,24);box(name+' recessed driver mark','darkSteel',o,[0,.91,0],[r*1.2,.10,.55],owner);return o
 }
 function label(name,lines,ink,bg,p,xyz,w,h,rot=null){
  const spec={name,lines:[...lines],ink,bg,w,h,width:Math.max(96,Math.round(w*4)),height:Math.max(48,Math.round(h*4))};const texture=paint?paint(spec):null;
  const m=new T.MeshBasicMaterial({name:'Documentary label '+name,color:texture?0xffffff:new T.Color(ink),map:texture,transparent:!!texture,opacity:texture?1:0,depthWrite:false,side:T.DoubleSide});
  const q=mesh(name,new T.PlaneGeometry(mm(w),mm(h)),m,p,xyz,'plaque',null,rot);q.userData.decal=true;labels.push({mesh:q,...spec});return q
 }
 const main=group('Process module on fixed leveling feet');parts.base=main;
 const cut=(q)=>{cutMeshes.push(q);return q};
 // The two seated cabinets share a common lower structural base, with separate real panels.
 box('Continuous process structural base pan','darkSteel',main,[0,83,-245],[762,22,1260],'cabinet');
 for(const x of [-350,350])for(const z of [-821,340]){
  cyl('Floor leveling rubber pad '+x+':'+z,'rubber',main,[x,19,z],33,38,'cabinet');
  cyl('Seated leveling threaded stem '+x+':'+z,'steel',main,[x,55,z],12,34,'cabinet');
  cyl('Stem lower locked collar '+x+':'+z,'steelEdge',main,[x,43,z],18,10,'cabinet');
 }
 for(const z of [-849,-318,365])for(const x of [-376,376])box('Continuous corner structure '+x+':'+z,'paleEdge',main,[x,510,z],[30,832,30],'cabinet');
 for(const x of [-376,376])for(const y of [102,910])box('Side chassis structural beam '+x+':'+y,'steelEdge',main,[x,y,-242],[30,28,1218],'cabinet');
 for(const z of [-849,-318,365])for(const y of [102,910])box('Transverse cabinet structure '+z+':'+y,'steelEdge',main,[0,y,z],[722,28,30],'cabinet');
 for(const x of [-389,389]){
  box('Main side access sheet '+x,'ivory',main,[x,506,24],[8,798,650],'cabinet');
  box('Rear side upper access sheet '+x,'ivory',main,[x,616,-586],[8,576,526],'cabinet');
  vents('Rear side true lower ventilation grid '+x,'pale',main,[x,232,-586],526,192,8,26,8,19,5,'vents',[0,Math.PI/2,0]);
  box('Rear dark vent baffle '+x,'trim',main,[x-Math.sign(x)*21,232,-586],[8,192,526],'vents');
  for(const z of [-836,-336])box('Baffle seated end return '+x+':'+z,'steelEdge',main,[x-Math.sign(x)*10.5,232,z],[15,192,20],'vents');
  box('Rear side lower access sill '+x,'pale',main,[x,113,-586],[8,46,526],'cabinet');
  for(const z of [-837,-337,-278,326])for(const y of [164,863])screw('Seated side captive screw '+x+':'+z+':'+y,main,[x+Math.sign(x)*4.8,y,z],'cabinet',x<0?'nx':'x',3.6);
 }
 box('Lower front pale access door','ivory',main,[0,507,376],[722,798,8],'cabinet');
 box('Rear cabinet upper service face','ivory',main,[0,613,-871],[752,586,8],'cabinet');
 vents('Rear cabinet true ventilation field','pale',main,[0,230,-871],752,180,8,33,7,20,5,'vents');
 box('Rear internal vent baffle','trim',main,[0,230,-847],[752,180,8],'vents');
 for(const x of [-366,366])box('Rear baffle end standoff '+x,'steelEdge',main,[x,230,-859],[20,180,16],'vents');
 box('Rear cabinet low threshold','pale',main,[0,114,-871],[752,52,8],'cabinet');
 for(const x of [-340,340])for(const y of [170,875]){screw('Lower front service captive screw '+x+':'+y,main,[x,y,380.8],'cabinet');screw('Rear service captive screw '+x+':'+y,main,[x,y,-875.8],'cabinet','nz')}
 for(const x of [-310,310]){
  box('Lower front pull mounting foot upper '+x,'steelEdge',main,[x,639,384],[18,13,8],'cabinet');
  box('Lower front pull mounting foot lower '+x,'steelEdge',main,[x,549,384],[18,13,8],'cabinet');
  tube('Passive service door grip '+x,'steelEdge',main,[[x,549,387],[x,552,401],[x,594,405],[x,636,401],[x,639,387]],4,'cabinet')
 }
 box('Upper structural deck','steel',main,[0,941,-245],[786,30,1260],'cabinet');
 // Faceted cowl physically seated on the projecting front support; the visible underside slopes upward.
 function yzPrism(name,mat,p,x,w,poly,owner){const s=new T.Shape();s.moveTo(mm(poly[0][0]),mm(poly[0][1]));for(const [z,y]of poly.slice(1))s.lineTo(mm(z),mm(y));s.closePath();const g=new T.ExtrudeGeometry(s,{depth:mm(w),bevelEnabled:false});g.translate(0,0,-mm(w/2));return mesh(name,g,mat,p,[x,0,0],owner,null,[0,-Math.PI/2,0])}
 // local x after rotation = world z; extrude axis world -X.
 yzPrism('Loadlock projecting faceted lower support cowl','ivory',main,0,626,[[380,820],[600,820],[865,850],[865,1002],[325,1002],[325,956],[385,956],[385,926],[380,926]],'cabinet');
 box('Loadlock cowl upper mounting flange','steelEdge',main,[0,1006,593],[650,8,540],'load');
 const load=group('Seated rectangular front loadlock well',main);parts.load=load;
 box('Loadlock real metal floor','steel',load,[0,1023,598],[650,26,536],'load');
 for(const x of [-314,314])box('Loadlock fixed side wall '+x,'steel',load,[x,1090,598],[22,108,536],'load');
 cut(box('Loadlock front fixed wall','steel',load,[0,1090,855],[606,108,22],'load'));
 cut(box('Photo-informed passive front-corner mounted latch plate','steelEdge',load,[285,1112,867],[21,52,2],'load'));
 cut(box('Photo-informed passive red front-corner block','red',load,[285,1112,870.5],[14,46,5],'load'));
 // Rear portal has clear x±153 and y1060..1129; fork and inert witness pass through this actual opening.
 for(const x of [-233.5,233.5])box('Loadlock rear slit jamb '+x,'steel',load,[x,1090,341],[161,108,22],'load');
 box('Loadlock rear slit lower sill','steel',load,[0,1047,341],[306,22,22],'load');
 box('Loadlock rear slit upper lintel','steel',load,[0,1138.5,341],[306,19,22],'load');
 for(const x of [-314,314])box('Loadlock seated side rim '+x,'steelEdge',load,[x,1150,598],[22,12,536],'load');
 cut(box('Loadlock front seated rim','steelEdge',load,[0,1150,855],[606,12,22],'load'));
 box('Loadlock rear seated rim','steelEdge',load,[0,1150,348],[606,12,34],'load');
 // Independent fixed guide channels serve the illustrative carriage. Open gap remains unobstructed.
 for(const x of [-130,130]){
  box('Dry loadlock guide bed '+x,'steelEdge',load,[x,1047,597],[22,22,502],'carrier');
  box('Dry transfer guide bed continuing through slit '+x,'steelEdge',main,[x,1047,150],[22,22,392],'carrier');
 }
 // Physical front passive mushroom seated onto the faceted source cowl, recessed backplate.
 box('Passive front stop mounting boss','paleEdge',main,[159,982,865],[69,37,3],'control');
 box('Passive yellow stop plate','yellow',main,[159,982,868],[55,33,3],'control');
 cyl('Fixed stop bezel','darkSteel',main,[159,982,872],14,5,'control','z');
 cyl('Unpowered red mushroom cap','red',main,[159,982,878],19,7,'control','z');
 // Closed lid rear boundary z350; pivot is outside the moving plate, not embedded in it.
 const lid=group('Moving loadlock lid on true horizontal hinge',main,[0,1159,318]);parts.lid=lid;
 const lidBody=group('Moving dry lid body and window',lid,[0,0,13]);cut(lidBody);
 const ld=14, lz=279, hole=68.5;
 const lidPlate=plate('Stainless hinged loadlock lid with real round viewport opening','steel',lidBody,[0,6,lz],650,520,ld,[[0,0,hole]],'load','lid',[-Math.PI/2,0,0]);
 for(const x of [-314,314])box('Moving lid peripheral side gasket '+x,'rubber',lidBody,[x,-2,269],[20,2,490],'load','lid');
 for(const z of [24,524])box('Moving lid peripheral end gasket '+z,'rubber',lidBody,[0,-2,z],[608,2,20],'load','lid');
 const glass=cyl('Passive clear circular loadlock pane',transparent,lidBody,[0,6,lz],64.25,4,'load','y','lid',64);
 ring('Viewport true cylindrical retention sleeve','steelEdge',lidBody,[0,6,lz],66.8,64.6,14,'load','y','lid');
 ring('External underside viewport flange','steelEdge',lidBody,[0,-2,lz],77,64.6,2,'load','y','lid');
 ring('Stepped underside viewport retaining lip','steelEdge',lidBody,[0,3.25,lz],64.6,58,1.5,'load','y','lid');
 ring('Stepped upper viewport retaining lip','steelEdge',lidBody,[0,8.75,lz],64.6,58,1.5,'load','y','lid');
 ring('External visible top viewport flange','steelEdge',lidBody,[0,15,lz],77,64.6,4,'load','y','lid');
 for(let i=0;i<8;i++){const a=i*Math.PI/4;screw('Viewport circumferential captive fastener '+i,lidBody,[70*Math.cos(a),17.8,lz+70*Math.sin(a)],'load','y',2.8)}
 for(const x of [-100,100]){
  box('Lid grip seated mounting foot '+x,'darkSteel',lidBody,[x,17,479],[22,8,25],'load','lid');
  box('Lid grip raised stem '+x,'steelEdge',lidBody,[x,31.5,479],[12,21,14],'load','lid');
 }
 round('Long passive lid hand grip','black',lidBody,[0,49,479],[216,14,26],5,'load','lid');
 // Exact concentric hinge pin and alternating fixed/moving sleeves; fixed support below pivot.
 for(const xc of [-220,220]){
  cyl('Shared fixed hinge pin '+xc,'steel',main,[xc,1159,318],5.8,80,'hinge','x',null,48);
  for(const dx of [-24,24]){
   ring('Fixed hinge sleeve '+xc+':'+dx,'steelEdge',main,[xc+dx,1159,318],12,6.1,22,'hinge','x');
   box('Fixed hinge sleeve lower leaf '+xc+':'+dx,'steel',main,[xc+dx,1144.5,318],[22,5,19],'hinge');
   box('Fixed leaf process support seat '+xc+':'+dx,'steelEdge',main,[xc+dx,1129.5,319],[22,25,22],'hinge');
  }
  ring('Moving center hinge sleeve '+xc,'steel',lid,[xc,0,0],12,6.1,24,'hinge','x','lid');
  box('Moving leaf outside bore '+xc,'steel',lid,[xc,3,22],[24,12,21],'hinge','lid');
  for(const dx of [-39,39])cyl('Fixed hinge retaining end cap '+xc+':'+dx,'steelEdge',main,[xc+dx,1159,318],9,2,'hinge','x');
 }
 // Two documentary articulated telescoping support struts on the actual outer side walls.
 const struts=[];
 for(const x of [-340,340]){
  const a=[x,1100,392],b=[x,9,211]; // fixed seat and moving lid local anchor
  box('Fixed strut seated side bracket '+x,'steelEdge',load,[x,1100,392],[30,22,30],'hinge');
  cyl('Fixed strut pivot head '+x,'steel',load,a,8,18,'hinge','x');
  box('Moving strut seated lid bracket '+x,'steelEdge',lidBody,[x,5,198],[30,8,28],'hinge','lid');
  cyl('Moving lid strut pivot head '+x,'steel',lidBody,[x,9,198],8,18,'hinge','x','lid');
  const shell=ring('Telescoping passive strut body '+x,'darkSteel',main,[0,0,0],7,3.3,1,'hinge');
  // Bake the ring extrusion axis into local Y before the live rod quaternion replaces rotation.
  shell.geometry.rotateX(-Math.PI/2);shell.rotation.set(0,0,0);
  const stem=cyl('Telescoping passive strut stem '+x,'steel',main,[0,0,0],3,1,'hinge');
  cut(shell);cut(stem);struts.push({a,b,shell,stem});
 }
 // True support fork, carried in an illustrative straight lane from loadlock to static lower chuck.
 const carrier=group('Persistent dry witness carriage',main,[0,0,605]);parts.carrier=carrier;
 const elev=group('Persistent vertically seated fork and sample',carrier);parts.elev=elev;
 for(const x of [-130,130]){
  box('Carriage guide contact runner '+x,'darkSteel',carrier,[x,1061,0],[19,6,118],'carrier','transfer');
  ring('Carriage fixed dry slide bushing '+x,'steelEdge',carrier,[x,1072,0],9,6.2,16,'carrier');
  cyl('Persistent moving dry lift stem '+x,'steel',elev,[x,1081,0],5.8,24,'carrier');
  box('Dry fork side support shoulder '+x,'steelEdge',elev,[x,1093,0],[30,6,84],'carrier',x<0?'transfer':'seat');
 }
 box('Dry fork rear connecting bridge','steel',elev,[0,1093,85],[260,6,14],'carrier','seat');
 for(const x of [-70,70]){
  box('Dry fork tines beneath wafer '+x,'steel',elev,[Math.sign(x)*80,1093,0],[30,6,156],'carrier','seat');
  box('Fork tine seated lateral bracket '+x,'steel',elev,[Math.sign(x)*105,1093,35],[20,6,10],'carrier')
 }
 const platen=cyl('Persistent inert circular wafer support platen','steel',elev,[0,1096.5,0],82,1,'carrier','y',null,96);parts.platen=platen;
 const wafer=cyl('Persistent inert nominal 150 mm specimen','wafer',elev,[0,1097.35,0],75,.7,'wafer','y',null,96);parts.wafer=wafer;
 // Circular lower vessel with a true angular slit in its side, rather than painted-on transfer gate.
 const vessel=group('Documentary circular process chamber',main,[0,0,20]);parts.vessel=vessel;
 box('Process chamber support plinth','steelEdge',vessel,[0,981,0],[515,50,515],'vessel');
 cyl('Continuous circular lower chamber floor','steel',vessel,[0,1014,0],252,16,'vessel','y',null,80);
 // Front opening is centered world +Z; arc helper rotates local shape -90 so local +Y => world -Z.
 const a=-Math.PI/2+.70,b=3*Math.PI/2-.70;
 cut(arc('Lower vessel true side opening front right section','steel',vessel,[0,1108,0],252,236,172,a,0,'vessel'));
 arc('Lower vessel true side opening retained rear section','steel',vessel,[0,1108,0],252,236,172,0,Math.PI,'vessel');
 cut(arc('Lower vessel true side opening front left section','steel',vessel,[0,1108,0],252,236,172,Math.PI,b,'vessel'));
 ring('Continuous lower vessel mounting annulus','steelEdge',vessel,[0,1029,0],252,230,14,'vessel');
 // Complementary full flange in closed source; rear half remains in cut to show actual support.
 cut(arc('Upper circular chamber flange front sectional half','steelEdge',vessel,[0,1202,0],252,190,16,Math.PI,2*Math.PI,'vessel'));
 arc('Upper circular chamber flange retained rear half','steelEdge',vessel,[0,1202,0],252,190,16,0,Math.PI,'vessel');
 // Narrow real transfer tunnel side strips; no filled barrier in wafer path.
 for(const x of [-161,161])box('Process slit tunnel side boundary '+x,'steel',main,[x,1095,300],[16,94,82],'vessel');
 box('Process slit tunnel base','steelEdge',main,[0,1030,300],[306,12,82],'vessel');
 cut(box('Process slit tunnel upper bridge','steel',main,[0,1147,300],[306,12,82],'vessel'));
 for(const x of [-130,130])box('Dry process guide true floor support '+x,'steelEdge',main,[x,1029,92],[18,14,276],'carrier');
 // Static circular chuck around which the two carrier tines travel. The wafer seats at y1091.
 ring('Lower support pedestal with actual central stem clearance','darkSteel',vessel,[0,1050,0],88,6.2,56,'chuck');
 ring('Lower illustrative chuck with real central lift opening','steel',vessel,[0,1084,0],63,16,14,'chuck');
 ring('Seated concentric central guide bushing','steelEdge',vessel,[0,1076,0],6.2,4.5,4,'chuck');
 const lift=group('Persistent central dry wafer lift',vessel);parts.lift=lift;
 cyl('Central dry wafer lift sliding stem','steel',lift,[0,1075,0],4,34,'chuck');
 const tri=new T.Shape();for(let i=0;i<36;i++){const a=i*2*Math.PI/36,r=6+6*Math.sqrt(Math.max(0,Math.cos(3*a))),x=mm(r*Math.cos(a)),y=mm(r*Math.sin(a));i?tri.lineTo(x,y):tri.moveTo(x,y)}tri.closePath();
 const triGeo=new T.ExtrudeGeometry(tri,{depth:mm(4),bevelEnabled:false});triGeo.translate(0,0,-mm(2));
 mesh('Central tri-lobed dry wafer lift head',triGeo,'steelEdge',lift,[0,1094,0],'chuck','seat',[-Math.PI/2,0,0]);
 const cl=group('Moving passive annular wafer clamp',vessel);parts.clamp=cl;
 ring('Documentary annular quartz clamp actual opening','ceramic',cl,[0,1124,0],91,69,6,'chuck','y','clamp');
 for(const angle of [0,Math.PI]){
  const x=104*Math.cos(angle),z=104*Math.sin(angle);
  box('Clamp peripheral moving support arm '+angle,'steelEdge',cl,[x*.87,1125,z],[28,8,14],'chuck','clamp');
  cyl('Passive clamp vertical guide stem '+angle,'steel',cl,[x,1092,z],4,74,'chuck','y','clamp',32);
  ring('Fixed concentric dry clamp guide bushing '+angle,'steelEdge',vessel,[x,1045,z],8,4.4,34,'chuck');
  cyl('Fixed guide base seated on floor '+angle,'steel',vessel,[x,1025,z],10,6,'chuck')
 }
 // Source tube and passive external copper-colored surround, sectional visualization only.
 const source=group('Documentary upper source assembly',vessel);parts.coil=source;
 ring('Lower seated source transition collar','steel',source,[0,1220,0],215,137,20,'coil');
 ring('Illustrated hollow dielectric source body','ceramic',source,[0,1358,0],145,132,256,'coil');
 ring('Upper source stationary retaining collar','steelEdge',source,[0,1500,0],177,130,28,'coil');
 cyl('Blank upper source termination','steel',source,[0,1526,0],177,24,'coil','y',null,72);
 // A continuous passive surround rather than separate floating copper blocks; no electrical path model.
 const helix=[];for(let i=0;i<=144;i++){const k=i/144,a=k*Math.PI*8;helix.push([151*Math.cos(a),1252+222*k,151*Math.sin(a)])}
 tube('Passive continuous copper-colored source surround','coil',source,helix,5,'coil');
 // Inert illustrative finite ceramic support pads, not an OEM winding or electrical construction specification.
 for(const [i,axis,sign]of [[9,'z',1],[54,'x',-1],[99,'z',-1],[108,'x',1]]){
  const y=1252+222*i/144,q=axis==='x'?[sign*145.7,y,0]:[0,y,sign*145.7],size=axis==='x'?[3,4,6]:[6,4,3];
  box('Illustrative inert ceramic surround spacer '+i,'ceramic',source,q,size,'coil');
 }
 for(const x of [-158,158])box('Upper source stationary enclosure support '+x,'darkSteel',source,[x,1550,0],[20,24,20],'coil');
 // Main white exterior tall source enclosure. It is sectionally hidden, never animated as a powered hoist.
 const shield=group('Photo-informed pale upper source housing',main);parts.shield=shield;
 for(const x of [-310,310])for(const z of [-230,250])box('Fixed lower source enclosure seated support post '+x+':'+z,'steelEdge',shield,[x,1063,z],[20,214,20],'shield');
 // UCSD photograph shows a continuous lower metallic chamber collar, including a passive round side view.
 cut(plate('Lower process collar left sheet with genuine side viewport opening','steel',shield,[-324,1063,20],570,214,8,[[160,45,24]],'shield',null,[0,-Math.PI/2,0]));
 cut(box('Lower process collar right sheet','steel',shield,[324,1063,20],[8,214,570],'shield'));
 cut(box('Lower process collar rear sheet','steel',shield,[0,1063,-261],[640,214,8],'shield'));
 for(const x of [-244.5,244.5])cut(box('Lower process collar seated front return '+x,'steel',shield,[x,1063,301],[151,214,8],'shield'));
 cut(ring('Lower collar passive exterior viewport flange','steelEdge',shield,[-330,1108,180],30,20,4,'shield','x'));
 cut(ring('Lower collar actual recessed viewport sleeve','steelEdge',shield,[-324,1108,180],23,21.8,8,'shield','x'));
 cut(cyl('Lower collar opaque unpowered inspection window','black',shield,[-326.5,1108,180],21.5,3,'shield','x',null,64));
 cut(ring('Lower collar inner passive retaining lip','steelEdge',shield,[-324.5,1108,180],21.8,20,1,'shield','x'));

 for(const x of [-311,311]){
  cut(box('Source lower side structural rail '+x,'steelEdge',shield,[x,1195,20],[20,26,574],'shield'));
  cut(box('Source upper side structural rail '+x,'steelEdge',shield,[x,1716,20],[20,26,574],'shield'));
  for(const z of [-255,285])cut(box('Source vertical enclosure stile '+x+':'+z,'steelEdge',shield,[x,1455,z],[20,494,20],'shield'));
 }
 for(const x of [-303,303])cut(box('Front enclosure seated inner edge return '+x,'steelEdge',shield,[x,1455,296],[18,490,2],'shield'));
 for(const z of [-255,285])for(const y of [1195,1716])cut(box('Source horizontal enclosure frame '+z+':'+y,'steelEdge',shield,[0,y,z],[602,26,20],'shield'));
 cut(plate('Lower fixed source enclosure mounting shelf with true central clearance','steelEdge',shield,[0,1176,20],642,570,12,[[0,0,260]],'shield',null,[-Math.PI/2,0,0]));
 cut(box('Source upper housing rear cover','ivory',shield,[0,1465,-270],[642,514,8],'shield'));
 cut(box('Source upper outer roof','ivory',shield,[0,1730,20],[650,16,598],'shield'));
 // Blue band and white upper vent section are distinct seated sheet segments with actual apertures.
 cut(vents('Upper source front real perforated vent field','ivory',shield,[0,1654,301],626,136,8,36,7,15,4.0,'vents'));
 cut(box('Wide Oxford blue front band','blue',shield,[0,1538,301],[626,96,8],'shield'));
 cut(box('Lower pale front source fascia','ivory',shield,[0,1349,301],[626,282,8],'shield'));
 cut(box('Upper front vent gap backing panel','trim',shield,[0,1654,285],[602,136,5],'vents'));
 for(const x of [-302,302])cut(box('Front vent backing end return '+x,'steelEdge',shield,[x,1654,293],[10,136,11],'vents'));
 for(const x of [-321,321]){
  const rot=[0,Math.PI/2,0];
  cut(vents('Upper source side true vent field '+x,'ivory',shield,[x,1654,20],582,136,8,29,7,15,4,'vents',rot));
  cut(box('Wide Oxford blue side band '+x,'blue',shield,[x,1538,20],[8,96,582],'shield'));
  cut(box('Lower white side source fascia '+x,'ivory',shield,[x,1349,20],[8,282,582],'shield'));
  cut(box('Side vent seat dark backing '+x,'trim',shield,[x-Math.sign(x)*17,1654,20],[5,134,558],'vents'));
  for(const z of [-258,298])cut(box('Side vent backing end return '+x+':'+z,'steelEdge',shield,[x-Math.sign(x)*8,1654,z],[13,134,12],'vents'));
 }
 cut(label('Oxford blue front family wordmark',['OXFORD','INSTRUMENTS'],'#f5f6f1',null,shield,[0,1538,305.2],420,90));
 for(const x of [-190,190])cut(box('Seated white wordmark frame vertical '+x,'ivory',shield,[x,1538,305.15],[1.5,84,.3],'shield'));
 for(const y of [1496,1580])cut(box('Seated white wordmark frame horizontal '+y,'ivory',shield,[0,y,305.15],[380,1.5,.3],'shield'));
 for(const x of [-232,232])cut(box('Thin red front source graphic accent '+x,'red',shield,[x,1484,305.15],[115,2,.3],'shield'));
 cut(label('Cobra front source model line',['PlasmaPro 100 Cobra'],'#22313a',null,shield,[0,1458,305.2],340,32));
 for(const x of [-321,321]){
  cut(label('Oxford blue side name '+x,['OXFORD','INSTRUMENTS'],'#f5f6f1',null,shield,[x+Math.sign(x)*4.2,1538,20],410,90,[0,Math.sign(x)*Math.PI/2,0]));
  cut(label('Cobra side model line '+x,['PlasmaPro 100 Cobra'],'#22313a',null,shield,[x+Math.sign(x)*4.2,1458,20],330,30,[0,Math.sign(x)*Math.PI/2,0]));
  for(const z of [-165,205])cut(box('Side seated white wordmark frame vertical '+x+':'+z,'ivory',shield,[x+Math.sign(x)*4.15,1538,z],[.3,84,1.5],'shield'));
  for(const y of [1496,1580])cut(box('Side seated white wordmark frame horizontal '+x+':'+y,'ivory',shield,[x+Math.sign(x)*4.15,y,20],[.3,1.5,370],'shield'));
  for(const z of [-202,242])cut(box('Thin red side graphic accent '+x+':'+z,'red',shield,[x+Math.sign(x)*4.15,1484,z],[.3,2,106],'shield'))
 }
 for(const x of [-288,288])for(const y of [1244,1410])cut(screw('Upper front captive fastening screw '+x+':'+y,shield,[x,y,305.8],'shield','z',3.6));
 for(const x of [-275,275]){
  cut(box('Passive yellow upper caution plate '+x,'yellow',shield,[x,1278,305.5],[44,35,1],'shield'));
  cut(label('Upper passive caution text '+x,['DRY','VIEW'],'#222a2b',null,shield,[x,1278,306.1],40,30))
 }
 // Independent mobile control rack (right-hand UCSD installation).
 const rack=group('Separate right-hand mobile control rack',root,[1000,0,330]);parts.rack=rack;
 for(const x of [-256,256])for(const z of [-270,270]){
  cyl('Rack floor-contact caster tire '+x+':'+z,'rubber',rack,[x,31,z],31,23,'rack','x',null,48);
  cyl('Rack caster visible hub '+x+':'+z,'steelEdge',rack,[x,31,z],13,25,'rack','x');
  for(const dx of [-14,14])box('Caster side support cheek '+x+':'+z+':'+dx,'steelEdge',rack,[x+dx,52,z],[5,42,24],'rack');
  box('Caster swivel mounting saddle '+x+':'+z,'steel',rack,[x,76,z],[38,6,40],'rack');
 }
 box('Rack lower monolithic support tray','paleEdge',rack,[0,92,0],[612,26,639],'rack');
 for(const x of [-291,291])for(const z of [-302,302])box('Rack metal extrusion stile '+x+':'+z,'steelEdge',rack,[x,592,z],[30,974,33],'rack');
 for(const x of [-291,291])box('Rack side removable enclosing panel '+x,'ivory',rack,[x,589,0],[18,968,572],'rack');
 box('Rack rear passive enclosing panel','pale',rack,[0,589,-309],[552,968,18],'rack');
 box('Rack upper support deck','pale',rack,[0,1083,0],[612,26,639],'rack');
 for(const y of [134,365,532,753,896,1051])box('Rack front transverse panel support '+y,'steelEdge',rack,[0,y,302],[552,18,32],'rack');
 box('Rack lower blank pale front face','ivory',rack,[0,249,311],[552,212,10],'rack');
 box('Rack passive breaker fascia','paleEdge',rack,[0,448,311],[552,150,10],'rack');
 box('Rack passive instrument control face','pale',rack,[0,643,311],[552,204,10],'rack');
 box('Rack blank upper removable facade','ivory',rack,[0,824,311],[552,126,10],'rack');
 for(const x of [-269,269])box('Rack blank slot side mounting return '+x,'steelEdge',rack,[x,824,301],[14,126,22],'rack');
 box('Rack seated pale upper blank module panel','ivory',rack,[0,974,311],[552,138,10],'rack');
 vents('Rack top true ventilated fascia','ivory',rack,[0,1065,311],552,10,10,28,1,18,2.2,'vents');
 box('Rack upper dark recessed vent backing','trim',rack,[0,1065,289],[552,10,8],'vents');
 for(const x of [-266,266])box('Rack vent backing end seat '+x,'steelEdge',rack,[x,1065,300],[18,10,14],'vents');
 box('Rack narrow dark upper slot face','black',rack,[0,1050,318.5],[552,5,1],'rack');
 for(const y of [249,448,643,974])for(const x of [-261,261])screw('Rack panel retaining screw '+x+':'+y,rack,[x,y,316.8],'rack');
 for(const x of [-236,236]){
  for(const y of [594,692])box('Rack upper U-grip attached mounting foot '+x+':'+y,'darkSteel',rack,[x,y,321],[21,17,10],'control');
  tube('Rack upper U-grip black passive handle '+x,'black',rack,[[x,594,325],[x,602,343],[x,643,348],[x,684,343],[x,692,325]],6,'control');
  for(const y of [418,478])box('Rack lower U-grip attached foot '+x+':'+y,'darkSteel',rack,[x,y,321],[21,17,10],'control');
  tube('Rack lower U-grip black passive handle '+x,'black',rack,[[x,418,325],[x,425,339],[x,448,343],[x,471,339],[x,478,325]],5,'control');
 }
 box('Rack passive recessed blue selector mounting plate','blue',rack,[-130,650,319],[63,68,6],'control');
 cyl('Rack passive selector metallic bezel','steelEdge',rack,[-130,650,325],21,6,'control','z');
 cyl('Rack passive selector dark cap','black',rack,[-130,650,333],14,10,'control','z');
 box('Rack yellow switch seat','yellow',rack,[0,650,319],[50,50,6],'control');
 cyl('Rack inactive red switch cap','red',rack,[0,650,326],16,10,'control','z');
 for(const x of [100,145]){cyl('Rack passive black button bezel '+x,'steelEdge',rack,[x,650,319],10,6,'control','z');cyl('Rack unpowered black button cap '+x,'black',rack,[x,650,325],7,6,'control','z')}
 for(let i=0;i<6;i++){
  round('Rack lower passive breaker housing '+i,'ivory',rack,[-157+i*45,448,320],[35,65,8],1,'control');
  box('Rack unpowered dark breaker tab '+i,'blue',rack,[-157+i*45,448,329],[15,23,10],'control')
 }
 for(const y of [428,448,468])cyl('Rack lower passive black round control '+y,'black',rack,[185,y,319],7,6,'control','z');
 // Rack mount monitor is separate dry physical furniture, not a running UI.
 box('Rack monitor mounting foot','black',rack,[0,1102,-144],[172,12,86],'console');
 box('Rack monitor upright stem','darkSteel',rack,[0,1214,-144],[70,212,36],'console');
 const mon=group('Mounted blank monitor',rack,[0,1446,-144]);mon.rotation.x=-.025;
 round('Monitor pale rear enclosure','black',mon,[0,0,0],[520,252,36],5,'console');
 round('Monitor dark front retaining bezel','black',mon,[0,0,20],[510,242,4],3,'console');
 round('Monitor unpowered screen surface','black',mon,[0,1,23],[476,216,2],2,'console');
 box('Monitor seated lower rear mount','darkSteel',rack,[0,1324,-144],[80,8,37],'console');
 box('Black keyboard base seated on rack deck','black',rack,[0,1103,113],[474,14,185],'console');
 const keys=group('Independent black physical keyboard caps',rack,[0,1113,113]);
 for(let j=0;j<5;j++)for(let i=0;i<15;i++){if(j===4&&i>=5&&i<=10)continue;box('Keyboard unpowered individual cap '+j+':'+i,'key',keys,[-210+i*30,0,-62+j*30],[25,6,24],'console')}
 box('Keyboard dark independent space bar','key',keys,[15,0,58],[170,6,24],'console');
 label('Rack passive module legend',['RACK BOX 1'],'#243237',null,rack,[74,730,316.2],196,18);
 label('Rack lower passive module legend',['RACK BOX 2'],'#243237',null,rack,[74,510,316.2],196,18);
 // Dry pose graph: each transition uses the very same mesh vertices and groups.
 let state={...REST};
 function rod(o,a,b){const v=b.clone().sub(a);o.position.copy(a).addScaledVector(v,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());o.scale.set(1,v.length()/.001,1)}
 function displayPose(p){
  validPose(p,false);state={...p};lid.rotation.x=-Math.PI*.44*p.lid;carrier.position.z=mm(605-585*p.transfer);elev.position.y=mm(-5*p.seat);lift.position.y=mm(-5*p.seat);cl.position.y=mm(-28.3*p.clamp);
  for(const o of cutMeshes)o.visible=!p.cut;root.updateMatrixWorld(true);
  for(const {a,b,shell,stem}of struts){const va=new T.Vector3(...a.map(mm)),vb=lid.localToWorld(new T.Vector3(...b.map(mm))),v=vb.clone().sub(va),mid=va.clone().addScaledVector(v,.52),overlap=va.clone().addScaledVector(v,.42);rod(shell,va,mid);rod(stem,overlap,vb)}
  root.updateMatrixWorld(true);return {...state}
 }
 displayPose(REST);
 return {root,parts,labels,cutMeshes,displayPose,get state(){return {...state}},meshCount}
}
export function validPose(p,terminal=true){
 if(!p||Object.keys(p).sort().join(',')!=='clamp,cut,lid,seat,transfer'||Object.values(p).some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1||(terminal&&v!==0&&v!==1))||![0,1].includes(p.cut)||p.lid>0&&p.transfer>0||p.seat>0&&p.transfer!==1||p.clamp>0&&p.seat!==1)throw Error('Invalid documentary dry pose');
 return p;
}
export function transition(p,action){
 validPose(p);
 if(action==='lid')return p.transfer||p.seat||p.clamp?null:{...p,lid:1-p.lid};
 if(action==='transfer')return p.lid||p.seat||p.clamp?null:{...p,transfer:1-p.transfer};
 if(action==='seat')return p.transfer!==1||p.clamp?null:{...p,seat:1-p.seat};
 if(action==='clamp')return p.seat!==1?null:{...p,clamp:1-p.clamp};
 if(action==='cut')return {...p,cut:1-p.cut};
 return null
}
export function pickVisible(ray,root){
 for(const h of ray.intersectObject(root,true)){
  if(h.object.userData.decal)continue;
  let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break;}if(o===root)break;o=o.parent}
  if(ok&&o===root)return h
 }return null
}
export const availableView=(view,asset)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){
 if(!availableView(view,asset)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Positive current source viewport');
 const v=VIEWS[view],aspect=w/h,size=Math.max(v.height,(v.width??v.height)/aspect);
 return {eye:[...v.eye],target:[...v.target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.01,far:20}
}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){
 return !!doc&&alive(doc,root,'ARTICLE','cobra-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','cobra-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','cobra-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','cobra-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','cobra-doc-label')&&label.parentElement===frame;
}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){
 if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==11)return false;
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',transfer:'BUTTON',seat:'BUTTON',clamp:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='cobra-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;
 const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='cobra-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;
}
