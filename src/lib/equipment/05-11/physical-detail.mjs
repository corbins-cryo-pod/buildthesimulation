import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-11/nicolet-is50.glb',bytes:862456,sha:'9680d4945d9985bb60d3e61f9898493ef4a3db2fdcbc53ec9c326c00b6c58d03'},history:{url:'/simulations/crystal-palace/working-models/05-11.glb.gz',bytes:221000,sha:'330ac1931d168ad9b9b393921707dafaf4dc048a04bf0d6be4c1854f7f02e8f4',rawBytes:958208,rawSha:'3b6583d8a22c76fe62fbf26b78dab59f8ae4f8f58629ef6319a0af11242d5a6a'}});
export const DIMENSIONS=Object.freeze({width:.603123,depth:.7364984,height:.2963862,atrTop:.363855,compartmentWidth:.206248,compartmentDepth:.252476,compartmentHeight:.161798,coverAngle:Math.PI*72/180,pressureTravel:.006});
export const COVER_ANGLE=-DIMENSIONS.coverAngle,PRESSURE_TRAVEL=DIMENSIONS.pressureTravel;
export const REST=Object.freeze({lid:0,pressure:0}),ACTIONS=Object.freeze(['lid','pressure']),HISTORY_CAMERA_OFFSET=Object.freeze([.18,.89,-.78]);
export const VIEWS=Object.freeze({
 overview:{eye:[1.15,.84,1.35],target:[-.19,.23,.0],height:1.24},front:{eye:[-.19,.34,1.6],target:[-.19,.25,0],height:1.12},side:{eye:[1.45,.46,0],target:[-.14,.25,0],height:.99},rear:{eye:[.84,.77,-1.3],target:[-.19,.23,0],height:1.28},
 instrument:{eye:[.87,.70,1.0],target:[0,.25,0],height:.94},bay:{eye:[-.095,.43,.69],target:[0,.23,.17],height:.46},cover:{eye:[-.42,.79,.89],target:[0,.36,.155],height:.69},holder:{eye:[-.057,.232,.283],target:[0,.167,.162],height:.17},atr:{eye:[.46,.55,.46],target:[.202,.304,.17],height:.245},pressure:{eye:[.40,.45,.36],target:[.221,.312,.151],height:.165},crystal:{eye:[.30,.39,.34],target:[.20,.268,.178],height:.086},rearPorts:{eye:[.41,.36,-.68],target:[.01,.165,-.355],height:.38},controls:{eye:[.56,.48,.71],target:[.23,.21,.25],height:.36},host:{eye:[-.85,.54,.61],target:[-.55,.23,.08],height:.53}
});
export const PARTS=Object.freeze({
 base:'Grounded nominal standalone base using the original legacy dimensional envelope; external local seats inferred.',
 cabinet:'Source-family white molded exterior and sealed internal enclosure, low non-ABX rear cover, seated panel reliefs and passive external vents.',
 bay:'Main sample compartment floor, side liners, documented paired sealed windows and passive backing. Not a beam path or actual sampling operation.',
 hinge:'Physically retained illustrative cover hinge pin and interleaving barrels.',
 lid:'Same curved documentary sample compartment cover with inset top hatch relief and retained underside detail; dry inspection only, no real interlock or purge state.',
 holder:'Illustrative seated slotted main-compartment slide holder based on manufacturer diagram; no real optical alignment or acquisition.',
 sample:'Same inert illustrative specimens, seated on their own separate documentary holders.',
 atr:'Permanently placed right-side inert diamond ATR station, supported tray, flush round seating plate and passive crystal representation; no optical performance specification.',
 pressure:'Same retained inert pressure assembly with a moving captured sleeve around a fixed guide. Only small illustrative dry motion leaving positive clearance; no contact, load or force.',
 controls:'Passive photographed external cap, switch and Touch Point reliefs; not an electrical control.',
 ports:'Passive opaque sealed exterior connection caps and inferred rear fittings; no electrical or optical route.',
 fasteners:'Inferred seated documentary fastening details.',
 host:'Separate illustrative unpowered external host display and support following legacy bench context, not part of OEM dimensional envelope.',
 plaque:'Authored documentary lettering, not OEM artwork or real operating/safety labeling.'
});
const MM=x=>x*.001;
const M={ivory:[0xd5d8db,.48,.08],ivoryEdge:[0xb4b9bd,.55,.14],graphite:[0x30363c,.55,.15],black:[0x24282c,.68,.10],rubber:[0x1e2022,.86,.02],blue:[0x326da8,.48,.12],blueDark:[0x245482,.53,.16],silver:[0xc8cdd0,.33,.69],satin:[0x9da5a9,.43,.64],steel:[0xb7bfc2,.35,.75],darkSteel:[0x657276,.48,.5],glass:[0x273e45,.32,.15],diamond:[0x859da1,.32,.35],coupon:[0xbda883,.56,.10],tile:[0x605646,.60,.12],film:[0x9daea9,.65,.05],panel:[0x24282b,.64,.16],red:[0x8c453b,.56,.1],teal:[0x456c73,.55,.18]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Thermo Scientific Nicolet iS50 no-ABX integrated ATR documentary reconstruction';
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
 // All local authored dry geometry dimensions are millimetres. A closed
 // nominal main envelope follows the legacy manufacturer guide used by
 // the immutable donor. Protruding reliefs are documented separately.
 const base=group('Fixed grounded Nicolet nominal main instrument foundation');parts.base=base;
 for(const x of [-248,248])for(const z of [-296,296]){
  cyl('Grounded elastomer isolation foot '+x+' '+z,'rubber',[x,9,z],27,18,'base',base,'y',null,48);
  cyl('Fixed metal foot seat washer '+x+' '+z,'darkSteel',[x,18.5,z],23,1,'base',base);
 }
 rounded('Fixed charcoal molded lower continuous instrument shell','graphite',[0,47.5,0],[603.123,736.4984,59],24,'base',base,'y');
 rounded('Fixed seated graphite upper perimeter ledge','black',[0,78,0],[598,731,2],20,'base',base,'y');
 // Main optical/electronic housing is deliberately closed and opaque.
 const cabinet=group('Fixed opaque rear body with low no-ABX cover',base);parts.cabinet=cabinet;
 rounded('Fixed nominal rear sealed light gray enclosure','ivory',[0,185.5,-161.5],[603.123,413.4984,213],18,'cabinet',cabinet,'y');
 rounded('Fixed low non ABX broad upper enclosure cover','ivory',[0,293.5,-161.5],[603.123,413.4984,5.7724],18,'cabinet',cabinet,'y');
 // Side and front tower shells: visible sloping upper shoulder profiles.
 const towers=group('Fixed left and integrated right front molded housings',base);parts.towers=towers;
 const frontW=194.123,sideX=204.5,frontZ=201.1242,frontD=334.25;
 for(const x of [-sideX,sideX])rounded('Fixed molded front tower lower shell '+x,'ivory',[x,153.5,frontZ],[frontW,frontD,151],11,'cabinet',towers,'y');
 function shoulder(name,x,top){const pts=[[-32,228],[-365,228],...top.slice().reverse().map(([z,y])=>[-z,y])];return extrude(name,'ivory',profile(pts),frontW,[x,0,0],'cabinet',towers,'x')}
 shoulder('Fixed left stepped and sloping detector shoulder',-sideX,[[32,288],[74,276],[130,255],[220,255],[270,239],[340,239],[365,231]]);
 shoulder('Fixed right stepped and sloping integrated ATR shoulder',sideX,[[32,288],[74,276],[106,259],[228,259],[270,237],[340,237],[365,231]]);
 // Positive hidden rear returns at the actual side shell joints; deliberately
 // do not leave through-seams into the sealed spectrograph.
 for(const x of [-sideX,sideX])box('Fixed opaque front-to-rear seated molded return '+x,'ivoryEdge',[x,181,38],[frontW-18,204,14],'cabinet',towers);
 // Broad low rear surface hatch: removable appearance but permanently fixed.
 rounded('Fixed upper service hatch dark seated perimeter reveal','graphite',[0,295.9,-166],[264,114,1.4],10,'cabinet',cabinet,'y');
 rounded('Fixed low non ABX flush service hatch','ivory',[0,296.2,-166],[261,111,1.3],9,'cabinet',cabinet,'y');
 rounded('Fixed upper service hatch shallow molded pull relief','ivoryEdge',[0,297.5,-114],[45,12,2.0],5,'cabinet',cabinet,'y');
 // Rear upper passive louvers are surface reliefs, not hidden optics.
 for(let i=0;i<25;i++){
  const x=-224+i*18.5;
  rounded('Fixed seated rear top molded ventilation ridge '+i,'ivoryEdge',[x,297.15,-337],[10,35,1.8],3,'cabinet',cabinet,'y');
 }
 // Source visible top quarter-turn cover keepers; raised passive detail.
 for(const [i,[x,z,y]]of [[-245,-291,296.3862],[244,-291,296.3862],[-245,-53,296.3862],[244,-53,296.3862],[-245,309,239],[244,309,237]].entries()){
  cyl('Fixed circular molded cover fastener seat '+i,'satin',[x,y+.35,z],4.3,.7,'fasteners',cabinet);
  box('Fixed cover fastener dark drive relief '+i,'darkSteel',[x,y+.78,z],[4.5,.28,.8],'fasteners',cabinet);
 }
 // Source-family front identity on exact opaque molded faces. Split text
 // is authored documentary copy, not manufacturer's logo artwork.
 label('Left front documentary manufacturer identity',['THERMO','SCIENTIFIC'],'#82483e',null,[-212,164,368.3992],94,36,towers);
 label('Right front documentary source family',['Nicolet iS50','FT-IR'],'#34648a',null,[203,166,368.3992],84,26,towers);
 rounded('Fixed right front molded blue insert','blue',[277,154,368.9],[24,114,2.2],4,'cabinet',towers,'z');
 for(let i=0;i<6;i++)rounded('Fixed blue right front seated shallow grip rib '+i,'blueDark',[277,108+i*18,370.05],[21,3.2,1.2],1.2,'cabinet',towers);
 // Passive visible front controls and top cover cap from selected photographs.
 const controls=group('Fixed inactive exterior caps and documentary touchpoints',towers);parts.controls=controls;
 cyl('Fixed left top passive round cover mounting collar','satin',[-206,255.7,176],24,1.4,'controls',controls);
 cyl('Fixed left top dark passive molded cap','black',[-206,260.5,176],21,9,'controls',controls,'y',null,64);
 for(const x of [-1,1])rounded('Fixed left dark cap side relief '+x,'black',[-206+x*21,260,176],[9,17,5],3,'controls',controls,'y');
 cyl('Fixed right front passive Touch Point seating rim','satin',[225,237.65,300],12.5,1.3,'controls',controls);
 cyl('Fixed right front inactive blue Touch Point relief','blue',[225,239.0,300],10.8,1.5,'controls',controls,'y',null,48);
 label('Right front passive documentary control legend',['INERT'],'#394f5f',null,[225,237.15,323],26,8,controls,[-Math.PI/2,0,0]);
 // Passive rear top switch and two inactive source-family reliefs.
 rounded('Fixed rear top dark switch mounting base','black',[-236,297.7,-290],[40,30,3],6,'controls',cabinet,'y');
 rounded('Fixed rear top inactive rocker cap','ivoryEdge',[-236,300.2,-290],[22,14,2],3,'controls',cabinet,'y');
 for(const x of [-198,-183])cyl('Fixed rear top inactive status indicator '+x,'teal',[x,296.95,-290],3.2,1.5,'controls',cabinet);
 label('Rear top documentary switch context',['PASSIVE'],'#394f5f',null,[-214,296.5362,-265],54,9,cabinet,[-Math.PI/2,0,0]);
 // Main compartment contains separate actual dry support surfaces and
 // inert sealed windows rather than a hidden optical train.
 const bay=group('Fixed main sample compartment interior',base);parts.bay=bay;
 const floorY=84,bayZ=178.24;
 rounded('Fixed main compartment seated dark baseplate','black',[0,floorY,bayZ],[206.248,252.476,10],5,'bay',bay,'y');
 box('Fixed dark front main sample bay entry floor return','graphite',[0,82.5,330],[206.248,55,7],'bay',bay);
 for(const x of [-107.124,107.124]){
  box('Fixed inner main sample compartment side liner '+x,'ivoryEdge',[x,172.25,bayZ],[8,178.5,252.476],'bay',bay);
  box('Fixed front seated opaque side liner return '+x,'ivoryEdge',[x,246.75,328.9],[8,29.5,50.8],'bay',bay);
  const s=Math.sign(x);
  // Two stepped retaining sections define a true opaque pane seat;
  // the larger flange meets the front lip and the solid liner, not
  // overlapping either source solid.
  annulus('Fixed main bay sealed window retaining ring '+x,'satin',[s*101.35,169,bayZ],29,18.4,2.1,'bay',bay,'x');
  annulus('Fixed main bay stepped rear window retaining ring '+x,'satin',[s*102.85,169,bayZ],29,19.1,.9,'bay',bay,'x');
  const diskProfile=[[0,101.9],[18.3,101.9],[18.3,102.4],[19,102.4],[19,103.124],[0,103.124]].map(([r,u])=>new T.Vector2(MM(r),MM(u-102.4)));
  const diskGeo=new T.LatheGeometry(diskProfile,64);diskGeo.rotateZ(-s*Math.PI/2);
  mesh('Fixed inert opaque main bay window disc '+x,diskGeo,'glass',[s*102.4,169,bayZ],'bay',bay);
  for(const yy of [150,188])for(const zz of [bayZ-19,bayZ+19])screw('Fixed bay window flange keeper '+x+' '+yy+' '+zz,[s*100.0,yy,zz],'fasteners',bay,'x',1.8);
 }
 box('Fixed internal sample bay back wall','ivoryEdge',[0,170,48],[206.248,174,12],'bay',bay);
 // Two source-described accessory/purge connector locations, represented
 // by blind passive port shapes only, never pins, hoses or live routing.
 rounded('Fixed rear bay blind accessory connector housing','panel',[-70,106,54.7],[31,17,1.4],3,'ports',bay);
 rounded('Fixed rear bay opaque accessory connector face','darkSteel',[-70,106,55.6],[24,11,1],2,'ports',bay);
 cyl('Fixed rear bay blind circular connector mounting rim','satin',[-46,106,55.0],6.5,2,'ports',bay,'z',null,40);
 cyl('Fixed rear bay opaque circular cap','graphite',[-46,106,56.1],4.8,1,'ports',bay,'z',null,40);
 label('Main bay documentary internal context',['DRY COMPARTMENT','NO SOURCE'],'#485359',null,[0,219,54.15],122,29,bay);
 // Actual retained passive cover hinge. All local cover travel is inferred.
 const hinge=group('Fixed main compartment cover hinge pin assembly',bay,[0,263,53]);parts.hinge=hinge;
 cyl('Fixed continuous main cover steel hinge pin','steel',[0,0,0],3.0,198,'hinge',hinge,'x',null,64);
 for(const [i,x]of[-78,78].entries()){
  annulus('Fixed main cover outer hinge barrel '+i,'satin',[x,0,0],6,3.4,36,'hinge',hinge,'x');
  box('Fixed main cover hinge positive rear mounting plate '+i,'darkSteel',[x,0,-8],[35,11,6],'hinge',hinge);
  for(const d of [-11,11])screw('Fixed hinge plate passive keeper '+i+' '+d,[x+d,4,-5.0],'fasteners',hinge,'y',1.7);
 }
 for(const x of [-100,100])cyl('Fixed retained hinge end shaft cap '+x,'steel',[x,0,0],5.3,2,'hinge',hinge,'x',null,40);
 const lid=group('Same retained dry main compartment cover',bay,[0,263,53]);parts.lid=lid;
 for(const [i,x]of[-26,26].entries()){
  annulus('Same moving main cover hinge sleeve '+i,'graphite',[x,0,0],6,3.4,46,'lid',lid,'x','lid');
  box('Same moving cover positive hinge leaf seat '+i,'darkSteel',[x,2.5,11],[45,5,14],'lid',lid,'lid');
 }
 rounded('Same main cover formed broad upper plate','ivory',[0,2.5,160],[212,302,7],10,'lid',lid,'y','lid');
 // The source front is curved molded fascia. Actual rigid joined front
 // panel travels with the upper source cover, never a detached lid.
 rounded('Same main cover shaped front lower fascia','ivory',[0,-88,306],[212,182,9],9,'lid',lid,'z','lid');
 box('Same main cover internal front positive corner return','ivoryEdge',[0,-3,302],[196,10,12],'lid',lid,'lid');
 // Separate top integrated hatch relief follows the actual same lid.
 rounded('Same integrated hatch perimeter seating reveal','graphite',[0,6.5,196],[184,174,1.2],8,'lid',lid,'y','lid');
 rounded('Same inset upper hatch surface attached to whole cover','ivory',[0,7.5,196],[181,171,1.7],8,'lid',lid,'y','lid');
 rounded('Same upper hatch passive silver pull relief','silver',[0,9.0,265],[67,10,2],5,'lid',lid,'y','lid');
 for(const x of [-70,70]){
  rounded('Same upper cover removable-look subpanel seated reveal '+x,'ivoryEdge',[x,6.55,111],[27,35,1.1],3,'lid',lid,'y','lid');
  rounded('Same upper cover inert fitted subpanel '+x,'ivory',[x,7.3,111],[24,32,1.0],3,'lid',lid,'y','lid');
 }
 // Low curved blue/silver source front grip accent on real fascia.
 const handle=new T.Shape();handle.moveTo(MM(-82),MM(-135));handle.quadraticCurveTo(0,MM(-146),MM(82),MM(-135));handle.quadraticCurveTo(MM(74),MM(-151),0,MM(-153));handle.quadraticCurveTo(MM(-74),MM(-151),MM(-82),MM(-135));handle.closePath();
 extrude('Same main compartment curved front passive silver handle','silver',handle,3,[0,0,311],'lid',lid,'z','lid');
 const inset=new T.Shape();inset.moveTo(MM(-68),MM(-140));inset.quadraticCurveTo(0,MM(-149),MM(68),MM(-140));inset.quadraticCurveTo(MM(45),MM(-150),0,MM(-151));inset.quadraticCurveTo(MM(-45),MM(-150),MM(-68),MM(-140));inset.closePath();
 extrude('Same blue inset curved grip line','blue',inset,1,[0,0,312.5],'lid',lid,'z','lid');
 // Documentary visible underside gasket and rounded inset reinforcing
 // panel. The gasket is not a pressure-seal representation or interlock.
 rounded('Same underside dark cover reinforcing face','ivoryEdge',[0,-1.5,159],[197,279,2],8,'lid',lid,'y','lid');
 const gasket=plane(196,278,10);const cut=new T.Path();cut.moveTo(MM(-94),MM(-132));cut.lineTo(MM(-94),MM(132));cut.lineTo(MM(94),MM(132));cut.lineTo(MM(94),MM(-132));cut.closePath();gasket.holes.push(cut);
 extrude('Same visible underside dark documentary gasket perimeter','rubber',gasket,2,[0,-2.7,159],'lid',lid,'y','lid');
 label('Same main cover underside illustrative context',['DRY ACCESS','NO OPTICAL SOURCE'],'#344b50',null,[0,-2.65,170],108,27,lid,[Math.PI/2,0,0]);
 for(const x of [-83,83])for(const z of [42,273])screw('Same cover underside keeper '+x+' '+z,[x,-2.9,z],'fasteners',lid,'y',2.2);
 // Main compartment slide holder. A real cut aperture, two finite side
 // guides, lower support and same inert plate seated on the frame.
 const holder=group('Fixed main bay illustrative slotted slide carrier',bay,[0,0,162]);parts.holder=holder;
 rounded('Fixed seated main bay slide-holder base','graphite',[0,93,0],[80,68,8],5,'holder',holder,'y');
 rounded('Fixed main bay holder pedestal','satin',[0,110,0],[21,42,26],3,'holder',holder);
 const frame=plane(73,91,4);slot(frame,0,4,45,46);
 extrude('Fixed main bay slide holder real rectangular opening','darkSteel',frame,6,[0,169.5,0],'holder',holder,'x');
 for(const z of [-29.5,29.5])box('Fixed main bay slide holder side guide '+z,'silver',[4.2,170,z],[2.8,52,3],'holder',holder);
 box('Fixed main holder lower passive sample seat','satin',[4.2,143.5,0],[2.8,3,59],'holder',holder);
 const innerSample=group('Same inert main compartment documentary slide',holder);parts.innerSample=innerSample;
 box('Same main compartment inert rectangular teaching slide','film',[3.9,170,0],[1.8,50,56],'sample',innerSample);
 label('Same main compartment slide source identity',['DRY SLIDE'],'#435957',null,[4.95,191,0],37,5,innerSample,[0,Math.PI/2,0]);
 for(const x of [-28,28])for(const z of [-22,22])screw('Fixed holder base keeper '+x+' '+z,[x,97.35,z],'fasteners',holder,'y',2.2);
 // External built-in right ATR platform, completely distinct from main
 // sample bay. True flush crystal/round seat and opaque backing, no optics.
 const atr=group('Fixed integrated right source diamond ATR station',towers);parts.atr=atr;
 rounded('Fixed integrated ATR platform dark seating frame','black',[202,260.3,185.5],[154,85,2.6],8,'atr',atr,'y');
 rounded('Fixed integrated right ATR removable-look opaque specimen tray','graphite',[202,263,185.5],[147,81,3.4],7,'atr',atr,'y');
 annulus('Fixed flush round ATR specimen plate actual central hole','silver',[200,265.8,178],28,4.8,2.2,'atr',atr,'y');
 cyl('Fixed passive documentary diamond crystal flush insert','diamond',[200,265.8,178],4.8,2.2,'atr',atr,'y',null,64);
 annulus('Fixed ATR specimen plate narrow seated outer rim','satin',[200,265.8,178],31,28,2.2,'atr',atr,'y');
 label('Fixed integrated right-side ATR designation',['iS50 ATR','INERT'],'#d8d6ca',null,[202,264.85,218],70,13,atr,[-Math.PI/2,0,0]);
 for(const [x,z]of[[144,149],[260,149],[144,214],[260,214]])screw('Fixed integrated specimen tray passive keeper '+x+' '+z,[x,265.0,z],'fasteners',atr,'y',2.1);
 cyl('Fixed integrated ATR passive Touch Point bezel','satin',[289,259.65,194],9.0,1.3,'controls',atr);
 cyl('Fixed integrated ATR inactive blue Touch Point face','blue',[289,261,194],7.6,1.5,'controls',atr);
 // The same unpowered teaching coupon is seated on the flush plate.
 const coupon=group('Same inert ATR documentary coupon',atr);parts.sample=coupon;
 rounded('Same retained passive ATR coupon substrate','coupon',[200,267.6,178],[24,18,1.4],1.2,'sample',coupon,'y');
 label('Same retained ATR coupon identity',['INERT'],'#5b5144',null,[200,268.45,178],17,7,coupon,[-Math.PI/2,0,0]);
 // True fixed mounting column and moving surrounding sleeve. The same
 // assembly lowers by a small illustrated dry increment while retained,
 // and the foot NEVER contacts the passive coupon or actual crystal.
 const mount=group('Fixed integrated ATR passive pressure column',atr);parts.mount=mount;
 cyl('Fixed seated ATR column mounting collar','satin',[237,260.6,125],18,3.2,'pressure',mount,'y',null,64);
 cyl('Fixed ATR mount broad shoulder','darkSteel',[237,274,125],16,24,'pressure',mount,'y',null,64);
 cyl('Fixed ATR retained vertical stainless guide shaft','steel',[237,311,125],11.8,50,'pressure',mount,'y',null,64);
 cyl('Fixed ATR guide lower seating washer','satin',[237,286.5,125],14.2,2.5,'pressure',mount);
 // Moving sleeve remains centered on same guide in all dry poses.
 const pressure=group('Same captured dry ATR pressure display assembly',atr);parts.pressure=pressure;
 annulus('Same ATR moving retained pressure sleeve','silver',[237,310,125],17.5,12.25,30,'pressure',pressure,'y','pressure');
 rounded('Same ATR moving pressure arm back seated block','satin',[210,310,132],[29,30,18],4,'pressure',pressure,'z','pressure');
 // Actual positive sleeve/arm seat; taper-like sloped separate head
 // follows photo without claiming undocumented screw mechanics.
 const link=profile([[-22,-8],[22,-8],[22,8],[-6,10],[-22,6]]);
 extrude('Same ATR moving silver forward arm bridge','satin',link,18,[216,311,154],'pressure',pressure,'y','pressure');
 box('Same ATR moving positive arm seat extension','satin',[206,311,150],[28,19,46],'pressure',pressure,'pressure');
 rounded('Same ATR moving pressure foot nose housing','silver',[200,310,178],[25,25,20],4,'pressure',pressure,'z','pressure');
 cyl('Same ATR moving arm documented inert pressure nose stem','steel',[200,288.5,178],5,23,'pressure',pressure,'y','pressure',48);
 cyl('Same ATR moving short captive pressure foot','satin',[200,276.5,178],3.3,1.0,'pressure',pressure,'y','pressure',48);
 // Thumbhead is retained by the same moving sleeve, which surrounds shaft.
 annulus('Same ATR moving upper sleeve thumbhead seat','silver',[237,327,125],14.4,12.25,4,'pressure',pressure,'y','pressure');
 annulus('Same ATR moving large ribbed thumbhead outer skirt','silver',[237,344,125],23.5,12.25,30,'pressure',pressure,'y','pressure');
 cyl('Same ATR moving thumbhead inactive black top face','black',[237,360.5,125],22.5,4,'pressure',pressure,'y','pressure',64);
 for(let j=0;j<32;j++){
  const a=j*Math.PI/16;
  mesh('Same ATR thumbhead actual finite seated longitudinal grip rib '+j,new T.BoxGeometry(MM(2.7),MM(24),MM(2.4)),'darkSteel',[237+23*Math.cos(a),344,125+23*Math.sin(a)],'pressure',pressure,[0,-a,0],'pressure');
 }
 // Passive external beam-interface reliefs with true annular collars and
 // blind opaque insert, based on source-family sides. No opened ports.
 const ports=group('Fixed rear and lateral passive blind fittings',cabinet);parts.ports=ports;
 for(const [i,[x,z]]of[[-301.5615,115],[-301.5615,-42],[301.5615,5]].entries()){
  const s=Math.sign(x);
  annulus('Fixed side passive circular port retaining collar '+i,'satin',[x+s*1.6,153,z],31,22,4,'ports',ports,'x');
  cyl('Fixed side passive blind dark port disc '+i,'graphite',[x+s*3.0,153,z],23.1,2,'ports',ports,'x',null,64);
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5])screw('Fixed side passive port keeper '+i+' '+a,[x+s*3.7,153+26*Math.cos(a),z+26*Math.sin(a)],'fasteners',ports,'x',1.7);
 }
 // Separate fitted rear connector plate, with genuinely cut vent slots
 // backed by actual opaque body beneath. Rear connector dimensions inferred.
 const io=plane(374,106,5);for(const y of [-29,-19,-9])for(let i=0;i<23;i++)slot(io,(i-11)*14,y,6,3.5);
 extrude('Fixed rear dark connector plate actual passive vent apertures','panel',io,3,[17,150,-369.2492],'ports',ports);
 box('Fixed rear passive opaque vent backing plate','black',[17,150,-368.0],[374,106,1.6],'ports',ports);
 for(const [i,[x,w,n]]of [[-133,62,'AUX'],[-48,37,'LEFT'],[10,37,'RIGHT'],[67,20,'USB']].entries()){
  rounded('Fixed rear passive connector seated bezel '+i,'satin',[x,166,-371.3],[w,16,1.6],2,'ports',ports);
  rounded('Fixed rear blind connector dark face '+i,'graphite',[x,166,-372.25],[w-7,11,1],1,'ports',ports);
  label('Fixed rear passive connector documentary legend '+i,[n],'#e0dbcf',null,[x,183,-370.8992],w,8,ports,[0,Math.PI,0]);
 }
 annulus('Fixed rear passive round connector rim','silver',[112,166,-371.6],9,6.5,2,'ports',ports,'z');
 cyl('Fixed rear passive round blind connector cap','graphite',[112,166,-372.8],6.8,1,'ports',ports,'z');
 label('Fixed rear passive source context',['SEALED / PASSIVE'],'#e0dbcf',null,[150,195,-370.8992],90,10,ports,[0,Math.PI,0]);
 for(const x of [-163,197])for(const y of [102,198])screw('Fixed rear connector panel keeper '+x+' '+y,[x,y,-371.1],'fasteners',ports,'z',2.1);
 // Independent external host retained as opaque unpowered documentary
 // bench context. It is not included in the manufacturer body dimension.
 const host=group('Separate grounded documentary host display',root,[-550,0,78]);parts.host=host;
 rounded('Grounded host monitor foot','graphite',[0,10,15],[227,135,20],6,'host',host,'y');
 rounded('Host passive fitted monitor stand lower riser','darkSteel',[0,112,-34],[43,40,184],5,'host',host,'y');
 rounded('Host passive fitted monitor stand upper support','graphite',[0,200,-29],[92,28,25],4,'host',host);
 rounded('Host unpowered display opaque outer case','graphite',[0,315,0],[347,219,34],8,'host',host);
 const bezel=plane(336,207,6);slot(bezel,0,0,318,183);
 extrude('Host actual front monitor bezel opening','black',bezel,2.5,[0,315,19.25],'host',host);
 const rearBezel=plane(336,207,6);slot(rearBezel,0,0,320.4,185.4);
 extrude('Host stepped rear monitor bezel retaining shoulder','black',rearBezel,1,[0,315,17.5],'host',host);
 rounded('Host passive blank dark display insert','glass',[0,315,17.5],[320,185,1],3,'host',host);
 label('Host passive documentary screen',['DISPLAY OFF','DOCUMENTARY'],'#b5c1be',null,[0,315,18.15],222,57,host);
 for(const x of [-136,136])for(const y of [225,405])screw('Host passive rear case keeper '+x+' '+y,[x,y,-17.45],'fasteners',host,'z',2.2);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};lid.rotation.x=COVER_ANGLE*p.lid;pressure.position.y=-PRESSURE_TRAVEL*p.pressure;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(!ACTIONS.includes(a))return null;return {...p,[a]:1-p[a]}}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(view!=='holder'||pose.lid===1):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target;if(asset==='history'){eye=eye.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i]);target=target.map((x,i)=>x+HISTORY_CAMERA_OFFSET[i])}const size=v.height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','nicolet-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','nicolet-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','nicolet-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','nicolet-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','nicolet-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',pressure:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='nicolet-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='nicolet-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
