// MLA 150 photo-informed dry documentary reconstruction; metres.
// Installed NIST autoloader enclosure from exact archived NIST photo; family interior
// structure from OEM Guide figs 5–10. Unknown closed internals deliberately absent.
// Neither layout, dry stage displacements, sample nor controls are machine operating data.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/02-03/mla150.gltf',bytes:37923,sha:'57363bb6f0bbf568e562097d5c21489ffa6e20ed289972f981ac51b3d27594f4'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/02-03.glb.gz',bytes:84033,sha:'7b7b2114a078e2a01bedd760674bd2427991bdef4ccfe23d45fbe838c649235b',rawBytes:232864,rawSha:'b6d1f0fb9f39c4ee5943a7c69a60003dacacd66ffaf5e7150a657640af04ec21'}),
 photo:Object.freeze({url:'/equipment-reference/crystal-palace/02-03-mla150-autoloader-nist.webp',bytes:79118,sha:'932128f0467ace7e3a3000bb39b7d060d990b53d20a4842cb16e923467239cee'})});
export const SOURCES=Object.freeze({
 nist:'https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-mla-150-maskless-aligner-autoloader',
 photo:'https://www.nist.gov/image/heidelberg-mla-150-maskless-aligner-autoloader',
 oem:'https://heidelberg-instruments.com/wp-content/uploads/2021/02/Fact-Sheet-MLA150.pdf',
 guide:'https://www.bu.edu/photonics/files/2024/02/User_manual-MLA-150-01613.pdf',
 manualSite:'https://www.nist.gov/laboratories/tools-instruments/nanofab-tool-heidelberg-mla150-maskless-aligner'});
