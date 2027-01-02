import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-02/bio-x6-gen3.glb',bytes:198552,sha:'e17666bd00d5b2880ea9c87561cde6fdb7b79a3d0a81d63756d7b85eda9a33c7'},history:{url:'/simulations/crystal-palace/working-models/06-02.glb.gz',bytes:30753,sha:'653ba91b1c94ee6a09959e2663b42085418a7f516d6b94f1219bda9ed7894266',rawBytes:104300,rawSha:'09ac8d620135aa0476f46358422cb9ea4f3f25b934b5c34dc0991cafe981df2d'}});
export const DIMENSIONS=Object.freeze({width:.8,depth:.4,height:.5,doorTravel:.18,carriageTravel:.048,bedTravel:.045,dishDiameter:.09}); // OEM outside envelope; local dry strokes inferred.
export const DOOR_TRAVEL=DIMENSIONS.doorTravel,CARRIAGE_TRAVEL=DIMENSIONS.carriageTravel,BED_TRAVEL=DIMENSIONS.bedTravel;
export const REST=Object.freeze({door:0,carriage:0,bed:0}),ACTIONS=Object.freeze(['door','carriage','bed']),HISTORY_CAMERA_OFFSET=Object.freeze([0,.76,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.48,.96,1.62],target:[.10,.30,0],height:1.22},front:{eye:[.20,.28,2],target:[.20,.30,0],height:1.28},side:{eye:[2,.56,0],target:[0,.30,0],height:.88},rear:{eye:[1.3,.80,-1.8],target:[.20,.28,0],height:1.34},
 instrument:{eye:[.95,.72,1.22],target:[0,.31,0],height:.91},door:{eye:[.72,.63,1.02],target:[0,.38,.07],height:.89},chamber:{eye:[0,.25,.164],target:[0,.25,-.10],height:.34},gantry:{eye:[-.14,.275,.16],target:[-.14,.275,-.075],height:.30},heads:{eye:[.024,.2975,.16],target:[.024,.2975,-.032],height:.255},bed:{eye:[0,.265,.115],target:[0,.175,-.035],height:.22},holder:{eye:[.075,.278,.145],target:[0,.177,-.037],height:.165},guide:{eye:[.15,.19,.132],target:[0,.155,-.139],height:.24},dock:{eye:[.75,.46,.70],target:[.56,.13,0],height:.37},ports:{eye:[.60,.27,-.60],target:[.10,.09,-.176],height:.51}
});
export const PARTS=Object.freeze({base:'Grounded molded lower cabinet and seated deck.',shell:'Fixed opaque back and roof, passive recessed shell.',door:'Same transparent source-family vertically retained door, inferred partial dry lift; no motor or interlock emulation.',guide:'Fixed physically supported door tracks and sliding capture.',gantry:'Fixed rail carrier and true round guide shafts.',carriage:'Same moving retained six-position printbox, illustrative horizontal dry displacement.',heads:'Six matching documentary pneumatic head silhouettes, inert capped details, no air or dispensing.',bed:'Same supported dry bed moving along two guide shafts and central screw silhouette.',bedGuide:'Stationary guide shafts and central screw silhouette, no actuator model.',holder:'Same supported inert circular holder with two passive spring arms.',specimen:'Same inert circular 90 mm nominal documentary coupon, no material/biological process.',dock:'Separate source-family tilted inactive tablet and docking stand, inferred geometry.',ports:'Source-informed opaque passive port faces and rear grille.',fasteners:'Source-informed visible seated fastening details.',plaque:'Authored documentary text, not a control or manufacturer graphic.'});
const MM=x=>x*.001;
const M={ivory:[0xd5d8db,.48,.08],ivoryEdge:[0xb4b9bd,.55,.14],graphite:[0x30363c,.55,.15],black:[0x24282c,.68,.10],rubber:[0x1e2022,.86,.02],blue:[0x326da8,.48,.12],blueDark:[0x245482,.53,.16],silver:[0xc8cdd0,.33,.69],satin:[0x9da5a9,.43,.64],steel:[0xb7bfc2,.35,.75],darkSteel:[0x657276,.48,.5],glass:[0x273e45,.32,.15],diamond:[0x859da1,.32,.35],coupon:[0xbda883,.56,.10],tile:[0x605646,.60,.12],film:[0x9daea9,.65,.05],panel:[0x24282b,.64,.16],red:[0xa82f38,.43,.08],teal:[0x456c73,.55,.18],cyan:[0x398fb0,.55,.05],navy:[0x252e45,.55,.08],cream:[0xddd9c8,.54,.04],amber:[0xbfa36a,.47,.12]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='CELLINK BIO X6 Gen 3 dry documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 mats.clear=new T.MeshStandardMaterial({name:'Clear documentary door',color:0xc4dbe0,roughness:.18,metalness:0,transparent:true,opacity:.075,depthWrite:false,side:T.DoubleSide});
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
 // Lower cabinet: genuine 800 × 400 × 500 nominal envelope including closed door;
 // opaque rear body and inset top are supported by continuous returned side rails.
 const base=group('Grounded BIO X6 lower molded cabinet');parts.base=base;
 for(const x of [-336,336])for(const z of [-145,145])cyl('Grounded molded rubber foot '+x+' '+z,'rubber',[x,5,z],24,10,'base',base);
 rounded('Grounded opaque lower molded cabinet','ivory',[0,34,0],[800,400,48],30,'base',base,'y');
 rounded('Continuous pale chamber deck','ivory',[0,63,-3],[780,382,10],25,'base',base,'y');
 
 const shell=group('Fixed supported rear and upper Clean Chamber enclosure');parts.shell=shell;
 const rearWall=plane(772,368,10);slot(rearWall,-284,94-252,100,51);slot(rearWall,291,113-252,89,89);hole(rearWall,94,80-252,7.2);slot(rearWall,129,80-252,22,12);slot(rearWall,163,80-252,23,18);
 extrude('Fixed rear opaque wall with true passive recesses','ivory',rearWall,28,[0,252,-185],'shell',shell);
 box('Fixed opaque supported rear utility recess backing','ivoryEdge',[0,111,-187],[706,86,3],'shell',shell);
 for(const x of [-369,369]){
  rounded('Fixed opaque rear structural side return '+x,'ivory',[x,252,-158],[27,368,43],5,'shell',shell,'x');
  box('Fixed internal rear structural pillar '+x,'ivory',[x,251,-144],[24,366,21],'shell',shell);
 }
 rounded('Fixed upper enclosure roof molded volume','ivory',[0,468,-4],[774,370,64],24,'shell',shell,'y');
 rounded('Fixed white upper front branded fascia','ivory',[0,467,181],[734,56,8],8,'shell',shell);
 // Fascia is integral return seated into opaque roof volume.
 label('Front documentary model identity',['BIO X6'],'#6d7b82',null,[-286,468,185.15],122,22,shell);
 label('Front documentary maker identity',['CELLINK'],'#506b79',null,[284,468,185.15],120,22,shell);
 rounded('Fixed underside hood support rail','ivoryEdge',[0,432,-12],[733,349,8],12,'shell',shell,'y');
 for(const x of [-275,-102,102,275]){
  cyl('Fixed inert unlit hood optical module bezel '+x,'silver',[x,426,77],9,5,'shell',shell);
  cyl('Fixed inert opaque optical module insert '+x,'glass',[x,423,77],6.3,1,'shell',shell);
 }
 // Vertical wrap-around moving door: actual transparent front pane and
 // two side returns, captured by stationary rear slot guides.
 const guide=group('Fixed vertical rear door capture channels');parts.guide=guide;
 const door=group('Same vertically retained transparent documentary door');parts.door=door;
 // Local rails span y68..436, with all transparent surfaces inset inside
 // their attached outer border. Door frame stays outside fixed roof.
 for(const x of [-393,393]){
  box('Same moving outer side clear pane '+x,'clear',[x,252,3],[3,346,357],'door',door,'door');
  box('Same moving rear side glazing border '+x,'graphite',[x,252,-178],[5,354,5],'door',door,'door');
  box('Same moving lower side glazing border '+x,'graphite',[x,76,1.75],[5,5,359.5],'door',door,'door');
  box('Same moving upper side glazing border '+x,'graphite',[x,428,1.75],[5,5,359.5],'door',door,'door');
  box('Same moving rear captured guide tongue '+x,'satin',[x,251,-181],[3,352,5],'door',door,'door');
  // fixed outer guide U section (no obstruction of traveling tongue)
  box('Fixed guide exterior channel wall '+x,'graphite',[x+Math.sign(x)*4.8,284,-181],[3,432,12],'guide',guide);
  box('Fixed guide inner channel wall '+x,'graphite',[x-Math.sign(x)*4.8,284,-181],[3,432,12],'guide',guide);
  box('Fixed guide rear channel bridge '+x,'graphite',[x,284,-187],[12.6,432,2],'guide',guide);
  for(const y of [100,252,420]){
   box('Fixed guide return mounted to rear opaque structure '+x+' '+y,'ivoryEdge',[Math.sign(x)*386,y,-187],[7.4,13,9],'guide',guide);
  }
 }
 box('Same moving transparent front glazing','clear',[0,252,196],[781,346,3],'door',door,'door');
 for(const x of [-393,393])box('Same moving front black vertical rounded corner '+x,'graphite',[x,252,190],[5,354,17],'door',door,'door');
 box('Same moving lower retained glazing rail','graphite',[0,76,196],[781,5,6],'door',door,'door');
 box('Same moving upper retained glazing rail','graphite',[0,428,196],[781,5,6],'door',door,'door');
 rounded('Same moving documentary centered door grip','graphite',[0,76,199.5],[98,12,1],4,'door',door,'z','door');
 // Fixed actual carriage rails, seated at both ends in positive supporting
 // blocks fixed to the rear liner; carriage sleeves have true bores.
 const gantry=group('Fixed overhead rail and beam structure');parts.gantry=gantry;
 rounded('Fixed broad overhead white printbox support beam','ivory',[0,400,-103],[704,31,42],6,'gantry',gantry);
 for(const x of [-335,335]){
  box('Fixed gantry support bracket rear return '+x,'satin',[x,388,-136],[27,50,62],'gantry',gantry);
  box('Fixed gantry guide anchor forward plate '+x,'satin',[x,374,-96],[25,50,20],'gantry',gantry);
 }
 for(const y of [364,386])cyl('Fixed transverse steel guide shaft '+y,'steel',[0,y,-91],4.5,650,'gantry',gantry,'x');
 const carriage=group('Same retained six-slot horizontally moving printbox',root,[0,0,0]);parts.carriage=carriage;
 for(const x of [-138,138])for(const y of [364,386]){
  annulus('Same through-bored carriage linear sleeve '+x+' '+y,'darkSteel',[x,y,-91],8.2,4.8,23,'carriage',carriage,'x','carriage');
  box('Same sleeve bonded upper carriage pad '+x+' '+y,'satin',[x,y,-82],[22,13,4],'carriage',carriage,'carriage');
 }
 rounded('Same moving source-family white printbox carrier','ivory',[0,374,-75],[304,42,14],5,'carriage',carriage,'z','carriage');
 label('Fixed gantry documentary six position context',['SIX RETAINED POSITIONS'],'#3e4f58',null,[-180,400,-81.85],80,10,gantry);
 const heads=group('Same six retained inert pneumatic head forms',carriage);parts.heads=heads;
 for(let i=0;i<6;i++){
  const x=(i-2.5)*46,head=group('Same physically retained inert head slot '+(i+1),heads,[x,0,0]);
  rounded('Same head rear seated magnetic mounting plate '+i,'satin',[0,367,-62.5],[34,44,11],3,'heads',head);
  rounded('Same head inert main rear casing '+i,'ivory',[0,331,-42.5],[38,98,31],4,'heads',head);
  const face=plane(38,98,4);slot(face,0,10,7,62);
  extrude('Same head seated intermediate perimeter return '+i,'ivoryEdge',face,1,[0,331,-26.5],'heads',head);
  extrude('Same head front white shell true narrow slot '+i,'ivory',face,3,[0,331,-24.5],'heads',head);
  box('Same head dark recessed slot backing '+i,'graphite',[0,341,-26.6],[7,62,1.2],'heads',head);
  cyl('Same front seated passive metallic thumb relief '+i,'silver',[0,305,-21],7,4,'heads',head,'z');
  for(const dx of [-12,12])screw('Same front seated screw '+i+' '+dx,[dx,294,-22.5],'fasteners',head,'z',1.7);
  cyl('Same inert upper cartridge connector seat '+i,'darkSteel',[0,383,-42],8,6,'heads',head);
  cyl('Same inert upper blue cartridge connector cap '+i,'blue',[0,390,-42],6,8,'heads',head);
  cyl('Same lower cartridge retaining collar '+i,'silver',[0,279,-42],9,6,'heads',head);
  cyl('Same lower inert black stem '+i,'graphite',[0,269,-42],3.4,14,'heads',head);
  cyl('Same inert blue nozzle sleeve '+i,'blue',[0,260,-42],2.4,4,'heads',head);
  mesh('Same capped inert nozzle silhouette '+i,new T.CylinderGeometry(MM(1.2),MM(.7),MM(4),24),'darkSteel',[0,256,-42],'heads',head);
  cyl('Same top passive loom seated return connector '+i,'satin',[0,398,-72],3.5,6,'heads',head);
  tube('Same pale inert connector loop '+i,'cream',[[0,394,-42],[0,407,-43],[0,410,-58],[0,405,-71],[0,401,-72]],1.4,'heads',head);
 }
 // Actual stationary vertical guide rods & screw silhouette, plus true
 // moving bushings. No calibrated Z coordinate or actual actuator behavior.
 const bedGuide=group('Fixed actual dry bed guide support');parts.bedGuide=bedGuide;
 for(const x of [-40,40]){
  cyl('Fixed seated lower guide shaft mounting collar '+x,'satin',[x,74,-134],10,12,'bedGuide',bedGuide);
  cyl('Fixed seated vertical bed guide shaft '+x,'steel',[x,203,-134],5.5,246,'bedGuide',bedGuide);
  cyl('Fixed upper guide shaft mounting collar '+x,'satin',[x,326,-134],10,12,'bedGuide',bedGuide);
 }
 box('Fixed upper guide bracket behind bed','satin',[0,326,-153],[107,12,40],'bedGuide',bedGuide);
 box('Fixed lower guide support behind bed','satin',[0,74,-153],[110,12,40],'bedGuide',bedGuide);
 cyl('Fixed central lead screw shaft silhouette','darkSteel',[0,203,-134],5,246,'bedGuide',bedGuide);
 const spiral=[];for(let i=0;i<=300;i++){const a=i*2*Math.PI/12;spiral.push([5.2*Math.cos(a),80+i*246/300,-134+5.2*Math.sin(a)])}
 const screwThread=tube('Fixed central helical screw visible thread','satin',spiral,.65,'bedGuide',bedGuide);
 // Pin actual helix mesh to a 10-nanometre vertex lattice and 1e-7 normal lattice;
 // avoids V8-dependent sub-nanometre Catmull-Rom/Frenet rounding.
 for(const [key,scale] of [['position',1e8],['normal',1e7]]){const a=screwThread.geometry.attributes[key];for(let i=0;i<a.array.length;i++)a.array[i]=Math.round(a.array[i]*scale)/scale;a.needsUpdate=true;}
 const bed=group('Same captured dry guided bed',root,[0,0,0]);parts.bed=bed;
 for(const x of [-40,40]){
  annulus('Same bed true guide bushing '+x,'darkSteel',[x,151,-134],10,5.85,26,'bed',bed,'y','bed');
  box('Same bed attached bearing pad '+x,'satin',[x,151,-121],[17,23,7],'bed',bed,'bed');
 }
 annulus('Same bed central open lead-screw collar','satin',[0,151,-134],11,6.05,24,'bed',bed,'y','bed');
 box('Same bed solid rear supported carriage plate','satin',[0,151,-115],[112,27,8],'bed',bed,'bed');
 // Tapered body profile and metallic flat platform.
 for(const x of [-38,38])box('Same bed positive carriage-to-platform support return '+x,'satin',[x,151,-110.25],[19,20,3],'bed',bed,'bed');
 const sh=profile([[-82,-22],[82,-22],[92,15],[92,22],[-92,22],[-92,15]]);
 extrude('Same white tapered bed body', 'ivory',sh,111,[0,151,-54],'bed',bed,'z','bed');
 rounded('Same metallic bed top seated on body','silver',[0,176,-54],[184,111,6],3,'bed',bed,'y','bed');
 for(let i=0;i<7;i++)rounded('Same bed front recessed dark vertical relief '+i,'graphite',[(i-3)*13,152,1.65],[6,19,1.1],2,'bed',bed,'z','bed');
 label('Same bed documentary edge identity',['DRY BED'],'#4c5b62',null,[0,166,1.65],72,8,bed);
 const holder=group('Same dry retained circular datum holder',bed);parts.holder=holder;
 annulus('Same seated circular holder annulus','satin',[0,179.5,-45],49,42,1,'holder',holder,'y','bed');
 annulus('Same seated circular holder upper clearance shoulder','satin',[0,180.5,-45],49,45.3,1,'holder',holder);
 const specimen=group('Same inert nominal circular 90 mm coupon',holder);parts.specimen=specimen;
 cyl('Same inert circular flat 90 mm specimen','coupon',[0,181,-45],45,2,'specimen',specimen);
 annulus('Same inert specimen rim','silver',[0,183,-45],45,43,2,'specimen',specimen);
 label('Same inert coupon documentary top',['INERT'],'#605644',null,[0,182.15,-45],31,10,specimen,[-Math.PI/2,0,0]);
 for(const x of [-56,56]){
  cyl('Same holder spring arm seated post '+x,'steel',[x,185,-45],4,12,'holder',holder);
  box('Same holder passive spring arm '+x,'satin',[Math.sign(x)*50,189,-45],[20,3,9],'holder',holder);
  box('Same holder arm retained pressure pad '+x,'darkSteel',[Math.sign(x)*42.5,186.5,-45],[5,3,7],'holder',holder);
  cyl('Same holder visible adjustment relief '+x,'steel',[x,192,-45],5.2,3,'holder',holder);
 }
 // Rear passive ports/true apertures are backed by closed opaque housing.
 const ports=group('Fixed rear documentary connection faces');parts.ports=ports;
 const panel=plane(104,59,4);slot(panel,-20,0,29,23);slot(panel,24,11,17,14);slot(panel,24,-11,17,14);
 extrude('Fixed rear power cluster actual recessed openings','graphite',panel,4,[-284,94,-197.8],'ports',ports);
 box('Fixed rear power port opaque inset backing','black',[-284,94,-195.4],[102,57,1],'ports',ports);
 for(const x of [-309,-298])for(const y of [91,97])box('Fixed inert IEC contact silhouette '+x+' '+y,'darkSteel',[x,y,-196.6],[2,5,1],'ports',ports);
 rounded('Fixed rear inactive rocker opaque relief','black',[-260,105,-195.8],[15,12,2],1,'ports',ports);
 label('Rear passive power cluster identity',['INACTIVE'],'#c9d1cf',null,[-284,119.5,-199.95],71,7,ports,[0,Math.PI,0]);
 const fan=plane(93,93,4);
 for(let y=-32;y<=32;y+=8)for(let x=-32;x<=32;x+=8)if(x*x+y*y<35*35)hole(fan,x,y,2.3);
 extrude('Fixed rear round passive perforated fan grille','graphite',fan,3,[291,113,-197.3],'ports',ports);
 box('Fixed rear fan opaque recessed backing','black',[291,113,-195.2],[93,93,1],'ports',ports);
 for(const x of [250,332])for(const y of [72,154])screw('Fixed rear grille screw '+x+' '+y,[x,y,-199],'fasteners',ports,'z',2.4);
 annulus('Fixed rear opaque passive connector collar','satin',[94,80,-197.5],8,4.5,3,'ports',ports,'z');
 cyl('Fixed rear connector opaque blind insert','black',[94,80,-196.3],4.4,1,'ports',ports,'z');
 for(const [x,w,h] of [[129,18,8],[163,19,14]]){
  const p=plane(w+6,h+6,1.4);slot(p,0,0,w,h);
  extrude('Fixed rear actual recessed connector bezel '+x,'darkSteel',p,3,[x,80,-197.5],'ports',ports);
  box('Fixed rear opaque connector blind '+x,'black',[x,80,-196],[w,h,1],'ports',ports);
 }
 label('Rear documentary connection panel context',['PASSIVE ONLY'],'#4b5b63',null,[132,103,-199.15],113,9,ports,[0,Math.PI,0]);
 // Separate unpowered tablet docking context from OEM manual.
 const dock=group('Independent grounded source-family inactive tablet docking station',root,[557,0,0]);parts.dock=dock;
 rounded('Independent grounded dock foot base','graphite',[0,8,12],[236,160,16],8,'dock',dock,'y');
 for(const x of [-90,90]){
  const tri=profile([[-31,16],[48,16],[38,130]]);
  extrude('Independent seated tablet triangular stand '+x,'darkSteel',tri,8,[x,0,0],'dock',dock,'x');
 }
 const tablet=group('Independent inactive tablet body',dock,[0,93,-7]);tablet.rotation.x=-.56;
 rounded('Independent blank tablet opaque back','graphite',[0,0,0],[228,142,12],9,'dock',tablet);
 for(const x of [-90,90])box('Independent tablet retained rear stand seat '+x,'darkSteel',[x,40,-8],[13,20,4],'dock',tablet);
 const bezel=plane(225,139,8);slot(bezel,0,0,203,116);
 extrude('Independent tablet actual display bezel aperture','black',bezel,2,[0,0,7],'dock',tablet);
 rounded('Independent tablet blank dark display insert','glass',[0,0,6.75],[202.5,115.5,1.5],1,'dock',tablet);
 label('Independent tablet document display identity',['DISPLAY OFF'],'#c3d1d0',null,[0,0,7.65],146,20,tablet);
 label('Independent dock passive label',['DOCUMENTARY'],'#c4d0cc',null,[0,16.15,55],115,12,dock,[-Math.PI/2,0,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};door.position.y=DOOR_TRAVEL*p.door;carriage.position.x=CARRIAGE_TRAVEL*p.carriage;bed.position.y=BED_TRAVEL*p.bed;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===3&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))&&(!(p.carriage||p.bed)||p.door===1)}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(!ACTIONS.includes(a))return null;const next={...p,[a]:1-p[a]};return poseValid(next,true)?next:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['chamber','gantry','heads','bed','holder','guide'].includes(view)||pose.door===1):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=['chamber','gantry','heads','bed'].includes(view)&&asset==='physical'?v.height:v.height*Math.max(1,1/aspect);const offset=asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];return {eye:v.eye.map((x,i)=>x+offset[i]),target:v.target.map((x,i)=>x+offset[i]),left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','biox6-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','biox6-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','biox6-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','biox6-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','biox6-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',carriage:'BUTTON',bed:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='biox6-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='biox6-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
