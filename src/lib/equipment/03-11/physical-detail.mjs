import * as T from 'three';
export const SOURCE=Object.freeze({
 nist:'https://www.nist.gov/system/files/documents/2017/05/09/ModularProcessTechnology_RTP-600xp_RapidThermalAnneal_USERMANUAL_v1.pdf',
 oem:'https://kb.encs.vancouver.wsu.edu/wp-content/uploads/sites/7/2023/08/rtp600xp_manual-1.pdf'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/03-11/rtp600xp.glb',bytes:500880,sha:'f9ea6d7f68fd21a17f743483b9eaecb2ba170b63243f1112f64375faf7b7f7ff'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/03-11.glb.gz',bytes:19756,sha:'baf71b3941309b2d83b8c89747649e8fb38d4fe6e6d0221f1a9b356b770d24a2',rawBytes:57788,rawSha:'cc44878fd8732c52062933770166ea31a57a82ad18fe553186bc81885a8bc9f5'})
});
export const nominal=Object.freeze([.610,.350,.580]),maxDoor=.265,zero=Object.freeze({door:0});
export const descriptions=Object.freeze({
 cabinet:'Nominal 610 × 350 × 580 mm enclosure; estimated cover seams and chamfers from NIST cover photograph.',
 panel:'NIST cover and OEM Fig. 1-2 passive control fascia. Dark readout, floppy bezel, red cap, four static pushbuttons, key and indicator silhouettes. No command or equipment control.',
 door:'Representative translating door with attached dry carrier and two continuously supported guides. Figure 4-16 supports this arrangement; all interface dimensions and visual travel are inferred.',
 tray:'Illustrative translucent isolation carrier, perimeter support and dummy disc. No real wafer loading, operative geometry, heating, optical components or process.',
 chamber:'Shallow closed blind reference cavity and guide envelope only. No active chamber, quartz tube, lamps or internal processing system.',
 console:'NIST cover depicts a black offset display, full keyboard, mouse and separate small dark device. Accessories, exact dimensions and screen are inferred and unpowered.',
 bench:'Inferred perforated stainless support bench with physically seated feet and bracing. The NIST photo shows the layout, not the bench measurements.',
 duct:'Observed corrugated metallic external silhouette; capped documentary end, not a vent or utility connection.',
 rear:'OEM Fig. 2-1 rear face arrangement; shallow blank circles, vent relief, socket forms only, no functional ports, wiring, pin assignments or service claims.'
});
export const views=Object.freeze({
 overview:{t:[.17,-.09,.04],d:[1.30,.86,1.75],span:1.74},
 front:{t:[.17,-.11,.10],d:[0,.09,2.2],span:1.65},
 side:{t:[.17,-.10,0],d:[-2.2,.55,.12],span:1.56},
 rear:{t:[.13,-.08,-.03],d:[-1.05,.46,-2.1],span:1.66},
 controls:{t:[-.243,.192,.30],d:[-.13,.06,1.2],span:.37},
 chamber:{t:[.116,.145,.302],d:[.34,.33,1.0],span:.49},
 door:{t:[.116,.143,.45],d:[.61,.72,1.15],span:.67},
 console:{t:[.505,.20,.07],d:[.35,.36,1.24],span:.67},
 rearDetail:{t:[0,.19,-.29],d:[-.14,.08,-1.4],span:.66},
 low:{t:[.17,-.39,.09],d:[.89,.15,1.24],span:1.36}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const m=(color,metalness=0,roughness=.55,extra={})=>new T.MeshStandardMaterial({color,metalness,roughness,...extra});
const mats={
 shell:m(0x9b988b,.14,.43),top:m(0xb6afa0,.18,.42),edge:m(0x6b6b63,.24,.48),base:m(0x41413d,.15,.57),
 black:m(0x141717,.10,.42),dark:m(0x22282a,.12,.58),rim:m(0x2c3030,.19,.4),silver:m(0xb5b7b2,.68,.32),steel:m(0x89918e,.63,.39),bolt:m(0x6b7474,.65,.33),
 rubber:m(0x232624,.02,.84), red:m(0x9f251e,.06,.39), pale:m(0xd8cfb8,.04,.57), bronze:m(0xb89b65,.52,.39), led:m(0x1e1717,.03,.68), segment:m(0x362122,.02,.68),
 display:m(0x1e2830,.04,.69),key:m(0x303333,.05,.58),keyLight:m(0x575b5b,.04,.66),quartz:m(0x9cb8b7,.04,.43,{transparent:true,opacity:.48,depthWrite:false,side:T.DoubleSide}),
 dummy:m(0x536d70,.38,.45),datum:m(0x657a7e,.30,.51),blind:m(0x333837,.12,.77)
};
function shapeRect(w,h){const s=new T.Shape();s.moveTo(-w/2,-h/2);s.lineTo(w/2,-h/2);s.lineTo(w/2,h/2);s.lineTo(-w/2,h/2);s.closePath();return s}
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g}
function hole(s,x,y,r,n=12){const p=new T.Path();for(let i=0;i<n;i++){const a=-2*Math.PI*i/n,xx=x+r*Math.cos(a),yy=y+r*Math.sin(a);i?p.lineTo(xx,yy):p.moveTo(xx,yy)}p.closePath();s.holes.push(p)}
function slot(s,x,y,w,h){const p=new T.Path();p.moveTo(x-w/2,y-h/2);p.lineTo(x-w/2,y+h/2);p.lineTo(x+w/2,y+h/2);p.lineTo(x+w/2,y-h/2);p.closePath();s.holes.push(p)}
function segment(g,w,h,d,r){return extr(rr(w,h,r),d)}
export function createPhysical(){
 const root=new T.Group();root.name='RTP-600xp reconstructed passive NIST station';const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,name,owner,pos,action=null)=>{o.name=name;o.position.fromArray(pos);o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,owner);if(o.material.transparent)glazing.add(o)}return o};
 const group=(name,p= root,pos=[0,0,0])=>add(p,new T.Group(),name,null,pos);
 const mesh=(p,n,o,geo,mat,pos,act=null)=>add(p,new T.Mesh(geo,mats[mat]||mat),n,o,pos,act);
 const box=(p,n,o,xyz,dim,mat,act=null)=>mesh(p,n,o,new T.BoxGeometry(...dim),mat,xyz,act);
 const round=(p,n,o,xyz,dims,mat,r=.003,act=null)=>mesh(p,n,o,extr(rr(dims[0],dims[1],r),dims[2]),mat,xyz,act);
 const cyl=(p,n,o,xyz,r,h,mat,axis='y',act=null)=>{const g=new T.CylinderGeometry(r,r,h,40);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return mesh(p,n,o,g,mat,xyz,act)};
 const ring=(p,n,o,xyz,ro,ri,d,mat,axis='z')=>{const s=new T.Shape();s.absarc(0,0,ro,0,Math.PI*2,false);const h=new T.Path();h.absarc(0,0,ri,0,Math.PI*2,true);s.holes.push(h);const g=extr(s,d);if(axis==='y')g.rotateX(-Math.PI/2);return mesh(p,n,o,g,mat,xyz)};
 const bar=(p,n,o,a,b,r,mat,act=null)=>{const x=new T.Vector3(...a),y=new T.Vector3(...b),d=y.clone().sub(x),z=cyl(p,n,o,x.clone().add(y).multiplyScalar(.5).toArray(),r,d.length(),mat,'y',act);z.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return z};
 const plaque=(p,n,o,xyz,w,h,lines,ink='#e8e2cf',bg=null,back=false)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});const z=mesh(p,n,o,new T.PlaneGeometry(w,h),mat,xyz);if(back)z.rotation.y=Math.PI;z.userData.documentaryLabel={w,h,lines,ink,background:bg};labels.push(z);return z};
 function paint(){for(const o of labels){const q=o.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(64,Math.round(q.w*9000));c.height=Math.max(32,Math.round(q.h*9000));const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);if(q.background){x.fillStyle=q.background;x.fillRect(0,0,c.width,c.height)}x.fillStyle=q.ink;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(c.height/(q.lines.length*1.4))+'px "Twentieth Century", sans-serif';q.lines.forEach((s,i)=>x.fillText(s,c.width/2,(i+.5)*c.height/q.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;o.material.map=t;o.material.needsUpdate=true}}
 const bench=group('Photo-informed stainless support bench'),cab=group('Metric oven cabinet'),panel=group('Passive photographed control column',cab),fixed=group('Illustrative stationary dry guide assembly',cab),door=group('Rigid translating door and dry isolation carrier',cab),rear=group('OEM rear exterior blank relief',cab),console=group('Offset photographic passive terminal'),duct=group('External corrugated silhouette',cab);
 // Nominal cabinet envelope x +/-305, y 0..350, z +/-290 mm; exterior seams are inferred.
 box(cab,'Dark lower structural tray','cabinet',[0,.016,0],[.600,.016,.570],'base');
 box(cab,'Cabinet top cover','cabinet',[0,.342,0],[.610,.016,.580],'top');
 for(const x of [-.300,.300])box(cab,'Cabinet formed side cover '+x,'cabinet',[x,.174,0],[.010,.320,.580],'shell');
 box(cab,'Cabinet rear structural panel','cabinet',[0,.174,-.285],[.590,.320,.010],'shell');
 // Portal opening x -34..264, y 60..215 mm. Not a cutaway process chamber.
 box(cab,'Front stationary left fascia','cabinet',[-.1645,.174,.285],[.261,.320,.010],'shell');
 box(cab,'Front stationary right return','cabinet',[.2795,.174,.285],[.031,.320,.010],'shell');
 box(cab,'Front stationary upper fascia','cabinet',[.115,.2745,.285],[.298,.119,.010],'shell');
 box(cab,'Front stationary lower apron','cabinet',[.115,.038,.285],[.298,.044,.010],'shell');
 // Upper front bevel strip, joined to top and face, without oversized generic block.
 const lip=new T.Shape();lip.moveTo(-.015,-.010);lip.lineTo(.003,-.010);lip.lineTo(.003,.010);lip.lineTo(-.015,.002);lip.closePath();const lg=extr(lip,.588);lg.rotateY(Math.PI/2);mesh(cab,'Formed upper front chamfered lip','cabinet',lg,'top',[0,.327,.279]);
 for(const x of [-.252,.252])for(const z of [-.238,.238])cyl(cab,'Seated black cabinet foot '+x+' '+z,'cabinet',[x,.004,z],.019,.008,'rubber');
 for(const x of [-.285,.285])for(const z of [-.270,.270])cyl(cab,'Top cover flush fastener '+x+' '+z,'cabinet',[x,.3501,z],.003,.0004,'bolt');
 // Actual physically mounted inert front facia.
 round(panel,'Recessed black control fascia','panel',[-.241,.190,.293],[.119,.282,.008],'black',.004);
 round(panel,'Dark LED readout surround','panel',[-.241,.301,.299],[.073,.028,.004],'rim',.002);
 round(panel,'Unlit reddish LED insert','panel',[-.241,.301,.302],[.061,.018,.003],'led',.001);
 for(let i=0;i<4;i++){const x=-.263+i*.014;for(const y of [.294,.301,.308])box(panel,'Dormant readout segment '+i+' '+y,'panel',[x,y,.304],[.008,.0016,.001],'segment');for(const dx of [-.004,.004])for(const y of [.2975,.3045])box(panel,'Dormant readout vertical segment '+i+' '+dx+' '+y,'panel',[x+dx,y,.304],[.0016,.006,.001],'segment')}
 // Floppy recessed dark slot physically surrounded by pale separate ledges.
 const floppy=rr(.102,.028,.002);slot(floppy,-.003,.004,.076,.004);mesh(panel,'Pale floppy face with real shallow slit','panel',extr(floppy,.007),'pale',[-.241,.259,.300]);
 box(panel,'Dark blind floppy slit backing','panel',[-.244,.263,.3005],[.078,.006,.003],'black');
 round(panel,'Passive floppy eject relief','panel',[-.201,.253,.3045],[.011,.006,.003],'edge',.001);
 ring(panel,'Red cap metallic seat','panel',[-.241,.207,.3005],.024,.019,.007,'silver');cyl(panel,'Unpowered emergency red cap','panel',[-.241,.207,.306],.0193,.011,'red','z');
 for(const [x,y,n]of [[-.276,.158,'POWER ON'],[-.276,.119,'POWER OFF'],[-.207,.158,'EMO RESET'],[-.207,.119,'DOOR UNLOCK']]){
  round(panel,'Seated square bezel '+n,'panel',[x,y,.300],[.019,.019,.006],'edge',.0015);
  round(panel,'Static pale button face '+n,'panel',[x,y,.304],[.014,.014,.004],'pale',.001);
  plaque(panel,'Passive front legend '+n,'panel',[x,y-.014,.2972],.031,.006,[n]);
 }
 ring(panel,'Key socket collar','panel',[-.241,.116,.300],.012,.008,.006,'silver');cyl(panel,'Fixed key face','panel',[-.241,.116,.305],.0085,.005,'bronze','z');
 box(panel,'Passive key horizontal root','panel',[-.241,.115,.309],[.004,.013,.004],'steel');round(panel,'Passive hanging key bow','panel',[-.241,.0965,.309],[.013,.024,.003],'bronze',.003);box(panel,'Passive hanging key stem','panel',[-.241,.078,.309],[.005,.014,.003],'bronze');
 for(let i=0;i<4;i++){const x=-.278+i*.024;cyl(panel,'Dark passive indicator '+i,'panel',[x,.092,.299],.0032,.004,'dark','z')}
 // True separate flange and closed blind interior; no active process chamber.
 for(const [n,x,y,w,h] of [['left',-.028,.1375,.012,.155],['right',.258,.1375,.012,.155],['top',.115,.209,.274,.012],['bottom',.115,.066,.274,.012]])box(fixed,'Fixed dark portal frame '+n,'chamber',[x,y,.281],[w,h,.018],'rim');
 box(fixed,'Opaque blind back of dry display enclosure','chamber',[.115,.138,-.2425],[.290,.134,.009],'blind');
 for(const x of [-.030,.260])box(fixed,'Closed shallow cavity wall '+x,'chamber',[x,.139,.0175],[.008,.142,.515],'blind');
 box(fixed,'Closed dry display floor','chamber',[.115,.069,.0175],[.282,.008,.515],'blind');box(fixed,'Closed dry display ceiling','chamber',[.115,.207,.0175],[.282,.008,.515],'blind');
 // Fixed guide channel, sliding interior rail supported by its bottom, no solid interpenetration.
 for(const x of [-.016,.246]){
  box(fixed,'Grounded stationary guide support '+x,'chamber',[x,.075,.050],[.012,.004,.446],'steel');
  box(fixed,'Guide lower bed '+x,'chamber',[x,.079,.052],[.014,.004,.452],'steel');
  for(const dx of [-.006,.006])box(fixed,'Guide side channel wall '+x+' '+dx,'chamber',[x+dx,.091,.052],[.002,.020,.452],'steel');
  box(door,'Continuously supported moving slider '+x,'door',[x,.087,.036],[.009,.012,.502],'silver');
  box(door,'Slider to door seated bracket '+x,'door',[x,.097,.284],[.009,.025,.015],'steel');
 }
 // Door face rear exactly seats against stationary frame at z=.290; positive dry motion separates.
 round(door,'Moving rectangular outer door flange','door',[.115,.135,.297],[.286,.144,.014],'edge',.003);
 round(door,'Matching warm raised rectangular door face','door',[.115,.135,.308],[.274,.132,.010],'shell',.004);
 box(door,'Upper door beveled trim','door',[.115,.192,.314],[.260,.010,.004],'top');
 for(const x of [-.005,.235]){
  round(door,'Recessed vertical dark handle socket '+x,'door',[x,.133,.315],[.016,.049,.004],'black',.002);
  bar(door,'Seated handle support '+x,'door',[x,.144,.316],[x,.117,.335],.0045,'silver','door');
 }
 bar(door,'Single long documentary door pull bar','door',[-.005,.117,.335],[.235,.117,.335],.005,'silver','door');
 // Figure 4-16 topology: attached plate rests on inner door lip, representative dimensions only.
 box(door,'Door inner carrier supporting lip','tray',[.115,.110,.277],[.218,.006,.027],'steel');
 box(door,'Door inner carrier support return','tray',[.115,.103,.286],[.218,.016,.008],'steel');
 const plate=shapeRect(.210,.230);hole(plate,0,.014,.078,64);const pg=extr(plate,.005);pg.rotateX(-Math.PI/2);mesh(door,'Translucent isolation tray with real circular aperture','tray',pg,'quartz',[.115,.1155,.171]);
 // Rectangular carrier rear edge z=.286 joins real lip; fixed blind interior has clearance.
 for(let k=0;k<3;k++){const a=2*Math.PI*k/3+.3;const pr=box(door,'Inferred dry carrier rim support '+k,'tray',[.115+.0795*Math.cos(a),.117,.157+.0795*Math.sin(a)],[.013,.004,.0036],'datum');pr.rotation.y=-a}
 cyl(door,'Inert nominal 150 mm display disc','tray',[.115,.120,.157],.075,.002,'dummy');
 // No live electronics or utility service; only passive shallow exterior equipment shapes.
 plaque(cab,'Model identification mark','cabinet',[.142,.318,.2902],.100,.017,['RTP-600xp'],'#42413b');
 // External corrugated duct silhouette from NIST cover, not a connected service route.
 cyl(duct,'Seated opaque top silhouette collar','duct',[.132,.354,-.218],.047,.009,'steel');
 cyl(duct,'External closed corrugated silhouette core','duct',[.132,.536,-.218],.036,.355,'steel');
 for(let i=0;i<57;i++)cyl(duct,'External corrugated ring '+i,'duct',[.132,.362+i*.00615,-.218],.039,.0032,'silver');
 cyl(duct,'Opaque top termination','duct',[.132,.714,-.218],.038,.007,'steel');
 // Rear photograph is not available; this face follows OEM Fig 2-1, blank and disconnected.
 box(rear,'Rear inset closed service substrate','rear',[0,.181,-.292],[.558,.267,.006],'edge');
 function rearVent(name,x,y,w,h,n){const s=rr(w,h,.003),gap=w/(n+2);for(let j=0;j<n;j++)slot(s,(j-(n-1)/2)*gap,0,.0035,h-.012);mesh(rear,name,'rear',extr(s,.004),'steel',[x,y,-.299]);box(rear,name+' blind backing','rear',[x,y,-.296],[w,h,.004],'dark')}
 rearVent('Left OEM rounded ventilation slot bank',.176,.272,.108,.09,11);
 rearVent('Right OEM upper narrow slot bank',-.176,.294,.131,.038,15);
 round(rear,'Left twin circular blank plate','rear',[.180,.148,-.297],[.119,.064,.006],'steel',.002);
 const plug=(n,x,y,r,mat='steel')=>{ring(rear,n+' seated collar','rear',[x,y,-.298],r,r*.63,.006,mat);cyl(rear,n+' opaque blind center','rear',[x,y,-.3018],r*.65,.005,'dark','z')};
 for(const x of [.145,.215])plug('Twin blank circular detail '+x,x,.148,.014);
 plug('Small lower left blank relief',.23,.075,.006);
 plug('Fixed disconnected cable-exit relief',.055,.095,.016);
 for(let j=0;j<6;j++)plug('Central blank circular silhouette '+(j+1),0,.291-j*.034,.010);
 plug('Central lower different blank flange',0,.073,.014,'silver');
 round(rear,'Right computer slot cover housing','rear',[-.176,.189,-.297],[.125,.154,.006],'dark',.003);
 for(let j=0;j<8;j++){const y=.253-j*.018;round(rear,'Passive stacked blank slot '+j,'rear',[-.176,y,-.301],[.112,.013,.005],'steel',.001);if([1,5,6].includes(j))round(rear,'Closed connector silhouette '+j,'rear',[-.176,y,-.305],[.035,.006,.004],'dark',.001)}
 for(const x of [-.057,-.087])plug('Lower right passive fuse face '+x,x,.074,.0065);
 round(rear,'Lower right blank rectangular socket outline','rear',[-.157,.075,-.298],[.055,.022,.006],'steel',.003);round(rear,'Lower right opaque rectangular blank','rear',[-.157,.075,-.302],[.041,.012,.004],'black',.002);plug('Outer round blank',-.240,.076,.008);
 for(const x of [-.263,.263])for(const y of [.066,.305])cyl(rear,'Seated passive rear corner fastener '+x+' '+y,'rear',[x,y,-.297],.0035,.004,'bolt','z');
 // Support bench: true perforation in exposed right deck, solid under cabinet; nominal bench dimensions inferred.
 box(bench,'Solid stainless deck under metric cabinet','bench',[-.040,-.010,.035],[.670,.020,.752],'steel');
 const perf=shapeRect(.414,.752);
 for(let ix=0;ix<24;ix++)for(let iz=0;iz<43;iz++)hole(perf,(ix-11.5)*.0168,(iz-21)*.0168,.0031,8);
 const bd=extr(perf,.006);bd.rotateX(-Math.PI/2);mesh(bench,'True perforated stainless terminal deck','bench',bd,'steel',[.502,-.003,.035]);
 for(const z of [-.348,.418])box(bench,'Stainless tabletop edge rail '+z,'bench',[.167,-.025,z],[1.112,.05,.014],'silver');
 for(const x of [-.382,.716])box(bench,'Stainless lateral tabletop rail '+x,'bench',[x,-.025,.035],[.014,.05,.752],'steel');
 for(const z of [-.319,.389])box(bench,'Bench actual upper welded support beam '+z,'bench',[.17,-.028,z],[1.056,.044,.036],'steel');
 for(const x of [-.34,.68])for(const z of [-.319,.389]){
  box(bench,'Bench square support leg '+x+' '+z,'bench',[x,-.397,z],[.036,.694,.036],'steel');
  cyl(bench,'Bench adjustable foot stem '+x+' '+z,'bench',[x,-.753,z],.010,.030,'steel');cyl(bench,'Bench seated black foot '+x+' '+z,'bench',[x,-.776,z],.022,.018,'rubber');
 }
 for(const z of [-.319,.389])box(bench,'Bench longitudinal lower brace '+z,'bench',[.17,-.62,z],[.984,.025,.028],'steel');
 for(const x of [-.34,.68])box(bench,'Bench transverse lower brace '+x,'bench',[x,-.62,.035],[.028,.025,.672],'steel');
 // Under terminal deck local carrier rails, physically seated from underside.
 for(const z of [-.25,.12,.32])box(bench,'Terminal deck under support '+z,'bench',[.50,-.018,z],[.392,.024,.027],'steel');
 // Offset NIST flat monitor, actual black base and individual keyboard.
 cyl(console,'Monitor seated elliptic foot','console',[.490,.009,-.118],.115,.018,'black').scale.set(1,1,.76);
 box(console,'Monitor foot upright support','console',[.490,.072,-.118],[.044,.126,.045],'dark');
 round(console,'Black monitor back enclosure','console',[.490,.223,-.111],[.278,.207,.045],'black',.007);
 round(console,'Black front monitor bezel','console',[.490,.223,-.085],[.269,.198,.010],'rim',.004);
 round(console,'Unpowered opaque monitor glass','console',[.490,.226,-.078],[.248,.167,.006],'display',.003);
 plaque(console,'Passive dark monitor bezel name','console',[.490,.133,-.0798],.067,.006,['MONITOR'],'#c8c4b7');
 const kbd=group('Individual passive keyboard',console,[.505,.010,.156]);
 box(kbd,'Black keyboard seated base','console',[0,0,0],[.360,.020,.128],'black');
 // Keys seated on the base top; several rows and keypad, individual visible key reliefs.
 for(let r=0;r<5;r++)for(let c=0;c<19;c++){
  if(r===4&&c>=4&&c<=10)continue;
  const x=-.165+c*.0183,z=-.049+r*.023;
  round(kbd,'Inert keyboard individual key '+r+' '+c,'console',[x,.0125,z],[.015,.016,.005],'key',.0015).rotation.x=-Math.PI/2;
 }
 box(kbd,'Inert keyboard spacebar','console',[-.036,.013,.043],[.125,.008,.019],'key');
 box(console,'Mouse pad seated on perforated deck','console',[.625,.0015,.326],[.125,.003,.104],'dark');
 cyl(console,'Mouse seated lower foot','console',[.625,.005,.326],.023,.004,'black').scale.set(.82,1,1.32);
 const mouse=mesh(console,'Passive mouse body','console',new T.SphereGeometry(.030,28,14),'pale',[.625,.0171,.326]);mouse.scale.set(.82,.47,1.36);
 box(console,'Passive mouse center seam','console',[.625,.030,.321],[.002,.004,.022],'black');
 const lead=new T.CatmullRomCurve3([[.625,.0171,.2855],[.625,.010,.274],[.600,.004,.259],[.520,.0025,.247],[.430,.0025,.246],[.355,.0025,.250]].map(a=>new T.Vector3(...a)));mesh(console,'Observed passive mouse lead, disconnected model segment','console',new T.TubeGeometry(lead,64,.0025,8,false),'rubber',[0,0,0]);
 const ctl=group('Passive independent small controller',console,[0,0,.075]);
 box(ctl,'Small observed independent controller housing','console',[.636,.038,-.043],[.115,.076,.100],'dark');
 round(ctl,'Small controller dark unlit display face','console',[.636,.050,.009],[.095,.032,.004],'rim',.002);
 round(ctl,'Small unlit controller insert','console',[.636,.050,.012],[.081,.021,.003],'led',.001);
 for(const x of [.608,.625,.642,.659])cyl(ctl,'Small controller inert key '+x,'console',[x,.025,.009],.004,.004,'pale','z');
 // Pose is a finite dry display translation only. Original geometry/solver remains independent.
 function apply(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.door)||p.door<0||p.door>maxDoor)throw Error('Invalid dry documentary pose');door.position.z=p.door;root.updateMatrixWorld(true)}
 apply(zero);
 return {root,owners,glazing,parts:{door},apply,paint,labels,groups:{bench,cab,panel,fixed,door,rear,console,duct}}
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(q=>{const o=q.object;if(!o.isMesh||o.material?.transparent||o.material?.opacity===0)return false;for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false})||null}

