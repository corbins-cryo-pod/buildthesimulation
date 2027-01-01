// Photo-informed inert documentary family exhibit, at the nominal original donor scale.
// No serial internal CAD, actual equipment operation, connections or process settings.
export const PHYSICAL_REV='technion-six-position-documentary-v3';
export const PHOTO='https://mnfu.technion.ac.il/wp-content/uploads/sites/9/2017/02/E-beam-Evaporator-Airco-Temescal-BJD-1800.jpg';
export const RECORD='https://mnfu.technion.ac.il/e-beam-evaporator-airco-temescal-bjd-1800/';
export const PHYSICAL_VIEWS=Object.freeze({
 'physical-overview':{p:[1.8,1.95,2.5],t:[.05,.85,-.015],span:2.22},
 'physical-front':{p:[.07,.85,3],t:[.07,.85,-.015],span:1.98},
 'physical-side':{p:[3,.85,-.015],t:[.07,.85,-.015],span:1.98},
 'physical-rear':{p:[.07,.85,-3],t:[.07,.85,-.015],span:1.98},
 'physical-rack':{p:[.07,1.05,2.4],t:[-.473,.93,.02],span:1.58},
 'physical-rack-detail':{p:[-.473,1.32,2.5],t:[-.473,1.32,.25],span:.62},
 'physical-chamber':{p:[1.2,1.68,1.6],t:[.34,1.19,-.07],span:.92},
 'physical-hinge':{p:[1.46,1.65,-1.8],t:[.34,1.00,-.32],span:.78},
 'physical-holder':{p:[1.03,1.50,1.50],t:[.34,1.23,-.30],span:1.08},
});
export function makePhysical(T){
 const root=new T.Group();root.name='Inferred Technion family documentary reconstruction';
 const fixed=new T.Group();fixed.name='Stationary cabinet, rack and display flange';root.add(fixed);
 const hinge=new T.Group();hinge.name='Inferred documentary lid axis';hinge.position.set(.34,.956,-.335);root.add(hinge);
 const lid=new T.Group();lid.name='Same documentary shell and attached details';lid.position.z=.265;hinge.add(lid);
 const all=[],seats=[],contacts=[];
 const std=(name,color,metalness=.05,roughness=.55)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
 const m={ivory:std('Warm ivory painted steel',0xd6d2be,.12,.49),cream:std('Pale panel',0xbcbda9,.08,.62),ink:std('Charcoal powder coat',0x222626,.14,.64),black:std('Blind dark recess',0x151817,.03,.67),red:std('Muted deep red trim',0x74352d,.12,.48),redCap:std('Inactive upper round red motif',0x963f34,.04,.44),steel:std('Satin metallic silver',0xaeb9b7,.55,.28),rim:std('Bright circumferential edge',0xcdd0c8,.67,.25),darkSteel:std('Dark satin metal',0x5d6866,.42,.4),opaque:std('Inactive dark window',0x263b39,.13,.3),rubber:std('Dark gasket and tire',0x181a18,.02,.85),disc:std('Neutral dummy holder plate',0x8b9592,.37,.42)};
 const qx=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(1,0,0)),qz=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,0,1));
 function add(p,n,g,mat,pos,q=null){const v=new T.Mesh(g,mat);v.name=n;v.position.fromArray(pos);if(q)v.quaternion.copy(q);p.add(v);all.push(v);return v}
 function join(a,b){contacts.push([a,b]);return a}
 function box(p,n,pos,d,mat){return add(p,n,new T.BoxGeometry(...d),mat,pos)}
 function cyl(p,n,pos,r,h,mat,q=null,nseg=64,rTop=r){return add(p,n,new T.CylinderGeometry(rTop,r,h,nseg),mat,pos,q)}
 function ring(p,n,pos,r0,r1,h,mat){const pts=[[r0,-h/2],[r1,-h/2],[r1,h/2],[r0,h/2],[r0,-h/2]].map(x=>new T.Vector2(...x));return add(p,n,new T.LatheGeometry(pts,96),mat,pos)}
 function torus(p,n,pos,r,t,mat){const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-Math.PI/2);return add(p,n,new T.TorusGeometry(r,t,8,96),mat,pos,q)}
 function rod(p,n,a,b,r,mat,nseg=24){let v=new T.Vector3(...b).sub(new T.Vector3(...a));const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.clone().normalize());return cyl(p,n,a.map((x,i)=>(x+b[i])/2),r,v.length(),mat,q,nseg)}
 function screw(p,n,x,y,z,r=.0045){return cyl(p,n,[x,y,z],r,.004,m.rim,qz,16)}
 function panel(p,n,x,y,z,w,h,mat,support){
  const a=join(box(p,n,[x,y,z],[w,h,.014],mat),support);for(const dx of [-w/2+.012,w/2-.012])for(const dy of [-h/2+.012,h/2-.012])join(screw(p,n+' captive edge head',x+dx,y+dy,z+.0078,.0035),a);return a
 }
 const body=box(fixed,'Main bench closed cabinet carcass',[.315,.448,-.025],[1.01,.846,.724],m.ink);
 join(box(fixed,'Bench lower steel skirt',[.315,.065,-.025],[1.021,.130,.734],m.darkSteel),body);
 const top=join(box(fixed,'Bench upper black worktop',[.315,.884,-.025],[1.031,.046,.734],m.ink),body);
 join(box(fixed,'Front deep-red worktop trim',[.315,.851,.347],[1.025,.035,.025],m.red),body);
 const bay=panel(fixed,'Irregular left dark instrument bay',.065,.552,.343,.43,.490,m.ink,body);
 const identity=panel(fixed,'Left pale identification door',.065,.190,.343,.43,.224,m.ivory,body);
 const right=panel(fixed,'Wide right ivory panel',.527,.435,.343,.46,.734,m.ivory,body);
 join(box(fixed,'Right pale side removable cover',[.817,.438,-.025],[.018,.72,.64],m.ivory),body);
 const rear=join(box(fixed,'Rear closed dark enclosure panel',[.315,.442,-.393],[.93,.70,.017],m.ink),body);
 for(const x of [-.135,.765])for(const y of [.112,.770])join(screw(fixed,'Rear panel captive screw',x,y,-.402),rear);
 // Neutral raised model identity, not copied OEM logo.
 const glyph={A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',J:'00111/00010/00010/00010/10010/10010/01100',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100','1':'00100/01100/00100/00100/00100/00100/01110','8':'01110/10001/10001/01110/10001/10001/01110','0':'01110/10001/10001/10001/10001/10001/01110','-':'00000/00000/00000/01110/00000/00000/00000'};
 function legend(word,cx,cy,unit){for(const [i,ch] of [...word].entries())for(const [r,row] of glyph[ch].split('/').entries())for(const [j,v] of [...row].entries())if(v==='1')join(box(fixed,'Neutral model legend '+word+' '+i+'/'+r+'/'+j,[cx+(i*6+j-(word.length*6-2)/2)*unit,cy+(3-r)*unit,.3506],[unit*.99,unit*.99,.0015],m.ink),identity)}
 legend('TEMESCAL',.065,.218,.0041);legend('BJD-1800',.065,.168,.0032);
 const port=[.435,.626];
 const flange=join(cyl(fixed,'Right panel blind circular mounting flange',[...port,.356],.078,.018,m.darkSteel,qz),right);
 const lip=join(cyl(fixed,'Right panel concentric bright lip',[...port,.369],.069,.011,m.rim,qz),flange);
 join(cyl(fixed,'Opaque inner face of round panel motif',[...port,.376],.030,.006,m.opaque,qz),lip);
 for(const dx of [-.033,.033])join(cyl(fixed,'Round panel small lower blind dark recess',[port[0]+dx,port[1]-.029,.376],.008,.004,m.black,qz,32),lip);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;join(screw(fixed,'Round face rim captive head',port[0]+.060*Math.cos(a),port[1]+.060*Math.sin(a),.375,.0038),lip)}
 // Photo-specific sparse left bay: three separated upper motifs and five
 // narrow lower pale plates. All marks are blind, inactive visual relief.
 const sw=join(box(fixed,'Upper narrow pale blind plate',[-.080,.666,.356],[.022,.072,.018],m.ivory),bay);
 join(box(fixed,'Upper narrow dark blind insert',[-.080,.666,.367],[.012,.043,.007],m.black),sw);
 const mid=join(cyl(fixed,'Upper middle silver circular mount',[.065,.666,.357],.027,.020,m.rim,qz,40),bay);
 join(cyl(fixed,'Upper middle dark round blank',[.065,.666,.370],.017,.010,m.ink,qz,32),mid);
 const rf=join(cyl(fixed,'Upper red circular mounting bezel',[.203,.666,.357],.031,.020,m.rim,qz,40),bay);
 join(cyl(fixed,'Upper red inactive round face',[.203,.666,.371],.023,.011,m.redCap,qz,32),rf);
 for(const x of [-.091,-.014,.063,.14,.217]){
  const a=join(box(fixed,'Lower pale rectangular blind faceplate',[x,.484,.356],[.025,.062,.018],m.ivory),bay);
  join(box(fixed,'Lower dark inset relief',[x,.484,.367],[.013,.037,.007],m.ink),a);
 }
 // Freestanding left rack with pale side, separate rails, and visibly mounted faces.
 const rackStart=all.length;const rack=box(fixed,'Freestanding left rack closed substrate',[-.443,.915,-.077],[.490,1.47,.598],m.ink);
 for(const x of [-.696,-.190])join(box(fixed,'Rack pale side cover',[x,.915,-.077],[.020,1.448,.590],m.ivory),rack);
 const plinth=join(box(fixed,'Rack lower plinth',[-.443,.190,-.077],[.51,.048,.615],m.ink),rack);
 join(box(fixed,'Rack upper lid',[-.443,1.651,-.077],[.51,.030,.615],m.ink),rack);
 for(const x of [-.676,-.208])join(box(fixed,'Dark rack front support rail',[x,.915,.229],[.021,1.46,.029],m.darkSteel),rack);
 for(const x of [-.642,-.244])for(const z of [-.286,.133]){
  const a=join(box(fixed,'Caster fixed plate',[x,.162,z],[.072,.016,.078],m.darkSteel),plinth);
  const b=join(box(fixed,'Inferred caster fork',[x,.116,z],[.038,.083,.048],m.darkSteel),a);
  const c=join(cyl(fixed,'Inert caster wheel',[x,.058,z],.058,.035,m.rubber,qx,48),b);
  join(cyl(fixed,'Caster axle end face',[x+.017,.058,z],.020,.006,m.rim,qx,32),c);
 }
 const rows=[['Upper framed panel',1.495,.265],['Grouped upper control bay',1.252,.200],['Mid blank instrument bay',1.045,.192],['Lower grouped chassis',.848,.181],['Lower inactive module',.646,.193],['Dark base blank',.418,.242]],faces=new Map();
 for(const [name,y,h] of rows){const a=join(box(fixed,name+' inferred mounting substrate',[-.443,y,.226],[.438,h*.98,.020],m.ink),rack);faces.set(y,panel(fixed,name,-.443,y,.237,.440,h,m.ink,a))}
 // Upper red round motif is ABOVE the silver-framed clear-looking guard.
 // The photo shows grouped dark fields behind a guard; none are readable or powered.
 const upper=faces.get(1.495);
 const rz=join(cyl(fixed,'Upper red round control motif fixed bezel',[-.428,1.565,.252],.028,.018,m.darkSteel,qz),upper);
 join(cyl(fixed,'Upper red round inactive cap',[-.428,1.565,.265],.020,.016,m.redCap,qz),rz);
 for(const [x,w,mat] of [[-.550,.193,m.opaque],[-.324,.182,m.cream]])join(box(fixed,'Upper separate blank module field',[x,1.482,.250],[w,.058,.018],mat),upper);
 for(const y of [1.252,1.045,.848,.646]){
  const left=y===1.252||y===.848,s=faces.get(y);
  if(left){const a=join(box(fixed,'Grouped inactive rectangular face',[-.533,y,.252],[.220,.086,.018],m.darkSteel),s);join(box(fixed,'Dark blank field',[-.533,y,.264],[.190,.062,.008],m.opaque),a)}
  for(const x of left?[-.363,-.289]:[-.575,-.487,-.399,-.311]){
    const a=join(cyl(fixed,'Grouped inactive round mounting bezel',[x,y,.252],.025,.020,m.darkSteel,qz,32),s);
    join(cyl(fixed,'Grouped inactive round blank dial',[x,y,.267],.018,.019,m.ink,qz,32),a);
  }
  if(y===.646)for(const x of [-.56,-.32])join(box(fixed,'Lower isolated blank pale module motif',[x,y-.044,.249],[.100,.053,.012],m.cream),s);
 }
 // Inferred stationary mount blocks on actual rack rails support the frame.
 // Clear-looking protective plate is appearance-only, no certified material.
 const sideRails=all.filter(x=>x.name==='Dark rack front support rail');
 const guards=[];
 for(const [k,x] of [-.657,-.229].entries()){
  const rail=sideRails[k],base=join(box(fixed,'Clear-looking guard stationary support',[x,1.245,.263],[.036,.34,.061],m.ink),rail);
  guards.push(join(box(fixed,'Clear-looking guard vertical silver border',[x,1.245,.301],[.018,.384,.020],m.rim),base));
 }
 const upperBar=join(box(fixed,'Clear-looking guard horizontal top silver border',[-.443,1.428,.301],[.443,.020,.020],m.rim),guards[0]);contacts.push([upperBar,guards[1]]);
 const lowerBar=join(box(fixed,'Clear-looking guard horizontal bottom silver border',[-.443,1.062,.301],[.443,.020,.020],m.rim),guards[0]);contacts.push([lowerBar,guards[1]]);
 const clear=new T.MeshStandardMaterial({name:'Inferred appearance-only clear guard',color:0x34443f,metalness:0,roughness:.16,transparent:true,opacity:.045,depthWrite:false,side:T.DoubleSide});
 const glass=join(box(fixed,'Stationary clear-looking guard plate',[-.443,1.245,.300],[.416,.358,.006],clear),guards[0]);contacts.push([glass,guards[1]],[glass,upperBar],[glass,lowerBar]);
 for(const y of [1.14,1.35])join(box(fixed,'Dark stationary guard hinge motif',[-.666,y,.311],[.028,.038,.012],m.ink),guards[0]);
 const rackParts=all.slice(rackStart);for(const part of rackParts)part.position.x-=.030;
 const cx=.34,cz=-.07;
 const foot=join(cyl(fixed,'Stationary chamber deck foot',[cx,.919,cz],.252,.026,m.darkSteel),top);
 const lower=join(ring(fixed,'Stationary chamber lower bright flange',[cx,.938,cz],.198,.254,.017,m.rim),foot);
 const gasket=join(ring(fixed,'Inferred fixed chamber gasket',[cx,.94975,cz],.230,.249,.01260,m.rubber),lower);
 const floor=join(cyl(fixed,'Inert dark lower chamber display floor',[cx,.935,cz],.201,.021,m.ink),foot);
 const af=join(cyl(fixed,'Far-right passive deck accessory mounting foot',[.718,.915,-.175],.052,.017,m.darkSteel),top);
 const ac=join(cyl(fixed,'Far-right short opaque cylindrical accessory',[.718,.971,-.175],.037,.104,m.steel),af);
 join(cyl(fixed,'Accessory opaque dark lid',[.718,1.028,-.175],.041,.012,m.ink),ac);
 // Wall-thickness profile with open bottom and no plug through the carrier.
 const pts=[[.247,0],[.250,.007],[.246,.023],[.245,.105],[.240,.134],[.223,.166],[.190,.199],[.146,.219],[.124,.223],[.124,.209],[.141,.205],[.184,.186],[.214,.154],[.230,.126],[.234,.103],[.234,.023],[.235,.008],[.235,0],[.247,0]].map(v=>new T.Vector2(...v));
 const shell=add(lid,'Hollow polished chamber shell with actual wall thickness',new T.LatheGeometry(pts,128),m.steel,[0,0,0]);
 join(ring(lid,'Moving chamber lower bright rim',[0,.008,0],.234,.254,.016,m.rim),shell);
 join(torus(lid,'Moving lower circumferential seam',[0,.026,0],.244,.003,m.darkSteel),shell);
 join(torus(lid,'Moving upper circumferential shoulder line',[0,.104,0],.244,.0018,m.rim),shell);
 const collar=join(ring(lid,'Upper collar bright adapter',[0,.219,0],.105,.131,.022,m.rim),shell);
 const head=join(cyl(lid,'Tall black top housing closed',[0,.315,0],.132,.190,m.ink),collar);
 join(cyl(lid,'Tall top housing lid',[0,.410,0],.136,.014,m.ink),head);
 join(torus(lid,'Top housing lower circumferential seam',[0,.236,0],.132,.0025,m.darkSteel),head);
 const n=new T.Vector3(-.08,.65,.755).normalize(),b=new T.Vector3(-.023,.184,.202),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),n);
 function on(d){return b.clone().addScaledVector(n,d).toArray()}
 const boss=join(cyl(lid,'Oblique blind viewport boss mounting barrel',on(.008),.056,.040,m.darkSteel,q,64),shell);
 const rim=join(cyl(lid,'Oblique viewport dark face rim',on(.030),.053,.012,m.ink,q,64),boss);
 join(cyl(lid,'Oblique opaque inner window',on(.037),.039,.009,m.opaque,q,64),rim);
 for(const side of [-1,1]){
  const supports=[];
  for(const z of [-.051,.051]){
   const a=join(box(lid,'Moving grip foot',[side*.246,.039,z],[.030,.034,.031],m.darkSteel),shell);
   supports.push(join(rod(lid,'Moving grip stand',[side*.256,.039,z],[side*.281,.039,z],.010,m.rim),a));
  }
  join(rod(lid,'Moving shell side grip',[side*.278,.039,-.058],[side*.278,.039,.058],.010,m.rim),supports[0]);contacts.push([all.at(-1),supports[1]]);
 }
 // Inferred simple display hinge, not an OEM travel, release or operation.
 const ends=[];for(const x of [cx-.105,cx+.105]){
  const a=join(box(fixed,'Fixed lower documentary hinge foot',[x,.918,-.325],[.050,.032,.080],m.darkSteel),top);
  const c=join(box(fixed,'Fixed documentary hinge upright',[x,.947,-.335],[.033,.042,.035],m.steel),a);
  ends.push(join(cyl(fixed,'Fixed documentary hinge outer pin end',[x,.956,-.335],.016,.040,m.rim,qx,48),c));
 }
 const pin=rod(fixed,'Fixed hinge axis visual pin',[cx-.125,.956,-.335],[cx+.125,.956,-.335],.009,m.darkSteel,32);for(const end of ends)contacts.push([pin,end]);
 for(const x of [-.066,.066]){
  const a=ring(hinge,'Moving hinge knuckle with open bore',[x,0,0],.0095,.015,.036,m.steel);a.quaternion.copy(qx);
  const c=join(box(hinge,'Moving hinge leaf fixed to shell',[x,.018,.027],[.037,.016,.069],m.steel),a);
  contacts.push([c,shell]);
 }
 // Inert holder display only; exact installed internals unknown.
 const support=join(ring(lid,'Inferred passive holder peripheral support',[0,.129,0],.184,.235,.020,m.darkSteel),shell);
 const back=join(cyl(lid,'Passive six-position circular display backing',[0,.119,0],.204,.012,m.disc),support);
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=.125*Math.sin(a),z=.125*Math.cos(a);
  const s=join(cyl(lid,'Passive holder display '+(i+1),[x,.109,z],.051,.012,m.rim,null,64),back);
  join(cyl(lid,'Opaque inert disc at site '+(i+1),[x,.100,z],.048,.009,m.disc,null,64),s);s.userData.holder=i+1;seats.push(s);
 }
 // Neutral lower display markers communicate only uncertainty and count.
 const blank=join(cyl(fixed,'Unidentified lower inert display blank',[cx,.950,cz],.082,.011,m.darkSteel),floor);
 for(let i=0;i<4;i++){const a=i*Math.PI/2;const x=cx+.044*Math.sin(a),z=cz+.044*Math.cos(a);join(cyl(fixed,'Unidentified lower blind circular marker '+(i+1),[x,.957,z],.019,.006,m.ink),blank)}
 const angle=-Math.PI*.46;
 function setOpen(v){hinge.rotation.x=v?angle:0;root.updateMatrixWorld(true);return !!v}
 function setProgress(t){if(!Number.isFinite(t)||t<0||t>1)throw RangeError('Documentary hinge fraction');hinge.rotation.x=t*angle;root.updateMatrixWorld(true)}
 function action(o){for(let p=o;p;p=p.parent){if(p===lid||p===hinge)return 'documentary-cover';if(p===root)return null}return null}
 setOpen(false);
 return {root,fixed,hinge,lid,all,seats,contacts,gasket,pin,shell,angle,setOpen,setProgress,action,blank,body,bay,identity,right,rack,rackParts,revision:PHYSICAL_REV};
}
