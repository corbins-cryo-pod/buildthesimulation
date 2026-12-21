// Front plate and BNC datums in metres, from the 465b, 33622a and connector-
// bench project models. The inclined rests, spare cable docks and mirrored
// displays are teaching accessories. The patch exercise uses channel 1.
import * as T from 'three';
import { hardware, joint, paint } from '../culture/fixtures-geometry.js';
import { readSignal, signalSteps } from './signal.js';

const half = Math.PI/2, pitch = -Math.PI/10;
const gold='#ffc475', sea='#88edcf', white='#fff5dc', ink='#122d31', gray='#adc6c6';
const places={hookA:'Rack A',hookB:'Rack B',parkScope:'Scope rest',parkGen:'Source rest',
  out1:'OUT 1',ch1:'CH 1',ext:'EXT A'};
const digits=(n,d=3)=>n==null||!Number.isFinite(n)?'—':Number(n.toPrecision(d)).toString();
const freq=n=>n==null?'—':n>=1e3?digits(n/1e3)+' kHz':digits(n)+' Hz';
const sweep=n=>n<.1?digits(n*1000)+' µs':digits(n)+' ms';

function writer(c){
  c.textBaseline='middle';
  return function text(label,x,y,size,color=white,max=740,align='left'){
    c.font='bold '+size+'px Arial, sans-serif';
    c.textAlign=align;c.fillStyle=color;c.fillText(label,x,y,max);
  };
}

// Trace geometry follows the actual sample vector. Normalization by the
// measured peak would hide clipping and defeat the instrument's V/div dial.
function waveform(c,s,m,x,y,w,h){
  c.save();
  c.fillStyle='#072a28';c.fillRect(x,y,w,h);
  c.beginPath();c.rect(x,y,w,h);c.clip();
  for(let axis=0;axis<2;axis++){
    for(let i=0;i<=2;i++){
      c.beginPath();
      const step=axis?h/40:w/50,count=axis?40:50;
      for(let j=0;j<=count;j++){
        if((j===count/2?2:j%5===0?1:0)!==i)continue;
        const at=(axis?y:x)+j*step;
        if(axis){c.moveTo(x+(i?0:w*.49),at);c.lineTo(x+w*(i?1:.51),at);}
        else{c.moveTo(at,y+(i?0:h*.488));c.lineTo(at,y+h*(i?1:.512));}
      }
      c.strokeStyle=i===1?'#325953':'#638479';
      c.lineWidth=w/400;c.stroke();
    }
  }
  const mid=y+h/2, gain=h/(8*s.scale);
  if(m.trace.length>1){
    c.beginPath();
    for(let i=0;i<m.trace.length;i++){
      c.lineTo(x+w*i/(m.trace.length-1),mid-gain*m.trace[i]);
    }
    c.lineJoin='round';c.lineWidth=w/66;c.strokeStyle='#3fff9528';c.stroke();
    c.lineWidth=w/140;c.strokeStyle='#4dfe9a9c';c.stroke();
    c.lineWidth=w/285;c.strokeStyle='#bcffda';c.stroke();
  }
  const yy=T.MathUtils.clamp(mid-s.trigger*gain,y+4,y+h-4);
  c.beginPath();c.moveTo(x+w*.967,yy);c.lineTo(x+w,yy-h*.022);c.lineTo(x+w,yy+h*.022);
  c.closePath();c.fillStyle=gold;c.fill();
  c.restore();
}

