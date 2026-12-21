import {joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {ids,stations,amplifiers,modes,gains,pads,hint,readStage,contact} from './stage.js';

const quarter=Math.PI/2,tau=4*quarter;
const ivory='#f8edd3',mint='#84efd0',orange='#ffc375',warn='#ffa486',ink='#102935',dim='#a6c5c9';
const trim={'16-01':0x4c7687,'16-02':0x8e5b35,'10-16':0x1e7776,'10-06':0x2f659c,
  '10-08':0x3c7467,'10-05':0x22578a,'10-07':0x21796a,'10-01':0x387aae,
  '10-02':0x2b6c6a,'10-03':0x835038,'10-04':0x274d73};
const nudge=(value,to,max)=>Math.abs(to-value)<=max?to:value+Math.sign(to-value)*max;
const top=-quarter;
const switchLabels=['FREE','RISE','FALL'];
const fixtureX=-.153;
function contactDisc(h,p){
  const {disc,steel,ring,brass,dark,black}=h;
  disc(p,black,0,.002,0,.061,.005);
  disc(p,dark,0,.005,0,.056,.003);
  ring(p,steel,0,.006,0,.057,.0015);
  for(const [x,y] of pads){
    const u=-y*.002;
    disc(p,brass,x*.002,.007,u,.009,.002);
    ring(p,black,x*.002,.008,u,.006,.0006);
    h.box(p,brass,x*.0025,.0068,u,.019,.0003,.0017);
  }
  for(let i=0;i<48;i++){
    const a=i*tau/48;
    h.box(p,i%12?steel:brass,.049*Math.sin(a),.0069,.049*Math.cos(a),.0008,.0006,i%12?.003:.008,0,0,a);
  }
}
export function item(id){
  const h=palette(0xeff1ed,0x127266),group=joint(null,id);
  const {steel,dark,black,brass,enamel,green,band,box,text,ring,disc}=h;
  let update=()=>{};
  if(id==='stg-target'){
    const slug=joint(group,'Removable phantom layer');
    contactDisc(h,group);
    disc(slug,enamel,0,.017,0,.055,.016);
    disc(slug,steel,0,.026,0,.048,.003);
    text(slug,'PHANTOM',0,.028,0,.08,.022,top);
    const carrier=joint(group,'Plate handles');
    for(const side of [-1,1]){
      box(carrier,steel,.062*side,.005,0,.015,.012,.05,.002);
      box(carrier,green,.069*side,.01,0,.009,.015,.042,.002);
    }
    update=s=>{slug.visible=!s.lab.stage.plate;};
  }else if(id==='stg-tip'){
    disc(group,steel,0,.005,0,.027,.011);
    ring(group,black,0,.012,0,.022,.003);
    disc(group,band,0,.026,0,.021,.034);
    disc(group,brass,0,.045,0,.015,.005);
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      box(group,dark,.021*Math.cos(a),.025,.021*Math.sin(a),.002,.026,.002);
    }
    for(const side of [-1,1])box(group,steel,.031*side,.011,0,.017,.009,.017,.001);
    disc(group,black,0,-.007,0,.013,.016);
    const blank=joint(group,'Blank arbor'),shank=joint(group,'Formed arbor'),point=joint(shank,'Finished point');
    disc(blank,steel,0,-.027,0,.006,.024);
    h.turn(shank,steel,0,-.04,0,[[0,0],[.002,0],[.004,.018],[.011,.026],[0,.026]],16);
    h.turn(point,brass,0,-.05,0,[[0,0],[.0009,0],[.002,.01],[0,.01]],16);
    update=s=>{
      const m=s.lab.stage;
      blank.visible=!m.formed;shank.visible=!!m.formed;point.visible=!!m.tip;
      if(m.formed)shank.scale.y=.75+.125*m.formed.length;
    };
  }else{
    box(group,band,0,.018,0,.093,.053,.034,.004);
    box(group,steel,0,.042,0,.104,.012,.045,.005);
    box(group,black,0,.05,0,.080,.009,.033,.003);
    text(group,'BUS',0,.019,.0175,.079,.024);
    for(let j=-4;j<=4;j++){
      box(group,brass,j*.009,-.012,0,.005,.012,.006);
      box(group,dark,j*.009,.055,0,.003,.002,.024);
    }
    for(const side of [-1,1])box(group,steel,side*.047,.022,0,.008,.03,.02,.002);
  }
  h.flush();
  return {group,update};
}

