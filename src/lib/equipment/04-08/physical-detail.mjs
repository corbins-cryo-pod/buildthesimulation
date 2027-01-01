import * as T from 'three';
export const SOURCE=Object.freeze({
 oem:'https://www.disco.co.jp/eg/products/grinder/dag810.html',
 facility:'https://nanofabrication.nd.edu/facilities/equipment/disco-grinder/',
 photograph:'https://nanofabrication.nd.edu/assets/522992/600x/disco_grinder.jpg',
 brochure:'https://discochina.com/products/catalog/pdf/dag810.pdf',
 enclosurePhoto:'https://www.bridgetronic.com/products/60571',
 chamberPhoto:'https://www.bridgetronic.com/cdn/shop/files/IMG_6052-chuck-table.jpg?crop=center&height=800&v=1737537583&width=800',
 interiorPhoto:'https://dynamicmos.com/equipment/1242'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-08/disco-dag810.glb',bytes:62520,sha:'9ff8a300efd249d1f4a7dcb1264ff9c8a3a95cb06661fd18dd7e86f0795a5128'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-08.glb.gz',bytes:20969,sha:'173ea04d6ecb6f4868eadc4968e390be9c90a4d2b0df283c0e325a6710810d70',rawBytes:49728,rawSha:'3ffd4c71a7dde27bb4834dfc136cec1cad1cdc9e223992b3a2790ac246d41c3f'})
});
// Only this exterior nominal envelope, single chuck and Φ200 mm documentary
// disc are manufacturer-specified. The coordinates below are illustrative.
export const nominal=Object.freeze([.600,1.780,1.700]),REST=Object.freeze({lid:0,travel:0,head:0,cut:0}),X=-.27;
export const descriptions=Object.freeze({
 cabinet:'Observed tall cream cabinet, folded outer faces, lower front access panel and small captive recessed closures. Exterior nominal dimensions from DISCO; exact panel divisions and all concealed supports inferred.',
 controls:'Observed charcoal upper console, blank unpowered display, two vertical indicator silhouettes, passive key faces and red/yellow button relief. No functional status, control, gauge or equipment command.',
 tray:'Observed two stainless windowed sloping cover panels and centered handle. Fixed rear glazing and one rigid dry inspection lid, hinges and passive side spring forms inferred from photographs. No interlock or operating instruction.',
 lid:'One movable dry inspection lid with actual clear tinted aperture, U handle and pin joints. Source photographs show a raised front cover; illustrated angle and hinge location are not measured from hardware.',
 chuck:'One single inert chuck assembly on a model-only translating carriage; the OEM diagram indicates distinct spatial locations for the same table. All model-only travel dimensions inferred. No wafer retention, vacuum or process motion.',
 wafer:'Removable-looking but permanently seated inert 200 mm reference disc with a simple witness marking. No real sample thickness, fixture or material property is modeled.',
 spindle:'OEM source identifies one vertical spindle. A capped nonworking dummy head and dry inspect-only vertical translation, with explicit positive clearance at every posture. No active wheel, motor, abrasive or actual contact.',
 guide:'Inferred dry visual guide and supports, arranged to seat the single same moving table and dummy head; no control, precision or real internal service geometry.',
 service:'Simple inoperative rear/side housing outlines and capped passive coiled jacket based on exterior photographs, no utilities, current, hoses or electrical routing.',
 identity:'Photo-informed manufacturer wording and passive documentary labels, not real operating instructions or live machine readouts.'
});
export const views=Object.freeze({
 overview:{t:[.03,.89,0],d:[-2.4,1.35,2.75],span:2.72},
 front:{t:[.03,.89,0],d:[0,.12,3.5],span:2.36},
 side:{t:[-.27,.89,0],d:[-3.60,.28,.02],span:2.65},
 rear:{t:[-.27,.89,-.04],d:[-2.45,.56,-2.85],span:2.65},
 controls:{t:[X,1.49,.065],d:[.02,.10,2.6],span:.70},
 tray:{t:[X,.96,.45],d:[-.60,1.14,1.70],span:.96},
 lid:{t:[X,1.11,.58],d:[-.52,.64,1.65],span:.96},
 chuck:{t:[X,.77,.56],d:[-.39,1.18,1.18],span:.65},
 section:{t:[X,.95,-.12],d:[1.90,.95,1.35],span:1.83},
 head:{t:[X,1.13,-.37],d:[1.80,.55,.85],span:.97},
 rearChuck:{t:[X,.77,-.37],d:[1.62,.88,.88],span:.76}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const material=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const mats={cream:material(0xd6d5c7,.07,.63),return:material(0xb5b6ae,.32,.48),steel:material(0x909796,.70,.34),polish:material(0xc1c8c6,.82,.26),edge:material(0x5b6463,.65,.42),dark:material(0x262a2a,.06,.60),black:material(0x141718,.04,.72),rubber:material(0x181a18,.01,.88),screen:material(0x263132,.05,.56),screenInner:material(0x394342,.03,.62),red:material(0xb62720,.05,.52),yellow:material(0xd9af38,.03,.64),green:material(0x3b6446,.04,.64),off:material(0x9b9b86,.03,.67),brass:material(0xb5a88b,.50,.44),chuck:material(0x687b82,.16,.68),wafer:material(0x82909b,.39,.52),gray:material(0x444f50,.35,.48),glass:new T.MeshStandardMaterial({color:0x738c91,metalness:.02,roughness:.33,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide})};
function circlePath(r,reverse=false,n=96){const s=new T.Path();for(let i=0;i<n;i++){const t=(reverse?-1:1)*2*Math.PI*i/n;const x=r*Math.cos(t),y=r*Math.sin(t);i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g}
export function validPose(p,terminal=false){return !!p&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).sort().join(',')==='cut,head,lid,travel'&&['lid','travel','head','cut'].every(k=>typeof p[k]==='number'&&Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||p[k]===0||p[k]===1))&&(p.head===0||p.cut===1)&&(p.travel===0||p.cut===1)&&(!p.lid||p.travel===0)}
export function transition(p,action){if(!validPose(p,true)||!['lid','travel','head','cut'].includes(action))return null;const q={...p,[action]:1-p[action]};return validPose(q,true)?q:null}
export function createPhysical(paint=null){
 const root=new T.Group();root.name='DAG810 photograph-informed one-table dry documentary reconstruction';const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,name,owner,pos,action=null)=>{o.name=name;o.position.fromArray(pos);o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,owner);if(o.material.transparent)glazing.add(o)}return o};
 const group=(name,p=root,pos=[0,0,0])=>add(p,new T.Group(),name,null,pos);
 const mesh=(p,n,o,g,m,xyz,a=null)=>add(p,new T.Mesh(g,mats[m]||m),n,o,xyz,a);
 const box=(p,n,o,xyz,dim,m,a=null)=>mesh(p,n,o,new T.BoxGeometry(...dim),m,xyz,a);
 const round=(p,n,o,xyz,dim,m,r=.003,a=null)=>mesh(p,n,o,extr(rr(dim[0],dim[1],r),dim[2]),m,xyz,a);
 const cyl=(p,n,o,xyz,r,h,m,axis='y',a=null,N=48)=>{const g=new T.CylinderGeometry(r,r,h,N);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return mesh(p,n,o,g,m,xyz,a)};
 const ann=(p,n,o,xyz,ro,ri,d,m,axis='y',a=null,N=72)=>{const s=new T.Shape(circlePath(ro,false,N).getPoints());s.holes.push(circlePath(ri,true,N));const g=extr(s,d);if(axis==='y')g.rotateX(Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,m,xyz,a)};
 const bar=(p,n,o,a,b,r,m,act=null)=>{const x=new T.Vector3(...a),y=new T.Vector3(...b),d=y.clone().sub(x),z=cyl(p,n,o,x.clone().add(y).multiplyScalar(.5).toArray(),r,d.length(),m,'y',act);z.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return z};
 const plaque=(p,n,o,xyz,w,h,lines,ink='#e8e2cf',rot=0)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});const z=mesh(p,n,o,new T.PlaneGeometry(w,h),mat,xyz);z.rotation.y=rot;z.userData.documentaryLabel={w,h,lines,ink,background:null};labels.push(z);return z};
 const bolt=(p,n,o,xyz,axis='z',r=.004,h=.003,m='edge')=>cyl(p,n,o,xyz,r,h,m,axis,null,16);
 // World alignment matches the original metric enclosure X=-.27. All
 // original donor desk and historical meshes retain their own raw frame.
 const base=group('Fixed lower base and chassis',root,[X,0,0]);
 const upper=group('Fixed upper tower frame',root,[X,0,0]);
 const shell=group('Removable illustrative sectional outer right skin',root,[X,0,0]);
 const front=group('Observed stationary console',root,[X,0,0]);
 const tray=group('Fixed stainless sloped tray and rear inspection window',root,[X,0,0]);
 const lid=group('One rigid front inspection lid',root,[X,.965,.405]);
 const rails=group('Fixed documentary guide and chamber support',root,[X,0,0]);
 const table=group('Single same inert chuck carriage',root,[X,0,.60]);
 const head=group('One nonworking dummy spindle moving head',root,[X,0,-.37]);
 const fixedHead=group('Fixed dummy head bridge',root,[X,0,-.37]);
 const cable=group('Exterior passive capped reliefs',root,[X,0,0]);
 // Lower exact nominal width and depth, structural floor with four seats.
 box(base,'Recessed structural base slab','cabinet',[0,.062,0],[.586,.072,1.680],'edge');
 // Continuous formed top perimeter with genuine longitudinal opening,
 // not a solid slab through the moving guide or chuck.
 for(const x of [-.270,.270])box(base,'Fixed side top deck rail '+x,'cabinet',[x,.817,0],[.056,.038,1.694],'steel');
 for(const z of [-.817,.817])box(base,'Fixed end top deck return '+z,'cabinet',[0,.817,z],[.490,.038,.060],'steel');
 for(const z of [-.71,-.35,0,.35,.70])box(base,'Fixed cross chassis guide support '+z,'cabinet',[0,.673,z],[.562,.032,.085],'steel');
 for(const x of [-.267,.267])for(const z of [-.785,.785]){
  box(base,'Seated folded lower corner post '+x+' '+z,'cabinet',[x,.454,z],[.038,.714,.046],'edge');
  cyl(base,'Passive lower support stem '+x+' '+z,'cabinet',[x,.026,z],.011,.038,'steel');
  cyl(base,'Black lower captive foot '+x+' '+z,'cabinet',[x,.008,z],.025,.016,'rubber');
 }
 for(const x of [-.295,.295]){
  box(base,'Lower continuous pale side structure '+x,'cabinet',[x<0?-.285:.285,.457,0],[.010,.714,1.686],'return');
  for(const [j,z]of [-.57,0,.57].entries()){
   box(base,'Observed longitudinal lower access skin '+x+' '+j,'cabinet',[x*.999,.46,z],[.0105,.676,.542],'cream');
   for(const y of [.22,.702]){
    round(base,'Lower side captive closure '+x+' '+j+' '+y,'cabinet',[x<0?-.300:.300,y,z-.20],[.018,.03,.002],'edge',.002).rotation.y=Math.PI/2;
   }
  }
 }
 box(base,'Lower fixed rear cover','service',[0,.456,-.844],[.586,.714,.012],'cream');
 box(base,'Front lower stationary return','cabinet',[0,.455,.831],[.586,.714,.012],'return');
 round(base,'Observed broad lower front pale access panel','cabinet',[0,.452,.843],[.568,.689,.012],'cream',.004);
 for(const x of [-.219,.219])for(const y of [.59,.70]){
  round(base,'Observed front captive recessed closure '+x+' '+y,'cabinet',[x,y,.849],[.014,.027,.002],'edge',.002);
  box(base,'Front passive closure inset '+x+' '+y,'cabinet',[x,y,.8496],[.004,.014,.0007],'black');
 }
 round(base,'Lower small flush service inset','cabinet',[-.197,.223,.849],[.145,.164,.0014],'return',.002);
 round(base,'Small pale service inset interior','cabinet',[-.197,.223,.84955],[.135,.154,.0008],'cream',.002);
 for(const x of [-.222,.222]){round(base,'Small passive lower warning backing '+x,'identity',[x,.774,.8491],[.045,.030,.001],'yellow',.002);plaque(base,'Lower inert warning '+x,'identity',[x,.774,.8497],.040,.026,['DRY'],'#302c21')}
 // Upper tower supports share actual top deck. Pale envelope reaches
 // source nominal y1.780 excluding optional signal tower.
 for(const x of [-.271,.271])for(const z of [-.816,.015])box(upper,'Fixed upper tower corner post '+x+' '+z,'cabinet',[x,1.297,z],[.041,.940,.040],'edge');
 for(const x of [-.271,.271])box(upper,'Fixed upper longitudinal frame tie '+x,'cabinet',[x,1.665,-.40],[.045,.050,.830],'edge');
 box(upper,'Upper structural roof cap','cabinet',[0,1.768,-.414],[.596,.024,.858],'cream');
 box(upper,'Left fixed cream outer side','cabinet',[-.295,1.29,-.418],[.010,.925,.854],'cream');
 box(upper,'Stationary cream rear tower cover','service',[0,1.289,-.844],[.590,.926,.012],'cream');
 box(shell,'Right removable illustrative cream side cover','cabinet',[.295,1.29,-.418],[.010,.925,.854],'cream');
 for(const p of [upper,shell]){
  const x=p===upper?-.30:.30;
  for(const y of [1.00,1.62])round(p,'Upper side captive closure '+x+' '+y,'cabinet',[x,y,-.62],[.017,.026,.002],'edge',.002).rotation.y=Math.PI/2;
 }
 // Upper front console; charcoal area above a trapezoidal fold/recess.
 round(front,'Observed upper charcoal control fascia','controls',[0,1.526,.041],[.584,.470,.030],'dark',.006);
 box(front,'Console rear grounded mounting rail','controls',[0,1.526,.018],[.586,.44,.022],'edge');
 box(front,'Lower black fixed hood face','controls',[0,1.120,.052],[.567,.226,.028],'dark');
 const fold=box(front,'Observed dark sloping lower console return','controls',[0,1.255,.061],[.566,.062,.047],'black');fold.rotation.x=.28;
 round(front,'Black display molded outer bezel','controls',[-.023,1.503,.063],[.303,.217,.017],'black',.006);
 round(front,'Recessed unpowered monitor insert','controls',[-.023,1.503,.072],[.254,.167,.004],'screen',.003);
 round(front,'Subtle monitor face relief','controls',[-.023,1.514,.074],[.238,.137,.0007],'screenInner',.001);
 // Side-by-side passive column silhouettes; no actual measuring devices.
 round(front,'Observed dual vertical instrument recess','controls',[.185,1.499,.062],[.081,.179,.014],'black',.002);
 for(const [i,x]of [.166,.204].entries()){
  box(front,'Passive dark meter mount '+i,'controls',[x,1.499,.072],[.027,.156,.006],'edge');
  round(front,'Unpowered meter pale vertical strip '+i,'controls',[x,1.514,.076],[.015,.115,.004],'off',.001);
  box(front,'Passive column dark lower insert '+i,'controls',[x,1.431,.0765],[.018,.018,.003],'black');
  for(let j=0;j<9;j++)box(front,'Passive unnumbered scale relief '+i+' '+j,'controls',[x-.008,1.471+j*.012,.0785],[.006,.0015,.001],'edge');
 }
 round(front,'Observed left small passive square control bezel','controls',[-.212,1.481,.062],[.054,.057,.012],'black',.003);
 round(front,'Left small unpowered pale key face','controls',[-.212,1.481,.070],[.037,.040,.005],'off',.002);
 // E-stop likeness is expressly inert, as are two key silhouettes and
 // small dark-green indicator. None carries a source action.
 cyl(front,'Observed yellow passive circular button collar','controls',[-.212,1.348,.062],.032,.012,'yellow','z');
 cyl(front,'Observed red passive mushroom button','controls',[-.212,1.348,.075],.023,.016,'red','z');
 for(const x of [.126,.224]){
  cyl(front,'Passive silver key-switch surround '+x,'controls',[x,1.354,.061],.013,.010,'edge','z');
  cyl(front,'Passive dark key slot '+x,'controls',[x,1.354,.068],.008,.006,'black','z');
  box(front,'Passive fixed key slot relief '+x,'controls',[x,1.354,.071],[.0025,.009,.001],'steel');
 }
 cyl(front,'Dark green unpowered indicator collar','controls',[.175,1.354,.061],.011,.010,'black','z');
 cyl(front,'Dark green inert indicator face','controls',[.175,1.354,.067],.007,.004,'green','z');
 plaque(front,'Observed model identification legend','identity',[-.191,1.712,.057],.172,.050,['DISCO DAG810'],'#e7dfc8');
 plaque(front,'Documentary monitor scope legend','identity',[-.023,1.503,.075],.220,.035,['DRY DISPLAY'],'#b7bab0');
 // Stationary working pan with stainless formed cheeks: opening is real
 // not a texture. Floor supports guides; enclosed tray has side walls.
 // Open center path, seated stainless pan perimeter: one table physically
 // travels over the guide and through this real clearance.
 for(const x of [-.247,.247])box(tray,'Fixed stainless longitudinal pan shoulder '+x,'tray',[x,.853,0],[.068,.034,1.694],'polish');
 for(const z of [-.817,.817])box(tray,'Fixed stainless end pan seat '+z,'tray',[0,.853,z],[.430,.034,.060],'polish');
 for(const x of [-.280,.280]){
  box(tray,'Fixed formed pan side return '+x,'tray',[x,.899,.396],[.022,.104,.902],'polish');
  const r=box(tray,'Stationary sloping tray exterior edge '+x,'tray',[x,.968,.429],[.023,.030,.852],'polish');r.rotation.x=.11;
  // Photo-observed continuous metal cheek is behind the outer return,
  // outside the moving lid's actual x half-width .267. Its tapered upper
  // edge seats beneath the fixed sloping rail throughout the tray depth.
  const c=new T.Shape();c.moveTo(-.013,.9505);c.lineTo(-.466,.9505);c.lineTo(-.013,1.0004);c.closePath();const g=extr(c,.010);g.rotateY(Math.PI/2);mesh(tray,'Fixed formed sloping stainless cheek '+x,'tray',g,'polish',[x,0,0]);
 }
 box(tray,'Observed thick front stainless rim','tray',[0,.885,.826],[.579,.077,.048],'polish');
 box(tray,'Front cover fixed lower seal seat','tray',[0,.905,.800],[.552,.016,.019],'rubber');
 const rearWindow=group('Fixed rear inspection window trim',tray,[0,.989,.212]);rearWindow.rotation.x=.11;
 function window(p,n,o,center,w,h,openingW,openingH,action=null){
  // True stepped window aperture: the glass sits entirely inside the
  // oversize main structural opening. Two thin retaining/seal rings
  // have physically distinct depth layers and overlap the pane only in
  // the in-plane bearing lip. No pane/steel volume intersection.
  const outline=rr(w,h,.012);outline.holes.push(rr(openingW+.014,openingH+.014,.019));
  const f=mesh(p,n+' true rounded stainless window frame',o,extr(outline,.018),'polish',center,action);f.rotation.x=-Math.PI/2;
  const lipShape=rr(openingW+.018,openingH+.018,.020);lipShape.holes.push(rr(openingW,openingH,.012));
  const lip=mesh(p,n+' front seated retaining lip',o,extr(lipShape,.004),'steel',[center[0],center[1]+.008,center[2]],action);lip.rotation.x=-Math.PI/2;
  const sealShape=rr(openingW+.018,openingH+.018,.020);sealShape.holes.push(rr(openingW-.006,openingH-.006,.010));
  const seal=mesh(p,n+' actual lower dark gasket seat',o,extr(sealShape,.009),'rubber',[center[0],center[1]-.0035,center[2]],action);seal.rotation.x=-Math.PI/2;
  const glass=mesh(p,n+' smoke-tinted glass insert',o,extr(rr(openingW+.006,openingH+.006,.015),.005),'glass',[center[0],center[1]+.0035,center[2]],null);glass.rotation.x=-Math.PI/2;
  return {f,lip,seal,glass};
 }
 window(rearWindow,'Observed fixed rear','tray',[0,0,0],.548,.355,.435,.175);
 // Front physical lid has an actual aperture, no opaque plane under it.
 window(lid,'Moving front inspection lid','lid',[0,0,.196],.534,.392,.440,.212,'lid');
 bar(lid,'Left seated front lid U handle leg','lid',[-.080,.0145,.329],[-.080,.052,.329],.008,'polish','lid');
 bar(lid,'Right seated front lid U handle leg','lid',[.080,.0145,.329],[.080,.052,.329],.008,'polish','lid');
 bar(lid,'Actual moving front cover U handle grip','lid',[-.080,.052,.329],[.080,.052,.329],.009,'polish','lid');
 for(const x of [-.08,.08])cyl(lid,'Seated pull handle mounting flange '+x,'lid',[x,.012,.329],.018,.006,'steel','y','lid');
 // Coaxial true hollow hinge sleeves and stationary axle. Each fixed
 // leaf seats the rear tray support and moving leaves seat lid edge.
 bar(tray,'Stationary front lid continuous hinge pin','tray',[-.263,.965,.405],[.263,.965,.405],.006,'edge');
 for(const x of [-.215,0,.215]){
  ann(tray,'Fixed front lid hinge sleeve '+x,'tray',[x,.965,.405],.012,.0065,.055,'steel','x');
  box(tray,'Fixed seated lid hinge leaf '+x,'tray',[x,.960,.375],[.048,.012,.045],'steel');
 }
 for(const x of [-.110,.110]){
  ann(lid,'Moving front lid hinge sleeve '+x,'lid',[x,0,0],.012,.0065,.064,'polish','x','lid');
  box(lid,'Moving seated front lid hinge leaf '+x,'lid',[x,0,.026],[.060,.012,.038],'polish','lid');
 }
 for(const x of [-.267,.267])cyl(tray,'Hinge pin captive end '+x,'tray',[x,.965,.405],.009,.008,'edge','x');
 // Visible side support forms connected at both endpoints throughout
 // the lid sweep, as photographed. No reconstruction of real mechanism.
 const struts=[];
 for(const x of [-.252,.252]){
  const a=[x,.906,.523],b=[x,.002,.335];
  box(tray,'Fixed seated side strut clevis '+x,'tray',[x<0?-.268:.268,.906,.523],[.032,.032,.025],'steel');
  cyl(tray,'Fixed side support pivot '+x,'tray',a,.012,.024,'edge','x');
  cyl(lid,'Moving lid support pivot '+x,'lid',b,.012,.024,'edge','x','lid');
  const body=ann(root,'Passive side telescopic sleeve '+x,'lid',[X+x,0,0],.008,.0048,.16,'black','y',null,64);
  const rod=cyl(root,'Passive side telescopic rod '+x,'lid',[X+x,0,0],.0045,.16,'polish');
  struts.push({a:[X+a[0],a[1],a[2]],b,body,rod});
 }
 // Inferred guide bridge protected under pan. Single table remains at
 // same y with four bearing blocks on actual rail top during translation.
 for(const x of [-.174,.174]){
  box(rails,'Fixed support lower chamber guide beam '+x,'guide',[x,.724,-.015],[.048,.066,1.510],'steel');
  box(rails,'Fixed long dry visual guide rail '+x,'guide',[x,.766,-.015],[.030,.019,1.510],'edge');
  for(const z of [-.71,-.35,.0,.35,.70])box(rails,'Fixed guide footing '+x+' '+z,'guide',[x,.699,z],[.060,.042,.08],'steel');
  for(const z of [-.080,.080])box(table,'Same moving guide carriage shoe '+x+' '+z,'chuck',[x,.789,z],[.050,.028,.075],'steel','travel');
 }
 box(table,'Single same moving table bridge','chuck',[0,.821,0],[.400,.037,.292],'edge','travel');
 // Circular table has real concentric seats, ring apertures and fasteners.
 // The permanently seated inert disc retains same geometry and owner.
 cyl(table,'Same single opaque chuck base','chuck',[0,.857,0],.142,.035,'black','travel' );
 ann(table,'True concentric black outer chuck rim','chuck',[0,.882,0],.145,.123,.015,'black','y','travel');
 ann(table,'Actual pale concentric chuck shoulder','chuck',[0,.88375,0],.1225,.1105,.0185,'off','y','travel');
 cyl(table,'Inert circular chuck support face','chuck',[0,.88175,0],.1100,.0145,'chuck','y','travel');
 for(const [i,r]of [.128,.104,.108].entries()){
  ann(table,'Passive concentric witness band '+i,'chuck',[0,i===0?.890:.8895,0],r+.001,r-.001,.001,'brass','y','travel',96);
 }
 for(let j=0;j<24;j++){const t=2*Math.PI*j/24;bolt(table,'Inert captive circular chuck fastener '+j,'chuck',[.136*Math.cos(t),.891,.136*Math.sin(t)],'y',.004,.004,j%3?'steel':'brass')}
 cyl(table,'Same seated inert 200 mm reference disc','wafer',[0,.891,0],.100,.004,'wafer','y','travel',96);
 const marker=box(table,'Passive disc orientation witness','wafer',[.086,.893,0],[.014,.0008,.004],'gray','travel');marker.rotation.y=.34;
 // Fixed upper tower bridge and actual nonworking capped dummy spindle.
 // No wheel edge/abrasive, rotor, wiring or operating model is provided.
 for(const x of [-.21,.21]){
  box(fixedHead,'Fixed tower vertical internal brace '+x,'guide',[x,1.272,-.18],[.047,.890,.055],'edge');
  box(fixedHead,'Fixed guide brace grounded seat '+x,'guide',[x,1.623,-.09],[.047,.070,.180],'steel');
  box(fixedHead,'Dummy head fixed seated vertical guide '+x,'guide',[x,1.327,0],[.028,.675,.034],'steel');
  box(head,'Same moving lower-to-upper sleeve support web '+x,'spindle',[x,1.26,.045],[.035,.305,.041],'steel','head');
  for(const y of [1.12,1.40]){
   const s=rr(.047,.053,.003);s.holes.push(rr(.030,.036,.001));const g=extr(s,.058);g.rotateX(Math.PI/2);
   mesh(head,'Same head hollow sliding dummy sleeve '+x+' '+y,'spindle',g,'steel',[x,y,0],'head');
  }
 }
 box(fixedHead,'Stationary upper cross bridge','guide',[0,1.667,0],[.481,.065,.232],'edge');
 box(head,'Same dummy head transverse center bridge','spindle',[0,1.401,0],[.378,.115,.260],'gray','head');
 for(const x of [-.198,.198])box(head,'Same head sleeve connecting return '+x,'spindle',[x,1.400,.046],[.040,.055,.048],'steel','head');
 cyl(head,'One capped nonworking head silhouette','spindle',[0,1.272,0],.102,.272,'steel','y','head');
 ann(head,'Capped head exterior retaining collar','spindle',[0,1.143,0],.113,.1025,.023,'edge','y','head');
 cyl(head,'Inert opaque lower dummy head cap','spindle',[0,1.126,0],.105,.023,'black','y','head');
 for(let j=0;j<8;j++){const a=2*Math.PI*j/8;bolt(head,'Dummy head exterior captive cap fastener '+j,'spindle',[.098*Math.cos(a),1.132,.098*Math.sin(a)],'y',.004,.004)}
 // Stationary dummy carriage supports fixed cut-view witness, no exposed
 // operative interior beyond these generic dry geometric parts.
 for(const x of [-.248,.248])box(fixedHead,'Fixed side closure mount '+x,'guide',[x,1.662,-.20],[.050,.062,.070],'steel');
 // Passive closed right-side coiled cable jacket silhouette (capped).
 const pts=[];for(let i=0;i<=160;i++){const t=i/160,theta=2*Math.PI*10*t;pts.push(new T.Vector3(.317+.011*Math.cos(theta),.854-.57*t,.795+.011*Math.sin(theta)))}
 const lead=mesh(cable,'Observed external capped coiled jacket','service',new T.TubeGeometry(new T.CatmullRomCurve3(pts),220,.0035,8,false),'rubber',[0,0,0]);
 box(cable,'Exterior seated passive jacket retaining bracket','service',[.306,.861,.795],[.032,.018,.025],'edge');
 cyl(cable,'Capped upper passive jacket seat','service',[.326,.861,.795],.012,.020,'black','y');cyl(cable,'Capped lower passive jacket end','service',[.326,.282,.795],.010,.012,'black','y');
 // Cabinet back deliberately opaque and simple. Small passive label only.
 plaque(upper,'Rear documentary source legend','identity',[0,1.63,-.8505],.23,.052,['DAG810','DOCUMENTARY'],'#293232',Math.PI);
 const parts={base,upper,shell,front,tray,lid,rails,table,head,fixedHead,cable};
 const state={...REST};const updateStrut=({a,b,body,rod})=>{const A=new T.Vector3(...a),B=lid.localToWorld(new T.Vector3(...b)),D=B.clone().sub(A),L=D.length(),unit=D.clone().normalize();const length=Math.max(.035,L*.64);body.position.copy(A).addScaledVector(unit,length/2);body.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),unit);body.scale.y=length/.16;const tail=Math.max(.025,L-length+.018);rod.position.copy(B).addScaledVector(unit,-tail/2);rod.quaternion.copy(body.quaternion);rod.scale.y=tail/.16};
 function displayPose(p){if(!validPose(p))throw Error('Invalid dry documentary pose');Object.assign(state,p);lid.rotation.x=.11-p.lid*1.26;table.position.z=.60-.97*p.travel;head.position.y=-.064*p.head;shell.visible=p.cut<.5;root.updateMatrixWorld(true);for(const s of struts)updateStrut(s);root.updateMatrixWorld(true);return {...state}}
 function paintNative(){if(paint){for(const z of labels)paint(z,z.userData.documentaryLabel);return}if(typeof document==='undefined')return;for(const z of labels){const q=z.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(64,Math.round(q.w*9000));c.height=Math.max(32,Math.round(q.h*9000));const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle=q.ink;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(c.height/(q.lines.length*1.4))+'px "Twentieth Century", sans-serif';q.lines.forEach((s,i)=>x.fillText(s,c.width/2,(i+.5)*c.height/q.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;z.material.map=t;z.material.needsUpdate=true}}
 displayPose(REST);return {root,owners,glazing,labels,parts,state,displayPose,paint:paintNative,struts};
}
export function pickVisible(ray,root){const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};return ray.intersectObject(root,true).find(h=>h.object.isMesh&&visible(h.object)&&(!Array.isArray(h.object.material)?!h.object.material.transparent:h.object.material.every(m=>!m.transparent)))??null}

