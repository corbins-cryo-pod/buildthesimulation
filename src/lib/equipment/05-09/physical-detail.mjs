import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-09/versaprobe-ii.glb',bytes:549600,sha:'ac0a785976c9dbf077a2a71ffaf2fba5de174ee4a6ad97644c76ce36bf857edc'},history:{url:'/simulations/crystal-palace/working-models/05-09.glb.gz',bytes:213420,sha:'f8de4f6a264d045821330a9d8c8dcd786a820da4613a87702cf56737cdf07d6b',rawBytes:1337020,rawSha:'c579ba1af85be53d3c7902182c4ac55713593cf9947dc9f8b5a043c7a705bfd1'}});
export const DIMENSIONS=Object.freeze({holderDiameter:.025,transferTravel:.410,mainAxis:[.23,1.13,.135],introAxis:[.64,1.13,.135],coverSeat:[.80,.872,.40]});
export const REST=Object.freeze({cover:0,transfer:0,cut:0});
export const ACTIONS=Object.freeze(['cover','transfer','cut']);
export const DURATIONS=Object.freeze({cover:1800,transfer:1600,cut:260});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.238,.016,-1.25525]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.55,2.05,3.90],target:[-.30,.89,.15],height:2.37,width:3.60},
 front:{eye:[-.29,1.13,4.2],target:[-.29,.88,.12],height:2.18,width:3.58},
 side:{eye:[3.1,1.65,1.1],target:[-.24,.89,.14],height:2.36,width:3.56},
 rear:{eye:[-2.25,2.04,-3.42],target:[-.30,.89,.12],height:2.37,width:3.60},
 chamber:{eye:[1.78,1.84,2.0],target:[.27,1.19,.13],height:.94,width:1.33},
 analyzer:{eye:[-.35,1.66,1.19],target:[.04,1.29,.125],height:.64,width:.73},
 intro:{eye:[1.14,1.88,.94],target:[.65,1.285,.16],height:.44,width:.56},
 cover:{eye:[1.42,1.72,1.31],target:[.739,1.08,.289],height:.69,width:.71},
 transfer:{eye:[.75,1.76,1.08],target:[.50,1.14,.135],height:.42,width:.84},
 holder:{eye:[.70,1.24,.25],target:[.64,1.125,.135],height:.065,width:.075},
 analysis:{eye:[.30,1.30,.30],target:[.23,1.125,.135],height:.10,width:.13},
 rack:{eye:[-.50,1.28,2.0],target:[-.789,.96,.43],height:1.85,width:.72},
 controls:{eye:[-.29,.83,1.65],target:[-.789,.865,.47],height:.46,width:.53},
 workstation:{eye:[-.94,1.72,1.71],target:[-1.44,.91,.26],height:1.74,width:1.02},
 cabinet:{eye:[1.53,.82,1.93],target:[.30,.45,.25],height:1.03,width:1.42}
});
export const PARTS=Object.freeze({
 cabinet:'OEM photo-based low warm-white cabinet, dark side panel, grounded exterior structure, inferred local dimensions and seats.',
 rack:'Source-photo-informed tall separate rack, passive gray module faces, unpowered visible controls and slots.',
 workstation:'OEM photo-based two-tier wheeled workstation, upper monitor and printer silhouette, lower monitor, host tower and seated keyboard. No copied software or live signal.',
 chamber:'Source-photo-informed exterior central metallic cylindrical vessel, actual hollow documentary shell with supports and passive end collars. Internal geometry is inferred display only, not pressure equipment.',
 analyzer:'Observed rounded silver analyzer housing and fitted external collars. No internal working optics, voltages or acquisition.',
 source:'Observed passive column silhouettes and capped external flanges; no radiation, working emitter, vacuum or electrical connection.',
 ports:'Fitted passive exterior service silhouettes, blind backing and undriven visible couplers. No real flow or utility operations.',
 intro:'Separate introductory sample chamber, true top opening and inferred shell dimensions. Yale photo and source holder evidence; no vacuum operation.',
 cover:'Same removable transparent cover in a bounded dry lift-and-park illustration on a fabricated rest, not an OEM travel or procedure.',
 transfer:'Same supported passive fork and retained carrier, dry longitudinal illustration only, no OEM exchange sequence or travel certification.',
 carrier:'Same documented nominal 25 mm circular regular holder, source-observed grooved metal shape and openings; small inert witness coupons.',
 stage:'Inferred inert internal support below the dry carrier path, no working stage, actual docking or calibration.',
 fasteners:'Physically seated inferred exterior fasteners and fittings, visually documentary only.',
 controls:'Passive cap, switch and inset indicator reliefs. Nothing turns on or certifies an interlock.',
 plaque:'Reconstructed documentary identities and dry legends; not copied installation labels.'
});
const MM=x=>x*.001;
const M={ivory:[0xd3d6cf,.52,.13],ivoryEdge:[0xb8beb9,.54,.25],steel:[0xc1c8c7,.31,.78],satin:[0x9ba6a8,.44,.67],darkSteel:[0x485256,.49,.55],gray:[0x687376,.65,.28],panel:[0x505658,.68,.12],black:[0x24282a,.73,.08],rubber:[0x151a1a,.86,.04],white:[0xe0e2d8,.61,.07],screen:[0x17272d,.48,.2],blue:[0x2c4d63,.50,.15],red:[0xb9322b,.56,.09],yellow:[0xe6b841,.59,.07],green:[0x607a54,.65,.05],brass:[0xb69b61,.38,.56],gold:[0xb79a54,.45,.5],sample:[0x58737a,.44,.31],dark:[0x202629,.63,.09]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='ULVAC-PHI PHI 5000 VersaProbe II documentary reconstruction';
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

 // Exact inferred enclosure surfaces with true separate mounted skins.
 const cabinet=group('Low stationary grounded instrument cabinet');parts.cabinet=cabinet;
 for(const x of [-316,892])for(const z of [-250,421]){
  cyl('Grounded cabinet rubber foot '+x+' '+z,'rubber',[x,10,z],29,20,'cabinet',cabinet,'y',null,32);
  cyl('Cabinet foot fitted metal threaded collar '+x+' '+z,'satin',[x,30,z],15,20,'cabinet',cabinet);
 }
 // Lower chassis bottom y40 is exactly supported by each collar.
 roundBox('Cabinet lower structural plinth','darkSteel',[288,57,85],[1256,741,34],7,'cabinet',cabinet,null,'y');
 for(const x of [-331,907])for(const z of [-266,436])box('Fixed vertical cabinet corner support '+x+' '+z,'satin',[x,453.75,z],[28,759.5,28],'cabinet',cabinet);
 box('Front cabinet fixed white formed skin','ivory',[288,451,458],[1210,742,12],'cabinet',cabinet);
 box('Left cabinet white end skin','ivory',[-334,451,85],[12,742,670],'cabinet',cabinet);
 box('Dark right cabinet external skin','black',[910,451,85],[12,742,670],'cabinet',cabinet);
 box('Rear cabinet inferred passive closure','panel',[288,451,-280],[1210,742,12],'cabinet',cabinet);
 // Concealed continuous upper/lower seats support all four fixed skins.
 for(const y of [82,821]){box('Internal front and rear skin grounded rail '+y,'satin',[288,y,445],[1220,20,14],'cabinet',cabinet);box('Internal rear skin rail '+y,'satin',[288,y,-267],[1220,20,14],'cabinet',cabinet)}
 for(const x of [-324,900])for(const y of [82,821])box('Internal cabinet end skin seat '+x+' '+y,'satin',[x,y,85],[18,20,690],'cabinet',cabinet);
 roundBox('Continuous brushed cabinet instrument tabletop','steel',[288,848.5,85],[1260,760,30],7,'cabinet',cabinet,null,'y');
 for(const x of [-306,882])for(const z of [-259,429])cyl('Top deck seated structural keeper '+x+' '+z,'satin',[x,864.5,z],7,2,'fasteners',cabinet,'y',null,24);
 for(const x of [-295,0,575,880])for(const y of [117,787])cyl('White cabinet front seated screw '+x+' '+y,'satin',[x,y,464.7],4.8,1.4,'fasteners',cabinet,'z',null,24);
 // Right dark side real blind recessed vent reliefs on a separated panel.
 const vents=planeShape(286,214,5);for(let k=0;k<13;k++)slot(vents,-114+k*19,0,7,146);
 extrude('Right dark formed blind vent panel','darkSteel',vents,3,[918.5,335,-75],'cabinet',cabinet,'x');
 box('Right side passive vent back seat','black',[915.75,335,-75],[2.5,218,290],'cabinet',cabinet);
 for(const z of [-208,58])for(const y of [238,432])cyl('Right passive vent panel seated keeper '+z+' '+y,'satin',[920.4,y,z],3.3,1.8,'fasteners',cabinet,'x',null,20);
 // Source observed cabinet emergency-form red cap; unpowered relief.
 roundBox('Cabinet observed yellow passive relief back plate','yellow',[813,713,466.5],[74,74,5],7,'controls',cabinet);
 annulus('Cabinet passive red relief black seated surround','black',[813,713,473.5],23,13,9,'controls',cabinet,'z');
 cyl('Cabinet observed red passive mushroom cap','red',[813,713,484],17,14,'controls',cabinet,'z',null,40);
 label('Cabinet documentary cap scope',['INACTIVE'],'#24302d',null,[813,664,464.1],72,12,cabinet);
 label('Cabinet inferred service plate identity',['PHI 5000','VERSAPROBE II'],'#354748',null,[42,751,464.1],330,75,cabinet);
 // Source fixture external backs are intentionally passive blind sockets.
 for(const [x,y] of [[-140,568],[80,568],[300,568],[520,568],[740,568]]){
  annulus('Rear passive inferred service surround '+x,'satin',[x,y,-290],18,9,8,'ports',cabinet,'z');
  cyl('Rear passive blind service closure '+x,'dark',[x,y,-287],8.8,2,'ports',cabinet,'z',null,24);
 }
 label('Rear documentary service scope',['PASSIVE EXTERIOR · INFERRED'],'#daddd2',null,[288,655,-286.1],640,35,cabinet,[0,Math.PI,0]);
 // Actual cylindrical main shell on two contoured support saddles.
 const chamber=group('Stationary central documentary main enclosure');parts.chamber=chamber;
 const cutaway=group('Documentary hidden outer vessel and intro faces',chamber);parts.cutaway=cutaway;
 for(const x of [75,365]){
  const S=new T.Shape();S.moveTo(MM(-115),MM(863.5));S.lineTo(MM(115),MM(863.5));
  for(let k=0;k<=32;k++){const z=115-230*k/32;S.lineTo(MM(z),MM(1130-Math.sqrt(205*205-z*z)+.3))}
  S.closePath();extrude('Contoured main vessel saddle '+x,'darkSteel',S,42,[x,0,135],'chamber',chamber,'x');
  roundBox('Main saddle grounded spreader '+x,'satin',[x,871.5,135],[75,275,16],4,'chamber',chamber,null,'y');
  for(const z of [15,255])cyl('Main saddle spreader seated keeper '+x+' '+z,'steel',[x,880.5,z],5.7,2,'fasteners',chamber,'y',null,24);
 }
 const hullShell=annulus('Actual hollow central main cylindrical envelope','steel',[230,1130,135],205,195,380,'chamber',cutaway,'x');
 // End flanges both have true bore and seat onto shell at exact axial endpoints.
 for(const x of [26,434]){
  annulus('Main cylinder thick end flange '+x,'satin',[x,1130,135],225,174,28,'chamber',cutaway,'x');
  for(let k=0;k<18;k++){const a=k*2*Math.PI/18,y=1130+210*Math.cos(a),z=135+210*Math.sin(a);
   cyl('Main chamber flange seated bolt '+x+' '+k,'steel',[x+(x<200?-16:16),y,z],8,6,'fasteners',cutaway,'x',null,16)}
 }
 // Blind left external closing bulkhead; right side true reduced passage.
 cyl('Main enclosure left opaque documentary closing disk','steel',[14,1130,135],174,12,'chamber',cutaway,'x',null,64);
 annulus('Main enclosure right reducing plate true central passage','steel',[446,1130,135],174,59,12,'chamber',cutaway,'x');
 annulus('Main to intro joined hollow transition tube','steel',[496,1130,135],69,59,88,'intro',chamber,'x');
 for(const x of [454,538]){annulus('Joined transfer collar '+x,'satin',[x,1130,135],81,59,12,'intro',chamber,'x');for(let k=0;k<10;k++){const a=k*Math.PI/5;cyl('Seated transition collar fastener '+x+' '+k,'steel',[x+(x<500?-7:7),1130+74*Math.cos(a),135+74*Math.sin(a)],4.5,3,'fasteners',chamber,'x',null,16)}}
 // External viewing port silhouette: sealed behind real rim, no live optical path.
 function portFace(n,q,r,axis,p=cutaway){
  annulus(n+' fitted outer flange','satin',q,r,r*.70,17,'ports',p,axis);
  const sign=1,v=axis==='z'?2:axis==='y'?1:0,face=[...q];face[v]+=sign*8;
  annulus(n+' seated dark gasket rim','rubber',face,r*.70,r*.55,5,'ports',p,axis);
  const blind=[...face];blind[v]-=1;
  // Real concealed axial retention ledge: both the gasket and window
  // back seat on its forward face, not mismatched radial facets.
  const rear=[...q];rear[v]+=4.5;annulus(n+' concealed axial window support ledge','darkSteel',rear,r*.70,r*.50,2,'ports',p,axis);
  cyl(n+' dark sealed documentary window','screen',blind,r*.55-.15,3,'ports',p,axis,null,56);
  for(let k=0;k<10;k++){const a=k*Math.PI/5,P=[...q];P[v]+=10;const dims=[0,1,2].filter(k=>k!==v);P[dims[0]]+=r*.855*Math.cos(a);P[dims[1]]+=r*.855*Math.sin(a);cyl(n+' seated fastener '+k,'steel',P,Math.max(3,r*.045),3,'fasteners',p,axis,null,18)}
 }
 // Main body front port installed on curved hull with inferred saddle transition.
 // Build actual rear ring from exact indexed outer shell ray seats,
 // not a flat separated tube on a curved cylinder. Both rear contour
 // rings follow the actual faceted hull, with a tiny inferred weld seat.
 function conformingPort(name,m,center,axis,ro,ri,end,owner,parent){
  root.updateMatrixWorld(true);const points=[],tri=[],N=64,dim=axis==='z'?2:1,ds=[0,1,2].filter(k=>k!==dim);
  for(const [radius,front]of [[ro,false],[ro,true],[ri,false],[ri,true]])for(let j=0;j<N;j++){
   const a=j*2*Math.PI/N,q=[...center];q[ds[0]]+=radius*Math.cos(a);q[ds[1]]+=radius*Math.sin(a);
   if(front)q[dim]=end;else {const pos=[...q],dir=[0,0,0];pos[dim]+=1000;dir[dim]=-1;const ray=new T.Raycaster(new T.Vector3(...pos.map(MM)),new T.Vector3(...dir),0,4),hit=ray.intersectObject(hullShell,false)[0];if(!hit)throw Error('Exact outer shell conforming port seat unavailable: '+name);q[dim]=hit.point.toArray()[dim]*1000-.12}
   points.push(q)
  }
  for(let j=0;j<N;j++){let k=(j+1)%N;for(const [u,v]of [[0,1],[1,3],[3,2],[2,0]])tri.push(u*N+j,v*N+j,v*N+k,u*N+j,v*N+k,u*N+k)}
  return solid(name,m,points,tri,owner,parent)
 }
 conformingPort('Front actual conforming viewport collar','steel',[230,1130,135],'z',116,93,392.5,'ports',cutaway);
 portFace('Front sealed observed viewport',[230,1130,401],126,'z');
 // Sculptural exterior analyzer dome and collar assembly, not internal optics.
 const analyzer=group('Rounded observed sealed analyzer exterior',chamber);parts.analyzer=analyzer;
 const A=[10,1203,135],B=[-95,1320,135],C=[-145,1376,135];shaft('Analyzer fitted oblique metal neck','steel',A,B,65,'analyzer',analyzer);
 shaftRing('Analyzer true external bolted coupling rim','satin',[-7,1222,135],[-27,1244,135],87,65,'analyzer',analyzer);
 shaftRing('Analyzer domed housing base collar','satin',B,C,115,64,'analyzer',analyzer);
 const delta=new T.Vector3(...C.map(MM)).sub(new T.Vector3(...B.map(MM))).normalize();
 const lathe=[];lathe.push(new T.Vector2(0,0),new T.Vector2(MM(116),0));for(let k=1;k<48;k++){const a=k*Math.PI/96;lathe.push(new T.Vector2(MM(116*Math.cos(a)),MM(103*Math.sin(a))))}lathe.push(new T.Vector2(0,MM(103)));
 const dome=mesh('Observed rounded silver sealed analyzer housing',new T.LatheGeometry(lathe,72),'steel',C,'analyzer',analyzer);dome.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta);
 // Passive end cover fitted onto external housing, no working optics.
 // The closed dome is not supplemented by undocumented rear machinery.
 for(const z of [45,225]){shaft('Analyzer external brace shoulder '+z,'satin',[-70,1280,z],[-10,1222,z],15,'analyzer',analyzer);shaft('Analyzer external fitted brace rod '+z,'darkSteel',[-10,1222,z],[34,1178,z],10,'analyzer',analyzer)}
 // Two observed curved external stainless tubes; capped passive surfaces.
 for(const [j,dy,dz]of [[0,0,0],[1,-48,32]]){
  const A=[-68+35*j,1295-39*j,190],B=[-58+35*j,1286-39*j,221];
  shaft('Analyzer passive external tube seated base '+j,'satin',A,B,15,'ports',analyzer);
  const end=[68+40*j,1170+dy,342+dz];tube('Observed curved external steel tube silhouette '+j,'steel',[B,[-31+30*j,1251+dy,299+dz],[7+20*j,1226+dy,360+dz],[47+25*j,1201+dy,373+dz],end],12,'ports',chamber);
  const mount=[end[0],end[1],135+Math.sqrt(205**2-(end[1]-1130)**2)-2];
  shaft('Main curved tube seated external collar '+j,'satin',mount,end,17,'ports',cutaway);
 }
 // Exterior vertical source and passive accessory columns physically seat on hull.
 const source=group('Stationary passive column exterior silhouettes',chamber);parts.source=source;
 for(const [i,x,z,r,h]of [[0,260,135,57,170],[1,365,55,37,160],[2,370,219,34,121]]){
  const hull=1130+Math.sqrt(205*205-(z-135)**2);
  const upper=hull+23;conformingPort('Inferred exterior source conforming mounting shoulder '+i,'satin',[x,1130,z],'y',r+12,r*.70,upper,'source',source);
  cyl('Closed passive mounting throat insert '+i,'darkSteel',[x,upper-3,z],r*.69,6,'source',source,'y',null,48);
  cyl('Closed passive column housing '+i,'steel',[x,hull+23+h/2,z],r,h,'source',source,'y',null,56);
  annulus('Passive exterior crown collar '+i,'satin',[x,hull+23+h+3,z],r+8,r*.63,6,'source',source,'y');
  cyl('Sealed flat passive crown insert '+i,'darkSteel',[x,hull+23+h+3.5,z],r*.62,7,'source',source,'y',null,48);
  for(let k=0;k<8;k++){const a=k*Math.PI/4;cyl('Seated passive crown keeper '+i+' '+k,'steel',[x+(r+3)*Math.cos(a),hull+23+h+7.4,z+(r+3)*Math.sin(a)],3.1,3,'fasteners',source,'y',null,16)}
 }
 // Vertical external source support rests on cabinet deck at both ends.
 for(const x of [398,473]){cyl('Grounded passive vertical external assembly supporting foot '+x,'rubber',[x,876,340],18,25,'source',chamber,'y',null,32);shaft('Passive seated external U-support '+x,'satin',[x,888.5,340],[x,1247,342],12,'source',chamber);}
 tube('Observed curved external support crossover','steel',[[398,1247,342],[410,1305,342],[435,1327,342],[460,1305,342],[473,1247,342]],12,'source',chamber);
 // Genuine open intro chamber, exterior dimensions inferred from photos. 
 const intro=group('Stationary separate top access intro chamber',chamber);parts.intro=intro;
 const introCut=group('Documentary hidden top and front intro skin',intro);parts.introCut=introCut;
 roundBox('Grounded intro chamber support plinth','steel',[640,879.5,135],[212,190,32],4,'intro',intro,null,'y');
 for(const x of [567,713])for(const z of [69,201])cyl('Intro chamber grounded supporting column '+x+' '+z,'satin',[x,965.5,z],15,140,'intro',intro);
 box('Intro chamber continuous floor','steel',[640,1040,135],[192,14,174],'intro',intro);
 for(const x of [544,736]){
  const side=planeShape(174,208,4);hole(side,0,0,57);
  extrude('Intro chamber true axial passage side '+x,'steel',side,12,[x,1151,135],'intro',intro,'x');
  // Side wall bore center1151 differs from dry transfer shaft1130 by21; bore clearance57.
  annulus('Intro chamber side fitted true bore flange '+x,'satin',[x+(x<640?-8:8),1151,135],75,57,8,'intro',intro,'x');
  for(let k=0;k<10;k++){const a=k*Math.PI/5;cyl('Intro side flange seated keeper '+x+' '+k,'steel',[x+(x<640?-14:14),1151+66*Math.cos(a),135+66*Math.sin(a)],4,4,'fasteners',intro,'x',null,20)}
 }
 // Front/back fixed shell walls, true circular opening through top plate. 
 box('Intro chamber formed front wall','steel',[640,1151,228],[180,208,12],'intro',introCut);
 box('Intro chamber formed rear wall','steel',[640,1151,42],[180,208,12],'intro',introCut);
 const top=planeShape(192,186,5);hole(top,0,0,74);
 extrude('Intro chamber actual top plate with circular through-opening','steel',top,14,[640,1262,135],'intro',introCut,'y');
 annulus('Intro chamber actual open top access neck','steel',[640,1288,135],84,74,40,'intro',introCut,'y');
 annulus('Intro chamber open upper annular flange','satin',[640,1312,135],92,74,8,'intro',introCut,'y');
 annulus('Intro cover passive black recessed seating gasket','rubber',[640,1317,135],82,72,2,'intro',introCut,'y');
 for(let k=0;k<12;k++){const a=k*Math.PI/6;cyl('Intro top flange seated screw '+k,'steel',[640+87*Math.cos(a),1317,135+87*Math.sin(a)],3.8,2,'fasteners',introCut,'y',null,20)}
 // Additional source visible side window on front wall, sealed dry blind.
 shaftRing('Intro side viewing port external collar','steel',[640,1147,232],[640,1147,253],53,39,'ports',introCut);
 portFace('Intro sealed side inspection window',[640,1147,260],59,'z',introCut);
 // Camera silhouette beside opening, inferred support and inactive cap only.
 box('Intro observation camera fitted seat','satin',[748,1262,215],[32,15,28],'intro',introCut);
 roundBox('Passive intro observation camera enclosure','darkSteel',[760,1300,215],[29,61,32],3,'intro',introCut);
 cyl('Passive intro camera closed lens end','screen',[760,1331,215],10,2,'intro',introCut,'y',null,32);
 // Same removable glass cover with actual radial fit and seating lip.
 const cover=group('Same removable dry intro glass cover');parts.cover=cover;
 annulus('Same removable intro cover stainless outer ring','steel',[640,1324,135],91,69.5,12,'cover',cover,'y','cover');
 annulus('Same removable cover inner ledge supporting glass','satin',[640,1320,135],69.5,66,4,'cover',cover,'y','cover');
 const glass=new T.MeshPhysicalMaterial({name:'Documentary clear cover',color:0x9bbcc3,metalness:0,roughness:.20,transparent:true,opacity:.19,depthWrite:false,side:T.DoubleSide});
 cyl('Same removable clear documentary cover disk',glass,[640,1325,135],69.45,6,'cover',cover,'y',null,96);
 for(const x of [565,715])cyl('Same cover passive external grip relief '+x,'satin',[x,1331,135],8,2,'cover',cover,'y','cover',28);
 // The separate inferred parking cradle physically supports same removable cover.
 const rest=group('Inferred non-operational padded cover parking cradle',cabinet);parts.coverRest=rest;
 annulus('Cover parking grounded broad charcoal rest','black',[800,866.75,400],99,65,6.5,'cover',rest,'y');
 annulus('Cover parking padded supported seating ring','rubber',[800,870.5,400],90,69.5,3,'cover',rest,'y');
 // Actual fixed shaft bearing and passive external transfer grip silhouette.
 const transferFixed=group('Fixed exterior transfer shaft bore and seat',intro);parts.transferFixed=transferFixed;
 shaftRing('Fixed true external transfer bearing sleeve','steel',[742,1130,135],[855,1130,135],24,10.3,'transfer',transferFixed);
 for(const x of [753,847])annulus('Fixed bearing sleeve end flange '+x,'satin',[x,1130,135],34,10.3,12,'transfer',transferFixed,'x');
 box('Fixed annular bearing support seated bracket','satin',[799,1093,135],[83,26,46],'transfer',transferFixed);
 shaft('Bearing support grounded pedestal','steel',[799,863.5,135],[799,1080,135],18,'transfer',transferFixed);
 // One continuous moving rod, same real fork and carrier retained throughout dry translation.
 const transfer=group('Same dry horizontal transfer rod and fork');parts.transfer=transfer;
 shaft('Same polished passive dry transfer shaft','steel',[655,1130,135],[1290,1130,135],8,'transfer',transfer,'transfer');
 cyl('Same transfer outer passive black cylindrical grip','rubber',[1312,1130,135],31,44,'transfer',transfer,'x','transfer',56);
 cyl('Same transfer outer passive silver end cap','steel',[1340,1130,135],24,12,'transfer',transfer,'x','transfer',48);
 cyl('Same transfer grip seated end collar','satin',[1286,1130,135],17,8,'transfer',transfer,'x','transfer',40);
 // Crossbar and two prongs fit within the documented grooved holder silhouette.
 box('Same fork connected inner transfer shoulder','satin',[662,1126,135],[18,8,28],'transfer',transfer,'transfer');
 for(const sign of [-1,1]){
  box('Same fork retaining prong '+sign,'satin',[642,1122,135+sign*11.65],[24,2,2.2],'transfer',transfer,'transfer');
  box('Same fork prong connected heel '+sign,'satin',[654.5,1122,135+sign*11.65],[3,2,2.2],'transfer',transfer,'transfer');
 }
 // Nominal 25 mm author-reconstructed grooved carrier, top opening and back recess.
 const carrier=group('Same nominal 25 mm regular passive sample holder',transfer,[640,0,135]);parts.carrier=carrier;
 annulus('Same holder bottom annular grooved flange','steel',[0,1119,0],12.5,8.5,4,'carrier',carrier,'y');
 annulus('Same holder visible cylindrical waist with rear cavity','satin',[0,1122.5,0],10.4,8.5,3,'carrier',carrier,'y');
 const rim=profile(Array.from({length:96},(_,j)=>{const a=j*Math.PI/48,r=Math.abs(Math.PI-Math.abs(Math.atan2(Math.sin(a),Math.cos(a))))<.16?10.8:12.5;return [r*Math.cos(a),r*Math.sin(a)]}));for(const z of [-6.5,6.5])hole(rim,0,z,1.1);
 extrude('Same 25 mm holder top plate two real witness holes and edge notch','steel',rim,3,[0,1125.5,0],'carrier',carrier,'y');
 box('Same inert square specimen witness A','sample',[-3,1127.4,0],[4,.8,4],'carrier',carrier);
 box('Same inert small metallic witness B','gold',[3,1127.4,0],[3.6,.8,3.6],'carrier',carrier);
 // An inferred static documentary support below the carrier in the main chamber,
 // distinct from the moving fork; no transfer of custody or actual stage docking.
 const stage=group('Fixed inferred inert main stage support below dry path',chamber);parts.stage=stage;
 cyl('Fixed stage lower supported pedestal','satin',[230,989,135],31,108,'stage',stage,'y',null,48);
 cyl('Fixed stage upper passive support body','darkSteel',[230,1072,135],47,58,'stage',stage,'y',null,56);
 cyl('Fixed stage upper documentary face','steel',[230,1109,135],49,16,'stage',stage,'y',null,56);
 annulus('Fixed stage passive external flange relief','satin',[230,1105,135],53,49,8,'stage',stage,'y');
 // Physically seated tall electronics rack: white rails + gray passive module stack.
 const rack=group('Separate grounded tall documentary electronics rack');parts.rack=rack;
 for(const x of [-1025,-553])for(const z of [-222,385]){
  cyl('Grounded electronics rack black foot '+x+' '+z,'rubber',[x,11,z],23,22,'rack',rack,'y',null,32);
  cyl('Rack foot actual upper metal shoulder '+x+' '+z,'satin',[x,31,z],12,18,'rack',rack,'y');
 }
 roundBox('Tall rack lower grounded plinth','ivoryEdge',[-789,54,81],[546,672,28],5,'rack',rack,null,'y');
 for(const x of [-1046,-532])for(const z of [-236,397])box('Tall rack stationary full height edge upright '+x+' '+z,'ivoryEdge',[x,961.5,z],[28,1787,28],'rack',rack);
 for(const x of [-1054,-524])box('Tall rack white side skin '+x,'ivory',[x,951,81],[12,1766,606],'rack',rack);
 box('Tall rack grounded rear blind panel','panel',[-789,951,-245],[498,1766,12],'rack',rack);
 box('Tall rack continuous passive module backing','black',[-789,951,402],[498,1766,24],'rack',rack);
 roundBox('Tall rack observed upper white cover','ivory',[-789,1868,81],[550,672,26],5,'rack',rack,null,'y');
 // Source front broadly blank upper module faces and more detailed lower bank.
 const mods=[[1719,180],[1524,196],[1320,194],[1150,132],[1000,158],[850,132],[714,124],[579,124],[446,118],[316,110],[204,98],[115,72]];
 for(const [j,[y,h]]of mods.entries()){
  roundBox('Seated passive rack module face '+j,j===2?'gray':'panel',[-789,y,427],[474,h,26],3,'rack',rack);
  for(const x of [-1013,-565])for(const yy of [y-h/2+8,y+h/2-8])cyl('Rack module front seated mounting screw '+j+' '+x+' '+yy,'satin',[x,yy,441.15],3.1,2.3,'fasteners',rack,'z',null,20);
  if(j>5){const sz=Math.min(h-24,52),s=planeShape(194,sz,2);for(let i=0;i<9;i++)slot(s,-80+i*20,0,6,sz-8);
   extrude('Rack lower passive recessed grille '+j,'darkSteel',s,2,[-852,y,441],'rack',rack);
   box('Rack lower grille seated dark blind backing '+j,'black',[-852,y,439.7],[194,sz,.6],'rack',rack);
   for(const x of [-704,-655,-606])roundBox('Rack lower passive blank terminal '+j+' '+x,'dark', [x,y,443],[30,22,6],2,'controls',rack);
  }
 }
 roundBox('Rack observed passive control inset','darkSteel',[-789,850,444],[430,72,8],3,'controls',rack);
 for(const [i,x] of [-970,-906,-851,-800,-751,-700,-649,-600].entries()){
  annulus('Rack observed passive control seated bezel '+i,'black',[x,850,451],i===0?22:11,i===0?13:6,8,'controls',rack,'z');
  cyl('Rack passive indicator or relief face '+i,i===0?'red':i===1?'green':i===3?'yellow':'gray',[x,850,i===0?458:457.5],i===0?17:7,i===0?10:5,'controls',rack,'z',null,30);
 }
 box('Rack seated upper front documentary identity panel','gray',[-789,1840,418],[474,34,8],'rack',rack);
 label('Rack observed manufacturer-like documentary designation',['PHYSICAL ELECTRONICS'],'#e8eadf',null,[-789,1840,422.1],384,23,rack);
 label('Rack dry passive control legend',['CONTROLS · INACTIVE'],'#e1e1d5',null,[-789,890,440.1],246,15,rack);
 label('Rack passive lower bank legend',['PASSIVE MODULES'],'#d7ddd2',null,[-789,662,440.1],214,16,rack);
 for(const y of [250,600,1110,1570]){const s=planeShape(380,98,3);for(let j=0;j<10;j++)slot(s,-153+34*j,0,10,70);extrude('Rack inferred rear passive vent panel '+y,'black',s,2,[-789,y,-252],'rack',rack)}
 label('Rack rear documentary inference',['INFERRED REAR SERVICE FACE'],'#e1e0d7',null,[-789,1812,-251.2],423,28,rack,[0,Math.PI,0]);
 // Two-tier OEM-photo-informed passive workstation with real supports and casters.
 const workstation=group('Separate two-tier grounded host workstation');parts.workstation=workstation;
 for(const x of [-1789,-1101])for(const z of [-112,407]){
  cyl('Host grounded rubber caster wheel '+x+' '+z,'rubber',[x,24,z],24,17,'workstation',workstation,'x',null,32);
  box('Host caster fixed U-shape visible bracket '+x+' '+z,'satin',[x,46,z],[22,22,33],'workstation',workstation);
  box('Host grounded continuous leg '+x+' '+z,'ivoryEdge',[x,651.5,z],[36,1189,36],'workstation',workstation);
 }
 for(const y of [282,519,887,1248]){
  const depth=y===1248?340:566,z=y===1248?-3:150;
  roundBox('Workstation seated separate shelf '+y,'gray',[-1445,y,z],[736,depth,25],5,'workstation',workstation,null,'y');
  for(const x of [-1770,-1120])box('Shelf seated underside side runner '+x+' '+y,'ivoryEdge',[x,y-19,z],[25,14,depth],'workstation',workstation);
 }
 // Source upper table braces connect to lower structure rather than floating shelf.
 for(const x of [-1789,-1101])box('Upper monitor shelf front-to-rear bracket '+x,'ivoryEdge',[x,1230,148],[35,20,555],'workstation',workstation);
 function monitor(n,x,y,z,w,h){
  // Base bottom sits exactly atop shelf.
  roundBox(n+' dark passive stand base','black',[x,y+7,z],[w*.52,125,14],6,'workstation',workstation,null,'y');
  box(n+' actual pedestal neck','darkSteel',[x,y+50,z-36],[39,72,26],'workstation',workstation);
  roundBox(n+' dark passive housing back','black',[x,y+81+h/2,z-11],[w,h,41],6,'workstation',workstation);
  const f=planeShape(w,h,7);slot(f,0,0,w-21,h-22);
  extrude(n+' actual front bezel and opening','satin',f,8,[x,y+81+h/2,z+13.5],'workstation',workstation);
  box(n+' recessed dark inactive display','screen',[x,y+81+h/2,z+12],[w-21,h-22,5],'workstation',workstation);
  cyl(n+' passive power relief','darkSteel',[x+w*.40,y+86,z+18],2.6,1.5,'controls',workstation,'z',null,20);
  label(n+' documentary display heading',['PHI VERSAPROBE II'],'#d4dfd9',null,[x,y+81+h*.65,z+14.55],w*.78,h*.14,workstation);
  label(n+' inactive scope',['DRY DOCUMENTARY VIEW'],'#c8d4cb',null,[x,y+81+h*.35,z+14.55],w*.75,h*.12,workstation);
 }
 monitor('Upper observed auxiliary display',-1620,1260.5,-25,306,204);
 monitor('Lower observed host display',-1515,899.5,83,345,224);
 // Upper printer silhouette on exact shelf, no functional paper mechanism.
 roundBox('Observed upper passive printer housing','panel',[-1270,1344,-15],[300,167,235],11,'workstation',workstation);
 roundBox('Observed printer front passive output tray','black',[-1270,1300,107],[230,50,16],3,'workstation',workstation);
 for(let i=0;i<8;i++)box('Printer passive front rib relief '+i,'satin',[-1354+i*24,1301,117],[12,36,4],'workstation',workstation);
 // Lower host tower on desk, separate front fascia, passive ports.
 roundBox('Observed lower desk host tower shell','black',[-1215,1115,5],[140,431,285],5,'workstation',workstation);
 roundBox('Observed lower host tower inset silver fascia','satin',[-1215,1115,150],[130,417,5],3,'workstation',workstation);
 for(let j=0;j<5;j++)roundBox('Host tower passive slot cover '+j,'panel',[-1215,1035+j*36,154],[102,24,4],2,'workstation',workstation);
 cyl('Host tower passive button face','darkSteel',[-1215,1281,154],10,4,'controls',workstation,'z',null,30);
 // Seated keyboard and individually modeled physical keys.
 roundBox('Host actual passive keyboard seat','black',[-1494,909.5,364],[342,132,20],6,'workstation',workstation,null,'y');
 for(let j=0;j<5;j++)for(let i=0;i<18;i++){
  if(j===4&&i>=5&&i<=12)continue;
  roundBox('Passive individually fitted key '+j+' '+i,'darkSteel',[-1645+i*17.6,921.1,321+j*20],[15.2,16.4,3.2],1.4,'workstation',workstation,null,'y')
 }
 roundBox('Passive seated long keyboard spacebar','darkSteel',[-1495.4,921.1,401],[133,16.4,3.2],1.4,'workstation',workstation,null,'y');
 roundBox('Passive desk mouse resting on work surface','black',[-1260,909,375],[58,86,19],17,'workstation',workstation,null,'y');
 roundBox('Passive mouse button separation relief','darkSteel',[-1260,919,352],[2,35,1],.5,'workstation',workstation,null,'y');
 label('Workstation lower documentary equipment label',['DRY REFERENCE · NO ACQUISITION'],'#d6d9d1',null,[-1445,887,433.1],398,11,workstation);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded dry source pose');state={...p};
  const f=p.cover;
  // Three continuous, intentionally illustrative segments: lift, lateral translation,
  // and descent onto a separate inferred rest. Not a real instrument procedure.
  const t1=Math.min(1,f*3),t2=Math.max(0,Math.min(1,(f-1/3)*3)),t3=Math.max(0,Math.min(1,(f-2/3)*3));
  cover.position.set(.160*t2,.245*t1-.691*t3,.265*t2);
  transfer.position.x=-DIMENSIONS.transferTravel*p.transfer;
  cutaway.visible=p.cut<.5;introCut.visible=p.cut<.5;
  root.updateMatrixWorld(true);return {...state}
 }
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===3&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))&&!(p.cover>0&&p.transfer>0)}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid current canonical dry pose');if(!ACTIONS.includes(a))return null;if(a==='cover')return p.transfer===0?{...p,cover:1-p.cover}:null;if(a==='transfer')return p.cover===0&&p.cut===1?{...p,transfer:1-p.transfer}:null;return p.transfer===0?{...p,cut:1-p.cut}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!(h.object.userData.docComponent&&Array.isArray(h.object.userData.label?.lines))&&!h.object.material?.transparent)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=Math.max(v.height,v.width/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.001,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','vp-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','vp-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','vp-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','vp-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','vp-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',cover:'BUTTON',transfer:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='vp-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='vp-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}


