// 02-07 physical review: authored nominal dry exterior, not OEM CAD or control.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const NOMINAL=Object.freeze({diameter_mm:254,closedHeight_mm:294.6,referenceOpenHeight_mm:508,aperture_mm:19,drain_mm:38,chuck_mm:44.45,controllerWidth_mm:134.62,controllerHeight_mm:203.2,wafer_mm:150});
export const DRY=Object.freeze({stage:Object.freeze([-200,9.3625,175]),seat:Object.freeze([0,227.3625,0]),liftY:270,hinge:Object.freeze([0,251,-126]),openAngle:-75*Math.PI/180,latchAngle:-.30});
export const KEYS=Object.freeze([
 ['select','Select process',-47,20,22,15,'SELECT','PROCESS'],['run','Run mode',-47,-1,22,15,'RUN','MODE'],['edit','Edit mode',-47,-22,22,15,'EDIT','MODE'],['info','Information',-47,-43,22,15,'INFO'],
 ['vac','Vacuum',0,20,19,19,'VAC'],['f1','Function 1',28,20,19,17,'F1'],['f2','Function 2',51,20,19,17,'F2'],
 ['up','Up',0,-6,18,17,'UP'],['left','Left',-21,-28,18,17,'LEFT'],['down','Down',0,-28,18,17,'DOWN'],['right','Right',21,-28,18,17,'RIGHT'],
 ['pageup','Previous page',51,-6,19,17,'TAB','UP'],['pagedown','Next page',51,-28,19,17,'TAB','DN'],
 ['start','Start',-47,-76,18,17,'START'],['stop','Stop',-23.5,-76,18,17,'STOP'],['pause','Pause',0,-76,18,17,'PAUSE'],['rev','Reverse',23.5,-76,18,17,'REV'],['fwd','Forward',47,-76,18,17,'FWD']
].map(x=>Object.freeze(x)));
export const parts=Object.freeze([
 ['cabinet','Polymer cabinet and feet','front'],['bowl','Open process bowl and floor','bowl'],['lid','Clear lid and nominal 19 mm aperture','lid'],['gutter','Visible underside gutter and skirt','lid'],
 ['hinge','Rear hinge and pivot hardware','rear'],['latch','Front latch and retaining tab','front'],['chuck','Nominal 44.45 mm chuck and seal','chuck'],['staging','Independent inert staging support','rack'],['wafer','Same original wafer body','bowl'],
 ['drain','Visible nominal 38 mm drain elbow and hose','rear'],['collector','Removable-style dry collector','rear'],['utilities','Blind documentary connections','rear'],['controller','Independent 650-style controller enclosure','controller'],['display','Inactive documentary display','controller'],['identification','Identification and documentary warnings','front'],
 ...KEYS.map(k=>['key-'+k[0],k[1]+' physical key (inert relief)','controller'])
].map(([id,label,view])=>Object.freeze({id,label,view})));
const copy=x=>x.slice(),V=x=>new T.Vector3(...x);
const smooth=t=>t*t*(3-2*t);
export function transferPath(from,to,t){
 if(!Array.isArray(from)||!Array.isArray(to)||from.length!==3||to.length!==3||![...from,...to,t].every(Number.isFinite)||t<0||t>1)throw Error('Invalid dry transfer.');
 // Exact dry endpoint custody, without a floating interpolation residual.
 // The bounds and finite-input validation above still precede this branch.
 if(t===0)return from.slice();
 if(t===1)return to.slice();
 if(t<=1/3)return [from[0],from[1]+(DRY.liftY-from[1])*smooth(t*3),from[2]];
 if(t<=2/3){const k=smooth(t*3-1);return [from[0]+(to[0]-from[0])*k,DRY.liftY,from[2]+(to[2]-from[2])*k]}
 return [to[0],DRY.liftY+(to[1]-DRY.liftY)*smooth(t*3-2),to[2]];
}
function tubeGeometry(path,outer,inner,segments=56,sides=48){
 const p=[],n=[],index=[],f=path.computeFrenetFrames(segments,false);
 for(let i=0;i<=segments;i++){
  const c=path.getPointAt(i/segments);
  for(let j=0;j<2;j++)for(let k=0;k<sides;k++){
   const a=k*2*Math.PI/sides,rad=j?inner:outer,dir=f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i],Math.sin(a)),v=c.clone().addScaledVector(dir,rad);
   p.push(...v.toArray());n.push(...dir.multiplyScalar(j?-1:1).toArray());
  }
 }
 const ix=(i,j,k)=>i*2*sides+j*sides+(k%sides);
 for(let i=0;i<segments;i++)for(let j=0;j<2;j++)for(let k=0;k<sides;k++){
  const a=ix(i,j,k),b=ix(i+1,j,k),c=ix(i+1,j,k+1),d=ix(i,j,k+1);
  if(j)index.push(a,b,d,b,c,d);else index.push(a,d,b,b,d,c);
 }
 // Separate flat ring caps preserve a visible open bore at both ends.
 for(const i of [0,segments]){
  const c=path.getPointAt(i/segments),start=p.length/3,t=f.tangents[i].clone().multiplyScalar(i===0?-1:1);
  for(const rad of [outer,inner])for(let k=0;k<sides;k++){
   const a=k*2*Math.PI/sides,dir=f.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(f.binormals[i],Math.sin(a));p.push(...c.clone().addScaledVector(dir,rad).toArray());n.push(...t.toArray());
  }
  for(let k=0;k<sides;k++){const a=start+k,b=start+(k+1)%sides,c=start+sides+(k+1)%sides,d=start+sides+k;if(i===0)index.push(a,d,b,b,d,c);else index.push(a,b,d,b,c,d)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setIndex(index);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function createEnhancedModel(originalWafer){
 if(!originalWafer?.isObject3D||originalWafer.name!=='wafer')throw Error('Exact source wafer node required.');
 const scene=new T.Group();scene.name='Laurell nominal dry physical reconstruction';scene.scale.setScalar(.001);
 const owners=new Map(),glazing=new Set(),keyGroups=new Map(),paint=[];
 const mat=(name,color,roughness=.55,metalness=0,extra={})=>new T.MeshStandardMaterial({name,color,roughness,metalness,...extra});
 const polymer=mat('Natural polymer exterior','#e1deca',.48),bowl=mat('Pale bowl polymer','#e3dfcc',.43),trim=mat('Molded edge polymer','#b8b5a3',.65),gasket=mat('Black inert seal','#222321',.83),steel=mat('Brushed hardware','#a1a7a6',.32,.65),black=mat('Dark polymer','#292b29',.52),navy=mat('Blue control key','#263b60',.56),white=mat('Light key top','#f2f1e8',.5),red=mat('Stop marker','#a92629',.58),green=mat('Start marker','#287856',.58),face=mat('Cool gray control fascia','#b4b8b4',.61),lightface=mat('Off-white control field','#f3f0e6',.58),screen=mat('Inactive blue-purple display','#272942',.25,.08),labelBg=mat('Pale identification plate','#f3f1e4',.65),hose=mat('Dark utility hose','#343938',.61),amber=mat('Orange source ring accents','#b76b48',.6),clear=mat('Translucent lid polymer','#dcebea',.25,0,{transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide}),cupClear=mat('Translucent collector shell','#e0e7dd',.35,0,{transparent:true,opacity:.35,depthWrite:false,side:T.DoubleSide});
 function group(name,parent=scene,pos=[0,0,0]){const g=new T.Group();g.name=name;g.position.fromArray(pos);parent.add(g);return g}
 function mesh(id,name,g,m,parent=scene,pos=[0,0,0]){const o=new T.Mesh(g,m);o.name=name;o.position.fromArray(pos);parent.add(o);owners.set(o,id);return o}
 function box(id,name,size,pos,m,parent=scene,r=0){return mesh(id,name,r?new RoundedBoxGeometry(...size,3,r):new T.BoxGeometry(...size),m,parent,pos)}
 function cylinder(id,name,rt,rb,h,pos,m,parent=scene,s=96){return mesh(id,name,new T.CylinderGeometry(rt,rb,h,s,1,false),m,parent,pos)}
 function lathe(id,name,profile,m,parent=scene,pos=[0,0,0],start=0,arc=Math.PI*2){return mesh(id,name,new T.LatheGeometry(profile.map(q=>new T.Vector2(...q)),128,start,arc),m,parent,pos)}
 function annulus(id,name,r0,r1,y0,y1,m,parent=scene){return lathe(id,name,[[r0,y0],[r1,y0],[r1,y1],[r0,y1],[r0,y0]],m,parent)}
 function torus(id,name,r,t,pos,m,parent=scene){const o=mesh(id,name,new T.TorusGeometry(r,t,12,112),m,parent,pos);o.rotation.x=Math.PI/2;return o}
 function screw(id,name,pos,parent=scene,axis='y',r=2){const g=group(name,parent,pos);if(axis==='z')g.rotation.x=Math.PI/2;const o=cylinder(id,name+' seated head',r,r,1.2,[0,0,0],steel,g,24);box(id,name+' dark slot',[r*1.25,.13,.38],[0,.65,0],black,g);return o}
 function plate(id,name,lines,w,h,pos,parent=scene,ink='#202625',background=null,rotate=null){
  const material=new T.MeshBasicMaterial({name:name+' ink',color:typeof document==='undefined'?ink:0xffffff,side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false});
  material.userData.documentaryLabel={lines:lines.slice(),width_mm:w,height_mm:h,ink,background,font:'normal 700 Twentieth Century'};
  if(typeof document!=='undefined'){
   const c=document.createElement('canvas');c.width=Math.max(16,Math.round(w*8));c.height=Math.max(16,Math.round(h*8));const ctx=c.getContext('2d'),tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;material.map=tx;material.color.set(0xffffff);
   const draw=()=>{ctx.clearRect(0,0,c.width,c.height);if(background){ctx.fillStyle=background;ctx.fillRect(0,0,c.width,c.height)}ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';let size=Math.floor(.82*c.height/lines.length),dy;
    for(;size>4;size--){ctx.font='normal 700 '+size+'px Twentieth Century';const ms=lines.map(t=>ctx.measureText(t));dy=Math.max(...ms.map(q=>q.actualBoundingBoxAscent+q.actualBoundingBoxDescent),size*.85)*1.12;if(ms.every(q=>q.width<=c.width*.90)&&dy*lines.length<=c.height*.90)break}
    for(let i=0;i<lines.length;i++)ctx.fillText(lines[i],c.width/2,c.height/2+(i-(lines.length-1)/2)*dy);tx.needsUpdate=true
   };paint.push(draw);draw();
  }
  const o=mesh(id,name,new T.PlaneGeometry(w,h),material,parent,pos);if(rotate)o.rotation.set(...rotate);return o
 }
 // Continuous opaque lower carcass, curved molded edges, real feet at y=0.
 const body=group('Fixed polymer housing');
 lathe('cabinet','Continuous molded polymer base',[[0,10],[120,10],[124,11],[126.5,13],[127,16],[127,182],[126.7,187],[125,189],[0,189],[0,10]],polymer,body);
 lathe('cabinet','Lower molded seam bead',[[123.2,14],[127,14],[127,15.2],[123.2,15.2],[123.2,14]],trim,body);
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=93*Math.cos(a),z=93*Math.sin(a);cylinder('cabinet','Seated rubber foot '+i,13,14,10,[x,5,z],gasket,body,48);cylinder('cabinet','Foot mounting washer '+i,9,9,1.2,[x,10.6,z],steel,body,32)}
 // Open bowl is hollow. The bottom is a visibly closed inert floor; no hidden
 // motor or vacuum plumbing is inferred. Inner wall and rim are separate.
 cylinder('bowl','Closed bowl floor',115,120,5,[0,190.5,0],bowl,body);
 lathe('bowl','Sloped open chamber wall',[[115,191],[126.95,188.7],[127,236],[126,239],[115,239],[113.8,235],[112.5,197],[115,191]],bowl,body);
 annulus('bowl','Fixed chamber rim',115,127,236.8,239,polymer,body);
 torus('bowl','Fixed rim seal cord',121,.52,[0,239,0],gasket,body);
 // Documented-family 44.45mm chuck, visible central blind port. Surface
 // support ring is exactly tangent to the dry wafer underside at y=227.
 cylinder('chuck','Broad chuck support',29,31,7,[0,196.5,0],polymer,body);
 cylinder('chuck','Raised spindle exterior',12,13,18,[0,209,0],steel,body);
 lathe('chuck','Nominal 44.45 mm chuck body',[[0,217],[19.4,217],[22.225,219.5],[22.225,226.2],[0,226.2],[0,217]],polymer,body);
 torus('chuck','Seated dark O-ring',20.2,.8,[0,226.2,0],gasket,body);
 cylinder('chuck','Blind center port face',1.35,1.35,.11,[0,226.255,0],black,body,32);
 // Fixed hinge bearings and pin are separate from the bonnet pivot.
 const hinge=group('Fixed rear hinge bearings',body);
 for(const x of [-60,60]){
  box('hinge','Fixed rear hinge mount '+x,[23,26,22],[x,224,-122],polymer,hinge,2);
  box('hinge','Fixed bearing support '+x,[12,13,12],[x,239,-132],polymer,hinge,1.3);
  const bearing=annulus('hinge','Fixed annular bearing cheek '+x,5.02,9.2,-6,6,polymer,hinge);bearing.position.set(x,251,-126);bearing.rotation.z=Math.PI/2;
  for(const y of [219,233])screw('hinge','Hinge mount screw '+x+' '+y,[x,y,-133],hinge,'z',2.1);
 }
 const pin=cylinder('hinge','Shared horizontal hinge pin',5,5,144,DRY.hinge,steel,hinge,48);pin.rotation.z=Math.PI/2;
 const lid=group('Moving lid bonnet around actual authored hinge',scene,DRY.hinge),lc=group('Bonnet local from nominal closed origin',lid,[0,-DRY.hinge[1],-DRY.hinge[2]]);
 // Distinct upper plenum with visible nominal overlap and open center.
 lathe('lid','Continuous upper polymer bonnet',[[116.2,239.55],[126.5,239.55],[127,241],[127,288],[126.2,291.5],[116.2,291.5],[116.2,239.55]],polymer,lc);
 annulus('lid','Upper fastening rim',115.8,127,290.9,294.6,polymer,lc);
 const window=annulus('lid','Clear ECTFE-style cover with actual 19mm central bore',9.5,116.2,288.8,291.2,clear,lc);glazing.add(window);
 annulus('lid','Center aperture collar',9.5,12.3,290.8,293.4,polymer,lc);
 torus('lid','Thin perimeter cover seal',121,.48,[0,291,0],amber,lc);
 // The overlap skirt fits inside the fixed chamber circumference instead
 // of occupying the same wall volume; source gutter has a rear opening.
 annulus('gutter','Inner overlapping skirt',111.0,112.0,235.8,241.5,polymer,lc);
 lathe('gutter','Visible shallow underside gutter',[[103,286.8],[110,286.8],[111,288],[111,289.0],[103,289.0],[103,286.8]],polymer,lc,[0,0,0],Math.PI+.13,Math.PI*2-.26);
 for(let k=0;k<12;k++){const a=k*Math.PI/6;screw('lid','Cover fastener '+k,[121*Math.cos(a),294.0,121*Math.sin(a)],lc,'y',1.75)}
 for(const x of [-22,0,22]){const o=annulus('hinge','Moving annular hinge sleeve '+x,5.02,6.8,-6,6,polymer,lid);o.position.set(x,0,0);o.rotation.z=Math.PI/2}
 box('hinge','Moving lid rear attachment bridge',[66,9,11],[0,1,6],polymer,lid,1.1);
 // Long front latch. The fixed mount seats into the wall, the lever
 // pivots forward; the lid tab is part of the moving bonnet.
 const latchMount=group('Fixed front latch mount',body);
 box('latch','Fixed latch mounting pad',[58,68,8],[0,202,125],polymer,latchMount,3);
 for(const x of [-24,24]){
  box('latch','Fixed latch hinge support '+x,[5,21,10],[x,245.5,132],polymer,latchMount,1.2);
  const bearing=annulus('latch','Fixed annular latch bearing '+x,3.35,6.5,-2.5,2.5,polymer,latchMount);bearing.position.set(x,258,141);bearing.rotation.z=Math.PI/2;
 }
 const latch=group('Moving front latch lever',scene,[0,258,141]);
 for(const x of [-24,24]){const axle=cylinder('latch','Lever side hinge pin '+x,3.3,3.3,10,[0,0,0],steel,latchMount,32);axle.position.set(x,258,141);axle.rotation.z=Math.PI/2;}
 box('latch','Long front lever body',[32,138,13],[0,-73,15],polymer,latch,3);
 box('latch','Molded continuous lever neck',[32,11,13],[0,-.5,15],polymer,latch,2);
 for(const x of [-19,19]){const o=annulus('latch','Moving annular lever sleeve '+x,3.35,4.7,-3,3,polymer,latch);o.position.set(x,0,0);o.rotation.z=Math.PI/2}
 for(const x of [-19,19])box('latch','Molded moving sleeve web '+x,[2.4,6,9],[x,3.5,7],polymer,latch,.8);
 box('latch','Molded upper finger grip',[40,10,18],[0,8,17],polymer,latch,2);
 box('latch','Inner molded lever catch',[24,2,10],[0,-12,5],trim,latch,1);
 box('latch','Lid retaining tab',[29,5,14],[0,242.5,136.5],polymer,lc,1);
 // Authored warning and ID surfaces; no third-party artwork/image texture.
 const warn=group('Documentary front identification',body);
 const wrap=(id,name,lines,w,h,y,theta,parent,ink='#202625',background=null)=>{const o=plate(id,name,lines,w,h,[0,y,0],parent,ink,background),rad=127.08,arc=w/rad;const old=o.geometry;o.geometry=new T.CylinderGeometry(rad,rad,h,48,1,true,theta-arc/2,arc);old.dispose();return o};
 wrap('identification','Model text',['MODEL WS-650MZ-23NPPB'],120,10,282,0,lc);
 wrap('identification','Front nominal warning',['DRY INSPECTION','NO LIVE CONTROL'],26,18,219,.43,warn,'#3a3025','#e6c797');
 plate('identification','Latch documentary face',['LATCH'],23,12,[0,-69,21.6],latch,'#252725');
 // Rear elbow: open annular bore and visible curved shell, not a liquid
 // simulation or claim that unobserved internal plumbing was reconstructed.
 const elbow=new T.CurvePath();elbow.add(new T.LineCurve3(V([0,192,-125]),V([0,192,-162])));elbow.add(new T.QuadraticBezierCurve3(V([0,192,-162]),V([0,192,-196]),V([0,158,-196])));elbow.add(new T.LineCurve3(V([0,158,-196]),V([0,146,-196])));
 mesh('drain','Hollow 38 mm OD curved rear elbow',tubeGeometry(elbow,19,15.6),polymer,body);
 const collar=annulus('drain','Elbow annular wall seat flange',19.1,23,-3,3,polymer,body);collar.position.set(0,192,-127);collar.rotation.x=Math.PI/2;
 annulus('collector','Collector threaded upper collar',15.6,35,139,146,polymer,body).position.z=-196;
 annulus('collector','Collector neck ring',17,31,134,139,trim,body).position.z=-196;
 const cup=lathe('collector','Hollow transparent collector vessel',[[0,66],[27,66],[31.2,68],[32.5,72],[32.5,134],[30.2,134],[30.2,73],[27,69],[0,69],[0,66]],cupClear,body,[0,0,-196]);glazing.add(cup);
 for(let k=0;k<18;k++){const a=k*Math.PI/9;box('collector','Cap molded gripping rib '+k,[3,4,1.6],[34.4*Math.cos(a),142,-196+34.4*Math.sin(a)],trim,body,.35).rotation.y=-a}
 const wasteHose=new T.CurvePath();wasteHose.add(new T.QuadraticBezierCurve3(V([0,171,-210]),V([0,237,-225]),V([0,246,-297])));mesh('drain','Visible rear-departing hose exterior',tubeGeometry(wasteHose,4.2,2.7,44,18),hose,body);
 const nipple=annulus('drain','Rear hose molded branch seat',4.25,6.6,-3,5,polymer,body);nipple.position.set(0,171,-210);nipple.rotation.x=-.26;
 box('utilities','Rear blind connector plate',[142,36,7],[8,66,-126],trim,body,3);
 for(const [name,x,d]of [['Power',-49,6.5],['Vacuum',46,5.8],['Purge',69,4.5]]){
  const g=group(name+' blind socket assembly',body,[x,66,-132]);g.rotation.x=-Math.PI/2;
  cylinder('utilities',name+' retaining collar',d+3,d+3,3,[0,0,0],steel,g,32);cylinder('utilities',name+' blind shell',d,d,9,[0,5,0],black,g,32);cylinder('utilities',name+' recessed blind cap',d*.66,d*.66,.7,[0,9.5,0],gasket,g,24);
  plate('utilities',name+' label',[name.toUpperCase()],18,6,[x,80,-130.1],body,'#333633',null,[0,Math.PI,0])
 }
 // Independent wedge-style 650 controller: face extents documented; depth
 // and angle are authored from installed appearance, with supported base.
 const panel=group('Independent tilted 650-style controller',scene,[205,83,75]);panel.rotation.x=-.90;
 const W=NOMINAL.controllerWidth_mm,H=NOMINAL.controllerHeight_mm,sa=Math.sin(.90),ca=Math.cos(.90),frontFace=1.80,rearFace=2.26; // Endpoint offsets compensate unequal actual bevel normal growth.
 // Filled low-profile wedge enclosure, with the exact same face owner
 // transform for the fascia, all 18 key relief surfaces and display. Its
 // authored angle is illustrative photograph-informed, not a surveyed angle.
 const fy=83-H/2*ca+frontFace*sa,ry=83+H/2*ca+rearFace*sa,fz=75+H/2*sa+frontFace*ca,rz=75-H/2*sa+rearFace*ca;
 const profile=new T.Shape();profile.moveTo(-fz,1.2);profile.lineTo(-rz,1.2);profile.lineTo(-rz,ry);profile.lineTo(-fz,fy);profile.closePath();
 const shell=new T.ExtrudeGeometry(profile,{depth:W-2.4,bevelEnabled:true,bevelSize:1.2,bevelThickness:1.2,bevelSegments:3,steps:1});
 const housing=mesh('controller','Molded supported low-profile controller wedge',shell,polymer,scene,[205-W/2+1.2,0,0]);housing.rotation.y=Math.PI/2;
 box('controller','Physical fascia border',[W-5,H-5,3.2],[0,0,4.5],black,panel,1.4);
 box('controller','Cool-gray inner fascia',[W-11,H-11,1.4],[0,0,6.5],face,panel,1.0);
 box('controller','Raised off-white control field',[W-17,110,1.0],[0,-34,7.2],lightface,panel,1.2);
 for(const x of [-54,54])for(const y of [-92,92])screw('controller','Panel corner fastener '+x+' '+y,[x,y,6.95],panel,'z',1.6);
 // Support base contacts the bench; no geometry clipping adjacent cabinet.
 box('controller','Controller molded rear cable exit',[25,16,12],[246,26,rz-5],trim,scene,1.7);
 const ctrlCable=new T.CurvePath();ctrlCable.add(new T.QuadraticBezierCurve3(V([246,26,rz-10]),V([245,17,rz-21]),V([224,12,rz-43])));mesh('controller','Visible controller rear cable',tubeGeometry(ctrlCable,3.5,1.5,28,18),hose);
 box('display','Dark molded display bezel',[101,58,4],[0,57,7.5],black,panel,2.4);
 box('display','Recessed inactive display face',[91,46,1.4],[0,57,10.2],screen,panel,1.2);
 plate('display','Dry display caption',['INSPECTION','NO OUTPUT'],86,39,[0,57,11.02],panel,'#dae2ec');
 plate('controller','Physical controller identification',['LAURELL','650 SERIES'],46,10,[-34,91,7.27],panel,'#263c53');
 for(const k of KEYS){
  const [key,label,x,y,w,h,...lines]=k,id='key-'+key,g=group('Physical key '+label,panel,[x,y,8.2]);keyGroups.set(id,g);
  if(key==='vac'){const o=cylinder(id,'Round black vacuum key',w/2,w/2,3,[0,0,0],black,g,48);o.rotation.x=Math.PI/2}
  else box(id,'Relief key '+key,[w,h,3],[0,0,0],['select','run','edit','info'].includes(key)?navy:white,g,1.5);
  if(['start','stop'].includes(key))box(id,'Colored physical key marking '+key,[5.5,3.4,.35],[0,3.6,1.68],key==='start'?green:red,g,.6);
  if(key==='pause')for(const x of [-1.8,1.8])box(id,'Pause raised marking '+x,[1.4,4.2,.3],[x,3.1,1.67],black,g,.25);
  const short=['start','stop','pause'].includes(key);
  plate(id,'Key legend '+key,lines,w-2,short?7:h-2,[0,short?-3:0,1.69],g,['select','run','edit','info','vac'].includes(key)?'#f7f5e9':'#202523');
 }
 // Independent staging support and exact same donor wafer body; nothing
 // in this source creates a replacement wafer or modifies its raw mesh.
 box('staging','Staging pad body',[164,8,164],[-200,5,175],trim,scene,2);
 for(const x of [-263,-137])for(const z of [112,238])cylinder('staging','Staging support foot '+x+' '+z,8,8,1,[x,.5,z],gasket,scene,24);
 const original={parent:originalWafer.parent,position:originalWafer.position.clone(),quaternion:originalWafer.quaternion.clone(),scale:originalWafer.scale.clone(),visible:originalWafer.visible,children:[]};
 originalWafer.traverse(o=>{original.children.push([o,o.visible]);if(o.isMesh)owners.set(o,'wafer')});
 const film=originalWafer.getObjectByName('resist_film_visual');
 function attachWafer(){scene.updateMatrixWorld(true);scene.attach(originalWafer);originalWafer.position.fromArray(DRY.stage);originalWafer.quaternion.identity();originalWafer.scale.set(1,1,1);originalWafer.visible=true;if(film)film.visible=false;scene.updateMatrixWorld(true)}
 function restoreWafer(){original.parent.add(originalWafer);originalWafer.position.copy(original.position);originalWafer.quaternion.copy(original.quaternion);originalWafer.scale.copy(original.scale);for(const [o,v]of original.children)o.visible=v;originalWafer.updateMatrixWorld(true)}
 function apply({lidOpen=0,latchOpen=0,waferPosition=DRY.stage,pressed=null}={}){
  if(![lidOpen,latchOpen].every(v=>Number.isFinite(v)&&v>=0&&v<=1)||lidOpen>0&&latchOpen!==1||!Array.isArray(waferPosition)||waferPosition.length!==3||!waferPosition.every(Number.isFinite)||pressed!==null&&!keyGroups.has(pressed))throw Error('Invalid dry visual pose.');
  lid.rotation.x=DRY.openAngle*lidOpen;latch.rotation.x=DRY.latchAngle*latchOpen;
  if(originalWafer.parent===scene){originalWafer.position.fromArray(waferPosition);originalWafer.quaternion.identity();originalWafer.scale.set(1,1,1)}
  for(const [id,g]of keyGroups)g.position.z=8.2-(id===pressed?.8:0);scene.updateMatrixWorld(true);
 }
 scene.updateMatrixWorld(true);
 return {scene,owners,glazing,keyGroups,lid,latch,wafer:originalWafer,attachWafer,restoreWafer,apply,paint,original};
}
