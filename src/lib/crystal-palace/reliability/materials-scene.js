// Mechanical travel is magnified on the tabletop. Numerical displacements
// live in model space. Each coupon, target and clamp has one physical home.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {ids,tools,items,homes,loaded,deformation,progress} from './materials.js';
import {monitor} from './materials-display.js';

const front=Math.PI/2,tau=Math.PI*2,sides=[-1,1];
const X=-.153,Y=.243,Z=.073;
const nudge=(x,y,step)=>Math.abs(y-x)<step?y:x+Math.sign(y-x)*step;
const smooth=t=>t*t*(3-2*t);
const key=(id,op)=>'materials:'+id+':'+op;
const style=[0x207975,0x225977,0x267f88,0x74517f,0x94612a,0x207975,0x925031,0x925031,0x334d67];

// Batch painted finishes by rigid member. Preserve moving targets, emissive
// indicators, glass and the separate label atlas on their own materials.
export function combine(root,h,coating){
  const paints=new Set(Object.values(h));
  root.traverse(node=>{
    if(!node.isGroup)return;
    const list=node.children.filter(o=>o.isMesh&&paints.has(o.material)&&!o.material.transparent&&
      o.material.emissive?.getHex()===0&&!o.material.map);
    if(list.length<2)return;
    const geoms=list.map(o=>{
      const g=o.geometry,a=new Uint8Array(g.attributes.position.count*3);
      const rgb=o.material.color.toArray().map(c=>Math.round(c*255));
      for(let i=0;i<a.length;i+=3)a.set(rgb,i);
      g.setAttribute('color',new T.BufferAttribute(a,3,true));
      o.removeFromParent();return g;
    });
    const solid=new T.Mesh(mergeGeometries(geoms),coating);
    solid.name='Enamel and steel';solid.receiveShadow=true;node.add(solid);
    for(const g of geoms)g.dispose();
  });
}

// A sectioned beam is needed to bend about the two roller contact points.
// The unloaded shape and painted gauge marks are carried with the artifact.
function strip(group,h){
  const {box,dark,steel}=h;
  const surface=paint('Coupon A · gauge',0xe9bf74,.32,.45);
  const film=paint('Deposited witness',0xf5af48,.79,.26);
  const skins=[];
  function layer(material,width,depth,thickness,y,z=0){
    const geometry=new T.BoxGeometry(width,thickness,depth,48,1,1);
    geometry.translate(0,y,z);
    const mesh=new T.Mesh(geometry,material);mesh.receiveShadow=true;mesh.frustumCulled=false;
    group.add(mesh);
    const pos=geometry.attributes.position;pos.setUsage(T.DynamicDrawUsage);
    skins.push([geometry,pos,pos.array.slice()]);
    return mesh;
  }
  layer(surface,.158,.042,.006,.003);
  const coat=layer(film,.156,.022,.00065,.00625);
  layer(h.band,.157,.003,.001,.00635,.017);
  const grips=sides.map(side=>{
    const tab=joint(group,'End tab');
    for(const d of sides)box(tab,steel,0,.00655,d*.016,.018,.001,.007);
    for(let i=0;i<5;i++)box(tab,dark,-.008+i*.004,.0074,0,.001,.0008,.035);
    return [tab,side];
  });
  let stamp;
  return (s,held)=>{
    const lab=s.lab.materials,id=held?'':s.locations['mat-strip'].slice(4);
    const task=lab.running[id],motion=task?trajectory(id,lab.stations[id],task,lab.film):null;
    const deflect=motion?.sag??0,half=motion?.half??.052,pull=motion?.pull??0;
    coat.visible=!!lab.film;
    const k=[deflect,half,pull].join('/');
    if(k===stamp)return;stamp=k;
    function bend(x){
      const t=Math.abs(x)/half;
      return deflect*(t<=1?(1-1.5*t*t+.5*t*t*t):1.5*(1-t));
    }
    for(const [g,pos,base] of skins){
      for(let i=0;i<pos.count;i++){
        const x=base[i*3];
        pos.setX(i,x+pull*Math.max(-1,Math.min(x/.059,1)));
        pos.setY(i,base[i*3+1]-bend(x));
      }
      pos.needsUpdate=true;
      g.computeVertexNormals();
    }
    for(const [tab,side] of grips){
      tab.position.set(side*(.068+pull),-bend(.068),0);
      tab.rotation.z=side*Math.atan(1.5*deflect/half);
    }
  };
}

