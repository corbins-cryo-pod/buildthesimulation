import * as T from 'three';
export const PINS=Object.freeze({direct:{url:'/equipment/06-07/mfcs-ez-dormant.glb',bytes:53448,sha:'557ea9c634e3ce8d3ce0c0ca981fbd5cd11f28e3e7b0f847771ae58ebacec270'},history:{url:'/simulations/crystal-palace/working-models/06-07.glb.gz',bytes:24403,sha:'d54e2c5c117204e18dc16d175127b1f312f2fbbe00acbfd83ccedf4e17b94abf',rawBytes:72988,rawSha:'3398776b30e33765df639e7b25328602cc35a3c0a8b5b81213f0675b7b2b524d'}});
export const DIMENSIONS=Object.freeze({width:.23,depth:.16,height:.063,dryTravel:.0007});
export const DRY_TRAVEL=DIMENSIONS.dryTravel,FRONT_ANGLE=-Math.atan(10/57);
export const REST=Object.freeze({left:0,right:0}),ACTIONS=Object.freeze(['left','right']),DIRECT_CAMERA_OFFSET=Object.freeze([0,0,0]),HISTORY_CAMERA_OFFSET=Object.freeze([0,0,0]);
export const VIEWS=Object.freeze({
 overview:{eye:[.48,.32,.56],target:[.08,.083,0],height:.72},front:{eye:[.08,.083,.72],target:[.08,.083,0],height:.70},side:{eye:[.75,.13,0],target:[.08,.08,0],height:.6},rear:{eye:[.5,.3,-.65],target:[.08,.08,0],height:.72},
 instrument:{eye:[.38,.24,.45],target:[0,.032,0],height:.28},controls:{eye:[-.078,.073,.33],target:[-.078,.030,.081],height:.12},outputs:{eye:[.03,.075,.38],target:[.03,.029,.085],height:.19},rearDetail:{eye:[0,.065,-.32],target:[0,.03,-.08],height:.25},inlet:{eye:[.15,.065,-.23],target:[.091,.033,-.08],height:.07},switch:{eye:[-.11,.052,-.23],target:[-.078,.03,-.08],height:.09},usb:{eye:[-.04,.035,-.22],target:[-.032,.013,-.08],height:.06}
});
export const PARTS=Object.freeze({shell:'Grounded fixed nominal casing and true panel apertures.',front:'Sloped fixed blue and satin molded source fascia.',display:'Fixed recessed dark blank display with an actual retaining frame.',outlets:'Four fixed photographed passive capped positions; no flow or pressure.',switches:'Fixed guide seats and permanently unlit colored passive markers.',left:'Same retained left dry cap and captured shaft, illustrative stroke only.',right:'Same retained right dry cap and captured shaft, illustrative stroke only.',rear:'Fixed rear passive source-family interface panel.',inlet:'Blind passive metallic circular silhouette, not a working fluid port.',rocker:'Fixed unpowered rear rocker silhouette.',power:'Opaque blind round rear family silhouette.',usb:'Opaque blind square rear interface silhouette.',plaque:'Authored documentary text only.'});
const MM=x=>x*.001;
const M={ivory:[0xd9dcdd,.46,.08],ivoryEdge:[0xc8cdd0,.56,.12],charcoal:[0x202629,.62,.12],graphite:[0x252c31,.55,.18],black:[0x161b20,.62,.12],rubber:[0x202326,.85,.02],blue:[0x206f9b,.49,.12],silver:[0xb7bfc2,.33,.54],satin:[0xabb0b2,.45,.35],steel:[0xb3bdc1,.35,.65],darkSteel:[0x637076,.46,.55],displayGlass:[0x252c2e,.25,.12],red:[0xa93331,.44,.10],mutedRed:[0xa64a42,.50,.09],mutedGreen:[0x509080,.50,.09]};
export function buildPhysical(paint=null){
 const root=new T.Group();root.name='Fluigent MFCS-EZ dry documentary reconstruction';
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
 // The current OEM casing dimension is the shell envelope, not the
 // protruding documentary caps. Dark side cheek profiles are actually
 // sloping, with a white top/return and continuous opaque base.
 const shell=group('Grounded MFCS-EZ nominal shell');parts.shell=shell;
 const sideShape=profile([[-80,2.8],[-79,7],[-70,60],[-67,63],[77,63],[80,60],[80,5],[77,2.8]]);
 for(const x of [-113.75,113.75])extrude('Fixed dark sloping opaque side cheek '+x,'charcoal',sideShape,2.5,[x,0,0],'shell',shell,'x');
 box('Fixed grounded dark bottom pan','graphite',[0,4.3,0],[225,3,156],'shell',shell);
 for(const x of [-88,88])for(const z of [-58,58])cyl('Grounded rubber support pad '+x+' '+z,'rubber',[x,1.4,z],8.8,2.8,'shell',shell);
 box('Fixed white broad top shell skin','ivory',[0,61.5,-5],[225,3,142],'shell',shell);
 const frontReturn=profile([[-70,59.5],[-67,63],[-66,63],[-66,60],[-68,59.5]]);
 extrude('Fixed white front upper sloping shell return','ivory',frontReturn,225,[0,0,0],'shell',shell,'x');
 const bottomReturn=profile([[-80,2.8],[-79,6],[-78,6],[-78,2.8]]);
 extrude('Fixed lower dark front shell return seat','graphite',bottomReturn,225,[0,0,0],'shell',shell,'x');
 box('Fixed rear upper white return edge','ivory',[0,61.5,-77],[225,3,2],'shell',shell);
 // Actual front and rear physical apertures rather than painted-on closed squares.
 function roundedHole(s,w,h,r,x=0,y=0){const p=new T.Path(),a=w/2,b=h/2,k=r,P=(u,v)=>[MM(x+u),MM(y+v)];p.moveTo(...P(-a+k,-b));p.quadraticCurveTo(...P(-a,-b),...P(-a,-b+k));p.lineTo(...P(-a,b-k));p.quadraticCurveTo(...P(-a,b),...P(-a+k,b));p.lineTo(...P(a-k,b));p.quadraticCurveTo(...P(a,b),...P(a,b-k));p.lineTo(...P(a,-b+k));p.quadraticCurveTo(...P(a,-b),...P(a-k,-b));p.lineTo(...P(-a+k,-b));p.closePath();s.holes.push(p)}
 function polygon(r,n=6){const s=new T.Shape();for(let i=0;i<n;i++){let a=2*Math.PI*i/n;s[i?'lineTo':'moveTo'](MM(r*Math.cos(a)),MM(r*Math.sin(a)))}s.closePath();return s}
 const rearSkin=group('Fixed rear shell sheet and genuine apertures',shell,[0,31.4,-79]);rearSkin.rotation.y=Math.PI;
 const rs=plane(225,57.2,0);hole(rs,-91,2,5.5);slot(rs,79,11,22,12);hole(rs,78,-4.5,4.4);slot(rs,32,-18,12,10);
 extrude('Fixed rear white sheet actual four passive openings','ivory',rs,2,[0,0,0],'shell',rearSkin);
 // Thin inner lower/upper returns physically bridge the side-shell rear corners.
 for(const x of [-110,110])box('Fixed rear shell return corner seat '+x,'ivoryEdge',[x,0,-3],[5,49,4],'shell',rearSkin);
 // Sloped front plate. Its physical normal is fixed; both dry button
 // local strokes move along this normal and preserve the same guide.
 const front=group('Fixed source sloped blue and satin fascia',root,[0,31.5,75]);front.rotation.x=FRONT_ANGLE;parts.front=front;
 const f0=plane(225,57.4,6);roundedHole(f0,218,53,4.8);
 extrude('Fixed dark outer front perimeter true frame','charcoal',f0,1.6,[0,0,-.8],'front',front);
 // Folded opaque inner side returns close the rounded fascia corners.
 // Their indexed profile butts the real bottom pan, existing sloped frame
 // rear plane, outer cheek and the actual stepped upper return; no exposed
 // nominal projection or altered front panel face.
 const slope=10/57,cos=Math.cos(FRONT_ANGLE),zAt=(y,z)=>75-slope*(y-31.5)+z/cos,topZ=(75-slope*(76.5-31.5)-3.2/cos)/(1-slope/4),topY=76.5-topZ/4;
 const folded=profile([[-zAt(5.8,-3.2),5.8],[-zAt(5.8,-1.6),5.8],[-zAt(59.5,-1.6),59.5],[-68,59.5],[-topZ,topY]]);
 for(const x of [-110.25,110.25])extrude('Concealed continuous folded front side return '+x,'charcoal',folded,4.5,[x,0,0],'front',shell,'x');
 const f1=plane(218,53,4.8);roundedHole(f1,208,47,3.2);
 extrude('Fixed pale molded front surround true seated return','ivory',f1,3.6,[0,0,.2],'front',front);
 const displayX=-72.8,displayY=9.5,portY=-5.3,buttonY=-14.8,ports=[-22.7,11.73,45.08,78.66],buttons=[-89,-62];
 const fas=plane(208,47,3.2);roundedHole(fas,44,22,2,displayX,displayY);for(const x of ports)hole(fas,x,portY,5.8);for(const x of buttons)hole(fas,x,buttonY,5.8);for(const x of buttons)hole(fas,x+8,-7.1,1.8);
 extrude('Fixed satin front panel actual display and six round seats','satin',fas,2,[0,0,1],'front',front);
 const blue=plane(208,25.4,3);roundedHole(blue,44,22,2,displayX,displayY-10.8);
 extrude('Fixed source photo blue upper fascia surface true display aperture','blue',blue,.16,[0,10.8,2.08],'front',front);
 label('Front plain documentary manufacturer identity',['FLUIGENT'],'#f2f0e5',null,[45,11.7,2.24],96,8,front);
 label('Front plain documentary model identity',['MFCS - EZ'],'#1d6283',null,[66,-19.2,2.12],70,5,front);
 // Actual display support: rear flange overlaps only the solid panel
 // around its aperture, then the true aperture frame and opaque insert.
 const display=group('Fixed recessed unpowered display assembly',front,[displayX,displayY,0]);parts.display=display;
 const ds=plane(49,27,3);roundedHole(ds,44,22,2);
 extrude('Fixed display rear retaining flange on actual panel shoulder','graphite',ds,2,[0,0,-1],'display',display);
 const dbody=plane(44,22,2);roundedHole(dbody,36,14,1.1);
 extrude('Fixed display matte black actual recessed frame','black',dbody,4,[0,0,2],'display',display);
 rounded('Fixed display opaque body rear blank support','graphite',[0,0,-.5],[36,14,1],1.1,'display',display);
 rounded('Fixed dark unpowered display face','displayGlass',[0,0,3.4],[36,14,1.2],1.1,'display',display);
 // Four projected source circular positions, current OEM capped family.
 // True seats, concentric rings and faceted opaque caps, no working
 // threads, paths, dimensions, gas connection or electrical internals.
 const outlets=group('Fixed four photographed white capped documentary faces',front);parts.outlets=outlets;
 for(const [i,x]of ports.entries()){
  const n=i+1,o=group('Source front capped position '+n,outlets,[x,portY,0]),ring=i<2?'black':'red';
  cyl('Fixed opaque blind rear seat position '+n,'graphite',[0,0,-.6],5.8,1.2,'outlets',o,'z');
  annulus('Fixed brushed front retaining washer position '+n,'silver',[0,0,2.8],8.8,5.8,1.6,'outlets',o,'z');
  annulus('Fixed source colored gasket face position '+n,ring,[0,0,4.2],8.5,6.7,1.2,'outlets',o,'z');
  const hx=polygon(7.9);hole(hx,0,0,4.6);
  extrude('Fixed metallic faceted collar true central bore position '+n,'steel',hx,5,[0,0,7.3],'outlets',o);
  annulus('Same retained opaque cap rear seat position '+n,'ivoryEdge',[0,0,11.3],7.15,4.6,3,'outlets',o,'z');
  extrude('Same retained photographed white faceted passive closure '+n,'ivory',polygon(7.8,8),5,[0,0,15.3],'outlets',o);
  label('Source documentary front position number '+n,[String(n)],'#1d6283',null,[x+12,portY+.6,2.12],4.6,4.6,front);
 }
 // Source manual shows two momentary physical controls. Model the same
 // retained lips, guides, shafts and cap faces, only a dry illustrative
 // 0.7 mm movement. The colored LEDs remain permanently unlit.
 const switches=group('Fixed passive front control mounts',front);parts.switches=switches;
 const moving={};
 for(const [i,x]of buttons.entries()){
  const k=i===0?'left':'right';
  annulus('Fixed dry '+k+' button inner guide bore','darkSteel',[x,buttonY,-1.5],6.8,3.6,3,'switches',switches,'z');
  annulus('Fixed dry '+k+' metallic face surround','silver',[x,buttonY,2.9],7.6,5.8,1.8,'switches',switches,'z');
  const g=group('Same retained dry '+k+' front mechanical cap',switches,[x,buttonY,0]);parts[k]=g;moving[k]=g;
  cyl('Same retained dry '+k+' captured button shaft','steel',[0,0,1.5],3.1,5,'switches',g,'z',k);
  cyl('Same retained dry '+k+' physical button cap','ivoryEdge',[0,0,4.9],5.0,2,'switches',g,'z',k);
  if(i===0){for(const dx of [-.9,.9])box('Same left dry cap observed geometric bar '+dx,'blue',[dx,0,5.99],[.65,3.2,.18],'switches',g,k)}
  else extrude('Same right dry cap observed geometric triangular relief','blue',profile([[-1.6,-1.7],[1.8,0],[-1.6,1.7]]),.18,[0,0,5.99],'switches',g,'z',k);
  annulus('Fixed light marker surround '+k,'steel',[x+8,-7.1,2.4],2.45,1.8,.8,'switches',switches,'z');
  cyl('Fixed inactive colored marker insert '+k,i===0?'mutedRed':'mutedGreen',[x+8,-7.1,2.55],1.8,1.1,'switches',switches,'z');
 }
 // Rear source families in the manual. True passive apertures, stepped
 // seats and dark blind backing, no active connector or internal routing.
 const rear=group('Fixed rear source passive interface families',root,[0,31.4,-80]);rear.rotation.y=Math.PI;parts.rear=rear;
 for(const x of [-106,106])for(const y of [-21,21])screw('Fixed rear shell retention screw '+x+' '+y,[x,y,.25],'rear',rear,'z',1.15);
 const inlet=group('Fixed rear metal circular inlet silhouette',rear,[-91,2,0]);parts.inlet=inlet;
 cyl('Rear metal inlet opaque recessed blind backing','graphite',[0,0,-.5],5.5,1,'inlet',inlet,'z');
 annulus('Rear actual seated metallic inlet washer','silver',[0,0,.8],8.4,5.5,1.6,'inlet',inlet,'z');
 const rhex=polygon(7.5);hole(rhex,0,0,3.5);
 extrude('Rear metal inlet faceted hollow documentary collar','steel',rhex,4,[0,0,3.6],'inlet',inlet);
 annulus('Rear metal inlet narrow passive cylindrical relief','silver',[0,0,7.1],5.5,3.5,3,'inlet',inlet,'z');
 const rocker=group('Fixed rear unpowered rocker silhouette',rear,[79,11,0]);parts.rocker=rocker;
 const r0=plane(25,15,2);slot(r0,0,0,20,11);
 extrude('Rear passive rocker retaining flange on actual aperture','black',r0,1.8,[0,0,.9],'rocker',rocker);
 const r1=plane(20,11,0);slot(r1,0,0,16,9);
 extrude('Rear passive rocker true inner bezel','graphite',r1,3,[0,0,.3],'rocker',rocker);
 box('Rear passive rocker fixed opaque back seating','black',[0,0,-1.7],[16,9,1],'rocker',rocker);
 const rv=rounded('Rear black fixed slightly angled rocker face','black',[0,0,1.3],[15.5,8.5,2],.7,'rocker',rocker);rv.rotation.x=.09;
 for(const x of [-8,8])cyl('Fixed concealed rocker retaining pivot seat '+x,'darkSteel',[x,0,1.2],1.1,2,'rocker',rocker,'x');
 label('Rear documentary inactive rocker caption',['OFF'],'#9b9e99',null,[0,0,1.13],8,3,rv);
 const power=group('Fixed rear blind round supply interface',rear,[78,-4.5,0]);parts.power=power;
 cyl('Rear dark round jack opaque blind back seat','graphite',[0,0,-.6],4.4,1.2,'power',power,'z');
 annulus('Rear round interface actual black retaining lip','black',[0,0,1.1],6.8,4.4,2.2,'power',power,'z');
 annulus('Rear round inactive inset sleeve','silver',[0,0,1.15],4.35,2.9,2.3,'power',power,'z');
 cyl('Rear passive dark round blank recess base','black',[0,0,.15],2.9,.3,'power',power,'z');
 const usb=group('Fixed rear square blind documentary interface',rear,[32,-18,0]);parts.usb=usb;
 const ub=plane(15,13,1);slot(ub,0,0,12,10);
 extrude('Rear square interface mounted metallic outer lip','silver',ub,1.6,[0,0,.8],'usb',usb);
 const ui=plane(12,10,0);slot(ui,0,0,9,7);
 extrude('Rear square interface dark true aperture liner','black',ui,2.2,[0,0,.5],'usb',usb);
 box('Rear square interface opaque blind recessed back','graphite',[0,0,-.6],[9,7,.4],'usb',usb);
 box('Rear square source visible inactive pale internal tongue','ivoryEdge',[0,-1.75,-.2],[8,2,1],'usb',usb);
 // Nameplate only names the family and documentary status; no serial,
 // actual voltage/range, polarity diagrams or copied certification marks.
 label('Rear documentary nameplate',['MFCS - EZ','DOCUMENTARY','NO SERIAL ASSIGNED'],'#373e40','#e2e0d6',[-31,-4.5,.14],79,28,rear);
 let state={...REST};
 function displayPose(p){if(!poseValid(p,false))throw Error('Invalid bounded documentary pose');state={...p};for(const k of ACTIONS)moving[k].position.z=-DRY_TRAVEL*p[k];root.updateMatrixWorld(true);return {...state}}
 displayPose(state);return {root,parts,labels,meshCount:count,displayPose,state:()=>({...state})};
}

