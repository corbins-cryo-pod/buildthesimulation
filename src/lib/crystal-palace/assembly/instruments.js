// Phase III electrical rack. The exciter and readers share the four-pad
// 09-03 fixture. The other instruments connect through its virtual backplane.
// Front panels, guards and large accessory readouts are Palace adaptations.
import * as T from 'three';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';
import {getChannel,readMeter} from './network.js';

const front=Math.PI/2,tau=Math.PI*2,up=new T.Vector3(0,1,0);
const specs={
  '09-01':['Reference 600+','POTENTIOSTAT',0xecebe0,0x237e90],
  '09-02':['B1500A','SMU ANALYZER',0xd9dcd6,0x237e90],
  '09-03':['2450','SOURCEMETER',0xecebe0,0xad4431],
  '09-04':['MSO64B','OSCILLOSCOPE',0x293d52,0x1a76ac],
  '09-07':['E4980A','LCR METER',0xedeadf,0x466d98],
  '09-08':['N5247B','NETWORK ANALYZER',0x465061,0x983b4d],
  '09-09':['E36313A','DC SUPPLY',0xe7e5dc,0x267d63],
  '09-10':['SR560','PREAMPLIFIER',0x204d75,0x367abc],
  '09-11':['SR860','LOCK-IN',0x1b4368,0x3173a5],
  '09-12':['09-12','TEST CELL',0xecebe0,0x237e90]
};
const ink='#102737',cream='#fff2d7',jade='#8af2ce',amber='#ffca75',faded='#9ebfc9',warn='#ffa187';
export const palette=(frame,trim)=>{
  const h=hardware();
  return {...h,skin:paint('Panel enamel',frame,.19,.36),
    band:paint('Identification strip',trim,.19,.38),
    black:paint('Nitrile',0x14212a,.03,.56),
    red:paint('HI sleeve',0xaf3724,.17,.35),
    brass:paint('Contact gold',0xf6b34f,.67,.28),
    lamp:paint('Ready indicator',0x8ed09f,.11,.36,{emissive:0x167955})};
};
const fixed=(h,p,x,y,z)=>{
  h.disc(p,h.steel,x,y,z,.0032,.002,front);
  h.box(p,h.dark,x,y,z+.001,.004,.0007,.0008,0,0,0,.65);
};
function jack(h,p,x,y,z,color,scale=1){
  h.disc(p,h.black,x,y,z,.013*scale,.004,front);
  h.disc(p,h.steel,x,y,z+.005,.011*scale,.007,front);
  h.ring(p,color,x,y,z+.009,.009*scale,.0018*scale,0);
  h.disc(p,h.dark,x,y,z+.009,.006*scale,.001,front);
  h.disc(p,h.brass,x,y,z+.010,.002*scale,.002,front);
}

// A keyed CH1 head differs from the slender four-pad stylus. The zero of
// each object coincides with the electrical contact, local +Z toward the hand.
export function probe(id){
  const scope=id==='scopeProbe',positive=id==='hi';
  const group=joint(null,scope?'Compensated probe head':positive?'Positive test tip':'Return test tip');
  const h=palette(0xc4c7b7,0x206399);
  const {disc,ring,box,text,steel,black,red,amber,brass}=h;
  const boot=scope?h.band:positive?red:black,accent=scope?amber:positive?red:h.steel;
  if(scope){
    disc(group,steel,0,0,.007,.009,.014,front);
    box(group,steel,0,.009,.006,.004,.004,.009);
    disc(group,black,0,0,.022,.013,.019,front);
    for(let j=0;j<4;j++)ring(group,steel,0,0,.016+.004*j,.0128,.0006,0);
    box(group,boot,0,0,.044,.029,.028,.031,.005);
    text(group,'×10',0,.0143,.044,.022,.012,-front);
    ring(group,amber,0,0,.060,.009,.002,0);
  }else{
    const taper=joint(group,'Spring contact');
    taper.rotation.x=front;
    h.turn(taper,brass,0,0,0,[[0,0],[.0014,.003],[.0014,.015],[.002,.019],[0,.019]],16);
    disc(group,boot,0,0,.023,.0048,.015,front);
    disc(group,black,0,0,.030,.0108,.003,front);
    disc(group,boot,0,0,.048,.008,.036,front);
    for(let j=0;j<8;j++)ring(group,boot,0,0,.034+j*.003,.008,.00065,0);
    ring(group,steel,0,0,.058,.0078,.0006,0);
    ring(group,accent,0,0,.062,.0078,.0012,0);
    text(group,positive?'+':'−',0,0,.0665,.012,.012);
  }
  for(let i=0;i<5;i++)disc(group,boot,0,0,.065+.0036*i,.006-.00065*i,.003,front);
  h.flush();
  return {group,update(){}};
}