export function item(id){
  const group=joint(null,items[id][0]);
  const h=palette(0xf3edda,0x1c7476),{disc,box,ring,steel,black,brass,band,dark,skin}=h;
  let update=()=>{};
  if(id==='mat-strip')update=strip(group,h);
  if(id==='mat-disc'){
    disc(group,dark,0,.004,0,.052,.008);
    disc(group,band,0,.009,0,.049,.004);
    ring(group,steel,0,.011,0,.044,.002);
    for(let i=0;i<24;i++){
      const a=tau*i/24;
      box(group,brass,.048*Math.sin(a),.011,.048*Math.cos(a),.002,.002,.005,0,a);
    }
    for(const d of sides){
      disc(group,d<0?skin:brass,d*.022,.011,0,.011,.003);
      ring(group,black,d*.022,.012,0,.011,.0008);
    }
    for(const r of [.029,.039])ring(group,steel,0,.011,0,r,.0008);
    box(group,skin,0,.0115,.026,.004,.001,.024);
  }
  if(id==='mat-pan'){
    disc(group,steel,0,.005,0,.043,.01);
    disc(group,black,0,.010,0,.039,.003);
    ring(group,brass,0,.012,0,.041,.002);
    ring(group,steel,0,.012,0,.032,.001);
    for(const d of sides)box(group,steel,.045*d,.01,0,.015,.004,.022,.001);
    box(group,h.amber,0,.012,.036,.005,.001,.007);
  }
  h.flush();return {group,update};
}
function chassis(api,h,p,id){
  const {box,disc,text,dark,steel,skin,band,black}=h;
  box(p,black,0,.02,0,.55,.017,.341,.006);
  box(p,skin,0,.082,-.017,.579,.129,.352,.018);
  box(p,band,0,.138,-.017,.578,.018,.355,.007);
  box(p,steel,0,.149,-.017,.572,.007,.35,.003);
  for(const d of sides){
    for(const z of [-.128,.115])disc(p,black,d*.232,.007,z,.022,.014);
    for(let i=0;i<14;i++)box(p,dark,d*.289,.084,-.156+i*.012,.002,.051,.005);
  }
  box(p,dark,.114,.326,-.109,.068,.351,.068,.008);
  box(p,steel,.114,.45,-.046,.194,.056,.119,.008);
  const screen=joint(p,'Material analyzer',.126,.441,.034);
  box(screen,band,0,0,-.032,.343,.229,.06,.014);
  box(screen,dark,0,0,-.009,.34,.222,.02,.009);
  box(screen,black,0,0,.0003,.318,.182,.002);
  text(screen,tools[id].name.toUpperCase(),0,.10,.0015,.239,.019);
  text(screen,'14   /   MODEL     •     TRAVEL MAGNIFIED',0,-.10,.0015,.283,.018);
  if(homes[id]){
    const part=homes[id],slot=items[part][1];
    box(p,dark,.133,.165,Z,.211,.025,.139,.006);
    box(p,band,.133,.175,Z,.196,.012,.123,.003);
    for(const d of sides)box(p,steel,.133+.092*d,.186,Z,.009,.014,.117);
    text(p,items[part][0].toUpperCase(),.133,.167,Z+.07,.117,.023);
    api.slot(p,slot,items[part][0]+' rack',.133,.181,Z);
  }else{
    box(p,band,.132,.213,-.049,.186,.121,.061,.007);
    text(p,'14   /   '+id.slice(-2),.132,.237,-.017,.11,.031);
    for(let i=0;i<8;i++)box(p,black,.067+i*.018,.19,-.018,.005,.027,.003);
  }
  return monitor(api,screen,id);
}

