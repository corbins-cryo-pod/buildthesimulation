// Replay adapters for the teaching collection. All free objects are keyed
// memory cartridges. The ornamental mechanisms follow the same animation
// frames as the trace cursor. Only selecting MARK writes to the index.
import {joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {items,ids,tag,dock,viewers,title,cartridge,frames,read} from './gallery.js';

const pi=Math.PI,face=pi/2,turn=2*pi;
const back='#112837',paper='#fff4d8',aqua='#89eada',yellow='#ffbf60',grey='#96b1bb';
const control=(id,op)=>'gallery:'+id+':'+op;
const approach=(v,t,d)=>v+Math.sign(t-v)*Math.min(d,Math.abs(t-v));
const ease=u=>u*u*(3-2*u);
const rack=ids[0],blue='gal-blue',gold='gal-gold';
const hand=(api,id,key)=>Math.min(1,Math.abs(api.travel?.(control(id,key))??0));
const colors={
  '16-07':[0xb5c2c4,0x226f85],'16-08':[0xe0e5e5,0xce8736],
  '07-08':[0xe9e9df,0x246a97],'07-09':[0xdae8e6,0x00887b],
  '07-10':[0xc3cbd4,0x374b8b],'07-12':[0xe9e7d9,0x9b4834],
  '07-15':[0xaea895,0x005473]
};
const legends={
  '16-07':'DRIFT  /  WITNESS','16-08':'HANDLE  /  WITNESS','07-08':'ROTOR  /  INDEX',
  '07-09':'PULSE  /  TRACE','07-10':'EVENT  /  SCATTER','07-12':'CURVE  /  TRACE','07-15':'ORBIT  /  TRACE'
};
function bolt(h,p,x,y,z){
  h.disc(p,h.steel,x,y,z,.004,.002,face);
  h.box(p,h.black,x,y,z+.0015,.005,.0008,.001,0,0,0,.77);
}
function vent(h,p,x,y,z,n=6){
  for(let i=0;i<n;i++){
    h.box(p,h.black,x+.009*i,y,z,.004,.024,.002);
    h.box(p,h.steel,x+.009*i-.002,y,z+.001,.001,.024,.001);
  }
}

export function item(id){
  const h=palette(id===blue?0x277b9e:id===gold?0xc28122:0x62777d,0x0b3754);
  const {box,disc,text,black,steel,skin,brass,glass}=h;
  const group=joint(null,items[id][0]);
  box(group,black,0,.004,0,.110,.008,.093,.004);
  box(group,skin,0,.013,0,.107,.016,.091,.004);
  box(group,black,0,.021,-.009,.091,.002,.042,.002);
  const reels=[-.025,.025].map((x,i)=>{
    const reel=joint(group,i?'Take-up spool':'Supply spool',x,.022,-.009);
    const layer=joint(reel,'Wound tape');
    disc(group,steel,x,.022,-.009,.017,.001);
    disc(layer,black,0,.001,0,.015,.001);
    disc(reel,steel,0,.002,0,.007,.001);
    for(let k=0;k<5;k++){
      const t=k*turn/5;
      box(reel,black,.004*Math.cos(t),.0028,.004*Math.sin(t),.002,.001,.002);
    }
    box(reel,brass,.008,.003,0,.008,.0006,.002);
    for(const z of [-.038,.037])disc(group,black,1.8*x,.021,z,.002,.0018);
    return {reel,layer};
  });
  box(group,glass,0,.026,-.009,.09,.001,.041);
  for(let i=0;i<9;i++)box(group,brass,.008*(i-4),.018,-.046,.005,.006,.005);
  const ink=id===blue?'#176387':id===gold?'#91531e':'#58696e';
  text(group,id==='gal-blank'?'X  /  BLANK':tag(id)+'  /  REPLAY',0,.0218,.028,.082,.021,-face,ink);
  text(group,id==='gal-blank'?'X  ·  BLANK':tag(id)+'  ·  DEMO',0,.012,.046,.079,.016,0,ink);
  const dots=viewers.map((k,i)=>{
    const pin=joint(group,'Bookmark '+k,.0067*(i-3),.022,-.009);
    disc(pin,h.lamp,0,.004,0,.0024,.002);
    return pin;
  });
  h.flush();
  return {group,update(s,held,dt=.016){
    const g=s.lab.gallery;
    for(const [i,key] of viewers.entries())dots[i].visible=!!g.memory[key]?.[tag(id)];
    const deckId=held?null:viewers.find(k=>s.locations[id]===dock(k));
    const deck=deckId&&g.decks[deckId];
    if(!deck?.closed)return;
    const t=g.running[deckId]?.progress??deck.frame/(frames-1);
    // With a uniform tape thickness, occupied area varies linearly with
    // progress. The two radii set different angular speeds for one feed.
    for(const [i,{reel,layer}] of reels.entries()){
      const r=Math.sqrt(.25+.75*(i?t:1-t));
      layer.scale.set(r,1,r);
      const angle=turn*5*(i?r-.5:1-r);
      reel.rotation.y=approach(reel.rotation.y,angle,dt*21);
    }
  }};
}

// Mechanical models occupy an observation window behind the drawer. Drag
// the lit mechanism itself to move the replay head by hand.
function mechanism(api,id,h,p){
  const {box,disc,ring,text,dark,steel,black,brass,skin,lamp,band,enamel,amber,red}=h;
  const window=joint(p,'Model window · '+title[id],-.184,.398,.068);
  const rotor=joint(window,'Replay movement · '+title[id]);
  const gate=joint(window,'Replay pointer · '+title[id]);
  const rotary=id==='07-08'||id==='07-15'||id==='16-07';
  box(window,steel,0,0,-.047,.192,.196,.091,.009);
  box(window,black,0,0,-.002,.180,.186,.008,.006);
  api.control(window,control(id,'head'),rotary?'Turn the replay head':id==='16-08'?'Stroke the replay handle':'Advance the replay head',
    0,0,.034,.159,.168,.062,rotary?'dial':id==='16-08'?'lever':'button');
  for(const x of [-1,1])for(const y of [-1,1])bolt(h,window,x*.082,y*.085,.002);
  if(id==='16-07'){
    disc(window,steel,0,0,.006,.079,.011,face);
    disc(window,enamel,0,0,.013,.072,.004,face);
    ring(window,brass,0,0,.014,.075,.003,0);
    for(let i=0;i<=20;i++){
      const a=(10-i)*.18;
      box(window,i===20?red:dark,-.061*Math.sin(a),.061*Math.cos(a),.016,.002,i%4?.007:.014,.001,0,0,0,a);
    }
    box(rotor,red,0,.026,.020,.004,.067,.002);
    box(gate,band,0,.023,.018,.004,.059,.002);
    disc(window,black,0,0,.023,.011,.009,face);
    disc(window,brass,0,0,.028,.006,.004,face);
    text(window,'DRIFT',0,-.035,.016,.081,.019);
    return (x,y)=>{rotor.rotation.z=1.8-3.6*x;gate.rotation.z=1.8-3.6*y;};
  }
  if(id==='16-08'){
    for(const k of [-1,1]){
      box(window,steel,k*.039,0,.022,.006,.147,.007);
      box(window,skin,k*.039,-.066,.034,.022,.022,.029,.004);
      box(window,steel,k*.043,.053,.016,.016,.026,.022,.003);
    }
    box(window,brass,0,-.048,.027,.020,.057,.027,.004);
    const coil=joint(window,'Return spring',0,-.059,.030);
    for(let i=0;i<9;i++)ring(coil,steel,0,.0062*i,0,.018,.0018);
    box(rotor,band,0,.047,.039,.101,.021,.050,.008);
    box(rotor,skin,0,.061,.040,.056,.009,.044,.003);
    box(rotor,steel,0,.019,.030,.014,.04,.014);
    box(gate,lamp,.065,-.057,.024,.014,.008,.015);
    for(let i=0;i<11;i++)box(window,steel,.065,.058-.0115*i,.013,.012,.002,.004);
    return (x,y,touch)=>{
      const r=touch||x;
      rotor.position.y=-.044*r;coil.scale.y=1.15-.86*r;
      gate.position.y=.114*y;
    };
  }
  if(id==='07-08'){
    disc(window,dark,0,0,.010,.084,.018,face);
    ring(window,steel,0,0,.019,.083,.004,0);
    disc(rotor,steel,0,0,.024,.075,.011,face);
    for(let j=0;j<8;j++){
      const a=j*pi/4,x=.053*Math.sin(a),y=.053*Math.cos(a);
      disc(rotor,dark,x,y,.032,.017,.006,face);
      disc(rotor,j?band:brass,x,y,.037,.012,.005,face);
      if(!j)disc(rotor,lamp,x,y,.041,.007,.004,face);
    }
    disc(rotor,black,0,0,.035,.027,.013,face);
    disc(rotor,brass,0,0,.044,.017,.015,face);
    box(gate,amber,0,.070,.048,.008,.028,.003);
    return (x,y)=>{rotor.rotation.z=-turn*x;gate.position.y=.007*y;};
  }
  if(id==='07-09'){
    for(let i=0;i<17;i++){
      const y=.008*(i-8);
      box(window,h.dark,0,y,.005,.147,.003,.002);
      box(window,steel,0,y,.010,i%4?.012:.029,.002,.002);
    }
    for(const k of [-1,1]){
      box(window,steel,k*.044,0,.011,.006,.15,.012);
      const part=k<0?rotor:gate;
      box(part,k<0?lamp:amber,k*.044,0,.027,.055,.015,.021,.004);
      box(part,enamel,k*.044,0,.039,.045,.003,.002);
    }
    return (x,y)=>{rotor.position.y=(x-.5)*.136;gate.position.y=(y-.5)*.136;};
  }
  if(id==='07-10'){
    for(let j=0;j<9;j++)for(const k of [-1,1])box(window,dark,k<0?0:.016*(j-4),k<0?.016*(j-4):0,.006,k<0?.145:.0018,k<0?.0018:.145,.002);
    box(rotor,lamp,0,0,.014,.003,.145,.005);
    box(gate,brass,0,0,.022,.145,.003,.005);
    const event=joint(window,'Marked replay event');
    ring(event,steel,0,0,.033,.011,.003,0);
    disc(event,amber,0,0,.033,.006,.005,face);
    return (x,y)=>{
      event.position.x=rotor.position.x=.132*(x-.5);
      event.position.y=gate.position.y=.132*(y-.5);
    };
  }
  if(id==='07-12'){
    box(window,band,0,0,.014,.15,.127,.025,.005);
    for(let j=0;j<12;j++)for(let k=0;k<8;k++){
      const x=.011*(j-5.5),y=.012*(k-3.5);
      disc(window,steel,x,y,.028,.0046,.003,face);
      disc(window,black,x,y,.030,.003,.003,face);
    }
    box(rotor,brass,0,0,.036,.003,.124,.003);
    box(gate,lamp,0,0,.039,.149,.003,.003);
    return (x,y,touch,index)=>{rotor.position.x=.011*(index-5.5);gate.position.y=.085*(x-.5);};
  }
  disc(window,dark,0,0,.019,.082,.027,face);
  disc(window,black,0,0,.035,.077,.007,face);
  ring(window,brass,0,0,.039,.076,.003,0);
  ring(window,steel,0,0,.041,.072,.002,0);
  for(let i=0;i<30;i++){
    const a=i*turn/30;
    box(rotor,steel,.065*Math.sin(a),.065*Math.cos(a),.044,.002,.005,.002,0,0,0,-a);
  }
  box(rotor,amber,0,.025,.044,.004,.050,.003);
  disc(window,steel,0,0,.048,.013,.011,face);
  disc(gate,brass,0,0,.052,.012,.006,face);
  disc(gate,lamp,0,0,.057,.007,.005,face);
  return (x,y)=>{
    gate.position.set(.12*(x-.5),.12*(y-.5),0);
    rotor.rotation.z=Math.atan2(.5-x,y-.5);
  };
}

function display(api,h,p,id,x,y,z,w){
  const panel=joint(p,'Replay terminal',x,y,z);
  panel.rotation.x=-.117;
  h.box(panel,h.black,0,0,-.015,w+.025,w*.5625+.026,.029,.008);
  h.box(panel,h.dark,0,0,-.002,w+.010,w*.5625+.010,.003,.002);
  const sheet=api.screen(panel,id+' · recorded demo',0,0,0,w,w*.5625);
  const ctx=sheet.getContext('2d');
  const bar=(x,y,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,d);};
  function write(str,x,y,size,color=paper,width=715,right=false){
    ctx.fillStyle=color;ctx.font='bold '+size+'px Arial, sans-serif';ctx.textAlign=right?'right':'left';
    ctx.textBaseline='middle';ctx.fillText(String(str),x,y,width);
  }
  function line(x1,y1,x2,y2,c){
    const n=Math.ceil(Math.max(Math.abs(x2-x1),Math.abs(y2-y1))/4);
    for(let i=0;i<n;i++)bar(x1-2+(x2-x1)*i/n,y1-2+(y2-y1)*i/n,5,5,c);
  }
  let last;
  return (s,held,trace)=>{
    const g=s.lab.gallery,entry=id===rack?viewers[g.index]:id;
    const memory=g.memory[entry],key=cartridge(s,id,held);
    const stamp=[entry,g.open,key,trace?.frame,trace?.playing,memory?.A?.frame,memory?.B?.frame].join('|');
    if(stamp===last)return;
    last=stamp;
    bar(0,0,768,432,back);bar(0,0,768,64,paper);
    write(id+'   /   '+title[entry],22,34,33,back,388);
    write('DEMO REPLAY',746,34,32,back,302,true);
    if(id===rack){
      write('BOOKMARKS    /    '+entry,24,112,43,aqua);
      for(const [i,edition] of ['A','B'].entries()){
        const y=194+84*i,m=memory?.[edition];
        bar(19,y-34,728,68,'#263d4b');
        write('TAPE '+edition,36,y,37,i?yellow:aqua,181);
        write(m?'F'+String(m.frame).padStart(2,'0')+'     X '+m.x+'    Y '+m.y:'—    No bookmark',231,y,38,paper,490);
      }
      write(g.open?'Take A or B   /   X is blank':'Pull drawer to access tapes',24,380,37,yellow);
    }else if(!trace){
      write(key?'TAPE '+tag(key):'NO TAPE',28,142,66,aqua);
      write(key?'Slide the LATCH handle':'Bring A or B from 16-12',28,233,50);
      write('Synthetic artwork   /   12 frames',28,373,35,yellow);
    }else{
      const {edition,frame,track,x,y,playing}=trace;
      const screenColor=edition==='A'?aqua:yellow;
      write('TAPE '+edition+'    '+(playing?'PLAY':'CUE'),21,102,35,screenColor,305);
      write('F '+String(frame+1).padStart(2,'0')+' / 12',746,102,35,paper,218,true);
      const xy=id==='07-10'||id==='07-15';
      const X=v=>27+4.65*v,Y=v=>327-1.76*v;
      for(let i=0;i<=5;i++){
        bar(X(i*20),145,2,183,'#425662');
        bar(27,Y(i*20),465,2,'#425662');
      }
      if(xy){
        let prev;
        for(const [k,[a,b]] of track.entries()){
          if(id==='07-15'&&prev)line(prev[0],prev[1],X(a),Y(b),grey);
          bar(X(a)-5,Y(b)-5,11,11,k<=frame?screenColor:grey);prev=[X(a),Y(b)];
        }
        bar(X(x)-10,Y(y)-10,20,20,paper);
        bar(X(x)-6,Y(y)-6,12,12,screenColor);
      }else{
        for(const [j,color] of [aqua,yellow].entries()){
          for(let k=1;k<frames;k++)line(X((k-1)*100/11),Y(track[k-1][j]),X(k*100/11),Y(track[k][j]),color);
        }
        const cx=X(frame*100/11);
        bar(cx-1,145,3,192,paper);
        bar(cx-6,Y(x)-6,12,12,aqua);
        bar(cx-6,Y(y)-6,12,12,yellow);
      }
      write('X '+x,538,185,51,aqua,205);write('Y '+y,538,254,51,yellow,205);
      write('GRID 0–99',538,314,32,grey,206);
      const mark=memory?.[edition];
      write('SYNTHETIC    /    '+(mark?'MARKED  F'+mark.frame:'UNMARKED'),22,390,33,paper,724);
    }
    sheet.refresh();
  };
}