// Cord geometry and buffers persist between frames. The service loop hangs
// below the operator deck with both strain relief tangents pinned to the lead.
export function lead(parent,base,tool,color,sign){
  const point=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3(),endpoint=new T.Vector3();
  const count=28,sides=7,geometry=new T.BufferGeometry();
  const surface=new T.Float32BufferAttribute(new Float32Array((count+1)*sides*3),3);
  const normal=new T.Float32BufferAttribute(new Float32Array((count+1)*sides*3),3);
  for(const attr of [surface,normal])attr.setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',surface);geometry.setAttribute('normal',normal);
  const faces=[];
  for(let i=0;i<count;i++)for(let j=0;j<sides;j++){
    const a=i*sides+j,b=i*sides+(j+1)%sides;
    faces.push(a,b,a+sides,b,b+sides,a+sides);
  }
  geometry.setIndex(faces);
  const cord=new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.6,side:T.DoubleSide}));
  parent.add(cord);cord.name='Flexible test lead';cord.frustumCulled=false;
  const control=Array.from({length:7},()=>new T.Vector3());
  const start=new T.CubicBezierCurve3(...control.slice(0,4));
  const finish=new T.CubicBezierCurve3(...control.slice(3));
  const a=new T.Vector3(),b=new T.Vector3(),n=new T.Vector3(),tangent=new T.Vector3();
  const prior=new T.Vector3(),priorEnd=new T.Vector3();
  let bend=0,quiet=false,initialized=false;
  return (dt,held)=>{
    cord.visible=tool.visible;
    if(!cord.visible)return;
    parent.worldToLocal(tool.localToWorld(tip.set(0,0,.08)));
    parent.worldToLocal(tool.localToWorld(endpoint.set(0,0,.12)));
    if(quiet&&prior.distanceToSquared(tip)<1e-10&&priorEnd.distanceToSquared(endpoint)<1e-10)return;
    const delta=initialized?Math.min(.16,prior.distanceTo(tip)):0;
    prior.copy(tip);priorEnd.copy(endpoint);initialized=true;
    bend=Math.min(.048,bend+delta*.28)*Math.exp(-10*dt);
    quiet=bend<.0002&&!held;
    control[0].copy(base);
    control[1].copy(base).add(axis.set(0,0,.098));
    const mid=control[3].set((base.x+tip.x)*.5+sign*.016,-.074-bend,Math.max(.339,tip.z+.02)+bend);
    // Smooth U-bend at the bottom. Tangents stay horizontal even when a
    // hand brings the grip back over its own output terminal.
    axis.set((base.x-tip.x)*.46,0,-.029);
    control[2].copy(mid).add(axis);
    control[4].copy(mid).sub(axis);
    control[5].copy(tip).lerp(endpoint,3.5);control[6].copy(tip);
    a.set(1,0,0);
    for(let i=0;i<=count;i++){
      const path=i<count/2?start:finish,t=i*2/count-(path===finish?1:0);
      path.getPoint(t,point);
      path.getTangent(t,tangent);
      if(Math.abs(a.dot(tangent))>.996){
        if(Math.abs(tangent.y)>.97)a.set(1,0,0);
        else a.copy(up);
      }
      b.crossVectors(tangent,a).normalize();
      a.crossVectors(b,tangent).normalize();
      for(let j=0;j<sides;j++){
        n.copy(a).multiplyScalar(Math.cos(tau*j/sides)).addScaledVector(b,Math.sin(tau*j/sides));
        normal.setXYZ(i*sides+j,n.x,n.y,n.z);
        surface.setXYZ(i*sides+j,point.x+.0028*n.x,point.y+.0028*n.y,point.z+.0028*n.z);
      }
    }
    surface.needsUpdate=normal.needsUpdate=true;
  };
}

