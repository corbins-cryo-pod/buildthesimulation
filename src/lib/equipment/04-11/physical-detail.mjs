import * as T from 'three';
export const SOURCE=Object.freeze({
 enclosure:'https://www.minitech.com/machine-enclosures.html',
 enclosurePhoto:'https://www.minitech.com/uploads/1/1/8/9/118944421/full-enclosure-gx-b_orig.jpg',
 historicalFamily:'https://minitechcnc.com/the-gx-granite-base-super-precision/',
 specifications:'https://www.minitech.com/gx---specifications.html',
 corePhoto:'https://www.minitech.com/uploads/1/1/8/9/118944421/published/gx-cutou1t2-with-shadow_2.jpg?1540060357=',
 framePhoto:'https://www.minitech.com/uploads/1/1/8/9/118944421/gx-3_orig.jpg',
 facility:'https://snfguide.stanford.edu/guide/equipment/minitech-gx-micromill-micromill',
 facilityPhoto:'https://snfguide.stanford.edu/files/styles/large-scaled/public/micromill.jpg'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-11/minimill-gx-static.glb',bytes:147236,sha:'9a63e80245ae7d1d1da1bf8c3395234366dd34a2f506b841ae79918a7ef04a83'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-11.glb.gz',bytes:14228,sha:'19a87fff628774f7af0f1e755d9d6f57009a46d8b8f213ec0d0c55208b84f3af',rawBytes:55408,rawSha:'2c747152aa81105c49154546c1ec68ea098bea79d402e9c6c09fb99a95e213b7'})
});
// Selected historical OEM floor-standing family, not the different Stanford
// benchtop installation. Nominal cabinet frame excluding protruding hardware.
// Older and current maker core/table dimensions differ; this is the historical
// photographed family's illustrative core, not an installation measurement.
export const nominal=Object.freeze([1.143,1.8034,.8128]),family=Object.freeze({core:[.56,.585,.56],table:[.508,.1524],newerCore:[.56,.55,.56],newerTable:[.45,.133]});
export const REST=Object.freeze({doors:0,x:0,y:0,z:0});
export const descriptions=Object.freeze({
 frame:'Observed silver slot-profile cabinet, paired clear side/rear panels, four upright corner supports and horizontal rails. Slot proportions and rear framing inferred from the photographed free-standing enclosure.',
 doors:'Four observed narrow clear folding leaves, paired black hinges and lower grips. Illustrative outward linked pose, clamped to a finite model-only arc; no interlock or installed door behavior asserted.',
 glazing:'Clear protective panels, rather than the opaque original stand-ins. Their thickness, tint and seals are photographic inferences, not certified material or protection.',
 shelf:'Observed open lower dark shelf, solid upper interior tray and four pale caster silhouettes with dark wheels. All fastener and hardware dimensions illustrative.',
 granite:'OEM GX photographs and manufacturer family description show a dark granite base and column. Surface seams and separate panel sizes are inferred.',
 guides:'Visible rail/slide and black drive-cover silhouettes in the OEM bare-frame and assembled views. Simplified dry supports only, not actual internal drive or precision specification.',
 table:'Observed rectangular metallic perforated fixture table. Historical family table envelope and nominal hole-grid spacing inform this deliberately inert, blind recess witness; no working fixture or cutting surface.',
 head:'One visible vertical silver-cased spindle-shaped silhouette and its black mounting head. Capped dummy, deliberately no cutter or tool contact, no rotation or operative behavior.',
 cable:'Photographed curved black cable carrier, represented by a connected exterior segmented nonworking jacket; endpoints remain seated through the illustrative head pose.',
 identity:'Observed manufacturer name and illustrative warning/identity reliefs, not OEM logos reproduced as art, operating notices or live readouts.'
});
export const views=Object.freeze({
 overview:{t:[0,.91,0],d:[2.6,1.26,3.1],span:2.55},
 front:{t:[0,.91,0],d:[0,.07,3.5],span:2.60},
 side:{t:[0,.93,0],d:[3.5,.15,.02],span:2.16},
 rear:{t:[0,.93,0],d:[-2.4,.45,-3.2],span:2.26},
 frame:{t:[0,1.37,.36],d:[.18,.12,2.4],span:1.29},
 caster:{t:[-.48,.18,.30],d:[-.84,.43,1.14],span:.47},
 doors:{t:[0,1.37,.44],d:[.76,.24,2.5],span:1.44},
 core:{t:[0,1.22,.02],d:[.80,.52,1.55],span:.98},
 table:{t:[0,1.13,.10],d:[.48,.91,1.28],span:.72},
 head:{t:[0,1.37,.02],d:[.50,.26,1.4],span:.64},
 guide:{t:[0,1.03,.17],d:[.69,.56,1.05],span:.72}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
export function validPose(p,terminal=false){return !!p&&Object.getPrototypeOf(p)===Object.prototype&&Object.keys(p).sort().join(',')==='doors,x,y,z'&&Object.keys(REST).every(k=>typeof p[k]==='number'&&Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||p[k]===0||p[k]===1))&&(p.doors===1||p.x===0&&p.y===0&&p.z===0)}
export function transition(p,action){if(!validPose(p,true)||!Object.hasOwn(REST,action))return null;const q={...p,[action]:1-p[action]};return validPose(q,true)?q:null}

const standard=(name,color,metalness=0,roughness=.55)=>{const m=new T.MeshStandardMaterial({color,metalness,roughness});m.name=name;return m};
const materials={
 aluminum:standard('brushed aluminum',0xbfc4c1,.69,.43),
 cut:standard('profile cut end',0x9fa6a2,.70,.40),
 steel:standard('satin steel',0xa4afb0,.73,.35),
 bright:standard('polished steel',0xc3ccc9,.79,.29),
 edge:standard('dark metallic support',0x5e6664,.46,.54),
 black:standard('charcoal control hardware',0x242827,.08,.65),
 rubber:standard('dark elastomer',0x212321,.01,.86),
 granite:standard('black granite nominal tone',0x303130,.08,.86),
 graniteEdge:standard('dark stone edge',0x383b38,.05,.73),
 cream:standard('solid pale tray and caster',0xd7d5c8,.04,.59),
 shelf:standard('dark shelf surface',0x383937,.05,.72),
 darkCover:standard('charcoal moving covers',0x343735,.12,.67),
 red:standard('passive red relief',0xb9322f,.04,.66),
 bronze:standard('muted warm retaining detail',0xaa9874,.45,.55),
 off:standard('unlit indicator silhouette',0x6b7069,.03,.73),
 corePaper:standard('inert pale documentary plate',0xc4c0ae,.05,.72),
 clear:new T.MeshStandardMaterial({color:0xb6c4c3,metalness:.02,roughness:.19,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide})
};materials.clear.name='clear illustrative enclosure';
const C=(r,n=32,reverse=false)=>{const p=new T.Path();for(let i=0;i<n;i++){const t=(reverse?-1:1)*2*Math.PI*i/n;i?p.lineTo(r*Math.cos(t),r*Math.sin(t)):p.moveTo(r*Math.cos(t),r*Math.sin(t))}p.closePath();return p};
function rounded(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:5});g.translate(0,0,-d/2);return g}
// Real open exterior slot recesses in the cross-section, not painted stripes.
// Section is illustrative, not a proprietary profile drawing.
function profile(d){const a=d/2,k=d*.115,h=d*.17,e=d*.14,s=new T.Shape();
 const top=[[-a,a],[-k,a],[-k,a-e],[-h,a-e],[-h,a-e*2],[h,a-e*2],[h,a-e],[k,a-e],[k,a],[a,a]];
 let n=0;for(let q=0;q<4;q++)for(const [x0,y0]of top.slice(0,-1)){let x=x0,y=y0;for(let k0=0;k0<q;k0++){[x,y]=[y,-x]}n++?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
export function createPhysical(){
 const root=new T.Group();root.name='Minitech GX photographed free-standing family dry documentary model';
 const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,name,owner,pos,action=null)=>{o.name=name;o.position.fromArray(pos);if(owner)o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,owner);if(o.material.transparent&&o.material===materials.clear)glazing.add(o)}return o};
 const group=(name,p=root,pos=[0,0,0])=>add(p,new T.Group(),name,null,pos);
 const mesh=(p,n,o,g,m,xyz,a=null)=>add(p,new T.Mesh(g,materials[m]||m),n,o,xyz,a);
 const box=(p,n,o,xyz,dim,m,a=null)=>mesh(p,n,o,new T.BoxGeometry(...dim),m,xyz,a);
 const round=(p,n,o,xyz,dim,m,r=.002,a=null)=>mesh(p,n,o,extr(rounded(dim[0],dim[1],r),dim[2]),m,xyz,a);
 const cyl=(p,n,o,xyz,r,h,m,axis='y',a=null,N=32)=>{const g=new T.CylinderGeometry(r,r,h,N);if(axis==='x')g.rotateZ(Math.PI/2);if(axis==='z')g.rotateX(Math.PI/2);return mesh(p,n,o,g,m,xyz,a)};
 const ann=(p,n,o,xyz,ro,ri,d,m,axis='y',a=null,N=40)=>{const s=new T.Shape(C(ro,N).getPoints());s.holes.push(C(ri,N,true));const g=extr(s,d);if(axis==='y')g.rotateX(Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,m,xyz,a)};
 const beam=(p,n,o,xyz,d,len,axis='y',a=null)=>{const g=extr(profile(d),len);if(axis==='y')g.rotateX(-Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,'aluminum',xyz,a)};
 const bolt=(p,n,o,xyz,axis='z',r=.0032,h=.0032,m='edge',a=null)=>cyl(p,n,o,xyz,r,h,m,axis,a,16);
 const plaque=(p,n,o,xyz,w,h,lines,ink='#e0daca',rot=0)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});const z=mesh(p,n,o,new T.PlaneGeometry(w,h),mat,xyz);z.rotation.y=rot;z.userData.documentaryLabel={w,h,lines,ink,background:null};labels.push(z);return z};
 const frame=group('Fixed free-standing aluminum frame');
 const floor=group('Fixed upper solid tray and lower open shelf');
 const glazingFixed=group('Fixed transparent upper enclosure');
 const wheels=group('Four seated passive caster assemblies');
 const core=group('Photographed family granite core and fixed dry guide');
 const drawer=group('Inert same Y witness carriage',core,[0,0,0]);
 const table=group('Inert same X fixture table',drawer,[0,0,0]);
 const head=group('One capped nonworking vertical head',core,[0,0,0]);
 const cable=group('Connected passive carrier',core);
 const parts={doors:[],y:drawer,x:table,z:head,cable:[]};
 const [W,H,D]=nominal,A=.047,X=W/2-A/2,Z=D/2-A/2;
 // Continuous full-height posts, lower shelf support, upper tray support,
 // roof and all four sides physically meet the upright outer faces.
 for(const x of [-X,X])for(const z of [-Z,Z]){
  beam(frame,'Full-height slotted upright '+x+' '+z,'frame',[x,(H-.0028+.105)/2,z],A,H-.0028-.105);
  box(frame,'Upper profile end closure '+x+' '+z,'frame',[x,H-.0015,z],[A,.003,A],'cut');
  box(frame,'Base profile seating block '+x+' '+z,'frame',[x,.105,z],[A,.006,A],'cut');
 }
 for(const y of [.242,.909,H-A/2])for(const z of [-Z,Z])beam(frame,'Continuous horizontal x slot rail '+y+' '+z,'frame',[0,y-(y===H-A/2?.0028:0),z],A,W-2*A+.002,'x');
 for(const y of [.242,.909,H-A/2])for(const x of [-X,X])beam(frame,'Continuous horizontal z slot rail '+y+' '+x,'frame',[x,y-(y===H-A/2?.0028:0),0],A,D-2*A+.002,'z');
 // Solid lower shelf bears on the four fixed profile rails, not on glass.
 box(floor,'Observed lower dark solid shelf','shelf',[0,.275,0],[W-2*A+.012,.019,D-2*A+.012],'shelf');
 for(const z of [-Z+.014,Z-.014])box(floor,'Lower shelf seated concealed edge bearing '+z,'shelf',[0,.264,z],[W-2*A,.012,.022],'edge');
 // Upper tray, pale solid-surface witness with seated low perimeter lip.
 box(floor,'Solid upper inert support tray','shelf',[0,.943,0],[W-2*A+.012,.021,D-2*A+.012],'cream');
 for(const z of [-Z+.016,Z-.016])box(floor,'Upper tray seated edge bearing '+z,'shelf',[0,.931,z],[W-2*A,.013,.023],'edge');
 for(const x of [-X+.024,X-.024])box(floor,'Fixed upper tray side lip '+x,'shelf',[x,.96,0],[.012,.016,D-2*A+.012],'cream');
 box(floor,'Fixed rear tray lip','shelf',[0,.96,-Z+.023],[W-2*A,.016,.014],'cream');
 // Upper fixed clear panels, perimeter gaskets seated within the profiles.
 const fy=.966,ty=H-A+.003,mid=(fy+ty)/2,ph=ty-fy;
 // The lower pane seals are seated in fixed pale/metal adapter profiles.
 // These short returns also leave a real small clearance below folding leaves.
 for(const x of [-X,X])box(glazingFixed,'Fixed lower side glazing seat '+x,'frame',[x,.9495,0],[.026,.035,D-2*A+.002],'aluminum');
 box(glazingFixed,'Fixed lower rear glazing seat','frame',[0,.9495,-Z],[W-2*A+.002,.035,.026],'aluminum');
 box(frame,'Fixed front sill beneath folding leaves','frame',[0,.950,Z],[W-2*A+.002,.036,.029],'aluminum');
 for(const x of [-X,X]){
  box(glazingFixed,'Fixed clear side pane '+x,'glazing',[x,mid,0],[.007,ph,D-2*A+.004],'clear');
  for(const z of [-Z+A/2,Z-A/2])box(glazingFixed,'Side pane vertical inset gasket '+x+' '+z,'glazing',[x,mid,z],[.011,ph,.012],'rubber');
  for(const y of [fy,ty])box(glazingFixed,'Side pane horizontal gasket '+x+' '+y,'glazing',[x,y,0],[.011,.012,D-2*A+.006],'rubber');
 }
 box(glazingFixed,'Fixed clear rear pane','glazing',[0,mid,-Z],[W-2*A+.004,ph,.007],'clear');
 for(const x of [-X+A/2,X-A/2])box(glazingFixed,'Rear pane vertical inset gasket '+x,'glazing',[x,mid,-Z],[.012,ph,.011],'rubber');
 for(const y of [fy,ty])box(glazingFixed,'Rear pane horizontal inset gasket '+y,'glazing',[0,y,-Z],[W-2*A+.006,.012,.011],'rubber');
 box(glazingFixed,'Fixed clear roof panel','glazing',[0,H-A/2,0],[W-2*A+.004,.007,D-2*A+.004],'clear');
 // Real roof pane edge seats and broad upper fixed glazing adapter strips,
 // bridging the profile lips rather than letting transparent sheets float.
 for(const x of [-X,X]){
  box(glazingFixed,'Fixed upper side glazing adapter '+x,'frame',[x,ty+.005,0],[.026,.022,D-2*A+.006],'aluminum');
  box(glazingFixed,'Roof pane longitudinal gasket '+x,'glazing',[x-Math.sign(x)*.021,H-A/2,0],[.016,.013,D-2*A+.006],'rubber');
 }
 box(glazingFixed,'Fixed upper rear glazing adapter','frame',[0,ty+.005,-Z],[W-2*A+.006,.022,.026],'aluminum');
 for(const z of [-Z,Z])box(glazingFixed,'Roof pane transverse gasket '+z,'glazing',[0,H-A/2,z-Math.sign(z)*.021],[W-2*A+.006,.013,.016],'rubber');
 // Pale observed caster yokes and wheels; no swivel or real load rating.
 for(const x of [-X,X])for(const z of [-Z,Z]){
  const q=group('Seated passive caster '+x+' '+z,wheels,[x,0,z]);
  round(q,'Caster mounting plate','shelf',[0,.099,0],[.050,.014,.044],'cream',.004);
  cyl(q,'Caster swivel collar','shelf',[0,.087,0],.019,.018,'steel');
  box(q,'Caster yoke seated crown','shelf',[0,.073,0],[.048,.018,.039],'cream');
  for(const side of [-1,1]){
   const shape=rounded(.036,.045,.003),h=new T.Path();for(let k=0;k<32;k++){const t=-2*Math.PI*k/32,x=.0063*Math.cos(t),y=-.015+.0063*Math.sin(t);k?h.lineTo(x,y):h.moveTo(x,y)}h.closePath();shape.holes.push(h);
   const g=extr(shape,.008);g.rotateY(Math.PI/2);mesh(q,'Caster fork cheek with true axle opening '+side,'shelf',g,'cream',[side*.021,.052,0]);
  }
  ann(q,'Stationary dark caster tread with true axle aperture','shelf',[0,.037,0],.037,.0063,.034,'rubber','x',null,48);
  for(const side of [-1,1]){ann(q,'Caster hub face with true axle aperture '+side,'shelf',[side*.018,.037,0],.020,.0063,.004,'cream','x',null,40);bolt(q,'Caster captive axle head '+side,'shelf',[side*.025,.037,0],'x',.009,.006,'steel')}
  cyl(q,'One stationary captive caster axle','shelf',[0,.037,0],.006,.056,'steel','x',null,32);
  box(q,'Passive red caster detail','shelf',[0,.061,.021],[.022,.010,.010],'red');
 }
 // Four folding leaves fitted to the photographed front. Their hinge axes
 // lie in front of the clear panels; the two pairs open outwards and fold
 // away from the stationary posts and interior. Finite dry arc, not a safety claim.
 const outerX=W/2-A,span=outerX/2,doorY=(.970+1.752)/2,doorH=1.752-.970,doorZ=Z+.034;
 const gap=.006,rail=.030,depth=.026;
 function leaf(p,side,n,inner){
  const a=side*span/2;
  // rectangular frame members meet at the four corners; glazing is within
  // the open aperture, and gasket strip overlaps the clear panel edge.
  for(const k of [gap+rail/2,span-gap-rail/2])beam(p,'Leaf '+n+' slotted vertical '+k,'doors',[side*k,0,-depth/2-.010],rail,doorH,'y','doors');
  for(const y of [-doorH/2+rail/2,doorH/2-rail/2])beam(p,'Leaf '+n+' slotted horizontal '+y,'doors',[a,y,-depth/2-.010],rail,span-2*(gap+rail)+.002,'x','doors');
  const gw=span-2*(gap+rail)+.005,gh=doorH-2*rail+.005;
  box(p,'Leaf '+n+' clear inset panel','glazing',[a,0,-depth/2-.010],[gw,gh,.006],'clear','doors');
  for(const k of [gap+rail,span-gap-rail])box(p,'Leaf '+n+' vertical inset seal '+k,'doors',[side*k,0,-depth/2-.010],[.008,gh,.010],'rubber','doors');
  for(const y of [-doorH/2+rail,doorH/2-rail])box(p,'Leaf '+n+' horizontal inset seal '+y,'doors',[a,y,-depth/2-.010],[gw,.008,.010],'rubber','doors');
  if(inner){
   round(p,'Observed lower black paired grip '+n,'doors',[side*(span-.047),-doorH/2+.057,-.001],[.063,.064,.020],'black',.006,'doors');
   round(p,'Black grip face inset '+n,'doors',[side*(span-.047),-doorH/2+.057,.010],[.047,.036,.008],'edge',.004,'doors');
   for(const x of [side*(span-.065),side*(span-.029)])bolt(p,'Grip captive face fastener '+n+' '+x,'doors',[x,-doorH/2+.073,.014],'z',.003,.004,'black','doors');
  }
 }
 // Genuine annular hinge sleeves alternate on a shared vertical pin;
 // individual mounting flanges seat into each leaf or fixed post.
 function hinge(fixed,moving,side,base,y,n,fixedPlace){
  const zz=-.002;
  round(fixed,'Fixed black hinge mounting leaf '+n,'doors',[fixedPlace,y,zz-.007],[.032,.045,.014],'black',.003);
  round(moving,'Moving black hinge mounting leaf '+n,'doors',[side*.021,y,zz-.007],[.032,.045,.014],'black',.003,'doors');
  for(const k of [-1,1]){
   bolt(fixed,'Fixed hinge captive face screw '+n+' '+k,'doors',[fixedPlace,y+k*.013,zz+.001],'z',.0025,.003,'edge');
   bolt(moving,'Moving hinge captive face screw '+n+' '+k,'doors',[side*.021,y+k*.013,zz+.001],'z',.0025,.003,'edge','doors');
  }
  for(const dy of [-.014,.014])ann(fixed,'Fixed annular hinge knuckle '+n+' '+dy,'doors',[base,y+dy,0],.009,.0046,.012,'black','y',null,32);
  ann(moving,'Moving central annular hinge knuckle '+n,'doors',[0,y,0],.009,.0046,.016,'black','y','doors',32);
  cyl(fixed,'Stationary hinge pivot pin '+n,'doors',[base,y,0],.0043,.044,'steel','y',null,24);
 }
 for(const side of [1,-1]){
  const sideName=side===1?'left':'right',fixed=group('Fixed front hinge carrier '+sideName,frame,[-side*outerX,doorY,doorZ]);
  const first=group('Outer folding leaf '+sideName,root,[-side*outerX,doorY,doorZ]);
  const second=group('Inner folding leaf '+sideName,first,[side*span,0,0]);parts.doors.push({side,first,second});
  leaf(first,side,sideName+' outer',false);leaf(second,side,sideName+' inner',true);
  for(const y of [-.284,.284]){
   hinge(fixed,first,side,0,y,sideName+' outer '+y,-side*.016);
   hinge(first,second,side,side*span,y,sideName+' inner '+y,side*(span-.021));
  }
  if(side===-1)plaque(first,'Observed manufacturer wording on right leaf','identity',[side*span/2,-.25,-.0199],.120,.037,['MINITECH'],'#9a5d48');
 }
 // Historical GX family visible in the exact photo, physically seated on
 // the solid tray. Chassis nominal 560 mm square; individual heights inferred.
 const baseY=.954,coreZ=-.035;
 round(core,'Solid dark granite base documentary envelope','granite',[0,baseY+.022,coreZ],[.56,.046,.56],'granite',.005);
 // Granite column physically extends into the base rear, no unsupported slab.
 round(core,'Solid black vertical granite column','granite',[0,1.245,-.235],[.232,.494,.146],'granite',.004);
 round(core,'Dark column upper closure','granite',[0,1.492,-.235],[.237,.012,.147],'graniteEdge',.002);
 for(const x of [-.085,.085])for(const z of [-.13,.16])bolt(core,'Granite base passive seating face '+x+' '+z,'granite',[x,1.00025,z],'y',.005,.0045,'edge');
 // Source-visible dry guide profiles and dark cover, with true supporting
 // rails and moving shoe contact, no ball-screw internals, tool or process.
 for(const x of [-.112,.112]){
  box(core,'Fixed longitudinal guide rail '+x,'guides',[x,1.013,.050],[.026,.030,.37],'steel');
  for(const z of [-.105,.0,.105,.205])bolt(core,'Guide rail seated fastener '+x+' '+z,'guides',[x,1.027,z],'y',.0033,.002,'edge');
  for(const z of [.028,.147])box(drawer,'Same Y slide shoe '+x+' '+z,'guides',[x,1.036,z],[.046,.020,.052],'edge','y');
 }
 box(drawer,'Same Y carriage backing plate','guides',[0,1.058,.0875],[.352,.027,.196],'darkCover','y');
 for(const z of [.041,.134]){
  box(drawer,'Same carriage transverse rail '+z,'guides',[0,1.080,z],[.379,.018,.022],'steel','y');
  for(const x of [-.145,-.05,.05,.145])bolt(drawer,'Transverse rail captive fastener '+x+' '+z,'guides',[x,1.089,z],'y',.0032,.002,'edge','y');
  for(const x of [-.10,.10])box(table,'Same X carriage guide shoe '+x+' '+z,'guides',[x,1.103,z],[.050,.029,.043],'edge','x');
 }
 round(table,'Same inert table dark carrier','table',[0,1.135,.0875],[.508,.038,.1524],'black',.003,'x');
 // Open drilled grid in the real top plate geometry. Dark carrier is the
 // blind backing, so holes are not functional threaded fastener sockets.
 const plate=rounded(.508,.1524,.003);
 for(let i=-9;i<=9;i++)for(let j=-2;j<=2;j++){const h=new T.Path();for(let k=0;k<20;k++){const t=-2*Math.PI*k/20,x=i*.0254+.0032*Math.cos(t),y=j*.0254+.0032*Math.sin(t);k?h.lineTo(x,y):h.moveTo(x,y)}h.closePath();plate.holes.push(h)}
 const pg=extr(plate,.017);pg.rotateX(-Math.PI/2);
 mesh(table,'One true perforated metallic documentary witness table','table',pg,'steel',[0,1.1615,.0875],'x');
 for(const x of [-.230,.230])for(const z of [.031,.145])bolt(table,'Inert table corner face plug '+x+' '+z,'table',[x,1.1703,z],'y',.0035,.0016,'edge','x');
 // Passive external motor housings: observed black forms attached to
 // adjacent carrier ends; no shaft or drive mechanics reconstructed.
 round(table,'Observed right table-end passive dark housing','guides',[.276,1.137,.0875],[.052,.072,.080],'black',.004,'x');
 round(table,'Right table-end silver retaining collar','guides',[.255,1.137,.0875],[.013,.075,.081],'edge',.002,'x');
 round(core,'Fixed front lower dark drive silhouette','guides',[0,1.033,.249],[.084,.069,.072],'black',.004);
 round(core,'Fixed drive rear seating block','guides',[0,1.015,.216],[.089,.040,.026],'edge',.002);
 // Fixed front bridge/cover seen in the OEM photograph, physically attached
 // to the Y carriage, not a sheet crossing the moving upper table.
 round(drawer,'Dark forward passive carriage cover','guides',[0,1.065,.190],[.204,.065,.026],'darkCover',.004,'y');
 for(const x of [-.082,.082])bolt(drawer,'Forward cover captive screw '+x,'guides',[x,1.055,.204],'z',.004,.003,'steel','y');
 // Fixed Z rails on the column, with exposed top stationary cap and passive
 // black carrier cover. The capped head can move only a short distance up.
 for(const x of [-.073,.073]){
  box(core,'Fixed vertical guide rail '+x,'guides',[x,1.300,-.153],[.026,.350,.024],'steel');
  for(const y of [1.146,1.224,1.383,1.455])bolt(core,'Vertical rail captive seat '+x+' '+y,'guides',[x,y,-.140],'z',.0033,.003,'edge');
  for(const y of [1.294,1.392])box(head,'Same head guide shoe '+x+' '+y,'guides',[x,y,-.132],[.043,.052,.020],'edge','z');
 }
 round(head,'Observed charcoal upper sliding head plate','head',[0,1.352,-.107],[.202,.216,.035],'darkCover',.003,'z');
 round(head,'Black inert head mounting projection','head',[0,1.307,-.038],[.131,.091,.117],'black',.004,'z');
 round(head,'Silver rectangular spindle seating clamp','head',[0,1.303,.031],[.087,.078,.035],'steel',.002,'z');
 cyl(head,'One capped vertical spindle-shaped dummy','head',[.015,1.364,.052],.021,.122,'bright','y','z',56);
 cyl(head,'Capped lower dummy outer collar','head',[.015,1.292,.052],.025,.030,'edge','y','z',56);
 cyl(head,'Closed inert head bottom face, no cutter','head',[.015,1.273,.052],.017,.012,'black','y','z',48);
 cyl(head,'Upper dummy cable seat collar','cable',[.015,1.428,.052],.011,.017,'steel','y','z');
 for(const x of [-.040,.040])for(const y of [1.277,1.332])bolt(head,'Head clamp passive face fastener '+x+' '+y,'head',[x,y,.050],'z',.004,.003,'edge','z');
 round(core,'Observed fixed upper black axis-cap silhouette','granite',[0,1.507,-.222],[.100,.030,.085],'black',.004);
 cyl(core,'Fixed upper carrier jacket seat','cable',[.042,1.509,-.190],.011,.020,'edge','y');
 // Connected nonworking segmented carrier with one stable mesh per segment.
 // It visually bends as the supported head rises; it never leaves its seats.
 for(let i=0;i<24;i++){
  const o=cyl(cable,'Connected passive articulated jacket segment '+i,'cable',[0,0,0],.009,1,'black','y',null,12);
  parts.cable.push(o)
 }
 plaque(head,'Observed GX documentary identity relief','identity',[0,1.432,-.0894],.112,.032,['MINITECH','GX'],'#ddd7c4');
 plaque(drawer,'Inert forward documentary witness marker','identity',[0,1.084,.2031],.102,.026,['DRY VIEW'],'#c9c2ad');
 const state={...REST};
 function displayPose(p){
  if(!validPose(p))throw Error('Invalid dry documentary pose');Object.assign(state,p);
  for(const q of parts.doors){q.first.rotation.y=-q.side*p.doors*70*Math.PI/180;q.second.rotation.y=-q.side*p.doors*100*Math.PI/180}
  drawer.position.z=.035*p.y;table.position.x=.045*p.x;head.position.y=.030*p.z;
  root.updateMatrixWorld(true);
  const v=(x,y,z)=>new T.Vector3(x,y,z),end=v(.015,1.428+.030*p.z,.052);
  const curve=new T.CubicBezierCurve3(v(.042,1.511,-.190),v(.061,1.635,-.185),v(.015,1.640+.015*p.z,.052),end);
  for(let i=0;i<parts.cable.length;i++){const a=curve.getPoint(i/parts.cable.length),b=curve.getPoint((i+1)/parts.cable.length),d=b.clone().sub(a),o=parts.cable[i];o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(v(0,1,0),d.clone().normalize());o.scale.y=d.length()+.0025}
  root.updateMatrixWorld(true);return {...state}
 }
 function paint(){for(const o of labels){const l=o.userData.documentaryLabel;const cv=document.createElement('canvas');cv.width=Math.max(64,Math.round(l.w*9000));cv.height=Math.max(32,Math.round(l.h*9000));const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);c.fillStyle=l.ink;c.font='700 '+Math.round(cv.height/(l.lines.length*1.4))+'px "Twentieth Century", sans-serif';c.textAlign='center';c.textBaseline='middle';for(let i=0;i<l.lines.length;i++)c.fillText(l.lines[i],cv.width/2,cv.height*(i+.5)/l.lines.length,cv.width*.93);const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;o.material.map=tex;o.material.color.setHex(0xffffff);o.material.needsUpdate=true}}
 displayPose(REST);return {root,owners,glazing,labels,parts,state,displayPose,paint}
}
export function pickVisible(ray,root){const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};return ray.intersectObject(root,true).find(h=>h.object.isMesh&&visible(h.object)&&(!Array.isArray(h.object.material)?!h.object.material.transparent:h.object.material.every(m=>!m.transparent)))??null}