function deck(api,h,p,id){
  const {box,disc,ring,text,dark,black,steel,band,skin,brass,red,green}=h;
  const strip=joint(p,'Control deck',0,.085,.161);strip.rotation.x=-.19;
  box(strip,dark,0,0,0,.575,.137,.022,.007);
  const controls=[];
  const tool=tools[id];
  // A captive lever, including proportional travel while pulling. A released
  // partial stroke returns the jaws and head to the previous stable detent.
  const cam=joint(strip,'Cam latch',-.232,0,.015);
  box(strip,black,-.232,0,.011,.042,.118,.008,.004);
  disc(cam,steel,0,0,.023,.006,.045,front);
  box(cam,band,0,0,.045,.082,.038,.026,.009);
  text(cam,'LOCK',0,0,.0585,.076,.025);
  const grip=key(id,'lock');
  api.control(strip,grip,'Pull LOCK',-.232,0,.042,.091,.099,.066,'lever');
  for(const [op,label,x] of [['drive',tool.drive,-.127],['mode',tool.dial,-.018]]){
    const dial=joint(strip,label+' knob',x,.011,.015);
    disc(strip,black,x,.011,.012,.044,.004,front);
    for(let i=0;i<20;i++){
      const a=i*tau/20;
      box(strip,i%5===0?brass:skin,x+.04*Math.sin(a),.011+.04*Math.cos(a),.002,i%5?.004:.009,.002,0,0,0,-a);
      box(dial,dark,.031*Math.sin(a),.031*Math.cos(a),.015,.003,.003,.024,0,0,0,-a);
    }
    disc(dial,steel,0,0,.016,.031,.032,front);
    disc(dial,black,0,0,.032,.028,.004,front);
    ring(dial,band,0,0,.033,.025,.0015,0);
    box(dial,brass,0,.017,.035,.004,.015,.003);
    text(strip,label,x,-.047,.012,.093,.024);
    api.control(strip,key(id,op),label+' · twist to change',x,.011,.031,.088,.083,.048,'dial');
    const count=op==='drive'?tool.levels.length:tool.modes.length;
    controls.push((m,dt)=>{
      const a=dial.rotation.z,delta=-(m[op]*tau/count)-a;
      dial.rotation.z=nudge(a,a+Math.atan2(Math.sin(delta),Math.cos(delta)),dt*14);
    });
  }
  for(const [op,x,m] of [['view',.078,band],['run',.159,green],['stop',.241,red]]){
    const plunger=joint(strip,op+' key',x,0,.012);
    box(strip,black,x,0,.015,.078,.069,.012,.005);
    box(plunger,m,0,0,.014,.068,.059,.025,.005);
    text(plunger,op.toUpperCase(),0,0,.027,.064,.026,0,op==='stop'?'#943923':'#135054');
    const lamp=joint(strip,op+' lamp',x,.043,.014);
    box(lamp,h.lamp,0,0,0,.043,.006,.003);
    const cmd=key(id,op);
    api.control(strip,cmd,op==='view'?'Compare views':op.toUpperCase(),x,0,.029,.074,.071,.038);
    let last,pulse=0;
    controls.push((m,dt,task,e)=>{
      pulse=e!==last&&e?.control===cmd?1:Math.max(0,pulse-dt*7);
      last=e;
      plunger.position.z=.012-pulse*.009;
      lamp.visible=op==='run'?!!task:op==='view'?m.raw:!!m.last?.issue;
    });
  }
  let q=0;
  return (s,m,dt,task,held)=>{
    const travel=task||held?0:Math.min(1,Math.abs(api.travel(grip)??api.travel(key(id,'arm'))??0));
    q=nudge(q,m.locked?1-travel:travel,dt*3.7);
    cam.rotation.x=.72-1.44*smooth(q);
    for(const update of controls)update(m,dt,task,s.history?.at(-1));
    return smooth(q);
  };
}
// A textured grip on the actual moving head actuates the same cam as
// LOCK. The hit volume follows its parent through the full range of travel.
function handle(api,h,id){
  return (p,name,x,y,z,w=.052)=>{
    h.box(p,h.steel,x,y,z-.008,w-.01,.014,.023,.002);
    h.box(p,h.band,x,y,z+.006,w,.025,.019,.005);
    for(let i=-2;i<=2;i++)h.box(p,h.brass,x+i*.006,y,z+.016,.002,.014,.001);
    api.control(p,key(id,'arm'),'Pull '+name,x,y,z,w+.008,.045,.044,'lever');
  };
}
function trajectory(id,m,task,film){
  const mode=m.mode,drive=tools[id].levels[m.drive];
  const t=task?.progress??0;
  // A final 15% of a displacement cycle is reserved for the unloaded return.
  const envelope=t>.85?smooth((1-t)/.15):progress(id,t);
  const oscillation=Math.sin(tau*2*t);
  const half=[.051,.061,.041,.012][mode]??.051;
  const result={pull:0,sag:0,half,t,oscillation,envelope,frame:0};
  if(!task)return result;
  if(id==='14-01'){
    const gauge=deformation(id,drive,mode,film).travel/drive;
    result.pull=envelope*gauge*drive*.04;
    result.frame=envelope*drive*.04-result.pull;
  }else if(id==='14-02'&&mode!==3){
    result.sag=envelope*deformation(id,drive,mode,film).travel*.017;
  }else if(id==='14-06'){
    result.pull=oscillation*.006;
  }
  return result;
}