const short=v=>Number(v.toPrecision(3)).toString();
const tickAngle=(index,count)=>(.5-index/(count-1))*Math.PI*1.43;
export function controls(api,h,p,id,x,y,z,vertical=false){
  const {dials,key}=getChannel(null,id);
  const {box,disc,dark,black,steel,enamel,amber,text}=h;
  const deck=joint(p,'Instrument controls',x,y,z);
  deck.rotation.x=vertical?-.09:-.32;
  box(deck,steel,0,0,-.036,vertical?.142:.418,vertical?.357:.144,.069,.01);
  box(deck,dark,0,0,-.005,vertical?.135:.410,vertical?.350:.137,.011,.006);
  const dials3d=dials.map((d,i)=>{
    const x=vertical?0:i?.130:-.130,y=vertical?i?.003:.118:.008;
    const grip=joint(deck,d.label,x,y,.004);
    disc(deck,black,x,y,.003,.036,.005,front);
    disc(deck,steel,x,y,.006,.031,.006,front);
    for(let j=0;j<d.count;j++){
      const a=tickAngle(j,d.count);
      box(deck,j===d.index?amber:enamel,x-.040*Math.sin(a),y+.040*Math.cos(a),.001,.002,.006,.001,0,0,0,a);
    }
    disc(grip,black,0,0,.019,.026,.030,front);
    for(let j=0;j<26;j++){
      const a=j*tau/26;
      box(grip,dark,-.0255*Math.sin(a),.0255*Math.cos(a),.021,.0023,.003,.021,0,0,0,a);
    }
    disc(grip,steel,0,0,.035,.025,.004,front);
    disc(grip,black,0,0,.037,.021,.002,front);
    box(grip,amber,0,.015,.039,.004,.016,.002);
    const label=d.label==='Hz'||d.label.endsWith('/div')?d.label:d.label.toUpperCase();
    text(deck,label,x,y-.053,.002,.106,.023);
    api.control(grip,d.id,d.label,0,0,.021,.073,.073,.049,'dial');
    return grip;
  });
  const ky=vertical?-.115:0;
  const cap=joint(deck,'Capture reading',0,ky,.004);
  box(deck,black,0,ky,.004,.093,.057,.010,.005);
  box(cap,h.green,0,0,.011,.085,.051,.025,.005);
  text(cap,key.label,0,0,.024,.077,.026,0,'#116558',cream);
  api.control(cap,key.id,'Store this reading',0,0,.012,.097,.065,.052);
  const light=joint(deck,'Memory occupied',0,ky+.036,.002);
  box(light,h.lamp,0,0,0,.053,.005,.003);
  return (channel,press)=>{
    channel.dials.forEach(({index,count},i)=>{dials3d[i].rotation.z=tickAngle(index,count);});
    light.visible=channel.key.on;
    cap.position.z=.004-.009*press;
  };
}

