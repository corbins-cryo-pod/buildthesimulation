// Documentary enhancement of the exact source Summit 11000B-AP mesh.
// No real hardware control, internal measurements, or serial-specific claims.
// OEM family architecture: manual 200 mm chuck, roll-out, steel platen/ring,
// optics bridge, manual X/Y/theta and configurable positioners.
// Source-derived meters; underside recess/rail/link profiles are explicitly inferred.
import * as T from "../../../vendor/three/three.module.js";
export const MODEL=Object.freeze({datum:[.054,.3054,.0215],chuckR:.1,stageLimit:.1015,platenOuterR:.248,platenInnerR:.126,platenLow:.300,insertLow:.309,platenTop:.320,drawerDrop:.018,drawerTravel:.235,baseTop:.030,bayHalfWidth:.300,drawerHalfWidth:.281,guideInner:.283,doorZ:.322,drawerMinY:.0535,drawerTop:.1605,chuckTop:.3048,couponTop:.3054});
export const DETAIL_ACTIONS=Object.freeze({
 "Physical_stage_x_drive":"stage-x","Physical_stage_y_drive":"stage-y","Physical_stage_theta_drive":"stage-theta",
 "Physical_HI_x_drive":"hi-x","Physical_HI_y_drive":"hi-y","Physical_HI_z_drive":"hi-z",
 "Physical_LO_x_drive":"lo-x","Physical_LO_y_drive":"lo-y","Physical_LO_z_drive":"lo-z"
});
export const materialNames=Object.freeze(["enamel","black","graphite","steel","bright","brass","gold","rubber","glass","blue","red","ivory"]);
const palette={
 enamel:[0x202d40,.32,.36],black:[0x15191e,.66,.08],graphite:[0x323941,.52,.36],steel:[0x889398,.27,.80],bright:[0xc3c8c5,.22,.86],
 brass:[0xb18a50,.32,.73],gold:[0xc69b4c,.25,.77],rubber:[0x17191a,.9,.02],glass:[0x234f62,.18,.30],blue:[0x345e70,.29,.46],
 red:[0xa93b2d,.42,.18],ivory:[0xc7bd9f,.54,.12]
};
const vec=a=>new T.Vector3(...a);
const finite=v=>typeof v==="number"&&Number.isFinite(v);

// Virtual screen/model jogs, not instrument settings or metrology.
// Direction derives only from current trusted click (Shift reverses).
export function driveCommand(state,action,direction){
 if(!state||![1,-1].includes(direction)||!Object.values(DETAIL_ACTIONS).includes(action))throw Error("Invalid dry source drive");
 const q=state.mechanical,[owner,axis]=action.split("-"),n=direction;
 if(owner==="stage"){
  const p={...q.stage};const k={x:"xM",y:"yM",theta:"thetaRad"}[axis];
  p[k]+=n*(axis==="theta"?Math.PI/360:.001);return {type:"stage",payload:p}
 }
 const index=owner==="hi"?0:1,t=q.tips[index],p={index,xM:t.xM,yM:t.yM,gapM:t.gapM};
 if(axis==="z")p.gapM=Math.max(0,Math.min(.005,p.gapM+n*.00005));else p[axis+"M"]+=n*.00005;
 if(p.xM===t.xM&&p.yM===t.yM&&p.gapM===t.gapM)return null;
 return {type:"tip",payload:p}
}
function validTips(tips){return Array.isArray(tips)&&tips.length===2&&tips.every(t=>[t.xM,t.yM,t.gapM].every(finite))}
function pointSegment(p,a,b){const v=b.clone().sub(a),n=v.lengthSq();if(!n)return p.distanceTo(a);const t=Math.max(0,Math.min(1,p.clone().sub(a).dot(v)/n));return p.distanceTo(a.clone().addScaledVector(v,t))}
function segmentDistance(a,b,c,d){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),det=A*C-B*B;
 let best=Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));
 if(det>Number.EPSILON*A*C){const s=(B*E-C*D)/det,t=(A*E-B*D)/det;if(s>=0&&s<=1&&t>=0&&t<=1)best=Math.min(best,a.clone().addScaledVector(u,s).distanceTo(c.clone().addScaledVector(v,t)))}
 return best
}
// Every visible needle/shank/collet and telescoping arm lies inside these
// conservative capsules. Distances concern the authored model only.
// An X-axis ordering test alone would reject physically distinct Y/Z poses.
function tipCapsules(t,i){
 const s=i?1:-1,base=vec([MODEL.datum[0]+t.xM,MODEL.datum[1]+t.gapM,MODEL.datum[2]-t.yM]);
 const q=p=>base.clone().add(vec(p)),anchor=vec([MODEL.datum[0]+s*.117,.391,MODEL.datum[2]+.052]);
 const distal=q([s*.036,.033,.029]),join=distal.clone().lerp(anchor,.58);
 return [[q([0,0,0]),q([0,.0018,0]),.00013],[q([0,.0018,0]),q([s*.005,.010,.006]),.00035],
 [q([s*.005,.010,.006]),q([s*.024,.024,.022]),.00145],[q([s*.024,.024,.022]),distal,.003],
 [distal,anchor,.0038],[join,anchor,.0065]];
}
export function tipPairClearance(tips){
 if(!validTips(tips))return -Infinity;
 let gap=Infinity;for(const [a,b,r]of tipCapsules(tips[0],0))for(const [c,d,s]of tipCapsules(tips[1],1))gap=Math.min(gap,segmentDistance(a,b,c,d)-r-s);
 return gap
}
export function isolatedTipPair(tips){return tipPairClearance(tips)>1e-8}
export function tipMotionClear(before,after){
 if(!validTips(before)||!validTips(after)||!isolatedTipPair(before)||!isolatedTipPair(after))return false;
 const travel=before.reduce((s,p,i)=>s+Math.hypot(after[i].xM-p.xM,after[i].yM-p.yM,after[i].gapM-p.gapM),0);
 const at=t=>before.map((p,i)=>Object.fromEntries(["xM","yM","gapM"].map(k=>[k,p[k]+(after[i][k]-p[k])*t])));
 // Distances between capsules are Lipschitz by summed endpoint
 // motion. Certify each continuous interval or bisect it; uncertainty
 // is not accepted as clearance. Anchor endpoints are static.
 function prove(a,b,depth){const m=(a+b)/2,g=tipPairClearance(at(m));if(g<=1e-8)return false;if(g-travel*(b-a)/2>1e-8)return true;return depth<24&&prove(a,m,depth+1)&&prove(m,b,depth+1)}
 return prove(0,1,0)
}

