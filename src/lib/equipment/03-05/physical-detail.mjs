// Photo-informed dry documentary Savannah S100, metres. No measured serial CAD or process functions.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const PINS=Object.freeze({
 direct:{url:'/equipment/03-05/savannah-s100.glb',bytes:330092,sha:'014f130bee306f5eca7e26eb98d654d8450f79350c3753a8896e90261746252f'},
 history:{url:'/simulations/crystal-palace/working-models/03-05.glb.gz',bytes:104393,sha:'7aa0b62d1d33cae2d90b8fdd62850f507c3733bcbaa115ff729054c2c15e4475',rawBytes:305548,rawSha:'fee021a593a2b66201ea2e522571fec4e188abe89a90bf52d4ec8488e50af741'}
});
export const SOURCE=Object.freeze({facility:'https://www.nanogune.eu/en/nanogune-at-a-glance/facilities-equipment/equipment/ald-cambridge-nanotech-savannah-s100',photo:'https://www.nanogune.eu/sites/default/files/ALD%2520-%2520Cambridge%2520NanoTech%2520Savannah%2520S100-2.JPG',manual:'https://tanglab.hku.hk/wp-content/uploads/2023/09/Savannah_ALD_User_Manual_2007.pdf',northwestern:'https://bpb-us-e1.wpmucdn.com/sites/northwestern.edu/dist/f/666/files/2023/03/ALD-Savana-S100-Cook.pdf',relatedLater:'https://efds.org/wp-content/uploads/2020/11/Savannah-G2-product-sheet_2019.pdf'});
export const D=Object.freeze({cx:-.18,width:.485,depth:.493,deck:.8625,reactorZ:0,guardR:.176,wire:.0016,parkX:.090,parkY:.630,parkZ:0,hingeY:.943,hingeZ:-.136,doorX:-.408,doorZ:.2515});
export const zero=Object.freeze({guard:0,lid:0,door:0});
export const descriptions=Object.freeze({cabinet:'Observed satin cabinet and rounded deck lip. Older donor nominal scale retained; detailed sheet dimensions inferred.',door:'Observed front service door, vertical hinge and recessed circular pull. Inert documentary opening; not a real service procedure.',rear:'Observed case and vent morphology; passive blank geometry only.',guard:'Observed removable wire cage, source manual p18. Dry visual motion only, approximate shape and support dimensions.',parking:'Side parking hook documented in manual p18; reconstructed support and nominal geometry are illustrative.',reactor:'Observed circular chamber stack, manual p13; reconstructed nominal geometry, no vacuum, thermal or physical process claim.',seat:'Observed concentric rim and black seal; model recesses are blind passive geometry, not functional plumbing.',lid:'Observed polished lid, twin rear hinges and front grip; dry hinge geometry only.',hinge:'Observed twin rear hinge morphology, representative pin/leaf geometry.',reference:'Passive source-linked documentary plaque, not an actual fitted serial label.'});
const p={steel:[0xb8bdbb,.30,.76],bright:[0xd6d9d4,.24,.82],satin:[0xa3aaa6,.44,.68],dark:[0x343936,.60,.25],black:[0x202421,.75,.05],rubber:[0x262927,.91,.02],yellow:[0xe5bc42,.64,.06],ink:[0x292d29,.70,.02],paper:[0xe9e4d6,.65,.02]};
export const views=Object.freeze({
 overview:{p:[1.27,1.20,1.8],t:[-.10,.46,0],span:1.30},
 front:{p:[-.18,.53,2.2],t:[-.18,.53,0],span:1.13},
 side:{p:[2.1,.59,0],t:[-.14,.55,0],span:1.18},
 rear:{p:[-1.28,1.10,-1.82],t:[-.18,.52,0],span:1.20},
 deck:{p:[.43,1.51,.74],t:[-.15,.88,0],span:.61},
 guard:{p:[.46,1.29,.85],t:[-.16,.94,0],span:.50},
 parking:{p:[.93,.91,.73],t:[.09,.65,0],span:.53},
 chamber:{p:[.30,1.35,.65],t:[-.18,.965,0],span:.44},
 hinge:{p:[.29,1.22,-.55],t:[-.18,.945,-.125],span:.33},
 door:{p:[.48,.67,.99],t:[-.21,.49,.245],span:.81}
});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q}
export function guardPose(t){
 if(!Number.isFinite(t)||t<0||t>1)throw Error('Invalid cage pose');
 // Lift clear of the closed reactor, translate clear of cabinet, rotate outward, then lower onto the side hook.
 const start=[D.cx,D.deck,0],lift=1.23,wide=.28,stop=[D.parkX,D.parkY,D.parkZ];
 const lerp=(a,b,k)=>a+(b-a)*k;
 if(t<=.23)return {position:[start[0],lerp(start[1],lift,t/.23),0],angle:0};
 if(t<=.46)return {position:[lerp(start[0],wide,(t-.23)/.23),lift,0],angle:0};
 if(t<=.63)return {position:[wide,lift,0],angle:-Math.PI/2*(t-.46)/.17};
 if(t<=.80)return {position:[wide,lerp(lift,stop[1]+.025,(t-.63)/.17),0],angle:-Math.PI/2};
 if(t<=.94)return {position:[lerp(wide,stop[0],(t-.80)/.14),stop[1]+.025,0],angle:-Math.PI/2};
 return {position:[stop[0],lerp(stop[1]+.025,stop[1],(t-.94)/.06),stop[2]],angle:-Math.PI/2};
}
export function createPhysical(){
 const root=new T.Group();root.name='Savannah S100 photo-informed dry documentary';
 const owners=new Map(),parts=[],labels=[];
 const mats=Object.fromEntries(Object.entries(p).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const group=(n,parent=root,at=[0,0,0])=>{const o=new T.Group();o.name=n;o.position.set(...at);parent.add(o);return o};
 const mesh=(n,k,g,parent,at=[0,0,0],mat='steel')=>{const o=new T.Mesh(g,mats[mat]);o.name=n;o.userData.part=k;o.position.set(...at);parent.add(o);owners.set(o,k);parts.push(o);return o};
 const box=(n,k,g,at,dim,mat='steel',r=0)=>mesh(n,k,r?new RoundedBoxGeometry(...dim,2,Math.min(r,...dim.map(x=>x*.45))):new T.BoxGeometry(...dim),g,at,mat);
 function disk(n,k,g,at,r,h,mat='steel',axis='y',seg=64){const o=mesh(n,k,new T.CylinderGeometry(r,r,h,seg),g,at,mat);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
 function ring(n,k,g,at,R,r,h,mat='steel',axis='y',seg=48){const a=new T.Shape();a.absarc(0,0,R,0,Math.PI*2,false);const b=new T.Path();b.absarc(0,0,r,0,Math.PI*2,true);a.holes.push(b);const geo=new T.ExtrudeGeometry(a,{curveSegments:seg,depth:h,bevelEnabled:false});geo.translate(0,0,-h/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function perforatedSeat(n,k,g,at){const a=new T.Shape();a.absarc(0,0,.097,0,Math.PI*2,false);for(const [x,r] of [[0,.063],[-.080,.010],[.080,.010]]){const b=new T.Path();b.absarc(x,0,r,0,Math.PI*2,true);a.holes.push(b)}const geo=new T.ExtrudeGeometry(a,{curveSegments:48,depth:.010,bevelEnabled:false});geo.translate(0,0,-.005);const o=mesh(n,k,geo,g,at,'steel');o.rotation.x=-Math.PI/2;return o}
 function rod(n,k,g,a,b,r,mat='steel',seg=24){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(n,k,new T.CylinderGeometry(r,r,v.length(),seg),g,new T.Vector3(...a).addScaledVector(v,.5).toArray(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function tube(n,k,g,points,r,mat='steel',closed=false){const path=new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x)),closed,'centripetal');return mesh(n,k,new T.TubeGeometry(path,Math.max(24,points.length*10),r,12,closed),g,[0,0,0],mat)}
 function hoop(n,k,g,at,R,r,mat='bright',axis='y'){const o=mesh(n,k,new T.TorusGeometry(R,r,12,96),g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function screw(n,k,g,at,axis='z',r=.003){return disk(n,k,g,at,r,.0018,'bright',axis,6)}
 function label(n,k,g,at,w,h,lines,ink='#292d29',bg='#e5bc42',axis='z'){const o=mesh(n,k,new T.PlaneGeometry(w,h),g,at,'yellow');if(axis==='y')o.rotation.x=-Math.PI/2;o.userData.label={lines,ink,bg,w,h};labels.push(o);return o}
 const cab=group('Cabinet',root,[D.cx,0,0]);
 // Genuine sheet envelope, no solid volume behind the opening.
 box('Floor-seated recessed plinth','cabinet',cab,[0,.024,0],[.463,.048,.471],'dark',.004);
 for(const x of [-.2325,.2325]){
  if(x<0)box('Satin side sheet '+x,'cabinet',cab,[x,.438,-.006],[.020,.780,.481],'satin',.003);
  else {box('Right side lower sheet','cabinet',cab,[x,.1025,-.006],[.020,.109,.481],'satin');box('Right side upper sheet','cabinet',cab,[x,.5855,-.006],[.020,.485,.481],'satin');box('Right side rear vent return','cabinet',cab,[x,.25,-.1855],[.020,.186,.122],'satin');box('Right side front vent return','cabinet',cab,[x,.25,.1575],[.020,.186,.154],'satin');}
  for(const z of [-.227,.227])box('Folded side supporting return '+x+':'+z,'cabinet',cab,[Math.sign(x)*.2135,.438,z],[.020,.780,.026],'steel');
 }
 box('Cabinet base return','cabinet',cab,[0,.059,0],[.445,.022,.470],'steel');
 const rearShape=new T.Shape();rearShape.moveTo(-.2225,-.390);rearShape.lineTo(.2225,-.390);rearShape.lineTo(.2225,.390);rearShape.lineTo(-.2225,.390);rearShape.closePath();
 for(let col=0;col<11;col++)for(let row=0;row<3;row++){const x=-.194+.030*col,y=.105+.035*row-.438,q=new T.Path();q.moveTo(x-.010,y-.0045);q.lineTo(x-.010,y+.0045);q.lineTo(x+.010,y+.0045);q.lineTo(x+.010,y-.0045);q.closePath();rearShape.holes.push(q)}
 const rearGeo=new T.ExtrudeGeometry(rearShape,{depth:.021,bevelEnabled:false,curveSegments:1});rearGeo.translate(0,0,-.0105);mesh('Rear satin casing with 33 exact inherited low vent openings','rear',rearGeo,cab,[0,.438,-.236],'satin');
 box('Rear passive dark recessed vent backing','rear',cab,[-.044,.140,-.222],[.322,.099,.009],'dark');
 box('Rounded polished top/deck edge','cabinet',cab,[0,.845,0],[D.width,.035,D.depth],'bright',.013);
 for(const y of [.077,.806])box('Front aperture transverse rail '+y,'cabinet',cab,[0,y,.231],[.448,.025,.025],'steel',.002);
 for(const x of [-.224,.224])box('Front aperture upright '+x,'cabinet',cab,[x,.442,.231],[.025,.704,.025],'steel',.002);
 for(const y of [.100,.786])box('Fixed door perimeter stop '+y,'cabinet',cab,[0,y,.2485],[.430,.012,.010],'dark');
 box('Fixed right-hand door stop','cabinet',cab,[.205,.443,.2485],[.012,.696,.010],'dark');
 // Passive inferred internal rack/supports; no hidden service routing, chemical vessels or operating equipment.
 box('Inferred grounded interior tray','cabinet',cab,[0,.118,-.009],[.414,.018,.415],'satin');
 for(const x of [-.194,.194])box('Interior tray support '+x,'cabinet',cab,[x,.092,-.009],[.020,.034,.415],'dark');
 box('Passive lower interior enclosure','cabinet',cab,[-.085,.205,-.050],[.174,.156,.238],'dark',.006);
 box('Passive blank enclosure face','cabinet',cab,[-.085,.205,.071],[.166,.148,.004],'satin',.002);
 for(const x of [-.152,-.018])for(const y of [.145,.265])screw('Enclosure attached fastener '+x+':'+y,'cabinet',cab,[x,y,.0739]);
 box('Inferred interior side support rail','cabinet',cab,[.203,.483,-.047],[.041,.036,.326],'steel');
 box('Inferred passive side panel enclosure','cabinet',cab,[.157,.568,-.047],[.070,.134,.250],'dark',.004);
 box('Inferred passive side cover','cabinet',cab,[.1185,.568,-.047],[.007,.126,.242],'satin');
 // Rear visible slotted panel and side blind vent, physically attached.
 // 11 columns × 3 low rear slots follow the exact inherited model's coordinates; no unverified continuous taller vent.
 for(const x of [-.204,.204])for(const y of [.104,.438,.770])screw('Rear sheet screw '+x+':'+y,'rear',cab,[x,y,-.2479]);
 const side=group('Observed side vent',cab,[.243,.25,-.022]);side.rotation.y=Math.PI/2;
 box('Side vent blind recessed backing','rear',side,[0,0,-.019],[.205,.186,.004],'dark',.001);
 for(let i=0;i<11;i++)box('Side vent horizontal relief '+i,'rear',side,[0,-.080+i*.016,.0025],[.211,.007,.005],'satin',.001);
 for(const x of [-.097,.097])for(const y of [-.085,.085])screw('Side vent retaining screw '+x+':'+y,'rear',side,[x,y,.0029]);
 // Left vertical piano hinge with interleaved real knuckles and moving front access door.
 const door=group('Dry documentary access door',root,[D.doorX,.443,D.doorZ]);
 const doorX=.225,doorW=.432,doorH=.706;
 const ds=new T.Shape(),hx=doorW/2,hy=doorH/2,rr=.003;ds.moveTo(-hx+rr,-hy);ds.lineTo(hx-rr,-hy);ds.quadraticCurveTo(hx,-hy,hx,-hy+rr);ds.lineTo(hx,hy-rr);ds.quadraticCurveTo(hx,hy,hx-rr,hy);ds.lineTo(-hx+rr,hy);ds.quadraticCurveTo(-hx,hy,-hx,hy-rr);ds.lineTo(-hx,-hy+rr);ds.quadraticCurveTo(-hx,-hy,-hx+rr,-hy);const hole=new T.Path();hole.absarc(.373-doorX,.118,.0195,0,2*Math.PI,true);ds.holes.push(hole);const dg=new T.ExtrudeGeometry(ds,{depth:.012,bevelEnabled:false,curveSegments:48});dg.translate(0,0,-.006);
 const sideDoor=mesh('Inset satin access door with true circular opening','door',dg,door,[doorX,0,.008],'satin');sideDoor.userData.action='door';
 box('Moving interior door stiffener upper','door',door,[doorX,.315,.000],[.404,.014,.004],'steel');
 box('Moving interior door stiffener lower','door',door,[doorX,-.315,.000],[.404,.014,.004],'steel');
 for(let i=0;i<31;i++){const y=-.326+i*.0215,ad=i%2===0?cab:door,at=i%2===0?[D.doorX-D.cx,.443+y,D.doorZ]:[0,y,0];ring('Piano hinge alternating knuckle '+i,'door',ad,at,.005,.0025,.020,'bright','y',20);
  if(i%2===0)box('Fixed hinge leaf '+i,'door',cab,[D.doorX-D.cx-.005,.443+y,D.doorZ-.004],[.010,.019,.008],'steel');
  else box('Moving hinge leaf '+i,'door',door,[.0115,y,.004],[.017,.019,.006],'steel');
 }
 rod('Continuous hinge pin','door',cab,[D.doorX-D.cx,.103,D.doorZ],[D.doorX-D.cx,.783,D.doorZ],.0024,'bright');
 // Recessed black pull: annular face, recessed well and lower finger grip.
 const pull=group('Circular recessed door pull',door,[.373,.118,.014]);
 const identity=mesh('Exact inherited documentary front identity','reference',new T.PlaneGeometry(.166,.039),door,[.297,.299,.0142],'paper');identity.material=new T.MeshBasicMaterial({name:'unbound source identity',transparent:true,opacity:0});
 function attachIdentity(history){const n=history?.children?.[163],map=n?.material?.map;if(!n?.isMesh||n.userData.benchMeshIndex!==163||!n.material.isMeshBasicMaterial||n.material.transparent!==true||map?.image?.width!==720||map.image.height!==135)throw Error('Exact original documentary identity absent');for(const k of ['position','normal','uv','index']){const a=k==='index'?identity.geometry.index:identity.geometry.attributes[k],b=k==='index'?n.geometry.index:n.geometry.attributes[k];if(!b||a.count!==b.count||a.itemSize!==b.itemSize||a.array.length!==b.array.length||!a.array.every((v,i)=>Object.is(v,b.array[i])))throw Error('Original documentary identity geometry mismatch');}identity.material=n.material;return identity;}
 const p0=ring('Observed recessed circular black pull rim','door',pull,[0,0,.0015],.026,.019,.003,'black','z');p0.userData.action='door';
 const cup=[new T.Vector2(.0192,0),new T.Vector2(.0185,-.004),new T.Vector2(.017,-.009),new T.Vector2(0,-.009)];const cupMesh=mesh('Dark recessed circular pull well','door',new T.LatheGeometry(cup,64),pull,[0,0,0],'dark');cupMesh.rotation.x=Math.PI/2;disk('Recessed circular pull backing','door',pull,[0,0,-.0097],.018,.0014,'black','z');
 const p1=box('Black recessed finger relief','door',pull,[0,-.004,-.004],[.035,.006,.006],'black',.003);p1.userData.action='door';
 // Exact model deck supports and passive circular reactor stack.
 const fixed=group('Reactor fixed assembly',root,[D.cx,D.deck,D.reactorZ]);
 disk('Fixed mounting base plate','reactor',fixed,[0,.006,0],.128,.012,'steel');
 disk('Fixed lower reactor wall','reactor',fixed,[0,.026,0],.112,.028,'satin');
 ring('Fixed raised outer concentric rim','reactor',fixed,[0,.052,0],.121,.097,.024,'bright');
 disk('Blind central support floor','seat',fixed,[0,.039,0],.0968,.002,'steel');
 perforatedSeat('Fixed inner seat annulus with genuine blind socket openings','seat',fixed,[0,.050,0]);
 disk('Central recessed passive plate','seat',fixed,[0,.042,0],.0628,.004,'bright');
 for(const x of [-.080,.080]){ring('Blind recessed circular socket rim '+x,'seat',fixed,[x,.056,0],.0135,.008,.002,'dark','y',32);disk('Blind socket bottom '+x,'seat',fixed,[x,.0425,0],.0098,.005,'black','y',32)}
 ring('Seal groove outer shoulder','seat',fixed,[0,.0655,0],.116,.109,.003,'bright');
 ring('Seal inner shoulder','seat',fixed,[0,.0655,0],.104,.098,.003,'bright');
 hoop('Black seated gasket witness','seat',fixed,[0,.0665,0],.1065,.0025,'rubber');
 // Fixed circular lid seat datum world y=.932, rotating plate underside closes on it without penetration.
 ring('Lid recessed supporting seat','seat',fixed,[0,.06675,0],.120,.1165,.0055,'steel');
 const lid=group('Dry hinged circular lid',root,[D.cx,D.hingeY,D.hingeZ]);
 const lcy=.932-D.hingeY, lcz=-D.hingeZ;
 const lidDisk=disk('Polished circular lid underside','lid',lid,[0,lcy+.003,lcz],.117,.006,'bright');lidDisk.userData.action='lid';
 disk('Polished circular lid top plate','lid',lid,[0,lcy+.009,lcz],.119,.006,'steel');
 ring('Lid rim lip','lid',lid,[0,lcy+.003,lcz],.119,.117,.006,'bright');
 // Hinge axis is X, fixed brackets and moving bushings straddle opposite sides.
 for(const x of [-.062,.062]){
  box('Fixed hinge foot '+x,'hinge',fixed,[x,.009,-.138],[.034,.018,.026],'steel',.002);
  for(const s of [-1,1]){
   box('Fixed hinge cheek '+x+':'+s,'hinge',fixed,[x+s*.014,.0455,-.136],[.008,.055,.020],'steel',.002);
   ring('Fixed hinge cheek pin boss '+x+':'+s,'hinge',fixed,[x+s*.014,D.hingeY-D.deck,-.136],.012,.0042,.008,'steel','x',28);
  }
  rod('Fixed coaxial hinge pin '+x,'hinge',fixed,[x-.019,D.hingeY-D.deck,-.136],[x+.019,D.hingeY-D.deck,-.136],.0041,'bright');
  ring('Moving hinge central bushing '+x,'hinge',lid,[x,0,0],.010,.0043,.017,'bright','x',28);
  const o=box('Moving lid hinge leaf '+x,'hinge',lid,[x,-.003,.021],[.016,.006,.030],'steel',.002);o.userData.action='lid';
 }
 // Rounded front handle with mechanical two-foot contact on lid top.
 for(const x of [-.050,.050])disk('Grip mounting collar '+x,'lid',lid,[x,lcy+.013,.213],.009,.002,'steel','y',32);
 const grip=tube('Front rounded U-shaped handle','lid',lid,[[-.050,lcy+.014,.213],[-.050,lcy+.035,.213],[-.044,lcy+.045,.216],[.044,lcy+.045,.216],[.050,lcy+.035,.213],[.050,lcy+.014,.213]],.005,'bright');grip.userData.action='lid';
 const g0=rod('Dark grip sleeve','lid',lid,[-.035,lcy+.045,.216],[.035,lcy+.045,.216],.007,'black');g0.userData.action='lid';
 // Deck maintenance fasteners and source-linked passive caution plaque, no operating instructions.
 for(const x of [-.191,.191])for(const z of [-.176,.176])screw('Deck retaining fastener '+x+':'+z,'cabinet',cab,[x,.8633,z],'y',.004);
 box('Seated caution plate backing','reference',cab,[-.167,.863,.170],[.080,.001,.051],'yellow');
 label('Documentary caution surface legend','reference',cab,[-.167,.8636,.170],.078,.049,['CAUTION','SURFACE'],'#292d29','#e5bc42','y');
 // Source manual p18: removable wire heat shield, same rigid object in both positions.
 const guard=group('Removable domed documentary wire cage',root,[D.cx,D.deck,0]);
 const rings=[[.009,.176],[.043,.176],[.079,.176],[.111,.151],[.136,.106],[.151,.066],[.158,.030]];
 for(const [i,[y,r]] of rings.entries()){const o=hoop('Guard concentric wire hoop '+i,'guard',guard,[0,y,0],r,D.wire);o.userData.action='guard'}
 for(let i=0;i<10;i++){const a=2*Math.PI*i/10,pts=rings.map(([y,r])=>[r*Math.sin(a),y,r*Math.cos(a)]);const o=tube('Curved radial guard rib '+i,'guard',guard,pts,D.wire,'bright');o.userData.action='guard'}
 // Four continuous foot loops (actual lowest tube point touches deck); exact posed support witness.
 for(const i of [1,4,6,9]){const a=2*Math.PI*i/10,x=.168*Math.sin(a),z=.168*Math.cos(a),o=hoop('Guard lower supporting foot '+i,'guard',guard,[x,.0076,z],.006,.0016,'bright','y');o.rotation.set(0,a,0);o.userData.action='guard'}
 // Documentary parking loop on the same cage, supported by the side hook rather than the wire hoop itself.
 for(const z of [-.009,.009])rod('Guard parking loop welded end '+z,'guard',guard,[-.1756,.009,z],[-.158,.009,z],.0016,'bright');
 const strap=box('Guard parking loop flat supporting bridge','guard',guard,[-.158,.009,0],[.004,.0032,.0212],'bright');strap.userData.action='guard';
 // Match actual Float32 source contact faces rather than nominal rounded half-dimensions.
 const supportY=D.parkY+.158-Math.fround(.002)-Math.fround(.004)-1e-12;
 box('Side hook mounting pad','parking',root,[D.cx+D.width/2+.003,.793,0],[.006,.045,.032],'steel',.002);
 rod('Side parking hook retaining lower support','parking',root,[D.cx+D.width/2+.006,supportY,0],[D.parkX+.023,supportY,0],.004,'steel');
 rod('Side hook retaining outer tip','parking',root,[D.parkX+.023,supportY,0],[D.parkX+.023,supportY+.018,0],.004,'bright');
 function apply(q){
  if(!q||Object.keys(q).length!==3||!['guard','lid','door'].every(k=>Object.hasOwn(q,k)&&Number.isFinite(q[k])&&q[k]>=0&&q[k]<=1)||q.lid!==0&&q.guard!==1)throw Error('Invalid documentary pose');
  const v=guardPose(q.guard);guard.position.fromArray(v.position);guard.rotation.z=v.angle;lid.rotation.x=-1.35*q.lid;door.rotation.y=-1.50*q.door;Object.assign(state,q);root.updateMatrixWorld(true);
 }
 function paint(){if(typeof document==='undefined')return;for(const o of labels){const {lines,ink,bg,w,h}=o.userData.label,cv=document.createElement('canvas');cv.width=640;cv.height=Math.round(640*h/w);const c=cv.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,cv.width,cv.height);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';let size=Math.floor(.78*cv.height/lines.length);for(;size>=6;size--){c.font='700 '+size+'px "Twentieth Century"';if(lines.every(s=>c.measureText(s).width<=.91*cv.width))break}lines.forEach((s,i)=>c.fillText(s,cv.width/2,cv.height*(i+.5)/lines.length));const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;o.material=new T.MeshBasicMaterial({map,name:'documentary caution legend'});}}
 const state={...zero};apply(state);
 return {root,owners,parts,labels,guard,lid,door,fixed,apply,state,paint,attachIdentity,metrics:()=>({meshes:parts.length,triangles:parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),labels:labels.length,measured:false})};
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{for(let o=h.object;o;o=o.parent){if(!o.visible)return false;if(o===root)return true}return false})}

// Exact current documentary DOM ancestry: an attached former canvas or replaced label is not this station.
export function currentPhysicalOwner(doc,root,rootParent,section,frame,canvas,label){
 try{
  const specs=[[root,'sav-doc-root','ARTICLE'],[frame,'sav-doc-frame','DIV'],[canvas,'sav-doc-canvas','CANVAS'],[label,'sav-doc-label','SPAN']];
  if(!doc||!rootParent||!section||section.tagName!=='SECTION')return false;
  if(!specs.every(([o,id,tag])=>o&&o.id===id&&o.tagName===tag&&doc.getElementById(id)===o))return false;
  if(![rootParent,root,section,frame,canvas,label].every(o=>o.ownerDocument===doc&&o.isConnected===true&&o.getRootNode()===doc))return false;
  return root.parentElement===rootParent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame;
 }catch{return false}
}

export function currentPhysicalControl(doc,root,node){
 try{
  if(!node||node.ownerDocument!==doc||node.getRootNode()!==doc||node.isConnected!==true||!root.contains(node))return false;
  const tags={'sav-doc-asset':'SELECT','sav-doc-labels':'INPUT','sav-doc-guard':'BUTTON','sav-doc-lid':'BUTTON','sav-doc-door':'BUTTON'};
  if(node.id)return Object.hasOwn(tags,node.id)&&node.tagName===tags[node.id]&&doc.getElementById(node.id)===node;
  const views=doc.getElementById('sav-doc-views');return node.tagName==='BUTTON'&&node.parentElement===views&&views?.ownerDocument===doc&&root.contains(views);
 }catch{return false}
}

export function currentStationControls(doc,root,section,records,viewButtons){
 try{
  const specs={asset:'SELECT',labels:'INPUT',guard:'BUTTON',lid:'BUTTON',door:'BUTTON',views:'DIV',status:'P',part:'P'},names=Object.keys(specs);
  if(!records||Object.keys(records).length!==names.length||!Array.isArray(viewButtons))return false;
  for(const id of names){const o=records[id],full='sav-doc-'+id;if(!o||o.id!==full||o.tagName!==specs[id]||doc.getElementById(full)!==o||o.ownerDocument!==doc||o.getRootNode()!==doc||o.isConnected!==true||!section.contains(o)||!root.contains(o))return false}
  const sourceViews=Object.keys(views),group=records.views,current=Array.from(group.children);
  return current.length===sourceViews.length&&viewButtons.length===sourceViews.length&&current.every((o,i)=>o===viewButtons[i]&&o.dataset.view===sourceViews[i]&&currentPhysicalControl(doc,root,o));
 }catch{return false}
}
