// Photo-informed legacy DAGE 4000 inspection geometry, distinct from original GLBs.
// Nominal world metres inherited from the brochure envelope; local construction in
// illustrative millimetres. No measured installed dimensions, load or procedure.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
const catalog=[
[1000,'Painted monocoque housing','Manufacturer May 2008 brochure pp.2–3: broad painted vertical frame, serviceable enclosure and lower support. Individual wall/seam geometry is inferred, closed; no hidden electronics.','whole'],
[1001,'Base and front armrest tray','Brochure pp.2–3: operator work-rest tray and lower frame. Nominal complete width 425, height 670, depth 730 mm; feet, wall thickness and fasteners inferred.','whole'],
[1002,'Central keyboard','Brochure pp.2–3 and Cambridge laboratory image p.4 show a separate pale keyboard between armrests. Sculpted unassigned keys only, no keyboard command or claimed OEM layout.','front'],
[1003,'Padded wrist supports','Brochure pp.2–3: gray padded armrests at either side of keyboard. Inferred pad seams and radius.','front'],
[1004,'Operator joystick left','Brochure pp.2–3 and Cambridge p.4: configurable joystick pod and round knob. All modeled switches inert; no actual command.','front'],
[1005,'Operator joystick right','Brochure pp.2–3 and Cambridge p.4: second control arrangement. Both selected here as a reference configuration, not proof of options on this donor.','front'],
[1006,'Stereo microscope and pivot bracket','Manufacturer photograph and Cambridge p.4: binocular microscope on an adjustable external support. Inferred enclosure/pivot dimensions; no optical train model.','optics'],
[1007,'Paired viewing tubes and rubber eyecups','Manufacturer photo: two oblique binocular oculars. Lens surfaces and stepped rubber sleeves are representational; no magnification or imaging.','optics'],
[1008,'Focus-shaped knobs and objective','Manufacturer photo: adjustment knob and stepped objective barrel directed toward the work area. No focusing command, calibrated working distance or optical performance.','optics'],
[1009,'Fixed head support and slide guides','Manufacturer pp.2–4, DAGE patent EP2386845A1 figures: cartridge carried by vertical positioning assembly. Guide housing and visible rail lengths inferred; not exact mechanism or actual motion.','head'],
[1010,'WP100 family cartridge housing','Manufacturer p.4 wire-pull cartridge and Cambridge p.4 WP100 designation. Inert housing, face identification and quick-change silhouette; actual calibration, release geometry and cartridge internals unknown.','head'],
[1011,'Slender holder and J-shaped hook','Manufacturer p.4 wire-pull tool photograph. Enlarged dry illustrative hook, shank, collars and guard separated visually; lowered preview does not contact coupon. No actual hook size or safe operational approach.','stage'],
[1012,'Spare cartridge side storage','Manufacturer p.4 explicitly identifies on-machine storage for two cartridges; p.2 photograph shows two side-mounted housings. Unidentified empty illustrative storage forms, no claim of fitted cartridge types.','left'],
[1013,'Fixed X/Y carriage and external guides','Manufacturer pp.2–3 circular work area and stage configuration photos. Fixed base, guide rails and translating saddle concept; no actual actuator, axis range, or positioning accuracy.','stage'],
[1014,'Circular work surface and riser','Manufacturer pp.2–3 circular stage disk and pedestal. Nominal illustrative diameter and fixed fastening pattern, not a verified fitted stage option.','stage'],
[1015,'Inert fixture jaws and sample seat','Manufacturer p.3 WP100 workholder photo. Fictional workpiece clamp geometry, dark jaws and lever silhouette. No clamping pressure or process.','coupon'],
[1016,'Three-bond demonstration coupon','Inspired by the preserved original schematic specimen. Enlarged invented pads and arches on one dry display board; no real wire dimensions, material, or bond measurements.','coupon'],
[1017,'External cable and illuminator silhouette','Manufacturer p.2 photograph and Cambridge p.4: visible dark loop, rounded lamp-like body and cabling. Endpoints on external mounts and visible route only; unpowered and representative, no electrical or optical performance.','left'],
[1018,'Rear cover and exterior caps','Existing original model rear features conceptual; brochure only supports enclosed housing. Unassigned caps and closed vents, not verified installed connections or cooling pathways.','rear'],
[1019,'Descriptive instrument identity','Plain geometric DAGE 4000 text identifies the family without copying the OEM mark, serial number or machine control legend.','front'],
[1020,'Unassigned front adjustment cap','May 2008 manufacturer p.2 and later base 4000 brochure p.2 show a prominent dark lobed cap on the white upper front face, separate from the binocular side knobs. Exterior shape inferred; exact function, travel and control command unknown and inert.','front'],
];
export const enhancedParts=Object.freeze(catalog.map(([index,label,note,view])=>Object.freeze({index,id:String(index),label,note,view})));
export const enhancedPreview=Object.freeze({stage:Object.freeze({B1:.015,B2:0,B3:-.015}),hookDropM:-.024,minimumNominalGapM:.006});
const M=.001;
const pal={
cream:[0xe8e6db,.08,.43],paint:[0xd8d7ca,.11,.53],edge:[0xb5b4a9,.18,.47],shadow:[0x35383a,.19,.56],base:[0x3e484d,.25,.52],
polished:[0xb7c1c2,.75,.28],steel:[0x8b979c,.67,.36],metal:[0x626d72,.61,.39],black:[0x161a1d,.25,.42],
rubber:[0x1f2227,.02,.81],pad:[0x4e535c,.04,.82],padEdge:[0x353c45,.05,.64],keyBase:[0xb5b2a7,.06,.61],key:[0xe2dfcf,.07,.59],
keyInk:[0x67635a,.05,.58],blue:[0x24455d,.17,.47],lens:[0x233e4c,.55,.15],lensRing:[0x111b23,.38,.35],
gold:[0xb79543,.65,.31],goldWire:[0xd6b355,.60,.27],pcb:[0x2a6654,.06,.54],chip:[0x273234,.25,.34],red:[0xa9382f,.11,.46],green:[0x376e56,.10,.43],
};
const glyphs={
'A':['01110','10001','10001','11111','10001','10001','10001'],
'B':['11110','10001','10001','11110','10001','10001','11110'],
'D':['11110','10001','10001','10001','10001','10001','11110'],
'E':['11111','10000','10000','11110','10000','10000','11111'],
'G':['01111','10000','10000','10111','10001','10001','01111'],
'I':['11111','00100','00100','00100','00100','00100','11111'],
'L':['10000','10000','10000','10000','10000','10000','11111'],
'P':['11110','10001','10001','11110','10000','10000','10000'],
'S':['01111','10000','10000','01110','00001','00001','11110'],
'R':['11110','10001','10001','11110','10100','10010','10001'],
'U':['10001','10001','10001','10001','10001','10001','01110'],
'W':['10001','10001','10001','10101','10101','11011','10001'],
'0':['01110','10001','10011','10101','11001','10001','01110'],
'1':['00100','01100','00100','00100','00100','00100','01110'],
'2':['01110','10001','00001','00010','00100','01000','11111'],
'3':['11110','00001','00001','01110','00001','00001','11110'],
'4':['00010','00110','01010','10010','11111','00010','00010'],
};
const v=p=>new T.Vector3(...p.map(x=>x*M));
export function createEnhancedModel(){
 const scene=new T.Group();scene.name='DAGE 4000 / manufacturer-photo-informed physical inspection';
 const nodes=new Map(),owners=new Map(),materials=new Map();
 for(const p of enhancedParts){const g=new T.Group();g.name=p.label;g.userData={partId:p.id,evidence:p.note};scene.add(g);nodes.set(p.index,g)}
 const G=id=>nodes.get(id);
 const mat=k=>{if(!materials.has(k)){const m=new T.MeshStandardMaterial({color:pal[k][0],metalness:pal[k][1],roughness:pal[k][2]});m.name=k;materials.set(k,m)}return materials.get(k)};
 function mesh(id,name,g,p,k,rot=null,parent=null){const m=new T.Mesh(g,mat(k));m.name=id+' / '+name;m.position.copy(v(p));if(rot)m.rotation.set(...rot);(parent||G(id)).add(m);m.userData={partId:String(id),materialClass:k};owners.set(m,String(id));return m}
 function B(id,n,p,d,k='steel',r=1,rot=null,parent=null){r=Math.min(r,...d.map(x=>x*.22));return mesh(id,n,r>0?new RoundedBoxGeometry(...d.map(x=>x*M),1,r*M):new T.BoxGeometry(...d.map(x=>x*M)),p,k,rot,parent)}
 function C(id,n,p,r,h,k='steel',ax='y',bottom=r,seg=36,parent=null){return mesh(id,n,new T.CylinderGeometry(r*M,bottom*M,h*M,seg,1,false),p,k,ax==='x'?[0,0,-Math.PI/2]:ax==='z'?[Math.PI/2,0,0]:null,parent)}
 function tor(id,n,p,r,t,k='black',ax='y',parent=null){return mesh(id,n,new T.TorusGeometry(r*M,t*M,8,48),p,k,ax==='y'?[Math.PI/2,0,0]:ax==='x'?[0,Math.PI/2,0]:null,parent)}
 function bar(id,n,a,b,r,k='steel',r2=r,parent=null,seg=24){const A=v(a),B=v(b),d=B.clone().sub(A),m=mesh(id,n,new T.CylinderGeometry(r2*M,r*M,d.length(),seg),A.clone().add(B).multiplyScalar(500).toArray(),k,null,parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
 function tube(id,n,points,r,k='black',parent=null,segments=48){return mesh(id,n,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v)),segments,r*M,10,false),[0,0,0],k,null,parent)}
 function bolt(id,n,p,r=2.5,ax='y',parent=null,sign=1){C(id,n+' cap',p,r,r*.42,'polished',ax,r,16,parent);const j=ax==='x'?0:ax==='y'?1:2,off=p.slice();off[j]+=sign*r*.245;C(id,n+' socket',off,r*.43,r*.065,'shadow',ax,r*.43,6,parent)}
 function text(id,n,s,p,h,k='blue',ax='z',parent=null){
  // Authored plain 5x7 geometry glyphs, no raster, no font dependence, no OEM logo.
  const d=h/7,w=(s.length*6-1)*d,positions=[],ix=[];
  function pixel(x,y){const a=ax==='z'?[p[0]+x,p[1]+y,p[2]]:[p[0]+x,p[1],p[2]-y],q=ax==='z'?[d*.86,d*.86,0]:[d*.86,0,-d*.86];const i=positions.length/3;
   for(const [a1,b1]of [[0,0],[1,0],[1,1],[0,1]])positions.push((a[0]+a1*q[0])*M,(a[1]+b1*q[1])*M,(a[2]+b1*q[2])*M);ix.push(i,i+1,i+2,i,i+2,i+3)}
  for(const [i,ch]of [...s].entries()){if(ch===' ')continue;const g=glyphs[ch];if(!g)throw Error('Unknown descriptive letter '+ch);for(let y=0;y<7;y++)for(let x=0;x<5;x++)if(g[y][x]==='1')pixel(-w/2+d*(6*i+x),d*(6-y)-h/2)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(ix);g.computeVertexNormals();return mesh(id,n,g,[0,0,0],k,null,parent)
 }
 // Broad closed powder coated shell, lower sloped support visual, rear cover.
 B(1001,'Nominal full-width lower plinth',[0,7,0],[425,12,730],'base',4);
 B(1001,'Lower cast base support',[0,43,-118],[328,60,485],'cream',8);
 B(1001,'Front projecting tray',[0,20,303],[423,18,122],'steel',5);
 for(const x of [-167,167])for(const z of [-301,322])C(1001,'Isolated lower pad '+x+' '+z,[x,1.5,z],11,3,'rubber','y',11,24);
 B(1000,'Vertical cast monocoque rear column',[-6,255,-240],[287,392,166],'paint',11);
 B(1000,'Lower external cast shoulder',[0,111,-202],[300,79,239],'cream',10);
 B(1000,'Main upper housing',[0,554,-179],[303,226,282],'cream',9);
 B(1000,'Upper front inset seam',[0,554,-36.5],[282,207,7],'shadow',4);
 B(1000,'Painted frontal skin',[0,554,-31],[277,200,7],'cream',4);
 B(1000,'Upper crown cover',[0,666,-179],[299,8,277],'paint',3);
 for(const x of [-124,124])for(const y of [471,638])bolt(1000,'Front panel fastening '+x+' '+y,[x,y,-26],2.7,'z');
 B(1018,'Rear removable panel seam',[0,555,-321],[277,203,6],'shadow',3);
 B(1018,'Rear closed cover',[0,555,-325],[273,199,5],'paint',3);
 for(let i=0;i<11;i++)B(1018,'Closed vent slit '+i,[54,509+i*8,-328],[106,3,1.2],'shadow',.4);
 for(const x of [-118,118])for(const y of [467,642])bolt(1018,'Cover fastening '+x+' '+y,[x,y,-328.3],2.5,'z',null,-1);
 B(1018,'Unassigned lower rear plate',[-63,376,-324],[100,77,6],'shadow',2);
 for(let i=0;i<3;i++){B(1018,'Unassigned rear cap '+i,[-63,351+i*24,-328],[66,15,6],'metal',2);B(1018,'Closed cap inset '+i,[-63,351+i*24,-332],[44,8,2],'black',1)}
 text(1019,'Plain family identification','DAGE 4000',[-28,637,-26.5],13,'blue');
 text(1019,'Plain series legend','SERIES',[82,615,-26.5],8,'blue');
 // A distinct photo-visible upper face cap, seated in the closed front
 // shell. No assignment to a particular mechanical or electrical function.
 C(1020,'Upper front cap mounting collar',[-78,592,-25],11,6,'metal','z',11,36);
 C(1020,'Upper front cap short shaft',[-78,592,-17],7,13,'black','z',7,24);
 const capShape=new T.Shape();for(let i=0;i<=80;i++){const a=i*Math.PI/40,rad=(15.7+2.2*Math.cos(5*a))*M,x=rad*Math.cos(a),y=rad*Math.sin(a);if(i===0)capShape.moveTo(x,y);else capShape.lineTo(x,y)}capShape.closePath();
 mesh(1020,'Prominent lobed inert front cap',new T.ExtrudeGeometry(capShape,{depth:12*M,bevelEnabled:true,bevelSize:1.1*M,bevelThickness:1*M,bevelSegments:2,curveSegments:1}),[-78,592,-13],'rubber');

 // Configurable front keyboard, sculpted unpowered keys, gray wrist rests.
 for(const x of [-139,139]){
  B(1003,'Wrist rest backing '+x,[x,35,305],[133,15,104],'padEdge',5);
  B(1003,'Padded wrist rest crown '+x,[x,46,305],[129,14,100],'pad',6);
  B(1003,'Front upholstery seam '+x,[x,39,354],[119,1,1.1],'shadow',.3);
 }
 B(1002,'Fixed keyboard support bridge',[0,34,296],[122,12,86],'keyBase',3);
 const keyboard=new T.Group();keyboard.name='Inclined keyboard face';G(1002).add(keyboard);keyboard.position.copy(v([0,43,296]));keyboard.rotation.x=.18;
 B(1002,'Keyboard lower case',[0,0,0],[130,12,104],'keyBase',4,null,keyboard);
 B(1002,'Keyboard inset well',[0,7,0],[121,1.8,94],'shadow',2,null,keyboard);
 for(let row=0;row<5;row++)for(let col=0;col<11;col++){
  const x=-53+col*10.6,z=-38+row*13.9;
  B(1002,'Sculpted key '+row+' '+col,[x,9,z],[9.2,3.8,11.6],'key',.8,null,keyboard);
  B(1002,'Neutral key-face mark '+row+' '+col,[x,11.05,z-1],[3.4,.25,.8],'keyInk',0,null,keyboard);
 }
 B(1002,'Inert space bar',[0,9,33],[64,3.7,12],'key',1,null,keyboard);
 for(const x of [-48,48])B(1002,'Unassigned modifier '+x,[x,9,33],[21,3.7,12],'key',1,null,keyboard);
 // Separate operator pods, stout flexible gaiters and round handles.
 for(const [id,x]of [[1004,-174],[1005,174]]){
  B(id,'Pod supported lower plinth',[x,19,126],[75,18,111],'base',4);
  B(id,'Pod painted shell',[x,58,126],[75,65,111],'cream',5);
  B(id,'Pod recessed top plate',[x,90,126],[67,4,102],'base',2);
  for(const z of [82,170])bolt(id,'Pod terminal cap '+z,[x-25,93,z],2,'y');
  C(id,'Joystick base flange',[x,95,105],19,5,'metal');
  for(let j=0;j<5;j++)tor(id,'Flexible gaiter rib '+j,[x,98+j*2.4,105],17-j*2.1,2.1,'rubber');
  C(id,'Joystick central stalk',[x,113,105],4.8,19,'steel');
  mesh(id,'Round joystick hand knob',new T.SphereGeometry(12.7*M,28,16),[x,129,105],'black');
  for(let j=0;j<6;j++){const a=x+(j%3-1)*15,b=142+Math.floor(j/3)*13;B(id,'Unassigned key surround '+j,[a,93,b],[12,2.5,10],'shadow',1);B(id,'Unassigned raised key '+j,[a,95,b],[9.5,3.0,7.5],id===1005&&j===5?'green':'key',1)}
 }
 // Photo-visible two side storage forms, fixed brackets bridging shell.
 for(let i=0;i<2;i++){
  const y=504+i*100;
  B(1012,'Side storage mounting bar '+i,[-154,y,-142],[13,79,80],'metal',2);
  B(1012,'Spare carrier housing '+i,[-177,y,-142],[38,66,75],'cream',5);
  B(1012,'Side carrier recessed face '+i,[-197,y,-142],[3,58,61],'paint',2);
  C(1012,'Side carrier unassigned storage pin '+i,[-176,y-37,-137],2.5,8,'steel');
  for(const z of [-168,-116])bolt(1012,'Storage seat bolt '+i+' '+z,[-198,y+23,z],2.2,'x',null,-1);
 }
 // External microscope pivot connected to the front frame by a stout bracket.
 B(1006,'Scope attachment plate',[34,501,-22],[84,95,12],'metal',4);
 for(const x of [8,60])for(const y of [467,535])bolt(1006,'Scope plate fastener '+x+' '+y,[x,y,-14],3,'z');
 B(1006,'Scope cantilever bridge',[47,494,24],[66,49,88],'steel',6);
 C(1006,'Scope pivot axis',[47,492,62],21,51,'metal','x');
 C(1006,'Scope pivot outer boss',[74,492,62],16,9,'rubber','x');
 B(1006,'Optical prism rear support',[75,470,91],[85,80,68],'paint',10);
 B(1006,'Sloping binocular prism housing',[76,467,132],[117,80,96],'cream',14,[.22,0,0]);
 B(1006,'Lower optics body collar',[70,423,119],[76,26,75],'paint',8,[.22,0,0]);
 // Oculars are axially stepped, both physically seated into their housing.
 for(const x of [47,105]){
  bar(1007,'Oblique ocular lower sleeve '+x,[x,482,151],[x,524,202],14,'metal',13);
  bar(1007,'Ocular threaded ring '+x,[x,521,199],[x,535,216],15,'black',16);
  bar(1007,'Rubber eyecup barrel '+x,[x,534,215],[x,549,232],17,'rubber',17);
  bar(1007,'Dark receiving lens surface '+x,[x,548,231],[x,551,235],12,'lens',12);
 }
 for(const z of [106,150]){
  C(1008,'Focus-shaft anchor '+z,[12,480,z],5.5,15,'steel','x');
  C(1008,'Focus knob '+z,[0,480,z],13,16,'rubber','x',13,32);
  for(let i=0;i<18;i++){const a=i*Math.PI/9;bar(1008,'Focus grip rib '+z+' '+i,[-8,480+12.8*Math.cos(a),z+12.8*Math.sin(a)],[8,480+12.8*Math.cos(a),z+12.8*Math.sin(a)],.8,'black',.8,null,8)}
 }
 // Objective tilts toward the dry teaching work area. Purely a silhouette.
 bar(1008,'Objective mounting cylinder',[72,428,125],[64,399,119],31,'paint',27);
 bar(1008,'Stepped objective barrel',[64,400,119],[56,368,109],25,'metal',21);
 bar(1008,'Objective outer retaining collar',[56,370,110],[54,361,107],23,'black',23);
 bar(1008,'Objective front lens',[54,362,108],[53,358,106],18,'lens',18);
 // Visible closed vertical support. Stationary plates/rails overlap their
 // mount and moving saddle in the guide region, not the tool/coupon gap.
 B(1009,'Head mount rear backing',[-36,378,-18],[122,167,22],'paint',5);
 B(1009,'Vertical head bridge',[-22,365,1],[101,151,35],'metal',4);
 for(const x of [-64,24]){
  C(1009,'External vertical guide '+x,[x,326,18],5,115,'polished');
  B(1009,'Guide upper seating bracket '+x,[x,384,14],[17,13,24],'steel',2);
  B(1009,'Guide lower seating bracket '+x,[x,269,14],[17,13,24],'steel',2);
 }
 const hook=new T.Group();hook.name='Dry vertically translating cartridge assembly';scene.add(hook);
 for(const id of [1010,1011]){scene.remove(G(id));hook.add(G(id))}
 B(1010,'Moving quick-change head saddle',[-20,333,26],[109,46,30],'metal',4);
 for(const x of [-64,24])C(1010,'Outer slide sleeve '+x,[x,333,18],9,37,'steel');
 B(1010,'WP100 cartridge back bracket',[-19,313,38],[130,71,30],'paint',4);
 B(1010,'Cartridge painted closed housing',[-12,309,78],[138,68,82],'cream',5);
 B(1010,'Cartridge front recessed seam',[-12,309,120],[127,58,3],'edge',2);
 B(1010,'Cartridge face plate',[-12,309,122.2],[124,55,3.2],'cream',2);
 text(1010,'Plain WP100 identification','WP100',[-25,317,124.2],12,'blue');
 text(1010,'Plain pull identification','PULL',[-26,302,124.2],7,'blue');
 C(1010,'Unassigned release ring',[38,310,125],7,4,'metal','z');C(1010,'Unassigned inert release cap',[38,310,128],5,3,'black','z');
 for(const x of [-68,44])bolt(1010,'Cartridge face fastening '+x,[x,286,124.2],2,'z');
 C(1011,'Outer load tool output collar',[0,269,53],13,12,'metal');C(1011,'Outer chuck ring',[0,259,53],9,8,'polished');
 C(1011,'Slender holder shank',[0,240,53],3.8,32,'steel');
 C(1011,'Lower tool collet',[0,221,53],5.2,9,'metal','y',3.5,24);
 tube(1011,'Enlarged dry J-shaped pull hook',[[0,218,53],[0,212,53],[0,209,53],[0,208,56],[0,210,59],[0,213,59]],.85,'polished',null,32);
 // Separate inert raised outer guard silhouette, offset from tool, mounted to cartridge. The protective cover for an removed cartridge is not a simulated interlock.
 B(1011,'Protective guard attachment plate',[37,275,64],[13,8,20],'steel',2);
 bar(1011,'Protective guard slender side',[39,272,64],[39,244,64],1.6,'polished');
 tube(1011,'Protective guard turned lower end',[[39,244,64],[39,237,64],[39,236,73],[39,239,78]],1.35,'steel',null,20);
 // Fixed XY base bears on lower chassis. The moving saddle remains carried
 // by two fixed transverse guides at every authored dry visual pose.
 B(1013,'Fixed stage bed',[0,79,28],[229,18,209],'paint',5);
 for(const z of [-31,76]){
  for(const x of [-99,99])B(1013,'Fixed transverse guide seat '+x+' '+z,[x,91,z],[19,14,21],'metal',2);
  C(1013,'Transverse guide '+z,[0,94,z],5.2,184,'polished','x');
 }
 const stage=new T.Group();stage.name='Dry same-object horizontally translating workholder';scene.add(stage);
 for(const id of [1014,1015,1016]){scene.remove(G(id));stage.add(G(id))}
 B(1014,'Moving XY saddle',[0,103,26],[184,18,155],'steel',4);
 for(const z of [-31,76])B(1014,'Moving bearing saddle '+z,[0,94,z],[91,14,16],'metal',2);
 B(1014,'Stage upper neck',[0,118,24],[104,18,101],'metal',4);
 C(1014,'Circular pedestal riser',[0,126,24],33,26,'polished');
 C(1014,'Circular work surface disc',[0,144,24],95,15,'steel','y',95,64);
 C(1014,'Satin circular work surface face',[0,152,24],92,1.5,'polished','y',92,64);
 tor(1014,'Shallow visible concentric rim',[0,153,24],87,.75,'metal');
 for(let i=0;i<8;i++){const a=i*Math.PI/4;bolt(1014,'Platen fastening '+i,[79*Math.cos(a),153,24+79*Math.sin(a)],2.25,'y')}
 B(1015,'Fixture base plate',[0,155,53],[121,5,66],'shadow',2);
 B(1015,'Inert sample seat',[0,160,53],[74,6,45],'metal',2);
 for(const x of [-48,48]){
  B(1015,'Inert side clamp foot '+x,[x,162,53],[24,13,44],'black',3);
  B(1015,'Satin side jaw '+x,[x,171,53],[17,6,37],'steel',1.2);
  bolt(1015,'Jaw outer cap '+x,[x,175,53],2.5,'y');
 }
 C(1015,'Side lever pivot',[49,166,71],5,9,'steel','x');
 bar(1015,'Inert clamp lever',[54,167,71],[71,177,74],1.8,'steel');
 bar(1015,'Inert red lever grip',[67,175,73],[75,179,75],3.2,'red');
 const coupon=G(1016);
 B(1016,'Dry three-bond teaching board',[0,164.7,53],[55,3.4,35],'pcb',.6);
 B(1016,'Teaching chip',[0,167.0,53],[38,1.2,20],'chip',.4);
 for(const [i,x]of [-15,0,15].entries()){
  for(const z of [45,61])B(1016,'Bond '+(i+1)+' enlarged gold pad '+z,[x,168.0,z],[5.4,.9,5.2],'gold',.4);
  tube(1016,'Bond '+(i+1)+' continuous illustrative wire arch',[[x,168.6,45],[x,171,47],[x,174,50],[x,174,56],[x,171,59],[x,168.6,61]],.36,'goldWire',null,32);
  text(1016,'Board row '+(i+1),'B'+(i+1),[x,166.5,66],2.7,'key','y');
 }
 // Cable from an exterior housing/column to a visibly fixed exposed support;
 // no open ends in free space across the dry stage and cartridge paths.
 B(1017,'Outer routing clamp column',[-146,339,-160],[10,16,19],'metal',2);
 B(1017,'Externally seated illuminator pivot',[-151,337,-158],[14,19,20],'metal',2);
 tube(1017,'Photo-informed external flexible illuminator support',[[-151,340,-158],[-185,306,-110],[-188,260,-29],[-179,230,45],[-152,224,88],[-121,236,100]],4.4,'rubber',null,64);
 bar(1017,'Rounded opaque illuminator rear collar',[-121,236,100],[-112,233,96],14,'black',16);
 bar(1017,'Unpowered illuminator housing',[-113,233,97],[-93,227,87],18,'rubber',15);
 bar(1017,'Unpowered front lens silhouette',[-94,227,88],[-90,226,86],12,'lens',12);
 B(1017,'Lower stage exterior routing seat',[-119,82,0],[12,13,19],'metal',2);
 B(1017,'Lower column exterior routing seat',[-125,142,-133],[12,13,19],'metal',2);
 tube(1017,'External lower cable bend',[[-125,142,-133],[-150,125,-101],[-149,92,-55],[-135,80,-19],[-119,82,0]],2.7,'rubber',null,38);
 scene.updateMatrixWorld(true);
 const setPose=(stageChoice,lowered,seated)=>{
  if(typeof stageChoice!=='string'||!Object.hasOwn(enhancedPreview.stage,stageChoice)||typeof lowered!=='boolean'||typeof seated!=='boolean'||lowered&&!seated)return false;
  stage.position.x=enhancedPreview.stage[stageChoice];hook.position.y=lowered?enhancedPreview.hookDropM:0;coupon.visible=seated;scene.updateMatrixWorld(true);return true
 };
 return {scene,nodes,owners,stage,hook,coupon,setPose}
}

