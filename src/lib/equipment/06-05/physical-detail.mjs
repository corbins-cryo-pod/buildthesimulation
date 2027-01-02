import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-05/ne200.glb',bytes:505552,sha:'96baa8bc8b985d6a61f1b211a5c05e1d1cc2cd3440a7eb9869bcb8422fe14dcb'},history:{url:'/simulations/crystal-palace/working-models/06-05.glb.gz',bytes:32281,sha:'2e965ab08c5fbd16fd72925fb6ca564fca08efc80cea2976762b67b8f013cd82',rawBytes:99200,rawSha:'96755a2f8b700e2d6a8084d87e7c83e78d129adaece6452a5d2a20571a5ef799'}});
export const DIMENSIONS=Object.freeze({width:.77,height:1.04,depth:.675,drumDiameter:.10,drumLength:.15}); // OEM 2022 product family envelope and external drum silhouette only.
export const DOOR_ANGLE=-Math.PI*75/180,DRUM_ANGLE=Math.PI/2;
export const REST=Object.freeze({door:0,drum:0}),ACTIONS=Object.freeze(['door','drum']),HISTORY_CAMERA_OFFSET=Object.freeze([0,.72,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.7,1.42,2.1],target:[.08,.56,.24],height:1.68},front:{eye:[.15,.55,2.3],target:[.15,.55,.10],height:1.55},side:{eye:[2.3,.62,.15],target:[0,.55,.20],height:1.62},rear:{eye:[1.6,1.3,-2.1],target:[.14,.55,.08],height:1.55},
 instrument:{eye:[1.2,1.14,1.8],target:[0,.60,.14],height:1.13},door:{eye:[.85,1.16,1.6],target:[0,.64,.28],height:1.03},hinge:{eye:[.61,1.14,1.09],target:[.32,.954,.305],height:.24},controls:{eye:[.18,.63,1.35],target:[0,.154,.29],height:.74},
 chamber:{eye:[0,.64,.275],target:[0,.64,-.10],height:.56},drum:{eye:[.045,.808,.225],target:[0,.805,-.055],height:.30},support:{eye:[0,.55,.27],target:[0,.55,-.055],height:.40},ports:{eye:[1.24,.48,.26],target:[.38,.272,-.05],height:.40},beacon:{eye:[.56,1.37,.52],target:[.155,1.014,-.189],height:.23},rearDetail:{eye:[.75,.58,-1.36],target:[0,.40,-.332],height:.55}
});
export const PARTS=Object.freeze({base:'Grounded metallic lower cabinet and sloping fascia enclosure.',shell:'Fixed gray and light silver structural cabinet; true side apertures and fixed panes.',door:'Same retained top-hinged documentary access pane and passive handle; inferred unpowered opening angle, not safety logic.',hinge:'Stationary pins and fixed true hollow sleeves, captured moving sleeve and leaf.',controls:'Inactive, blank touchscreen and passive exterior cap silhouettes; no function or settings.',drum:'Same captured nominal external 100 mm diameter by 150 mm cylinder with inert hand orientation only; no operating speed or driven process.',collectorSupport:'Fixed source-informed mechanical silhouettes and bearing supports, not a functional assembly schematic.',support:'Visible pale fixed documentary support silhouettes, blind capped nonfunctional geometry.',ports:'Passive exterior side connector reliefs, closed without wiring, supplied functions unknown.',beacon:'Unlit amber external dome and stationary base.',plaque:'Authored documentary text, not certified marking or operating instruction.'});
const MM=x=>x*.001;
const M={ivory:[0xd5d8db,.48,.08],ivoryEdge:[0xb4b9bd,.55,.14],photoSashGray:[0x82848a,.55,.14],photoLowerGray:[0x696d74,.48,.08],photoBeaconAmber:[0xd8a52a,.47,.12],graphite:[0x30363c,.55,.15],black:[0x24282c,.68,.10],rubber:[0x1e2022,.86,.02],blue:[0x326da8,.48,.12],blueDark:[0x245482,.53,.16],silver:[0xc8cdd0,.33,.69],satin:[0x9da5a9,.43,.64],steel:[0xb7bfc2,.35,.75],darkSteel:[0x657276,.48,.5],glass:[0x273e45,.32,.15],diamond:[0x859da1,.32,.35],coupon:[0xbda883,.56,.10],tile:[0x605646,.60,.12],film:[0x9daea9,.65,.05],panel:[0x24282b,.64,.16],red:[0xa82f38,.43,.08],teal:[0x456c73,.55,.18],cyan:[0x398fb0,.55,.05],navy:[0x252e45,.55,.08],cream:[0xddd9c8,.54,.04],amber:[0xbfa36a,.47,.12]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Inovenso NE200 July 2022 dry documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 mats.clear=new T.MeshStandardMaterial({name:'Smoked clear documentary access window',color:0xc1d1d2,roughness:.18,metalness:0,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide});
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
  const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q.map(MM))),false,'centripetal'),segments=Math.max(24,Math.min(640,pts.length*8)),N=10,src=new T.TubeGeometry(curve,segments,MM(r),N,false);
  // Exact source tube surface plus two closed end faces, with separate cap
  // normals. This ensures actual solid cable occupancy in indexed tests.
  const P=Array.from(src.attributes.position.array),Q=Array.from(src.attributes.normal.array),U=Array.from(src.attributes.uv.array),I=Array.from(src.index.array);
  for(const end of [0,1]){const c=curve.getPointAt(end),normal=curve.getTangentAt(end).normalize().multiplyScalar(end?1:-1),first=P.length/3;P.push(...c.toArray());Q.push(...normal.toArray());U.push(.5,.5);const ring=end?segments*(N+1):0;
   for(let k=0;k<N;k++){const v=new T.Vector3().fromBufferAttribute(src.attributes.position,ring+k);P.push(...v.toArray());Q.push(...normal.toArray());U.push(.5+.5*Math.cos(k*2*Math.PI/N),.5+.5*Math.sin(k*2*Math.PI/N))}
   for(let k=0;k<N;k++){const u=first+1+k,v=first+1+(k+1)%N,A=new T.Vector3(...P.slice(u*3,u*3+3)).sub(c),B=new T.Vector3(...P.slice(v*3,v*3+3)).sub(c);if(A.cross(B).dot(normal)>=0)I.push(first,u,v);else I.push(first,v,u)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return mesh(n,g,m,null,o,p,null,a)
 }

 // Nominal exterior envelope is from July 2022 manufacturer sheet; all local
 // cuts, depth, support and stroke are visual documentary reconstructions.
 const base=group('Grounded NE200 cabinet lower enclosure');parts.base=base;
 for(const x of [-331,331])for(const z of [-254,254])cyl('Grounded black rubber foot '+x+' '+z,'rubber',[x,10,z],24,20,'base',base);
 // The broad sloping lower housing is one solid profile, not a floating overlay.
 const lower=profile([[337.5,20],[-337.5,20],[-267.5,285],[337.5,285]]);
 extrude('Opaque continuous sloping lower cabinet','photoLowerGray',lower,754,[0,0,0],'base',base,'x'); // local x=-world z
 rounded('Continuous lower deck seated on cabinet','ivoryEdge',[0,290,-12],[756,632,10],12,'base',base,'y');
 for(const x of [-381,381])extrude('Fixed lower cabinet matching sloped side return '+x,'ivory',lower,8,[x,0,0],'base',base,'x');
 for(const x of [-240,240])for(const z of [-248,248])cyl('Seated lower chassis external screw '+x+' '+z,'steel',[x,295.15,z],3.1,.35,'base',base,'y');
 const shell=group('Fixed continuous upper shell and viewing apertures');parts.shell=shell;
 box('Fixed opaque rear upper steel cabinet','ivory',[0,630,-330],[764,674,15],'shell',shell);
 for(const side of [-1,1]){
  const s=plane(642,674,8);slot(s,75,-8,350,422);
  extrude('Fixed '+(side<0?'left':'right')+' silver side wall true window aperture','ivory',s,8,[side*381,630,-9],'shell',shell,'x');
  const tr=plane(350,422,0);slot(tr,0,0,334,406);
  extrude('Fixed seated smoked side window retaining gasket '+side,'graphite',tr,5,[side*381,622,-84],'shell',shell,'x');
  box('Fixed side smoked clear glass '+side,'clear',[side*381,622,-84],[3,406,334],'shell',shell);
  for(const z of [-295,281])box('Fixed side structural front rear jamb '+side+' '+z,'ivoryEdge',[side*369,630,z],[16,674,25],'shell',shell);
  for(const y of [322,925])for(const z of [-278,264])cyl('Seated exterior side cabinet screw '+side+' '+y+' '+z,'steel',[side*385.15,y,z],3,.35,'shell',shell,'x');
 }
 rounded('Nominal broad gray roof cover','photoSashGray',[0,980,-4],[770,667,26],10,'shell',shell,'y');
 box('Fixed upper front dark seam carrier','graphite',[0,950,284],[750,10,20],'shell',shell);
 box('Fixed lower front structural threshold','graphite',[0,303,284],[746,16,28],'shell',shell);
 for(const x of [-360,360])box('Fixed chamber lower side rail '+x,'ivoryEdge',[x,310,-3],[18,30,566],'shell',shell);
 for(const x of [-285,285])box('Fixed rear upper inner structural support '+x,'satin',[x,620,-314],[22,650,17],'shell',shell);
 // Inert lamp form inside roof: no light/emission state.
 box('Fixed upper documentary lamp cover','cream',[0,948,-125],[510,12,26],'shell',shell);
 for(const x of [-244,244])box('Fixed lamp seated bracket '+x,'graphite',[x,959,-125],[18,16,34],'shell',shell);
 const hinge=group('Stationary upper hinge shafts and mounting carriers');parts.hinge=hinge;
 const door=group('Same moving upper access sash',root,[0,955,302]);parts.door=door;
 const outer=plane(744,630,4);slot(outer,-14,19,540,422);
 extrude('Same gray front access frame with genuine viewing aperture','photoSashGray',outer,12,[0,-325,0],'door',door,'z','door');
 const trim=plane(540,422,0);slot(trim,0,0,524,406);
 extrude('Same captive front dark window retaining gasket','graphite',trim,8,[-14,-306,0],'door',door,'z','door');
 box('Same transparent front documentary window','clear',[-14,-306,0],[524,406,4],'door',door,'door');
 // True coaxial hollow sleeves and solid pins; separated in axial intervals.
 for(const x of [-319,319]){
  cyl('Fixed hinge pin '+x,'steel',[x,955,302],4,44,'hinge',hinge,'x');
  for(const dx of [-16,16]){
   annulus('Fixed hollow hinge barrel '+x+' '+dx,'graphite',[x+dx,955,302],8,4.2,10,'hinge',hinge,'x');
   box('Fixed hinge leaf to structural roof seam '+x+' '+dx,'graphite',[x+dx,966,302],[10,8,12],'hinge',hinge);
  }
  annulus('Same moving hollow hinge center sleeve '+x,'graphite',[x,0,0],8,4.2,18,'door',door,'x','door');
  box('Same moving hinge leaf seated in sash '+x,'graphite',[x,-12,0],[18,10,12],'door',door,'door');
  for(const dx of [-16,16])cyl('Fixed hinge leaf seated rivet '+x+' '+dx,'steel',[x+dx,966,308.15],2.6,.35,'hinge',hinge,'z');
  for(const dy of [-13,-20])cyl('Same moving hinge and sash visible rivet '+x+' '+dy,'steel',[x,dy,6.15],2.5,.35,'door',door,'z','door');
 }
 for(const x of [-316,316]){
  const handle=profile([[-6,-16],[-6,16],[-17,16],[-42,11],[-42,-11],[-17,-16]]);extrude('Same shaped passive black handle bracket '+x,'graphite',handle,30,[x,-610,0],'door',door,'x','door');
 }
 cyl('Same full width captured silver horizontal pull','steel',[0,-610,29],10.5,602,'door',door,'x','door');
 // Documentary warning strips use neutral text instead of copied certification marks.
 label('Moving front passive context upper',['DRY','DOCUMENTARY'],'#e9eee8','#356b99',[311,-195,6.15],81,47,door);
 label('Moving front passive context lower',['NO','POWER'],'#3a3327','#d3ba61',[311,-252,6.15],81,46,door);
 label('Moving front nominal model identity',['NE200'],'#22658a',null,[235,-45,6.15],155,25,door);
 // Inactive tilted fascia; its local +Z is outward and every cap sits on a
 // finite solid backing. No control is operable.
 const controls=group('Fixed tilted passive fascia',base,[0,151.5,305]);parts.controls=controls;controls.rotation.x=-Math.atan2(70,265);
 rounded('Fixed tilted metallic frontage','ivory',[0,0,0],[674,194,6],7,'controls',controls);
 rounded('Fixed touchscreen dark blue-gray backing frame','blueDark',[-162,3,5],[239,151,4],5,'controls',controls);
 rounded('Fixed inactive blank touchscreen glass','glass',[-162,3,8],[202,114,2],2,'controls',controls);
 for(const x of [-265,-59])for(const y of [-62,68])cyl('Seated inactive display bezel screw '+x+' '+y,'steel',[x,y,7.15],2,.4,'controls',controls,'z',null,24);
 for(const [i,x,m]of [[0,24,'amber'],[1,82,'teal'],[2,140,'red'],[3,198,'black']]){
  cyl('Fixed passive indicator retaining ring '+i,'darkSteel',[x,10,6],13,6,'controls',controls,'z');
  cyl('Passive nonfunctional control cap '+i,m,[x,10,12],9,6,'controls',controls,'z');
  label('Passive control documentation '+i,['OFF'],'#35474b',null,[x,-19,3.15],34,12,controls)
 }
 cyl('Fixed red cap yellow passive mounting disk','amber',[268,10,6],27,6,'controls',controls,'z');
 cyl('Fixed red cap seated dark stem','graphite',[268,10,13],14,8,'controls',controls,'z');
 cyl('Passive large red emergency-form silhouette','red',[268,10,23],23,12,'controls',controls,'z');
 label('Fascia documentary large cap context',['INACTIVE'],'#35474b',null,[268,-30,3.15],76,12,controls);
 label('Fascia front authorship documentary context',['INOVENSO  /  NE200'],'#3a515b',null,[176,76,3.15],236,15,controls);
 label('Fascia touchscreen inactive notice',['DISPLAY OFF'],'#d8e5e6',null,[-162,3,9.15],151,16,controls);
 // The source image shows an overhead cylindrical collector and a pale
 // lower support. The following external inert silhouettes omit feed,
 // nozzle bores, electric connections, actuation implementation and settings.
 const cs=group('Fixed inert collector silhouette supports');parts.collectorSupport=cs;
 box('Fixed collector overhead documentary cross support','graphite',[0,926,-55],[268,28,85],'collectorSupport',cs);
 for(const x of [-110,110])box('Fixed seated upper collector support post '+x,'graphite',[x,953.5,-55],[30,27,45],'collectorSupport',cs);
 for(const x of [-102,102]){
  const bore=profile([[-27,-22],[-17,-27],[17,-27],[27,-22],[27,107],[-27,107]]);hole(bore,0,0,10.2);
  extrude('Fixed true bored collector external support drop bracket '+x,'graphite',bore,24,[x,805,-55],'collectorSupport',cs,'x');
  annulus('Fixed exterior bored collar seat '+x,'darkSteel',[x+Math.sign(x)*13,805,-55],16,10.2,2,'collectorSupport',cs,'x');
 }
 const drum=group('Same retained inert external collector cylinder',root,[0,805,-55]);parts.drum=drum;
 cyl('Same passive captured axle left profile','steel',[-96,0,0],9.8,42,'drum',drum,'x','drum');
 cyl('Same passive captured axle right profile','steel',[96,0,0],9.8,42,'drum',drum,'x','drum');
 for(const x of [-118,118])cyl('Same passive retained axle end stop '+x,'steel',[x,0,0],13,2,'drum',drum,'x','drum');
 cyl('Same inert nominal 100 by 150 millimetre drum body','satin',[0,0,0],50,146,'drum',drum,'x','drum',96);
 for(const x of [-74,74])cyl('Same seated external drum end cap '+x,'steel',[x,0,0],50,2,'drum',drum,'x','drum',96);
 // Shallow passive index strip makes the same cylindrical body orientation
 // observable without suggesting spinning speed or a coating result.
 const marker=rounded('Same inert orientation index on collector external face','blueDark',[0,0,50.4],[76,3,1],.4,'drum',drum,'z','drum');
 label('Fixed collector housing documentary name',['INERT DRUM'],'#d6e1df',null,[0,926,-12.35],142,14,cs);
 const support=group('Fixed lower visible pale documentary support assembly');parts.support=support;
 box('Fixed pale mounting plinth','ivory',[0,309,-55],[436,28,280],'support',support);
 for(const x of [-147,147]){
  cyl('Fixed passive support post '+x,'steel',[x,422.5,-74],11,175,'support',support);
  cyl('Fixed passive post lower foot '+x,'satin',[x,329,-74],20,12,'support',support);
 }
 rounded('Fixed pale upper documentary support deck','ivory',[0,523,-55],[355,176,26],7,'support',support,'y');
 // A small capped inert lower silhouette is visible but deliberately has no
 // nozzle opening, feed geometry, process position or operational controls.
 rounded('Fixed dark inactive documentary block','graphite',[-33,544,-55],[123,88,16],4,'support',support,'y');
 rounded('Fixed pale visible capped silhouette housing','cream',[76,555.5,-55],[81,39,65],4,'support',support);
 box('Fixed closed flat documentary top cap','satin',[76,577.5,-55],[67,5,53],'support',support);
 label('Fixed support documentary text',['PASSIVE SUPPORT'],'#3a515b',null,[0,523,33.15],208,15,support);
 // The prominent right curved pale line is only a closed visual relief;
 // not an operative connection or routing specification.
 box('Fixed passive pale line upper mount','ivory',[348,550,-290],[28,20,22],'support',support);
 box('Fixed passive pale line lower mount','ivory',[306,307,45],[22,24,22],'support',support);
 tube('Fixed closed pale curved documentary relief','cream',[[348,550,-279],[348,548,-204],[348,518,-145],[335,456,-80],[314,390,26],[306,350,45],[306,319,45]],2.4,'support',support);
 const ports=group('Passive right exterior connector relief cluster');parts.ports=ports;
 rounded('Fixed right side connector mounting strip','satin',[385.6,263,-16],[430,45,1.2],3,'ports',ports,'x');
 for(const [i,z]of [-202,-140,-78,-16,46,108,170].entries()){
  cyl('Fixed closed exterior connector seating collar '+i,'darkSteel',[388.45,270,z],15,4.5,'ports',ports,'x');
  cyl('Fixed opaque exterior capped connector '+i,i===5?'blueDark':'steel',[394.45,270,z],10,7.5,'ports',ports,'x');
  cyl('Fixed closed connector visible external face '+i,'graphite',[398.55,270,z],5.5,.7,'ports',ports,'x');
 }
 // Upper side front aperture and rear cabinet are physically attached; no
 // invented interior service access, wiring or actual power control.
 const rear=group('Fixed documentary blank rear service face',shell);
 rounded('Fixed rear neutral service plate','ivoryEdge',[0,450,-337.55],[510,250,1.1],5,'shell',rear);
 for(const x of [-223,223])for(const y of [337,563])cyl('Rear neutral plate seated screw '+x+' '+y,'steel',[x,y,-338.25],3,.4,'shell',rear,'z');
 const grille=plane(282,100,4);for(let row=0;row<4;row++)for(let col=0;col<16;col++)hole(grille,-127.5+17*col,-30+20*row,4);
 extrude('Fixed rear passive perforated cover','satin',grille,2,[0,450,-339.1],'shell',rear);
 // Backing stays opaque: holes are genuine cover apertures, not an
 // active exhaust mechanism nor open access through the actual cabinet.
 label('Fixed rear neutral documentary context',['DOCUMENTARY  /  INACTIVE'],'#4f6167',null,[0,548,-338.15],244,16,rear,[0,Math.PI,0]);
 const beacon=group('Fixed unlit amber roof beacon');parts.beacon=beacon;
 cyl('Fixed beacon external steel mounting disk','steel',[155,997,-189],43,8,'beacon',beacon);
 cyl('Fixed beacon lower dark retaining ring','graphite',[155,1004,-189],39,6,'beacon',beacon);
 cyl('Fixed amber inactive beacon cylindrical housing','photoBeaconAmber',[155,1008,-189],31,2,'beacon',beacon);
 const dome=new T.SphereGeometry(MM(31),48,20,0,Math.PI*2,0,Math.PI/2);
 mesh('Fixed amber inactive beacon upper dome',dome,'photoBeaconAmber',[155,1009,-189],'beacon',beacon);
 let state={...REST};function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};door.rotation.x=DOOR_ANGLE*p.door;drum.rotation.x=DRUM_ANGLE*p.drum;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))&&(!p.drum||p.door===1)}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(!ACTIONS.includes(a))return null;const next={...p,[a]:1-p[a]};return poseValid(next,true)?next:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['chamber','drum','support'].includes(view)||pose.door===1):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=['chamber','drum','support'].includes(view)&&asset==='physical'?v.height:v.height*Math.max(1,1/aspect);const offset=asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];return {eye:v.eye.map((x,i)=>x+offset[i]),target:v.target.map((x,i)=>x+offset[i]),left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','ne200-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','ne200-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','ne200-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','ne200-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','ne200-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',drum:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='ne200-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='ne200-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