export function poseValid(p,terminal=true){return !!p&&Object.keys(p).length===2&&ACTIONS.every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1&&(!terminal||[0,1].includes(p[k])))}
export function transition(p,a){if(!poseValid(p,true))throw Error('Invalid canonical dry pose');return ACTIONS.includes(a)?{...p,[a]:1-p[a]}:null}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let o=h.object,ok=true;while(o){if(!o.visible){ok=false;break}o=o.parent}if(ok&&!h.object.userData.label)return h}return null}
export const availableView=(view,asset,pose=REST)=>Object.hasOwn(VIEWS,view)&&(asset==='physical'||['overview','front','side','rear'].includes(view));
export function viewPlan(view,w,h,asset='physical'){if(!(w>0&&h>0)||!Number.isFinite(w)||!Number.isFinite(h))throw Error('Positive current viewport required');const v=VIEWS[view]??VIEWS.overview,aspect=w/h,size=v.height*Math.max(1,1/aspect);return {eye:v.eye,target:v.target,left:-size*aspect/2,right:size*aspect/2,top:size/2,bottom:-size/2,near:.002,far:12}}
const alive=(doc,q,tag,id)=>!!q&&q.tagName===tag&&q.id===id&&q.isConnected===true&&q.ownerDocument===doc&&q.getRootNode()===doc&&doc.getElementById(id)===q;
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){return !!doc&&alive(doc,root,'ARTICLE','mfcs-physical-doc-root')&&root.parentElement===parent&&!!parent&&parent.ownerDocument===doc&&parent.isConnected===true&&alive(doc,section,'SECTION','mfcs-physical-doc-section')&&section.parentElement===root&&alive(doc,frame,'DIV','mfcs-physical-doc-frame')&&frame.parentElement===section&&alive(doc,canvas,'CANVAS','mfcs-physical-doc-canvas')&&canvas.parentElement===frame&&alive(doc,label,'DIV','mfcs-physical-doc-label')&&label.parentElement===frame}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected===true&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){const tags={asset:'SELECT',labels:'INPUT',left:'BUTTON',right:'BUTTON',views:'DIV',status:'P',part:'P',reset:'BUTTON'};if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==Object.keys(tags).length)return false;for(const[k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='mfcs-physical-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(VIEWS,v.dataset.view)&&v.id==='mfcs-physical-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(VIEWS).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length}
