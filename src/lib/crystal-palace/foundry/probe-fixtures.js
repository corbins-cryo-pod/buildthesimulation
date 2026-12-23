// Share the authored station builders with the original six routes. Their
// mutable actuators are a view of the current work order. No second saved
// exercise, demonstration coupon or sample network participates in the run.
import {Group,BoxGeometry,Mesh,MeshStandardMaterial} from 'three';
import {createFilm} from '../pilot/film.js';
import {profilometer} from '../pilot/metrology.js';
import {design} from './design.js';
import {alignment} from './alignment.js';
import {machines} from './machines.js';
import {inspect} from './inspect.js';
import {createBench} from './model.js';
import {initAssembly} from '../assembly/state.js';
import {die} from '../assembly/die.js';
import {bonders} from '../assembly/bonders.js';
import {enclosure} from '../assembly/enclosure.js';
import {instruments,probe,palette} from '../assembly/instruments.js';
import {createMeters,getChannel,dryPath,sourcePoint} from '../assembly/network.js';
import {carrierBoard} from './carrier.js';
import {cell} from '../assembly/cell.js';
import {initial} from '../imaging/micro.js';
import {build as microscope} from '../imaging/micro-scene.js';

// Local operator edge from the phase layouts, in metres. Only one builder
// ever owns a station at a time. The common carrier follows its live socket.
const table={
  '01-01':[design,'II',.37,'nestA',0],
  '02-03':[alignment,'II',.6805,'02-03',0],
  '03-01':[machines,'II',.38175,'03-01',0],
  '04-01':[machines,'II',.48639,'04-01',0],
  '04-06':[machines,'II',.440,'04-06',0],
  '05-01':[profilometer,'I',.25,'stylus'],
  '05-02':[inspect,'II',.26,'05-02'],
  '05-07':[inspect,'II',.26,'05-07'],
  '04-07':[die,'III',.43,'04-07',0],
  '08-02':[bonders,'III',.25,'08-02'],
  '08-04':[die,'III',.27,'08-04'],
  '08-10':[enclosure,'III',.23,'08-10'],
  '09-01':[cell,'III',.22,'09-12'],
  '09-03':[instruments,'III',.27,'09-03'],
  '09-12':[cell,'III',.22,'09-12'],
  '12-01':[microscope,'V',.21,'img-12-01']
};
function control(key){
  const [op,id,last]=key.split(':');
  if(op==='bench'&&id==='09-03')return last==='key'?'sweep':'source'+last;
  if(['channel','stride','param','trim','lock','frequency','inputLoad','select','scope','fault','reverse','position'].includes(key))return key;
  if(key==='align')return 'align';
  if(['leftTip','rightTip','bias','sweep'].includes(key))return key;
  if(op==='micro')return ({lock:'lock',home:'zero',scan:'start',x:'align',y:'channel',z:'trim',revolve:'stride'})[last];
  if(op==='bench')return last==='key'?'start':last==='frequency'?'frequency':'channel';
  if(op==='cell')return last==='down'||key==='cell:down'?'lock':'scope';
  if(['align','zero','review'].includes(op))return 'zero';
  if(['door','hood'].includes(op))return 'lock';
  if(['run','issue','measure','scan'].includes(op))return 'start';
  if(['stop','abort'].includes(op))return 'abort';
  if(['nm','width','focus','height'].includes(op))return 'trim';
  if(['stage','rightPad','leftPad','net','pad'].includes(op))return 'channel';
  if(['x','y','dx','dy','turn'].includes(op))return 'align';
  return null;
}
function fixture(api,parent,id,paint){
  const [builder,,depth,slot,y=.90]=table[id];
  const group=new Group();group.name='Shared fixture · '+id;parent.add(group);
  group.position.set(0,y,-.84-depth);
  const stations={[id]:group};
  if(builder===cell){
    // The readout and bath are one coupled station, as in Phase III.
    for(const part of ['09-01','09-12']){
      const device=new Group();group.add(device);stations[part]=device;
      device.position.x=part==='09-12'?-.235:.255;
    }
  }
  const displays=[];
  const sockets=new Map();
  let seat,disposed=false,dirty=false,live;
  const linked={...api,stations,
    cancelled:()=>disposed||api.cancelled(),
    slot(holder,key,name,x,y,z){
      const g=new Group();g.name='Fixture · '+name;g.position.set(x,y,z);holder.add(g);
      sockets.set(key,g);
      if(key===slot)seat=g;
      return g;
    },
    control(holder,key,label,...args){
      const op=control(key);
      if(op)return api.control(holder,'tool/'+op,label,...args);
    },
    travel:key=>api.travel('tool/'+control(key)),
    screen(...args){
      const canvas=api.screen(...args);
      if(builder!==instruments){
        const refresh=canvas.refresh;
        canvas.refresh=()=>{dirty=true;refresh.call(canvas);};
        displays.push(canvas);
      }
      return canvas;
    },
    readPath:()=>live,probe:true
  };
  const update=builder(linked);
  if(!seat)throw Error('No workpiece socket on '+id);
  const rig=createBench();
  if(builder===instruments||builder===cell||builder===enclosure||builder===bonders||builder===die)initAssembly(rig);
  if(builder===microscope)rig.lab={micro:initial()};
  const film=builder===profilometer&&createFilm();
  const relay=id==='05-07'?makeRelay(seat):null;
  let contact;
  if(builder===instruments){
    const h=palette(0x124945,0xc29a50);
    carrierBoard(h,seat);h.flush();
    const tools=new Map();
    const arms=['hi','lo'].map((name,i)=>{
      const tool=probe(name);
      tools.set(name,tool);
      sockets.get('tp'+(i+1)).add(tool.group);
      tool.group.position.z=.06;
      api.control(tool.group,'tool/'+(i?'rightTip':'leftTip'),name.toUpperCase()+' · spring tip',0,0,.044,.022,.022,.061);
      return tool.group;
    });
    update.ready(tools);
    contact=(tip,dt)=>{
      let moving=false;
      arms.forEach((arm,i)=>{
        const target=tip[i]?0:.06,delta=target-arm.position.z;
        arm.position.z+=Math.sign(delta)*Math.min(Math.abs(delta),dt*.16);
        moving||=Math.abs(target-arm.position.z)>1e-6;
      });
      return moving;
    };
    const nest=new Group();seat.add(nest);nest.position.y=.0055;seat=nest;
  }
  let last='';
  function draw(s,display,dt,article){
    const {insertion,step,tip,bias}=display;
    const loaded=insertion>=1,closed=loaded&&s.locked;
    const active=closed&&s.running;
    const cycle={open:!closed,running:active,progress:closed?s.progress:0,dx:s.offset*2,dy:0,focus:0};
    if(builder===design){
      rig.order={...s.physics,trim:Object.values(s.physics.values).reduce((sum,n)=>sum+n,0),
        offset:s.offset,locked:s.locked,fault:s.fault,running:s.running,
        checked:s.locked&&!s.offset&&(display.info.kind!=='record'||s.ack),filed:s.history.length>s.index};
      rig.revision=step.ordinal;rig.issue=rig.order.filed?step.ordinal:0;
    }
    const w=rig.wafers.a;
    w.serial=s.serial;w.rev=step.ordinal;w.stage=step.title;
    rig.locations.a=loaded?id:null;
    if(rig.tools[id])Object.assign(rig.tools[id],cycle);
    if(rig.assembly){
      const a=rig.assembly;
      a.serial=s.serial;a.rev=step.ordinal;a.attached=builder!==die;
      rig.locations.pkg=loaded?id:null;rig.locations.die=loaded?'chip04':null;
      rig.locations.board=loaded?'09-12':null;
      if(a.tools[id])Object.assign(a.tools[id],cycle,{x:s.offset,pad:0,net:0,auto:builder===bonders});
      if(builder===cell)Object.assign(a.cell,{we:closed,re:closed,ce:closed,down:closed});
    }
    if(film){
      film.locations.blank=loaded?'stylus':null;
      film.coupons.blank.tag=s.serial;
      const scan=display.reverse?1-cycle.progress:cycle.progress;
      film.scan.probeX=(.5-scan)*(article.userData.width||.0042);
      Object.assign(film.scan,cycle,{x:scan,reverse:display.reverse});
    }
    if(builder===microscope){
      const q=rig.lab.micro;
      q.scopes[id].locked=closed;q.scopes[id].x=s.offset*100;
      q.running[id]=active?{progress:s.progress}:null;
    }
    if(contact){
      seat.userData.busy=contact(tip,dt);
      rig.assembly.meters[id]=display.meter;
      const on=closed&&tip.every(Boolean)&&!seat.userData.busy;
      rig.locations.hi=on?'tp1':'restHI';
      rig.locations.lo=on?'tp2':'restLO';
      rig.assembly.rev=step.ordinal+'@'+s.physics.channel+'/'+JSON.stringify(s.physics.values);
      live=on?display.readPath(s):null;
    }
    if(relay){
      relay.visible=loaded;
      Object.assign(rig.meter,{leftTip:closed&&tip[0],rightTip:closed&&tip[1],bias});
    }
    rig.scope.stage=closed?Math.sign(s.offset):0;
    rig.scope.focus=s.offset;
    update(film||rig,[],dt);
    // In this mode the displays belong to the probe solver. Never retain a
    // two-pad coupon readout after changing part, contact or process trim.
    const key=[s.serial,s.index,s.seat,s.locked,s.offset,loaded,s.running,Math.floor(s.progress*100),
      display.reverse,s.physics.channel,s.physics.freq,s.physics.load,s.physics.knob,JSON.stringify(s.physics.values),
      JSON.stringify(s.physics.targets),s.history.length,s.physics.wear?.revision,tip.join(),bias,
      seat.userData.busy].join('/');
    if(dirty||key!==last||active||display.moving){
      last=key;
      displays.forEach((c,i)=>paint(c,i,s,display,loaded));
      dirty=false;
    }
    return !!(seat.userData.busy&&(!active||contact||relay));
  }
  return {seat,draw,dispose(){
    disposed=true;api.unmount(group);group.removeFromParent();
    const owned=new Set();
    group.traverse(o=>{
      if(o.geometry)owned.add(o.geometry);
      if(o.isInstancedMesh)owned.add(o);
      for(const m of [o.material].flat())if(m&&m.visible){owned.add(m);if(m.map)owned.add(m.map);}
    });
    for(const x of owned)x.dispose();
  }};
}
// HI and LO land at the actual Phase II tungsten-tip coordinates on a
// removable, switched breakout. Never claim direct micron-scale probing.
function makeRelay(holder){
  const g=new Group();g.name='Selected path · breakout';holder.add(g);
  const rail=new MeshStandardMaterial({color:0x134438}),gold=new MeshStandardMaterial({color:0xe9be66,metalness:.72});
  for(const side of [-1,1]){
    const support=new Mesh(new BoxGeometry(.012,.004,.013),rail);
    support.position.set(.020*side,.004,-.006);g.add(support);
    const contact=new Mesh(new BoxGeometry(.007,.001,.006),gold);
    contact.position.set(.020*side,.0065,-.006);g.add(contact);
  }
  return g;
}
export const phaseFixtures={
  sourcePoint,
  makeMeter:()=>createMeters()['09-03'],
  turn(meter,key,dir){
    const i=Number(key.at(-1));
    const current=()=>getChannel({assembly:{meters:{'09-03':meter}}},'09-03').dials[i];
    const {index,count}=current();
    meter.indices[i]=(index+count+Math.sign(dir||1))%count;
    const {label,value}=current();
    return label+' '+value;
  },
  dryPath,
  has:id=>Object.hasOwn(table,id),
  label:id=>'Phase '+table[id][1]+' fixture',
  create:fixture
};