// Graticule divisions use the solver's actual x units. A zero-span response
// remains measurable at the centre line. Do not interpolate across phase wraps.
function graticule(c,write,q,id,color){
  const scope=id==='09-04',vna=id==='09-08',lockIn=id==='09-11';
  const left=106,right=lockIn?535:734,top=156,bottom=304;
  const points=q.curve;
  if(!points.length){
    write(q.status==='invalid'?q.detail:'No response in range',384,208,38,amber,704,'center');
    if(q.status!=='invalid')write(q.detail,384,276,33,cream,694,'center');
    else{
      const fixture=id==='09-01'||id==='09-12'?'09-12':'09-03';
      write(id==='09-03'?'Use N1–N4 or a matched reference pair':fixture+'   /   SHARED FIXTURE',384,276,29,faded,704,'center');
    }
    return;
  }
  const x0=points[0].x,x1=points.at(-1).x;
  const time=x=>q.xLog?Math.log(x/x0)/Math.log(x1/x0):(x-x0)/(x1-x0);
  const px=x=>left+time(x)*(right-left);
  let min=Infinity,max=-Infinity;
  for(const {y} of points){min=Math.min(min,y);max=Math.max(max,y);}
  // A compensated resistance may differ by a fraction of a machine unit
  // between samples. Give nearly flat responses a stable, legible range.
  const center=(max+min)*.5;
  if(max-min<=Math.max(1e-12,Math.abs(center)*.005)){
    const step=Math.abs(center)>1e-12?Math.abs(center)*.1:1;
    min=center-step;max=center+step;
  }
  if(scope){min=q.yMin;max=q.yMax;}
  if(vna){min=-180;max=180;}
  const py=y=>bottom-(y-min)/(max-min)*(bottom-top);
  const line=(x,y,u,v,shade,width=1)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=width;c.strokeStyle=shade;c.stroke();
  };
  const cols=q.xLog?4:10,rows=scope?8:4;
  for(let i=0;i<=cols;i++){
    const x=left+i*(right-left)/cols;
    line(x,top,x,bottom,'#426070',1.5);
    if(q.xLog&&i<cols)for(let k=2;k<=9;k++){
      const u=x+Math.log10(k)*(right-left)/cols;
      line(u,top,u,bottom,'#203d4a');
    }
  }
  for(let i=0;i<=rows;i++){
    const y=top+i*(bottom-top)/rows;
    line(left,y,right,y,'#426070',1.5);
  }
  if(max>0&&min<0)line(left,py(0),right,py(0),'#7198a3',2);
  if(x1>0&&x0<0)line(px(0),top,px(0),bottom,'#7198a3',2);
  write(short(max),left-10,top,24,faded,87,'right');
  write(short(min),left-10,bottom,24,faded,87,'right');
  write(q.yLabel,left-11,(top+bottom)/2,25,cream,85,'right');
  write(short(x0),left,bottom+19,22,faded,98);
  write(short(x1),right,bottom+19,22,faded,98,'right');
  write(q.xLabel+(q.xLog?'  ·  LOG':''),(left+right)/2,bottom+19,22,cream,230,'center');
  c.beginPath();
  for(let i=0;i<points.length;i++){
    const {x,y}=points[i];
    if(!i||(vna&&Math.abs(y-points[i-1].y)>180))c.moveTo(px(x),py(y));
    else c.lineTo(px(x),py(y));
  }
  c.lineWidth=4;c.strokeStyle=color;c.lineJoin='round';c.stroke();
  if(q.triggerIndex!=null){
    const x=px(points[q.triggerIndex].x);
    line(x-8,top-5,x,top+5,amber,4);line(x,top+5,x+8,top-5,amber,4);
  }
  if(lockIn){
    // The quadrature reader compares one input cycle with the settled
    // reference. One division of this independent polar grid is 1 mV RMS.
    const x=642,y=229,r=67;
    for(const radius of [r/2,r]){
      c.beginPath();c.arc(x,y,radius,0,tau);c.strokeStyle='#426070';c.lineWidth=2;c.stroke();
    }
    line(x-r,y,x+r,y,'#7198a3',2);line(x,y-r,x,y+r,'#7198a3',2);
    line(x,y,x+q.X*r,y-q.Y*r,amber,4);
    c.beginPath();c.arc(x+q.X*r,y-q.Y*r,5,0,tau);c.fillStyle=amber;c.fill();
    write('X',725,y,20,cream,22,'center');write('Y',x+16,157,20,cream,22,'center');
    write('1 mV RMS',x,bottom+19,22,cream,182,'center');
  }
  if(q.xLog||vna){
    // The VNA plot is in MHz. A direct phase marker avoids interpolation
    // at the wrapped ±180 degree boundary.
    const x=px(vna?q.f/1e6:q.f),y=py(q.yLabel==='°'?q.phase:q.mag);
    line(x,top,x,bottom,amber,2);
    c.beginPath();c.arc(x,y,6,0,tau);c.fillStyle=amber;c.fill();
  }
  write(q.detail,384,357,29,q.clipped||q.limited?warn:cream,718,'center');
}