// Common engraved control lip. Detents and linkages belong to the instrument,
// while the collision handles stay anchored through the full travel.
function deck(api,h,p,id,controls){
  const {box,disc,ring,dark,black,steel,enamel,green,red,brass,amber,text}=h;
  const housing=joint(p,'Operator rail',0,.087,.153);
  housing.rotation.x=-.205;
  box(housing,dark,0,0,-.018,.566,.143,.044,.012);
  const gap=.55/controls.length;
  const dials=controls.map(([op,label,mode,value],i)=>{
    const x=(i-(controls.length-1)/2)*gap;
    const command='stage:'+id+':'+op;
    const root=joint(housing,label+' actuator',x,.015,.006);
    const proxy=(w,height,d,kind)=>api.control(housing,command,label,x,.013,.035,w,height,d,kind);
    text(housing,label,x,-.049,.005,.975*gap,.023);
    if(mode==='dial'){
      disc(housing,black,x,.014,.007,.036,.007,quarter);
      for(let j=-5;j<=5;j++){
        const a=j*.47;
        box(housing,j===0?amber:enamel,x+.041*Math.sin(a),.014+.041*Math.cos(a),.006,.002,j%5?.004:.008,.001,0,0,0,-a);
      }
      disc(root,black,0,0,.017,.029,.032,quarter);
      disc(root,steel,0,0,.032,.025,.005,quarter);
      disc(root,dark,0,0,.036,.021,.003,quarter);
      box(root,brass,0,.018,.038,.004,.016,.002);
      for(let j=0;j<24;j++){
        const a=j*tau/24;
        box(root,dark,.029*Math.sin(a),.029*Math.cos(a),.018,.003,.003,.022,0,0,0,-a);
      }
      proxy(.08,.08,.061,'dial');
      return (m,dt)=>{root.rotation.z=nudge(root.rotation.z,-value(m)*.46,18*dt);};
    }
    if(mode==='lever'){
      root.position.y=.023;
      const span=Math.min(gap*.54,.078);
      box(housing,black,x,.015,.005,span,.088,.008,.005);
      box(housing,steel,x,.015,.011,.019,.077,.004,.002);
      disc(root,steel,0,0,.021,.007,.039,quarter);
      disc(root,h.band,0,0,.041,.012,span,0,0,quarter);
      for(const side of [-1,1])ring(root,steel,side*(span/2-.004),0,.041,.012,.0015,0,quarter);
      proxy(Math.max(.075,span),.089,.075,'lever');
      return (m,dt)=>{
        const travel=Math.abs(api.travel(command)??0);
        const down=op==='float'?!value(m):value(m);
        root.rotation.x=nudge(root.rotation.x,(down?.59:-.59)*(1-2*travel),9*dt);
      };
    }
    const w=Math.min(gap*.8,.097);
    box(housing,black,x,.014,.006,w+.009,.063,.009,.004);
    box(root,op==='abort'?red:green,0,0,.014,w,.051,.025,.006);
    const lamp=joint(housing,'Latched key',x,.051,.006);
    box(lamp,h.lamp,0,0,0,.032,.006,.002);
    text(root,op==='abort'?'STOP':label,0,0,.027,w*.95,.025,0,op==='abort'?'#992a23':'#0d635a');
    proxy(w+.009,.066,.055,'button');
    let event,stroke=0;
    return (m,dt,last)=>{
      if(last!==event&&last?.control===command)stroke=.13;
      event=last;
      const on=value(m);lamp.visible=!!on;
      root.position.z=nudge(root.position.z,stroke>0?-.006:on&&op==='fine'?0:.006,.25*dt);
      stroke=Math.max(0,stroke-dt);
    };
  });
  return (m,dt,last)=>{for(const update of dials)update(m,dt,last);};
}

