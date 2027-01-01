import * as T from 'three';
export const SOURCE=Object.freeze({
 facility:'https://snsf.stanford.edu/facilities/fab/fcr/ionmill',
 photograph:'https://snsf.stanford.edu/sites/g/files/sbiybj18236/files/styles/large/public/media/image/ionmill_2_0.jpg?itok=rcGwE4dH',
 oem:'https://intlvac.com/Portals/0/Resources-Download/Nanoquest_I_2018.pdf?ver=2018-04-26-150333-020'
});
export const PINS=Object.freeze({
 direct:Object.freeze({url:'/equipment/04-04/nanoquest.glb',bytes:58852,sha:'0fb93c89b43b9faf196a6a58a8e03c9d61d613062c685ca7ceab7275855f1d8f'}),
 history:Object.freeze({url:'/simulations/crystal-palace/working-models/04-04.glb.gz',bytes:30096,sha:'aef3ad4da98ade4ec7a381c8ca1428b98a7ff63c285cd866f0800d96ed91792d',rawBytes:148116,rawSha:'ddb6de2269f2c873a8ec9efc7cf0271754f6ecb051fc3b20f471dee0b31774ec'})
});
export const nominal=Object.freeze([1.60,1.72,.83]),maxDoor=105*Math.PI/180,zero=Object.freeze({door:0});
export const descriptions=Object.freeze({
 cabinet:'Stanford photograph: brushed stainless lower double access cabinet, upright rear surround, visible seams, feet and mount. Nominal geometry inferred, not factory drawings.',
 chamber:'Observed stainless round chamber and thick front mouth. Closed passive blind display cavity; no actual vacuum, ion path, pressure or cooling system.',
 door:'Photo-informed round moving inspection closure, dark front cover and separated hinge knuckles. OEM Nanoquest I family documents a front door and attached stage. Dry visual movement only, not a real interlock or procedure.',
 stage:'Representative door-carried metal support and 100 mm inert reference disc, based on the Stanford source carrier description and OEM photograph of the door-mounted stage. Geometry and orientation inferred; no specimen processing or operative mechanism.',
 source:'Observed left exterior cylindrical housing and stepped collar; sealed opaque documentary exterior only, no ion optics, electrodes, beam alignment or operative source internals.',
 port:'Stanford photo shows the right cylindrical relief, top sight-port silhouette and exterior fixtures. Blind decorative port covers, not operating connections or glass function.',
 cable:'Observed external dark loop and silver corrugated conduit. Passive capped geometric tubing, no service path, conductors or real connection.',
 controls:'Observed separate tall black rack, blank screen, passive keys, indicator lenses, keyboard ledge and modules. No live readings, recipes, energized controls or actual command.',
 rear:'Inferred plain stainless rear and passive closed blank panel relief, not documented installed service arrangement.',
 identity:'Photo-informed passive name/role plaques; non-operating documentary text, no actual machine status.'
});
export const views=Object.freeze({
 overview:{t:[-.08,.88,.14],d:[-1.65,.65,2.60],span:2.08},
 front:{t:[-.09,.86,.16],d:[0,.16,2.8],span:2.00},
 side:{t:[-.16,.86,.04],d:[-2.7,.48,.20],span:1.95},
 rear:{t:[-.05,.86,-.13],d:[-1.7,.50,-2.55],span:1.95},
 controls:{t:[.605,1.02,.41],d:[.21,.22,1.65],span:1.36},
 chamber:{t:[-.21,1.10,.37],d:[.30,.24,1.65],span:.84},
 door:{t:[-.49,1.10,.62],d:[.2,.30,1.6],span:1.03},
 source:{t:[-.61,1.10,.08],d:[-1.30,.45,1.25],span:.78},
 ports:{t:[-.15,1.32,.14],d:[.65,.60,1.50],span:.90},
 rearDetail:{t:[-.05,.91,-.34],d:[.55,.23,-1.8],span:1.35}
});
export function fit(c,v,aspect){const a=views[v];if(!a||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=a.span*Math.max(1,1/aspect),w=h*aspect;c.left=-w/2;c.right=w/2;c.top=h/2;c.bottom=-h/2;c.position.fromArray(a.t).add(new T.Vector3(...a.d));c.lookAt(...a.t);c.updateProjectionMatrix();c.updateMatrixWorld(true);return c}
const material=(color,metalness=0,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const mats={shell:material(0xb2b0a4,.67,.37),polish:material(0xbfc5c2,.84,.27),edge:material(0x6e7979,.73,.34),darksteel:material(0x5e6461,.61,.44),steel:material(0x929a97,.74,.35),black:material(0x151819,.10,.60),blackcap:material(0x0b0d0d,.04,.67),dark:material(0x242827,.09,.57),rubber:material(0x161b19,.02,.84),screen:material(0x18262b,.06,.68),red:material(0xb5261d,.02,.44),amber:material(0xbb6023,.03,.60),green:material(0x32482e,.04,.59),yellow:material(0xbca355,.03,.63),blue:material(0x163a73,.25,.43),pale:material(0xd5d1be,.06,.55),dummy:material(0x5d717c,.42,.43),blind:material(0x373a36,.23,.66)};
function circlePath(r,reverse=false,n=96){const s=new T.Path();for(let i=0;i<n;i++){const t=(reverse?-1:1)*2*Math.PI*i/n;const x=r*Math.cos(t),y=r*Math.sin(t);i?s.lineTo(x,y):s.moveTo(x,y)}s.closePath();return s}
function rr(w,h,r){const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);s.closePath();return s}
function extr(s,d){const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:8});g.translate(0,0,-d/2);return g}
export function createPhysical(){
 const root=new T.Group();root.name='Stanford-photo-informed Nanoquest documentary reconstruction';const owners=new Map(),glazing=new Set(),labels=[];
 const add=(p,o,name,owner,pos,action=null)=>{o.name=name;o.position.fromArray(pos);o.userData.owner=owner;if(action)o.userData.action=action;p.add(o);if(o.isMesh){owners.set(o,owner);if(o.material.transparent)glazing.add(o)}return o};
 const group=(name,p=root,pos=[0,0,0])=>add(p,new T.Group(),name,null,pos);
 const mesh=(p,n,o,geo,mat,pos,act=null)=>add(p,new T.Mesh(geo,mats[mat]||mat),n,o,pos,act);
 const box=(p,n,o,xyz,dim,mat,act=null)=>mesh(p,n,o,new T.BoxGeometry(...dim),mat,xyz,act);
 const round=(p,n,o,xyz,dims,mat,r=.003,act=null)=>mesh(p,n,o,extr(rr(dims[0],dims[1],r),dims[2]),mat,xyz,act);
 const cyl=(p,n,o,xyz,r,h,mat,axis='y',act=null,N=64)=>{const g=new T.CylinderGeometry(r,r,h,N);if(axis==='z')g.rotateX(Math.PI/2);if(axis==='x')g.rotateZ(Math.PI/2);return mesh(p,n,o,g,mat,xyz,act)};
 const ann=(p,n,o,xyz,ro,ri,d,mat,axis='z',act=null)=>{const s=new T.Shape(circlePath(ro).getPoints());s.holes.push(circlePath(ri,true));const g=extr(s,d);if(axis==='y')g.rotateX(Math.PI/2);if(axis==='x')g.rotateY(Math.PI/2);return mesh(p,n,o,g,mat,xyz,act)};
 const bar=(p,n,o,a,b,r,mat,act=null)=>{const x=new T.Vector3(...a),y=new T.Vector3(...b),d=y.clone().sub(x),m=cyl(p,n,o,x.clone().add(y).multiplyScalar(.5).toArray(),r,d.length(),mat,'y',act);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return m};
 const cable=(p,n,o,pts,r,mat)=>mesh(p,n,o,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(a=>new T.Vector3(...a))),88,r,12,false),mat,[0,0,0]);
 const plaque=(p,n,o,xyz,w,h,lines,ink='#e8e2cf',back=false)=>{const mat=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:T.DoubleSide});const z=mesh(p,n,o,new T.PlaneGeometry(w,h),mat,xyz);if(back)z.rotation.y=Math.PI;z.userData.documentaryLabel={w,h,lines,ink,background:null};labels.push(z);return z};
 function paint(){for(const o of labels){const q=o.userData.documentaryLabel,c=document.createElement('canvas');c.width=Math.max(64,Math.round(q.w*9000));c.height=Math.max(32,Math.round(q.h*9000));const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.fillStyle=q.ink;x.textAlign='center';x.textBaseline='middle';x.font='700 '+Math.round(c.height/(q.lines.length*1.4))+'px "Twentieth Century", sans-serif';q.lines.forEach((s,i)=>x.fillText(s,c.width/2,(i+.5)*c.height/q.lines.length,c.width*.93));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;o.material.map=t;o.material.needsUpdate=true}}
 const cab=group('Photographic stainless fixed stand'),rear=group('Passive rear structural cover'),ch=group('Round document chamber'),door=group('Rigid door and stage',root,[-.535,1.095,.350]),stage=group('Door-mounted inert stage witness',door,[.345,0,-.072]),ports=group('Capped source and observed external reliefs'),panel=group('Observed independent black control rack');
 // Lower casing nominal width 1.18 m, rack 0.42 m; exact facility dimensions not known.
 box(cab,'Stainless lower cabinet plinth','cabinet',[-.19,.070,0],[1.18,.055,.77],'edge');
 box(cab,'Stainless worktop supporting chamber','cabinet',[-.19,.754,0],[1.18,.035,.80],'polish');
 for(const x of [-.77,.39])box(cab,'Lower fixed formed side panel '+x,'cabinet',[x,.405,0],[.02,.64,.77],'shell');
 box(cab,'Lower rear closed cover','cabinet',[-.19,.404,-.376],[1.145,.64,.018],'shell');
 // Hidden fixed front jambs directly seat both passive door skins to
 // the structural plinth and worktop, behind the observed hinge bases.
 box(cab,'Left fixed concealed door hinge jamb','cabinet',[-.7375,.417,.3635],[.045,.639,.034],'edge');
 box(cab,'Center fixed concealed door hinge jamb','cabinet',[-.157,.417,.3635],[.032,.639,.034],'edge');
 for(const x of [-.73,.35])for(const z of [-.33,.33]){box(cab,'Corner support post '+x+' '+z,'cabinet',[x,.40575,z],[.045,.6615,.045],'steel');cyl(cab,'Adjustable foot stem '+x+' '+z,'cabinet',[x,.026,z],.012,.036,'steel');cyl(cab,'Firm black support foot '+x+' '+z,'cabinet',[x,.006,z],.025,.012,'rubber')}
 for(const [i,x]of [-.48,.10].entries()){
  round(cab,'Observed lower stainless front door '+i,'cabinet',[x,.406,.393],[.552,.609,.025],'shell',.006);
  for(const y of [.155,.66]){round(cab,'Lower black hinge base '+i+' '+y,'cabinet',[x-.257,y,.409],[.036,.060,.010],'black',.002);for(const dy of [-.018,.018])cyl(cab,'Hinge captive head '+i+' '+y+' '+dy,'cabinet',[x-.257,y+dy,.415],.005,.004,'bolt' in mats?'bolt':'edge','z',null,20)}
  cyl(cab,'Lower passive latch seat '+i,'cabinet',[x+.225,.625,.4095],.014,.008,'darksteel','z');cyl(cab,'Lower dark latch center '+i,'cabinet',[x+.225,.625,.415],.009,.005,'black','z');
  round(cab,'Orange passive caution plaque backing '+i,'identity',[x+.178,.574,.407],[.069,.044,.003],'amber',.002);
  plaque(cab,'Passive lower caution '+i,'identity',[x+.178,.574,.4086],.061,.038,['DRY','DISPLAY'],'#171511');
 }
 plaque(cab,'Observed cabinet brand wording','identity',[-.49,.157,.406],.23,.070,['INTLVAC','NANOQUEST'],'#242625');
 // Fixed upright stainless enclosure behind the cylindrical chamber.
 for(const x of [-.775,.395])box(rear,'Upper upright formed support '+x,'cabinet',[x,1.221,-.355],[.023,.90,.080],'edge');
 box(rear,'Upper closed stainless backsplash','rear',[-.19,1.220,-.375],[1.145,.89,.023],'shell');
 box(rear,'Upper cap return','rear',[-.19,1.675,-.295],[1.18,.025,.185],'polish');
 box(rear,'Left observed upper end plate','rear',[-.772,1.22,-.265],[.019,.89,.205],'shell');
 box(rear,'Upper vertical center seam','rear',[-.19,1.22,-.362],[.004,.87,.007],'edge');
 for(const x of [-.737,.357])for(const y of [.81,1.63])cyl(rear,'Upper seated fascia fastener '+x+' '+y,'rear',[x,y,-.3605],.006,.006,'edge','z',null,24);
 plaque(rear,'Rear passive source scope','identity',[-.20,1.49,-.388],.24,.073,['NANOQUEST','DRY DOCUMENTARY DISPLAY'],'#222827',true);
 // Chamber outer ring is a genuine annular cylinder, opening stays clear
 // when the one source-supported inspection door swings.
 ann(ch,'Stainless chamber outer cylindrical wall','chamber',[-.19,1.095,.035],.303,.274,.49,'polish');
 cyl(ch,'Opaque blind rear of illustrative cavity','chamber',[-.19,1.095,-.229],.301,.043,'darksteel','z');
 ann(ch,'Thick front mouth with actual aperture','chamber',[-.19,1.095,.296],.323,.270,.068,'polish');
 ann(ch,'Inner dark seated perimeter seal','chamber',[-.19,1.095,.330],.287,.279,.004,'rubber');
 for(let j=0;j<24;j++){const a=2*Math.PI*j/24;const x=-.19+.307*Math.cos(a),y=1.095+.307*Math.sin(a);cyl(ch,'Front rim passive captive fastener '+j,'chamber',[x,y,.328],.007,.005,'edge','z',null,24)}
 // Physically seated support blocks from deck top .7715 to chamber shell.
 for(const z of [-.13,.17]){box(ch,'Stationary chamber saddle foot '+z,'chamber',[-.19,.787,z],[.29,.035,.13],'steel');for(const x of [-.28,-.10])box(ch,'Saddle support web '+x+' '+z,'chamber',[x,.807,z],[.065,.044,.11],'darksteel')}
 // Front hinge: genuine pin axis with separate fixed/moving knuckles. The
 // fixed leaves contact the mouth exterior; moving leaves contact door rim.
 cyl(ch,'Stationary dry hinge pin','chamber',[-.535,1.095,.350],.011,.332,'polish','y');
 for(const y of [.973,1.217]){ann(ch,'Fixed hinge knuckle '+y,'chamber',[-.535,y,.350],.022,.012,.075,'steel','y');box(ch,'Fixed hinge bracket '+y,'chamber',[-.507,y,.326],[.048,.057,.032],'steel')}
 for(const dy of [-.050,.050]){ann(door,'Moving door hinge sleeve '+dy,'door',[0,dy,0],.021,.012,.064,'polish','y','door');box(door,'Moving door hinge leaf '+dy,'door',[.0465,dy,-.004],[.063,.050,.025],'steel','door')}
 for(const dy of [-.168,.168])cyl(ch,'Fixed captive hinge pin end '+dy,'chamber',[-.535,1.095+dy,.350],.012,.007,'edge','y');
 // Real rigid door plate and capped cylindrical relief visible at Stanford.
 cyl(door,'Circular inspection door plate','door',[.345,0,-.003],.303,.030,'polish','z','door');
 ann(door,'Door inner seating relief','door',[.345,0,-.019],.266,.258,.006,'darksteel','z','door');
 cyl(door,'Outer cylindrical door housing','door',[.345,0,.142],.196,.274,'polish','z','door');
 ann(door,'External front dark cap metal rim','door',[.345,0,.282],.198,.183,.018,'steel','z','door');
 cyl(door,'Opaque black front cover','door',[.345,0,.293],.184,.014,'blackcap','z','door');
 for(let j=0;j<6;j++){const a=2*Math.PI*j/6;const x=.345+.17*Math.cos(a),y=.17*Math.sin(a);cyl(door,'Black cover seated screw head '+j,'door',[x,y,.301],.0055,.003,'edge','z','door',20)}
 // Rigidly carried representative dry stage; no operating source or stage axes.
 cyl(stage,'Door-mounted stage circular rear foot','stage',[0,0,.041],.052,.026,'steel','z');
 box(stage,'Door-attached dry stage bracket','stage',[0,-.025,-.013],[.108,.072,.090],'steel');
 box(stage,'Seated passive central holder support','stage',[0,-.046,-.067],[.082,.043,.056],'darksteel');
 cyl(stage,'Dry inert circular carrier support','stage',[0,-.015,-.066],.064,.034,'polish','y');
 ann(stage,'True carrier retainer rim','stage',[0,-.001,-.066],.061,.050,.014,'steel','y');
 cyl(stage,'100 mm inert reference disc','stage',[0,.004,-.066],.050,.004,'dummy','y');
 for(let j=0;j<3;j++){const a=2*Math.PI*j/3;const c=box(stage,'Passive retaining tab '+j,'stage',[.057*Math.cos(a),.008,-.066+.057*Math.sin(a)],[.018,.004,.012],'edge');c.rotation.y=-a}
 // Exterior left/right housings only, all opaque, closed. Annular collars
 // and seats are real visual geometry; no beam-producing internal geometry.
 cyl(ports,'Observed left external sealed housing','source',[-.610,1.105,.025],.126,.348,'polish','x');
 for(const [i,x]of [-.478,-.565,-.712,-.780].entries()){ann(ports,'Source external stepped collar '+i,'source',[x,1.105,.025],.146,.124,.018,'steel','x');for(let j=0;j<8;j++){const a=2*Math.PI*j/8;cyl(ports,'Left external collar captive head '+i+' '+j,'source',[x-.012,1.105+.138*Math.cos(a),.025+.138*Math.sin(a)],.006,.006,'edge','x',null,20)}}
 cyl(ports,'Opaque blind cap at outer left housing','source',[-.792,1.105,.025],.128,.018,'steel','x');
 cyl(ports,'Left external small closed service boss','source',[-.770,1.242,.030],.035,.033,'steel','y');
 cyl(ports,'Left observed black relief cap','source',[-.770,1.262,.030],.034,.012,'black','y');
 cyl(ports,'Observed right closed cylindrical housing','port',[.213,1.112,.040],.087,.250,'polish','x');
 for(const x of [.112,.245,.343])ann(ports,'Right housing seated collar '+x,'port',[x,1.112,.040],.102,.085,.018,'steel','x');
 cyl(ports,'Right opaque closed housing end','port',[.346,1.112,.040],.088,.017,'steel','x');
 // Upper angled visual port mounted into the chamber skin, capped dark.
 const sight=group('Observed angled blind sight-port silhouette',ports,[-.057,1.351,.065]);sight.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.42,.84,.25).normalize());
 cyl(sight,'Upper port short sealed neck','port',[0,0,.030],.048,.086,'polish','z');ann(sight,'Upper port metal retaining flange','port',[0,0,.071],.064,.046,.016,'polish');cyl(sight,'Opaque dark sight-port insert','port',[0,0,.078],.046,.010,'blackcap','z');
 for(let j=0;j<6;j++){const a=2*Math.PI*j/6;cyl(sight,'Sight-port seated fastener '+j,'port',[.055*Math.cos(a),.055*Math.sin(a),.0815],.004,.005,'edge','z',null,20)}
 // Side external passive mounts and photo-observed flexible outlines.
 box(ports,'Blue exterior passive mounting bracket','port',[-.52,.923,.325],[.095,.11,.045],'blue');
 for(const y of [.887,.961])for(const x of [-.55,-.49])cyl(ports,'Blue bracket seated screw '+x+' '+y,'port',[x,y,.350],.005,.006,'edge','z',null,20);
 box(ports,'Blue bracket fixed supporting seat','port',[-.52,.865,.300],[.092,.025,.060],'steel');
 box(ports,'Blue bracket grounded web','port',[-.52,.812,.290],[.065,.086,.060],'steel');
 const loopPts=[[-.52,.850,.339],[-.49,.805,.390],[-.44,.756,.435],[-.36,.750,.470],[-.26,.754,.469],[-.20,.765,.448],[-.17,.779,.420]];
 cable(ports,'Observed dark exterior loop, disconnected documentary segment','cable',loopPts,.013,'rubber');
 box(ports,'Lower fixed loop terminal dock','cable',[-.17,.771,.396],[.048,.024,.061],'steel');
 cyl(ports,'Lower fixed loop terminal cover','cable',[-.17,.778,.420],.019,.014,'darksteel','y');
 // Silver corrugated external relief terminating in a passive lower stand.
 const tubePts=[[-.770,1.231,.030],[-.775,1.164,.075],[-.791,1.08,.104],[-.810,.991,.119],[-.814,.902,.125],[-.788,.835,.126],[-.746,.815,.153]];
 const tube=new T.CatmullRomCurve3(tubePts.map(a=>new T.Vector3(...a)));mesh(ports,'Observed flexible silver exterior conduit','cable',new T.TubeGeometry(tube,64,.014,12,false),'steel',[0,0,0]);
 for(let j=1;j<46;j++){const t=j/46,pt=tube.getPoint(t),d=tube.getTangent(t);const ring=mesh(ports,'Corrugation relief '+j,'cable',new T.TorusGeometry(.014,.0028,8,24),'polish',pt.toArray());ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),d)}
 box(ports,'Passive lower conduit support','cable',[-.746,.803,.153],[.045,.036,.048],'steel');
 // Tall separate right rack, fitted to cabinet side without interpenetrating
 // source side vessel; unpowered components and locally seated knob faces.
 box(panel,'Rack lower base structural plate','controls',[.61,.067,0],[.42,.055,.77],'edge');
 box(panel,'Rack closed black interior backing','controls',[.61,.875,-.365],[.385,1.56,.027],'black');
 for(const x of [.405,.815])box(panel,'Rack vertical steel upright '+x,'controls',[x,.874,0],[.02,1.60,.77],'shell');
 box(panel,'Rack top finished steel cover','controls',[.61,1.674,0],[.42,.025,.77],'shell');
 for(const x of [.43,.79])for(const z of [-.33,.33]){cyl(panel,'Rack adjustable foot stem '+x+' '+z,'controls',[x,.026,z],.012,.036,'steel');cyl(panel,'Rack black seated support foot '+x+' '+z,'controls',[x,.006,z],.025,.012,'rubber')}
 round(panel,'Tall rack black control face','controls',[.61,.874,.389],[.381,1.55,.018],'black',.007);
 // Concealed steel returns physically join both closed rack panels to
 // the fixed uprights and lower/upper structural plates. Small positive
 // indexed seam seats; no change to the visible front/de-energized stack.
 for(const x of [.41725,.80275])box(panel,'Front concealed side mounting return '+x,'controls',[x,.874,.383],[.0095,1.55,.010],'edge');
 for(const x of [.41625,.80375])box(panel,'Rear concealed side mounting return '+x,'controls',[x,.875,-.368],[.0075,1.56,.010],'edge');
 box(panel,'Front concealed lower mounting return','controls',[.61,.09675,.383],[.376,.0095,.010],'edge');
 box(panel,'Front concealed upper mounting return','controls',[.61,1.65525,.383],[.376,.0175,.010],'edge');
 box(panel,'Rear concealed lower mounting return','controls',[.61,.09475,-.368],[.376,.0055,.010],'edge');
 box(panel,'Rear concealed upper mounting return','controls',[.61,1.65825,-.368],[.376,.0115,.010],'edge');
 for(const x of [.431,.789])for(let j=0;j<15;j++)cyl(panel,'Rack captive fascia screw '+x+' '+j,'controls',[x,.15+.100*j,.400],.0045,.005,'edge','z',null,18);
 for(const y of [1.53,1.47,.31,.22]){round(panel,'Passive black rack module '+y,'controls',[.61,y,.401],[.338,.061,.011],'dark',.004);for(let j=0;j<9;j++)box(panel,'Static shallow module vent relief '+y+' '+j,'controls',[.478+j*.028,y,.4074],[.020,.005,.002],'black')}
 for(const y of [1.39,1.345]){round(panel,'Upper passive instrument panel '+y,'controls',[.61,y,.403],[.337,.044,.014],'dark',.003);for(let j=0;j<5;j++){const x=.489+j*.060;cyl(panel,'Passive control seat '+y+' '+j,'controls',[x,y,.412],.012,.006,'edge','z');cyl(panel,'Passive dark knob '+y+' '+j,'controls',[x,y,.419],.009,.010,'black','z');cyl(panel,'Unlit indicator lens '+y+' '+j,'controls',[x+.018,y+.010,.4115],.0045,.004,'green','z',null,20)}}
 round(panel,'Monitor black recessed surround','controls',[.61,1.188,.405],[.339,.291,.017],'dark',.006);
 round(panel,'Blank unpowered monitor insert','controls',[.61,1.188,.417],[.301,.249,.010],'screen',.006);
 plaque(panel,'Unpowered screen documentary word','identity',[.61,1.188,.4221],.255,.068,['DRY VIEW','NO LIVE READINGS'],'#87a1a7');
 // Preserve the front plane; the concealed rear 0.5 mm seat joins the rack face.
 round(panel,'Small passive lower monitor strip','controls',[.61,1.020,.4045],[.338,.043,.014],'dark',.003);
 for(let j=0;j<5;j++){const x=.484+j*.049;box(panel,'Passive panel button seat '+j,'controls',[x,1.020,.414],[.027,.018,.006],'edge');box(panel,'Unpowered square panel key '+j,'controls',[x,1.020,.420],[.020,.013,.008],j%2?'green':'pale')}
 cyl(panel,'Red emergency cap metallic mount','controls',[.744,1.020,.416],.019,.009,'edge','z');cyl(panel,'Unpowered red mushroom silhouette','controls',[.744,1.020,.428],.0165,.016,'red','z');
 // Actual visible horizontal keyboard ledge, solid housing and seated keys.
 box(panel,'Rack keyboard shelf support','controls',[.61,.965,.493],[.348,.026,.210],'dark');
 for(const x of [.475,.745])box(panel,'Keyboard shelf mounting return '+x,'controls',[x,.945,.423],[.027,.061,.068],'steel');
 box(panel,'Keyboard passive base','controls',[.61,.9845,.495],[.322,.013,.185],'black');
 for(let row=0;row<4;row++)for(let j=0;j<13;j++){const x=.474+j*.0225,z=.440+row*.0215;box(panel,'Seated inert keyboard key '+row+' '+j,'controls',[x,.995,z],[.018,.009,.016],'dark')}
 box(panel,'Seated inert keyboard spacebar','controls',[.602,.995,.535],[.120,.009,.016],'dark');
 for(const y of [.84,.72,.60,.48,.38]){round(panel,'Lower passive module panel '+y,'controls',[.61,y,.404],[.337,.094,.014],'dark',.002);for(const x of [.482,.737])cyl(panel,'Lower module captive screw '+y+' '+x,'controls',[x,y,.413],.0045,.004,'edge','z',null,18);for(let j=0;j<3;j++){const x=.535+j*.059;round(panel,'Lower blank readout '+y+' '+j,'controls',[x,y+.013,.413],[.043,.023,.006],'screen',.002);cyl(panel,'Lower passive control '+y+' '+j,'controls',[x,y-.020,.415],.008,.009,'black','z',null,24)}}
 plaque(panel,'Observed rack passive designation','identity',[.61,1.601,.400],.32,.039,['NANOQUEST · DOCUMENTARY'],'#c8c4ad');
 plaque(panel,'Lower inert panel warning','identity',[.61,.103,.400],.28,.032,['NO EQUIPMENT COMMANDS'],'#d8d4ba');
 function apply(p){if(!p||Object.keys(p).length!==1||!Number.isFinite(p.door)||p.door<0||p.door>maxDoor)throw Error('Invalid dry documentary pose');door.rotation.y=-p.door;root.updateMatrixWorld(true)}
 apply(zero);
 return {root,owners,glazing,parts:{door},apply,paint,labels,groups:{cab,rear,ch,door,stage,ports,panel}}
}
export function pickVisible(ray,root){return ray.intersectObject(root,true).find(q=>{const o=q.object;if(!o.isMesh||o.material?.transparent||o.material?.opacity===0)return false;for(let p=o;p;p=p.parent){if(!p.visible)return false;if(p===root)return true}return false})||null}