function dial(api,h,p,id,op,x,y,z,n){
  const {dark,steel,black,brass,box,disc,text}=h;
  const controlName=op.toUpperCase();
  const g=joint(p,'Index wheel',x,y,z);
  disc(p,black,x,y,z,.047,.009,face);
  disc(p,steel,x,y,z+.004,.043,.006,face);
  for(let i=0;i<n;i++){
    const a=(.5-i/(n-1))*4.83;
    box(p,black,x-.038*Math.sin(a),y+.038*Math.cos(a),z+.008,.002,.007,.001,0,0,0,a);
  }
  disc(g,black,0,0,.024,.031,.036,face);
  for(let i=0;i<24;i++){
    const a=i*turn/24;
    box(g,dark,-.031*Math.sin(a),.031*Math.cos(a),.024,.003,.003,.028,0,0,0,a);
  }
  disc(g,steel,0,0,.042,.029,.004,face);
  disc(g,black,0,0,.045,.023,.003,face);
  box(g,brass,0,.016,.047,.006,.020,.002);
  text(p,controlName,x,y-.061,z+.003,.108,.023);
  api.control(g,control(id,op),'Turn '+op+' wheel',0,0,.022,.076,.076,.056,'dial');
  return index=>{g.rotation.z=(.5-index/(n-1))*4.83;};
}