function monitor(canvas,s,m,generator){
  const c=canvas.getContext('2d'),t=writer(c);
  c.fillStyle=ink;c.fillRect(0,0,768,432);
  c.fillStyle='#214548';c.fillRect(0,0,768,52);
  t(generator?'09-06   /   FUNCTION GENERATOR':'09-05   /   ANALOG OSCILLOSCOPE',18,27,24,white,453);
  t(m.status,750,27,26,m.status==='LIVE'?sea:gold,263,'right');
  waveform(c,s,m,18,68,395,316);
  t('CH 1    '+digits(s.scale)+' V / div     ·     '+sweep(s.sweep)+' / div',18,409,23,sea,399);
  const row=(y,label,value,color=white)=>{
    t(label,439,y,20,gray,304);t(value,439,y+37,36,color,308);
  };
  const termination=m.strip?m.strip.tag+'  ·  '+(m.strip.ohms?digits(m.strip.ohms)+' Ω':'OPEN'):s.load===50?'50 Ω':'1 MΩ';
  if(generator){
    row(83,'SOURCE   /   '+s.wave.toUpperCase(),freq(s.hz),sea);
    row(169,'OPEN CIRCUIT',digits(s.vpp)+' Vpp');
    row(255,'AT CH 1   /   '+termination,m.vpp==null?'—':digits(m.vpp)+' Vpp');
    row(341,'OUTPUT 1',s.output?'Enabled':'Off',s.output?sea:gold);
  }else{
    row(83,'MEASURED FREQUENCY',freq(m.hz),sea);
    row(169,'MEASURED AMPLITUDE',m.vpp==null?'—':digits(m.vpp)+' Vpp');
    row(255,'TRIGGER   /   '+s.slope.toUpperCase(),digits(s.trigger)+' V');
    row(341,m.strip?(m.strip.device?'P1–P2':'STRIP')+'   /   PARALLEL TO '+(s.load===50?'50 Ω':'1 MΩ'):'CH 1 TERMINATION',termination,m.strip||s.load===50?gold:sea);
  }
  canvas.refresh();
}

function rackDisplay(canvas,s,m,held){
  const c=canvas.getContext('2d'),t=writer(c);
  c.fillStyle=ink;c.fillRect(0,0,768,432);
  c.fillStyle='#214548';c.fillRect(0,0,768,60);
  t('16-13    /    BNC CABLE',18,31,30);t(m.status,747,31,27,m.live?sea:gold,290,'right');
  for(const [i,id] of ['plugA','plugB'].entries()){
    const y=122+i*86;
    c.fillStyle=i?sea:gold;c.beginPath();c.arc(57,y,31,0,Math.PI*2);c.fill();
    t(i?'B':'A',57,y,35,ink,54,'center');
    t(held.includes(id)?'In hand':places[s.locations[id]]||'Loose',117,y,39,white,371);
    t('END  '+(i+1),743,y,24,gray,194,'right');
  }
  c.fillStyle='#386164';c.fillRect(19,265,728,2);
  t('09-06   OUT 1    →    09-05   CH 1',22,311,37,sea,725);
  t(m.connected?'Cable seated at both instruments':'Carry one end at a time between stops',22,382,31,white,720);
  canvas.refresh();
}

function nativeDisplay(p,x,y,z,w,h,draw){
  if(typeof document==='undefined')return ()=>{};
  const canvas=document.createElement('canvas');canvas.width=500;canvas.height=Math.round(500*h/w);
  const c=canvas.getContext('2d');
  if(!c)return ()=>{};
  const map=new T.CanvasTexture(canvas);
  map.minFilter=T.LinearFilter;map.generateMipmaps=false;map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}));
  face.position.set(x,y,z);face.name='Native instrument readout';p.add(face);
  return (s,m)=>{draw(c,s,m,canvas.width,canvas.height);map.needsUpdate=true;};
}
function generatorScreen(c,s,m,w,h){
  const t=writer(c);
  c.fillStyle='#152935';c.fillRect(0,0,w,h);
  c.fillStyle='#f1bb52';c.fillRect(0,0,w,44);
  t('1    '+s.wave.toUpperCase(),13,22,30,ink,288);
  t(s.output?'ON':'OFF',w-13,22,30,ink,132,'right');
  t(freq(s.hz),13,97,61,white,w-26);t(digits(s.vpp)+' Vpp',13,163,48,white,w-26);
  t('OPEN CIRCUIT',14,h-25,24,gray,224);
  t(m.connected?'LINKED':'OPEN',w-14,h-25,24,m.connected?sea:gold,205,'right');
}