function display(api,h,p,id){
  const panel=joint(p,'Readout',.119,.467,.016);
  h.box(panel,h.dark,0,0,-.028,.326,.202,.055,.015);
  h.box(panel,h.black,0,0,0,.315,.188,.005,.003);
  h.box(panel,h.steel,0,-.182,-.076,.052,.23,.044,.005);
  const canvas=api.screen(panel,id+' · '+stations[id],0,0,.003,.303,.171);
  const ctx=canvas.getContext('2d');
  const line=(x1,y1,x2,y2,color,width=2)=>{
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();
  };
  const fill=(x,y,w,height,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,height);};
  const label=(v,x,y,size=32,c=ivory,w=720,align='left')=>{
    ctx.textAlign=align;ctx.fillStyle=c;ctx.font='bold '+size+'px Arial';ctx.fillText(String(v),x,y,w);
  };
  const circle=(x,y,r,color,width=3)=>{
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;ctx.arc(x,y,r,0,tau);ctx.stroke();
  };
  function grid(x,y,w,h,n,m){
    fill(x,y,w,h,'#0a2029');
    for(let i=0;i<=n;i++)line(x+w*i/n,y,x+w*i/n,y+h,'#35505c');
    for(let j=0;j<=m;j++)line(x,y+h*j/m,x+w,y+h*j/m,'#35505c');
  }
  function wave(data,x,y,w,h,c,width=3){
    ctx.beginPath();ctx.strokeStyle=c;ctx.lineWidth=width;
    data.forEach((v,i)=>{const X=x+w*i/(data.length-1),Y=y+h*(1-v)/2;if(i)ctx.lineTo(X,Y);else ctx.moveTo(X,Y);});
    ctx.stroke();
  }
  function trace(s,held){
    const m=s.lab.stage,r=readStage(s,id,held),adc=id==='10-02',a=m.amps[id];
    grid(24,111,720,187,10,6);
    if(adc&&m.capture)wave(m.capture.samples,24,111,720,187,orange,3);
    if(r.valid){
      const title=adc?r.input+'    /    '+switchLabels[m.trigger]+'    /    Δ '+r.stride:
        modes[a.mode]+'    ×'+gains[a.gain]+'    LP '+a.filter+'    DC '+a.bias;
      label(title,23,92,31,mint,480);
      label(r.clipped?'CLIPPED':r.routed?'BUS LINK':'LOCAL',742,92,28,r.clipped?warn:orange,221,'right');
      wave(r.samples,24,111,720,187,mint,4);
      label(r.rms.toFixed(3)+' FS rms    PK '+r.peak.toFixed(3),24,342,32,ivory,485);
    }else{
      label(adc?'DIGITIZER':'OPEN',23,92,31,warn);
      label(r.reason,384,214,38,warn,696,'center');
    }
    if(adc&&m.capture)label('HOLD '+m.capture.input,742,342,28,orange,212,'right');
    return r;
  }
  function scope(s,held){
    const {stage:m,links}=s.lab,reticle=id==='10-07';
    const C=contact(s);
    const x=198,y=206;
    grid(20,66,358,279,8,6);
    if(m.plate&&s.locations['stg-target']==='stg-scope'&&!held.includes('stg-target')){
      for(const [i,[u,v]] of pads.entries()){
        const X=x+(u+m.dx)*5,Y=y-(v+m.dy)*5;
        const selected=i===links.source;
        const blur=Math.abs(m.focus);
        circle(X,Y,30,selected?orange:mint,4+4*blur);
        if(!blur)circle(X,Y,22,selected?orange:mint,2);
        label(i+1,X,Y+10,30,ivory,45,'center');
      }
    }
    const a=reticle?x+5*m.x:x,b=reticle?y-5*m.y:y;
    line(a-38,b,a+38,b,ivory);line(a,b-38,a,b+38,ivory);circle(a,b,6,ivory);
    const rows=reticle?[
      [m.down?'DOWN':'RAISED',m.down?orange:mint],['X '+m.x+'   Y '+m.y+'   Z '+m.z,ivory],
      [m.fine?'FINE · 1':'COARSE · 4',dim],['SRC '+(links.source+1)+'   /   P'+(C.site+1),orange],
      [m.down?'LINK '+Math.round(C.quality*100)+'%':'MISS '+C.error.toFixed(1),mint]
    ]:[
      [m.locked?'LOCKED':'FREE',m.locked?mint:orange],['X '+m.dx+'     Y '+m.dy,ivory],
      ['Focus '+m.focus,m.focus?warn:mint],['Source '+(links.source+1),orange],
      [m.film?m.film.nm+' nm · film':'Dry reference',dim]
    ];
    rows.forEach(([msg,c],i)=>label(msg,412,106+54*i,34,c,332));
  }
  function reduction(s){
    const {stage:m,links}=s.lab,level=id==='16-01';
    let scale,signal;
    if(level){
      scale=links.isolated?.07:1;
      signal=Array.from({length:180},(_,i)=>.83*scale*Math.sin(i*.27)*Math.exp(-i/58));
      label('ROLL '+m.level[0]+'    PITCH '+m.level[1],24,101,33,mint,398);
      label(links.isolated?'FLOAT':'HARD STOP',741,101,32,orange,245,'right');
      circle(179,231,94,dim);circle(179,231,34,mint);
      circle(179+14*m.level[0],231-14*m.level[1],16,orange,7);
      grid(324,145,416,170,8,4);wave(signal,324,145,416,170,mint,4);
    }else{
      scale=links.shield?.03125:1;
      signal=Array.from({length:180},(_,i)=>scale*.78*Math.sin(i*.19));
      label(m.closed?'CLOSED':'OPEN',24,101,34,m.closed?mint:warn);
      label(m.ground?'RETURN BONDED':'UNBONDED',743,101,33,m.ground?mint:warn,434,'right');
      grid(24,127,718,157,12,4);wave(signal,24,127,718,157,mint,4);
      label('Modeled pickup    '+(links.shield?'0.002':'0.064'),24,338,35);
    }
  }
  function process(s){
    const m=s.lab.stage,progress=m.running[id]?.progress;
    const section=id==='10-16',form=id==='10-06';
    const {slice,length,bevel}=m;
    const ready=section?m.plate:form?m.formed:m.tip;
    const val=section?slice:form?length:bevel;
    label((section?'PLANE ':form?'LENGTH ':'BEVEL ')+val,24,101,33,mint);
    label(progress!==undefined?'MOVING':ready?'FINISHED':'DRY MODEL',743,101,33,orange,340,'right');
    grid(24,127,719,166,12,4);
    if(section){
      for(let i=0;i<4;i++){
        const y=149+i*36;
        fill(95,y,530,25,val===i+1?orange:'#61838e');
        label(i+1,54,y+22,25);
      }
      const x=95+(progress??0)*530;
      line(x,136,x,286,mint,5);
    }else{
      for(const side of [-1,1]){
        const r=side*(form?20+9*length:31);
        line(119,210+r,455,210+r,dim,8);
        line(455,210+r,558+val*26,210+side*4,orange,8);
      }
      if(!form)line(632-12*val,258,632+12*val,162,mint,5);
    }
    fill(24,320,720,16,'#46636b');fill(24,320,720*(progress??(ready?1:0)),16,mint);
  }
  // A moving feed invalidates only its own texture. Other stations keep their
  // cached canvases even when the whole aisle is visible in the headset.
  function key(s,held){
    const {stage:m,links:l}=s.lab;
    if(id==='16-01')return m.level+'/'+m.floating;
    if(id==='16-02')return m.closed+'/'+m.ground;
    const progress=Math.round((m.running[id]?.progress??-1)*50);
    if(id==='10-16')return [progress,m.slice,m.plate?.slice].join('/');
    if(id==='10-06')return [progress,m.length,m.formed?.length].join('/');
    if(id==='10-08')return [progress,m.bevel,m.tip?.bevel].join('/');
    const position=[m.locked,m.dx,m.dy,m.x,m.y,m.z,m.down,m.tip?.finish,m.plate?.slice,m.film?.nm,l.source];
    if(id==='10-05'||id==='10-07'){
      return [...position,m.focus,m.fine,s.locations['stg-target'],held.includes('stg-target')].join('/');
    }
    const bus=held.includes('stg-key')?'':s.locations['stg-key'];
    const adc=id==='10-02',a=m.amps[adc?bus.slice(4):id];
    if(adc)position.push(m.rate,m.trigger);
    return [...position,l.isolated,l.shield,bus,a?.mode,a?.gain,a?.filter,a?.bias].join('/');
  }
  let prior='',lastCapture;
  return (s,held)=>{
    const token=key(s,held),capture=id==='10-02'?s.lab.stage.capture:null;
    if(prior===token&&capture===lastCapture)return;
    prior=token;lastCapture=capture;
    fill(0,0,768,432,ink);fill(0,0,768,48,ivory);
    label(id+'     '+stations[id],22,35,30,ink,552);
    label('DRY  /  SIM',745,34,25,ink,160,'right');
    let reading;
    if(amplifiers.includes(id)||id==='10-02')reading=trace(s,held);
    else if(id==='10-05'||id==='10-07')scope(s,held);
    else if(id==='16-01'||id==='16-02')reduction(s);
    else process(s);
    fill(22,364,724,2,'#517583');
    label(hint(s,id,held),22,409,31,ivory,724);
    canvas.refresh();return reading;
  };
}

