import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/04-12/evg501.glb',bytes:560176,sha:'a641742ae5d4a5ba18f4c5107eba5e74ea7d0385bb8a0b2f8e71646e00113eec'},history:{url:'/simulations/crystal-palace/working-models/04-12.glb.gz',bytes:25585,sha:'0a934f0ae37c1bc0bd5f30a476f650ffec86a1f964e01bab562930cb07c07a2e',rawBytes:110548,rawSha:'98595175f38feabf99aeb15578fe45a335895c1c1edf7ff38d90692fd35e9a9f'}});
export const DIMENSIONS=Object.freeze({width:.98,height:1.54,depth:.707,referenceDisc:.1,nominalHeater:.15});
export const MAX_LID=76*Math.PI/180,REST=Object.freeze({lid:0});
export const VIEWS=Object.freeze({
 overview:{eye:[1.65,1.48,2.25],target:[0,.78,0],height:2.03},front:{eye:[0,.86,2.6],target:[0,.78,0],height:1.72},side:{eye:[2.5,1.02,.06],target:[0,.78,0],height:1.76},rear:{eye:[-1.51,1.55,-2.15],target:[0,.78,0],height:2.03},
 chamber:{eye:[.12,1.68,1.45],target:[-.244,1.15,.03],height:.84},tooling:{eye:[-.18,2.05,.77],target:[-.244,1.050,.025],height:.47},hinge:{eye:[-.98,1.42,-.98],target:[-.244,1.084,-.18],height:.60},controls:{eye:[.56,1.27,1.47],target:[.25,.96,.15],height:.94},board:{eye:[1.55,1.35,1.4],target:[.809,.835,.181],height:.50}
});
export const PARTS=Object.freeze({
 cabinet:'Graphite process pedestal and separate silver control cabinet follow EV Group 501/510 photographs. Cabinet/closure fit is a photo-informed virtual construction, not OEM CAD.',feet:'Floor-seated passive feet and caster silhouettes; underside and mounting details are inferred.',deck:'Visible satin worktop with passive fitted supports and exterior returns.',rack:'Inactive lower console: documented photograph-inspired module and recessed grille forms; no electrical connection or displayed live state.',controls:'Photographed red/yellow capped relief and passive console elements. Not operating controls.',monitor:'Blank monitor and fitted stand. No fabricated EVG interface or readout.',keyboard:'Fixed geometric keyboard and mouse; no operational input.',bowl:'True stationary circular chamber rim and empty lower cup, matching the photographed accessible portion, no asserted internal heater or vacuum design.',lid:'Photo-informed raised circular cover with supported virtual rear hinge; dry lid inspection only. Exact angle and hidden construction inferred.',handle:'Black U-shaped grip integrated into the same modeled upper assembly; not equipment instructions.',tower:'Visible stepped cylindrical housing above the chamber. No represented actuator internals, pressure or applied force.',knobs:'Four photographed closure cap assemblies, stationary documentary silhouettes; not adjustable or reproduced locks.',hinge:'Actual interleaved hollow modeled hinge parts about one shared dry axis, based on visible OEM open-cover arrangement; exact hardware unknown.',tooling:'Photo-informed octagonal carrier and true perforated amber annulus, three stationary retaining silhouettes. Tooling dimensions and hole pattern are illustrative, not an OEM fixture specification.',wafer:'Inert concentric 100 mm reference disc on the documentary holder. No material change, bonding, transfer or interface representation.',fasteners:'Passive seated outer hardware silhouettes, photographic placement approximate.',connections:'Externally visible passive joint/cable reliefs. No plumbing, energized connection or process simulation.',plaque:'Source-authored identity or caution typography, never a manufacturer-certified warning label.'
});
const M={dark:[0x253536,.64,.19],darkEdge:[0x192829,.62,.21],light:[0xc8c9c1,.50,.30],lightEdge:[0x9da8a5,.55,.39],steel:[0xb4b7b4,.32,.78],satin:[0x9da7a7,.46,.68],darkSteel:[0x536367,.51,.62],black:[0x242a2b,.69,.05],rubber:[0x222726,.88,.03],screen:[0x1a2c32,.53,.04],rack:[0xa5b4b1,.65,.20],amber:[0x9e7436,.50,.46],key:[0xd2d3ca,.71,.07],red:[0xb43c34,.46,.05],yellow:[0xd9ad3d,.61,.04],green:[0x285f55,.65,.08],disc:[0x58666b,.29,.44],mark:[0xede7d8,.72,.03]};
const MM=x=>x*.001;
const X=-244,Z=25,Y=1085,HZ=-198;
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='EVG 501 photo-informed documentary physical reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const labels=[],parts={};let count=0;
 function group(name,p=root,xyz=[0,0,0]){const g=new T.Group();g.name=name;g.position.set(...xyz.map(MM));p.add(g);return g;}
 function mesh(name,geo,mat,xyz,owner,p=root,rot=null,action=null){const o=new T.Mesh(geo,typeof mat==='string'?mats[mat]:mat);o.name=name;if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;count++;return o;}
 function box(name,mat,xyz,sz,owner,p=root,action=null){return mesh(name,new T.BoxGeometry(...sz.map(MM)),mat,xyz,owner,p,null,action);}
 function roundBox(name,mat,xyz,sz,r,owner,p=root,action=null){const [w,h,d]=sz;const x=w/2,y=h/2,k=Math.min(r,x,y),s=new T.Shape();
  s.moveTo(MM(-x+k),MM(-y));s.lineTo(MM(x-k),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+k));s.lineTo(MM(x),MM(y-k));s.quadraticCurveTo(MM(x),MM(y),MM(x-k),MM(y));s.lineTo(MM(-x+k),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-k));s.lineTo(MM(-x),MM(-y+k));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+k),MM(-y));const geo=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:6});geo.translate(0,0,-MM(d/2));return mesh(name,geo,mat,xyz,owner,p,null,action);}
 function cyl(name,mat,xyz,r,length,owner,p=root,axis='y',action=null,n=48){const o=mesh(name,new T.CylinderGeometry(MM(r),MM(r),MM(length),n),mat,xyz,owner,p,null,action);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
 function annulus(name,mat,xyz,outer,inner,d,owner,p=root,axis='y',action=null,holes=[]){const s=new T.Shape();s.absarc(0,0,MM(outer),0,2*Math.PI,false);const h=new T.Path();h.absarc(0,0,MM(inner),0,2*Math.PI,true);s.holes.push(h);for(const [x,z,r]of holes){const h=new T.Path();h.absarc(MM(x),MM(-z),MM(r),0,2*Math.PI,true);s.holes.push(h);}const geo=new T.ExtrudeGeometry(s,{depth:MM(d),curveSegments:48,bevelEnabled:false});geo.translate(0,0,-MM(d/2));if(axis==='y')geo.rotateX(-Math.PI/2);else if(axis==='x')geo.rotateY(Math.PI/2);const v=mesh(name,geo,mat,xyz,owner,p,null,action);v.userData.aperture={outer:MM(outer),inner:MM(inner),holes:holes.length};return v;}
 function tube(name,mat,pts,r,owner,p=root,action=null){const path=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q.map(MM))),false,'centripetal');return mesh(name,new T.TubeGeometry(path,Math.max(24,pts.length*8),MM(r),12,false),mat,null,owner,p,null,action);}
 function bolt(name,xyz,owner,p=root,axis='y',r=4,h=3,action=null){return cyl(name,'steel',xyz,r,h,owner,p,axis,action,6);}
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const width=Math.max(160,Math.round(w*5)),height=Math.max(40,Math.round(h*5)),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj;}
 const base=group('Floor-seated two cabinet chassis');parts.base=base;
 // Separate true framed cabinet surfaces with grounded folded returns.
 for(const [id,x,w,m]of [['Left',-244,492,'dark'],['Right',252,476,'light']]){
  box(id+' stationary chassis plinth','darkEdge',[x,44,0],[w,28,688],'cabinet',base);
  for(const sx of [-1,1]){
   const wx=x+sx*(w/2-10);
   for(const z of [-326,326])box(id+' grounded inner vertical post '+sx+' '+z,'darkSteel',[wx,486,z],[20,856,20],'cabinet',base);
   // Close the otherwise open lateral front seam behind the visible skin.
   // The thin opaque return meets the post and the exact front skin/upright back.
   box(id+' front post-to-skin opaque return '+sx,'darkSteel',[wx,486,id==='Left'?338:337],[20,856,id==='Left'?4:2],'cabinet',base);
   box(id+' folded fixed side skin '+sx,m,[x+sx*(w/2-3.5),486,0],[7,856,652],'cabinet',base);
   box(id+' rear inboard horizontal join '+sx,'darkSteel',[wx,486,-337],[20,856,12],'cabinet',base);
  }
  box(id+' rear closed panel',m,[x,486,-344],[w-14,856,8],'cabinet',base);
  box(id+' deck support cross rail','darkSteel',[x,903,0],[w-14,18,676],'deck',base);
  for(const sx of [-1,1])for(const z of [-278,278]){
   const wx=x+sx*(w/2-54);
   cyl(id+' floor grounded rubber support '+sx+' '+z,'rubber',[wx,14,z],24,28,'feet',base);
   cyl(id+' foot attachment steel collar '+sx+' '+z,'darkSteel',[wx,29,z],17,2,'feet',base);
  }
 }
 box('Left graphite continuous front skin','dark',[-244,486,344],[478,856,8],'cabinet',base);
 for(const x of [-464,-24])for(const y of [70,490,890])bolt('Left front fixed fastener '+x+' '+y,[x,y,349.5],'fasteners',base,'z',4,3);
 box('Left stainless work deck','satin',[-244,932,0],[492,40,700],'deck',base);
 box('Right silver work deck','satin',[252,932,0],[476,40,700],'deck',base);
 // Source-observed right lower module bay, genuine recess with side rails.
 for(const x of [24,480])box('Console frontal fixed upright '+x,'lightEdge',[x,483,344],[20,850,12],'rack',base);
 box('Console lower rail','lightEdge',[252,70,344],[436,24,12],'rack',base);
 box('Console identity and safety fascia','light',[252,860,344],[436,104,12],'controls',base);
 box('Console bay stationary recessed backing','darkSteel',[252,439,312],[436,714,8],'rack',base);
 // Opaque recessed return closes the actual 12 mm top-module/fascia gap.
 // Its front remains behind the projected fascia; both edges are physically seated.
 box('Console upper recessed module-to-fascia opaque return','lightEdge',[252,802,337.5],[436,12,5],'rack',base);
 for(const x of [33,471])box('Console lower module mounting return '+x,'darkSteel',[x,439,330],[16,714,32],'rack',base);
 for(const [i,y,h]of [[0,742,108],[1,624,118],[2,497,136],[3,365,128],[4,226,140],[5,125,62]]){
  box('Console inert recessed blank module '+i,'rack',[252,y,328],[424,h,24],'rack',base);
  for(const x of [47,457])for(const yy of [y-h/2+10,y+h/2-10])bolt('Fixed lower console screw '+i+' '+x+' '+yy,[x,yy,341.5],'fasteners',base,'z',3,3);
 }
 box('Console passive upper dark rectangular window','screen',[156,757,341],[156,44,2],'rack',base);
 for(const [x,col]of [[402,'green'],[437,'black']]){cyl('Console passive upper round bezel '+x,'darkSteel',[x,758,343],18,6,'rack',base,'z');cyl('Console unlit upper round relief '+x,col,[x,758,347],12,2,'rack',base,'z');}
 for(const [i,y]of [[0,644],[1,512],[2,377]]){
  box('Console inactive display relief '+i,'screen',[218,y,341],[128,24,2],'rack',base);
  for(let n=0;n<8;n++)roundBox('Console inert small key '+i+' '+n,'light',[103+n*41,y-30,341],[22,9,2],1.8,'rack',base);
 }
 // Actual open slots above the lower dark recess: rails and inset plate.
 box('Console lower grille recessed dark backing','black',[252,228,341],[410,114,2],'rack',base);
 for(let i=0;i<11;i++)box('Console lower fixed grille rail '+i,'lightEdge',[252,177+i*10.2,348],[410,3.2,12],'rack',base);
 for(const x of [48,252,456])box('Console lower grille vertical grounded return '+x,'lightEdge',[x,228,345.5],[3.2,114,7],'rack',base);
 // Slender inert control cap with a true concentric mounted backing collar.
 cyl('Observed emergency control mounting disk','steel',[402,862,353],29,6,'controls',base,'z');
 cyl('Observed yellow passive cap collar','yellow',[402,862,358],22,4,'controls',base,'z');
 cyl('Observed red inactive relief stem','red',[402,862,363],11,6,'controls',base,'z');
 cyl('Observed red inactive relief cap','red',[402,862,369],17,6,'controls',base,'z');
 const badge=cyl('Console amber maker identity plaque','yellow',[102,862,351],25,2,'plaque',base,'z');badge.scale.set(2.2,1,.70);
 label('Observed maker identity',['EVG 501'],'#263334',null,[102,862,352.15],95,25,base);
 label('Console inert display legend',['STANDBY · DOCUMENTARY'],'#e1ded1',null,[156,757,342.15],148,22,base);
 label('Console safety relief legend',['INACTIVE'],'#353b38',null,[402,821,350.15],72,15,base);
 // Original photograph shows a light blank display, keyboard and mouse.
 box('Monitor grounded stand foot','black',[252,961,-102],[272,18,185],'monitor',base);
 box('Monitor stand vertical support','black',[252,1010,-125],[66,80,54],'monitor',base);
 roundBox('Monitor fitted dark rear case','darkSteel',[252,1200,-99],[378,306,90],14,'monitor',base);
 roundBox('Monitor light front bezel','light',[252,1200,-51],[378,306,7],10,'monitor',base);
 roundBox('Monitor inactive blank inner glass','screen',[252,1210,-46.5],[332,250,2],5,'monitor',base);
 box('Monitor rear stand seated support','darkSteel',[252,1046,-117],[70,16,40],'monitor',base);
 for(const x of [90,414])for(const y of [1061,1339])bolt('Monitor fixed bezel screw '+x+' '+y,[x,y,-46.5],'fasteners',base,'z',2,2);
 roundBox('Keyboard grounded pale tray','light',[246,961,151],[342,18,145],6,'keyboard',base);
 for(let row=0;row<5;row++)for(let col=0;col<15;col++){
  if(row===4&&col>=4&&col<=10)continue;
  roundBox('Passive keyboard fixed key '+row+' '+col,row===0?'lightEdge':'key',[104+col*20,970.8,101+row*24],[17,1.6,18],.7,'keyboard',base);
 }
 box('Passive keyboard fixed spacebar','key',[244,970.8,197],[137,1.6,18],'keyboard',base);
 roundBox('Fixed mouse inert silhouette','black',[448,964,163],[56,24,81],11,'keyboard',base);
 box('Mouse passive split relief','darkSteel',[448,976.3,179],[1.5,.6,36],'keyboard',base);
 label('Monitor blank documentary caption',['POWERED OFF'],'#b1b9b3',null,[252,1100,-45.35],135,14,base);
 // Lower chamber actual annular shell, no hidden working mechanisms.
 const bowl=group('Stationary accessible circular bowl',root);parts.bowl=bowl;
 cyl('Stationary deck mounting disk','darkSteel',[X,962,Z],198,20,'bowl',bowl);
 cyl('Stationary lower stainless cup floor','satin',[X,980,Z],192,16,'bowl',bowl);
 annulus('True circular stationary bowl wall','steel',[X,1034,Z],192,173,92,'bowl',bowl);
 annulus('Closed sealing shoulder stationary backing','steel',[X,1081.4,Z],205,174,4.8,'bowl',bowl);
 annulus('Stationary sealing shoulder outer upper ring','steel',[X,1084.4,Z],205,194,1.2,'bowl',bowl);
 annulus('Stationary sealing shoulder inner upper ring','steel',[X,1084.4,Z],188,174,1.2,'bowl',bowl);
 annulus('Dark visible interfacial rim seated recess','black',[X,1084.4,Z],194,188,1.2,'bowl',bowl);
 for(let i=0;i<16;i++){const a=i*Math.PI/8;const b=bolt('Stationary rim small outer fastener '+i,[X+205.5*Math.cos(a),1082,Z+205.5*Math.sin(a)],'fasteners',bowl,'z',2.4,5);b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(Math.cos(a),0,Math.sin(a)));}
 // Four stationary knob assemblies, exterior relief only. Clear of moving rim radius.
 for(let i=0;i<4;i++){
  const a=Math.PI/4+i*Math.PI/2,xx=X+230*Math.cos(a),zz=Z+230*Math.sin(a);
  roundBox('Stationary closure post foot '+i,'satin',[xx,960,zz],[38,16,38],4,'knobs',base);
  cyl('Stationary closure mount shaft '+i,'darkSteel',[xx,1003,zz],10,70,'knobs',base);
  cyl('Stationary closure mount upper sleeve '+i,'steel',[xx,1049,zz],15,22,'knobs',base);
  cyl('Stationary black closure cap center '+i,'black',[xx,1067,zz],15,14,'knobs',base);
  for(let j=0;j<6;j++){const p=j*Math.PI/3;cyl('Observed closure knob lobe '+i+' '+j,'rubber',[xx+14*Math.cos(p),1067,zz+14*Math.sin(p)],7,14,'knobs',base);}
  for(const k of [-1,1])bolt('Stationary closure foot screw '+i+' '+k,[xx+k*13,969,zz],'fasteners',base,'y',3,2);
 }
 // Directly visible tooling silhouette. True perforated amber annulus and octagonal support.
 const tooling=group('Inert lower documentary fixture',bowl);parts.tooling=tooling;
 cyl('Lower passive fixture support pedestal','darkSteel',[X,1012,Z],118,48,'tooling',tooling);
 cyl('Octagonal visible silver carrier','satin',[X,1041,Z],151,10,'tooling',tooling,'y',null,8);
 const holes=[];for(let i=0;i<16;i++){const a=i*Math.PI/8;holes.push([111*Math.cos(a),111*Math.sin(a),8]);}for(let i=0;i<30;i++){const a=i*Math.PI/15+.034;holes.push([129*Math.cos(a),129*Math.sin(a),3.2]);}
 annulus('Amber tooling ring true concentric opening and 46 apertures','amber',[X,1050,Z],138,82,8,'tooling',tooling,'y',null,holes);
 cyl('Central inert reference support shim','darkSteel',[X,1051,Z],77,10,'tooling',tooling);
 const wafer=cyl('Same inert nominal 100 mm reference disc','disc',[X,1057,Z],50,2,'wafer',tooling,'y',null,128);parts.wafer=wafer;
 for(const [i,a]of [7*Math.PI/6,11*Math.PI/6,Math.PI/2].entries()){
  const xx=X+125*Math.cos(a),zz=Z+125*Math.sin(a),post=group('Stationary tooling retainer group '+i,tooling,[xx,1054,zz]);post.rotation.y=-a;
  box('Visible tooling retainer anchored body '+i,'steel',[0,8,0],[25,16,18],'tooling',post);
  box('Visible tooling retainer stationary arm '+i,'satin',[-26,14,0],[45,8,10],'tooling',post);
  cyl('Tooling retainer passive exposed shoulder '+i,'darkSteel',[6,17,0],4,2,'tooling',post);
  bolt('Tooling retainer seated screw '+i,[6,19,0],'fasteners',post,'y',3,2);
 }
 for(let i=0;i<8;i++){const a=i*Math.PI/4;bolt('Silver carrier fixed outer screw '+i,[X+145*Math.cos(a),1047.5,Z+145*Math.sin(a)],'fasteners',tooling,'y',3,3);}
 // One source-owned dry moving upper assembly. The photographed rear hinge is
 // represented by an inferred mechanically seated joint, not an OEM mechanism drawing.
 const lid=group('Shared rear-hinged upper cover and stack',root,[X,Y,HZ]);parts.lid=lid;
 const moving=group('Moving upper closed datum',lid,[-X,-Y,-HZ]);
 annulus('Moving lower cover lip with real hollow underside','steel',[X,1096,Z],205,174,22,'lid',moving,'y','lid');
 annulus('Moving lower chamber skirt','steel',[X,1138,Z],192,174,62,'lid',moving,'y','lid');
 cyl('Moving inert circular upper cover deck','steel',[X,1175,Z],192,12,'lid',moving,'y','lid');
 cyl('Moving opaque underside visible circular plate','darkSteel',[X,1161,Z],126,16,'lid',moving,'y');
 annulus('Moving underside retaining ring','satin',[X,1161,Z],172,130,16,'lid',moving,'y');
 for(let i=0;i<12;i++){const a=i*Math.PI/6;bolt('Upper cover exposed top fixed screw '+i,[X+177*Math.cos(a),1182.5,Z+177*Math.sin(a)],'fasteners',moving,'y',4,3);}
 // Photographed stepped upper steel housing and external fasteners.
 cyl('Visible upper tower seated lower collar','satin',[X,1201,Z],99,40,'tower',moving,'y');
 cyl('Visible upper tower lower stepped housing','steel',[X,1251,Z],83,60,'tower',moving,'y');
 cyl('Visible upper tower mid shoulder','satin',[X,1287,Z],92,12,'tower',moving,'y');
 cyl('Visible upper tower middle steel cylinder','steel',[X,1332,Z],83,78,'tower',moving,'y');
 cyl('Visible upper tower upper stepped collar','satin',[X,1377,Z],91,12,'tower',moving,'y');
 cyl('Visible upper tall steel housing','steel',[X,1442,Z],80,118,'tower',moving,'y');
 cyl('Visible upper top cylinder shoulder ring','satin',[X,1504,Z],70,6,'tower',moving,'y');
 cyl('Visible upper top cylinder neck','steel',[X,1521,Z],54,28,'tower',moving,'y');
 cyl('Visible upper cap crown','satin',[X,1537,Z],46,4,'tower',moving,'y');
 for(let i=0;i<10;i++){const a=i*Math.PI/5;bolt('Tower lower collar visible bolt '+i,[X+89*Math.cos(a),1222.5,Z+89*Math.sin(a)],'fasteners',moving,'y',3,3);}
 // Moving U grip, sampled curved geometry anchored at the front face.
 for(const x of [X-87,X+87])roundBox('Upper U grip mounting seat '+x,'darkSteel',[x,1135,194],[34,40,14],4,'handle',moving,'lid');
 tube('Observed black U-shaped cover grip','rubber',[[X-87,1135,201],[X-87,1118,231],[X-87,1104,248],[X-65,1099,258],[X+65,1099,258],[X+87,1104,248],[X+87,1118,231],[X+87,1135,201]],9,'handle',moving,'lid');
 for(const x of [X-87,X+87])for(const yy of [1122,1148])bolt('U grip seated attachment '+x+' '+yy,[x,yy,202.5],'fasteners',moving,'z',3,3,'lid');
 // Front documentary warning plate mounted against the curved steel cover.
 for(const dx of [-35,35])box('Moving caution plate actual curved shell seat '+dx,'satin',[X+dx,1140,214],[16,31,6],'plaque',moving);
 box('Moving front identity/caution plate backing','satin',[X,1140,221],[112,42,8],'plaque',moving);
 label('Moving cover caution identity',['CAUTION','DRY DISPLAY'],'#263333','#dbc36a',[X,1140,225.15],106,36,moving);
 // Actual two supported common-axis bore joints. At each station, the fixed
 // sleeves flank one moving center sleeve, and the passive pin is continuous.
 for(const x of [X-96,X+96]){
  box('Fixed rear hinge grounded seat plate '+x,'darkSteel',[x,962,-224],[78,20,55],'hinge',base);
  box('Fixed rear hinge rising support post '+x,'darkSteel',[x,1019,-214],[60,94,32],'hinge',base);
  for(const k of [-1,1]){
   box('Fixed hinge fork cheek support '+x+' '+k,'satin',[x+k*22,1066,HZ-6],[18,18,20],'hinge',base);
   annulus('Fixed outer hinge sleeve true bore '+x+' '+k,'steel',[x+k*22,Y,HZ],15,7.8,18,'hinge',base,'x');
  }
  // Same axis moving sleeve, seated to actual moving rear cover edge via leaf.
  annulus('Moving center hinge sleeve true bore '+x,'satin',[x,Y,HZ],15,7.8,24,'hinge',moving,'x');
  box('Moving rear hinge seat leaf '+x,'satin',[x,Y+18.5,-170],[24,19,57],'hinge',moving);
  cyl('Fixed shared passive hinge pin shaft '+x,'darkSteel',[x,Y,HZ],7.5,67,'hinge',base,'x');
  for(const k of [-1,1])cyl('Fixed shared hinge pin end cap '+x+' '+k,'steel',[x+k*32.5,Y,HZ],11,2,'hinge',base,'x');
 }
 // Decorative visible external boss reliefs on the lower bowl; closed and unconnected.
 for(const s of [-1,1]){
  const x=X+s*183;
  cyl('Stationary visible side boss mounting collar '+s,'satin',[x,1036,Z],35,20,'connections',bowl,'x');
  cyl('Stationary dark blind side boss face '+s,'darkSteel',[X+s*195,1036,Z],25,4,'connections',bowl,'x');
  for(let i=0;i<6;i++){const a=i*Math.PI/3;bolt('Side boss seated outer bolt '+s+' '+i,[X+s*194.5,1036+29*Math.cos(a),Z+29*Math.sin(a)],'fasteners',bowl,'x',3,3);}
 }
 let state={...REST};
 function displayPose(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.lid)||p.lid<0||p.lid>1)throw Error('Invalid dry documentary pose');state={lid:p.lid};lid.rotation.x=-MAX_LID*p.lid;root.updateMatrixWorld(true);return {...state};}
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count};
}
export function transition(p,action){if(!p||Object.keys(p).length!==1||![0,1].includes(p.lid))throw Error('Invalid canonical dry pose');return action==='lid'?{lid:1-p.lid}:null;}
export function pickVisible(ray,root){const hits=ray.intersectObject(root,true);for(const h of hits){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break;}o=o.parent;}if(ok&&!h.object.userData.label)return h;}return null;}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?view!=='board'&&(view!=='tooling'||pose.lid===1):asset==='direct'?['overview','front','side','rear','board'].includes(view):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h;let eye=v.eye,target=v.target,height=v.height;
 // Identical machine target and scale for ordinary named world views. Include
 // the separately authored original board only via explicit isolated view.
 if(asset==='direct'&&view==='overview'){target=[.25,.78,0];height=1.90;eye=[1.90,1.48,2.25];}
 if(asset==='direct'&&view==='front'){target=[.25,.78,0];eye=[.25,.86,2.6];}
 if(asset==='history'&&view==='overview'){target=[-.03,.78,0];height=1.9;eye=[1.62,1.48,2.25];}
 const size=height*Math.max(1,1/aspect);return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:15};}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){
 return !!doc&&alive(doc,root,'ARTICLE','evg-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','evg-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','evg-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','evg-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','evg-doc-label')&&label.parentElement===frame;
}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control);}
export function currentStationControls(doc,root,section,records,sourceViews){
 if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==7)return false;
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='evg-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;
 const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='evg-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;
}