// Two sliding grips and a second displacement pointer expose frame take-up
// independently from the optical gauge marks on the moving strip.
function tension(h,p,dma,grasp){
  const {box,disc,ring,steel,skin,dark,band,brass,black,glass}=h;
  const ends=sides.map(d=>{
    box(p,skin,X+d*.128,.263,-.105,.031,.218,.09,.007);
    disc(p,steel,X+d*.112,.281,-.058,.008,.232);
    const shoe=joint(p,'Jaw carriage '+d,X+d*.068,Y,Z);
    box(shoe,steel,0,-.022,0,.031,.043,.068,.003);
    box(shoe,black,0,-.003,0,.029,.006,.052);
    box(shoe,dark,0,.012,-.039,.03,.076,.012);
    const jaw=joint(shoe,'Grip shoe '+d,0,.052,0);
    box(jaw,band,0,.01,0,.035,.021,.069,.003);
    for(let i=-2;i<=2;i++)box(jaw,brass,i*.006,.001,0,.002,.002,.046);
    disc(jaw,steel,0,.029,0,.007,.02);
    ring(jaw,black,0,.039,0,.008,.0016);
    if(d===-1&&!dma)grasp(jaw,'jaw',0,.013,.042,.041);
    const head=joint(p,'Frame gauge '+d,X+d*.092,.19,Z);
    box(head,steel,0,0,0,.032,.05,.069,.005);
    box(head,band,0,0,.035,.026,.036,.004);
    box(head,brass,0,.017,.039,.003,.036,.002);
    return {shoe,jaw,head,d};
  });
  for(const z of [.051,.099]){
    disc(p,steel,X,.185,z,.007,.276,0,0,front);
    for(const d of sides)box(p,dark,X+d*.131,.171,z,.016,.043,.025,.003);
  }
  box(p,dark,X,.171,.119,.269,.035,.009);
  for(let i=-20;i<=20;i++)box(p,steel,X+i*.006,.171,.125,.001,i%5?.009:.019,.001);
  box(p,skin,X,.383,-.124,.281,.082,.079,.008);
  box(p,band,X,.382,-.083,.269,.043,.005);
  h.text(p,dma?'DYNAMIC   /   FILM':'EXTENSOMETER',X,.383,-.080,.238,.031);
  const cover=joint(p,'Damping chamber');
  if(dma){
    for(const d of sides){
      box(p,steel,X+d*.088,.329,.004,.008,.35,.012);
      box(cover,steel,X+d*.088,-.006,.04,.013,.019,.093);
    }
    grasp(cover,'chamber',X,0,.143,.085);
    for(let i=-3;i<=3;i++)box(p,brass,X+i*.027,.271,-.006,.006,.113,.006);
    box(cover,glass,X,0,.071,.208,.008,.13);
    for(const d of sides)box(cover,glass,X+d*.1,-.057,.071,.008,.119,.127);
    box(cover,steel,X,0,.135,.208,.012,.008);
    box(cover,band,X,.01,.071,.059,.012,.123);
  }else{
    box(p,dark,X,.305,-.046,.112,.075,.049,.005);
    box(p,steel,X,.339,-.088,.053,.067,.089,.004);
    for(const d of sides){
      box(p,steel,X+d*.03,.288,.007,.006,.064,.076);
      disc(p,brass,X+d*.03,.264,.025,.008,.02);
    }
  }
  return (q,v)=>{
    cover.position.y=.484-.133*q;
    for(const {jaw,shoe,head,d} of ends){
      shoe.position.x=X+d*(.068+v.pull);
      jaw.position.y=.053-.045*q;
      head.position.x=X+d*(.092+v.pull+v.frame);
    }
  };
}