export function display(api,h,p,id,x,y,z,width){
  const [model,name]=specs[id];
  const monitor=joint(p,model+' display',x,y,z);
  monitor.rotation.x=-.10;
  const tall=width*9/16;
  h.box(monitor,h.black,0,0,-.022,width+.025,tall+.025,.042,.008);
  const face=api.screen(monitor,model+' · '+name,0,0,0,width,tall);
  const c=face.getContext('2d');
  function write(str,x,y,size,color=cream,w=736,align='left'){
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font='bold '+size+'px Arial, sans-serif';c.fillText(str,x,y,w);
  }
  const trace=id==='09-04'||id==='09-10'?amber:id==='09-08'||id==='09-11'?'#7ed7ff':jade;
  return (channel,q)=>{
    c.fillStyle='#0a1d28';c.fillRect(0,0,768,432);
    c.fillStyle='#214353';c.fillRect(0,0,768,51);c.fillRect(0,380,768,52);
    write(name,18,27,28,cream,355);
    write(q.fixture??'NO LINK',749,27,28,q.status==='ok'?jade:amber,344,'right');
    write(q.label,19,99,31,faded,256);
    write(q.value,750,100,63,trace,464,'right');
    graticule(c,write,q,id,trace);
    const [a,b]=channel.dials;
    const setting=d=>d.label==='Hz'?'f  '+d.value:d.label.endsWith('/div')?d.value+'/div':d.label+' '+d.value;
    write(setting(a),16,406,25,cream,232);
    write(setting(b),259,406,25,cream,219);
    write(q.saved?'M  '+q.saved.value:'M  —',749,406,25,q.saved?jade:faded,247,'right');
    face.refresh();
  };
}

// Wide source unit with two spring tips and three independent reference
// pairs. Positive and return are interchangeable at every test point.
function fixture(api,h,p,tethers){
  const {box,text,disc,ring,dark,steel,brass,enamel,black,red}=h;
  const reference=joint(p,'Open, short and known load',-.294,.302,.122);
  reference.rotation.x=-.09;
  box(reference,steel,0,0,-.038,.157,.359,.076,.009);
  box(reference,dark,0,0,-.001,.145,.344,.008,.005);
  for(const [i,id,title] of [[0,'open','OPEN'],[1,'short','SHORT'],[2,'load','1 kΩ REF']]){
    const y=.091-i*.105;
    text(reference,title,0,y+.042,.004,.120,.024,0,ink,cream);
    if(id==='load'){
      disc(reference,steel,0,y,.009,.0019,.080,0,0,front);
      disc(reference,enamel,0,y,.009,.007,.046,0,0,front);
      for(const [j,m] of [h.band,black,red,brass].entries())
        disc(reference,m,-.015+j*.0095,y,.009,.0073,.003,0,0,front);
    }
    if(id==='short')box(reference,brass,0,y,.010,.081,.011,.004,.001);
    for(const side of [-1,1]){
      const x=side*.042,num=side===-1?1:2;
      disc(reference,black,x,y,.006,.020,.008,front);
      disc(reference,steel,x,y,.010,.014,.005,front);
      ring(reference,brass,x,y,.014,.009,.002,0);
      disc(reference,black,x,y,.013,.004,.002,front);
      api.slot(reference,id+num,title+' · '+num,x,y,.014);
    }
  }

  const tray=joint(p,'Inclined board nest',0,.130,.163);
  tray.rotation.x=.76;
  box(tray,steel,0,-.015,0,.212,.029,.174,.006);
  box(tray,black,0,-.003,0,.197,.006,.166,.003);
  for(const side of [-1,1]){
    box(tray,dark,.081*side,.006,0,.016,.014,.124,.003);
    box(tray,h.green,.085*side,.012,0,.004,.005,.090,.001);
    box(tray,steel,.051*side,.004,.062,.028,.009,.005,.001);
    for(const s of [-1,1])disc(tray,steel,.081*side,.013,.052*s,.003,.002);
  }
  text(tray,'DOCK  PCB',0,.0006,0,.122,.030,-front,ink,jade);
  text(tray,'09-03   /   DUT',0,.001,.073,.122,.015,-front,ink,cream);
  api.slot(tray,'09-03','Board · four-terminal fixture',0,0,0);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.03;
    text(tray,'N'+(i+1),x,.001,-.071,.025,.017,-front,ink,amber);
    // The pin datum is the plated top surface of the matching PCB land.
    // Fan the grip ends out slightly to clear adjacent probes.
    const seat=api.slot(tray,'tp'+(i+1),'Contact N'+(i+1),x,.00525,-.05);
    seat.rotation.set(-front,(i-1.5)*.10,0);
  }

  box(p,dark,0,.064,.128,.746,.117,.117,.012);
  for(const side of [-1,1]){
    const id=side===-1?'hi':'lo',label=id.toUpperCase();
    const boot=id==='hi'?red:black;
    const holder=joint(p,label+' holster',side*.156,.116,.184);
    holder.rotation.x=-.42;
    box(holder,steel,0,0,-.022,.077,.084,.046,.009);
    disc(holder,black,0,0,.001,.023,.007,front);
    disc(holder,boot,0,0,.006,.016,.011,front);
    ring(holder,steel,0,0,.012,.011,.0015,0);
    disc(holder,dark,0,0,.012,.005,.003,front);
    text(holder,label,0,-.031,.002,.059,.018,0,id==='hi'?'#953829':ink,cream);
    api.slot(holder,'rest'+label,label+' probe rest',0,0,.013);
    const x=side*.279;
    text(p,label+'   /   FORCE',x,.092,.187,.124,.024);
    jack(h,p,x,.052,.188,boot,1.2);
    disc(p,boot,x,.052,.207,.010,.026,front);
    for(let i=0;i<4;i++)disc(p,boot,x,.052,.221+i*.004,.008-i*.001,.003,front);
    tethers.push({id,base:new T.Vector3(x,.052,.234),color:id==='hi'?0xbf402c:0x19212a,side});
  }
}