function base(h,p,id){
  const {box,disc,steel,skin,black,dark,band,text}=h;
  const reader=amplifiers.includes(id)||id==='10-02';
  for(const x of [-.229,.229])for(const z of [-.153,.095]){
    disc(p,black,x,.013,z,.028,.026);
    disc(p,steel,x,.024,z,.031,.009);
  }
  box(p,black,0,.033,-.040,.57,.018,.330,.007);
  box(p,skin,0,.092,-.050,.569,.118,.330,.015);
  box(p,band,0,.15,-.028,.56,.01,.345,.003);
  box(p,steel,0,.159,-.016,.558,.009,.321,.003);
  for(let i=0;i<8;i++)for(const side of [-1,1]){
    box(p,dark,side*.284,.088,-.136+i*.024,.003,.069,.011);
  }
  if(reader){
    box(p,skin,0,.379,-.108,.574,.442,.2,.015);
    box(p,dark,0,.382,-.012,.555,.416,.016,.006);
    for(let i=0;i<7;i++)for(const x of [-.287,.287])box(p,dark,x,.433,-.157+i*.018,.004,.184,.009);
    for(const x of [-.277,.277]){
      disc(p,steel,x,.419,.025,.009,.237);
      for(const y of [.304,.534])disc(p,steel,x,y,.003,.01,.052,quarter);
    }
  }else{
    box(p,dark,.119,.262,-.027,.31,.186,.21,.013);
    box(p,skin,.119,.269,.074,.302,.167,.014,.006);
    box(p,black,.119,.295,.083,.264,.053,.006,.004);
    for(let i=0;i<19;i++)box(p,dark,.002+i*.013,.297,.087,.007,.042,.006);
    box(p,skin,.119,.463,-.062,.328,.239,.133,.013);
  }
  const rail=reader?.0:.119;
  box(p,band,rail,.585,.007,reader?.527:.317,.033,.018,.005);
  text(p,id+'    /    '+stations[id],rail,.585,.0164,reader?.456:.301,.028);
  for(const x of reader?[-.252,.252]:[-.031,.269])disc(p,steel,x,.585,.017,.004,.002,quarter);
}