function hardwareSet(){
  const h=hardware();
  h.black=paint('Phenolic',0x152028,.05,.47);
  h.caseBlue=paint('Blue-grey powder coat',0x436885,.25,.41);
  h.ivory=paint('Linen enamel',0xe3dfc9,.12,.4);
  h.red=paint('Vernier red',0xd24b26,.09,.39);
  h.brass=paint('Contact alloy',0xe5b661,.57,.3);
  h.lamp=paint('Output indicator',0x2d7564,.15,.28,{emissive:0x08251a});
  return h;
}
function bolt(h,p,x,y,z){
  h.disc(p,h.steel,x,y,z,.0027,.0016,half);
  h.box(p,h.dark,x,y,z+.00086,.0038,.00055,.0002,0,0,0,.6);
}
function socket(h,p,x,y,z,color=h.dark){
  h.disc(p,color,x,y,z-.005,.010,.003,half);
  h.disc(p,h.steel,x,y,z-.0029,.0067,.0054,half);
  h.disc(p,h.black,x,y,z-.00031,.0053,.0004,half);
  h.disc(p,h.ivory,x,y,z-.00008,.0037,.0001,half);
  h.disc(p,h.brass,x,y,z,.0015,.0003,half);
  h.ring(p,h.steel,x,y,z,.006,.0007,0);
  h.disc(p,h.steel,x,y,z-.0027,.0011,.0165,0,0,half);
}
function dial(h,api,p,id,label,x,y,z,r,cap){
  const knob=joint(p,label,x,y,z);
  h.disc(p,h.dark,x,y,z,r*1.11,.002,half);
  for(let i=-5;i<=5;i++){
    const a=i*.46;
    h.box(p,h.dark,x+Math.sin(a)*r*1.26,y+Math.cos(a)*r*1.26,z+.001,.0008,.003,.00065,0,0,0,-a);
  }
  h.disc(knob,h.dark,0,0,.009,r,.016,half);
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12;
    h.box(knob,h.dark,Math.sin(a)*r,Math.cos(a)*r,.009,.001,.0015,.013,0,0,0,-a);
  }
  h.disc(knob,cap,0,0,.017,r*.73,.002,half);
  h.box(knob,h.enamel,0,r*.76,.018,.0018,r*.53,.0017);
  h.box(knob,h.enamel,0,r,.009,.0018,.0019,.015);
  const width=Math.max(.034,2.35*r);
  api.control(p,id,label,x,y,z+.010,width,width,.024,'dial');
  return (s,dt)=>{
    const settings=signalSteps[id],i=settings.indexOf(s[id]);
    const angle=2.28-4.56*i/Math.max(1,settings.length-1);
    knob.rotation.z=T.MathUtils.damp(knob.rotation.z,angle,33,dt);
  };
}
function button(h,api,p,id,label,x,y,z,w,hh,color,caption,dims){
  h.box(p,h.black,x,y,z+.0007,w+.003,hh+.003,.002,.001);
  const key=joint(p,label,x,y,z);
  h.box(key,color,0,0,.004,w,hh,.007,.0013);
  h.text(key,caption,0,0,.0076,w*.92,hh*.77,0,color===h.amber?'#e0a34a':'#263b42',color===h.amber?'#1d3439':'#eeeadd');
  api.control(p,id,label,x,y,z+.004,...dims,'button');
  let previous,travel=0;
  return (s,dt)=>{
    if(previous!==undefined&&s[id]!==previous)travel=1;
    previous=s[id];key.position.z=z-.003*travel;
    travel=Math.max(0,travel-8*dt);
  };
}

