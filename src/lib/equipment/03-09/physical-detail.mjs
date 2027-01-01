import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/03-09/mini-mite-display.glb',bytes:40740,sha:'cf90bbdd2ae7be0ddb019724647aa11921ed076e6f088b2ef2fd6bcccf7a3575'},history:{url:'/simulations/crystal-palace/working-models/03-09.glb.gz',bytes:16002,sha:'326c78c8bbbf4cc058091d9f6fe7b2048ae51bede65525263b09409a24e43bd5',rawBytes:50960,rawSha:'ec77826dbfc71a79f48fa996aba256f5a520d7d24b6744459d3a72d8ea14f6fc'}});
export const DIMENSIONS=Object.freeze({width:.4064,height:.381,depth:.2794,nominalTubeOD:.0254,nominalZone:.3048});
export const MAX_LID=Math.PI/2,MAX_LATCH=5*Math.PI/6;
export const REST=Object.freeze({lid:0,latch:0});
export const VIEWS=Object.freeze({
 overview:{eye:[.59,.428,.745],target:[0,.24,-.035],height:.72},
 front:{eye:[0,.263,.9],target:[0,.263,0],height:.59},
 side:{eye:[.9,.263,-.04],target:[0,.263,-.052],height:.62},
 rear:{eye:[-.58,.405,-.855],target:[0,.255,-.035],height:.67},
 latch:{eye:[.12,.32,.62],target:[0,.255,.134],height:.16},
 controls:{eye:[.15,.155,.63],target:[.02,.088,.128],height:.22},
 chamber:{eye:[.54,.605,.64],target:[0,.255,-.04],height:.79},
 groove:{eye:[.48,.56,.55],target:[0,.247,0],height:.34},
 hinge:{eye:[.55,.40,-.65],target:[0,.263,-.13],height:.25},
 gauge:{eye:[.42,.27,.56],target:[.28,.065,.09],height:.24}
});
export const PARTS=Object.freeze({
 'outer':'Cream enclosure and fitted pale front returns; approximate exterior panels from the closed OEM photograph.',
 'lid':'Actual shared rear-hinge dry lid geometry; virtual 90-degree limit is illustrative, not an equipment clearance specification.',
 'handle':'Recessed black upper grip. It belongs to the same moving lid; dry release only after the separate illustrated latch.',
 'latch':'Ribbed central latch, pivoted on the stationary lower face. The simplified flip motion is an illustrative mechanical inspection, not a reproduced OEM lock.',
 'hinge':'Shared rear pivot with alternating fixed and moving barrels, passive pin and ends; dimensions of the hinge are photo-informed estimates.',
 'screen':'Inactive black controller window and static membrane controls. No displayed setpoint, temperature, time, program or energized behavior.',
 'rocker':'Unlit green rocker and passive indicator; documentary geometry only, no electrical operation.',
 'plaque':'Documentary wordmark or caution marking; simplified source-photo typography, not a certified warning label.',
 'feet':'Four modeled floor-seated rubber supports; rear placement inferred.',
 'notch':'Real split side opening in the modeled enclosure; empty and unconnected.',
 'insulation':'Empty opposed illustrative insulation half-grooves, source-supported split form. This is not a calibrated tube fit or internal heater reconstruction.',
 'screenmetal':'True perforated inner metal screens; source-photo inferred pitch and thickness.',
 'frame':'Passive support panels and returns; not an OEM engineering drawing.',
 'gauge':'Original separate non-OEM teaching gauge. It is not part of the enhanced furnace.'
});
const M={
 ivory:[0xe9e7d9,.68,.05],inside:[0xc2c5bf,.54,.44],cream:[0xeee6cd,.88,0],ceramicEdge:[0xe2d7b9,.93,0],
 blue:[0x26748e,.55,.30],blueEdge:[0x285764,.59,.31],steel:[0xadb4b5,.31,.78],darkSteel:[0x657375,.52,.64],
 black:[0x22282a,.7,.05],trim:[0x3a4242,.53,.25],glass:[0x192628,.30,.17],key:[0xc1c8c0,.65,.04],green:[0x126554,.48,.10],red:[0x7e3531,.66,.12],rubber:[0x252928,.91,.03],
 warning:[0xe8b940,.66,.03],white:[0xf5f2e9,.80,0],markRed:[0xa53730,.68,0],markBlue:[0x427a95,.70,0]
};
const MM=(x)=>x*.001;
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Mini-Mite documentary cabinet';
 const mats=Object.fromEntries(Object.entries(M).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 const labels=[],parts={};let count=0;
 function group(name,p=root,xyz=[0,0,0]){const g=new T.Group();g.name=name;g.position.set(...xyz.map(MM));p.add(g);return g;}
 function mesh(name,geom,mat,xyz,owner,p=root,rot=null,action=null){
  const o=new T.Mesh(geom,typeof mat==='string'?mats[mat]:mat);o.name=name;
  if(xyz)o.position.set(...xyz.map(MM));if(rot)o.rotation.set(...rot);
  o.userData.owner=owner;o.userData.action=action;o.userData.docComponent=true;p.add(o);count++;return o;
 }
 function box(name,mat,xyz,sz,owner,p=root,action=null){return mesh(name,new T.BoxGeometry(...sz.map(MM)),mat,xyz,owner,p,null,action);}
 function roundBox(name,mat,xyz,sz,r,owner,p=root,action=null){
  const [w,h,d]=sz;const s=new T.Shape();const x=w/2,y=h/2,rr=Math.min(r,x,y);
  s.moveTo(MM(-x+rr),MM(-y));s.lineTo(MM(x-rr),MM(-y));s.quadraticCurveTo(MM(x),MM(-y),MM(x),MM(-y+rr));s.lineTo(MM(x),MM(y-rr));s.quadraticCurveTo(MM(x),MM(y),MM(x-rr),MM(y));s.lineTo(MM(-x+rr),MM(y));s.quadraticCurveTo(MM(-x),MM(y),MM(-x),MM(y-rr));s.lineTo(MM(-x),MM(-y+rr));s.quadraticCurveTo(MM(-x),MM(-y),MM(-x+rr),MM(-y));
  const geo=new T.ExtrudeGeometry(s,{depth:MM(d),bevelEnabled:false,curveSegments:8});geo.translate(0,0,-MM(d/2));return mesh(name,geo,mat,xyz,owner,p,null,action);
 }
 function cyl(name,mat,xyz,r,length,owner,p=root,axis='y',action=null){const o=mesh(name,new T.CylinderGeometry(MM(r),MM(r),MM(length),32),mat,xyz,owner,p,null,action);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
 function screw(name,xyz,owner,p=root,axis='z'){const o=cyl(name,'steel',xyz,2.15,1.4,owner,p,axis);const q=box(name+' dark driver recess','darkSteel',[0,.7,0],[2.8,.25,.5],owner,o);return o;}
 // X-extruded actual polygon, with local coordinates (z,y) in mm.
 function extrudedX(name,mat,pts,x0,x1,owner,p=root,action=null){
  const sh=new T.Shape();pts.forEach(([z,y],i)=>sh[i?'lineTo':'moveTo'](MM(-z),MM(y)));sh.closePath();
  const geo=new T.ExtrudeGeometry(sh,{depth:MM(x1-x0),bevelEnabled:false,curveSegments:8});geo.rotateY(Math.PI/2);geo.translate(MM(x0),0,0);
  return mesh(name,geo,mat,null,owner,p,null,action);
 }
 function halfNotch(radius,upper,center=256){
  const pts=[];for(let i=0;i<=32;i++){let a=i*Math.PI/32;pts.push([radius*Math.cos(a),center+(upper?1:-1)*radius*Math.sin(a)]);}return pts;
 }
 // Physical shell coordinates: closed split at y256, rear hinge axis z=-134.
 // The shell rear plane is in front of the axis; no lower body intersects the
 // upper assembly while its entire dry quarter-turn sweeps upward/back.
 const base=group('Stationary lower enclosure');parts.base=base;const front=group('Lower inset front assembly',base,[0,0,-4.7]);
 box('Lower folded chassis underside','darkSteel',[0,14,-.4],[396,8,262],'frame',base);
 for(const x of [-170,170])for(const z of [-103,103]){
  cyl('Floor-seated rubber foot '+x+' '+z,'rubber',[x,5,z],10.5,10,'feet',base);
  cyl('Foot top attachment washer '+x+' '+z,'darkSteel',[x,11,z],9,2,'feet',base);
 }
 for(const side of [-1,1]){
  const xa=side<0?-203.2:198.2,xb=side<0?-198.2:203.2;
  const lower=[[-128,18],[132,18],[132,256],...halfNotch(28,false),[-128,256]];
  extrudedX('Lower side folded pale panel '+side,'ivory',lower,xa,xb,'outer',base);
  box('Side lower interior mounting return '+side,'inside',[side*193,28,-1],[11,20,244],'frame',base);
 }
 roundBox('Closed lower rear cover inferred','ivory',[0,137,-126],[396.4,238,4],3,'outer',base);
 box('Lower back inner support ledge','inside',[0,233,-116],[384,37,17],'frame',base);
 // Pale front columns and bridge leave a real recess for the blue control insert.
 for(const side of [-1,1])roundBox('Pale front vertical projecting corner '+side,'ivory',[side*167.95,133.5,135],[69.9,237,8.4],3,'outer',front);
 roundBox('Pale upper fascia continuous bridge','ivory',[0,194.5,134.3],[276,123,8.4],2,'outer',front);
 roundBox('Blue recessed control mounting plate','blue',[0,77,129],[267,110,3.8],2,'screen',front);
 for(const side of [-1,1]){
  box('Recess side inward folded edge '+side,'blueEdge',[side*134.2,77,128],[3,111,6],'frame',front);
  screw('Blue panel visible fastening screw '+side,[side*126,77,131.55],'screen',front);
 }
 box('Upper blue recess top lip','blueEdge',[0,132.8,130],[267,2.2,5],'frame',front);
 box('Lower blue recess bottom lip','blueEdge',[0,20.8,130],[267,2.2,5],'frame',front);
 roundBox('Unpowered controller molded bezel','black',[22,84,133],[49,51,6],3,'screen',front);
 roundBox('Dark upper display lens','glass',[22,94,136.3],[39,22,1],1.6,'screen',front);
 roundBox('Dark lower display lens','glass',[22,78.7,136.3],[39,7,1],1,'screen',front);
 for(let i=0;i<3;i++){
  roundBox('Controller passive membrane key '+i,'key',[10+i*12,65.7,136.5],[10,6.5,1.3],1.8,'screen',front);
  // Recessed visual line, not an energized control.
  box('Controller key marking '+i,'trim',[10+i*12,65.7,137.17],[3,.7,.12],'screen',front);
 }
 roundBox('Unlit rocker molded surround','black',[83,82,132.5],[25,31,4.5],2,'rocker',front);
 roundBox('Passive translucent green rocker','green',[83,82,135.2],[18,24,2.6],1.7,'rocker',front);
 box('Passive rocker center bevel','blueEdge',[83,82,136.6],[16,.7,.20],'rocker',front);
 cyl('Unlit indicator metal retaining bezel','steel',[113,82,131.95],5.2,2.3,'rocker',front,'z');
 cyl('Unlit amber-red indicator glass','red',[113,82,133.6],3.6,1.8,'rocker',front,'z');
 // Inner screen geometry: actual apertures, not black discs painted atop a box.
 function perforated(name,y,z,width,depth,p,owner){
  const sh=new T.Shape();const w=width/2,d=depth/2;sh.moveTo(MM(-w),MM(-d));sh.lineTo(MM(w),MM(-d));sh.lineTo(MM(w),MM(d));sh.lineTo(MM(-w),MM(d));sh.closePath();
  const cols=Math.floor((width-12)/5.5),rows=Math.floor((depth-10)/5.5);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
   const x=(i-(cols-1)/2)*5.5,zz=(j-(rows-1)/2)*5.5;
   const h=new T.Path();h.absarc(MM(x),MM(zz),MM(1.45),0,2*Math.PI,true);sh.holes.push(h);
  }
  const geo=new T.ExtrudeGeometry(sh,{depth:MM(1.4),curveSegments:3,bevelEnabled:false});geo.rotateX(-Math.PI/2);
  const o=mesh(name,geo,'steel',[0,y,z],owner,p);o.userData.holes=cols*rows;return o;
 }
 // Fixed lower deck and true open half-groove. Illustrative radius only.
 box('Lower insulation seat tray','inside',[0,198,0],[357,8,126],'frame',base);
 box('Lower front interior perforated-screen supporting return','inside',[0,246,122.5],[374,8,10],'frame',base);
 const lowerCradle=[[-54,202],[54,202],[54,256],...halfNotch(14.5,false),[-54,256]];
 extrudedX('Lower fixed white empty half-groove','cream',lowerCradle,-152.4,152.4,'insulation',base);
 for(const side of [-1,1]){
  for(const z of [-43,43])box('Lower insulation side seat '+side+' '+z,'inside',[side*172,220,z],[38,40,30],'frame',base);
  box('Lower screen backing rail '+side,'darkSteel',[0,246,side*91],[372,7,54],'frame',base);
  perforated('Stationary perforated inner screen '+side,252,side*91,374,55,base,'screenmetal');
  for(const x of [-182,182])cyl('Fixed screen seated support '+side+' '+x,'darkSteel',[x,251,side*110],2.6,4,'frame',base);
  for(const x of [-177,177])cyl('Fixed screen visible rivet '+side+' '+x,'steel',[x,254,side*116],2.4,1.8,'screenmetal',base);
 }
 // Fitted side perforations are real openings, left clear from rear/front
 // return panels. No installed tube, vacuum train, element or power wiring.
 // Single literal moving hierarchy around the exact common hinge axis.
 const lid=group('Shared hinged upper housing',root,[0,256,-134]);parts.lid=lid;
 const shell=group('Upper moving shell closed datum',lid,[0,-256,134]);const upperFront=group('Upper moving recessed grip fascia',shell,[0,0,-4.7]);
 box('Upper cream top roof','ivory',[0,376.6,-.4],[396.4,8.8,255.2],'lid',shell,'lid');
 for(const side of [-1,1]){
  const xa=side<0?-203.2:198.2,xb=side<0?-198.2:203.2;
  // Same circular radius as lower stationary notch at closed split.
  const upper=[[-128,256],...halfNotch(28,true).reverse(),[132,256],[132,365],[118,381],[-114,381],[-128,367]];
  extrudedX('Upper hinged pale side folded panel '+side,'ivory',upper,xa,xb,'lid',shell,'lid');
  for(const z of [-78,78])box('Upper inner side seated rail '+side+' '+z,'inside',[side*191.4,312,z],[14,108,96],'frame',shell);
 }
 roundBox('Upper hinged rear folded skin','ivory',[0,316.5,-126],[396.4,121,4],3,'lid',shell,'lid');
 // Actual recessed grip is formed by cream front opening surround + cavity.
 const frontZ=135,handleW=145;
 box('Upper front upper folded fascia','ivory',[0,357.5,frontZ],[396.4,39,8.4],'lid',upperFront,'lid');
 box('Upper front lower folded fascia','ivory',[0,282,frontZ],[396.4,51,8.4],'lid',upperFront,'lid');
 for(const side of [-1,1])box('Upper fascia handle side return '+side,'ivory',[side*(handleW/2+(396.4-handleW)/4),322.75,frontZ],[(396.4-handleW)/2,30.5,8.4],'lid',upperFront,'lid');
 roundBox('Recessed black grip cavity back','black',[0,321.5,116],[145,28,3],1.2,'handle',upperFront,'lid');
 for(const side of [-1,1]){
  box('Recessed handle side wall '+side,'trim',[side*70.5,321.5,126],[4,28,20],'handle',upperFront,'lid');
  box('Recessed handle horizontal wall '+side,'trim',[0,321.5+side*13,126],[141,3.4,20],'handle',upperFront,'lid');
  box('Recessed grip seated mounting ear '+side,'black',[side*66.5,316,131],[10,7,6],'handle',upperFront,'lid');
 }
 roundBox('Actual recessed horizontal pull grip','black',[0,316,131],[127,9,8],2,'handle',upperFront,'lid');
 // Upper insulation seats and screens are carried by the lid, not detached.
 box('Upper insulation retaining tray','inside',[0,314,0],[357,8,126],'frame',shell);
 const upperCradle=[[-54,310],[54,310],[54,256],...halfNotch(14.5,true),[-54,256]];
 extrudedX('Upper moving white empty half-groove','cream',upperCradle,-152.4,152.4,'insulation',shell);
 for(const side of [-1,1]){
  for(const z of [-43,43])box('Upper insulation side seat '+side+' '+z,'inside',[side*172,292,z],[38,40,30],'frame',shell);
  box('Upper perforated screen backing rail '+side,'darkSteel',[0,268,side*91],[372,7,54],'frame',shell);
  perforated('Hinged inner perforated screen '+side,258,side*91,374,55,shell,'screenmetal');
  for(const x of [-182,182])cyl('Moving screen seated support '+side+' '+x,'darkSteel',[x,262,side*110],2.6,7,'frame',shell);
  for(const x of [-177,177])cyl('Moving screen visible rivet '+side+' '+x,'steel',[x,257.4,side*116],2.4,1.8,'screenmetal',shell);
 }
 // Actual annular barrel cross section, separate shaft in the bore. The
 // modeled inner radius is illustrative and not an OEM hinge tolerance.
 function sleeve(name,xyz,length,p){
  const sh=new T.Shape();sh.absarc(0,0,MM(5.7),0,Math.PI*2,false);const h=new T.Path();h.absarc(0,0,MM(2.4),0,Math.PI*2,true);sh.holes.push(h);
  const geo=new T.ExtrudeGeometry(sh,{depth:MM(length),curveSegments:16,bevelEnabled:false});geo.translate(0,0,-MM(length/2));geo.rotateY(Math.PI/2);return mesh(name,geo,'steel',xyz,'hinge',p);
 }
 // Alternating fixed and moving coaxial hinge barrels and actual common pin.
 for(const x of [-145,145]){
  box('Fixed rear hinge attachment plate '+x,'darkSteel',[x,238,-130],[41,26,5],'hinge',base);
  box('Moving rear hinge leaf '+x,'steel',[x,276,-129],[39,35,3],'hinge',shell);
  for(const k of [-1,1])sleeve('Fixed outer hinge barrel '+x+' '+k,[x+k*15,256,-134],10,base);
  sleeve('Moving center hinge knuckle '+x,[x,256,-134],18,shell);
  cyl('Shared hinge pin shaft '+x,'darkSteel',[x,256,-134],2.3,42,'hinge',base,'x');
  for(const k of [-1,1])cyl('Shared hinge pin end cap '+x+' '+k,'steel',[x+k*21.7,256,-134],4,1.4,'hinge',base,'x');
 }
 // Illustrative latch mounted on stationary lower front. Released lever hangs
 // downward and clears the closing seam. It has no asserted electrical lock.
 roundBox('Fixed latch mounting bracket','darkSteel',[0,231.5,138],[36,27,3.4],2,'latch',front,'latch');
 const latch=group('Stationary-front latch dry lever pivot',root,[0,233,136.3]);parts.latch=latch;
 for(const x of [-13,13])cyl('Latch pivot seated collar '+x,'steel',[x,0,0],3.4,6,'latch',latch,'x','latch');
 roundBox('Ribbed latch silver lever','steel',[0,17,1],[28,38,4],1.2,'latch',latch,'latch');
 for(let i=0;i<12;i++)box('Latch rib '+i,'darkSteel',[0,1.8+i*2.8,3.1],[25,.7,.6],'latch',latch,'latch');
 roundBox('Moving upper latch keeper','darkSteel',[0,267,137.9],[29,10,3.6],1.2,'latch',upperFront,'lid');
 // Surface identity plaques are lightweight source-authored CanvasTexture
 // planes, not borrowed photographs nor real manufacturer warning decals.
 function label(name,lines,ink,bg,xyz,w,h,p=front){
  const width=640,height=Math.round(width*h/w);const spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};
  const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Source documentary text '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});
  const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p);obj.userData.label=spec;labels.push(obj);return obj;
 }
 label('Upper maker identity red',['Thermo'],'#ae342d',null,[-147,359,139.4],79,18,upperFront);
 label('Upper maker identity small',['SCIENTIFIC'],'#242b2c',null,[-147,345.5,139.4],73,8,upperFront);
 label('Upper right family identity',['LINDBERG / BLUE M'],'#447d97',null,[119,273,139.4],125,10,upperFront);
 roundBox('Lower warning plate passive','warning',[-155,197,139.1],[53,83,0.8],.7,'plaque',front);
 box('Warning plate horizontal contrast upper','black',[-155,217,139.55],[50,3,.15],'plaque',front);
 box('Warning plate horizontal contrast lower','black',[-155,177,139.55],[50,3,.15],'plaque',front);
 label('Warning plate documentary typography',['CAUTION','HOT SURFACE'],'#222827',null,[-155,197,139.75],49,34,front);
 label('Rocker identity',['POWER'],'#e3e6dc',null,[83,57,131.8],26,6,front);
 let state={...REST};
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 function displayPose(p){
  if(!p||Object.keys(p).length!==2||!Number.isFinite(p.lid)||!Number.isFinite(p.latch)||p.lid<0||p.lid>1||p.latch<0||p.latch>1||p.lid>0&&p.latch!==1)throw Error('Invalid dry inspection pose');
  state={lid:clamp(p.lid,0,1),latch:clamp(p.latch,0,1)};
  lid.rotation.x=-MAX_LID*state.lid;latch.rotation.x=MAX_LATCH*state.latch;root.updateMatrixWorld(true);return {...state};
 }
 displayPose(REST);return {root,parts,labels,displayPose,get state(){return {...state}},meshCount:count};
}
export function transition(p,action){
 if(!p||Object.keys(p).length!==2||![0,1].includes(p.lid)||![0,1].includes(p.latch)||p.lid&&!p.latch)throw Error('Invalid stationary dry pose');
 if(action==='latch'){if(p.lid)return null;return {lid:0,latch:1-p.latch};}
 if(action==='lid'){if(!p.latch)return null;return {lid:1-p.lid,latch:1};}
 return null;
}
export function pickVisible(ray,root){
 const hits=ray.intersectObject(root,true);
 for(const h of hits){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break;}o=o.parent;}if(ok)return h;}return null;
}
export const availableView=(view,asset)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'?view!=='gauge':asset==='direct'?['overview','front','side','rear','gauge'].includes(view):['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){
 if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');
 const v=VIEWS[view]??VIEWS.overview,aspect=w/h;
 let eye=v.eye,target=v.target,height=v.height;
 if(asset==='direct'&&view!=='gauge'){target=[.09465,.19,.004];height=.74;eye=view==='front'?[.09465,.19,.9]:view==='side'?[.97,.25,.004]:view==='rear'?[-.58,.36,-.82]:[.68,.41,.93];}
 if(asset==='history'&&view==='overview'){eye=[.59,.38,.78];target=[0,.20,0];height=.63;}
 // Scope source fit in narrow CSS viewport without changing world coordinates.
 const size=height*Math.max(1,1/aspect);
 return {eye:[...eye],target:[...target],left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.00006,far:15};
}

const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){
 return !!doc&&alive(doc,root,'ARTICLE','mm-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','mm-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','mm-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','mm-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','mm-doc-label')&&label.parentElement===frame;
}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control);}
export function currentStationControls(doc,root,section,records,sourceViews){
 if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==8)return false;
 const tags={asset:'SELECT',labels:'INPUT',latch:'BUTTON',lid:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};
 for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='mm-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;
 const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='mm-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;
}