function dock(api,h,g,name,label,x,y,z,kind='plate'){
  const {steel,brass,black,dark,text,box,disc,ring}=h;
  const w=kind==='plate'?.172:.134;
  box(g,black,x,y-.022,z,w,.044,.129,.008);
  box(g,steel,x,y-.009,z,w-.006,.009,.121,.004);
  if(kind==='bus'){
    box(g,dark,x,y-.003,z,.111,.008,.064,.002);
    box(g,black,x,y+.001,z,.087,.004,.02);
    for(let i=-4;i<=4;i++)box(g,brass,x+i*.009,y+.002,z,.003,.003,.016);
  }else{
    const r=kind==='plate'?.059:.029;
    disc(g,dark,x,y-.002,z,r,.005);
    ring(g,brass,x,y+.001,z,r,.0017);
    if(kind==='tip')disc(g,black,x,y+.001,z,.016,.002);
  }
  text(g,label,x,y-.025,z+.065,w-.006,.027);
  return api.slot(g,name,label,x,y,z);
}
const legend=(h,p,msg)=>h.text(p,msg,.119,.216,.083,.268,.042);
function isolation(api,h,p,id){
  const {steel,dark,black,brass,box,disc,ring}=h;
  if(id==='16-01'){
    legend(h,p,'DRY   /   LEVEL');
    const table=joint(p,'Suspended optical breadboard',fixtureX,.268,0);
    box(table,black,0,0,0,.217,.033,.249,.006);
    box(table,steel,0,.021,0,.222,.018,.252,.005);
    for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++)disc(table,black,i*.026,.0305,j*.026,.0038,.001);
    const pads=[];
    for(const x of [-.078,.078])for(const z of [-.09,.09]){
      const spring=joint(p,'Air spring',fixtureX+x,.164,z);
      disc(spring,black,0,.041,0,.025,.082);
      for(let k=0;k<6;k++)ring(spring,dark,0,.008+k*.013,0,.024,.003);
      disc(spring,steel,0,.084,0,.026,.008);pads.push({spring,x,z});
    }
    disc(table,h.green,0,.036,0,.053,.007);
    for(const r of [.02,.043])ring(table,steel,0,.04,0,r,.001);
    const bubble=joint(table,'Level bubble',0,.042,0);
    disc(bubble,h.enamel,0,0,0,.009,.004);
    ring(bubble,brass,0,.002,0,.009,.0013);
    const block=joint(table,'Reference mass',0,.036,-.084);
    box(block,dark,0,.019,0,.055,.049,.04,.004);
    disc(block,brass,0,.045,0,.023,.009);
    const knobs=deck(api,h,p,id,[['roll','ROLL','dial',m=>m.level[0]],['pitch','PITCH','dial',m=>m.level[1]],
      ['float','FLOAT','lever',m=>m.floating]]);
    let clock=0;
    return (m,dt)=>{
      knobs(m,dt);clock+=dt;
      table.rotation.z=nudge(table.rotation.z,-m.level[0]*.021,dt*.45);
      table.rotation.x=nudge(table.rotation.x,-m.level[1]*.021,dt*.45);
      table.position.y=nudge(table.position.y,m.floating?.303:.268,dt*.08);
      block.position.x=.003*Math.sin(10*clock)*(m.floating?.07:1);
      bubble.position.x=nudge(bubble.position.x,m.level[0]*.006,.1*dt);
      bubble.position.z=nudge(bubble.position.z,-m.level[1]*.006,.1*dt);
      for(const q of pads)q.spring.scale.y=(table.position.y-.18+q.x*table.rotation.z-q.z*table.rotation.x)/.088;
    };
  }
  legend(h,p,'MESH   /   RETURN');
  const body=joint(p,'Shield frame',fixtureX,.166,-.003);
  const door=joint(body,'Sliding copper screen',0,0,.11);
  box(body,dark,0,.124,-.105,.215,.247,.012,.004);
  box(body,steel,0,.237,0,.221,.014,.224,.003);
  for(const x of [-.101,.101]){
    box(body,black,x,.12,0,.015,.236,.213);
    box(body,steel,x,.18,.105,.009,.36,.007);
  }
  for(let i=-11;i<=11;i++){
    box(door,h.brass,i*.008,.12,0,.0015,.222,.001);
    box(door,h.brass,0,.12+i*.009,0,.182,.0015,.001);
  }
  for(const y of [.014,.229])box(door,h.band,0,y,0,.2,.013,.009);
  for(const x of [-.093,.093])box(door,brass,x,.123,0,.005,.221,.004);
  box(door,h.green,0,.034,.009,.093,.026,.024,.005);
  api.control(door,'stage:16-02:door','Slide screen',0,.034,.012,.118,.048,.047,'lever');
  const signal=joint(body,'Synthetic receiver',0,.016,0);
  for(let i=0;i<9;i++)ring(signal,brass,0,.071,i*.005,.045,.002,0);
  box(signal,black,0,.012,0,.118,.024,.086,.005);
  const strap=joint(p,'Return bridge',-.012,.196,.125);
  box(strap,brass,.03,0,0,.06,.012,.006);
  disc(strap,h.green,.052,0,.011,.012,.021,quarter);
  api.control(strap,'stage:16-02:bond','Swing return strap',.043,0,.014,.066,.044,.044,'lever');
  for(const x of [-.012,.048])disc(p,steel,x,.196,.111,.01,.023,quarter);
  const knobs=deck(api,h,p,id,[['door','DOOR','lever',m=>m.closed],['bond','GROUND','lever',m=>m.ground]]);
  return (m,dt)=>{
    knobs(m,dt);
    const drag=Math.min(1,Math.abs(api.travel('stage:16-02:door')??0));
    door.position.y=nudge(door.position.y,.205*(m.closed?drag:1-drag),.51*dt);
    const bond=Math.min(1,Math.abs(api.travel('stage:16-02:bond')??0));
    strap.rotation.z=nudge(strap.rotation.z,1.09*(m.ground?bond:1-bond),dt*4);
  };
}