export function currentPhysicalOwner(doc,root,rootParent,section,frame,canvas,label){
 try{
  const specs=[[root,'dag-doc-root','ARTICLE'],[frame,'dag-doc-frame','DIV'],[canvas,'dag-doc-canvas','CANVAS'],[label,'dag-doc-label','SPAN']];
  if(!doc||!rootParent||!section||section.tagName!=='SECTION')return false;
  if(!specs.every(([o,id,tag])=>o&&o.id===id&&o.tagName===tag&&doc.getElementById(id)===o))return false;
  if(![rootParent,root,section,frame,canvas,label].every(o=>o.ownerDocument===doc&&o.isConnected===true&&o.getRootNode()===doc))return false;
  return root.parentElement===rootParent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame;
 }catch{return false}
}

export function currentPhysicalControl(doc,root,node){
 try{
  if(!node||node.ownerDocument!==doc||node.getRootNode()!==doc||node.isConnected!==true||!root.contains(node))return false;
  const tags={'dag-doc-asset':'SELECT','dag-doc-labels':'INPUT','dag-doc-lid':'BUTTON','dag-doc-travel':'BUTTON','dag-doc-head':'BUTTON','dag-doc-cut':'BUTTON'};
  if(node.id)return Object.hasOwn(tags,node.id)&&node.tagName===tags[node.id]&&doc.getElementById(node.id)===node;
  const views=doc.getElementById('dag-doc-views');return node.tagName==='BUTTON'&&node.parentElement===views&&views?.ownerDocument===doc&&root.contains(views);
 }catch{return false}
}

export function currentStationControls(doc,root,section,records,viewButtons){
 try{
  const specs={asset:'SELECT',labels:'INPUT',lid:'BUTTON',travel:'BUTTON',head:'BUTTON',cut:'BUTTON',views:'DIV',status:'P',part:'P'},names=Object.keys(specs);
  if(!records||Object.keys(records).length!==names.length||!Array.isArray(viewButtons))return false;
  for(const id of names){const o=records[id],full='dag-doc-'+id;if(!o||o.id!==full||o.tagName!==specs[id]||doc.getElementById(full)!==o||o.ownerDocument!==doc||o.getRootNode()!==doc||o.isConnected!==true||!section.contains(o)||!root.contains(o))return false}
  const sourceViews=Object.keys(views),group=records.views,current=Array.from(group.children);
  return current.length===sourceViews.length&&viewButtons.length===sourceViews.length&&current.every((o,i)=>o===viewButtons[i]&&o.dataset.view===sourceViews[i]&&currentPhysicalControl(doc,root,o));
 }catch{return false}
}
