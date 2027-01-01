import * as T from 'three';
export const SOURCE=Object.freeze({
 brochure:'https://info.dentonvacuum.com/hubfs/Content%20Assets/Data%20Sheets/Discovery_635-785_brochure_web.pdf',
 facility:'https://www.nanofab.utah.edu/wiki/denton-635-2/',
 facilityPhoto:'https://www.nanofab.utah.edu/wp-content/uploads/2025/11/Denton-635-Tool.png',
 otherVariant:'https://nnci.net/tools/denton-discovery-635-sputter-system',
 manufacturer:'https://www.dentonvacuum.com/products/discovery/discovery-confocal/'
});
export const PINS=Object.freeze({direct:{url:'/equipment/03-04/discovery635.glb',bytes:498532,sha:'3d1e48d8f6e484ca1ad64077d83b994e03f1972c186a65dc1980f7f5c55a453b'},history:{url:'/simulations/crystal-palace/working-models/03-04.glb.gz',bytes:145670,sha:'96c062eb36d77f201a0a06c3b70a3030cf68c7befe532cde71f7f20d26b0630e',rawBytes:234740,rawSha:'89544a36bc793b86e5932d54b1bbfb5db274676fb300b60d1af300c836c9a154'}});
// The larger installed-reference envelope is a prior model proxy, not a measured machine specification.
// Only the documented nominal 203.2 mm stage and four 25-degree source inclinations are facility facts.
export const nominal=Object.freeze({proxyWidth:2.4384,proxyHeight:2.2352,proxyDepth:1.2794,stageDiameter:.2032,heads:4,inclinationDegrees:25});
const rad=d=>d*Math.PI/180;
export const maxDoor=rad(95),zero=Object.freeze({main:0,load:0});
export const views=Object.freeze({
 overview:{p:[3.65,2.85,4.7],t:[0,1.11,.02],span:3.08},
 front:{p:[0,1.12,4.8],t:[0,1.12,.02],span:2.74},
 side:{p:[4.8,1.65,.15],t:[0,1.12,0],span:2.68},
 rear:{p:[-3.4,2.55,-4.6],t:[0,1.10,-.08],span:3.03},
 main:{p:[.36,1.66,1.75],t:[.017,1.43,.11],span:.85},
 load:{p:[-.57,1.46,1.61],t:[-.84,1.255,.12],span:.69},
 mainDoor:{p:[.25,1.58,1.42],t:[-.45,1.45,.77],span:.94},
 loadDoor:{p:[-.58,1.40,1.42],t:[-1.22,1.255,.74],span:.82},
 stage:{p:[.24,1.52,1.17],t:[.017,1.235,.12],span:.47},
 heads:{p:[.24,1.42,1.30],t:[.017,1.60,.12],span:.68},
 controls:{p:[1.10,1.54,1.92],t:[.855,1.22,.39],span:1.92},
 keyboard:{p:[1.10,1.64,1.45],t:[.855,1.195,.47],span:.58},
 service:{p:[-.1,1.23,-1.73],t:[.15,.66,-.43],span:1.46}
});
export function fit(c,k,aspect){const q=views[k];if(!Object.hasOwn(views,k)||!(aspect>0&&Number.isFinite(aspect)))throw Error('Invalid documentary view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;c.position.fromArray(q.p);c.up.set(0,1,0);c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.lookAt(...q.t);c.updateProjectionMatrix();c.updateMatrixWorld(true)}
export const descriptions=Object.freeze({
 chassis:'Installed-reference nominal proxy frame and sheet-metal surround; proportions are not OEM dimensions.',
 enclosure:'Utah photo-informed white fascias, enclosure seams and upper canopy; reverse-side details are inferred.',
 rack:'Observed red-edged operator rack in the Utah installation. All panel parts are passive.',
 monitor:'Dark, unpowered monitor relief; no software screen, controls or process status is simulated.',
 keys:'Individual unpowered documentary keyboard and shelf. Key shapes are illustrative, no operating inputs.',
 controls:'Observed rack controls, dark displays and indicator reliefs; no electrical, RF or process action.',
 load:'Dry exterior access plate on the installation left; inferred hinge and motion are geometric only.',
 main:'Dry exterior access plate at the main enclosure; inferred hinge and motion are geometric only.',
 hinge:'Inferred concentric hinge pin, separated open-bore knuckles and mounting leaves. No actual hinge travel or hardware certification.',
 seal:'Representative seated access surround and seal; no pressure, leak or material certification.',
 window:'Observed round viewing port with a true aperture, retained inert glass and hardware relief.',
 latch:'Representative passive exterior grip or latch silhouette; not an interlock or operation.',
 lockChamber:'Source-photo exterior access, historical proxy and inferred unpowered internal cavity; no transfer cycle.',
 fork:'Historical-reference-inspired static inert fork and pallet stand. Not a machine loader or sample transfer.',
 pallet:'Illustrative 200 mm circular pallet pocket on passive fork, not a verified wafer holder or fit.',
 chamber:'Representative stainless inner chamber based on OEM imagery; exact hidden chamber construction is unknown.',
 stage:'Utah facility documents a nominal 203.2 mm stage; illustrative static support and table only.',
 heads:'Utah lists four confocal sources at 25 degrees off vertical. Cylindrical housings and mounts are inferred from OEM family images, not measured source positions.',
 rear:'Rear detailing is an inference from the installed historical proxy and generic visible cabinet features. No real service route.',
 service:'Inert blank connector or relief; no plumbing/electrical network or machine service state.',
 legend:'Physical plate typography identifies representation, not a live machine readout or calibration label.'
});
function color(name,c,m=.1,r=.55,extra={}){const q=new T.MeshStandardMaterial({color:c,metalness:m,roughness:r,...extra});q.name=name;return q}
function group(name,parent,pos=[0,0,0]){const g=new T.Group();g.name=name;g.position.fromArray(pos);parent.add(g);return g}
function rect(w,h){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();return s}
function hole(s,x,y,r){const p=new T.Path();p.absarc(x,y,r,0,Math.PI*2,true);s.holes.push(p)}
function rectHole(s,x,y,w,h){const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();s.holes.push(p)}
function extrusion(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,curveSegments:48,bevelEnabled:false});g.translate(0,0,-d/2);return g}
function annulus(ro,ri,d,n=64){const v=[],ix=[];for(let k=0;k<4;k++){const r=k%2===0?ro:ri,z=k<2?-d/2:d/2;for(let i=0;i<n;i++){const a=2*Math.PI*i/n;v.push(r*Math.cos(a),r*Math.sin(a),z)}}for(let i=0;i<n;i++){const j=(i+1)%n,a=i,b=j,c=n+i,e=n+j,f=2*n+i,g=2*n+j,h=3*n+i,k=3*n+j;ix.push(a,b,g,a,g,f,e,c,h,e,h,k,b,a,c,b,c,e,f,g,k,f,k,h)}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(v,3));q.setIndex(ix);q.computeVertexNormals();return q}
function rounded(w,h,d,r=.002){const s=new T.Shape(),x=-w/2,y=-h/2,t=Math.min(r,w/4,h/4);s.moveTo(x+t,y);s.lineTo(x+w-t,y);s.quadraticCurveTo(x+w,y,x+w,y+t);s.lineTo(x+w,y+h-t);s.quadraticCurveTo(x+w,y+h,x+w-t,y+h);s.lineTo(x+t,y+h);s.quadraticCurveTo(x,y+h,x,y+h-t);s.lineTo(x,y+t);s.quadraticCurveTo(x,y,x+t,y);return extrusion(s,d)}
function disc(r,d,n=64){const g=new T.CylinderGeometry(r,r,d,n);g.rotateX(Math.PI/2);return g}
const Y=new T.Vector3(0,1,0),Z=new T.Vector3(0,0,1);
export const doorDesign=Object.freeze({
 load:{center:[-.84,1.255,.423],w:.656,h:.320,aperture:[.584,.260],pivot:[-1.188,1.255,.448],max:maxDoor},
 main:{center:[.017,1.450,.423],w:.744,h:.540,aperture:[.670,.454],pivot:[-.375,1.450,.448],max:maxDoor}
});
export function createPhysical(){
 const root=new T.Group();root.name='Discovery 635 · Utah installation documentary reconstruction';const owners=new Map(),labels=[],parts={};
 const mat={ivory:color('Utah white enamel','#d6d5c9',.12,.46),cream:color('Door enamel','#d9d8cf',.12,.42),edge:color('Shaded pale frame','#a8a9a3',.18,.5),charcoal:color('Operator charcoal','#292c2c',.15,.55),black:color('Dark inactive relief','#181b1a',.06,.74),red:color('Observed red rack frame','#81372d',.17,.46),steel:color('Brushed stainless','#a6aba8',.72,.30),bright:color('Machined edge','#d5d8d2',.70,.25),seal:color('Dark illustrative seal','#303331',.05,.76),blue:color('Unlit blue display lens','#243b46',.12,.45),green:color('Unlit green indicator','#2f4a3d',.1,.38),amber:color('Observed muted yellow collar','#b99d4d',.12,.43),burgundy:color('Observed unpowered red cap','#8e382d',.13,.47),glass:color('Dark inactive viewport glass','#3b4b4d',.11,.18,{transparent:true,opacity:.52,depthWrite:false,side:T.DoubleSide}),darkglass:color('Inactive monitor glass','#263035',.15,.32),copper:color('Inferred dull copper connection blank','#aa8060',.67,.34),pal:color('Machined inert pallet','#a3aaa9',.56,.40)};
 function M(name,g,p,m,o,parent=root,rot=null,action=null){const q=new T.Mesh(g,m);q.name=name;q.position.fromArray(p);if(rot)q.rotation.set(...rot);q.userData.owner=o;if(action)q.userData.action=action;parent.add(q);owners.set(q,o);return q}
 const B=(n,p,d,m,o,parent=root,r=.002,a=null)=>M(n,rounded(...d,r),p,m,o,parent,null,a);
 const C=(n,p,r,d,m,o,parent=root,N=64,a=null)=>M(n,disc(r,d,N),p,m,o,parent,null,a);
 const A=(n,p,ro,ri,d,m,o,parent=root,N=72,a=null)=>M(n,annulus(ro,ri,d,N),p,m,o,parent,null,a);
 const X=(n,a,b,r,m,o,parent=root,N=32)=>{const v=new T.Vector3(...b).sub(new T.Vector3(...a)),q=M(n,new T.CylinderGeometry(r,r,v.length(),N),a.map((x,i)=>(x+b[i])/2),m,o,parent);q.quaternion.setFromUnitVectors(Y,v.normalize());return q};
 const V=(n,p,r,d,m,o,parent=root,N=64)=>M(n,new T.CylinderGeometry(r,r,d,N),p,m,o,parent);
 const ringY=(n,p,ro,ri,d,m,o,parent=root,N=64)=>M(n,annulus(ro,ri,d,N),p,m,o,parent,[Math.PI/2,0,0]);
 function screw(n,x,y,z,parent=root,side=1,o='enclosure',r=.0048){
  C(n+' head',[x,y,z+side*.0017],r,.0034,mat.steel,o,parent,24);
  B(n+' slot relief',[x,y,z+side*.00355],[r*1.35,.00085,.0003],mat.black,o,parent,.00015);
 }
 function boltY(n,x,y,z,o,parent=root,r=.006){V(n,[x,y+.002,z],r,.004,mat.steel,o,parent,6)}
 function plaque(n,p,w,h,lines,ink='#e5dfc8',parent=root,side=1){
  const q=M(n,new T.PlaneGeometry(w,h),p,new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}), 'legend',parent,side<0?[0,Math.PI,0]:null);
  q.userData.label={lines,ink,bg:null,transparent:true,w:Math.max(160,Math.round(w*2000)),h:Math.max(60,Math.round(h*2000))};q.userData.decal=true;labels.push({mesh:q,lines,ink,width:q.userData.label.w,height:q.userData.label.h});return q
 }
 // Continuous installed-reference plinth, outer stiles, recessed infills, roof/cross rails.
 B('Continuous floor-supported plinth',[0,.04,.002],[2.4384,.08,.7874],mat.edge,'chassis',root,.005);
 for(const sx of [-1,1])B('Full height outer stile '+sx,[sx*1.184,1.116,.002],[.070,2.072,.7874],mat.ivory,'chassis',root,.005);
 B('Top closure rail',[0,2.194,.002],[2.4384,.0824,.7874],mat.ivory,'chassis',root,.005);
 B('Observed closed operator upper fascia',[.8385,2.0574,.383],[.621,.1908,.032],mat.ivory,'enclosure',root,.002);
 for(const x of [-.47,.474])B('Full height interior division '+x,[x,1.116,.358],[.108,2.072,.074],mat.ivory,'chassis',root,.003);
 B('Left return behind process-panel seam',[-.409,1.116,.350],[.038,2.072,.034],mat.edge,'chassis');
 for(const x of [-.836,.017,.855]){
  B('Lower chassis structural crossbar '+x,[x,.113,.002],[x===.855?.602:x===.017?.836:.632,.066,.756],mat.edge,'chassis');
  B('Rear vertical structural support '+x,[x,1.118,-.362],[.045,2.076,.044],mat.edge,'chassis');
 }
 // Rear shell spans continuity to sides, base, and top. Facade closures have true recess seams.
 B('Rear continuous enclosure panel',[0,1.116,-.3857],[2.3684,2.072,.02],mat.ivory,'rear',root,.004);
 const frontZ=.383;
 for(const [n,x,y,w,h] of [
  ['Upper left bulkhead panel',-.836,1.798,.632,.790],
  ['Lower left broad panel',-.836,.589,.632,1.018],
  ['Lower process cabinet broad panel',.017,.586,.836,1.012],
  ['Upper process enclosure panel',.017,1.983,.836,.340]
 ])B(n,[x,y,frontZ],[w,h,.032],mat.ivory,'enclosure',root,.004);
 // Actual photo shallow main upper overhang, mechanically connected to facade.
 const canopy=rect(.836,.166);M('Upper main hood inset fascia',extrusion(canopy,.056),[.017,1.862,.421],mat.cream,'enclosure');
 B('Hood lower return seated to upper cabinet',[.017,1.785,.410],[.836,.012,.078],mat.edge,'enclosure');
 for(const sx of [-1,1])for(const y of [.31,.91])screw('Main lower removable cover fastener '+sx+' '+y,.017+sx*.35,y,.399,root,1,'enclosure',.006);
 plaque('Observed red manufacturer word',[.017-.112,.76,.3992],.212,.070,['DENTON'],'#87362b');
 plaque('Observed dark manufacturer word',[.017+.106,.76,.3992],.224,.070,['VACUUM'],'#383b39');
 plaque('Observed model identity',[.017,.677,.3992],.33,.048,['DISCOVERY'],'#3b3d3a');
 // Internal chamber crossbeams bear on the outer/inner stiles, and cavity floor on lower body top.
 const lock=group('Left documentary chamber shell',root);
 B('Load lock floor plate',[-.84,1.106,.14],[.632,.022,.53],mat.steel,'lockChamber',lock);
 B('Load lock canopy inner plate',[-.84,1.408,.14],[.632,.022,.53],mat.steel,'lockChamber',lock);
 B('Load lock rear wall',[-.84,1.257,-.113],[.632,.280,.024],mat.steel,'lockChamber',lock);
 for(const x of [-1.145,-.535]){B('Load lock side wall '+x,[x,1.257,.14],[.022,.280,.482],mat.steel,'lockChamber',lock);B('Load lock front jamb bonded return '+x,[x,1.257,.382],[.022,.280,.002],mat.steel,'lockChamber',lock)}
 // The main chamber volume is an inferred clean, inert display cavity, not a pressure vessel.
 const ch=group('Main documentary stainless chamber',root);
 B('Main chamber lower support floor',[.017,1.102,.08],[.736,.026,.648],mat.steel,'chamber',ch);
 B('Main chamber upper plate',[.017,1.745,.08],[.736,.026,.648],mat.steel,'chamber',ch);
 B('Main chamber rear wall',[.017,1.4235,-.231],[.736,.617,.026],mat.steel,'chamber',ch);
 for(const x of [-.338,.372]){B('Main chamber side wall '+x,[x,1.4235,.08],[.026,.617,.596],mat.steel,'chamber',ch);B('Main front jamb bonded return '+x,[x,1.4235,.3805],[.026,.617,.005],mat.steel,'chamber',ch)}
 B('Main stage cavity front sill support',[.017,1.141,.3935],[.736,.052,.021],mat.steel,'chamber',ch);
 // Source-observed rectangular access panels, true apertures and actual seated dry hinge geometry.
 for(const kind of ['load','main']){
  const D=doorDesign[kind],o=kind, [cx,cy,cz]=D.center,[px,py,pz]=D.pivot,[aw,ah]=D.aperture;
  const outerW=D.w+.027,outerH=D.h+.026,face=rect(outerW,outerH);rectHole(face,0,0,aw,ah);
  M(kind+' true fixed access frame opening',extrusion(face,.022),[cx,cy,.394],mat.bright,'seal');
  // Seal strips bear on the metal frame and meet the closed door rear at z=.4105.
  const gW=aw+.022,gH=ah+.022;
  for(const s of [-1,1]){
   B(kind+' vertical rectangular seal '+s,[cx+s*gW/2,cy,.40775],[.008,gH+.008,.0055],mat.seal,'seal',root,.0007);
   B(kind+' horizontal rectangular seal '+s,[cx,cy+s*gH/2,.40775],[gW-.008,.008,.0055],mat.seal,'seal',root,.0007);
  }
  for(const s of [-1,1])for(const t of [-1,1])screw(kind+' fixed jamb flange fastener '+s+' '+t,cx+s*(aw/2+.023),cy+t*(ah/2+.008),.405,root,1,'seal',.004);
  const dr=group(kind+' dry hinged access plate assembly',root,D.pivot);parts[kind]=dr;
  const L=(x,y,z)=>[x-px,y-py,z-pz],dx=cx-px,dy=cy-py,dz=cz-pz;
  const plate=rect(D.w,D.h);hole(plate,0,0,.0508);
  M(kind+' enamel door plate with actual circular viewport aperture',extrusion(plate,.025),[dx,dy,dz],mat.cream,o,dr,null,kind);
  A(kind+' outer machined viewport flange',L(cx,cy,.442),.069,.0508,.013,mat.bright,'window',dr,96);
  A(kind+' inner seated viewport seal',L(cx,cy,.423),.0528,.0465,.006,mat.seal,'window',dr,96);
  C(kind+' actual retained inert viewport glass',L(cx,cy,.429),.0508,.006,mat.glass,'window',dr,96);
  A(kind+' rear retainer ring inside door',L(cx,cy,.410),.062,.0508,.004,mat.steel,'window',dr,96);
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,x=cx+.060*Math.cos(a),y=cy+.060*Math.sin(a),pt=L(x,y,.4485);
   C(kind+' viewport stainless hex fastener '+i,[pt[0],pt[1],pt[2]+.002],.006,.004,mat.steel,'window',dr,6);
   C(kind+' rear viewport retaining screw '+i,L(x,y,.4065),.004,.003,mat.steel,'window',dr,18);
  }
  // Two widely separated fixed knuckles and a concentric moving center collar.
  const spread=D.h*.32,axis=[px,py,pz];
  X(kind+' continuous hinge pin',[px,py-spread-.045,pz],[px,py+spread+.045,pz],.009,mat.bright,'hinge',root,48);
  for(const sy of [-1,1]){
   const y=py+sy*spread;
   ringY(kind+' fixed hinge open bore '+sy,[px,y,pz],.018,.0091,.058,mat.steel,'hinge',root,64);
   ringY(kind+' fixed pin seated axial spacer '+sy,[px,py+sy*(spread+.037),pz],.014,.0091,.016,mat.bright,'hinge',root,64);
   V(kind+' fixed pin retained end head '+sy,[px,py+sy*(spread+.048),pz],.015,.006,mat.bright,'hinge',root,48);
   B(kind+' fixed hinge jamb mounting leaf '+sy,[px-.021,y,.423],[.044,.056,.025],mat.steel,'hinge');
   B(kind+' fixed hinge mounting return '+sy,[px-.022,y,.400],[.044,.060,.022],mat.steel,'hinge');
  }
  ringY(kind+' moving hinge open bore',[0,0,0],.018,.0091,D.h*.23,mat.steel,'hinge',dr,64);
  B(kind+' moving hinge leaf seated into door',L(px+.022,py,.434),[.032,D.h*.23,.014],mat.steel,'hinge',dr);
  // Inferred exterior grip, passive except dry door inspection selection.
  const gx=cx+D.w/2-.047,gy=cy+.038;
  for(const sy of [-1,1])B(kind+' grip base '+sy,L(gx,gy+sy*.036,.4545),[.024,.020,.038],mat.steel,'latch',dr,.003);
  B(kind+' passive exterior grip',L(gx,gy,.479),[.020,.095,.022],mat.steel,o,dr,.005,kind);
  if(kind==='main'){
   X('Main top observed viewport stem',L(cx,cy+.086,.4355),L(cx,cy+.135,.4355),.005,mat.charcoal,'latch',dr,24);
   C('Main top observed dark stem mounting disc',L(cx,cy+.087,.439),.014,.007,mat.charcoal,'latch',dr,32);
   C('Main top stem terminal',L(cx,cy+.135,.436),.009,.012,mat.charcoal,'latch',dr,32);
  }
 }
 // Rear-mounted inert fork rails supported by a real pedestal from the load chamber floor.
 for(const sx of [-1,1]){
  const x=-.84+sx*.092;
  B('Load pallet static floor pedestal '+sx,[x,1.146,.005],[.048,.058,.080],mat.steel,'fork',lock);
  B('Load pallet static upright '+sx,[x,1.185,.005],[.035,.020,.070],mat.steel,'fork',lock);
  B('Load pallet static fork rail '+sx,[x,1.199,.105],[.031,.008,.270],mat.steel,'fork',lock);
 }
 B('Load fork rear support tie',[-.84,1.199,.005],[.216,.008,.036],mat.steel,'fork',lock);
 V('Load pallet machined backing disc',[-.84,1.2085,.128],.111,.011,mat.pal,'pallet',lock,96);
 ringY('Load pallet true 200 mm circular lip',[-.84,1.2165,.128],.111,.100,.005,mat.bright,'pallet',lock,96);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2;boltY('Load pallet rim fastener '+i,-.84+.1055*Math.cos(a),1.219,.128+.1055*Math.sin(a),'pallet',lock,.003)}
 // Static documented 203.2 mm stage, physically supported by a base, shaft and flange.
 V('Stage support seated on chamber floor',[.017,1.133,.128],.073,.036,mat.steel,'stage',ch,64);
 V('Stage centered passive support shaft',[.017,1.176,.128],.031,.050,mat.steel,'stage',ch,64);
 V('Stage under-table flange',[.017,1.205,.128],.060,.008,mat.bright,'stage',ch,64);
 V('Nominal 203.2 mm inert stage table',[.017,1.220,.128],.1016,.022,mat.steel,'stage',ch,96);
 for(let i=0;i<6;i++){const a=i*Math.PI/3;boltY('Stage support base fastener '+i,.017+.062*Math.cos(a),1.151,.128+.062*Math.sin(a),'stage',ch,.005)}
 // Four source cylinders at the documented inclination, with inferred seated support columns.
 // Their precise spacings and dimensions are deliberately uncalibrated; no source energization or deposition.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const nm='Confocal source '+sx+' '+sz,top=new T.Vector3(.017+sx*.227,1.732,.10+sz*.174),dir=new T.Vector3(-sx*Math.sin(rad(25))/Math.sqrt(2),-Math.cos(rad(25)),-sz*Math.sin(rad(25))/Math.sqrt(2));
  const at=d=>top.clone().addScaledVector(dir,d).toArray(),axis=(n,d1,d2,r,m)=>X(nm+' '+n,at(d1),at(d2),r,m,'heads',ch,64);
  V(nm+' fixed roof support column',[top.x,1.738,top.z],.057,.012,mat.steel,'heads',ch,64);
  axis('inferred upper support neck',0,.035,.030,mat.steel);
  axis('upper retaining flange',.035,.052,.060,mat.bright);
  axis('cylindrical source shell',.052,.159,.052,mat.steel);
  axis('lower machined face collar',.159,.170,.058,mat.bright);
  axis('inert dark face backing',.170,.175,.049,mat.charcoal);
  axis('inert target-shaped end face',.175,.183,.045,mat.bright);
  const face=at(.159),normal=dir.clone();
  const q=ringY(nm+' visible shell trim ring',face,.055,.051,.004,mat.bright,'heads',ch,64);q.quaternion.setFromUnitVectors(Z,normal);
  // Axial decorative relief fasteners seat into the upper flange. These do not reproduce actual source hardware.
  const U=new T.Vector3(1,0,0).cross(normal).normalize(),W=normal.clone().cross(U).normalize();
  for(let i=0;i<6;i++){const a=i*Math.PI/3,p=top.clone().addScaledVector(dir,.033).addScaledVector(U,.047*Math.cos(a)).addScaledVector(W,.047*Math.sin(a)),p2=p.clone().addScaledVector(dir,.006);
   X(nm+' flange relief fastener '+i,p.toArray(),p2.toArray(),.005,mat.bright,'heads',ch,6)}
 }
 // Photo-informed red-edged operator rack. Actual electronics and machine software never modeled.
 B('Rack enclosure backing',[.855,1.024,.379],[.590,1.836,.032],mat.charcoal,'rack');
 for(const sx of [-1,1])B('Observed red vertical operator frame '+sx,[.855+sx*.302,1.024,.410],[.040,1.876,.030],mat.red,'rack',root,.003);
 for(const sy of [-1,1])B('Observed red horizontal operator frame '+sy,[.855,1.024+sy*.918,.410],[.564,.040,.030],mat.red,'rack',root,.003);
 B('Monitor rear mounting body',[.855,1.713,.416],[.528,.378,.042],mat.charcoal,'monitor',root,.007);
 B('Monitor recessed dark bezel',[.855,1.713,.442],[.522,.370,.010],mat.black,'monitor',root,.004);
 B('Inactive dark display glass',[.855,1.715,.450],[.480,.324,.006],mat.darkglass,'monitor',root,.004);
 plaque('Inactive monitor documentary text',[.855,1.714,.4532],.408,.105,['DISCOVERY 635','DOCUMENTARY · DISPLAY OFF'],'#bdc5bd');
 for(const x of [.606,1.104])for(const y of [1.56,1.865])screw('Monitor mounting relief '+x+' '+y,x,y,.447,root,1,'monitor',.004);
 C('Observed yellow emergency style collar',[.658,1.448,.401],.034,.012,mat.amber,'controls');
 C('Observed inert red mushroom stem',[.658,1.448,.413],.019,.012,mat.burgundy,'controls');
 C('Observed inactive red mushroom cap',[.658,1.448,.426],.026,.014,mat.burgundy,'controls');
 C('Observed inactive green indicator bezel',[.770,1.448,.398],.013,.006,mat.bright,'controls');
 C('Observed inactive green indicator',[.770,1.448,.403],.010,.004,mat.green,'controls');
 C('Observed dark round relief bezel',[1.073,1.448,.398],.016,.006,mat.steel,'controls');
 C('Observed dark round relief',[1.073,1.448,.404],.013,.006,mat.charcoal,'controls');
 // Shelf with side brackets seated against rack backing, discrete keyboard keycaps and space bar.
 for(const x of [.625,1.085]){
  B('Keyboard shelf wall attachment '+x,[x,1.169,.409],[.040,.064,.028],mat.steel,'keys');
  B('Keyboard shelf structural side bracket '+x,[x,1.177,.481],[.038,.030,.116],mat.charcoal,'keys');
 }
 B('Keyboard tray continuous shelf',[.855,1.193,.471],[.502,.024,.188],mat.charcoal,'keys',root,.004);
 B('Keyboard tray front lip',[.855,1.204,.558],[.502,.024,.014],mat.black,'keys',root,.003);
 B('Keyboard solid base',[.855,1.214,.471],[.456,.018,.148],mat.black,'keys',root,.004);
 for(let j=0;j<5;j++)for(let i=0;i<16;i++){
  if(j===4&&i>=5&&i<=10)continue;
  B('Individual inert keyboard key '+j+' '+i,[.855+(i-7.5)*.027,1.227,.415+j*.026],[.023,.008,.022],mat.charcoal,'keys',root,.0018);
 }
 B('Inert keyboard spacebar',[.855,1.227,.519],[.158,.008,.022],mat.charcoal,'keys',root,.002);
 // Six independently seated documentary module panels with unlit lenses, relief rows and actual fasteners.
 for(const [i,y,h] of [[0,1.337,.118],[1,1.055,.153],[2,.849,.153],[3,.643,.153],[4,.433,.196],[5,.225,.139]]){
  B('Rack passive module front '+i,[.855,y,.406],[.538,h,.022],i===0?mat.edge:mat.charcoal,'controls',root,.002);
  for(const sx of [-1,1])for(const sy of [-1,1])screw('Rack module fastener '+i+' '+sx+' '+sy,.855+sx*.250,y+sy*(h/2-.014),.417,root,1,'controls',.0036);
  B('Rack unlit display recess '+i,[.790,y+.015,.420],[.218,.052,.006],mat.black,'controls',root,.002);
  B('Rack unlit display glass '+i,[.790,y+.015,.424],[.200,.039,.002],i===0?mat.green:mat.blue,'controls',root,.0015);
  for(let j=0;j<8;j++){
   B('Rack tactile inert button '+i+' '+j,[.704+j*.022,y-.027,.420],[.017,.014,.006],mat.edge,'controls',root,.001);
   C('Rack dark indicator lens '+i+' '+j,[.932+(j%4)*.028,y+.026-(j>=4?.026:0),.420],.007,.006,i===5?mat.burgundy:mat.blue,'controls',root,24);
  }
  C('Rack passive knob mount '+i,[1.079,y-.025,.420],.023,.006,mat.steel,'controls');
  C('Rack passive cap '+i,[1.079,y-.025,.432],.018,.018,mat.charcoal,'controls');
 }
 // Inert rear service reliefs derived from the prior installed model, not real system routing.
 for(const [x,y,w,h] of [[-.84,.62,.53,.29],[.017,.62,.54,.29],[.855,.91,.48,.95]]){
  const sh=rect(w,h);rectHole(sh,0,0,w-.050,h-.060);
  M('Rear service grille frame '+x,extrusion(sh,.022),[x,y,-.4067],mat.edge,'rear');
  // A recess back on the rear shell supports each bar; these are external blind grilles.
  B('Rear grille inactive recess '+x,[x,y,-.4032],[w-.048,h-.058,.015],mat.black,'rear');
  for(let i=0;i<Math.floor((h-.07)/.032);i++)B('Rear passive grille bar '+x+' '+i,[x,y-h/2+.041+i*.032,-.416],[w-.048,.018,.014],mat.steel,'rear',root,.001);
  for(const sx of [-1,1])for(const sy of [-1,1])screw('Rear grille seat fastener '+x+' '+sx+' '+sy,x+sx*(w/2-.014),y+sy*(h/2-.014),-.4177,root,-1,'rear',.004);
 }
 // Historical proxy rear attached blank housing, with structural bracket to enclosure and collar seated to housing.
 B('Inferred rear housing support shelf',[.252,.488,-.552],[.410,.050,.314],mat.steel,'rear');
 for(const sx of [-1,1])B('Rear housing bracket flange '+sx,[.252+sx*.155,.431,-.4337],[.060,.120,.076],mat.steel,'rear');
 B('Historical-proxy inert rear attached housing',[.252,.667,-.600],[.359,.308,.214],mat.charcoal,'rear',root,.012);
 V('Inert rear housing upper collar',[.252,.856,-.570],.132,.070,mat.steel,'rear',root,72);
 V('Inert closed upper collar face',[.252,.898,-.570],.145,.014,mat.bright,'rear',root,72);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;boltY('Inert rear collar fastener '+i,.252+.130*Math.cos(a),.905,-.570+.130*Math.sin(a),'rear',root,.006)}
 B('Rear blank service patch',[.855,.45,-.4057],[.350,.170,.020],mat.charcoal,'service');
 for(let i=0;i<3;i++){
  const x=.75+i*.105;
  A('Rear inactive circular service collar '+i,[x,.45,-.4207],.032,.020,.010,mat.bright,'service',root,48);
  C('Rear blanked inert service insert '+i,[x,.45,-.4197],.020,.008,mat.black,'service',root,48);
  for(const sx of [-1,1])screw('Rear service seat fastener '+i+' '+sx,x+sx*.032,.45,-.4157,root,-1,'service',.004);
 }
 plaque('Rear documentary identity',[.855,1.43,-.3961],.348,.104,['DENTON DISCOVERY','REAR GEOMETRY INFERRED'],'#454941',root,-1);
 plaque('Rear passive housing caption',[.252,.671,-.7072],.27,.078,['INERT HOUSING','NO SERVICE PATH'],'#dfdaca',root,-1);
 function apply(q){if(!q||Object.keys(q).length!==2||!Object.hasOwn(q,'load')||!Object.hasOwn(q,'main')||!['load','main'].every(k=>Number.isFinite(q[k])&&q[k]>=0&&q[k]<=maxDoor)||q.main>0&&q.load>0)throw Error('Invalid independent dry access-door inspection pose');for(const k of ['load','main'])parts[k].rotation.y=q[k]===0?0:-q[k];root.updateMatrixWorld(true)}
 function paint(){for(const l of labels){const c=document.createElement('canvas');c.width=l.width;c.height=l.height;const g=c.getContext('2d');g.clearRect(0,0,c.width,c.height);g.fillStyle=l.ink;g.textAlign='center';g.textBaseline='middle';const sz=Math.floor(c.height/(l.lines.length+1)*.88);g.font=`700 ${sz}px "Twentieth Century"`;l.lines.forEach((line,i)=>g.fillText(line,c.width/2,c.height*(i+1)/(l.lines.length+1),c.width*.94));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;l.mesh.material.map=t;l.mesh.material.needsUpdate=true}}
 apply(zero);return {root,owners,labels,parts,apply,paint};
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>{if(!h.object.isMesh||h.object.userData.decal)return false;for(let q=h.object;q;q=q.parent){if(!q.visible)return false;if(q===root)return true}return false})||null}
