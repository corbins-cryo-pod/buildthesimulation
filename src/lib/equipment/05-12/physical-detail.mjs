import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-12/dmax-b.glb',bytes:45876,sha:'c991e1e9e2df7bf7beac2910a64950597c47a22e5f64ee34247234f3e7dc7145'},history:{url:'/simulations/crystal-palace/working-models/05-12.glb.gz',bytes:108703,sha:'6a4e66234faded1a3dd80c80ae0d52cf40c67d446cfe5ee9d474567dec5a123d',rawBytes:572732,rawSha:'f9a817136d1b533719856e085c7463b5973788db53101b3c8dc0c998cfb6ff7d'}});
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.12,0,-1.06]);
export const DIMENSIONS=Object.freeze({width:1.260,height:1.900,depth:.770,documentedReferenceRadius:.185,doorIllustrativeTravel:.585,angleIllustrativeTravel:Math.PI/12});
export const REST=Object.freeze({door:0,angle:0,cut:0});
export const ACTIONS=Object.freeze(['door','angle','cut']);
export const DOOR_TRAVEL=.585;
export const ANGLE0=Math.PI/12,ANGLE_TRAVEL=Math.PI/12;
export const VIEWS=Object.freeze({
 overview:{eye:[2.7,2.24,3.6],target:[-.17,.97,0],height:2.30},front:{eye:[-.17,1.02,3.8],target:[-.17,1.0,0],height:2.16},side:{eye:[3.4,1.25,0],target:[0,.98,0],height:2.12},rear:{eye:[-2.75,1.85,-3.4],target:[-.17,.97,0],height:2.31},
 enclosure:{eye:[1.55,1.88,2.51],target:[0,1.45,0],height:1.12},controls:{eye:[.84,1.07,2.15],target:[.347,.842,.385],height:.42},auxiliary:{eye:[.02,1.0,2.2],target:[-.845,.40,.02],height:.89},bay:{eye:[1.18,1.96,2.4],target:[.02,1.20,-.02],height:.91},ring:{eye:[.57,2.16,.84],target:[.065,1.146,-.045],height:.66},sample:{eye:[.32,1.47,.72],target:[.065,1.16,-.045],height:.22},receiver:{eye:[.88,1.72,.94],target:[.242,1.157,.10],height:.55},source:{eye:[-.87,1.59,.89],target:[-.215,1.16,-.045],height:.50},rearPorts:{eye:[-.90,.92,-1.52],target:[-.23,.45,-.383],height:.78}
});
export const PARTS=Object.freeze({
 base:'Grounded main vintage enclosure, nominal envelope inherited from the original source estimate. Structural folds, closed support shell and chassis fasteners are inferred, physically seated.',
 cabinet:'Observed three olive-green lower access panels, charcoal continuous front fascia and cream side shell. Passive panels do not open or imply actual service access.',
 controls:'Observed dark right-hand control cluster, external inert knobs, relief keys, blank displays and inactive red cap. No operational labels, power or radiation controls.',
 frame:'Observed cream metal upper frame, physically recessed smoke-transparent panels and top closure. Its geometry is an illustrative model, not a certified radiation enclosure.',
 door:'One retained front panel translates in a separate track in the virtual documentary model. Stroke and track section inferred; no interlock or real equipment opening instructions.',
 auxiliary:'Separate left white cabinet seen in the installed UNL photograph. Its function, exact dimensions and connections are unverified; modeled externally only, no functional claim.',
 bay:'Stationary structural deck, external covers and mounting feet visible through the glazed enclosure. Hidden construction is not measured.',
 goniometer:'Horizontal dry circular assembly and axis support reconstructed from installed photograph and UNL nominal reference radius. This is metric documentary geometry, not a calibrated optical path.',
 source:'Fixed, sealed external cobalt-family source housing as observed/documented; blank blind end cap only. No live tube, material, radiation or internal components.',
 sample:'Same vertically mounted flat inert specimen and physically retained clamp on the same sample hub. Coupon dimensions illustrative.',
 receiver:'Same coupled passive rotating arm and externally modeled receiver, monochromator-cover and detector housing. No functional aperture, beam path, radiation model, measurement or calibration.',
 supports:'Passive retained external brackets, fasteners, cable relief loops and lower closed coupling cover; documented/inferred local illustrative shape.',
 plaques:'Authored documentary names and inactive status; not an OEM safety certification or operational marking.'
});
const MM=x=>x*.001;
const M={ivory:[0xbfc3bb,.53,.12],cream:[0xd8d8cd,.51,.15],edge:[0xa6aaa4,.48,.34],sage:[0x788556,.73,.07],sageEdge:[0x626a48,.62,.14],black:[0x202426,.70,.10],charcoal:[0x34383a,.58,.16],graphite:[0x41494d,.52,.24],rubber:[0x242526,.85,.03],steel:[0xb9c0be,.34,.77],satin:[0x869493,.47,.58],silver:[0xc5cccb,.32,.68],gray:[0x666e6c,.54,.24],red:[0x923e35,.49,.07],amber:[0xc8a74a,.61,.10],green:[0x4e6e49,.64,.08],sample:[0x71898d,.48,.32],white:[0xe3e2da,.57,.07],darkTeal:[0x233940,.44,.22]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Rigaku D/Max-B UNL documentary dry reconstruction';const mats=Object.fromEntries(Object.entries(M).map(([n,[color,roughness,metalness]])=>[n,new T.MeshStandardMaterial({name:n,color,roughness,metalness})]));
 const glass=new T.MeshPhysicalMaterial({name:'Inert smoke documentary sheet',color:0x75868d,metalness:0,roughness:.23,transparent:true,opacity:.20,depthWrite:false,side:T.DoubleSide});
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
 // Stationary main cabinet: observed UNL cream/olive visual variant.
 const base=group('Grounded main vintage cabinet');parts.base=base;
 for(const x of [-530,530])for(const z of [-295,295])rounded('Main cabinet physically grounded rubber pad '+x+' '+z,'rubber',[x,8,z],[92,78,16],8,'base',base,'y');
 rounded('Continuous closed black lower plinth','black',[0,44,0],[1240,752,58],6,'base',base,'y');
 box('Opaque closed lower cabinet structural body','ivory',[0,513,0],[1240,880,734],'cabinet',base);
 box('Left lower cream outer skin','cream',[-625,513,0],[10,880,750],'cabinet',base);box('Right lower cream outer skin','cream',[625,513,0],[10,880,750],'cabinet',base);
 box('Rear lower ivory service enclosure','cream',[0,513,-378],[1240,880,12],'cabinet',base);
 box('Front lower recessed charcoal door substrate','charcoal',[0,421,373],[1236,692,12],'cabinet',base);
 for(let i=0;i<3;i++){
  const x=-410+i*410,n=['left','middle','right'][i],door=group('Observed stationary lower '+n+' access panel',base);
  rounded('Observed olive green lower '+n+' door','sage',[x,412,384],[402,666,12],2,'cabinet',door);
  box('Lower olive '+n+' edge seam return','sageEdge',[x,80,384],[402,3,13],'cabinet',door);
  for(const h of [128,693]){box('Seated passive '+n+' access edge hinge foot '+h,'sageEdge',[x-195,h,388],[12,30,4],'cabinet',door);cyl('Seated passive small lower hinge '+n+' '+h,'satin',[x-196,h,393],4,26,'cabinet',door,'y',null,24);}
  if(i!==1){rounded('Recessed lower '+n+' passive grip bezel','sageEdge',[x+140,713,391],[35,13,3],2,'cabinet',door);rounded('Lower '+n+' passive dark pull','black',[x+140,713,394],[27,7,4],1,'cabinet',door);}
 }
 // Continuous charcoal fascia and actual discrete inactive front panel detail.
 const controls=group('Stationary observed passive front control fascia',base);parts.controls=controls;
 box('Continuous dark charcoal lower front control fascia','charcoal',[0,849,378],[1240,202,14],'controls',controls);
 for(const x of [-416,-12,400])box('Fascia vertical inset division '+x,'black',[x,849,386],[2,194,3],'controls',controls);
 for(const x of [-415,-15]){rounded('Blank passive charcoal access insert '+x,'graphite',[x,849,386],[390,180,3],3,'controls',controls);for(const dx of [-181,181])for(const y of [771,927])screw('Seated fascia insert fastening '+x+' '+dx+' '+y,[x+dx,y,388],'controls',controls,'z',2.5);}
 rounded('Observed darker right passive control cluster panel','graphite',[395,849,387],[414,186,6],3,'controls',controls);
 for(const x of [208,582])for(const y of [763,935])screw('Right control cluster corner fastening '+x+' '+y,[x,y,391],'controls',controls);
 for(const [x,y,w,h]of [[275,887,81,42],[376,887,87,42],[480,886,93,39]]){
  rounded('Passive black blank display bezel '+x,'black',[x,y,391],[w,h,4],2,'controls',controls);
  rounded('Passive unlit smoked display '+x,'darkTeal',[x,y,394],[w-8,h-8,2],1,'controls',controls);
 }
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){const x=264+j*24,y=835-i*18;rounded('Small inert passive recessed key '+i+' '+j,'black',[x,y,392],[18,13,4],2,'controls',controls);rounded('Small inset inactive key cap '+i+' '+j,i===1&&j===1?'amber':'gray',[x,y,395],[12,8,3],1,'controls',controls)}
 for(const [x,y,r]of [[428,812,17],[475,812,15],[537,812,18],[552,876,11],[221,791,10]]){
  cyl('Seated passive control retaining collar '+x+' '+y,'satin',[x,y,392],r+3,5,'controls',controls,'z',null,32);
  cyl('Passive dark physical knob '+x+' '+y,'black',[x,y,400],r,13,'controls',controls,'z',null,36);
  for(let i=0;i<12;i++){const t=i*2*Math.PI/12;const k=box('Seated knob edge relief '+x+' '+y+' '+i,'rubber',[x+(r-.7)*Math.cos(t),y+(r-.7)*Math.sin(t),400],[2,2,10],'controls',controls);k.rotation.z=t}
  box('Passive knob witness strip '+x+' '+y,'edge',[x,y+r*.53,407],[2,r*.58,2],'controls',controls);
 }
 for(const [x,y,c]of [[425,924,'amber'],[448,924,'red'],[473,924,'red'],[498,924,'green']]){
  cyl('Seated inactive indicator surround '+x,'black',[x,y,393],7,7,'controls',controls,'z',null,24);cyl('Passive unlit indicator cap '+x,c,[x,y,397],4.5,4,'controls',controls,'z',null,24);
 }
 label('Passive right fascia documentary status',['DRY / INACTIVE'],'#c4c6b8',null,[398,766,391.4],180,17,controls);
 label('Main documentary source family',['RIGAKU D/MAX-B'],'#bfc0b6',null,[-421,922,388.3],300,32,controls);
 // Closed rear service panel, inferred blind vents, actual seats.
 const rear=group('Stationary inferred closed rear service details',base);parts.rear=rear;
 const vent=plane(328,212,3);for(let i=0;i<12;i++)for(let j=0;j<3;j++)slot(vent,(i-5.5)*24,52-j*52,15,32);
 extrude('Rear actual cut rectangular ventilation relief','ivory',vent,6,[-355,525,-388],'cabinet',rear,'z');
 box('Rear dark blind ventilator backing','black',[-355,525,-383],[328,212,4],'cabinet',rear);
 for(const x of [-500,-210])for(const y of [433,617])screw('Seated rear vent face fastener '+x+' '+y,[x,y,-392],'supports',rear);
 rounded('Rear sealed external passive connector surround','charcoal',[350,530,-389],[240,116,11],3,'cabinet',rear);
 for(const x of [279,351,427]){rounded('Blind rear connector metallic mounting plate '+x,'satin',[x,535,-395],[42,34,5],2,'supports',rear);rounded('Blind rear connector dark cap '+x,'black',[x,535,-399],[31,24,4],2,'supports',rear);for(const dx of [-17,17])screw('Seated rear connector cap screw '+x+' '+dx,[x+dx,535,-399],'supports',rear,'z',2)}
 label('Rear passive external connection documentary legend',['EXTERNAL COVER'],'#c0c4bb',null,[350,487,-394.7],204,15,rear,[0,Math.PI,0]);
 // Continuous cabinet deck and upper framed enclosure. Frame joints seat on this deck.
 box('Continuous cream enclosure base support deck','cream',[0,972,0],[1260,38,770],'frame',base);box('Dark inset seated compartment floor','graphite',[0,996,0],[1188,10,704],'bay',base);
 const frame=group('Fixed installed cream metal upper frame',base);parts.frame=frame;
 for(const x of [-611,611])for(const z of [-365,365]){box('Fixed vertical cream enclosure corner post '+x+' '+z,'cream',[x,1436,z],[38,890,38],'frame',frame);box('Metal inset post seam '+x+' '+z,'edge',[x+(x<0?9:-9),1436,z+(z<0?20:-20)],[8,872,2],'frame',frame);}
 for(const y of [1018,1872]){
  const h=y===1872?28:36; // upper return meets closed roof at 1886 mm without coplanar side overlap
  for(const z of [-365,365])box('Cream enclosure horizontal perimeter return '+y+' '+z,'cream',[0,y,z],[1184,h,38],'frame',frame);
  for(const x of [-611,611])box('Cream enclosure lateral cross return '+y+' '+x,'cream',[x,y,0],[38,h,692],'frame',frame);
 }
 box('Continuous closed top ivory roof','cream',[0,1893,0],[1260,14,770],'frame',frame);
 box('Opaque rear enclosure inner skin','graphite',[0,1447,-371],[1184,820,16],'frame',frame);
 for(const x of [-394,0,394]){box('Rear inner metallic seated stiffener '+x,'edge',[x,1447,-361],[18,820,5],'frame',frame);for(const y of [1052,1842])screw('Seated rear inner stiffener fastening '+x+' '+y,[x,y,-357.7],'supports',frame,'z',3.0);}
 // True side sheets, seated around their complete opaque gasket perimeter.
 for(const x of [-610,610]){
  const pane=box('Fixed smoked side documentary sheet '+x,glass,[x,1447,0],[7,822,692],'frame',frame);glazing.push(pane);
  for(const z of [-344,344])box('Side vertical glazing retaining channel '+x+' '+z,'rubber',[x,1447,z],[12,820,7],'frame',frame);
  for(const y of [1038,1856])box('Side horizontal glazing retaining channel '+x+' '+y,'rubber',[x,y,0],[12,7,692],'frame',frame);
  // exterior side passive handle shape seen at right in the UNL reference.
  if(x>0){for(const y of [1360,1440])box('Right side fixed assembly passive handle foot '+y,'edge',[617,y,231],[7,18,23],'frame',frame);box('Right side passive fixed vertical pull','satin',[626,1400,231],[12,94,12],'frame',frame)}
 }
 // Front twin channels are distinct; right panel translates entirely over left in its own track.
 const front=group('Fixed stationary front documentary track assembly',frame);parts.tracks=front;
 for(const z of [345,371])for(const y of [1038,1856]){
  box('Fixed front track seated floor/roof rail '+z+' '+y,'edge',[0,y+(y<1400?-4.5:4.5),z],[1184,9,19],'frame',front);
  for(const dz of [-8.5,8.5])box('Fixed channel retaining lip '+z+' '+y+' '+dz,'rubber',[0,y+(y<1400?4:-4),z+dz],[1184,10,3],'frame',front);
 }
 const frontLeft=group('Stationary left front panel',frame,[-292.5,0,345]);parts.leftPanel=frontLeft;
 const slide=group('Same right front panel retained in separate track',frame,[292.5,0,371]);parts.door=slide;
 function frontPanel(p,n,a,handleX,outward){
  for(const x of [-282,282])box(n+' vertical metallic frame '+x,'satin',[x,1447,0],[16,816,13],'door',p,a);
  for(const y of [1047,1847])box(n+' horizontal rail '+y,'satin',[0,y,0],[548,16,13],'door',p,a);
  for(const x of [-210,210])box(n+' retained lower guide glide shoe '+x,'satin',[x,1039.5,0],[55,3,10],'door',p,a);
  const pane=box(n+' retained smoke-transparent pane',glass,[0,1447,0],[548,784,6],'door',p,a);glazing.push(pane);
  for(const x of [-274,274])box(n+' vertical gasket lip '+x,'rubber',[x,1447,0],[5,784,10],'door',p,a);
  for(const y of [1055,1839])box(n+' horizontal gasket lip '+y,'rubber',[0,y,0],[548,5,10],'door',p,a);
  for(const y of [1395,1495])box(n+' seated passive pull attachment '+y,'steel',[handleX,y,outward/2],[22,20,outward],'door',p,a);
  box(n+' retained dark passive grip','black',[handleX,1445,outward+3],[13,116,6],'door',p,a);
 }
 // Handles remain seated on the panel metallic frame, not floating on glass.
 frontPanel(frontLeft,'Left front fixed panel',null,282,8);
 frontPanel(slide,'Right front sliding panel','door',-282,22);
 label('Front viewing panel documentary status',['DOCUMENTARY','NO RADIATION'],'#2d3336','#d6c57b',[126,1767,3.4],126,42,slide);
 // Separate auxiliary cabinet seen to the left of the installed UNL unit.
 const aux=group('Separate photographed white auxiliary exterior',root,[-845,0,-45]);parts.auxiliary=aux;
 for(const x of [-135,135])for(const z of [-230,230])rounded('Auxiliary seated grounded isolation pad '+x+' '+z,'rubber',[x,7,z],[52,46,14],6,'auxiliary',aux,'y');
 rounded('Observed separate white auxiliary cabinet shell','white',[0,391,0],[350,752,590],5,'auxiliary',aux,'z');
 box('Auxiliary lower black plinth return','black',[0,25,0],[337,22,576],'auxiliary',aux);
 box('Auxiliary opaque upper front inset','white',[0,600,297],[318,260,5],'auxiliary',aux);
 const vp=plane(300,280,3);for(let y=-100;y<=100;y+=20)for(let x=-120;x<=120;x+=20)hole(vp,x,y,5.3);
 extrude('Observed auxiliary lower true perforation grille','gray',vp,5,[0,215,299],'auxiliary',aux,'z',null,12);
 box('Auxiliary recess blind dark back','black',[0,215,294],[300,280,5],'auxiliary',aux);
 for(const x of [-140,140])for(const y of [82,348])screw('Seated auxiliary front grille fixture '+x+' '+y,[x,y,302.2],'auxiliary',aux,'z',3);
 rounded('Observed auxiliary inset passive dark switch surround','black',[96,662,301],[38,48,8],3,'auxiliary',aux);rounded('Passive inactive auxiliary control cap','red',[96,662,306],[17,21,3],2,'auxiliary',aux);
 rounded('Auxiliary upper separate panel marker','black',[-78,665,301],[62,31,4],2,'auxiliary',aux);
 for(const x of [-150,150])for(const y of [484,716])screw('Seated auxiliary upper panel screw '+x+' '+y,[x,y,300.3],'auxiliary',aux,'z',2.8);
 label('Auxiliary cabinet documentary identity',['AUXILIARY','EXTERIOR ONLY'],'#535e5c',null,[0,553,300.2],190,47,aux);
 // Main exposed inert measurement assembly. Source placement is illustrative
 // around the nominal 185 mm radius and fixed vertical specimen relationship.
 const bay=group('Stationary grounded documentary compartment deck mechanics',base);parts.bay=bay;
 for(const x of [-90,220])for(const z of [-150,60]){
  rounded('Physically seated lower drive-bed feet '+x+' '+z,'rubber',[x,1009,z],[54,45,16],3,'bay',bay,'y');
  rounded('Drive-bed mounting plate '+x+' '+z,'satin',[x,1020,z],[78,65,8],3,'supports',bay,'y');
  for(const dx of [-28,28])screw('Drive-bed fastening '+x+' '+z+' '+dx,[x+dx,1025,z],'supports',bay,'y',2.8);
 }
 rounded('Observed central lower charcoal instrument base','charcoal',[65,1054,-45],[366,296,60],8,'goniometer',bay,'y');
 rounded('Observed gray central drive cabinet shell','graphite',[65,1085,-45],[348,278,38],5,'goniometer',bay,'y');
 box('Central drive external front black facing','black',[65,1064,105],[314,65,4],'goniometer',bay);
 for(const x of [20,166]){rounded('Drive face blank external plate '+x,'satin',[x,1074,108],[71,28,3],2,'goniometer',bay);for(const dx of [-28,28])screw('Drive facing fastening '+x+' '+dx,[x+dx,1074,110],'supports',bay,'z',2)}
 for(const y of [1045,1086]){cyl('Observed front drive passive round cover '+y,'satin',[222,y,107],15,5,'goniometer',bay,'z');cyl('Drive round center relief '+y,'gray',[222,y,111],10,4,'goniometer',bay,'z');}
 for(const x of [-84,212])for(const z of [-166,77])screw('Drive upper seating fastener '+x+' '+z,[x,1105,z],'supports',bay,'y',4);
 const axis=group('Fixed documentary circular reference origin',bay,[65,1160,-45]);parts.axis=axis;
 // Ring support and physically concentric retained central axle assembly.
 cyl('Grounded lower circular drive platform','graphite',[0,-45,0],219,24,'goniometer',axis,'y',null,96);
 cyl('Seated fixed circular inner deck','satin',[0,-28,0],162,10,'goniometer',axis,'y',null,96);
 annulus('Fixed outer circular structural annulus','steel',[0,-33,0],219,177,12,'goniometer',axis,'y',null,48);
 annulus('Nominal documentary radius thin outer ring relief','edge',[0,-26,0],187,183,4,'goniometer',axis,'y',null,64);
 for(let i=0;i<24;i++){const t=2*Math.PI*i/24;const x=205*Math.cos(t),z=205*Math.sin(t);screw('Seated circular fixed rim fastener '+i,[x,-26,z],'supports',axis,'y',3.1);}
 // Source-visible mounting bracket near the stationary rim; independent dry axis support.
 cyl('Fixed same central stationary lower axle','steel',[0,-20,0],16,22,'goniometer',axis,'y',null,64);
 annulus('Fixed lower concentric passive bearing seat','satin',[0,-19.5,0],44,30,7,'goniometer',axis,'y',null,36);
 cyl('Fixed central sample axial bearing collar','satin',[0,-20.5,0],26,5,'goniometer',axis,'y',null,48);
 const holder=group('Same vertical dry specimen theta carrier',axis);parts.sample=holder;
 annulus('Same central sample carrier sleeve','steel',[0,-7,0],22,16.7,22,'sample',holder,'y',null,48);
 rounded('Same attached vertical specimen holder backing','graphite',[0,17,-6.8],[52,48,8],3,'sample',holder);
 rounded('Same inert flat vertical documentary specimen','sample',[0,19,-1.5],[36,42,3],1.5,'sample',holder);
 for(const x of [-21,21]){
  box('Same retained specimen lateral clamp base '+x,'satin',[x,19,-1.3],[8,56,4],'sample',holder);
  for(const y of [-3,41]){box('Same specimen edge retaining clip '+x+' '+y,'steel',[x-(x<0?-3:3),y,.6],[10,8,2],'sample',holder);screw('Same physically seated clamp fastener '+x+' '+y,[x,y,2.2],'supports',holder,'z',2.4)}
 }
 
 // Fixed source cover: external blind geometry, deliberately no energized or open beam.
 const fixed=group('Stationary passive external source-side casing',axis,[-185,0,0]);parts.source=fixed;
 rounded('Fixed source-side deck seating riser','satin',[-128,-135,0],[144,100,52],4,'source',fixed,'y');
 rounded('Fixed external loop terminal grounded support','satin',[-203,-139,-54],[25,28,44],3,'supports',fixed,'y');
 rounded('Fixed sealed source-side housing mounting plinth','black',[-128,-101,0],[154,118,18],5,'source',fixed,'y');
 rounded('Fixed stationary source structural pedestal','graphite',[-120,-65,0],[112,91,58],5,'source',fixed,'y');
 rounded('Fixed sealed external source family case','gray',[-110,0,0],[156,106,86],8,'source',fixed,'y');
 rounded('Fixed passive source front side enclosure plate','charcoal',[-110,0,48],[142,93,13],3,'source',fixed);
 cyl('Fixed blind sealed external source neck','steel',[-27,19,0],30,35,'source',fixed,'x',null,64);
 cyl('Fixed inert blind end cap at documentary reference','black',[0,19,0],23,19,'source',fixed,'x',null,64);
 for(const x of [-173,-47])for(const y of [-36,36])screw('Seated stationary source cover perimeter screw '+x+' '+y,[x,y,55.5],'supports',fixed,'z',3);
 rounded('Fixed source rear inert connector seat','black',[-192,-17,0],[29,44,48],3,'source',fixed,'y');
 tube('Fixed source external protective inert cable loop','rubber',[[-202,-16,0],[-238,-20,-8],[-251,-44,-48],[-239,-96,-69],[-203,-118,-54]],6,'supports',fixed);
 cyl('Fixed external loop seated terminal clip','gray',[-203,-118,-54],10,12,'supports',fixed,'y');
 label('Sealed source housing documentary legend',['SEALED','INACTIVE'],'#e1e0d6',null,[-110,0,55.1],94,32,fixed);
 // Rotating arm is positively attached to a separate concentric annulus
 // and stays above the fixed rim, never intersects the sample carrier.
 const rotary=group('Same documentary detector arm and receiver carrier',axis);parts.receiver=rotary;
 annulus('Same independently supported dry receiver carrier annulus','steel',[0,-12,0],46,29,8,'receiver',rotary,'y',null,48);
 rounded('Same retained radial dry receiver arm','graphite',[117,-9.5,0],[162,42,12],4,'receiver',rotary,'y','angle');
 box('Same radial arm mounted upper support rail','satin',[119,-4,0],[153,4,32],'receiver',rotary);
 for(const x of [54,95,144,188])for(const z of [-13,13])screw('Same radial arm seated strip fastener '+x+' '+z,[x,-1,z],'supports',rotary,'y',2.5);
 rounded('Same receiver blind entry mount block','gray',[192,12,0],[45,50,56],3,'receiver',rotary,'y');
 cyl('Same passive opaque receiver cap at documentary radius','black',[185,19,0],23,10,'receiver',rotary,'x',null,56);
 rounded('Same sealed monochromator-cover external housing','gray',[229,16,0],[70,56,64],5,'receiver',rotary,'y');
 rounded('Same monochromator external removable-looking inert cover face','satin',[229,16,36],[62,49,4],3,'receiver',rotary);
 for(const x of [205,253])for(const y of [-3,35])screw('Same monochromator cover screw '+x+' '+y,[x,y,39],'supports',rotary);
 rounded('Same sealed point-detector external charcoal case','charcoal',[286,8,0],[48,64,54],7,'receiver',rotary,'y','angle');
 cyl('Same passive detector rear circular end cap','gray',[314,8,0],20,15,'receiver',rotary,'x',null,56);
 cyl('Same passive detector rear blind cover','black',[325,8,0],13,9,'receiver',rotary,'x',null,48);
 rounded('Same receiver lower seated external support bracket','graphite',[262,-14,0],[130,48,12],3,'receiver',rotary,'y');
 tube('Same retained receiver passive external cable relief loop','rubber',[[329,8,0],[344,3,-20],[321,-16,-45],[270,-22,-46],[234,-24,-30]],4,'supports',rotary);
 box('Same lower receiver external cable terminal seat','black',[234,-24,-30],[21,14,12],'supports',rotary);
 label('Receiver documentary exterior identity',['RECEIVER','DRY ONLY'],'#e0e0d6',null,[283,10,33],42,26,rotary);
 // Auxiliary drive-side panels and passive cable seats behind the circular bed.
 for(const x of [-235,360]){
  rounded('Observed passive rear side drive support foot '+x,'black',[x,1008,-239],[112,95,14],6,'bay',bay,'y');
  rounded('Observed closed rear drive-side external shell '+x,'graphite',[x,1059,-239],[99,83,88],6,'bay',bay,'y');
  cyl('Rear inert external blind coupling '+x,'satin',[x,1070,-285],17,12,'supports',bay,'z');
  tube('Rear external covered inert coupling loop '+x,'rubber',[[x,1070,-292],[x+12,1068,-311],[x+20,1036,-320],[x+10,1014,-307]],5,'supports',bay);
  box('Rear passive mounted cable seat '+x,'black',[x+10,1009,-307],[20,16,15],'supports',bay);
 }
 let state={...REST};
 function displayPose(p){
  needPose(p,false);state={...p};slide.position.x=.2925-DOOR_TRAVEL*p.door;holder.rotation.y=-(ANGLE0+ANGLE_TRAVEL*p.angle);rotary.rotation.y=-2*(ANGLE0+ANGLE_TRAVEL*p.angle);
  // Only a reversible visual section; actual source parts are never deleted.
  frame.visible=p.cut<.5;root.updateMatrixWorld(true);return {...state};
 }
 displayPose(REST);return {root,parts,labels,glazing,apply:displayPose,displayPose,get state(){return {...state}},meshCount:count};
}
export const zero=REST;
export function needPose(p,terminal=true){if(!p||Object.keys(p).sort().join(',')!=='angle,cut,door'||!Object.values(p).every(x=>typeof x==='number'&&Number.isFinite(x)&&x>=0&&x<=1&&(!terminal||x===0||x===1))||p.cut!==0&&p.cut!==1)throw new Error('Invalid documentary dry pose');return p}
export function transition(p,k){needPose(p);if(!ACTIONS.includes(k))return null;if(k==='door'&&p.cut)return null;return {...p,[k]:1-p[k]}}
export function availableView(v,asset,p=REST){return Object.hasOwn(VIEWS,v)&&(asset==='physical'||['overview','front','side','rear'].includes(v))}
export function fitCamera(c,v='overview',aspect=1,asset='physical'){if(!VIEWS[v]||!Number.isFinite(aspect)||aspect<=0)throw new Error('Invalid named source camera');const q=VIEWS[v],factor=Math.max(1,1/aspect),h=q.height*factor;c.left=-h*aspect/2;c.right=h*aspect/2;c.top=h/2;c.bottom=-h/2;const shift=asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];c.position.set(...q.eye.map((v,i)=>v+shift[i]));const target=new T.Vector3(...q.target.map((v,i)=>v+shift[i]));c.near=.001;c.far=12;c.zoom=1;c.lookAt(target);c.updateProjectionMatrix();return target}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{let o=h.object;if(!o.isMesh||o.material?.transparent||!o.userData.docComponent&&o.userData.owner==='plaques')return false;for(let n=o;n;n=n.parent){if(!n.visible)return false;if(n===root)return true}return false})||null}
export function paintLabel(spec){const c=document.createElement('canvas');c.width=spec.width;c.height=spec.height;const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(spec.bg){x.fillStyle=spec.bg;x.fillRect(0,0,c.width,c.height)}x.fillStyle=spec.ink;x.textAlign='center';x.textBaseline='middle';const z=Math.round(c.height/(spec.lines.length*1.4));x.font='700 '+z+'px "Twentieth Century"';spec.lines.forEach((s,i)=>x.fillText(s,c.width/2,c.height*(i+.5)/spec.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}

export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h)||!Object.hasOwn(VIEWS,view))throw Error('Positive current viewport and admitted view required');const v=VIEWS[view],aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.001,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','rigaku-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','rigaku-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','rigaku-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','rigaku-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','rigaku-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',angle:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='rigaku-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='rigaku-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
