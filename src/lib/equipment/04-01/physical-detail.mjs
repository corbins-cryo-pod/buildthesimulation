// Oxford PlasmaPro 80 RIE/PE family, photo-informed inert documentary mechanical reconstruction.
// Source family envelope and visible details are not installed CAD or process calibration.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const PINS=Object.freeze({direct:{url:'/equipment-assets/04-01/instrument.gltf',bytes:37917,sha:'09dd00a5ea0c64edaa1680fcd63120939ec03df8a8eafa65345cd8296e427321'},history:{url:'/simulations/crystal-palace/working-models/04-01.glb.gz',bytes:33823,sha:'f5d3803a3d65d47dd1fc641f9a97478e6b37a53fc41372a55d6af3cd040244c0',rawBytes:61848,rawSha:'3d4c33a0dbcf647cc49bbc97f874a6f59132b5714b6d00c32800c61b287ae4ee'}});
export const SOURCE=Object.freeze({nist:'https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-reactive-ion-etcher-oxford-rie-plasmapro-80',nistPhoto:'https://www.nist.gov/sites/default/files/images/2025/03/19/Oxford-RIE-PlasmaPro-80-Etcher.png',oxford:'https://plasma.oxinst.jp/products/rie/plasmapro-80-rie',oxfordPhoto:'https://plasma.oxinst.jp/assets/uploads/products/plasma/images/PlasmaPro-80-RIE.jpg',sidePhoto:'https://plasma.oxinst.jp/assets/uploads/products/plasma/images/PlasmaPro-80-RIE-Side.jpg',catalog:'https://plasma.oxinst.jp/assets/uploads/products/plasma/documents/PlasmaPro-80-brochure.pdf',manual:'https://atc.zju.edu.cn/upload/file/20240426/1714122023138763.pdf',princeton:'https://mnfc.princeton.edu/tool-list/oxford-plasmapro80-rie'});
export const D=Object.freeze({width:.762,depth:.940,height:1.527,deck:.975,lowerCoverTop:1.172,platenDiameter:.240,waferDiameter:.200,pivotX:-.329,pivotZ:-.180,centerZ:-.030,lift:.190,rotation:-Math.PI/2,platenTop:1.054,waferThickness:.000725});
export const zero=Object.freeze({lid:0});
export const descriptions=Object.freeze({cabinet:'Oxford family outline scaled to 762 × 940 × 1527 mm; cream installed NIST photographic finish. Hidden supports are illustrative.',vent:'Photographic passive grilled cabinet relief, physically cut slits and dark blind backing; no airflow model.',rear:'Illustrative passive rear seams and blind fixtures; exact installation service routing is not documented.',console:'Photographed sloped native five-cap arrangement, depicted unpowered and inert. No hardware switch is emulated.',identity:'Photograph-informed manufacturer family identification, not an installed serial label.',chamber:'Open direct-access parallel-plate family geometry retained in the same dry model. Internal arrangement inferred from family documentation, not measured NIST CAD.',platen:'240 mm nominal family lower electrode on a seated support, not a calibration or exact installation specification.',wafer:'Same inert nominal 200 mm witness disk, resting on the lower electrode; no processing, manipulation or measured performance.',lid:'Photographed stepped upper cream enclosure, round front viewing relief and rotating hoisted upper chamber. Only a dry visual inspection motion.',hoist:'Family documentation describes lifting and rotating the upper chamber; the visible telescopic support dimensions are an illustrative reconstruction, not appliance instructions.',workstation:'Photo-informed independent left worktable, inert panel computer, keyboard and mouse; no live application or control interface.',reference:'Immutable original source geometry, not manufacturer measurement.'});
export const views=Object.freeze({overview:{p:[1.9,1.54,2.6],t:[-.31,.88,0],span:2.10},front:{p:[0,.81,2.7],t:[0,.81,0],span:1.85},side:{p:[2.8,.81,0],t:[0,.81,0],span:1.85},left:{p:[-2.9,1.0,0],t:[-.28,.81,0],span:2.0},rear:{p:[-1.9,1.45,-2.7],t:[-.25,.83,0],span:2.10},open:{p:[1.55,1.77,2.1],t:[-.15,1.10,0],span:1.88},chamber:{p:[.49,1.61,.89],t:[0,1.035,-.03],span:.58},platen:{p:[.06,1.95,.65],t:[0,1.054,-.03],span:.36},upper:{p:[-.48,1.055,.20],t:[-.479,1.3105,.149],span:.36},hoist:{p:[-1.2,1.25,-.4],t:[-.329,1.15,-.18],span:.48},controls:{p:[.14,1.53,1.15],t:[0,.940,.42],span:.80},workstation:{p:[-.67,1.63,1.55],t:[-1.02,1.04,.03],span:.90},lid:{p:[.66,1.64,1.52],t:[0,1.31,-.03],span:.95}});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q}
const smooth=t=>t*t*(3-2*t);
export function lidPose(t){if(!Number.isFinite(t)||t<0||t>1)throw Error('Invalid documentary pose');return {lift:D.lift*smooth(Math.min(1,t/.43)),angle:D.rotation*smooth(Math.max(0,(t-.43)/.57))}}
const palette={cream:[0xd7d8d2,.58,.08],white:[0xe5e4de,.46,.07],seam:[0xc2c6c1,.65,.08],deep:[0x24282a,.84,.04],black:[0x303638,.55,.10],rubber:[0x242928,.91,.03],steel:[0xa6b1b5,.43,.74],bright:[0xd2d9d9,.32,.80],satin:[0x8f9b9e,.51,.46],navy:[0x23334c,.47,.09],blue:[0x38628b,.49,.07],screen:[0x233949,.48,.03],red:[0xba4034,.52,.06],yellow:[0xd3b448,.61,.04],green:[0x5e8a77,.53,.05],paper:[0xe5e4dc,.69,.01],wafer:[0x222b35,.35,.33],graphite:[0x51575a,.72,.05],port:[0x26383c,.34,.08]};
export function createPhysical(){
 const root=new T.Group();root.name='Oxford PlasmaPro 80 RIE family documentary dry reconstruction';
 const owners=new Map(),parts=[],labels=[],supports=[],glazing=new Set(),mats=Object.fromEntries(Object.entries(palette).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const group=(n,parent=root,at=[0,0,0])=>{const o=new T.Group();o.name=n;o.position.set(...at);parent.add(o);return o};
 const mesh=(n,k,g,parent,at=[0,0,0],mat='steel')=>{const o=new T.Mesh(g,mats[mat]);o.name=n;o.userData.part=k;o.position.set(...at);parent.add(o);owners.set(o,k);parts.push(o);return o};
 const box=(n,k,g,at,d,mat='steel',r=0)=>mesh(n,k,r?new RoundedBoxGeometry(...d,2,Math.min(r,...d.map(v=>v*.4))):new T.BoxGeometry(...d),g,at,mat);
 function disk(n,k,g,at,r,h,mat='steel',axis='y',seg=32){const o=mesh(n,k,new T.CylinderGeometry(r,r,h,seg),g,at,mat);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
 function ring(n,k,g,at,R,r,h,mat='steel',axis='y',seg=48){const a=new T.Shape();a.absarc(0,0,R,0,Math.PI*2,false);const b=new T.Path();b.absarc(0,0,r,0,Math.PI*2,true);a.holes.push(b);const geo=new T.ExtrudeGeometry(a,{curveSegments:seg,depth:h,bevelEnabled:false});geo.translate(0,0,-h/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function sheet(n,k,g,at,w,h,depth,holes=[],mat='cream',axis='z'){const a=new T.Shape();a.moveTo(-w/2,-h/2);a.lineTo(w/2,-h/2);a.lineTo(w/2,h/2);a.lineTo(-w/2,h/2);a.closePath();for(const v of holes){const b=new T.Path();if(v.length===3)b.absarc(v[0],v[1],v[2],0,Math.PI*2,true);else {const [x,y,ww,hh]=v;b.moveTo(x-ww/2,y-hh/2);b.lineTo(x-ww/2,y+hh/2);b.lineTo(x+ww/2,y+hh/2);b.lineTo(x+ww/2,y-hh/2);b.closePath()}a.holes.push(b)}const geo=new T.ExtrudeGeometry(a,{curveSegments:12,depth,bevelEnabled:false});geo.translate(0,0,-depth/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='x')o.rotation.y=Math.PI/2;else if(axis==='y')o.rotation.x=-Math.PI/2;return o}
 function screw(n,k,g,at,axis='z',r=.004,mat='satin'){return disk(n,k,g,at,r,.002,mat,axis,8)}
 function label(n,k,g,at,w,h,lines,ink='#292c28',bg='#dedcd1',axis='z'){const o=mesh(n,k,new T.PlaneGeometry(w,h),g,at,'paper');if(axis==='y')o.rotation.x=-Math.PI/2;else if(axis==='x')o.rotation.y=Math.PI/2;o.userData.label={lines,ink,bg,w,h};labels.push(o);return o}
 function support(a,b,axis='y'){supports.push({a:a.name,b:b.name,axis});return a}
 const cab=group('Grounded floor standing Oxford cream cabinet');
 const pan=box('Grounded lower cabinet pan','cabinet',cab,[0,.038,0],[.738,.036,.918],'seam',.002);
 for(const x of [-.32,.32])for(const z of [-.394,.394]){const f=disk('Fixed recessed leveling foot '+x+':'+z,'cabinet',cab,[x,.008,z],.025,.016,'rubber');const stem=disk('Seated leveling stem '+x+':'+z,'cabinet',cab,[x,.018,z],.017,.004,'steel');support(f,stem);support(stem,pan)}
 // The twin side cutout skins and genuine narrow slits are physically backed.
 for(const side of [-1,1]){
  const holes=[];for(let j=0;j<36;j++)for(let i=0;i<5;i++)holes.push([-.136+i*.068,.046+(j-17.5)*.0074,.059,.0039]);
  const skin=sheet('Outer side skin with 180 genuine ventilation slits '+side,'vent',cab,[side*.377,.469,0],.940,.826,.008,holes,'cream','x');
  const blind=box('Recessed blind ventilation backing '+side,'vent',cab,[side*.360,.515,0],[.010,.285,.352],'deep');
  for(const y of [.371,.659])box('Actual folded grille backing support '+side+':'+y,'cabinet',cab,[side*.36725,y,0],[.0155,.008,.355],'seam');
  for(const z of [-.441,.441])box('Side sheet grounded steel corner return '+side+':'+z,'cabinet',cab,[side*.368,.470,z],[.012,.826,.014],'seam');
  for(const z of [-.36,.36]){const l=disk('Upper side quick fastener relief '+side+':'+z,'cabinet',cab,[side*.382,.842,z],.014,.007,'black','x');box('Inset side quick fastener lever '+side+':'+z,'cabinet',cab,[side*.386,.842,z],[.003,.013,.020],'deep',.001)}
  for(const z of [-.432,.432])for(const y of [.09,.807])screw('Side seated casing screw '+side+':'+z+':'+y,'cabinet',cab,[side*.381,y,z],'x',.004);
 }
 // Nonoperable cabinet covers, with separate inset front panels and genuine seams.
 const rear=box('Fixed rear cabinet enclosure skin','rear',cab,[0,.469,-.466],[.746,.826,.008],'cream');
 const frontFrame=box('Front dark recessed seam backplane','cabinet',cab,[0,.469,.450],[.734,.826,.010],'seam');
 const frontUpper=box('Upper removable cream front door','cabinet',cab,[0,.596,.461],[.720,.544,.014],'cream',.003);
 const frontLower=box('Lower removable cream front door','cabinet',cab,[0,.183,.461],[.720,.276,.014],'cream',.003);
 for(const x of [-.305,.305])for(const y of [.765,.263]){
  disk('Black oval quarter-turn latch mounting seat '+x+':'+y,'cabinet',cab,[x,y,.470],.015,.004,'black','z',24);
  box('Black passive latch relief '+x+':'+y,'cabinet',cab,[x,y,.478],[.019,.029,.012],'deep',.004);
  box('Latch center inset thumb relief '+x+':'+y,'cabinet',cab,[x,y,.4847],[.013,.014,.0014],'rubber',.001);
 }
 const rearPanel=box('Blind rear removable service panel','rear',cab,[0,.465,-.471],[.628,.674,.002],'seam',.001);
 for(const x of [-.295,.295])for(const y of [.157,.466,.773])screw('Rear seated access fastener '+x+':'+y,'rear',cab,[x,y,-.473],'z',.004);
 // Primary source does not expose rear utility specifics: only inert recessed blind panel relief.
 for(const x of [-.22,-.145,-.07,.005]){
  ring('Illustrative blind rear collar '+x,'rear',cab,[x,.205,-.475],.012,.007,.006,'satin','z',24);
  disk('Blind recessed rear face '+x,'rear',cab,[x,.205,-.47245],.007,.0029,'deep','z',24);
 }
 box('Rear panel lower blind cable relief','rear',cab,[.20,.205,-.476],[.053,.028,.008],'black',.001);
 for(const side of [-1,1])box('Upper seated side cabinet shoulder return '+side,'cabinet',cab,[side*.377,.9225,0],[.008,.081,.940],'cream');
 box('Upper seated rear cabinet shoulder return','cabinet',cab,[0,.9225,-.466],[.746,.081,.008],'cream');
 box('Upper cabinet front seated console return','cabinet',cab,[0,.899,.453],[.734,.034,.024],'cream');
 const deck=sheet('Fixed solid top work deck with true central hoist aperture','cabinet',cab,[0,.969,-.060],.762,.820,.012,[[D.pivotX,-.060-D.pivotZ,.029]],'steel','y');
 // Sloped console face supported by deck and cabinet seam, with five inert controls.
 const console=group('Photo-informed diagonal front control strip',cab,[0,.934,.412]);console.rotation.x=.42;
 const consoleBody=box('Supported cream console wedge relief','console',console,[0,0,0],[.744,.027,.129],'white',.005);
 // Actual seated sloped wedge supports the whole console; deck stops at the rear edge rather than covering the source caps.
 {const w=.744,z0=.355,z1=.466,y0=.882,top=z=>.934-.0135/Math.cos(.42)-Math.tan(.42)*(z-.412)+.0005;const a=new T.Shape();a.moveTo(z0,y0);a.lineTo(z1,y0);a.lineTo(z1,top(z1));a.lineTo(z0,top(z0));a.closePath();const g=new T.ExtrudeGeometry(a,{depth:w,bevelEnabled:false});g.translate(0,0,-w/2);const o=mesh('Grounded continuous sloping console support wedge','cabinet',g,cab,[0,0,0],'cream');o.rotation.y=-Math.PI/2}
 for(const x of [-.347,.347])screw('Operator strip seated corner screw '+x,'console',console,[x,.014,-.045],'y',.003);
 const kList=[[-.287,'black'],[-.177,'white'],[0,'red'],[.175,'white'],[.305,'blue']];
 for(const [x,color]of kList){const at=[x,.015,0];const bezel=disk('Inert console seated button bezel '+x,'console',console,at,color==='red'?.031:.019,.004,color==='red'?'yellow':'black','y',48);
 const q=disk('Passive photographed '+color+' cap '+x,'console',console,[x,.025,0],color==='red'?.021:.014,.016,color==='white'?'paper':color,'y',48);
 if(color==='black')box('Dark rotary relief pointer only','console',console,[x,.034,0],[.008,.002,.020],'paper',.001);
 else if(color==='red')label('Passive red center cap identity','console',console,[x,.0332,0],.030,.013,['STOP'],'#f2e8db','#ba4034','y');
 else disk('Unlit inset cap center '+x,'console',console,[x,.0334,0],.010,.001,'deep','y',32);
 }
 // Front photographic identity bands, separate fitted surface and source type rather than an invented serial.
 label('Cabinet photographed navy manufacturer band','identity',cab,[0,.603,.4682],.380,.102,['OXFORD','INSTRUMENTS'],'#f0eee8','#23334c');
 label('Cabinet photographic model legend','identity',cab,[0,.529,.4682],.258,.033,['PlasmaPro 80 RIE-PE'],'#32383b','#d7d8d2');
 box('Cabinet narrow red documentary accent','identity',cab,[0,.506,.4685],[.386,.002,.001],'red');
 label('Upper cabinet inert warning identity','identity',cab,[0,.823,.4682],.106,.026,['CAUTION'],'#292c28','#e9d9a6');
 label('Rear passive documentary label','identity',cab,[.13,.714,-.4722],.178,.037,['PLASMAPRO 80','DOCUMENTARY'],'#32383b','#d1d1c9').rotation.y=Math.PI;
 // Exact family lower electrode and a same cold 200mm witness disk.
 const stage=group('Fixed lower circular chamber and direct-access electrode',root,[0,0,D.centerZ]);
 const plateBase=disk('Seated lower chamber foundation','chamber',stage,[0,.985,0],.187,.020,'steel','y',96);
 const fixedSeal=ring('Stationary circular sealing flange','chamber',stage,[0,1.000,0],.187,.154,.010,'bright','y',96);
 const seal=ring('Documentary dark annular seating track','chamber',stage,[0,1.005,0],.170,.163,.001,'rubber','y',96);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;disk('Lower flange seated fastener '+i,'chamber',stage,[.1838*Math.cos(a),1.0059,.1838*Math.sin(a)],.0027,.0018,'satin','y',8)}
 const stem=disk('Lower electrode seated inert cylindrical pedestal','platen',stage,[0,1.0175,0],.063,.045,'steel','y',80);support(stem,plateBase);
 const lower=disk('Nominal 240mm lower electrode','platen',stage,[0,1.047,0],D.platenDiameter/2,.014,'bright','y',96);support(lower,stem);
 const wafer=disk('Same inert 200mm wafer witness','wafer',stage,[0,D.platenTop+D.waferThickness/2,0],D.waferDiameter/2,D.waferThickness,'wafer','y',128);support(wafer,lower);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;disk('Inert raised electrode edge fastener '+i,'platen',stage,[.113*Math.cos(a),1.05425,.113*Math.sin(a)],.0025,.0005,'satin','y',8)}
 // Mechanically linked telescoping rod, coaxial clear sleeve and integral supported horizontal arm.
 const fixedHoist=group('Fixed inferred hoist bearing tower',root,[D.pivotX,0,D.pivotZ]);
 const hoistFoot=ring('Hoist fixed foundation collar','hoist',fixedHoist,[0,.981,0],.035,.024,.012,'steel','y',64);
 const sleeve=ring('Fixed hoist guide sleeve with true bore','hoist',fixedHoist,[0,1.034,0],.028,.021,.114,'bright','y',72);
 const sleeveLower=ring('Fixed hoist guide lower ferrule','hoist',fixedHoist,[0,.987,0],.031,.021,.012,'satin','y',64);
 const sleeveUpper=ring('Fixed hoist guide upper ferrule','hoist',fixedHoist,[0,1.094,0],.031,.021,.006,'satin','y',64);
 support(sleeveLower,hoistFoot);support(sleeve,sleeveLower);support(sleeveUpper,sleeve);
 const hoist=group('Same retained rotating and lifting upper assembly',root,[D.pivotX,0,D.pivotZ]);
 const movingRod=disk('Actual continuous same telescopic axial hoist rod','hoist',hoist,[0,.955,0],.019,.360,'bright','y',72);
 const collar=disk('Rotating supported upper pivot head','hoist',hoist,[0,1.140,0],.037,.010,'steel','y',64);support(collar,movingRod);
 const arm=box('Integral supported inferred horizontal chamber arm','hoist',hoist,[.048,1.140,.018],[.096,.020,.060],'steel',.002);
 const arm2=box('Seated upper chamber arm joining shoulder','hoist',hoist,[.106,1.140,.050],[.026,.020,.088],'satin',.002);
 for(const q of [arm,arm2])q.userData.action='lid';
 const lid=group('Rigid retained stepped upper cover and chamber',hoist,[-D.pivotX,0,D.centerZ-D.pivotZ]);
 const lowerShellCenterY=1.0735;
 // Rounded visible front housing is assembled from folded thin skins, not a solid obstructing block.
 const front=sheet('Lower chamber cream front cover with actual viewport hole','lid',lid,[0,lowerShellCenterY,.286],.570,.193,.008,[[0,.002,.021]],'cream');
 const lowerRear=box('Lower chamber rear cream skin','lid',lid,[0,lowerShellCenterY,-.286],[.570,.193,.008],'cream',.001);
 for(const x of [-.281,.281])box('Lower folded chamber side shell '+x,'lid',lid,[x,lowerShellCenterY,0],[.008,.193,.568],'cream',.0015);
 const roof=box('Lower cover continuous upper closure', 'lid',lid,[0,1.168,0],[.570,.008,.580],'white',.002);
 // Removable lower cover underside ring: genuine aperture, no intersection with fixed electrode.
 const movingSeal=ring('Same upper chamber lower circular sealing flange','chamber',lid,[0,1.0115,0],.180,.157,.012,'bright','y',96);
 const chamberWall=ring('Same rigid upper chamber circular side wall','chamber',lid,[0,1.0645,0],.158,.148,.094,'steel','y',96);support(chamberWall,movingSeal);
 const upper=disk('Same inert upper facing circular electrode','chamber',lid,[0,1.1205,0],.146,.018,'satin','y',96);support(upper,chamberWall);
 disk('Illustrative solid upper central support relief','chamber',lid,[0,1.14675,0],.056,.0345,'steel','y',64);
 for(let i=0;i<12;i++){const a=i*Math.PI/6;disk('Upper chamber peripheral fixed head fastener '+i,'chamber',lid,[.154*Math.cos(a),1.0189,.154*Math.sin(a)],.0035,.0018,'satin','y',8)}
 // True dark viewport and seated circular stepped flange on cream shroud.
 ring('Photographed round front viewport satin outer bezel','lid',lid,[0,lowerShellCenterY+.002,.291],.024,.019,.005,'steel','z',64);
 ring('Round viewport black recessed inner ring','lid',lid,[0,lowerShellCenterY+.002,.294],.019,.014,.003,'black','z',64);
 disk('Dark inert recessed circular viewport blind glass','lid',lid,[0,lowerShellCenterY+.002,.293],.0145,.001,'port','z',64);
 label('Lower chamber photographed manufacturer plaque','identity',lid,[-.166,1.119,.2902],.178,.052,['OXFORD','INSTRUMENTS'],'#f0eee8','#23334c');
 for(const [x,y]of [[.174,1.120],[.174,1.017]])label('Lower cream chamber passive caution '+y,'identity',lid,[x,y,.2902],.140,.025,['CAUTION • INERT'],'#32383b','#e9d9a6');
 // Stepped upper matching cover (inert enclosure, not a power or electrical model).
 const high=group('Same retained upper cream equipment housing',lid,[.0475,0,-.018]);
 const upperBack=box('Upper equipment rear skin','lid',high,[0,1.348,-.221],[.435,.352,.008],'cream',.001);
 const upperFront=box('Upper equipment front cream skin','lid',high,[0,1.348,.221],[.435,.352,.008],'cream',.001);
 for(const side of [-1,1]){
  const x=side*.2135,holes=[];for(let j=0;j<5;j++)holes.push([-.106, -.068+j*.009,.107,.0045]);
  sheet('Upper cover side with genuine recessed vent slits '+side,'vent',high,[x,1.348,0],.434,.352,.008,holes,'cream','x');
  box('Upper side recessed blind vent backing '+side,'vent',high,[side*.2035,1.298,.106],[.010,.069,.127],'deep');
  box('Upper side blind backing seated folded return '+side,'lid',high,[side*.208,1.266,.106],[.010,.005,.127],'seam');
  label('Upper side photographed Oxford identity '+side,'identity',high,[side*.218,1.418,0],.403,.091,['OXFORD','INSTRUMENTS'],'#f0eee8','#23334c','x').rotation.y=side*Math.PI/2;
  for(const y of [1.239,1.315])label('Upper side passive caution identification '+side+':'+y,'identity',high,[side*.218,y,-.102],.106,.024,['CAUTION'],'#32383b','#e9d9a6','x').rotation.y=side*Math.PI/2;
 }
 box('Upper equipment top cream closure','lid',high,[0,1.523,0],[.435,.008,.450],'white',.002);
 label('Upper front photographed rectangular dark navy band','identity',high,[0,1.422,.2252],.414,.115,['OXFORD','INSTRUMENTS'],'#f0eee8','#23334c');
 label('Upper front photograph model name','identity',high,[0,1.348,.2252],.260,.032,['PlasmaPro 80 RIE-PE'],'#32383b','#d7d8d2');
 box('Upper narrow red front documentary accent','identity',high,[0,1.325,.2255],[.412,.002,.001],'red');
 for(const m of [front,lowerRear,roof,upperFront,upperBack])m.userData.action='lid';
 // Distinct external left workstation corresponding to installed NIST photo. No live equipment software.
 const table=group('Independent left stainless worktable',root,[-1.020,0,.015]);
 const work=box('Independent stainless worktop','workstation',table,[0,.842,0],[.620,.038,.660],'steel',.004);
 for(const x of [-.272,.272])for(const z of [-.284,.284]){
  const leg=box('Stainless workstation tubular support '+x+':'+z,'workstation',table,[x,.4175,z],[.039,.811,.039],'steel',.001);
  const foot=disk('Seated workstation leveling foot '+x+':'+z,'workstation',table,[x,.006,z],.026,.012,'rubber');support(foot,leg);support(leg,work);
 }
 for(const x of [-.272,.272])box('Stainless worktable side cross brace '+x,'workstation',table,[x,.195,0],[.026,.026,.568],'steel',.001);
 box('Stainless worktable rear horizontal brace','workstation',table,[0,.195,-.284],[.544,.026,.026],'steel',.001);
 const monitorBase=box('Independent monitor foot on worktop','workstation',table,[0,.871,-.14],[.210,.020,.165],'black',.004);support(monitorBase,work);
 const monitorStem=box('Passive monitor support neck','workstation',table,[0,.964,-.196],[.052,.166,.046],'black',.004);support(monitorStem,monitorBase);
 const panel=box('Independent inert monitor housing','workstation',table,[0,1.125,-.17],[.405,.256,.035],'deep',.006);
 box('Recessed monitor blue-gray inactive glass','workstation',table,[0,1.125,-.150],[.375,.222,.005],'screen',.003);
 label('Inactive monitor documentary legend','workstation',table,[0,1.125,-.1473],.235,.045,['DOCUMENTARY','NO LIVE CONTROL'],'#d6dde0','#233949');
 const keyboard=box('Independent keyboard enclosure seated on desk','workstation',table,[-.040,.875,.152],[.388,.028,.143],'black',.002);support(keyboard,work);
 for(let r=0;r<5;r++)for(let c=0;c<15;c++){const x=-.212+c*.0247,z=.096+r*.028;box('Passive unpowered keyboard relief '+r+':'+c,'workstation',table,[x,.8915,z],[.021,.008,.023],'deep',.001)}
 const mouse=box('Independent inert mouse body','workstation',table,[.246,.873,.156],[.071,.024,.109],'black',.006);support(mouse,work);
 box('Passive mouse split relief','workstation',table,[.246,.8852,.178],[.0015,.0004,.046],'seam');
 function paint(){for(const o of labels){const a=o.userData.label,c=document.createElement('canvas');c.width=640;c.height=Math.round(640*a.h/a.w);const g=c.getContext('2d');g.fillStyle=a.bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=a.ink;g.textAlign='center';g.textBaseline='middle';let n=Math.floor(.78*c.height/a.lines.length);for(;n>=6;n--){g.font='700 '+n+'px "Twentieth Century"';if(a.lines.every(x=>g.measureText(x).width<=.91*c.width))break}g.font='700 '+n+'px "Twentieth Century"';for(let i=0;i<a.lines.length;i++)g.fillText(a.lines[i],c.width/2,c.height*(i+.5)/a.lines.length);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;o.material=new T.MeshBasicMaterial({name:'documentary source physical legend',map:tex});}}
 function apply(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.lid)||p.lid<0||p.lid>1)throw Error('Invalid dry documentary pose');const d=lidPose(p.lid);hoist.position.y=d.lift;hoist.rotation.y=d.angle;root.updateMatrixWorld(true)}
 apply(zero);return {root,owners,parts,labels,glazing,cab,deck,stage,lower,wafer,fixedHoist,sleeve,movingRod,hoist,lid,chamberWall,movingSeal,fixedSeal,upper,table,supports,apply,paint}
}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let q=h.object,visible=true;while(q){if(!q.visible){visible=false;break}if(q===root)break;q=q.parent}if(visible&&q===root)return h}return null}
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!(doc&&root&&parent&&section&&frame&&canvas&&label&&root.tagName==='ARTICLE'&&section.tagName==='SECTION'&&frame.tagName==='DIV'&&canvas.tagName==='CANVAS'&&label.tagName==='SPAN'&&root.id==='rie-doc-root'&&section.id==='rie-doc-section'&&frame.id==='rie-doc-frame'&&canvas.id==='rie-doc-canvas'&&label.id==='rie-doc-label'&&root.parentElement===parent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame&&[root,parent,section,frame,canvas,label].every(x=>x.ownerDocument===doc&&x.isConnected&&x.getRootNode()===doc)&&[root,section,frame,canvas,label].every(x=>doc.getElementById(x.id)===x));}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==6)return false;const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',views:'DIV',status:'P',part:'P'};for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='rie-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(views,v.dataset.view)&&v.id==='rie-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(views).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;}