function scopePanel(api,h,p,tethers){
  const {disc,box,text,dark,steel,amber,black}=h;
  box(p,dark,0,.056,.112,.433,.086,.078,.006);
  // The reference head locks into CH1. A plastic recess on the left
  // holds it clear of the contacts when it is out of circuit.
  for(const side of [-1,1]){
    const live=side===1,x=side*.103;
    text(p,live?'CH 1   /   10×':'PARK',x,.078,.152,.110,.019,0,ink,live?'#ffd770':cream);
    disc(p,black,x,.046,.155,.022,.010,front);
    disc(p,live?steel:h.band,x,.046,.163,.016,.012,front);
    disc(p,dark,x,.046,.169,.010,.001,front);
    box(p,dark,x,.056,.169,.005,.004,.002);
    box(p,live?amber:steel,x,.060,.170,.006,.003,.002);
    api.slot(p,live?'scopeCH1':'scopeRest',live?'CH 1 · keyed 10× input':'Park the probe',x,.046,.169);
  }
  jack(h,p,.186,.052,.152,amber);
  disc(p,black,.186,.052,.173,.008,.027,front);
  tethers.push({id:'scopeProbe',base:new T.Vector3(.186,.052,.186),color:0x233042,side:1});
}

const ports={
  '09-02':['SMU 1','SMU 2'],
  '09-04':['CH 2','CH 3','CH 4'],
  '09-07':['H CUR','H POT','L POT','L CUR'],
  '09-08':['PORT 1','PORT 2'],
  '09-09':['+V','COM','−V'],
  '09-10':['A','B','OUT'],
  '09-11':['A','B','REF','OUT']
};
function housing(h,p,id){
  const [model,title]=specs[id];
  const {skin,band,box,disc,dark,black,steel,text}=h;
  const wide=id==='09-03',w=wide?.756:.455,edge=w/2-.013;
  box(p,dark,0,.255,-.060,w-.012,.485,.256,.020);
  box(p,skin,0,.266,.066,w,.474,.039,.013);
  box(p,band,0,.470,.086,w-.028,.049,.004,.002);
  text(p,model+'   /   '+title,0,.471,.089,wide?.347:.306,.032);
  for(const side of [-1,1]){
    const x=side*edge;
    box(p,black,x,.251,-.061,.025,.49,.238,.007);
    for(let i=0;i<18;i++)box(p,steel,x+side*.013,.403,-.14+i*.008,.002,.092,.0025);
    for(const z of [-.119,.044])disc(p,black,side*(edge-.024),.009,z,.018,.018);
    for(const y of [.052,.476])fixed(h,p,x,y,.087);
  }
  if(wide)return;
  const lamps=[h.amber,h.blue,h.red,h.green];
  const list=ports[id];
  box(p,dark,.176,.333,.087,.067,.208,.004,.003);
  list.forEach((label,i)=>{
    const y=.325+(.5*(list.length-1)-i)*(.193/list.length);
    const color=id==='09-09'?[h.red,h.black,h.blue][i]:id==='09-04'?lamps[i+1]:steel;
    const scale=id==='09-08'?1.43:1;
    jack(h,p,.176,y,.090,color,scale);
    text(p,label,.176,y+.023*scale,.091,.058,.014);
  });
  if(id!=='09-04'){
    box(p,dark,0,.047,.120,.397,.057,.084,.004);
    text(p,'09-03   /   FIXTURE LINK',0,.047,.163,.208,.024);
    for(const side of [-1,1]){
      for(let i=0;i<9;i++)box(p,black,side*(.115+i*.008),.047,.163,.004,.032,.002);
    }
  }
}

