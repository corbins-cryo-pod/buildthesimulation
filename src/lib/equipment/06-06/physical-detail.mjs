import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-06/ns-lab.glb',bytes:392776,sha:'24ace32da7e8a76df0805ff46c89eb815e9b6fd5bd5944901dc5184fb14ae2c0'},history:{url:'/simulations/crystal-palace/working-models/06-06.glb.gz',bytes:34155,sha:'9bb33024db37a87c9adb708ae893d0294eb9d34143c1ca514e7a81bac1a35eca',rawBytes:133372,rawSha:'13815e84c5929c27d5eddfc7fc8d961aaf2d49d2f434837375fffbbd7ffccf90'}});
export const DIMENSIONS=Object.freeze({width:1.295,depth:1.045,height:2.053,doorAngle:78*Math.PI/180});
export const DOOR_ANGLE=DIMENSIONS.doorAngle;
export const REST=Object.freeze({door:0}),ACTIONS=Object.freeze(['door']),DIRECT_CAMERA_OFFSET=Object.freeze([.49,0,0]),HISTORY_CAMERA_OFFSET=Object.freeze([0,0,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[3.3,2.55,4.2],target:[0,1.025,0],height:3.85},front:{eye:[0,1.035,5],target:[0,1.025,0],height:3.85},side:{eye:[5,1.45,0],target:[0,1.025,0],height:3.65},rear:{eye:[3.2,2.50,-4.2],target:[0,1.025,0],height:3.85},
 instrument:{eye:[2.4,1.85,3.2],target:[0,1.025,0],height:2.65},door:{eye:[0,1.46,2.75],target:[0,1.46,.47],height:1.35},chamber:{eye:[0,1.479,.42],target:[0,1.479,-.2],height:.68},collector:{eye:[0,1.66,.37],target:[0,1.66,-.12],height:.40},module:{eye:[0,1.28,.37],target:[0,1.26,-.06],height:.42},specimen:{eye:[0,1.44,-.16],target:[0,1.205,-.115],height:.34},controls:{eye:[.55,1.04,1.95],target:[0,.93,.47],height:.68},hinge:{eye:[-.90,1.48,1.42],target:[-.50,1.45,.49],height:.75},frame:{eye:[1.8,.80,2.2],target:[0,.26,0],height:1.35},ports:{eye:[2.3,1.28,1.5],target:[.57,1.01,.34],height:.65}
});
export const PARTS=Object.freeze({base:'Grounded open metal profile support and true seated rails.',shell:'Closed white source cabinet, true retained window apertures and passive cover panels.',ports:'Observed source-family external marker, passive insulated tube and cable silhouette; no electrical topology.',controls:'Fixed inactive marker colors, recessed display and lower readout, no process control.',hinge:'Fixed left mounting leaves and coaxial pinned dry hinge supports.',door:'Same supported transparent left-hinged front observation door, illustrative dry opening only.',chamber:'Photo-informed fixed opaque interior walls, deck and supported return geometry.',collector:'Visible source-family upper inactive roller and stationary cassette supports; no working electrode or process calibration.',module:'Photo-informed passive lower white enclosure and seated mechanical support, no internal fluid or electrical topology.',specimen:'Inferred supported inert strip for documentary visual inspection only.',plaque:'Authored documentary text, not an OEM logo or a control.'});
const MM=x=>x*.001;
const M={ivory:[0xd9dce0,.46,.08],ivoryEdge:[0xc3cbcf,.56,.12],graphite:[0x30373d,.55,.18],black:[0x20272b,.62,.12],rubber:[0x202326,.85,.02],blue:[0x33658e,.49,.12],teal:[0x44777e,.55,.14],silver:[0xbfc5c7,.33,.74],satin:[0x939a9c,.45,.62],steel:[0xb3bdc1,.35,.73],darkSteel:[0x637076,.46,.55],glass:[0x233b43,.32,.12],coupon:[0xb8a887,.60,.08],cream:[0xd7d5c6,.56,.04],red:[0xa93331,.44,.10],amber:[0xcbab4f,.48,.09]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Elmarco Nanospider NS LAB dry documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 mats.clear=new T.MeshStandardMaterial({name:'Clear documentary observation pane',color:0xc4dbe0,roughness:.18,metalness:0,transparent:true,opacity:.12,depthWrite:false,side:T.DoubleSide});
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
 // Open ground frame, physically joined true slotted profiles; no decorative floating tracks.
 const base=group('Grounded NS LAB open extruded stand');parts.base=base;
 const railShape=(w=70,notch=5,depth=11)=>{const a=w/2,n=notch,d=depth;return profile([[-a,-a],[-n,-a],[-n,-a+d],[n,-a+d],[n,-a],[a,-a],[a,-n],[a-d,-n],[a-d,n],[a,n],[a,a],[n,a],[n,a-d],[-n,a-d],[-n,a],[-a,a],[-a,n],[-a+d,n],[-a+d,-n],[-a,-n]])};
 const rail=(n,q,len,axis,w=70)=>extrude(n,'silver',railShape(w),len,q,'base',base,axis);
 for(const x of [-575,575])for(const z of [-470,470]){
  cyl('Grounded round elastomer leveler pad '+x+' '+z,'rubber',[x,9,z],34,18,'base',base);
  cyl('Visible stationary metal leveling spindle '+x+' '+z,'steel',[x,30,z],13,24,'base',base);
  box('Grounded metal foot seating plate '+x+' '+z,'darkSteel',[x,44,z],[52,4,52],'base',base);
  rail('Genuine open slotted upright '+x+' '+z,[x,260.5,z],429,'y');
  for(const y of [105,447])for(const dx of [-22,22]){
   screw('Visible retained upright seat screw '+x+' '+z+' '+y+' '+dx,[x+dx,y,z+35.4],'base',base,'z',4);
  }
 }
 for(const z of [-497.5,497.5])rail('Nominal width supported upper crossrail '+z,[0,500,z],1295,'x',50);
 for(const x of [-575,575])rail('True butt supported upper side runner '+x,[x,500,0],945,'z',50);
 for(const z of [-470,470])rail('Lower transverse between-upright rail '+z,[0,115,z],1080,'x',54);
 for(const x of [-575,575])rail('Lower side between-upright rail '+x,[x,115,0],870,'z',54);
 for(const x of [-575,575])for(const z of [-470,470]){
  box('Inferred seated inner stand corner gusset '+x+' '+z,'darkSteel',[x- Math.sign(x)*45,148,z],[20,48,48],'base',base);
 }
 // Cabinet shell: nominal envelope from OEM; panel divisions inferred from photos.
 const shell=group('Fixed white sheet cabinet and real window openings');parts.shell=shell;
 const mid=(525+2000)/2;
 box('Fixed cabinet bottom supported floor skin','ivory',[0,535,-3],[1140,20,966],'shell',shell);
 box('Fixed opaque rear sheet','ivory',[0,1272.5,-482],[1140,1455,16],'shell',shell);
 box('Fixed left opaque full side sheet','ivory',[-562,1272.5,-10],[16,1455,928],'shell',shell);
 const right=plane(928,1455,0);slot(right,11,1480-1272.5,448,365);
 extrude('Fixed right sheet with actual rectangular observation aperture','ivory',right,16,[562,1272.5,-10],'shell',shell,'x');
 // Right side window stepped seating, exact source geometry not inferred internal wiring.
 const sideGlass=group('Fixed right passive inspection window',shell,[562,1480,-21]);sideGlass.rotation.y=Math.PI/2;
 const sideTrim=plane(470,388,3);slot(sideTrim,0,0,428,345);
 extrude('Fixed right outer seated pale inspection window rim','ivoryEdge',sideTrim,6,[0,0,8],'shell',sideGlass);
 const sideGasket=plane(428,345,0);slot(sideGasket,0,0,410,327);
 extrude('Fixed right graphite glass edge seal','black',sideGasket,4,[0,0,7],'shell',sideGlass);
 box('Fixed right actual clear glass observation pane','clear',[0,0,7],[410,327,4],'shell',sideGlass);
 const sr=plane(428,345,0);slot(sr,0,0,402,319);
 extrude('Fixed right rear retaining gasket land','rubber',sr,3,[0,0,3.5],'shell',sideGlass);
 for(const z of [-345,-155,155,345])for(const y of [625,1037,1860])screw('Right fixed visible cover screw '+z+' '+y,[570.4,y,z],'shell',shell,'x',3.1);
 box('Fixed right lower inset opaque service panel','ivoryEdge',[570.8,814,-3],[1.6,462,735],'shell',shell);
 for(const y of [610,1018])for(const z of [-332,326])screw('Fixed lower cover panel screw '+y+' '+z,[572.2,y,z],'shell',shell,'x',3.4);
 // Fixed front skin includes three real voids; window and control bezels have independent seats.
 function roundedHole(s,w,h,r,x=0,y=0){const p=new T.Path();const a=w/2,b=h/2,k=r;const P=(u,v)=>[MM(x+u),MM(y+v)];p.moveTo(...P(-a+k,-b));p.quadraticCurveTo(...P(-a,-b),...P(-a,-b+k));p.lineTo(...P(-a,b-k));p.quadraticCurveTo(...P(-a,b),...P(-a+k,b));p.lineTo(...P(a-k,b));p.quadraticCurveTo(...P(a,b),...P(a,b-k));p.lineTo(...P(a,-b+k));p.quadraticCurveTo(...P(a,-b),...P(a-k,-b));p.lineTo(...P(-a+k,-b));p.closePath();s.holes.push(p)}
 const front=plane(1140,1455,0);roundedHole(front,852,690,53,0,1455-1272.5);slot(front,0,1010-1272.5,790,116);slot(front,0,812-1272.5,790,86);
 extrude('Fixed front sheet with actual chamber and both control apertures','ivory',front,16,[0,1272.5,462],'shell',shell);
 const fixedLip=plane(880,718,65);roundedHole(fixedLip,852,690,53);
 extrude('Fixed front opening returned edge and dry hinge contact land','ivoryEdge',fixedLip,6,[0,1455,457],'shell',shell);
 box('Fixed supported top cover','ivory',[0,2010,-3],[1140,20,966],'shell',shell);
 box('Fixed opaque recessed roof cover plate','ivoryEdge',[0,2023,-20],[480,6,385],'shell',shell);
 cyl('Observed passive low dark roof collar silhouette','black',[-70,2039,-25],54,28,'shell',shell);
 // Surface lettering authored, not manufacturer logo art.
 label('Front documentary maker identity',['ELMARCO'],'#8c4726',null,[-60,1909,470.25],340,55,shell);
 label('Right documentary model family identity',['NANOSPIDER','NS LAB'],'#354249',null,[570.2,1878,-115],286,88,shell,[0,Math.PI/2,0]);
 // Inert side safety/utility relief; no source voltage, calibration, or electrical routing.
 const ports=group('Observed side passive relief assembly',root,[0,0,-22]);parts.ports=ports;
 rounded('Right seated passive mounting block','graphite',[579,1005,330],[70,64,18],5,'ports',ports,'x');
 cyl('Right passive red marker dark collar','black',[601,1005,330],23,26,'ports',ports,'x');
 cyl('Right passive red mushroom marker','red',[627.5,1005,330],20,40,'ports',ports,'x');
 box('Fixed exterior white accessory mounting seat','ivoryEdge',[505,945,497],[40,66,10],'ports',ports);
 box('Fixed exterior vertical accessory cylinder lower seat','darkSteel',[505,751,503],[44,25,16],'ports',ports);
 cyl('Observed long passive insulated external tube body','cream',[505,940,503],12,354,'ports',ports);
 cyl('Observed exterior upper cylinder end cap','ivoryEdge',[505,1125,503],14,16,'ports',ports);
 cyl('Observed exterior lower cylinder end cap','ivoryEdge',[505,755,503],14,16,'ports',ports);
 tube('Observed unpowered exterior hanging cable silhouette','rubber',[[505,1133,503],[524,1143,504],[538,1092,504],[540,877,504],[550,654,502],[600,588,498],[618,543,488],[618,505,488],[618,399,488],[618,230,488],[618,200,488],[621,181,488],[628,172,488],[636,181,488],[639,200,488],[639,230,488],[639,405,488],[639,505,488],[639,543,488],[636,565,474],[615,571,474],[600,555,481],[594,555,498]],3.8,'ports',ports);
 box('Fixed passive cable return supported side bracket','darkSteel',[580,555,490],[20,30,20],'ports',ports);
 box('Fixed passive cable terminal blank seat','darkSteel',[594,555,493],[30,28,10],'ports',ports);
 // Front controls: inert, real recessed trim and blank display faces.
 const controls=group('Fixed unpowered documentary front control family',root,[0,0,-22]);parts.controls=controls;
 box('Upper recessed opaque control tray backing','darkSteel',[0,1010,467],[790,116,18],'controls',controls);
 const upper=plane(790,116,0);slot(upper,267,0,200,92);
 extrude('Upper seated satin control plate actual screen aperture','satin',upper,6,[0,1010,489],'controls',controls);
 const screen=plane(194,86,4);roundedHole(screen,176,68,3);
 extrude('Upper screen seated charcoal bezel true aperture','black',screen,4,[267,1010,493],'controls',controls);
 rounded('Upper display blank dark inactive insert','glass',[267,1010,494],[176,68,2],3,'controls',controls);
 box('Upper screen passive recessed opaque plastic back','graphite',[267,1010,484],[199,90,10],'controls',controls);
 const screenRearSeat=plane(214,106,0);slot(screenRearSeat,0,0,199,90);
 extrude('Upper screen actual rear retaining flange butt to satin plate','darkSteel',screenRearSeat,3,[267,1010,484.5],'controls',controls);
 const screenBridge=plane(194,86,4);roundedHole(screenBridge,176,68,3);
 extrude('Upper screen actual inset bezel rear support shoulder','black',screenBridge,2,[267,1010,490],'controls',controls);
 label('Upper display inert documentary legend',['DISPLAY OFF'],'#adc0c1',null,[267,1010,495.2],145,25,controls);
 const buttons=[[-322,'red'],[-240,'blue'],[-166,'teal'],[-92,'red'],[-20,'black'],[53,'black']];
 for(const [i,[x,m]] of buttons.entries()){
  const big=i===0,r=big?32:18;
  cyl('Fixed control seated inactive surround '+i,big?'amber':'steel',[x,1010,494],r+5,4,'controls',controls,'z');
  cyl('Fixed inactive control mechanical body '+i,'graphite',[x,1010,498],r,4,'controls',controls,'z');
  cyl('Fixed inert photographed control face '+i,m,[x,1010,501],big?23:13,2,'controls',controls,'z');
 }
 for(const x of [-376,376])for(const y of [963,1057])screw('Upper control panel retained corner screw '+x+' '+y,[x,y,492.5],'controls',controls,'z',3.1);
 box('Lower recessed opaque readout tray backing','darkSteel',[0,812,470],[790,86,12],'controls',controls);
 const low=plane(790,86,0);slot(low,-25,0,400,48);
 extrude('Lower seated satin passive instrument fascia','satin',low,6,[0,812,489],'controls',controls);
 box('Lower readout true opaque support behind inset face','graphite',[-25,812,483],[390,42,14],'controls',controls);
 rounded('Lower blank inactive black readout face','black',[-25,812,491.8],[400,48,3.6],5,'controls',controls);
 label('Lower readout documentary nonoperation label',['INACTIVE'],'#b8b8af',null,[-25,812,494],180,22,controls);
 for(const x of [-332,-275,225,300]){cyl('Lower passive fixed metallic ring '+x,'silver',[x,812,493],15,2,'controls',controls,'z');cyl('Lower passive blind round insert '+x,'graphite',[x,812,495],10,2,'controls',controls,'z')}
 label('Fixed lower left documentary warning plaque',['DRY','INSPECTION'],'#302e28','#d9bc71',[-468,812,470.2],90,92,shell);
 label('Fixed lower right documentary warning plaque',['NOT','OPERATING'],'#e3e6dc','#365b74',[450,812,470.2],80,82,shell);
 label('Fixed door side documentary caution',['PASSIVE','ONLY'],'#e0e7e1','#365b74',[530,1447,470.2],65,52,shell);
 // Actual left hinge pivots with separate stationary leaves and alternating coaxial sleeves.
 const hinge=group('Fixed left hinge supports',root,[0,0,-22]);parts.hinge=hinge;
 const HINGE_X=-500,HINGE_Z=512;
 for(const y of [1200,1710]){
  box('Fixed door hinge leaf mounted to front sheet '+y,'graphite',[-522,y,497],[44,76,10],'hinge',hinge);
  for(const d of [-24,24]){screw('Fixed hinge leaf seat screw '+y+' '+d,[-541,y+d,502.5],'hinge',hinge,'z',3.6);screw('Fixed hinge leaf right screw '+y+' '+d,[-508,y+d,502.5],'hinge',hinge,'z',3.6)}
  cyl('Fixed left immutable hinge pin '+y,'steel',[HINGE_X,y,HINGE_Z],7,66,'hinge',hinge,'y');
  for(const d of [-23,23]){
   annulus('Fixed hinge outer sleeve '+y+' '+d,'black',[HINGE_X,y+d,HINGE_Z],13,7.5,17,'hinge',hinge,'y');
   box('Fixed hinge sleeve leaf seated support '+y+' '+d,'graphite',[HINGE_X-12,y+d,505],[24,17,16],'hinge',hinge);
  }
  for(const d of [-35,35])cyl('Fixed hinge pin retaining cap '+y+' '+d,'steel',[HINGE_X,y+d,HINGE_Z],9,4,'hinge',hinge,'y');
 }
 const door=group('Same retained left-hinged front safety access door',root,[HINGE_X,0,HINGE_Z-22]);parts.door=door;
 const DX=-HINGE_X,DY=1455;
 const df=plane(930,774,78);roundedHole(df,800,660,58);
 extrude('Same pale raised door outer ring true opening','ivory',df,14,[DX,DY,-3],'door',door);
 const dg=plane(800,660,58);roundedHole(dg,780,640,53);
 extrude('Same dark door pane perimeter gasket','black',dg,4,[DX,DY,-4],'door',door);
 const dr=plane(800,660,58);roundedHole(dr,760,620,47);
 extrude('Same dark rear pane retaining lip','rubber',dr,5,[DX,DY,-8.5],'door',door);
 extrude('Same moving clear front safety observation pane','clear',plane(780,640,53),4,[DX,DY,-4],'door',door);
 extrude('Same graphite front pane retaining lip','black',dr,3,[DX,DY,-.5],'door',door);
 const os=plane(918,762,74);roundedHole(os,866,706,59);
 extrude('Same actual perimeter dry door sealing land','rubber',os,10,[DX,DY,-15],'door',door);
 for(const y of [1200,1710]){
  annulus('Same moving seated hinge middle sleeve '+y,'graphite',[0,y,0],13,7.5,25,'door',door,'y');
  box('Same moving hinge sleeve-to-door leaf '+y,'graphite',[31,y,0],[62,25,12],'door',door);
  for(const q of [-7,7])screw('Same moving hinge leaf retained screw '+y+' '+q,[51,y+q,6.5],'door',door,'z',3.2);
 }
 rounded('Same retained right black door latch face plate','black',[DX+441,DY,6],[38,196,14],7,'door',door,'z','door');
 for(const y of [DY-78,DY+78])cyl('Same door latch handle raised mount '+y,'graphite',[DX+441,y,14],13,10,'door',door,'z');
 rounded('Same retained right source door grip','black',[DX+441,DY,24],[29,154,16],7,'door',door,'z','door');
 for(const y of [DY-78,DY+78])screw('Same door latch handle retained screw '+y,[DX+441,y,31.8],'door',door,'z',4);
 box('Fixed passive right door latch receiving block','graphite',[482,1455,498],[25,137,12],'hinge',hinge);
 // Open chamber fixed support and source-visible stationary roll/cassette family.
 const chamber=group('Fixed passive documentary chamber structure');parts.chamber=chamber;
 for(const x of [-535,535]){
  box('Fixed chamber side deck support rail '+x,'darkSteel',[x,1108,-3],[26,26,925],'chamber',chamber);
  box('Fixed chamber upper support returned rail '+x,'darkSteel',[x,1807,-2],[26,32,900],'chamber',chamber);
 }
 box('Fixed supported pale interior chamber deck','ivoryEdge',[0,1128,-3],[1096,14,924],'chamber',chamber);
 box('Fixed opaque interior rear liner panel','ivory',[0,1479,-465],[1096,688,16],'chamber',chamber);
 box('Fixed upper chamber interior pale ceiling','ivory',[0,1830,-3],[1096,14,924],'chamber',chamber);
 for(const x of [-485,485]){box('Fixed interior vertical support channel '+x,'darkSteel',[x,1479,-450],[26,688,20],'chamber',chamber);for(const y of [1180,1510,1760])screw('Fixed chamber support seat screw '+x+' '+y,[x,y,-439.8],'chamber',chamber,'z',4.2)}
 const collector=group('Visible source-family upper inactive roll and collector carriage');parts.collector=collector;
 box('Fixed actual supported upper transverse metal beam','darkSteel',[0,1778,-160],[1044,46,64],'collector',collector);
 for(const x of [-380,380]){
  box('Seated upper dark support bracket return '+x,'graphite',[x,1685,-180],[62,140,58],'collector',collector);
  const a=plane(116,164,42);hole(a,0,-35,19);
  extrude('Visible fixed upper dark bearing arm true bore '+x,'graphite',a,24,[x,1640,-95],'collector',collector,'x');
  box('Fixed bearing-arm web support '+x,'graphite',[x,1710,-137],[34,50,78],'collector',collector);
  annulus('Fixed stationary upper roll bearing land '+x,'steel',[x-Math.sign(x)*16,1605,-95],32,19,8,'collector',collector,'x');
  for(const d of [-22,22])screw('Visible upper mounting bracket screws '+x+' '+d,[x+d,1740,-150.6],'collector',collector,'z',4);
 }
 cyl('Same inert retained upper roller continuous shaft','steel',[0,1605,-95],17.5,784,'collector',collector,'x',null,64);
 annulus('Observed upper inactive dark cylindrical roll body','graphite',[0,1605,-95],57,17.5,696,'collector',collector,'x');
 for(const x of [-354,354]){annulus('Same upper documentary roll end flange '+x,'darkSteel',[x,1605,-95],61,30,12,'collector',collector,'x');annulus('Same upper inert roll spool seat '+x,'silver',[x,1605,-95],30,17.5,12,'collector',collector,'x')}
 box('Visible upper pale blue inactive retained flat material family','teal',[0,1663,-109],[654,8,55],'collector',collector);
 for(const x of [-130,130])box('Fixed seated cassette mounting return '+x,'darkSteel',[x,1761,-195],[32,20,32],'collector',collector);
 box('Observed upper inactive rectangular inner cassette face','graphite',[0,1705,-207],[366,116,20],'collector',collector);
 box('Observed upper cassette recessed dark blind center','black',[0,1705,-195],[248,75,4],'collector',collector);
 // Lower source-visible pale module silhouette, supported inert tray and specimen.
 const module=group('Fixed pale lower unpowered module and passive support');parts.module=module;
 for(const x of [-350,350]){box('Fixed lower actual supported module foot '+x,'darkSteel',[x,1147,-68],[100,24,184],'module',module);for(const z of [-133,-3])screw('Fixed lower module foot retention '+x+' '+z,[x,1160,z],'module',module,'y',4)}
 box('Fixed lower source visible supported horizontal metal tray','satin',[0,1174,-68],[800,30,184],'module',module);
 for(const x of [-360,360]){box('Fixed visible pale lower end housing '+x,'ivory',[x,1230,-68],[100,82,184],'module',module);for(const y of [1204,1256])screw('Fixed lower housing front seated fastener '+x+' '+y,[x,y,24.5],'module',module,'z',4)}
 box('Same source visible white central inert lower enclosure body','ivory',[0,1230,0],[356,82,136],'module',module);
 box('Same supported opaque lower module front lip','ivoryEdge',[0,1191,68],[356,8,8],'module',module);
 label('Lower chamber documentary nonoperation plaque',['INERT','DRY ONLY'],'#34302a','#d9bc71',[0,1230,68.2],180,72,module);
 const specimen=group('Inferred passive documentary specimen and seated holder');parts.specimen=specimen;
 box('Fixed lower visible specimen support seat','darkSteel',[0,1196,-115],[280,14,82],'specimen',specimen);
 box('Same neutral inert substrate comparison strip','coupon',[0,1205,-115],[246,4,72],'specimen',specimen);
 for(const x of [-132,132])box('Same inert source strip retaining end rail '+x,'steel',[x,1205,-115],[12,4,76],'specimen',specimen);
 label('Same inert specimen documentary identity',['INERT STRIP'],'#544b3d',null,[0,1207.15,-115],180,24,specimen,[-Math.PI/2,0,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};door.rotation.y=-DOOR_ANGLE*p.door;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===1&&Number.isFinite(p.door)&&p.door>=0&&p.door<=1&&(!terminal||[0,1].includes(p.door))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');return a==='door'?{door:1-p.door}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['chamber','collector','module','specimen'].includes(view)||pose.door===1):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=['chamber','collector','module','specimen'].includes(view)&&asset==='physical'?v.height:v.height*Math.max(1,1/aspect);const offset=asset==='direct'?DIRECT_CAMERA_OFFSET:asset==='history'?HISTORY_CAMERA_OFFSET:[0,0,0];return {eye:v.eye.map((x,i)=>x+offset[i]),target:v.target.map((x,i)=>x+offset[i]),left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','nslab-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','nslab-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','nslab-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','nslab-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','nslab-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',door:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='nslab-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='nslab-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
