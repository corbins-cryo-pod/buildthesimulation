// LPKF ProtoMat S104 photo-informed documentary reconstruction, distinct from
// both immutable authored GLBs. Coordinates are metres, +Y up, +Z front.
// Only the nominal overall closed envelope is manufacturer-specified.
// Every individual part dimension, color approximation and dry pose is inferred.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const rows=[
[1100,'Rounded white lower enclosure','front','OEM S104 brochure p.12: rounded off-white lower case and black front opening. Shell thickness and exact radii inferred.'],
[1101,'Lower front grille','front','OEM p.7 frontal photo: black trapezoid perforated-looking front opening. Reconstructed exterior grille only; hole size/pattern and internal contents unknown.'],
[1102,'Dark perimeter and blue hood grip','front','OEM p.7/12: dark perimeter/front rail and long curved blue grip. Visual grip opens only the virtual documentary hood.'],
[1103,'Clear curved protective hood','hood','OEM p.7/12: clear curved transparent protective housing. Surface shape and transparent optical approximation are inferred; not a safety or acoustic test.'],
[1104,'Rear hinge and external housing','rear','Original source and manufacturer exterior references support rear enclosure and hood bearing region. Representative mounting hardware; no interlock claim.'],
[1105,'Granite bed and visible supports','bed','OEM S104 identifies granite base. Visible dark support stack and fastener detail inferred; no internal metrology or flatness claim.'],
[1106,'Integrated ceramic vacuum table','bed','OEM S104 integrated vacuum table; manufacturer and original source reference show pale rectangular work surface. Surface pattern inferred; no flow or vacuum function.'],
[1107,'Table carriage and fixed guide structure','bed','Original source historical geometry and OEM work-area silhouette. Visible rails and seated carriage only; no real position control.'],
[1108,'Rear gantry and fixed rail','gantry','OEM p.7: raised rear gantry and supported horizontal head assembly. Rail and supports are representative external geometry.'],
[1109,'Articulated black bellows','gantry','OEM p.7 frontal photo: left/right accordion bellows beside head. Continuous geometric folds follow the local dry head preview.'],
[1110,'White S104 head housing','head','OEM p.7/12: white upper head and brushed lower face. Plain model identity, visible cap/plate proportions inferred; three passive face shapes also follow the manual p.31 family reference, not proof of an installed optional dispenser.'],
[1111,'Stationary spindle and empty collar','head','OEM description identifies a spindle and depth sensor. Exterior housings only; no tool, rotation, cutting or real actuation.'],
[1112,'Optical registration camera housing','head','OEM identifies optical register-mark camera. Representative black/silver barrel, lens face and bracket; no image/calibration simulation.'],
[1113,'Twenty-position inert holder rack','rack','OEM confirms 20 tool positions; p.7/photo and historical model support rear/side holder rows. Empty ring sockets and blunt display pins, no cutting geometry.'],
[1114,'Visible cable carrier and loop','gantry','OEM p.7 frontal photo shows segmented dark cable carrier above left bellow. Continuous linked carrier and anchored endpoints; cable internals unknown.'],
[1115,'Illustrative copper display panel','bed','Fictional large photo-informed copper display specimen, no real circuit/netlist or manufacturing data. Distinct from actual reference artwork coupon.'],
[1116,'Exact source artwork specimen','coupon','Immutable legacy example 60 × 45 mm two-net rectangular educational artwork at its literal scale. Static copper rectangles, no cut/drive command or fabricated board.'],
[1117,'Original model identity legends','front','Plain geometric nominative LPKF, PROTOMAT and S104 labels; not copied manufacturer graphic or machine interface.'],
[1118,'Rear external connector surround','rear','Manufacturer S64/S104 manual p.30 Figs.6–8 shows the asymmetric rear exterior: left dark elbow, central grille, stacked round faces, narrow rectangular face, dark rocker-shaped block and upper collar. All are blind static exterior shapes, not settings, wiring or connections.'],
[1119,'External support feet','feet','Original direct/historical supports retained by reference; representative visible elastomer foot hardware and seated chassis.'],
];
export const enhancedParts=Object.freeze(rows.map(([n,label,view,note])=>Object.freeze({id:String(n),index:n,label,view,note})));
export const nominal=Object.freeze({width:.680,height:.560,depth:.800});
export const dryPose=Object.freeze({hoodAngle:-.91,headOffset:.035,couponTop:.2743,platenTop:.272,tipClearance:.025});
const palette={
 white:[0xe8e7df,.06,.38],whiteSide:[0xdcded6,.05,.44],rearGray:[0x585b60,.10,.47],teal:[0x278b88,.18,.40],trim:[0x282f34,.20,.43],dark:[0x1b2023,.12,.62],
 grille:[0x202628,.38,.43],black:[0x111416,.16,.67],steel:[0x879196,.72,.33],polished:[0xc1c6c5,.78,.29],
 aluminum:[0xb3bab9,.58,.37],granite:[0x333638,.08,.78],graniteEdge:[0x474a4b,.08,.64],rubber:[0x1d1e20,.03,.76],
 blue:[0x0075bd,.22,.33],ceramic:[0xd4d1b7,.04,.66],ceramicLight:[0xe3dfc9,.02,.62],
 bronze:[0xb78642,.65,.40],copper:[0xc87d37,.55,.39],copperLight:[0xdeaa58,.53,.36],board:[0x6b6956,.04,.69],
 lens:[0x253c48,.54,.19],lensDark:[0x142a36,.30,.20],wire:[0x24282b,.06,.65],cable:[0x25292d,.12,.55]
};
export function createEnhancedModel(artwork){
 const scene=new T.Group();scene.name='LPKF ProtoMat S104 / OEM photo-informed documentary model';
 const nodes=new Map(),owners=new Map(),materials=new Map();
 for(const p of enhancedParts){const g=new T.Group();g.name=p.label;g.userData={partId:p.id,evidence:p.note};scene.add(g);nodes.set(p.index,g)}
 const group=id=>nodes.get(id);
 function mat(k){
  if(!materials.has(k)){
   const m=k==='clear'||k==='clearRim'?new T.MeshPhysicalMaterial({color:k==='clear'?0xc1d8df:0xb0bec5,transparent:true,opacity:k==='clear'?.13:.28,roughness:k==='clear'?.13:.22,metalness:0,side:T.DoubleSide,depthWrite:false}):new T.MeshStandardMaterial({color:palette[k][0],metalness:palette[k][1],roughness:palette[k][2]});
   m.name=k;materials.set(k,m);
  }return materials.get(k)
 }
 function mesh(id,name,geometry,p,k,rot=null,parent=null){
  const m=new T.Mesh(geometry,mat(k));m.name=id+' / '+name;m.position.set(...p);if(rot)m.rotation.set(...rot);
  (parent||group(id)).add(m);m.userData={partId:String(id),materialClass:k,glazing:k==='clear'||k==='clearRim'};owners.set(m,String(id));return m
 }
 function B(id,n,p,d,k='aluminum',r=.002,rot=null,parent=null){r=Math.min(r,...d.map(v=>v*.22));return mesh(id,n,r>0?new RoundedBoxGeometry(...d,2,r):new T.BoxGeometry(...d),p,k,rot,parent)}
 function C(id,n,p,r,len,k='steel',ax='y',r2=r,segments=28,parent=null){
  const q=ax==='x'?[0,0,-Math.PI/2]:ax==='z'?[Math.PI/2,0,0]:null;
  return mesh(id,n,new T.CylinderGeometry(r,r2,len,segments,1,false),p,k,q,parent)
 }
 function ring(id,n,p,r,t,k='steel',ax='y',parent=null){return mesh(id,n,new T.TorusGeometry(r,t,8,32),p,k,ax==='y'?[Math.PI/2,0,0]:ax==='x'?[0,Math.PI/2,0]:null,parent)}
 function line(id,n,a,b,r,k='steel',parent=null){const A=new T.Vector3(...a),D=new T.Vector3(...b).sub(A),m=mesh(id,n,new T.CylinderGeometry(r,r,D.length(),10),A.addScaledVector(D,.5).toArray(),k,null,parent);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return m}
 function tube(id,n,pts,r,k='wire',segments=48,parent=null){const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return mesh(id,n,new T.TubeGeometry(curve,segments,r,10,false),[0,0,0],k,null,parent)}
 function fast(id,n,p,r=.0035,ax='y',parent=null){const base=C(id,n+' flush cap',p,r,.0028,'steel',ax,r,16,parent);const d=ax==='y'?[0,.0015,0]:ax==='x'?[.0015,0,0]:[0,0,.0015];C(id,n+' socket',p.map((v,i)=>v+d[i]),r*.37,.0007,'black',ax,r*.37,6,parent);return base}
 function shapeMesh(id,n,shape,z,depth,k,parent=null,bevel=0){
  const geometry=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:12}):new T.ShapeGeometry(shape,18);
  return mesh(id,n,geometry,[0,0,z],k,null,parent)
 }
 function panelShape(pts){const s=new T.Shape();s.moveTo(...pts[0]);for(const p of pts.slice(1))s.lineTo(...p);s.closePath();return s}
 // Lower enclosure: case behind a real separate front fascia and black
 // recessed slot, not a dark sticker floating over a flat white box.
 B(1100,'Rounded main molded lower shell',[0,.096,0],[.680,.156,.728],'white',.034);
 B(1100,'Inner lower support plinth',[0,.033,-.012],[.619,.024,.727],'dark',.010);
 const fascia=new T.Shape();fascia.moveTo(-.327,.170);fascia.quadraticCurveTo(-.333,.170,-.333,.157);fascia.lineTo(-.333,.050);fascia.quadraticCurveTo(-.333,.021,-.304,.021);fascia.lineTo(-.244,.021);fascia.lineTo(-.207,.065);fascia.quadraticCurveTo(-.198,.073,-.185,.073);fascia.lineTo(.185,.073);fascia.quadraticCurveTo(.198,.073,.207,.065);fascia.lineTo(.244,.021);fascia.lineTo(.304,.021);fascia.quadraticCurveTo(.333,.021,.333,.050);fascia.lineTo(.333,.157);fascia.quadraticCurveTo(.333,.170,.327,.170);fascia.closePath();
 shapeMesh(1100,'Molded front fascia with integral raised trapezoid opening',fascia,.367,.019,'white',null,.004);
 const rim=panelShape([[-.244,.022],[-.207,.065],[-.191,.070],[.191,.070],[.207,.065],[.244,.022]]);
 shapeMesh(1101,'Recessed opaque front grille surround',rim,.384,.004,'black');
 const grid=panelShape([[-.231,.026],[-.199,.061],[-.184,.065],[.184,.065],[.199,.061],[.231,.026]]);
 // One perforated exterior sheet with a dark backing; exact hole pattern
 // is an authored visual approximation, not an actual air path.
 for(let j=0;j<5;j++)for(let i=0;i<53;i++){
  const y=.032+j*.0066,x=-.215+i*.0081+(j%2?.00405:0),limit=.231-(y-.026)*.92;
  if(Math.abs(x)+.0042>limit||y+.003>.063)continue;
  const h=new T.Path();h.absarc(x,y,.00225,0,Math.PI*2,true);grid.holes.push(h);
 }
 shapeMesh(1101,'Representative perforated dark front grille',grid,.3878,.0014,'grille');
 // Actual seated lower support geometry. Foot tops meet the chassis.
 for(const x of [-.254,.254])for(const z of [-.287,.287]){
  C(1119,'Foot metal seat '+x+' '+z,[x,.026,z],.028,.014,'steel');
  C(1119,'Elastomer support foot '+x+' '+z,[x,.0095,z],.034,.019,'rubber', 'y',.031,28);
 }
 B(1102,'Fixed dark lower perimeter gasket',[0,.181,0],[.678,.020,.790],'trim',.025);
 B(1105,'Dark granite support block',[0,.211,-.015],[.586,.043,.660],'granite',.014);
 B(1105,'Granite front edge face',[0,.212,.316],[.551,.022,.004],'graniteEdge',.001);
 for(const x of [-.25,.25])for(const z of [-.29,.27])fast(1105,'Bed edge cap '+x+' '+z,[x,.23375,z],.005,'y');
 // Rear exterior follows the asymmetrical manufacturer manual p.30
 // Figs.6–8. +X appears left when looking from the rear. All connector
 // features are blind inert exterior silhouettes, no wiring or pinouts.
 B(1104,'Rounded rear housing',[0,.309,-.255],[.510,.224,.141],'rearGray',.023);
 for(const x of [-.310,.310])B(1100,'Molded rear lower side return '+x,[x,.096,-.379],[.054,.144,.036],'whiteSide',.007);
 B(1104,'Dark rear exterior lower transition panel',[0,.143,-.368],[.600,.067,.012],'rearGray',.005);
 B(1118,'Rear exterior light service plate',[0,.070,-.368],[.600,.084,.012],'whiteSide',.004);
 const rx=.175;
 B(1118,'Blind rear elbow mounting flange',[rx,.117,-.373],[.056,.035,.010],'trim',.004);
 tube(1118,'Dark bent exterior elbow silhouette',[[rx,.124,-.369],[rx,.123,-.377],[rx,.111,-.383],[rx,.092,-.383]],.018,'black',28);
 C(1118,'Blind lower elbow end collar',[rx,.085,-.383],.019,.016,'black','y',.019,32);
 B(1118,'Central rear grille dark backing',[0,.074,-.3745],[.108,.060,.003],'black',.002);
 const rearGrid=panelShape([[-.052,.046],[.052,.046],[.052,.102],[-.052,.102]]);
 for(let j=0;j<10;j++)for(let i=0;i<19;i++){
  const y=.050+j*.0054,x=-.048+i*.0053+(j%2?.00265:0);if(x+.0019>=.052||y+.0019>=.102)continue;
  const h=new T.Path();h.absarc(x,y,.00155,0,Math.PI*2,true);rearGrid.holes.push(h)
 }
 shapeMesh(1118,'Rear central perforated grille',rearGrid,-.377,.002,'grille');
 for(const [i,y]of [.058,.092].entries()){
  C(1118,'Stacked round rear surround '+i,[-.118,y,-.378],.010,.010,'steel','z',.010,24);
  ring(1118,'Stacked rear round rim '+i,[-.118,y,-.384],.0068,.0018,'polished','z');
  C(1118,'Stacked blind round rear face '+i,[-.118,y,-.384],.0057,.004,'black','z',.0057,20)
 }
 B(1118,'Narrow vertical rear rectangular surround',[-.165,.074,-.378],[.018,.043,.008],'steel',.002);
 B(1118,'Blind narrow rectangular rear inset',[-.165,.074,-.383],[.008,.028,.004],'dark',.001);
 const rocker=panelShape([[-.300,.042],[-.291,.034],[-.266,.034],[-.257,.044],[-.253,.096],[-.263,.108],[-.293,.108],[-.302,.095]]);
 shapeMesh(1118,'Rear dark rocker-shaped surround',rocker,-.381,.008,'black',null,.001);
 B(1118,'Static green rear face inset',[-.278,.087,-.3825],[.020,.018,.006],'teal',.001);
 C(1118,'Small raised upper rear collar',[-.224,.131,-.375],.013,.012,'steel','z',.013,28);
 C(1118,'Blind upper rear cap',[-.224,.131,-.382],.008,.004,'black','z',.008,24);
 for(const x of [-.284,.284])for(const y of [.035,.104])C(1118,'Rear plate visible screw '+x+' '+y,[x,y,-.3754],.003,.004,'steel','z',.003,16);
 // The OEM side/rear figures show a clear front-only moving cover and
 // an opaque molded rear shoulder. Preserve the source-inspired dry
 // rear hinge, with actual side arm structure attached to the clear rim.
 for(const x of [-.318,.318]){
  B(1104,'Hood bearing support '+x,[x,.205,-.359],[.032,.045,.040],'trim',.004);
  C(1104,'Hood hinge barrel '+x,[x,.199,-.382],.012,.031,'steel','x');
  C(1104,'Hood hinge end '+x,[x+(x<0?-.017:.017),.199,-.382],.009,.004,'dark','x')
 }
 const hood=new T.Group();hood.name='Dry documentary hood pivot';hood.position.set(0,.199,-.382);group(1103).add(hood);
 const pivot=hood.position.toArray(),local=p=>p.map((v,i)=>v-pivot[i]);
 const levels=[
 [.193,.324,-.378,.379],[.230,.324,-.379,.371],[.285,.315,-.377,.345],
 [.350,.300,-.370,.300],[.420,.286,-.357,.238],[.480,.276,-.335,.166],
 [.522,.262,-.305,.104],[.548,.244,-.274,.056],[.558,.225,-.234,.032]
 ];
 const N=64,exponent=.28,sg=x=>Math.sign(x)*Math.pow(Math.abs(x),exponent);
 function hoodRing([y,xh,z0,z1],i){const t=2*Math.PI*i/N;return [xh*sg(Math.cos(t)),y,(z0+z1)/2+(z1-z0)/2*sg(Math.sin(t))]}
 const frontArc=Array.from({length:37},(_,i)=>(62+i)%N),rearArc=Array.from({length:29},(_,i)=>34+i);
 function surface(arc,front){
  const V=[],I=[],count=arc.length;
  for(let j=0;j<levels.length;j++)for(const i of arc){const p=hoodRing(levels[j],i);if(!front){p[0]*=.975;if(j===0)p[1]=.188;}V.push(...(front?local(p):p))}
  for(let j=0;j<levels.length-1;j++)for(let i=0;i<count-1;i++){const a=j*count+i,b=a+1,c=a+count,d=c+1;I.push(a,c,b,b,c,d)}
  const cap=V.length/3,top=[0,.560,-.101];V.push(...(front?local(top):top));for(let i=0;i<count-1;i++)I.push((levels.length-1)*count+i,cap,(levels.length-1)*count+i+1);
  if(!front){
   // Actual thin opaque shell, with inner skin and seated bottom lip.
   const n=V.length/3,oldI=[...I];
   for(let j=0;j<n;j++){const x=V[j*3],y=V[j*3+1],z=V[j*3+2];V.push(x*.989,y===.188?y:y-.002,z+.003)}
   for(let i=0;i<oldI.length;i+=3)I.push(oldI[i]+n,oldI[i+2]+n,oldI[i+1]+n);
   const edges=[];for(let i=0;i<count-1;i++)edges.push([i,i+1]);
   for(let j=0;j<levels.length-1;j++)for(const i of [0,count-1])edges.push([j*count+i,(j+1)*count+i]);
   edges.push([(levels.length-1)*count,cap],[(levels.length-1)*count+count-1,cap]);
   for(const [a,b]of edges)I.push(a,b,a+n,b,b+n,a+n)
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(V,3));geo.setIndex(I);geo.computeVertexNormals();return geo
 }
 const clear=mesh(1103,'Continuous curved clear protective cover',surface(frontArc,true),[0,0,0],'clear',null,hood);clear.renderOrder=8;
 const rearShell=mesh(1104,'Fixed opaque molded rear shoulder shell',surface(rearArc,false),[0,0,0],'rearGray');
 const frontRim=frontArc.map(i=>local(hoodRing(levels[0],i)));
 tube(1102,'Continuous moving dark hood perimeter rail',frontRim,.0075,'trim',96,hood);
 const rearRim=rearArc.slice(1,-1).map(i=>{const p=hoodRing(levels[0],i);p[0]*=.975;p[1]=.190;return p});
 tube(1104,'Fixed rear lower seam and skirt',rearRim,.005,'rearGray',72);
 for(const sign of [-1,1]){
  const i=sign>0?62:34,pts=levels.map(l=>local(hoodRing(l,i)));
  tube(1103,'Transparent molded side shoulder '+sign,pts,.0026,'clearRim',32,hood);
  const rim=hoodRing(levels[0],i);
  tube(1102,'Actual moving side hinge arm '+sign,[rim,[sign*.327,.190,rim[2]],[sign*.327,.192,-.342],[sign*.318,.199,-.382]].map(local),.005,'trim',32,hood);
 }
 // Genuine mounted source-visible rear fastener silhouettes, positioned by
 // the actual rear shell ray rather than independent floating decoration.
 scene.updateMatrixWorld(true);
 for(const sign of [-1,1])for(const y of [.245,.335,.415,.476]){
  const ray=new T.Raycaster(new T.Vector3(sign*.238,y,-.6),new T.Vector3(0,0,1));
  const h=ray.intersectObject(rearShell,false)[0];if(!h)throw Error('Rear source shell cap has no exterior support');
  const normal=h.face.normal.clone().transformDirection(rearShell.matrixWorld);if(normal.z>=0)throw Error('Rear source shell cap normal');
  const cap=C(1104,'Rear shell mounted seam cap '+sign+' '+y,h.point.clone().addScaledVector(normal,.0008).toArray(),.003,.003,'steel','y',.003,16);
  cap.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),normal)
 }
 B(1102,'Moving molded front lower lip',local([0,.195,.371]),[.610,.022,.026],'trim',.005,null,hood);
 // The blue handle is seated directly on the front hood lip.
 B(1102,'Curved front grip mounting return',local([0,.191,.382]),[.410,.012,.022],'trim',.004,null,hood);
 const gripPoints=[[-.200,.190,.386],[-.167,.185,.391],[-.100,.182,.394],[0,.181,.395],[.100,.182,.394],[.167,.185,.391],[.200,.190,.386]].map(local);
 tube(1102,'Long blue curved documentary grip',gripPoints,.005,'blue',48,hood);
 for(const x of [-.17,.17])B(1102,'Grip mounting block '+x,local([x,.187,.386]),[.032,.009,.014],'blue',.003,null,hood);
 // Granite-to-table mechanical support. Fixed rails and guide saddles
 // are seated. No actual axis travel or drive parameters are claimed.
 for(const x of [-.135,.135]){
  B(1107,'Fixed longitudinal guide '+x,[x,.240,.056],[.020,.015,.370],'steel',.003);
  B(1107,'Guide running land '+x,[x,.248,.056],[.010,.002,.365],'polished',.001);
  for(const z of [-.070,.182]){B(1107,'Table support saddle '+x+' '+z,[x,.249,z],[.036,.018,.046],'dark',.003);fast(1107,'Saddle cap '+x+' '+z,[x,.258,z],.003)}
 }
 B(1107,'Table carriage underside',[0,.257,.061],[.342,.014,.252],'aluminum',.004);
 B(1106,'Ceramic vacuum table perimeter',[0,.265,.061],[.342,.010,.252],'ceramicLight',.003);
 B(1106,'Pale sinter plate visual land',[0,.270,.061],[.326,.004,.236],'ceramic',.001);
 for(const x of [-.165,.165])B(1106,'Platen lateral trim '+x,[x,.272,.061],[.008,.004,.242],'polished',.001);
 for(let j=0;j<9;j++)for(let i=0;i<7;i++){
  const x=-.144+i*.048,z=-.043+j*.026;
  if(Math.abs(x)>.158||z>.173)continue;
  C(1106,'Representative surface pore '+i+' '+j,[x,.2721,z],.00082,.00035,'dark','y',.00082,12);
 }
 // Main visible rear gantry. Support feet rest on granite and top
 // guide/bellows geometry remain connected to current head carriage.
 for(const x of [-.237,.237]){
  B(1108,'Gantry base seat '+x,[x,.239,-.160],[.071,.014,.117],'steel',.004);
  B(1108,'Granite upright support '+x,[x,.292,-.160],[.058,.094,.100],'graniteEdge',.004);
  B(1108,'Brushed upright cap '+x,[x,.342,-.160],[.067,.012,.108],'aluminum',.003);
  for(const z of [-.196,-.125])fast(1108,'Gantry mount '+x+' '+z,[x,.247,z],.004)
 }
 B(1108,'Rigid horizontal gantry beam',[0,.372,-.163],[.520,.061,.082],'graniteEdge',.005);
 B(1108,'Brushed front guide housing',[0,.370,-.117],[.509,.035,.016],'aluminum',.003);
 B(1108,'Visible linear guide running strip',[0,.369,-.106],[.494,.011,.006],'polished',.002);
 for(const x of [-.240,.240])B(1109,'Fixed bellows end clamp '+x,[x,.391,-.117],[.014,.079,.055],'black',.002);
 // Head and authentic external face/body silhouettes.
 const head=new T.Group();head.name='Dry horizontal inspection head carrier';group(1110).add(head);
 B(1110,'Rear carriage support block',[0,.386,-.111],[.120,.058,.068],'dark',.004,null,head);
 B(1110,'White upper head enclosure',[0,.452,-.061],[.132,.101,.139],'white',.014,null,head);
 B(1110,'Brushed head lower faceplate',[0,.397,.009],[.113,.064,.012],'aluminum',.004,null,head);
 B(1110,'Head lower external cover',[0,.360,-.046],[.108,.027,.088],'trim',.004,null,head);
 for(const x of [-.044,.044])fast(1110,'Head face plate cap '+x,[x,.416,.016],.0032,'z',head);
 // Named stationary external spindle, empty collar, and a separate inert
 // depth-sensor-shaped housing. No live tool or commanded rotation.
 C(1111,'Stationary spindle upper collar',[0,.350,-.021],.021,.030,'steel','y',.021,32,head);
 C(1111,'External spindle barrel',[0,.329,-.021],.018,.025,'polished','y',.017,32,head);
 C(1111,'Empty dark lower collar',[0,.311,-.021],.0095,.012,'black','y',.012,28,head);
 ring(1111,'Stationary collar bevel',[0,.306,-.021],.009,.0015,'steel','y',head);
 B(1111,'Passive side gauge external block',[-.043,.352,.002],[.024,.045,.027],'aluminum',.004,null,head);
 C(1111,'Blunt gauge lower face',[-.043,.326,.002],.006,.008,'dark','y',.006,16,head);
 // Optical barrel and sensor-shaped mount; no camera images simulated.
 B(1112,'Optical camera bracket',[.039,.365,.014],[.026,.030,.031],'trim',.003,null,head);
 C(1112,'Optical barrel upper mount',[.039,.348,.015],.013,.026,'steel','y',.013,24,head);
 C(1112,'Optical camera lower barrel',[.039,.329,.015],.011,.018,'lens','y',.011,28,head);
 ring(1112,'Optical lower retaining ring',[.039,.3195,.015],.010,.0017,'polished','y',head);
 C(1112,'Dark optical face',[.039,.318,.015],.0086,.0018,'lensDark','y',.0086,28,head);
 // Three distinct passive faceplate shapes follow OEM manual p.31
 // Fig.9 and the catalogue frontal reference. The illustrated manual
 // family includes a dispenser variant; these static cap silhouettes do
 // not assert its installation or an operating indicator/gauge reading.
 const faceFeatures=[[-.031,.0064,'teal','black'],[.002,.0095,'black','white'],[.034,.0046,'steel','white']];
 for(const [i,[x,r,outer,inner]]of faceFeatures.entries()){
  C(1110,'Faceplate passive circular seat '+i,[x,.413,.017],r,.006,outer,'z',r,28,head);
  ring(1110,'Faceplate passive circular rim '+i,[x,.413,.0192],r*.76,Math.min(.00135,r*.18),outer,'z',head);
  C(1110,'Faceplate blind passive circular face '+i,[x,.413,.020],r*.59,.003,inner,'z',r*.59,24,head)
 }
 // Folded black bellows: continuous actual surfaces through all preview
 // positions, held at fixed clamp and current rear head support edges.
 const bellows=[];
 function foldGeo(x0,x1){
  const count=22,verts=[],ind=[];
  for(let i=0;i<=count;i++){
   const t=i/count,x=x0+(x1-x0)*t,hi=i%2===0?.039:.028,depth=i%2===0?.027:.019;
   for(const [y,z]of [[.391-hi,-.117-depth],[.391+hi,-.117-depth],[.391+hi,-.117+depth],[.391-hi,-.117+depth]])verts.push(x,y,z)
  }
  for(let j=0;j<count;j++)for(let k=0;k<4;k++){const a=j*4+k,b=j*4+(k+1)%4,c=(j+1)*4+k,d=(j+1)*4+(k+1)%4;ind.push(a,b,c,b,d,c)}
  ind.push(0,2,1,0,3,2,count*4,count*4+1,count*4+2,count*4,count*4+2,count*4+3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(ind);g.computeVertexNormals();return g
 }
 bellows.push(mesh(1109,'Left continuous accordion bellows',foldGeo(-.233,-.060),[0,0,0],'black'));
 bellows.push(mesh(1109,'Right continuous accordion bellows',foldGeo(.060,.233),[0,0,0],'black'));
 // Visible holder rack: 15 rear + 5 side positions, nominal count from
 // OEM, arrangement inferred from photo and original historical model.
 const rackPositions=[];
 B(1113,'Rear fixed holder strip',[0,.246,-.080],[.324,.030,.038],'dark',.003);
 B(1113,'Left fixed holder strip',[-.174,.246,.021],[.034,.030,.166],'dark',.003);
 for(let i=0;i<15;i++)rackPositions.push([-.147+.020999999*i,-.080]);
 for(let i=0;i<5;i++)rackPositions.push([-.174,-.035+i*.029]);
 for(const [i,[x,z]]of rackPositions.entries()){
  ring(1113,'Holder socket ring '+String(i+1).padStart(2,'0'),[x,.262,z],.0068,.0018,'steel','y');
  C(1113,'Seated inert blunt holder body '+String(i+1).padStart(2,'0'),[x,.267,z],.0045,.018,'bronze','y',.0045,20);
  C(1113,'Stationary rounded display pin '+String(i+1).padStart(2,'0'),[x,.281,z],.0025,.013,'polished','y',.0025,16)
 }
 // Continuous linked cable carrier between fixed gantry anchor and the
 // current head rear connection. Source-observed exterior loop shape;
 // wire assignment and actual chain pitch unknown.
 B(1114,'Fixed carrier mounting riser',[-.230,.417,-.175],[.020,.034,.027],'steel',.003);
 B(1114,'Fixed carrier end bracket',[-.230,.433,-.175],[.025,.028,.034],'steel',.003);
 B(1114,'Moving carrier end bracket',[-.039,.464,-.131],[.026,.022,.036],'steel',.003,null,head);
 const chain=mesh(1114,'Continuous backing of the visible cable carrier',new T.BufferGeometry(),[0,0,0],'wire');
 const links=Array.from({length:21},(_,i)=>B(1114,'Articulated cable carrier link '+i,[0,0,0],[.016,.017,.022],'cable',.0025));
 function curveFor(x){return new T.CatmullRomCurve3([[-.230,.448,-.175],[-.230,.472,-.176],[-.211,.481,-.175],[-.170,.480,-.174],[-.109,.480,-.166],[x-.039,.470,-.147],[x-.039,.464,-.131]].map(p=>new T.Vector3(...p)))}
 function updateCarrier(x){
  const q=curveFor(x),geom=new T.TubeGeometry(q,64,.007,10,false);chain.geometry.dispose();chain.geometry=geom;
  for(const [i,m]of links.entries()){const u=i/(links.length-1),p=q.getPointAt(u),dir=q.getTangentAt(u).normalize();m.position.copy(p);m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),dir)}
 }
 // Plain source identity lettering using authored geometric strokes.
 const strokes={
 L:[[0,1,0,0],[0,0,.72,0]],P:[[0,0,0,1],[0,1,.70,1],[.70,1,.70,.55],[.70,.55,0,.55]],K:[[0,0,0,1],[0,.5,.72,1],[0,.5,.72,0]],F:[[0,0,0,1],[0,1,.72,1],[0,.53,.62,.53]],
 R:[[0,0,0,1],[0,1,.70,1],[.70,1,.70,.55],[.70,.55,0,.55],[.32,.55,.72,0]],O:[[0,0,0,1],[0,1,.72,1],[.72,1,.72,0],[.72,0,0,0]],T:[[0,1,.72,1],[.36,1,.36,0]],M:[[0,0,0,1],[0,1,.36,.40],[.36,.40,.72,1],[.72,1,.72,0]],A:[[0,0,.36,1],[.36,1,.72,0],[.15,.40,.57,.40]],
 S:[[.72,1,0,1],[0,1,0,.52],[0,.52,.72,.52],[.72,.52,.72,0],[.72,0,0,0]],1:[[.16,.75,.36,1],[.36,1,.36,0]],0:[[0,0,0,1],[0,1,.72,1],[.72,1,.72,0],[.72,0,0,0]],4:[[0,1,0,.52],[0,.52,.72,.52],[.60,1,.60,0]]
 };
 function text(id,word,x,y,z,size,k,parent=null){
  for(const [i,ch]of [...word].entries())for(const [j,[a,b,c,d]]of strokes[ch].entries()){
   const step=size*.90,X=x+i*step;line(id,'Plain '+word+' identity stroke '+i+' '+j,[X+a*size,y+b*size,z],[X+c*size,y+d*size,z],size*.065,k,parent)
  }
 }
 text(1117,'LPKF',-.067,.096,.3914,.029,'blue');
 text(1117,'PROTOMAT',-.277,.191-pivot[1],.3848-pivot[2],.008,'white',hood);
 text(1117,'S104',-.030,.457,.0091,.012,'dark',head);
 // Two distinct seated display specimens. The large passive panel is
 // qualitative photo morphology, not an electrical design or process.
 // The small specimen uses exactly the unmodified legacy example artwork.
 const displayRoot=group(1115),couponRoot=group(1116);
 B(1115,'Illustrative laminated display panel substrate',[0,.2735,.082],[.300,.003,.210],'board',.001,null,displayRoot);
 B(1115,'Illustrative copper foil background',[0,.27515,.082],[.289,.0003,.199],'copper',.0001,null,displayRoot);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=-.108+i*.072,z=.015+j*.067;B(1115,'Passive copper tone tile '+j+' '+i,[x,.27545,z],[.063,.0003,.057],(i+j)%3===0?'copperLight':'bronze',.0001,null,displayRoot);
  // Non-electrical arbitrary display motifs, isolated closed rectangles.
  for(const v of [-.013,.013])B(1115,'Display isolated rectangle '+j+' '+i+' '+v,[x+v,.27567,z],[.010,.00022,.023],'copperLight',.0001,null,displayRoot)
 }
 const A=artwork;if(!A||A.schema!=='bts.pcb-inspection.artwork.v1'||A.units!=='mm'||A.layer!=='top-copper'||A.outlineMm[0]!==60||A.outlineMm[1]!==45||!Array.isArray(A.rectangles))throw Error('Exact original inert example artwork required');
 B(1116,'Literal example top-layer board outline',[0,.273,.082],[A.outlineMm[0]*.001,.002,A.outlineMm[1]*.001],'board',.0004,null,couponRoot);
 for(const row of A.rectangles){
  const [a,b,c,d]=row.boundsMm;B(1116,'Literal inert copper '+row.id,[((a+c)-A.outlineMm[0])*.0005,.27415,.082-((b+d)-A.outlineMm[1])*.0005],[(c-a)*.001,.0003,(d-b)*.001],'copper',0,null,couponRoot);
 }
 let pose=Object.freeze({hood:false,head:false,coupon:false});
 function apply(next){
  if(!next||!['hood','head','coupon'].every(k=>typeof next[k]==='boolean')||(!next.hood&&next.head))throw Error('Invalid dry documentary pose');
  const x=next.head?dryPose.headOffset:0;
  hood.rotation.x=next.hood?dryPose.hoodAngle:0;head.position.x=x;
  for(const [i,[l,r]]of [[-.233,x-.060],[x+.060,.233]].entries()){
   const g=foldGeo(l,r);bellows[i].geometry.dispose();bellows[i].geometry=g;
  }
  updateCarrier(x);displayRoot.visible=!next.coupon;couponRoot.visible=next.coupon;pose=Object.freeze({...next});scene.updateMatrixWorld(true);return pose
 }
 apply(pose);
 return {scene,nodes,owners,hood,head,bellows,chain,links,rackPositions,displayRoot,couponRoot,apply,get pose(){return pose}};
}