// The front datum stays above table height for both seated and standing
// reaches. Auxiliary screens are independent of the era-specific displays.
function stand(h,api,root,w,d,label,park){
  const {box,disc,dark,steel,black,caseBlue}=h;
  box(root,dark,0,.013,0,w,.014,d,.005);
  box(root,steel,0,.021,0,w-.004,.003,d-.009);
  for(const j of [-1,1]){
    const x=j*(w/2-.023);
    for(const k of [-1,1])box(root,black,x,.003,k*(d/2-.025),.036,.006,.03,.002);
    box(root,caseBlue,x,.095,d/2-.054,.018,.15,.028,.003);
    box(root,steel,x,.076,d/2-.143,.015,.19,.014,.002,.84);
  }
  const z=d/2-.018;
  box(root,caseBlue,0,.096,z-.012,w-.03,.084,.024,.006);
  box(root,dark,0,.096,z+.0006,w-.04,.067,.002,.001);
  const port=-.079;
  if(park){
    socket(h,root,port,.095,z+.008,h.green);
    api.slot(root,park,'Spare lead rest',port,.095,z+.008);
    h.text(root,'REST',port,.071,z+.002,.046,.013);
    if(park!=='parkScope')h.text(root,label,.025,.099,z+.002,w-.167,.026);
    for(const sign of [-1,1])bolt(h,root,sign*(w/2-.023),.096,z+.002);
  }
  box(root,steel,0,.233,-d/2+.009,.037,.442,.018,.003);
  box(root,steel,0,.48,-d/4,.03,.019,d/2);
  const width=park?.302:.223,face=park?.082:.05;
  box(root,steel,0,.48,(face-.022)*.5,.037,.023,face-.022);
  box(root,dark,0,.48,face-.013,width+.02,width*9/16+.023,.024,.008,-.2);
  const aux=api.screen(root,label,0,.48,face+.001,width,width*9/16,-.2);
  const cradle=joint(root,'Inclined tray',0,.18,d/2-.036);
  cradle.rotation.x=pitch;
  if(park){
    box(cradle,dark,0,-.011,-.033,w-.025,.012,.031,.003);
    for(const sign of [-1,1]){
      const x=sign*(w/2-.023);
      box(root,steel,x,.151,d/2-.055,.022,.037,.031,.003);
      disc(root,steel,x,.161,d/2-.055,.009,.029,0,0,half);
    }
  }
  return {cradle,aux};
}

function generator(api){
  const root=api.stations['09-06'],h=hardwareSet();
  const {box,disc,dark,caseBlue,ivory,amber,text,steel,black}=h;
  const {cradle,aux}=stand(h,api,root,.322,.391,'GENERATOR','parkGen');
  const p=joint(cradle,'33622A',0,0,-.14945);
  const face=.143;
  box(p,steel,0,-.003,0,.272,.006,.309,.003);
  box(p,steel,0,.052,0,.213,.088,.272,.005);
  for(const sign of [-1,1]){
    box(p,dark,0,.052,sign*.13,.261,.104,.031,.011);
    for(let j=-4;j<=4;j++)box(p,black,sign*.1066,.05,j*.009,.001,.055,.004);
  }
  for(let i=0;i<14;i++)box(p,dark,.047,.0961,-.067+i*.006,.057,.0008,.002);
  // Clear the front bumper for the panel recess.
  box(p,ivory,0,.052,face+.0016,.235,.081,.005,.002);
  box(p,dark,-.056,.057,face+.005,.104,.059,.004,.002);
  const lcd=nativeDisplay(p,-.056,.057,.151,.099,.051,generatorScreen);
  for(const sign of [-1,1]){
    bolt(h,p,sign*.112,.087,.148);
    bolt(h,p,sign*.112,.017,.148);
  }
  for(let j=0;j<5;j++)box(p,steel,-.088+j*.017,.019,.15,.012,.007,.006,.001);
  disc(p,h.green,-.102,.019,.151,.004,.004,half);
  const motion=[
    dial(h,api,p,'hz','Frequency',.091,.064,.148,.014,steel),
    dial(h,api,p,'vpp','Amplitude',.045,.064,.148,.012,steel),
    button(h,api,p,'wave','Waveform',.012,.064,.148,.022,.017,dark,'WAVE',[.028,.034,.021]),
    button(h,api,p,'output','Output 1',.010,.022,.148,.033,.015,amber,'OUT 1',[.037,.031,.021])
  ];
  text(p,'Hz',.091,.087,.148,.023,.008);
  text(p,'Vpp',.045,.087,.148,.024,.008);
  text(p,'33622A',-.065,.099,.146,.058,.008);
  text(p,'TRUEFORM',.072,.099,.146,.064,.008);
  for(const [x,label,color] of [[.040,'SYNC',dark],[.069,'OUT 1',amber],[.097,'OUT 2',caseBlue]]){
    socket(h,p,x,.018,.154,color);
    text(p,label,x,.035,.148,.025,.009,0,label==='OUT 1'?'#e5ad49':'#243742',label==='OUT 1'?'#223440':'#fff5df');
  }
  api.slot(p,'out1','OUT 1 · waveform',.069,.018,.154);
  disc(p,h.lamp,.010,.035,.149,.0035,.003,half);
  h.flush();
  return {motion,render(s,m){
    h.lamp.emissive.setHex(s.output?0x35dd84:0x041009);
    monitor(aux,s,m,true);lcd(s,m);
  }};
}