function flexure(h,p,grasp){
  const {disc,box,band,black,dark,steel,skin,brass}=h;
  box(p,skin,X,.485,-.012,.21,.075,.143,.009);
  box(p,band,X,.485,.06,.207,.039,.006);
  h.text(p,'FLEXURE   /   3 PT',X,.485,.064,.184,.026);
  for(const d of sides){
    disc(p,steel,X+d*.085,.319,-.003,.015,.332);
    disc(p,dark,X+d*.085,.319,-.003,.008,.335);
    disc(p,steel,X+d*.113,.187,.061,.008,.139,front);
    box(p,dark,X+d*.113,.171,Z,.025,.044,.065,.003);
  }
  disc(p,dark,X,.42,Z,.02,.078);
  const spindle=joint(p,'Loading nose',X,.285,Z);
  disc(spindle,steel,0,.094,0,.008,.156);
  box(spindle,band,0,.085,0,.044,.032,.041,.003);
  grasp(spindle,'crosshead',0,.085,.029);
  box(spindle,band,0,.027,0,.032,.038,.06,.003);
  disc(spindle,black,0,.009,0,.009,.062,front);
  disc(spindle,brass,0,.009,.032,.004,.002,front);
  disc(p,steel,X,.187,Z,.009,.244,0,0,front);
  const feet=sides.map(d=>{
    const bearing=joint(p,'Support '+d,X,Y,Z);
    box(bearing,band,0,-.036,0,.023,.049,.055,.004);
    disc(bearing,steel,0,-.012,0,.012,.067,front);
    disc(bearing,brass,0,-.012,.034,.006,.002,front);
    return bearing;
  });
  return (q,v,dt)=>{
    spindle.position.y=Y+.007+.073*(1-q)-v.sag;
    feet.forEach((o,i)=>o.position.x=nudge(o.position.x,X+sides[i]*v.half,dt*.17));
    return feet.some((o,i)=>o.position.x!==X+sides[i]*v.half);
  };
}

function rotary(h,p,id,grasp){
  const {box,disc,ring,steel,black,dark,skin,band,brass}=h;
  const shear=id==='14-03',probe=id==='14-05';
  box(p,skin,X,.323,-.067,.164,.346,.103,.012);
  box(p,dark,X,.331,-.013,.072,.269,.009);
  for(const d of sides)disc(p,steel,X+d*.051,.324,-.012,.006,.312);
  box(p,skin,X,.481,.013,.195,.083,.206,.012);
  box(p,band,X,.477,.115,.186,.039,.004);
  h.text(p,shear?'PLATE   /   40':probe?'DEPTH   /   µm':'SLIDE   /   µ',X,.477,.118,.168,.028);
  disc(p,dark,X,.19,Z,.079,.076);
  disc(p,steel,X,.231,Z,.073,.017);
  ring(p,band,X,.232,Z,.074,.003);
  for(let i=0;i<32;i++){
    const a=tau*i/32;
    box(p,brass,X+.065*Math.sin(a),.24,Z+.065*Math.cos(a),.001,.001,i%4?.005:.011,0,a);
  }
  const stage=joint(p,'Rotor',X,Y,Z);
  disc(stage,black,0,-.003,0,.058,.006);
  box(stage,brass,0,.002,.055,.004,.004,.012);
  const drive=joint(p,'Loading head',X,.365,Z);
  disc(drive,steel,0,.111,0,.009,.151);
  disc(drive,black,0,.076,0,.02,.057);
  grasp(drive,shear?'rotor':probe?'probe':'shoe',0,.082,.031);
  for(let i=0;i<5;i++)ring(drive,steel,0,.056+i*.008,0,.021,.0012);
  if(shear){
    disc(drive,steel,0,.027,0,.014,.049);
    disc(drive,steel,0,.004,0,.045,.008);
    ring(drive,black,0,.008,0,.039,.0016);
    box(drive,brass,0,.009,.03,.003,.002,.028);
  }else if(probe){
    box(drive,band,0,.037,-.012,.045,.041,.068,.004);
    box(drive,brass,0,.011,-.011,.012,.002,.039);
    disc(drive,steel,0,.006,0,.002,.012);
    disc(drive,black,0,.002,0,.003,.004);
    disc(drive,black,0,.032,.023,.013,.006,front);
    ring(drive,steel,0,.032,.026,.011,.002,0);
    for(const d of sides)disc(p,brass,X+d*.022,.221,.15,.003,.005,front);
  }else{
    disc(drive,brass,0,.031,0,.027,.029);
    disc(drive,steel,0,.016,0,.008,.027);
    disc(drive,black,0,.003,0,.005,.006);
  }
  return (q,v,dt,m)=>{
    const target=X+(shear?0:probe?(m.mode ? .022 : -.022):m.mode ? .039 : .029);
    drive.position.x=nudge(drive.position.x,target,dt*.16);
    drive.position.y=Y+.012+.081*(1-q)-(probe ? .002*tools[id].levels[m.drive]*v.envelope:0);
    drive.rotation.y=shear ? .39*v.oscillation:0;
    stage.rotation.y=shear||probe?0:.5*v.oscillation;
    return drive.position.x!==target;
  };
}

