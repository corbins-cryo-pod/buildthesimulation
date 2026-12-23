// Magnified dry adapters. The patch cords, latch, data cartridge and indexed
// stage are physical parts, with the transforms shared by their pick volumes.
import * as T from 'three';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette,lead} from '../assembly/instruments.js';
import {ids,items,leads,gains,thresholds,sample} from './record.js';
import {panel} from './record-display.js';

const front=Math.PI/2,top=-front,tau=4*front,ink='#122939',paper='#fff4d7';
const wireColor=[0xc34438,0x36a695,0xe4b04c,0x3c83c7];
const rack={
  '10-11':['MAX ONE    /    ARRAY ADAPTER',0xdedfd8,0x287069],
  '10-09':['RHS    /    HEADSTAGE PATCH',0x3e5463,0xb34435],
  '10-10':['OPEN EPHYS    /    DIGITIZER',0xd3d9d8,0x278294],
  '01-05':['01 · 05    /    SIGNAL REVIEW',0xdeceb2,0x4a6358],
  '10-12':['MAX TWO    /    DRY REPLAY',0xe3e8dc,0x3f657f],
  '10-13':['SHANK    /    ADDRESS READER',0x364b5c,0x347f96],
  '10-14':['DRY CHAMBER    /    FIT JIG',0xe4e7e2,0x916041],
  '10-15':['2100    /    UNPOWERED',0xe5e1d6,0x7a5434]
};
const near=(v,g,d)=>v+Math.max(-d,Math.min(d,g-v));
function arc(value,target,dt){
  return near(value,value+Math.atan2(Math.sin(target-value),Math.cos(target-value)),dt*7.2);
}
function screw(h,p,x,y,z){
  h.disc(p,h.steel,x,y,z,.004,.0018,front);
  h.box(p,h.black,x,y,z+.0012,.005,.0008,.0004,0,0,0,.83);
}
function amberPad(h,p,x,z){
  h.disc(p,h.brass,x,.012,z,.008,.002);
  h.ring(p,h.dark,x,.013,z,.0053,.0007);
}
function plug(h,p,i){
  const boot=paint('Signal boot',wireColor[i],.19,.38);
  h.disc(p,h.brass,0,0,.003,.002,.012,front);
  h.disc(p,h.steel,0,0,.010,.006,.011,front);
  h.disc(p,h.black,0,0,.019,.013,.009,front);
  h.disc(p,boot,0,0,.039,.011,.035,front);
  for(let j=0;j<9;j++)h.ring(p,boot,0,0,.025+j*.0035,.011,.0008,0);
  for(let j=0;j<6;j++)h.disc(p,h.black,0,0,.055+j*.004,.0075-j*.0008,.0035,front);
  h.text(p,'N'+(i+1),0,.0121,.04,.021,.013,top);
}
export function item(id){
  const h=palette(0xd3d8d2,0x19665d),p=joint(null,items[id][0]);
  const {box,disc,brass,skin,band,steel,black,dark,ring,text}=h;
  let update=()=>{};
  if(leads.includes(id))plug(h,p,leads.indexOf(id));
  else if(id==='rec-ref'){
    box(p,band,0,.005,0,.129,.010,.111,.004);
    box(p,black,0,.010,0,.088,.003,.088,.003);
    for(let i=0;i<4;i++){
      const x=i%2?.024:-.024,z=i>1?.024:-.024;
      amberPad(h,p,x,z);
      for(let j=0;j<4;j++)box(p,brass,x*1.86,.0118,z+(j-1.5)*.003,.034,.0005,.0013);
      text(p,i+1,x,.0132,z,.010,.010,top);
      box(p,brass,(i-1.5)*.015,.0101,-.049,.009,.0005,.010);
    }
    box(p,h.amber,-.054,.0104,-.043,.011,.001,.011);
    text(p,'REF',0,.011,.049,.038,.012,top);
  }else if(id==='rec-reel'){
    box(p,dark,0,.013,0,.127,.026,.090,.005);
    box(p,skin,0,.026,0,.112,.004,.075,.002);
    for(const side of [-1,1]){
      disc(p,steel,side*.027,.028,-.007,.020,.003);
      disc(p,black,side*.027,.030,-.007,.016,.002);
      ring(p,brass,side*.027,.031,-.007,.009,.0014);
      disc(p,steel,side*.027,.031,-.007,.003,.002);
    }
    for(let i=0;i<12;i++)box(p,brass,(i-5.5)*.007,.011,-.045,.004,.015,.001);
    text(p,'SIGNAL   /   4',0,.029,.026,.084,.018,top);
    const mark=joint(p,'Captured frame',.048,.03,.025);
    box(mark,h.lamp,0,0,0,.007,.002,.012);
    update=s=>{mark.visible=!!s.lab.record.clip;};
  }else if(id==='rec-array'){
    box(p,steel,0,.005,0,.155,.010,.103,.004);
    box(p,black,0,.012,0,.145,.008,.096,.004);
    for(let i=0;i<6;i++){
      const x=(i%3-1)*.046,z=i>2?.023:-.023;
      disc(p,band,x,.017,z,.018,.003);
      ring(p,steel,x,.019,z,.018,.002);
      text(p,i+1,x,.019,z,.019,.019,top);
    }
  }else{
    box(p,h.amber,0,.014,0,.068,.028,.080,.006);
    for(const x of [-.031,.031])box(p,steel,x,.014,0,.004,.025,.070);
    text(p,'FIT',0,.0285,0,.049,.023,top);
  }
  h.flush();return {group:p,update};
}

