import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-05/f40.glb',bytes:867920,sha:'422f10e811cdedabc6e0527e888918a83c2728fb4e1a6e18c9bc42126f239ad4'},history:{url:'/simulations/crystal-palace/working-models/05-05.glb.gz',bytes:148748,sha:'3658e5e725b2da69cf0616e8f11ac0ee21d9f36e743861906fd4fd8c0f57deaa',rawBytes:1101796,rawSha:'7a0020027cffb929fce4f69b8223bb163fe743a1cb6fae86f4f34f1ea234c504'}});
export const DIMENSIONS=Object.freeze({baseWidth:.318,baseDepth:.341,workingPlane:.209,slideWidth:.045,slideDepth:.032,couponWidth:.010,couponDepth:.010,stageTravel:.025,focusTravel:.002});
export const STEP=.025,FOCUS_TRAVEL=.002,TURRET_ANGLE=-Math.PI/2,REST=Object.freeze({turret:0,focus:0,x:0,z:0});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.05475,.89,-.66494799]);
export const ACTIONS=Object.freeze(['turret','focus','x-minus','x-plus','z-minus','z-plus']);
export const VIEWS=Object.freeze({
 overview:{eye:[.73,.77,1.15],target:[-.105,.315,-.12],height:.99},front:{eye:[-.105,.38,1.25],target:[-.105,.315,-.12],height:.91},side:{eye:[1.16,.46,-.12],target:[-.105,.315,-.12],height:.86},rear:{eye:[-.76,.73,-1.22],target:[-.105,.315,-.12],height:.99},
 instrument:{eye:[.52,.59,.91],target:[0,.29,-.105],height:.76},stage:{eye:[.28,.39,.63],target:[0,.207,0],height:.24},optics:{eye:[.24,.32,.53],target:[0,.249,-.02],height:.19},lens:{eye:[.007,.212,.015],target:[0,.2205,0],height:.07},focus:{eye:[-.48,.26,.51],target:[-.025,.118,-.08],height:.27},stageControls:{eye:[-.36,.20,.35],target:[-.113,.151,.031],height:.13},head:{eye:[.35,.70,.62],target:[0,.468,-.03],height:.33},receiver:{eye:[-.61,.33,.54],target:[-.276,.067,-.035],height:.30},rearPorts:{eye:[-.56,.39,-.64],target:[-.25,.21,-.20],height:.56}
});
export const PARTS=Object.freeze({
 base:'Grounded Olympus BX51M family ivory base anchored by the 318 × 341 mm nominal drawing, inferred local surface sections and passive feet.',
 stand:'Stationary rear upright and forward support casting; visible external mechanical shape only, not hidden structure or load rating.',
 illumination:'Closed reflected-light housing, rear lamp enclosure and passive selectors. No optical source, lamp, thermal or electrical operation.',
 ocular:'Seated binocular ocular tube housings, separate inert recessed glass disks and mechanical rim seats. No actual optical image or magnification.',
 optics:'Fixed actual objective nosepiece mounting body, axle and retained dry carrier; visible structure only, independent of any measured optical coordinate.',
 guide:'Inferred retained guide sections behind the documented manual focus mechanism and stage. No manufacturer travel or calibration assertion.',
 focus:'Same retained stage moves down through the existing exercise 2 mm documentary offset; coarse knobs are documentary motion controls, not actual instrument focus.',
 stage:'Rectangular manual dark stage and nested fitted longitudinal and transverse carriages. ±25 mm adopted from the existing teaching exercise only.',
 slide:'Same inert 45 × 32 mm illustrated slide and seated 10 × 10 mm flat coupon, original teaching dimensions only.',
 sample:'The same inert documentary coupon, retained on the slide through all dry motions; no real coating, optical signal or calibrated film.',
 turret:'Same retained four populated nosepiece positions in documented microscope family. Dry quarter turn swaps the 5× and 10× display only; other two lenses remain visibly present.',
 objective:'Inert visible metallic objective assemblies with physically seated lens disk, not a verified installed working distance, resolution or optical train.',
 adapter:'Vertical source-informed C-mount and F40 adapter barrel with fitted collars, no claim internal light path.',
 camera:'Passive externally mounted side camera and connector, source-informed geometry; no acquisition or pixel image.',
 receiver:'Separate grounded legacy visible-band F40 receiver shell, approximate source family exterior and passive blind controls.',
 fiber:'Physically attached external documentary cable runs and fitted connector shells, no optical/electrical signal.',
 controls:'Passive host control reliefs and source labels; no active illumination or machine operation.',
 fasteners:'Seated source-visible fasteners and local support reliefs, approximate details.',
 plaque:'Authored source documentary labels, not copied vendor logos, live controls or calibrated readouts.'
});
const MM=x=>x*.001;
const M={ivory:[0xd5d6cf,.48,.10],ivoryEdge:[0xaab0ad,.57,.18],silver:[0xbfc5c2,.35,.63],satin:[0x929d9e,.42,.68],steel:[0xc9ceca,.34,.72],charcoal:[0x303638,.54,.27],black:[0x202526,.70,.10],rubber:[0x242628,.86,.03],glass:[0x334e54,.25,.31],specimen:[0x657e88,.34,.54],red:[0xa9493d,.55,.12],gold:[0xc7aa51,.51,.16],green:[0x4a7356,.65,.05],blue:[0x354f7b,.55,.10],plate:[0x2c3133,.52,.26]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Filmetrics F40 on Olympus BX51M documentary reconstruction';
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
 function tube(n,m,pts,r,o,p=root,a=null){
  const curve=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q.map(MM))),false,'centripetal'),segments=Math.max(24,pts.length*8),N=10,src=new T.TubeGeometry(curve,segments,MM(r),N,false);
  // Exact source tube surface plus two closed end faces, with separate cap
  // normals. This ensures actual solid cable occupancy in indexed tests.
  const P=Array.from(src.attributes.position.array),Q=Array.from(src.attributes.normal.array),U=Array.from(src.attributes.uv.array),I=Array.from(src.index.array);
  for(const end of [0,1]){const c=curve.getPointAt(end),normal=curve.getTangentAt(end).normalize().multiplyScalar(end?1:-1),first=P.length/3;P.push(...c.toArray());Q.push(...normal.toArray());U.push(.5,.5);const ring=end?segments*(N+1):0;
   for(let k=0;k<N;k++){const v=new T.Vector3().fromBufferAttribute(src.attributes.position,ring+k);P.push(...v.toArray());Q.push(...normal.toArray());U.push(.5+.5*Math.cos(k*2*Math.PI/N),.5+.5*Math.sin(k*2*Math.PI/N))}
   for(let k=0;k<N;k++){const u=first+1+k,v=first+1+(k+1)%N,A=new T.Vector3(...P.slice(u*3,u*3+3)).sub(c),B=new T.Vector3(...P.slice(v*3,v*3+3)).sub(c);if(A.cross(B).dot(normal)>=0)I.push(first,u,v);else I.push(first,v,u)}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(Q,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setIndex(I);return mesh(n,g,m,null,o,p,null,a)
 }
 function solid(n,m,pts,tri,o,p=root,a=null){
  const vv=pts.map(q=>new T.Vector3(...q.map(MM)));let volume=0;for(let i=0;i<tri.length;i+=3)volume+=vv[tri[i]].dot(vv[tri[i+1]].clone().cross(vv[tri[i+2]]))/6;
  if(volume<0){for(let i=0;i<tri.length;i+=3)[tri[i+1],tri[i+2]]=[tri[i+2],tri[i+1]]}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vv.flatMap(v=>v.toArray()),3));g.setIndex(tri);const flat=g.toNonIndexed();flat.computeVertexNormals();return mesh(n,flat,m,null,o,p,null,a)
 }
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}


 // Genuine solid profiles, closed extrusions and fitted external sections.
 function profile(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](MM(x),MM(y)));s.closePath();return s}
 function extrude(n,m,s,d,q,o,p=root,axis='z',a=null,segments=12){
  const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:segments});g.translate(0,0,MM(-d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)
 }
 function polygon(n,m,pts,d,q,o,p=root,axis='z',a=null){return extrude(n,m,profile(pts),d,q,o,p,axis,a)}
 function planeShape(w,h,r){const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(MM(-x+r),MM(-y));s.lineTo(MM(x-r),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+r));s.lineTo(MM(x),MM(y-r));s.quadraticCurveTo(MM(x),MM(y),MM(x-r),MM(y));s.lineTo(MM(-x+r),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-r));s.lineTo(MM(-x),MM(-y+r));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+r),MM(-y));s.closePath();return s}
 function hole(s,x,y,r){const p=new T.Path();p.absarc(MM(x),MM(y),MM(r),0,2*Math.PI,true);s.holes.push(p)}
 function slot(s,x,y,w,h){const p=new T.Path();p.moveTo(MM(x-w/2),MM(y-h/2));p.lineTo(MM(x-w/2),MM(y+h/2));p.lineTo(MM(x+w/2),MM(y+h/2));p.lineTo(MM(x+w/2),MM(y-h/2));p.closePath();s.holes.push(p)}
 function bolt(n,q,o,p=root,axis='y',r=2.4,h=1.7){return cyl(n,'steel',q,r,h,o,p,axis,null,18)}
 function shaft(n,m,A,B,r,o,p=root,a=null,N=40){const a0=new T.Vector3(...A.map(MM)),b0=new T.Vector3(...B.map(MM)),d=b0.clone().sub(a0),mid=a0.clone().add(b0).multiplyScalar(.5),g=new T.CylinderGeometry(MM(r),MM(r),d.length(),N),ob=mesh(n,g,m,null,o,p,null,a);ob.position.copy(mid);ob.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return ob}
 function shaftRing(n,m,A,B,r,ri,o,p=root){const a0=new T.Vector3(...A.map(MM)),b0=new T.Vector3(...B.map(MM)),d=b0.clone().sub(a0),mid=a0.clone().add(b0).multiplyScalar(.5),s=new T.Shape();s.absarc(0,0,MM(r),0,2*Math.PI,false);hole(s,0,0,ri);const g=new T.ExtrudeGeometry(s,{depth:d.length(),curveSegments:32,bevelEnabled:false});g.translate(0,0,-d.length()/2);let ob=mesh(n,g,m,null,o,p);ob.position.copy(mid);ob.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d.normalize());return ob}
 // Grounded nominal source host base, original drawing metric footprint.
 const base=group('Grounded Olympus BX51M chassis');parts.base=base;
 const footprint=[[-46,70],[46,70],[50,59],[54,-23],[140,-37],[159,-55],[159,-231],[132,-271],[-132,-271],[-159,-231],[-159,-55],[-140,-37],[-54,-23],[-50,59]];
 // Separate lower elastomer seats remain inside the exact base envelope.
 for(const [x,z]of [[-34,50],[34,50],[-131,-213],[131,-213]])cyl('Grounded host black foot '+x+' '+z,'rubber',[x,2,z],9,4,'base',base,'y',null,32);
 polygon('Continuous nominal 318×341 mm ivory base casting','ivory',footprint.map(([x,z])=>[x,-z]),15,[0,11.5,0],'base',base,'y');
 // Actual long narrow front limb and black top cover, body tapered above
 // the original external front footprint rather than a toy solid cube.
 polygon('Seated tapered front ivory chassis extension','ivory',[[-43,-57],[43,-57],[46,-45],[46,53],[-46,53],[-46,-45]],61,[0,49.5,5],'base',base,'y');
 roundBox('Visible fitted dark front top cover','black',[0,82,4],[87,119,4],6,'base',base,null,'y');
 roundBox('Source-visible front toe inset control body','charcoal',[0,45,59],[35,26,7],4,'controls',base);
 cyl('Passive front intensity knob mounting collar','satin',[0,45,63],11,3,'controls',base,'z',null,40);
 cyl('Passive front intensity dark knob','black',[0,45,69],9,9,'controls',base,'z',null,40);
 for(let i=0;i<16;i++){const a=i*Math.PI/8;cyl('Front intensity integral knob relief '+i,'black',[8.5*Math.cos(a),45+8.5*Math.sin(a),69],.8,8,'controls',base,'z',null,8)}
 label('Front documentary microscope identity',['OLYMPUS'],'#d4d8d1',null,[0,84.15,35],65,10,base,[-Math.PI/2,0,0]);
 // Main stationary upright and side shoulders; exterior shell only.
 const stand=group('Stationary reflected-light microscope upright',base);parts.stand=stand;
 const rearProfile=[[-88,19],[88,19],[88,262],[76,298],[54,308],[-54,308],[-76,298],[-88,262]];
 polygon('Continuous rounded-form rear ivory upright shell','ivory',rearProfile,90,[0,0,-210],'stand',stand);
 // Wider low buttressed body returns remain below the visible stage.
 roundBox('Seated lower ivory column buttress','ivory',[0,60,-194],[225,82,117],13,'stand',stand);
 // Side covers: real relief plate holes retain visible dark inset backing
 // but do not imply access to actual hidden electronics.
 for(const sign of [-1,1]){
  const x=sign*88.6;
  // Dark panel behind actual slotted face, fitted to exterior.
  box('Stationary dark side slot backing '+sign,'charcoal',[sign*88.05,155,-218],[1.8,154,54],'stand',stand);
  const S=planeShape(64,164,4);for(let j=0;j<12;j++)slot(S,0,-67+j*12,48,3.2);
  extrude('Stationary external ivory side face with twelve recessed slot openings '+sign,'ivoryEdge',S,1.8,[sign*89.7,155,-218],'stand',stand,'x');
  for(const y of [79,231])for(const z of [-242,-194])bolt('Seated side face keeper '+sign+' '+y+' '+z,[sign*90.75,y,z],'fasteners',stand,'x',1.8,1.0);
 }
 // Front visible focus-side housing runs down to the base footprint.
 for(const s of [-1,1]){
  const P=[[-147,45],[-25,45],[-22,75],[-34,137],[-67,151],[-139,151],[-152,105]];
  // Side support cast is a profile in z/y plane (local x maps -z for x extrude).
  polygon('Seated front focus housing support '+s,'ivory',P.map(([z,y])=>[-z,y]),24,[s*66,19-19,0],'stand',stand,'x');
 }
 const panel=group('Passive right side control surfaces',stand);
 roundBox('Right fixed dark control panel body','charcoal',[89.3,157,-176],[2.6,114,19],2,'controls',panel);
 roundBox('Right passive main switch face','black',[91.3,194,-176],[2.5,12,16],1.5,'controls',panel);
 for(let j=0;j<10;j++)box('Right inactive light-level scale relief '+j,j===0?'green':'satin',[91.1,177-j*5,-176],[1.3,2.5,7],'controls',panel);
 label('Right host documentary model identity',['BX51M'],'#e3e8de',null,[88.15,225,-176],18,8,panel,[0,Math.PI/2,0]);
 // Distinct rigid reflected-light bridge, source side access details.
 const illum=group('Stationary reflected-light illuminator assembly',stand);parts.illumination=illum;
 const P=[[-258,280],[-51,280],[13,287],[26,300],[26,335],[15,347],[-258,347]];
 polygon('Continuous sealed reflected-light illuminator bridge','ivory',P.map(([z,y])=>[-z,y]),166,[0,0,0],'illumination',illum,'x');
 roundBox('Fitted upper illuminator dark seam cover','ivoryEdge',[0,351,-129],[160,247,8],4,'illumination',illum,null,'y');
 const capSide=group('Passive side illuminator console',illum);
 for(const s of [-1,1]){
  for(const [z,y]of [[-105,321],[-65,321],[-21,311]]){
   cyl('Passive reflected-light knob collar '+s+' '+z,'silver',[s*83.4,y,z],5.7,2.8,'controls',capSide,'x',null,24);
   cyl('Passive reflected-light knob dark grip '+s+' '+z,'black',[s*87.1,y,z],4.2,5,'controls',capSide,'x',null,24);
  }
  for(const [z,txt] of [[-105,'FS'],[-65,'AS'],[-21,'ND']])label('Passive side illuminator legend '+s+' '+txt,[txt],'#343a3a',null,[s*83.15,330,z],14,7,capSide,[0,s*Math.PI/2,0]);
 }
 roundBox('Passive mirror selector front backing','ivoryEdge',[0,316,27.1],[43,25,3],3,'controls',illum);
 box('Passive mirror selector dark slot relief','black',[0,316,29],[31,4,1.5],'controls',illum);
 roundBox('Passive black mirror selector lever','black',[-8,316,32],[10,10,6],2,'controls',illum);
 label('Passive front selector marks',['BF  DF'],'#30383a',null,[0,324,28.75],36,7,illum);
 // Closed rear lamphouse and coaxial mounting neck, no lamp or beam.
 const lamp=group('Seated sealed rear reflected-light lamphouse',illum);parts.lamp=lamp;
 cyl('Lamphouse actual coaxial dark mounting flange','charcoal',[0,322,-269],40,22,'illumination',lamp,'z',null,56);
 cyl('Lamphouse cylindrical neck seating collar','black',[0,322,-290],34,20,'illumination',lamp,'z',null,56);
 roundBox('Source-visible closed black rear lamp housing','black',[0,331,-348],[115,80,96],5,'illumination',lamp);
 box('Rear lamp vent recessed dark backing','charcoal',[0,371,-348],[94,8,78],'illumination',lamp);
 const lampTop=planeShape(101,82,3);for(let i=0;i<11;i++)slot(lampTop,0,-34+i*6.8,88,2.8);
 extrude('Rear lamp actual slotted top cool-cover relief','black',lampTop,3,[0,376.5,-348],'illumination',lamp,'y');
 for(const x of [-51,51])for(const y of [298,364])bolt('Rear lamp seated cover screw '+x+' '+y,[x,y,-396.6],'fasteners',lamp,'z',2,1.2);
 // Inferred stationary guide pair welded into rear upright face; only the
 // external mechanically supported carriage is moved. All coordinates dry.
 const guide=group('Fixed paired documentary focus guides',stand);parts.guide=guide;
 for(const x of [-37,37]){
  box('Fixed focus guide mounting back '+x,'satin',[x,156,-161.5],[23,106,7],'guide',guide);
  box('Fixed vertical focus bearing rail '+x,'steel',[x,156,-155.5],[14,98,5],'guide',guide);
 }
 const focus=group('Same retained moving focus carriage',base);parts.focus=focus;
 for(const x of [-37,37]){
  box('Moving focus guide actual bearing shoe '+x,'charcoal',[x,159,-150],[16,61,6],'focus',focus);
  box('Moving focus guide retaining shoe side '+x,'satin',[x,159,-145],[24,55,4],'focus',focus);
 }
 roundBox('Moving focus carriage rigid stage arm','charcoal',[0,165,-109],[103,37,68],4,'focus',focus);
 box('Moving focus carriage seated stage mounting block','satin',[0,182.5,-78],[104,7,48],'focus',focus);
 // Focus knob assembly actually mounted to stationary cast side support.
 const focusKnobs=[];
 for(const s of [-1,1]){
  const g=group('Retained dry coarse focus control '+s,base,[s*79,85,-85]);focusKnobs.push([s,g]);
  cyl('Fixed coarse focus bearing collar '+s,'satin',[s*78,85,-85],21,6,'focus',stand,'x',null,48);
  cyl('Moving documentary coarse focus knob '+s,'black',[s*13,0,0],26,22,'focus',g,'x','focus',56);
  cyl('Moving documentary fine focus knob '+s,'charcoal',[s*27,0,0],16,6,'focus',g,'x','focus',48);
  for(let i=0;i<28;i++){const a=i*Math.PI/14;roundBox('Coarse focus integrated knurl '+s+' '+i,'charcoal',[s*13,25.5*Math.cos(a),25.5*Math.sin(a)],[19,2.3,2.3],.5,'focus',g,'focus')}
 }
 // Manual XY stage: every layer stays retained on fitted bearing faces,
 // same sample and plate identity; +25mm source display offsets only.
 box('Stationary-with-focus dark stage lower platform','plate',[0,190.5,-9],[243,9,174],'stage',focus);
 for(const x of [-82,82])box('Longitudinal stage fixed bearing rail '+x,'steel',[x,197,-9],[12,4,150],'stage',focus);
 const zslide=group('Same moving longitudinal dry stage carriage',focus);parts.zslide=zslide;
 for(const x of [-82,82])box('Longitudinal stage moving fitted guide shoe '+x,'charcoal',[x,200,-9],[16,2,96],'stage',zslide);
 box('Moving longitudinal stage rigid plate','plate',[0,202,-4],[248,2,160],'stage',zslide);
 for(const z of [-52,52])box('Transverse stage fixed bearing rail '+z,'steel',[0,204,z],[218,2,10],'stage',zslide);
 const xslide=group('Same moving transverse dry stage carriage',zslide);parts.xslide=xslide;
 for(const z of [-52,52])box('Transverse stage moving fitted guide shoe '+z,'charcoal',[0,206,z],[154,2,13],'stage',xslide);
 const S=planeShape(251,164,4);for(const x of [-108,108])for(const z of [-61,61])hole(S,x,-z,2.5);
 extrude('Actual rectangular manual dark specimen stage top plate with four screw relief bores','plate',S,2,[0,208,0],'stage',xslide,'y');
 // Separate lower backing in the same moving carrier is physically seated.
 for(const x of [-108,108])for(const z of [-61,61]){box('Moving stage support edge pad '+x+' '+z,'charcoal',[x,206,z],[13,2,10],'stage',xslide);cyl('Recessed manual stage screw '+x+' '+z,'steel',[x,207.7,z],2.15,1.4,'fasteners',xslide,'y',null,18)}
 for(const x of [-26,26]){
  box('Inert fitted slide holder side rail '+x,'satin',[x,210.5,0],[7,3,37],'slide',xslide);
  box('Inert slide keeper upper overhang '+x,'steel',[x*.88,212,0],[8,1,13],'slide',xslide);
 }
 const specimen=group('Same inert teaching slide and coupon',xslide);parts.specimen=specimen;
 roundBox('Same inert 45 × 32 mm teaching slide','glass',[0,209.4,0],[45,32,.8],.4,'slide',specimen,null,'y');
 roundBox('Same inert 10 × 10 mm flat documentary film coupon','specimen',[0,210.1,0],[10,10,.6],.15,'sample',specimen,null,'y');
 // Coaxial manual stage control shafts attached to actual stage lower base.
 const drive=group('Mounted documentary manual stage control shaft',focus,[-113,0,31]);parts.drive=drive;
 box('Stage manual control seat bracket','satin',[0,184,0],[23,13,22],'stage',drive);
 cyl('Stage control stationary collar','steel',[0,177,0],9,8,'stage',drive,'y',null,40);
 const driveX=group('Same dry stage transverse wheel',drive,[0,0,0]),driveZ=group('Same dry stage longitudinal wheel',drive,[0,0,0]);
 cyl('Stage transverse control shaft','steel',[0,169,0],7,8,'stage',driveX,'y','x-plus',40);
 cyl('Stage transverse documentary control wheel','black',[0,157,0],12,16,'stage',driveX,'y','x-plus',48);
 cyl('Stage longitudinal control shared lower shaft','satin',[0,147,0],6,4,'stage',driveZ,'y','z-plus',40);
 cyl('Stage longitudinal documentary control wheel','charcoal',[0,139,0],10,12,'stage',driveZ,'y','z-plus',48);
 for(let i=0;i<20;i++){const a=i*Math.PI/10;for(const [g,r,y,n,act]of [[driveX,11.5,157,'X','x-plus'],[driveZ,9.5,139,'Z','z-plus']])cyl('Stage '+n+' integrated wheel rib '+i,'charcoal',[r*Math.cos(a),y,r*Math.sin(a)],1.1,n==='X'?15:11,'stage',g,'y',act,8)}
 // Physically retained four-position nosepiece, real four sockets and
 // central pin. Only the legacy teaching 5× and 10× display moves.
 const optics=group('Fixed objective nosepiece support',illum);parts.optics=optics;
 roundBox('Seated dark nosepiece mounting body','black',[0,274,-25],[105,98,12],6,'optics',optics,null,'y');
 cyl('Stationary nosepiece central retaining pin','satin',[0,261,-25],9,14,'optics',optics,'y',null,64);
 const turret=group('Same retained dry four-objective nosepiece',optics,[0,0,-25]);parts.turret=turret;
 const plate= new T.Shape();plate.absarc(0,0,MM(49),0,2*Math.PI,false);hole(plate,0,0,9.25);
 const slots=[['5×',0,25,37,10.5,'red'],['10×',25,0,39,10.5,'gold'],['50×',0,-25,40,11.5,'silver'],['100×',-25,0,41,11.5,'silver']];
 for(const [n,x,z,L,R]of slots)hole(plate,x,-z,12.25);
 extrude('Same retained revolving nosepiece with four actual objective socket holes','charcoal',plate,12,[0,262,0],'turret',turret,'y','turret',32);
 cyl('Stationary central nosepiece lower retaining cap','steel',[0,254.5,-25],11,3,'optics',optics,'y',null,64);
 // Actual rim thumb grip reliefs each belongs to the same rotating tree.
 for(let i=0;i<36;i++){const a=i*Math.PI/18;roundBox('Nosepiece attached perimeter knurl '+i,'black',[48.6*Math.cos(a),263,48.6*Math.sin(a)],[2.2,9,2.2],.45,'turret',turret,'turret')}
 for(const [n,x,z,L,R,col]of slots){
  const obj=group('Same documentary objective '+n,turret,[x,0,z]);obj.rotation.y=Math.atan2(x,z);
  // Socket collar is physically seated on upper surface and inserted
  // within the actual bore with positive radial clearance.
  cyl(n+' inserted objective locating shank','steel',[0,261,0],11.9,10,'objective',obj,'y',null,64);
  cyl(n+' objective visible seating flange','satin',[0,255,0],13.0,2,'objective',obj,'y',null,64);
  const lo=254-L;
  // Upper barrel has a real small planar chord on its source-printed
  // identification face. The remainder keeps the round metal profile.
  const flatZ=Math.sqrt(R*R-7.5*7.5),circle=Array.from({length:64},(_,i)=>[R*Math.cos(i*Math.PI/32),R*Math.sin(i*Math.PI/32)]),cut=[];
  for(let i=0;i<64;i++){const a=circle[i],b=circle[(i+1)%64],A=a[1]<=flatZ,B=b[1]<=flatZ;if(A)cut.push(a);if(A!==B){const t=(flatZ-a[1])/(b[1]-a[1]);cut.push([a[0]+t*(b[0]-a[0]),flatZ])}}
  polygon(n+' upper objective metal barrel with fitted identity face','steel',cut.map(([x,z])=>[x,-z]),L*.60,[0,lo+L*.70,0],'objective',obj,'y');
  // Source colored band is a genuine axial segment, not a full overlapping
  // opaque cylinder or coplanar duplicate on the barrel surface.
  cyl(n+' axial documentary identity band',col,[0,lo+L*.36,0],R+.35,L*.08,'objective',obj,'y',null,64);
  cyl(n+' lower tapered barrel shoulder','satin',[0,lo+L*.22,0],R-.8,L*.20,'objective',obj,'y',null,64);
  annulus(n+' lower barrel actual recessed nose ring','steel',[0,lo+L*.06,0],R-.8,6.9,L*.12,'objective',obj,'y');
  annulus(n+' internal true axial optical glass seating shoulder','charcoal',[0,lo+L*.12-.35,0],6.9,6.2,.7,'objective',obj,'y');
  cyl(n+' inert recessed objective glass','glass',[0,lo+L*.12-1.2,0],6.78,1,'objective',obj,'y',null,64);
  // Label cannot move with any other objective; retained by its own object.
  label(n+' documentary objective identity',[n],'#2d3435',null,[0,lo+L*.70,flatZ+.15],14,8,obj);
 }

 // Binocular head external cast body and actual ocular tube axial mounts.
 const ocular=group('Fixed visible Olympus binocular and C-mount head',illum);parts.ocular=ocular;
 const bp=[[-68,-42],[68,-42],[72,-33],[72,27],[54,42],[-54,42],[-72,27],[-72,-33]];
 polygon('Seated lower microscope head external adapter casting','ivory',bp,22,[0,359,-14],'ocular',ocular,'y');
 // Pitched visible cover rises toward rear optical port, as on BX51M.
 const hp=[[-68,370],[38,370],[64,397],[50,415],[-76,415],[-76,397]];
 polygon('Source-visible trapezoidal binocular head casting','ivory',hp.map(([z,y])=>[-z,y]),134,[0,0,0],'ocular',ocular,'x');
 roundBox('Head passive light-path selector inset','ivoryEdge',[67.8,397,-16],[2.4,17,27],2,'controls',ocular);
 cyl('Head passive light path selector dark knob','black',[71,397,-16],4.5,5,'controls',ocular,'x',null,24);
 for(const s of [-1,1]){
  const x=s*32,A=[x,391,53],line=new T.Vector3(0,3,4).normalize(),p0=new T.Vector3(...A),at0=k=>p0.clone().addScaledVector(line,k).toArray(),B=at0(64),C=at0(88),D=at0(98);
  // Tube root penetrates the same exterior head casting, actual distal
  // rings are contiguous axial sections with a genuine glass recess.
  shaft('Ocular seated angled root barrel '+s,'charcoal',at0(-8),A,17,'ocular',ocular);
  shaft('Ocular long angled dark external tube '+s,'black',A,B,16.5,'ocular',ocular);
  shaft('Ocular fitted diopter turning barrel '+s,'charcoal',B,C,18.3,'ocular',ocular);
  shaftRing('Ocular recessed front eyecup actual annular rim '+s,'black',C,D,19,12.8,'ocular',ocular);
  const A0=new T.Vector3(...C),B0=new T.Vector3(...D),d=B0.clone().sub(A0).normalize(),at=t=>A0.clone().addScaledVector(d,t).toArray();
  shaftRing('Ocular actual internal glass axial seat '+s,'satin',at(2.1),at(2.7),12.8,11.9,'ocular',ocular);
  shaft('Ocular inert recessed glass surface '+s,'glass',at(2.7),at(4.0),12.7,'ocular',ocular);
  // Radial dark exterior rib fingers remain fitted to the actual eyepiece
  // body, not an unseated floating decoration.
  const U=new T.Vector3(1,0,0),V=d.clone().cross(U).normalize(),mid=A0.clone().lerp(B0,.10);
  for(let j=0;j<18;j++){const a=j*Math.PI/9,rad=U.clone().multiplyScalar(17.9*Math.cos(a)).addScaledVector(V,17.9*Math.sin(a)),q=mid.clone().add(rad);shaft('Ocular integrated external rib '+s+' '+j,'black',q.clone().addScaledVector(d,-4).toArray(),q.clone().addScaledVector(d,1).toArray(),.9,'ocular',ocular,null,12)}
 }
 // Tall black legacy F40 side-camera C-mount configuration inferred from
 // KNI-specific documentary reference. Exact installed dimensions unknown.
 const adapter=group('Seated F40 C-mount and vertical adapter assembly',ocular);parts.adapter=adapter;
 cyl('C-mount seated exterior silver microscope flange','satin',[0,419,-48],26,8,'adapter',adapter,'y',null,56);
 cyl('C-mount passive black attachment collar','black',[0,435,-48],24,24,'adapter',adapter,'y',null,56);
 cyl('F40 lower passive vertical barrel','black',[0,463,-48],20,32,'adapter',adapter,'y',null,56);
 cyl('F40 tall sealed documentary optical adapter barrel','black',[0,525,-48],19,92,'adapter',adapter,'y',null,64);
 cyl('F40 upper retained adapter shoulder collar','charcoal',[0,575,-48],17.7,8,'adapter',adapter,'y',null,56);
 roundBox('F40 upper passive exterior cable socket seat','charcoal',[0,580.5,-48],[28,3,28],3,'adapter',adapter,null,'y');
 cyl('F40 upper external fiber seating socket','steel',[0,585,-48],7.5,6,'fiber',adapter,'y',null,40);
 cyl('F40 inert plugged fiber coupling shell','satin',[0,592,-48],6,8,'fiber',adapter,'y',null,40);
 cyl('F40 upper fiber strain relief','rubber',[0,599,-48],4.0,6,'fiber',adapter,'y',null,32);
 // Identity uses a tiny fitted flat exterior badge physically embedded in
 // the cylindrical seal, not unsupported floating text.
 roundBox('F40 seated side identity relief backing','charcoal',[0,532,-29.6],[22,11,3],2,'adapter',adapter);
 label('Upper documentary F40 identity',['F40'],'#e2e3d9',null,[0,532,-27.95],18,8,adapter);
 const camera=group('Seated external passive side camera',adapter);parts.camera=camera;
 cyl('Side camera actual mounted transverse optical collar','satin',[20,527,-48],12,8,'camera',camera,'x',null,40);
 cyl('Side camera sealed horizontal mounting tube','black',[51.5,527,-48],12,55,'camera',camera,'x',null,56);
 cyl('Side camera seated cylindrical exterior body','charcoal',[94,527,-48],22,30,'camera',camera,'x',null,56);
 cyl('Side camera exterior connection cap','satin',[110.5,527,-48],18,3,'camera',camera,'x',null,48);
 cyl('Side camera passive cable socket','black',[116.5,527,-48],5.5,9,'fiber',camera,'x',null,32);
 // Separate grounded receiver, source-informed legacy exterior only.
 const receiver=group('Separate grounded Filmetrics F40 receiver');parts.receiver=receiver;
 for(const x of [-344,-208])for(const z of [-109,37]){roundBox('Grounded external receiver foot '+x+' '+z,'rubber',[x,3,z],[18,20,6],2,'receiver',receiver,null,'y')}
 roundBox('Seated external receiver lower ivory shell','ivory',[-276,52,-35],[187,92,194],5,'receiver',receiver);
 // Actual vented receiver top shallow panel is separately fitted. Use
 // physically open slots over a distinct recessed dark backing.
 const recvTop=planeShape(173,177,5);for(const x of [-58,58])for(let j=0;j<12;j++)slot(recvTop,x,-26+j*5,18,2.2);
 roundBox('Receiver top recessed dark vent backing','charcoal',[-276,99,-35],[175,179,2],4,'receiver',receiver,null,'y');
 extrude('Receiver actual slotted ivory top cover','ivoryEdge',recvTop,3,[-276,101.5,-35],'receiver',receiver,'y');
 roundBox('Receiver source-family front passive face','charcoal',[-276,53,62.5],[178,79,3],3,'receiver',receiver);
 roundBox('Receiver passive green switch bezel','black',[-339,35,65.0],[20,19,3],2,'receiver',receiver);
 roundBox('Receiver inactive dark green switch face','green',[-339,35,67.2],[14,13,2],1.5,'controls',receiver);
 cyl('Receiver front blind source-family optical cap','satin',[-239,49,65],6,2,'receiver',receiver,'z',null,28);
 cyl('Receiver front passive indicator lens','green',[-220,32,65],2.4,2,'receiver',receiver,'z',null,24);
 label('Documentary receiver manufacturer identity',['FILMETRICS'],'#e3e6de',null,[-300,75,64.15],101,13,receiver);
 label('Documentary receiver legacy model',['F40'],'#e3e6de',null,[-222,68,64.15],31,11,receiver);
 // The printed legend sits completely below the physical switch bezel.
 label('Receiver passive switch legend',['INACTIVE'],'#e3e6de',null,[-322,21,64.15],43,8,receiver);
 // Exact serial port pitch unknown: sealed blind passive rear reliefs.
 roundBox('Receiver rear utility panel seated dark backing','charcoal',[-276,50,-133.2],[164,65,2.5],3,'receiver',receiver);
 for(const [x,n,w]of [[-312,'POWER',27],[-266,'HOST',17]]){
  roundBox('Receiver rear blind port bezel '+n,'black',[x,50,-135],[w,17,3],2,'receiver',receiver);
  roundBox('Receiver rear blind inset port face '+n,'satin',[x,50,-137],[w-5,11,1.2],1,'receiver',receiver);
  label('Receiver rear passive identity '+n,[n],'#e0e2da',null,[x,68,-134.6],35,8,receiver,[0,Math.PI,0]);
 }
 cyl('Receiver rear seated fiber coupling collar','satin',[-216,72,-136],8,6,'fiber',receiver,'z',null,40);
 cyl('Receiver rear plugged passive fiber coupling','steel',[-216,72,-143],5.7,8,'fiber',receiver,'z',null,40);
 cyl('Receiver rear passive strain relief','rubber',[-216,72,-150],3.8,6,'fiber',receiver,'z',null,32);
 // Source cable routes external and grounded at their visible endpoints.
 // Long cable is intentionally not a live optical fiber or hardware path.
 const cables=group('External passive fitted cable paths');parts.cables=cables;
 tube('Same external passive F40 curved fiber lead','charcoal',[[0,602,-48],[0,615,-48],[-17,626,-75],[-82,626,-130],[-167,535,-188],[-216,390,-220],[-236,215,-222],[-225,108,-199],[-216,72,-166],[-216,72,-153]],2.25,'fiber',cables);
 // Camera lead ends in a documented passive blind exterior service socket
 // on the selected host, not a free-floating lead or actual data pathway.
 const term=group('Passive host rear connection relief',stand);
 roundBox('Host rear passive camera-service blind port seat','charcoal',[55,116,-255.8],[23,23,3],3,'controls',term);
 cyl('Host rear passive camera-service connector collar','steel',[55,116,-260],6,6,'fiber',term,'z',null,32);
 cyl('Host rear passive camera cable strain relief','rubber',[55,116,-266],3.7,6,'fiber',term,'z',null,24);
 tube('Same passive side camera exterior cable','rubber',[[121,527,-48],[134,527,-48],[154,516,-66],[177,464,-115],[182,350,-182],[179,225,-253],[145,142,-281],[85,116,-285],[55,116,-278],[55,116,-269]],1.65,'fiber',cables);
 // A fitted passive lamphouse cable and rear source chassis seat.
 cyl('Lamp rear passive cable strain relief','rubber',[38,307,-399],4,6,'fiber',lamp,'z',null,24);
 roundBox('Host rear lamp cable passive seat','charcoal',[-55,152,-256],[24,22,3],2,'controls',term);
 cyl('Host rear lamp cable attached socket','rubber',[-55,152,-262.5],4,10,'fiber',term,'z',null,24);
 tube('Same passive rear lamphouse external cable','rubber',[[38,307,-402],[38,307,-414],[23,289,-421],[-31,231,-413],[-59,176,-348],[-55,152,-282],[-55,152,-267.5]],2.5,'fiber',cables);
 label('Host rear passive service identity',['DOCUMENTARY ONLY'],'#333c3c',null,[0,185,-255.15],122,11,term,[0,Math.PI,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded dry documentary pose');state={turret:p.turret,focus:p.focus,x:p.x,z:p.z};focus.position.y=-FOCUS_TRAVEL*p.focus;turret.rotation.y=TURRET_ANGLE*p.turret;xslide.position.x=STEP*p.x;zslide.position.z=STEP*p.z;for(const [s,g]of focusKnobs)g.rotation.x=s*Math.PI*.25*p.focus;driveX.rotation.y=Math.PI*.6*p.x;driveZ.rotation.y=Math.PI*.6*p.z;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===4&&['turret','focus','x','z'].every(k=>Number.isFinite(p[k]))&&p.turret>=0&&p.turret<=1&&p.focus>=0&&p.focus<=1&&Math.abs(p.x)<=1&&Math.abs(p.z)<=1&&(!terminal||[0,1].includes(p.turret)&&[0,1].includes(p.focus)&&[-1,0,1].includes(p.x)&&[-1,0,1].includes(p.z))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(a==='focus')return {...p,focus:1-p.focus};if(a==='turret')return {...p,turret:1-p.turret};if(!ACTIONS.includes(a))return null;const k=a[0],d=a.endsWith('plus')?1:-1,v=p[k]+d;if(v<-1||v>1)return null;return {...p,[k]:v}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:8}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','f40-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','f40-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','f40-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','f40-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','f40-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',turret:'BUTTON',focus:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='f40-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='f40-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
