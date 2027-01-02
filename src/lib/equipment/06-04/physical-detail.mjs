import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-04/form4-static.glb',bytes:84512,sha:'28621661b721aa264e3e508bf2bc1cdc38f4ed3679f252c497d5f56623475072'},history:{url:'/simulations/crystal-palace/working-models/06-04.glb.gz',bytes:34850,sha:'7036a9c26492331021d6e209e2d4d64229b27840fb8180d1a8777fcc65a96993',rawBytes:137580,rawSha:'a2a644212c3de2a8c74afdab737bc6054ea2fb7f40faecb2e66fcbb4986c7c02'}});
export const HISTORY_CAMERA_OFFSET=Object.freeze([0,.76,0]);
export const DIMENSIONS=Object.freeze({width:.398,height:.554,depth:.367,/* Accessory dimensions are inferred illustrative geometry only. */tankWidth:.310,tankDepth:.240,tankHeight:.060,platformWidth:.240,platformDepth:.150,platformHeight:.090,hoodPivotY:.520,hoodPivotZ:-.141,hoodIllustrativeAngle:Math.PI/2,platformIllustrativeTravel:.060});
export const REST=Object.freeze({hood:0,platform:0});
export const ACTIONS=Object.freeze(['hood','platform']);
export const VIEWS=Object.freeze({
 overview:{eye:[.90,.72,1.25],target:[.13,.39,0],height:1.05},
 front:{eye:[.13,.40,1.3],target:[.13,.39,0],height:1.06},
 side:{eye:[1.35,.40,0],target:[0,.40,0],height:.92},
 rear:{eye:[-.82,.70,-1.30],target:[.13,.39,0],height:1.06},
 hood:{eye:[.73,.93,1.1],target:[0,.56,.03],height:.72},
 grip:{eye:[.32,.30,.73],target:[0,.185,.17],height:.22},
 bay:{eye:[.55,.69,.85],target:[0,.32,.015],height:.44},
 tank:{eye:[.40,.58,.64],target:[0,.22,.025],height:.34},
 mixer:{eye:[.40,.78,.28],target:[.112,.215,.013],height:.22},
 platform:{eye:[.43,.55,.66],target:[0,.41,.025],height:.39},
 controls:{eye:[.40,.26,.75],target:[.07,.093,.179],height:.25},
 rearPorts:{eye:[-.40,.31,-.76],target:[0,.14,-.17],height:.34},
 cartridge:{eye:[-.55,.93,-.70],target:[0,.46,-.13],height:.35}
});
export const PARTS=Object.freeze({
 base:'Nominal 398 × 367 × 554 mm standard Form 4 closed enclosure. Rounded neutral exterior, dark bottom support and front fascia photo-informed; local seams and fasteners inferred.',
 controls:'Observed right black inactive touchscreen and front manufacturer identity. No powered display or print command.',
 rear:'Observed dark rear shroud, recessed passive ports, external round exhaust cap and mesh filter. Solid blind internal backing; no electrical or airflow model.',
 hood:'Observed amber transparent cover. Physically retained upper rear hinge, fixed common axis and illustrative ninety-degree open pose. Exact pivot and shell thickness inferred; no protective rating or real interlock claim.',
 tower:'Observed fixed rear support and central guide column, outer housing and visible retained carriage. Local profile and internal hardware not measured.',
 tank:'Photo-proportional illustrative tank outer envelope 310 × 240 × 60 mm, not a manufacturer measurement. Inert dry empty container with retained bottom film, perimeter frame, rear spout silhouette and blue latches; no material or optical processing.',
 mixer:'Observed retained mixer and external dark drive mount. Stationary, dry and unpowered.',
 cartridge:'OEM rear-slot cartridge representation, flush top, inferred external housing and closed passive cap. Empty dry depiction; no liquid path.',
 platform:'Photo-proportional illustrative standard-platform outer envelope 240 × 150 × 90 mm, not a manufacturer measurement. Retained carrier and seated upper latch; same inert platform translates only along the source guide in a separate illustrative dry inspection interval, no actual print travel calibration.',
 camera:'Observed built-in camera housing. Solid external passive lens face, no acquisition.',
 supports:'Inferred stationary contact features and dry retained structural brackets, no hidden mechanism claims.',
 plaques:'Authored documentary identification only; not an operational instruction or manufacturer certification.'
});
const MM=x=>x*.001;
const M={shell:[0xbac0b7,.38,.52],edge:[0x9da49d,.40,.44],charcoal:[0x292d2e,.62,.12],black:[0x181b1c,.62,.08],rubber:[0x1b201e,.82,.03],steel:[0xb3bcb9,.34,.72],satin:[0x899895,.43,.53],silver:[0xd1d6d2,.29,.64],darkgray:[0x4c5555,.59,.18],blue:[0x286b94,.43,.14],blueDark:[0x1f4661,.60,.10],white:[0xdcded4,.52,.10],screen:[0x101719,.30,.18],lens:[0x1f3037,.18,.20],cap:[0x191c1c,.67,.05],amberTrim:[0x86351a,.54,.15],film:[0x91a9aa,.30,.05],copper:[0xbd9a58,.39,.40]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Formlabs Form 4 standard documentary dry reconstruction';const mats=Object.fromEntries(Object.entries(M).map(([n,[color,roughness,metalness]])=>[n,new T.MeshStandardMaterial({name:n,color,roughness,metalness})]));
 const glass=new T.MeshPhysicalMaterial({name:'Illustrative transparent amber cover',color:0xf44b05,roughness:.16,metalness:0,transparent:true,opacity:.49,depthWrite:false,side:T.DoubleSide});
 const parts={},labels=[],glazing=[];let count=0;
 function group(n,p=root,xyz=[0,0,0]){const g=new T.Group();g.name=n;g.position.set(...xyz.map(MM));p.add(g);return g}
 function mesh(n,g,m,q,o,p=root,rot=null,a=null){const x=new T.Mesh(g,typeof m==='string'?mats[m]:m);x.name=n;if(q)x.position.set(...q.map(MM));if(rot)x.rotation.set(...rot);p.add(x);x.userData.owner=o;x.userData.action=a;x.userData.docComponent=true;count++;return x}
 const box=(n,m,q,sz,o,p=root,a=null)=>mesh(n,new T.BoxGeometry(...sz.map(MM)),m,q,o,p,null,a);
 function plane(w,h,r=0){const s=new T.Shape(),x=w/2,y=h/2,k=Math.min(r,x,y);s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));s.closePath();return s}
 function hole(s,x,y,r){const h=new T.Path();h.absarc(MM(x),MM(y),MM(r),0,2*Math.PI,true);s.holes.push(h)}
 function slot(s,x,y,w,h){const t=new T.Path();t.moveTo(MM(x-w/2),MM(y-h/2));t.lineTo(MM(x-w/2),MM(y+h/2));t.lineTo(MM(x+w/2),MM(y+h/2));t.lineTo(MM(x+w/2),MM(y-h/2));t.closePath();s.holes.push(t)}
 function extrude(n,m,s,d,q,o,p=root,axis='z',a=null,N=16){const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:N});g.translate(0,0,-MM(d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function rounded(n,m,q,sz,r,o,p=root,axis='z',a=null){return extrude(n,m,plane(sz[0],sz[1],r),sz[2],q,o,p,axis,a,8)}
 function cyl(n,m,q,r,h,o,p=root,axis='y',a=null,N=48){const g=new T.CylinderGeometry(MM(r),MM(r),MM(h),N);if(axis==='x')g.rotateZ(-Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function annulus(n,m,q,R,r,d,o,p=root,axis='y',a=null,N=32){const s=new T.Shape();s.absarc(0,0,MM(R),0,2*Math.PI,false);hole(s,0,0,r);return extrude(n,m,s,d,q,o,p,axis,a,N)}
 function screw(n,q,o,p=root,axis='z',r=3){return cyl(n,'steel',q,r,2,o,p,axis,null,24)}
 function label(n,lines,ink,bg,q,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*6)),height=Math.max(40,Math.round(h*6)),spec={name:n,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+n,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const x=mesh(n,new T.PlaneGeometry(MM(w),MM(h)),material,q,'plaques',p,rot);x.userData.label=spec;labels.push(x);return x}
 function tube(n,m,pts,r,o,p=root){const curve=new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a.map(MM))),false,'centripetal');const N=12,seg=Math.max(32,pts.length*8),src=new T.TubeGeometry(curve,seg,MM(r),N,false);const P=Array.from(src.attributes.position.array),Q=Array.from(src.attributes.normal.array),U=Array.from(src.attributes.uv.array),I=Array.from(src.index.array);for(const end of [0,1]){const c=curve.getPointAt(end),normal=curve.getTangentAt(end).normalize().multiplyScalar(end?1:-1),first=P.length/3,ring=end?seg*(N+1):0;P.push(...c.toArray());Q.push(...normal.toArray());U.push(.5,.5);for(let i=0;i<N;i++){const v=new T.Vector3().fromBufferAttribute(src.attributes.position,ring+i);P.push(...v.toArray());Q.push(...normal.toArray());U.push(.5+.5*Math.cos(i*2*Math.PI/N),.5+.5*Math.sin(i*2*Math.PI/N))}for(let i=0;i<N;i++){const a=first+1+i,b=first+1+(i+1)%N,A=new T.Vector3(...P.slice(a*3,a*3+3)).sub(c),B=new T.Vector3(...P.slice(b*3,b*3+3)).sub(c);if(A.cross(B).dot(normal)>=0)I.push(first,a,b);else I.push(first,b,a)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return mesh(n,g,m,null,o,p)}


 // Lower enclosure: fixed continuous grounded plinth and rounded neutral wrap.
 const base=group('Grounded Form 4 lower cabinet');parts.base=base;
 for(const x of [-145,145])for(const z of [-126,126])cyl('Grounded passive circular bench foot '+x+' '+z,'rubber',[x,4,z],15,8,'base',base,'y',null,40);
 rounded('Continuous dark recessed lower foot plate','black',[0,14,0],[364,334,12],12,'base',base,'y');
 rounded('Closed lower neutral wrap main body','shell',[0,90,0],[398,356,140],20,'base',base,'y');
 // Slightly recessed base top seam and upper graphite deck, both true seats.
 rounded('Continuous neutral front fascia underlying display','shell',[0,90,179.5],[394,140,4],12,'base',base);
 rounded('Observed neutral left front case wrap','shell',[-99.5,90,181.25],[197,138,4.5],11,'base',base);
 rounded('Continuous gray upper lower-cabinet seam','edge',[0,163,0],[398,367,6],20,'base',base,'y');
 rounded('Fixed structural black top deck underlying tank','charcoal',[0,174,0],[380,350,16],18,'base',base,'y');
 rounded('Fixed front lower hood lip seating return','charcoal',[0,180,178.75],[330,9.5,4],2,'base',base,'y');
 const controls=group('Observed right front inactive control fascia',base);parts.controls=controls;
 rounded('Right front black touchscreen dark structural bezel','black',[101,90,181.8],[190,129,2.8],8,'controls',controls);
 rounded('Right front blank passive touchscreen face','screen',[101,90,183.0],[178,117,1],6,'controls',controls);
 label('Formlabs Form 4 documentary manufacturer family',['formlabs'],'#ffffff',null,[-112,42,183.65],70,13,controls);
 label('Inactive control identification',['DRY / INACTIVE'],'#8caba9',null,[96,77,183.65],94,15,controls);
 const rear=group('Observed passive black rear housing',base);parts.rear=rear;
 // Rear panel sits over rear portion of lower wrap, not a floating surface.
 const rearWrap=plane(388,133,19);slot(rearWrap,0,-11,244,94);for(const x of [-156,156])slot(rearWrap,x,-13,31,87);extrude('Rear lower continuous charcoal external wrap with true recessed apertures','black',rearWrap,5,[0,92,-181],'rear',rear,'z',null,8);
 const filterFrame=plane(244,94,5);slot(filterFrame,0,0,230,82);extrude('Rear removable-looking fixed mesh-filter dark inset frame','charcoal',filterFrame,.8,[0,81,-183.05],'rear',rear,'z',null,8);
 // Actual recessed relief with a blind graphite backing; cut lattice holes visible.
 const vf=plane(230,82,3);for(let i=0;i<21;i++)for(let j=0;j<8;j++)hole(vf,(i-10)*10.2,(j-3.5)*9.2,2.5);
 extrude('Rear actual perforated passive mesh filter plate','darkgray',vf,.9,[0,81,-183.0],'rear',rear,'z',null,8);
 rounded('Rear blind mesh-filter backing','black',[0,81,-179.3],[230,82,2.6],3,'rear',rear);
 for(const x of [-156,156])rounded('Rear recessed external connector pocket '+x,'charcoal',[x,79,-183.0],[31,87,1],5,'rear',rear);
 rounded('Rear blind electrical switch housing','darkgray',[155,105,-183.1],[16,22,.7],2,'rear',rear);
 rounded('Rear inactive rocker insert','black',[155,105,-183.4],[10,15,.2],1,'rear',rear);
 rounded('Rear blind AC connector outer rim','darkgray',[155,64,-183.2],[20,18,.6],2,'rear',rear);
 rounded('Rear blind AC interior closure','black',[155,64,-183.4],[13,11,.2],1,'rear',rear);
 for(const [y,w,h] of [[55,16,14],[78,11,7]]){rounded('Rear blind data connector rim '+y,'darkgray',[-156,y,-183.1],[w,h,.8],2,'rear',rear);rounded('Rear blind data connector opaque inner '+y,'black',[-156,y,-183.4],[w-4,h-4,.2],1,'rear',rear)}
 label('Rear documentary product designation',['FORM 4 · DRY'],'#b7c0b9',null,[0,138,-183.65],94,13,rear,[0,Math.PI,0]);
 // Fixed mast: closed back housing and two flanking inner face supports.
 const tower=group('Fixed rear vertical carriage support');parts.tower=tower;
 rounded('Fixed rear tower rooted lower support block','charcoal',[0,206,-139],[286,85,48],10,'tower',tower);
 rounded('Fixed black rear standing shroud','black',[0,366,-161],[283,325,42],8,'tower',tower);
 rounded('Fixed left interior pale vertical tower face','shell',[-75,365,-134.5],[118,314,12],8,'tower',tower);
 rounded('Fixed right interior pale vertical tower face','shell',[75,365,-134.5],[118,314,12],8,'tower',tower);
 box('Fixed central dark recessed carriage guide well','charcoal',[0,365,-134.8],[32,314,11],'tower',tower);
 // Upper hinge housing is mechanically on the fixed tower.
 rounded('Fixed upper dark hinge crossbar','charcoal',[0,528,-142],[284,34,38],5,'tower',tower);
 for(const x of [-137,137]){box('Fixed hinge mounting foot '+x,'darkgray',[x,515,-142],[18,18,23],'supports',tower);cyl('Stationary retained upper hinge axle '+x,'steel',[x,520,-141],7,44,'supports',tower,'x',null,48);}
 // Actual connected shell surface: extrude an open rear U polygon in XZ.
 // Source shape model uses finite 16-section rounded front corners and real 3.8mm wall thickness.
 const hood=group('Same retained translucent amber hinged protective cover',root,[0,520,-141]);parts.hood=hood;
 function hoodPath(R,half,front,rear){
  const a=[[-half,rear],[-half,front-R]];
  for(let i=1;i<=16;i++){const t=Math.PI-i*Math.PI/32;a.push([-half+R+R*Math.cos(t),front-R+R*Math.sin(t)])}
  a.push([half-R,front]);
  for(let i=1;i<=16;i++){const t=Math.PI/2-i*Math.PI/32;a.push([half-R+R*Math.cos(t),front-R+R*Math.sin(t)])}
  a.push([half,rear]);return a;
 }
 function shapeFrom(points){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(MM(x),MM(-z)):s.moveTo(MM(x),MM(-z)));s.closePath();return s}
 const out=hoodPath(20,199,183.5,-162),inn=hoodPath(16.2,195.2,179.7,-162);
 const wall=shapeFrom([...out,...inn.reverse()]);
 const sideGlass=extrude('Same real transparent continuous front and two side amber hood walls',glass,wall,361,[0,-150.5,141],'hood',hood,'y');glazing.push(sideGlass);
 // Roof rear central notch keeps the actual shell clear of the fixed top mount.
 const roof=shapeFrom([...out,[150,-162],[150,-126],[-150,-126],[-150,-162]]);
 const roofGlass=extrude('Same transparent amber top shell with rear hinge notch',glass,roof,4,[0,32,141],'hood',hood,'y');glazing.push(roofGlass);
 // Nontransparent retained lower edge lip exactly mates amber walls; it is the actual source-selectable pull.
 const lip=shapeFrom([...out,...hoodPath(15,194,178.5,-162).reverse()]);
 extrude('Same retained dark lower hood edge and passive front hand hold','edge',lip,7,[0,-334.5,141],'hood',hood,'y','hood');
 // Two stationary pin/coaxial moving bearing sleeves; supports are local to this shell.
 for(const x of [-153,153]){
  annulus('Same rear cover hinge bearing sleeve '+x,'satin',[x,0,0],9.4,7.2,14,'hood',hood,'x',null,32);
  box('Same hinge sleeve to side shell structural return '+x,'edge',[x+(x<0?-26.25:26.25),7,-2],[39.5,12,16],'hood',hood);
  box('Same rear shell vertical hinge return '+x,'edge',[x+(x<0?-40:40),12,-3],[9,20,13],'hood',hood);
 }
 // Lower lip seats and two cosmetic passive interlock magnet discs, no actual logic.
 for(const x of [-162,162])cyl('Same passively retained underside cover magnet '+x,'satin',[x,-337.3,318],4,1.4,'hood',hood,'y',null,36);
 // Independent fixed tank seat and physically closed dry container.
 const tank=group('Same dry illustrative resin tank and retained latches');parts.tank=tank;
 rounded('Fixed dark tank receiving seat','black',[0,185,19],[338,264,7],9,'tank',tank,'y');
 const rim=plane(310,240,8);slot(rim,0,0,270,195);
 extrude('Same real empty resin tank outer perimeter frame','shell',rim,54,[0,216,19],'tank',tank,'y',null,12);
 // Bottom film seated over a true closed frame aperture. It has no fluid/optical behavior.
 rounded('Same lower dry film retaining frame','darkgray',[0,189,19],[298,228,8],6,'tank',tank,'y');
 rounded('Inert empty tank bottom documentary film surface','film',[0,194,19],[271,196,2],4,'tank',tank,'y');
 for(const x of [-147,147]){
  box('Tank physically seated side latch base '+x,'blueDark',[x,184,20],[29,8,76],'tank',tank);
  rounded('Stationary side blue tank latch handle '+x,'blue',[x,216,105],[18,65,29],4,'tank',tank,'y');
  box('Stationary latch structural seat '+x,'black',[x,199,105],[21,24,64],'tank',tank);
 }
 // Rear tank spout silhouette blank sealed, not functional.
 rounded('Same rear dry tank raised spout shoulder','shell',[83,238,-90.5],[38,21,14],5,'tank',tank,'y');
 // Retained dry mixer and right rear drive interface.
 const mixer=group('Stationary passive dry resin mixer assembly');parts.mixer=mixer;
 rounded('Fixed right rear sealed mixer drive housing','black',[112,253,-77],[62,45,25],6,'mixer',mixer,'y');
 box('Same mixer anchored outside edge retaining stem','darkgray',[112,236,-48],[15,26,54],'mixer',mixer);
 rounded('Same inert retained dry mixer blade','darkgray',[112,205,13],[17,162,12],4,'mixer',mixer,'y');
 box('Same mixer blade raised spine','black',[112,216,13],[8,11,156],'mixer',mixer);
 // Behind the guide, the source rear-slot cartridge lies in a stationary cradle.
 const cartridge=group('Same rear slot dry illustrative cartridge exterior');parts.cartridge=cartridge;
 rounded('Fixed rear cartridge slot side seat','charcoal',[0,502,-150],[110,44,18],6,'cartridge',cartridge,'y');
 rounded('Same empty dry rear cartridge upper visible housing','black',[0,485,-150],[100,43,62],6,'cartridge',cartridge,'y');
 rounded('Same passive cartridge upper identification top','darkgray',[0,525,-150],[99,38,18],5,'cartridge',cartridge,'y');
 cyl('Same sealed passive cartridge top cap','black',[-29,539,-151],12,9,'cartridge',cartridge,'y',null,40);
 label('Dry cartridge family identity',['EMPTY','DRY'],'#b5c0ba',null,[0,534.2,-150],52,22,cartridge,[-Math.PI/2,0,0]);
 // Central vertical rail mounting and actual retained carriage. Dry platform remains the same mesh assembly.
 for(const x of [-10,10]){box('Fixed continuous central guide rail backing '+x,'darkgray',[x,363,-124],[10,306,12.2],'tower',tower);box('Fixed central vertical guide rail '+x,'steel',[x,363,-113],[5,306,10],'tower',tower);for(const y of [224,500])box('Fixed guide rail backed end seating '+x+' '+y,'satin',[x,y,-119],[12,14,6],'tower',tower);}
 for(const y of [218,504]){box('Fixed screw end support seated into tower '+y,'satin',[0,y,-116],[18,11,27],'tower',tower);}
 cyl('Fixed passive central guide screw silhouette','steel',[0,361,-105],3.8,286,'tower',tower,'y',null,48);
 for(let i=0;i<39;i++){const y=224+7*i;annulus('Fixed visible same screw profile ring '+i,'satin',[0,y,-105],4.2,3.7,1.35,'tower',tower,'y',null,20)}
 const platform=group('Same retained documentary platform and carriage',root);parts.platform=platform;
 rounded('Same carriage central slider bridge','charcoal',[0,454,-79.5],[61,42,32],4,'platform',platform,'y','platform');
 for(const x of [-10,10]){for(const dx of [-4.3,4.3])box('Same retained rail shoe side '+x+' '+dx,'satin',[x+dx,454,-111.5],[3,39,12],'platform',platform);box('Same retained rail shoe front cross cap '+x,'black',[x,454,-106],[11,39,3],'platform',platform);box('Same physically retained guide shoe forward link '+x,'satin',[x,454,-102.5],[10,29,4.5],'platform',platform)}
 rounded('Same upper passive cantilever carrier housing','black',[0,456,-40],[132,73,37],9,'platform',platform,'y');
 // Illustrative inferred 240 × 150 × 90 platform outer, from y380 to470, z−45..105.
 rounded('Same inert standard build platform lower metal plate','steel',[0,387,30],[240,150,14],6,'platform',platform,'y','platform');
 rounded('Same standard platform upper charcoal perimeter frame','charcoal',[0,406,30],[236,146,24],6,'platform',platform,'y');
 rounded('Same platform black front face','black',[0,407,103],[224,24,4],3,'platform',platform);
 for(const x of [-108,108]){
  box('Same platform metal lateral upward folded support '+x,'steel',[x,439,-28],[19,52,29],'platform',platform);
  rounded('Same platform retained passive latch pad '+x,'darkgray',[x,465,-28],[24,21,10],3,'platform',platform,'y');
 }
 rounded('Same platform upper retained transverse bracket','steel',[0,422,-22],[214,36,8],4,'platform',platform,'y');
 rounded('Same central build platform mount latch housing','black',[0,446,12],[91,70,46],8,'platform',platform,'y','platform');
 cyl('Same passive central upper latch cap','darkgray',[0,469,12],23,2,'platform',platform,'y',null,48);
 box('Same central latch stationary gold-colored tactile strip','copper',[0,469,17],[26,2,6],'platform',platform);
 for(const x of [-94,94])for(const z of [-27,87])screw('Same seated platform perimeter blind fastener '+x+' '+z,[x,418.5,z],'supports',platform,'y',3);
 label('Dry platform documentary identity',['BUILD PLATFORM'],'#d5ddd4',null,[0,407,105.2],105,16,platform);
 // Stationary camera and tool caddy, observed left inner face/rear shoulder.
 const camera=group('Stationary passive camera exterior');parts.camera=camera;
 rounded('Fixed attached camera external black housing','black',[-97,278,-113.5],[67,24,30],5,'camera',camera);
 cyl('Passive outward camera lens metal retaining bezel','satin',[-113,278,-97],8,4,'camera',camera,'z',null,40);
 cyl('Passive blank camera lens face','lens',[-113,278,-94.7],5.7,1,'camera',camera,'z',null,40);
 rounded('Fixed rear upper tool caddy passive lid relief','darkgray',[95,532,-145],[74,41,9],4,'tower',tower,'y');
 rounded('Fixed tool caddy dark recessed pull','black',[95,536.5,-145],[31,15,1.4],4,'tower',tower,'y');
 // Observed rear round exhaust cap is passive and closed.
 cyl('Rear fixed exhaust collar','darkgray',[-88,216,-181.5],22,3,'rear',rear,'z',null,48);
 annulus('Rear fixed external exhaust relief rim','black',[-88,216,-183.0],19,13,1,'rear',rear,'z',null,48);
 cyl('Rear blind opaque exhaust closure','charcoal',[-88,216,-183.1],13,.8,'rear',rear,'z',null,48);
 box('Rear exhaust passive horizontal relief','darkgray',[-88,216,-183.1],[25,4,.6],'rear',rear);
 // Rear exterior individual captive screw heads seat against actual back wall.
 for(const x of [-129,129])for(const y of [254,489])screw('Rear tower external captive screw '+x+' '+y,[x,y,-182.5],'supports',tower,'z',2.5);
 label('Stationary rear mast documentary identity',['FORM 4'],'#aab5af',null,[0,269,-182.2],97,18,tower,[0,Math.PI,0]);
 let state={...REST};
 function displayPose(p){needPose(p,false);state={...p};hood.rotation.x=-DIMENSIONS.hoodIllustrativeAngle*p.hood;platform.position.y=-DIMENSIONS.platformIllustrativeTravel*p.platform;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,glazing,apply:displayPose,displayPose,get state(){return {...state}},meshCount:count};
}
export const zero=REST;
export function needPose(p,terminal=true){if(!p||Object.keys(p).sort().join(',')!=='hood,platform'||!Object.values(p).every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1&&(!terminal||x===0||x===1)))throw new Error('Invalid documentary dry pose');return p}
export function transition(p,k){needPose(p);if(!ACTIONS.includes(k)||k==='platform'&&!p.hood)return null;return {...p,[k]:1-p[k]}}
export function availableView(v,asset,p=REST){return Object.hasOwn(VIEWS,v)&&(asset==='physical'||['overview','front','side','rear'].includes(v))}
export function fitCamera(c,v='overview',aspect=1,asset='physical'){if(!VIEWS[v]||!Number.isFinite(aspect)||aspect<=0)throw new Error('Invalid named source camera');const q=VIEWS[v],factor=Math.max(1,1/aspect),h=q.height*factor;c.left=-h*aspect/2;c.right=h*aspect/2;c.top=h/2;c.bottom=-h/2;const shift=asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];c.position.set(...q.eye.map((v,i)=>v+shift[i]));const target=new T.Vector3(...q.target.map((v,i)=>v+shift[i]));c.near=.001;c.far=12;c.zoom=1;c.lookAt(target);c.updateProjectionMatrix();return target}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{let o=h.object;if(!o.isMesh||o.material?.transparent||!o.userData.docComponent&&o.userData.owner==='plaques')return false;for(let n=o;n;n=n.parent){if(!n.visible)return false;if(n===root)return true}return false})||null}
export function paintLabel(spec){const c=document.createElement('canvas');c.width=spec.width;c.height=spec.height;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(spec.bg){x.fillStyle=spec.bg;x.fillRect(0,0,c.width,c.height)}x.fillStyle=spec.ink;x.textAlign='center';x.textBaseline='middle';const z=Math.round(c.height/(spec.lines.length*1.4));x.font='700 '+z+'px "Twentieth Century"';spec.lines.forEach((s,i)=>x.fillText(s,c.width/2,c.height*(i+.5)/spec.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h)||!Object.hasOwn(VIEWS,view))throw Error('Positive current viewport and admitted view required');const v=VIEWS[view],aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.001,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','form4-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','form4-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','form4-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','form4-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','form4-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',hood:'BUTTON',platform:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='form4-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='form4-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}

