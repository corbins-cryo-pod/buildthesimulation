import * as T from 'three';
export const SOURCE=Object.freeze({
 maker:'https://s3-alliance.com/wp-content/uploads/2017/04/POLI-500-n-POLI-762_Introduction-short120528.pdf#page=2',
 productPhoto:'https://s3-alliance.co.uk/wp-content/uploads/2017/04/GnP-Poli-500.jpg',
 facility:'https://purdue.atlassian.net/wiki/spaces/BNCWiki/pages/735379461/G%2BP%2BTechnology%2BPOLI-500%2BChemical%2BMechanical%2BPolishing%2BSystem',
 distributor:'https://s3-alliance.co.uk/products/rd-cmp-poli-500/',
 alternate:'https://cnm2.ucdavis.edu/equipment/gp-poli-500-chemical-mechanical-polisher',
 alternate2:'https://ims-chips.de/en/rd/machines-and-processes/cmp/'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-09/poli500.glb',bytes:654552,sha:'f163b316e821c23435200dda6aa0af7216c2683d056ced56e63309efe55aa74b'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-09.glb.gz',bytes:24581,sha:'0b663f35ae717a17a7e1017b8100ab1dc884802dc73aa0665bbc9a23d34a7f6f',rawBytes:54148,rawSha:'c8399efda23040963d3e8da53b4a6342b789b4a5a2d615a88ac8761aa8262dbd'})
});
export const nominal=Object.freeze([1.100,1.880,1.150]),maxDoor=82*Math.PI/180,zero=Object.freeze({door:0});
export const descriptions=Object.freeze({
 cabinet:'Manufacturer POLI-500 AC photo: warm cream tall enclosure, fixed lower double access panels, top fascia and casters. Nominal 1100 × 1150 × 1880 mm enclosure. Rear surfaces and concealed structure inferred, not measured.',
 doors:'Exact manufacturer photograph shows two outward-hinged clear access panels. Only the paired dry viewing guard pose is illustrated; hinge joints, opening angle, rebates and transparent insert dimensions are inferred. No interlock, real access procedure or machine command.',
 controls:'Original AC photograph shows model badge, dark rectangular upper-right display and right-hand green/red controls. All physical controls are passive unpowered shapes; no live readings.',
 bowl:'Observed pale deck and circular recessed polished bowl surround. Dry inert enclosed lower pan is illustrative and has no drainage or utilities.',
 platen:'Manufacturer brochure specifies 508 mm platen. The photographed stationary circular pale surface, metallic rim and supported dry plate are shown, not a real contact surface, abrasive or usable process model.',
 head:'Observed black vertical head, metal collars, pale lower body, dark support and bolted mounting plate. Dummy fixed head has explicit noncontact clearance from stationary platen, with no actual rotation, pressure or equipment mechanism.',
 arm:'Observed pale transverse arm and circular relief at left. Fixed and inert; no actuation or process motion.',
 fixtures:'Observed chamber backplate, passive gauge/window silhouettes and overhead lamp. Hidden internals, actual utilities, readings and control states intentionally absent.',
 cable:'Observed two corrugated gray exterior jacket forms between head and right deck. Passive capped solids, no current, services or process connectivity.',
 rear:'Back and side panel divisions are inferred from family enclosure and original donor. No actual installed service routing or rear measured configuration claimed.',
 identity:'Neutral documentary identity and unpowered witness labels, not operational instructions.'
});
export const views=Object.freeze({
 overview:{t:[.16,.94,.01],d:[1.7,.78,3.0],span:2.70},
 front:{t:[.16,.94,0],d:[0,.09,3.5],span:2.48},
 side:{t:[0,.94,0],d:[-3.2,.28,.04],span:2.45},
 rear:{t:[.10,.94,0],d:[-1.55,.4,-3.0],span:2.68},
 controls:{t:[.05,1.74,.50],d:[.07,.25,2.4],span:1.20},
 guards:{t:[0,1.28,.54],d:[-.20,.34,2.5],span:1.25},
 chamber:{t:[0,1.20,.03],d:[.12,.34,2.2],span:1.15},
 platen:{t:[0,.99,.105],d:[.16,1.25,1.75],span:.94},
 head:{t:[.12,1.30,.035],d:[-.40,.18,1.75],span:.86},
 arm:{t:[-.29,1.08,.13],d:[-.40,1.1,1.5],span:.92},
 lower:{t:[0,.45,.53],d:[.28,.18,1.9],span:1.25},
 rearDetail:{t:[0,.75,-.54],d:[.23,.28,-2.0],span:1.55}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const mm=x=>x/1000,vec=a=>a.map(mm),mat=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const mats={
 cream:mat(0xd3ceba,.11,.58),warm:mat(0xc3bda6,.14,.58),inside:mat(0xe0ded4,.08,.56),edge:mat(0x8b8e84,.62,.39),steel:mat(0x9a9e99,.73,.38),polish:mat(0xc6cbc5,.84,.27),
 dark:mat(0x2f3330,.14,.52),black:mat(0x101615,.05,.60),rubber:mat(0x141716,0,.83),screen:mat(0x222d2e,.03,.65),red:mat(0xb82b1e,.04,.46),green:mat(0x35694e,.03,.53),amber:mat(0xca8e30,.05,.54),yellow:mat(0xd6b038,.06,.53),pale:mat(0xdedbce,.06,.58),pad:mat(0xd1cbb8,.02,.82),jacket:mat(0x69726f,.19,.62),glass:new T.MeshStandardMaterial({color:0xb8d0cc,metalness:0,roughness:.15,transparent:true,opacity:.22,depthWrite:false,side:T.DoubleSide})
};
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function circle(r,n=96,rev=false){const p=new T.Path();for(let i=0;i<n;i++){const t=(rev?-1:1)*2*Math.PI*i/n,x=r*Math.cos(t),y=r*Math.sin(t);i?p.lineTo(x,y):p.moveTo(x,y)}p.closePath();return p}
function extrusion(s,d,axis='z'){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);g.scale(.001,.001,.001);return g}
function hole(s,h,x=0,y=0){const pts=h.getPoints().map(p=>new T.Vector2(p.x+x,p.y+y));const p=new T.Path(pts);p.closePath();s.holes.push(p)}
function jacket(points,r,amp,turns=26,segments=208,sides=12){const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...vec(p)))),f=c.computeFrenetFrames(segments,false),pos=[],idx=[];
 for(let i=0;i<=segments;i++){const t=i/segments,q=c.getPointAt(t),n=f.normals[i],b=f.binormals[i],rad=mm(r+amp*(.5+.5*Math.cos(2*Math.PI*turns*t)));for(let j=0;j<sides;j++){const a=2*Math.PI*j/sides;pos.push(...q.clone().addScaledVector(n,rad*Math.cos(a)).addScaledVector(b,rad*Math.sin(a)).toArray())}}
 for(let i=0;i<segments;i++)for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides,c1=(i+1)*sides+j,d=(i+1)*sides+(j+1)%sides;idx.push(a,b,c1,b,d,c1)}
 for(const i of [0,segments]){const o=pos.length/3;pos.push(...c.getPointAt(i/segments).toArray());for(let j=0;j<sides;j++){const a=i*sides+j,b=i*sides+(j+1)%sides;i?idx.push(o,a,b):idx.push(o,b,a)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function createPhysical(){
 const root=new T.Group();root.name='G&P POLI-500 AC photo-informed dry documentary reconstruction';const owners=new Map(),labels=[],glazing=new Set();
 const add=(p,o,n,k,a,action=null)=>{o.name=n;o.position.fromArray(vec(a));o.userData.owner=k;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,k);if(o.material.transparent)glazing.add(o)}return o};
 const group=(n,p=root,a=[0,0,0])=>add(p,new T.Group(),n,null,a);
 const mesh=(p,n,k,g,m,a,act=null)=>add(p,new T.Mesh(g,mats[m]||m),n,k,a,act);
 const box=(p,n,k,a,d,m,act=null)=>mesh(p,n,k,new T.BoxGeometry(...vec(d)),m,a,act);
 const round=(p,n,k,a,d,m,r=3,axis='z',act=null)=>mesh(p,n,k,extrusion(rr(d[0],d[1],r),d[2],axis),m,a,act);
 const cyl=(p,n,k,a,r,h,m,axis='y',act=null,N=72)=>{const g=new T.CylinderGeometry(mm(r),mm(r),mm(h),N);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(p,n,k,g,m,a,act)};
 const ann=(p,n,k,a,ro,ri,h,m,axis='y',act=null,N=96)=>{const s=new T.Shape(circle(ro,N).getPoints());s.holes.push(circle(ri,N,true));return mesh(p,n,k,extrusion(s,h,axis),m,a,act)};
 const bar=(p,n,k,a,b,r,m,act=null)=>{const v=new T.Vector3(...vec(a)),w=new T.Vector3(...vec(b)),d=w.clone().sub(v),o=cyl(p,n,k,v.clone().add(w).multiplyScalar(500).toArray(),r,d.length()*1000,m,'y',act,32);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o};
 const plaque=(p,n,k,a,w,h,lines,ink='#e7e2d4',rot=0)=>{const z=mesh(p,n,k,new T.PlaneGeometry(mm(w),mm(h)),new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}),a);z.rotation.y=rot;z.userData.documentaryLabel={w:mm(w),h:mm(h),lines,ink,background:null};labels.push(z);return z};
 const bolt=(p,n,k,a,r=4,h=3,axis='z',m='edge')=>cyl(p,n,k,a,r,h,m,axis,null,24);
 const base=group('Fixed warm cream cabinet chassis'),lower=group('Stationary opaque lower service panels'),upper=group('Fixed upper enclosure and header'),rear=group('Inferred closed rear skin'),console=group('Observed passive AC control fascia'),bay=group('Inert visible chamber and pan'),platen=group('Stationary exact nominal circular platen'),head=group('Stationary capped dummy head assembly'),arm=group('Fixed pale arm silhouette'),fixtures=group('Observed inert internal panel relief'),leads=group('Capped corrugated passive jacket pair'),left=group('Left rigid dry inspection guard',root,[-530,1280,556]),right=group('Right rigid dry inspection guard',root,[530,1280,556]);
 // Four physically grounded casters with real annular wheels, seated upper plates and captive axle.
 box(base,'Lower seated rectangular structural slab','cabinet',[0,103,0],[1060,30,1110],'edge');
 for(const x of [-440,440])for(const z of [-460,460]){
  const c=group('Passive caster '+x+' '+z,base,[x,0,z]);
  box(c,'Seated caster upper mount '+x+' '+z,'cabinet',[0,82,0],[88,12,84],'steel');
  cyl(c,'Fixed caster swivel relief '+x+' '+z,'cabinet',[0,72,0],24,8,'edge');
  box(c,'Caster bridge plate '+x+' '+z,'cabinet',[0,65,0],[64,6,56],'steel');
  ann(c,'Annular dark caster tread '+x+' '+z,'cabinet',[0,36,0],36,25,36,'rubber','x');
  ann(c,'Wheel seated metal hub '+x+' '+z,'cabinet',[0,36,0],25,7.2,36,'edge','x');
  for(const s of [-1,1]){
   const a=rr(54,46,4);hole(a,circle(7.4,48),0,-7);
   mesh(c,'Actual caster fork cheek '+x+' '+z+' '+s,'cabinet',extrusion(a,6,'x'),'steel',[s*24,43,0]);
   cyl(c,'Captive end of passive axle '+x+' '+z+' '+s,'cabinet',[s*28.5,36,0],10,3,'edge','x');
  }
  cyl(c,'Stationary caster axle '+x+' '+z,'cabinet',[0,36,0],7,57,'steel','x');
 }
 // Lower enclosure has actual grounded frame; hidden services not authored.
 for(const x of [-512,512])for(const z of [-525,525])box(base,'Seated lower frame post '+x+' '+z,'cabinet',[x,501.5,z],[36,767,38],'edge');
 for(const x of [-540,540])box(base,'Fixed lower side sheet '+x,'cabinet',[x,501.5,0],[20,767,1110],'cream');
 box(base,'Fixed front lower stationary backing','cabinet',[0,501.5,538],[1060,767,20],'warm');
 box(base,'Fixed lower rear pale closing panel','rear',[0,501.5,-565],[1060,767,20],'cream');
 box(base,'Fixed front sill below chamber','cabinet',[0,850,553],[1060,70,30],'cream');
 for(const s of [-1,1]){
  const x=s*248;
  round(lower,'Observed stationary lower service face '+s,'cabinet',[x,480,555],[480,610,14],'cream',5);
  const gx=s*76;
  round(lower,'Lower recessed passive handle surround '+s,'cabinet',[gx,470,564],[28,68,4],'edge',3);
  round(lower,'Lower inactive dark handle inset '+s,'cabinet',[gx,470,567],[19,50,2],'dark',2);
  round(lower,'Lower handle grip relief '+s,'cabinet',[gx,465,569],[12,28,2],'steel',2);
 }
 for(const x of [-507,0,507])for(const y of [132,815])bolt(lower,'Visible lower cabinet captive screw '+x+' '+y,'cabinet',[x,y,550],4,4);
 // Full internally bounded enclosure, roof and side skins true butt joints.
 for(const x of [-511,511])for(const z of [-525,510])box(upper,'Fixed seated upper enclosure post '+x+' '+z,'cabinet',[x,1373.5,z],[38,977,38],'edge');
 for(const x of [-540,540])box(upper,'Fixed upper cream side cover '+x,'cabinet',[x,1373.5,-7],[20,977,1096],'cream');
 box(upper,'Cream roof cover nominal upper datum','cabinet',[0,1871,0],[1100,18,1150],'cream');
 box(rear,'Opaque upper inferred rear cover','rear',[0,1373.5,-565],[1060,977,20],'cream');
 box(upper,'Opaque stationary chamber ceiling','fixtures',[0,1618,-4],[1060,17,1084],'inside');
 box(upper,'Upper fixed front header body','cabinet',[0,1740,538],[1060,227,26],'cream');
 for(const x of [-515,515])box(upper,'Fixed front vertical aperture jamb '+x,'cabinet',[x,1268.5,525],[30,699,30],'cream');
 box(upper,'Fixed lower guard sill above chamber deck','cabinet',[0,934,535],[1060,34,24],'cream');
 for(const x of [-530,530])for(const y of [954,1600,1845])bolt(upper,'Upper outer captive fastener '+x+' '+y,'cabinet',[x,y,y===1845?550:542],4,3);
 // Header badge and physically seated stepped passive display.
 round(console,'Observed rectangular cream model badge','identity',[-268,1751,553],[320,92,4],'pale',2);
 box(console,'Observed amber model badge accent','identity',[-413,1751,556],[24,82,2],'amber');
 box(console,'Observed dark model badge base stripe','identity',[-268,1715,556],[270,14,2],'dark');
 plaque(console,'AC source model identity','identity',[-255,1767,556.1],274,42,['G&P TECHNOLOGY','POLI-500 AC'],'#332a25');
 const screenX=248,screenY=1746;
 const back=rr(220,152,5);hole(back,rr(188,120,3));
 mesh(console,'Observed black display rear stepped bezel','controls',extrusion(back,12),'black',[screenX,screenY,557]);
 const face=rr(220,152,5);hole(face,rr(182,114,2.5));
 mesh(console,'Observed black front screen aperture','controls',extrusion(face,4),'black',[screenX,screenY,565]);
 round(console,'Grounded inert display backing','controls',[screenX,screenY,553],[186,118,4],'dark',3);
 round(console,'Blank passive display insert','controls',[screenX,screenY,559],[186,118,8],'screen',3);
 plaque(console,'Passive dry display words','identity',[screenX,screenY,563.2],172,48,['DRY VIEW','NO LIVE READINGS'],'#acbdbb');
 for(const [j,x,y,cl]of [[0,413,1789,'green'],[1,470,1789,'green'],[2,413,1738,'green']]){
  cyl(console,'Passive round seated indicator collar '+j,'controls',[x,y,555],15,8,'edge','z');
  cyl(console,'Unpowered indicator face '+j,'controls',[x,y,562],11,6,cl,'z');
 }
 cyl(console,'Seated yellow collar of passive red control','controls',[414,1686,555],25,8,'yellow','z');
 cyl(console,'Observed unpowered red mushroom cap','controls',[414,1686,568],20,18,'red','z');
 for(const x of [-510,0,510])bolt(console,'Header captive screw '+x,'controls',[x,1842,552],4,3);
 // Front guard assemblies. Each stepped rebate has a glass pane entirely clear radially,
 // actual positive retaining shoulders at its axial faces and mechanically seated handle legs.
 for(const [p,s]of [[left,1],[right,-1]]){
  const label=s===1?'Left':'Right',cx=s*269;
  const a=rr(508,652,9);hole(a,rr(426,566,10));
  mesh(p,label+' front guard with true rectangular aperture','doors',extrusion(a,7),'cream',[cx,0,6.5],'door');
  const b=rr(508,652,9);hole(b,rr(438,578,11));
  mesh(p,label+' rear guard with larger true glazing rebate','doors',extrusion(b,13),'cream',[cx,0,-3.5],'door');
  round(p,label+' transparent inspection pane','doors',[cx,0,0],[434,574,6],'glass',10);
  const l=rr(438,578,11);hole(l,rr(422,562,9));
  mesh(p,label+' rear glazing retaining lip','doors',extrusion(l,5),'edge',[cx,0,-5.5],'door');
  const x=s*505;
  for(const y of [-52,52]){box(p,label+' seated handle mount '+y,'doors',[x,y,13],[16,22,6],'edge','door');bar(p,label+' handle return '+y,'doors',[x,y,16],[x,y,29],6,'steel','door')}
  bar(p,label+' vertical passive inner guard grip','doors',[x,-52,29],[x,52,29],6,'steel','door');
  for(const y of [-230,230]){
   ann(p,label+' moving hollow guard sleeve '+y,'doors',[0,y,0],11,6.6,50,'steel','y','door');
   box(p,label+' moving hinge leaf with clear bore '+y,'doors',[s*14,y,0],[14,44,8],'edge','door');
  }
 }
 // Fixed leaf and real stationary pin outside the aperture. Moving sleeves are axially
 // separated from two fixed segments at each hinge; leafs do not intersect pin bore.
 for(const x of [-530,530]){
  const d=x<0?-1:1;
  cyl(upper,'Fixed continuous guard hinge axle '+x,'doors',[x,1280,556],6,610,'steel','y');
  for(const y of [1010,1165,1395,1550]){
   ann(upper,'Fixed hollow guard bearing sleeve '+x+' '+y,'doors',[x,y,556],11,6.6,24,'edge','y');
   box(upper,'Fixed bearing leaf seated to jamb '+x+' '+y,'doors',[x+d*14,y,547],[14,22,24],'steel');
  }
  for(const y of [971,1589])cyl(upper,'Captive hinge axle end '+x+' '+y,'doors',[x,y,556],9,8,'edge','y');
 }
 // True deck opening and physically closed non-working bowl, including a lower support
 // bridge that is attached to the cabinet side rails. No fluid paths or internal drive.
 for(const x of [-509,509])box(bay,'Fixed supporting chamber deck side seat '+x,'cabinet',[x,894,0],[42,18,1110],'edge');
 for(const z of [-405,405])box(bay,'Fixed underside chamber support bridge '+z,'cabinet',[0,861,z],[1060,34,65],'steel');
 box(bay,'Fixed lower blind chamber pan support','bowl',[0,830,0],[1060,18,892],'inside');
 const deck=rr(1060,1110,7);hole(deck,circle(335,128),0,-105);
 mesh(bay,'Observed pale deck with true circular recess','bowl',extrusion(deck,24,'y'),'inside',[0,906,0]);
 ann(bay,'True inert bowl sidewall','bowl',[0,878.5,105],335,322,79,'warm','y',null,128);
 cyl(bay,'Fixed opaque dry bowl bottom','bowl',[0,844,105],322,10,'inside','y',null,128);
 ann(bay,'Visible seated polished circular bowl lip','bowl',[0,925,105],343,322,14,'polish','y',null,128);
 ann(bay,'Passive thin dark bowl edge seal','bowl',[0,933,105],333,328,2,'rubber','y',null,128);
 // Visible fixed chamber rear lining. All dimensions beyond OEM nominal are inferred.
 box(bay,'Chamber rear wall closing blind visible space','fixtures',[0,1269,-526],[1060,698,18],'inside');
 for(const x of [-521,521])box(bay,'Chamber internal pale side liner '+x,'fixtures',[x,1269,0],[18,698,1034],'inside');
 // The known nominal 508 mm single plated circular face with distinct seated axial layers.
 cyl(platen,'Stationary inferred broad support pedestal','platen',[0,890,105],100,82,'edge');
 cyl(platen,'Stationary nominal 508 mm metal platen base','platen',[0,943,105],254,24,'polish','y',null,128);
 cyl(platen,'Stationary pale circular inert platen face','platen',[0,958,105],246,6,'pad','y',null,128);
 ann(platen,'True narrow metal platen outer seating rim','platen',[0,958,105],254,247,6,'steel','y',null,128);
 for(let j=0;j<18;j++){const t=2*Math.PI*j/18;bolt(platen,'Visible fixed platen rim fastener '+j,'platen',[250*Math.cos(t),961,105+250*Math.sin(t)],2.2,2,'y','edge')}
 // Backplate and visibly stationary head support. No hidden powered assembly modeled.
 box(head,'Observed rear broad metal bolted mounting plate','head',[78,1337,-505],[610,430,24],'steel');
 for(const x of [-180,85,340])for(const y of [1160,1280,1450,1520])bolt(head,'Rear plate visible captive bolt '+x+' '+y,'head',[x,y,-491],5,4,'z','edge');
 for(const x of [28,222])box(head,'Fixed head rear bracket upright '+x,'head',[x,1386,-435],[32,340,116],'edge');
 box(head,'Fixed broad supported head rear reach','head',[125,1484,-222],[230,62,414],'steel');
 box(head,'Fixed seated end support plate','head',[125,1426,-34],[230,60,120],'steel');
 round(head,'Observed black vertical capped head enclosure','head',[125,1455,35],[166,176,128],'black',9);
 for(const s of [-1,1])for(let j=0;j<9;j++)box(head,'Black motor-like passive housing rib '+s+' '+j,'head',[125+s*85,1384+j*17,36],[6,9,112],'dark');
 cyl(head,'Seated dark upper capped head cylinder','head',[125,1353.5,35],65,27,'dark');
 cyl(head,'Observed silver neck cylinder','head',[125,1296,35],58,88,'polish');
 round(head,'Black fixed mechanical support body','head',[125,1182.5,35],[150,145,136],'dark',5);
 for(const x of [65,185])for(const y of [1123,1242])bolt(head,'Passive lower head visible captive bolt '+x+' '+y,'head',[x,y,104.5],5,3);
 round(head,'Head neutral safety badge backing','identity',[125,1182.5,104],[75,44,2],'pale',2);
 plaque(head,'Head documentary identity','identity',[125,1182.5,105.2],69,34,['FIXED','DRY HEAD'],'#302c28');
 cyl(head,'Observed pale lower capped head body','head',[125,1095,35],76,30,'pale');
 cyl(head,'Visible fixed silver upper head collar','head',[125,1072,35],82,16,'polish');
 cyl(head,'Seated stationary lower head headplate','head',[125,1050,35],109,28,'steel');
 cyl(head,'Observed fixed lower broad head rim','head',[125,1028,35],111,16,'polish');
 cyl(head,'Inert opaque head bottom cap','head',[125,1014,35],103,12,'dark');
 for(let j=0;j<12;j++){const t=2*Math.PI*j/12;bolt(head,'Stationary captive head ring bolt '+j,'head',[102*Math.cos(t) +125,1065,35+102*Math.sin(t)],3,3,'y','steel')}
 // Observed fixed left mechanism silhouette. The pedestal and reach truly seat;
 // the capped end remains above the inert platen, no conditioning/rotation.
 cyl(arm,'Fixed left arm seated deck pedestal','arm',[-385,954,186],45,72,'pale');
 box(arm,'Fixed left arm seated support bracket','arm',[-385,996,186],[92,24,88],'steel');
 const A=new T.Vector3(-.385,1.049,.186),B=new T.Vector3(-.146,1.049,.058),D=B.clone().sub(A),center=A.clone().add(B).multiplyScalar(500).toArray();
 const a=round(arm,'Observed pale stationary transverse arm','arm',center,[D.length()*1000+94,106,82],'pale',15,'y');a.rotation.y=-Math.atan2(D.z,D.x);
 cyl(arm,'Fixed passive left arm capped end support','arm',[-146,991,58],51,34,'pale');
 cyl(arm,'Stationary opaque left arm end relief','arm',[-146,969,58],48,10,'edge');
 // Passive photographed internal fascia relief and overhead illumination casing.
 box(fixtures,'Left observed internal fixture panel','fixtures',[-320,1420,-509],[210,270,16],'inside');
 for(const y of [1372,1470]){
  round(fixtures,'Passive module body '+y,'fixtures',[-332,y,-492],[100,62,18],'edge',4);
  round(fixtures,'Blank dark fixture window '+y,'fixtures',[-313,y,-480],[45,35,6],'screen',2);
  round(fixtures,'Pale passive fixture relief '+y,'fixtures',[-360,y,-479],[24,29,8],'pale',2);
 }
 box(fixtures,'Observed small gauge plate','fixtures',[-143,1453,-491],[154,112,4],'steel');
 cyl(fixtures,'Inactive round gauge outer face','fixtures',[-168,1472,-484],23,10,'edge','z');
 cyl(fixtures,'Blank unpowered gauge inner face','fixtures',[-168,1472,-477],18,4,'screen','z');
 for(let j=0;j<9;j++){const t=(j/8*1.55-.775)*Math.PI;const x=box(fixtures,'Passive gauge stroke '+j,'fixtures',[-168+14*Math.cos(t),1472+14*Math.sin(t),-474.5],[3,1.6,1],'pale');x.rotation.z=t}
 for(const x of [-170,-104])round(fixtures,'Inactive dark rectangular meter '+x,'fixtures',[x,1415,-484],[44,34,10],'dark',3);
 box(fixtures,'Overhead passive inspection lamp body','fixtures',[0,1606,123],[586,8,66],'edge');
 round(fixtures,'Opaque pale overhead lamp lens','fixtures',[0,1599,123],[576,58,6],'pale',3,'y');
 // Two observed gray corrugated jackets, modeled closed and attached at both
 // ends to inert housing/seat; no wiring, plumbing or flow semantics.
 box(leads,'Fixed right deck seated jacket mount','cable',[390,927,246],[116,18,88],'warm');
 for(const [i,z]of [[0,221],[1,270]]){
  const end=[390,946,z],start=[237,1056,35+(i?24:-18)];
  box(leads,'Head attached passive jacket saddle '+i,'cable',[237,1056,start[2]],[22,26,26],'edge');
  cyl(leads,'Fixed lower capped jacket ferrule '+i,'cable',[390,947,z],13,22,'edge');
  mesh(leads,'Observed closed corrugated passive jacket '+i,'cable',jacket([start,[266,1056,54+i*28],[318,1032,102+i*38],[363,991,175+i*32],end],8,2.5,24,192,12),'jacket',[0,0,0]);
 }
 // Rear/side are deliberately inferred and opaque; preserve donor history separately.
 round(rear,'Inferred recessed opaque rear service panel','rear',[0,485,-576],[866,600,4],'warm',5);
 for(const x of [-392,392])for(const y of [229,741])bolt(rear,'Inferred rear captive relief '+x+' '+y,'rear',[x,y,-579],5,3,'z');
 plaque(rear,'Rear inferred documentary identity','identity',[0,1600,-575.2],276,56,['POLI-500 AC','INFERRED REAR'],'#414238',Math.PI);
 for(const x of [-550,550])for(const y of [190,770,1770]){const o=bolt(upper,'Inferred side skin captive screw '+x+' '+y,'rear',[x,y,-440],4,2,'x');}
 // Inferred stationary opaque returns close the two fascia/shroud seams without
 // advancing the exterior faces. Both returns butt-seat the existing fixed members.
 box(upper,'Concealed opaque upper fascia roof seam return','cabinet',[0,1857.75,543],[1060,8.5,8],'warm');
 box(base,'Concealed opaque lower sill deck seam return','cabinet',[0,889.5,545],[976,9,10],'warm');
 function apply(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.door)||p.door<0||p.door>maxDoor)throw Error('Invalid dry documentary pose');left.rotation.y=-p.door;right.rotation.y=p.door;root.updateMatrixWorld(true)}
 function paint(){if(typeof document==='undefined')return;for(const o of labels){const q=o.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(64,Math.round(q.w*9000));c.height=Math.max(32,Math.round(q.h*9000));const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle=q.ink;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(c.height/(q.lines.length*1.4))+'px "Twentieth Century", sans-serif';q.lines.forEach((s,i)=>x.fillText(s,c.width/2,(i+.5)*c.height/q.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;o.material.map=t;o.material.needsUpdate=true}}
 apply(zero);return {root,owners,glazing,parts:{left,right},apply,paint,labels,groups:{base,lower,upper,rear,console,bay,platen,head,arm,fixtures,leads,left,right}}
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(q=>{const o=q.object;if(!o.isMesh||o.material?.transparent||o.material?.opacity===0)return false;for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false})||null}
