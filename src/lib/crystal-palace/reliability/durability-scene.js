// Three portable demonstrations in the approved 600 × 440 mm work envelope.
// The instrument readouts use the synthetic specimen units in durability.js.
// Motion on the tabletop is enlarged to the existing hand-held PCB scale.
import {BoxGeometry} from 'three';
import {paint,joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {item as assemblyPart} from '../assembly/die.js';
import {ids,fixtures,beam,device,loaded} from './durability.js';
import {display,stroke} from './durability-display.js';
import {combine} from './materials-scene.js';

const front=Math.PI/2,tau=2*Math.PI;
const X=-.151,Z=.056,Y=.241,span=.128;
const step=(a,b,s)=>Math.abs(a-b)<s?b:a+Math.sign(b-a)*s;
const ease=x=>x*x*(3-2*x);
const key=(id,op)=>'durability:'+id+':'+op;
const flex=job=>job?job.level*span/40*stroke('14-10',job.progress,job.count):0;

// Bend only the PCB, copper and printed legends. The rigid carrier travels
// with the centre support. Recompute each stroke from the unloaded geometry
// rather than accumulating vertex displacements over repeated visits.
function deformable(board){
  const pcb=board.getObjectByName('Etched PCB');
  const carrier=pcb.getObjectByName('Lead frame');
  const base=carrier.position.y;
  const slab=pcb.children.find(m=>m.isMesh&&m.material.name==='Solder mask');
  const former=slab.geometry;
  // The original slab is a rounded box with uninterrupted top faces.
  // Subdivide the two skins only while the fixture actually has a load.
  let current=0,curves;
  function attach(){
    const geometry=new BoxGeometry(.142,.005,.118,40,1,1);
    slab.geometry=geometry.translate(0,.0025,0);
    curves=pcb.children.filter(m=>m.isMesh).map(m=>{
      const {position,normal}=m.geometry.attributes;
      return {position,normal,rest:position.array.slice(),normals:normal.array.slice()};
    });
  }
  return delta=>{
    if(current===delta)return;
    current=delta;
    if(!curves)attach();
    carrier.position.y=base+delta;
    for(const {position,normal,rest,normals} of curves){
      for(let i=0;i<position.count;i++){
        const k=3*i,x=rest[k],u=Math.min(1,2*Math.abs(x)/span);
        const slope=-Math.sign(x)*3*delta*u*(2-u)/span;
        const cos=1/Math.hypot(1,slope),sin=slope*cos;
        position.setY(i,rest[k+1]+beam(x,delta,span));
        normal.setX(i,cos*normals[k]-sin*normals[k+1]);
        normal.setY(i,cos*normals[k+1]+sin*normals[k]);
      }
      position.needsUpdate=normal.needsUpdate=true;
    }
    if(delta===0){
      slab.geometry.dispose();
      slab.geometry=former;
      curves=null;
    }
  };
}
// The part's own updater restores its flat profile even if the operator
// jumps to another route while cycling. No periodic scene traversals.
function support(entry,id){
  if(!entry)return;
  const draw=entry.update,move=deformable(entry.group);
  entry.update=(s,held,dt)=>{
    draw(s,held,dt);
    const task=s.lab?.durability?.running['14-10'];
    move(!held&&task?.item===id?flex(task):0);
  };
}
export function item(id){
  if(id!=='dur-ref')return null;
  const part=assemblyPart('board');
  const draw=part.update;
  part.group.name='Practice board · FLEX';
  const pcb=part.group.getObjectByName('Etched PCB');
  const h=palette(0xe2dfd6,0xad4f2d);
  h.text(pcb,'FLEX',-.052,.0054,.051,.027,.012,-front,'#9c3e22');
  h.flush();
  part.update=(s,held,dt)=>draw({assembly:s.lab.durability.reference},held,dt);
  support(part,id);
  return part;
}

function chassis(api,h,p,id){
  const {box,disc,text,skin,dark,steel,black,band}=h;
  for(const x of [-.245,.245])for(const z of [-.15,.12])disc(p,black,x,.011,z,.02,.022);
  box(p,dark,0,.08,-.023,.572,.13,.35,.014);
  box(p,skin,0,.097,-.022,.58,.132,.366,.011);
  box(p,band,0,.078,-.023,.582,.008,.367);
  box(p,steel,0,.163,-.022,.582,.008,.372,.003);
  for(const x of [-.29,.29])for(let i=0;i<11;i++)box(p,black,x,.116,-.144+i*.016,.002,.044,.007);
  const monitor=joint(p,'Instrument display · '+id,.123,id==='14-12'?.48:.438,.006);
  box(p,dark,.123,.278,-.116,.07,.223,.046,.005);
  box(p,steel,.123,.279,-.09,.049,.217,.008,.001);
  box(monitor,band,0,0,-.043,.34,.238,.045,.012);
  box(monitor,dark,0,0,-.019,.341,.235,.034,.01);
  box(monitor,black,0,0,-.003,.322,.183,.004);
  text(monitor,id+'  /  '+fixtures[id].name.toUpperCase(),0,.104,-.001,.276,.022);
  text(monitor,'SIMULATED    /    RELATIVE LIFE',0,-.104,-.001,.253,.019);
  return display(api,monitor,id);
}
function deck(api,h,p,id){
  const {box,disc,ring,text,black,steel,dark,green,red,brass,skin,band,lamp}=h;
  const g=joint(p,'Front controls',0,.087,.177);
  g.rotation.x=-.205;
  box(g,dark,0,0,-.009,.575,.143,.027,.006);
  for(const x of [-.274,.274])for(const y of [-.055,.055]){
    disc(g,steel,x,y,.005,.0045,.002,front);
    box(g,black,x,y,.0062,.006,.001,.0005,0,0,0,.26);
  }
  const handles=[];
  for(const [op,x] of [['lock',-.221],['mode',.105]]){
    const lock=op==='lock',label=lock?'LOCK':'SEED';
    const cmd=key(id,op);
    text(g,label,x,-.048,.006,.077,.025,0,lock?'#173039':'#903620');
    disc(g,black,x,.011,.009,.030,.007,front);
    ring(g,steel,x,.011,.015,.021,.003,0);
    const lever=joint(g,label+' cam',x,.011,.013);
    disc(lever,steel,0,0,.018,.007,.036,front);
    box(lever,lock?band:red,0,0,.035,.056,.019,.016,.004);
    box(lever,skin,0,0,.043,.031,.003,.001);
    const lampBase=joint(g,label+' state',x,.055,.006);
    box(lampBase,lock?lamp:h.amber,0,0,0,.044,.007,.003);
    api.control(g,cmd,lock?'Close or release clamp':'Arm permanent damage',x,.011,.029,.078,.076,.056,'lever');
    let q=0;
    handles.push((t,dt,job)=>{
      const on=lock?t.locked:t.mode;
      const pull=api.travel(cmd)??0;
      const motion=job?0:Math.min(1,Math.abs(pull));
      q=step(q,on?1-motion:motion,dt*3.3);
      lever.rotation.x=.78-1.56*q;
      lampBase.visible=on;
      return ease(q);
    });
  }
  const knobs=[];
  for(const [op,x,caption] of [['level',-.115,fixtures[id].dial],['count',-.004,id==='14-11'?'HOURS':'CYCLES']]){
    const y=.012;
    text(g,caption,x,-.048,.006,.092,.022);
    disc(g,black,x,y,.008,.036,.008,front);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      box(g,i%4?steel:brass,x+Math.sin(a)*.040,y+Math.cos(a)*.040,.0055,
        i%4?.0013:.0027,i%4?.004:.008,.001,0,0,0,-a);
    }
    const k=joint(g,caption+' thumbwheel',x,y,.013);
    disc(k,steel,0,0,.017,.029,.034,front);
    disc(k,dark,0,0,.035,.026,.004,front);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      box(k,black,Math.sin(a)*.029,Math.cos(a)*.029,.016,.0025,.002,.025,0,0,0,-a);
    }
    box(k,brass,0,.016,.037,.004,.015,.002);
    api.control(g,key(id,op),caption+' · twist to change',x,y,.03,.076,.076,.05,'dial');
    knobs.push((t,dt)=>{
      const delta=-t[op]*tau/6-k.rotation.z;
      k.rotation.z+=step(0,Math.atan2(Math.sin(delta),Math.cos(delta)),dt*12);
    });
  }
  const x=.221;
  box(g,black,x,.009,.012,.083,.075,.014,.006);
  const push=joint(g,'Start and stop',x,.009,.018);
  box(push,green,0,0,.011,.071,.059,.023,.006);
  text(push,'RUN',0,.013,.023,.061,.022,0,'#106556');
  text(push,'STOP',0,-.013,.023,.061,.020,0,'#106556');
  const pilot=joint(g,'Cycle lamp',x,.055,.007);
  box(pilot,lamp,0,0,0,.057,.006,.002);
  api.control(g,key(id,'run'),'Start run or stop and record',x,.009,.026,.083,.081,.05);
  return (t,job,dt)=>{
    for(const spin of knobs)spin(t,dt);
    pilot.visible=!!job;
    push.position.z=step(push.position.z,job?.011:.018,dt*.13);
    const locked=handles[0](t,dt,job),a=handles[1](t,dt,job);
    // Keep the second hand out of a moving fixture. A lever release and
    // an emergency stop have their own path through the interlocks.
    const busy=locked!==+t.locked||a!==+t.mode;
    return {locked,busy};
  };
}
function dial(h,p,x,y,z,title){
  const {box,disc,ring,text,skin,brass,dark,red}=h;
  const g=joint(p,title,x,y,z);
  disc(g,dark,0,0,0,.047,.021,front);
  disc(g,skin,0,0,.011,.042,.004,front);
  ring(g,brass,0,0,.014,.043,.002,0);
  for(let i=-6;i<=6;i++){
    const a=i*.24;
    box(g,i>4?red:dark,Math.sin(a)*.035,Math.cos(a)*.035,.014,.0013,i%2?.004:.009,.001,0,0,0,-a);
  }
  text(g,title,0,-.021,.014,.051,.014,0,'#e9e8db','#213636');
  const pin=joint(g,title+' pointer',0,0,.016);
  box(pin,red,0,.012,0,.002,.042,.002);
  disc(pin,dark,0,0,0,.005,.004,front);
  return q=>{pin.rotation.z=1.44-2.88*Math.min(1,Math.max(q,0));};
}
function slide(h,p){
  // Opposed jaws hold the extremities against two floating support rolls.
  return [-1,1].map(side=>{
    const g=joint(p,'Rolling jaw');
    h.box(g,h.dark,side*.012,-.002,0,.024,.046,.11,.003);
    h.box(g,h.steel,-side*.007,-.014,0,.021,.009,.105,.001);
    h.box(g,h.steel,-side*.007,.016,0,.021,.012,.105,.002);
    for(const z of [-.051,.051]){
      h.box(g,h.steel,-side*.007,-.031,z,.017,.031,.016,.002);
      h.disc(g,h.black,-side*.007,-.039,z,.008,.018,0,0,front);
    }
    for(const z of [-.036,.036]){
      h.disc(g,h.brass,-side*.012,-.005,z,.005,.018,front);
      h.disc(g,h.brass,-side*.012,.010,z,.005,.018,front);
      h.disc(g,h.black,side*.009,.023,z,.004,.003);
    }
    return q=>{g.position.x=side*(.108-.032*q);};
  });
}
function bend(api,h,p){
  const {box,disc,ring,text,steel,dark,band,black,brass,skin}=h;
  const rig=joint(p,'Cyclic flexure stage',X,Y,Z);
  box(rig,dark,0,-.066,0,.267,.016,.189,.006);
  for(const z of [-.051,.051]){
    disc(rig,steel,0,-.039,z,.006,.244,0,0,front);
    for(const x of [-.118,.118])box(rig,band,x,-.043,z,.017,.035,.022,.002);
    for(let i=-6;i<=6;i++)box(rig,steel,i*.016,-.057,z,.001,.002,i%2?.009:.015);
  }
  const rollers=slide(h,rig);
  const mandrel=joint(rig,'Driven roller');
  disc(mandrel,brass,0,-.009,0,.009,.097,front);
  for(const z of [-.056,.056]){
    box(mandrel,steel,0,-.022,z,.017,.037,.011,.002);
    disc(mandrel,black,0,-.009,z,.004,.013,front);
  }
  box(mandrel,steel,0,-.037,0,.017,.009,.107,.002);
  box(rig,band,0,-.048,0,.031,.02,.132,.004);
  disc(rig,steel,0,-.047,.064,.008,.012,front);
  const shaft=joint(rig,'Actuator shaft',0,-.047,.071);
  disc(shaft,steel,0,0,0,.023,.008,front);
  disc(shaft,black,0,0,.005,.016,.003,front);
  disc(shaft,brass,0,-.012,.009,.004,.007,front);
  box(shaft,brass,0,.014,.008,.002,.013,.003);
  const rail=joint(p,'Ram dial panel',X-.01,.366,-.099);
  box(rail,skin,0,0,0,.236,.161,.099,.014);
  box(rail,band,0,0,.05,.225,.143,.004,.003);
  const load=dial(h,rail,-.053,.004,.058,'STROKE');
  const life=dial(h,rail,.053,.004,.058,'LIFE');
  text(rail,'FLEXURE    /    DYNAMIC',0,.092,.054,.213,.027);
  for(const side of [-1,1]){
    disc(p,steel,X+side*.095,.228,-.106,.012,.123);
    ring(p,dark,X+side*.095,.182,-.106,.013,.002);
  }
  const seat=api.slot(rig,'img-14-10','Flexure supports',0,0,0);
  const park=joint(p,'Unloaded standard tray',.136,.2,.045);
  box(park,dark,0,-.015,0,.236,.037,.178,.006);
  box(park,steel,0,.005,0,.196,.008,.151,.003);
  box(park,black,0,.010,0,.155,.004,.129,.002);
  text(park,'FLEX   /   PRACTICE',0,-.012,.09,.193,.025);
  for(const x of [-.081,.081])box(park,brass,x,.013,0,.006,.013,.127,.001);
  api.slot(park,'dur-home','FLEX return',0,.012,0);
  return (q,t,job,wear)=>{
    for(const move of rollers)move(q);
    const dy=flex(job);
    mandrel.position.y=dy;
    shaft.rotation.z=job?-tau*job.progress*Math.min(job.count,4):0;
    load(dy/(.0015*span/.04));
    life(1-(job?job.start+(job.seeded?job.progress*job.possible:0):wear?.damage??0));
    return seat;
  };
}
function bath(api,h,p){
  const {box,disc,ring,text,glass,steel,black,band,dark,skin,brass}=h;
  const water=paint('Virtual bath',0x27aed4,.02,.2,{transparent:true,opacity:.30,depthWrite:false});
  const shine=paint('Virtual meniscus',0xb3e7ed,.09,.2,{transparent:true,opacity:.44,depthWrite:false});
  const g=joint(p,'Sealed bath',X,.233,Z);
  box(g,dark,0,-.056,0,.265,.021,.191,.006);
  box(g,steel,0,-.044,0,.229,.006,.17,.002);
  box(g,water,0,-.009,0,.224,.065,.162,.002);
  for(const z of [-.085,.085]){
    box(g,glass,0,.007,z,.241,.101,.008);
    box(g,steel,0,.056,z,.244,.005,.01,.001);
  }
  for(const x of [-.119,.119]){
    box(g,steel,x,.007,0,.01,.105,.175,.002);
    for(const z of [-.086,.086])box(g,band,x,.008,z,.013,.113,.013,.002);
    disc(g,steel,x,.062,-.118,.008,.237);
    ring(g,dark,x,.168,-.118,.008,.001);
  }
  for(let i=0;i<10;i++)box(g,skin,-.103,-.036+i*.009,.09,i%5?.009:.019,.0015,.001);
  const meniscus=joint(g,'Surface');
  box(meniscus,shine,0,.024,0,.224,.001,.162);
  const carrier=joint(g,'Parallel dip lift');
  for(const x of [-.097,.097]){
    box(carrier,steel,x,.034,-.004,.007,.088,.153,.002);
    box(carrier,steel,x,.037,-.098,.01,.018,.061,.003);
    box(carrier,steel,x*1.103,.037,-.119,.026,.012,.013,.002);
    disc(carrier,dark,x*.119/.097,.036,-.119,.012,.055);
    box(carrier,brass,x*.685,-.004,0,.018,.008,.109,.002);
    box(carrier,steel,x*.86,-.004,0,.022,.008,.033);
  }
  box(carrier,glass,0,.077,0,.231,.007,.165,.002);
  box(carrier,band,0,.08,.082,.229,.012,.012,.002);
  text(g,'AGING   /   MODEL',0,.056,.093,.154,.017);
  const seat=api.slot(carrier,'img-14-11','Exposure tray',0,0,0);
  const heat=joint(p,'Thermal controller',X-.01,.403,-.145);
  box(heat,skin,0,0,0,.255,.164,.079,.012);
  box(heat,dark,0,0,.04,.242,.141,.005,.003);
  const temperature=dial(h,heat,-.057,0,.047,'BATH');
  const ingress=dial(h,heat,.057,0,.047,'FILL');
  box(p,skin,.132,.223,.031,.226,.11,.189,.014);
  box(p,band,.132,.223,.127,.213,.086,.011,.004);
  text(p,'TEMPERATURE',.131,.247,.133,.195,.025);
  const led=paint('Heat indicator',0xe95737,.13,.3,{emissive:0xaa2918});
  const indicators=[];
  for(let i=0;i<9;i++){
    const x=.054+i*.019;
    box(p,black,x,.209,.133,.015,.031,.004);
    const hot=joint(p,'Heat bar',x,.209,.137);
    box(hot,led,0,0,0,.012,.027,.002);indicators.push(hot);
  }
  for(let j=0;j<9;j++)box(p,black,.066+j*.016,.278,.035,.006,.002,.138);
  return (q,t,job,wear)=>{
    carrier.position.y=.097-.117*q;
    meniscus.position.y=.004*q+.0015*Math.sin((job?.progress??0)*tau*12);
    meniscus.rotation.z=.013*Math.sin((job?.progress??0)*tau*5);
    const v=job?(job.level-25)/50*(1-Math.exp(-job.progress*12)):0;
    temperature(v);
    ingress(job?stroke('14-11',job.progress,job.count,job.hours):stroke('14-11',0,0,wear?.hours));
    indicators.forEach((m,i)=>{m.visible=v>i/9;});
    return seat;
  };
}
function chamber(api,h,p){
  const {box,disc,ring,text,glass,black,dark,band,steel,skin,brass}=h;
  const g=joint(p,'Thermal chamber',X-.01,.253,.017);
  box(g,skin,0,.009,-.129,.254,.193,.088,.012);
  box(g,steel,0,.009,-.083,.221,.157,.009,.006);
  for(const x of [-.121,.121]){
    box(g,skin,x,.011,.019,.024,.183,.211,.004);
    box(g,band,x,.01,.126,.018,.188,.011,.003);
  }
  for(const y of [-.072,.093])box(g,skin,0,y,.012,.246,.026,.221,.006);
  const impeller=joint(g,'Circulation rotor',0,.02,-.068);
  disc(impeller,black,0,0,0,.015,.012,front);
  for(let j=0;j<6;j++){
    const a=tau*j/6;
    box(impeller,dark,Math.sin(a)*.027,Math.cos(a)*.027,0,.024,.028,.004,.002,.33,0,-a);
  }
  for(let j=0;j<6;j++)ring(g,steel,0,.02,-.057,.016+j*.006,.0009,0);
  const drawer=joint(g,'Extraction shelf');
  for(const x of [-.102,.102]){
    box(g,steel,x,-.027,.003,.009,.014,.17,.002);
    disc(drawer,steel,x*.91,-.033,0,.005,.162,front);
    box(drawer,brass,x*.79,-.015,0,.009,.013,.107,.002);
  }
  box(drawer,dark,0,-.026,0,.189,.009,.145,.002);
  for(let i=0;i<11;i++)box(drawer,steel,-.075+.015*i,-.02,0,.008,.006,.117);
  const slot=api.slot(drawer,'img-14-12','Chamber drawer',0,-.017,0);
  const door=joint(g,'Insulated glass hatch',0,.012,.14);
  box(door,glass,0,0,0,.211,.141,.006);
  for(let i of [-1,1]){
    box(door,steel,i*.11,0,0,.013,.154,.012,.003);
    box(door,dark,0,i*.073,0,.228,.01,.012,.003);
    disc(door,brass,i*.109,-.05,.007,.005,.005,front);
  }
  text(door,'THERMAL CYCLING',0,.072,.008,.167,.015);
  const thermal=paint('Radiant coil',0x963925,.16,.34,{emissive:0xff2006,emissiveIntensity:0});
  for(const x of [-.084,.084])for(const j of [-1,0,1]){
    disc(g,thermal,x+j*.01,.011,-.064,.002,.095);
  }
  const module=joint(p,'Temperature module',.128,.234,.032);
  box(module,dark,0,-.005,0,.234,.119,.199,.009);
  box(module,band,0,0,.1,.222,.107,.009,.004);
  const temperature=dial(h,module,-.054,.002,.106,'SWING');
  text(module,'CYCLE',.055,.025,.106,.082,.021);
  const bulbs=[];
  for(let i=0;i<4;i++){
    const x=.02+.021*i;
    disc(module,black,x,-.009,.108,.008,.005,front);
    const m=joint(module,'Cycle quarter',x,-.009,.111);
    disc(m,h.lamp,0,0,0,.006,.003,front);bulbs.push(m);
  }
  return (q,t,job)=>{
    drawer.position.z=.089-.069*Math.min(1,q*2);
    door.position.y=.186-.174*Math.max(0,2*q-1);
    const wave=job?stroke('14-12',job.progress,job.count):0;
    impeller.rotation.z=(job?.progress??0)*tau*11;
    thermal.emissiveIntensity=job?wave*2:0;
    temperature(job?wave*job.level/80:0);
    bulbs.forEach((m,i)=>{m.visible=!!job&&i<=job.progress*4;});
    return slot;
  };
}
export function build(api){
  const setups=[bend,bath,chamber];
  const coating=paint('Enamel and machined steel',0xffffff,.29,.36,{vertexColors:true});
  const updates=ids.map((id,i)=>{
    const h=palette(0xe3e6df,[0x0d6d70,0x2b6187,0x985032][i]);
    const p=api.stations[id];
    const paint=chassis(api,h,p,id),controls=deck(api,h,p,id),drive=setups[i](api,h,p);
    h.flush();combine(p,h,coating);
    // Initialize mobile trays before the first ray cast.
    drive(0,{},null);
    return (s,held,dt)=>{
      if(!p.visible)return;
      const d=s.lab.durability,t=d.stations[id],job=d.running[id];
      const {locked,busy}=controls(t,job,dt);
      const wear=device(s,loaded(s,id,held))?.durability;
      drive(locked,t,job,wear).userData.busy=!job&&busy;
      paint(s,held);
    };
  });
  const update=(s,held=[],dt=.016)=>{for(const draw of updates)draw(s,held,dt);};
  update.ready=items=>{
    support(items.get('board'),'board');
    support(items.get('rec-probe'),'rec-probe');
  };
  return update;
}