export function currentPhysicalOwner(doc,root,rootParent,section,frame,canvas,label){
 try{
  const specs=[[root,'gx-doc-root','ARTICLE'],[frame,'gx-doc-frame','DIV'],[canvas,'gx-doc-canvas','CANVAS'],[label,'gx-doc-label','SPAN']];
  if(!doc||!rootParent||!section||section.tagName!=='SECTION')return false;
  if(!specs.every(([o,id,tag])=>o&&o.id===id&&o.tagName===tag&&doc.getElementById(id)===o))return false;
  if(![rootParent,root,section,frame,canvas,label].every(o=>o.ownerDocument===doc&&o.isConnected===true&&o.getRootNode()===doc))return false;
  return root.parentElement===rootParent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame;
 }catch{return false}
}

export function currentPhysicalControl(doc,root,node){
 try{
  if(!node||node.ownerDocument!==doc||node.getRootNode()!==doc||node.isConnected!==true||!root.contains(node))return false;
  const tags={'gx-doc-asset':'SELECT','gx-doc-labels':'INPUT','gx-doc-doors':'BUTTON','gx-doc-y':'BUTTON','gx-doc-z':'BUTTON','gx-doc-x':'BUTTON'};
  if(node.id)return Object.hasOwn(tags,node.id)&&node.tagName===tags[node.id]&&doc.getElementById(node.id)===node;
  const views=doc.getElementById('gx-doc-views');return node.tagName==='BUTTON'&&node.parentElement===views&&views?.ownerDocument===doc&&root.contains(views);
 }catch{return false}
}

export function currentStationControls(doc,root,section,records,viewButtons){
 try{
  const specs={asset:'SELECT',labels:'INPUT',doors:'BUTTON',x:'BUTTON',y:'BUTTON',z:'BUTTON',views:'DIV',status:'P',part:'P'},names=Object.keys(specs);
  if(!records||Object.keys(records).length!==names.length||!Array.isArray(viewButtons))return false;
  for(const id of names){const o=records[id],full='gx-doc-'+id;if(!o||o.id!==full||o.tagName!==specs[id]||doc.getElementById(full)!==o||o.ownerDocument!==doc||o.getRootNode()!==doc||o.isConnected!==true||!section.contains(o)||!root.contains(o))return false}
  const sourceViews=Object.keys(views),group=records.views,current=Array.from(group.children);
  return current.length===sourceViews.length&&viewButtons.length===sourceViews.length&&current.every((o,i)=>o===viewButtons[i]&&o.dataset.view===sourceViews[i]&&currentPhysicalControl(doc,root,o));
 }catch{return false}
}