// Genuine visible foreground anchor, never a hidden bounding-center label.
export function enhancedAnchor(record,partId,camera){
 if(!record?.nodes?.has(Number(partId))||!(record.owners instanceof Map)||!camera?.isPerspectiveCamera)return null;
 const show=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
 record.scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const visible=[...record.owners.keys()].filter(show),own=visible.filter(o=>record.owners.get(o)===partId),ray=new T.Raycaster();
 const candidates=[];
 for(const o of own){const box=new T.Box3().setFromObject(o);if(box.isEmpty())continue;const c=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),vol=size.x*size.y*size.z;
  candidates.push({o,box,c,vol});
 }
 candidates.sort((a,b)=>b.vol-a.vol);
 for(const {box,c} of candidates){
  const q=[c];for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])q.push(new T.Vector3(x,y,z).lerp(c,.24));
  for(const p of q){const n=p.clone().project(camera);if(![n.x,n.y,n.z].every(Number.isFinite)||Math.abs(n.x)>.93||Math.abs(n.y)>.90||Math.abs(n.z)>1)continue;
   ray.setFromCamera(n,camera);const hit=ray.intersectObjects(visible,false)[0];if(hit&&record.owners.get(hit.object)===partId)return hit.point.clone();
  }
 }
 return null
}
