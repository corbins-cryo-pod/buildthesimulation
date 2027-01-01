// MA/BA6 Gen4 physical source refinement. Metres in Three, authored dimensions
// in millimetres. Original direct + installed GLBs and all source owners are
// immutable inputs; additions are externally documented/inferred dry geometry.
// No OEM CAD, actual process dimensions, settings, operation or calibration.
// Local rounded box avoids adding a new browser vendor module to the prior static import map.
function roundedBox(T,w,h,d,r){
 const g=new T.BoxGeometry(1,1,1,6,6,6),p=g.attributes.position,n=g.attributes.normal,H=[w/2,h/2,d/2];
 const map=(a,i)=>{const v=Math.abs(a)*6,M=H[i],q=v>=2.5?M:v>=1.5?M-.45*r:v>=.5?M-r:0;return Math.sign(a)*q;};
 for(let i=0;i<p.count;i++){const v=[map(p.getX(i),0),map(p.getY(i),1),map(p.getZ(i),2)],q=v.map((a,j)=>Math.max(-H[j]+r,Math.min(H[j]-r,a))),D=new T.Vector3(v[0]-q[0],v[1]-q[1],v[2]-q[2]).normalize();p.setXYZ(i,q[0]+r*D.x,q[1]+r*D.y,q[2]+r*D.z);n.setXYZ(i,D.x,D.y,D.z)}
 p.needsUpdate=n.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere();return g;
}
const MM=.001, P=(x,y,z)=>[x*MM,y*MM,z*MM], rad=Math.PI/180;
const colors={frame:0x292f34,edge:0x879194,steel:0xb4b9b7,bright:0xcfd2d0,black:0x22282c,shroud:0x30363a,rubber:0x14191d,chrome:0xabb1b3,yellow:0xe4b324,red:0xb62f29,brass:0xb08c46,glass:0x536b76,cable:0x303337,lightCable:0xbfc2b9,ink:0x242b2c,white:0xe3e5df};
const cfg={frame:[.42,.56],edge:[.65,.4],steel:[.48,.42],bright:[.5,.36],black:[.2,.6],shroud:[.35,.52],rubber:[.02,.86],chrome:[.75,.31],yellow:[.06,.42],red:[.04,.4],brass:[.66,.36],glass:[.15,.13],cable:[.05,.75],lightCable:[.08,.63],ink:[.03,.63],white:[.05,.6]};
const glyphs={
 A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],E:['11111','10000','10000','11110','10000','10000','11111'],I:['11111','00100','00100','00100','00100','00100','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],'6':['01110','10000','10000','11110','10001','10001','01110'],'/':['00001','00001','00010','00100','01000','10000','10000'],' ':['00000','00000','00000','00000','00000','00000','00000']};
export const PHOTO_EVIDENCE=Object.freeze([
 {source:'NIST registered Gen4 exterior, May 2024',url:'https://www.nist.gov/image/suss-microtec-maba6-gen4-mask-aligner',parts:'Perforated shelves, support frame, distinct casters/levelers, front guard/control, right operator tray, external cables and upper enclosure.'},
 {source:'SUSS MA/BA Gen4 family brochure 10/2017, printed pp2,4,10,11',url:'https://www.inseto.com/wp-content/uploads/2019/08/MA_BA_Gen4_Series_Brochure.pdf',parts:'Full unit, closed optics shell, digital microscope external mounting and circular stage. Nominal 1173×1000×1860 mm envelope. Alternative options not assigned.'},
 {source:'USC Gen4 fixture, Fig 2 PDF p4 and visible controls p5',url:'https://wiki.nanofab.usc.edu/images/9/97/Mask_Aligner_MABA6_SOP.pdf#page=4',parts:'Standard exterior assembly identities, separate side switch and protected front red control, keyboard/monitor support, visible external enclosure only.'},
 {source:'GMU Gen4, Fig 3 p8 and Fig 4 p9 alternative tooling',url:'https://nff.gmu.edu/wp-content/uploads/2025/12/SOP-SUSS-MABA6.pdf#page=8',parts:'Holder clamping silhouettes and chuck mounting, not the precise selected NIST tool geometry.'}
]);
export const SPEC=Object.freeze({
 nominalEnvelopeMm:[1173,1000,1860],shelf:Object.freeze({width:1080,depth:870,columns:40,rows:32,pitchX:25.5,pitchZ:25.625,holeDiameter:11.6,thickness:3}),
 caster:Object.freeze({radius:35,width:29,axleY:45,axleZ:365,axleX:518,mountMinGap:12.5}),
 chuck:Object.freeze({diameter:150,height:8,grooveDiameters:[54,90,125],grooveWidth:.8,grooveDepth:.22}),
 controls:Object.freeze({guard:'inert',side:'inert',front:'inert'}),inferred:true
});
export function perforatedSheet(T,width=1020,depth=820,columns=40,rows=32,hole=11.6,thickness=3){
 if(![width,depth,columns,rows,hole,thickness].every(Number.isFinite)||!Number.isInteger(columns)||!Number.isInteger(rows)||columns<1||rows<1||hole<=0||thickness<=0||hole>=Math.min(width/columns,depth/rows))throw Error('Invalid authored shelf grid');
 const pos=[],idx=[],dx=width/columns,dz=depth/rows,h=thickness/2;
 const vert=(x,y,z)=>{pos.push(x*MM,y*MM,z*MM);return pos.length/3-1};
 const quad=(a,b,c,d)=>idx.push(a,b,c,a,c,d);
 // Each contiguous cell is a square ring with an eight-sided real opening.
 // Shared geometric edges have no internal side faces; hole walls descend
 // through the entire thickness, and only the exterior gets a perimeter.
 const outer=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]];
 const holeAngles=outer.map(([x,z])=>Math.atan2(z,x));
 for(let i=0;i<columns;i++)for(let j=0;j<rows;j++){
  const x=-width/2+(i+.5)*dx,z=-depth/2+(j+.5)*dz,r=hole/2;
  const O=outer.map(([a,b])=>[x+a*dx/2,z+b*dz/2]),I=holeAngles.map(a=>[x+r*Math.cos(a),z+r*Math.sin(a)]);
  const topO=O.map(([a,b])=>vert(a,h,b)),topI=I.map(([a,b])=>vert(a,h,b)),botO=O.map(([a,b])=>vert(a,-h,b)),botI=I.map(([a,b])=>vert(a,-h,b));
  for(let k=0;k<8;k++){
   const n=(k+1)%8;quad(topO[k],topI[k],topI[n],topO[n]);quad(botO[k],botO[n],botI[n],botI[k]);quad(topI[k],botI[k],botI[n],topI[n]);
   if((j===0&&k<2)||(i===columns-1&&k>=2&&k<4)||(j===rows-1&&k>=4&&k<6)||(i===0&&k>=6))quad(topO[k],topO[n],botO[n],botO[k]);
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return g;
}
export function recessedChuck(T){
 // Actual annular relief in the same original chuck node. Profile in
 // normalized source cylinder units (diameter1, height1): exact top .5;
 // three shallow visual recesses, not actual vacuum channels/specification.
 const R=SPEC.chuck.diameter, H=SPEC.chuck.height,{grooveWidth:w,grooveDepth:d}=SPEC.chuck;
 const profile=[[0,-.5],[.48,-.5],[.5,-.44],[.5,.44],[.48,.5]];
 for(const D of [...SPEC.chuck.grooveDiameters].reverse()){
  const r=D/(2*R),q=w/(2*R);
  profile.push([r+q,.5],[r+q,.5-d/H],[r-q,.5-d/H],[r-q,.5]);
 }
 profile.push([0,.5]);const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),160);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function annulus(T,inner=.325,outer=.5,height=1){
 const h=height/2,g=new T.LatheGeometry([[inner,-h],[outer,-h],[outer,h],[inner,h],[inner,-h]].map(([x,y])=>new T.Vector2(x,y)),80);g.computeBoundingBox();return g;
}
export function addPhysicalDetail(T,r){
 const root=r.root,node=r.node,instrument=node('instrument'),materials={},added=[],retired=[],moved=[],recolored=[];
 for(const [k,color]of Object.entries(colors)){const [metalness,roughness]=cfg[k];materials[k]=new T.MeshStandardMaterial({name:'MA6-refined-'+k,color,metalness,roughness});}
 const mat=k=>materials[k],group=(name,parent=instrument)=>{const g=new T.Group();g.name=name;parent.add(g);return g};
 const mesh=(name,geometry,material,parent=instrument)=>{const q=new T.Mesh(geometry,typeof material==='string'?mat(material):material);q.name=name;q.userData.physicalRefinement=true;parent.add(q);added.push(q);return q};
 // Preserve world construction under arbitrary original source node scale.
 // A full inverse rigid/scale transform is applied explicitly rather than
 // Object3D.attach's nonuniform-scale decomposition guess.
 function place(q,parent,worldPos,rot=null){
  root.updateMatrixWorld(true);
  const w=new T.Matrix4().compose(new T.Vector3(...worldPos),rot??new T.Quaternion(),new T.Vector3(1,1,1));
  q.matrix.copy(parent.matrixWorld.clone().invert().multiply(w));q.matrixAutoUpdate=false;q.matrixWorldNeedsUpdate=true;return q;
 }
 function box(name,d,p,k='steel',parent=instrument,bevel=1){
  const D=P(...d),geo=bevel===0?new T.BoxGeometry(...D):roundedBox(T,...D,Math.min(bevel*MM,...D.map(v=>v*.24)));
  return place(mesh(name,geo,k,parent),parent,P(...p));
 }
 const axisQ=(a)=>new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(...a).normalize());
 function cyl(name,radius,length,p,k='steel',axis=[0,1,0],parent=instrument,segments=48){
  return place(mesh(name,new T.CylinderGeometry(radius*MM,radius*MM,length*MM,segments),k,parent),parent,P(...p),axisQ(axis));
 }
 function rod(name,a,b,radius,k='steel',parent=instrument,segments=32){
  const A=new T.Vector3(...P(...a)),B=new T.Vector3(...P(...b)),V=B.clone().sub(A),q=axisQ(V.toArray());return place(mesh(name,new T.CylinderGeometry(radius*MM,radius*MM,V.length(),segments),k,parent),parent,A.add(B).multiplyScalar(.5).toArray(),q);
 }
 function metricLathe(name,points,p,k,parent=instrument,axis=[0,1,0],segments=80){
  const g=new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r*MM,y*MM)),segments);
  return place(mesh(name,g,k,parent),parent,P(...p),axisQ(axis));
 }
 function sphere(name,radius,p,k='black',parent=instrument,squash=1){
  const g=new T.SphereGeometry(radius*MM,40,24);g.scale(1,squash,1);return place(mesh(name,g,k,parent),parent,P(...p));
 }
 function cable(name,points,radius,k='cable',parent=instrument){
  const curve=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...P(...a))),false,'centripetal');
  const g=new T.TubeGeometry(curve,Math.max(40,(points.length-1)*14),radius*MM,10,false);
  return place(mesh(name,g,k,parent),parent,[0,0,0]);
 }
 function recolor(name,key){const q=node(name);for(const c of q.children)if(c.isMesh){c.material=mat(key);recolored.push(c.name)}return q}
 function retire(name){const q=node(name);for(const c of q.children){if(c.isMesh){c.visible=false;retired.push(c.name)} }return q}
 function move(name,p){const q=node(name);q.position.set(...P(...p));moved.push(name);root.updateMatrixWorld(true);return q}
 function screw(name,p,axis=[0,0,1],parent=instrument,radius=3){const q=cyl(name+'-head',radius,1.7,p,'chrome',axis,parent,16);return q}
 function label(name,text,center,height,color='ink',parent=instrument){
  const h=height/7,width=text.length*6*h-h;const g=group(name,parent),[x,y,z]=center;
  for(let k=0;k<text.length;k++){
   const a=glyphs[text[k]];if(!a)throw Error('Unknown neutral descriptive glyph '+text[k]);
   for(let i=0;i<7;i++)for(let j=0;j<5;j++)if(a[i][j]==='1')box(name+'-'+k+'-'+i+'-'+j,[h*.92,h*.92,.55],[x-width/2+(6*k+j+.5)*h,y+height/2-(i+.5)*h,z],color,g,0);
  }return g;
 }

 // Photo-backed material refinement only on current enhanced meshes.
 // Original exact assets and previous cold mode retain original materials.
 for(const name of ['leg_LB','leg_LF','leg_RB','leg_RF','cross_member_-445','cross_member_445'])recolor(name,'frame');
 for(const name of ['lamp_back','lamp_horizontal','sloped_lamp_cover','front_optic_shroud','lamphouse_top','objective_support_rail','camera_left','camera_right','barrel_left','barrel_right'])recolor(name,'black');
 // A. Original solid shelf/ribs remain in exact immutable GLB, but do not
 // cover true perforations in the enhanced mode. The continuous ring-cell
 // mesh seats onto an outer frame with actual visible through-openings.
 for(const center of [285,585]){
  retire('shelf_'+center);for(let i=0;i<15;i++)retire('shelf_rib_'+center+'_'+i);
  const g=group('physical-shelf-'+center,instrument);
  place(mesh('perforated-steel-sheet-'+center,perforatedSheet(T),'frame',g),g,P(0,center+8.5,0));
  for(const sign of [-1,1]){
   box('shelf-long-rim-'+center+'-'+sign,[1080,20,30],[0,center,sign*420],'frame',g,1.8);
   box('shelf-cross-rim-'+center+'-'+sign,[30,20,810],[sign*525,center,0],'frame',g,1.8);
   // Angled short brackets overlap the leg's inner face and the shelf rim,
   // not the perforated sheet interior. No unsupported shelf floating.
   for(const z of [-420,420])box('shelf-support-cleat-'+center+'-'+sign+'-'+z,[42,15,40],[sign*511,center-11,z],'edge',g,1);
  }
 }
 // NIST base frame's conspicuous full-section side rails, both upper
 // tabletop and lower knee level, physically seated between the legs.
 for(const side of [-1,1]){
  const x=side*540,g=group('physical-stand-side-frame-'+side,instrument);
  for(const y of [812,178]){
   box('stand-side-rail-'+side+'-'+y,[65,y===812?74:66,830],[x,y,0],'frame',g,2);
   for(const z of [-416,416]){
    box('stand-side-rail-end-seat-'+side+'-'+y+'-'+z,[66,42,9],[x,y,z],'frame',g,1.2);
    for(const yy of [y-15,y+15])screw('stand-side-frame-bolt-'+side+'-'+yy+'-'+z,[x+side*33.2,yy,z],[side,0,0],g,3.5);
   }
  }
 }
 for(const name of ['LB','LF','RB','RF']){
  const sx=name[0]==='L'?-1:1,sz=name[1]==='B'?-1:1,lx=sx*540,lz=sz*445,x=sx*518,z=sz*365;
  const g=group('physical-foot-caster-'+name,instrument);
  cyl('leveler-seating-collar-'+name,16,9,[lx,68.5,lz],'chrome',[0,1,0],g);
  box('leg-end-caster-mount-'+name,[62,8,62],[lx,74,lz],'frame',g,1.5);
  move('caster_'+name,[x,45,z]); // Separate actual wheel from leg; 10 mm off floor in supported reference pose.
  box('caster-leg-web-'+name,[48,10,60],[x,91,sz*396],'edge',g,2);
  box('caster-kingpin-plate-'+name,[49,9,38],[x,90,z],'steel',g,2);
  cyl('caster-swivel-seat-'+name,18,7,[x,86.5,z],'chrome',[0,1,0],g);
  for(const side of [-1,1]){
   const xx=x+side*20;
   box('caster-fork-arm-'+name+'-'+side,[7,45,23],[xx,64,z],'steel',g,2);
   cyl('caster-hub-face-'+name+'-'+side,14,2,[x+side*15.5,45,z],'chrome',[1,0,0],g);
   cyl('caster-axle-cap-'+name+'-'+side,7,3,[x+side*25,45,z],'edge',[1,0,0],g,20);
  }
  cyl('caster-axle-'+name,4.8,50,[x,45,z],'chrome',[1,0,0],g,24);
  for(const zsign of [-1,1])screw('leg-fastener-'+name+'-'+zsign,[lx+sx*33.6,805,lz+zsign*17],[sx,0,0],g,4);
  box('stand-upper-corner-cleat-'+name,[65,24,65],[lx,844,lz],'edge',g,2);
 }

 // B. Source cabinet, fascia and external control silhouettes. Each
 // original node's interaction owner is retained, passive controls inert.
 for(const k of ['front_panel_L','front_panel_R']){
  const q=retire(k),s=q.scale.toArray().map(v=>v*1000),p=q.getWorldPosition(new T.Vector3()).toArray().map(v=>v*1000);
  box('refined-formed-'+k,s,p,'steel',q,3);
 }
 const front=group('physical-front-fascia',instrument);
 for(const side of [-1,1]){
  const x=side===-1?-400:395;
  for(const y of [918,1195])for(const xx of [x-128,x+128])screw('fascia-fastener-'+side+'-'+y+'-'+xx,[xx,y,435.75],[0,0,1],front,2.7);
  box('front-panel-horizontal-seam-'+side,[270,1.4,1],[x,930,435.45],'black',front,0);
 }
 const positions={power:[-516,1092,440],ready_button:[-477,1092,440],status_button:[-516,1120,438],emergency_stop:[-421,1092,450]};
 for(const [key,p]of Object.entries(positions)){const q=move(key,p);retire(key);
  if(key==='emergency_stop'){
   box('emergency-guard-seat',[62,81,5],[-421,1092,437.5],'yellow',q,6);
   for(const dy of [-34,34])box('emergency-protective-lip-'+dy,[61,15,24],[-421,1092+dy,449],'yellow',q,6);
   for(const dx of [-26,26])box('emergency-guard-side-'+dx,[8,56,9],[-421+dx,1092,442],'yellow',q,3);
   cyl('emergency-black-collar',20,10,[-421,1092,444],'black',[0,0,1],q);
   cyl('emergency-red-mushroom-base',15,12,[-421,1092,452],'red',[0,0,1],q);
   metricLathe('emergency-red-rounded-mushroom-cap',[[0,-6.5],[15,-6.5],[18,-3.5],[18,3.5],[15,6.5],[0,6.5]],[-421,1092,461],'red',q,[0,0,1]);
  }else if(key==='status_button'){
   cyl('front-status-metal-bezel',6,3,p,'chrome',[0,0,1],q);cyl('front-status-inert-lens',4,3,[p[0],p[1],440],'white',[0,0,1],q);
   cyl('second-front-status-metal-bezel',6,3,[-477,1120,437.5],'chrome',[0,0,1],front);cyl('second-front-status-inert-lens',4,2,[-477,1120,439.5],'white',[0,0,1],front);
  }else{
   cyl('front-rotary-bezel-'+key,12,5,[p[0],p[1],437.5],'chrome',[0,0,1],q);
   cyl('front-rotary-cap-'+key,10,9,[p[0],p[1],443],'black',[0,0,1],q);
   box('front-rotary-inert-tab-'+key,[5,15,6],[p[0],p[1],449],'black',q,2);
  }
 }
 // Side rotary switch and external visible connector cover are inert,
 // source documentation corroborates presence, no wiring or set positions.
 const sideSwitch=group('physical-passive-side-switch',instrument);
 box('side-switch-mount',[4,60,60],[539.5,974,320],'edge',sideSwitch,3);
 cyl('side-switch-round-housing',26,8,[545,974,320],'black',[1,0,0],sideSwitch);
 box('side-switch-inert-handle',[8,14,38],[552,974,320],'black',sideSwitch,4);
 for(const y of [950,998])for(const z of [296,344])screw('side-switch-fastener-'+y+'-'+z,[542.1,y,z],[1,0,0],sideSwitch,2.4);
 const sidePanel=group('physical-side-connection-cover',instrument);
 box('side-connection-cover',[3,37,110],[539,959,94],'bright',sidePanel,2);
 for(let i=0;i<5;i++){const z=54+i*20;cyl('side-blind-port-bezel-'+i,6,4,[542,959,z],'chrome',[1,0,0],sidePanel);cyl('side-blind-port-inert-inset-'+i,3.6,1.4,[544.5,959,z],'black',[1,0,0],sidePanel)}
 for(const z of [43,145])screw('side-cover-fastener-'+z,[541.6,971,z],[1,0,0],sidePanel,2);
 for(const side of [-1,1]){
  const xx=side===-1?-547.5:537.5,q=group('physical-side-panel-'+side,instrument);
  for(const y of [909,1210])box('side-panel-seam-'+side+'-'+y,[1.0,1.3,562],[xx+side*.3,y,116],'black',q,0);
  for(const y of [927,1192])for(const z of [-163,393])screw('side-panel-fastener-'+side+'-'+y+'-'+z,[xx+side*.8,y,z],[side,0,0],q,2.7);
 }
 for(let i=0;i<5;i++){
  const x=-325+36*i;
  box('rear-vent-rim-'+i,[25,103,3],[x,1120,-469],'edge',instrument,1);
  for(let j=0;j<7;j++)box('rear-vent-louver-'+i+'-'+j,[20,4,5],[x,1078+j*13,-472],'black',instrument,1);
 }
 // Neutral descriptive identity follows sourced exterior palette without
 // copying the source photo, proprietary GUI or claimed serial.
 box('neutral-yellow-identity-panel',[61,32,1],[-449,1182,441.3],'yellow',node('logo_plate'),1);
 label('neutral-suss-label','SUSS',[-449,1182,442.0],16,'ink',node('logo_plate'));
 label('neutral-model-id','MA/BA6',[392,1172,441.15],16,'ink',node('model_plate'));

 // C. Source operator tray, mast, monitor and physically mounted controls.
 // Existing keys and virtual monitor screen remain functional exactly.
 const tray=retire('keyboard_tray');
 // Exact old keyboard/key geometry is buried inside the original tall
 // console. Retain every source key and translate together to a physically
 // supported operator tray in front of the body. The photo shows its
 // front overhang; the inferred enhanced tray protrudes 40 mm beyond the
 // nominal base depth, explicitly separate from the nominal OEM envelope.
 box('refined-operator-tray',[366,22,250],[402,1040,415],'black',tray,9);
 const keyboard=node('keyboard');keyboard.position.x-=.029;keyboard.position.z+=.097;moved.push(keyboard.name);
 for(let i=0;i<5;i++)for(let j=0;j<13;j++){const k=node('key_'+i+'_'+j);k.position.x-=.029;k.position.z+=.097;moved.push(k.name)}
 move('trackball',[487,1084,482]);move('trackball_base',[487,1066,482]);
 move('monitor_pole',[560,1250,310]);move('monitor',[400,1350,370]);retire('monitor_arm');
 const mount=group('physical-operator-support',instrument);
 cyl('monitor-mast-base-flange',25,28,[560,914,310],'chrome',[0,1,0],mount);
 for(const z of [294,326])screw('mast-base-bolt-'+z,[560,928,z],[0,1,0],mount,3.5);
 cyl('monitor-mast-clamp',23,48,[560,1300,310],'black',[0,1,0],mount);
 rod('monitor-arm-link-A',[560,1300,310],[490,1300,316],12,'chrome',mount);
 cyl('monitor-arm-elbow',19,25,[490,1300,316],'black',[0,1,0],mount);
 rod('monitor-arm-link-B',[490,1300,316],[400,1350,347],10,'black',mount);
 box('monitor-back-mount-plate',[65,58,8],[400,1350,349.5],'black',mount,3);
 for(const y of [1331,1369])for(const x of [378,422])screw('monitor-back-mount-bolt-'+x+'-'+y,[x,y,345],[0,0,-1],mount,3);
 cyl('operator-tray-mast-clamp',22,29,[560,1025,310],'black',[0,1,0],mount);
 rod('operator-tray-support-left',[560,1025,310],[292,1025,372],11,'black',mount);
 rod('operator-tray-support-front',[560,1025,310],[508,1025,447],10,'black',mount);
 rod('operator-tray-keyboard-wing-support',[560,1025,310],[304,1025,485],10,'black',mount);
 box('tray-keyboard-wing-seat',[35,9,35],[304,1027,485],'edge',mount,2);
 for(const x of [294,508])box('tray-support-seat-'+x,[35,9,35],[x,1027,x===294?372:447],'edge',mount,2);
 const tb=node('trackball'),tbase=node('trackball_base');retire('trackball');retire('trackball_base');
 box('trackball-base-seat',[62,11,57],[487,1056.5,482],'black',tbase,10);
 // Actual open spherical seat, not an opaque full cylinder through
 // the ball. Upper annular edge clears the crowned ball, lower bearing
 // seat makes a modeled point support without claiming actual internals.
 metricLathe('trackball-contoured-open-housing',[[18,1062],[27,1062],[32,1066],[32,1072],[23,1078],[15.45,1078],[18,1062]],[487,0,482],'edge',tbase);
 sphere('trackball-red-crowned-ball',16,[487,1082,482],'red',tb,.95);
 sphere('trackball-lower-seat',2.4,[487,1064.4,482],'black',tbase,1);
 const joy=node('joystick_cap');retire('joystick_cap');
 box('joystick-base-tray-seat',[49,8,49],[554,1055,439],'black',node('joystick_base'),7);
 sphere('joystick-rounded-cap',15,[554,1130,439],'rubber',joy,.79);
 const boot=retire('MA6_joystick_boot');
 const folds=[[7.15,1070],[16,1070],[16,1072],[12.5,1074],[14.5,1076],[11,1078],[12.7,1080],[9.2,1082],[10.8,1084],[8.2,1086],[7.15,1086],[7.15,1070]];
 metricLathe('joystick-open-bellows-folds',folds,[554,0,439],'rubber',boot);
 // Externally visible cable loops anchored at their own blind grommets.
 // No asserted electrical, pneumatic or optical routing.
 const cg=group('physical-external-cables',instrument);
 // The monitor bezel is tilted. This blind exit is seated against its
 // actual rear lower surface, not a floating nominal world-axis box.
 box('monitor-cable-exit',[18,8,18],[416,1238,364.5],'black',cg,2);
 // Above the opaque right console until beyond its outer wall. Then
 // descend outside the side and mast to the top blind tray support.
 cable('monitor-visible-cable-loop',[[416,1238,364.5],[430,1237,354],[485,1235,349],[540,1236,350],[577,1234,359],[580,1200,372],[580,1130,397],[575,1080,393],[575,1054,393]],3,'cable',cg);
 // Separate top and underside blind supports: no modeled passage through
 // the solid tray and no asserted electrical connection.
 box('tray-cable-exit',[16,10,20],[575,1053,393],'black',cg,2);
 box('tray-underbench-cable-exit',[16,10,20],[575,1027,393],'black',cg,2);
 box('cabinet-cable-exit',[16,12,20],[553,905.5,266],'black',cg,2);
 // Route around the actual visible forward worktop lip before descending
 // outside the front leg and rail; return above the lip and outboard of
 // the mast. These are inferred external silhouettes, not wiring.
 cable('operator-underbench-cable-loop',[[571,1025,390],[569,1017,421],[570,1003,461],[570,969,510],[570,920,521],[570,865,521],[570,780,516],[570,695,510],[570,651,505],[570,668,492],[570,755,496],[570,850,511],[570,910,517],[572,932,500],[578.5,937,400],[580,937,345],[580,937,277],[568,923,258],[553,905.5,260]],3.2,'cable',cg);
 cable('operator-underbench-pale-loop',[[579,1025,398],[581,1016,428],[582,1003,467],[582,969,520],[582,920,531],[582,865,531],[582,780,526],[582,695,520],[582,651,515],[582,668,502],[582,755,506],[582,850,521],[582,910,527],[582,947,510],[582,957,405],[582,957,345],[582,955,279],[570,934,276],[553,905.5,273]],2.3,'lightCable',cg);


 // D. Closed optics housing, visible face seams, actual mechanical support.
 const optics=node('optical_head'),opt=group('physical-optical-exterior',optics);
 for(const side of [-1,1]){
  const x=side*173.2;
  box('lamp-horizontal-side-cover-'+side,[2.6,180,206],[x,1565,11],'shroud',opt,2);
  for(const y of [1488,1640])for(const z of [-82,104])screw('lamp-cover-fastener-'+side+'-'+y+'-'+z,[x+side*1.8,y,z],[side,0,0],opt,3);
  box('lamp-rear-side-service-cover-'+side,[3.0,222,204],[side*173.7,1610,-250],'shroud',opt,2);
  for(const y of [1514,1706])for(const z of [-332,-169])screw('lamp-service-fastener-'+side+'-'+y+'-'+z,[side*175.5,y,z],[side,0,0],opt,3);
 }
 // Externally supported upper rear silver bracket, within retained height.
 box('upper-rear-silver-mount',[94,112,12],[0,1799,-432],'steel',opt,2);
 for(const y of [1755,1839])for(const x of [-35,35])screw('upper-mount-bolt-'+x+'-'+y,[x,y,-438.5],[0,0,-1],opt,3);
 for(const x of [-50,0,50]){
  cyl('upper-lamp-visible-blind-fitting-'+x,6,5,[x,1822,-257.5],'chrome',[0,0,1],opt);
  cyl('upper-lamp-fitting-center-'+x,3.3,1.8,[x,1822,-253.6],'black',[0,0,1],opt);
 }
 cyl('upper-loop-upper-seat',5,3,[68,1822,-259],'black',[0,0,1],opt);
 cable('upper-lamp-short-external-loop',[[68,1822,-259],[95,1818,-251],[105,1780,-247],[101,1750,-266],[86,1745,-285]],2.8,'cable',opt);
 box('upper-loop-lower-seat',[13,13,8],[86,1745,-285],'black',opt,2);
 for(const x of [-55,55])box('front-optic-handle-mount-'+x,[13,13,18],[x,1350,252],'chrome',opt,2);
 // Real optical head mounting faces and annular lower objective rims. The
 // selected source two axes, red rim identities and lens centers preserved.
 for(const side of ['left','right']){
  const sign=side==='left'?-1:1,x=sign*20,q=node('objective_'+side);
  box('objective-front-camera-face-'+side,[34,43,2.8],[x,1199,132],'black',q,1.3);
  for(const dy of [-14,14])for(const dx of [-11,11])screw('objective-camera-face-bolt-'+side+'-'+dx+'-'+dy,[x+dx,1199+dy,134],[0,0,1],q,1.7);
  cyl('objective-front-small-blind-cap-'+side,4.4,2,[x,1199,134.2],'chrome',[0,0,1],q,24);
  const ring=retire('red_lens_ring_'+side);mesh('objective-red-annular-rim-'+side,annulus(T,.325,.5,1),'red',ring);
  cyl('objective-camera-rail-seated-fastener-'+side,3.4,3,[x,1222,128],'chrome',[0,1,0],q,20);
 }

 // E. Source transparent guard, extended drawer handle and mask holder.
 // Re-seat exact original two grip posts with prior inferred 85mm face
 // extension, preserving actual same-object drawer gesture and stroke.
 for(const x of [-65,65]){const q=node('handle_mount_'+x);q.position.z+=.085;moved.push(q.name)}
 const guard=node('guard'),gd=group('physical-guard-trim',guard);
 box('guard-moving-lower-window-trim',[455,9,12],[0,1046,402],'edge',gd,1.5);
 for(const side of [-1,1]){
  const gx=side*246,q=group('physical-fixed-guard-guide-'+side,instrument);
  box('fixed-guard-guide-spine-'+side,[9,395,13],[gx,1242.5,402],'frame',q,1.2);
  for(const y of [1065,1185])box('fixed-guard-guide-side-seat-'+side+'-'+y,[23,20,19],[side*253, y,401],'steel',q,2);
  rod('fixed-guard-upper-seated-brace-'+side,[side*246,1437,402],[side*171,1437,145],5,'frame',q);
  for(const y of [1065,1185])screw('fixed-guide-fastener-'+side+'-'+y,[gx,y,409.4],[0,0,1],q,2.5);
 }
 const holder=node('mask_holder'),hg=group('physical-holder-visible-hardware',holder);
 for(const side of [-1,1]){
  const x=side*106;
  box('holder-long-inferred-clamp-lever-'+side,[11,5,45],[x,1114.5,72],'brass',hg,2);
  cyl('holder-lever-hinge-seat-'+side,5,7,[x,1114,58],'chrome',[0,1,0],hg);
  box('holder-grip-seat-extension-'+side,[15,4,17],[x,1103,223],'edge',hg,2);
 }
 // True continuous recessed chuck surface beneath existing single wafer
 // owner. No fictitious raised rings holding the wafer above contact.
 const chuck=retire('wafer_chuck');mesh('physical-recessed-chuck-face',recessedChuck(T),'shroud',chuck);
 for(const D of SPEC.chuck.grooveDiameters)retire('chuck_groove_'+D);
 root.updateMatrixWorld(true);
 const stage=r.stage,transport=r.transport,maskHolder=r.holder;
 const top=new T.Box3().setFromObject(chuck.children.find(q=>q.name==='physical-recessed-chuck-face')).max.y;
 const stageWorldY=stage.getWorldPosition(new T.Vector3()).y;
 const plate=r.maskGeo.plate,maskCenter=plate.getWorldPosition(new T.Vector3()).y;
 const plane={waferSeat:top-stageWorldY,stageHome:stage.position.y,transportY:transport.getWorldPosition(new T.Vector3()).y,holderY:maskHolder.getWorldPosition(new T.Vector3()).y,maskOffset:maskCenter-maskHolder.getWorldPosition(new T.Vector3()).y,maskThickness:plate.scale.y};
 if(!Object.values(plane).every(Number.isFinite)||Math.abs(plane.waferSeat-.021)>1e-9||Math.abs(plane.maskThickness-.0023)>1e-9)throw Error('Exact enhanced source support plane mismatch');
 // Keep independent source original names/IDs. Mesh roster makes explicit
 // which old source surfaces are retired in this enhanced mode only.
 let triangles=0;for(const q of added)triangles+=(q.geometry.index?.count??q.geometry.attributes.position.count)/3;
 return Object.freeze({name:'MA6 physical source refinement',source:PHOTO_EVIDENCE,spec:SPEC,addedMeshes:Object.freeze(added.map(q=>q.name)),retiredMeshes:Object.freeze(retired),movedNodes:Object.freeze(moved),recoloredMeshes:Object.freeze(recolored),triangles,plane:Object.freeze(plane)});
}