export function drawerPath(a,b){
 if(!a||!b||![a.drawerY,a.drawerZ,b.drawerY,b.drawerZ].every(finite))throw Error("Invalid dry rollout source pose");
 const changed=a.drawerY!==b.drawerY||a.drawerZ!==b.drawerZ;
 if(!changed)return [a,b];
 // A deliberate discrete travel witness: descend before forward movement;
 // return fully inward while low before lifting to the datum.
 if(b.drawerZ>a.drawerZ)return [a,{...a,drawerY:b.drawerY},b];
 if(b.drawerZ<a.drawerZ)return [a,{...a,drawerZ:b.drawerZ},b];
 throw Error("Unexpected rollout source movement");
}
export function cableMotionBounds(){
 // Conservative affine bound on the moving strain relief: 82% fixed
 // positioner anchor, 18% moving tip, with radial displacement ≤14.5mm.
 const sideX=.82*.117+.18*.036,drift=.18*.005,radial=.0145,tube=.0035;
 const rootY=.82*.391+.18*(MODEL.datum[1]+.033);
 const minX=sideX-drift-radial,maxX=sideX+drift+radial;
 const minY=rootY, maxY=rootY+.18*.005+radial;
 return Object.freeze({
  movingStartSideM:[minX,maxX],movingStartY:[minY,maxY],
  verticalLiftCarriageMargin:.1325-maxX-tube,
  verticalLiftOpticsMargin:minX-.041-tube,
  topKnobClearance:minY+.068-.44273-tube,
  platenClearance:minY-MODEL.platenTop-tube,
  rearBeamUndersideClearance:.474-.462-tube,
  measured:false
 })
}
export function clearanceLedger(){
 const m=MODEL,outer=m.platenOuterR-m.chuckR-Math.SQRT2*m.stageLimit;
 return Object.freeze({
 stageRadialMargin:outer,stageInsertVerticalMargin:m.insertLow-m.couponTop,
 drawerLoweredPlatenMargin:m.platenLow-(m.couponTop-m.drawerDrop),
 drawerBaseMargin:m.drawerMinY-m.drawerDrop-m.baseTop,
 drawerSideMargin:m.guideInner-m.drawerHalfWidth,stageDoorMargin:m.doorZ-.007-(m.datum[2]+m.stageLimit+.1335),
 // Exact contact is a mathematical apex and pad surface, not a measured tip.
 nominalPadDatum:m.couponTop
 });
}
// Exact source geometry admission is the caller's responsibility. These
// children use existing source-owned stations, not a separate movable model.
export function addPhysicalDetail({root,get}){
 const colors=Object.fromEntries(materialNames.map(name=>{const [color,roughness,metalness]=palette[name];return [name,new T.MeshStandardMaterial({name:"Enhanced "+name,color,roughness,metalness})]}));
 const made=[],retired=[],drives={},links=[];
 const parents={};
 function retire(name,keep=()=>false){
  const owner=get(name),scratch=[];
  owner.traverse(o=>{if(o.isMesh&&o!==owner&&!o.userData.enhanced&&o.userData.sourceNode===name&&!keep(o))scratch.push(o)});
  if(owner.isMesh&&!keep(owner))throw Error("Expected source Group owner for "+name);
  for(const m of scratch){m.visible=false;m.userData.enhancedRetired=true;retired.push(m)}
  const q=new T.Group();q.name="Physical_"+name+"_assembly";q.userData.enhanced=true;owner.add(q);parents[name]=q;return q;
 }
 function mesh(owner,name,g,mat,pos=[0,0,0],rotation=null){
  if(!owner||!colors[mat])throw Error("Physical owner/material "+name);
  const o=new T.Mesh(g,colors[mat]);o.name=name;o.position.fromArray(pos);if(rotation)o.rotation.set(...rotation);o.userData.enhanced=true;o.userData.physicalOwner=owner.name;owner.add(o);made.push(o);return o;
 }
 function block(o,name,size,p,mat,round=0){
  let g;if(round>0){
   const [w,h,d]=size,k=Math.min(round,w*.19,h*.19,d*.22),s=new T.Shape(),x=w/2-k,y=h/2-k,r=k*.60;
   s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
   g=new T.ExtrudeGeometry(s,{depth:d-2*k,bevelEnabled:true,bevelSegments:2,bevelSize:k,bevelThickness:k,curveSegments:3});g.translate(0,0,-(d-2*k)/2);
  }else g=new T.BoxGeometry(...size);
  return mesh(o,name,g,mat,p);
 }
 function rod(o,name,a,b,r,mat,rt=r,n=32,open=false){
  const A=vec(a),B=vec(b),L=A.distanceTo(B);if(!(L>0))throw Error("Zero source rod "+name);
  const m=mesh(o,name,new T.CylinderGeometry(rt,r,L,n,1,open),mat,A.clone().lerp(B,.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize());return m;
 }
 function disk(o,name,p,r,h,mat,n=64){return rod(o,name,[p[0],p[1]-h/2,p[2]],[p[0],p[1]+h/2,p[2]],r,mat,r,n)}
 function ring(o,name,p,r,w,mat,n=80){return mesh(o,name,new T.TorusGeometry(r,w,8,n),mat,p,[Math.PI/2,0,0])}
 function plate(owner,name,w,d,bottom,top,holes,mat){
  const s=new T.Shape();s.moveTo(-w/2,-d/2);s.lineTo(w/2,-d/2);s.lineTo(w/2,d/2);s.lineTo(-w/2,d/2);s.closePath();
  for(const h of holes){const path=new T.Path();path.absarc(h[0],-h[1],h[2],0,Math.PI*2,true);s.holes.push(path)}
  const g=new T.ExtrudeGeometry(s,{depth:top-bottom,bevelEnabled:false,curveSegments:48});g.rotateX(-Math.PI/2);g.translate(0,bottom,0);return mesh(owner,name,g,mat);
 }
 function annulus(owner,name,r,inner,bottom,top,mat,perforations=[]){
  const s=new T.Shape();s.absarc(0,0,r,0,Math.PI*2,false);
  if(inner>0){const h=new T.Path();h.absarc(0,0,inner,0,Math.PI*2,true);s.holes.push(h)}
  for(const h of perforations){const p=new T.Path();p.absarc(h[0],-h[1],h[2],0,Math.PI*2,true);s.holes.push(p)}
  const g=new T.ExtrudeGeometry(s,{depth:top-bottom,bevelEnabled:false,curveSegments:perforations.length?36:64});g.rotateX(-Math.PI/2);g.translate(0,bottom,0);return mesh(owner,name,g,mat)
 }
 function screw(o,name,x,y,z,r=.003,axis="y"){
  const a=[x,y,z],b=[x,y,z];b[{x:0,y:1,z:2}[axis]]+=r*.6;
  rod(o,name+" head",a,b,r,"bright",r,16);
  const p=vec(b);if(axis==="y"){const slot=block(o,name+" slot",[r*1.42,r*.14,r*.30],[p.x,p.y+r*.04,p.z],"black");slot.rotation.y=.48}
  else if(axis==="z"){const slot=block(o,name+" slot",[r*1.42,r*.30,r*.14],[p.x,p.y,p.z+r*.04],"black");slot.rotation.z=.48}
 }
 function knob(o,name,center,axis,r,length,tag=null){
  const g=new T.Group();g.name=name;g.userData.enhanced=true;g.position.fromArray(center);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vec(axis).normalize());o.add(g);
  const shaft=rod(g,name+" shaft",[0,-length*.85,0],[0,-length/2,0],r*.42,"bright");
  rod(g,name+" collar",[0,-length*.58,0],[0,-length*.36,0],r*.83,"steel");
  const grip=new T.Group();grip.name=name+" rotating grip";grip.userData.enhanced=true;g.add(grip);
  rod(grip,name+" drum",[0,-length*.37,0],[0,length*.45,0],r,"black",r,48);
  rod(grip,name+" face",[0,length*.45,0],[0,length*.51,0],r*.96,"graphite",r*.96,48);
  for(let i=0;i<28;i++){const t=i*Math.PI*2/28,x=Math.cos(t)*r,z=Math.sin(t)*r;
   const k=block(grip,name+" rib "+i,[r*.19,length*.70,r*.105],[x,0,z],"rubber",0);k.rotation.y=-t}
  for(let i=0;i<12;i++){const t=i*Math.PI/6,x=Math.cos(t)*r*.78,z=Math.sin(t)*r*.78;
   const k=block(grip,name+" index "+i,[r*.075,length*.018,r*.16],[x,length*.525,z],"ivory");k.rotation.y=-t+Math.PI/2;}
  block(grip,name+" reference",[r*.12,length*.025,r*.24],[0,length*.53,r*.48],"ivory");
  if(tag)drives[tag]=grip;
  return g;
 }
 const shell=retire("platform");
 // Open front structural bay: retain source nominal footprint, not donor's
 // solid overlapping center block. Side towers and rear base are visible.
 block(shell,"Physical base lower slab",[.754,.018,.795],[.054,.021,.014],"enamel",.004);
 for(const side of [-1,1]){
  const x=.054+side*.337;
  block(shell,"Physical side tower "+side,[.064,.260,.642],[x,.160,-.030],"enamel",.008);
  block(shell,"Physical side inset "+side,[.005,.199,.553],[x+side*.034,.166,-.025],"graphite",.002);
  for(let z of [-.268,.214]){rod(shell,"Physical visible platen column "+side+":"+z,[x,.043,z],[x,.296,z],.013,"bright");disk(shell,"Physical platen seat "+side+":"+z,[x,.297,z],.024,.006,"black");disk(shell,"Physical underside pedestal "+side+":"+z,[x,.041,z],.023,.012,"steel")}
  for(let z of [-.36,.365]){disk(shell,"Physical leveling foot "+side+":"+z,[x,.006,z],.025,.012,"rubber");disk(shell,"Physical foot collar "+side+":"+z,[x,.017,z],.019,.010,"steel")}
  for(let j=0;j<10;j++)block(shell,"Physical rear side relief "+side+":"+j,[.007,.006,.057],[x+side*.033,.074+j*.012,-.228],"black",.001);
  for(let z of [-.284,.245])for(let y of [.061,.257]){const k=rod(shell,"Physical side panel fastener "+side+":"+z+":"+y,[x+side*.036,y,z],[x+side*.040,y,z],.0036,"bright",.0036,18)}
 }
 block(shell,"Physical rear bulkhead",[.610,.244,.062],[.054,.152,-.357],"enamel",.006);
 block(shell,"Physical underside front sill",[.602,.026,.035],[.054,.017,.392],"black",.003);
 block(shell,"Physical left control bracket",[.124,.08,.107],[-.369,.057,.267],"enamel",.005);
 // Guide hardware stays below the moving plate; outer clear bay x ±.300.
 for(const side of [-1,1]){
  const x=.054+side*.291;
  block(shell,"Physical fixed rollout rail "+side,[.016,.029,.566],[x,.081,.025],"graphite",.002);
  block(shell,"Physical guide running edge "+side,[.006,.013,.537],[x,.098,.025],"bright",.001);
 }
 const platen=retire("platen"),holes=[[0,0,MODEL.platenOuterR]];
 for(const x of [-.342,-.31,-.273,.273,.31,.342])for(const z of [-.213,-.16,-.106,-.053,0,.053,.106,.16,.213])if(Math.hypot(x,z)>.26)holes.push([x,z,.0028]);
 const mainplate=plate(platen,"Physical steel platen nominal rectangle",.745,.595,.300,.320,holes,"steel");
 annulus(platen,"Physical stepped removable ring insert",.2477,.126,.309,.320,"bright");
 ring(platen,"Physical insert boundary hairline",[0,.3201,0],.2477,.0003,"graphite");
 for(let i=0;i<8;i++){const t=i*Math.PI/4;screw(platen,"Physical ring insert screw "+i,.235*Math.cos(t),.320,.235*Math.sin(t),.003)}
 // Keep the side of every inferred through-hole real (not black decals).
 for(let side of [-1,1])for(let z of [-.25,.25]){block(platen,"Physical kinematic platen shoulder "+side+":"+z,[.045,.009,.035],[side*.333,.2955,z],"graphite",.0015)}
 const bridge=retire("bridge");
 for(const side of [-1,1]){
  const x=.054+side*.320;
  block(bridge,"Physical optics bridge base "+side,[.082,.014,.075],[x,.327,-.191],"graphite",.003);
  block(bridge,"Physical optics bridge column "+side,[.044,.157,.056],[x,.4125,-.191],"enamel",.004);
  block(bridge,"Physical bridge upright trim "+side,[.007,.143,.047],[x+side*.022,.413,-.191],"steel",.002);
  for(const z of [-.215,-.168])screw(bridge,"Physical bridge seat screw "+side+":"+z,x,.335,z,.004);
 }
 block(bridge,"Physical transverse optics bridge",[.700,.054,.083],[.054,.501,-.191],"enamel",.006);
 block(bridge,"Physical bridge rail upper",[.672,.008,.065],[.054,.532,-.191],"bright",.002);
 block(bridge,"Physical bridge guide face",[.647,.013,.012],[.054,.502,-.145],"steel",.0015);
 for(let i=0;i<12;i++)screw(bridge,"Physical bridge rail screw "+i,-.235+i*.052,.536,-.185,.0026);
 // The original donor depicts two arched probe leads into the rear region.
 // Reconstruct only their passive outer jackets and visible seated brackets;
 // terminal/pin types and actual electrical routes remain unmodeled.
 const cableAnchors={};
 for(const side of [-1,1]){
  const k=side<0?"HI":"LO",x=.054+side*.197;
  block(bridge,"Physical "+k+" rear cable anchor plate",[.043,.115,.010],[x,.435,-.2375],"graphite",.002);
  cableAnchors[k]=rod(bridge,"Physical "+k+" rear passive strain relief",[x,.392,-.2425],[x,.392,-.2585],.006,"black",.005,32);
 }
 const optics=retire("optics");
 block(optics,"Physical microscope vertical carriage",[.093,.258,.140],[0,.593,-.105],"enamel",.012);
 block(optics,"Physical optical carriage back guide",[.070,.195,.017],[0,.581,-.179],"bright",.002);
 block(optics,"Physical optical slide front",[.074,.203,.061],[0,.608,-.026],"graphite",.005);
 block(optics,"Physical upper microscope housing",[.094,.118,.087],[0,.752,-.068],"enamel",.013);
 rod(optics,"Physical objective upper housing",[0,.434,0],[0,.566,0],.041,"black",.039,64);
 for(let i=0;i<6;i++)disk(optics,"Physical objective shoulder ring "+i,[0,.442+i*.015,0],.0415,.004,"graphite");
 rod(optics,"Physical objective lower polished barrel",[0,.382,0],[0,.453,0],.033,"steel",.037,64);
 for(let i=0;i<24;i++){const t=i*Math.PI/12;const q=block(optics,"Physical objective grip straight flute "+i,[.003,.034,.005],[.034*Math.cos(t),.398,.034*Math.sin(t)],"black",.0004);q.rotation.y=-t}
 rod(optics,"Physical objective dark retaining cone",[0,.370,0],[0,.389,0],.030,"black",.034,64);
 annulus(optics,"Physical optical glass retaining rim",.029,.025,.369,.371,"bright");
 disk(optics,"Physical visible objective lens",[0,.3701,0],.0248,.0012,"glass",64);
 for(const side of [-1,1])knob(optics,"Physical microscope focus wheel "+side,[side*.056,.616,-.036],[side,0,0],.026,.025);
 const drawer=retire("drawer");
 block(drawer,"Physical rollout deck",[.562,.018,.635],[0,.0625,.075],"graphite",.004);
 block(drawer,"Physical rollout steel tray face",[.536,.005,.609],[0,.074,.075],"steel",.0015);
 for(const side of [-1,1]){
  block(drawer,"Physical rollout carriage channel "+side,[.036,.027,.451],[side*.214,.094,.111],"enamel",.003);
  block(drawer,"Physical rollout metal runner "+side,[.016,.005,.442],[side*.214,.110,.111],"bright",.0008);
  for(let i=0;i<5;i++)screw(drawer,"Physical rollout rail screw "+side+":"+i,side*.214,.113,-.072+i*.09,.003);
 }
 block(drawer,"Physical rollout fascia",[.536,.046,.035],[0,.089,.357],"enamel",.005);
 for(let side of [-1,1])block(drawer,"Physical rollout handle end "+side,[.022,.022,.020],[side*.088,.112,.379],"steel",.004);
 rod(drawer,"Physical rollout handle polished core",[-.088,.112,.392],[.088,.112,.392],.010,"bright",.010,40);
 rod(drawer,"Physical rollout handle charcoal grip",[-.064,.112,.392],[.064,.112,.392],.011,"graphite",.011,40);
 // Source-model support under the full bounded XY carriage sweep.
 block(drawer,"Physical fixed drawer stage guide seat",[.522,.012,.502],[0,.151,0],"graphite",.003);
 for(const side of [-1,1]){block(drawer,"Physical transverse guide support "+side,[.025,.068,.482],[side*.220,.111,0],"enamel",.002);block(drawer,"Physical longitudinal guide rail "+side,[.020,.005,.474],[side*.220,.1545,0],"bright",.001)}
 const stage=retire("stage_xy");
 block(stage,"Physical lower moving stage carrier",[.238,.028,.267],[0,.171,0],"graphite",.003);
 block(stage,"Physical cross-slide deck",[.227,.040,.223],[0,.204,0],"steel",.0025);
 for(let side of [-1,1]){
  block(stage,"Physical cross-slide edge running rail "+side,[.017,.018,.183],[side*.105,.220,0],"bright",.0015);
  for(let z of [-.077,.077])screw(stage,"Physical stage fastener "+side+":"+z,side*.091,.225,z,.003);
 }
 rod(stage,"Physical chuck insulating pedestal",[0,.224,0],[0,.271,0],.074,"graphite",.074,64);
 const rotor=retire("rotor");
 rod(rotor,"Physical lower 200mm chuck body",[0,.271,0],[0,.2985,0],.100,"steel",.100,96);
 rod(rotor,"Physical chuck polished upper flange",[0,.2985,0],[0,.3042,0],.100,"brass",.0998,96);
 const perforations=[];for(const [rad,count] of [[.005,6],[.025,12],[.065,24],[.095,36]])for(let i=0;i<count;i++){const t=i*Math.PI*2/count;perforations.push([rad*Math.cos(t),rad*Math.sin(t),.00062])}
 annulus(rotor,"Physical 200mm chuck true perforated face",.1,0,.3042,.3048,"gold",perforations);
 ring(rotor,"Physical chuck perimeter polish",[0,.3044,0],.0991,.00038,"bright");
 // The inherited coupon pad datum is unchanged. No inferred physical
 // contact resistance, vacuum plumbing, or real electrode wiring.
 // Manual X/Y/rotation knobs on an inferred source front drive bank.
 block(shell,"Physical manual drive bank",[.164,.045,.055],[-.342,.065,.367],"graphite",.003);
 for(const [i,id]of ["x","y","theta"].entries())knob(shell,"Physical_stage_"+id+"_drive",[-.342+(i-1)*.050,.065,.402],[0,0,1],.018,.024,"stage-"+id);
 // Family front access plane is reconstructed ahead of the full stage
 // envelope. The historical donor hinge remains unchanged on old route.
 get("door_pivot").position.z=MODEL.doorZ;
 const door=retire("door",o=>o.material.name==="plaque");
 block(door,"Physical front MicroChamber shield panel",[.516,.148,.014],[.258,-.024,0],"enamel",.005);
 block(door,"Physical shield face inset",[.422,.099,.004],[.226,-.022,.008],"graphite",.002);
 block(door,"Physical shield hinge reinforcement",[.020,.127,.019],[.009,-.024,.004],"steel",.002);
 for(let i=0;i<3;i++){rod(door,"Physical shield hinge pin "+i,[.008,-.077+i*.047,.006],[.008,-.052+i*.047,.006],.006,"bright",.006,24)}
 for(let s of [-1,1])block(door,"Physical shield pull mount "+s,[.018,.016,.017],[.348+s*.05,.003,.016],"graphite",.002);
 rod(door,"Physical shield pull handle",[.298,.003,.028],[.398,.003,.028],.007,"black",.007,32);
 for(let x of [.027,.489])for(let y of [-.082,.025])screw(door,"Physical shield panel fastener "+x+":"+y,x,y,.008,.003,"z");
 // Two installed-positioner depictions; serial maker/model not asserted.
 for(const [i,k]of ["HI","LO"].entries()){
  const side=i?1:-1,owner=retire("positioner_"+k);
  block(owner,"Physical "+k+" magnetic positioner base",[.103,.010,.114],[0,.325,0],"steel",.002);
  block(owner,"Physical "+k+" positioner lower carriage",[.083,.034,.090],[0,.347,.006],"graphite",.003);
  block(owner,"Physical "+k+" cross slide",[.065,.013,.070],[0,.3705,0],"steel",.0018);
  for(let s of [-1,1])block(owner,"Physical "+k+" guide rib "+s,[.007,.011,.071],[s*.029,.376,0],"bright",.001);
  block(owner,"Physical "+k+" upper vertical carriage",[.055,.032,.052],[side*-.012,.393,0],"graphite",.003);
  rod(owner,"Physical "+k+" arm mounting chuck",[side*-.023,.391,0],[side*-.055,.391,0],.012,"brass",.010,32);
  for(let x of [-.039,.039])for(let z of [-.044,.044])screw(owner,"Physical "+k+" mounting screw "+x+":"+z,x,.330,z,.003);
  for(const [axis,pos,dir] of [["x",[side*.057,.350,.005],[side,0,0]],["y",[0,.352,.073],[0,0,1]],["z",[0,.431,-.001],[0,1,0]]])knob(owner,"Physical_"+k+"_"+axis+"_drive",pos,dir,.013,.023,k.toLowerCase()+"-"+axis);
  const tip=retire("tip_"+k);
  // True modeled apex at exactly the solver point, no mesh below this
  // plane. Visible magnification is documentary, not a real tip profile.
  rod(tip,"Physical "+k+" pointed contact apex",[0,0,0],[0,.0018,0],0,i?"blue":"gold",.00013,24);
  rod(tip,"Physical "+k+" needle shank",[0,.0018,0],[side*.005,.010,.006],.00013,"bright",.00035,24);
  rod(tip,"Physical "+k+" bent probe shaft",[side*.005,.010,.006],[side*.024,.024,.022],.00035,"steel",.00145,24);
  rod(tip,"Physical "+k+" probe collet",[side*.024,.024,.022],[side*.036,.033,.029],.0018,"brass",.003,32);
  const moving=mesh(tip,"Physical "+k+" telescoping arm",new T.CylinderGeometry(.0038,.0038,1,32),"steel");
  const sleeve=mesh(tip,"Physical "+k+" arm sleeve",new T.CylinderGeometry(.0065,.0065,1,32),"brass");
  const jacket=mesh(tip,"Physical "+k+" passive arched cable jacket",new T.TubeGeometry(new T.LineCurve3(vec([0,0,0]),vec([0,.01,0])),1,.0035,10,false),"rubber");
  jacket.userData.passive=true;
  const strain=mesh(tip,"Physical "+k+" passive moving strain relief",new T.CylinderGeometry(.0036,.0042,1,24),"black");strain.userData.passive=true;
  links.push({key:k,tip,owner,side,moving,sleeve,jacket,strain,cableAnchor:cableAnchors[k],distal:vec([side*.036,.033,.029]),anchor:vec([side*-.055,.391,0])});
 }
 const rear=retire("rear");
 block(rear,"Physical rear faceplate",[.284,.107,.012],[.206,.189,-.406],"graphite",.002);
 for(let j=0;j<9;j++){
  const x=.090+j*.029;
  rod(rear,"Physical passive rear connector rim "+j,[x,.198,-.416],[x,.198,-.407],.006,"bright",.006,24);
  rod(rear,"Physical passive rear connector blank "+j,[x,.198,-.417],[x,.198,-.416],.003,"black",.003,24);
 }
 for(let i=0;i<8;i++)block(rear,"Physical rear ventilation recess "+i,[.185,.003,.002],[.274,.144+i*.009,-.413],"black");
 const console=retire("console");
 block(console,"Physical operator box",[.129,.051,.191],[0,0,0],"graphite",.007);
 block(console,"Physical control legend surface",[.119,.003,.180],[0,.027,0],"ivory",.001);
 for(const [i,[x,z]]of [[-.025,.042],[.022,.043],[-.024,0],[.022,0],[-.024,-.042],[.022,-.042]].entries()){
  disk(console,"Physical passive console button ring "+i,[x,.030,z],.014,.006,"bright");
  disk(console,"Physical passive console button "+i,[x,.040,z],.011,.017,i===0?"red":i===1?"brass":"black")
 }
 const smu=retire("smu",o=>o.material.name==="side");
 block(smu,"Physical detached ideal source exterior envelope",[.238,.128,.293],[0,.114,0],"graphite",.008);
 block(smu,"Physical detached source front inset",[.229,.116,.010],[0,.112,.145],"steel",.002);
 for(let s of [-1,1]){block(smu,"Physical detached display border H"+s,[.133,.005,.004],[-.038,.113+s*.0405,.151],"black",.0008);block(smu,"Physical detached display border V"+s,[.004,.077,.004],[-.038+s*.0645,.113,.151],"black",.0006)}
 for(let x of [.062,.094])rod(smu,"Physical passive detached terminal "+x,[x,.133,.150],[x,.133,.155],.008,x<.08?"red":"black",.008,24);
 for(let i=0;i<5;i++)block(smu,"Physical detached inert front key "+i,[.016,.013,.003],[.050+(i%3)*.025,.088-Math.floor(i/3)*.021,.152],"black",.001);
 for(let s of [-1,1])for(let i=0;i<9;i++)block(smu,"Physical detached side vent "+s+":"+i,[.004,.005,.077],[s*.12,.068+i*.010,-.036],"black",.0005);
 function linkBetween(o,a,b,f1=0,f2=1){const A=a.clone().lerp(b,f1),B=a.clone().lerp(b,f2),v=B.clone().sub(A),l=v.length();if(!(l>0))throw Error("Invalid telescoping link");o.position.copy(A.add(B).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());o.scale.set(1,l,1)}
 function update(p){
  root.updateMatrixWorld(true);
  for(const l of links){
   const b=l.tip.worldToLocal(l.owner.localToWorld(l.anchor.clone()));linkBetween(l.moving,l.distal,b);linkBetween(l.sleeve,l.distal,b,.58,1);
   // Tie the cable jacket to a point on the actual moving sleeve, not a
   // stationary guessed world coordinate. Radial strain relief begins on
   // the sleeve wall; opposite jacket end seats at its visible rear mount.
   const axis=b.clone().sub(l.distal).normalize(),up=new T.Vector3(0,1,0).addScaledVector(axis,-axis.y).normalize();
   const seat=l.distal.clone().lerp(b,.82).addScaledVector(up,.0065);
   const start=seat.clone().addScaledVector(up,.008);linkBetween(l.strain,seat.clone().addScaledVector(up,-.0005),start);
   const s=l.side;l.strain.updateWorldMatrix(true,false);
   const worldStart=l.strain.localToWorld(new T.Vector3(0,.5,0)),rootStart=root.worldToLocal(worldStart.clone()),lift=rootStart.clone().add(new T.Vector3(0,.068,0));
   const rearEnd=root.worldToLocal(l.cableAnchor.localToWorld(new T.Vector3(0,l.cableAnchor.geometry.parameters.height/2,0)));
   const bend1=vec([.054+s*.155,.467,.035]),bend2=vec([.054+s*.200,.462,.015]),bend3=vec([.054+s*.234,.450,-.152]),bend4=vec([.054+s*.197,.420,-.290]);
   // Explicit convex-hull bounded curves: first lift clear of the moving
   // carriage and then over the controls, before routing behind the bridge.
   const sourceControls=[
    [rootStart,rootStart.clone().add(new T.Vector3(0,.022,0)),lift.clone().add(new T.Vector3(0,-.022,0)),lift],
    [lift,lift.clone().add(new T.Vector3(0,.005,0)),vec([.054+s*.140,.467,.035]),bend1],
    [bend1,vec([.054+s*.171,.467,.035]),vec([.054+s*.183,.465,.026]),bend2],
    [bend2,vec([.054+s*.220,.458,0]),vec([.054+s*.243,.451,-.109]),bend3],
    [bend3,vec([.054+s*.240,.449,-.190]),vec([.054+s*.242,.425,-.275]),bend4],
    [bend4,vec([.054+s*.197,.408,-.294]),vec([.054+s*.197,.392,-.274]),rearEnd]
   ];
   const controls=sourceControls.map(row=>row.map(p=>l.tip.worldToLocal(root.localToWorld(p.clone())))),curve=new T.CurvePath();
   for(const row of controls)curve.add(new T.CubicBezierCurve3(...row));
   const old=l.jacket.geometry;l.jacket.geometry=new T.TubeGeometry(curve,80,.0035,10,false);old.dispose();
   l.currentCable={seat:seat.clone(),start:start.clone(),controls:controls.map(row=>row.map(p=>p.clone()))}
  }
  if(p){for(const [k,v]of Object.entries({"stage-x":p.stageX/.005,"stage-y":-p.stageZ/.005,"stage-theta":p.theta/(Math.PI/180),"hi-x":(p.hiX-(MODEL.datum[0]-.0005))/.0005,"hi-y":(p.hiZ-MODEL.datum[2])/.0005,"hi-z":(p.hiY-(MODEL.datum[1]+.0003))/.0005,"lo-x":(p.loX-(MODEL.datum[0]+.0005))/.0005,"lo-y":(p.loZ-MODEL.datum[2])/.0005,"lo-z":(p.loY-(MODEL.datum[1]+.0003))/.0005}))if(drives[k]&&finite(v))drives[k].rotation.y=v*Math.PI*.25}
  root.updateMatrixWorld(true)
 }
 function metrics(){
  const t=made.reduce((s,m)=>s+(m.geometry.index?m.geometry.index.count:m.geometry.attributes.position.count)/3,0);
  return {meshes:made.length,triangles:t,retired:retired.length,clearance:clearanceLedger(),cables:cableMotionBounds(),physicalValidation:false}
 }
 update(null);return {made,retired,parents,drives,links,update,metrics}
}