function chassis(h,p,id){
  const {box,disc,text,steel,band,black,skin,dark}=h;
  for(const x of [-.24,.24])for(const z of [-.15,.15])disc(p,black,x,.008,z,.021,.016);
  box(p,black,0,.027,-.005,.559,.025,.386,.009);
  box(p,skin,0,.076,-.013,.576,.081,.372,.008);
  box(p,steel,0,.105,-.012,.578,.012,.373,.004);
  box(p,skin,0,.307,-.074,.569,.441,.262,.016);
  box(p,band,0,.516,-.063,.575,.036,.277,.009);
  box(p,dark,0,.465,-.195,.526,.090,.036,.005);
  for(const x of [-.269,.269])for(const y of [.06,.507])bolt(h,p,x,y,y>.1?.076:.174);
  text(p,id+'    /    '+(legends[id]??'CARTRIDGE ARCHIVE'),-.079,.516,.076,.354,.032);
  for(let i=0;i<2;i++)vent(h,p,.132+i*.067,.517,.077);
}

function tray(h,p,x,y,z){
  h.box(p,h.steel,x,y-.01,z,.142,.018,.111,.005);
  h.box(p,h.black,x,y-.004,z,.125,.008,.101,.004);
  for(const k of [-1,1]){
    h.box(p,h.dark,x+k*.064,y+.003,z,.012,.014,.093,.002);
    h.box(p,h.brass,x+k*.063,y+.005,z+.028,.013,.011,.014);
  }
}
function archive(api){
  const p=api.stations[rack],h=palette(0xd2d9d3,0x294c53);
  const {box,steel,dark,band,text,black,brass}=h;
  chassis(h,p,rack);
  const draw=display(api,h,p,rack,.056,.389,.105,.334);
  const index=dial(api,h,p,rack,'index',-.181,.413,.108,viewers.length);
  box(p,band,-.181,.38,.079,.144,.20,.062,.006);
  box(p,dark,0,.20,.064,.543,.145,.036,.008);
  box(p,black,0,.192,.088,.531,.107,.016,.005);
  box(p,steel,0,.253,.109,.544,.014,.088,.003);
  for(const x of [-.249,.249])box(p,steel,x,.144,.111,.017,.017,.109);
  const drawer=joint(p,'Cartridge drawer',0,0,.115);
  box(drawer,band,0,.14,0,.473,.030,.132,.006);
  box(drawer,dark,0,.145,.069,.486,.048,.013,.003);
  const bins=Object.entries(items).map(([key,[name,slot]],i)=>{
    const x=.159*(i-1);
    tray(h,drawer,x,.169,0);
    text(drawer,tag(key)+(i===2?'   /   BLANK':'   /   DEMO'),x,.157,.076,.129,.021);
    return api.slot(drawer,slot,name,x,.169,0);
  });
  for(const x of [-.087,.087])box(drawer,steel,x,.132,.084,.013,.016,.032);
  box(drawer,brass,0,.132,.097,.196,.023,.017,.005);
  text(drawer,'ARCHIVE',0,.132,.106,.13,.019);
  api.control(drawer,control(rack,'tray'),'Open or close archive',0,.132,.095,.19,.043,.033,'lever');
  vent(h,p,.157,.067,.175,11);vent(h,p,-.252,.067,.175,11);
  h.flush();
  let stroke=1;
  return (s,held,dt)=>{
    if(!p.visible)return;
    const {open,index:i}=s.lab.gallery;
    const contact=hand(api,rack,'tray');
    const target=open?1-contact*.59:contact*.59;
    stroke=approach(stroke,target,dt*3.6);
    drawer.position.z=.035+.079*ease(stroke);
    for(const node of bins)node.userData.busy=stroke<1;
    index(i);draw(s,held);
  };
}
function viewer(api,id){
  const p=api.stations[id],h=palette(...colors[id]);
  const {box,disc,text,dark,steel,black,amber,green,lamp,band}=h;
  chassis(h,p,id);
  const draw=display(api,h,p,id,.101,.391,.102,.325);
  const head=mechanism(api,id,h,p);
  box(p,dark,.101,.191,.099,.349,.163,.1,.011);
  box(p,steel,.101,.192,.151,.334,.148,.006,.002);
  box(p,dark,.101,.192,.155,.325,.143,.004,.002);
  const wheel=dial(api,h,p,id,'frame',.004,.205,.158,frames);
  const lamps=[];
  for(const [index,op] of ['play','mark'].entries()){
    const x=.113+index*.091;
    const handle=joint(p,'Replay '+op,x,.209,.162);
    box(p,black,x,.209,.163,.085,.063,.012,.003);
    box(handle,index?amber:green,0,0,.016,.078,.052,.022,.003);
    text(handle,op.toUpperCase(),0,0,.0275,.07,.021,0,index?'#9c581b':'#096359');
    api.control(handle,control(id,op),index?'Bookmark replay frame':'Start or rewind replay',0,0,.014,.086,.067,.044);
    const light=joint(p,'Replay lamp · '+op,x,.251,.160);
    box(p,black,x,.251,.160,.065,.013,.007);
    box(light,lamp,0,0,.004,.058,.008,.005);
    lamps.push({handle,light});
  }
  text(p,'DRY   /   REPLAY ONLY',.161,.151,.158,.180,.023);
  vent(h,p,.055,.064,.175,11);
  text(p,'MEMORY',.221,.065,.175,.095,.022);
  const sled=joint(p,'Tape slide',-.182,.145,.132);
  tray(h,sled,0,0,0);
  text(sled,'TAPE',0,-.014,.058,.104,.023);
  box(p,black,-.18,.178,.062,.19,.109,.022,.004);
  for(const k of [-1,1])box(p,steel,-.182+k*.078,.125,.13,.014,.016,.132);
  const slot=api.slot(sled,dock(id),'Tape carrier',0,0,0);
  box(p,dark,-.18,.270,.079,.176,.041,.033,.004);
  text(p,'READ HEAD',-.18,.27,.096,.141,.024);
  const bridge=joint(p,'Tape clamp',-.182,.209,.114);
  box(bridge,band,0,.013,-.053,.133,.017,.021,.003);
  for(const sign of [-1,1]){
    const x=.046*sign;
    box(bridge,steel,x,.013,-.023,.012,.012,.069,.002);
    disc(bridge,steel,x,.009,0,.005,.024);
    disc(bridge,band,x,.001,0,.007,.006);
    disc(p,steel,.056*sign-.182,.204,.061,.004,.083);
  }
  const latch=joint(p,'Slide latch',-.060,.077,.180);
  box(p,black,-.060,.073,.176,.094,.071,.010,.004);
  box(latch,steel,0,0,.004,.055,.018,.027,.003);
  box(latch,h.band,0,0,.022,.102,.027,.017,.004);
  text(latch,'LATCH',0,0,.031,.086,.021);
  api.control(latch,control(id,'latch'),'Lock or release tape',0,0,.018,.111,.043,.046,'lever');
  box(p,band,-.182,.073,.175,.135,.059,.009,.004);
  text(p,id,-.182,.073,.180,.107,.031);
  h.flush();
  let extension=0,vx=.5,vy=.5,index=0,lastMark,time=0;
  return (s,held,dt)=>{
    if(!p.visible)return;
    const g=s.lab.gallery,deck=g.decks[id],trace=read(s,id,held);
    const travel=hand(api,id,'latch');
    const target=deck.closed?1-travel*.69:travel*.69;
    extension=approach(extension,target,dt*3.1);
    const u=ease(extension);
    latch.position.y=.056+u*.037;
    sled.position.z=.133-.047*ease(Math.min(1,extension*1.49));
    bridge.position.y=.208-.036*ease(Math.max(0,extension*2-1));
    slot.userData.busy=extension!==0;
    const sample=trace&&g.memory[id]?.[trace.edition];
    time=sample&&sample!==lastMark ? .16 : Math.max(0,time-dt);
    lastMark=sample;
    lamps[0].handle.position.z=trace?.playing ? .154 : .162;
    lamps[1].handle.position.z=time ? .154 : .162;
    lamps[0].light.visible=!!trace?.playing;lamps[1].light.visible=!!sample;
    const frame=trace?.frame??0;
    wheel(frame);
    vx=approach(vx,(trace?.x??50)/100,dt*4);
    vy=approach(vy,(trace?.y??50)/100,dt*4);
    index=approach(index,frame,dt*28);
    head(vx,vy,hand(api,id,'head'),index);draw(s,held,trace);
  };
}
export function build(api){
  const units=[archive(api),...viewers.map(id=>viewer(api,id))];
  return (s,held=[],dt=.016)=>{for(const draw of units)draw(s,held,dt);};
}
