// Oxford Plasmalab 80 Plus documentary physical representation; metres.
// Nominal family envelope and electrode diameter from the OEM documents below.
// Unmeasured individual details are authoring approximations; no machine or process control.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const SOURCE=Object.freeze({
 manual:'https://www.nanofab.utah.edu/wp-content/uploads/2022/10/Oxford-80-Manual.pdf#page=167',
 brochure:'https://www.nanofab.utah.edu/wp-content/uploads/2022/10/plas_80.pdf.pdf',
 tamu:'https://aggiefab.tamu.edu/wp-content/uploads/2020/04/Equipment-Spec-Oxford-PECVD-Plasmalab-80Plus.pdf#page=6',
 facility:'https://indico.cern.ch/event/176828/contributions/1442743/attachments/230195/322092/prezentacja_Aachen.pdf#page=3',
 listing:'https://aggiefab.tamu.edu/equipment/oxford-plasmalab80plus-pecvd/'
});
export const PINS=Object.freeze({direct:Object.freeze({url:'/equipment/03-07/oxford80plus.glb',bytes:406308,sha:'d8409465388e07fbb05accdbe5b7ff6c2773dd5b08716e2df186060f0f2d48ca'}),history:Object.freeze({url:'/simulations/crystal-palace/working-models/03-07.glb.gz',bytes:82403,sha:'6b7d6b1357e923e6c3a0c24f97e496a88eaab71720cd67fff10f21ab626b3475',rawBytes:134792,rawSha:'d5cc21a2b90ae87b4fcbe492afa837319c680c2bac013fd5152409422e4ad329'})});
export const MODEL=Object.freeze({width:.58,depth:.79,cabinetTop:1.145,closedHeight:1.43,electrodeDiameter:.24,cx:-.024,cz:.096,lift:.20,stageTop:1.195,illustrativeDummyDiameter:.12});
const matdef={steel:[0xaeb6b8,.39,.77],bright:[0xd2d9dc,.3,.82],edge:[0x737f83,.48,.65],dark:[0x273236,.65,.15],black:[0x161c20,.79,.05],rubber:[0x25282a,.93,.02],blue:[0x1452a5,.44,.22],blueDark:[0x123e77,.53,.18],panel:[0xd0d4d3,.58,.27],ink:[0x184677,.64,.03],red:[0xb52228,.45,.12],yellow:[0xe5b32b,.54,.06],white:[0xe5ded1,.72,.05],screen:[0x192931,.33,.08],green:[0x3e8272,.61,.09],brown:[0x9e6d4b,.48,.24],bronze:[0xa6a99c,.36,.57]};
export const views=Object.freeze({
 overview:{p:[2.3,1.88,3.0],t:[.27,.78,.01],span:1.90},
 front:{p:[.27,.80,3],t:[.27,.8,0],span:1.83},
 side:{p:[-3,1.02,.08],t:[0,.8,0],span:1.80},
 rear:{p:[-.55,1.25,-2.9],t:[.22,.78,0],span:1.90},
 chamber:{p:[.62,1.69,1.07],t:[-.024,1.28,.067],span:.85},
 platen:{p:[.28,1.71,.81],t:[-.024,1.20,.096],span:.46},
 underside:{p:[.2,1.06,.73],t:[-.024,1.365,.06],span:.54},
 lift:{p:[-.74,1.58,.03],t:[-.11,1.28,-.10],span:.74},
 controls:{p:[.18,1.66,1.6],t:[0,1.10,.34],span:.69},
 terminal:{p:[1.42,1.53,1.79],t:[.59,.93,.04],span:1.14},
 low:{p:[.96,.28,1.24],t:[.22,.22,0],span:1.30},
 rearDetail:{p:[-.18,1.06,-1.50],t:[0,.70,-.39],span:1.05}
});
export const descriptions=Object.freeze({
 cabinet:'Nominal 580 × 790 mm family cabinet. Stainless exterior, panel seams, hardware and side perforations are photo-informed; individual dimensions are inferred.',
 castors:'OEM drawings show wheels and stabilizing feet; passive illustrative mechanical mounts are seated to the cabinet.',
 hood:'Blue upper chamber hood and steel lower skirt are visible in original facility photographs. Only dry documentary translation is illustrated, not a real hoist command.',
 hoist:'The source describes a vertical hoist. Representative paired supports and translating overlap retain geometric attachment; actual mechanism and travel are unmeasured.',
 skirt:'Visible metallic upper chamber collar and lower annular landing surround. Internal construction is not certified.',
 platen:'OEM family lower electrode diameter 240 mm; source-photo aluminum disk, surrounding support and lower rim. No heating, vacuum or plasma is represented.',
 upper:'Representative smooth circular upper face based on source photographs; no gas holes, process internals, setting, or effective electrode geometry is modeled.',
 witness:'Exact legacy 120 mm dummy mesh cloned from the unchanged original, seated on the independent illustrative lower disk. It is not a wafer or measurement.',
 controls:'The real panel silhouette has blue round pushbuttons, a black selector, and red emergency hardware. These are inert geometry, with no operational mappings or safety behavior.',
 labels:'Source-observed manufacturer and model words, independently typeset. Warning plates are generic visual relief, not copied certification or actual instructions.',
 rear:'Typical family rear-panel arrangement from OEM drawing 2-2: blind collar, upper panel/intake, circular grille silhouettes, capped unassigned visual components. No connection names or routing.',
 cable:'Representative external protective jacket visible on family photographs; curved surface endpoints remain seated during documentary lift, with no functional connectivity.',
 monitor:'Facility photograph shows a side terminal. Blank display bezel, stand and seated rear cable are inferred physical details; no control software is represented.',
 keyboard:'Representative separated keyboard, mouse and work surface based on facility photograph. All keys are passive.'
});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid Oxford dry view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q;}
export function pickVisible(ray,root){const hit=ray.intersectObject(root,true).find(h=>{let o=h.object;while(o){if(!o.visible)return false;o=o.parent}return !h.object.userData.noRay});return hit||null;}
export function createPhysical(donor){
 if(!donor?.isMesh)throw Error('Exact original dummy mesh absent');
 const mats=Object.fromEntries(Object.entries(matdef).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const root=new T.Group();root.name='Oxford80Plus photo-informed dry enclosure';const owners=new Map(),parts=[],labels=[];
 const {cx,cz}=MODEL;
 function group(n,p=root,at=[0,0,0]){const g=new T.Group();g.name=n;g.position.fromArray(at);p.add(g);return g}
 function mesh(n,k,g,p,at=[0,0,0],mat='steel'){const o=new T.Mesh(g,mats[mat]);o.name=n;o.position.fromArray(at);o.userData.part=k;p.add(o);owners.set(o,k);parts.push(o);return o}
 function box(n,k,p,at,s,mat='steel',r=0){return mesh(n,k,r?new RoundedBoxGeometry(...s,2,Math.min(r,...s.map(x=>x*.45))):new T.BoxGeometry(...s),p,at,mat)}
 function disk(n,k,p,at,r,h,mat='steel',axis='y',seg=64,r2=r){const o=mesh(n,k,new T.CylinderGeometry(r2,r,h,seg),p,at,mat);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=-Math.PI/2;return o}
 function ring(n,k,p,at,ro,ri,h,mat='steel',axis='y',seg=64){const s=new T.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);const hole=new T.Path();hole.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(hole);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:seg});g.translate(0,0,-h/2);const o=mesh(n,k,g,p,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function rod(n,k,p,a,b,r,mat='steel',r2=r,seg=48){const va=new T.Vector3(...a),vb=new T.Vector3(...b),v=vb.clone().sub(va),o=mesh(n,k,new T.CylinderGeometry(r2,r,v.length(),seg),p,va.clone().add(vb).multiplyScalar(.5).toArray(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function screw(n,k,p,at,axis='z',r=.003){return disk(n,k,p,at,r,.0035,'bright',axis,8)}
 function plate(n,k,p,at,w,h,th,holes,mat='steel',axis='z'){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();for(const q of holes){const hole=new T.Path();if(q.length===3)hole.absarc(q[0],q[1],q[2],0,Math.PI*2,true);else{const [x,y,a,b]=q;hole.moveTo(x-a/2,y-b/2);hole.lineTo(x-a/2,y+b/2);hole.lineTo(x+a/2,y+b/2);hole.lineTo(x+a/2,y-b/2);hole.closePath()}s.holes.push(hole)}const g=new T.ExtrudeGeometry(s,{depth:th,bevelEnabled:false,curveSegments:10});g.translate(0,0,-th/2);const o=mesh(n,k,g,p,at,mat);if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=-Math.PI/2;return o}
 function label(n,p,at,w,h,lines,ink='#183d69',background=null,align='center'){const o=mesh(n,'labels',new T.PlaneGeometry(w,h),p,at,'ink');o.material=new T.MeshBasicMaterial({name:'physical label',color:0x184677,transparent:true,depthWrite:false});o.userData.documentaryLabel={lines,w,h,ink,background,align};labels.push(o);return o}
 const cab=group('Stainless cabinet shell');
 // Closed panel skins enclose the unknown interior; not a solid obstructing the visible hoist.
 box('Lower structural base','cabinet',cab,[0,.091,0],[.568,.022,.772],'edge',.006);
 box('Front panel inner support','cabinet',cab,[0,.574,.383],[.541,.950,.008],'edge',.002);
 box('Front removable stainless door','cabinet',cab,[0,.571,.390],[.548,.952,.009],'steel',.004);
 for(const x of [-.276,.276])box('Front upright hem '+x,'cabinet',cab,[x,.569,.385],[.018,.967,.018],'bright',.0025);
 box('Front seam upper cross member','cabinet',cab,[0,1.054,.386],[.57,.014,.017],'edge',.002);
 box('Front foot trim','cabinet',cab,[0,.101,.386],[.57,.014,.017],'edge',.002);
 for(const y of [.195,.507,.884]){box('Inset left door hinge '+y,'cabinet',cab,[-.271,y,.397],[.018,.043,.007],'dark',.002);disk('Door hinge pin '+y,'cabinet',cab,[-.271,y,.402],.0038,.041,'steel')}
 disk('Recessed door latch bezel','cabinet',cab,[.235,.629,.395],.012,.007,'edge','z',32);disk('Blind black door latch','cabinet',cab,[.235,.629,.400],.009,.005,'black','z',24);box('Latch relief','cabinet',cab,[.235,.629,.403],[.010,.003,.003],'edge',.001);
 const sideHoles=[];for(let i=0;i<16;i++)for(let j=0;j<8;j++)sideHoles.push([-.19+i*.024,-.365+j*.014,.0038]);
 for(const x of [-.285,.285]){
  plate('Perforated removable side skin '+x,'cabinet',cab,[x,.581,0],.748,.959,.008,sideHoles,'steel','x');
  box('Recessed dark side air backing '+x,'cabinet',cab,[Math.sign(x)*.273,.265,0],[.005,.24,.57],'black',.001);
  for(const y of [.151,.379])box('Hidden seated side air backing mount '+x+'/'+y,'cabinet',cab,[Math.sign(x)*.278,y,0],[.009,.018,.50],'edge',.001);
  for(const y of [.122,.331,.565,.800,1.04])for(const z of [-.352,.352])screw('Side face captive screw '+x+'/'+y+'/'+z,'cabinet',cab,[Math.sign(x)*.29,y,z],'x',.0028);
  for(const z of [-.374,.374])box('Side structural upright '+x+'/'+z,'cabinet',cab,[Math.sign(x)*.27,.58,z],[.022,.965,.02],'edge',.002);
  box('Upper side shell closure '+x,'cabinet',cab,[Math.sign(x)*.283,1.092,-.044],[.010,.086,.702],'steel',.002);
 }
 // A separate sloped fascia closes the cabinet front. Solid wedge end caps follow its silhouette.
 const fascia=group('Sloped front stainless controls',cab,[0,1.097,.349]);fascia.rotation.x=-.82;
 box('Sloped steel console substrate','controls',fascia,[0,0,0],[.574,.116,.023],'edge',.003);
 box('Physical front pale control panel','controls',fascia,[0,0,.013],[.55,.092,.005],'panel',.002);
 box('Thin upper blue panel rule','controls',fascia,[0,.039,.016],[.536,.0025,.0025],'ink');
 box('Thin lower blue panel rule','controls',fascia,[0,-.039,.016],[.536,.0025,.0025],'ink');
 for(const x of [-.236,.236]){disk('Blue pushbutton metal bezel '+x,'controls',fascia,[x,0,.020],.015,.009,'bright','z');disk('Blue passive pushbutton '+x,'controls',fascia,[x,0,.026],.011,.008,'blue','z');}
 disk('Black selector chrome ring','controls',fascia,[-.158,0,.020],.013,.009,'bright','z');disk('Black passive selector','controls',fascia,[-.158,0,.028],.010,.011,'black','z');box('Selector silver pointer','controls',fascia,[-.158,.004,.034],[.0025,.010,.0025],'bright');
 disk('Red hardware yellow contrast base','controls',fascia,[.047,0,.020],.023,.009,'yellow','z');
 disk('Red hardware mounting neck','controls',fascia,[.047,0,.028],.012,.014,'dark','z');
 disk('Red mushroom relief','controls',fascia,[.047,0,.040],.018,.014,'red','z',48);
 for(let i=0;i<3;i++){const x=.12+i*.020;disk('Small indicator metallic rim '+i,'controls',fascia,[x,.016,.019],.0048,.007,'edge','z',24);disk('Inactive indicator lens '+i,'controls',fascia,[x,.016,.023],.003,.004,i===1?'green':'yellow','z',24)}
 for(const x of [-.268,.268])for(const y of [-.035,.035])screw('Sloped plate screw '+x+'/'+y,'controls',fascia,[x,y,.018],'z',.0027);
 for(const x of [-.282,.282]){
  const s=new T.Shape();s.moveTo(-.292,1.060);s.lineTo(-.392,1.060);s.lineTo(-.392,1.074);s.lineTo(-.306,1.137);s.lineTo(-.292,1.137);s.closePath();const g=new T.ExtrudeGeometry(s,{depth:.012,bevelEnabled:false});g.translate(0,0,-.006);const o=mesh('Sloped fascia end cheek '+x,'cabinet',g,cab,[x,0,0],'steel');o.rotation.y=Math.PI/2;
 }
 // Deck has actual circular shaft bores; outer all-round hem and stage seat.
 const deckHoles=[[-.194,.160,.023],[.194,.160,.023]];
 plate('Upper stainless work deck, shaft bores','cabinet',cab,[0,1.136,-.044],.58,.702,.018,deckHoles,'steel','y');
 for(const x of [-.281,.281])box('Deck side hem '+x,'cabinet',cab,[Math.sign(x)*.280,1.124,-.044],[.018,.026,.700],'bright',.002);
 box('Deck back hem','cabinet',cab,[0,1.123,-.386],[.567,.025,.016],'bright',.002);
 // Manufacturer text independently typeset on seated opaque plaques, not copied logos.
 const logoPlate=box('Manufacturer dark blue badge body','labels',cab,[-.089,.987,.395],[.171,.050,.004],'ink',.001);
 label('Manufacturer observed words',cab,[-.089,.987,.3972],.162,.044,['OXFORD','INSTRUMENTS'],'#e6e4de','#184677');
 label('Model observed words',cab,[-.049,.937,.3947],.247,.037,['Plasmalab 80Plus'],'#183d69');
 // Native rear detail: source-family rear arrangement, blind silhouettes only.
 const rear=group('Documentary rear service faces',cab);
 box('Rear closed backing skin','rear',rear,[0,.580,-.388],[.558,.958,.010],'edge',.002);
 box('Rear upper shell closure','rear',rear,[0,1.092,-.388],[.558,.086,.010],'steel',.002);
 box('Upper rear removable plate','rear',rear,[-.095,.904,-.396],[.343,.271,.010],'steel',.002);
 box('Bottom removable rear panel','rear',rear,[0,.302,-.396],[.524,.316,.010],'steel',.003);
 for(const x of [-.242,.242])for(const y of [.152,.454,.752,1.040])screw('Rear fastener '+x+'/'+y,'rear',rear,[x,y,(y===.752||x===.242&&y===1.040)?-.394:-.400],'z',.003);
 const vholes=[];for(let i=0;i<15;i++)for(let j=0;j<4;j++)vholes.push([-.113+i*.016,-.018+j*.012,.0036]);
 plate('Rear upper air-intake perforated face','rear',rear,[-.092,.752,-.401],.255,.065,.005,vholes,'steel');
 box('Rear intake blind dark backing','rear',rear,[-.092,.752,-.395],[.255,.065,.005],'black');
 ring('Rear collar mounting flange','rear',rear,[.172,1.017,-.395],.064,.048,.010,'edge','z');
 ring('Observed 100 mm rear collar exterior','rear',rear,[.172,1.017,-.415],.057,.050,.038,'steel','z');
 disk('Blind collar dark interior','rear',rear,[.172,1.017,-.396],.050,.005,'black','z');
 for(const x of [-.142,.142]){
  disk('Circular rear grille blind backing '+x,'rear',rear,[x,.605,-.394],.071,.010,'black','z');
  ring('Circular rear grille retaining flange '+x,'rear',rear,[x,.605,-.403],.073,.060,.012,'edge','z');
  for(let j=-4;j<=4;j++){const y=j*.011;const width=2*Math.sqrt(.061*.061-y*y);box('Retained grille slat '+x+'/'+j,'rear',rear,[x,.605+y,-.409],[width,.004,.004],'bright',.0008)}
  for(const dx of [-.034,.034])for(const dy of [-.034,.034])screw('Circular grille perimeter screw '+x+'/'+dx+'/'+dy,'rear',rear,[x+dx,.605+dy,-.406],'z',.0025)
 }
 for(let i=0;i<8;i++){const x=-.204+i*.049;disk('Unassigned capped rear relief '+i,'rear',rear,[x,.685,-.398],.009,.013,'edge','z',24);disk('Blind center rear relief '+i,'rear',rear,[x,.685,-.406],.005,.005,'black','z',22)}
 for(let i=0;i<4;i++){const x=-.172+i*.078;box('Unassigned low rear blank '+i,'rear',rear,[x,.168,-.403],[.036,.024,.011],'black',.003);for(const dx of [-.015,.015])screw('Low blank fixing '+i+'/'+dx,'rear',rear,[x+dx,.168,-.409],'z',.002)}
 // Cabinet wheels and stabilizing feet: true base/axle/wheel support.
 for(const x of [-.230,.230])for(const z of [-.320,.320]){
  box('Caster top plate '+x+'/'+z,'castors',cab,[x,.077,z],[.052,.014,.056],'edge',.002);
  for(const dx of [-.020,.020])box('Caster fork '+x+'/'+z+'/'+dx,'castors',cab,[x+dx,.049,z],[.008,.052,.047],'steel',.002);
  disk('Caster axle '+x+'/'+z,'castors',cab,[x,.033,z],.005,.051,'bright','x',32);
  disk('Caster rubber tread '+x+'/'+z,'castors',cab,[x,.033,z],.033,.033,'rubber','x',64);
  for(const dx of [-.018,.018])disk('Caster hub '+x+'/'+z+'/'+dx,'castors',cab,[x+dx,.033,z],.019,.005,'edge','x',32);
  disk('Stabilizer pad '+x+'/'+z,'castors',cab,[x+Math.sign(x)*.043,.008,z],.013,.016,'rubber');
  disk('Stabilizer stem '+x+'/'+z,'castors',cab,[x+Math.sign(x)*.043,.048,z],.006,.070,'steel');
 }
 // Circular landing ring, genuine open annulus, lower electrode and central support.
 const stage=group('Fixed lower circular electrode display',root,[cx,0,cz]);
 ring('Lower outer landing flange','skirt',stage,[0,1.154,0],.173,.138,.019,'bright');
 ring('Recessed dark annular landing','skirt',stage,[0,1.168,0],.166,.150,.010,'dark');
 ring('Outer seating ring','skirt',stage,[0,1.1735,0],.169,.161,.007,'steel');
 disk('Lower blind well floor','platen',stage,[0,1.148,0],.138,.008,'edge');
 disk('Visible lower disk support stem','platen',stage,[0,1.1665,0],.072,.037,'steel');
 for(let i=0;i<4;i++){const a=i*Math.PI/2+.3;disk('Lower disk bearing post '+i,'platen',stage,[.09*Math.cos(a),1.165,.09*Math.sin(a)],.007,.030,'bright', 'y',32)}
 disk('Nominal 240 mm circular lower disk','platen',stage,[0,1.184,0],.120,.022,'bright','y',128);
 ring('Lower disk machined side sleeve','platen',stage,[0,1.183,0],.1202,.1188,.011,'steel','y',96);
 // Exact original documentary dummy geometry and materials, unchanged source subtree.
 const dummy=donor.clone();dummy.geometry=donor.geometry;dummy.material=donor.material.clone();dummy.name='Exact original 120 mm dummy witness';dummy.position.set(0,0,0);dummy.userData={part:'witness'};stage.add(dummy);dummy.updateMatrixWorld(true);
 const bb=new T.Box3().setFromObject(dummy);dummy.position.y=MODEL.stageTop-bb.min.y;owners.set(dummy,'witness');parts.push(dummy);
 const hood=group('Dry vertical translating upper chamber');
 box('Blue upper housing shell','hood',hood,[cx,1.338,cz-.008],[.438,.184,.438],'blue',.018);
 box('Blue rear upper seam rail','hood',hood,[cx,1.348,cz-.224],[.420,.143,.009],'blueDark',.004);
 // Chamber landing skirt is a real annulus, not a drawn disk.
 ring('Upper circular mating skirt','skirt',hood,[cx,1.198,cz],.169,.147,.042,'steel');
 ring('Upper concentric annular edge','skirt',hood,[cx,1.220,cz],.172,.148,.019,'bright');
 disk('Upper chamber smooth blind circular face','upper',hood,[cx,1.233,cz],.143,.030,'bright','y',128);
 box('Upper collar rectangular skirt fascia','skirt',hood,[cx,1.235,cz+.202],[.427,.054,.020],'steel',.004);
 for(const x of [-.186,.186])box('Upper collar side skirt '+x,'skirt',hood,[cx+x,1.237,cz],[.047,.052,.417],'steel',.004);
 disk('Visible centered blind viewport rim','skirt',hood,[cx+.008,1.236,cz+.214],.016,.009,'bright','z',40);
 disk('Dark blind viewport relief','skirt',hood,[cx+.008,1.236,cz+.220],.011,.006,'dark','z',40);
 for(const x of [cx-.122,cx+.122]){
  box('Upper source-observed yellow warning plate '+x,'labels',hood,[x,1.236,cz+.213],[.053,.027,.003],'yellow',.001);
  label('Generic warning contrast '+x,hood,[x,1.236,cz+.2147],.046,.022,['!'],'#27231d','#e5b32b');
 }
 for(const x of [cx-.194,cx+.194])for(const y of [1.224,1.252])screw('Upper front skirt fixing '+x+'/'+y,'skirt',hood,[x,y,cz+.2135],'z',.0028);
 // Inset side vent with independently separated vent cover openings.
 const hh=[];for(let i=0;i<7;i++)for(let j=0;j<6;j++)hh.push([-.025+i*.008,-.020+j*.008,.0024]);
 box('Upper side vent recessed backing mount','hood',hood,[cx-.220,1.341,cz-.037],[.008,.060,.067],'dark',.002);
 plate('Upper side vent perforated grille','hood',hood,[cx-.225,1.341,cz-.037],.067,.060,.004,hh,'blueDark','x');
 for(const x of [-.194,.194]){
  // Fixed sleeve spans deck; translating shaft remains engaged even at full dry opening.
  ring('Hoist deck bore support flange '+x,'hoist',root,[x,1.144,-.204],.030,.018,.018,'steel');
  ring('Fixed guide sleeve '+x,'hoist',root,[x,1.198,-.204],.021,.014,.116,'steel');
  ring('Guide bronze bearing rim '+x,'hoist',root,[x,1.257,-.204],.019,.014,.006,'bronze');
  disk('Translating guide shaft '+x,'hoist',hood,[x,1.166,-.204],.012,.340,'bright');
  box('Moving hoist upper support saddle '+x,'hoist',hood,[x,1.326,-.159],[.041,.040,.116],'edge',.004);
  for(const a of [-.012,.012])screw('Hoist saddle fastening '+x+'/'+a,'hoist',hood,[x+a,1.346,-.204],'y',.0028)
 }
 // A source-observed exterior jacket, no real system connectivity or routing claim.
 const cable=group('Exterior flexible jacket',root);
 box('Fixed cable jacket gland mount','cable',root,[-.252,1.149,-.285],[.036,.014,.036],'edge',.003);
 disk('Fixed jacket gland','cable',root,[-.252,1.164,-.285],.012,.022,'rubber');
 box('Moving jacket end mount','cable',hood,[-.247,1.341,-.118],[.020,.037,.032],'edge',.003);
 disk('Moving jacket end sleeve','cable',hood,[-.260,1.341,-.118],.009,.022,'rubber','x');
 function jacket(f){const y=1.341+MODEL.lift*f;const pts=[[-.252,1.175,-.285],[-.267,1.205,-.283],[-.276,1.24+f*.10,-.25],[-.278,y-.047,-.18],[-.272,y,-.118],[-.261,y,-.118]].map(v=>new T.Vector3(...v));return new T.TubeGeometry(new T.CatmullRomCurve3(pts,false,'centripetal'),48,.0055,12,false)}
 const flexible=mesh('Seated exterior flexible jacket','cable',jacket(0),cable,[0,0,0],'rubber');
 // Separate illustrative terminal, anchored to floor; blank display and passive keyboard.
 const console=group('Separate documentary terminal',root,[.576,0,-.025]);
 for(const [x,z]of [[-.17,-.13],[.17,-.13],[-.17,.13],[.17,.13]]){
  rod('Terminal base rail '+x+'/'+z,'monitor',console,[0,.057,0],[x,.057,z],.018,'edge',.018,24);
  box('Terminal caster stem '+x+'/'+z,'monitor',console,[x,.044,z],[.027,.029,.027],'steel',.002);
  disk('Terminal caster '+x+'/'+z,'monitor',console,[x,.026,z],.026,.020,'rubber','x',40);
  disk('Terminal caster hub '+x+'/'+z,'monitor',console,[x,.026,z],.012,.023,'edge','x',24);
 }
 disk('Terminal central base mount','monitor',console,[0,.078,0],.041,.044,'steel');
 box('Terminal vertical stand','monitor',console,[0,.506,0],[.055,.856,.055],'edge',.005);
 box('Terminal worktop underside mount','monitor',console,[0,.926,.032],[.216,.035,.248],'edge',.004);
 box('Terminal worktop','keyboard',console,[0,.954,.073],[.454,.026,.438],'panel',.010);
 box('Monitor stand foot','monitor',console,[0,.9745,-.068],[.205,.017,.136],'black',.005);
 box('Monitor upright rear support','monitor',console,[0,1.050,-.075],[.038,.142,.036],'dark',.004);
 box('Monitor attachment bracket','monitor',console,[0,1.130,-.078],[.098,.096,.020],'edge',.004);
 box('Monitor dark rear case','monitor',console,[0,1.136,-.046],[.361,.252,.049],'dark',.008);
 box('Monitor matte bezel','monitor',console,[0,1.136,-.019],[.36,.252,.014],'black',.005);
 box('Monitor blank screen face','monitor',console,[0,1.143,-.010],[.330,.214,.005],'screen',.003);
 for(let i=0;i<10;i++)box('Monitor rear ventilation recess '+i,'monitor',console,[-.115+i*.025,1.221,-.071],[.012,.006,.004],'black',.001);
 const keys=group('Passive keyboard housing',console,[-.034,.976,.149]);
 box('Keyboard enclosing tray','keyboard',keys,[0,0,0],[.306,.014,.115],'dark',.004);
 for(const x of [-.122,.122])for(const z of [-.043,.043])disk('Keyboard rubber support pad '+x+'/'+z,'keyboard',keys,[x,-.0075,z],.007,.005,'rubber','y',32);
 for(let row=0;row<5;row++)for(let col=0;col<14;col++)if(row!==4||col<4||col>9)box('Keyboard passive key '+row+'/'+col,'keyboard',keys,[-.139+col*.0214,.009,-.044+row*.022],[.016,.006,.016],row===0?'edge':'black',.0018);
 box('Keyboard spacebar','keyboard',keys,[0,.009,.044],[.12,.006,.016],'edge',.0016);
 box('Passive mouse body','keyboard',console,[.163,.984,.177],[.048,.034,.079],'dark',.013);
 box('Mouse center seam','keyboard',console,[.163,1.001,.193],[.0018,.003,.032],'black',.0008);
 const cord=[[-.065,1.05,-.078],[-.075,1.0,-.107],[-.06,.935,-.112],[-.04,.895,-.064],[-.030,.858,-.029]].map(v=>new T.Vector3(...v));
 mesh('Terminal protective cable jacket','monitor',new T.TubeGeometry(new T.CatmullRomCurve3(cord),24,.0032,10,false),console,[0,0,0],'rubber');
 box('Terminal rear cable entry seat','monitor',console,[-.065,1.05,-.074],[.019,.016,.010],'dark',.002);
 box('Terminal column cable entry relief','monitor',console,[-.028,.858,-.028],[.011,.016,.014],'black',.002);
 function paint(){if(typeof document==='undefined')return;for(const o of labels){const d=o.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(32,Math.round(d.w*8000));c.height=Math.max(24,Math.round(d.h*8000));const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);if(d.background){ctx.fillStyle=d.background;ctx.fillRect(0,0,c.width,c.height)}ctx.fillStyle=d.ink;ctx.textAlign=d.align;ctx.textBaseline='middle';ctx.font='700 '+Math.round(c.height/(d.lines.length*1.35))+'px "Twentieth Century", sans-serif';for(let i=0;i<d.lines.length;i++)ctx.fillText(d.lines[i],c.width/2,(i+.5)*c.height/d.lines.length,c.width*.93);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;o.material.map=tex;o.material.color.setHex(0xffffff);o.material.needsUpdate=true}}
 let current=0;
 function apply(pose){if(!pose||!Number.isFinite(pose.lid)||pose.lid<0||pose.lid>1)throw Error('Invalid illustrative Oxford pose');const f=pose.lid;hood.position.y=MODEL.lift*f;if(f!==current){flexible.geometry.dispose();flexible.geometry=jacket(f);current=f}root.updateMatrixWorld(true)}
 apply({lid:0});
 return {root,parts,owners,labels,hood,stage,dummy,flexible,apply,paint};
}
