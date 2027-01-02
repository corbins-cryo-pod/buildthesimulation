import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-06/resmap-178.glb',bytes:396084,sha:'62fdd2a025ab7caa61b8a399ed996f84580498e27082de9b9b0c34f97f9ad5c1'},history:{url:'/simulations/crystal-palace/working-models/05-06.glb.gz',bytes:165310,sha:'8e9aad79c7dad994e14a4ca08afe32ad9cc77886af3106712d20a2ac98c9279f',rawBytes:645544,rawSha:'3b26b16f714d4ced5913d9883500c253423d1e5feb41eb4c67c44adef51c3685'}});
export const DIMENSIONS=Object.freeze({width:.3048,height:.254,depth:.4826,cartridgeDiameter:.0254,cartridgeHeight:.043,needleProjection:.0015,needleSpacing:.001,needleDiameter:.0004,waferDiameter:.1,dryGap:.003,stageTravel:.015,headTravel:.007});
export const STEP=.015,HEAD_TRAVEL=.007,SHIELD_ANGLE=-97*Math.PI/180,CHUCK_ANGLE=Math.PI/6,REST=Object.freeze({shield:0,head:0,stage:0,chuck:0});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.16,.89,-.65]);
export const ACTIONS=Object.freeze(['shield','head','stage-minus','stage-plus','chuck']);
export const VIEWS=Object.freeze({
 overview:{eye:[.86,.78,1.26],target:[.22,.275,0],height:.99},front:{eye:[.22,.32,1.40],target:[.22,.275,0],height:.96},side:{eye:[1.30,.44,0],target:[.22,.275,0],height:.91},rear:{eye:[-.66,.72,-1.11],target:[.22,.255,0],height:1.0},
 instrument:{eye:[.51,.60,.77],target:[0,.24,-.025],height:.69},shield:{eye:[-.44,.53,.75],target:[0,.35,-.045],height:.54},chuck:{eye:[.30,.42,.56],target:[0,.164,.020],height:.28},guide:{eye:[.102,.135,.165],target:[.063,.128,.065],height:.085},head:{eye:[.04,.222,.168],target:[0,.197,.020],height:.089},tips:{eye:[0,.190,.180],target:[0,.1735,.020],height:.020},controls:{eye:[.230,.168,-.096],target:[.153,.114,-.117],height:.145},rearPorts:{eye:[.31,.24,-.55],target:[.04,.12,-.241],height:.20},host:{eye:[.77,.54,.75],target:[.425,.202,-.025],height:.51}
});
export const PARTS=Object.freeze({
 cabinet:'Nominal CDE 178 tabletop cream enclosure, recessed black working well, source-visible front identity and fitted external skin. Actual local panels and fasteners inferred.',
 feet:'Grounded passive external bench supports; approximate source family detail, no load rating.',
 shield:'Same documentary hinged black shield with fitted external sheet returns and retained rear pin; illustrated travel only.',
 hinge:'Source-visible rear shield support with finite seated pin and interleaved sleeve sections; inferred exact construction.',
 pan:'Recessed black work well and fixed visible support plates; no hidden machine internals.',
 guide:'Documentary retained longitudinal stage carriage guide, inferred from source mapping family, not manufacturer axis construction.',
 stage:'Same illustrative longitudinal carriage and seated spindle plate, bounded ±15 mm dry display offset only.',
 chuck:'Same retained dark circular sample support with actual segmented surface recesses; no real vacuum chuck or holding force modeled.',
 sample:'Same inert 100 mm circular documentary sample. No electrically active film or metrology.',
 arm:'Fixed supported documentary cartridge carrier arm; inferred exact external shape and support.',
 head:'Same mounted dry Jandel CDE family cartridge with nominal 25.4 mm×43 mm envelope, black nose and visible six-way socket. Illustrative lift only.',
 tips:'Four actual inert tungsten-colored probe needles at nominal 1 mm spacing, 0.4 mm diameter and 1.5 mm projection. Positive dry clearance, no real contact, current or loading.',
 controls:'Source-visible passive controls/identity reliefs. No electrical or safety function.',
 ports:'Blind exterior documentary connector faces and passive fitted cable only. Actual installed wiring/pinout unverified.',
 host:'Separate grounded period-compatible documentary monitor and keyboard, not CDE software or data.',
 plaque:'Authored documentary identity using current site typography, not copied OEM logo art or electrical information.',
 fasteners:'Physically seated exterior supports and fastener reliefs, approximate source family detail.'
});
const MM=x=>x*.001;
const M={ivory:[0xd3c9ae,.60,.08],ivoryEdge:[0xc2b79d,.59,.09],ivoryLight:[0xe1d6bc,.55,.08],silver:[0xb9c1c1,.37,.64],satin:[0x899496,.45,.64],steel:[0xc9cdca,.34,.72],charcoal:[0x303434,.60,.16],black:[0x242729,.70,.07],rubber:[0x202323,.90,.02],glass:[0x304b51,.22,.35],specimen:[0x426370,.28,.58],red:[0xa74837,.52,.10],gold:[0xbd9e4e,.52,.28],green:[0x4b7058,.55,.06],blue:[0x355e91,.57,.08],plate:[0x292b2a,.62,.16],amber:[0xd4a139,.52,.12],tungsten:[0x929998,.32,.82]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='CDE ResMap 178 documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const labels=[],parts={};let count=0;
 const group=(name,p=root,xyz=[0,0,0])=>{const g=new T.Group();g.name=name;g.position.set(...xyz.map(MM));p.add(g);return g};
 function mesh(name,geo,mat,xyz,owner,p=root,rot=null,action=null){const o=new T.Mesh(geo,typeof mat==='string'?mats[mat]:mat);o.name=name;if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;count++;return o}
 const box=(n,m,q,sz,o,p=root,a=null)=>mesh(n,new T.BoxGeometry(...sz.map(MM)),m,q,o,p,null,a);
 function roundBox(n,m,q,sz,r,o,p=root,a=null,axis='z'){
  const [w,h,d]=sz,x=w/2,y=h/2,k=Math.min(r,x,y),s=new T.Shape();s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:8});g.translate(0,0,-MM(d/2));if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)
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
 // Nominal exterior, continuous cabinet with actual recessed well.
 const cabinet=group('Grounded CDE 178 ivory tabletop cabinet');parts.cabinet=cabinet;
 for(const x of [-128,128])for(const z of [-211,211]){
  cyl('Grounded black foot '+x+' '+z,'rubber',[x,7.5,z],12.7,15,'feet',cabinet,'y',null,40);
  cyl('Seated foot steel upper mount '+x+' '+z,'satin',[x,16.5,z],9.5,3,'feet',cabinet,'y',null,32);
 }
 box('Continuous bottom cabinet floor','ivoryEdge',[0,20.5,0],[304.8,5,482.6],'cabinet',cabinet);
 for(const s of [-1,1]){
  // Side shell has continuous lower wall and raised cheek, not a dark solid box.
  const x=s*141.4;
  polygon('Continuous raised ivory side cheek '+s,'ivory',[[-233.3,23],[233.3,23],[233.3,239],[176,246],[-137,246],[-233.3,254]],22,[x,0,0],'cabinet',cabinet,'x');
  // A separately fastened thin lower skin with an actual perimeter edge.
  roundBox('Fitted lower ivory side service skin '+s,'ivoryLight',[s*152.4,77,0],[447,104,.8],3,'cabinet',cabinet,null,'x');
  for(const y of [38,115,220])for(const z of [-211,-79,79,211]){
   if(y===220&&Math.abs(z)===79)continue;
   cyl('Seated side service screw '+s+' '+y+' '+z,'satin',[s*152.75,y,z],2,1.1,'fasteners',cabinet,'x',null,18);
  }
 }
 roundBox('Continuous front ivory cabinet skin','ivoryLight',[0,104,237.3],[304.8,162,8],3,'cabinet',cabinet);
 // Actual separate raised relief, border and retained source identity surface.
 const frontFrame=planeShape(265,121,6);const frontOpen=new T.Path();frontOpen.moveTo(MM(-128),MM(-55.5));frontOpen.lineTo(MM(-128),MM(55.5));frontOpen.lineTo(MM(128),MM(55.5));frontOpen.lineTo(MM(128),MM(-55.5));frontOpen.closePath();frontFrame.holes.push(frontOpen);
 extrude('Raised nominal front rectangular identity relief border','ivoryEdge',frontFrame,1.6,[0,99,241.9],'cabinet',cabinet);
 roundBox('Fitted flat ivory identity panel','ivory',[0,99,241.8],[256,111,1.2],3,'cabinet',cabinet);
 label('Front documentary ResMap raised-panel identity',['ResMap'],'#776d54',null,[0,110,242.42],216,39,cabinet);
 label('Front documentary model designation',['178   FOUR-POINT MAPPER'],'#5b574a',null,[0,68,242.42],183,13,cabinet);
 label('Front documentary CDE identity',['CDE'],'#746d55',null,[-117,173,241.42],32,12,cabinet);
 for(const x of [-139,139])for(const y of [37,160])cyl('Front seated cabinet screw '+x+' '+y,'satin',[x,y,241.75],2.2,1.2,'fasteners',cabinet,'z',null,20);
 box('Continuous rear ivory cabinet wall','ivory',[0,130,-237.3],[260.8,214,8],'cabinet',cabinet);
 // Fixed cap behind the articulated lid; top reaches maker nominal 254mm.
 box('Fixed rear ivory deck closure','ivoryLight',[0,245.5,-194.3],[260.8,17,94],'cabinet',cabinet);
 // Actual dark inset working-well floor supported by four continuous
 // illustrated spacers fixed inside the cabinet, rather than floating.
 const pan=group('Stationary retained recessed dark work well',cabinet);parts.pan=pan;
 for(const x of [-105,105])for(const z of [-186,186])box('Fixed internal documentary pan support '+x+' '+z,'charcoal',[x,68.5,z],[15,91,16],'pan',pan);
 box('Continuous recessed dark well floor','charcoal',[0,115.5,0],[260.8,3,466.6],'pan',pan);
 box('Recessed front working-well dark lip','black',[0,125,226],[260.8,16,14],'pan',pan);
 for(const s of [-1,1])box('Fixed side dark well return '+s,'black',[s*127.9,120,0],[5,6,438],'pan',pan);
 box('Fixed dark rear well return','black',[0,125,-226],[260.8,16,14],'pan',pan);
 // The rear support is actually bolted to the fixed body; separate pin and
 // alternating sleeves have modeled coaxial radial and axial clearances.
 const hinge=group('Fixed rear shield pin and mounting supports',cabinet);parts.hinge=hinge;
 for(const x of [-102,0,102]){
  box('Fixed rear hinge mounting leaf '+x,'charcoal',[x,232.0,-136],[21,14,24],'hinge',hinge);
  for(const z of [-140,-126])cyl('Fixed source hinge keeper '+x+' '+z,'steel',[x,239.4,z],2.0,1.2,'fasteners',hinge,'y',null,18);
 }
 for(const [a,b]of [[-114,-91],[-10,10],[91,114]])annulus('Fixed rear hinge sleeve '+a,'charcoal',[(a+b)/2,239,-119],6.5,4.25,b-a,'hinge',hinge,'x');
 cyl('Same retained continuous rear hinge steel pin','satin',[0,239,-119],4,232,'hinge',hinge,'x',null,64);
 for(const s of [-1,1])cyl('Rear hinge pin retained end cap '+s,'steel',[s*116.5,239,-119],5.8,1,'hinge',hinge,'x',null,48);
 const shield=group('Same articulated black source shield',cabinet,[0,239,-119]);parts.shield=shield;
 // Closed upper skin nominal top 254mm. Thin solid and separate folded
 // returns turn about exactly the same retained rear source pin.
 roundBox('Same black shield large continuous upper leaf','charcoal',[0,9.5,173.5],[246,334,11],2,'shield',shield,'shield','y');
 roundBox('Same shield front formed dark nose return','black',[0,-7.5,337],[246,23,7],1.4,'shield',shield,'shield');
 for(const s of [-1,1]){
  box('Same shield folded longitudinal side cheek '+s,'black',[s*121.2,-3,169.5],[3.6,14,326],'shield',shield,'shield');
  // Two sleeve segments share the exact fixed pin but leave positive
  // clear axial ends adjacent to fixed sleeves.
  annulus('Same moving hinge sleeve '+s,'charcoal',[s*78,0,0],6.5,4.25,24,'shield',shield,'x','shield');
  box('Same attached moving hinge leaf '+s,'charcoal',[s*78,3.5,8.1],[23,5,6.6],'shield',shield,'shield');
  for(const z of [15,325])cyl('Same shield side keeper '+s+' '+z,'satin',[s*123.25,-1,z],2,1.1,'fasteners',shield,'x',null,18);
 }
 box('Same shield attached upper front grip rail','black',[0,10.75,342.5],[236,7.5,4],'shield',shield,'shield');
 // Fixed retained longitudinal guide. The two same actual moving sleeve
 // pairs fit over cylindrical rails, and the support end blocks have bores.
 const guide=group('Fixed longitudinal stage support and guide',pan);parts.guide=guide;
 for(const x of [-63,63]){
  for(const z of [-115,145]){
   const s=planeShape(14,14,1.2);hole(s,0,0,3.7);
   extrude('Fixed drilled guide end support '+x+' '+z,'charcoal',s,11,[x,128,z],'guide',guide);
   box('Fixed guide end mounting foot '+x+' '+z,'satin',[x,119,z],[22,4,16],'guide',guide);
   for(const dx of [-8,8])cyl('Guide end holder keeper '+x+' '+z+' '+dx,'steel',[x+dx,121.2,z],1.6,1.4,'fasteners',guide,'y',null,16);
  }
  cyl('Fixed longitudinal polished guide shaft '+x,'steel',[x,128,15],3.5,272,'guide',guide,'z',null,64);
  for(const z of [-121.5,151.5])cyl('Fixed guide shaft retained end stop '+x+' '+z,'satin',[x,128,z],5.2,1,'guide',guide,'z',null,40);
 }
 // Moving actual carriage: local origin stage nominal z20, all source
 // geometry shares the same transform and same specimen identity.
 const stage=group('Same retained longitudinal dry carriage',guide,[0,0,20]);parts.stage=stage;
 for(const x of [-63,63])for(const z of [-49,49]){
  annulus('Same carriage drilled sliding sleeve '+x+' '+z,'satin',[x,128,z],5.8,3.75,23,'stage',stage,'z',z>0?'stage-plus':'stage-minus');
 }
 roundBox('Same carriage rigid supported plate','charcoal',[0,137,0],[152,164,7],3,'stage',stage,null,'y');
 // Finite central fixed housing, rotating coaxial spindle and axial
 // retaining washer. No bearing motion or real vacuum system claimed.
 annulus('Same carriage spindle bearing outer housing','satin',[0,146.75,0],14,7.25,12.5,'stage',stage);
 const chuck=group('Same retained dry chuck spindle and circular plate',stage);parts.chuck=chuck;
 cyl('Same chuck retained central spindle','steel',[0,146.75,0],7,12.5,'chuck',chuck,'y','chuck',64);
 cyl('Same chuck continuous solid circular base','charcoal',[0,157.5,0],107,9,'chuck',chuck,'y','chuck',96);
 // True concentric separate raised face rings; thin actual relief gaps,
 // no coincident face overlaps. The inner face carries the same specimen.
 cyl('Same chuck central supported circular land','black',[0,163,0],14,2,'chuck',chuck,'y','chuck',64);
 for(const [ri,ro]of [[14.35,29.5],[29.85,50.5],[50.85,75],[75.35,103]])annulus('Same chuck raised fitted annular land '+ri,'black',[0,163,0],ro,ri,2,'chuck',chuck,'y','chuck');
 annulus('Same chuck visible brushed outer rim','satin',[0,163.25,0],107,103.35,2.5,'chuck',chuck,'y','chuck');
 // Indexed peripheral bright reliefs remain on the outer face only.
 for(let i=0;i<16;i++){
  const a=(i+.5)*Math.PI/8,x=97*Math.cos(a),z=97*Math.sin(a);
  cyl('Same chuck seated passive rim fastener '+i,'satin',[x,164.2,z],1.25,.7,'fasteners',chuck,'y',null,16);
 }
 const sample=group('Same inert documentary round sample',chuck);parts.sample=sample;
 cyl('Same inert round 100mm documentary substrate','specimen',[0,165.2,0],50,2.4,'sample',sample,'y',null,96);
 // Passive orientation mark placed on the actual specimen top; no
 // geometry scaling, material or electrical film assertion.
 label('Same inert specimen orientation mark',['I'],'#d7d8d1',null,[1.4,166.43,43],2.0,3.2,sample,[-Math.PI/2,0,0]);
 // Stationary supported inferred source arm and a true retained guide
 // for the short dry head lift. No hidden actuator internals.
 const arm=group('Fixed documentary cartridge carrier arm',pan);parts.arm=arm;
 roundBox('Fixed carrier rear mounting foot','satin',[0,120,-144],[55,53,6],3,'arm',arm,null,'y');
 roundBox('Fixed carrier upright dark housing','charcoal',[0,169.5,-142],[44,41,93],3,'arm',arm,null,'y');
 roundBox('Fixed supported forward carrier beam','charcoal',[0,224,-80],[40,125,16],3,'arm',arm,null,'y');
 // Beam extends to z−17.5 and guide bracket seats against its front.
 box('Fixed front guide support backing','satin',[0,203.5,-13],[36,51,9],'arm',arm);
 for(const x of [-10,10]){
  for(const y of [179,228]){
   const p=planeShape(11,11,1.1);hole(p,0,0,2.7);
   extrude('Fixed dry head drilled support '+x+' '+y,'charcoal',p,4,[x,y,-3.8],'arm',arm,'y');
   box('Fixed head guide bracket seat '+x+' '+y,'charcoal',[x,y,-8.5],[11,4,3.4],'arm',arm);
  }
  cyl('Fixed short polished head guide rod '+x,'steel',[x,203.5,-3.8],2.5,53,'arm',arm,'y',null,64);
  for(const y of [176.5,230.5])cyl('Fixed retained head guide end stop '+x+' '+y,'satin',[x,y,-3.8],3.9,1,'arm',arm,'y',null,32);
 }
 const head=group('Same dry translated Jandel CDE six-way cartridge',arm);parts.head=head;
 for(const x of [-10,10])annulus('Same mounted sliding head guide sleeve '+x,'satin',[x,198.5,-3.8],4.1,2.75,17,'head',head,'y','head');
 box('Same moving cartridge rear carrier plate','charcoal',[0,201,3.8],[28,16,7.8],'head',head,'head');
 // Profile envelope exactly 43mm above the black nose lower face. The
 // rear carrier has a real positive seat on the upper rectangular body.
 cyl('Same nominal 25.4mm silver Jandel cylindrical body','silver',[0,190.9,20],12.7,28,'head',head,'y','head',64);
 roundBox('Same fitted upper rectangular Jandel mounting housing','satin',[0,209.4,20],[25.4,25.4,9],2,'head',head,'head','y');
 // Round front flange is an actual annular assembly with four fitted
 // needle penetrations, not solid overlapping needle decoration.
 const nose=profile(Array.from({length:64},(_,i)=>[5.6*Math.cos(i*Math.PI/32),5.6*Math.sin(i*Math.PI/32)]));
 for(const x of [-1.5,-.5,.5,1.5])hole(nose,x,0,.38);
 extrude('Same black Jandel nosepiece true four-hole body','black',nose,6,[0,173.9,20],'head',head,'y','head',32);
 for(const [i,x]of [-1.5,-.5,.5,1.5].entries()){
  annulus('Same inert isolated needle guide '+(i+1),'ivoryLight',[x,173.9,20],.375,.225,6,'tips',head,'y',null);
  // Exact nominal 0.4 mm shaft and 45 deg included end. Cone point
  // projects to y169.4: 1.5mm below nose, 3mm above sample even at rest.
  const coneH=.2/Math.tan(Math.PI/8);
  cyl('Same inert nominal needle shaft P'+(i+1),'tungsten',[x,(169.4+coneH+176.9)/2,20],.2,176.9-169.4-coneH,'tips',head,'y',null,32);
  const tip=new T.ConeGeometry(MM(.2),MM(coneH),32,1);tip.rotateX(Math.PI);
  mesh('Same inert pointed needle tip P'+(i+1),tip,'tungsten',[x,169.4+coneH/2,20],'tips',head,null,null);
 }
 // Actual six-way socket shape on mounted upper assembly; holes blind,
 // no electrical pin assignment or working connection.
 const socket=planeShape(11,8,1);for(const x of [-3.2,0,3.2])for(const y of [-1.6,1.6])hole(socket,x,y,.85);
 box('Same cartridge socket solid passive seat','blue',[0,214.65,20],[12,1.5,9],'head',head,'head');
 extrude('Same six-way passive blue connector socket face','blue',socket,2,[0,216.4,20],'head',head,'y','head');
 // The source nominal overall cartridge height 43 includes nose to top
 // of metal housing (170.9→213.9); passive molded socket extends above.
 label('Same cartridge documentary manufacturer identity',['JANDEL'],'#3c4948',null,[0,209.4,32.73],19,5.8,head);
 // Side source data/control plate: black panel, source-visible amber
 // relief and passive identity. Placement/wording not serial measured.
 const controls=group('Documentary passive side controls',cabinet);parts.controls=controls;
 roundBox('Seated right side black data and control panel','plate',[153.8,114,-117],[82,73,2],2,'controls',controls,null,'x');
 label('Right side documentary device identity',['CDE   178'],'#ddbe61',null,[154.84,139,-117],65,10,controls,[0,Math.PI/2,0]);
 label('Right side documentary passive control legend',['INACTIVE'],'#ddbe61',null,[154.84,94,-117],65,8,controls,[0,Math.PI/2,0]);
 roundBox('Passive side control seated dark bezel','black',[155.6,117,-117],[19,19,2.5],2,'controls',controls,null,'x');
 roundBox('Passive amber side control relief','amber',[157.4,117,-117],[12,12,2.5],1.5,'controls',controls,null,'x');
 for(const y of [82,146])for(const z of [-152,-82])cyl('Side panel seated screw '+y+' '+z,'steel',[155.1,y,z],1.9,1.2,'fasteners',controls,'x',null,18);
 // Rear connector geometry is inferred passive blind face only.
 const ports=group('Inferred passive rear service panel and lead',cabinet);parts.ports=ports;
 roundBox('Rear seated blind service panel','plate',[28,116,-242.2],[112,58,2],3,'ports',ports);
 for(const [x,n,w]of [[-1,'POWER',24],[43,'HOST',29]]){
  roundBox('Rear passive blind outlet bezel '+n,'black',[x,114,-244],[w,18,2],2,'ports',ports);
  roundBox('Rear passive inferred outlet face '+n,'satin',[x,114,-245.4],[w-5,11,1.2],1,'ports',ports);
  label('Rear passive documentary identity '+n,[n],'#dfddd1',null,[x,134,-243.24],35,7,ports,[0,Math.PI,0]);
 }
 cyl('Rear passive external cable fitted collar','satin',[43,114,-249],6.5,6,'ports',ports,'z',null,40);
 cyl('Rear passive external lead strain relief','rubber',[43,114,-255],4,6,'ports',ports,'z',null,32);
 for(const x of [-22,78])for(const y of [93,139])cyl('Rear seated passive panel keeper '+x+' '+y,'steel',[x,y,-243.6],1.8,1.1,'fasteners',ports,'z',null,18);
 // Separate source-family computer display, physically seated passive
 // feet/base/neck/screen. No OEM UI or map values reproduced here.
 const host=group('Separate grounded documentary host display and keyboard',root,[425,0,-37]);parts.host=host;
 for(const x of [-102,102])for(const z of [-54,54])roundBox('Grounded display stand foot '+x+' '+z,'rubber',[x,3,z],[19,19,6],2,'host',host,null,'y');
 roundBox('Seated display stand broad base','charcoal',[0,13,0],[233,137,14],7,'host',host,null,'y');
 roundBox('Seated upright display pedestal','charcoal',[0,109,-51],[60,178,32],5,'host',host);
 roundBox('Seated upper display mount','satin',[0,194,-40],[88,48,19],6,'host',host);
 roundBox('Separate dark documentary display rear body','charcoal',[0,278,-13],[345,226,35],7,'host',host);
 const screenFrame=planeShape(345,226,7);const sOpen=new T.Path();sOpen.moveTo(MM(-159),MM(-99));sOpen.lineTo(MM(-159),MM(99));sOpen.lineTo(MM(159),MM(99));sOpen.lineTo(MM(159),MM(-99));sOpen.closePath();screenFrame.holes.push(sOpen);
 extrude('Actual fitted display front bezel and aperture','black',screenFrame,5,[0,278,6.75],'host',host);
 box('Recessed inert documentary dark display','glass',[0,278,6.05],[318,198,3.1],'host',host);
 label('Documentary host display source heading',['RESMAP 178'],'#e4e2d3',null,[0,341,7.65],250,25,host);
 label('Documentary host inactive display copy',['DRY FIXTURE','NO ACQUISITION'],'#ccd7d4',null,[0,278,7.65],223,58,host);
 label('Documentary host model scope',['REFERENCE ONLY'],'#bac9c7',null,[0,221,7.65],212,15,host);
 // Passive keyboard with physically fitted individual key shapes.
 for(const x of [-128,128])for(const z of [152,224])roundBox('Grounded keyboard passive foot '+x+' '+z,'rubber',[x,2,z],[16,12,4],1.5,'host',host,null,'y');
 roundBox('Seated separate dark keyboard base','charcoal',[0,10,188],[283,85,12],4,'host',host,null,'y');
 for(let j=0;j<5;j++)for(let i=0;i<19;i++){
  const x=(i-9)*13.9,z=160+j*12.7;
  roundBox('Passive fitted host keyboard key '+j+' '+i,'black',[x,17.4,z],[11.9,10.7,3.6],1.2,'host',host,null,'y');
 }
 roundBox('Host display rear passive connection mount','black',[-65,235,-32.5],[22,15,4],2,'ports',host);
 cyl('Host display passive lead strain relief','rubber',[-65,235,-39.5],3.7,10,'ports',host,'z',null,30);
 // Actual capped passive cable between two source-visible blind
 // external seats. Route is illustrative, never an electrical circuit.
 tube('Same fitted external passive host cable','rubber',[[43,114,-258],[43,98,-272],[88,55,-284],[166,17,-276],[238,12,-236],[329,12,-190],[360,48,-139],[360,125,-115],[360,218,-103],[360,235,-94],[360,235,-81.5]],2.0,'ports',root);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded dry documentary pose');state={shield:p.shield,head:p.head,stage:p.stage,chuck:p.chuck};shield.rotation.x=SHIELD_ANGLE*p.shield;head.position.y=HEAD_TRAVEL*p.head;stage.position.z=.020+STEP*p.stage;chuck.rotation.y=CHUCK_ANGLE*p.chuck;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===4&&['shield','head','stage','chuck'].every(k=>Number.isFinite(p[k]))&&p.shield>=0&&p.shield<=1&&p.head>=0&&p.head<=1&&p.chuck>=0&&p.chuck<=1&&Math.abs(p.stage)<=1&&(!terminal||[0,1].includes(p.shield)&&[0,1].includes(p.head)&&[0,1].includes(p.chuck)&&[-1,0,1].includes(p.stage))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(a==='shield')return {...p,shield:1-p.shield};if(p.shield!==1)return null;if(a==='head')return {...p,head:1-p.head};if(a==='chuck')return {...p,chuck:1-p.chuck};if(!ACTIONS.includes(a))return null;const v=p.stage+(a.endsWith('plus')?1:-1);if(v<-1||v>1)return null;return {...p,stage:v}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.0004,far:8}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','resmap-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','resmap-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','resmap-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','resmap-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','resmap-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',shield:'BUTTON',head:'BUTTON','stage-minus':'BUTTON','stage-plus':'BUTTON',chuck:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='resmap-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='resmap-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
