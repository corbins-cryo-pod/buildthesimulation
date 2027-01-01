import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/04-02/oxford-icp180.gltf',bytes:169036,sha:'ae84d41ed42852c5e14bc69f899444625b0b0bc344473cdec80ccda0c12ccace'},history:{url:'/simulations/crystal-palace/working-models/04-02.glb.gz',bytes:32577,sha:'64de6a3ea8923bb43fea3a15e882c21463aedd466d036379f31639f968ebe2d2',rawBytes:74164,rawSha:'11978b9d00d0a8e6a930b521172259a818d7ef0a7a4ae9f0e8c825d024f76787'}});
export const DIMENSIONS=Object.freeze({width:1.630,height:1.592,depth:.747,nominalWafer:.100});
export const REST=Object.freeze({lid:0,transfer:0,seat:0,cut:0});
export const VIEWS=Object.freeze({
 overview:{eye:[2.65,2.09,3.15],target:[0,.79,0],height:2.08},
 front:{eye:[0,.83,3.7],target:[0,.83,0],height:1.88},
 side:{eye:[3.7,1.5,.18],target:[0,.79,0],height:1.95},
 rear:{eye:[-2.5,1.95,-3.2],target:[0,.79,0],height:2.05},
 controls:{eye:[1.76,1.75,2.05],target:[.52,1.03,.12],height:1.12},
 load:{eye:[-1.24,1.96,1.45],target:[-.53,1.24,-.015],height:.92},
 chamber:{eye:[.59,1.43,1.85],target:[0,1.105,-.015],height:.60},
 coil:{eye:[1.41,1.98,1.35],target:[0,1.365,-.015],height:.70},
 carrier:{eye:[-.70,1.43,1.82],target:[-.26,1.105,-.015],height:.88},
 services:{eye:[1.70,1.34,-2.1],target:[.53,.61,-.34],height:.70}
});
export const PARTS=Object.freeze({
 cabinet:'Three-frame pale folded cabinet with blue structural stiles, dark feet and steel deck. Exterior proportions inferred from named family photographs.',
 vents:'True perforated ventilation panels and seated backing. Hole pitches are illustrative, not measured.',
 load:'Rectangular load-lock with real opening, hinged cover and transparent window, based on family photograph. Exact travel and construction dimensions inferred.',
 hinge:'Stationary leaves, alternating moving annular sleeves and shared pin, physically modeled for dry inspection.',
 carrier:'Persistent simplified support carriage and dry wafer witness, not an OEM robot, calibrated transfer path or real operation.',
 wafer:'Inert 100 mm nominal disc carried by the same illustrated fork and seated on the static chuck only in the final dry display.',
 chuck:'Illustrative lower electrode and seat, clamp details are passive. No force, gas or cooling model.',
 vessel:'Source-informed cylindrical chamber and true side aperture, sectional display only; no seal performance or vacuum operation.',
 coil:'Passive documentary dielectric tube, source coil and collars outside the vessel, from OEM cross-section/assembly family. Inferred shapes, not engineering winding or electrical design.',
 shield:'Source-informed exterior white cover and steel lower enclosure, virtually removed in sectional view only; not a model of actual servicing.',
 match:'Exterior passive matching-unit housing, no hidden circuit or connection detail.',
 control:'Unpowered front switches and meters, no settings or energized behavior.',
 console:'Source photograph-inspired seated monitor, horizontal computer chassis and keyboard; installation variant accessory.',
 services:'Passive rear blank interface/fitting silhouettes inferred; no piping or electrical connection map.',
 plaque:'Source family identity and documentary captions only, not certified markings.'
});
const mm=n=>n/1000;
const M={
 pale:[0xd8d8ce,.58,.1],paleEdge:[0xb8bdbb,.51,.19],ivory:[0xe6e2d8,.64,.06],blue:[0x37668b,.46,.33],blueDark:[0x31536c,.54,.26],
 steel:[0xb8c0bf,.31,.76],steelEdge:[0x798487,.39,.72],darkSteel:[0x424d51,.48,.56],trim:[0x353b3b,.63,.19],black:[0x252a2b,.73,.07],rubber:[0x202526,.91,.02],
 lens:[0x243638,.34,.10],glass:[0x7498a1,.22,.04],ceramic:[0xdfd8bc,.68,.03],wafer:[0x697c89,.28,.62],coil:[0xb67d44,.45,.5],
 red:[0x9b3026,.54,.15],yellow:[0xd6af3f,.67,.05],green:[0x38694d,.56,.08],key:[0xd5d5ce,.66,.03],ink:[0x151f27,.75,.01]
};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Plasmalab family documentary reconstruction';
 const materials=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const transparent=new T.MeshStandardMaterial({name:'Passive translucent load window',color:0x607e84,roughness:.20,metalness:.04,opacity:.30,transparent:true,depthWrite:false,side:T.DoubleSide});
 const labels=[],parts={},cutMeshes=[],seatContacts=[];let meshCount=0;
 const group=(name,p=root,xyz=[0,0,0])=>{const o=new T.Group();o.name=name;o.position.set(...xyz.map(mm));p.add(o);return o};
 function mesh(name,geo,mat,p,xyz,owner,action=null,rot=null){const o=new T.Mesh(geo,typeof mat==='string'?materials[mat]:mat);o.name=name;o.userData={owner,action,docComponent:true};if(xyz)o.position.set(...xyz.map(mm));if(rot)o.rotation.set(...rot);p.add(o);meshCount++;return o}
 const box=(name,mat,p,xyz,size,owner,action=null)=>mesh(name,new T.BoxGeometry(...size.map(mm)),mat,p,xyz,owner,action);
 function round(name,mat,p,xyz,size,r,owner,action=null){
  let [w,h,d]=size;w/=2;h/=2;r=Math.min(r,w,h);let s=new T.Shape();
  s.moveTo(mm(-w+r),mm(-h));s.lineTo(mm(w-r),mm(-h));s.quadraticCurveTo(mm(w),mm(-h),mm(w),mm(-h+r));s.lineTo(mm(w),mm(h-r));s.quadraticCurveTo(mm(w),mm(h),mm(w-r),mm(h));s.lineTo(mm(-w+r),mm(h));s.quadraticCurveTo(mm(-w),mm(h),mm(-w),mm(h-r));s.lineTo(mm(-w),mm(-h+r));s.quadraticCurveTo(mm(-w),mm(-h),mm(-w+r),mm(-h));let g=new T.ExtrudeGeometry(s,{depth:mm(d),bevelEnabled:false,curveSegments:6});g.translate(0,0,-mm(d/2));return mesh(name,g,mat,p,xyz,owner,action);
 }
 function cyl(name,mat,p,xyz,r,d,owner,axis='y',action=null,n=40){const rot=axis==='x'?[0,0,-Math.PI/2]:axis==='z'?[Math.PI/2,0,0]:axis==='nz'?[-Math.PI/2,0,0]:null;return mesh(name,new T.CylinderGeometry(mm(r),mm(r),mm(d),n),mat,p,xyz,owner,action,rot)}
 function ring(name,mat,p,xyz,outer,inner,h,owner,axis='y',action=null){
  if(!(outer>inner&&inner>0&&h>0))throw Error('Physical annular dimensions');
  const s=new T.Shape();s.absarc(0,0,mm(outer),0,2*Math.PI,false);const hole=new T.Path();hole.absarc(0,0,mm(inner),0,2*Math.PI,true);s.holes.push(hole);
  const g=new T.ExtrudeGeometry(s,{depth:mm(h),bevelEnabled:false,curveSegments:32});g.translate(0,0,-mm(h/2));
  let rot=null;if(axis==='y')rot=[-Math.PI/2,0,0];else if(axis==='x')rot=[0,Math.PI/2,0];
  return mesh(name,g,mat,p,xyz,owner,action,rot)
 }
 function arc(name,mat,p,xyz,outer,inner,h,a,b,owner){
  const shape=new T.Shape();shape.moveTo(mm(outer*Math.cos(a)),mm(outer*Math.sin(a)));shape.absarc(0,0,mm(outer),a,b,false);shape.lineTo(mm(inner*Math.cos(b)),mm(inner*Math.sin(b)));shape.absarc(0,0,mm(inner),b,a,true);shape.closePath();let g=new T.ExtrudeGeometry(shape,{depth:mm(h),bevelEnabled:false,curveSegments:32});g.translate(0,0,-mm(h/2));
  return mesh(name,g,mat,p,xyz,owner,null,[-Math.PI/2,0,0])
 }
 function tube(name,mat,p,coords,r,owner,action=null){const pts=coords.map(v=>new T.Vector3(...v.map(mm)));return mesh(name,new T.TubeGeometry(new T.CatmullRomCurve3(pts),Math.max(16,pts.length*10),mm(r),12,false),mat,p,null,owner,action)}
 function plate(name,mat,p,xyz,w,h,d,holes,owner,action=null,rot=null){
  const s=new T.Shape();s.moveTo(mm(-w/2),mm(-h/2));s.lineTo(mm(w/2),mm(-h/2));s.lineTo(mm(w/2),mm(h/2));s.lineTo(mm(-w/2),mm(h/2));s.closePath();
  for(const [x,y,rad]of holes){const q=new T.Path();q.absarc(mm(x),mm(y),mm(rad),0,2*Math.PI,true);s.holes.push(q)}
  const g=new T.ExtrudeGeometry(s,{depth:mm(d),bevelEnabled:false,curveSegments:8});g.translate(0,0,-mm(d/2));return mesh(name,g,mat,p,xyz,owner,action,rot)
 }
 function vents(name,mat,p,xyz,w,h,d,cols,rows,pitch,rad,owner='vents',rot=null){
  const holes=[];for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)holes.push([(i-(cols-1)/2)*pitch,(j-(rows-1)/2)*pitch,rad]);
  return plate(name,mat,p,xyz,w,h,d,holes,owner,null,rot)
 }
 function screw(name,p,xyz,owner,axis='z',r=3){
  const o=cyl(name,'steel',p,xyz,r,1.8,owner,axis,null,24);box(name+' recessed driver mark','darkSteel',o,[0,.91,0],[r*1.2,.10,.55],owner);return o
 }
 function label(name,lines,ink,bg,p,xyz,w,h,rot=null){
  const spec={name,lines:[...lines],ink,bg,w,h,width:Math.max(96,Math.round(w*4)),height:Math.max(48,Math.round(h*4))};const texture=paint?paint(spec):null;
  const m=new T.MeshBasicMaterial({name:'Documentary label '+name,color:texture?0xffffff:new T.Color(ink),map:texture,transparent:!!texture,opacity:texture?1:0,depthWrite:false,side:T.DoubleSide});
  const q=mesh(name,new T.PlaneGeometry(mm(w),mm(h)),m,p,xyz,'plaque',null,rot);q.userData.decal=true;labels.push({mesh:q,...spec});return q
 }
 const base=group('Fixed cabinet and deck');parts.base=base;
 // Lower full-width folded frame seats on four supports; primary deck width and depth are OEM nominal envelope.
 box('Dark structural lower base pan','blueDark',base,[0,40,0],[1584,20,694],'cabinet');
 for(const x of [-745,745])for(const z of [-302,302]){
  cyl('Floor-seated leveling foot '+x+':'+z,'rubber',base,[x,12,z],24,24,'cabinet');
  cyl('Foot steel saddle '+x+':'+z,'steelEdge',base,[x,27,z],18,6,'cabinet')
 }
 const xs=[-792,-266,266,792];
 for(const x of xs)for(const z of [-348,348])box('Blue upright '+x+':'+z,'blue',base,[x,507.5,z],[34,915,24],'cabinet');
 for(const z of [-348,348])for(const y of [60,954])box('Continuous blue base-frame rail '+z+':'+y,'blueDark',base,[0,y,z],[1550,22,26],'cabinet');
 for(const x of [-792,792])for(const y of [60,954])box('Blue side-frame horizontal rail '+x+':'+y,'blueDark',base,[x,y,0],[26,22,672],'cabinet');
 for(const x of [-792,792])round('Pale cabinet return '+x,'pale',base,[x,510,0],[666,878,10],3,'cabinet').rotation.y=Math.PI/2;
 const centers=[-529,0,529];const W=488;
 for(const x of centers){
  const p=group('Pale rectangular front bay '+x,base);
  // Panel assembled from real perforated insert and surrounding unbroken sheet.
  box('Upper bay service panel '+x,'pale',p,[x,551,349],[W,784,12],'cabinet');
  vents('True lower frontal ventilation apertures '+x,'pale',p,[x,117,349],W,84,12,36,5,12,2.8);
  box('Lower folded vent mounting return '+x,'paleEdge',p,[x,64,349],[W,22,12],'cabinet');
  box('Dark internal passive vent backing '+x,'trim',p,[x,117,326],[W,84,8],'vents');
  for(const dx of [-232,232])for(const y of [95,139])box('Vent backing seated peripheral standoff '+x+':'+dx+':'+y,'steelEdge',p,[x+dx,y,336.5],[10,12,13],'vents');
  for(const dx of [-232,232])for(const y of [75,170,920])screw('Visible panel captive screw '+x+':'+dx+':'+y,p,[x+dx,y,355.7],'cabinet');
  round('Rear passive cabinet panel '+x,'pale',base,[x,510,-348],[W,878,12],2,'cabinet');
  for(const dx of [-230,230])for(const y of [90,924])screw('Rear captive screw '+x+':'+dx+':'+y,base,[x+dx,y,-354.7],'cabinet','nz')
 }
 box('Continuous brushed steel metric deck','steel',base,[0,985,0],[1630,40,747],'cabinet');
 box('Folded front deck apron','steelEdge',base,[0,963,357],[1596,8,23],'cabinet');
 round('Oxford family blue identity badge','blueDark',base,[-93,886,355.7],[138,49,1.4],.7,'plaque');
 label('Oxford family white badge typography',['OXFORD','INSTRUMENTS'],'#f4f4ee',null,base,[-93,886,356.5],132,43);
 label('Separate Plasmalab family wordmark',['Plasmalab System 100'],'#22374a',null,base,[0,837,355.1],315,32);
 // Passive physical controls and horizontal PC workstation on the right.
 const panel=group('Right passive control assembly',base);
 round('Control front inset panel','ivory',panel,[529,790,356],[456,284,7],3,'control');
 function knob(name,x,y,color,r){
  cyl(name+' mounted bezel','steelEdge',panel,[x,y,361],r+4,4,'control','z');
  cyl(name+' solid passive cap',color,panel,[x,y,368],r,10,'control','z')
 }
 knob('Red passive stop mushroom',738,894,'red',15);
 cyl('Yellow stop surround','yellow',panel,[738,894,359],24,2,'control','z');
 knob('Left inert red lens',330,902,'red',8);
 cyl('Passive key-control housing','steelEdge',panel,[387,875,361],10,5,'control','z');
 cyl('Fixed dark key core','black',panel,[387,875,365],5,5,'control','z');
 box('Unpowered key tab','steel',panel,[387,866,368],[4,16,3],'control');
 for(const [x,c]of [[710,'green'],[735,'red']]){round('Small passive indicator mount '+x,'darkSteel',panel,[x,830,360],[17,19,3],2,'control');round('Unlit indicator window '+x,c,panel,[x,830,363],[11,13,3],1,'control')}
 round('Lower inactive meter retaining bezel','darkSteel',panel,[550,493,357],[104,74,6],3,'control');
 round('Dark lower blank meter display','lens',panel,[550,504,361],[82,38,3],2,'control');
 for(let i=0;i<5;i++)round('Passive meter face key '+i,'key',panel,[518+i*16,475,361],[11,10,3],1.2,'control');
 round('Lower static controller plate','ivory',panel,[550,384,357],[125,80,6],3,'control');
 round('Lower blank controller window','lens',panel,[550,395,361],[91,31,3],2,'control');
 for(let i=0;i<5;i++)round('Lower inactive controller key '+i,'black',panel,[514+i*18,368,361],[12,11,3],1,'control');
 label('Dry passive control label',['UNPOWERED DISPLAY'],'#25323a',null,panel,[529,920,359.6],150,13);
 const pc=group('Documentary horizontal workstation',base);
 for(const x of [382,708])for(const z of [-150,112])box('Computer foot '+x+':'+z,'rubber',pc,[x,1010,z],[32,10,32],'console');
 round('Horizontal computer chassis','steelEdge',pc,[545,1084,-18],[383,138,290],4,'console');
 round('Computer passive front bezel','paleEdge',pc,[545,1084,131],[377,134,8],3,'console');
 for(let i=0;i<7;i++)box('Computer front vent rib '+i,'steel',pc,[385+i*11,1085,136],[5,114,3],'console');
 round('Dark drive empty facade upper','black',pc,[625,1119,137],[128,40,4],2,'console');
 round('Dark drive empty facade lower','black',pc,[625,1068,137],[128,49,4],2,'console');
 cyl('Passive small chassis indicator','lens',pc,[707,1046,135.9],3.5,2,'console','z');
 box('Keyboard support pad','black',pc,[545,1161,28],[344,16,188],'console');
 const keys=group('Inert keyboard actual independent caps',pc,[545,1174,28]);
 for(let j=0;j<5;j++)for(let i=0;i<13;i++){
  if(j===4&&i>=4&&i<=9)continue;
  box('Passive individual keyboard key '+j+':'+i,'black',keys,[-150+i*25,0,-64+j*28],[21.5,10,22],'console')
 }
 box('Passive keyboard space bar','black',keys,[12.5,0,48],[147,10,22],'console');
 box('Monitor foot mount','darkSteel',pc,[545,1160,-109],[170,14,84],'console');
 box('Monitor vertical support stem','darkSteel',pc,[545,1239,-109],[36,146,31],'console');
 const mon=group('Blank monitor mounted shell',pc,[545,1452,-111]);mon.rotation.x=-.035;
 round('Pale monitor body','pale',mon,[0,0,0],[366,264,38],5,'console');
 round('Dark inactive display recess','black',mon,[0,3,20],[342,238,6],3,'console');
 round('Unpowered monitor glass','lens',mon,[0,3,23.2],[330,225,2],2,'console');
 cyl('Passive monitor indication','trim',mon,[150,-120,19.9],3,2,'console','z');
 box('Monitor rear stem engagement','darkSteel',pc,[545,1316.25,-109],[68,8.5,45],'console');
 // Fixed load-lock chamber: real interior, real side aperture into documentary transfer path.
 const load=group('Fixed metallic left load-lock',root,[-525,0,-15]);parts.load=load;
 box('Loadlock metal floor','steel',load,[0,1014,0],[410,18,430],'load');
 for(const z of [-205,205]){const o=box('Loadlock fixed long side wall '+z,'steel',load,[0,1093,z],[410,140,20],'load');if(z>0)cutMeshes.push(o)}
 box('Loadlock left end wall','steel',load,[-195,1093,0],[20,140,390],'load');
 // Right wall four pieces around a real 166×72 mm illustrative clearance.
 for(const z of [-139,139])box('Loadlock right throat jamb '+z,'steel',load,[195,1093,z],[20,140,112],'load');
 box('Loadlock right throat lower sill','steel',load,[195,1037,0],[20,28,166],'load');
 box('Loadlock right throat upper bridge','steel',load,[195,1143,0],[20,40,166],'load');
 for(const z of [-202,202]){const o=box('Loadlock top rim long '+z,'steelEdge',load,[0,1168,z],[410,10,26],'load');if(z>0)cutMeshes.push(o)}
 for(const x of [-192,192])box('Loadlock top rim side '+x,'steelEdge',load,[x,1168,0],[26,10,378],'load');
 for(const z of [-202,202]){const o=box('Loadlock lid passive gasket long '+z,'rubber',load,[0,1173.5,z],[410,1,9],'load');if(z>0)cutMeshes.push(o)}
 for(const x of [-192,192])box('Loadlock lid passive gasket side '+x,'rubber',load,[x,1173.5,0],[9,1,395],'load');
 for(const x of [-169,169])for(const z of [-176,176])cyl('Loadlock rim captive bolt '+x+':'+z,'steelEdge',load,[x,1169,z],5,10,'load');
 // The photographed side-hinged lid uses real tube sleeves around an independent pin. 
 const lid=group('Same side-hinged loadlock window cover',load,[-224,1179,0]);parts.lid=lid;
 const lidPlate=plate('Lid solid metallic face with genuine circular viewport','steel',lid,[224,0,0],423,434,10,[[0,0,88]],'load','lid',[-Math.PI/2,0,0]);
 ring('Window fixed metal retaining ring outside','steelEdge',lid,[224,6,0],97,83.5,2,'load','y','lid');
 ring('Window inner retaining ring','steelEdge',lid,[224,-6,0],96,83.5,2,'load','y','lid');
 for(const side of [-1,1])ring('True inset viewport supporting lip '+side,'steelEdge',lid,[224,side*3.75,0],85.5,83.5,2.5,'load','y','lid');
 cyl('Real passive translucent viewport glass',transparent,lid,[224,0,0],84.5,5,'load','y','lid',64);
 for(const z of [-145,145]){
  box('Fixed hinge lower seat '+z,'steelEdge',load,[-216,1146.25,z],[26,34.5,54],'hinge');
  for(const k of [-1,1])box('Stationary hinge separate rising leaf '+z+':'+k,'steelEdge',load,[-223,1167.5,z+k*17],[8,8,14],'hinge');
  for(const k of [-1,1])ring('Fixed true annular hinge sleeve '+z+':'+k,'steel',load,[-224,1179,z+k*17],8.5,4.4,14,'hinge','z');
  ring('Moving true annular hinge sleeve '+z,'steel',lid,[0,0,z],8.5,4.4,18,'hinge','z','lid');
  cyl('Independent hinge solid pin '+z,'steelEdge',load,[-224,1179,z],4.2,52,'hinge','z');
  for(const dz of [-27,27])cyl('Passive hinge retaining head '+z+':'+dz,'steelEdge',load,[-224,1179,z+dz],6,2,'hinge','z');
  box('Moving sleeve attached leaf '+z,'steelEdge',lid,[15,0,z],[14,10,18],'hinge','lid');
 }
 // Outer lid pull handle is mounted at its opposite free edge. 
 for(const z of [-45,45])box('Lid pull-handle seated foot '+z,'steelEdge',lid,[409,7,z],[20,5,12],'load','lid');
 tube('Actual curved load-lock cover pull grip','steel',lid,[[409,9,-45],[409,24,-45],[409,26,0],[409,24,45],[409,9,45]],5,'load','lid');
 // Transfer throat is an inferred dry bridge only, not an as-built gate valve or robot.
 const throat=group('Sectioned dry transfer passage',root,[-242,0,-15]);
 box('Transfer passage lower physical plate','steel',throat,[0,1020,0],[156,18,182],'carrier');
 for(const z of [-88,88]){const o=box('Transfer passage side retaining wall '+z,'steel',throat,[0,1091,z],[156,124,14],'carrier');if(z>0)cutMeshes.push(o)}
 const throatCover=box('Transfer passage illustrative removable roof','steelEdge',throat,[0,1157,0],[156,8,190],'shield');cutMeshes.push(throatCover);
 // Round process vessel, actual wall openings constructed as sections, not black marks.
 const chamber=group('Fixed process vessel and lower dry electrode',root,[0,0,-15]);parts.chamber=chamber;
 cyl('Chamber solid seated lower floor','steel',chamber,[0,1018,0],171,26,'vessel');
 ring('Lower chamber real annular wall band','steel',chamber,[0,1043,0],169,153,24,'vessel');
 ring('Upper chamber real annular wall band','steel',chamber,[0,1164,0],169,153,48,'vessel');
 // Side entrance at x<0, aperture spans z ±80mm. Split front arc for inspection mask.
 const gap=.56;
 const frontArc=arc('Process vessel front removable visual section','steel',chamber,[0,1095,0],169,153,80,-Math.PI+gap,0,'vessel');
 const rearArc=arc('Process vessel rear persistent physical arc','steel',chamber,[0,1095,0],169,153,80,0,Math.PI-gap,'vessel');
 cutMeshes.push(frontArc);
 ring('Chamber lower lip retaining flange','steelEdge',chamber,[0,1038,0],177,153,9,'vessel');
 ring('Chamber upper mating flange','steelEdge',chamber,[0,1193,0],180,155,10,'vessel');
 ring('Passive chamber upper seal ring','rubber',chamber,[0,1200,0],161,156,4,'vessel');
 for(let i=0;i<12;i++){
  const a=i*2*Math.PI/12;cyl('Chamber flange captive head '+i,'steelEdge',chamber,[170*Math.cos(a),1198,170*Math.sin(a)],5.5,11,'vessel')
 }
 // Grounded illustrative chuck is seated on chamber deck, its top coincides with the last dry wafer position.
 cyl('Static lower electrode mounting boss','steelEdge',chamber,[0,1046,0],55,30,'chuck');
 cyl('Static lower electrode pedestal','steel',chamber,[0,1073,0],44,24,'chuck');
 cyl('Static ceramic isolation support','ceramic',chamber,[0,1090,0],43,10,'chuck');
 cyl('Inert chuck metal seat','darkSteel',chamber,[0,1097.5,0],38,5,'chuck');
 // Parallel retained rail/support system establishes a physically grounded illustrative carrier.
 const rails=group('Fixed illustrated dry guide rails',root,[0,0,-15]);parts.rails=rails;
 for(const z of [-67,67]){
  for(const x of [-650,-405,-237,-96,73]){
   box('Guide foot seated on lower floor '+x+':'+z,'steelEdge',rails,[x,1040,z],[24,36,18],'carrier');
   box('Guide foot top rail saddle '+x+':'+z,'steel',rails,[x,1061,z],[26,6,22],'carrier')
  }
  box('Continuous physically supported guide rail '+z,'steelEdge',rails,[-287.5,1069,z],[757,10,12],'carrier');
 }
 const carrier=group('Persistent translating illustrative carriage',root,[-525,0,-15]);parts.carrier=carrier;
 // Same rigid bearing frame follows x-axis; central fork only moves in y.
 for(const z of [-67,67]){
  box('Persistent guide bearing body '+z,'steel',carrier,[-78,1081,z],[35,14,20],'carrier','transfer');
  box('Bearing passive retaining cap '+z,'darkSteel',carrier,[-78,1091,z],[34,6,19],'carrier','transfer');
 }
 box('Carrier lower crossmember physically joins guide blocks','steelEdge',carrier,[-78,1082,0],[28,8,148],'carrier','transfer');
 for(const z of [-28,28])box('Carrier separate vertical guiding cheek '+z,'steelEdge',carrier,[-72,1094,z],[18,16,8],'carrier','transfer');
 const elev=group('Same dry specimen carrier vertical seat witness',carrier);parts.seat=elev;
 box('Central rigid fork stem and guided seat','steel',elev,[-72,1098,0],[18,12,48],'carrier','seat');
 box('Fork transverse supported root','steel',elev,[-56,1100,0],[15,10,99],'carrier','seat');
 for(const z of [-44,44])box('True dry carrier supporting tine '+z,'steel',elev,[2,1102.5,z],[104,5,10],'carrier','transfer');
 const wafer=cyl('Inert nominal 100 mm specimen disc','wafer',elev,[0,1105.35,0],50,.70,'wafer');parts.wafer=wafer;
 // ICP source documentary components are physically seated. Entire internal electrical implementation deliberately omitted.
 const source=group('Fixed documentary source assembly',root,[0,0,-15]);parts.source=source;
 ring('Chamber to source stepped physical transition annulus','steel',source,[0,1204,0],182,93,4,'coil');
 ring('Fixed lower source collar','steel',source,[0,1212,0],123,94,12,'coil');
 ring('Passive lower source insulating seat','ceramic',source,[0,1221.5,0],108,92,7,'coil');
 ring('Illustrated hollow dielectric source tube','ceramic',source,[0,1310,0],103,91,170,'coil');
 ring('Passive upper source cooling collar','steel',source,[0,1402,0],123,93,14,'coil');
 ring('Source upper ring with open bore','steelEdge',source,[0,1415,0],124,93,12,'coil');
 cyl('Fixed source top blank cap','steel',source,[0,1432,0],126,22,'coil');
 const spiral=[];for(let i=0;i<=192;i++){let t=i/192,a=t*5*2*Math.PI;spiral.push([118*Math.cos(a),1240+135*t,118*Math.sin(a)])}
 tube('Passive illustrative helical source coil exterior only','coil',source,spiral,5,'coil');
 box('Coil bracket footing physically seated on transition annulus','steelEdge',source,[139,1215,0],[21,18,31],'coil');
 box('Coil bracket longitudinal support spine','steelEdge',source,[140,1308,0],[10,168,32],'coil');
 for(const y of [1240,1294,1348]){
  box('Coil exterior passive retaining bracket '+y,'ceramic',source,[129.5,y,0],[14,13,24],'coil');
  box('Coil bracket mounting return '+y,'steelEdge',source,[139,y,0],[8,20,32],'coil')
 }
 for(const z of [-65,65])box('Matching unit chassis seat from transition annulus '+z,'steelEdge',source,[160,1218.5,z],[24,25,26],'match');
 box('Source support chassis underside','steelEdge',source,[172,1240,0],[106,18,186],'match');
 box('Passive matching unit housing','darkSteel',source,[191,1310,0],[90,122,172],'match');
 round('Passive matching unit front blank plate','steelEdge',source,[191,1310,88],[88,120,5],2,'match');
 // Source exterior white cover follows photographed rectangular shield above stainless lower service enclosure.
 const shield=group('Photo-informed source shield and lower enclosure',root,[0,0,-15]);parts.shield=shield;
 const shieldCover=(q)=>{cutMeshes.push(q);return q};
 shieldCover(plate('Lower metal front enclosure with actual viewport opening','steel',shield,[0,1128,231],489,246,7,[[0,15,26]],'shield'));
 shieldCover(ring('Front viewport metallic trim','steelEdge',shield,[0,1143,236.5],30,23.5,4,'shield','z'));
 shieldCover(cyl('Passive dark front inspection window','lens',shield,[0,1143,233.5],24,2,'shield','z'));
 shieldCover(box('Lower rectangular metal enclosure right side','steel',shield,[244,1128,0],[8,246,456],'shield'));
 for(const z of [-160,160])shieldCover(box('Left lower source enclosure portal jamb '+z,'steel',shield,[-244,1128,z],[8,246,136],'shield'));
 shieldCover(box('Left lower source enclosure portal upper return','steel',shield,[-244,1206.5,0],[8,89,184],'shield'));
 shieldCover(box('Left lower source enclosure portal lower sill','steel',shield,[-244,1012.5,0],[8,15,184],'shield'));
 shieldCover(box('Lower rectangular metal enclosure rear','steel',shield,[0,1128,-231],[489,246,7],'shield'));
 // Lower shield seat rests on the deck y1005 and supports the outer shell.
 for(const x of [-242,242])box('Shield lower seated mounting rail '+x,'steelEdge',shield,[x,1012,0],[16,14,456],'shield');
 for(const z of [-225,225])shieldCover(box('Shield upper peripheral seat rail '+z,'steelEdge',shield,[0,1254,z],[480,12,16],'shield'));
 const frontHoles=[];for(const cy of [-65,65])for(let j=0;j<7;j++)for(let i=0;i<7;i++)frontHoles.push([160+(i-3)*8,cy+(j-3)*8,2]);
 shieldCover(plate('Upper white outer front cover with paired true ventilation arrays','ivory',shield,[0,1419,236],503,322,6,frontHoles,'shield'));
 shieldCover(round('Upper white outer rear cover','ivory',shield,[0,1419,-236],[503,322,6],2,'shield'));
 for(const x of [-250,250]){
  const holes=[];for(const cy of [-65,65])for(let j=0;j<7;j++)for(let i=0;i<7;i++)holes.push([132+(i-3)*8,cy+(j-3)*8,2]);
  const side=plate('Upper white outer side paired real vent arrays '+x,'ivory',shield,[x,1419,0],466,322,6,holes,'shield',null,[0,Math.PI/2,0]);shieldCover(side);
 }
 const topHoles=[];for(let j=0;j<28;j++)for(let i=0;i<4;i++)topHoles.push([-167+(i-1.5)*8,(j-13.5)*8,2.1]);
 shieldCover(plate('Upper white outer cover top sheet with true perforated strip','ivory',shield,[0,1584,0],506,478,12,topHoles,'shield',null,[-Math.PI/2,0,0]));
 const access=round('Upper white cover seated passive access plate','pale',shield,[0,1590.3,0],[172,120,.6],1,'shield');access.rotation.x=-Math.PI/2;shieldCover(access);
 for(const x of [-70,70])for(const z of [-48,48])shieldCover(screw('Outer white cover captive fastener '+x+':'+z,shield,[x,1591.04,z],'shield','y',3.4));
 // Recessed visual handle supported in front sheet; passive only.
 for(const x of [-47,47]){shieldCover(box('Cover handle mounted foot '+x,'paleEdge',shield,[x,1465,240],[12,18,5],'shield'))}
 shieldCover(tube('Passive white source cover pull grip','paleEdge',shield,[[-47,1465,242],[-45,1451,250],[0,1448,254],[45,1451,250],[47,1465,242]],4,'shield'));
 const caution=label('Source cover documentary warning',['DOCUMENTARY','UNPOWERED'],'#4d5050',null,shield,[0,1399,239.1],104,29);shieldCover(caution);
 const vplate=round('Lower caution passive plaque','yellow',shield,[0,1086,235],[79,36,1.2],1,'shield');shieldCover(vplate);
 shieldCover(label('Lower source warning text',['INSPECTION','ONLY'],'#262b2a',null,shield,[0,1086,235.7],75,32));
 // Passive rear service panel (not a wiring/connection map).
 const rear=group('Passive rear interface panel',base);
 box('Rear service plate seated within bay','steelEdge',rear,[530,650,-356],[360,343,8],'services');
 for(const x of [430,520,610])for(const y of [548,620,692,764]){
  cyl('Blank rear fitting retaining boss '+x+':'+y,'steel',rear,[x,y,-362],10,4,'services','z');
  cyl('Blank inert rear fitting face '+x+':'+y,'darkSteel',rear,[x,y,-366],6,4,'services','z')
 }
 round('Blank rear access cover','black',rear,[530,465,-361],[144,44,5],3,'services');
 label('Rear blank interface legend',['PASSIVE INTERFACES'],'#e2e0d7',null,rear,[530,810,-360.1],180,18,[0,Math.PI,0]);
 let state={...REST};
 function displayPose(p){validPose(p,false);state={...p};lid.rotation.z=Math.PI/2*p.lid;carrier.position.x=mm(-525+525*p.transfer);elev.position.y=mm(-5*p.seat);for(const o of cutMeshes)o.visible=p.cut===0;root.updateMatrixWorld(true);return {...state}}
 displayPose(REST);
 return {root,parts,labels,cutMeshes,displayPose,get state(){return {...state}},meshCount}
}
export function validPose(p,terminal=true){
 if(!p||Object.keys(p).sort().join(',')!=='cut,lid,seat,transfer'||Object.values(p).some(v=>typeof v!=='number'||!Number.isFinite(v)||v<0||v>1||(terminal&&v!==0&&v!==1))||![0,1].includes(p.cut)||p.lid>0&&p.transfer>0||p.seat>0&&p.transfer!==1)throw Error('Invalid documentary dry pose');
 return p;
}
export function transition(p,action){
 validPose(p);
 if(action==='lid'){if(p.transfer||p.seat)return null;return {...p,lid:1-p.lid}}
 if(action==='transfer'){if(p.lid||p.seat)return null;return {...p,transfer:1-p.transfer}}
 if(action==='seat'){if(p.transfer!==1)return null;return {...p,seat:1-p.seat}}
 if(action==='cut')return {...p,cut:1-p.cut};
 return null
}
export function pickVisible(ray,root){
 for(const h of ray.intersectObject(root,true)){
  if(h.object.userData.decal)continue;
  let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break;}if(o===root)break;o=o.parent}
  if(ok&&o===root)return h
 }return null
}
export const availableView=(view,asset)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){
 if(!availableView(view,asset)||!Number.isFinite(w)||!Number.isFinite(h)||w<=0||h<=0)throw Error('Positive current source viewport');
 const v=VIEWS[view],aspect=w/h,size=v.height*Math.max(1,1/aspect);
 return {eye:[...v.eye],target:[...v.target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.01,far:20}
}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){
 return !!doc&&alive(doc,root,'ARTICLE','icp-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','icp-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','icp-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','icp-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','icp-doc-label')&&label.parentElement===frame;
}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){
 if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==10)return false;
 const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',transfer:'BUTTON',seat:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='icp-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;
 const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='icp-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;
}
