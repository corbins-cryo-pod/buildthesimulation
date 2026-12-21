// Dry calibration line. The disc, stylus and bus coupler are physical props.
// Values in divisions, ticks and normalized signal units describe a synthetic
// electronic phantom. No control represents biological acquisition settings.
export const items={
  'stg-target':['Target plate','stg-section'],
  'stg-tip':['Stylus cartridge','stg-form'],
  'stg-key':['Bus coupler','stg-park']
};
export const leads=[],jacks=[];
export const amplifiers=['10-01','10-03','10-04'];
export const ids=['16-01','16-02','10-16','10-06','10-08','10-05','10-07',...amplifiers,'10-02'];
const seats={
  'stg-section':['stg-target','10-16'],'stg-scope':['stg-target','10-05'],
  'stg-form':['stg-tip','10-06'],'stg-bevel':['stg-tip','10-08'],'stg-head':['stg-tip','10-07'],
  'stg-park':['stg-key','10-01'],...Object.fromEntries(amplifiers.map(id=>['stg-'+id,['stg-key',id]]))
};
export const stations={
  '16-01':'ISOLATION TABLE','16-02':'SHIELD ENCLOSURE','10-16':'PHANTOM SECTIONER',
  '10-06':'TIP FORMER','10-08':'BEVEL STAGE','10-05':'OPTICAL REGISTRATION',
  '10-07':'XYZ MANIPULATOR','10-01':'INPUT AMPLIFIER','10-03':'LOW NOISE AMPLIFIER',
  '10-04':'AUXILIARY AMPLIFIER','10-02':'DIGITIZER'
};
export const pads=[[-16,12],[16,12],[-16,-12],[16,-12]];
const yes=(message,reading)=>reading?{ok:true,message,reading}:{ok:true,message};
const no=message=>({ok:false,message});
const present=(s,name,slot,held)=>s.locations[name]===slot&&!held.includes(name);
export function initial(){
  return {
    level:[-1,1],floating:false,closed:false,ground:false,
    slice:2,length:2,bevel:2,plate:null,formed:null,tip:null,film:null,
    focus:0,dx:0,dy:0,locked:false,x:-16,y:12,z:2,fine:false,down:false,
    amps:Object.fromEntries(amplifiers.map(id=>[id,{mode:0,gain:1,filter:0,bias:0}])),
    rate:1,trigger:0,capture:null,running:{}
  };
}
export function access(s,itemId,slot,held=[],leaving=false){
  const m=s.lab.stage,key=seats[slot];
  if(!Object.hasOwn(seats,slot)||key[0]!==itemId)return no('Use the matching fixture');
  if(m.running[key[1]])return no('Wait for travel to finish');
  if(slot==='stg-scope'&&m.locked)return no('Release the plate latch first');
  if(slot==='stg-head'&&m.down)return no('Retract the probe first');
  if(!leaving){
    if(slot==='stg-scope'&&!m.plate)return no('Section the phantom at 10-16');
    if(slot==='stg-bevel'&&!m.formed)return no('Form the stylus at 10-06');
    if(slot==='stg-head'&&!m.tip)return no('Finish the tip at 10-08');
  }
  return yes(leaving?'Released':'Docked');
}

// The origin of the calibrated plate is offset in integral ticks. Keeping
// positions as integers makes a series of reversed fine moves drift-free.
export function contact(s){
  const m=s.lab.stage;
  let best=Infinity,site=0;
  for(const [i,[x,y]] of pads.entries()){
    const d=Math.hypot(x+m.dx-m.x,y+m.dy-m.y);
    if(d<best){best=d;site=i;}
  }
  const linked=m.locked&&m.down&&m.tip&&m.plate;
  const pressure= Math.max(0,1-.48*Math.abs(m.z-2));
  const quality=linked?Math.max(0,1-best/6)*m.tip.finish*pressure:0;
  return {site,error:best,quality};
}

