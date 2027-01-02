import * as T from 'three';
// Rev A (2008-05-08) visible mechanical documentary geometry, metres in scene.
// Original bare chassis and independent synthetic dimension card stay untouched.
export const PINS=Object.freeze({direct:{url:'/equipment/06-09/ne1000-chassis.glb',bytes:136440,sha:'b6ce8674090a01942db80e9148f65ef4b0ef9dec1e52627c43cadd1b9e2d54d8'},history:{url:'/simulations/crystal-palace/working-models/06-09.glb.gz',bytes:23736,sha:'b3ee1928814f6af7bc15ab44e7998b591d2560b3ceb6717e7fcfa5c25659724c',rawBytes:173716,rawSha:'655e29d0a36ebc2ba9ab8ebc257b5faa06bb55798f25bb2d6b6c952b1bfbf163'}});
export const DIMENSIONS=Object.freeze({chassisWidth:.22225,chassisDepth:.145796,bodyHeight:.073152,feet:.007366,bodyTop:.080518,leftTop:.120904,rightTop:.122428,upperWidth:.211074,illustrativeCarriageTravel:.038,illustrativeClampLift:.006,illustrativeClampAngle:Math.PI/2});
export const REST=Object.freeze({carriage:0,clamp:0}),ACTIONS=Object.freeze(['carriage','clamp']);
export const VIEWS=Object.freeze({
 overview:{eye:[.41,.31,.49],target:[.075,.068,.015],height:.52},front:{eye:[.075,.079,.62],target:[.075,.068,.015],height:.52},side:{eye:[.55,.15,.015],target:[.075,.068,.015],height:.48},rear:{eye:[.43,.30,-.50],target:[.075,.068,.015],height:.52},
 instrument:{eye:[.30,.24,.31],target:[0,.067,0],height:.31},controls:{eye:[.11,.15,.26],target:[0,.052,.046],height:.20},drive:{eye:[.11,.23,.18],target:[-.012,.10,-.025],height:.24},pusher:{eye:[-.055,.172,.099],target:[-.043,.106,-.024],height:.115},holder:{eye:[.18,.18,.15],target:[.079,.106,-.023],height:.135},clamp:{eye:[.14,.188,.096],target:[.083,.116,.005],height:.095},collar:{eye:[.03,.158,.08],target:[.019,.097,.0042],height:.075},ports:{eye:[-.05,.115,-.25],target:[-.032,.046,-.073],height:.19},feet:{eye:[.22,.065,.23],target:[0,.022,0],height:.25}
});
export const PARTS=Object.freeze({base:'Four actual grounded rubber feet and closed folded lower chassis.',shell:'Rev A red sloping enclosure, separately fitted opaque returns and passive seam fasteners.',controls:'Photo and drawing-informed keypad and dark unpowered display. No real commands.',rear:'Rear documentary passive enclosure reliefs, true vent openings and capped socket cavities; no electrical connection.',end:'Fixed left end support with actual source circular openings and fixed guide/lead-screw seats.',guides:'Two fixed silver guide rods and separate visible illustrative threaded dry screw. No thread specification or actuation.',pusher:'Same source moving retained pusher, release silhouette and slotted anti-siphon plate, dry guide comparison only.',collar:'Fixed retained illustrative guide collar; no operating limit or force claim.',holder:'Fixed right V-shaped source support and passive retainer bracket, no syringe loaded.',clamp:'Same guided upper clamp; illustrative lift and quarter-turn visual comparison only.',plaque:'Authored documentary legends, not a transferred OEM print or control.'});
const MM=v=>v*.001;
const M={red:[0xd02b2f,.56,.09],darkRed:[0xa61e29,.59,.13],redEdge:[0xbb252c,.44,.15],black:[0x24292b,.61,.11],graphite:[0x383c3c,.49,.16],rubber:[0x202523,.80,.02],silver:[0xbfc3c2,.33,.76],satin:[0x969f9f,.39,.66],steel:[0x858e90,.43,.70],white:[0xf0e9dc,.52,.03],screen:[0x34423e,.49,.10],charcoal:[0x353d3c,.64,.08],orange:[0x92433b,.59,.06],darkGreen:[0x4c5a4e,.58,.08]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='New Era NE-1000 Rev A dry documentary bare chassis';
 const mats=Object.fromEntries(Object.entries(M).map(([n,[color,roughness,metalness]])=>[n,new T.MeshStandardMaterial({name:n,color,roughness,metalness})]));
 const parts={},labels=[];let count=0;
 const group=(n,p=root,xyz=[0,0,0])=>{const g=new T.Group();g.name=n;g.position.set(...xyz.map(MM));p.add(g);return g};
 function mesh(n,g,m,xyz,owner,p=root,rot=null,action=null){const o=new T.Mesh(g,typeof m==='string'?mats[m]:m);o.name=n;if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;count++;return o}
 const box=(n,m,q,s,o,p=root,a=null)=>mesh(n,new T.BoxGeometry(...s.map(MM)),m,q,o,p,null,a);
 function poly(pts){const s=new T.Shape();pts.forEach(([x,y],i)=>s[i?'lineTo':'moveTo'](MM(x),MM(y)));s.closePath();return s}
 function round(w,h,r=0){if(r===0)return poly([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]);const s=new T.Shape(),x=w/2,y=h/2,k=Math.min(r,x,y);s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));s.closePath();return s}
 function circle(s,x,y,r,N=64){const points=Array.from({length:N},(_,i)=>[x+r*Math.cos(-2*Math.PI*i/N),y+r*Math.sin(-2*Math.PI*i/N)]);const h=new T.Path();points.forEach(([a,b],i)=>h[i?'lineTo':'moveTo'](MM(a),MM(b)));h.closePath();s.holes.push(h)}
 function slot(s,x,y,w,h){const a=new T.Path();a.moveTo(MM(x-w/2),MM(y-h/2));a.lineTo(MM(x-w/2),MM(y+h/2));a.lineTo(MM(x+w/2),MM(y+h/2));a.lineTo(MM(x+w/2),MM(y-h/2));a.closePath();s.holes.push(a)}
 function ex(n,m,s,d,q,o,p=root,axis='z',a=null){const g=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:12});g.translate(0,0,-MM(d/2));if(axis==='x')g.rotateY(Math.PI/2);if(axis==='y')g.rotateX(-Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function rounded(n,m,q,s,r,o,p=root,axis='z',a=null){return ex(n,m,round(s[0],s[1],r),s[2],q,o,p,axis,a)}
 function cyl(n,m,q,r,h,o,p=root,axis='y',a=null,N=64,r2=r){const g=new T.CylinderGeometry(MM(r),MM(r2),MM(h),N);if(axis==='x')g.rotateZ(-Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(n,g,m,q,o,p,null,a)}
 function ring(n,m,q,R,r,d,o,p=root,axis='z',a=null){const N=64,s=poly(Array.from({length:N},(_,i)=>[R*Math.cos(2*Math.PI*i/N),R*Math.sin(2*Math.PI*i/N)]));circle(s,0,0,r,N);return ex(n,m,s,d,q,o,p,axis,a)}
 function section(n,m,x,d,pts,holes,o,p=root,a=null){const s=poly(pts.map(([z,y])=>[-z,y]));for(const [z,y,r]of holes)circle(s,-z,y,r);return ex(n,m,s,d,[x,0,0],o,p,'x',a)}
 function screw(n,q,o,p=root,axis='z',r=1.8){const g=group(n+' seat',p,q);if(axis==='x')g.rotation.y=Math.PI/2;else if(axis==='-x')g.rotation.y=-Math.PI/2;else if(axis==='y')g.rotation.x=-Math.PI/2;
  cyl(n+' opaque seated head base','steel',[0,0,.3],r,.6,o,g,'z',null,32);const s=poly(Array.from({length:32},(_,i)=>[r*Math.cos(2*Math.PI*i/32),r*Math.sin(2*Math.PI*i/32)]));slot(s,0,0,1.5*r,.40);ex(n+' real slotted upper cap','silver',s,.34,[0,0,.77],o,g);return g}
 function label(n,lines,ink,bg,q,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*8)),height=Math.max(40,Math.round(h*8)),spec={name:n,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null,m=new T.MeshBasicMaterial({name:'Documentary printed identity '+n,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const ob=mesh(n,new T.PlaneGeometry(MM(w),MM(h)),m,q,'plaque',p,rot);ob.userData.label=spec;labels.push(ob);return ob}
 // Exact Rev A closed chassis datums, excluding physical feet below the body.
 const base=group('Grounded closed folded lower chassis');parts.base=base;
 const shell=group('Rev A red folded and fitted outer enclosure');parts.shell=shell;
 const w=222.25,d=145.796,bottom=7.366,top=80.518,edge=72.898,innerX=109.125,frontY=23.1,foldZ=18;
 box('Fixed lower red floor with exact ground datum','darkRed',[0,bottom+1,0],[218.25,2,d-4],'base',base);
 for(const x of [-92,92])for(const z of [-54,54]){
  cyl('Fixed actual ground-contact rubber foot '+x+' '+z,'rubber',[x,bottom/2,z],8.1,bottom,'base',base,'y',null,64,6.9);
 }
 const bodyPts=[[-edge,bottom],[edge,bottom],[edge,frontY],[foldZ,top],[-edge,top]];
 for(const side of [-1,1]){
  section('Fixed actual folded side cheek '+side,'red',side*110.125,2,bodyPts,[],'shell',shell);
  for(const [y,z]of [[15,-60],[15,59],[52,-58],[73,-10]])screw('Fixed side cheek seated screw '+side+' '+y+' '+z,[side*111.125,y,z],'shell',shell,side===1?'x':'-x',1.6);
 }
 // Folded front toe, broad top cover, and exact sloped front surface.
 box('Fixed lower front opaque folded toe','redEdge',[0,(bottom+frontY)/2,edge-1],[218.25,frontY-bottom,2],'shell',shell);
 const rearZ=-edge+2;
 box('Fixed supported broad red top sheet','red',[0,top-1,(rearZ+foldZ)/2],[218.25,2,foldZ-rearZ],'shell',shell);
 const dy=top-frontY,dz=edge-foldZ,L=Math.hypot(dy,dz),fac=group('Fixed same sloped face plane',shell,[0,(top+frontY)/2,(edge+foldZ)/2]);fac.rotation.x=-Math.atan2(dz,dy);
 box('Fixed metal front folded continuous slope','red',[0,0,-1],[218.25,L,2],'shell',fac);
 for(const x of [-98,98])for(const y of [-L/2+6,L/2-6])screw('Fixed slope outer corner cap '+x+' '+y,[x,y,0],'shell',fac,'z',1.4);
 // Passive keypad based on source nine-button family and blank recessed display.
 const controls=group('Fixed inactive sloped keypad assembly',fac);parts.controls=controls;
 const panelW=163,panelH=43,px=-1,py=0,displayX=-50,displayY=7;
 const keypad=round(panelW,panelH,1.8);slot(keypad,displayX-px,displayY-py,52,18);
 const defs=[];for(let i=0;i<4;i++)defs.push([-72+i*11,-11,8.4,12,'UP','Digit position '+(i+1)]);
 for(const [i,k]of ['RATE','VOLUME','DIAM','DIR','START'].entries())defs.push([-19+i*19,-10.8,15.0,8,k,['Rate key','Volume key','Diameter key','Directional key','Start and stop key'][i]]);
 for(const [x,y,W,H]of defs)slot(keypad,x-px,y-py,W+.5,H+.5);
 rounded('Fixed opaque keypad fitted backing','darkRed',[px,py,.32],[panelW,panelH,.64],1.8,'controls',controls);
 ex('Fixed actual keypad fascia with nine key and display apertures','redEdge',keypad,.9,[px,py,.91],'controls',controls);
 const bezel=round(52,18,1.5);slot(bezel,0,0,47.6,13.6);
 ex('Fixed inactive LCD raised charcoal bezel aperture','graphite',bezel,.8,[displayX,displayY,1.78],'controls',controls);
 rounded('Fixed recessed opaque blank display lens','screen',[displayX,displayY,1.64],[47.6,13.6,.55],.8,'controls',controls);
 label('Display inactive source documentary legend',['DISPLAY OFF'],'#d5ddd6',null,[displayX,displayY,2.065],29,5.2,controls);
 for(const [x,y,W,H,k,n]of defs){
  box('Fixed '+n+' passive lower seat','rubber',[x,y,1.0],[W,H,1.4],'controls',controls);
  rounded('Fixed '+n+' unpowered key face','charcoal',[x,y,2.05],[W,H,.8],.8,'controls',controls);
  label('Fixed '+n+' passive source lettering',[k],'#e3ddd0',null,[x,y,2.58],W-1.4,H-2.0,controls);
 }
 // Visible, unpowered indicator family; no electrical signals.
 for(const [x,y]of [[-21,13],[-21,6],[-21,-1],[-5,13],[-5,6],[-5,-1],[17,0],[38,0],[60,0]]){
  cyl('Fixed passive indicator dark surround '+x+' '+y,'graphite',[x,y,1.70],1.30,.68,'controls',controls,'z',null,32);
  cyl('Fixed dark unlit indicator insert '+x+' '+y,'darkGreen',[x,y,2.22],.9,.42,'controls',controls,'z',null,32);
 }
 label('Fixed fascia documentary maker and family',['NEW ERA / NE-1000'],'#f4ded3',null,[39,17,1.52],59,4.1,controls);
 label('Fixed lower fascia documentary safety context',['DRY INSPECTION / INACTIVE'],'#e6ded3',null,[18,-19.2,1.52],100,3.0,controls);
 // Rear source manual exterior geometry, viewed from behind, no electrical pinout.
 const rear=group('Fixed rear external passive interface family',root,[0,0,-edge]);rear.rotation.y=Math.PI;parts.rear=rear;
 const y0=(bottom+top)/2,rearPanel=round(218.25,top-bottom,0);
 for(let i=0;i<7;i++)slot(rearPanel,-55+i*6.3,65-y0,2.6,12.0);
 slot(rearPanel,82,58-y0,13,21);circle(rearPanel,82,22-y0,6.6,64);
 slot(rearPanel,15,22-y0,24.5,14.5);slot(rearPanel,47,22-y0,19.5,9.4);
 ex('Fixed rear opaque cover with seven source vents and fitted passive openings','red',rearPanel,2,[0,y0,-1],'rear',rear);
 box('Fixed dark blind backing behind real rear vents','graphite',[-36.1,65,-3.5],[47,16,1.8],'rear',rear);
 // Source vent internal return members ensure the backing is mechanically seated.
 for(const x of [-60,-12])box('Fixed rear vent backing side return '+x,'darkRed',[x,65,-2.35],[3,18,2.7],'rear',rear);
 rounded('Fixed passive power rocker seated outer frame','graphite',[82,58,-.25],[15,23,3.5],1,'rear',rear);
 const rocker=round(13,20,.9);slot(rocker,0,0,9.2,15.5);ex('Fixed rocker face retaining aperture','charcoal',rocker,1,[82,58,1.82],'rear',rear);
 rounded('Fixed inactive rocker opaque face','rubber',[82,58,1.42],[9.2,15.5,2.0],.7,'rear',rear);
 ring('Fixed passive circular power-input visible collar','silver',[82,22,1.2],6.6,4.05,2.4,'rear',rear);
 ring('Fixed passive power-input inner blind socket','black',[82,22,-.50],4.05,2.5,4.4,'rear',rear);
 cyl('Fixed opaque power-input blind back','graphite',[82,22,-2.6],2.5,.8,'rear',rear,'z');
 const jbox=round(24.5,14.5,1);slot(jbox,-6,0,9.8,9.0);slot(jbox,6,0,9.8,9.0);
 ex('Fixed modular pair captive rear body with true two cavities','graphite',jbox,3.5,[15,22,-2.25],'rear',rear);
 ex('Fixed modular pair retaining face with real two apertures','satin',jbox,2,[15,22,.50],'rear',rear);
 for(const x of [9,21]){
  box('Fixed dark recessed modular socket blind face '+x,'black',[x,22,-1.05],[9.8,9,.8],'rear',rear);
  box('Fixed passive modular cavity lower relief '+x,'charcoal',[x,19.3,.3],[7.0,1.6,1.3],'rear',rear);
 }
 const ds=poly([[-10,-5],[10,-5],[12,5],[-12,5]]);const di=poly([[-7.3,-3.1],[7.3,-3.1],[8.7,3.1],[-8.7,3.1]]);ds.holes.push(new T.Path(di.getPoints()));
 ex('Fixed passive D-shaped rear connector metal frame','silver',ds,1.8,[47,22,.9],'rear',rear);
 const dark=poly([[-7.3,-3.1],[7.3,-3.1],[8.7,3.1],[-8.7,3.1]]);
 for(const [y,n,off]of [[1.3,5,-4.8],[-1.3,4,-3.6]])for(let j=0;j<n;j++)circle(dark,off+j*2.4,y,.65,24);
 ex('Fixed opaque D-shaped insert with nine blind source recesses','charcoal',dark,1.4,[47,22,.15],'rear',rear);
 box('Fixed captive D connector internal blind backing','black',[47,22,-1.15],[17.4,6.2,1.2],'rear',rear);
 for(const x of [34.1,59.9])screw('Fixed passive D connector mounted seat '+x,[x,22,0],'rear',rear,'z',1.7);
 for(const x of [-4,68])screw('Fixed rear visible lower case screw '+x,[x,22,0],'rear',rear,'z',1.9);
 for(const [x,y]of [[-103,13],[103,13],[-103,75],[103,75]])screw('Fixed rear enclosure fastening head '+x+' '+y,[x,y,0],'rear',rear,'z',1.5);
 label('Fixed rear documentary safety title',['NE-1000','NOT FOR CLINICAL USE'],'#eee4da',null,[-79,45,.15],38,35,rear);
 label('Fixed rear maker documentation',['NEW ERA','DOCUMENTARY'],'#eee4da',null,[33,64,.15],63,15,rear);
 label('Fixed rear passive connector context',['PASSIVE INTERFACES'],'#f1e7db',null,[31,35,.15],59,6,rear);
 // Same guide source layout from the Rev A top view and manual component figure.
 // All inferred local fits and illustrative poses are geometry only.
 const Xleft=-105.537,XleftIn=-95.5,Xright=105.537,XrightIn=50,
  Zrear=-37,Zfront=4.2,Zscrew=-52,Yrod=97.5,Rg=3.2,Rs=3.15;
 const bores=[[Zrear,Yrod,Rg],[Zfront,Yrod,Rg],[Zscrew,Yrod,Rs]];
 const end=group('Fixed grounded left source end plate');parts.end=end;
 section('Fixed left true three-bore end plate','black',(Xleft+XleftIn)/2,XleftIn-Xleft,[[-63,top],[15,top],[15,118.5],[12,120.904],[-60,120.904],[-63,118.5]],bores,'end',end);
 // End mounting relief seats actually contact the top sheet, no hidden motor.
 for(const z of [-58,10])screw('Fixed left end plate exterior seated fastener '+z,[Xleft,85,z],'end',end,'-x',2);
 const guides=group('Fixed two source guide rods and separate dry screw assembly');parts.guides=guides;
 for(const z of [Zrear,Zfront])cyl('Fixed continuous silver guide rod '+z,'silver',[(Xleft+Xright)/2,Yrod,z],Rg,Xright-Xleft,'guides',guides,'x',null,64);
 // Exact indexed external screw silhouette; deliberately illustrative thread relief, not real pitch or motor.
 function screwRail(){
  const n=192,m=32,x0=XleftIn,x1=XrightIn,vertices=[],index=[];
  for(let i=0;i<=n;i++)for(let j=0;j<m;j++){
   const u=i/n,theta=2*Math.PI*j/m,phase=2*Math.PI*(u*84-j/m),r=2.60+.55*(.5+.5*Math.cos(phase)),x=x0+(x1-x0)*u;
   vertices.push(MM(x),MM(Yrod+r*Math.sin(theta)),MM(Zscrew+r*Math.cos(theta)));
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){let a=i*m+j,b=i*m+(j+1)%m,c=(i+1)*m+j,d=(i+1)*m+(j+1)%m;index.push(a,c,b,b,c,d)}
  const L=vertices.length/3;vertices.push(MM(x0),MM(Yrod),MM(Zscrew),MM(x1),MM(Yrod),MM(Zscrew));
  for(let j=0;j<m;j++){const k=(j+1)%m;index.push(L,j,k,L+1,n*m+k,n*m+j)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(index);g.computeVertexNormals();return g
 }
 mesh('Fixed visible inactive illustrative helical screw envelope',screwRail(),'steel',null,'guides',guides);
 cyl('Fixed left metallic screw journal in end opening','steel',[(Xleft+XleftIn)/2,Yrod,Zscrew],Rs,XleftIn-Xleft,'guides',guides,'x');
 cyl('Fixed right metallic screw journal seated in holder','steel',[(Xright+XrightIn)/2,Yrod,Zscrew],Rs,Xright-XrightIn,'guides',guides,'x');
 const collar=group('Fixed guide-rod retained collar silhouette');parts.collar=collar;
 ring('Fixed actual annular guide collar body','silver',[19,Yrod,Zfront],6.8,Rg,7.5,'collar',collar,'x');
 screw('Fixed visible collar radial capped seat',[19,Yrod+6.8,Zfront],'collar',collar,'y',1.7);
 // Concealed fitted radial root bridges the flat cap and actual curved collar surface.
 cyl('Fixed collar radial capped seat embedded mounting root','steel',[19,Yrod+6.8-.35,Zfront],1.0,.8,'collar',collar,'y',null,32);
 // Same pusher rigid group: guide and screw bores remain coaxial in all dry states.
 const pusher=group('Same retained pusher carriage dry guide comparison',root,[-58,0,0]);parts.pusher=pusher;
 const movHoles=[[Zrear,Yrod,Rg+.36],[Zfront,Yrod,Rg+.36],[Zscrew,Yrod,Rs+.36],[-14,110,1.65],[-14,86.4,1.65]];
 const pushPts=[[-62,82.5],[13,82.5],[13,116.4],[10,118],[-59,118],[-62,116.4]];
 section('Same actual pusher block with guide and screw bores','graphite',0,19,pushPts,movHoles,'pusher',pusher,'carriage');
 const platePts=[[-59,83.9],[10,83.9],[10,117],[7,119.0],[-56,119.0],[-59,117]];
 section('Same retained anti-siphon plate, separately formed true source slot','black',14.8,2.4,platePts,movHoles,'pusher',pusher,'carriage');
 for(const y of [110,86.4]){
  cyl('Same passive pusher plate captive spacer shaft '+y,'silver',[5,y,-14],1.65,22.0,'pusher',pusher,'x');
  cyl('Same passive plate retaining head '+y,'steel',[16.2,y,-14],3.0,.8,'pusher',pusher,'x');
 }
 cyl('Same pusher passive adjustment knob spindle','satin',[-13.2,110,-14],2.1,7.6,'pusher',pusher,'x');
 cyl('Same pusher passive adjustment knob outer relief','black',[-19,110,-14],5.8,5.2,'pusher',pusher,'x','carriage',32);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl('Same pusher knob shallow grip rib '+i,'graphite',[-19,110+5.4*Math.sin(a),-14+5.4*Math.cos(a)],.8,5.0,'pusher',pusher,'x',null,12)}
 rounded('Same white inactive drive-nut release silhouette','white',[0,108,-64.0],[10,8,4],1.5,'pusher',pusher,'z','carriage');
 // Right source fixed V support: split seated volumes with real guide/screw seats.
 const holder=group('Fixed right source V-holder and passive retainer assembly');parts.holder=holder;
 const Xh=(Xright+XrightIn)/2,Wh=Xright-XrightIn,Yh=112.0;
 section('Fixed right holder rear cheek with two axial seats','black',Xh,Wh,[[-64,top],[-30,top],[-30,Yh],[-64,Yh]],[[Zrear,Yrod,Rg],[Zscrew,Yrod,Rs]],'holder',holder);
 section('Fixed holder left V slope and grounded undercut','black',Xh,Wh,[[-30,top],[-15,top],[-15,94],[-30,Yh]],[],'holder',holder);
 section('Fixed holder right V slope and grounded undercut','black',Xh,Wh,[[-15,top],[0,top],[0,Yh],[-15,94]],[],'holder',holder);
 section('Fixed front holder axial guide seat','black',Xh,Wh,[[0,top],[9.5,top],[9.5,Yh],[0,Yh]],[[Zfront,Yrod,Rg]],'holder',holder);
 // Separate front shoulder retains actual vertical clamp shaft bore.
 const frontShoulder=round(Wh,9,0);circle(frontShoulder,82-Xh,-(14-14),2.55,64);
 ex('Fixed front holder shoulder with true vertical clamp bore','black',frontShoulder,Yh-top,[Xh,(Yh+top)/2,14],'holder',holder,'y');
 // Source retainer bracket is physically joined by visible fixed standoffs; distinct dry empty slot.
 const brp=[[-62,83.9],[12,83.9],[12,110],[0,110],[-15,94],[-30,110],[-62,110]];
 section('Fixed syringe-retainer profile true V opening and axial bores','graphite',45.6,3.0,brp,[[Zrear,Yrod,Rg+.36],[Zfront,Yrod,Rg+.36],[Zscrew,Yrod,Rs+.36]],'holder',holder);
 for(const z of [-57,12]){
  cyl('Fixed retainer captive mounting spacer '+z,'silver',[48.2,105,z],2.6,3.6,'holder',holder,'x');
  cyl('Fixed passive retainer screw shank '+z,'steel',[46,105,z],1.5,9.0,'holder',holder,'x');
  cyl('Fixed passive retainer thumbscrew cap '+z,'black',[40.5,105,z],4.0,4.0,'holder',holder,'x',null,32);
 }
 // Visible top fixed tool-holder relief, inert stored hex-key silhouette with no use action.
 box('Fixed right upper tool-holder fitted dark seat','graphite',[94,112.7,-57],[19,1.4,8],'holder',holder);
 cyl('Fixed stored passive tool silhouette longitudinal shaft','silver',[94,114.25,-57],.85,19,'holder',holder,'x',null,24);
 cyl('Fixed stored passive tool silhouette short return','silver',[103.0,114.25,-53.3],.85,7.4,'holder',holder,'z',null,24);
 // Same supported clamp: vertical bore stays retained and nonintersecting at all poses.
 const clamp=group('Same retained guided lifting and turning dry clamp',root,[82,0,14]);parts.clamp=clamp;
 cyl('Same actual captive vertical clamp shaft','steel',[0,102,0],2.20,28,'clamp',clamp,'y');
 rounded('Same retained clamp arm clear above empty V slot','black',[0,116.1,-12.0],[12.5,31.0,6.2],1.2,'clamp',clamp,'y','clamp');
 box('Same clamp handle supporting upper rib','graphite',[0,120,-12],[10.4,2.4,18],'clamp',clamp,'clamp');
 rounded('Same source upper clamp finger relief','black',[0,121.814,-12],[12.5,19.0,1.228],1.4,'clamp',clamp,'y','clamp');
 // Source authored text identifies the physical passive comparison without replacing legacy card data.
 label('Fixed body top documentary identity',['DRY ONLY / NO SYRINGE'],'#f1ddd2',null,[-9,top+.15,14],74,5.2,shell,[-Math.PI/2,0,0]);
 const state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state.carriage=p.carriage;state.clamp=p.clamp;pusher.position.x=MM(-58)+DIMENSIONS.illustrativeCarriageTravel*p.carriage;clamp.position.y=DIMENSIONS.illustrativeClampLift*Math.min(1,p.clamp/.45);clamp.rotation.y=DIMENSIONS.illustrativeClampAngle*Math.max(0,(p.clamp-.45)/.55);root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})}
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&ACTIONS.every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))}
export function transition(p,k){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');return ACTIONS.includes(k)?{...p,[k]:1-p[k]}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export const HISTORY_CAMERA_OFFSET=Object.freeze([-.111,.92,-.485]);
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,whole=['overview','front','side','rear'].includes(view),size=v.height*(whole?Math.max(1,1/aspect):1);const offset=asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];return {eye:v.eye.map((x,i)=>x+offset[i]),target:v.target.map((x,i)=>x+offset[i]),left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','ne1000-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','ne1000-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','ne1000-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','ne1000-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','ne1000-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',carriage:'BUTTON',clamp:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='ne1000-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='ne1000-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