function finishing(api,h,p,id){
  const {black,dark,steel,brass,box,disc,ring,band,red}=h;
  const section=id==='10-16',form=id==='10-06';
  const key=section?'slice':form?'length':'bevel';
  const label=section?'PLANE':form?'LENGTH':'ANGLE';
  const knobs=deck(api,h,p,id,[
    [key,label,'dial',m=>2*m[key]-5],['run',section?'SECTION':form?'FORM':'BEVEL','lever',m=>!!m.running[id]],
    ['abort','ABORT','button',()=>false]
  ]);
  legend(h,p,section?'TEST DISC':form?'STYLUS BLANK':'DRY WHEEL');
  const x=fixtureX;
  const bed=joint(p,'Feed stage',x,.18,.042);
  const seat=dock(api,h,bed,section?'stg-section':form?'stg-form':'stg-bevel',
    section?'PLATE':form?'BLANK':'COLLET',0,.045,0,section?'plate':'tip');
  for(const side of [-1,1]){
    const x0=x+side*.10;
    disc(p,steel,x0,.175,-.013,.006,.283,quarter);
    box(p,black,x0,.265,-.131,.025,.206,.055,.005);
    box(p,steel,x0,.327,-.127,.009,.074,.055);
    box(bed,band,side*.094,.003,0,.027,.021,.094,.004);
  }
  const bridge=joint(p,'Tool bridge',x,.339,-.105);
  box(bridge,band,0,0,0,.217,.061,.078,.007);
  box(bridge,steel,0,.005,.04,.146,.028,.008,.004);
  const feed=joint(bridge,'Reciprocating feed',0,0,.058);
  const motion=[];
  if(section){
    const blade=joint(feed,'Dry scoring guide',0,-.052,.023);
    box(blade,black,0,-.007,0,.181,.029,.022,.004);
    box(blade,steel,0,-.029,0,.159,.027,.003);
    box(blade,brass,0,-.043,0,.157,.003,.002);
    box(feed,steel,0,-.019,.023,.078,.039,.017);
    for(const u of [-.062,.062])disc(blade,dark,u,-.005,.012,.006,.003,quarter);
    motion.push((m,q)=>{
      feed.position.z=.008+.18*q;
      blade.position.y=-.052+(m.slice-2)*.003;
      blade.position.x=.002*Math.sin(100*q);
    });
  }else if(form){
    box(feed,steel,0,-.028,.02,.035,.058,.023,.003);
    const yoke=joint(feed,'Arbor yoke',0,-.048,.017);
    ring(yoke,brass,0,-.017,.018,.039,.005);
    for(const side of [-1,1]){
      const jaw=joint(yoke,'Opposed jaw');
      box(jaw,black,0,-.018,.02,.026,.067,.025,.003);
      for(let i=0;i<4;i++)box(jaw,steel,0,-.042+i*.007,.032,.026,.003,.003);
      motion.push((m,q)=>{jaw.position.x=side*(.076-.04*q);});
    }
    motion.push((m,q)=>{feed.position.z=.007+.097*q;yoke.position.y=-.048+(m.length-2)*.004;});
  }else{
    const disk=joint(feed,'Faceting wheel',0,0,.012);
    disc(disk,black,0,0,0,.073,.025,quarter);
    disc(disk,steel,0,0,.015,.067,.008,quarter);
    disc(disk,band,0,0,.021,.019,.01,quarter);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      box(disk,dark,Math.sin(a)*.044,Math.cos(a)*.044,.02,.004,.037,.002,0,0,0,-a);
    }
    motion.push((m,q,t)=>{
      disk.rotation.z=t*tau*9;
      disk.rotation.y=(m.bevel-2)*.08;
      feed.position.z=.011+.11*q;
      feed.position.y=-.005*q;
    });
  }
  return (m,dt,s)=>{
    knobs(m,dt,s.history?.at(-1));
    const t=m.running[id]?.progress??0;
    const q=Math.sin(t*Math.PI)**2;
    seat.userData.busy=!!m.running[id];
    bed.position.z=.042-.024*q;
    for(const fn of motion)fn(m,q,t);
  };
}

