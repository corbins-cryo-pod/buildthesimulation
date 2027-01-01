import * as T from 'three';
export const SOURCE=Object.freeze({
 hkust:'https://nfftest.hkust.edu.hk/en/equipment-and-process/equipment-list/other-equipment.html',
 facility:'https://ncf.uic.edu/disco-automatic-dicing-saw/',
 photograph:'https://rrc.uic.edu/wp-content/uploads/sites/112/2020/02/Disco_DAD321_Dicing_Saw.pdf#page=1',
 harvard:'https://cns1.rc.fas.harvard.edu/facilities/docs/2014%20Nanofabrication%20Summer%20School%20-%20Packaging.pdf#page=20',
 diagram:'https://cns1.rc.fas.harvard.edu/facilities/docs/SOP022_r4_1_DAD321%20Dicing%20Saw%20%28SW-1%29.pdf#page=3',
 oem:'https://www.disco.co.jp/eg/products/dicer/dad3220.html'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-07/dad321-static.glb',bytes:156736,sha:'bd64d7ad038ca47bf4006074453ec77ae9ea72b989e46fd785a12b9b510c2c39'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-07.glb.gz',bytes:28347,sha:'1a882fd3c8c16aae5801e8e21e7fadf6d45b8702cca9378bae9a0091ee32f6f9',rawBytes:81088,rawSha:'c87731127147048c3a0b796e4a9e5fd269f58d45001c7abca60a64fec4fb1897'})
});
export const nominal=Object.freeze([.500,1.455,1.050]),maxDoor=78*Math.PI/180,zero=Object.freeze({door:0});
export const descriptions=Object.freeze({
 cabinet:'HKUST nominal 500 × 1050 × 1455 mm legacy cabinet; photo-informed warm sheet-metal case, toe recess and front console ledge. These subdivisions and rear surfaces are inferred.',
 controls:'UIC and Harvard photographs show a dark upper panel, recessed CRT, two narrow gauge windows, round dial, a vertical group of controls and red mushroom cap. All modeled controls are passive; no live settings.',
 door:'Observed angled splash-cover silhouette, true rectangular aperture, smoked viewing insert and low dark handle. Harvard identifies the splash cover as movable. Only the reconstructed dry cover swings; dimensions and hinge geometry inferred.',
 chamber:'Actual closed blind dry cavity with stationary side and rear supports, no operating chamber or services.',
 stage:'Inferred guarded circular holder, inert 100 mm printed reference disc and fixed chuck support. Separate right exterior round platform reflects source photos. No stage axes, cutting, vacuum, spindle rotation or specimen transfer.',
 spindle:'Fixed opaque capped representation of the single-head housing and passive microscope silhouette. No operative spindle, blade, optical alignment or process settings.',
 keyboard:'Observed long console keyboard with distinct small rectangular pale keys and dark groups. All source keys are passive, and labels are documentary only.',
 beacon:'UIC photograph includes a tall external segmented tower beacon. Optional photographic accessory, not part of the 1455 mm bare enclosure; no signal state.',
 cable:'Observed hanging coiled dark exterior lead, represented as one passive capped curve; no wiring or live connection.',
 rear:'Inferred plain rear access panel, passive blank recesses and fastening relief; no measured source arrangement or actual service connections.',
 identity:'Documentary model identifier and cautions, not a real machine screen or command.'
});
export const views=Object.freeze({
 overview:{t:[.22,.87,.04],d:[1.35,.65,2.65],span:2.04},
 front:{t:[.22,.82,.04],d:[0,.10,2.8],span:1.96},
 side:{t:[0,.78,0],d:[-2.6,.45,.16],span:1.90},
 rear:{t:[0,.78,0],d:[1.4,.46,-2.4],span:2.20},
 controls:{t:[0,1.272,.09],d:[.12,.20,1.7],span:.62},
 chamber:{t:[-.073,.99,.24],d:[-.65,.72,1.55],span:.75},
 door:{t:[-.105,1.085,.27],d:[.53,.42,1.6],span:.79},
 stage:{t:[-.090,.895,.24],d:[.24,1.18,1.50],span:.48},
 keyboard:{t:[0,.83,.47],d:[.12,1.2,1.35],span:.58},
 rearDetail:{t:[0,.62,-.50],d:[.28,.18,-1.8],span:1.20}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const material=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const mats={shell:material(0xceccc0,.18,.53),steel:material(0x9b9f97,.70,.41),edge:material(0x777d78,.60,.41),darksteel:material(0x515654,.42,.55),black:material(0x171a1a,.04,.62),dark:material(0x272c2b,.08,.58),screen:material(0x192124,.01,.75),rubber:material(0x161819,0,.89),red:material(0xb42118,.04,.40),amber:material(0xb47a22,.06,.47),green:material(0x365b39,.035,.53),yellow:material(0xc2a549,.08,.52),pale:material(0xd7d5c3,.04,.51),teal:material(0x378085,.12,.55),dummy:material(0x667e87,.42,.42),blind:material(0x343a37,.22,.65),window:new T.MeshStandardMaterial({color:0x425c60,metalness:0,roughness:.26,transparent:true,opacity:.34,depthWrite:false,side:T.DoubleSide})};
function circlePath(r,reverse=false,n=96){const s=new T.Path();for(let i=0;i<n;i++){const t=(reverse?-1:1)*2*Math.PI*i/n,x=r*Math.cos(t),y=r*Math.sin(t);i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g}
export function createPhysical(){
 const root=new T.Group();root.name='DISCO DAD321 photo-informed dry documentary reconstruction';const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,name,owner,pos,action=null)=>{o.name=name;o.position.fromArray(pos);o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,owner);if(o.material.transparent)glazing.add(o)}return o};
 const group=(n,p=root,pos=[0,0,0])=>add(p,new T.Group(),n,null,pos);
 const mesh=(p,n,o,g,mat,pos,act=null)=>add(p,new T.Mesh(g,mats[mat]||mat),n,o,pos,act);
 const box=(p,n,o,pos,d,mat,act=null)=>mesh(p,n,o,new T.BoxGeometry(...d),mat,pos,act);
 const round=(p,n,o,pos,d,mat,r=.003,act=null)=>mesh(p,n,o,extr(rr(d[0],d[1],r),d[2]),mat,pos,act);
 const cyl=(p,n,o,pos,r,h,mat,axis='y',act=null,nv=64)=>{const g=new T.CylinderGeometry(r,r,h,nv);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return mesh(p,n,o,g,mat,pos,act)};
 const ann=(p,n,o,pos,ro,ri,d,mat,axis='y',act=null)=>{const s=new T.Shape(circlePath(ro).getPoints());s.holes.push(circlePath(ri,true));const g=extr(s,d);if(axis==='y')g.rotateX(Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,mat,pos,act)};
 const bar=(p,n,o,a,b,r,mat,act=null)=>{const x=new T.Vector3(...a),y=new T.Vector3(...b),d=y.clone().sub(x),m=cyl(p,n,o,x.clone().add(y).multiplyScalar(.5).toArray(),r,d.length(),mat,'y',act);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m};
 const plaque=(p,n,o,pos,w,h,lines,ink='#e8e2cf',horizontal=false,back=false)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide}),z=mesh(p,n,o,new T.PlaneGeometry(w,h),mat,pos);if(horizontal)z.rotation.x=-Math.PI/2;if(back)z.rotation.y=Math.PI;z.userData.documentaryLabel={w,h,lines,ink,background:null};labels.push(z);return z};
 function paint(){for(const o of labels){const q=o.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(64,Math.round(q.w*9000));c.height=Math.max(32,Math.round(q.h*9000));const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle=q.ink;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(c.height/(q.lines.length*1.4))+'px "Twentieth Century", sans-serif';q.lines.forEach((s,i)=>x.fillText(s,c.width/2,(i+.5)*c.height/q.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;o.material.map=t;o.material.needsUpdate=true}}
 const cab=group('Fixed warm-grey cabinet'),rear=group('Fixed rear surround'),panel=group('Upper legacy console'),cell=group('Static blind work enclosure'),door=group('Rigid dry splash-cover hinge',root,[-.105,1.115,.109]),stage=group('Inert illustrative sample cradle'),head=group('Fixed capped head and right platform'),keys=group('Front console keys'),beacon=group('Optional source photo tower'),lead=group('Passive exterior coiled cable');
 // Nominal metal cabinet remains .500 m wide, 1.455 m high, 1.050 m deep.
 box(cab,'Grounded recessed lower plinth','cabinet',[0,.058,0],[.466,.048,1.012],'darksteel');
 for(const x of [-.19,.19])for(const z of [-.46,.43]){cyl(cab,'Dark adjustable floor pad '+x+' '+z,'cabinet',[x,.012,z],.030,.024,'rubber');cyl(cab,'Seated cabinet foot stem '+x+' '+z,'cabinet',[x,.030,z],.014,.020,'steel')}
 for(const x of [-.237,.237])box(cab,'Formed lower side shell '+x,'cabinet',[x,.417,0],[.026,.670,1.05],'shell');
 box(cab,'Lower rear sheet cover','rear',[0,.417,-.512],[.474,.670,.026],'shell');
 box(cab,'Lower inner base plate','cabinet',[0,.086,0],[.478,.014,1.03],'steel');
 box(cab,'Lower enclosed worktop','cabinet',[0,.771,0],[.500,.038,1.05],'steel');
 // Fixed visible service panel deliberately supported at sides, base and top.
 box(cab,'Cream lower front fixed face','cabinet',[0,.421,.503],[.474,.670,.020],'shell');
 for(const x of [-.222,.222])for(const y of [.116,.720])cyl(cab,'Lower captive screw '+x+' '+y,'cabinet',[x,y,.515],.004,.005,'steel','z',null,24);
 box(cab,'Passive lower front recessed identification backing','identity',[0,.721,.515],[.182,.044,.004],'pale');
 plaque(cab,'Dry-only lower front identity','identity',[0,.721,.5171],.165,.030,['DOCUMENTARY','DRY MODEL'],'#3e413c');
 // Left side actual through grille apertures in a separately attached frame;
 // dark blind back closes the recess without service access.
 const grill=rr(.265,.250,.006);
 for(let j=0;j<14;j++){const h=rr(.214,.008,.002);const pts=h.getPoints().map(v=>new T.Vector2(v.x,v.y-.110+j*.017));const ph=new T.Path(pts);ph.closePath();grill.holes.push(ph)}
 const gg=extr(grill,.005);gg.rotateY(-Math.PI/2);mesh(cab,'External left cooling grille with true slot relief','cabinet',gg,'edge',[-.251,.360,-.264]);
 // Side shell serves as blind slot backing; recessed vent plate not functional.
 // Upper rear spine above lower worktop and thick formed upper fascia.
 for(const x of [-.237,.237])box(rear,'Upper fixed side wall '+x,'cabinet',[x,1.1125,-.226],[.026,.645,.598],'shell');
 box(rear,'Upper rear metal face','rear',[0,1.1125,-.512],[.474,.645,.026],'shell');
 box(rear,'Upper top cabinet cover','cabinet',[0,1.445,-.226],[.500,.020,.598],'shell');
 box(rear,'Upper fixed opaque front enclosure closure','cabinet',[0,1.1125,.055],[.474,.645,.034],'steel');
 box(rear,'Upper cabinet internal floor','cabinet',[0,.806,-.226],[.480,.032,.594],'steel');
 round(panel,'Black upper console face','controls',[0,1.288,.080],[.482,.284,.024],'black',.009);
 // Separate CRT bezel with true front aperture and seated dark curved-looking screen.
 const b=rr(.233,.154,.012),hp=rr(.194,.116,.010);b.holes.push(new T.Path(hp.getPoints()));
 // Actual stepped CRT bezel: original front aperture, larger rear
 // recess and a separately grounded backing. No bezel/display solid
 // interpenetration, and no display suspended above the fascia.
 mesh(panel,'Recessed CRT surround with actual rectangle','controls',extr(b,.0025),'dark',[.050,1.289,.10525]);
 const crtRear=rr(.233,.154,.012),crtRebate=rr(.198,.120,.011);crtRear.holes.push(new T.Path(crtRebate.getPoints()));
 mesh(panel,'Rear CRT surround with true enlarged display recess','controls',extr(crtRear,.012),'dark',[.050,1.289,.098]);
 round(panel,'Seated opaque CRT backing','controls',[.050,1.289,.094],[.196,.118,.004],'dark',.011);
 round(panel,'Blank unpowered CRT display','controls',[.050,1.289,.100],[.196,.118,.008],'screen',.011);
 plaque(panel,'Blank CRT documentary title','identity',[.050,1.289,.1041],.169,.044,['DRY VIEW','NO LIVE READINGS'],'#87989a');
 plaque(panel,'DAD321 observed model word','identity',[-.145,1.397,.0921],.155,.029,['DISCO  DAD321'],'#e4dfd0');
 // Two narrow unpowered gauge windows, fixed dial with printed neutral ticks.
 for(const x of [-.195,-.163]){round(panel,'Narrow metal gauge bezel '+x,'controls',[x,1.277,.096],[.026,.103,.010],'edge',.003);round(panel,'Dark gauge window '+x,'controls',[x,1.277,.103],[.018,.090,.006],'screen',.0015);for(let j=0;j<9;j++)box(panel,'Passive gauge graduation '+x+' '+j,'controls',[x,1.238+.009*j,.1062],[j%4===0?.012:.007,.0012,.0004],'pale')}
 cyl(panel,'Circular passive dial bezel','controls',[-.111,1.250,.100],.027,.016,'edge','z');
 cyl(panel,'Circular dark dial face','controls',[-.111,1.250,.110],.022,.007,'screen','z');
 for(let j=0;j<11;j++){const a=(-.8+j*.16)*Math.PI,v=box(panel,'Unnumbered dial tick '+j,'controls',[-.111+.017*Math.cos(a),1.250+.017*Math.sin(a),.1136],[.003,.0014,.0004],'pale');v.rotation.z=a}
 const needle=box(panel,'Fixed neutral dial marker','controls',[-.111,1.250,.1136],[.002,.023,.0004],'edge');needle.rotation.z=.57;
 for(const [y,mat] of [[1.379,'green'],[1.330,'darksteel'],[1.285,'black']]){cyl(panel,'Right passive control seat '+y,'controls',[.207,y,.097],.015,.012,'edge','z');cyl(panel,'Unpowered control cap '+y,'controls',[.207,y,.109],.011,.016,mat,'z')}
 cyl(panel,'Seated emergency yellow collar','controls',[.205,1.194,.099],.028,.018,'yellow','z');cyl(panel,'Red unpowered mushroom face','controls',[.205,1.194,.116],.023,.019,'red','z');
 plaque(panel,'Emergency cap identity','identity',[.205,1.155,.0921],.058,.019,['EMO'],'#e2cbb7');
 // True inclined aperture and hinged cover. Closed plane extends forward
 // from the transverse axis; side panels are stationary and clear it.
 box(cell,'Closed grounded blind chamber floor','stage',[-.105,.812,.228],[.274,.044,.290],'blind');
 box(cell,'Left fixed chamber side shell','chamber',[-.239,.896,.233],[.022,.171,.304],'shell');
 box(cell,'Center fixed chamber separator shell','chamber',[.029,.896,.233],[.022,.171,.304],'shell');
 box(cell,'Fixed chamber rear lip','chamber',[-.105,.975,.071],[.274,.285,.024],'steel');
 box(cell,'Grounded fixed front rim support','chamber',[-.105,.804,.416],[.274,.028,.020],'steel');
 box(cell,'Fixed front low chamber rim','chamber',[-.105,.8075,.416],[.274,.015,.020],'steel');
 // The closure rotates about a physically continuous stationary pin.
 for(const x of [-.241,.031]){box(cell,'Fixed splash hinge mount '+x,'door',[x,1.110,.091],[.030,.047,.061],'edge');ann(cell,'Fixed splash hinge knuckle '+x,'door',[x,1.115,.109],.013,.008,.031,'steel','x')}
 cyl(cell,'Continuous stationary splash hinge pin','door',[-.105,1.115,.109],.0075,.302,'edge','x');
 for(const x of [-.070,.070]){ann(door,'Moving splash hinge sleeve '+x,'door',[x,0,0],.012,.008,.044,'steel','x','door');box(door,'Moving splash hinge leaf '+x,'door',[x,-.028,0],[.032,.038,.012],'steel','door')}
 const shell=rr(.240,.382,.009),opening=rr(.203,.290,.006);
 shell.holes.push(new T.Path(opening.getPoints().map(v=>new T.Vector2(v.x,v.y+.018))));
 // Two solid source layers form a true stepped aperture, preserving the
 // outer cover silhouette and original front viewing opening. The pane
 // contacts the front shoulder and rear retainer axially, but occupies
 // neither frame solid. The rear rebate has 1 mm radial pane clearance.
 mesh(door,'Sloped splash cover with true rectangular aperture','door',extr(shell,.0075),'steel',[0,-.207,.00625],'door');
 const rearFrame=rr(.240,.382,.009),rebate=rr(.209,.296,.006);
 rearFrame.holes.push(new T.Path(rebate.getPoints().map(v=>new T.Vector2(v.x,v.y+.018))));
 mesh(door,'Rear splash frame with true enlarged glazing rebate','door',extr(rearFrame,.0125),'steel',[0,-.207,-.00375],'door');
 round(door,'Smoked rectangular splash viewing insert','door',[0,-.189,0],[.207,.294,.005],'window',.006);
 const lip=new T.Shape(rebate.getPoints()),lipHole=rr(.200,.287,.006);lip.holes.push(new T.Path(lipHole.getPoints()));mesh(door,'Shallow inner glazing retaining lip','door',extr(lip,.005),'dark',[0,-.189,-.005],'door');
 for(const x of [-.082,.082])box(door,'Fixed-to-cover handle base '+x,'door',[x,-.369,.015],[.024,.020,.014],'dark','door');
 bar(door,'Dark passive splash cover handle', 'door',[-.096,-.369,.026],[.096,-.369,.026],.007,'black','door');
 plaque(door,'Cover dry identity plate','identity',[0,-.349,.0101],.088,.022,['DRY COVER'],'#352f23');
 // Stationary specimen cradle, true ring and supported inert 100 mm disk,
 // with no operative spindle or calibrated work-stage axes.
 box(stage,'Static seated cradle base','stage',[-.105,.849,.219],[.201,.034,.213],'darksteel');
 cyl(stage,'Static circular support body','stage',[-.105,.876,.219],.093,.022,'steel');
 cyl(stage,'Circular inert support bed','stage',[-.105,.892,.219],.082,.010,'darksteel');
 ann(stage,'Actual open wafer frame annulus','stage',[-.105,.900,.219],.083,.061,.008,'steel');
 cyl(stage,'Inert printed backing membrane','stage',[-.105,.900,.219],.062,.004,'teal');
 cyl(stage,'Nominal 100 mm inert wafer witness','stage',[-.105,.905,.219],.050,.006,'dummy');
 // Documentary printed dots only, never a cut pattern or path.
 for(let j=-3;j<=3;j++)for(let k=-3;k<=3;k++){if(j*j+k*k>15)continue;cyl(stage,'Decorative printed wafer dot '+j+' '+k,'identity',[-.105+j*.011,.9081,.219+k*.011],.0014,.00024,'pale','y',null,12)}
 // Capped fixed head relief and passive optical-silhouette housing.
 box(head,'Fixed left opaque head support','spindle',[-.106,.978,.0935],[.142,.106,.023],'darksteel');
 round(head,'Capped opaque single-head housing','spindle',[-.106,.971,.131],[.132,.072,.064],'darksteel',.012);
 cyl(head,'Opaque seated stationary inspection relief','spindle',[-.106,.958,.172],.027,.025,'edge','z');
 cyl(head,'Dark sealed head end cap','spindle',[-.106,.958,.188],.021,.013,'black','z');
 // Right observed pale cover over separate circular plate, static only.
 box(head,'Right grounded blind platform base','stage',[.141,.815,.277],[.195,.044,.282],'blind');
 cyl(head,'Right passive circular pedestal','stage',[.141,.850,.293],.086,.030,'steel');
 cyl(head,'Right stationary circular platform','stage',[.141,.868,.293],.079,.008,'darksteel');
 box(head,'Right pale housing rear mount','spindle',[.142,.995,.079],[.183,.190,.065],'steel');
 round(head,'Observed right opaque pale head cover','spindle',[.142,.997,.172],[.180,.184,.124],'shell',.010);
 plaque(head,'Right passive cover caution','identity',[.142,.944,.2341],.102,.030,['NO LIVE','OPTICS'],'#393a30');
 // Front slope console ledge and separate groups of true raised keys.
 box(keys,'Grounded stainless front console ledge','keyboard',[0,.8155,.4715],[.500,.051,.107],'steel');
 box(keys,'Dark fixed keypad substrate','keyboard',[.063,.845,.468],[.345,.010,.107],'dark');
 for(let r=0;r<4;r++)for(let j=0;j<14;j++){const x=-.095+j*.023,z=.429+r*.024;const color=j<5?'darksteel':r===0&&j===13?'red':j>9?'pale':(r===0?'pale':'edge');box(keys,'Seated inert keypad key '+r+' '+j,'keyboard',[x,.852,z],[.019,.006,.018],color)}
 for(const [j,txt] of [[0,'F1'],[1,'F2'],[2,'F3'],[3,'F4']])plaque(keys,'Passive function key word '+txt,'identity',[-.095+j*.023,.8551,.429],.015,.012,[txt],'#e1ddd0',true);
 plaque(keys,'Front console inert label','identity',[.063,.8501,.416],.094,.007,['PASSIVE KEYS'],'#e5e1d4',true);
 // Optional UIC beacon, solid tower stack with actual seated joints.
 cyl(beacon,'Photo beacon grounded base','beacon',[-.165,1.468,-.25],.029,.026,'darksteel');
 cyl(beacon,'Beacon stationary stem','beacon',[-.165,1.554,-.25],.013,.146,'steel');
 for(const [i,mat] of ['green','amber','red'].entries()){cyl(beacon,'Unlit tower lens '+i,'beacon',[-.165,1.642+i*.033,-.25],.021,.030,mat);cyl(beacon,'Dark separator '+i,'beacon',[-.165,1.6255+i*.033,-.25],.021,.003,'dark')}
 cyl(beacon,'Opaque tower cap','beacon',[-.165,1.7255,-.25],.021,.005,'pale');
 // Passive hanging coiled lead in front of panel, both capped ends seated
 // to visible housing; it has no conductor or utility semantics.
 box(lead,'Front left inert cable saddle','cable',[-.198,.760,.521],[.025,.028,.012],'dark');
 const path=[[-.198,.760,.525],[-.191,.700,.542]];
 for(let i=0;i<=144;i++){const t=i/144,a=2*Math.PI*9*t;path.push([-.191+.336*t,.690-.07*Math.sin(Math.PI*t)+.016*Math.sin(a),.542+.017*Math.cos(a)])}
 path.push([.149,.702,.542],[.150,.755,.527]);
 mesh(lead,'Passive black coiled front lead','cable',new T.TubeGeometry(new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p))),190,.004,10,false),'rubber',[0,0,0]);
 box(lead,'Front right inert cable saddle','cable',[.150,.754,.521],[.024,.027,.012],'dark');
 // Rear is intentionally opaque and inferred; no live connector pinouts.
 for(const y of [.265,.660,1.27]){box(rear,'Rear passive service cover '+y,'rear',[0,y,-.526],[.356,.185,.005],'steel');for(const x of [-.157,.157])for(const dy of [-.074,.074])cyl(rear,'Rear captive relief '+y+' '+x+' '+dy,'rear',[x,y+dy,-.529],.004,.003,'edge','z',null,20)}
 plaque(rear,'Rear documentary identity','identity',[0,1.27,-.5286],.248,.050,['INFERRED REAR','NO SERVICE CONNECTIONS'],'#393c35',false,true);
 function apply(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.door)||p.door<0||p.door>maxDoor)throw Error('Invalid dry documentary pose');door.rotation.x=-Math.PI/4-p.door;root.updateMatrixWorld(true)}
 apply(zero);
 return {root,owners,glazing,parts:{door},apply,paint,labels,groups:{cab,rear,panel,cell,door,stage,head,keys,beacon,lead}}
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(q=>{const o=q.object;if(!o.isMesh||o.material?.transparent||o.material?.opacity===0)return false;for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false})||null}