function scope(api){
  const root=api.stations['09-05'],h=hardwareSet();
  const {box,disc,steel,caseBlue,dark,black,ivory,text,amber}=h;
  const {cradle,aux}=stand(h,api,root,.324,.51,'OSCILLOSCOPE','parkScope');
  // Removable teaching accessory wired across CH 1 on the inclined base.
  // The two spring fingers land on the ends of the isolated ten-square strip.
  const dock=joint(root,'Witness load',.066,.091,.254);
  dock.rotation.x=1.32;
  disc(dock,dark,0,-.009,0,.063,.018);
  h.ring(dock,h.green,0,.001,0,.053,.0022);
  api.slot(dock,'shunt',api.device?'P1–P2 · device seat':'CH 1 · film load',0,.001,0);
  // The device insert indexes the top two pads on the 50× die preview.
  const fingers=joint(dock,'Spring contacts');
  const span=api.device?.020:.010,tip=api.device?-.006:.012;
  for(const sign of [-1,1]){
    box(fingers,h.brass,sign*span,.010,(.056+tip)/2,.0019,.0013,.058-tip);
    box(fingers,h.brass,sign*span,.008,tip,.001,.004,.002);
    box(dock,steel,sign*span,.003,.056,.006,.009,.006);
  }
  text(root,api.device?'P1–P2':'FILM',-.019,.104,.241,.050,.019);
  text(root,'CH 1',-.019,.083,.241,.050,.015);
  const p=joint(cradle,'465B',0,0,-.2157),z=.2105;
  box(p,steel,0,-.003,0,.314,.006,.418,.002);
  box(p,caseBlue,0,.0885,0,.292,.137,.407,.006);
  box(p,ivory,0,.087,.207,.287,.136,.007,.002);
  for(const j of [-1,1]){
    for(let i=0;i<14;i++)box(p,dark,j*.089,.1573,-.081+i*.007,.071,.0008,.0028);
    for(const k of [-1,1]){
      box(p,black,j*.116,.01,k*.163,.035,.020,.042,.004);
      bolt(h,p,j*.137,.086+k*.062,z+.0004);
    }
    disc(p,black,j*.151,.089,-.007,.031,.014,0,0,half);
    disc(p,steel,j*.16,.089,-.007,.021,.005,0,0,half);
    box(p,dark,j*.157,.092,-.109,.014,.027,.201,.004);
    for(let i=0;i<12;i++)box(p,dark,j*.146,.108,.052+i*.010,.0008,.048,.004);
  }
  box(p,dark,0,.092,-.213,.326,.03,.017,.005);
  box(p,dark,0,.09,z+.003,.129,.101,.009,.004);
  box(p,steel,0,.09,z+.007,.112,.089,.004,.002);
  box(p,black,0,.09,z+.010,.105,.084,.004,.002);
  const crt=nativeDisplay(p,0,.09,z+.0125,.1,.08,(c,s,m,w,ht)=>waveform(c,s,m,0,0,w,ht));
  for(const j of [-1,1])for(const k of [-1,1])bolt(h,p,j*.060,.090+k*.045,z+.008);
  for(const x of [-.057,-.038,-.019,.053]){
    disc(p,black,x,.029,z+.005,.006,.009,half);
    disc(p,steel,x,.029,z+.010,.004,.001,half);
  }
  text(p,'465B',-.095,.145,z+.0003,.052,.012);
  text(p,'OSCILLOSCOPE',0,.148,z+.0003,.086,.009);
  text(p,'TIME / DIV',.097,.145,z+.0003,.061,.012);
  text(p,'VOLTS / DIV',-.094,.128,z+.0003,.057,.010);
  text(p,'CH 1',-.126,.103,z+.0005,.027,.01,0,'#e6b255','#27333c');
  text(p,'CH 2',-.126,.05,z+.0005,.027,.009);
  text(p,'LEVEL',.093,.077,z+.0003,.034,.009);
  text(p,'EXT A',.13,.05,z+.0004,.029,.009);
  text(p,'50 Ω   /   1 MΩ',-.09,.063,z+.0003,.042,.009);
  for(const [x,y,c] of [[-.126,.085,amber],[-.126,.032,dark],[.136,.033,dark],[.136,.103,dark]]){
    socket(h,p,x,y,.217,c);
  }
  api.slot(p,'ch1','CH 1 · signal input',-.126,.085,.217);
  api.slot(p,'ext','EXT A · trigger only',.136,.033,.217);
  const motion=[
    dial(h,api,p,'scale','Vertical scale',-.09,.101,z,.014,h.red),
    dial(h,api,p,'sweep','Time base',.093,.111,z,.016,h.red),
    dial(h,api,p,'trigger','Trigger level',.094,.052,z,.012,steel),
    button(h,api,p,'slope','Trigger slope',.015,.028,z,.044,.013,dark,'SLOPE',[.046,.027,.023]),
    button(h,api,p,'load','CH 1 termination',-.087,.044,z,.033,.015,amber,'LOAD',[.04,.032,.022])
  ];
  disc(p,h.lamp,.131,.082,z+.001,.0036,.003,half);
  text(p,'TRIG',.131,.071,z+.0003,.022,.008);
  h.flush();
  return {motion,render(s,m){
    fingers.position.y=m.strip?0:.005;
    h.lamp.emissive.setHex(m.locked?0x43c884:0x010605);
    monitor(aux,s,m,false);crt(s,m);
  }};
}

