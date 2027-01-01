// Ney Vulcan 3-1750 (plain manual-linked model), documentary dry geometry only.
// OEM plain 3-1750 dimensions and UCSB/NUS installed photographs; inferred mechanics are not manufacturer drawings.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const PINS=Object.freeze({direct:{url:'/equipment/03-10/vulcan-3-1750.glb',bytes:134080,sha:'e0e24d507cb4b845f72dd976c6e0fe38fac7dbecff49ed76410e8ac65c1e985e'},history:{url:'/simulations/crystal-palace/working-models/03-10.glb.gz',bytes:14077,sha:'1566eec8bab5bb491526d0b4ab4cc73a457e7bd6ece942d2221a61b5689a0fca',rawBytes:55692,rawSha:'49b09003ea0a1340035f2d3df8f9fefd81b0617768238242abe38ab476ec21c6'}});
export const SOURCE=Object.freeze({manual:'https://pim-resources.coleparmer.com/instruction-manual/33855-10.pdf',catalog:'https://www.dentsplysirona.com/content/dam/dentsply/web/en_US/USA-Prosthetics/Fixed%20Brochures/800357-Vulcan-Sell-Sheet-05-12-z3nwjcs-en-1502.pdf',ucsb:'https://www.cnsi.ucsb.edu/facilities/equipment/ney-vulcan-3-1750-box-furnace',openPhoto:'https://www.cnsi.ucsb.edu/sites/default/files/styles/medium/public/2022-02/_Ney-Vulcan-3-1750-Box-Furnace_0.jpg?itok=ty0k_FCx',nus:'https://research.nus.edu.sg/research-facilities/project/ney-vulcan-3-1750-muffler-furnace/',closedPhoto:'https://research.nus.edu.sg/research-facilities/files/2025/01/327.-Muffler-Furnace.jpg',service:'https://sa.usdentaldepot.com/downloads_dir/webUSA/NEY_VULCAN_Instruction_Manual.pdf'});
export const D=Object.freeze({width:.610,depth:.535,closedHeight:.545,openHeight:.815,cavity:[.360,.250,.320],cavityFloor:.177,cavityCeil:.427,cavityRear:-.127,cavityFront:.193,shelf:[.310,.010,.270],shelfTop:.232,shelfZ:.033,tray:[.250,.045,.180],doorClosed:[.170,.225],doorOpen:[.5956412634,.258],pivotZ:.125,armX:.300});
export const zero=Object.freeze({door:0,tray:0});
export const descriptions=Object.freeze({cabinet:'Photographed charcoal benchtop cabinet with nominal OEM plain 3-1750 outline. Inferred folded sheet structure.',vent:'Photographed passive narrow grille slots and recessed blind backing; no airflow or electrical model.',rear:'Documented plain 1750 rear access panel, passive blind fitting and recessed fasteners; no air-exchange variant or service wiring.',exhaust:'OEM outline shows the small upper collar; inert blind geometry only.',face:'Photographed brushed face and perimeter fasteners around the nominal opening.',muffle:'Nominal 360 × 320 × 250 mm pale cavity and ceramic floor. Interior ribs are visually inferred, no material/heating assertion.',door:'Photographed manual tilt-back door, centered U-grip and narrow grille. Inert continuous rollback on illustrative fixed-length bilateral links.',link:'Illustrative linked-side rigid support and pivot bearings; OEM motion silhouette, not measured joint engineering.',controls:'Source-documented passive 3-series display, keypad and unlit green switch. No heating, numeric settings, power or recipes.',identity:'Photograph-informed passive exterior manufacturer/model identity, no installed serial number.',shelf:'Illustrative supported 310 × 270 mm cold shelf based on preserved original simulator dimensions; not asserted installed in the UCSB photograph.',tray:'Same inert 250 × 180 × 45 mm empty tray as the original separate example. Lift-turn-lower is a virtual geometric demonstration, not appliance operation.',reference:'Exact original source reference retained independently.'});
export const views=Object.freeze({overview:{p:[.93,.75,1.35],t:[0,.39,0],span:1.13},front:{p:[0,.39,1.40],t:[0,.39,0],span:.96},side:{p:[1.45,.39,0],t:[0,.39,0],span:1.02},left:{p:[-1.45,.39,0],t:[0,.39,0],span:1.02},rear:{p:[-.85,.68,-1.12],t:[0,.32,0],span:.90},door:{p:[.33,.82,1.04],t:[0,.50,.20],span:.84},link:{p:[1.16,.55,.72],t:[.29,.39,.20],span:.63},chamber:{p:[0,.39,1.10],t:[0,.302,.08],span:.58},shelf:{p:[.18,.76,1.08],t:[0,.244,.06],span:.54},controls:{p:[0,.31,1.06],t:[-.015,.091,.24],span:.42},exhaust:{p:[.28,.93,-.58],t:[0,.51,-.08],span:.55}});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q}
const mix=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
const [cy,cz]=D.doorClosed,[oy,oz]=D.doorOpen;
export const PIVOT=Object.freeze({z:D.pivotZ,y:(cy+oy)/2+((cz+oz)/2-D.pivotZ)*(oz-cz)/(oy-cy)});
export const ARM_LENGTH=Math.hypot(cy-PIVOT.y,cz-PIVOT.z),theta0=Math.atan2(cz-PIVOT.z,cy-PIVOT.y),theta1=Math.atan2(oz-PIVOT.z,oy-PIVOT.y);
export function doorPose(t){if(!Number.isFinite(t)||t<0||t>1)throw Error('Invalid dry door pose');let theta=mix(theta0,theta1,t),y=PIVOT.y+ARM_LENGTH*Math.cos(theta),z=PIVOT.z+ARM_LENGTH*Math.sin(theta);if(t===0){y=cy;z=cz}if(t===1){y=oy;z=oz}
 // Illustrative roll-back about the actual retained bilateral arm-end pivot.
 // Angle is deliberately delayed just enough to clear the fixed aperture.
 const a=-Math.PI*(55/180)*smooth(Math.min(1,Math.max(0,(t-.13)/.87)));
 return {theta,y,z,angle:a}
}
export function trayPose(t){if(!Number.isFinite(t)||t<0||t>1)throw Error('Invalid dry tray pose');const h=.022,a=t<=.23?0:t>=.77?Math.PI/2:Math.PI/2*smooth((t-.23)/.54);const y=D.shelfTop+h*(t<=.23?smooth(t/.23):t>=.77?smooth((1-t)/.23):1);return {y,angle:a}}
const palette={black:[0x272b2a,.74,.14],charcoal:[0x323634,.76,.11],edge:[0x3d413f,.60,.20],deep:[0x151817,.85,.03],rubber:[0x202422,.92,.02],steel:[0xb7bbb4,.43,.72],bright:[0xd8d9d0,.34,.76],satin:[0x929b97,.51,.44],ivory:[0xe0d9c2,.94,.01],ceramic:[0xd3ccb4,.94,.01],shadow:[0x9b9581,.92,.02],paper:[0xdeddd4,.65,.01],key:[0x353a37,.68,.03],screen:[0x24403e,.48,.05],green:[0x39775a,.52,.06],red:[0xa14b42,.59,.03],gold:[0xb3a376,.64,.18],amber:[0xbca165,.71,.08]};
export function createPhysical(){
 const root=new T.Group();root.name='Ney Vulcan 3-1750 photo-informed dry documentary reconstruction';
 const owners=new Map(),parts=[],labels=[],supports=[],glazing=new Set(),mats=Object.fromEntries(Object.entries(palette).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const group=(n,parent=root,at=[0,0,0])=>{const o=new T.Group();o.name=n;o.position.set(...at);parent.add(o);return o};
 const mesh=(n,k,g,parent,at=[0,0,0],mat='steel')=>{const o=new T.Mesh(g,mats[mat]);o.name=n;o.userData.part=k;o.position.set(...at);parent.add(o);owners.set(o,k);parts.push(o);return o};
 const box=(n,k,g,at,d,mat='steel',r=0)=>mesh(n,k,r?new RoundedBoxGeometry(...d,2,Math.min(r,...d.map(v=>v*.4))):new T.BoxGeometry(...d),g,at,mat);
 function disk(n,k,g,at,r,h,mat='steel',axis='y',seg=32){const o=mesh(n,k,new T.CylinderGeometry(r,r,h,seg),g,at,mat);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
 function ring(n,k,g,at,R,r,h,mat='steel',axis='y',seg=48){const a=new T.Shape();a.absarc(0,0,R,0,Math.PI*2,false);const b=new T.Path();b.absarc(0,0,r,0,Math.PI*2,true);a.holes.push(b);const geo=new T.ExtrudeGeometry(a,{curveSegments:seg,depth:h,bevelEnabled:false});geo.translate(0,0,-h/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function sheet(n,k,g,at,w,h,depth,holes=[],mat='black',axis='z'){const a=new T.Shape();a.moveTo(-w/2,-h/2);a.lineTo(w/2,-h/2);a.lineTo(w/2,h/2);a.lineTo(-w/2,h/2);a.closePath();for(const v of holes){const b=new T.Path();if(v.length===3)b.absarc(v[0],v[1],v[2],0,Math.PI*2,true);else {const [x,y,ww,hh]=v;b.moveTo(x-ww/2,y-hh/2);b.lineTo(x-ww/2,y+hh/2);b.lineTo(x+ww/2,y+hh/2);b.lineTo(x+ww/2,y-hh/2);b.closePath()}a.holes.push(b)}const geo=new T.ExtrudeGeometry(a,{curveSegments:12,depth,bevelEnabled:false});geo.translate(0,0,-depth/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function screw(n,k,g,at,axis='z',r=.0032,mat='bright'){return disk(n,k,g,at,r,.0016,mat,axis,6)}
 function label(n,k,g,at,w,h,lines,ink='#292c28',bg='#dedcd1',axis='z'){const o=mesh(n,k,new T.PlaneGeometry(w,h),g,at,'paper');if(axis==='y')o.rotation.x=-Math.PI/2;o.userData.label={lines,ink,bg,w,h};labels.push(o);return o}
 function support(a,b,axis='y'){supports.push({a:a.name,b:b.name,axis});return a}
 const base=group('Fixed lower charcoal base');
 const bottom=box('Grounded lower folded pan','cabinet',base,[0,.026,-.003],[.600,.016,.501],'black',.002);
 for(const x of [-.254,.254])for(const z of [-.206,.197]){const f=disk('Rubber supporting foot '+x+':'+z,'cabinet',base,[x,.009,z],.023,.018,'rubber');support(f,bottom)}
 const baseTop=box('Lower cabinet continuous top ledge','cabinet',base,[0,.142,-.001],[.610,.014,.509],'steel',.0015);
 box('Lower front black control fascia','cabinet',base,[0,.084,.249],[.610,.108,.010],'black',.002);
 box('Lower rear black fixed skirt','rear',base,[0,.084,-.2615],[.604,.108,.008],'black');
 for(const side of [-1,1]){const x=side*.3012;const holes=Array.from({length:48},(_,i)=>[-.194+i*.0082,0,.0036,.038]);sheet('True lower side cooling grille '+side,'vent',base,[x,.079,-.003],.507,.106,.006,holes,'black','x');box('Recessed blind side grille interior '+side,'vent',base,[side*.290,.079,-.003],[.004,.091,.485],'deep');for(const z of [-.232,.229])for(const y of [.046,.119])screw('Lower side skirt fastener '+side+':'+z+':'+y,'cabinet',base,[side*.3042,y,z],'x',.0029,'edge')}
 const cab=group('Fixed upper charcoal enclosure');
 for(const s of [-1,1]){
  box('Folded upper side sheet '+s,'cabinet',cab,[s*.289,.335,-.040],[.010,.372,.440],'charcoal',.0015);
  box('Upper side interior supporting return '+s,'cabinet',cab,[s*.275,.335,-.040],[.018,.372,.431],'black');
  for(const y of [.188,.475,.500])for(const z of [-.226,.130])screw('Upper side enclosure fastener '+s+':'+y+':'+z,'cabinet',cab,[s*.2948,y,z],'x',.0030,'edge');
 }
 // The actual closed side photograph hides most of the linkage behind the
 // near-front seam. An inferred thin outer side shroud seats on fixed
 // spacers, leaving the actual arm inside a positive axial clearance;
 // its exposed front segment is visible in the raised position.
 const shroudZ=-.04075,shroudY=.3365;
 for(const side of [-1,1]){
  const holes=[[shroudZ-PIVOT.z,PIVOT.y-shroudY,.0122]];
  for(const y of [.172,.492])for(const z of [-.205,.050])holes.push([shroudZ-z,y-shroudY,.0028]);
  sheet('Outer charcoal side shroud with actual pivot washer clearance '+side,'cabinet',cab,[side*.3045,shroudY,shroudZ],.4495,.375,.001,holes,'charcoal','x');
  for(const y of [.172,.492])for(const z of [-.205,.050]){
   box('Actual seated side shroud spacer '+side+':'+y+':'+z,'cabinet',cab,[side*.299,y,z],[.010,.015,.015],'black');
   screw('Flush side shroud fastener '+side+':'+y+':'+z,'cabinet',cab,[side*.3042,y,z],'x',.00272,'edge');
  }
 }
 box('Upper charcoal roof panel','cabinet',cab,[0,.518,-.034],[.588,.012,.450],'charcoal',.0015);
 for(const side of [-1,1])box('Short seated upper side shroud return with linkage relief '+side,'cabinet',cab,[side*.299,.518,-.047],[.010,.012,.424],'charcoal');
 box('Upper back cabinet structural wall','rear',cab,[0,.335,-.2605],[.608,.372,.010],'black');
 const access=box('Documented rear access panel','rear',cab,[0,.324,-.266],[.382,.294,.001],'edge',.001);
 for(const x of [-.177,.177])for(const y of [.191,.324,.457])screw('Rear access panel captive fastener '+x+':'+y,'rear',cab,[x,y,-.2667],'z',.004,'satin');
 // Passive strain relief and identification, no modeled live cable or circuit.
 disk('Blind rear strain relief seat','rear',cab,[.215,.102,-.2665],.013,.002,'rubber','z');
 box('Rear model legend seated backing','identity',base,[-.184,.129,-.2664],[.120,.027,.002],'edge');
 label('Documentary rear model plaque','identity',base,[-.184,.129,-.2675],.120,.027,['NEY VULCAN 3-1750'],'#d4d6ce','#333735').rotation.y=Math.PI;
 box('Rear caution legend seated backing','identity',base,[.163,.130,-.2664],[.083,.019,.002],'edge');
 label('Rear passive caution identity','identity',base,[.163,.130,-.2675],.083,.019,['DOCUMENTARY'],'#d1cfbf','#333735').rotation.y=Math.PI;
 const top=group('Upper inert exhaust collar');
 const collar=ring('OEM 50mm exterior exhaust collar','exhaust',top,[0,.535,-.080],.025,.017,.020,'steel','y',64);
 ring('Seated upper exhaust collar flange','exhaust',top,[0,.5245,-.080],.031,.017,.001,'bright','y',64);
 disk('Blind dark collar interior closure','exhaust',top,[0,.523,-.080],.017,.004,'deep','y',64);
 const face=group('Brushed stainless front face and cold cavity');
 const fplate=sheet('Continuous brushed female front flange','face',face,[0,.333,.187],.578,.366,.006,[[0,-.031,.390,.282]],'steel');
 for(const x of [-.267,.267])for(const y of [.176,.258,.402,.490])screw('Brushed face perimeter captive screw '+x+':'+y,'face',face,[x,y,.1908],'z',.0035);
 for(const x of [-.192,-.096,0,.096,.192])for(const y of [.166,.497])screw('Brushed face horizontal captive screw '+x+':'+y,'face',face,[x,y,.1908],'z',.0030);
 const flange=sheet('Ivory refractory aperture lip','muffle',face,[0,.302,.1905],.390,.282,.005,[[0,0,.360,.250]],'ivory');
 const bed=box('Supported lower refractory foundation','muffle',face,[0,.161,.0205],[.412,.024,.343],'ceramic');support(bed,baseTop);
 const floor=box('Nominal seated ceramic floor tray','muffle',face,[0,.175,.0325],[.360,.004,.319],'ivory');support(floor,bed);
 const roof=box('Nominal ceramic roof slab','muffle',face,[0,.439,.0205],[.412,.024,.343],'ivory');
 box('Nominal cold rear insulating plane','muffle',face,[0,.300,-.139],[.360,.254,.024],'ivory');
 for(const s of [-1,1]){
  box('Nominal-width side ceramic body '+s,'muffle',face,[s*.196,.300,.0325],[.020,.254,.319],'ceramic');
  for(let j=0;j<29;j++){const z=-.121+j*.0109;box('Documentary refractory vertical side ridge '+s+':'+j,'muffle',face,[s*.183,.302,z],[.006,.240,.0045],'ivory',.0007)}
 }
 for(const y of [.254,.259])box('Rear refractory shallow horizontal assembly seam '+y,'muffle',face,[0,y,-.1263],[.334,.0012,.0014],'shadow');
 ring('Documentary rear inner small blind relief','muffle',face,[-.126,.385,-.1262],.0055,.0033,.0016,'shadow','z',32);
 disk('Recessed rear relief blind base','muffle',face,[-.126,.385,-.127],.0033,.0010,'deep','z',32);
 // Physically seated illustrative accessory shelf and same empty tray.
 const shelf=group('Illustrative independent cold shelf accessory');
 const slab=box('Supported 310 by 270mm ceramic shelf plate','shelf',shelf,[0,.227,D.shelfZ],D.shelf,'ceramic',.0015);
 for(const x of [-.127,.127])for(const z of [D.shelfZ-.105,D.shelfZ+.105]){const leg=box('Ceramic floor-to-shelf support '+x+':'+z,'shelf',shelf,[x,.1995,z],[.024,.045,.028],'ivory');support(leg,floor);support(slab,leg)}
 const tray=group('Same virtual empty 250 by 180mm dry tray',root,[0,D.shelfTop,D.shelfZ]);
 const trayBottom=box('Same empty dry tray bottom','tray',tray,[0,.002,0],[.250,.004,.180],'gold');
 for(const s of [-1,1]){
  box('Same dry tray end wall '+s,'tray',tray,[s*.123,.0245,0],[.004,.041,.180],'gold',.001);
  box('Same dry tray longitudinal wall '+s,'tray',tray,[0,.0245,s*.088],[.242,.041,.004],'gold',.001);
 }
 support(trayBottom,slab);trayBottom.userData.action='tray';
 for(const o of tray.children)o.userData.action='tray';
 // Actual rigid side-link pivots and retained door pins (illustrative joint dimensions).
 const links=[];
 for(const s of [-1,1]){
  const x=s*D.armX;
  const seat=ring('Fixed external hinge bearing sleeve '+s,'link',cab,[s*.295,PIVOT.y,PIVOT.z],.016,.0062,.002,'satin','x',48);
  const fixedPin=disk('Fixed retained side pivot pin '+s,'link',cab,[s*.299,PIVOT.y,PIVOT.z],.006,.010,'steel','x',40);
  disk('Fixed outer pivot captive washer '+s,'link',cab,[s*.3045,PIVOT.y,PIVOT.z],.011,.001,'bright','x',40);
  const link=group('Rigid documentary side link '+s,root,[x,PIVOT.y,PIVOT.z]);
  const a=new T.Shape(),L=ARM_LENGTH,R=.014;a.moveTo(-R,0);a.absarc(0,0,R,Math.PI,2*Math.PI,false);a.lineTo(R,L);a.absarc(0,L,R,0,Math.PI,false);a.lineTo(-R,0);a.closePath();
  for(const y of [0,L]){const h=new T.Path();h.absarc(0,y,.0062,0,Math.PI*2,true);a.holes.push(h)}
  const geo=new T.ExtrudeGeometry(a,{curveSegments:24,depth:.0072,bevelEnabled:false});geo.translate(0,0,-.0036);const m=mesh('Full rigid paired side lift arm '+s,'link',geo,link,[0,0,0],'black');m.rotation.y=Math.PI/2;m.userData.action='door';links.push(link);
 }
 const door=group('Same moving manual-linked charcoal door',root,[0,cy,cz]);
 // Separate insulation backing and outer shell: genuine physical closed contact at z=.193.
 const backing=box('Moving door interior insulation block','door',door,[0,.132,-.023],[.378,.270,.018],'ivory',.001);
 const sheetTop=box('Large textured charcoal door exterior face','door',door,[0,.186,.018],[.588,.330,.010],'charcoal',.002);
 for(const s of [-1,1]){
  box('Moving folded side door cheek '+s,'door',door,[s*.290,.165,-.001],[.008,.372,.036],'black',.001);
  box('Moving hidden side door support web '+s,'door',door,[s*.236,.163,-.007],[.094,.366,.024],'deep');
  disk('Moving retained door pivot pin '+s,'link',door,[s*.299,0,0],.006,.010,'steel','x',40);
  disk('Moving side pin captive outer washer '+s,'link',door,[s*.3045,0,0],.010,.001,'bright','x',40);
 }
 box('Moving upper folded door return','door',door,[0,.348,-.0005],[.576,.006,.039],'black');
 box('Moving lower folded door return','door',door,[0,-.017,-.0005],[.576,.008,.039],'black');
 box('Moving fixed inner door insulation support sheet','door',door,[0,.132,-.010],[.386,.282,.008],'satin');
 const vents=Array.from({length:78},(_,i)=>[-.276+i*.00715,0,.0031,.028]);
 sheet('Continuous lower door front true vertical grille','vent',door,[0,.001,.019],.588,.040,.008,vents,'black');
 box('Recessed blind moving door grille backing','vent',door,[0,.001,.007],[.572,.034,.004],'deep');
 for(const x of [-.039,.039])box('Rectangular U grip anchored foot '+x,'door',door,[x,.052,.028],[.017,.021,.0114],'rubber',.001);
 const handle=box('Centered low black bridge U grip','door',door,[0,.052,.038],[.095,.020,.009],'rubber',.002);handle.userData.action='door';
 label('Passive door manufacturer identity','identity',door,[-.232,.328,.0231],.096,.014,['NEY VULCAN'],'#bbbfb5','#323634');
 label('Passive door documentary warning','identity',door,[.236,.049,.0231],.075,.012,['CAUTION'],'#ddce9d','#323634');
 for(const o of door.children)if(o.userData.part==='door'||o.userData.part==='link'||o.userData.part==='vent')o.userData.action='door';
 // Documentary passive front membrane controls, exact manual graphic arrangement.
 const panel=group('Physical passive 3-series control panel',base,[-.020,.084,.254]);
 const pback=box('Control panel recessed mounting plate','controls',panel,[0,0,.002],[.235,.090,.004],'satin',.001);
 const pface=box('Light gray membrane overlay relief','controls',panel,[0,0,.005],[.227,.084,.002],'paper',.001);
 for(const x of [-.109,.109])for(const y of [-.037,.037])screw('Passive panel attachment '+x+':'+y,'controls',panel,[x,y,.0068],'z',.0016,'satin');
 box('Dark dormant LCD surrounding bezel','controls',panel,[-.040,.023,.0075],[.088,.025,.003],'key',.002);
 box('Blank de-energized LCD inner glass','controls',panel,[-.040,.023,.0094],[.079,.017,.0008],'screen',.001);
 for(const [x,t] of [[-.069,'TEMP'],[-.040,'TIME'],[-.009,'PROG']])label('Passive LCD header '+t,'controls',panel,[x,.0385,.0061],.023,.005,[t],'#454943','#deddd4');
 const key=(n,x,y,w,h,text,mat='key',round=false)=>{const o=round?disk('Passive membrane key '+n,'controls',panel,[x,y,.0073],w/2,.0026,mat,'z',28):box('Passive membrane key '+n,'controls',panel,[x,y,.0073],[w,h,.0026],mat,.0015);const col=mat==='red'?'#f2e6dc':mat==='green'?'#eef2e7':'#e2e4dc';const bg=mat==='red'?'#a14b42':mat==='green'?'#39775a':'#353a37';if(text)label('Passive key legend '+n,'controls',panel,[x,y,.0087],Math.min(.78*w,round?w*.74:.026),Math.min(h*.66,.009),[text],col,bg);return o};
 key('scale',-.096,.023,.020,.012,'°C/°F');key('escape',.017,.023,.024,.012,'ESC');
 key('start',.061,.026,.020,.014,'S','green');key('stop',.087,.026,.020,.014,'S','red');
 const nums=['1','2','3','4','5','6','7','8','9'];
 for(let i=0;i<nums.length;i++)key('digit '+nums[i],.061+i%3*.017,.007-Math.floor(i/3)*.015,.012,.012,nums[i],'key',true);
 key('digit 0',.061,-.036,.012,.012,'0','key',true);key('return',.086,-.036,.028,.012,'');
 box('Passive return icon horizontal stem','controls',panel,[.086,-.036,.0088],[.014,.0017,.0004],'paper');box('Passive return icon upright','controls',panel,[.092,-.0335,.0088],[.0017,.005,.0004],'paper');for(const a of [-1,1]){const o=box('Passive return icon arrow branch '+a,'controls',panel,[.0805,-.036+a*.0017,.0088],[.005,.0017,.0004],'paper');o.rotation.z=a*Math.PI/4}
 for(const [i,t] of ['R','T','H'].entries())key('parameter '+t,.024,.006-i*.016,.023,.012,t);
 key('delay',-.090,-.032,.022,.012,'D');
 // Passive printed step graphic and unlit red indicator dots, no values.
 const graph=[[-.071,-.033],[-.060,-.033],[-.051,-.021],[-.041,-.021],[-.031,-.021],[-.022,-.009],[-.012,-.009],[-.004,-.009],[-.004,.003],[.005,.003]];
 for(let i=0;i<graph.length;i++){
  const [x,y]=graph[i];disk('Unlit documentary step marker '+i,'controls',panel,[x,y,.0065],.0021,.0008,'red','z',16);
  if(i>0){const [ax,ay]=graph[i-1];const v=new T.Vector2(x-ax,y-ay),o=box('Passive printed step segment '+i,'controls',panel,[(x+ax)/2,(y+ay)/2,.0062],[v.length(),.0014,.0003],'shadow');o.rotation.z=Math.atan2(v.y,v.x)}
 }
 const rocker=group('Unlit inactive green source switch',base,[.131,.081,.254]);
 box('Passive black green switch mounting rim','controls',rocker,[0,0,.003],[.027,.032,.006],'deep',.002);
 box('Unlit green rocker body','controls',rocker,[0,0,.007],[.018,.024,.004],'green',.002);
 label('Passive rocker identity','controls',rocker,[0,.006,.0091],.012,.006,['I'],'#dce5d9','#39775a');
 label('Passive rocker off mark','controls',rocker,[0,-.006,.0091],.012,.006,['O'],'#dce5d9','#39775a');
 // Font texture content is native source authoring; the same metadata feeds offline visual rendering.
 function paint(){for(const o of labels){const a=o.userData.label,c=document.createElement('canvas');c.width=640;c.height=Math.round(640*a.h/a.w);const g=c.getContext('2d');g.fillStyle=a.bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=a.ink;g.textAlign='center';g.textBaseline='middle';let n=Math.floor(.78*c.height/a.lines.length);for(;n>=6;n--){g.font='700 '+n+'px "Twentieth Century"';if(a.lines.every(x=>g.measureText(x).width<=.91*c.width))break}g.font='700 '+n+'px "Twentieth Century"';for(let i=0;i<a.lines.length;i++)g.fillText(a.lines[i],c.width/2,c.height*(i+.5)/a.lines.length);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;o.material=new T.MeshBasicMaterial({name:'documentary source physical legend',map:tex});}}
 function apply(p){if(!p||Object.keys(p).length!==2||!Object.keys(zero).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1)||p.tray>0&&p.tray<1&&p.door!==1)throw Error('Invalid dry documentary pose');const d=doorPose(p.door);door.position.set(0,d.y,d.z);door.rotation.x=d.angle;for(const o of links)o.rotation.x=d.theta;const q=trayPose(p.tray);tray.position.set(0,q.y,D.shelfZ);tray.rotation.y=q.angle;root.updateMatrixWorld(true)}
 apply(zero);return {root,owners,parts,labels,glazing,door,links,tray,shelf,backing,handle,collar,access,supports,apply,paint};
}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let q=h.object,visible=true;while(q){if(!q.visible){visible=false;break}if(q===root)break;q=q.parent}if(visible&&q===root)return h}return null}
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!(doc&&root&&parent&&section&&frame&&canvas&&label&&root.tagName==='ARTICLE'&&section.tagName==='SECTION'&&frame.tagName==='DIV'&&canvas.tagName==='CANVAS'&&label.tagName==='SPAN'&&root.id==='vul-doc-root'&&section.id==='vul-doc-section'&&frame.id==='vul-doc-frame'&&canvas.id==='vul-doc-canvas'&&label.id==='vul-doc-label'&&root.parentElement===parent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame&&[root,parent,section,frame,canvas,label].every(x=>x.ownerDocument===doc&&x.isConnected&&x.getRootNode()===doc)&&[root,section,frame,canvas,label].every(x=>doc.getElementById(x.id)===x));}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==7)return false;const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',tray:'BUTTON',views:'DIV',status:'P',part:'P'};for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='vul-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(views,v.dataset.view)&&v.id==='vul-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(views).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;}
