import * as T from 'three';
export const SOURCE=Object.freeze({
 flyer:'https://www.lpkf.com/fileadmin/mediafiles/user_upload/products/pdf/DQ/flyer_lpkf_protolaser_r4_en.pdf',
 product:'https://www.lpkfusa.com/products-technologies/pcb-prototyping-equipment/products/lpkf-protolaser-r4',
 facility:'https://www.lpkf.com/en/news-press/press-releases-teaser/queens-university-belfast-invests-in-the-future',
 front:'https://www.lpkf.com/fileadmin/mediafiles/250200_PM_Tracks-QUB_01.jpg',
 quarter:'https://www.lpkf.com/fileadmin/mediafiles/user_upload/news-and-press/press-pics/2025/250200_PM_Tracks-QUB_02.jpg',
 alternate:'https://www.lpkfusa.com/fileadmin/mediafiles/user_upload/news-and-press/press-downloads/2022/LPKF_PI_2170_DQ_Laser-processing_GaN_EN.pdf'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-10/protolaser-r4.glb',bytes:224152,sha:'0abc62b01bb0619652ca2e0c08fcb775aa5e09a0bf376682c8d8902da4fee216'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-10.glb.gz',bytes:21850,sha:'6f9328a67e89c6c7db2fb40de851de5bcd3192308784f79fb42143fc96d09e9e',rawBytes:59136,rawSha:'c23d4dd9b528819f05c71287c24513718b929d04bb6fa633562cf5283001ef2e'}),
 chart:Object.freeze({url:'/equipment/04-10/chart-pair.json',bytes:1153,sha:'571dd7faeea8ab41eb1d154eab83f62f79c757ede803545faf5765884889d955'}),
 solver:Object.freeze({url:'/equipment/04-10/solver.mjs',bytes:2309,sha:'3efa25e9e9f6a367bf225d09c65852aca74146699816f351f3e352c88c9a497d'})
});
export const nominal=Object.freeze([.910,1.650,.795]),X=.42,STAND=-.85,REST=Object.freeze({display:0,row:18});
export const descriptions=Object.freeze({
 cabinet:'Photograph-informed pale enclosure, lower front panel, corner cheeks and blue fascia. Overall dimensions from the R4 flyer; all individual seams and panel thicknesses are illustrative.',
 hood:'Observed closed rounded/sloped hood with charcoal frame and a true separate inset amber specimen panel. Amber is the QUB installation appearance, not a spectral or protective specification. No cabinet opening, live process, optical mechanism or interlock is modeled.',
 handle:'Observed long cobalt hood pull. This reconstruction is deliberately closed; the pull is a stationary documentary relief, not an equipment command.',
 glazing:'Opaque amber documentary laminate, with a real seated edge and visible R4 identity. No viewing of optical internals or protective filter performance is implied.',
 controls:'Observed red/yellow stop relief and blue two-button pod, all passive and unpowered. No source control, state, wiring or equipment command.',
 beacon:'Observed vertical indicator silhouette; all segments remain unpowered. Segment colors describe appearance only.',
 base:'Observed recessed lower notch and feet in the QUB photographs. Captive wheels and underside mounting shapes are inferred exterior supports, not measured machine mobility.',
 service:'Observed right flank dark rectangular recess. Rear enclosure and left flank otherwise generic illustrative skins; no inferred utilities, connections or internal service system.',
 identity:'Observed manufacturer/model lettering and passive documentary captions. Markings are source identification, not operating instructions.',
 stand:'Detached authorial printed-chart exhibit, not an LPKF accessory and not part of or connected to the machine.',
 chart:'One same display panel, with the original pinned immutable chart A/B printed bars and passive row marker. The original solver yields synthetic archived widths only; no process output or tool accuracy.'
});
export const views=Object.freeze({
 overview:{t:[-.12,.77,0],d:[2.55,1.02,3.15],span:2.48},
 front:{t:[-.12,.78,0],d:[0,.10,3.7],span:2.30},
 side:{t:[-.06,.79,0],d:[3.7,.22,.035],span:2.26},
 rear:{t:[-.12,.78,0],d:[-2.8,.53,-3.3],span:2.65},
 cabinet:{t:[X,.82,0],d:[1.90,.57,2.8],span:1.96},
 hood:{t:[X,1.27,.23],d:[.24,.58,2.15],span:1.0},
 controls:{t:[X-.396,.98,.345],d:[-.37,.06,2.2],span:.37},
 base:{t:[X,.15,.235],d:[1.9,.38,2.55],span:1.05},
 flank:{t:[X+.42,.78,.03],d:[2.65,.16,.23],span:.92},
 beacon:{t:[X+.32,1.52,-.11],d:[1.15,.30,2.17],span:.43},
 archive:{t:[STAND,.84,.08],d:[.10,.20,2.6],span:1.45},
 chart:{t:[STAND,1.04,.153],d:[.025,.01,2.55],span:.55}
});
export const coarse=Object.freeze(['overview','front','side','rear']);
export function fit(c,v,aspect){const q=views[v];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(q.t).add(new T.Vector3(...q.d));c.lookAt(...q.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const mat=(color,metalness=0,roughness=.58)=>new T.MeshStandardMaterial({color,metalness,roughness});
const M={ivory:mat(0xe1dfd3,.08,.54),return:mat(0xc9c8bd,.19,.48),steel:mat(0x939b9a,.62,.37),edge:mat(0x656d6e,.52,.48),dark:mat(0x252725,.08,.58),black:mat(0x171a19,.04,.71),rubber:mat(0x20211e,.01,.88),blue:mat(0x17578f,.08,.47),deepblue:mat(0x174778,.10,.54),amber:mat(0x9d451c,.17,.37),amberEdge:mat(0x4e2b1c,.07,.58),yellow:mat(0xd7a635,.06,.57),red:mat(0xa62c24,.06,.51),green:mat(0x36574b,.08,.61),window:mat(0x414b47,.15,.40),paper:mat(0xd8d5c6,.00,.92),ink:mat(0x2b4e50,.00,.86),marker:mat(0xc8933e,.10,.66)};
const point=(x,y)=>new T.Vector2(x,y);
function polygon(q){const s=new T.Shape(q.map(p=>point(...p)));s.closePath();return s}
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g}
function circle(r,reverse=false,N=64){return Array.from({length:N},(_,i)=>{const t=(reverse?-1:1)*2*Math.PI*i/N;return point(r*Math.cos(t),r*Math.sin(t))})}
// Closed face: y,z of photograph-derived segmented curve from lower
// front lip to roof. Every solid front member follows this same profile.
const curve=Object.freeze([[1.047,.365],[1.13,.359],[1.23,.326],[1.33,.275],[1.42,.210],[1.49,.133]]);
function profile(s){const u=Math.max(0,Math.min(1,s))*(curve.length-1),j=Math.min(curve.length-2,Math.floor(u)),f=u-j,a=curve[j],b=curve[j+1];return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]}
function stripGeometry(xs,lo,hi,depth0,depth1){
 // Exact s-band clipping: every front/back facet is on one of the
 // original shared flat curve sections; neighboring strips use the same
 // continuous s boundaries, not independently sampled approximations.
 const contour=[...xs.map(x=>[x,lo(x)]),...xs.slice().reverse().map(x=>[x,hi(x)])];
 const positions=[],tri=[],K=curve.length-1;
 function clip(q,bound,lower){const out=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];const ia=lower?a[1]>=bound:a[1]<=bound,ib=lower?b[1]>=bound:b[1]<=bound;if(ia)out.push(a);if(ia!==ib){const f=(bound-a[1])/(b[1]-a[1]);out.push([a[0]+f*(b[0]-a[0]),bound])}}return out}
 function vertex(q,d){const [y,z]=profile(q[1]);positions.push(q[0],y,z-d);return positions.length/3-1}
 function area(q){return q.reduce((v,a,i)=>{const b=q[(i+1)%q.length];return v+a[0]*b[1]-b[0]*a[1]},0)/2}
 for(let k=0;k<K;k++){const q=clip(clip(contour,k/K,true),(k+1)/K,false);if(q.length<3||Math.abs(area(q))<1e-12)continue;for(const f of T.ShapeUtils.triangulateShape(q.map(a=>point(...a)),[])){const a=f.map(i=>vertex(q[i],depth0)),b=f.map(i=>vertex(q[i],depth1));tri.push(...a,b[0],b[2],b[1])}}
 for(let i=0;i<contour.length;i++){const a=contour[i],b=contour[(i+1)%contour.length],cuts=[0,1];if(a[1]!==b[1])for(let k=1;k<K;k++){const f=(k/K-a[1])/(b[1]-a[1]);if(f>0&&f<1)cuts.push(f)}cuts.sort((x,y)=>x-y);for(let j=0;j<cuts.length-1;j++){const at=f=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])],u=at(cuts[j]),v=at(cuts[j+1]);const i0=vertex(u,depth0),i1=vertex(v,depth0),i2=vertex(v,depth1),i3=vertex(u,depth1);tri.push(i0,i3,i2,i0,i2,i1)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(tri);g.computeVertexNormals();return g
}
// Window top has the source-observed offset left tab, a slanted short step
// and higher right top. Border and glazing use the same exact functions.
const shoulder=x=>x<=-.045?.790:x>=.035?.875:.790+(x+.045)*(.085/.080);
export function validPose(p){return !!p&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).sort().join(',')==='display,row'&&(p.display===0||p.display===1)&&Number.isInteger(p.row)&&p.row>=0&&p.row<36}
export function transition(p,action,value){if(!validPose(p))return null;const q=action==='next'?{...p,display:1-p.display}:action==='row'?{...p,row:value}:action==='reset'?{...REST}:null;return validPose(q)?q:null}
export function verifyChart(f){return !!f&&f.schema==='bts.synthetic-printed-chart-pair.v1'&&f.sampleId==='CAL-R4-PRINTED-PAIR-001'&&f.revision===1&&f.shapePx?.join()==='54,36'&&f.pixelSizeMm===.25&&f.charts?.length===2&&f.charts.every((c,k)=>c.id==='R4-EXHIBIT-'+['A','B'][k]&&c.encoding==='one-horizontal-ink-span-per-row'&&c.rows?.length===36&&c.rows.every((q,i)=>Array.isArray(q)&&q.length===3&&q.every(Number.isInteger)&&q.join()===((i<5||i>30)?'54,0,0':k?'14,26,14':'18,18,18')))}
export function createPhysical(fixture,paint=null){
 if(!verifyChart(fixture))throw Error('Exact detached synthetic chart fixture required');
 const root=new T.Group();root.name='LPKF ProtoLaser R4 candidate photo-informed closed exterior and detached authorial chart exhibit';
 const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,n,owner,pos,action=null)=>{o.name=n;o.position.fromArray(pos);o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh)owners.set(o,owner);return o};
 const group=(n,p=root,pos=[0,0,0])=>add(p,new T.Group(),n,null,pos);
 const mesh=(p,n,o,g,m,pos=[0,0,0],a=null)=>add(p,new T.Mesh(g,M[m]||m),n,o,pos,a);
 const box=(p,n,o,pos,d,m,a=null)=>mesh(p,n,o,new T.BoxGeometry(...d),m,pos,a);
 const round=(p,n,o,pos,d,m,r=.004,a=null)=>mesh(p,n,o,extr(rr(d[0],d[1],r),d[2]),m,pos,a);
 const cyl=(p,n,o,pos,r,h,m,axis='y',a=null,N=48)=>{const g=new T.CylinderGeometry(r,r,h,N);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return mesh(p,n,o,g,m,pos,a)};
 const ann=(p,n,o,pos,ro,ri,d,m,axis='y',a=null)=>{const s=new T.Shape(circle(ro));s.holes.push(new T.Path(circle(ri,true)));const g=extr(s,d);if(axis==='y')g.rotateX(Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,m,pos,a)};
 const plaque=(p,n,o,pos,w,h,lines,ink='#e8e2cf',rot=[0,0,0])=>{const z=mesh(p,n,o,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}),pos);z.rotation.fromArray([...rot,'XYZ']);z.userData.documentaryLabel={w,h,lines,ink,background:null};labels.push(z);return z};
 const bolt=(p,n,o,pos,axis='z',r=.0035,h=.0025,m='edge')=>cyl(p,n,o,pos,r,h,m,axis,null,16);
 // Physical cabinet is stationary and shares the original donor world X.
 const base=group('Fixed enclosed chassis',root,[X,0,0]);
 const lower=group('Observed lower cabinet skins and dark notch',root,[X,0,0]);
 const hood=group('Observed sealed sloped hood and separate documentary pane',root,[X,0,0]);
 const controls=group('Observed entirely passive exterior controls',root,[X,0,0]);
 const beacon=group('Observed unpowered signal-tower silhouette',root,[X,0,0]);
 const stand=group('Detached authorial printed chart exhibit, no physical connection to cabinet',root,[STAND,0,0]);
 const slabOutline=polygon([[-.437,-.3765],[.437,-.3765],[.437,.350],[.280,.350],[.280,.317],[-.280,.317],[-.280,.350],[-.437,.350]]),slabGeom=extr(slabOutline,.039);slabGeom.rotateX(Math.PI/2);mesh(base,'Fixed low structural cabinet slab','base',slabGeom,'edge',[0,.080,0]);
 for(const x of [-.409,.409])for(const z of [-.346,.319]){
   box(base,'Stationary inferred folded corner post '+x+' '+z,'cabinet',[x,.55325,z],[.043,.9075,.044],'return');
   box(base,'Inferred seated wheel mounting shoe '+x+' '+z,'base',[x,.0545,z],[.052,.012,.054],'steel');
   for(const f of [-1,1]){const fork=rr(.038,.0325,.003);fork.holes.push(new T.Path(circle(.0052,true,48).map(v=>point(v.x,v.y-.00725))));const g=extr(fork,.006);g.rotateY(Math.PI/2);mesh(base,'Inferred captive wheel fork with real pin bore '+x+' '+z+' '+f,'base',g,'edge',[x+f*.020,.03225,z])}
   cyl(base,'Passive captive wheel pin '+x+' '+z,'base',[x,.025,z],.005,.046,'steel','x');
   ann(base,'Observed small dark wheel tire silhouette '+x+' '+z,'base',[x,.025,z],.025,.012,.029,'rubber','x');
   ann(base,'Inferred captive wheel hub '+x+' '+z,'base',[x,.025,z],.012,.005,.029,'return','x');
 }
 const returnOutline=polygon([[-.419,.0995],[-.280,.0995],[-.280,.111],[.280,.111],[.280,.0995],[.419,.0995],[.419,1.029],[-.419,1.029]]);mesh(base,'Fixed enclosed lower front return','cabinet',extr(returnOutline,.022),'return',[0,0,.331]);
 box(base,'Fixed enclosed lower rear return','service',[0,.566,-.362],[.838,.926,.024],'return');
 for(const z of [-.35,.32])box(base,'Fixed hood-support transverse frame '+z,'cabinet',[0,1.027,z],[.881,.040,.048],'edge');
 for(const x of [-.417,.417])box(base,'Fixed hood-support side frame '+x,'cabinet',[x,1.027,-.013],[.040,.040,.673],'edge');
 // Lower main cover with actual finite floor-clearance notch.
 const frontPoly=[[-.372,.060],[-.276,.060],[-.245,.108],[.245,.108],[.276,.060],[.372,.060],[.372,.833],[-.372,.833]];
 mesh(lower,'Observed pale lower front door with true recessed foot notch','cabinet',extr(polygon(frontPoly),.016),'ivory',[0,0,.349]);
 box(lower,'Recessed dark foot-notch backing','base',[0,.07225,.325],[.560,.0755,.016],'black');
 // Shallow folded cheeks: fixed smooth exterior, real corners.
 for(const x of [-1,1]){
  round(lower,'Observed fixed pale front cheek '+x,'cabinet',[x*.413,.550,.352],[.078,.980,.026],'ivory',.014);
  box(lower,'Fixed pale flank return '+x,'cabinet',[x*.447,.560,-.01975],[.016,.973,.7175],'ivory');
  box(lower,'Fixed rear pale corner return '+x,'service',[x*.413,.556,-.388],[.084,.982,.019],'ivory');
 }
 // Right flank has true rectangular blind recess, not a painted hole;
 // inferred left side remains plain except the underlying common skin.
 // Replace the right side plain skin with a real aperture in outer face.
 const side=lower.children.find(o=>o.name==='Fixed pale flank return 1');lower.remove(side);owners.delete(side);side.geometry.dispose();
 const sy=.56,sz=-.01975,sideShape=rr(.7175,.973,.007);
 const ventW=.290,ventH=.064,ventZ=.045,ventY=.697;
 const hole=rr(ventW,ventH,.009);const holePts=hole.getPoints(8).map(v=>point(v.x+(sz-ventZ),v.y+(ventY-sy)));sideShape.holes.push(new T.Path(holePts.reverse()));
 const sg=extr(sideShape,.016);sg.rotateY(Math.PI/2);
 mesh(lower,'Observed right pale side panel with genuine recessed opening','service',sg,'ivory',[.447,sy,sz]);
 // Local +X points outside; blind backing sits inward of the outer face.
 const recess=round(lower,'Observed dark blind right flank inset','service',[.436,ventY,ventZ],[ventW+.008,ventH+.008,.006],'black',.009);recess.rotation.y=Math.PI/2;
 const rear=round(lower,'Illustrative closed rear pale skin','service',[0,.550,-.386],[.744,.976,.017],'ivory',.009);
 for(const x of [-.329,.329])for(const y of [.11,.99])bolt(lower,'Generic fixed rear captive closure '+x+' '+y,'service',[x,y,-.396], 'z',.005,.003,'edge');
 round(lower,'Observed broad cobalt front fascia band','cabinet',[0,.940,.350],[.744,.209,.020],'deepblue',.004);
 box(lower,'Thin stationary divider between blue band and pale lower door','cabinet',[0,.8345,.349],[.744,.003,.016],'dark');
 plaque(lower,'Observed LPKF lower front identity','identity',[0,.333,.3571],.288,.086,['LPKF'],'#174778');
 plaque(lower,'Observed front R4 candidate designation','identity',[.315,.802,.3571],.072,.036,['R4'],'#262925');
 // Solid side cheeks are swept actual curved profiles, not a cube
 // behind a fake window. Generic closed rear and roof close the volume.
 const cheek2=[...curve.map(([y,z])=>[-z,y]),[.386,1.490],[.3975,1.455],[.3975,1.047],[-.365,1.047]];
 for(const x of [-1,1]){
  const geo=extr(polygon(cheek2),.090);geo.rotateY(Math.PI/2);
  mesh(hood,'Observed molded pale hood side cheek '+x,'hood',geo,'ivory',[x*.410,0,0]);
 }
 box(hood,'Fixed illustrative pale sealed roof deck','hood',[0,1.482,-.13675],[.730,.016,.5215],'ivory');
 box(hood,'Fixed illustrative pale upper rear sealed skin','service',[0,1.2605,-.389],[.730,.427,.017],'ivory');
 box(hood,'Fixed hood underside dark deck return','hood',[0,1.052,.0075],[.730,.010,.697],'edge');
 // Front charcoal rails have a real stepped aperture. The black left/right
 // members and top/bottom members meet edge-to-edge in common coordinates.
 const xL=-.365,xR=.365,ax=-.295,bx=.295,bot=.245,top=shoulder;
 const xmid=[ax,-.045,.035,bx];
 const strip=(n,o,xs,lo,hi,d0,d1,m)=>mesh(hood,n,o,stripGeometry(xs,lo,hi,d0,d1),m);
 strip('Observed charcoal hood left edge','hood',[xL,ax],()=>0,()=>1,0,.009,'dark');
 strip('Observed charcoal hood right edge','hood',[bx,xR],()=>0,()=>1,0,.009,'dark');
 strip('Observed charcoal hood lower cross rail','hood',xmid,()=>0,()=>bot,0,.009,'dark');
 strip('Observed charcoal hood asymmetric upper cross rail','hood',xmid,top,()=>1,0,.009,'dark');
 // Four real amber-edge gasket strips share exact aperture coordinates.
 const gx=-.285,gy=.285,gb=.260,gt=x=>shoulder(x)-.015;
 strip('Seated dark amber glazing seal left','glazing',[ax,gx],()=>bot,top,.002,.009,'amberEdge');
 strip('Seated dark amber glazing seal right','glazing',[gy,bx],()=>bot,top,.002,.009,'amberEdge');
 strip('Seated dark amber glazing seal lower','glazing',[gx,-.045,.035,gy],()=>bot,()=>gb,.002,.009,'amberEdge');
 strip('Seated dark amber glazing seal upper','glazing',[gx,-.045,.035,gy],gt,top,.002,.009,'amberEdge');
 strip('Observed inert opaque amber documentary pane','glazing',[gx,-.045,.035,gy],()=>gb,gt,.004,.009,'amber');
 // Visible model lettering is an exterior documentary relief on the
 // opaque pane, not a recreated machine interior. Place on exact curve.
 const [ly,lz]=profile(.532),[uy,uz]=profile(.55),ang=Math.atan2(lz-uz,uy-ly);
 plaque(hood,'Observed R4 identification behind tinted appearance','identity',[.055,ly,lz-.0035],.121,.052,['R4'],'#382a20',[-ang,0,0]);
 // The source manufacturer title sits on the upper left black header.
 const [ty,tz]=profile(.937),[vy,vz]=profile(.950),aTitle=Math.atan2(tz-vz,vy-ty);
 plaque(hood,'Observed upper ProtoLaser identity','identity',[-.166,ty,tz+.0008],.282,.027,['LPKF ProtoLaser'],'#ece8dc',[-aTitle,0,0]);
 // Source visible full blue pull with actual two seated supports, fixed.
 for(const x of [-.245,.245])round(hood,'Fixed cobalt pull seated mount '+x,'handle',[x,1.095,.3635],[.064,.026,.005],'deepblue',.008);
 const handle=new T.CapsuleGeometry(.0175,.617,8,48);handle.rotateZ(Math.PI/2);
 mesh(hood,'Observed long blue passive hood pull','handle',handle,'blue',[0,1.095,.380]);
 // Entirely passive static source relief. All axial layers meet.
 const cx=-.414;
 cyl(controls,'Observed yellow circular passive stop surround','controls',[cx,.979,.369],.030,.008,'yellow','z');
 cyl(controls,'Observed red capped passive stop stem','controls',[cx,.979,.37775],.016,.0095,'red','z');
 round(controls,'Observed inert red mushroom cap','controls',[cx,.979,.390],[.048,.044,.015],'red',.015);
 round(controls,'Observed blue vertical passive two-button pod','controls',[cx,.896,.3715],[.043,.090,.013],'deepblue',.018);
 for(const [i,y] of [.917,.874].entries()){
  ann(controls,'Passive button bezel '+i,'controls',[cx,y,.380],.013,.009,.004,'steel','z');
  cyl(controls,'Unpowered passive button face '+i,'controls',[cx,y,.3805],.009,.005,i===0?'ivory':'red','z');
 }
 // Unlit layered silhouette of the observed right-rear beacon.
 const bx0=.321,bz0=-.103;
 cyl(beacon,'Observed beacon roof mounting flange','beacon',[bx0,1.496,bz0],.041,.012,'steel');
 cyl(beacon,'Passive dark tower lower base','beacon',[bx0,1.511,bz0],.024,.018,'dark');
 cyl(beacon,'Passive dark lower clear-look tower segment','beacon',[bx0,1.544,bz0],.022,.048,'window');
 cyl(beacon,'Passive green unpowered indicator band','beacon',[bx0,1.578,bz0],.022,.020,'green');
 cyl(beacon,'Passive dark upper clear-look tower segment','beacon',[bx0,1.615,bz0],.022,.054,'window');
 cyl(beacon,'Passive beacon top cap','beacon',[bx0,1.646,bz0],.022,.008,'steel');
 // Separate original authorial archive concept rebuilt in higher detail;
 // immutable source charts and exact original solver, no connection.
 round(stand,'Detached weighted archive stand foot','stand',[0,.042,.018],[.465,.060,.315],'dark',.018);
 // Foot above is planar XY round; real base depth extends ±.1575.
 for(const x of [-.18,.18])for(const z of [-.10,.13])cyl(stand,'Detached stand rubber support '+x+' '+z,'stand',[x,.006,z],.023,.012,'rubber');
 round(stand,'Detached stand upright floor mount','stand',[0,.093,.02],[.129,.042,.097],'edge',.006);
 box(stand,'Detached standing monitor column','stand',[0,.517,.02],[.072,.806,.074],'edge');
 for(const x of [-.0385,.0385])box(stand,'Detached column side trim '+x,'stand',[x,.517,.02],[.005,.806,.061],'steel');
 box(stand,'Detached fixed monitor mounting plate','stand',[0,.923,.0805],[.178,.097,.047],'edge');
 for(const x of [-.066,.066])for(const y of [.89,.956])bolt(stand,'Detached mount captive screw '+x+' '+y,'stand',[x,y,.1025],'z',.004,.003,'steel');
 round(stand,'Detached monitor cabinet','stand',[0,1.045,.130],[.436,.342,.052],'dark',.015);
 round(stand,'Detached monitor recessed bezel','stand',[0,1.045,.161],[.398,.292,.010],'black',.012);
 box(stand,'One same immutable printed chart surface backing','chart',[0,1.033,.168],[.324,.216,.004],'paper','next');
 const chartBars=[];const pw=.324/54,ph=.216/36;
 for(const [i,c] of fixture.charts.entries()){
  const rows=c.rows.filter(q=>q[1]);const width=rows[0][1]*pw,height=rows.length*ph;
  chartBars.push(box(stand,'Source fixed printed ink bar '+c.id,'chart',[0,1.033,.1703],[width,height,.0006],'ink','next'));
 }
 for(const x of [-.167,.167])box(stand,'Detached seated saved-row marker guide '+x,'chart',[x,1.033,.1687],[.010,.218,.0054],'edge');
 const marker=box(stand,'Same passive saved-row marker across the chart','chart',[0,1.033,.172],[.344,.0018,.0012],'marker','next');
 plaque(stand,'Detached archive heading','stand',[0,1.1785,.1662],.330,.024,['PRINTED CHARTS'],'#e8e4d7');
 plaque(stand,'Detached authorial exhibit limit','stand',[0,.911,.1662],.310,.022,['SYNTHETIC / NOT LPKF'],'#e8e4d7');
 plaque(stand,'Detached stand lower label','stand',[0,.321,.0575],.059,.112,['DRY','VIEW'],'#e8e4d7');
 const lamp=cyl(stand,'Detached passive monitor status relief','stand',[.177,.908,.1675],.006,.003,'green','z');
 const state={...REST};
 function displayPose(p){if(!validPose(p))throw Error('Invalid detached documentary chart state');Object.assign(state,p);chartBars.forEach((b,i)=>b.visible=i===p.display);marker.position.y=1.033+.108-(p.row+.5)*ph;root.updateMatrixWorld(true);return state}
 function paintLabels(painter=null){
  for(const z of labels){const spec=z.userData.documentaryLabel;if(painter){const r=painter(spec,z.name);z.material.map=r;z.material.needsUpdate=true;continue}
   if(typeof document==='undefined')continue;
   const c=document.createElement('canvas'),W=Math.max(360,Math.round(spec.w*3600)),H=Math.max(80,Math.round(W*spec.h/spec.w));c.width=W;c.height=H;const ctx=c.getContext('2d');ctx.clearRect(0,0,W,H);ctx.fillStyle=spec.ink;ctx.textAlign='center';ctx.textBaseline='middle';let size=Math.floor(H/(spec.lines.length*1.30));ctx.font='700 '+size+'px "Twentieth Century"';while(spec.lines.some(t=>ctx.measureText(t).width>.92*W)){size--;ctx.font='700 '+size+'px "Twentieth Century"'}spec.lines.forEach((t,i)=>ctx.fillText(t,W/2,H*(i+.5)/spec.lines.length));const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;z.material.map=map;z.material.needsUpdate=true
  }
 }
 displayPose(REST);if(paint)paintLabels(paint);
 return {root,owners,glazing,labels,parts:{base,lower,hood,controls,beacon,stand,chartBars,marker},state,displayPose,paint:paintLabels}
}
export function pickVisible(ray,active){return ray.intersectObject(active,true).find(h=>{const o=h.object;if(!o.isMesh||o.userData.documentaryLabel)return false;for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===active)return true}return false})??null}