function optics(api,h,p,id){
  const {disc,box,ring,black,dark,steel,brass,skin,band,blue}=h;
  const scope=id==='10-05',x=fixtureX;
  const horizontal=scope?'dx':'x',vertical=scope?'dy':'y';
  legend(h,p,scope?'XY   /   FOCUS':'X  Y  Z    /    DRY');
  const controls=[
    [horizontal,'X','dial',m=>m[horizontal]/(scope?2:7)],
    [vertical,'Y','dial',m=>m[vertical]/(scope?2:7)],
    scope?['focus','FOCUS','dial',m=>m.focus]:['z','Z','dial',m=>m.z*2-4]
  ];
  if(scope)controls.push(['lock','LATCH','lever',m=>m.locked]);
  else controls.push(['fine','FINE','button',m=>m.fine],['home','INDEX','button',()=>false],
    ['lower','LOWER','lever',m=>m.down]);
  const knobs=deck(api,h,p,id,controls);
  const axis=joint(p,'Fixed axis',x,.164,-.126);
  box(axis,steel,0,.137,0,.079,.274,.055,.004);
  for(const u of [-.027,.027]){
    box(axis,black,u,.142,.027,.008,.251,.009);
    disc(axis,steel,u,.126,.036,.005,.229);
  }
  for(let k=0;k<16;k++)box(axis,dark,0,.021+.014*k,.029,.014,.002,.004);
  const platen=joint(p,'Sample table',x,.18,.026);
  box(platen,dark,0,.001,0,.225,.029,.176,.005);
  for(const u of [-.071,.071])disc(platen,steel,u,.009,0,.006,.19,quarter);
  const arm=joint(p,scope?'Objective carrier':'Manipulator tower',x,.344,-.103);
  const slide=joint(platen,'XY registration slide');
  if(scope){
    const seat=dock(api,h,slide,'stg-scope','PHANTOM',0,.058,.025);
    const bridge=joint(arm,'Upright microscope',0,.072,.072);
    box(bridge,skin,0,0,0,.121,.098,.221,.022);
    box(bridge,dark,0,-.041,.079,.11,.016,.082,.008);
    disc(bridge,steel,0,-.064,.081,.059,.027);
    disc(bridge,black,0,-.080,.081,.056,.009);
    disc(bridge,steel,0,-.103,.081,.021,.041);
    ring(bridge,blue,0,-.116,.081,.021,.003);
    disc(bridge,brass,0,-.128,.081,.015,.012);
    const binocular=joint(bridge,'Prisms',0,.067,.039);
    binocular.rotation.x=.62;
    box(binocular,band,0,.006,0,.14,.044,.084,.01);
    for(const side of [-1,1]){
      disc(binocular,dark,.036*side,.056,0,.024,.076);
      for(let i=0;i<5;i++)ring(binocular,steel,.036*side,.049+i*.005,0,.024,.001);
      disc(binocular,black,.036*side,.099,0,.028,.029);
      disc(binocular,blue,.036*side,.115,0,.019,.003);
      ring(binocular,steel,.036*side,.117,0,.02,.001);
    }
    const clamp=joint(slide,'Plate latch',.095,.069,.012);
    disc(clamp,black,0,0,0,.011,.013);
    disc(clamp,steel,0,-.037,0,.007,.068);
    disc(clamp,band,0,.014,0,.014,.018);
    box(clamp,brass,0,.024,0,.024,.002,.003);
    api.control(clamp,'stage:10-05:lock','Swing plate latch',0,.01,0,.045,.046,.045,'lever');
    box(clamp,steel,-.024,0,0,.049,.005,.012,.001);
    box(clamp,brass,-.041,-.003,0,.013,.009,.019,.001);
    return (m,dt)=>{
      knobs(m,dt);
      arm.position.y=nudge(arm.position.y,.344+m.focus*.004,.08*dt);
      slide.position.x=nudge(slide.position.x,m.dx*.002,.11*dt);
      slide.position.z=nudge(slide.position.z,-m.dy*.002,.11*dt);
      const drag=Math.min(1,Math.abs(api.travel('stage:10-05:lock')??0));
      clamp.rotation.y=nudge(clamp.rotation.y,quarter*(m.locked?drag:1-drag),8*dt);
      seat.userData.busy=clamp.rotation.y!==quarter;
    };
  }
  // The manipulator's passive mirror shows the registered specimen without
  // creating a second grippable target. The scale is 2 mm per model tick.
  const mirror=joint(slide,'Registration mirror',0,.019,.034);
  contactDisc(h,mirror);
  const xy=joint(arm,'Cross slide',0,0,.084);
  box(arm,dark,0,.104,.02,.221,.049,.044,.005);
  disc(arm,steel,0,.105,.056,.007,.228,0,0,quarter);
  box(xy,steel,0,.105,.022,.051,.041,.166,.004);
  const zAxis=joint(xy,'Depth drive',0,0,.074);
  disc(zAxis,black,0,.039,0,.019,.169);
  for(let i=0;i<10;i++)ring(zAxis,steel,0,.055+i*.006,0,.019,.0016);
  box(zAxis,band,0,.022,.033,.096,.044,.098,.004);
  const tip=api.slot(zAxis,'stg-head','Probe chuck',0,0,.071);
  ring(zAxis,brass,0,0,.071,.027,.004);
  const sheath=joint(zAxis,'Drive cable');
  for(let i=0;i<9;i++)disc(sheath,dark,0,.124+.006*i,0,.010-.0006*i,.006);
  const lead=joint(zAxis,'Cable loop',0,.166,-.022);
  ring(lead,black,0,0,0,.023,.003,0,quarter);
  return (m,dt,s)=>{
    knobs(m,dt,s.history?.at(-1));
    slide.position.x=m.dx*.002;slide.position.z=-m.dy*.002;mirror.visible=m.locked;
    const goalX=.002*m.x,goalZ=.018-.002*m.y;
    // Rapid alternating commands still have to clear the disc before slewing.
    const aligned=xy.position.x===goalX&&xy.position.z===goalZ;
    const raised=-.020;
    const reach=.05*(.75+.125*(m.formed?.length??2));
    const height=m.down&&aligned?.207+reach-.344+(2-m.z)*.002:raised;
    zAxis.position.y=nudge(zAxis.position.y,height,.17*dt);
    if(zAxis.position.y===raised){
      xy.position.x=nudge(xy.position.x,goalX,.23*dt);
      xy.position.z=nudge(xy.position.z,goalZ,.23*dt);
    }
    tip.userData.busy=zAxis.position.y!==height||m.down||xy.position.x!==goalX||xy.position.z!==goalZ;
  };
}

