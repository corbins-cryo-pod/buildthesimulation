// Edwards AUTO 306: Columbia-style glass-jar exterior and dry documentary mechanics in metres.
// Original metric and historical assets remain immutable; no deposition, power, vacuum or real operating model.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const PINS=Object.freeze({direct:{url:'/equipment/03-02/auto-306-display.glb',bytes:48272,sha:'40f5cda9b1f7561cfcfbca8d225fc26dcf8585fde7ff464c00e85e7e23749db5'},history:{url:'/simulations/crystal-palace/working-models/03-02.glb.gz',bytes:61134,sha:'cf0be53d8c0a3892261e92289cd13d93ad02753a7a2a4869131baa04dfcc1d84',rawBytes:99992,rawSha:'c9e8e76031b3c212d5a7577c0707f08d74eae67b58516e72e8b8d17f5951ba2e'}});
export const SOURCE=Object.freeze({facility:'https://cni.columbia.edu/equipment-2',photo:'https://images.squarespace-cdn.com/content/v1/64748c374073c862ac17f47e/c5eb22ad-759f-4a1b-a275-96648c20e7f5/20180522_100031_resized.jpg',manual:'https://cores.arizona.edu/sites/default/files/attachments-service/e090-03-860.pdf',catalog:'https://www.bu.edu/photonics/files/2012/06/Auto-306-Turbo-TE.pdf',comparison:'https://imse.washu.edu/facilities/micronanofab/deposition.html'});
export const D=Object.freeze({width:.880,lowerWidth:.630,depth:.595,lowerTop:.710,deck:.945,controlTop:1.255,baseplate:1.075,glassTop:1.4235,guardTop:1.450,cx:-.220,cz:-.075,seat:1.0795,guardR:.185,glassR:.1645,travel:.340,guideX:-.428,guideZ:-.075,holder:[-.220,1.203,-.068],stage:[-.063,1.074,.181],holderR:.112,doorX:-.440,doorZ:.300});
export const zero=Object.freeze({chamber:0,holder:0,door:0});
export const descriptions=Object.freeze({cabinet:'Columbia exterior and dimensional OEM envelope; inferred detailed sheet construction.',door:'Observed access door and lock. Inert documentary motion only; not a real service procedure.',rear:'External panel and passive blind ports; no fitted service routing is asserted.',vent:'Observed front ventilation pattern; true holes with passive recessed backing.',stand:'Observed raised chamber pedestal and blank external controls; OEM baseplate height retained.',chamber:'Clear glass bell jar and separate clear implosion guard, photographed Columbia-style. Dry movement only.',hoist:'Illustrative telescoping dry lift derived from historical guide, collar and support concept; not manufacturer mechanism dimensions.',seat:'Concentric seated rim and passive plate; no vacuum seal or safety qualification.',holder:'Inert 224 mm historical display carrier and two nominal source coupons, no physical coating.',stage:'Illustrative raised receiving support derived from the historical staging inset; independent dry transfer only.',controls:'Columbia-style black inclined face, blank displays, knobs and relief. Entirely inert.',identity:'Source-informed documentary identification; not an installed serial plate.',reference:'Exact original source reference retained independently.'});
const palette={cream:[0xd8d8cd,.59,.13],creamEdge:[0xe3e0d4,.50,.14],ivory:[0xe1dfd3,.55,.08],frame:[0x737c78,.57,.30],steel:[0xa8afad,.31,.78],bright:[0xd3d9d6,.22,.82],satin:[0x969f9c,.43,.66],black:[0x242827,.73,.04],rubber:[0x222625,.88,.01],dark:[0x424746,.65,.22],screen:[0x263740,.43,.10],button:[0x444949,.64,.09],red:[0x9d2e26,.53,.12],yellow:[0xc5a449,.52,.10],paper:[0xdfdcd0,.65,.01],coupon:[0x768e8e,.44,.34],gold:[0x9c8758,.51,.45],blue:[0x526b71,.57,.10]};
export const views=Object.freeze({
 overview:{p:[1.9,1.62,2.7],t:[-.02,.88,0],span:2.10},
 front:{p:[0,.76,3],t:[0,.76,0],span:1.62},
 side:{p:[2.6,.82,0],t:[-.10,.82,0],span:1.72},
 left:{p:[-2.6,.82,0],t:[-.1,.82,0],span:1.72},
 rear:{p:[-1.8,1.4,-2.5],t:[-.10,.78,0],span:1.78},
 chamber:{p:[.55,1.66,1.30],t:[-.20,1.38,-.05],span:1.01},
 deck:{p:[.65,2.01,1.12],t:[-.19,1.10,.08],span:.71},
 hoist:{p:[-1.08,1.68,.70],t:[-.428,1.35,-.075],span:.90},
 holder:{p:[.32,1.87,.76],t:[-.17,1.18,.08],span:.58},
 stage:{p:[.30,1.65,.94],t:[-.13,1.09,.20],span:.55},
 controls:{p:[.65,1.55,1.30],t:[.25,1.11,.02],span:.60},
 door:{p:[.82,.86,1.50],t:[-.13,.40,.22],span:1.07}
});
export function fit(camera,view,aspect){const q=views[view];if(!q||!Number.isFinite(aspect)||aspect<=0)throw Error('Invalid view');const h=q.span*Math.max(1,1/aspect),w=h*aspect;Object.assign(camera,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});camera.updateProjectionMatrix();camera.position.fromArray(q.p);camera.lookAt(new T.Vector3(...q.t));camera.updateMatrixWorld(true);return q}
const mix=(a,b,t)=>a+(b-a)*t;
export function holderPose(t){if(!Number.isFinite(t)||t<0||t>1)throw Error('Invalid dry holder motion');const a=D.holder,b=D.stage,high=1.235;if(t<=.25)return [a[0],mix(a[1],high,t/.25),a[2]];if(t<=.72){const k=(t-.25)/.47;return [mix(a[0],b[0],k),high,mix(a[2],b[2],k)]}return [b[0],mix(high,b[1],(t-.72)/.28),b[2]]}
export function createPhysical(){
 const root=new T.Group();root.name='Edwards AUTO 306 Columbia-style dry documentary reconstruction';
 const owners=new Map(),parts=[],labels=[],glazing=new Set(),supports=[];
 const mats=Object.fromEntries(Object.entries(palette).map(([name,[color,roughness,metalness]])=>[name,new T.MeshStandardMaterial({name,color,roughness,metalness})]));
 mats.glass=new T.MeshStandardMaterial({name:'Clear domed inspection glass',color:0xdce7e3,roughness:.12,metalness:.02,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false});
 mats.guard=new T.MeshStandardMaterial({name:'Clear cylindrical outer inspection guard',color:0xbccbc8,roughness:.26,metalness:.01,transparent:true,opacity:.15,side:T.DoubleSide,depthWrite:false});
 const group=(n,parent=root,at=[0,0,0])=>{const o=new T.Group();o.name=n;o.position.set(...at);parent.add(o);return o};
 const mesh=(n,k,g,parent,at=[0,0,0],mat='steel')=>{const o=new T.Mesh(g,mats[mat]);o.name=n;o.userData.part=k;o.position.set(...at);parent.add(o);owners.set(o,k);parts.push(o);if(mat==='glass'||mat==='guard')glazing.add(o);return o};
 const box=(n,k,g,at,dim,mat='steel',r=0)=>mesh(n,k,r?new RoundedBoxGeometry(...dim,2,Math.min(r,...dim.map(x=>x*.4))):new T.BoxGeometry(...dim),g,at,mat);
 function disk(n,k,g,at,r,h,mat='steel',axis='y',seg=64){const o=mesh(n,k,new T.CylinderGeometry(r,r,h,seg),g,at,mat);if(axis==='x')o.rotation.z=-Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o}
 function ring(n,k,g,at,R,r,h,mat='steel',axis='y',seg=48){const a=new T.Shape();a.absarc(0,0,R,0,Math.PI*2,false);const b=new T.Path();b.absarc(0,0,r,0,Math.PI*2,true);a.holes.push(b);const geo=new T.ExtrudeGeometry(a,{curveSegments:seg,depth:h,bevelEnabled:false});geo.translate(0,0,-h/2);const o=mesh(n,k,geo,g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function rod(n,k,g,a,b,r,mat='steel',seg=24){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=mesh(n,k,new T.CylinderGeometry(r,r,v.length(),seg),g,new T.Vector3(...a).addScaledVector(v,.5).toArray(),mat);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
 function hoop(n,k,g,at,R,r,mat='bright',axis='y'){const o=mesh(n,k,new T.TorusGeometry(R,r,12,96),g,at,mat);if(axis==='y')o.rotation.x=-Math.PI/2;if(axis==='x')o.rotation.y=Math.PI/2;return o}
 function screw(n,k,g,at,axis='z',r=.003){return disk(n,k,g,at,r,.0016,'bright',axis,6)}
 function label(n,k,g,at,w,h,lines,ink='#292c28',bg='#dedcd1',axis='z'){const o=mesh(n,k,new T.PlaneGeometry(w,h),g,at,'paper');if(axis==='y')o.rotation.x=-Math.PI/2;o.userData.label={lines,ink,bg,w,h};labels.push(o);return o}
 function sheet(n,k,g,at,w,h,depth,holes=[],mat='cream'){const a=new T.Shape();a.moveTo(-w/2,-h/2);a.lineTo(w/2,-h/2);a.lineTo(w/2,h/2);a.lineTo(-w/2,h/2);a.closePath();for(const v of holes){const b=new T.Path();if(v.length===3)b.absarc(v[0],v[1],v[2],0,Math.PI*2,true);else {const [x,y,ww,hh]=v;b.moveTo(x-ww/2,y-hh/2);b.lineTo(x-ww/2,y+hh/2);b.lineTo(x+ww/2,y+hh/2);b.lineTo(x+ww/2,y-hh/2);b.closePath()}a.holes.push(b)}const geo=new T.ExtrudeGeometry(a,{curveSegments:16,depth,bevelEnabled:false});geo.translate(0,0,-depth/2);return mesh(n,k,geo,g,at,mat)}
 const cab=group('Fixed cream sheet cabinet');
 box('Recessed floor plinth','cabinet',cab,[-.125,.034,0],[.614,.032,.566],'dark',.004);
 for(const x of [-.388,.128])for(const z of [-.226,.224])disk('Recessed grounded foot '+x+':'+z,'cabinet',cab,[x,.009,z],.024,.018,'rubber');
 box('Lower floor pan','cabinet',cab,[-.125,.060,0],[.610,.020,.566],'frame');
 for(const x of [-.430,.180])box('Lower side standing sheet '+x,'cabinet',cab,[x,.382,0],[.020,.644,.575],'cream',.002);
 box('Lower rear fixed side shell','rear',cab,[-.125,.371,-.287],[.590,.622,.020],'cream',.002);
 box('Lower inner rear return','cabinet',cab,[-.125,.380,-.271],[.562,.608,.014],'frame');
 for(const x of [-.418,.168])for(const z of [-.266,.266])box('Grounded cabinet upright '+x+':'+z,'cabinet',cab,[x,.382,z],[.023,.624,.022],'frame');
 for(const y of [.085,.680])box('Lower front aperture rail '+y,'cabinet',cab,[-.125,y,.267],[.580,.022,.033],'frame');
 box('Lower structural ceiling','cabinet',cab,[-.125,.700,0],[.610,.020,.570],'frame');
 // Upper overhang is supported by integral cabinet cross-members; lower-right remains visibly open.
 box('Upper cabinet underside and cantilever cross frame','cabinet',cab,[0,.720,0],[.880,.020,.595],'creamEdge',.002);
 for(const z of [-.257,.257])box('Upper continuous load rail '+z,'cabinet',cab,[0,.748,z],[.856,.034,.030],'frame');
 for(const x of [-.428,.428])box('Upper end sheet '+x,'cabinet',cab,[x,.824,0],[.024,.188,.595],'cream',.002);
 box('Upper rear sheet','rear',cab,[0,.824,-.287],[.832,.188,.020],'cream',.002);
 const vent=[];for(let i=0;i<7;i++)for(let j=0;j<5;j++)vent.push([-.412+.011*i,.765+.010*j-.825,.0026-.00015*i]);
 sheet('Upper front sheet with 35 actual open relief holes','vent',cab,[0,.825,.291],.832,.190,.012,vent,'cream');
 box('Dark recessed ventilation back plate','vent',cab,[-.379,.785,.277],[.091,.062,.008],'dark');
 box('Upper deck rounded edge 880 x 595','cabinet',cab,[0,.936,0],[.880,.018,.595],'creamEdge',.003);
 // Passive cabinet supports and empty blank panel, only visible in dry documentary door view.
 for(const x of [-.387,.137])box('Inert lower rack feet '+x,'cabinet',cab,[x,.089,-.028],[.039,.038,.416],'frame');
 box('Inert lower cabinet shelf','cabinet',cab,[-.125,.117,-.028],[.552,.019,.420],'satin');
 box('Blank supported lower protective housing','cabinet',cab,[-.214,.232,-.080],[.240,.211,.270],'cream',.004);
 for(const x of [-.310,-.118])for(const y of [.155,.309])screw('Supported blank housing panel screw '+x+':'+y,'cabinet',cab,[x,y,.0558]);
 box('Upper passive cover blank','cabinet',cab,[.041,.501,-.159],[.190,.219,.218],'dark',.006);
 box('Upper passive cover bracket','cabinet',cab,[.041,.377,-.159],[.213,.030,.244],'frame');
 // Explicit closed lower access door geometry with real hinge and circular blind lock.
 const door=group('Dry documentary lower access door',root,[D.doorX,.376,D.doorZ]);
 const face=sheet('Cream access door with circular lock opening','door',door,[.315,0,.008],.604,.612,.012,[[.245,.020,.012]],'cream');face.userData.action='door';
 for(const y of [-.284,.284])box('Door internal reinforcement '+y,'door',door,[.315,y,.000],[.568,.013,.004],'frame');
 for(let i=0;i<25;i++){const y=-.286+i*.0238,p=i%2===0?cab:door,at=i%2===0?[D.doorX,.376+y,D.doorZ]:[0,y,0];ring('Door alternating hinge knuckle '+i,'door',p,at,.0048,.0022,.021,'satin','y',18);if(i%2===0)box('Fixed hinge leaf '+i,'door',cab,[D.doorX-.0005,.376+y,D.doorZ-.009],[.009,.020,.012],'frame');else box('Moving hinge leaf '+i,'door',door,[.010,y,.0045],[.014,.020,.005],'satin');}
 rod('Door continuous hinge pin','door',cab,[D.doorX,.067,D.doorZ],[D.doorX,.686,D.doorZ],.0021,'bright');
 const lock=ring('Recessed black door lock bezel','door',door,[.560,.020,.0155],.014,.011,.003,'black','z');lock.userData.action='door';
 disk('Door lock recessed dark bottom','door',door,[.560,.020,.003],.011,.004,'dark','z');
 box('Inert lock slot','door',door,[.560,.020,.006],[.011,.002,.002],'black');
 // Source-inspired rear and service side blind ports, attached to actual wall without routing.
 for(let i=0;i<9;i++)box('Rear inset dark ventilation relief '+i,'rear',cab,[-.080+.012*i,.574,-.298],[.006,.032,.002],'dark');
 for(const x of [-.402,.148])for(const y of [.105,.360,.648])screw('Rear case fastener '+x+':'+y,'rear',cab,[x,y,-.2978]);
 const svc=group('Passive right services panel',cab,[.190,.366,-.145]);svc.rotation.y=Math.PI/2;
 box('Recessed service panel support','rear',svc,[0,0,.001],[.178,.326,.004],'frame');
 for(const y of [.110,.060,.010,-.040,-.090]){ring('Blind service face ring '+y,'rear',svc,[.048,y,.006],.008,.004,.006,'satin','z',24);disk('Blind service bottom '+y,'rear',svc,[.048,y,.0035],.004,.003,'dark','z',24)}
 for(const y of [.100,.034]){disk('Blank capped exterior connection '+y,'rear',svc,[-.047,y,.008],.011,.012,'steel','z',24);disk('Blind cap '+y,'rear',svc,[-.047,y,.015],.008,.003,'dark','z',24)}
 for(const x of [-.078,.078])for(const y of [-.150,.150])screw('Services panel fastener '+x+':'+y,'rear',svc,[x,y,.0048]);
 // Front documentary OEM wordmarks on the actual cream panel, not serial number.
 const mark=group('Documentary red identity emblem',cab,[-.406,.906,.2972]);for(const dx of [-.004,.003]){const a=new T.Shape();a.moveTo(dx-.003,-.006);a.lineTo(dx+.002,-.006);a.lineTo(dx+.007,.006);a.lineTo(dx+.002,.006);a.closePath();mesh('Printed red slanted emblem '+dx,'identity',new T.ShapeGeometry(a),mark,[0,0,0],'red');}
 label('Edwards documentary identity','identity',cab,[-.346,.906,.2972],.100,.025,['EDWARDS'],'#a23c32','#d8d8cd');
 label('Auto 306 documentary model identity','identity',cab,[.359,.906,.2972],.124,.025,['AUTO 306'],'#343834','#d8d8cd');
 // Raised baseplate housing retains the original source proportions and seats on deck.
 const stand=group('Fixed elevated left chamber housing',root,[D.cx,0,D.cz]);
 box('Raised cream chamber pedestal','stand',stand,[0,.996,0],[.390,.102,.411],'creamEdge',.004);
 box('Pedestal front removable face','stand',stand,[0,.996,.2065],[.374,.091,.004],'cream',.002);
 for(const x of [-.174,.174])for(const y of [.960,1.032])screw('Pedestal face captured screw '+x+':'+y,'stand',stand,[x,y,.2093]);
 const small=disk('Small inert front circular control base','stand',stand,[-.036,.982,.212],.015,.009,'black','z');small.userData.action=null;
 disk('Large inert front circular dial base','stand',stand,[.035,.982,.214],.0205,.013,'black','z');
 disk('Large passive knob hub','stand',stand,[.035,.982,.224],.015,.008,'dark','z');
 for(let i=0;i<12;i++){const a=i*Math.PI/6;box('Passive knob perimeter rib '+i,'stand',stand,[.035+.017*Math.cos(a),.982+.017*Math.sin(a),.224],[.004,.004,.008],'rubber')}
 label('Raised housing passive Edwards mark','identity',stand,[-.126,1.028,.2086],.103,.019,['EDWARDS'],'#a43d33','#d8d8cd');
 label('Raised housing passive model mark','identity',stand,[.121,1.028,.2086],.110,.019,['AUTO 306'],'#454840','#d8d8cd');
 const base=group('Fixed chamber base and seating geometry',root,[D.cx,0,D.cz]);
 disk('Fixed dark chamber base lower collar','seat',base,[0,1.05575,0],.1735,.0175,'dark');
 disk('Fixed machined lower flange body','seat',base,[0,1.068,0],.1835,.007,'steel');
 // Top face at exactly seat; outer seat land and central passive support plate share one plane without co-planar overlap.
 disk('Fixed central baseplate passive face','seat',base,[0,D.seat-.004,0],.1495,.008,'satin');
 ring('Fixed raised silver seating land','seat',base,[0,D.seat-.004,0],.1835,.150,.008,'bright');
 for(let i=0;i<12;i++){const a=i*Math.PI/6;const x=.1725*Math.cos(a),z=.1725*Math.sin(a);disk('Baseplate blind fastener '+i,'seat',base,[x,D.seat+.0008,z],.0035,.0016,'dark','y',6)}
 // Two actual clear elements share a physical move group and lower seating plane.
 const chamber=group('Dry moving chamber glass + outer guard',root,[D.cx,D.seat,D.cz]);
 ring('Moving outer guard lower retaining rim','chamber',chamber,[0,.0025,0],.185,.177,.005,'steel').userData.action='chamber';
 ring('Moving glass bottom retained annular collar','chamber',chamber,[0,.002,0],.168,.157,.004,'rubber').userData.action='chamber';
 // Glass bell with true wall thickness, rounded top and open bottom. The profile is nominal source-derived.
 const pf=[[.1645,.004],[.1645,.245],[.164,.266],[.158,.286],[.145,.305],[.125,.321],[.098,.334],[.065,.341],[.031,.344],[0,.344],[0,.340],[.030,.340],[.063,.337],[.096,.330],[.122,.317],[.142,.302],[.154,.284],[.160,.264],[.1605,.245],[.1605,.004],[.1645,.004]];
 const glass=mesh('Clear domed glass chamber','chamber',new T.LatheGeometry(pf.map(p=>new T.Vector2(...p)),96),chamber,[0,0,0],'glass');
 const h=.3705;ring('Clear cylindrical implosion guard shell','chamber',chamber,[0,h/2+.000,0],.185,.181,h,'guard','y',72);
 ring('Moving outer guard upper retaining rim','chamber',chamber,[0,.3685,0],.186,.178,.004,'steel').userData.action='chamber';
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const r=.183;box('Guard attached corner retaining strip '+a,'chamber',chamber,[r*Math.cos(a),.185,r*Math.sin(a)],[.006,.362,.006],'satin')}
 // Telescoping guide: fixed annular barrel, mobile rod and collar with actual positive overlap and radial clearance.
 const guide=group('Fixed illustrative dry telescoping lift guide',root,[D.guideX,0,D.guideZ]);
 box('Fixed lift mast deck bracket','hoist',guide,[0,.960,0],[.024,.030,.064],'steel',.002);
 box('Fixed lift mast support extension','hoist',guide,[0,1.020,0],[.018,.090,.038],'steel');
 ring('Fixed hollow telescoping guide barrel','hoist',guide,[0,1.245,0],.010,.0064,.360,'satin','y',32);
 ring('Fixed guide upper bearing collar','hoist',guide,[0,1.426,0],.013,.0064,.018,'steel','y',32);
 ring('Fixed guide lower bearing collar','hoist',guide,[0,1.066,0],.013,.0064,.018,'steel','y',32);
 const slide=group('Moving dry telescoping shaft and retained yoke',root,[D.guideX,0,D.guideZ]);
 rod('Moving inner telescoping shaft','hoist',slide,[0,1.081,0],[0,1.442,0],.0062,'bright',32);
 disk('Moving upper shaft cap','hoist',slide,[0,1.447,0],.011,.010,'bright');
 const yoke=box('Moving chamber yoke shoulder','hoist',slide,[.023,1.446,0],[.046,.012,.020],'steel',.001);yoke.userData.action='chamber';
 const pull=box('Moving dry lift pull','hoist',slide,[-.010,1.446,.025],[.028,.016,.045],'black',.004);pull.userData.action='chamber';
 // Chamber retaining pad is on the fixed-to-moving rim, yoke and pad form one dry supported motion.
 box('Guard attached upper lift retaining pad','chamber',chamber,[-.183,.3665,0],[.016,.009,.018],'steel');
 // Inferred non-functional inert fixture supports. No active boats, wiring, source power or deposition parameters.
 const fixtures=group('Fixed passive source fixture supports',root,[D.cx,0,-.068]);
 for(let i=0;i<3;i++){const a=Math.PI/2+i*2*Math.PI/3,x=.098*Math.cos(a),z=.098*Math.sin(a);
   disk('Inert fixture post foot '+i,'holder',fixtures,[x,D.seat+.004,z],.011,.008,'steel');
   disk('Inert fixture upright '+i,'holder',fixtures,[x,1.13525,z],.005,.0955,'bright');
   disk('Inert fixture holder resting cap '+i,'holder',fixtures,[x,1.188,z],.010,.010,'steel');
 }
 // Small passive recessed witness supports lower than the carrier; representative mechanical details only.
 for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,x=.045*Math.cos(a),z=.045*Math.sin(a);disk('Blank fixture circular pedestal '+i,'holder',fixtures,[x,1.088,z],.010,.017,'dark');disk('Blank fixture ceramic top '+i,'holder',fixtures,[x,1.104,z],.008,.015,'ivory');}
 const holder=group('Same dry 224 mm carrier and nominal paired coupons',root,D.holder);
 const carrier=disk('Inert 224mm carrier plate','holder',holder,[0,-.005,0],.112,.010,'satin');carrier.userData.action='holder';
 ring('Inert outer carrier recess rim','holder',holder,[0,.001,0],.110,.104,.002,'bright').userData.action='holder';
 for(let i=0;i<8;i++){const a=i*Math.PI/4;disk('Carrier flush indexing detail '+i,'holder',holder,[.100*Math.cos(a),.0006,.100*Math.sin(a)],.004,.0012,'dark','y',24)}
 const coupons=[];for(const [side,x]of [['L',-.060],['R',.060]]){const a=box('Nominal virtual coupon '+side,'holder',holder,[x,.0015,0],[.041,.003,.031],'coupon',.0004);a.userData.coupon=side;coupons.push(a);label('Passive paired coupon '+side,'holder',holder,[x,.0002,.029],.023,.012,[side],'#272e2c','#aab8b3','y')}
 const grip=box('Carrier attached dry grip','holder',holder,[-.074,.004,.051],[.026,.008,.024],'black',.003);grip.userData.action='holder';
 // Inferred raised illustrative receiving tray at the historical front staging area, not original factory fixture.
 const stage=group('Illustrative grounded dry carrier receiving support',root,[D.stage[0],0,D.stage[2]]);
 for(const x of [-.065,.065])for(const z of [.005,.075]){box('Receiving support foot '+x+':'+z,'stage',stage,[x,.951,z],[.028,.012,.027],'frame',.001);box('Receiving tray grounded upright '+x+':'+z,'stage',stage,[x,1.004,z],[.018,.094,.018],'steel');}
 disk('Raised receiving tray circular underplate','stage',stage,[0,1.054,0],.116,.006,'satin');
 disk('Receiving tray dark circular carrier resting surface','stage',stage,[0,1.060,0],.1125,.008,'dark');
 box('Receiving tray attached front cross support','stage',stage,[0,1.045,.085],[.145,.012,.012],'frame');
 label('Illustrative dry receiving support legend','stage',stage,[0,1.045,.0912],.140,.009,['DRY DISPLAY SUPPORT'],'#303531','#a6afaa');
 // Columbia-style right console: cream wedge physically underlying black inclined plane.
 const console=group('Fixed sloping Columbia-control housing');
 function wedge(n,k,g,x,w,mat){const p=new T.Shape();p.moveTo(-.2925,.945);p.lineTo(.291,.945);p.lineTo(-.165,1.241);p.lineTo(-.2925,1.255);p.closePath();const geo=new T.ExtrudeGeometry(p,{depth:w,bevelEnabled:false,curveSegments:1});geo.translate(0,0,-w/2);const o=mesh(n,k,geo,g,[x,0,0],mat);o.rotation.y=-Math.PI/2;return o}
 wedge('Cream console actual solid wedge housing','controls',console,.258,.354,'cream');
 const angle=Math.atan2(1.241-.945,.291-(-.165));const panel=group('Inclined inert control face',console,[.258,(.945+1.241)/2,(.291-.165)/2]);panel.rotation.x=angle;
 const length=Math.hypot(.456,.296);box('Black face supported by cream wedge','controls',panel,[0,.004,0],[.328,.008,length-.010],'black',.001);
 for(const x of [-.154,.154])for(const z of [-.253,.253])screw('Inclined panel screw '+x+':'+z,'controls',panel,[x,.009,z],'y');
 box('Upper pale indicator bezel','controls',panel,[0,.013,-.091],[.232,.010,.094],'ivory',.003);
 box('Upper inactive dark display recess','controls',panel,[-.023,.019,-.091],[.165,.004,.069],'screen',.001);
 for(let i=0;i<4;i++)box('Upper inactive display left key '+i,'controls',panel,[-.107,.020,-.116+i*.016],[.009,.004,.011],'button',.001);
 disk('Upper inactive rotary knob lower ring','controls',panel,[.081,.020,-.091],.018,.009,'dark');
 disk('Upper inactive rotary knob cap','controls',panel,[.081,.028,-.091],.014,.008,'black');
 box('Upper inactive small square key','controls',panel,[.082,.020,-.041],[.015,.004,.013],'button',.001);
 box('Lower large inactive dark touchscreen bezel','controls',panel,[0,.014,.127],[.258,.012,.177],'dark',.005);
 box('Lower large inactive blank display','controls',panel,[0,.022,.127],[.219,.004,.139],'screen',.002);
 box('Upper red/yellow passive control surround','controls',panel,[.100,.015,-.213],[.049,.009,.054],'yellow',.005);
 disk('Upper red passive relief control','controls',panel,[.100,.026,-.213],.017,.014,'red');
 label('Upper passive STOP identity','controls',panel,[.100,.0333,-.213],.026,.014,['STOP'],'#f2e5d3','#9d2e26','y');
 label('Lower inactive display identity','controls',panel,[0,.0082,.235],.166,.016,['DOCUMENTARY DISPLAY'],'#d3d8d4','#242827','y');
 label('Upper blank display identity','controls',panel,[-.020,.0082,-.151],.135,.014,['INACTIVE'],'#d3d8d4','#242827','y');
 // Native source texture painting; offline renderer uses the same metadata.
 function paint(){for(const o of labels){const a=o.userData.label,c=document.createElement('canvas');c.width=640;c.height=Math.round(640*a.h/a.w);const g=c.getContext('2d');g.fillStyle=a.bg;g.fillRect(0,0,c.width,c.height);g.fillStyle=a.ink;g.textAlign='center';g.textBaseline='middle';let n=Math.floor(.78*c.height/a.lines.length);for(;n>=6;n--){g.font='700 '+n+'px "Twentieth Century"';if(a.lines.every(x=>g.measureText(x).width<=.91*c.width))break}g.font='700 '+n+'px "Twentieth Century"';for(let i=0;i<a.lines.length;i++)g.fillText(a.lines[i],c.width/2,c.height*(i+.5)/a.lines.length);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;o.material=new T.MeshBasicMaterial({name:'documentary source physical legend',map:tex});}}
 function apply(p){if(!p||Object.keys(p).length!==3||!Object.keys(zero).every(k=>Number.isFinite(p[k])&&p[k]>=0&&p[k]<=1)||p.holder>0&&p.chamber!==1)throw Error('Invalid dry documentary pose');chamber.position.y=D.seat+D.travel*p.chamber;slide.position.y=D.travel*p.chamber;holder.position.fromArray(holderPose(p.holder));door.rotation.y=-Math.PI*.53*p.door;root.updateMatrixWorld(true)}
 apply(zero);return {root,owners,parts,labels,glazing,chamber,slide,holder,door,coupons,apply,paint,supports};
}
export function pickVisible(ray,root){for(const h of ray.intersectObject(root,true)){let q=h.object,visible=true;while(q){if(!q.visible){visible=false;break}if(q===root)break;q=q.parent}if(!visible||q!==root)continue;const m=h.object.material;const n=h.object.name;if(n==='Clear domed glass chamber'||n==='Clear cylindrical implosion guard shell'||n==='Bell_jar'||n==='Clear_implosion_guard')continue;return h}return null}
export function currentPhysicalOwner(doc,root,parent,section,frame,canvas,label){
 return !!(doc&&root&&parent&&section&&frame&&canvas&&label&&root.tagName==='ARTICLE'&&section.tagName==='SECTION'&&frame.tagName==='DIV'&&canvas.tagName==='CANVAS'&&label.tagName==='SPAN'&&root.id==='edv-doc-root'&&section.id==='edv-doc-section'&&frame.id==='edv-doc-frame'&&canvas.id==='edv-doc-canvas'&&label.id==='edv-doc-label'&&root.parentElement===parent&&section.parentElement===root&&frame.parentElement===section&&canvas.parentElement===frame&&label.parentElement===frame&&[root,parent,section,frame,canvas,label].every(x=>x.ownerDocument===doc&&x.isConnected&&x.getRootNode()===doc)&&[root,section,frame,canvas,label].every(x=>doc.getElementById(x.id)===x));
}
export function currentPhysicalControl(doc,root,control){return !!(control&&root.contains(control)&&control.isConnected&&control.ownerDocument===doc&&control.getRootNode()===doc&&doc.getElementById(control.id)===control)}
export function currentStationControls(doc,root,section,records,sourceViews){if(!records||!Array.isArray(sourceViews)||Object.keys(records).length!==8)return false;const tags={asset:'SELECT',labels:'INPUT',chamber:'BUTTON',holder:'BUTTON',door:'BUTTON',views:'DIV',status:'P',part:'P'};for(const [k,q]of Object.entries(records))if(!q||q.tagName!==tags[k]||q.id!=='edv-doc-'+k||!currentPhysicalControl(doc,root,q)||!section.contains(q))return false;const q=records.views;return q.children.length===sourceViews.length&&sourceViews.every((v,i)=>q.children[i]===v&&v.tagName==='BUTTON'&&v.parentElement===q&&currentPhysicalControl(doc,root,v)&&Object.hasOwn(views,v.dataset.view)&&v.id==='edv-doc-view-'+v.dataset.view)&&sourceViews.length===Object.keys(views).length&&new Set(sourceViews.map(v=>v.dataset.view)).size===sourceViews.length;}
