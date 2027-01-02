import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-03/cellink-lumen-x-gen3.glb',bytes:47892,sha:'366472d666703e547a781ceff8b61fd0a35f90bebaf75b23b2b305de16d89de2'},history:{url:'/simulations/crystal-palace/working-models/06-03.glb.gz',bytes:35281,sha:'02701f50d97e251369cb72aec56fc8abae888a20cb98e2bd036ed29c8b0daf17',rawBytes:103048,rawSha:'866df8126c8aa64ced27834bb41a526d897f9e905762ef9d360653739ff511fa'}});
export const DIMENSIONS=Object.freeze({width:.414,depth:.373,height:.451,lidAngle:Math.PI*72/180,stageTravel:.038,platformWidth:.070,platformDepth:.045});
export const LID_ANGLE=-DIMENSIONS.lidAngle,STAGE_TRAVEL=DIMENSIONS.stageTravel;
export const REST=Object.freeze({lid:0,stage:0}),ACTIONS=Object.freeze(['lid','stage']),HISTORY_CAMERA_OFFSET=Object.freeze([0,0,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[.79,.95,1.48],target:[.02,.58,-.015],height:1.50},front:{eye:[.02,.60,1.9],target:[.02,.60,-.015],height:1.45},side:{eye:[1.65,.79,-.015],target:[.02,.60,-.015],height:1.45},rear:{eye:[.82,.94,-1.45],target:[.02,.58,-.015],height:1.50},
 instrument:{eye:[.48,.65,1.0],target:[-.132,.25,-.015],height:.70},controls:{eye:[-.065,.23,.74],target:[-.132,.09,.168],height:.185},lid:{eye:[.39,.72,.95],target:[-.052,.38,-.005],height:.62},bay:{eye:[-.052,.415,.85],target:[-.052,.30,-.019],height:.38},stage:{eye:[-.105,.405,.69],target:[-.052,.297,-.029],height:.22},well:{eye:[.16,.54,.60],target:[-.055,.171,.011],height:.20},ports:{eye:[-.45,.20,-.75],target:[-.132,.075,-.196],height:.24}
});
export const PARTS=Object.freeze({base:'Source dimensioned Gen3 rounded enclosure and grounded supports, opaque and unpowered.',controls:'Observed integrated display, passive mark, relief and disconnected USB-form recesses.',deck:'Observed pale deck and right circular blind well, actual seating and opaque inactive optical casing. No optical path.',backplate:'Observed paired vertical openings and circular fastener silhouettes; inferred dry supporting structure.',lid:'Same amber translucent cover, source photo upper-rear pivot, illustrative retained hinge and bounded unpowered travel.',hinge:'Inferred physically retained hinge and pin seats; not manufacturer hardware dimensions.',stage:'Same retained pale carriage, observed star hand relief, captured guide slides and stated modular plate size. Illustrative dry translation only.',platform:'Same inert 70 × 45 mm nominal modular reference plate, source-documented family dimensions.',ports:'Inferred passive externally disconnected rear interface face. Source confirms interface family, not precise installation position.',fasteners:'Source-informed visible seated passive fastener details.',plaque:'Authored plain documentary typography, not manufacturer graphics.'});
const MM=x=>x*.001;
const M={ivory:[0xe0e1dc,.45,.06],ivoryEdge:[0xc3c6c1,.54,.11],graphite:[0x33373a,.52,.12],black:[0x1e2326,.64,.10],rubber:[0x17191a,.88,.01],silver:[0xc1c9c9,.35,.58],satin:[0xacb3b5,.46,.44],steel:[0xb5c0c3,.34,.71],darkSteel:[0x606e71,.51,.44],glass:[0x171d24,.36,.03],cyan:[0x72a8ba,.49,.05],amberEdge:[0x9d6327,.5,.05],amber:[0xc68736,.30,.03],cream:[0xe0d9c5,.6,.03]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='CELLINK LUMEN X Gen3 dry documentary reconstruction';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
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
 const cabinet=group('Fixed source dimensioned LUMEN X Gen3 enclosure',root,[-132,0,-15]);parts.base=cabinet;
 const coverMat=new T.MeshStandardMaterial({name:'Source-family amber transparent documentary shield',color:0xdc9a2c,roughness:.22,metalness:0,transparent:true,opacity:.27,side:T.DoubleSide,depthWrite:false});
 // Lower case at the same original instrument datum. The detached invented
 // coordinate desk remains only in the two immutable original assets.
 for(const x of [-163,163])for(const z of [-139,139]){
  rounded('Fixed grounded elastomer foot '+x+' '+z,'rubber',[x,6,z],[46,48,12],7,'base',cabinet,'y');
  rounded('Fixed captive foot mount '+x+' '+z,'darkSteel',[x,14,z],[38,40,6],4,'base',cabinet,'y');
 }
 rounded('Fixed closed lower chassis and foot seat','graphite',[0,24,0],[402,360,18],8,'base',cabinet,'y');
 // Rounded front and rear face plates separated from the pale enclosure by
 // positive concealed chassis seats, not intersecting outer coplanar skins.
 rounded('Fixed pale opaque lower cabinet','ivory',[0,97,-2],[414,355,128],12,'base',cabinet,'y');
 const controls=group('Fixed observed graphite front and dark display',cabinet);parts.controls=controls;
 const face=plane(414,143,21);slot(face,0,-2.5,224,116);slot(face,-173,-27.5,18,8);slot(face,-173,-42.5,11,5);hole(face,-173,22.5,11);slot(face,0,66.5,372,4);
 extrude('Fixed rounded charcoal fascia with true recessed control openings','graphite',face,9,[0,89.5,182],'controls',controls);
 // The internal black shoulder sits immediately behind the fitted display,
 // without a solid skin intersecting the visible dark pane.
 for(const x of [-182,182])box('Fixed concealed fascia rear seat '+x,'darkSteel',[x,91,176],[24,110,5],'controls',controls);
 for(const y of [29,151])box('Fixed concealed fascia horizontal rear seat '+y,'darkSteel',[0,y,176],[330,7,5],'controls',controls);
 const surround=plane(240,129,10);slot(surround,0,0,221,113);
 extrude('Fixed seated inset display inner retaining frame','black',surround,3,[0,87,176],'controls',controls);
 rounded('Fixed inactive recessed dark 10-inch-family display insert','glass',[0,87,176],[220,112,3],4,'controls',controls);
 label('Fixed dormant display documentary plaque',['DRY INSPECTION','DISPLAY INACTIVE'],'#72888b',null,[0,87,177.55],150,40,controls);
 // A modest passive trim strip, not a light or operating indicator.
 box('Fixed concealed pale strip backing seat','darkSteel',[0,156,176.5],[372,4,3],'controls',controls);
 // Hidden upper return physically bridges the cabinet, fascia and deck.
 box('Fixed concealed opaque upper fascia deck return seat','darkSteel',[0,159.5,176.5],[372,3,3],'controls',controls);
 rounded('Fixed narrow passive pale blue upper fascia trim','cyan',[0,156,182],[371.8,3.8,8.4],.7,'controls',controls);
 label('Fixed source plain model identity',['LUMEN X'],'#e2e1db',null,[-168,138,186.55],68,17,controls);
 label('Fixed source plain manufacturer identity',['CELLINK'],'#e2e1db',null,[169,138,186.55],58,14,controls);
 annulus('Fixed circular passive front relief bezel','black',[-173,112,182],10.9,8,9,'controls',controls,'z');
 cyl('Fixed recessed circular relief rear support','black',[-173,112,176.25],8,1.5,'controls',controls,'z');
 cyl('Fixed inactive circular dark front insert','darkSteel',[-173,112,178],7.9,2,'controls',controls,'z');
 for(const [i,y,w,h] of [[0,62,18,8],[1,47,11,5]]){
  const p=plane(w-.2,h-.2,1);slot(p,0,0,w-3,h-2);
  extrude('Fixed passive disconnected recessed USB-form sleeve '+i,'silver',p,8,[-173,y,182],'controls',controls);
  box('Fixed USB-form opaque blind stop '+i,'black',[-173,y,177.3],[w-2,h-1,1.5],'controls',controls);
  box('Fixed USB-form passive plastic tongue '+i,'darkSteel',[-173,y-.8,181],[w-5,1,4],'controls',controls);
 }
 // A closed under-deck housing and true circular deck opening. No optical
 // path or active source exists. The dark insert is a retained blind stop.
 const deck=group('Fixed pale upper deck and blind circular well',cabinet);parts.deck=deck;
 const d=plane(414,373,10);hole(d,80,-16,50);
 extrude('Fixed pale structural deck with true round opening','ivory',d,12,[0,167,0],'deck',deck,'y');
 // For deck local profile on y axis, shape y maps to negative world z.
 cyl('Fixed sealed blind underdeck optical casing','graphite',[80,147,16],51,28,'deck',deck);
 annulus('Fixed circular well seating ring','darkSteel',[80,174.5,16],53,45,3,'deck',deck);
 annulus('Fixed circular stepped inner retaining shoulder','satin',[80,169.5,16],49.8,43.5,7,'deck',deck);
 cyl('Fixed seated opaque well rear support','black',[80,163.5,16],43.5,5,'deck',deck);
 cyl('Fixed dark opaque round blind well insert','glass',[80,168.5,16],43.3,5,'deck',deck);
 for(const x of [13,147]){
  rounded('Fixed grounded passive well side bracket '+x,'satin',[x,175.5,16],[20,27,5],3,'deck',deck,'y');
  rounded('Fixed retained passive rectangular clamp block '+x,'black',[x,183,16],[17,20,10],2,'deck',deck,'y');
  box('Fixed passive metal clamp shoulder '+x,'silver',[x+(x<80?12:-12),188,16],[12,4,13],'deck',deck);
  screw('Fixed seated well bracket keeper '+x,[x,188.3,16],'fasteners',deck,'y',2.4);
 }
 label('Fixed pale left deck documentary context',['DOCUMENTARY / INERT'],'#596467',null,[-106,173.1,40],151,12,deck,[-Math.PI/2,0,0]);
 // White vertical rear carriage plate with two actual slots. Its concealed
 // supports are inferred mechanical seats, not source drive components.
 const backplate=group('Fixed observed upright stage backplate',cabinet);parts.backplate=backplate;
 box('Fixed backplate positive deck seat','ivoryEdge',[80,181,-119],[196,16,47],'backplate',backplate);
 const bp=plane(196,253,8);for(const x of [-25,25])slot(bp,x,0,13,185);
 extrude('Fixed pale stage plate with twin true vertical slots','ivory',bp,11,[80,310,-117],'backplate',backplate);
 for(const x of [55,105]){
  box('Fixed recessed guide channel opaque backing '+x,'graphite',[x,310,-125],[13,187,5],'backplate',backplate);
  box('Fixed concealed continuous guide seating rail '+x,'darkSteel',[x,310,-121],[6,187,4],'backplate',backplate);
 }
 for(const x of [5,155])for(let j=0;j<6;j++){
  cyl('Fixed observed passive circular backplate relief '+x+' '+j,'silver',[x,223+j*31,-110.5],5.9,2,'backplate',backplate,'z',null,32);
  cyl('Fixed dark circular backplate screw-head insert '+x+' '+j,'darkSteel',[x,223+j*31,-109.2],2.6,.7,'backplate',backplate,'z',null,24);
 }
 label('Fixed backplate documentary identity',['DRY CARRIAGE'],'#566568',null,[80,426,-111.4],110,11,backplate);
 // Rear closed support and physical horizontal pivot. Hood shells are
 // outside the stationary plate; the only dry opening is the retained cover.
 const hinge=group('Fixed inferred upper-rear hood hinge',cabinet,[80,425,-136]);parts.hinge=hinge;
 for(const x of [-100,100]){
  box('Fixed upper rear hinge grounded bracket '+x,'satin',[x,-11,13.5],[12,28,17],'hinge',hinge);
  annulus('Fixed retained hinge bearing '+x,'ivory',[x,0,0],13,4.3,8,'hinge',hinge,'x');
 }
 cyl('Fixed actual continuous hood pivot pin','steel',[0,0,0],4,228,'hinge',hinge,'x',null,64);
 for(const x of [-115,115])cyl('Fixed hood pin retained end head '+x,'silver',[x,0,0],7,2,'hinge',hinge,'x');
 const lid=group('Same retained amber Gen3 cover assembly',cabinet,[80,425,-136]);parts.lid=lid;
 // Source photo amber shield is a sloped front with swept rounded upper
 // silhouette and pale side pivot. Four true sheets form a hollow cover.
 for(const x of [-111,111]){
  const side=profile([[0,-15],[23,24],[220,24],[250,-42],[270,-251.75],[0,-252]]);
  // Shape axes x→world -z, y→world y. Profile uses z relative pivot.
  const g=new T.ExtrudeGeometry(side,{depth:MM(3),bevelEnabled:false,curveSegments:8});
  // Here shape x maps to +z: rotate about Y by negative pi/2.
  g.translate(0,0,-MM(1.5));g.rotateY(-Math.PI/2);
  mesh('Same transparent amber side pane '+x,g,coverMat,[x,0,0],'lid',lid,null,'lid');
  annulus('Same retained moving hood sleeve '+x,'ivory',[x,0,0],10,4.4,6,'lid',lid,'x','lid');
  box('Same moving side pane pivot leaf '+x,'amberEdge',[x,-4,10],[3,17,10],'lid',lid,'lid');
 }
 // Pane strip endpoints correspond exactly to side polygon points.
 function hoodPanel(n,a,b,mat=coverMat){
  const [z1,y1]=a,[z2,y2]=b,L=Math.hypot(z2-z1,y2-y1),q=[0,(y1+y2)/2,(z1+z2)/2],rot=Math.atan2(z2-z1,y2-y1);
  return mesh(n,new T.BoxGeometry(MM(219),MM(L),MM(3)),mat,q,'lid',lid,[rot,0,0],'lid');
 }
 hoodPanel('Same transparent amber front sloped pane',[250,-42],[270,-251.75]);
 hoodPanel('Same transparent amber upper rounded shoulder pane',[220,24],[250,-42]);
 hoodPanel('Same transparent amber upper roof pane',[23,24],[220,24]);
 // The nominal 451mm cover top includes a passive opaque perimeter cap
 // which is retained on the real hood, source family rounded top silhouette.
 rounded('Same fitted upper rear amber pivot bridge','amberEdge',[0,23,23],[219,26,6],3,'lid',lid,'y','lid');
 hoodPanel('Same amber lower front grasp rim',[269,-245],[270,-251.75],'amberEdge');
 rounded('Same retained front lower passive handle seat','amberEdge',[0,-239,270],[72,9,5],3,'lid',lid,'z','lid');
 // Source nominal upper height is defined by the raised opaque edge at rest;
 // local geometry above the hinge plane is a passive joined profile.
 // Real dry carriage sliding within its slots. A captured metal tongue is
 // embedded in each carriage guide and moves as one rigid body.
 const stage=group('Same retained documentary carriage',cabinet,[80,329,-106]);parts.stage=stage;
 for(const x of [-25,25]){
  box('Same retained slot-guided metal carriage tongue '+x,'satin',[x,0,-8.5],[10,32,9],'stage',stage,'stage');
  for(const dx of [-4.5,4.5])box('Same captured guide sliding shoe '+x+' '+dx,'satin',[x+dx,0,-14.75],[2.5,32,3.5],'stage',stage,'stage');
  box('Same positive seated forward tongue shoulder '+x,'darkSteel',[x,0,0],[16,32,8],'stage',stage,'stage');
 }
 rounded('Same observed pale central carriage block','ivory',[0,0,11],[71,56,22],6,'stage',stage,'z','stage');
 rounded('Same lower silver carriage shoulder and bracket','silver',[0,-32,16],[45,13,28],3,'stage',stage,'z','stage');
 cyl('Same passive central star knob seated stem','steel',[0,3,26],5.5,12,'stage',stage,'z','stage');
 const star=new T.Shape();
 for(let i=0;i<60;i++){const a=i*Math.PI/30,r=12+2.5*Math.cos(5*a);star[i?'lineTo':'moveTo'](MM(r*Math.cos(a)),MM(r*Math.sin(a)))}star.closePath();
 extrude('Same observed black five-lobe star hand relief','black',star,7,[0,3,33],'stage',stage,'z','stage',24);
 cyl('Same seated central star grip metal disk','darkSteel',[0,3,37],3.8,1,'stage',stage,'z','stage');
 box('Same downward captive platform bracket upright','satin',[0,-48,20],[32,22,16],'stage',stage,'stage');
 box('Same retained passive forward platform support bridge','satin',[0,-61,71],[32,8,108],'stage',stage,'stage');
 rounded('Same supported horizontal modular platform shoulder','silver',[0,-62,122],[46,40,6],2,'stage',stage,'y','stage');
 const platform=group('Same retained inert source-size modular plate',stage);parts.platform=platform;
 rounded('Same inert nominal 70 by 45 mm modular aluminum platform','steel',[0,-69,122],[70,45,8],3,'platform',platform,'y','stage');
 for(const x of [-19,19])for(const z of [110,134])screw('Same passive platform seat keeper '+x+' '+z,[x,-65, z],'fasteners',platform,'y',2.2);
 label('Same inert platform source size plaque',['70 × 45 mm'],'#526365',null,[28,-64.85,122],38,9,platform,[-Math.PI/2,0,Math.PI/2]);
 // Rear interfaces are documented by OEM by family only. Recessed opaque
 // sockets, inferred layout; no electrical pin assignment or operation.
 const ports=group('Fixed inferred rear passive utility face',cabinet);parts.ports=ports;
 const rear=plane(300,100,10);for(const [x,w,h]of [[55,16,8],[79,11,6],[109,20,16]])slot(rear,x,-11,w+.2,h+.2);
 extrude('Fixed rear shallow source-family passive panel','graphite',rear,7,[0,80,-181],'ports',ports);
 for(let i=0;i<6;i++){
  const x=-110+i*21;
  rounded('Fixed passive rear vent-form relief '+i,'black',[x,100,-184.8],[14,3,1],1,'ports',ports);
 }
 for(const [i,x,w,h] of [[0,55,16,8],[1,79,11,6],[2,109,20,16]]){
  const p=plane(w+5,h+5,1.5);slot(p,0,0,w,h);
  extrude('Fixed disconnected rear interface bezel '+i,'silver',p,3,[x,69,-185],'ports',ports);
  box('Fixed rear interface opaque recessed stop '+i,'black',[x,69,-180.2],[w,h,6.8],'ports',ports);
 }
 label('Fixed rear documentary scope',['INFERRED PASSIVE INTERFACES'],'#c3c9c3',null,[0,38,-184.65],213,12,ports,[0,Math.PI,0]);
 let state={...REST};function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};lid.rotation.x=LID_ANGLE*p.lid;stage.position.y=MM(329)+STAGE_TRAVEL*p.stage;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}
export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&Object.keys(REST).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))&&(!p.stage||p.lid===1)}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');if(!ACTIONS.includes(a))return null;const next={...p,[a]:1-p[a]};return poseValid(next,true)?next:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label&&!h.object.material.transparent)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?(!['bay','stage','well'].includes(view)||pose.lid===1):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=v.height*Math.max(1,1/aspect);return {eye:[...v.eye],target:[...v.target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','lx-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','lx-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','lx-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','lx-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','lx-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',lid:'BUTTON',stage:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='lx-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='lx-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