function electronics(api,h,p,id){
  const {steel,skin,black,band,brass,box,disc,ring,text}=h;
  const capture=id==='10-02';
  const knobs=deck(api,h,p,id,capture?[
    ['rate','STEP','dial',m=>m.rate*2-3],
    ['trigger','TRIGGER','dial',m=>m.trigger*3-3],
    ['save','STORE','button',m=>!!m.capture]
  ]:[
    ['mode','INPUT','dial',m=>m.amps[id].mode*3-3],
    ['gain','GAIN','dial',m=>m.amps[id].gain*2-3],
    ['filter','FILTER','dial',m=>m.amps[id].filter*3-3],
    ['bias','OFFSET','dial',m=>m.amps[id].bias]
  ]);
  box(p,skin,-.155,.455,.017,.204,.182,.045,.009);
  box(p,black,-.155,.455,.039,.186,.158,.005,.005);
  if(!capture){
    const meter=joint(p,'Output meter',-.155,.399,.044);
    for(let i=0;i<21;i++){
      const a=-.75+.075*i;
      box(meter,i<17?steel:h.red,.106*Math.sin(a),.106*Math.cos(a),.001,.002,i%5?.008:.016,.002,0,0,0,-a);
    }
    text(meter,'PEAK',0,.04,.002,.096,.025);
    const needle=joint(meter,'Meter movement',0,.012,.006);
    box(needle,brass,0,.047,0,.003,.098,.002);
    disc(needle,steel,0,0,.003,.01,.008,quarter);
    dock(api,h,p,'stg-'+id,'LINK',-.157,.239,.076,'bus');
    if(id==='10-01')dock(api,h,p,'stg-park','PARK',.116,.239,.076,'bus');
    else{
      const lowNoise=id==='10-03';
      box(p,band,.121,.243,.015,.255,.112,.052,.009);
      text(p,lowNoise?'LOW NOISE':'INVERTING',.121,.25,.042,.216,.033);
      for(let i=0;i<12;i++)box(p,black,.035+i*.015,.215,.042,.008,.013,.003);
    }
    const led=joint(p,'Keyed output indicator',-.047,.245,.029);
    disc(led,h.lamp,0,0,.002,.01,.008,quarter);
    const lens=joint(p,'Bus receiver',-.047,.245,.021);
    ring(lens,steel,0,0,.013,.012,.002,0);
    let peak=0;
    return (m,dt,s,reading)=>{
      knobs(m,dt);
      if(reading){
        peak=reading.peak??0;
        led.visible=!!reading.routed;
      }
      needle.rotation.z=nudge(needle.rotation.z,.75-1.5*peak,dt*6);
    };
  }
  const bars=[];
  for(let i=0;i<12;i++){
    const x=-.232+i*.014;
    const bar=joint(p,'Sample '+i,x,.395,.046);
    box(bar,i<10?h.lamp:brass,0,.05,0,.009,.1,.005);
    bars.push(bar);
  }
  text(p,'DIGITAL',-.155,.516,.045,.139,.024);
  text(p,'BACKPLANE      /      8 BIT',0,.306,.003,.429,.029);
  const leds=amplifiers.map((a,i)=>{
    const x=(i-1)*.164;
    const g=joint(p,'Input '+a,x,.237,.014);
    disc(g,h.lamp,0,0,.009,.012,.012,quarter);
    ring(p,steel,x,.237,.029,.014,.003,0);
    text(p,a,x,.202,.01,.124,.026);
    return g;
  });
  let r;
  return (m,dt,s,reading)=>{
    knobs(m,dt,s.history?.at(-1));
    if(reading){
      r=reading;
      leds.forEach((led,i)=>{led.visible=r.input===amplifiers[i];});
    }
    bars.forEach((bar,i)=>{
      const z=r.valid?Math.abs(r.samples[5*i]):0;
      bar.scale.y=nudge(bar.scale.y,.025+.975*z,4*dt);
    });
  };
}
function mount(api,id){
  const p=api.stations[id],h=palette(id==='16-02'?0x8a9c9d:0xe0e1d8,trim[id]);
  base(h,p,id);
  const draw=display(api,h,p,id);
  const shape=id.startsWith('16-')?isolation:
    ['10-16','10-06','10-08'].includes(id)?finishing:
      ['10-05','10-07'].includes(id)?optics:electronics;
  const move=shape(api,h,p,id);
  h.flush();
  return (s,held,dt)=>{
    if(!p.visible)return;
    const reading=draw(s,held);
    move(s.lab.stage,dt,s,reading);
  };
}
export function build(api){
  const stations=ids.map(id=>mount(api,id));
  return (s,held=[],dt=.016)=>{for(const step of stations)step(s,held,dt);};
}