function chassis(api,h,p,id){
  const {box,disc,text,dark,skin,band,black,steel}=h;
  const tall=id==='10-13',pc=id==='01-05',base=id==='10-09'?.158:.068;
  const width=tall?.347:pc?.484:.445,dx=tall?-.078:0,dy=pc?.420:.410;
  box(p,black,0,.029,0,.562,.042,.401,.009);
  box(p,skin,0,.051,0,.558,.036,.409,.009);
  if(pc){
    box(p,dark,0,.279,-.111,.086,.482,.069,.01);
    box(p,black,0,.390,.009,.544,.37,.070,.012);
  }else{
    // The carrier can turn through 90° under the projecting controls.
    box(p,skin,0,.352,-.063,.556,.443,.265,.021);
    box(p,skin,0,.106,-.102,.556,.105,.184,.015);
    box(p,band,0,.585,-.055,.548,.035,.233,.007);
    for(const side of [-1,1]){
      for(let i=0;i<17;i++)box(p,dark,side*.278,.359+i*.01,-.081,.002,.003,.170);
      for(const y of [.274,.536])screw(h,p,side*.262,y,.070);
    }
  }
  for(const x of [-.237,.237])for(const z of [-.148,.157])disc(p,black,x,.007,z,.020,.014);
  for(const side of [-1,1])box(p,steel,side*.248,.042,.205,.018,.027,.004,.002);
  text(p,rack[id][0],dx,pc?.582:.559,.076,tall?.319:.418,.026);
  box(p,black,dx,dy,.068,width+.027,width*9/16+.026,.040,.011);
  const face=api.screen(p,id+' · magnify synthetic data',dx,dy,.089,width,width*9/16);
  const y=id==='10-11'?.201:.179;
  box(p,dark,0,y,.053,.532,base+.071,.125,.013);
  box(p,band,0,y,.111,.516,base+.061,.014,.004);
  for(const x of [-.246,.246])screw(h,p,x,y,.119);
  return panel(id,face);
}
function dial(api,h,p,id,key,label,x,n,index){
  const y=id==='10-11'?.216:.199,z=.120;
  const body=joint(p,label+' rotary',x,y,z);
  const {box,disc,text,steel,black,amber,dark}=h;
  disc(p,black,x,y,z,.039,.005,front);
  const ticks=Math.min(n,16);
  for(let j=0;j<ticks;j++){
    const a=tau*j/ticks;
    box(p,steel,x+Math.sin(a)*.036,y+Math.cos(a)*.036,z+.003,.002,.006,.001,0,0,0,-a);
  }
  disc(body,steel,0,0,.022,.027,.038,front);
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    box(body,dark,.027*Math.sin(a),.027*Math.cos(a),.022,.003,.0038,.034,0,0,0,-a);
  }
  disc(body,black,0,0,.042,.024,.003,front);
  box(body,amber,0,.014,.044,.004,.017,.002);
  text(p,label,x,y-.056,z+.002,.122,.025);
  api.control(p,'record:'+id+':'+key,label,x,y,z+.024,.085,.078,.055,'dial');
  return (r,q,dt)=>{body.rotation.z=arc(body.rotation.z,-tau*index(r,q)/n,dt);};
}
function button(api,h,p,id,key,label,x,event){
  const cap=joint(p,label+' key',x,.196,.125);
  h.box(p,h.black,x,.196,.121,.126,.068,.010,.008);
  h.box(cap,h.green,0,0,.010,.111,.054,.025,.005);
  h.text(cap,label,0,0,.023,.103,.028,0,'#136b5b',paper);
  api.control(cap,'record:'+id+':'+key,label,0,0,.012,.131,.072,.049);
  let last,stroke=0;
  return (r,q,dt)=>{
    const value=event(r);
    if(last!==value&&last!==undefined)stroke=1;
    last=value;cap.position.z=.125-stroke*.011;stroke=Math.max(0,stroke-5*dt);
  };
}
function rackSeat(api,h,p,id,label,x,z=.139){
  h.box(p,h.dark,x,.071,z,.16,.005,.114,.004);
  for(const side of [-1,1])h.box(p,h.steel,x+side*.079,.078,z,.005,.014,.114,.002);
  h.text(p,label,x,.041,.206,.144,.026);
  return api.slot(p,id,label,x,.0735,z);
}
function dock(api,h,p,updates){
  const x=.022,z=.112;
  rackSeat(api,h,p,'rec-home','REF',-.177,.135);
  const table=joint(p,'Indexed carrier',x,.069,z);
  h.disc(table,h.black,0,.003,0,.100,.006);
  h.disc(table,h.steel,0,.007,0,.094,.004);
  h.box(table,h.dark,0,.011,0,.146,.004,.122,.003);
  for(const k of [-1,1]){
    h.box(table,h.brass,k*.069,.014,-.055,.008,.003,.008);
    h.box(table,h.black,k*.071,.013,.045,.006,.005,.027);
  }
  h.box(table,h.amber,-.061,.011,-.068,.015,.003,.010);
  const seat=api.slot(table,'rec-dock','MEA carrier dock',0,.013,0);
  h.text(p,'MEA    /    DOCK',x,.041,.206,.161,.026);
  const lever=joint(p,'Clamp lever',.192,.088,.117);
  h.disc(p,h.black,.192,.088,.117,.024,.026,front);
  h.box(lever,h.steel,0,0,.033,.014,.014,.073,.003);
  h.box(lever,h.band,0,0,.082,.099,.032,.029,.008);
  h.text(lever,'CLAMP',0,0,.097,.088,.024);
  api.control(lever,'record:10-11:lock','Clamp carrier',0,0,.079,.11,.048,.050,'lever');
  const jaws=[-1,1].map(sign=>{
    const jaw=joint(p,'Hold-down jaw',x+sign*.092,.085,z);
    h.box(jaw,h.steel,0,0,0,.014,.045,.055,.004);
    h.box(jaw,h.black,-sign*.008,.025,0,.027,.011,.033,.003);
    return jaw;
  });
  let clamp=0;
  updates.push((r,q,dt)=>{
    table.rotation.y=arc(table.rotation.y,-r.turn*front,dt);
    const travel=Math.abs(api.travel?.('record:10-11:lock')??0);
    clamp=near(clamp,r.locked?1-travel*.4:travel*.4,dt*4.4);
    lever.rotation.x=-.44+.62*clamp;
    jaws.forEach((jaw,i)=>{jaw.position.x=x+(i?1:-1)*(.100-.027*clamp);jaw.position.y=.09-.025*clamp;});
    seat.userData.busy=Math.abs(Math.sin((table.rotation.y+r.turn*front)/2))>.001||clamp!==+r.locked;
  });
}
function patch(api,h,p,updates,tethers){
  const {text,disc,ring,black,brass,steel,lamp}=h;
  const active=[];
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.119,m=paint('Jack band',wireColor[i],.19,.34);
    for(const live of [false,true]){
      const y=live?.207:.113,z=.125;
      disc(p,black,x,y,z,.021,.012,front);
      disc(p,steel,x,y,z+.007,.016,.005,front);
      disc(p,black,x,y,z+.010,.010,.002,front);
      ring(p,m,x,y,z+.011,.014,.0016,0);
      const label=live?'CH '+(i+1):'PARK '+(i+1);
      text(p,label,x,y+.039,z+.001,.076,.022);
      api.slot(p,(live?'rec-in':'rec-park')+(i+1),label,x,y,z+.012);
    }
    const light=joint(p,'Input presence',x+.035,.209,.127);
    disc(light,lamp,0,0,0,.005,.006,front);active.push(light);
    disc(p,black,x,.042,.210,.013,.009,front);
    disc(p,brass,x,.042,.216,.008,.006,front);
    disc(p,m,x,.042,.221,.006,.007,front);
    text(p,'N'+(i+1),x-.035,.042,.207,.037,.022,0,ink,paper);
    tethers.push({key:leads[i],base:new T.Vector3(x,.042,.223),color:wireColor[i],side:i<2?-1:1});
  }
  updates.push((r,q)=>active.forEach((node,i)=>{node.visible=q.channels[i].live;}));
}
function cartridge(api,h,p,id,updates){
  const write=id==='10-10';
  rackSeat(api,h,p,write?'rec-writer':'rec-reader',write?'CARTRIDGE':'READ',-.143);
  h.box(p,h.black,-.143,.087,.076,.153,.036,.020,.003);
  for(let i=0;i<12;i++)h.box(p,h.brass,-.143+(i-5.5)*.007,.085,.087,.003,.011,.002);
  if(!write){
    const lamps=[];
    h.box(p,h.black,.107,.075,.139,.265,.016,.111,.005);
    for(let i=0;i<4;i++){
      const x=.107+(i-1.5)*.061;
      const light=joint(p,'Selected input '+(i+1),x,.084,.153);
      lamps.push(light);
      h.text(p,'CH '+(i+1),x,.084,.122,.053,.022,top);
      h.box(p,h.dark,x,.084,.158,.048,.002,.014);
      h.box(light,h.lamp,0,.002,.005,.048,.002,.014);
    }
    h.box(p,h.glass,.107,.089,.139,.264,.005,.109,.002);
    h.text(p,'MONITOR',.107,.042,.206,.188,.026);
    updates.push(r=>lamps.forEach((l,i)=>{l.visible=i===r.channel;}));
    return;
  }
  const board=joint(p,'Signal backplane',.105,.071,.140);
  h.box(board,h.green,0,0,0,.216,.004,.108,.004);
  for(let i=0;i<4;i++){
    h.box(board,h.black,(i-1.5)*.042,.009,0,.029,.012,.042,.002);
    for(const k of [-1,1])for(let j=0;j<9;j++)
      h.box(board,h.brass,(i-1.5)*.042+(j-4)*.003,.004,k*.027,.001,.001,.014);
  }
  h.box(board,h.glass,0,.021,0,.223,.004,.114);
  h.text(p,'ADC   /   4',.104,.042,.206,.188,.026);
}
function well(api,h,p,updates){
  rackSeat(api,h,p,'rec-shelf','PLATE',-.157);
  rackSeat(api,h,p,'rec-arrayDock','WELLS',.080);
  const rail=joint(p,'Sliding guide',.197,.104,.116);
  h.box(p,h.black,.204,.075,.139,.050,.010,.123,.003);
  for(const z of [.088,.190])h.box(p,h.dark,.204,.094,z,.037,.034,.009,.002);
  h.box(p,h.steel,.204,.103,.139,.019,.007,.100);
  h.box(rail,h.dark,.007,0,0,.028,.019,.032,.004);
  const cross=joint(rail,'Index ring',-.164,0,0);
  const arm=joint(rail,'Telescoping arm');
  h.box(arm,h.steel,-.05,0,0,.10,.005,.008);
  h.ring(cross,h.amber,0,0,0,.021,.003);
  updates.push((r,q,dt)=>{
    cross.position.x=near(cross.position.x,.08-rail.position.x+(r.well%3-1)*.046,.28*dt);
    arm.scale.x=(-cross.position.x-.021)/.10;
    rail.position.z=near(rail.position.z,.139+(r.well>2?.023:-.023),.28*dt);
  });
}
function shank(h,p,updates){
  const x=.176;
  h.box(p,h.black,x,.365,.078,.139,.380,.019,.008);
  h.box(p,h.green,x,.483,.089,.084,.103,.009,.004);
  h.box(p,h.steel,x,.487,.103,.060,.054,.025,.004);
  h.box(p,h.amber,x,.426,.095,.028,.036,.002);
  h.box(p,h.dark,x,.341,.094,.034,.151,.003);
  h.box(p,h.dark,x,.268,.094,.023,.023,.003,0,0,0,Math.PI/4);
  for(let i=0;i<9;i++)h.box(p,h.brass,x+(i-4)*.0027,.426,.096,.0008,.035,.001);
  for(let i=0;i<64;i++)for(const k of [-1,1])
    h.box(p,h.brass,x+k*.007+(i%2-.5)*.007,.275+i*.0021,.096,.003,.0013,.001);
  const cursor=joint(p,'Shank replay window',x,.275,.103);
  h.box(cursor,h.amber,0,0,0,.056,.003,.004);
  h.box(cursor,h.amber,-.032,0,0,.009,.011,.004);
  h.text(p,'INDEX',x,.186,.122,.106,.024);
  // The horizontal strip is a magnified, staggered 32-address window. The
  // catalogue uses x values -24, +8, -8, +24 µm for alternating contact rows.
  const along=i=>-.2025+.027*Math.floor(i/2);
  const across=i=>.143+.012*((i%2)*2+Math.floor(i/2)%2-1.5);
  h.box(p,h.black,0,.075,.141,.478,.012,.114,.004);
  h.box(p,h.band,0,.082,.143,.448,.004,.073,.003);
  for(let i=0;i<32;i++){
    const x=along(i),z=across(i);
    h.box(p,h.brass,x,.084,z,.011,.002,.008);
    h.box(p,h.brass,x,.084,z+(i%2?.010:-.010),.002,.001,.020);
  }
  const selected=joint(p,'Selected address',along(0),.087,across(0));
  h.ring(selected,h.lamp,0,0,0,.0105,.002);
  h.box(p,h.glass,0,.092,.143,.458,.004,.084,.002);
  h.text(p,'SITE     /     32',.145,.042,.206,.175,.026);
  updates.push((r,q,dt)=>{
    cursor.position.y=near(cursor.position.y,.275+(r.bank*32+r.site)*.132/959,.52*dt);
    selected.position.x=near(selected.position.x,along(r.site),1.5*dt);
    selected.position.z=near(selected.position.z,across(r.site),.33*dt);
  });
}
function chamber(api,h,p,updates){
  rackSeat(api,h,p,'rec-rest','STANDARD',-.18);
  const x=.072,z=.135;
  h.box(p,h.dark,x,.072,z,.272,.006,.116,.003);
  for(const sign of [-1,1]){
    h.box(p,h.glass,x,.091,z+sign*.053,.273,.037,.003);
    h.box(p,h.steel,x+sign*.133,.091,z,.008,.045,.107);
    h.box(p,h.steel,x,.076,z+sign*.038,.260,.005,.005);
  }
  h.text(p,'DRY   /   FIT',x,.042,.206,.18,.026);
  const jaws=[-1,1].map(()=>{
    const jaw=joint(p,'Reference jaw',x,.099,z);
    h.box(jaw,h.steel,0,0,0,.010,.045,.085,.002);
    h.box(jaw,h.black,0,.024,0,.012,.005,.096);
    return jaw;
  });
  const cradle=api.slot(p,'rec-cradle','Dry standard cradle',x,.078,z);
  let gap=5,offset=0;
  updates.push((r,q,dt)=>{
    gap=near(gap,r.gap,dt*7);
    offset=near(offset,r.offset,dt*6);
    jaws.forEach((jaw,i)=>{jaw.position.x=x+(i?1:-1)*(.017*gap+.006);});
    cradle.position.x=x+offset*.024;
    cradle.userData.busy=gap!==r.gap||offset!==r.offset;
  });
}
function station(api,id,tethers){
  const p=api.stations[id],h=palette(rack[id][1],rack[id][2]),updates=[];
  const render=chassis(api,h,p,id);
  const knob=(...args)=>updates.push(dial(api,h,p,id,...args));
  const key=(...args)=>updates.push(button(api,h,p,id,...args));
  if(id==='10-11'){
    dock(api,h,p,updates);
    key('probe','TIP LINK',0,r=>r.aux);
    knob('turn','INDEX',-.135,4,r=>r.turn);
    knob('source','SOURCE',.126,4,(r,q)=>q.source);
    knob('path','PATH',.218,16,(r,q)=>(q.probeChannel??1)-1);
  }
  if(id==='10-09')patch(api,h,p,updates,tethers);
  if(id==='10-10'){
    cartridge(api,h,p,id,updates);
    knob('gain','GAIN',-.167,gains.length,r=>r.gain);
    key('filter','HIGH PASS',0,r=>r.filter);
    key('take','CAPTURE',.158,r=>r.count);
  }
  if(id==='01-05'){
    cartridge(api,h,p,id,updates);
    knob('channel','CHANNEL',-.162,4,r=>r.channel);
    knob('threshold','THRESHOLD',0,thresholds.length,r=>r.threshold);
    key('analyze','ANALYZE',.164,r=>r.review);
  }
  if(id==='10-12'){
    well(api,h,p,updates);
    knob('well','WELL',.137,6,r=>r.well);
    h.text(p,'01 – 06   /   REPLAY',-.091,.183,.121,.206,.035);
  }
  if(id==='10-13'){
    shank(h,p,updates);
    knob('bank','PAGE',-.165,30,r=>r.bank);
    knob('site','SITE',.013,32,r=>r.site);
    h.text(p,'MAGNIFIED    /    1.0',-.083,.042,.206,.227,.026);
  }
  if(id==='10-14'){
    chamber(api,h,p,updates);
    knob('gap','JAW GAP',-.128,6,r=>r.gap);
    knob('offset','OFFSET',.128,5,r=>r.offset+2);
  }
  if(id==='10-15'){
    knob('shape','LEGEND',-.166,4,r=>r.shape);
    knob('key','COPY',0,4,r=>r.key);
    key('check','CHECK',.158,r=>r.match);
    h.text(p,'PASSIVE     /     NO OUTPUT',0,.041,.206,.26,.026);
    h.box(p,h.dark,0,.072,.139,.438,.007,.105,.004);
    h.text(p,'CAPPED',0,.077,.108,.18,.023,top,'#98352a',paper);
    for(const sign of [-1,1])for(let j=0;j<4;j++)
      h.box(p,h.amber,sign*(.171+.01*j),.076,.156,.005,.002,.052,0,0,-.36);
    for(let i=0;i<6;i++){
      const x=(i-2.5)*.057;
      h.disc(p,h.steel,x,.076,.156,.020,.013);
      h.disc(p,h.black,x,.087,.156,.017,.019);
      h.box(p,h.amber,x,.097,.156,.018,.002,.004);
    }
  }
  h.flush();
  let last,scan=0;
  return (s,held,q,dt)=>{
    if(!p.visible)return;
    const r=s.lab.record;
    for(const update of updates)update(r,q,dt);
    if(id==='10-09')for(const t of tethers)t.run?.(dt,held.includes(t.key));
    if(id==='10-10'&&q.channels.some(ch=>ch.live))scan=(scan+dt*.56)%1;
    const stamp=[r.count,r.channel,r.threshold,r.review?.n,r.review?.threshold,r.review?.index,
      r.well,r.bank,r.site,r.gap,r.offset,r.shape,r.key,r.match,s.locations['rec-reel'],
      s.locations['rec-array'],s.locations['rec-gauge'],...held,Math.floor(scan*18)].join('|');
    if(last?.q!==q||last?.stamp!==stamp){
      render(s,held,q,scan);last={q,stamp};
    }
  };
}
export function build(api){
  const tethers=[],draw=ids.map(id=>station(api,id,tethers));
  const update=(s,held=[],dt=.016)=>{
    const q=sample(s,held);
    for(const refresh of draw)refresh(s,held,q,dt);
  };
  update.ready=all=>{
    for(const t of tethers)t.run=lead(api.stations['10-09'],t.base,all.get(t.key).group,t.color,t.side);
  };
  return update;
}