function rack(api){
  const root=api.stations['16-13'],h=hardwareSet();
  const {box,text,dark,steel,disc,ring,black}=h;
  const {aux}=stand(h,api,root,.244,.2635,'PATCH LEAD',null);
  box(root,steel,0,.162,0,.208,.102,.063,.005);
  box(root,dark,0,.224,.014,.238,.12,.104,.007);
  box(root,steel,0,.223,.072,.224,.105,.013,.004);
  box(root,h.caseBlue,0,.221,.079,.212,.094,.005,.002);
  text(root,'16-13     /     COAXIAL LEAD',0,.265,.082,.184,.018);
  text(root,'A',-.066,.194,.082,.043,.020,0,'#e5ac47','#18383b');
  text(root,'B', .066,.194,.082,.043,.020,0,'#53d5bf','#18383b');
  for(const sign of [-1,1]){
    const x=sign*.066;
    socket(h,root,x,.228,.089,sign<0?h.amber:h.green);
    ring(root,steel,x,.228,.083,.017,.0012,0);
    const name=sign<0?'A':'B';
    api.slot(root,'hook'+name,'Cable rest '+name,x,.228,.089);
    for(const j of [-1,1])bolt(h,root,sign*.098,.223+j*.038,.082);
  }
  // Portable cable lives on two parking posts. The fixed monitor and
  // front comparison jacks are accessories, outside the live patch path.
  text(root,'BNC',0,.226,.082,.053,.019);
  text(root,'PARK',0,.195,.082,.046,.012);
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.043;
    text(root,['SMA','BNC','USB','FFC'][j],x,.079,.116,.035,.013);
    if(j===0){
      disc(root,h.brass,x,.108,.12,.005,.01,half);
      disc(root,h.ivory,x,.108,.125,.003,.001,half);
      disc(root,h.brass,x,.108,.126,.001,.001,half);
    }else if(j===1)socket(h,root,x,.108,.123);
    else{
      box(root,steel,x,.108,.117,.024,.011,.01,.001);
      box(root,black,x,.108,.122,.021,.007,.001);
      box(root,h.ivory,x,.109,.123,.018,.002,.001);
      if(j===3)for(let i=0;i<7;i++)box(root,h.brass,x+(i-3)*.0024,.109,.1236,.0012,.002,.0003);
    }
  }
  h.flush();
  return {motion:[],render(s,m,held){rackDisplay(aux,s,m,held);}};
}