export const METRIC=Object.freeze({width:1.3,height:1.95,depth:1.3,loaderWidth:.62,loaderX:-.972,historyOffsetZ:1.15,chuckOrigin:Object.freeze([-.105,1.137,.095]),waferRadius:.05,waferThickness:.0005,stepX:.065,stepZ:.06});
const poseKeys=['cut','x','z'];export const DEFAULT=Object.freeze({cut:false,x:0,z:0});
export function validPose(p){return !!p&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).length===3&&poseKeys.every(k=>Object.hasOwn(p,k))&&typeof p.cut==='boolean'&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=1&&Math.abs(p.z)<=1}
export const views=Object.freeze({
 overview:{p:[3.15,2.5,4.25],t:[-.04,1.02,0],span:2.65},
 front:{p:[-.02,1.02,4.7],t:[-.02,1.02,0],span:2.40},
 left:{p:[-4.1,1.54,2.6],t:[-.22,1.01,0],span:2.62},
 right:{p:[4.0,1.43,1.5],t:[.12,1.0,0],span:2.65},
 rear:{p:[2.65,1.64,-4.25],t:[-.03,1.02,0],span:2.65},
 chamber:{p:[.46,1.57,2.04],t:[-.02,1.17,.04],span:1.24,cut:true},
 optics:{p:[.31,1.53,1.44],t:[-.05,1.34,.015],span:.72,cut:true},
 stage:{p:[.16,1.51,.99],t:[-.10,1.079,.095],span:.53,cut:true},
 wafer:{p:[.12,1.48,.56],t:[-.105,1.137,.095],span:.25,cut:true},
 loader:{p:[-.72,1.42,1.83],t:[-.972,1.144,.04],span:.79,cut:true},
 controls:{p:[.17,1.09,1.95],t:[.02,.757,.65],span:1.12},
 underside:{p:[.32,.82,1.8],t:[-.03,.60,.02],span:1.35,cut:true},
 workstation:{p:[2.28,1.5,1.8],t:[1.045,1.02,.10],span:1.83}
});
export const descriptions=Object.freeze({
 cabinet:'NIST photo: metallic skin, dark viewing-frame and red lower trim. Main nominal family envelope; external trim and panel divisions estimated.',
 loader:'NIST photographed separate automatic-handling enclosure. Visible support/rack silhouette only; no verified robot, sequence, doors or internal transfer paths.',
 glazing:'Dark amber front viewing panel. Inspection mask only removes visual occlusion; not a representation of physical opening, protection or interlock.',
 controls:'NIST photographed external recessed controls below front window. Actual functions not replicated; passive inspectable hardware.',
 feet:'OEM family photo and guide show casters and adjustable feet. Inferred support dimensions; geometry seats to frame and ground.',
 plate:'OEM Guide Fig. 8: main mass plate on isolation system and aluminum frame; dimensions inferred.',
 isolation:'OEM family vibration isolation pods on structural frame. No actual isolation dynamics modeled.',
 optics:'OEM Guide Fig. 8 closed exposure optics on side support structure; no internal lenses, modulator, beams or operating parameters reconstructed.',
 head:'OEM family downward write-head and camera/interferometer housings. Inferred dimensions and no calibrated optical prescription.',
 stage:'Documented orthogonal stage on main plate. Dry illustrative carriage travel only; no actual travel limits, positioning feedback, or process control.',
 chuck:'Documented exchangeable chuck with mechanical supports and passive visible clamp forms; no actual vacuum or clamp control.',
 wafer:'100 mm dry documentary wafer, one supported NIST specimen size. Thickness and finish illustrative. It stays on the same stage; no auto-loading sequence.',
 panel:'Family source interior operator panel and right side controller. Blank or unlit passive hardware, not actual signal or temperature.',
 workstation:'NIST photograph right stacked monitors, keyboard and rolling rack. Neutral author-created blank panel artwork; not instrument software.',
 rear:'Rear/service surfaces not visible in the NIST photo. Conservative closed shell, no invented utility ports, electronics or connections.',
 labels:'Neutral source identity lettering and generic warning/blank legends, not a copied logo or operating instructions.'
});
export function fit(camera,key,aspect){const q=views[key];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid documentary camera');const h=q.span*Math.max(1,1/aspect),w=h*aspect;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q}
const palette={
 silver:[0xc3c4bf,.36,.55],pale:[0xd9dad4,.32,.44],trim:[0x9da2a1,.27,.72],dark:[0x242828,.56,.18],black:[0x171a1a,.68,.1],rubber:[0x292c2a,.85,.04],glass:[0x4c3520,.24,.05],plate:[0x596065,.57,.3],stone:[0x555958,.63,.21],steel:[0xa4adb0,.29,.79],bright:[0xdce0dc,.24,.78],red:[0xb22632,.43,.18],yellow:[0xc6a13d,.45,.22],green:[0x28583f,.48,.08],amber:[0x88502d,.47,.08],wafer:[0x7d8591,.28,.53],screen:[0x30404d,.34,.15],screenEdge:[0x718797,.44,.13],white:[0xe5e0d0,.52,.09],blue:[0x405c72,.41,.2]
};
// Neutral original block-letter relief, no copied manufacturer emblem. Each glyph
// is a single indexed geometric face mesh (not a stretched texture).
const font={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],'2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],'4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],'6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],'8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],'-':['000','000','000','111','000','000','000'],'!':['1','1','1','1','1','0','1'],' ':['000','000','000','000','000','000','000']
};
export function createPhysical(){
 const mats=Object.fromEntries(Object.entries(palette).map(([n,[color,roughness,metalness]])=>[n,new T.MeshStandardMaterial({name:n,color,roughness,metalness,...(n==='glass'?{transparent:true,opacity:.25,depthWrite:false,side:T.DoubleSide}:{} )})]));
 const root=new T.Group();root.name='MLA150 NIST photo-informed installation';const owners=new Map(),parts=[],cutaways=[],support=[];const glazing=new Set();
 function group(n,p=root){const g=new T.Group();g.name=n;p.add(g);return g}
 function mesh(n,k,p,g,at,mat){const o=new T.Mesh(g,mats[mat]);o.name=n;o.position.set(...at);o.userData.part=k;p.add(o);owners.set(o,k);parts.push(o);if(mat==='glass')glazing.add(o);return o}
 function box(n,k,p,at,size,mat='steel',r=0){return mesh(n,k,p,r?new RoundedBoxGeometry(...size,2,Math.min(r,...size.map(v=>v*.42))):new T.BoxGeometry(...size),at,mat)}
 function disk(n,k,p,at,r,h,mat='steel',axis='y',seg=48){const o=mesh(n,k,p,new T.CylinderGeometry(r,r,h,seg),at,mat);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=-Math.PI/2;return o}
 function rod(n,k,p,a,b,r,mat='steel',r2=r,seg=24){const A=new T.Vector3(...a),B=new T.Vector3(...b),v=B.clone().sub(A);const o=mesh(n,k,p,new T.CylinderGeometry(r2,r,v.length(),seg),A.clone().add(B).multiplyScalar(.5).toArray(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function ring(n,k,p,at,outer,inner,h,mat='steel',axis='y',seg=48){const s=new T.Shape();s.absarc(0,0,outer,0,Math.PI*2,false);const a=new T.Path();a.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(a);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:seg});g.translate(0,0,-h/2);const o=mesh(n,k,p,g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;else if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function screw(n,k,p,at,axis='z',r=.005){const a=disk(n,k,p,at,r,.004,'bright',axis,6);return a}
 function tube(n,k,p,points,r,mat='rubber'){return mesh(n,k,p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(x=>new T.Vector3(...x))),Math.max(32,points.length*8),r,10,false),[0,0,0],mat)}
 function lettering(n,k,p,at,text,height,mat='dark',axis='z'){
  const cells=[];let off=0;for(const c of text){const g=font[c];if(!g)throw Error('Unsupported neutral legend '+c);for(let y=0;y<7;y++)for(let x=0;x<g[y].length;x++)if(g[y][x]==='1')cells.push([off+x,6-y]);off+=g[0].length+1}
  const s=height/7,w=(off-1)*s,v=[],idx=[];for(const [x,y] of cells){const x0=x*s-w/2,y0=y*s-height/2,k=v.length/3;v.push(x0,y0,0,x0+s,y0,0,x0+s,y0+s,0,x0,y0+s,0);idx.push(k,k+1,k+2,k,k+2,k+3)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(idx);g.computeVertexNormals();const o=mesh(n,k,p,g,at,mat);if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=-Math.PI/2;return o
 }
 function hideOnCut(o){cutaways.push(o);return o}
 function contact(a,b,points,axis='y'){support.push({a:a.name,b:b.name,points,axis});}
 function foots(g,xs,zs,under,name){
  for(const x of xs)for(const z of zs){
   const wheel=disk(name+' caster tire '+x+':'+z,'feet',g,[x,.035,z],.035,.022,'rubber','x',40);
   disk(name+' caster hub '+x+':'+z,'feet',g,[x,.035,z],.019,.026,'steel','x',24);
   box(name+' caster fork left '+x+':'+z,'feet',g,[x-.015,.061,z],[.009,.054,.036],'trim',.002);box(name+' caster fork right '+x+':'+z,'feet',g,[x+.015,.061,z],[.009,.054,.036],'trim',.002);
   const stem=disk(name+' caster top swivel '+x+':'+z,'feet',g,[x,.085,z],.026,.016,'steel');contact(stem,under,[[x,.093,z]]);
   const fx=x*.77,fz=z*.73,base=disk(name+' leveling foot pad '+x+':'+z,'feet',g,[fx,.014,fz],.038,.028,'rubber');const st=disk(name+' threaded foot stem '+x+':'+z,'feet',g,[fx,.0605,fz],.012,.065,'steel');contact(base,st,[[fx,.028,fz]]);contact(st,under,[[fx,.093,fz]]);
   for(let j=0;j<5;j++)ring(name+' exposed thread '+x+':'+z+' '+j,'feet',g,[fx,.042+j*.008,fz],.014,.0119,.002,'trim','y',24);
  }
 }
 function shell(cx,w,k,name,main){
  const g=group(name);g.position.x=cx;const W=w/2,Z=.65;
  const under=box(name+' full lower chassis rail',k,g,[0,.117,0],[w,.048,1.30],'trim',.006);foots(g,[-W+.075,W-.075],[-.54,.54],under,name);
  for(const x of [-W+.012,W-.012]){box(name+' full vertical structural stile '+x,k,g,[x,1.039,0],[.024,1.796,1.30],'trim',.005);for(const z of [-.638,.638])box(name+' rounded corner extrusion '+x+':'+z,k,g,[x,1.039,z],[.031,1.796,.032],'pale',.006)}
  // Actual rear-facing return flanges are seated to the structural side stile
  // and the front skin rear plane: no floating mid-height control strip.
  for(const sign of [-1,1])box(name+' structural front return '+sign,k,g,[sign*(W-.037),1.039,.608],[.026,1.796,.016],'trim');
  box(name+' roof',k,g,[0,1.928,0],[w,.044,1.30],'silver',.008);
  box(name+' rear closed panel','rear',g,[0,1.039,-.638],[w-.044,1.796,.024],'silver',.004);
  for(const x of [-W+.026,W-.026])for(const y of [.28,.89,1.50,1.81])for(const z of [-.42,.42])screw(name+' side panel screw '+x+':'+y+':'+z,k,g,[x+(x<0?-.013:.013),y,z],'x');
  for(const x of [-W+.06,W-.06])for(const y of [.25,.70,1.28,1.81])screw(name+' rear panel screw '+x+':'+y,'rear',g,[x,y,-.652],'z');
  const top=hideOnCut(box(name+' upper front fascia',k,g,[0,1.688,.633],[w-.060,.474,.034],'silver',.006));
  const lower=hideOnCut(box(name+' lower front service fascia',k,g,[0,.366,.633],[w-.060,.450,.034],'silver',.005));
  const strip=box(name+' below-window metallic control strip','controls',g,[0,.736,.633],[w-.060,.231,.034],'silver',.005);
  box(name+' lower horizontal seam',k,g,[0,.592,.649],[w-.056,.011,.010],'trim');box(name+' upper horizontal seam',k,g,[0,1.451,.649],[w-.056,.010,.010],'trim');
  const jamb=main ? .121 : .068,winW=w-2*jamb-.06;
  for(const x of [-(w-.06-jamb)/2,(w-.06-jamb)/2]){box(name+' black front jamb '+x,k,g,[x,1.151,.632],[jamb,.586,.034],'black',.003);for(const y of [.902,1.399])screw(name+' jamb fixing '+x+':'+y,k,g,[x,y,.651])}
  const pane=hideOnCut(box(name+' amber documentary viewing pane','glazing',g,[0,1.151,.626],[winW,.560,.010],'glass',.002));
  for(const y of [.863,1.439]){const b=box(name+' pane retaining rail '+y,'glazing',g,[0,y,.634],[winW+.014,.020,.023],y<1?'red':'dark',.002);if(y<1){}}
  for(const x of [-winW/2,winW/2])box(name+' glazing edge channel '+x,'glazing',g,[x,1.151,.635],[.009,.558,.018],'trim',.001);
  for(const y of [.22,.54,1.51,1.88])for(const x of [-W+.058,W-.058])hideOnCut(screw(name+' front skin fastening '+x+':'+y,k,g,[x,y,.652]));
  return {g,under,top,lower,strip,pane};
 }
 const main=shell(0,METRIC.width,'cabinet','Main lithography cabinet',true),loader=shell(METRIC.loaderX,METRIC.loaderWidth,'loader','NIST automatic handling enclosure',false);
 // Small independent physical gap between the two cabinets, joined only by
 // an explicitly inferred passive side adapter above the support frame.
 box('Visible module joint trim','loader',root,[-.655,1.055,.632],[.012,1.79,.032],'trim',.002);
 const p=main.g;
 hideOnCut(lettering('Neutral Heidelberg identity','labels',p,[-.281,1.765,.651],'HEIDELBERG',.038,'red'));
 hideOnCut(lettering('Neutral instruments identity','labels',p,[-.282,1.722,.651],'INSTRUMENTS',.023,'dark'));
 hideOnCut(lettering('Model name MLA 150','labels',p,[.416,1.761,.651],'MLA 150',.034,'white'));
 function control(n,g,x,y,rad,mat,large=false){
  const bezel=disk(n+' seated bezel','controls',g,[x,y,.654],rad*1.18,.010,'trim','z');
  disk(n+' passive outer collar','controls',g,[x,y,.664],rad*1.04,.011,large?'yellow':'black','z');
  const face=disk(n+' passive lens or cap','controls',g,[x,y,.674],rad,.015,mat,'z');
  if(large){for(let j=0;j<8;j++){const a=j*Math.PI/4;box(n+' relief rib '+j,'controls',g,[x+Math.cos(a)*rad*.83,y+Math.sin(a)*rad*.83,.680],[.007,.007,.007],'red',.001)}}
  return face
 }
 control('Main emergency cap',p,.486,.744,.024,'red',true);
 control('Main upper small button',p,-.446,.767,.011,'green');control('Main lower small button',p,-.446,.704,.011,'amber');control('Loader observed small button',loader.g,.130,.711,.010,'amber');
 // Generic warning triangles establish visible plaque location, not exact notice text.
 function warning(n,g,x,y,s=.035){const face=y>.86&&y<1.44?.649:.650;const plate=box(n+' yellow blank warning plaque','labels',g,[x,y,face+.002],[s,s*1.35,.004],'yellow'),glyph=lettering(n+' exclamation','labels',g,[x,y,face+.0042],'!',s*.65,'black');if(y>1.45){hideOnCut(plate);hideOnCut(glyph)}return plate}
 warning('Main upper-right warning plaque',p,.548,1.480,.033);warning('Main left window warning',p,-.541,1.338,.032);warning('Main red-cap notice',p,.486,.795,.031);warning('Loader upper warning',loader.g,.244,1.321,.029);warning('Loader lower warning',loader.g,.244,.945,.029);
 // Source family side controller, not verified in the NIST photograph.
 box('Family right side passive controller housing','panel',p,[.651,1.777,.44],[.014,.118,.19],'dark',.003);
 box('Family controller blank display','panel',p,[.660,1.799,.452],[.006,.044,.112],'screen',.002);
 for(let j=0;j<4;j++)disk('Family controller passive key '+j,'panel',p,[.662,1.752,.415+j*.024],.008,.009,'trim','x',24);
 disk('Family side reset surround','panel',p,[.660,1.773,.356],.014,.010,'trim','x');disk('Family side reset blank cap','panel',p,[.668,1.773,.356],.010,.012,'white','x');
 // Main chassis and support stack. All interior details inferred within the family
 // diagram, no mechanically active or optical/electrical hidden construction.
 const base=group('Main frame and family isolation');
 for(const x of [-.46,.46])for(const z of [-.40,.40]){
  const leg=box('Heavy aluminum frame upright '+x+':'+z,'plate',base,[x,.445,z],[.065,.608,.065],'trim');contact(leg,main.under,[[x,.141,z]]);
  for(const y of [.19,.729]){box('Frame extrusion edge '+x+':'+z+':'+y,'plate',base,[x,y,z],[.076,.021,.076],'bright',.002)}
 }
 for(const y of [.18,.739]){for(const z of [-.40,.40])box('Frame crossbar X '+y+':'+z,'plate',base,[0,y,z],[.985,.055,.065],'trim');for(const x of [-.46,.46])box('Frame crossbar Z '+y+':'+x,'plate',base,[x,y,0],[.065,.055,.735],'trim')}
 const shelf=box('Isolation support structural deck','plate',base,[0,.777,0],[1.018,.021,.869],'steel');
 const mainPlate=box('Polished massive main unit plate','plate',base,[0,.917,-.015],[1.018,.096,.889],'stone',.002);
 for(const x of [-.37,.37])for(const z of [-.31,.31]){
  const a=disk('Isolation pod base '+x+':'+z,'isolation',base,[x,.8025,z],.072,.030,'steel');
  const b=disk('Isolation pod dark bellows '+x+':'+z,'isolation',base,[x,.8315,z],.061,.028,'rubber');
  const c=disk('Isolation pod top flange '+x+':'+z,'isolation',base,[x,.8585,z],.072,.026,'bright');
  contact(a,shelf,[[x,.7875,z]]);contact(b,a,[[x,.8175,z]]);contact(c,b,[[x,.8455,z]]);contact(c,mainPlate,[[x,.869,z]]);
  for(let j=0;j<4;j++)ring('Isolation bellows rim '+x+':'+z+' '+j,'isolation',base,[x,.821+j*.007,z],.064,.058,.003,'rubber','y',32);
 }
 const bridge=group('OEM family closed optics bridge');
 for(const x of [-.398,.398]){
  const a=box('Same-material optics side support '+x,'optics',bridge,[x,1.1575,-.182],[.132,.385,.318],'stone',.003);contact(a,mainPlate,[[x,.965,-.182]]);
  box('Optics support foot flange '+x,'optics',bridge,[x,.978,-.181],[.180,.026,.363],'plate',.002);
  for(const zz of [-.331,-.034])for(const dx of [-.060,.060])screw('Optics base seated fixing '+x+':'+dx+':'+zz,'optics',bridge,[x+dx,.994,zz],'y',.007)
 }
 const housing=box('Closed exposure optics housing','optics',bridge,[0,1.467,-.105],[.956,.235,.620],'plate',.006);
 box('Optics rear service seam','optics',bridge,[0,1.473,-.418],[.919,.198,.010],'dark',.001);
 const rim=box('Exposure housing lower rim','optics',bridge,[0,1.3505,-.105],[.974,.012,.631],'trim',.002);
 for(const x of [-.433,.433])for(const y of [1.381,1.548])screw('Closed optics face fixing '+x+':'+y,'optics',bridge,[x,y,.207],'z',.006);
 lettering('Neutral closed optics inscription','labels',bridge,[.18,1.473,.207],'OPTICS',.022,'white');
 const hx=-.105,hz=.095;
 const topHead=disk('Write-head seated mounting flange','head',bridge,[hx,1.333,hz],.063,.031,'steel');contact(topHead,rim,[[hx,1.3485,hz]]);
 const body=disk('Closed write-head barrel','head',bridge,[hx,1.29025,hz],.039,.0545,'trim');
 ring('Write-head lower knurled collar','head',bridge,[hx,1.264,hz],.038,.028,.014,'dark','y',48);
 const connector=disk('Write-head seated central shoulder','head',bridge,[hx,1.2605,hz],.026,.005,'steel');
 const nose=disk('Write-head short inert lower nose','head',bridge,[hx,1.247,hz],.026,.022,'steel');
 disk('Opaque optical face no active beam','head',bridge,[hx,1.234,hz],.020,.004,'black');
 contact(body,topHead,[[hx,1.3175,hz]]);contact(connector,body,[[hx,1.263,hz]]);contact(nose,connector,[[hx,1.258,hz]]);
 for(const x of [-.304,.246]){
  box('Documentary interferometer mounting seat '+x,'head',bridge,[x,1.329,-.087],[.094,.044,.092],'trim',.002);
  box('Closed interferometer housing '+x,'head',bridge,[x,1.292,-.087],[.069,.036,.074],'dark',.004);
  disk('Passive interferometer outer face '+x,'head',bridge,[x,1.271,-.087],.023,.006,'steel');
 }
 const camY=1.292;box('Overview camera seated overhead bracket','head',bridge,[.08,1.3365,.112],[.064,.018,.068],'trim');box('Closed overview camera case','head',bridge,[.08,camY,.112],[.070,.071,.077],'black',.002);disk('Overview camera housing lower ring','head',bridge,[.08,1.252,.112],.024,.010,'steel');disk('Overview camera dark face','head',bridge,[.08,1.244,.112],.017,.006,'black');
 // Two orthogonal physically seated guide assemblies, bounded illustrative poses.
 const carriage=group('Fixed guide stack');carriage.position.set(hx,0,hz);
 for(const x of [-.158,.158]){
  box('Z longitudinal guide foot '+x,'stage',carriage,[x,.978,0],[.054,.026,.516],'steel');
  box('Z linear guide crown '+x,'stage',carriage,[x,.997,0],[.034,.012,.516],'bright');
  for(const z of [-.215,.215])screw('Z guide seated end fixing '+x+':'+z,'stage',carriage,[x,1.005,z],'y',.007);
 }
 const zMove=group('Same-object Z carriage',carriage);
 for(const x of [-.158,.158])for(const z of [-.098,.098])box('Z carriage bearing block '+x+':'+z,'stage',zMove,[x,1.017,z],[.052,.028,.079],'dark',.003);
 const lower=box('Orthogonal lower carriage plate','stage',zMove,[0,1.050,0],[.447,.038,.323],'steel',.003);
 for(const z of [-.107,.107]){box('X transverse guide foot '+z,'stage',zMove,[0,1.074,z],[.437,.010,.045],'steel');box('X guide crown '+z,'stage',zMove,[0,1.085,z],[.437,.012,.027],'bright');}
 const xMove=group('Same-object X carriage',zMove);
 for(const x of [-.090,.090])for(const z of [-.107,.107])box('X slide bearing block '+x+':'+z,'stage',xMove,[x,1.098,z],[.069,.014,.047],'dark',.002);
 const upper=box('Exchange chuck support plate','stage',xMove,[0,1.111,0],[.260,.012,.260],'steel');
 const chuck=disk('Round exchangeable chuck','chuck',xMove,[0,1.127,0],.105,.020,'dark','y',96);contact(chuck,upper,[[0,1.117,0]]);
 for(const r of [.058,.074,.091])ring('Visible chuck circumferential relief '+r,'chuck',xMove,[0,1.1374,0],r+.001,r-.001,.0008,'trim','y',96);
 for(const x of [-.117,.117]){box('Chuck retention seat '+x,'chuck',xMove,[x,1.129,.017],[.023,.024,.085],'trim',.001);box('Passive chuck clamp jaw '+x,'chuck',xMove,[x*.88,1.140,.017],[.020,.006,.064],'steel',.001)}
 const wafer=disk('Seated illustrative 100 mm wafer','wafer',xMove,[0,1.13725,0],METRIC.waferRadius,METRIC.waferThickness,'wafer','y',128);contact(wafer,chuck,[[0,1.137,0],[.025,1.137,0],[0,1.137,.025]]);
 // Source panel on plate, passive buttons and blank two-color display.
 const panel=group('Family interior passive operator panel',base);const pad=box('Operator panel seated enclosure','panel',panel,[.365,1.002,.310],[.210,.074,.173],'dark',.006);contact(pad,mainPlate,[[.365,.965,.310]]);
 box('Operator panel blank inset face','panel',panel,[.365,1.041,.31],[.198,.006,.159],'trim',.002);
 box('Passive vacuum display housing','panel',panel,[.317,1.047,.269],[.068,.008,.034],'black',.001);
 box('Blank display face','panel',panel,[.317,1.053,.269],[.057,.004,.026],'screen');
 disk('Passive interior push button bezel','panel',panel,[.316,1.04975,.347],.018,.0115,'steel');disk('Passive interior push cap','panel',panel,[.316,1.059,.347],.014,.008,'white');
 for(const x of [.396,.431])for(const z of [.273,.306]){disk('Passive indicator bezel '+x+':'+z,'panel',panel,[x,1.047,z],.010,.006,'black');disk('Unlit status lens '+x+':'+z,'panel',panel,[x,1.051,z],.007,.004,z<.29?'amber':'red')}
 // NIST visible loader bay: inert documentary support and vertically ribbed
 // rack silhouette; absence of a verified robot is intentional.
 const loaderInside=group('Visible passive loader bay',loader.g);
 const mount=box('Loader lower fixed support shelf','loader',loaderInside,[0,.799,.015],[.518,.036,.900],'plate',.002);
 for(const x of [-.205,.205])for(const z of [-.31,.31])box('Loader vertical shelf frame '+x+':'+z,'loader',loaderInside,[x,.461,z],[.040,.640,.040],'trim');
 const deck=box('Visible loader raised rack platform','loader',loaderInside,[0,.872,.195],[.396,.038,.321],'steel',.003);
 for(const x of [-.143,.143])for(const z of [.085,.305]){const s=disk('Loader platform seat '+x+':'+z,'loader',loaderInside,[x,.8355,z],.027,.037,'steel');contact(s,mount,[[x,.8175,z]]);contact(s,deck,[[x,.854,z]])}
 const cassette=group('Passive visible cassette silhouette',loaderInside);
 box('Cassette lower support slab','loader',cassette,[0,.906,.195],[.230,.030,.232],'trim',.004);
 for(const x of [-.099,.099]){box('Cassette outer upright '+x,'loader',cassette,[x,.993,.186],[.020,.144,.194],'steel',.003);for(let j=0;j<8;j++)box('Visible passive cassette internal rib '+x+':'+j,'loader',cassette,[x*.72,.931+j*.016,.186],[.038,.004,.190],'trim',.001);}
 box('Cassette rear frame','loader',cassette,[0,.992,.093],[.198,.143,.014],'trim');for(const x of [-.099,.099])box('Cassette seat screw '+x,'loader',cassette,[x,.918,.298],[.024,.006,.024],'bright');
 for(const x of [-.268,.268])box('Loader overhead side ledger '+x,'loader',loaderInside,[x,1.397,-.06],[.050,.072,.553],'trim');
 const upperSeat=box('Loader closed upper transfer support rail','loader',loaderInside,[0,1.397,-.06],[.510,.072,.553],'trim');
 const closedTransfer=box('Unverified closed upper transfer module envelope','loader',loaderInside,[0,1.317,-.067],[.430,.088,.438],'dark',.005);contact(closedTransfer,upperSeat,[[0,1.361,-.067]]);
 // Right module exterior workstation: real plate, wheel support, passive
 // rack relief and monitor backs/stands; no inferred electronics or GUI.
 const ws=group('NIST right external documentary workstation');ws.position.set(1.073,0,.03);
 const rackBase=box('Workstation bottom support chassis','workstation',ws,[0,.103,0],[.644,.036,.663],'dark');
 for(const x of [-.252,.252])for(const z of [-.264,.264]){
  disk('Rack caster tire '+x+':'+z,'feet',ws,[x,.032,z],.032,.025,'rubber','x',32);box('Rack caster fork '+x+':'+z,'feet',ws,[x,.057,z],[.038,.051,.040],'trim');disk('Rack caster swivel '+x+':'+z,'feet',ws,[x,.0775,z],.021,.015,'steel');
 }
 for(const x of [-.31,.31]){box('Rack side wall '+x,'workstation',ws,[x,.496,0],[.023,.750,.665],'black',.003);box('Rack front rail '+x,'workstation',ws,[x,.498,.326],[.023,.754,.028],'trim');}
 box('Rack rear closed skin','workstation',ws,[0,.496,-.322],[.598,.747,.021],'dark');
 // Front frame is genuinely open between ribs; behind it is a closed
 // dark documentary enclosure, not a fabricated computer interior.
 box('Rack dark safe blank backing','workstation',ws,[0,.496,.270],[.597,.750,.016],'black');
 for(const y of [.18,.382,.583,.795])box('Rack horizontal front cross rail '+y,'workstation',ws,[0,y,.327],[.597,.021,.021],'trim');
 for(let j=0;j<25;j++)box('Rack seated front ventilation bar '+j,'workstation',ws,[0,.202+j*.022,.327],[.597,.004,.011],'dark');
 for(const x of [-.31,.31])for(const y of [.205,.82])screw('Rack front panel fixing '+x+':'+y,'workstation',ws,[x,y,.342]);
 box('Rack front passive lower display fascia','workstation',ws,[.085,.208,.334],[.184,.057,.014],'dark',.002);
 box('Rack unlit lower window','workstation',ws,[.085,.208,.343],[.107,.028,.004],'screen');
 disk('Rack observed passive green button bezel','workstation',ws,[-.181,.712,.334],.013,.009,'trim','z');disk('Rack unlit green button face','workstation',ws,[-.181,.712,.342],.009,.008,'green','z');
 const desk=box('Workstation pale seated desktop','workstation',ws,[0,.893,.066],[.720,.044,.798],'pale',.008);
 const column=box('Two-display shared supported upright','workstation',ws,[0,1.240,-.157],[.065,.650,.068],'dark',.004);box('Monitor stand broad desktop foot','workstation',ws,[0,.925,-.157],[.214,.020,.180],'black',.003);
 for(const y of [1.135,1.460]){
  const back=box('Monitor body '+y,'workstation',ws,[0,y,-.108],[.590,.320,.075],'black',.006);
  box('Monitor shared-column seat '+y,'workstation',ws,[0,y,-.164],[.125,.093,.052],'dark',.004);
  box('Monitor pale bezel inner border '+y,'workstation',ws,[0,y,-.068],[.568,.300,.010],'trim',.002);
  box('Monitor neutral authored blank screen '+y,'workstation',ws,[0,y,-.061],[.551,.283,.006],'screen',.002);
  // Abstract inert screen artwork, intentionally not a real instrument UI.
  for(const x of [-.23,.23])box('Monitor neutral field line '+y+':'+x,'workstation',ws,[x,y,-.0575],[.004,.238,.001],'screenEdge');
  for(const dy of [-.105,.105])box('Monitor neutral border '+y+':'+dy,'workstation',ws,[0,y+dy,-.0575],[.458,.003,.001],'screenEdge');
  lettering('Monitor documentary label '+y,'labels',ws,[0,y,-.0578],'REFERENCE',.020,'white');
  tube('Monitor exterior passive cable '+y,'workstation',ws,[[.127,y,-.146],[.16,y-.085,-.243],[.16,.99,-.375],[.13,.82,-.375],[.13,.742,-.344]],.007);
 }
 box('Rack rear passive covered cable entry','workstation',ws,[.13,.742,-.337],[.035,.040,.014],'dark',.002);
 const kb=box('Keyboard supported angled-looking shell','workstation',ws,[-.045,.9285,.266],[.454,.027,.153],'black',.006);
 for(let j=0;j<5;j++)for(let i=0;i<15;i++){if(j===4&&i>=5&&i<=10)continue;const x=-.250+i*.029,z=.211+j*.025;box('Physical keyboard key '+j+':'+i,'workstation',ws,[x,.947,z],[.024,.010,.021],'dark',.002)}
 box('Physical keyboard space bar','workstation',ws,[-.035,.947,.311],[.167,.010,.021],'dark',.002);
 box('Mouse seated body','workstation',ws,[.242,.9315,.275],[.063,.033,.093],'black',.011);
 box('Mouse central seam','workstation',ws,[.242,.950,.291],[.003,.004,.041],'trim',.001);
 // Visible external side cable loop is inferred jacket only. Both ends
 // seat on source frame surfaces, no connector type or pinout asserted.
 box('External visible cable passive covered exit','rear',root,[.656,.995,-.312],[.020,.042,.042],'dark',.003);
 box('Workstation exterior jacket terminating cover','workstation',ws,[-.315,.731,-.230],[.017,.040,.043],'dark',.003);
 tube('Passive exterior cable loop','rear',root,[[.666,.995,-.312],[.730,.965,-.332],[.739,.801,-.335],[.734,.692,-.275],[.750,.731,-.200]],.010);
 function apply(pose){
  if(!validPose(pose))throw Error('Invalid documentary pose');
  xMove.position.x=METRIC.stepX*pose.x;zMove.position.z=METRIC.stepZ*pose.z;
  for(const o of cutaways)o.visible=!pose.cut;
  root.updateMatrixWorld(true);return root;
 }
 apply({...DEFAULT});
 return {root,parts,owners,glazing,cutaways,support,groups:{main:main.g,loader:loader.g,frame:base,bridge,zMove,xMove,workstation:ws},wafer,chuck,apply};
}
export function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(h=>visible(h.object))??null}
