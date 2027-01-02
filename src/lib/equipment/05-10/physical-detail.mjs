import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-10/labram-hr-evolution.glb',bytes:544324,sha:'c9dda47aae367496ed275264ff42624c019590b4bd54ebd31dcb9925846b9795'},history:{url:'/simulations/crystal-palace/working-models/05-10.glb.gz',bytes:108013,sha:'347314f005d69873f834bfec038a168c1e9cd4da9b9662d58820333a7fdead8b',rawBytes:618188,rawSha:'28b95a43ebe8beb8a58400b98c47f184bcc709cb4252d3d9f632be3051e5261d'}});
export const DIMENSIONS=Object.freeze({width:1.133,height:.473,depth:.817,stageTravel:.012,focusTravel:.004,visorIllustrativeAngle:Math.PI*35/180});
export const STEP=.012,FOCUS_TRAVEL=.004,SHIELD_ANGLE=-Math.PI*35/180,TURRET_ANGLE=Math.PI*2/3;
export const REST=Object.freeze({shield:0,turret:0,focus:0,x:0,z:0});
export const ACTIONS=Object.freeze(['shield','turret','focus','x-minus','x-plus','z-minus','z-plus']);
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.19875,.89,-1.06]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.56,1.10,1.62],target:[0,.30,0],height:1.47},front:{eye:[0,.34,1.9],target:[0,.33,0],height:1.22},side:{eye:[1.9,.46,0],target:[0,.33,0],height:1.02},rear:{eye:[1.38,.93,-1.65],target:[0,.32,0],height:1.42},
 bay:{eye:[-.51,.52,1.1],target:[-.337,.248,.25],height:.57},visor:{eye:[-.64,.82,.85],target:[-.342,.48,.08],height:.62},stage:{eye:[-.55,.48,.88],target:[-.34,.153,.25],height:.28},optics:{eye:[-.79,.45,.8],target:[-.34,.25,.225],height:.25},lens:{eye:[-.339,.163,.245],target:[-.34,.184,.243],height:.072},stageControls:{eye:[-.52,.23,.85],target:[-.369,.142,.328],height:.22},rearPorts:{eye:[.96,.43,-.93],target:[.23,.18,-.394],height:.49},panels:{eye:[1.04,.78,.96],target:[.224,.34,.22],height:.58}
});
export const PARTS=Object.freeze({
 base:'Grounded nominal closed base envelope from the manufacturer manual; local edge sections and supports are illustrative.',
 cabinet:'Sealed external spectrograph housing, blue return edges, stepped upper external deck, physically cut vent apertures and inferred passive fittings; no internal beam or service operation.',
 bay:'Source-photographed blue microscope bay and black rear structural surfaces. Local dimensions inferred.',
 hinge:'Illustrative physically seated hinge pin and interleaving sleeve assembly for the Cambridge-style visor.',
 shield:'Same passive upper visor with physically retained edge and handle, rotated in a dry documentary model only. Angular travel inferred; not an interlock, safety assurance or real operating instruction.',
 stand:'Seated and externally visible microscope support and focus carriage guides. No claim of hidden structure.',
 optics:'Externally visible passive camera/head, black bellows-like housing and retained nosepiece support, no energized optical path.',
 turret:'Same populated dry nosepiece turns by one illustrative increment, no claimed installed objective magnification or optical coordinate.',
 objective:'Inert metallic objective barrels and retained recessed dark glass, no illumination, focus or optical acquisition.',
 focus:'Same nested stage assembly lowered by illustrative 4mm dry travel, not an optical calibration or real focus command.',
 stage:'Same attached orthogonal stage carriages move ±12mm for inspectability; nominal poses and guide shapes inferred, not manufacturer travel.',
 sample:'Same inert documentary checkerboard coupon retained on the same sample carriage in all poses; geometry is an illustrative, not measured, coupon.',
 controls:'Passive external control reliefs without energized state or real machine commands.',
 ports:'Inferred blind rear connection shells and passive seated cable reliefs, no working electrical connection.',
 fasteners:'Small source-visible and inferred physically seated fastenings.',
 plaque:'Authored documentary identity, warning context and source inspection labels, not an OEM safety marking or operating display.'
});
const MM=x=>x*.001;
const M={ivory:[0xd4d7dc,.46,.12],ivoryEdge:[0xb4bac2,.52,.17],blue:[0x3269a7,.43,.14],blueDark:[0x174b78,.52,.21],black:[0x202426,.70,.12],charcoal:[0x30363a,.52,.29],graphite:[0x404649,.59,.22],rubber:[0x272829,.86,.03],steel:[0xb8c3c4,.33,.76],satin:[0x929d9e,.43,.67],silver:[0xc5cdce,.32,.68],glass:[0x263a45,.24,.23],gold:[0xc7a34b,.49,.23],yellow:[0xe4bc45,.62,.10],teal:[0x557477,.46,.42],red:[0x9c4038,.51,.12],coupon:[0x9ba7a7,.45,.22],tile:[0x626e73,.52,.30],panel:[0x2d3336,.56,.21]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='HORIBA LabRAM HR Evolution Cambridge-style documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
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
 // All dimensions below are millimetres in the authored dry reconstruction.
 const base=group('Stationary instrument ground supports');parts.base=base;
 for(const x of [-505,505])for(const z of [-345,345]){rounded('Grounded seated isolation rubber foot '+x+' '+z,'rubber',[x,4,z],[82,73,8],7,'base',base,'y');}
 rounded('Continuous nominal instrument lower base tray','ivoryEdge',[0,24,0],[1133,817,32],12,'base',base,'y');
 // Large right-hand enclosure is opaque and permanently sealed. The
 // exterior stepped upper shelf is a genuine recessed tray, not hidden optics.
 const cabinet=group('Stationary sealed right spectrograph cabinet',base);parts.cabinet=cabinet;
 box('Sealed internal opaque carcass','black',[223,199,2.5],[650,318,794],'cabinet',cabinet);
 box('Right source exterior ivory front broad facing','ivory',[224.75,217,404],[683.5,326,9],'cabinet',cabinet);
 box('Right lower horizontal front seated strip','ivory',[224.75,47,404],[683.5,14,9],'cabinet',cabinet);
 // The large rear panel includes four actual recessed vent arrays.
 const rear=plane(683.5,340,0);
 for(const x of [-240,-80,80,240])for(let i=0;i<13;i++)slot(rear,x+(i-6)*5,20,2.3,40);
 extrude('Right rear ivory actual 52 cut vent slots','ivory',rear,8,[224.75,210,-404.5],'cabinet',cabinet,'z');
 box('Continuous opaque recessed rear visible vent backing','black',[223,199,-397.5],[650,302,6],'cabinet',cabinet);
 // Right side real cut louvers in a recessed dark lower band.
 const flank=plane(800,340,0);for(let i=0;i<32;i++)slot(flank,(i-15.5)*19,-104,7,11);
 extrude('Right lateral ivory side panel with actual lower slots','ivory',flank,7,[563,210,0],'cabinet',cabinet,'x');
 box('Right lateral black inset vent backing','black',[556.5,193,0],[6,284,780],'cabinet',cabinet);
 box('Right inner blue partition panel','blue',[ -112.5,210,0],[9,340,800],'cabinet',cabinet);
 // Folded rear shell returns close the actual 0.5 mm edge gap
 // between the side skins and interior face of the perforated rear skin.
 box('Seated right rear folded shell closure return','ivory',[563,210,-400.25],[7,340,1.5],'cabinet',cabinet);
 box('Seated left inner rear folded shell closure return','blue',[-112.5,210,-400.25],[9,340,1.5],'cabinet',cabinet);
 // Closed raised source top sections surrounding the recessed shelf.
 box('Fixed opaque upper tray floor','ivoryEdge',[223,369,0],[650,22,794],'cabinet',cabinet);
 box('Right source upper rectangular inner raised rail','ivory',[-67,426.5,0],[80,93,817],'cabinet',cabinet);
 box('Right source upper rectangular outboard raised rail','ivory',[537.5,426.5,0],[58,93,817],'cabinet',cabinet);
 box('Rear spanning upper raised back portion','ivory',[240.75,426.5,-371.5],[535.5,93,74],'cabinet',cabinet);
 box('Forward horizontal chamfer-like tray lip','ivory',[240.75,400,396],[535.5,40,25],'cabinet',cabinet);
 // Broad rear vent panel and front shell are independently fastened.
 for(const x of [-97,548])for(const y of [66,329]){screw('Seated front cabinet pan fastener '+x+' '+y,[x,y,408.7],'fasteners',cabinet, 'z',2.1);screw('Seated rear cabinet pan fastener '+x+' '+y,[x,y,-408.7],'fasteners',cabinet,'z',2.1);}
 label('Main documentary source family designation',['LabRAM HR','EVOLUTION'],'#48535b',null,[224,279,408.65],330,69,cabinet);
 label('Main documentary instrument legend',['RAMAN MICROSCOPE'],'#48535b',null,[224,220,408.65],302,22,cabinet);
 label('Main documentary source manufacturer identity',['HORIBA'],'#2e6c99',null,[422,98,408.65],185,40,cabinet);
 // Distinct observed passive front reliefs, no indicator is made emissive.
 const controls=group('Passive documentary external controls',cabinet);parts.controls=controls;
 rounded('Seated front dark passive control bezel','panel',[518,280,409.2],[27,39,1.4],2,'controls',controls);
 rounded('Front passive blue relief','blue',[518,285,410.4],[14,17,1],1.5,'controls',controls);
 label('Passive front control documentary legend',['DRY'],'#334650',null,[518,249,408.65],29,10,controls);
 // Left open microscope recess. Blue vertical sides and black back are
 // independent fitted panels with actual free working-space volume.
 const bay=group('Left source photo blue microscope bay',base);parts.bay=bay;
 box('Left outer ivory structural shell','ivory',[-546.5,240,0],[40,400,817],'bay',bay);
 box('Left blue structural bay liner upright','blue',[-514.5,240,0],[24,400,800],'bay',bay);
 box('Right blue structural bay liner upright','blue',[-145,240,0],[44,400,800],'bay',bay);
 box('Seated joined blue partition return','blue',[-120,240,0],[6,400,800],'bay',bay);
 box('Black inset rear microscope bay wall','black',[-334.75,239,-398],[335.5,398,12],'bay',bay);
 box('Left fixed overhead rear roof','ivory',[-330.5,456.5,-210.5],[432,33,396],'bay',bay);
 box('Left fitted inner bottom black bay plate','graphite',[-334.75,43.5,0],[335.5,7,790],'bay',bay);
 // Interleaved real hinge, not a detached pivot: rear leaf fastened
 // to fixed roof, moving central sleeve and same steel pin.
 const hinge=group('Fixed documentary visor hinge pin assembly',bay,[-340,455,0]);parts.hinge=hinge;
 cyl('Fixed continuous visor hinge stainless pin','steel',[0,0,0],3.4,340,'hinge',hinge,'x',null,64);
 for(const [i,x]of[-128,128].entries()){
  annulus('Fixed seated outer visor hinge barrel '+i,'satin',[x,0,0],7,3.85,60,'hinge',hinge,'x');
  box('Fixed visor hinge plate seated to rear roof '+i,'charcoal',[x,0,-9],[58,13,8],'hinge',hinge);
  for(const k of [-20,20])screw('Fixed rear hinge plate keeper '+i+' '+k,[x+k,0,-13.5],'fasteners',hinge,'z',2);
 }
 for(const x of [-171,171])cyl('Fixed retained visor hinge end pin cap '+x,'steel',[x,0,0],5.1,2,'hinge',hinge,'x',null,40);
 const shield=group('Same moving Cambridge-style passive upper visor',bay,[-340,455,0]);parts.shield=shield;
 for(const [i,x]of[-50,50].entries()){
  annulus('Same moving central visor hinge sleeve '+i,'graphite',[x,0,0],7,3.85,89,'shield',shield,'x','shield');
  box('Same moving positive-volume visor hinge leaf seat '+i,'charcoal',[x,3.5,10],[86,7,10],'shield',shield,'shield');
 }
 rounded('Same pale outer upper shield visor plate','ivory',[0,9,208.75],[432,399.5,18],8,'shield',shield,'y','shield');
 box('Same dark structural underside of visor','graphite',[0,-1,209],[412,2,371],'shield',shield,'shield');
 rounded('Same front visor formed edge and inert gripping relief','ivoryEdge',[0,7,401],[290,15,14],3,'shield',shield,'z','shield');
 label('Same upper visor passive documentary identity',['DRY VISOR'],'#526067',null,[0,8,408.65],135,12,shield);
 label('Same upper visor documentary hazard context',['INERT MODEL','NO LIGHT SOURCE'],'#e9cf65',null,[-133,-2.15,230],126,25,shield,[Math.PI/2,0,0]);
 // Fixed microscope stand seated on the left bay floor and visibly
 // projecting head, selected Cambridge head not mixed with binocular variant.
 const stand=group('Fixed microscope stand seated on bay plate',bay,[-340,0,210]);parts.stand=stand;
 rounded('Fixed grounded broad microscope lower stand casting','black',[0,57,-102],[285,100,20],9,'stand',stand,'y');
 rounded('Fixed external rising microscope upright casting','charcoal',[0,228,-103],[176,325,87],8,'stand',stand);
 box('Fixed upper projecting support block under optical head','charcoal',[0,365,-91.5],[176,58,30],'stand',stand);
 box('Fixed front optical support cross plate','satin',[0,345,-81.5],[158,45,10],'stand',stand);
 // The actual externally visible white camera/head silhouette and
 // black bellows remain inert; physical exterior collars, blind glass.
 const optics=group('Fixed external white camera head and dark mounted coupling',stand);parts.optics=optics;
 rounded('Fixed seated broad dark upper camera support','black',[0,391,0],[220,29,180],5,'optics',optics);
 rounded('Fixed white source photographed upper optical head housing','ivory',[0,352,0],[205,63,153],5,'optics',optics);
 box('Fixed front lower dark underside of camera head','black',[0,313,0],[195,15,144],'optics',optics);
 label('Fixed optical head documentary warning context',['INERT OPTICAL HEAD'],'#6b5622',null,[0,353,76.65],139,24,optics);
 for(const x of [-115,115]){
  cyl('Fixed source side mounted camera connector collar '+x,'satin',[Math.sign(x)*107,354,0],15,9,'optics',optics,'x',null,48);
  cyl('Fixed source side external camera connector shell '+x,'black',[Math.sign(x)*124,354,0],13,25,'optics',optics,'x',null,48);
  cyl('Fixed source side external camera connector end relief '+x,'rubber',[Math.sign(x)*140,354,0],9,8,'optics',optics,'x',null,40);
 }
 // Source photograph visibly carries a passive exterior cable down the
 // left bay. Its closed modeled cable runs between two seated blind
 // fitting faces, never an electrical or optical path.
 cyl('Fixed left bay lower passive cable mounting collar','satin',[-158.5,65,50],6.5,8,'ports',stand,'x',null,48);
 tube('Fixed observed left bay passive cable route','rubber',[[-144,354,0],[-149,354,0],[-151,340,6],[-150,230,25],[-149,110,50],[-149,65,50],[-154.5,65,50]],2.4,'ports',stand);
 // Inert focus bellows stack with real central mechanical sleeve,
 // stepped thin annuli physically seated at their axial faces.
 cyl('Fixed dark bellows central enclosed tube','black',[0,292.5,0],22,40,'optics',optics,'y',null,64);
 for(let i=0;i<6;i++)annulus('Fixed dark bellows stepped circumferential ring '+i,'rubber',[0,282+i*5.5,0],28,21.9,3.5,'optics',optics,'y');
 rounded('Fixed white nosepiece suspension seat','ivory',[0,266,0],[126,18,92],4,'optics',optics);
 label('Fixed white suspension passive documentary legend',['DRY VIEW'],'#5e542a',null,[0,266,46.15],92,9,optics);
 // Real rotating nosepiece with annular body and retained stationary axle.
 cyl('Fixed nosepiece axle shaft','steel',[0,249,0],12,24,'optics',optics,'y',null,64);
 cyl('Fixed lower shaft retained cap','satin',[0,234.5,0],15,5,'optics',optics,'y',null,64);
 const turret=group('Same retained three-position dry objective nosepiece',stand,[0,0,0]);parts.turret=turret;
 annulus('Same graphite annular objective rotating carrier','charcoal',[0,244,0],62,12.7,14,'turret',turret,'y','turret');
 // Three external silver objective barrels, with true rear and front
 // end ring apertures and passive recessed glass. Each remains identical
 // across the single illustrative rotation; no focal/magnification claim.
 for(const [i,[x,z]]of[[0,33],[-28.578838,-16.5],[28.578838,-16.5]].entries()){
  const b=group('Same inert lens assembly '+(i+1),turret,[x,0,z]);
  cyl('Same objective metal upper barrel mounting seat '+(i+1),'steel',[0,231.5,0],16,11.5,'objective',b);
  cyl('Same objective satin mid barrel '+(i+1),'silver',[0,209.75,0],14.5,32,'objective',b,'y',null,64);
  annulus('Same objective narrow external identity band '+(i+1),i===0?'gold':i===1?'blue':'teal',[0,199.5,0],15.2,14.5,4,'objective',b);
  cyl('Same lower stepped objective shoulder '+(i+1),'satin',[0,190.75,0],12.6,6,'objective',b);
  annulus('Same dark tapered objective bottom retaining rim '+(i+1),'black',[0,180,0],11.2,8.4,15.5,'objective',b);
  annulus('Same recessed lens metal seating shoulder '+(i+1),'steel',[0,184.4,0],8.4,6.8,2.5,'objective',b);
  cyl('Same passive recessed dark lens disk '+(i+1),'glass',[0,182.9,0],8.1,.5,'objective',b,'y',null,64);
 }
 // Fixed exterior focus knobs. Shafts and collars fixed through the
 // source stand; same dry focus stage below moves downward separately.
 for(const x of [-1,1]){
  cyl('Fixed focus exterior shaft '+x,'satin',[x*104,176,-75],8,36,'stand',stand,'x');
  annulus('Fixed focus seated bezel '+x,'black',[x*100,176,-75],21,8,9,'stand',stand,'x');
  cyl('Fixed coarse focus cap '+x,'black',[x*131,176,-75],24,18,'focus',stand,'x','focus');
  cyl('Fixed passive colored focus face '+x,'gold',[x*141,176,-75],13,2,'focus',stand,'x','focus');
  for(let j=0;j<16;j++){
   const a=j*Math.PI/8,yy=176+24*Math.cos(a),zz=-75+24*Math.sin(a);
   const g=new T.BoxGeometry(MM(15),MM(4),MM(4));mesh('Fixed coarse focus exterior seated grip rib '+x+' '+j,g,'charcoal',[x*131,yy,zz],'focus',stand,[a,0,0],'focus');
  }
 }
 // Vertical focus guide: rod seats on the same fixed base and
 // independent moving sleeve, deliberate limited mechanical clearance.
 for(const x of [-105,105]){
  box('Fixed focus guide foot seated base '+x,'charcoal',[x,51,-37],[30,8,28],'stand',stand);
  cyl('Fixed focus polished vertical guide rod '+x,'steel',[x,73,-37],6,36,'stand',stand,'y',null,64);
  cyl('Fixed focus guide upper retainer '+x,'satin',[x,95,-37],9,8,'stand',stand,'y',null,48);
 }
 const focus=group('Same vertically displaced stage focus mounting carriage',stand);parts.focus=focus;
 for(const x of [-105,105]){
  annulus('Same vertical sliding stage guide sleeve '+x,'satin',[x,73,-37],11,6.4,26,'focus',focus,'y','focus');
  box('Same focus carriage positive sleeve seat '+x,'charcoal',[Math.sign(x)*91.5,74,-37],[7,8,15],'focus',focus,'focus');
 }
 rounded('Same broad moving stage lower mounting deck','charcoal',[0,74,48],[180,196,8],4,'focus',focus,'y','focus');
 // Retained longitudinal nested truss and sliding sleeves.
 for(const x of [-70,70]){
  for(const z of [-36,116]){
   const s=plane(24,24,3);hole(s,0,0,6.1);
   extrude('Same longitudinal rod support with true aperture '+x+' '+z,'charcoal',s,12,[x,90,z],'stage',focus,'z');
   box('Same longitudinal support positive seat '+x+' '+z,'charcoal',[x,81,z],[24,6,12],'stage',focus);
  }
  cyl('Same longitudinal polished guide rod '+x,'steel',[x,90,40],6,170,'stage',focus,'z',null,64);
  for(const z of [-47,127])cyl('Same longitudinal guide end retaining cap '+x+' '+z,'satin',[x,90,z],8.6,4,'stage',focus,'z',null,32);
 }
 const zslide=group('Same longitudinal dry translated stage carriage',focus,[0,0,40]);parts.zslide=zslide;
 for(const x of [-70,70]){
  annulus('Same longitudinal moving sleeve '+x,'satin',[x,90,0],11,6.4,115,'stage',zslide,'z','z-plus');
  box('Same longitudinal sleeve broad positive upper seat '+x,'charcoal',[x,101,0],[15,4,110],'stage',zslide,'z-plus');
 }
 rounded('Same longitudinal moving graphite fitted upper deck','graphite',[0,108,0],[213,152,10],4,'stage',zslide,'y','z-plus');
 for(const z of [-46,46]){
  for(const x of [-94,94]){
   const s=plane(24,24,3);hole(s,0,0,6.1);
   extrude('Same transverse rod support actual aperture '+x+' '+z,'charcoal',s,12,[x,125,z],'stage',zslide,'x');
   box('Same transverse rod support seat '+x+' '+z,'charcoal',[x,116,z],[12,6,24],'stage',zslide);
  }
  cyl('Same transverse polished guide rod '+z,'steel',[0,125,z],6,208,'stage',zslide,'x',null,64);
  for(const x of [-106,106])cyl('Same transverse rod end keeper '+x+' '+z,'satin',[x,125,z],8.6,4,'stage',zslide,'x',null,40);
 }
 const xslide=group('Same transverse dry translated specimen table',zslide);parts.xslide=xslide;
 for(const z of [-46,46]){
  annulus('Same transverse moving sleeve '+z,'satin',[0,125,z],11,6.4,115,'stage',xslide,'x','x-plus');
  box('Same transverse moving sleeve positive upper seat '+z,'charcoal',[0,136,z],[110,4,15],'stage',xslide,'x-plus');
 }
 rounded('Same black specimen stage broad fitted upper table','black',[0,142,0],[179,128,10],4,'stage',xslide,'y','x-plus');
 // Four real blind countersunk-looking decorative holes with backed
 // flange, retained mechanical specimen holder and inert coupon.
 const holder=plane(105,88,5);for(const x of [-41,41])for(const y of [-31,31])hole(holder,x,y,3);
 extrude('Same removable-look but retained coupon carrier with real holes','graphite',holder,5,[0,149.5,0],'sample',xslide,'y');
 for(const x of [-41,41])for(const z of [-31,31]){cyl('Same retained carrier fastener stem '+x+' '+z,'steel',[x,149.5,z],2.2,5,'fasteners',xslide);cyl('Same seated carrier fastener head '+x+' '+z,'satin',[x,152.2,z],2.8,.4,'fasteners',xslide);}
 const sample=group('Same inert retained documentary specimen',xslide);parts.sample=sample;
 box('Same seated inert slide coupon substrate','coupon',[0,153.6,0],[64,3.2,45],'sample',sample);
 for(let j=0;j<5;j++)for(let i=0;i<7;i++)box('Same inert illustrative coupon square '+j+' '+i,(i+j)%2?'tile':'teal',[(i-3)*5.8,155.4,(j-2)*5.8],[5.4,.4,5.4],'sample',sample);
 label('Same specimen documentary orientation mark',['INERT'],'#243b3d',null,[0,155.35,19],25,5,sample,[-Math.PI/2,0,0]);
 // Dry selector reliefs separate from inferred real instrument controls.
 // Physically attached external carriage knobs are the only click
 // targets for bounded source offsets; no real machine command.
 for(const [i,[x,n,act]]of[[-68,'X-','x-minus'],[-29,'X+','x-plus'],[29,'Z-','z-minus'],[68,'Z+','z-plus']].entries()){
  cyl('Same dry selector seated front mounting collar '+n,'satin',[x,142,67],9,6,'stage',xslide,'z',null,40);
  cyl('Same dry documentary stage selector knob '+n,'black',[x,142,74],8,8,'stage',xslide,'z',act,40);
  cyl('Same dry selector visible face '+n,'graphite',[x,142,78.4],6,.8,'stage',xslide,'z',act,40);
  label('Same dry selector documentary legend '+n,[n],'#e2ddd0',null,[x,142,78.85],10,7,xslide);
 }
 // Passive blind rear mounting and connector faces inside the nominal
 // rear envelope: no live assignment or electrical interface detail.
 const ports=group('Inferred exterior passive rear service connector section',cabinet);parts.ports=ports;
 rounded('Rear sealed inferred connection face housing','panel',[230,88,-409],[228,64,1],4,'ports',ports);
 for(const [i,x]of[160,230,300].entries()){
  rounded('Rear sealed blind connector seating bezel '+i,'black',[x,86,-409.75],[42,25,.5],3,'ports',ports);
  rounded('Rear sealed blind connector inert metallic face '+i,'satin',[x,86,-410.3],[32,17,.6],3,'ports',ports);
  label('Rear documentary passive connector legend '+i,['INERT'],'#e6e0d7',null,[x,106,-409.65],41,9,ports,[0,Math.PI,0]);
 }
 for(const x of [124,336])for(const y of [63,113])screw('Rear seated passive connector plate fastener '+x+' '+y,[x,y,-409.6],'fasteners',ports,'z',2);
 label('Rear documentary source scope',['SEALED • DOCUMENTARY'],'#55636a',null,[224,305,-408.65],270,20,cabinet,[0,Math.PI,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};shield.rotation.x=SHIELD_ANGLE*p.shield;turret.rotation.y=TURRET_ANGLE*p.turret;focus.position.y=-FOCUS_TRAVEL*p.focus;zslide.position.z=.04+STEP*p.z;xslide.position.x=STEP*p.x;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===5&&Object.keys(REST).every(k=>Number.isFinite(p[k]))&&['shield','turret','focus'].every(k=>p[k]>=0&&p[k]<=1)&&['x','z'].every(k=>Math.abs(p[k])<=1)&&(!terminal||['shield','turret','focus'].every(k=>[0,1].includes(p[k]))&&['x','z'].every(k=>[-1,0,1].includes(p[k])))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(a==='shield')return {...p,shield:1-p.shield};if(!p.shield)return null;if(a==='turret'||a==='focus')return {...p,[a]:1-p[a]};if(!ACTIONS.includes(a))return null;const k=a[0],n=p[k]+(a.endsWith('plus')?1:-1);return Math.abs(n)<=1?{...p,[k]:n}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','labram-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','labram-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','labram-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','labram-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','labram-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',shield:'BUTTON',turret:'BUTTON',focus:'BUTTON','x-minus':'BUTTON','x-plus':'BUTTON','z-minus':'BUTTON','z-plus':'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='labram-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='labram-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