function instrument(api,id){
  const p=api.stations[id],wide=id==='09-03',scope=id==='09-04';
  const [, , frame,trim]=specs[id];
  const h=palette(frame,trim),tethers=[];
  housing(h,p,id);
  const turn=controls(api,h,p,id,wide?.293:0,wide?.300:scope?.163:.149,wide?.122:.144,wide);
  const render=display(api,h,p,id,wide?0:-.038,wide?.334:.333,.114,wide?.381:.316);
  if(wide)fixture(api,h,p,tethers);
  if(scope)scopePanel(api,h,p,tethers);
  h.flush();

  let stamp,lastRecord,channel,stroke=0;
  function update(s,held,dt,signal){
    if(!p.visible)return;
    for(const cable of tethers)cable.flex?.(dt,held.includes(cable.id));
    const meter=s.assembly.meters[id];
    const next=signal+'/'+meter.indices.join('/');
    // Acquisition, geometry and upload stay idle between detents. The saved
    // record can change even when the live value is unchanged.
    if(next!==stamp||meter.saved!==lastRecord){
      if(stamp&&meter.saved&&meter.saved!==lastRecord)stroke=1;
      stamp=next;lastRecord=meter.saved;
      channel=getChannel(s,id);
      render(channel,api.readPath?.()??readMeter(s,id,held));
    }
    // Tap controls fire on contact. Model the spring return on the next
    // frames, including repeated captures at identical readings.
    turn(channel,Math.max(stroke,api.travel(channel.key.id)??0));
    stroke=Math.max(0,stroke-dt*8);
  }
  update.ready=items=>{
    for(const t of tethers)t.flex=lead(p,t.base,items.get(t.id).group,t.color,t.side);
  };
  return update;
}

export function instruments(api){
  const meters=Object.keys(specs).filter(id=>api.stations[id]&&id!=='09-01'&&id!=='09-12').map(id=>instrument(api,id));
  const update=(s,held,dt)=>{
    const {hi,lo,board,scopeProbe}=s.locations;
    const signal=[s.assembly.serial,s.assembly.rev,s.locations['rec-probe'],s.lab?.probe?.serial,s.lab?.probe?.rev,s.lab?.probe?.channel,hi,lo,board,scopeProbe,...held].join('/');
    for(const meter of meters)meter(s,held,dt,signal);
  };
  update.ready=items=>meters.forEach(meter=>meter.ready(items));
  return update;
}