export const modes=['REF','PROBE','ZERO'];
export const gains=[.5,1,2,4],strides=[1,2,4,8];
const cycles={
  '10-16':['stg-target','stg-section',1.65],'10-06':['stg-tip','stg-form',1.46],
  '10-08':['stg-tip','stg-bevel',1.43]
};
const fineLimits={
  '16-01':{roll:[-4,4],pitch:[-4,4]},'10-05':{focus:[-4,4],dx:[-8,8],dy:[-8,8]},
  '10-07':{x:[-32,32],y:[-32,32],z:[0,4]},
  '10-06':{length:[1,4]},'10-16':{slice:[1,4]},'10-08':{bevel:[1,4]}
};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function operate(s,control,dir=1,held=[]){
  const [group,id,k,...rest]=control.split(':'),{stage:m,links}=s.lab;
  const step=dir<0?-1:1;
  if(group!=='stage'||!ids.includes(id)||rest.length)return no('Unknown control');
  if(m.running[id]){
    if(k!=='abort')return no('Cycle in motion');
    delete m.running[id];return yes('Cycle stopped · part unchanged');
  }
  if(k==='run'&&Object.hasOwn(cycles,id)){
    const [item,slot,duration]=cycles[id];
    if(!present(s,item,slot,held))return no('Seat the part first');
    m.running[id]={duration,progress:0};
    if(id==='10-16'){
      const film=links.film;
      m.running[id].film=film&&film.nm>0?{nm:film.nm,serial:film.serial}:null;
    }
    return yes('Dry fixture in motion');
  }
  if(k==='abort')return no('No active travel');
  if(k==='float'&&id==='16-01'){
    if(!m.floating&&m.level.some(n=>n!==0))return no('Center bubble with both screws');
    links.isolated=m.floating=!m.floating;
    return yes(m.floating?'Suspended · motion attenuated':'Table resting on stops');
  }
  if(id==='16-02'&&(k==='door'||k==='bond')){
    const field=k==='door'?'closed':'ground';
    m[field]=!m[field];links.shield=m.ground&&m.closed;
    return yes(links.shield?'Shield connected':'Shield open');
  }
  if(id==='10-05'&&k==='lock'){
    if(m.down)return no('Retract at 10-07 first');
    if(!present(s,'stg-target','stg-scope',held))return no('Seat the reference plate');
    if(!m.locked&&m.focus!==0)return no('Focus the four contact edges');
    m.locked=!m.locked;
    return yes(m.locked?'Registration locked · advance':'Plate released');
  }
  if(id==='10-07'){
    if(k==='fine'){m.fine=!m.fine;return yes(m.fine?'Fine · 1 tick':'Coarse · 4 ticks');}
    if(k==='lower'){
      if(!m.down&&!m.locked)return no('Register the plate at 10-05');
      if(!present(s,'stg-tip','stg-head',held))return no('Fit the finished probe first');
      m.down=!m.down;links.probe=contact(s).quality;
      return yes(!m.down?'Probe retracted':links.probe?'Contact P'+(contact(s).site+1):'Off contact · retract and translate');
    }
    if(k==='home'){
      if(m.down)return no('Raise before homing');
      m.x=pads[links.source][0]+m.dx;m.y=pads[links.source][1]+m.dy;m.z=2;
      return yes('Centered on source '+(links.source+1));
    }
  }
  if(Object.hasOwn(fineLimits[id]??{},k)){
    if(id==='10-05'&&m.locked)return no('Release registration to move');
    if(id==='10-07'&&m.down&&k!=='z')return no('Retract before translating');
    if(id==='16-01'&&m.floating)return no('Lower the isolators first');
    const table=id==='16-01',a=table?m.level:m,b=table?(k==='pitch'?1:0):k;
    const inc=id==='10-07'&&k!=='z'&&!m.fine?4:1;
    const next=clamp(a[b]+inc*step,...fineLimits[id][k]);
    if(next===a[b])return no('End of travel');
    a[b]=next;
    if(m.down&&k==='z')links.probe=contact(s).quality;
    return yes(k.toUpperCase()+' · '+next);
  }
  if(amplifiers.includes(id)){
    const a=m.amps[id];
    if(k==='mode'){a.mode=(a.mode+3+step)%3;return yes(modes[a.mode]);}
    if(k==='gain'){a.gain=(a.gain+4+step)%4;return yes('Gain ×'+gains[a.gain]);}
    if(k==='filter'){a.filter=(a.filter+3+step)%3;return yes('Smoothing '+a.filter);}
    if(k==='bias'){a.bias=clamp(a.bias+step,-4,4);return yes('Offset '+a.bias);}
  }
  if(id==='10-02'){
    if(k==='rate'){m.rate=(m.rate+4+step)%4;return yes('Step ×'+strides[m.rate]);}
    if(k==='trigger'){m.trigger=(m.trigger+3+step)%3;return yes(['Free','Rising','Falling'][m.trigger]);}
    if(k==='save'){
      const r=readStage(s,id,held);
      if(!r.valid)return no(r.reason);
      r.value=r.rms.toFixed(3)+' FS rms';
      m.capture=r;
      return yes('Recorded · '+r.input+' · '+r.samples.length+' points',r);
    }
  }
  return no('Control unavailable');
}
export function complete(s,id){
  const m=s.lab.stage;
  if(!m.running[id])return;
  if(id==='10-16'){m.plate={slice:m.slice};m.film=m.running[id].film;}
  if(id==='10-06'){m.formed={length:m.length};m.tip=null;}
  if(id==='10-08'){
    m.tip={bevel:m.bevel,finish:1-.1*Math.abs(m.formed.length-2)-.15*Math.abs(m.bevel-2)};
  }
}