function calorimeter(h,p,id,grasp){
  const {box,disc,ring,band,skin,black,brass,dark,steel,glass}=h;
  if(id==='14-07'){
    box(p,skin,X,.321,-.066,.135,.339,.094,.009);
    box(p,band,X,.533,.012,.208,.088,.224,.012);
    h.text(p,'MASS   /   TARE',X,.533,.125,.171,.025);
    const furnace=joint(p,'Lift furnace',X,.338,Z);
    disc(furnace,glass,0,0,0,.074,.120);
    for(const d of sides){
      ring(furnace,steel,0,.06*d,0,.074,.006);
      ring(furnace,band,0,.051*d,0,.074,.004);
      box(p,dark,X+d*.092,.31,-.007,.024,.307,.021);
    }
    const winding=paint('Thermal replay',0xc89b50,.56,.33,{emissive:0xf86129,emissiveIntensity:0});
    for(let i=0;i<6;i++)ring(furnace,winding,0,-.033+.0132*i,0,.075,.0012);
    for(const d of sides){
      box(furnace,steel,d*.087,0,-.059,.018,.028,.051,.003);
      box(furnace,band,d*.073,0,-.031,.036,.021,.012);
    }
    grasp(furnace,'furnace',-.061,.037,.059);
    const pan=joint(p,'Suspended balance',X,Y,Z);
    disc(pan,steel,0,-.005,0,.061,.01);
    for(const d of sides)disc(pan,dark,d*.059,.132,0,.002,.276);
    const needle=joint(p,'Balance indicator',X,.181,.13);
    box(p,dark,X,.186,.121,.134,.062,.013);
    for(let i=-5;i<=5;i++)box(p,steel,X+i*.011,.205,.129,.001,.012,.001);
    box(needle,brass,0,.013,0,.003,.049,.002);
    return (q,v,dt,m)=>{
      furnace.position.y=.417-.147*q;
      winding.emissiveIntensity=.70*v.t;
      needle.rotation.z=.85*smooth(Math.min(1,Math.max(0,(v.t-.3)*2)))*tools[id].levels[m.drive]/30;
      pan.position.y=Y-needle.rotation.z*.003;
    };
  }
  const center=X+.06;
  box(p,skin,center,.192,Z,.256,.079,.173,.011);
  for(const axis of [X,X+.12]){
    disc(p,dark,axis,Y-.011,Z,.058,.016);
    disc(p,steel,axis,Y-.003,Z,.054,.006);
    ring(p,brass,axis,Y,Z,.049,.002);
  }
  disc(p,steel,X+.12,Y+.006,Z,.041,.012);
  disc(p,black,X+.12,Y+.011,Z,.036,.004);
  box(p,brass,X+.12,Y+.013,Z,.008,.001,.037);
  h.text(p,'SAMPLE',X,.195,.16,.1,.025);
  h.text(p,'REF',X+.12,.195,.16,.088,.025);
  for(const d of sides){
    box(p,dark,center+d*.111,.211,-.027,.019,.098,.052,.006);
    disc(p,steel,center+d*.119,.259,-.043,.006,.023,0,0,front);
  }
  const lid=joint(p,'Calorimeter cover',center,.259,-.043);
  disc(p,dark,center,.259,-.043,.012,.256,0,0,front);
  box(lid,skin,0,.018,.10,.257,.038,.207,.01);
  box(lid,band,0,.04,.104,.243,.006,.192,.003);
  for(const d of sides){
    disc(lid,black,d*.06,.044,.116,.041,.007);
    ring(lid,steel,d*.06,.047,.116,.038,.003);
    disc(lid,steel,d*.06,-.001,.116,.046,.003);
    ring(lid,black,d*.06,-.002,.116,.045,.0013);
    ring(lid,brass,d*.06,-.002,.116,.031,.001);
    for(let i=-2;i<=2;i++)box(lid,dark,d*.06,-.0026,.116+i*.007,.037,.0006,.002);
  }
  box(lid,steel,0,.015,.204,.112,.017,.014,.006);
  grasp(lid,'cover',-.113,.025,.21,.052);
  const indicator=joint(p,'Differential heat flow',center,.166,.16);
  box(indicator,h.lamp,0,0,0,.108,.006,.003);
  return (q,v,dt,m)=>{
    lid.rotation.x=-(1-q)*1.56;
    const peak=[.4,.2,.6][m.mode];
    indicator.scale.x=.02+.98*Math.max(0,1-Math.abs(v.t-peak)/.10)*tools[id].levels[m.drive]/60;
  };
}