export function electronics(api){
  const units=[generator(api),scope(api),rack(api)];
  const motion=units.flatMap(u=>u.motion);
  let last=null,elapsed=0;
  return function update(s,held,dt,strip=null){
    for(const move of motion)move(s,dt);
    elapsed+=dt;
    // Redraw immediately on interaction. Only a free-running trace needs
    // continuing texture uploads when the operator leaves the settings alone.
    if(last?.live&&!last.locked&&elapsed<1/15&&last.key===stamp(s,held,strip))return;
    const m=readSignal(s,held,strip),key=stamp(s,held,strip);
    if(last?.m===m&&last.key===key)return;
    for(const u of units)u.render(s,m,held);
    last={m,key,live:m.live,locked:m.locked};elapsed=0;
  };
}

function stamp(s,held,strip){
  return [s.output,s.wave,s.hz,s.vpp,s.load,s.trigger,s.slope,s.sweep,s.scale,
    s.locations.plugA,s.locations.plugB,strip?.id,strip?.revision,...held].join('/');
}

// Mobile plug, origin at the jack face. The strain relief's last rib aligns
// with the first particle of the flexible cord at local Z = 55 mm.
export function plug(id){
  const h=hardwareSet(),group=joint(null,'Cable end '+id.slice(-1));
  const {disc,box,steel,black,ivory,ring,brass}=h;
  const band=id==='plugA'?h.amber:h.green;
  const cap=joint(group,'Bayonet locking collar');
  ring(cap,steel,0,0,-.004,.0078,.001,0);
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    box(cap,steel,.0079*Math.sin(a),.0079*Math.cos(a),.007,.0013,.0015,.011,0,0,0,-a);
  }
  disc(cap,steel,0,0,.006,.0077,.015,half);
  disc(group,black,0,0,-.00165,.006,.0003,half);
  disc(group,ivory,0,0,-.0019,.0038,.0004,half);
  disc(group,brass,0,0,-.0027,.00087,.004,half);
  for(const sign of [-1,1]){
    box(cap,band,0,sign*.0085,.006,.0025,.001,.009);
    box(cap,steel,sign*.0074,0,-.0016,.0014,.005,.0048);
  }
  disc(group,steel,0,0,.018,.0064,.013,half);
  disc(group,band,0,0,.024,.0071,.008,half);
  // Raised bands distinguish ends independent of color or label resolution.
  for(const z of id==='plugA'?[.024]:[.0224,.0256])
    ring(group,black,0,0,z,.00705,.0007,0);
  disc(group,black,0,0,.031,.0067,.007,half);
  disc(group,black,0,0,.044,.0041,.022,half);
  for(let i=0;i<6;i++)disc(group,black,0,0,.036+i*.0034,.006-i*.0003,.002,half);
  h.flush();
  return {group,update(s,isHeld,dt){
    const seated=['out1','ch1'].includes(s.locations[id])&&!isHeld;
    cap.rotation.z=T.MathUtils.damp(cap.rotation.z,seated?-half:0,23,dt);
  }};
}