// Generate a repeatable signal entirely from discrete physical switch positions.
// The internal reference is independent of plate, stylus, trim and model noise.
// The digitizer uses the keyed amplifier's output and a separate quantizer.
const tau=Math.PI*2;
export function readStage(s,id,held=[]){
  const {stage:m,links}=s.lab;
  const bus=amplifiers.find(k=>present(s,'stg-key','stg-'+k,held));
  const adc=id==='10-02',input=adc?bus:id;
  const fail=reason=>({valid:false,input:input??null,reason,samples:[]});
  if(!amplifiers.includes(input))return fail('Insert bus coupler at an amplifier');
  const a=m.amps[input],live=a.mode===1;
  const {site,quality}=contact(s);
  if(live&&!quality)return fail('Probe off pad · check 10-07');
  const metal=m.film?.nm??200;
  const strength=live?quality*(links.source===site?1:.12)*Math.min(1.6,metal/200)*2/m.plate.slice:1;
  const stride=adc?strides[m.rate]:1,samples=[];
  // Low-noise and auxiliary inputs have different equivalent front ends.
  const efficiency=input==='10-03'?.35:input==='10-04'?.7:1;
  const polarity=input==='10-04'?-1:1;
  const alpha=[1,.42,.13][a.filter];
  let filtered=0,clipped=false,trigger=0;
  // Reserve a full record after any crossing accepted in the trigger window.
  const count=adc?64:256,window=adc&&m.trigger?128:0;
  for(let i=-64;i<=window+(count-1)*stride;i++){
    const t=i*tau/64;
    const pulse=Math.exp(-((Math.sin(t/2)*5)**2))-.37*Math.exp(-((Math.sin((t-.76)/2)*4)**2));
    const hum=(links.shield?.002:.064)*Math.sin(t*.75);
    const vibration=(links.isolated?.003:.043)*Math.sin(t*.25);
    const raw=live?strength*pulse+efficiency*(hum+vibration+.014*Math.cos(t*11)):a.mode===0?.5*Math.sin(t):0;
    filtered+=alpha*(raw-filtered);
    const v=gains[a.gain]*polarity*filtered+.1*a.bias;
    if(i<0)continue;
    const volts=clamp(v,-1,1);
    samples.push(volts);
    if(!trigger&&i>0&&i<=window){
      const prev=samples[i-1];
      if(m.trigger===1?prev<0&&volts>=0:prev>0&&volts<=0)trigger=i;
    }
  }
  if(adc&&m.trigger&&!trigger)return fail('No crossing · use FREE');
  const out=Array.from({length:count},(_,i)=>{
    const sample=samples[trigger+i*stride];
    if(Math.abs(sample)>=1)clipped=true;
    return adc?Math.round(sample*127)/127:sample;
  });
  const rms=Math.sqrt(out.reduce((a,x)=>a+x*x,0)/count);
  return {valid:true,input,routed:input===bus,mode:modes[a.mode],scale:gains[a.gain],offset:a.bias,filter:a.filter,
    site:live?site:null,source:live?links.source:null,quality:live?quality:null,film:live?m.film:null,
    trigger:adc?m.trigger:0,stride,clipped,rms,peak:Math.max(...out.map(Math.abs)),samples:out};
}

export function hint(s,id,held=[]){
  const {stage:m,links}=s.lab;
  if(m.running[id])return 'In motion · '+Math.round(m.running[id].progress*100)+'%';
  if(id==='16-01')return m.floating?'Float engaged · proceed to shield':'Center bubble and engage float';
  if(id==='16-02')return links.shield?'Shield connected':'Shut door and engage ground strap';
  if(id==='10-16')return m.plate?'Take plate to scope · stop 6':'Section the dry plate';
  if(id==='10-06')return m.formed?'Bring cartridge to bevel stage':'Pull lever to form test stylus';
  if(id==='10-08')return m.tip?'Take stylus to head · stop 7':'Seat cartridge and run';
  if(id==='10-05')return m.locked?'Plate locked · go to XYZ':'Center plate, focus and latch';
  if(id==='10-07')return m.down?'Retract to move XY or adjust Z':'Seat tip, index source and lower';
  if(id==='10-02')return 'Set sample step and trigger · save';
  return present(s,'stg-key','stg-'+id,held)?'Select PROBE or REF · digitize at 11':'Dock bus coupler from 10-01';
}
