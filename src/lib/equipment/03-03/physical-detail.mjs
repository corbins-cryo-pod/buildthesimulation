// Photo-informed dry documentary model. Units metres. No measured serial CAD,
// actual process, power, gas plumbing, actuation, or operational sequence.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const SOURCE={photo:'https://imse.washu.edu/images/SPUTTER.jpg',washu:'https://imse.washu.edu/facilities/micronanofab/deposition.html',duke:'https://smif.pratt.duke.edu/capabilities/55552',family:'https://www.lesker.com/process-equipment-division/thin-film-systems/pro-line-pvd-75-deposition-platform.cfm',legacy:'https://www.equipx.net/uploads/Kurt%20Lesker/KurtLeskerPVD75operating-manual.pdf',tamu:'https://aggiefab.tamu.edu/wp-content/uploads/2023/06/Operation-Spec-Lesker-PVD-75-RF-Sputter-Rev2.pdf'};
export const PINS={direct:{url:'/equipment/03-03/pvd75.gltf',bytes:32112,sha:'ecf161c91f8667fc2ddd29d7b48ff08a3cdec87ed9a01f9292619a7ad41b4c0f'},history:{url:'/simulations/crystal-palace/working-models/03-03.glb.gz',bytes:105827,sha:'1f3a91b67f855879545a26933d79898dac21c45297203f2fcaa1336eb6aa6745',rawBytes:185572,rawSha:'012e580e03ca3b39729b9a05c67183ef8d76e21317301f58b221bec064269d7c'}};
export const MODEL=Object.freeze({width:1.194,height:1.905,depth:.889,chamberX:-.28,chamberFront:.268,chamberInnerW:.356,chamberInnerD:.356,chamberY0:.897,chamberY1:1.507,doorPivot:[-.578,1.235,.452],doorAngle:-Math.PI*.55});
const palette={paint:[0xbfc1ba,.56,.18],trim:[0x8b9291,.38,.5],edge:[0x565e5e,.39,.52],steel:[0x8b999c,.29,.83],bright:[0xc9cecc,.25,.83],dark:[0x1d2223,.62,.17],black:[0x151819,.8,.05],rubber:[0x292d2c,.91,.02],glass:[0x617777,.14,.12],screen:[0x263d4e,.25,.05],blue:[0x245f88,.43,.21],red:[0xa43c31,.47,.12],gold:[0xb69a53,.4,.63],wafer:[0x71879c,.29,.66],paper:[0xe8e1d2,.75,.02],copper:[0xa8765b,.4,.65]};
export const views=Object.freeze({
 overview:{p:[2.8,2.15,3.4],t:[0,.99,0],span:2.65},
 front:{p:[0,1.05,4],t:[0,1.05,0],span:2.45},
 side:{p:[4,1.05,0],t:[0,1.05,0],span:2.45},
 rear:{p:[-.6,1.35,-4],t:[0,1.05,0],span:2.45},
 chamber:{p:[.28,1.67,1.75],t:[-.24,1.205,.10],span:1.13},
 platen:{p:[-.12,1.69,.96],t:[-.28,1.39,.04],span:.53},
 targets:{p:[.02,1.48,1.0],t:[-.28,1.13,.08],span:.63},
 controls:{p:[.71,1.52,2],t:[.32,1.30,.42],span:.94},
 latch:{p:[-.15,1.58,1.7],t:[-.10,1.12,.45],span:.87},
 service:{p:[-.12,.56,-2.5],t:[0,.65,-.45],span:1.28}
});
export const descriptions=Object.freeze({
 cabinet:'Nominal legacy cabinet envelope; facade morphology from WashU photograph. Side/rear panel segmentation inferred.',
 door:'Attached documentary cover. Inferred concealed hinge and inner vacuum closure construction; never a machine interlock.',
 latch:'Observed recessed black handle; release is an authored dry preview.',
 viewport:'Observed black plate and small viewing window. Assumed transparent material, physical dimensions not measured.',
 chamber:'Family D-shaped stainless enclosure; actual internal arrangement unknown. This is a representative dry cross-section.',
 stage:'Representative overhead platen; passive dry rotation only.',
 wafer:'Exact 100 mm donor sample geometry transferred into this independent dry model, not a physical substrate.',
 shutter:'Representative inert inspection flap with guarded small angular sweep. Not an operating shutter command.',
 target:'Representative three source heads; placement, internal construction and materials unverified.',
 controls:'Observed recessed screen and keyboard. Authored display and keys have no machine output.',
 service:'Rear utility silhouette and panel seams inferred; no actual connections, pinout, or service procedure.',
 stop:'Observed red emergency hardware. Its dry relief movement is not a safety function.',
 pocket:'Observed front document pocket; authored generic paper only, actual manual linked separately.',
 cable:'Observed external blue coil; inert exterior jacket only, no plumbing identification.'
});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid documentary view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2;camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q;}
const pts=(a,b)=>new T.Vector3(...a).distanceTo(new T.Vector3(...b));
export function createPhysical(donorWafer){
 const mats=Object.fromEntries(Object.entries(palette).map(([n,[color,roughness,metalness]])=>[n,new T.MeshStandardMaterial({name:n,color,roughness,metalness,...(n==='glass'?{transparent:true,opacity:.36,depthWrite:false}:{} )})]));
 const root=new T.Group();root.name='PVD75 photo-informed documentary';const owners=new Map(),labels=[],moves=new Map(),parts=[];
 function group(n,p=root){const g=new T.Group();g.name=n;p.add(g);return g}
 function m(n,k,g,p,at=[0,0,0],material='steel'){const o=new T.Mesh(g,mats[material]);o.name=n;o.position.set(...at);o.userData.part=k;p.add(o);owners.set(o,k);parts.push(o);return o}
 function box(n,k,p,at,size,mat='paint',r=0){return m(n,k,r?new RoundedBoxGeometry(...size,2,Math.min(r,...size.map(s=>s*.45))):new T.BoxGeometry(...size),p,at,mat)}
 function rod(n,k,p,a,b,r,mat='steel',r2=r,segments=32){const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),o=m(n,k,new T.CylinderGeometry(r2,r,v.length(),segments),p,start.clone().add(end).multiplyScalar(.5).toArray(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function disk(n,k,p,at,r,h,mat='steel',axis='y',seg=64){const o=m(n,k,new T.CylinderGeometry(r,r,h,seg),p,at,mat);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=-Math.PI/2;return o}
 function ring(n,k,p,at,outer,inner,depth,mat='steel',axis='y',seg=64){const s=new T.Shape();s.absarc(0,0,outer,0,Math.PI*2,false);const q=new T.Path();q.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(q);const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:seg});g.translate(0,0,-depth/2);const o=m(n,k,g,p,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function screw(n,k,p,at,axis='z',r=.006){const o=disk(n,k,p,at,r,.004,'bright',axis,6);return o}
 function panel(n,k,p,x0,x1,y0,y1,z,hole=null,mat='paint',depth=.026){const s=new T.Shape();s.moveTo(x0,y0);s.lineTo(x1,y0);s.lineTo(x1,y1);s.lineTo(x0,y1);s.closePath();if(hole){const [a,b,c,d]=hole,q=new T.Path();q.moveTo(a,c);q.lineTo(a,d);q.lineTo(b,d);q.lineTo(b,c);q.closePath();s.holes.push(q)}const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false});return m(n,k,g,p,[0,0,z],mat)}
 function label(n,k,p,at,w,h,lines,ink='#226b95',bg='#bfc1ba'){const o=m(n,k,new T.PlaneGeometry(w,h),p,at,'paper');o.userData.label={lines,ink,bg,w,h};labels.push(o);return o}
 function tube(n,k,p,points,r,mat='rubber'){return m(n,k,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),Math.max(40,points.length*3),r,12,false),p,[0,0,0],mat)}
 const cab=group('Cabinet');
 box('Plinth with eased steel rim','cabinet',cab,[0,.063,0],[1.194,.10,.889],'trim',.012);
 box('Legacy header band','cabinet',cab,[0,1.855,0],[1.194,.10,.889],'paint',.015);
 for(const x of [-.53,.53])for(const z of [-.34,.34]){disk('Level foot '+x+':'+z,'cabinet',cab,[x,.018,z],.034,.036,'dark');disk('Foot stem '+x+':'+z,'cabinet',cab,[x,.045,z],.012,.032,'steel')}
 for(const x of [-.585,.585]){box('Side cabinet '+x,'cabinet',cab,[x,.978,0],[.024,1.65,.86],'paint',.004);for(const z of [-.40,.40])box('Vertical trim '+x+':'+z,'cabinet',cab,[x,.98,z],[.027,1.64,.014],'edge',.003)}
 box('Central structural divider','cabinet',cab,[.025,.98,-.03],[.027,1.65,.78],'edge',.004);
 // Chassis rail bearing surfaces bridge exact panel-to-plinth gaps.
 for(const x of [-.585,.585])box('Side lower bearing rail '+x,'cabinet',cab,[x,.133,0],[.024,.040,.86],'trim');
 box('Divider lower bearing rail','cabinet',cab,[.025,.134,-.03],[.027,.042,.78],'edge');
 box('Rear lower bearing rail','cabinet',cab,[0,.1415,-.431],[1.17,.057,.027],'trim');
 box('Rear panel chassis','service',cab,[0,.99,-.431],[1.17,1.64,.027],'paint',.004);
 box('Top rear rectangular hood silhouette','cabinet',cab,[-.30,1.947,-.23],[.435,.09,.32],'paint',.005);
 // Lower left enclosure and inset center-edge handle; no concealed utility reconstruction.
 box('Left lower closed door','cabinet',cab,[-.29,.413,.434],[.55,.593,.032],'paint',.006);
 box('Left lower hinge seam','cabinet',cab,[-.574,.413,.451],[.014,.58,.008],'edge',.002);
 box('Lower latch black recess','latch',cab,[-.052,.389,.454],[.041,.108,.008],'black',.003);
 box('Lower latch pull','latch',cab,[-.051,.389,.460],[.016,.078,.014],'dark',.003);
 box('Horizontal central lower band','cabinet',cab,[-.29,.732,.438],[.55,.057,.037],'paint',.005);
 // Main observed right cabinet face includes deep console recess and visible pocket.
 const con=group('Right recessed console');
 box('Console inside back','controls',con,[.304,1.259,.352],[.49,.85,.027],'edge',.004);
 box('Centre dark closure seam','cabinet',cab,[.002,.98,.410],[.020,1.65,.018],'edge',.002);
 panel('Console continuous perimeter face','controls',con,-.005,.565,.10,1.798,.422,[.122,.495,1.027,1.621]);
 for(const [x,y,w,h]of [[.103,1.324,.036,.59],[.516,1.324,.042,.59],[.306,1.638,.39,.032],[.306,1.012,.39,.032]])box('Console bevel '+x+':'+y,'controls',con,[x,y,.432],[w,h,.04],'trim',.004);
 box('Monitor rear shell','controls',con,[.31,1.428,.397],[.368,.295,.064],'black',.008);
 box('Monitor front bezel','controls',con,[.31,1.428,.434],[.388,.31,.027],'dark',.006);
 box('Inactive inspection display','controls',con,[.31,1.428,.451],[.344,.265,.007],'screen',.004);
 label('Dry screen identity','controls',con,[.31,1.453,.455],.325,.125,['PVD 75','DRY INSPECTION','NO OUTPUT'],'#ebeadc','#263d4e');
 box('Inactive screen footer','controls',con,[.31,1.348,.456],[.303,.022,.003],'blue',.001);
 const tray=group('Keyboard tray',con);tray.position.set(.31,1.111,.44);
 box('Keyboard shelf','controls',tray,[0,-.018,.007],[.355,.030,.204],'trim',.008);
 box('Keyboard body','controls',tray,[0,.003,.005],[.33,.021,.167],'black',.009);
 for(let r=0;r<5;r++)for(let c=0;c<14;c++){const o=box('Inert keyboard relief '+r+'.'+c,'controls',tray,[-.148+c*.02265,.017,-.059+r*.025],[.018,.009,.019],'dark',.002);moves.set('key-'+r+'-'+c,o);o.userData.action='key-'+r+'-'+c}
 box('Wrist rest','controls',tray,[0,.012,.077],[.321,.009,.026],'black',.004);
 box('Inset right cabinet latch','latch',con,[.072,1.00,.452],[.037,.106,.010],'black',.002);box('Right cabinet passive pull','latch',con,[.072,1.00,.461],[.015,.074,.014],'dark',.003);
 // Document pocket follows actual front photo; generic folded sheet, not a rehosted manual.
 box('Clear document pocket rear','pocket',con,[.31,.705,.453],[.37,.173,.012],'glass',.004);
 box('Document pocket floor','pocket',con,[.31,.619,.493],[.37,.012,.085],'glass',.004);
 for(const x of [.13,.49])box('Pocket side '+x,'pocket',con,[x,.682,.492],[.012,.137,.082],'glass',.003);
 box('Generic document stack','pocket',con,[.31,.700,.478],[.31,.145,.023],'paper',.002);
 label('Generic paper heading','pocket',con,[.31,.723,.491],.289,.058,['INSTRUMENT REFERENCE','LINKED BELOW'],'#4a514a','#e8e1d2');
 box('Clear pocket front lip','pocket',con,[.31,.654,.532],[.37,.079,.009],'glass',.004);
 // Attached dry door: segmented shell with genuine window hole and inner framed closure.
 const pivot=group('Attached dry door pivot');pivot.position.fromArray(MODEL.doorPivot);const door=group('Attached dry door assembly',pivot);
 panel('Enclosure door shell with sight aperture','door',door,.012,.555,-.482,.565,-.005,[.206,.338,-.091,.092],'paint',.03);
 box('Door spine','door',door,[.016,.04,.011],[.024,1.01,.039],'trim',.003);
 const bevel=box('Angled centre-edge door trim','door',door,[.540,.041,.026],[.024,1.011,.015],'trim',.002);bevel.rotation.y=-.24;
 panel('Opaque observed viewport plate','viewport',door,.135,.410,-.248,.257,.026,[.206,.338,-.091,.092],'black',.012);
 panel('Small steel viewport frame','viewport',door,.191,.353,-.105,.106,.039,[.221,.323,-.076,.077],'steel',.018);
 box('Viewport glass pane','viewport',door,[.272,.001,.050],[.105,.156,.008],'glass',.002);
 for(const x of [.20,.344])for(const y of [-.096,-.055,.055,.096])screw('Viewport fastener '+x+':'+y,'viewport',door,[x,y,.061],'z',.0055);
 const latch=group('Documentary latch relief',door);latch.position.set(.515,-.035,.027);
 box('Recessed black chamber handle pocket','latch',door,[.515,-.035,.030],[.043,.116,.010],'black',.005);
 const pull=box('Moveable handle relief','latch',latch,[0,0,.013],[.019,.079,.017],'dark',.004);pull.userData.action='latch';
 // Vacuum closure kept inside the same assembly. Its passive window line-up is an inferred display.
 panel('Inner aluminum vacuum closure','door',door,.103,.488,-.345,.294,-.169,[.219,.325,-.076,.077],'steel',.026);
 for(const [a,b,sz] of [[.295,-.337,[.382,.012,.013]],[.295,.286,[.382,.012,.013]],[.111,-.025,[.012,.625,.013]],[.480,-.025,[.012,.625,.013]]])box('Inner representative seal '+a+':'+b,'door',door,[a,b,-.170],sz,'rubber',.003);
 box('Inner viewing pane','viewport',door,[.272,.001,-.155],[.105,.154,.008],'glass',.002);
 for(const x of [.127,.462])for(const y of [-.305,.260])rod('Inferred closure standoff '+x+':'+y,'door',door,[x,y,-.143],[x,y,-.005],.011,'steel');
 for(const y of [-.36,.37]){
  const worldY=MODEL.doorPivot[1]+y;
  // Fixed and moving separate hollow knuckles on the same source axis, with
  // actual cylindrical bore clearance and axial gaps, not intersecting solids.
  for(const j of [-1,1]){
   ring('Fixed hinge hollow knuckle '+y+':'+j,'door',cab,[MODEL.doorPivot[0],worldY+j*.038,MODEL.doorPivot[2]],.019,.0107,.026,'steel');
   box('Fixed hinge mounted leaf '+y+':'+j,'door',cab,[-.585,worldY+j*.038,.428],[.025,.026,.030],'steel');
  }
  ring('Moving hinge hollow knuckle '+y,'door',door,[0,y,0],.019,.0107,.048,'steel');
  rod('Moving hinge pin '+y,'door',door,[0,y-.056,0],[0,y+.056,0],.010,'bright');
  box('Hinge leaf '+y,'door',door,[.035,y,-.012],[.07,.048,.014],'steel',.003)
 }
 // D-shaped family chamber: flat mouth, side walls and a curved rear. Actual opening, not painted geometry.
 const chamber=group('Representative D chamber');
 const cx=MODEL.chamberX,front=MODEL.chamberFront,r=.178,backCenter=front-.178;
 const outline=[[cx-r,front],[cx+r,front],[cx+r,backCenter]];for(let i=1;i<=48;i++){const a=Math.PI*i/48;outline.push([cx+r*Math.cos(a),backCenter-r*Math.sin(a)])}outline.push([cx-r,front]);
 const slabShape=new T.Shape();outline.forEach(([x,z],i)=>i?slabShape.lineTo(x,-z):slabShape.moveTo(x,-z));slabShape.closePath();
 for(const [y,n]of [[.881,'Chamber floor plate'],[1.507,'Chamber roof plate']]){const g=new T.ExtrudeGeometry(slabShape,{depth:.016,bevelEnabled:false});const o=m(n,'chamber',g,chamber,[0,y,0],'bright');o.rotation.x=-Math.PI/2;}
 for(let i=1;i<outline.length;i++){const a=outline[i-1],b=outline[i];if(i===1)continue;const len=Math.hypot(b[0]-a[0],b[1]-a[1]);if(len<1e-6)continue;const o=box('Curved wall segment '+i,'chamber',chamber,[(a[0]+b[0])/2,1.202,(a[1]+b[1])/2],[len+.001,.610,.012],'steel');o.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);}
 for(const [x,y,w,h]of [[cx,1.515,.405,.035],[cx,.889,.405,.035],[cx-.191,1.202,.027,.642],[cx+.191,1.202,.027,.642]])box('Front closure flange '+x+':'+y,'chamber',chamber,[x,y,.257],[w,h,.036],'bright',.002);
 for(const x of [cx-.182,cx+.182])for(let i=0;i<11;i++)screw('Chamber flange bolt '+x+':'+i,'chamber',chamber,[x,.93+i*.054,.280],'z',.005);
 for(const y of [.893,1.511])for(let i=0;i<7;i++)screw('Chamber flange horizontal bolt '+y+':'+i,'chamber',chamber,[cx-.145+i*.0483,y,.278],'z',.005);
 box('Chamber support shelf','chamber',cab,[cx,.82,-.015],[.54,.048,.62],'trim',.005);
 // Seat the shelf into the existing left shell and central chassis divider.
 box('Left shelf chassis seat','chamber',cab,[-.5615,.82,-.015],[.023,.048,.54],'steel');
 box('Right shelf chassis seat','chamber',cab,[.00075,.82,-.015],[.0215,.048,.54],'steel');
 // Inferred paired support rails are seated exactly shelf-to-floor, not floating.
 for(const x of [cx-.10,cx+.10]){box('Inferred chamber bearing rail '+x,'chamber',chamber,[x,.8625,.095],[.044,.037,.250],'steel');for(const z of [.006,.182]){disk('Bearing rail side fastener '+x+':'+z,'chamber',chamber,[x+.024,.8625,z],.009,.004,'bright','x',6)}}
 // Inert distinct mechanical heads and platen. Same exact direct sample geometry (not physical wafer).
 const stage=group('Inferred platen pivot',chamber);stage.position.set(cx,1.430,.075);
 rod('Platen shaft','stage',chamber,[cx,1.475,.075],[cx,1.507,.075],.025,'steel');
 disk('Platen flange','stage',stage,[0,.014,0],.113,.021,'steel');
 disk('Inferred platen bearing hub','stage',stage,[0,.03475,0],.028,.0205,'bright');
 ring('Platen underside annular recess','stage',stage,[0,-.002,0],.107,.053,.012,'bright');
 disk('Inferred wafer backing face','stage',stage,[0,-.00925,0],.052,.0065,'bright');
 disk('Inferred backing-to-flange boss','stage',stage,[0,-.00125,0],.022,.0095,'steel');
 const wafer=donorWafer?new T.Mesh(donorWafer.geometry.clone(),mats.wafer):new T.Mesh(new T.CylinderGeometry(.05,.05,.003,64),mats.wafer);wafer.name='Exact source donor sample body';if(donorWafer)wafer.scale.copy(donorWafer.scale);wafer.position.set(0,-.014,0);wafer.userData.part='wafer';stage.add(wafer);owners.set(wafer,'wafer');parts.push(wafer);
 for(let i=0;i<3;i++){const a=i*Math.PI*2/3;const o=box('Inert platen retention clip '+i,'stage',stage,[.048*Math.cos(a),-.0175,.048*Math.sin(a)],[.024,.004,.014],'bright',.002);o.rotation.y=-a;rod('Inferred platen clip seated stem '+i,'stage',stage,[.057*Math.cos(a),-.0155,.057*Math.sin(a)],[.057*Math.cos(a),-.008,.057*Math.sin(a)],.0025,'steel')}
 const centers=[[cx+.083,.037],[cx-.045,.114],[cx-.045,-.031]];
 for(const [i,[x,z]]of centers.entries()){
  rod('Representative external source pedestal '+i,'target',chamber,[x,.897,z],[x,1.074,z],.045,'steel');
  disk('Head flange '+i,'target',chamber,[x,1.073,z],.055,.018,'bright');
  ring('Head retainer '+i,'target',chamber,[x,1.094,z],.048,.0381,.018,'steel');
  disk('Inert source face '+i,'target',chamber,[x,1.097,z],.0381,.008,i===0?'gold':i===1?'bright':'copper');
  for(let j=0;j<10;j++){const a=j*Math.PI/5;disk('Source retained bolt '+i+'.'+j,'target',chamber,[x+.049*Math.cos(a),1.084,z+.049*Math.sin(a)],.003,.004,'bright','y',6)}
 }
 // Shutter is a deliberately bounded dry inspection flap (not claimed installed layout).
 const flap=group('Inert shutter inspection pivot',chamber);flap.position.set(cx-.139,1.185,.079);
 rod('Shutter shaft','shutter',chamber,[cx-.139,1.166,.079],[cx-.139,1.194,.079],.013,'steel');
 box('Inferred shutter wall mounting bracket','shutter',chamber,[cx-.162,1.172,.079],[.020,.012,.032],'steel');
 ring('Inferred shutter fixed shaft bearing','shutter',chamber,[cx-.139,1.172,.079],.018,.0131,.012,'bright');
 // Separate concentric rotating collar over the fixed shaft; bearing below
 // creates 1 mm axial separation, while arm attaches to collar wall outside bore.
 ring('Inferred shutter moving annular collar','shutter',flap,[0,0,0],.018,.0131,.012,'steel');
 const arm=box('Shutter arm','shutter',flap,[.065,0,0],[.098,.012,.018],'steel',.002);
 const plate=disk('Inert shutter plate','shutter',flap,[.093,0,0],.080,.009,'bright');plate.userData.action='shutter';
 // Rear model retains only documentary exterior connectors and inferred louvers.
 const back=group('Rear passive service facade');
 for(const x of [-.30,.30])for(let i=0;i<15;i++){const y=.30+i*.044;box('Rear dark louver '+x+':'+i,'service',back,[x,y,-.450],[.40,.014,.009],'dark',.002);box('Rear louver lip '+x+':'+i,'service',back,[x,y+.008,-.455],[.402,.007,.012],'trim',.002)}
 for(const x of [-.54,0,.54])for(const y of [.19,1.69])screw('Rear panel retained screw '+x+':'+y,'service',back,[x,y,-.448],'z',.006);
 box('Inferred passive rear utility plate','service',back,[-.29,1.38,-.449],[.43,.25,.019],'trim',.004);
 for(let i=0;i<3;i++){const x=-.43+i*.13;disk('Passive capped sleeve '+i,'service',back,[x,1.40,-.469],.027,.025,'steel','z',16);disk('Blind end cap '+i,'service',back,[x,1.40,-.486],.019,.014,'dark','z',16)}
 box('Inferred lower cable blank','service',back,[.31,1.28,-.449],[.33,.18,.017],'edge',.004);
 for(let i=0;i<4;i++)disk('Blind rear socket silhouette '+i,'service',back,[.19+i*.078,1.28,-.464],.018,.018,'dark','z',24);
 // Visible right exterior blue service coil in photograph. No identification of contents.
 const co=[];for(let i=0;i<=160;i++){const a=i*2*Math.PI/20;co.push([.615+.021*Math.cos(a),.512-i*.0014,.315+.021*Math.sin(a)])}
 tube('Observed external coiled jacket','cable',root,co,.005,'blue');
 rod('External passive jacket upper end','cable',root,[.636,.512,.315],[.636,.91,.315],.005,'blue');
 box('Inferred exterior jacket mounting plate','cable',cab,[.600,.944,.315],[.006,.055,.045],'trim');
 rod('Inferred jacket passive strain relief','cable',cab,[.603,.944,.315],[.607,.944,.315],.011,'rubber');
 tube('Inferred top jacket attached elbow','cable',root,[[.636,.91,.315],[.636,.932,.315],[.624,.944,.315],[.607,.944,.315]],.005,'blue');
 const stop=group('Inert red stop relief',cab);stop.position.set(-.058,.734,.456);
 disk('Observed emergency collar','stop',stop,[0,0,.009],.032,.018,'gold','z');const cap=disk('Inert red relief','stop',stop,[0,0,.030],.022,.028,'red','z');cap.userData.action='stop';
 label('Legacy model header','cabinet',cab,[-.38,1.855,.4446],.34,.061,['PVD 75'],'#226b95','#bfc1ba');
 label('Manufacturer text header','cabinet',cab,[.37,1.856,.4446],.36,.061,['Kurt J. Lesker','Company'],'#226b95','#bfc1ba');
 const state={door:0,latch:0,stage:0,shutter:0,pressed:null};
 function apply(p){if(!p||!['door','latch','stage','shutter'].every(k=>Number.isFinite(p[k]))||p.door<0||p.door>1||p.latch<0||p.latch>1||p.shutter<0||p.shutter>1||Math.abs(p.stage)>Math.PI*2||p.pressed!==null&&!moves.has(p.pressed)&&p.pressed!=='stop')throw Error('Invalid dry pose');
  pivot.rotation.y=MODEL.doorAngle*p.door;latch.rotation.z=-.32*p.latch;stage.rotation.y=p.stage;flap.rotation.y=-.27*p.shutter;
  for(const o of moves.values())o.position.y=.017;cap.position.z=.030;if(p.pressed==='stop')cap.position.z=.025;else if(p.pressed)moves.get(p.pressed).position.y=.012;
  Object.assign(state,p);root.updateMatrixWorld(true);
 }
 function paint(){if(typeof document==='undefined')return;for(const o of labels){const {lines,ink,bg,w,h}=o.userData.label,cv=document.createElement('canvas');cv.width=1024;cv.height=Math.max(64,Math.round(1024*h/w));const c=cv.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,cv.width,cv.height);c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.font='700 '+Math.floor(cv.height/(lines.length*1.24))+'px "Twentieth Century", sans-serif';lines.forEach((s,i)=>c.fillText(s,cv.width/2,cv.height*(i+.5)/lines.length,cv.width*.94));const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;o.material=new T.MeshBasicMaterial({map});}}
 apply(state);
 return {root,owners,parts,labels,paint,state,apply,pivot,door,stage,flap,wafer,latch,metrics:()=>({meshes:parts.length,triangles:parts.reduce((n,o)=>n+(o.geometry.index?.count??o.geometry.attributes.position.count)/3,0),labels:labels.length,measured:false})};
}
export const pickVisible=(ray,root)=>ray.intersectObject(root,true).find(h=>{for(let x=h.object;x;x=x.parent){if(!x.visible)return false;if(x===root)return true}return false});