function camera(h,p,grasp){
  const {box,disc,ring,dark,steel,black,brass,amber,lamp}=h;
  box(p,black,X,.188,Z,.202,.068,.147,.006);
  box(p,dark,X,.232,Z,.19,.021,.139,.003);
  for(const d of sides){
    disc(p,steel,X+d*.097,.334,-.015,.01,.345);
    box(p,brass,X+d*.08,Y,Z,.003,.001,.128);
  }
  box(p,dark,X,.507,.003,.20,.041,.059,.006);
  const lens=joint(p,'Radiometer',X,.444,Z);
  box(lens,black,0,.02,-.035,.149,.107,.161,.015);
  box(lens,amber,0,.025,-.015,.156,.068,.154,.011);
  disc(lens,black,0,-.048,0,.052,.069);
  for(let i=0;i<4;i++)ring(lens,steel,0,-.047-i*.008,0,.052,.0014);
  disc(lens,h.band,0,-.083,0,.045,.003);
  ring(lens,brass,0,-.082,0,.043,.002);
  h.text(lens,'IR   /   8–14',0,.027,.063,.13,.026);
  const shutter=joint(p,'Camera shutter',X,.345,Z);
  box(shutter,steel,0,0,0,.117,.005,.106,.002);
  box(shutter,dark,0,-.001,0,.102,.006,.091);
  grasp(shutter,'shutter',-.052,0,.06,.052);
  for(const d of sides)box(p,steel,X+.055*d,.343,.009,.008,.015,.247);
  for(const d of sides)box(p,steel,X+d*.073,.343,-.015,.051,.016,.017,.004);
  const line=joint(p,'Detector readout',X,Y+.019,Z);
  box(line,lamp,0,0,0,.166,.001,.002);
  return (q,v,dt,m,task)=>{
    shutter.position.z=Z-.123*q;
    line.visible=!!task;line.position.z=Z+.109*(v.t-.5);
  };
}

export function build(api){
  const coating=paint('Brushed chassis',0xffffff,.29,.36,{vertexColors:true});
  let h;
  const updates=ids.map((id,i)=>{
    if(i%2===0)h=palette(0xe7e9dc,style[i]);
    else h.band=paint('Enamel trim',style[i],.21,.34);
    const p=api.stations[id];
    const screen=chassis(api,h,p,id),controls=deck(api,h,p,id);
    const grasp=handle(api,h,id);
    const motion=i===0||i===5?tension(h,p,i===5,grasp):i===1?flexure(h,p,grasp):
      i<=4?rotary(h,p,id,grasp):i===8?camera(h,p,grasp):calorimeter(h,p,id,grasp);
    const slot=api.slot(p,'img-'+id,tools[id].name+' fixture',X,Y,Z);
    h.flush();combine(p,h,coating);
    return (s,held,dt)=>{
      if(!p.visible)return;
      const lab=s.lab.materials,m=lab.stations[id],task=lab.running[id];
      const seated=loaded(s,id,held);
      const angle=controls(s,m,dt,task,!seated);
      const v=trajectory(id,m,task,lab.film);
      const travel=motion(angle,v,dt,m,task);
      slot.userData.busy=!!travel||angle!==Number(m.locked);
      if(id==='14-04')slot.rotation.y=v.oscillation*.5;
      if(id==='14-07')slot.position.y=Y-.003*.85*smooth(Math.min(1,Math.max(0,(v.t-.3)*2)))*tools[id].levels[m.drive]/30;
      screen(s,held);
    };
  });
  return (s,held=[],dt=.016)=>{for(const update of updates)update(s,held,dt);};
}
