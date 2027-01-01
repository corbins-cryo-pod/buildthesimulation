// OEM manual printed pp.11,14–15 and OEM product photographs. Exact donor
// assets remain untouched. The optional external reconstruction is nominal.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {directNodes,installedNodes} from './node-roster.mjs';
export {directNodes,installedNodes};
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
const part=(id,indices,label,view,note)=>Object.freeze({id:String(id),indices:Object.freeze(indices),label,view,note});
const inactive='Visible exterior only. No electrical, pneumatic or machine command is connected.';
const digits=[[32,33,'7'],[34,39,'8'],[40,41,'9'],[42,43,'4'],[44,45,'5'],[46,47,'6'],[48,49,'1'],[50,51,'2'],[52,53,'3'],[54,55,'0'],[35,36,'.'],[37,38,'Enter']];
export const directParts=Object.freeze([
 part(29,[29,64,65,66,82,83],'Cabinet, fascia and identification','controller','OEM manual p.11 cabinet nominal 225 × 95 × 199 mm. Original first-pass body is grey; optional exterior is blue and white as shown in OEM images.'),
 part(78,range(78,81),'Four original feet','controller','Original modeled feet; exact attachment unknown.'),
 part(68,[68],'Front serial connector','front',inactive),
 part(71,[71],'LCD face','front','Documentary display; no live pressure, time, vacuum or dispensing values.'),
 part(58,[58,59],'Function key F1','front',inactive),part(60,[60,61],'Function key F2','front',inactive),part(62,[62,63],'Function key F3','front',inactive),
 part(74,[74],'Power rocker','front',inactive),
 part(30,[30,31],'Cycle key','front',inactive),
 part(67,[28,67],'Capped output outline','front',inactive),
 part('esd',[],'ESD socket silhouette','front','Visible OEM p.14 feature, absent from the legacy direct model. Added blind cap only.'),
 ...digits.map(([i,j,k])=>part(i,[i,j],(k==='Enter'?'Enter key':'Key '+k),'front',inactive)),
 part(22,[22,24],'Increase key','front',inactive),part(23,[23,25],'Decrease key','front',inactive),
 part(75,[75],'Rear panel','rear',inactive),
 part(26,[26,27],'Rear air inlet outline','rear',inactive),part(56,[56,57],'Rear exhaust outline','rear',inactive),
 part(72,[72,73],'Rear pedal / finger-switch outline','rear',inactive),part(76,[76,77],'Rear serial outline','rear',inactive),part(69,[69,70],'Rear I/O outline','rear',inactive),part(20,[20,21],'Rear mains outline','rear',inactive),part('rear-cap',[],'Rear circular cap and ground marking','rear','OEM p.15 shows a circular exterior cap and ground marking. Added blind nominal surface only; underlying function and wiring are not represented.'),
 part(0,[0,1,2,3],'Original foot pedal','pedal','Illustrative original passive pedal. Optional visual-only rocker travel is inferred; no trigger signal.'),
 part(4,[4,5,6,7,19],'Illustrative stand and holder','accessory','Retained site-authored stand, not a verified supplied configuration.'),
 part(8,[8,9,10],'Original dry teaching coupon','accessory','Illustrative old source coupon; not an actual material or workpiece.'),
 part(11,[11,12,13,14,15,16,17,18],'Original barrel and tip silhouette','accessory','Illustrative original barrel, adapter and tip. No live fluid, pressure, dosing or chemistry.'),
 part(84,[84,85],'Original illustrated lines','whole','Legacy routes are retained in original view and hidden in reconstructed exterior view, not installed or usable connections.')
]);
export const installedParts=Object.freeze([
 part(25,[12,13,25,26,61,62],'Historical blue shell and fascia','controller','Original installed nominal casing and maker legends, closed and inactive.'),
 part(19,range(19,22),'Historical feet','controller',inactive),part(8,range(8,11),'Historical exterior rivets','controller',inactive),
 part(1,[1],'Historical mains blank','rear',inactive),part(2,[2],'Historical power rocker cap','front',inactive),
 part(3,[3,14],'Historical inlet blank','rear',inactive),part(4,[4,15],'Historical exhaust blank','rear',inactive),
 part(5,[5,18,23,24],'Historical inactive LCD','front',inactive),part(6,[6],'Historical front output cap','front',inactive),part(7,[7],'Historical cycle marking','front',inactive),part(16,[16,17],'Historical front serial blank','front',inactive),
 part(27,range(27,50),'Historical numeric keypad','front',inactive),part(51,[51,55],'Historical pedal port blank','rear',inactive),part(52,[52,56],'Historical I/O blank','rear',inactive),part(53,[53,57],'Historical serial blank','rear',inactive),part(54,[54],'Historical rear metal face','rear',inactive),part(58,[58],'Historical lower front jack cap','front',inactive),part(59,[59,60],'Historical adjustment keys','front',inactive),part(63,[63,64,65],'Historical function keys','front',inactive),
 part(66,[66,80,83],'Historical capped accessory barrel','accessory','Closed passive original accessory, no live fluid.'),part(67,[0,67,81,82],'Historical stand and holder','accessory','Closed passively parked original arrangement.'),part(68,[68],'Historical disconnected pedal lead','pedal',inactive),part(71,[69,70,...range(71,79)],'Historical passive pedal','pedal',inactive)
]);
export const assets=Object.freeze({
 direct:Object.freeze({url:'/equipment/08-10/ultimus-v.glb',bytes:466428,sha256:'c8dd40c539a89c3c6ebc0853d5ded2daa3033894948695ab5117768372318095',nodes:86,meshes:80,triangles:7288}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/08-10.glb.gz',bytes:111194,sha256:'b86263779dc048818520d4b9124732939513e7668e0090216c802de9a57f41d4',rawBytes:646664,rawSHA:'3f800fc544caf1497a9d6d0784acc45398809ab92f62fd4b031155c50a336bce',nodes:84,meshes:84,triangles:10966})
});
export const directViews=Object.freeze({whole:[[.53,.39,.56],[.07,.064,.035]],controller:[[.27,.27,.42],[0,.052,0]],front:[[0,.070,.31],[0,.055,.104]],rear:[[0,.075,-.34],[0,.056,-.102]],accessory:[[.39,.25,.27],[.201,.093,.013]],pedal:[[.15,.18,.34],[0,.012,.186]]});
export const historyViews=Object.freeze({whole:[[.44,1.28,-.18],[-.025,.99,-.59]],controller:[[.16,1.17,-.22],[-.094,.975,-.65]],front:[[-.094,.988,-.33],[-.094,.978,-.55]],rear:[[-.094,.988,-1.0],[-.094,.978,-.751]],accessory:[[.30,1.22,-.48],[.100,1.00,-.694]],pedal:[[.01,1.13,-.30],[-.134,.94,-.472]]});
const directBounds={whole:[[-.113,0,-.130],[.257,.19,.233]],controller:[[-.113,0,-.119],[.113,.103,.119]],front:[[-.113,.008,.099],[.113,.103,.119]],rear:[[-.113,.008,-.119],[.113,.103,-.098]],accessory:[[.145,0,-.057],[.257,.19,.083]],pedal:[[-.038,0,.139],[.038,.022,.233]]};
const historyBounds={whole:[[-.207,.920,-.758],[.154,1.09,-.434]],controller:[[-.207,.920,-.758],[.019,1.025,-.544]],front:[[-.207,.930,-.556],[.019,1.025,-.544]],rear:[[-.207,.930,-.758],[.019,1.025,-.748]],accessory:[[.046,.92,-.741],[.154,1.09,-.647]],pedal:[[-.177,.92,-.512],[-.081,.949,-.434]]};
export function viewPlan(asset,view,aspect){
 if(!Number.isFinite(aspect)||aspect<=0||!['direct','history'].includes(asset))return null;
 const hist=asset==='history',views=hist?historyViews:directViews;if(!Object.hasOwn(views,view))return null;
 const [position,target]=views[view],box=(hist?historyBounds:directBounds)[view],cam=new T.PerspectiveCamera(38,aspect,.003,8);
 cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld(true);let tangent=0;
 for(const x of [box[0][0],box[1][0]])for(const y of [box[0][1],box[1][1]])for(const z of [box[0][2],box[1][2]]){const p=new T.Vector3(x,y,z).applyMatrix4(cam.matrixWorldInverse),d=-p.z;if(d<=0)return null;tangent=Math.max(tangent,Math.abs(p.x)/(d*aspect),Math.abs(p.y)/d)}
 return {position:[...position],target:[...target],fov:Math.max(38,T.MathUtils.radToDeg(2*Math.atan(tangent/.88)))}
}
export function resolveNodes(gltf,asset){
 const expected=asset==='direct'?directNodes:asset==='history'?installedNodes:null,p=gltf?.parser;
 if(!expected||!p?.json||!p.associations||p.json.nodes.length!==expected.length||!p.json.nodes.every((n,i)=>(n.name??null)===expected[i]))throw Error('Unexpected documentary node roster');
 const result=new Map();gltf.scene.traverse(o=>{const a=p.associations.get(o);if(a?.nodes!==undefined){if(result.has(a.nodes))throw Error('Ambiguous documentary node');result.set(a.nodes,o)}});
 if(result.size!==expected.length||!expected.every((_,i)=>result.has(i)))throw Error('Missing documentary node association');return result
}
export function documentaryOwners(nodes,asset){
 const owners=new Map(),glazing=new Set(),parts=asset==='direct'?directParts:asset==='history'?installedParts:null,seen=new Set();
 if(!parts)throw Error('Unknown source asset');
 for(const p of parts)for(const i of p.indices){const o=nodes.get(i);if(!o||seen.has(i))throw Error('Missing/ambiguous documentary node');seen.add(i);if(o.isMesh)owners.set(o,p.id);else if(asset!=='direct'||![3,10,18,19,82,83].includes(i))throw Error('Unexpected group')}
 if(asset==='direct')glazing.add(nodes.get(13));else glazing.add(nodes.get(80));
 if(owners.size!==assets[asset].meshes||seen.size!==nodes.size)throw Error('Incomplete documentary breakdown');return {owners,glazing}
}
export function effectiveVisible(o){for(let p=o;p;p=p.parent)if(p.visible===false)return false;return !!o}
export function pickDocumentary(hits,owners,glazing){const h=hits.find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));return h&&owners.has(h.object)?owners.get(h.object):null}
export function partBounds(owners,id){const box=new T.Box3();for(const [o,p]of owners)if(p===id&&effectiveVisible(o))box.union(new T.Box3().setFromObject(o));return box}
export function visiblePartPoint(scene,camera,owners,glazing,selected){
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),ray=new T.Raycaster();
 for(const [o,id]of owners){if(id!==selected||!effectiveVisible(o))continue;const b=new T.Box3().setFromObject(o);if(b.isEmpty())continue;
  const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),pts=[center];for(const dx of [-.38,.38])for(const dy of [-.38,.38])for(const dz of [-.38,.38])pts.push(center.clone().add(new T.Vector3(size.x*dx,size.y*dy,size.z*dz)));
  for(const p of pts){const n=p.clone().project(camera);if(![n.x,n.y,n.z].every(Number.isFinite)||Math.abs(n.x)>.88||Math.abs(n.y)>.80||Math.abs(n.z)>1)continue;ray.set(eye,p.clone().sub(eye).normalize());const h=ray.intersectObject(scene,true).find(q=>effectiveVisible(q.object)&&!glazing.has(q.object));if(h&&owners.get(h.object)===selected){const q=h.point.clone().project(camera);if(Math.abs(q.x)<.90&&Math.abs(q.y)<.82&&Math.abs(q.z)<=1)return h.point.clone()}}
 }return null
}
// Measured relative positions from OEM front p.14 and rear p.15 images,
// scaled to documented cabinet only. Each control is a blind/inert face.
const frontXY=(x,y)=>[(x-612)*.225/858,.103-(y-298)*.095/322];
const rearXY=(x,y)=>[-(x-612)*.225/882,.103-(y-990)*.095/327];
export const pressable=Object.freeze(['58','60','62','74','30','22','23',...digits.map(x=>String(x[0]))]);
const keyRows=[['58','F1',391,554,48,48],['60','F2',461,554,48,48],['62','F3',531,554,48,48],['30','CYCLE',658,371,49,49],['22','+',978,394,52,58],['23','-',978,532,52,58],...digits.map(([i,j,k],n)=>[String(i),k,762+(n%3)*68,371+Math.floor(n/3)*61,49,49])];
export const facePlan=Object.freeze(keyRows.map(r=>Object.freeze([...r])));
export function addCoverDetails(gltf,owners){
 const group=new T.Group();group.name='OEM photograph-informed exterior · nominal, inert';const keys=new Map(),paint=[];
 const mat=(color,roughness=.4,metalness=.04)=>new T.MeshStandardMaterial({color,roughness,metalness});
 const blue=mat('#235b9a',.38,.16),trim=mat('#15334e',.52,.15),face=mat('#f1f0ec',.55),rear=mat('#bfc3c2',.42,.6),dark=mat('#282b2b',.65),steel=mat('#a7b0b0',.32,.65),keyBlue=mat('#2878b5',.55),green=mat('#148047',.54),white=mat('#e9efed',.58),screen=mat('#26366e',.43);
 const add=(name,geometry,material,pos,id,parent=group)=>{const o=new T.Mesh(geometry,material);o.name=name;o.position.set(...pos);parent.add(o);owners.set(o,String(id));return o};
 const box=(name,size,pos,mat,id,parent=group,r=0)=>add(name,r?new RoundedBoxGeometry(...size,2,r):new T.BoxGeometry(...size),mat,pos,id,parent);
 const disc=(name,x,y,z,r,d,m,id,back=false)=>{const o=add(name,new T.CylinderGeometry(r,r,d,32),m,[x,y,z],id);o.rotation.x=Math.PI/2;return o};
 function text(name,label,w,h,x,y,z,color,id,parent=group,back=false,bg=null){
  let material;if(typeof document==='undefined')material=new T.MeshBasicMaterial({color:bg||color,side:T.DoubleSide});
  else{const c=document.createElement('canvas');c.width=Math.max(64,Math.round(w*4096));c.height=Math.max(32,Math.round(h*4096));const ctx=c.getContext('2d'),tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;
   const draw=()=>{ctx.clearRect(0,0,c.width,c.height);if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height)}ctx.fillStyle=color;ctx.textAlign='center';ctx.textBaseline='middle';let size=Math.floor(c.height*.70);for(;size>4;size--){ctx.font='bold '+size+'px Twentieth Century, Arial, sans-serif';if(ctx.measureText(label).width<=c.width*.92)break}ctx.fillText(label,c.width/2,c.height/2);tx.needsUpdate=true};draw();paint.push(draw);material=new T.MeshBasicMaterial({map:tx,transparent:!bg,toneMapped:false,side:T.DoubleSide})}
  const o=add(name,new T.PlaneGeometry(w,h),material,[x,y,z],id,parent);if(back)o.rotation.y=Math.PI;return o
 }
 box('Nominal blue cabinet (OEM documented bounding box)',[.225,.095,.199],[0,.0555,0],blue,29,group,.003);
 box('Front dark bezel',[.223,.092,.0028],[0,.0555,.0992],trim,29,group,.002);
 box('Front white fascia',[.216,.085,.0013],[0,.0555,.1012],face,29,group,.002);
 box('Rear metal fascia',[.215,.085,.0015],[0,.0555,-.0996],rear,75,group,.0015);
 text('Top model identity','Nordson EFD | Ultimus V',.110,.014,0,.10302,.012,'#ffffff',29).rotation.x=-Math.PI/2;
 let [x,y]=frontXY(456,351);text('Front maker legend','Nordson EFD   Ultimus V',.068,.009,x,y,.10187,'#235b9a',29);
 [x,y]=frontXY(461,449);box('LCD recessed surround',[.063,.035,.002],[x,y,.1026],dark,71,group,.002);
 box('Inactive LCD face',[.060,.032,.001],[x,y,.1037],screen,71,group,.0015);text('LCD no-output notice','INSPECTION',.052,.012,x,y+.005,.1044,'#e3ecff',71,group,false,'#26366e');text('LCD scope notice','NO OUTPUT',.052,.010,x,y-.008,.1044,'#e3ecff',71,group,false,'#26366e');
 function polygon(w,h,style){const sh=new T.Shape(),pts=style==='triUp'?[[-.5,-.46],[.5,-.46],[0,.5]]:style==='triDown'?[[-.5,.46],[.5,.46],[0,-.5]]:style==='up'?[[-.5,-.5],[.5,-.5],[.5,.21],[0,.5],[-.5,.21]]:style==='down'?[[-.5,.5],[.5,.5],[.5,-.21],[0,-.5],[-.5,-.21]]:style==='left'?[[.5,-.5],[.5,.5],[-.2,.5],[-.5,0],[-.2,-.5]]:style==='right'?[[-.5,-.5],[-.5,.5],[.2,.5],[.5,0],[.2,-.5]]:null;
  if(!pts)return new RoundedBoxGeometry(w,h,.0016,2,.00045);
  for(const [i,p]of pts.entries())i?sh.lineTo(p[0]*w,p[1]*h):sh.moveTo(p[0]*w,p[1]*h);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:.0011,bevelEnabled:true,bevelSize:.00025,bevelThickness:.00025,bevelSegments:1});g.translate(0,0,-.00055);return g
 }
 for(const [id,label,px,py,pw,ph]of keyRows){const [kx,ky]=frontXY(px,py),w=.225*pw/858,h=.095*ph/322,cap=new T.Group();cap.name='Nominal key face '+label;cap.position.set(kx,ky,.1030);group.add(cap);keys.set(id,cap);
  // Nominal shallow integrated membrane seating. The same-owner fixed lower
  // boot connects the visible moving cap to the fascia at both display poses;
  // this is inferred exterior relief, not a reproduced switch mechanism.
  if(id==='22'||id==='23'){
   // The photographed adjustment faces are triangular. An inset,
   // matching triangular support keeps the inferred mounting relief
   // completely within the actual outer face silhouette.
   const seat=polygon(w*.58,h*.50,id==='22'?'triUp':'triDown');
   seat.scale(1,1,.625);
   add('Nominal membrane seat '+label,seat,trim,[kx,ky,.10202],id);
  } else box('Nominal membrane seat '+label,[w*.58,h*.50,.0010],[kx,ky,.10202],trim,id,group,.00018);
  if(id==='22'||id==='23'){add('Green adjustment key '+label,polygon(w,h,id==='22'?'triUp':'triDown'),green,[0,0,0],id,cap);text('Adjustment marking '+label,label,w*.5,h*.6,0,id==='22'?-.001:.001,.0014,'#fff',id,cap)}
  else if(id==='30'){box('Cycle key border',[w,h,.0014],[0,0,0],green,id,cap,.0008);box('Cycle key face',[w*.76,h*.78,.001],[0,0,.001],white,id,cap,.0006);for(const n of [0,1]){const theta=n*Math.PI;add('Cycle arrow arc '+n,new T.RingGeometry(w*.22,w*.29,24,1,theta,Math.PI*.78),green,[0,0,.002],id,cap);const shape=new T.Shape();shape.moveTo(-.0007,-.0011);shape.lineTo(.0016,0);shape.lineTo(-.0007,.0011);shape.closePath();const tip=add('Cycle arrowhead '+n,new T.ShapeGeometry(shape),green,[Math.cos(theta+Math.PI*.78)*w*.255,Math.sin(theta+Math.PI*.78)*w*.255,.0021],id,cap);tip.rotation.z=theta+Math.PI*.78+Math.PI/2}}
  else {const style={8:'up',4:'left',6:'right',2:'down'}[label];add('Key shell '+label,polygon(w,h,style),keyBlue,[0,0,0],id,cap);if(style)add('White cursor inset '+label,polygon(w*.83,h*.82,style),white,[0,0,.001],id,cap);if(label==='Enter'){const sh=new T.Shape();for(const [k,p]of [[0,[-.0035,0]],[1,[-.0013,.002]],[2,[-.0013,.0006]],[3,[.0028,.0006]],[4,[.0028,.0022]],[5,[.004,.0022]],[6,[.004,-.0006]],[7,[-.0013,-.0006]],[8,[-.0013,-.002]]])k?sh.lineTo(...p):sh.moveTo(...p);sh.closePath();add('Enter turn-arrow marking',new T.ShapeGeometry(sh),white,[0,0,.0015],id,cap)}else text('Key marking '+label,label,w*.88,h*.72,0,0,style ? .0024 : .0014,style?'#2878b5':'#fff',id,cap)}
 }
 [x,y]=frontXY(272,542);box('Power rocker surround',[.014,.021,.0034],[x,y,.1031],dark,74,group,.001);const rocker=new T.Group();rocker.position.set(x,y,.10475);group.add(rocker);keys.set('74',rocker);box('Inert power rocker',[.010,.017,.002],[0,0,0],dark,74,rocker,.001);text('Rocker legend','I / O',.009,.011,0,0,.0019,'#e8e7e2',74,rocker);
 // OEM connector outlines are nominal blind exterior relief. The lower
 // flange is seated on its face; the tapered D shell and closed dark inset
 // are actual connected geometry. Small blind bosses show contact relief only,
 // not wired contacts, a pin assignment, or functional socket.
 function dsub(name,x,y,w,id,back=false,count=9){
  const sign=back?-1:1,z=sign*.1028;
  box(name+' mounted metal flange',[w,.011,back?.0044:.003],[x,y,back?-.1021:z],steel,id,group,.0010);
  const dshape=(wide,high,depth)=>{const sh=new T.Shape(),coords=[[-wide*.5,high*.5],[wide*.5,high*.5],[wide*.38,-high*.5],[-wide*.38,-high*.5]];coords.forEach(([a,b],i)=>i?sh.lineTo(a,b):sh.moveTo(a,b));sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelSize:.00022,bevelThickness:.00018,bevelSegments:1});g.translate(0,0,-depth/2);return g};
  add(name+' D-shaped closed surround',dshape(w*.75,.009,.0016),steel,[x,y,sign*.10455],id);
  add(name+' D-shaped blind inset',dshape(w*.60,.0062,.00075),dark,[x,y,sign*.10535],id);
  for(const side of [-1,1])disc(name+' shell captive head',x+side*w*.43,y,sign*.10465,.00128,.0016,steel,id,back);
  const rows=count===15?[8,7]:[5,4];
  for(const [row,n]of rows.entries())for(let i=0;i<n;i++){
   const xx=x+(i-(n-1)/2)*(w*.48/(rows[0]-1)),yy=y+(row===0?.00145:-.00145);
   disc(name+' blind contact relief '+row+' '+i,xx,yy,sign*.10576,.00030,.00034,trim,id,back);
  }
 }
 [x,y]=frontXY(272,419);dsub('Front serial',x,y,.025,68); // front vertical orientation is represented by nominal capped shell below
 // The front manual shows its serial connector long axis vertical.
 for(const [o,id]of owners)if(id==='68'&&o.parent===group){const dx=o.position.x-x,dy=o.position.y-y;o.position.x=x-dy;o.position.y=y+dx;if(o.geometry.type!=='CylinderGeometry')o.rotation.z=Math.PI/2}
 text('Front serial mark','RS-232',.017,.005,x,y+.014,.10187,'#235b9a',68);
 [x,y]=frontXY(658,462);disc('Front output collar',x,y,.104,.0058,.005,steel,67);disc('Front output capped center',x,y,.107,.0041,.0016,dark,67);disc('Front output blind plug',x,y,.108,.0020,.0014,steel,67);
 [x,y]=frontXY(658,555);disc('Lower jack collar',x,y,.1029,.003,.0026,steel,'esd');disc('Lower jack blind cap',x,y,.1045,.0018,.0014,dark,'esd');text('Ground marking','ESD',.009,.005,x+.012,y,.10187,'#235b9a','esd');
 for(const [id,mark,px,py]of [['26','AIR IN',436,1135],['56','EXHAUST',523,1135]]){[x,y]=rearXY(px,py);const hex=add(mark+' mounted hex flange',new T.CylinderGeometry(.0091,.0091,.0026,6),steel,[x,y,-.1011],id);hex.rotation.x=Math.PI/2;disc(mark+' collar',x,y,-.102,.0082,.0045,steel,id,true);disc(mark+' blind recess',x,y,-.105,.0063,.002,dark,id,true);disc(mark+' closed core',x,y,-.106,.0044,.001,trim,id,true);text(mark+' legend',mark,.023,.006,x,y+.014,-.10037,'#2b2b2b',id,group,true)}
 [x,y]=rearXY(604,1088);box('Pedal connector vertical blind surround',[.007,.020,.0056],[x,y,-.1018],steel,72,group,.001);box('Pedal connector closed face',[.005,.016,.001],[x,y,-.105],dark,72,group,.0005);for(const d of [-.004,0,.004])disc('Pedal connector blind contact outline',x,y+d,-.10565,.0014,.0005,steel,72,true);text('Pedal connector label','PEDAL',.018,.005,x,y+.015,-.10037,'#2b2b2b',72,group,true);
 for(const [id,mark,px,py,w]of [['76','RS-232',746,1088,.024],['69','I/O',884,1088,.029]]){[x,y]=rearXY(px,py);dsub(mark,x,y,w,id,true,id==='69'?15:9);text(mark+' legend',mark,.022,.006,x,y+.013,-.10037,'#2b2b2b',id,group,true)}
 [x,y]=rearXY(884,1219);box('Mains connector blind surround',[.037,.030,.0046],[x,y,-.1024],dark,20,group,.002);box('Mains closed blank',[.026,.020,.003],[x,y,-.105],trim,20,group,.0016);for(const i of [-1,1])disc('Mains captive fastener',x+i*.015,y,-.10525,.0017,.0014,steel,20,true);
 text('Mains legend','AC INPUT',.026,.007,x,y+.019,-.10037,'#2b2b2b',20,group,true);
 [x,y]=rearXY(992,1250);
 disc('Rear circular cap mounted body',x,y,-.1014,.0059,.0028,dark,'rear-cap',true);
 disc('Rear circular blind cap face',x,y,-.1030,.0056,.0018,trim,'rear-cap',true);
 // The p.15 earth mark is a surface identification only; no connection.
 const [gx,gy]=rearXY(992,1207),gz=-.10037,ink=mat('#232625',.74);
 const mark=add('Rear ground symbol circumference',new T.RingGeometry(.0038,.00425,36),ink,[gx,gy,gz],'rear-cap');mark.rotation.y=Math.PI;
 for(const [offset,w]of [[0,.0056],[-.0013,.0041],[-.0024,.0024]])box('Rear ground mark horizontal', [w,.00046,.00004],[gx,gy+offset,gz],ink,'rear-cap');
 box('Rear ground mark vertical',[.00046,.003,.00004],[gx,gy+.0015,gz],ink,'rear-cap');

 // Historical legacy lines remain in original direct mode, never imply
 // the optional reconstructed ports have a physical connection.
 gltf.scene.add(group);return {group,keys,paint,selected:null}
}
export function previewPose(nodes,detail,enabled,pressed){
 if(typeof enabled!=='boolean'||pressed!==null&&!pressable.includes(pressed)&&pressed!=='0'||(!enabled&&pressed!==null))return false;
 if(!detail?.group||!nodes.get(1)||!nodes.get(2)||nodes.get(1).parent!==nodes.get(2).parent)return false;
 for(const i of [...range(20,77),84,85])nodes.get(i).visible=!enabled;
 detail.group.visible=enabled;for(const [k,cap]of detail.keys){const down=enabled&&pressed===k;const original=cap.userData.restZ??cap.position.z;cap.userData.restZ=original;cap.position.z=original-(down?.0003:0)}
 const pedal=nodes.get(1),legend=nodes.get(2);
 const original=pedal.userData.restQuat??pedal.quaternion.clone();
 pedal.userData.restQuat=original;
 const legendQ=legend.userData.restQuat??legend.quaternion.clone(),legendP=legend.userData.restPos??legend.position.clone();
 legend.userData.restQuat=legendQ;legend.userData.restPos=legendP;
 pedal.quaternion.copy(original);legend.quaternion.copy(legendQ);legend.position.copy(legendP);
 if(enabled&&pressed==='0'){
  pedal.rotateX(-.055);
  // These are original sibling meshes. Apply the same rigid parent-space
  // rotation around the rocker origin to its original legend without
  // reparenting or changing the permanent historical donor transforms.
  const delta=pedal.quaternion.clone().multiply(original.clone().invert());
  legend.position.copy(legendP).sub(pedal.position).applyQuaternion(delta).add(pedal.position);
  legend.quaternion.copy(delta).multiply(legendQ);
 }
 detail.selected=enabled?pressed:null;detail.group.updateMatrixWorld(true);return true
}
