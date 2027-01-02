import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-08/fluigent-flow-ez.glb',bytes:100016,sha:'1b79410f83956153900c9217e92426725dc30b977c51031464dff92a40821e4c'},history:{url:'/simulations/crystal-palace/working-models/06-08.glb.gz',bytes:37489,sha:'a6210bf61e3a2b81028f086c238d8d8737e409821cccca8f72d0393c64b1f09f',rawBytes:107988,rawSha:'7f894d88f2233ac535b6c04a2541014c8b214e2f1d43f3bcb699c237eb44447e'}});
export const DIMENSIONS=Object.freeze({width:.0718,depth:.0919,height:.131,capTravel:.00055,dialTravel:.0008,dialAngle:37*Math.PI/180});
export const CAP_TRAVEL=DIMENSIONS.capTravel,DIAL_TRAVEL=DIMENSIONS.dialTravel,DIAL_ANGLE=DIMENSIONS.dialAngle;
export const REST=Object.freeze({dial:0,press:0,left:0,right:0,upper:0}),ACTIONS=Object.freeze(['dial','press','left','right','upper']),DIRECT_CAMERA_OFFSET=Object.freeze([0,0,0]),HISTORY_CAMERA_OFFSET=Object.freeze([0,0,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[.36,.29,.50],target:[.045,.07,0],height:.44},front:{eye:[.045,.07,.55],target:[.045,.07,0],height:.42},side:{eye:[.53,.11,0],target:[.045,.07,0],height:.40},rear:{eye:[.30,.23,-.50],target:[.045,.07,0],height:.44},
 instrument:{eye:[.26,.20,.37],target:[0,.066,0],height:.185},controls:{eye:[0,.119,.30],target:[0,.091,.040],height:.11},dial:{eye:[.18,.07,.18],target:[0,.027,.047],height:.055},rightSide:{eye:[.29,.12,.073],target:[.025,.066,0],height:.145},leftSide:{eye:[-.29,.12,.073],target:[-.025,.066,0],height:.145},dock:{eye:[.23,.057,.045],target:[.029,.032,.013],height:.042},upperSide:{eye:[.24,.141,.028],target:[.034,.110,-.015],height:.050},top:{eye:[.06,.34,.055],target:[0,.126,0],height:.115},rearDetail:{eye:[.025,.097,-.30],target:[0,.069,-.04],height:.145}
});
export const PARTS=Object.freeze({shell:'Grounded, closed rounded blue casing with actual curved returns.',side:'Fixed rounded side cheek sheets with true passive exterior apertures.',top:'Fixed silver upper end sheet with source family apertures.',front:'Fixed slotted blue and brushed silver front fascia.',display:'Fixed recessed dark blank unpowered display.',caps:'Fixed actual captive guide and inert surface mounts.',left:'Same retained left dry cap, illustrative stroke only.',right:'Same retained right dry cap, illustrative stroke only.',upper:'Same retained upper dry square cap, illustrative stroke only.',dialMount:'Fixed guide bore and opaque blind inner dial support.',press:'Same captured dial assembly, illustrative axial travel only.',dial:'Same actual faceted knurled retained dial, illustrative bounded turn only.',interfaces:'Fixed passive blind side connector reliefs and mounting seats.',ends:'Fixed passive blind upper-end families.',plaque:'Authored documentary typography and passive physical marks.'});
const MM=x=>x*.001;
const M={ivory:[0xf0efe9,.44,.14],ivoryEdge:[0xc9d9de,.56,.11],blue:[0x206aa0,.46,.14],faceBlue:[0x267aae,.42,.12],mint:[0x87b5aa,.62,.06],silver:[0xc7cacb,.32,.63],steel:[0xb3bfc4,.35,.67],knurl:[0xc2c9ce,.29,.71],darkSteel:[0x61727e,.46,.48],graphite:[0x2c3438,.61,.14],black:[0x171e24,.62,.11],displayGlass:[0x22282d,.26,.11],rubber:[0x222729,.83,.02]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Fluigent Flow EZ dry documentary reconstruction';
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
 function label(name,lines,ink,bg,xyz,w,h,p=root,rot=null){const density=Math.max(16,128/w,64/h),width=Math.round(w*density),height=Math.round(h*density),spec={name,lines,ink,bg,w:MM(w),h:MM(h),width,height};const map=paint?paint(spec):null;const material=new T.MeshBasicMaterial({name:'Documentary printed identity '+name,color:map?0xffffff:ink,map,transparent:true,depthWrite:false});const obj=mesh(name,new T.PlaneGeometry(MM(w),MM(h)),material,xyz,'plaque',p,rot);obj.userData.label=spec;labels.push(obj);return obj}
 function roundedHole(s,w,h,r,x=0,y=0){const p=new T.Path(),a=w/2,b=h/2,k=r,P=(u,v)=>[MM(x+u),MM(y+v)];p.moveTo(...P(-a+k,-b));p.quadraticCurveTo(...P(-a,-b),...P(-a,-b+k));p.lineTo(...P(-a,b-k));p.quadraticCurveTo(...P(-a,b),...P(-a+k,b));p.lineTo(...P(a-k,b));p.quadraticCurveTo(...P(a,b),...P(a,b-k));p.lineTo(...P(a,-b+k));p.quadraticCurveTo(...P(a,-b),...P(a-k,-b));p.lineTo(...P(-a+k,-b));p.closePath();s.holes.push(p)}
 // The manufacturer specifies the overall hardware envelope, including
 // projections. The selected photographed casing's local dimensions are
 // geometric inferences, not OEM CAD; every external relief is physically seated.
 const shell=group('Grounded Flow EZ rounded blue module casing');parts.shell=shell;
 const H=126.1,Y0=2.5,D=40,R=6.4,S=1.5,C=(H+Y0)/2,XI=25.6,XO=29;
 const arc=(y,z,sy,sz,r=R)=>Array.from({length:13},(_,i)=>{const t=i*Math.PI/24;return [z+sz*r*Math.cos(t),y+sy*r*Math.sin(t)]});
 const corners=[arc(Y0+R,D-R,-1,1).reverse(),arc(H-R,D-R,1,1),arc(H-R,-D+R,1,-1).reverse(),arc(Y0+R,-D+R,-1,-1)];
 // Same sampled rounded contour in both actual cheek sheets and four
 // folded shell returns; contiguous plate-to-return butt joins.
 const sec=pts=>profile(pts.map(([z,y])=>[-z,y]));
 const side=group('Fixed blue right and left side cheek aperture sheets',shell);parts.side=side;
 const screwLoc=[[11,-27],[11,27],[115,-27]];
 for(const sign of [-1,1]){
  const a=sec(corners.flat());
  hole(a,15,110,5.8);roundedHole(a,8.4,16.4,1.8,-13,32);
  for(const [y,z]of screwLoc)hole(a,-z,y,2.8);
  extrude('Fixed rounded blue cheek actual interface and fastener apertures '+sign,'blue',a,3.4,[sign*27.3,0,0],'side',side,'x');
 }
 function wrap(name,sy,sz,mat){
  const y=sy===1?H-R:Y0+R,z=sz*(D-R),outer=arc(y,z,sy,sz),inner=arc(y,z,sy,sz,R-S).reverse();
  return extrude(name,mat,sec(outer.concat(inner)),2*XI,[0,0,0],'shell',shell,'x');
 }
 wrap('Fixed silver upper front curved casing return',1,1,'silver');
 wrap('Fixed silver upper rear curved casing return',1,-1,'silver');
 wrap('Fixed silver lower front curved casing return',-1,1,'silver');
 wrap('Fixed blue lower rear curved casing return',-1,-1,'blue');
 // Top/end actual two blind connection families and fixed unlock relief.
 const top=group('Fixed silver upper end passive connection seats',shell);parts.top=top;
 const ts=plane(2*XI,2*(D-R),0);roundedHole(ts,9.0,7.5,1.0,-12,-9);hole(ts,12,9,4.4);
 extrude('Fixed silver upper end skin actual two openings','silver',ts,S,[0,H-S/2,0],'top',top,'y');
 box('Fixed grounded lower flat casing skin','blue',[0,Y0+S/2,0],[2*XI,S,2*(D-R)],'shell',shell);
 for(const x of [-19,19])for(const z of [-25,25])rounded('Grounded seated rubber pad '+x+' '+z,'rubber',[x,Y0/2,z],[10,12,Y0],2,'shell',shell,'y');
 box('Fixed opaque blue rear skin','blue',[0,C,-D+S/2],[2*XI,H-Y0-2*R,S],'shell',shell);
 const front=group('Fixed source front fascia with actual apertures',shell);parts.front=front;
 const fy0=Y0+R,fy1=119.7,upperY=116.5,splitY=47,displayY=79.5,buttonY=54.8,upperButtonY=109.7,dialY=26.6;
 const lp=plane(2*XI,splitY-fy0,0);hole(lp,0,dialY-(splitY+fy0)/2,12.0);
 extrude('Fixed brushed silver lower plate true dial aperture','silver',lp,S,[0,(splitY+fy0)/2,D-S/2],'front',front);
 const bp=plane(2*XI,upperY-splitY,0),bc=(upperY+splitY)/2;
 roundedHole(bp,39,34,1.5,0,displayY-bc);for(const x of [-12,12])hole(bp,x,buttonY-bc,5.4);roundedHole(bp,12,11,1.2,15,upperButtonY-bc);
 extrude('Fixed deep blue fascia actual display and three cap openings','faceBlue',bp,S,[0,bc,D-S/2],'front',front);
 box('Fixed silver narrow upper front continuation','silver',[0,(fy1+upperY)/2,D-S/2],[2*XI,fy1-upperY,S],'front',front);
 // Concealed physical seam support across the true blue/silver butt.
 box('Fixed concealed upper fascia horizontal seam return','graphite',[0,upperY,D-S-.75],[2*XI,3,1.5],'front',front);
 // Brand stripe is a physically seated thin colored film, not copied logo art.
 box('Fixed pale mint source identity strip','mint',[0,100.2,D+.12],[48,7,.24],'front',front);
 label('Plain documentary Flow EZ family identity',['Flow EZ'],'#a8c9b4',null,[-9,112.2,D+.15],27,5.6,front);
 label('Plain documentary manufacturer identity',['FLUIGENT'],'#1b577a',null,[0,100.2,D+.40],39,4.8,front);
 // Recessed unpowered display retaining shoulder and actual dark blank insert.
 const display=group('Fixed dark unpowered display assembly',front,[0,displayY,D]);parts.display=display;
 const d0=plane(42,37,2);roundedHole(d0,39,34,1.5);
 extrude('Fixed display concealed retaining shoulder','graphite',d0,1.3,[0,0,-2.15],'display',display);
 const d1=plane(39,34,1.5);roundedHole(d1,35.8,30.8,.9);
 extrude('Fixed dark matte display frame true recessed aperture','black',d1,2,[0,0,-.7],'display',display);
 rounded('Fixed unpowered opaque dark display rear blank','graphite',[0,0,-1.15],[35.8,30.8,.9],.9,'display',display);
 rounded('Fixed dark smoked display insert face','displayGlass',[0,0,-.20],[35.8,30.8,1],.9,'display',display);
 const caps=group('Fixed three dry front cap guide assemblies',front);parts.caps=caps;
 const moving={};
 for(const [k,x]of [['left',-12],['right',12]]){
  const g=group('Fixed source circular guide mount '+k,caps,[x,buttonY,D]);
  annulus('Fixed inner dry circular guide true bore '+k,'darkSteel',[0,0,-2.35],5.4,3.1,3.7,'caps',g,'z');
  annulus('Fixed pale fine circular aperture ring '+k,'ivoryEdge',[0,0,.30],6,5.2,.6,'caps',g,'z');
  const c=group('Same retained dry circular physical cap '+k,g);parts[k]=c;moving[k]=c;
  cyl('Same retained dry captured shaft '+k,'steel',[0,0,-1.1],2.7,4.4,'caps',c,'z',k);
  cyl('Same retained dry blue cap '+k,'faceBlue',[0,0,.75],4.8,1.1,'caps',c,'z',k);
  box('Same dry cap observed fine pale tick '+k,'ivory',[0,3.5,1.36],[.34,2.0,.12],'caps',c,k);
  cyl('Fixed opaque guide blind rear seat '+k,'graphite',[0,0,-4.45],5.4,.5,'caps',g,'z');
 }
 const ug=group('Fixed source upper square guide mount',caps,[15,upperButtonY,D]);
 const ur=plane(13.2,12.2,1.4);roundedHole(ur,11.6,10.6,1.0);
 extrude('Fixed pale upper cap edge surround true aperture','ivoryEdge',ur,.6,[0,0,.30],'caps',ug);
 const ub=plane(12,11,1.2);hole(ub,0,0,3.0);
 extrude('Fixed upper square concealed guide plate true bore','darkSteel',ub,3.7,[0,0,-2.35],'caps',ug);
 const upper=group('Same retained dry upper square cap',ug);parts.upper=upper;moving.upper=upper;
 cyl('Same retained dry upper cap shaft','steel',[0,0,-1.1],2.65,4.4,'caps',upper,'z','upper');
 rounded('Same retained dry upper square cap face','faceBlue',[0,0,.75],[10.8,9.8,1.1],1.0,'caps',upper,'z','upper');
 label('Upper physical source marking P=0, inactive',['P=0'],'#d5dedb',null,[0,0,1.43],7.6,3.4,upper);
 rounded('Fixed upper square opaque blind guide rear plate','graphite',[0,0,-4.45],[12,11,.5],1.2,'caps',ug);
 // The same true mechanical shaft and dial crown rotate or translate dry.
 const dialMount=group('Fixed large dial support collar and guide',front,[0,dialY,D]);parts.dialMount=dialMount;
 annulus('Fixed dial rear retained true guide bore','darkSteel',[0,0,-2.45],12,10.7,4.9,'dialMount',dialMount,'z');
 annulus('Fixed brushed dial mounting washer true bore','silver',[0,0,1.1],16.5,10.7,2.2,'dialMount',dialMount,'z');
 cyl('Fixed opaque dial guide blind rear seat','graphite',[0,0,-5.2],12,.6,'dialMount',dialMount,'z');
 const push=group('Same captured dry dial axial stroke assembly',dialMount);parts.press=push;moving.press=push;
 const dial=group('Same retained rotating source dial crown',push);parts.dial=dial;moving.dial=dial;
 cyl('Same captured dry dial shaft','steel',[0,0,.6],10.0,8.4,'dial',dial,'z','dial',64);
 // Closed actual indexed knurl: alternating radial facets, not a texture.
 function knurledCrown(){
  const N=96,K=6,pts=[],ix=[],rings=[3.20,4.0,5.35,6.7,8.05,9.4,10.7],r0=18.75,r1=19.35;
  for(let j=0;j<rings.length;j++)for(let i=0;i<N;i++){const a=2*Math.PI*i/N,r=j===0||j===K?r0:((i+j)%2?r1:r0);pts.push(MM(r*Math.cos(a)),MM(r*Math.sin(a)),MM(rings[j]))}
  for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=j*N+i,b=j*N+(i+1)%N,c=(j+1)*N+(i+1)%N,d=(j+1)*N+i;ix.push(a,b,c,a,c,d)}
  for(const end of [0,K]){const c=pts.length/3;pts.push(0,0,MM(rings[end]));const k=pts.length/3;for(let i=0;i<N;i++){const a=2*Math.PI*i/N;pts.push(MM(r0*Math.cos(a)),MM(r0*Math.sin(a)),MM(rings[end]))}for(let i=0;i<N;i++){const a=k+i,b=k+(i+1)%N;if(end)ix.push(c,a,b);else ix.push(c,b,a)}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setIndex(ix);g.computeVertexNormals();return g;
 }
 mesh('Same retained silver physically faceted knurled crown',knurledCrown(),'knurl',null,'dial',dial,null,'dial');
 cyl('Same retained blank pale circular dial face','ivory',[0,0,11.3],18.75,1.2,'dial',dial,'z','dial',96);
 // Side modular connector reliefs, fixed and genuinely blind.
 const sides=group('Fixed left and right passive modular interface families',shell);parts.interfaces=sides;
 for(const sign of [-1,1]){
  const h=group('Fixed upper blind circular side interface '+sign,sides,[sign*XO,110,-15]);h.rotation.y=sign*Math.PI/2;
  const out=sign===1?10:3.8,body=sign===1?5:1.8;
  cyl('Fixed circular side opaque blind backing '+sign,'graphite',[0,0,-3.1],5.8,.6,'interfaces',h,'z');
  annulus('Fixed molded blue circular side boss true bore '+sign,'blue',[0,0,body/2],sign===1?8.4:6.7,5.8,body,'interfaces',h,'z');
  annulus('Fixed seated metallic circular side relief shoulder '+sign,'steel',[0,0,body+(out-body)/3],6.3,3.4,(out-body)*2/3,'interfaces',h,'z');
  annulus('Fixed circular side outer dark fine ring '+sign,'black',[0,0,out-(out-body)/6],5.9,3.4,(out-body)/3,'interfaces',h,'z');
  if(sign===1)rounded('Fixed photographed passive molded latch relief','blue',[-9.1,0,2.5],[6.4,5.2,4.0],1.1,'interfaces',h);
  const j=group('Fixed lower modular multi-hole dock '+sign,sides,[sign*XO,32,13]);j.rotation.y=sign*Math.PI/2;
  const j0=plane(10.6,19.2,2.0);roundedHole(j0,8.4,16.4,1.8);
  extrude('Fixed lower metal dock outer seated flange '+sign,'steel',j0,1.2,[0,0,.6],'interfaces',j);
  const j1=plane(8.4,16.4,1.8);roundedHole(j1,6.4,14.4,1.0);
  extrude('Fixed lower dock metallic aperture sleeve '+sign,'silver',j1,3.2,[0,0,-.4],'interfaces',j);
  const ji=plane(6.4,14.4,1.0);for(const [x,ys]of [[-1.45,[-5.6,-2.8,0,2.8,5.6]],[1.45,[-4.2,-1.4,1.4,4.2]]])for(const y of ys)hole(ji,x,y,.65);
  extrude('Fixed lower dark documentary nine blind recess insert '+sign,'graphite',ji,1.2,[0,0,.1],'interfaces',j);
  rounded('Fixed lower modular dock opaque backing '+sign,'black',[0,0,-.9],[6.4,14.4,.8],1.0,'interfaces',j);
  const sideFace=group('Fixed side documentary surface '+sign,sides,[sign*XO,0,0]);sideFace.rotation.y=sign*Math.PI/2;
  for(const [y,z]of screwLoc){
   const x=-sign*z;
   annulus('Fixed recessed dark side fastener seat '+sign+' '+y+' '+z,'darkSteel',[x,y,-1.1],2.8,1.9,2.2,'interfaces',sideFace,'z');
   cyl('Fixed recessed opaque screw head '+sign+' '+y+' '+z,'steel',[x,y,-1.4],1.9,1.6,'interfaces',sideFace,'z');
   // Concealed coaxial seat, actually meets both head rear and body back.
   cyl('Fixed concealed seated fastener shank '+sign+' '+y+' '+z,'steel',[x,y,-2.8],1.2,1.2,'interfaces',sideFace,'z',null,32);
   box('Fixed concealed opaque fastener back plate '+sign+' '+y+' '+z,'graphite',[x,y,-3.7],[6,6,.6],'interfaces',sideFace);
  }
  if(sign===1){
   cyl('Fixed pale source upper circular relief, no copied logo','ivory',[ -25,119,.28],5.3,.56,'interfaces',sideFace,'z');
   label('Plain documentary side LineUp family mark',['LINEUP'],'#2b6589',null,[-3,73,.15],52,7.6,sideFace,[0,0,Math.PI/2]);
  }
 }
 // Two top-end source family apertures remain entirely dry/opaque blind.
 const ends=group('Fixed upper end passive connector silhouettes',top);parts.ends=ends;
 const end=(name,x,z)=>{const g=group(name,ends,[x,H,z]);g.rotation.x=-Math.PI/2;return g};
 const e0=end('Fixed upper end blind rectangular family',-12,9);
 const es=plane(11,9.5,1.2);roundedHole(es,9,7.5,1);
 extrude('Fixed upper end rectangular retaining lip','steel',es,1.2,[0,0,.6],'ends',e0);
 const ei=plane(9,7.5,1);roundedHole(ei,6.5,5.0,.7);
 extrude('Fixed upper end blind rectangular dark liner','black',ei,2.8,[0,0,-.2],'ends',e0);
 rounded('Fixed upper end rectangular opaque blind back','graphite',[0,0,-1.3],[6.5,5,.6],.7,'ends',e0);
 const e1=end('Fixed upper end blind circular family',12,-9);
 cyl('Fixed upper circular opaque blind rear','graphite',[0,0,-1.2],4.4,.6,'ends',e1,'z');
 annulus('Fixed upper circular source metal mounting ring','silver',[0,0,1.1],6.2,4.4,2.2,'ends',e1,'z');
 annulus('Fixed upper circular blind metallic sleeve','steel',[0,0,3.55],4.9,2.7,2.7,'ends',e1,'z');
 rounded('Fixed upper end passive unlatching relief only','blue',[-22,H+.55,22],[6,4,1.1],1.0,'ends',ends,'y');
 label('Rear documentary scope nameplate',['FLOW EZ','DOCUMENTARY ONLY'],'#d9e1df',null,[0,69,-D-.15],38,15,shell,[0,Math.PI,0]);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};for(const k of ['left','right','upper'])moving[k].position.z=-CAP_TRAVEL*p[k];push.position.z=-DIAL_TRAVEL*p.press;dial.rotation.z=-DIAL_ANGLE*p.dial;root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}

export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===ACTIONS.length&&ACTIONS.every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');return ACTIONS.includes(a)?{...p,[a]:1-p[a]}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=v.height*Math.max(1,1/aspect);return {eye:v.eye,target:v.target,left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','flowez-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','flowez-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','flowez-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','flowez-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','flowez-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',dial:'BUTTON',press:'BUTTON',left:'BUTTON',right:'BUTTON',upper:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='flowez-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='flowez-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
