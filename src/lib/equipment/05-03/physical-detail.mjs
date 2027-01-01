import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/05-03/dimension-icon.glb',bytes:1355852,sha:'93ef65e3276e1ad192b21e81b0989bf443491feded17f6d328342adfc09cc0ce'},history:{url:'/simulations/crystal-palace/working-models/05-03.glb.gz',bytes:172696,sha:'e7e8ca0aa6f6783a0d74e3245327efa5a49c3b592912c4a7e6c01c5704ce8196',rawBytes:1604036,rawSha:'8e2d04fbd9d2af4b1fce9e8e808206a75cf60638d1c6425bda63471b72aea797'}});
const mm=v=>v*.001;
export const DIMENSIONS=Object.freeze({hoodW:.9144,hoodD:.8128,hoodH:1.652778,deck:.733298,windowW:.32385,windowH:.29845,pad:.0254,spmW:.59436,spmD:.63754,spmH:.4064,chuck:.2,deskW:1.448562,deskD:1.202182,deskBaseW:1.0541,deskBaseD:.8636,beamLength:.000125,beamWidth:.00004,beamThickness:.0000034,tipHeight:.000015});
export const HISTORY_OFFSET=Object.freeze([.24014997482299805,0,1.4147992968559264]);
export const REST=Object.freeze({hatch:0,head:0,x:0,z:0,cut:0}),MAX_HATCH=82*Math.PI/180,RETRACT=20,X_SHIFT=35,Z_SHIFT=-40;
export const VIEWS=Object.freeze({
 overview:{eye:[2.85,2.1,3.05],target:[.72,.84,0],height:2.25,width:2.72},
 front:{eye:[.72,.86,3.1],target:[.72,.86,0],height:1.85,width:2.6},
 side:{eye:[-2.5,1.2,.03],target:[0,.84,0],height:2.0,width:1.72},
 rear:{eye:[2.65,1.65,-2.95],target:[.73,.83,0],height:2.14,width:2.75},
 hood:{eye:[.62,1.44,2.04],target:[0,1.13,.17],height:1.07,width:1.08},
 hatch:{eye:[.44,1.19,1.62],target:[0,1.035,.416],height:.44,width:.55},
 stand:{eye:[.62,.59,1.43],target:[0,.36,.12],height:.82,width:1.02},
 spm:{eye:[.7,1.38,1.15],target:[0,.96,.02],height:.64,width:.78,cut:1},
 stage:{eye:[.25,1.57,.63],target:[-.02,.901,.104],height:.38,width:.38,cut:1},
 head:{eye:[.22,1.18,.51],target:[-.02,1.015,.105],height:.245,width:.24,cut:1},
 optics:{eye:[.28,1.075,.20],target:[-.02,1.006,.097],height:.22,width:.21,cut:2},
 holder:{eye:[-.06,.975,.19],target:[-.02,.927,.111],height:.075,width:.076,cut:2},
 probe:{eye:[-.02034,.90650,.10975],target:[-.02,.9067147,.1101],height:.00032,width:.00032,cut:2},
 workstation:{eye:[2.2,1.8,2.0],target:[1.22,.77,.04],height:1.7,width:1.6},
 console:{eye:[1.99,1.06,-1.48],target:[1.47,.45,-.37],height:.77,width:.90,cut:3}
});
export const PARTS=Object.freeze({
 hood:'Legacy AVH-1000 integrated enclosure. OEM 2010–2011 diagrams fix overall envelope and small window; exact sheet, fittings and seal sections are inferred. Canopy is stationary; sectional view merely hides authored shell surfaces.',
 hatch:'Actual modeled left-side pivot, captive hinge pin and transparent 323.85 × 298.45 mm pane. Dry swing is illustrative, not a real interlock or operating instruction.',
 stand:'OEM-photo-based four braced isolation legs and leveling feet, transport caster and underdeck retrofit box; hidden isolator detail inferred, no working vibration calibration.',
 spm:'Legacy 200 mm chuck Dimension Icon microscope enclosure, nominal external dimensions and blue accent from period OEM photographs. The preserved original donor uses a different red/charcoal interpretation.',
 stage:'Supported documentary coarse position witness and same stationary inert coupon/chuck; limited chosen dry offsets, not the OEM travel, vacuum or fine AFM scan.',
 chuck:'True circular seated 200 mm nominal chuck and ring reliefs; channels are illustrative blind geometry, not pneumatic plumbing.',
 specimen:'Same inert 18 × 12 × 0.5 mm virtual coupon on chuck. Not a measured sample or acquired image.',
 head:'Coarse Z assembly and source head exterior based on labeled OEM diagram; chosen noncontact dry vertical retract, not actual approach or scan.',
 optics:'Passive source-diagram-inspired optical lever cross-section: conceptual diode/lens, tracking lens, reflecting mirror, detector and video objective. No live beam, alignment, detector response or measurement.',
 holder:'Illustrative supported air probe holder and clip; hidden mechanical design inferred. Metric probe lengths follow legacy RTESP-300 dimensions.',
 probe:'True-size 125 × 40 × 3.4 µm silicon cantilever, 15 µm tip, schematic apex and chip seating; a magnified viewing camera, never enlarged physical geometry or metrology.',
 controls:'Period Nanoscope V / Dimension stage controller external front panels, passive caps/ports. No live controls, voltages or copied software state.',
 workstation:'Period OEM independent workstation, broad sculpted dark top, three pale curved louver faces, fitted blank monitor, keyboard, mouse and trackball; source layout nominal, rack internals inferred.',
 fasteners:'Seated passive visible hardware; dimensions and arrangement inferred unless documented.',
 cables:'Passive externally seated cable shapes only. No connection, procedure, routing specification or electrical function.',
 plaque:'Authored documentary markings, not manufacturer-calibrated screens or certified warnings.'
});
const palette={cream:[0xcfcfc7,.44,.12],creamEdge:[0xb5b9b5,.49,.20],shellDark:[0x53575b,.65,.06],black:[0x23292a,.68,.05],rubber:[0x141b1b,.85,.03],steel:[0xb3bab8,.33,.78],satin:[0x9ea6a7,.44,.63],gray:[0x747c80,.38,.39],darkSteel:[0x444d51,.48,.59],blue:[0x146f9c,.41,.25],navy:[0x1d303e,.6,.15],screen:[0x162229,.39,.05],silicon:[0x576a74,.27,.54],gold:[0xb19b55,.46,.68],mirror:[0xc6d0d0,.16,.90],glass:[0x738f99,.22,.05],darkRed:[0x692d30,.39,.11],green:[0x3a6153,.55,.08],board:[0x40554b,.65,.12],paper:[0xe0e0d7,.65,.04]};
const D=733.298,B=D+25.4, CX=-20,CZ=110, CY=B+139.5;
const PIVX=-190,PIVZ=420;
export const WITNESS=Object.freeze({deck:mm(D),spmBase:mm(B),chuckTop:mm(CY),specTop:mm(CY+.5),tipRest:mm(CY+8.5),headRetract:mm(RETRACT),xShift:mm(X_SHIFT),zShift:mm(Z_SHIFT),hatchAxis:[mm(PIVX),0,mm(PIVZ)]});
export function validPose(p,terminal=false){return !!p&&Object.keys(p).length===5&&['hatch','head','x','z','cut'].every(k=>typeof p[k]==='number'&&Number.isFinite(p[k]))&&['hatch','head','x','z'].every(k=>p[k]>=0&&p[k]<=1&&(!terminal||p[k]===0||p[k]===1))&&[0,1,2,3].includes(p.cut)&&(p.head===1||p.x===0&&p.z===0);}
export function nextPose(p,action){if(!validPose(p,true)||!['hatch','head','x','z','cut'].includes(action))return null;const n={...p};if(action==='cut')n.cut=(p.cut+1)%4;else n[action]=1-p[action];return validPose(n,true)?n:null;}
export function createPhysical(paint=null){
 const root=new T.Group();root.name='Dimension Icon legacy AVH-1000 documentary physical reconstruction';
 const mats=Object.fromEntries(Object.entries(palette).map(([k,[color,roughness,metalness]])=>[k,new T.MeshStandardMaterial({name:k,color,roughness,metalness})]));
 mats.glazing=new T.MeshStandardMaterial({name:'Illustrative laminated access glass',color:0x91a7aa,roughness:.17,metalness:.05,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
 const parts={},labels=[],owners=new Map(),glazing=new Set(),shell=[],headSkin=[];
 function group(name,p=root,pos=[0,0,0]){const g=new T.Group();g.name=name;g.position.set(...pos.map(mm));p.add(g);return g;}
 function mesh(name,geo,mat,pos,owner,p=root,action=null){const o=new T.Mesh(geo,typeof mat==='string'?mats[mat]:mat);o.name=name;if(pos)o.position.set(...pos.map(mm));p.add(o);o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;owners.set(o,{owner,action});if(mat==='glazing')glazing.add(o);return o;}
 function box(n,m,q,s,o,p=root,a=null){return mesh(n,new T.BoxGeometry(...s.map(mm)),m,q,o,p,a);}
 function roundProfile(w,h,r){const x=w/2,y=h/2,k=Math.min(r,x,y),s=new T.Shape();s.moveTo(mm(-x+k),mm(-y));s.lineTo(mm(x-k),mm(-y));s.quadraticCurveTo(mm(x),mm(-y),mm(x),mm(-y+k));s.lineTo(mm(x),mm(y-k));s.quadraticCurveTo(mm(x),mm(y),mm(x-k),mm(y));s.lineTo(mm(-x+k),mm(y));s.quadraticCurveTo(mm(-x),mm(y),mm(-x),mm(y-k));s.lineTo(mm(-x),mm(-y+k));s.quadraticCurveTo(mm(-x),mm(-y),mm(-x+k),mm(-y));return s;}
 function extrude(n,m,q,s,d,o,p=root,a=null,axis='z'){const geo=new T.ExtrudeGeometry(s,{depth:mm(d),bevelEnabled:false,curveSegments:8});geo.translate(0,0,-mm(d/2));if(axis==='y')geo.rotateX(-Math.PI/2);if(axis==='x')geo.rotateY(Math.PI/2);return mesh(n,geo,m,q,o,p,a);}
 function round(n,m,q,s,r,o,p=root,a=null,axis='z'){return extrude(n,m,q,roundProfile(s[0],s[1],r),s[2],o,p,a,axis);}
 function cyl(n,m,q,r,d,o,p=root,axis='y',a=null,segs=48){const v=mesh(n,new T.CylinderGeometry(mm(r),mm(r),mm(d),segs),m,q,o,p,a);if(axis==='x')v.rotation.z=-Math.PI/2;if(axis==='z')v.rotation.x=Math.PI/2;return v;}
 function ring(n,m,q,r,ri,d,o,p=root,axis='y',a=null){const s=new T.Shape();s.absarc(0,0,mm(r),0,2*Math.PI,false);const h=new T.Path();h.absarc(0,0,mm(ri),0,2*Math.PI,true);s.holes.push(h);return extrude(n,m,q,s,d,o,p,a,axis);}
 function rod(n,m,A,B,r,o,p=root,a=null){const x=new T.Vector3(...A.map(mm)),y=new T.Vector3(...B.map(mm)),v=y.clone().sub(x);const k=mesh(n,new T.CylinderGeometry(mm(r),mm(r),v.length(),16),m,null,o,p,a);k.position.copy(x.clone().add(y).multiplyScalar(.5));k.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return k;}
 function cable(n,m,ps,r,o,p=root){const c=new T.CatmullRomCurve3(ps.map(q=>new T.Vector3(...q.map(mm))),false,'centripetal');return mesh(n,new T.TubeGeometry(c,Math.max(32,ps.length*10),mm(r),10,false),m,null,o,p);}
 function bolt(n,q,o,p=root,axis='z',r=2.6,h=2){return cyl(n,'steel',q,r,h,o,p,axis,null,6);}
 function label(n,lines,ink,q,w,h,p=root,rot=null,owner='plaque',action=null){const spec={name:n,lines,ink,bg:null,w:mm(w),h:mm(h),width:Math.max(128,Math.round(w*8)),height:Math.max(48,Math.round(h*8))};const map=paint?paint(spec):null;const mat=new T.MeshBasicMaterial({name:'Documentary source plaque '+n,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const o=mesh(n,new T.PlaneGeometry(mm(w),mm(h)),mat,q,owner,p,action);if(rot)o.rotation.set(...rot);o.userData.label=spec;labels.push(o);return o;}
 const stand=group('Grounded AVH isolation frame');parts.stand=stand;
 // Nominal leg-center extents are 28 by 27 inches in the manufacturer elevation.
 for(const x of [-355.6,355.6])for(const z of [-342.9,342.9]){
  const k=x+' '+z;
  box('Observed hollow-look rectangular isolation leg '+k,'cream',[x,340,z],[82,632,82],'stand',stand);
  cyl('Leveling foot rubber grounded '+k,'rubber',[x,10,z],40,20,'stand',stand);
  cyl('Leveling foot connecting boss '+k,'steel',[x,23,z],25,6,'stand',stand);
  cyl('Passive mount lower seat '+k,'darkSteel',[x,662,z],45,12,'stand',stand);
  cyl('Inferred isolation seat body '+k,'gray',[x,685,z],43,34,'stand',stand);
  cyl('Upper isolation deck contact '+k,'steel',[x,707,z],46,10,'stand',stand);
  box('Observed upper side gusset mount '+k,'creamEdge',[x,632,z],[84,14,105],'stand',stand);
  box('Observed lower foot square recessed plate '+k,'darkSteel',[x,65,z+42],[27,17,2],'stand',stand);
  for(const dx of [-13,13])bolt('Fixed lower foot hardware '+k+' '+dx,[x+dx,65,z+43.5],'fasteners',stand,'z',2,1);
 }
 for(const x of [-355.6,355.6]){
  for(const z of [-342.9,342.9]){const dir=z>0?-1:1;const p=new T.Shape();p.moveTo(0,0);p.lineTo(mm(-dir*110),0);p.lineTo(0,mm(-138));p.closePath();extrude('Visible triangular isolation deck gusset '+x+' '+z,'cream',[x,D-35,z],p,12,'stand',stand,null,'x');}
  box('Side lower support rail '+x,'creamEdge',[x,105,0],[38,45,603.8],'stand',stand);
  box('Side upper support rail '+x,'cream',[x,614,0],[34,33,603.8],'stand',stand);
  rod('Visible diagonal rectangular-style side brace '+x,'creamEdge',[x,120,302],[x,608,-302],15,'stand',stand);
 }
 for(const z of [-342.9,342.9])box('Lower transverse grounded frame '+z,'creamEdge',[0,105,z],[629.2,42,38],'stand',stand);
 rod('Rear diagonal support brace','creamEdge',[-315,121,-342.9],[315,600,-342.9],16,'stand',stand);
 for(const x of [-210,210]){
  box('Inboard transport caster mounting plate '+x,'steel',[x,79,-342.9],[54,10,52],'stand',stand);
  const c=group('Inboard passive caster '+x,stand,[x,0,-342.9]);
  for(const dx of [-14,14])box('Transport caster fork '+x+' '+dx,'steel',[dx,49,0],[4,50,34],'stand',c);
  cyl('Raised transport caster tire '+x,'rubber',[0,30,0],27,20,'stand',c,'x');
  cyl('Captive caster axle '+x,'steel',[0,30,0],5,35,'stand',c,'x');
 }
 box('Isolation table structural lower plate','creamEdge',[0,D-32,0],[914.4,12,812.8],'stand',stand);
 box('Isolation table stationary upper deck','cream',[0,D-13,0],[914.4,26,812.8],'stand',stand);
 for(const x of [-420,420])for(const z of [-380,380])bolt('Deck edge captive fastening '+x+' '+z,[x,D+.8,z],'fasteners',stand,'y',3,1.6);
 // Intrinsic fixed canopy geometry; section visibility is not a moving hood.
 const canopy=group('Stationary acoustic housing skin');parts.canopy=canopy;
 function S(o){shell.push(o);return o;}
 const yTop=1652.778,yBreak=1264,zRoof=190,zFront=406.4;
 const profile=new T.Shape();for(const [i,[z,y]]of [[-406.4,D],[406.4,D],[406.4,yBreak],[zRoof,yTop],[-406.4,yTop]].entries()){if(i===0)profile.moveTo(mm(-z),mm(y));else profile.lineTo(mm(-z),mm(y));}profile.closePath();
 for(const x of [-448.2,448.2])S(extrude('Fixed five-sided acoustic side sheet '+x,'cream',[x,0,0],profile,18,'hood',canopy,null,'x'));
 S(box('Fixed rear enclosure skin','cream',[0,(D+yTop)/2,-397.4],[878.4,yTop-D,18],'hood',canopy));
 S(box('Fixed horizontal roof','cream',[0,yTop-9,(-406.4+zRoof)/2],[878.4,18,zRoof+406.4],'hood',canopy));
 const L=Math.hypot(yTop-yBreak,zFront-zRoof),t=Math.atan2(zFront-zRoof,yTop-yBreak);
 const sl=S(box('Observed sloping stationary canopy face','cream',[0,(yTop+yBreak)/2-7*Math.sin(t),(zFront+zRoof)/2-7*Math.cos(t)],[878.4,L,14],'hood',canopy));sl.rotation.x=-t;
 S(box('Observed dark canopy separation reveal','shellDark',[0,yBreak-4,398],[878.4,5,14],'hood',canopy));
 for(const x of [-260,260]){
  S(box('Observed upper canopy hinge leaf '+x,'steel',[x,yTop-.3,zRoof-22],[62,3,34],'hood',canopy));
  S(cyl('Observed fixed roof hinge pin '+x,'steel',[x,yTop+2,zRoof-4],3.2,62,'hood',canopy,'x'));
 }
 // Lower face is four genuinely separate panels around a clear access aperture.
 const YC=1035,AX=172,AY=159,ZF=397.4;
 for(const x of [-1,1])S(box('Fixed front aperture cheek '+x,'cream',[x*(AX+439.2)/2,(D+yBreak-7)/2,ZF],[439.2-AX,yBreak-7-D,18],'hood',canopy));
 for(const [n,lo,hi]of [['lower',D,YC-AY],['upper',YC+AY,yBreak-7]])S(box('Fixed front aperture '+n+' panel','cream',[0,(lo+hi)/2,ZF],[344,hi-lo,18],'hood',canopy));
 for(const x of [-174,174])S(box('Fixed acoustic window gasket upright '+x,'rubber',[x,YC,407.65],[4,326,2.5],'hood',canopy));
 for(const y of [YC-161,YC+161])S(box('Fixed acoustic window gasket rail '+y,'rubber',[0,y,407.65],[344,4,2.5],'hood',canopy));
 const hatch=group('Shared moving window hatch and hardware',root,[PIVX,0,PIVZ]);parts.hatch=hatch;
 const h=group('Hatch closed datum',hatch,[-PIVX,0,-PIVZ]);
 for(const x of [-173,173])box('Moving window frame upright '+x,'creamEdge',[x,YC,416.4],[22.15,343,15],'hatch',h,'hatch');
 for(const y of [YC-160.3625,YC+160.3625])box('Moving window frame transverse rail '+y,'creamEdge',[0,y,416.4],[323.85,21.275,15],'hatch',h,'hatch');
 box('Moving actual documented clear window','glazing',[0,YC,416.4],[323.85,298.45,5],'hatch',h,'hatch');
 for(const x of [-162.5,162.5])box('Moving hidden glazing capture rail '+x,'rubber',[x,YC,416.4],[2,298.45,6],'hatch',h,'hatch');
 for(const y of [YC-149.75,YC+149.75])box('Moving hidden glazing capture strip '+y,'rubber',[0,y,416.4],[323.85,2,6],'hatch',h,'hatch');
 // Two real coaxial split pin joints, moving knuckles clear fixed knuckles.
 for(const yy of [YC-117,YC+117]){
  S(cyl('Stationary captive window hinge pin '+yy,'steel',[PIVX,yy,PIVZ],2.9,36,'hood',canopy,'y'));
  for(const d of [-12,12]){
   S(ring('Stationary outer window hinge knuckle '+yy+' '+d,'steel',[PIVX,yy+d,PIVZ],5.5,3.15,10,'hood',canopy,'y'));
   S(box('Stationary seated hinge leaf '+yy+' '+d,'steel',[PIVX-13,yy+d,412.1],[16,10,12],'hood',canopy));
   S(bolt('Hinge leaf fixed screw '+yy+' '+d,[PIVX-15,yy+d,419],'fasteners',canopy,'z',2,1.8));
  }
  ring('Moving central window hinge knuckle '+yy,'steel',[PIVX,yy,PIVZ],5.5,3.15,11,'hatch',h,'y','hatch');
  box('Moving hinge leaf seated to window sash '+yy,'steel',[PIVX+9,yy,420],[10,11,6],'hatch',h,'hatch');
 }
 for(const x of [-167,167])for(const y of [YC-158,YC+158])bolt('Moving frame captive screw '+x+' '+y,[x,y,424.8],'hatch',h,'z',2.2,1.8);
 for(const y of [YC-46,YC+46]){box('Moving latch grip base '+y,'steel',[172,y,425.8],[14,16,4],'hatch',h,'hatch');rod('Moving latch grip standoff '+y,'steel',[172,y,427],[172,y,444],5,'hatch',h,'hatch');}
 rod('Moving right access hatch latch grip','steel',[172,YC-46,444],[172,YC+46,444],5,'hatch',h,'hatch');
 for(const x of [-248,248])S(rod('Fixed lower canopy grasp standoff '+x,'steel',[x,807,406.4],[x,807,424],4,'hood',canopy));
 S(rod('Observed long stationary lower front handle','steel',[-248,807,424],[248,807,424],4,'hood',canopy));
 S(label('Observed hood manufacturer marking',['BRUKER'],'#154b75',[-319,1218,406.55],142,25,canopy));
 S(label('Observed hood instrument marking',['DIMENSION ICON'],'#27373d',[322,779,406.55],180,25,canopy));
 for(const x of [-410,410])for(const y of [775,1225])S(bolt('Fixed front acoustic sheet screw '+x+' '+y,[x,y,407.4],'fasteners',canopy));
 // The documented exact 25.4mm pad and 594.36 × 637.54 × 406.4 SPM envelope.
 const spm=group('Legacy Dimension Icon SPM stationary base and gantry');parts.spm=spm;
 box('Documented 25.4 mm silicone isolation mat','rubber',[0,D+12.7,0],[589,25.4,627],'spm',spm);
 round('Exact SPM lower front-shape plinth','black',[0,B+10,0],[594.36,637.54,20],22,'spm',spm,null,'y');
 round('Period blue trim continuous belt','blue',[0,B+24,0],[594.36,637.54,8],22,'spm',spm,null,'y');
 round('Cast main silver base','cream',[0,B+60,0],[594.36,637.54,64],22,'spm',spm,null,'y');
 for(const x of [-236,236])round('Raised side stage cover '+x,'cream',[x,B+120,0],[120,510,56],18,'spm',spm,null,'y');
 box('SPM rear fixed lower gantry mounting deck','creamEdge',[-20,B+119,-167],[426,54,116],'spm',spm);
 for(const x of [-198,155]){
  round('Main stationary silver upright '+x,'cream',[x,B+238,-170],[70,230,112],14,'spm',spm);
  box('Fixed upright dark recessed vertical strip '+x,'darkSteel',[x,B+238,-111],[40,170,6],'spm',spm);
  for(const y of [B+161,B+315])bolt('Gantry upright captive front screw '+x+' '+y,[x,y,-107.4],'fasteners',spm);
 }
 round('Legacy rounded upper bridge housing','cream',[-21,B+378.2,-170],[426,56.4,112],19,'spm',spm);
 box('Observed upper thin blue accent relief','blue',[-21,B+395,-113.5],[390,4,1],'spm',spm);
 round('Blank left status display fitted bezel','black',[-149,B+370,-111.5],[83,31,5],5,'spm',spm);
 round('Blank dark blue LCD glass','screen',[-149,B+370,-108],[73,22,2],3,'spm',spm);
 label('Static unpowered LCD legend',['ICON SPM'],'#aeb9bb',[-149,B+370,-106.85],58,11,spm);
 for(const x of [-198,155]){
  box('Observed narrow front dark connector panel '+x,'black',[x,B+270,-106],[33,86,5],'spm',spm);
  for(const y of [B+242,B+270,B+298]){
   round('Passive fitted connector shell '+x+' '+y,'steel',[x,y,-102],[18,12,4],2,'spm',spm);
   box('Passive blind connector recess '+x+' '+y,'black',[x,y,-99.5],[12,6,1],'spm',spm);
  }
 }
 label('SPM visible legacy identification',['DIMENSION ICON'],'#1e3542',[171,B+64,319],180,25,spm);
 // Fixed paired parallel supports. Wide true carriage support shadows move only with documentary coarse X / Z axes.
 for(const x of [-99,59]){
  box('Fixed lower longitudinal carriage guide '+x,'darkSteel',[x,B+97,95],[30,10,320],'stage',spm);
  box('Fixed lower guide rail bright top '+x,'steel',[x,B+104.5,95],[24,5,320],'stage',spm);
  for(const z of [-50,240])bolt('Fixed long guide end screw '+x+' '+z,[x,B+107.5,z],'fasteners',spm,'y',3,1);
 }
 const zStage=group('Same passive source longitudinal coarse carriage',spm);parts.z=zStage;
 for(const x of [-99,59])box('Captive carriage longitudinal slide shoe '+x,'gray',[x,B+113,110],[38,12,160],'stage',zStage,'z');
 box('Longitudinal stage crossmember','darkSteel',[CX,B+122,110],[238,6,196],'stage',zStage,'z');
 for(const z of [65,155])box('Supported transverse X rail '+z,'steel',[CX,B+127, z],[238,4,17],'stage',zStage,'x');
 const xStage=group('Same transverse coarse chuck assembly',zStage);parts.x=xStage;
 for(const z of [65,155])box('Same transverse guide shoe '+z,'gray',[CX,B+131,z],[176,4,22],'stage',xStage,'x');
 box('Chuck carrier fitted central platform','satin',[CX,B+135,CZ],[220,4,190],'stage',xStage,'x');
 cyl('Exact nominal 200 mm same chuck','steel',[CX,CY-1.25,CZ],100,2.5,'chuck',xStage,'y','x',128);
 // Blind relief strips sit on the same chuck; no vacuum holes drilled through it.
 for(const r of [42,66,86])ring('Seated passive circular chuck groove relief '+r,'darkSteel',[CX,CY+.05,CZ],r+.35,r-.35,.10,'chuck',xStage);
 const coupon=box('Same inert 18 x 12 mm coupon','silicon',[CX,CY+.25,CZ],[18,.5,12],'specimen',xStage);parts.specimen=coupon;
 // Coarse Z drive: actual stationary rails, shoes and documentary source travel, never approach/contact.
 const zDrive=group('Stationary head dovetail and coarse travel guide',spm);parts.guide=zDrive;
 box('Fixed full height rear dovetail support backplate','darkSteel',[CX,B+248,-119],[110,208,10],'head',zDrive);
 for(const x of [-48,8]){box('Stationary vertical head guide rail '+x,'steel',[x,B+254,-96],[14,160,14],'head',zDrive);box('Fixed rear head guide rail bracket '+x,'darkSteel',[x,B+255,-108.5],[22,170,11],'head',zDrive);}
 const head=group('Same moving passive scanner and optics head',spm);parts.head=head;
 for(const x of [-48,8]){box('Moving vertical guide capture shoe '+x,'gray',[x,B+248,-81.7],[25,80,14],'head',head,'head');for(const k of [-1,1])box('Moving actual guide capture side lip '+x+' '+k,'gray',[x+k*8.7,B+248,-92],[3,80,8],'head',head,'head');}
 box('Head carriage cantilevered support arm','darkSteel',[CX,B+260,-6],[85,38,142],'head',head,'head');
 function H(o){headSkin.push(o);return o;}
 H(round('Observed scanner front silver cover','cream',[CX,B+251,110],[78,93,2],14,'head',head,'head'));
 for(const dx of [-37,37])H(round('True separate scanner side skin '+dx,'cream',[CX+dx,B+251,90],[3,83,40],1.4,'head',head,'head'));
 H(box('True scanner upper seated closure plate','creamEdge',[CX,B+294.5,90],[72,6,40],'head',head,'head'));
 H(round('Observed scanner rear metallic case','gray',[CX,B+251,67],[78,93,8],14,'head',head,'head'));
 H(box('Observed head underside sensor cover','creamEdge',[CX,B+207,90],[72,7,36],'head',head,'head'));
 for(const x of [CX-15,CX+15]){
  H(cyl('Observed upper passive laser trim cap '+x,'black',[x,B+304,86],6.5,13,'head',head,'y','head'));
  H(cyl('Upper cap mounted shoulder '+x,'steel',[x,B+297,86],8,2,'head',head,'y','head'));
 }
 for(const y of [B+233,B+254]){
  H(cyl('Observed lateral passive detector mirror knob '+y,'black',[CX-43.4,y,90],6.5,10,'head',head,'x','head'));
  H(cyl('Detector knob fitted collar '+y,'steel',[CX-38.9,y,90],8,1,'head',head,'x','head'));
 }
 H(round('Passive front detector observation window','darkRed',[CX-19,B+267,111.5],[18,13,1],3,'head',head,'head'));
 H(label('Scanner front documentary mark',['ICON'],'#2a414a',[CX+13,B+244,111.15],28,8,head,null,'head','head'));
 // Fixed-to-moving companion optical microscope: left curved black optic column and tilted objective.
 box('Fitted optical microscope lateral attachment bridge','darkSteel',[-85,B+276,-16],[48,18,28],'optics',head);
 box('Optical microscope seated upper back mount','darkSteel',[-108,B+278,-24],[55,31,48],'optics',head);
 cyl('Vertical optical microscope housing','black',[-108,B+235,0],21,90,'optics',head);
 rod('Inferred rigid angled video optical barrel','black',[-108,B+202,0],[-67,B+168,79],18,'optics',head);
 const barrel=rod('Passive observed objective front sleeve','steel',[-67,B+168,79],[-59,B+161,94],15,'optics',head);
 const lens=cyl('Passive silver-grey objective window','glass',[-58,B+160,96],12,2,'optics',head);lens.quaternion.copy(barrel.quaternion);
 // Visible conceptual optical lever parts only when sectional head cover is hidden; no active laser/ray or settings.
 const inn=group('Documentary conceptual optical elements behind the outer head cover',head);parts.optics=inn;
 box('Inferred nonfunctional carrier backing for optical elements','darkSteel',[CX,B+251,75.4],[62,78,4],'optics',inn);
 box('Conceptual passive diode body','black',[CX+14,B+282,83],[15,12,18],'optics',inn);
 cyl('Conceptual collimating lens barrel','steel',[CX+14,B+273,83],7,6,'optics',inn);
 cyl('Conceptual collimating passive lens','glass',[CX+14,B+269.5,83],5,1,'optics',inn);
 box('Conceptual fixed mirror support','gray',[CX-12,B+222,83],[13,8,16],'optics',inn);
 const mir=box('Conceptual fixed reflective surface','mirror',[CX-12,B+226.5,83],[11,1,14],'optics',inn);mir.rotation.z=.25;
 box('Conceptual photodetector support','darkSteel',[CX-24,B+267,82],[8,28,16],'optics',inn);
 for(const y of [-1,1])for(const z of [-1,1])box('Conceptual four quadrant detector element '+y+' '+z,'darkRed',[CX-19.5,B+267+y*4,82+z*4],[1,7,7],'optics',inn);
 box('Conceptual green isolated preamplifier substrate','board',[CX,B+251,72.2],[58,68,2.4],'optics',inn);
 // Exact metric holder and probe scale. Tip apex clear by chosen 8 mm at lowest pose.
 const tipY=CY+8.5,beamY=tipY+.015+.0017;
 ring('Scanner exterior tube upper sleeve','gray',[CX,B+190,110],14,8.5,27,'head',head);
 ring('Same lower scanner tube','steel',[CX,(B+177+tipY+23)/2,110],10,7.1,B+177-(tipY+23),'head',head);
 cyl('Passive tracking lens visible conceptual disc','glass',[CX,tipY+23,110],7.3,2,'optics',head);
 box('Same air probe holder neck','darkSteel',[CX,tipY+19,110],[20,6,20],'holder',head);
 box('Same supported air holder lower block','darkSteel',[CX,tipY+10.2,110],[14,11.6,18],'holder',head);
 box('Same lower probe retaining clip','gold',[CX,tipY+2.3783,111.9],[5,4.0434,5.5],'holder',head);
 // True metric chip end touches beam end at z=110.1625; exact beam length .125 mm.
 box('Same inert silicon substrate chip','silicon',[CX,beamY+.17,112.0375],[1.6,.34,3.75],'holder',head);
 box('Metric RTESP-300 rectangular cantilever 125 x 40 x 3.4 micrometres','silicon',[CX,beamY,110.10],[.04,.0034,.125],'probe',head);
 const tip=mesh('Metric schematic 15 micrometre silicon tip',new T.ConeGeometry(mm(.0055),mm(.015),4),'silicon',[CX,tipY+.0075,110.049],'probe',head);tip.rotation.z=Math.PI;
 // Flexible illustrative cable geometry is built as source-owned continuous short overlapping capsules, endpoints stay seated.
 const wire=group('Passive scanner umbilical anchored at both ends',spm);parts.wire=wire;
 const segments=[];
 for(let i=0;i<16;i++)segments.push(cyl('Passive head jacket segment '+i,'black',[0,0,0],3.1,1,'cables',wire));
 function wirePose(u){
  const A=new T.Vector3(mm(CX),mm(B+300+RETRACT*u),mm(76)),D1=new T.Vector3(mm(155),mm(B+298),mm(-98));
  const pts=[A,new T.Vector3(mm(30),mm(B+338+RETRACT*u),mm(65)),new T.Vector3(mm(109),mm(B+329),mm(-20)),D1];
  const c=new T.CatmullRomCurve3(pts,false,'centripetal');for(let i=0;i<segments.length;i++){const a=c.getPoint(i/16),b=c.getPoint((i+1)/16),v=b.clone().sub(a);segments[i].position.copy(a.clone().add(b).multiplyScalar(.5));segments[i].quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());segments[i].scale.y=(v.length()+.0018)/.001;}
 }
 box('Moving scanner jacket socket seated on head','black',[CX,B+299.8,76],[12,7.4,12],'cables',head);
 box('Fixed scanner jacket socket seated on bridge','black',[155,B+298,-104],[16,13,12],'cables',spm);
 // Separate legacy OEM workstation: 57.03 x 47.33 in top, 41.5 x 34 in cabinet.
 const ws=group('Independent legacy NanoScope V control workstation');parts.workstation=ws;
 const WX=1220,BASEW=1054.1,BASED=863.6,TW=1448.562,TD=1202.182;
 for(const x of [WX-BASEW/2+38,WX+BASEW/2-38])for(const z of [-390,390]){
  cyl('Workstation grounded foot '+x+' '+z,'rubber',[x,13,z],30,26,'workstation',ws);
  cyl('Workstation foot collar '+x+' '+z,'steel',[x,29,z],18,6,'workstation',ws);
 }
 box('Stationary broad workstation base plinth','creamEdge',[WX,40,0],[BASEW,16,BASED],'workstation',ws);
 for(const x of [WX-BASEW/2+8,WX+BASEW/2-8]){
  round('Independent workstation fitted side return '+x,'cream',[x,385,0],[16,675,BASED-16],5,'workstation',ws);
  box('Stationary desk upper support side rail '+x,'creamEdge',[x,730,0],[16,20,BASED-16],'workstation',ws);
 }
 const rackBack=box('Workstation fixed rear closed panel','creamEdge',[WX,385,-BASED/2+7],[BASEW-32,674,14],'workstation',ws);
 box('Workstation raised top supporting rail','creamEdge',[WX,733,0],[BASEW,14,BASED],'workstation',ws);
 // Actual recessed stationary cabinet louvers, 3 front faces with physically separated horizontal leaves.
 const FW=340;
 for(let col=0;col<3;col++){
  const x=WX+(col-1)*351.2;
  box('Recessed dark workstation louver backing '+col,'shellDark',[x,380,416],[FW,656,14],'workstation',ws);
  for(const dx of [-166,166])round('Pale curved-style louver upright '+col+' '+dx,'cream',[x+dx,380,432],[8,670,18],3,'workstation',ws);
  for(const y of [51,709])round('Pale lower or upper louver rail '+col+' '+y,'cream',[x,y,432],[324,12,18],3,'workstation',ws);
  for(let i=0;i<35;i++){
   const y=62+i*18.5;
   const w=317-8*Math.cos(i*Math.PI/34);
   const slat=round('Actual passive ventilated louver slat '+col+' '+i,'cream',[x,y,432],[w,11,18],3,'workstation',ws);slat.rotation.x=-.12;
   // Stile inner ribs support slat ends at every y.
  }
  for(const dx of [-156,156])box('Hidden continuous seated louver slat carrier '+col+' '+dx,'creamEdge',[x+dx,380,424],[19,648,16],'workstation',ws);
 }
 function legacyDeskProfile(w,d){const a=w/2,b=d/2,S=new T.Shape(),q=(x,y)=>[mm(x*a),mm(y*b)];S.moveTo(...q(-.82,1));S.lineTo(...q(.78,1));S.quadraticCurveTo(...q(1,1),...q(1,.74));S.lineTo(...q(1,-.68));S.quadraticCurveTo(...q(1,-1),...q(.74,-1));S.lineTo(...q(.47,-1));S.bezierCurveTo(...q(.30,-1),...q(.29,-.84),...q(.12,-.84));S.bezierCurveTo(...q(-.05,-.84),...q(-.24,-.92),...q(-.49,-.98));S.quadraticCurveTo(...q(-.64,-1),...q(-.80,-1));S.quadraticCurveTo(...q(-1,-1),...q(-1,-.76));S.lineTo(...q(-1,.76));S.quadraticCurveTo(...q(-1,1),...q(-.82,1));return S;}
 extrude('Nominal broad Corian black desktop','navy',[WX,752,0],legacyDeskProfile(TW,TD),24,'workstation',ws,null,'y');
 extrude('Satin thin desktop perimeter lower trim','steel',[WX,738.5,0],legacyDeskProfile(TW-5,TD-5),3,'workstation',ws,null,'y');
 label('Workstation passive identity mark',['NANOSCOPE V'],'#deddd5',[WX+520,764.12,380],225,35,ws,[-Math.PI/2,0,0]);
 // Two actual period controller external faces in open lower console right bay only visible via rear inspection. No electric internals.
 for(const x of [WX+40,WX+460])for(const z of [-260,230])box('Stationary controller shelf support upright '+x+' '+z,'darkSteel',[x,385,z],[20,674,20],'controls',ws);
 for(const [i,y]of [[0,515],[1,380]]){
  const x=WX+250;
  box('Passive controller shelf '+i,'steel',[x,y-53,-60],[416,10,620],'controls',ws);
  box('Passive controller enclosure '+i,'gray',[x,y,-55],[405,96,610],'controls',ws);
  round('Controller rear external fitted panel '+i,'creamEdge',[x,y,-362],[405,96,4],4,'controls',ws);
  for(const dx of [-125,110]){
   cyl('Controller passive rear fan surround '+i+' '+dx,'darkSteel',[x+dx,y,-365],33,2,'controls',ws,'z');
   for(let k=-3;k<=3;k++)box('Controller actual rear fan grille rail '+i+' '+dx+' '+k,'steel',[x+dx,y+k*8,-367],[2*Math.sqrt(30*30-(k*8)**2),2,2],'controls',ws);
  }
  box('Controller passive rear blind socket '+i,'black',[x-20,y,-365],[27,24,2],'controls',ws);
  label('Rear controller documentary identity '+i,[i?'DIMENSION STAGE CONTROLLER':'NANOSCOPE V'],'#303d41',[x,y+36,-364.2],185,15,ws,[0,Math.PI,0]);
 }
 // Stationary blank monitor with seated desk stand, detailed keyboard, mouse and trackball.
 round('Grounded monitor desk foot','black',[WX-155,774,-108],[300,195,20],32,'workstation',ws,null,'y');
 box('Monitor mounted pedestal','black',[WX-155,843.5,-135],[60,123,58],'workstation',ws);
 round('Unpowered monitor exterior case','black',[WX-155,1095,-112],[650,384,45],16,'workstation',ws);
 round('Monitor dark bezel inner passive panel','screen',[WX-155,1095,-88.5],[617,347,2],10,'workstation',ws);
 label('Blank display documentary caption',['DISPLAY OFF'],'#aab4b4',[WX-155,944,-87.35],175,22,ws);
 round('Passive keyboard body feet seated on desk','black',[WX-155,773,247],[450,160,18],12,'workstation',ws,null,'y');
 for(let r=0;r<5;r++)for(let c=0;c<19;c++){if(r===4&&c>=5&&c<=12)continue;round('Seated inactive keyboard key '+r+' '+c,'darkSteel',[WX-362+c*23,783,193+r*25],[19,20,2],2,'workstation',ws,null,'y');}
 round('Seated inactive keyboard space bar','darkSteel',[WX-155,783,293],[178,20,2],2,'workstation',ws,null,'y');
 round('Desk-seated dark mouse','black',[WX+175,777,251],[70,101,26],28,'workstation',ws,null,'y');
 box('Mouse passive split mark','gray',[WX+175,790.2,267],[1,.4,38],'workstation',ws);
 round('Separate passive trackball base','cream',[WX-457,776,244],[115,128,24],15,'workstation',ws,null,'y');
 const track=mesh('Passive cream trackball sphere',new T.SphereGeometry(mm(24),32,16),'gray',[WX-457,789,244],'workstation',ws);
 // Inferred fitted connection cable, endpoints on source structure, not electrical routing instructions.
 const ebox=group('Visible underdeck external electronics box',stand);parts.ebox=ebox;
 box('Observed underdeck e-box body','creamEdge',[244,446,-82],[159,232,310],'stand',ebox);
 box('E-box supported lower bracket','steel',[244,324,-82],[159,12,310],'stand',ebox);
 box('E-box bracket seated at right rail','steel',[318,451,-82],[8,242,310],'stand',ebox);
 box('E-box bracket actual connection to rear right isolation leg','steel',[318,445,-284],[14,26,125],'stand',ebox);
 for(let i=0;i<8;i++)box('Observed blind vent relief on external e-box '+i,'darkSteel',[324,365+i*22, -82],[2,3,165],'stand',ebox);
 cable('Passive external inter-station cable','black',[[300,720,-250],[416,650,-294],[526,522,-325],[WX-BASEW/2+8,455,-423]],5,'cables',root);
 function apply(p){
  if(!validPose(p))throw new Error('invalid documentary pose');
  hatch.rotation.y=-MAX_HATCH*p.hatch;head.position.y=mm(RETRACT*p.head);xStage.position.x=mm(X_SHIFT*p.x);zStage.position.z=mm(Z_SHIFT*p.z);
  wirePose(p.head);canopy.visible=p.cut===0||p.cut===3;hatch.visible=p.cut===0||p.cut===3;rackBack.visible=p.cut!==3;for(const q of headSkin)q.visible=p.cut!==2;inn.visible=p.cut===2;
  root.updateMatrixWorld(true);return p;
 }
 apply(REST);
 return {root,owners,glazing,labels,parts,apply,shell,headSkin,wireSegments:segments};
}
export const buildPhysical=createPhysical;
export function fit(camera,view,aspect){
 const v=typeof view==='string'?VIEWS[view]:view;if(!v||!Number.isFinite(aspect)||aspect<=0)throw new Error('invalid source camera');
 const height=Math.max(v.height,v.width/aspect);camera.left=-height*aspect/2;camera.right=height*aspect/2;camera.top=height/2;camera.bottom=-height/2;camera.near=(v===VIEWS.probe?1e-6:.002);camera.far=v===VIEWS.probe?.006:12;camera.zoom=1;camera.position.set(...v.eye);camera.up.set(0,1,0);camera.lookAt(new T.Vector3(...v.target));camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return new T.Vector3(...v.target);
}
export function viewPlan(view,aspect){const c=new T.OrthographicCamera();const target=fit(c,view,aspect);return {camera:c,target};}
export function pickVisible(ray,active,glazing=new Set()){return ray.intersectObject(active,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;const materials=Array.isArray(h.object.material)?h.object.material:[h.object.material];return !glazing.has(h.object)&&materials.every(m=>m&&!m.transparent)})||null;}
