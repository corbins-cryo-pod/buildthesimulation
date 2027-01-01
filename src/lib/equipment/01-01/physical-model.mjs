import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
// Original BTS custom design. All dimensions below millimetres in a y-up,
// front +z drawing frame derived from authored Mk I direct/installed models.
// No vendor enclosure, actual electronics, manufacturing or CAD package claim.
export const DIMS=Object.freeze({desk:[1440,40,730],deck:740,crt:[350,219],monitor:[454,321,407],tower:[237,410,415],keyboard:[431,159],monitorCenter:[-150,951,-63],towerCenter:[467,945,-108]});
export const PARTS=Object.freeze([
 ['desk','Desk and steel support','whole'],['monitor','Original-design CRT case','crt'],['arm','External monitor support','rear'],['screen','Live planar witness','crt'],['tower','Retro workstation enclosure','tower'],['ports','Passive rear connector detail','rear'],['keyboard','Full keyboard and key legends','keyboard'],['mouse','Passive pointing device','keyboard'],['inspection','Three-key inspection pad','keys'],['LAYER_PADS','PADS — toggle contacts','keys'],['LAYER_TRACES','ROUTE — toggle routing','keys'],['RUN_CHECK','CHECK — run restricted connectivity check','keys'],['cables','External cable routing','rear']
].map(([id,label,view])=>Object.freeze({id,label,view})));
export const ACTIONS=Object.freeze({LAYER_PADS:Object.freeze(['layer','pads']),LAYER_TRACES:Object.freeze(['layer','traces']),RUN_CHECK:Object.freeze(['check',null])});
export const VIEWS=Object.freeze({whole:{position:[1.61,1.65,2.65],target:[0,.62,0],span:1.58},front:{position:[.0,1.13,2.60],target:[0,.67,0],span:1.46},rear:{position:[1.44,1.45,-2.4],target:[0,.67,-.05],span:1.47},crt:{position:[-.15,1.10,1.30],target:[-.15,.95,.135],span:.48},tower:{position:[1.13,1.25,.80],target:[.467,.945,.01],span:.63},keyboard:{position:[-.03,1.34,.85],target:[-.08,.76,.21],span:.53},keys:{position:[.30,1.12,.76],target:[.245,.77,.252],span:.28},under:{position:[1.41,.40,1.18],target:[0,.37,.0],span:1.40}});
const bounds=Object.freeze({whole:[[-.72,0,-.365],[.72,1.15,.365]],front:[[-.72,0,-.365],[.72,1.15,.365]],rear:[[-.72,0,-.365],[.72,1.15,.365]],crt:[[-.377,.791,-.267],[.077,1.112,.15]],tower:[[.348,.740,-.32],[.586,1.15,.106]],keyboard:[[-.362,.740,.04],[.145,.782,.292]],keys:[[.16,.74,.195],[.33,.778,.309]],under:[[-.72,0,-.365],[.72,.740,.365]]});
export function viewPlan(name,aspect){const p=VIEWS[name];if(!p||!Number.isFinite(aspect)||aspect<=0)return null;const position=new T.Vector3(...p.position),target=new T.Vector3(...p.target),axis=position.clone().sub(target).normalize(),right=new T.Vector3(0,1,0).cross(axis).normalize(),up=axis.clone().cross(right),d=position.distanceTo(target);let tan=Math.max(p.span/(2*d),Math.tan(11*Math.PI/180));
 const [lo,hi]=bounds[name];for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]]){const v=new T.Vector3(x,y,z).sub(target),depth=d-v.dot(axis);if(depth<=0)return null;tan=Math.max(tan,Math.abs(v.dot(right))/(aspect*depth*.92),Math.abs(v.dot(up))/(depth*.92))}
 const fov=2*Math.atan(tan)*180/Math.PI;return fov<135?{...p,fov,bounds:bounds[name]}:null
}
// Explicit original-authored neutral stencil. Actual geometry, not simulated
// typography; compact one mesh per sign or key. All printed marks are seated.
const GLYPHS={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],'-':['00000','00000','00000','11111','00000','00000','00000'],'.':['00000','00000','00000','00000','00000','00110','00110'],'/':['00001','00001','00010','00100','01000','10000','10000'],'+':['00000','00100','00100','11111','00100','00100','00000'],'<':['00010','00100','01000','10000','01000','00100','00010'],'>':['01000','00100','00010','00001','00010','00100','01000'],'=':['00000','11111','00000','11111','00000','00000','00000'],':':['00000','00110','00110','00000','00110','00110','00000'],' ':['00000','00000','00000','00000','00000','00000','00000']};
const mm=xyz=>xyz.map(n=>n/1000);
const mat=(name,color,metalness=0,roughness=.61)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness});m.name=name;return m};
const M={tan:mat('Warm original ivory enamel',0xb5a78a,.11,.58),light:mat('Lighter moulded key polymer',0xcfc1a3,.02,.58),steel:mat('Brushed external steel',0x858886,.70,.43),dark:mat('Graphite powdercoat',0x30362f,.25,.65),black:mat('Dark insulating relief',0x151917,0,.79),warm:mat('Subdued desk inset enamel',0x92846b,.11,.62),brass:mat('Brass original legend',0xb99a55,.61,.53),red:mat('Inert red check cap',0x8b3e2d,.09,.54),green:mat('Passive green indication insert',0x397454,.10,.47),cream:mat('Cream neutral printed marks',0xeee1bd,0,.76),ink:mat('Dark original printed marks',0x242825,0,.72),glass:mat('Inactive green CRT screen',0x14392c,.20,.43),silver:mat('Neutral exposed fastener',0xb4b3a9,.84,.40),rubber:mat('Rubber isolation foot',0x262a25,0,.85)};
export function createPhysicalConsole({screenTexture=null}={}){
 const root=new T.Group();root.name='BTS_MASK_CONSOLE_MK1_ENHANCED';const owners=new Map(),controls=new Map(),supports=[],details=[],labelSeats=[];
 function group(name,parent=root,at=[0,0,0]){const g=new T.Group();g.name=name;g.position.set(...mm(at));parent.add(g);return g}
 function mesh(owner,name,geo,material,parent=root,at=[0,0,0],rotate=null){const m=new T.Mesh(geo,material);m.name=name;m.position.set(...mm(at));if(rotate)m.rotation.set(...rotate);m.userData.physicalOwner=owner;parent.add(m);owners.set(m,owner);details.push(m);return m}
 function box(owner,name,at,size,material,parent=root,r=0,rotate=null){const [w,h,d]=mm(size);const g=r?new RoundedBoxGeometry(w,h,d,1,Math.min(r/1000,w*.49,h*.49,d*.49)):new T.BoxGeometry(w,h,d);return mesh(owner,name,g,material,parent,at,rotate)}
 function cyl(owner,name,at,r,depth,material,parent=root,axis='y',n=24){const m=mesh(owner,name,new T.CylinderGeometry(r/1000,r/1000,depth/1000,n,1,false),material,parent,at);if(axis==='x')m.rotation.z=Math.PI/2;else if(axis==='z')m.rotation.x=Math.PI/2;return m}
 function rod(owner,name,a,b,r,material,parent=root){const A=new T.Vector3(...mm(a)),B=new T.Vector3(...mm(b)),d=B.clone().sub(A);const m=mesh(owner,name,new T.CylinderGeometry(r/1000,r/1000,d.length(),20),material,parent);m.position.copy(A.add(B).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m}
 function mark(owner,name,text,at,height,material,parent=root,axis='front',maxWidth=Infinity,seat=null){const scale=Math.min(height/7,maxWidth/(text.length*6-1)),w=(text.length*6-1)*scale;const geos=[];for(let i=0;i<text.length;i++){const p=GLYPHS[text[i]];if(!p)throw Error('Unknown original stencil character '+text[i]);for(let row=0;row<7;row++)for(let col=0;col<5;col++)if(p[row][col]==='1'){const g=new T.BoxGeometry(scale*.96/1000,scale*.96/1000,.10/1000);g.translate((-w/2+(i*6+col+.5)*scale)/1000,(3.5-row-.5)*scale/1000,0);geos.push(g)}}
  const geo=mergeGeometries(geos);for(const g of geos)g.dispose();const m=mesh(owner,name,geo,material,parent,at);if(axis==='top')m.rotation.x=-Math.PI/2;else if(axis==='rear')m.rotation.y=Math.PI;if(seat)labelSeats.push({mark:m,seat,axis});return m}
 function screw(owner,name,at,axis,parent=root,r=3){const m=cyl(owner,name+' head',at,r,1.4,M.silver,parent,axis,16);const [x,y,z]=at,offset=.72;if(axis==='z')box(owner,name+' slot',[x,y,z+(z>0?offset:-offset)],[r*1.25,.55,.25],M.black,parent);else if(axis==='x')box(owner,name+' slot',[x+(x>0?offset:-offset),y,z],[.25,.55,r*1.25],M.black,parent);else box(owner,name+' slot',[x,y+offset,z],[r*1.25,.25,.55],M.black,parent);return m}
 const deck=box('desk','DESK_DATUM',[0,720,0],DIMS.desk,M.tan,root,7);
 // Four supported feet and actual tube rails, with bolted top plates.
 for(const x of [-647,647])for(const z of [-288,288]){
  const foot=box('desk','Rubber levelling foot '+x+'/'+z,[x,5,z],[75,10,65],M.rubber,root,4),leg=box('desk','Square steel upright '+x+'/'+z,[x,352,z],[59,686,57],M.steel,root,3),plate=box('desk','Bedded top mounting plate '+x+'/'+z,[x,697.5,z],[94,7,88],M.dark,root,2);
  supports.push([foot,leg,'y'],[leg,plate,'y'],[plate,deck,'y']);for(const dx of [-34,34])for(const dz of [-30,30])screw('desk','Upper mounting bolt',[x+dx,694,z+dz],'y',root,3)
 }
 for(const x of [-647,647])box('desk','Seated side cross brace '+x,[x,456,0],[42,50,550],M.dark,root,3);
 box('desk','Rear rigid cross brace',[0,535,-288],[1300,64,42],M.steel,root,2);
 box('desk','Front apron',[0,684,339],[1414,42,32],M.dark,root,3);
 for(const x of [-510,510])box('desk','Desk underside longitudinal rail '+x,[x,691,63],[39,24,538],M.steel,root,2);
 // Independent monitor mount runs behind, not through, the authored CRT.
 const arm=group('MONITOR_ARM'),foot=box('arm','Monitor support bolted base',[-150,748,-306],[188,16,110],M.dark,arm,8);
 const post=cyl('arm','Rear external steel support post',[-150,874,-306],17,240,M.steel,arm);
 const collar=cyl('arm','Pivot clamping collar',[-150,986,-306],26,32,M.dark,arm);
 const link=box('arm','Short physically seated monitor bracket',[-150,973,-287],[63,40,47],M.steel,arm,4);
 const rearPlate=box('arm','Monitor reinforcement plate',[-150,973,-269],[96,82,8],M.dark,arm,3);
 supports.push([deck,foot,'y'],[foot,post,'y'],[post,collar,'y'],[collar,link,'z'],[link,rearPlate,'z']);
 for(const dx of [-69,69])for(const dz of [-36,36])screw('arm','Monitor base captive fastener',[-150+dx,756,-306+dz],'y',arm,4);
 for(const dx of [-34,34])for(const dy of [-27,27])screw('arm','Rear bracket captive fastener',[-150+dx,973+dy,-273],'z',arm,3);
 const monitor=group('MONITOR',root,DIMS.monitorCenter);
 const shell=box('monitor','Original-design CRT rounded shell',[0,0,0],DIMS.monitor,M.tan,monitor,26);
 supports.push([rearPlate,shell,'z']);
 // Layered, seated front bezel. Active glass exactly350×219mm.
 const mfront=203.5;
 const displaySeat=box('monitor','Seated recessed CRT glazing substrate',[0,-1,mfront+1.5],[356,225,4],M.dark,monitor,4);
 for(const side of [-1,1]){
  box('monitor','Seated vertical CRT bezel '+side,[side*188.25,-1,mfront],[26.5,269,8],M.dark,monitor,3);
  box('monitor','Seated horizontal CRT bezel '+side,[0,-1+side*122,mfront],[350,25,8],M.dark,monitor,3);
 }
 const glass=box('screen','CRT_GLASS',[0,-1,mfront+3.5],[350,219,5],M.glass,monitor,2);
 supports.push([shell,displaySeat,'z'],[displaySeat,glass,'z']);
 const screen=mesh('screen','LIVE_PLAN_SURFACE',new T.PlaneGeometry(.344,.213),screenTexture?new T.MeshBasicMaterial({map:screenTexture,toneMapped:false}):new T.MeshBasicMaterial({color:0x19392c,toneMapped:false}),monitor,[0,-1,mfront+6.1]);
 const plaque=box('monitor','Lower brass identification plaque',[0,-140,mfront-.5],[374,17,4],M.brass,monitor,2);
 mark('monitor','BTS mask console identification','BTS / MASK LAYOUT CONSOLE',[0,-140,mfront+1.52],7,M.ink,monitor,'front',350,plaque);
 cyl('monitor','CRT passive power lamp',[177,-126,mfront+4.5],3.4,2,M.green,monitor,'z',20);
 for(const x of [-193,193])for(const y of [-118,118])screw('monitor','Front bezel seated screw',[x,y,mfront+4.5],'z',monitor,2.6);
 // Rear throat relief, side intake rows and actual seated socket cap.
 box('monitor','Rear vent dark substrate',[0,43,-mfront+.3],[306,77,4],M.dark,monitor,4);
 for(let i=0;i<17;i++)box('monitor','Rear ventilation rib '+i,[-144+i*18,43,-mfront-1.7],[5,72,3.1],M.tan,monitor,1);
 for(const side of [-1,1]){
  box('monitor','Side intake dark substrate '+side,[side*226,29,-48],[4,65,138],M.dark,monitor,3);
  for(let i=0;i<8;i++)box('monitor','Side intake rib '+side+'/'+i,[side*227,29,-112+i*18],[3.2,59,5],M.tan,monitor,1);
 }
 for(const x of [-198,198])for(const y of [-110,110])screw('monitor','Rear case captive screw',[x,y,-mfront],'z',monitor,3);
 const sock=box('ports','CRT rear signal socket surround',[0,-96,-mfront],[28,20,6],M.steel,monitor,2);
 box('ports','CRT rear signal connector relief',[0,-96,-mfront-3],[19,11,3],M.dark,monitor,1);
 mark('ports','CRT signal legend','SIGNAL',[0,-80,-mfront-.02],5,M.ink,monitor,'rear',60,shell);
 // Tower overall case remains within original237×410×415mm authored envelope.
 const tower=group('WORKSTATION_CHASSIS',root,DIMS.towerCenter);
 const body=box('tower','Original retro workstation tower',[0,3,0],[237,404,415],M.tan,tower,15);
 for(const x of [-87,87])for(const z of [-170,170]){
  const f=box('tower','Seated tower isolation foot '+x+'/'+z,[x,-202,z],[35,6,34],M.rubber,tower,3);supports.push([deck,f,'y'],[f,body,'y'])
 }
 const tf=207.5;
 const towerPanel=box('tower','Charcoal front case panel',[0,0,tf-.6],[203,362,7],M.dark,tower,8);
 mark('tower','Original workstation badge','BTS / WORKSTATION',[0,119,tf+2.92],9,M.cream,tower,'front',177,towerPanel);
 for(const y of [61,29]){
  box('tower','Recessed passive drive bay '+y,[0,y,tf+1],[158,17,6],M.black,tower,2);
  box('tower','Metal drive bay blank '+y,[0,y,tf+4],[143,10,3],M.steel,tower,1);
  box('tower','Passive eject relief '+y,[61,y,tf+6],[14,6,3],M.dark,tower,.7);
 }
 for(let i=0;i<9;i++)box('tower','Seated front brass ventilation slat '+i,[0,-49-i*8,tf+1.6],[151,3,4],M.brass,tower,.7);
 cyl('tower','Passive tower indicator',[68,-157,tf+2],6,4,M.green,tower,'z',24);
 cyl('tower','Passive reset button surround',[47,-157,tf+.4],9,5,M.steel,tower,'z',24);
 cyl('tower','Passive reset inset',[47,-157,tf+3],5,3,M.dark,tower,'z',24);
 for(const x of [-94,94])for(const y of [-168,168])screw('tower','Front panel captive screw',[x,y,tf+2.8],'z',tower,2.6);
 for(const side of [-1,1]){
  for(const y of [-150,150])box('tower','Long side cover seam '+side+'/'+y,[side*118.2,y,0],[1.2,2,352],M.dark,tower,.4);
  for(const z of [-179,179])box('tower','Vertical side cover seam '+side+'/'+z,[side*118.2,0,z],[1.2,298,2],M.dark,tower,.4);
 }
 const ioPanel=box('ports','Rear tower I/O mounting panel',[0,-72,-tf+.5],[187,136,6],M.steel,tower,3);
 const fan=cyl('ports','Rear passive fan dark disc',[0,83,-tf],65,4,M.dark,tower,'z',48);
 for(let j=1;j<=5;j++){const g=new T.TorusGeometry(j*.0105,.0018,8,64);const m=mesh('ports','Rear concentric grille guard '+j,g,M.steel,tower,[0,83,-tf-2]);}
 for(const angle of [0,Math.PI/2,Math.PI/4,-Math.PI/4]){const m=box('ports','Rear fan radial guard '+angle,[0,83,-tf-2.4],[116,2.7,2.8],M.steel,tower);m.rotation.z=angle}
 for(const x of [-67,67])for(const y of [16,150])screw('ports','Rear fan captive screw',[x,y,-tf],'z',tower,3.4);
 const ports=[[-59,'POWER',28],[-16,'VIDEO',23],[31,'USB',16],[65,'LAN',19]];
 for(const [x,k,w]of ports){
  box('ports',k+' seated connector surround',[x,-114,-tf-1],[w+4,19,5],M.dark,tower,1.6);
  box('ports',k+' passive blind recess',[x,-114,-tf-3.6],[w-3,12,1.4],M.black,tower,.6);
  if(k==='USB'||k==='LAN')box('ports',k+' neutral internal relief',[x,-112,-tf-4],[w-6,2.2,1.2],M.warm,tower,.5);
  else for(const dx of [-1,1])box('ports',k+' blind metal relief '+dx,[x+dx*w*.16,-114,-tf-4],[2.4,5,1.4],M.steel,tower,.5);
  mark('ports',k+' rear ID',k,[x,-100,-tf-2.52],4.8,M.ink,tower,'rear',w+3,ioPanel);
 }
 // Exact source keyboard outer plan and seated shallow keycaps.
 const kb=group('KEYBOARD',root,[-147,740,212]);
 const keyboard=box('keyboard','Keyboard moulded full-width base',[0,16,0],[431,32,159],M.warm,kb,7);supports.push([deck,keyboard,'y']);
 box('keyboard','Keyboard key-well dark panel',[0,30.5,0],[409,6,138],M.dark,kb,3);
 const rows=[['ESC','F1','F2','F3','F4','F5','F6','F7','F8','F9','F10','F11','F12','DEL'],['1','2','3','4','5','6','7','8','9','0','-','=','BACK'],['TAB','Q','W','E','R','T','Y','U','I','O','P','/','RET'],['CAPS','A','S','D','F','G','H','J','K','L',':','RET'],['SHIFT','Z','X','C','V','B','N','M','.',',','SHIFT'],['CTRL','ALT','SPACE','ALT','<','>']];
 for(let row=0;row<rows.length;row++){
  const keys=rows[row],widths=keys.map(k=>k==='SPACE'?134:k==='SHIFT'?35:k==='BACK'||k==='CAPS'||k==='RET'||k==='TAB'?27:keys.length===14?24:23),gap=3,total=widths.reduce((a,b)=>a+b,0)+(keys.length-1)*gap;let x=-total/2;
  for(let i=0;i<keys.length;i++){const k=keys[i].replace(',','.'),w=widths[i],cx=x+w/2,z=-58+row*23;const cap=box('keyboard','Keyboard seated key '+row+'/'+i+' '+k,[cx,36,z],[w,8,19],row===0||row===5?M.dark:M.light,kb,1.4);
   mark('keyboard','Keyboard printed '+row+'/'+i+' '+k,k==='SPACE'?'SPACE':k,[cx,40.02,z],5,row===0||row===5?M.cream:M.ink,kb,'top',w-4,cap);x+=w+gap;
  }
 }
 // Historical installed variant also contained a passive pointer. Keep it
 // physically separate from source action buttons and clearly non-operational.
 const mouse=group('PASSIVE_POINTER',root,[113,740,94]);const mouseFoot=box('mouse','Mouse lower seated body',[0,7,0],[64,14,102],M.dark,mouse,6),mouseBody=box('mouse','Retro mouse sculpted upper shell',[0,17,0],[62,18,100],M.tan,mouse,8);supports.push([deck,mouseFoot,'y'],[mouseFoot,mouseBody,'y']);
 box('mouse','Mouse passive left click face',[-15,25,-18],[28,6,50],M.light,mouse,2);box('mouse','Mouse passive right click face',[15,25,-18],[28,6,50],M.light,mouse,2);cyl('mouse','Mouse inert scroll wheel',[0,26,-13],8,9,M.dark,mouse,'x',24);
 // Three original source action keys only. Fixed seat and depressed moving
 // cap share ownership; guides remain physically seated through stroke.
 const keypad=group('INSPECTION_KEYS',root,[245,740,252]);
 const pad=box('inspection','Control pad mounted base',[0,11.5,0],[170,23,114],M.warm,keypad,6);supports.push([deck,pad,'y']);
 // Continuous solid material is deliberately absent from every swept cap
 // opening. Build the upper plate as seven separate strips around the
 // three 40.5 x 37.5 mm clear rectangular openings.
 function plateAroundSlots(name,w,d,y,height,material){
  const z0=1-18.75,z1=1+18.75;
  const front=box('inspection',name+' negative-Z strip',[0,y,(-d/2+z0)/2],[w,height,z0+d/2],material,keypad,1);
  const rear=box('inspection',name+' positive-Z strip',[0,y,(z1+d/2)/2],[w,height,d/2-z1],material,keypad,1);
  const intervals=[[-w/2,-70.25],[-29.75,-20.25],[20.25,29.75],[70.25,w/2]],mid=intervals.map(([a,b],i)=>box('inspection',name+' inter-slot strip '+i,[(a+b)/2,y,1],[b-a,height,37.5],material,keypad,.5));
  return {front,rear,mid,all:[front,rear,...mid]}
 }
 const padUpper=plateAroundSlots('Warm upper frame',170,114,24.5,3,M.warm);for(const m of padUpper.all)supports.push([pad,m,'y']);
 const padTop=plateAroundSlots('Charcoal top plate',154,98,26,4,M.dark);for(let i=0;i<padTop.all.length;i++)supports.push([padUpper.all[i],padTop.all[i],'y']);
 for(const dx of [-68,68])for(const dz of [-43,43])screw('inspection','Inspection pad captive screw',[dx,28,dz],'y',keypad,3);
 for(const [ix,[x,id,text,material]]of [[-50,'LAYER_PADS','PADS',M.brass],[0,'LAYER_TRACES','ROUTE',M.light],[50,'RUN_CHECK','CHECK',M.red]].entries()){
  // Hollow fixed guide: real 40.2 x 37.2 mm bore; 39 x 36 mm
  // moving cap has 0.6 mm clearance per side for its full 1.4 mm travel.
  const guides=[
   box(id,id+' left fixed guide',[x-20.8,28,1],[1.4,8,40],M.black,keypad,.20),
   box(id,id+' right fixed guide',[x+20.8,28,1],[1.4,8,40],M.black,keypad,.20),
   box(id,id+' negative-Z fixed guide',[x,28,1-19.3],[40.2,8,1.4],M.black,keypad,.20),
   box(id,id+' positive-Z fixed guide',[x,28,1+19.3],[40.2,8,1.4],M.black,keypad,.20)
  ];
  for(const [g,s]of [[guides[0],padTop.mid[ix]],[guides[1],padTop.mid[ix+1]],[guides[2],padTop.front],[guides[3],padTop.rear]])supports.push([s,g,'y']);
  const moving=group(id,keypad,[x,0,1]),cap=box(id,id+'_cap',[0,33,0],[39,8,36],material,moving,3),stem=cyl(id,id+' moving neutral stem',[0,27.9,0],5.0,2.6,M.steel,moving);
  // Visible nominal compression coil in the open central cavity. Its bottom
  // rests on the solid base at y=23; its top follows the actual stem at
  // y=26.6 raised / 25.2 depressed, never passing through the fixed plate.
  const springRoot=group(id+' compression support',keypad,[x,23.15,1]),springPts=[];
  for(let i=0;i<=60;i++){const a=i/60*Math.PI*4;springPts.push(new T.Vector3(Math.cos(a)*.0038,i/60*.00330,Math.sin(a)*.0038))}
  const helix=new T.CatmullRomCurve3(springPts,false,'centripetal');const spring=mesh(id,id+' neutral compression coil',new T.TubeGeometry(helix,72,.00030,8,false),M.steel,springRoot);
  mark(id,id+'_legend',text,[0,37.02,0],6,id==='LAYER_TRACES'?M.ink:M.cream,moving,'top',33,cap);
  controls.set(id,{moving,cap,stem,guides,spring,springRoot,base:pad,fixed:[pad,...padUpper.all,...padTop.all,...guides]});supports.push([cap,stem,'y']);
 }
 mark('inspection','Control pad passive legend','MASK / INSPECT',[0,28.03,-39],5,M.cream,keypad,'top',145,padTop.front);
 // Externally routed, supported original signal lead. Fixed straight path
 // control points with seated ends, no solid passage through desk/tower or CRT.
 const cablePoints=[[-150,855,-272],[-123,846,-285],[-123,790,-324],[-35,765,-337],[-20,754,-337],[40,754,-337],[250,754,-337],[451,754,-337],[451,798,-337],[451,831,-319.8]];
 const curve=new T.CatmullRomCurve3(cablePoints.map(v=>new T.Vector3(...mm(v))),false,'centripetal');const cable=mesh('cables','External CRT signal cable',new T.TubeGeometry(curve,96,.003,10,false),M.black);
 for(const x of [80,260,438]){const b=box('cables','External desk cable support foot '+x,[x,745,-337],[23,10,17],M.dark,root,1);const clip=box('cables','External cable saddle '+x,[x,750,-337],[12,6,14],M.dark,root,1);supports.push([deck,b,'y'],[b,clip,'y'])}
 // Two additional nominal external leads from the source keyboard and
 // historical-inspired pointer, ending in neutral passive case reliefs.
 // No electrical connection or inferred pinout is represented.
 const extraCables=[];
 const leadSpecs=[
  {name:'Keyboard external service lead',port:[510,815,-319.8],points:[[-147,757,130],[-147,751,115],[-58,751,92],[-35,751,-150],[-35,751,-332],[-25,754,-346],[80,754,-346],[260,754,-346],[510,754,-346],[510,790,-346],[510,815,-319.8]]},
  {name:'Pointer external service lead',port:[532,815,-319.8],points:[[113,751,41.5],[113,750,23],[130,750,-105],[130,750,-290],[130,766,-315],[130,766,-347],[146,754,-357],[290,754,-357],[532,754,-357],[532,790,-357],[532,815,-319.8]]}
 ];
 box('keyboard','Keyboard rear passive cable seat',[0,17,-78],[16,9,7],M.dark,kb,1);
 box('mouse','Mouse rear passive cable seat',[0,10,-50],[12,7,7],M.dark,mouse,1);
 for(const q of leadSpecs){
  const [x,y,z]=q.port;box('ports',q.name+' neutral rear mounted relief',[x,y,z+3.8],[13,12,7],M.dark,root,1.5);
  const path=new T.CatmullRomCurve3(q.points.map(v=>new T.Vector3(...mm(v))),false,'centripetal');
  const lead=mesh('cables',q.name,new T.TubeGeometry(path,112,.0021,10,false),M.black);extraCables.push({mesh:lead,points:q.points});
 }
 const bridgeFoot=box('cables','Pointer crossover guide base',[130,746,-315],[21,12,18],M.dark,root,1),bridgePost=box('cables','Pointer crossover guide post',[130,758,-315],[12,14,12],M.dark,root,1),bridgeClip=box('cables','Pointer elevated crossover saddle',[130,765,-315],[10,5,12],M.dark,root,1);supports.push([deck,bridgeFoot,'y'],[bridgeFoot,bridgePost,'y'],[bridgePost,bridgeClip,'y']);
 for(const [z,xs]of [[-346,[30,150,300]],[-357,[220,380]]])for(const x of xs){
  const b=box('cables','Auxiliary seated cable foot '+x+'/'+z,[x,745,z],[18,10,7],M.dark,root,1),c=box('cables','Auxiliary seated retaining clip '+x+'/'+z,[x,751,z],[9,6,7],M.dark,root,1);supports.push([deck,b,'y'],[b,c,'y'])
 }
 root.updateMatrixWorld(true);
 function setPressed(id,on=true){if(id!==null&&!controls.has(id))throw Error('Unknown original physical control');for(const [k,c]of controls){const travel=on&&k===id?1.4:0;c.moving.position.y=-travel/1000;c.springRoot.scale.y=(3.30-travel)/3.30}root.updateMatrixWorld(true)}
 return {root,owners,controls,supports,labelSeats,cable,cablePoints,extraCables,screen,glass,deck,details,setPressed,parts:PARTS,actions:ACTIONS};
}
export function frontmost(hits,record){for(const h of hits){if(!h.object.visible||!record.owners.has(h.object))continue;let shown=true;for(let p=h.object;p;p=p.parent)if(!p.visible){shown=false;break}if(shown)return{hit:h,part:record.owners.get(h.object),action:ACTIONS[record.owners.get(h.object)]??null}}return null}