// The exact source article, frame, canvas, floating label and current
// control roster must remain in the captured document and ancestor chain.
export const CONTROL_TAGS=Object.freeze({asset:'SELECT',labels:'INPUT',chart:'BUTTON',row:'INPUT',reset:'BUTTON',views:'DIV',status:'P',part:'P',result:'P'});
const id=k=>'r4-doc-'+k;
const connected=(d,o,tag)=>!!o&&o.tagName===tag&&o.ownerDocument===d&&o.isConnected&&o.getRootNode()===d;
export function currentPhysicalOwner(d,root,parent,section,frame,cv,label){
 return connected(d,root,'ARTICLE')&&connected(d,parent,parent?.tagName)&&connected(d,section,'SECTION')&&connected(d,frame,'DIV')&&connected(d,cv,'CANVAS')&&connected(d,label,'SPAN')&&root===d.getElementById(id('root'))&&frame===d.getElementById(id('frame'))&&cv===d.getElementById(id('canvas'))&&label===d.getElementById(id('label'))&&root.parentElement===parent&&section.parentElement===root&&frame.parentElement===section&&cv.parentElement===frame&&label.parentElement===frame
}
export function currentStationControls(d,root,section,records,buttons){
 if(!records||!Array.isArray(buttons)||Object.keys(records).length!==Object.keys(CONTROL_TAGS).length||!Object.entries(CONTROL_TAGS).every(([k,tag])=>connected(d,records[k],tag)&&records[k]===d.getElementById(id(k))&&section.contains(records[k])&&root.contains(records[k])))return false;
 if(records.labels.type!=='checkbox'||records.row.type!=='range'||records.asset.multiple)return false;
 return records.views.children.length===buttons.length&&buttons.length===Object.keys(views).length&&buttons.every((b,i)=>connected(d,b,'BUTTON')&&b===records.views.children[i]&&b.parentElement===records.views&&b.dataset.view===Object.keys(views)[i])
}
export function currentPhysicalControl(d,root,records,buttons,o){
 if(!o||!root?.contains(o))return false;
 return Object.keys(CONTROL_TAGS).some(k=>['asset','labels','chart','row','reset'].includes(k)&&records[k]===o&&d.getElementById(id(k))===o&&connected(d,o,CONTROL_TAGS[k]))||buttons.includes(o)&&o.parentElement===records.views&&connected(d,o,'BUTTON')&&Object.hasOwn(views,o.dataset.view)
}
