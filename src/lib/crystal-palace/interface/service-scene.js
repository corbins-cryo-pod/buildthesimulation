// Removable bench fixtures in local metres. Each moving fixture owns its
// seats, controls and labels so a travel stop never leaves the hitbox behind.
import * as T from 'three';
import {joint,paint,hardware} from '../culture/fixtures-geometry.js';
import {at,items,balance,supply,energy,span,grams} from './service.js';

const half=Math.PI/2,tau=2*Math.PI,side=[-1,1];
const paper='#f7f1d7',green='#8af4cc',amber='#ffcc75',warn='#ff8e75';
const slide=(pose,to,rate)=>pose+Math.sign(to-pose)*Math.min(Math.abs(to-pose),rate);
const smooth=t=>t*t*(3-2*t);
const label=id=>items[id]?.[0]??'Empty';

function kit(){
  const h=hardware();
  const {box,disc,dark,steel}=h;
  const black=paint('Soft rubber',0x152322,.07,.68);
  const body=paint('Ivory enamel',0xe8dfc7,.23,.35);
  const brass=paint('Anodized brass',0xd99a45,.56,.29);
  const red=paint('Oxide red',0xb5442e,.12,.4);
  const teal=paint('Marine enamel',0x26696c,.18,.32);
  const light=paint('Warm strip',0xffdf92,.17,.25,{emissive:0xffbf67,emissiveIntensity:.7});
  const screw=(p,x,y,z)=>{
    disc(p,steel,x,y,z,.004,.002,half);
    box(p,dark,x,y,z+.0012,.005,.001,.0006,0,0,0,.54);
  };
  const rib=(p,x,y,z,n,w=.06)=>{
    for(let i=0;i<n;i++)box(p,black,x,y+.012*i,z,w,.005,.002);
  };
  return {...h,black,body,brass,red,teal,light,screw,rib};
}

export function item(id){
  const h=kit(),{box,disc,ring,turn,dark,steel,brass,black,teal,red,body,light}=h;
  const group=joint(null,items[id][0]);
  let update=()=>{};
  if(id==='svc-tray'){
    // A shallow folded tray. The 108 mm outside dimension includes the lip.
    box(group,steel,0,.002,0,.108,.004,.087,.002);
    for(const k of side){
      box(group,steel,k*.052,.013,0,.004,.024,.087,.0015);
      box(group,steel,0,.012,k*.041,.102,.020,.005,.0015);
      box(group,teal,k*.038,.022,.041,.019,.004,.006);
    }
    for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++)
      disc(group,dark,i*.016,.0041,j*.012,.003,.0004);
    box(group,brass,0,.013,.044,.031,.012,.002);
  }else if(id==='svc-puck'){
    disc(group,black,0,.002,0,.040,.004);
    disc(group,steel,0,.016,0,.042,.026);
    disc(group,teal,0,.029,0,.039,.003);
    ring(group,brass,0,.031,0,.035,.0012);
    disc(group,brass,0,.034,0,.008,.008);
    box(group,body,0,.031,.021,.004,.001,.022);
    disc(group,red,0,.032,.031,.004,.001);
  }else if(id==='svc-ref'){
    turn(group,brass,0,0,0,[[0,0],[.026,0],[.028,.002],[.028,.032],[.023,.036],
      [.011,.036],[.009,.042],[.010,.046],[.016,.049],[.016,.055],[.012,.057],[0,.057]]);
    for(const y of [.004,.031,.053])ring(group,steel,0,y,0,y===.053?.016:.028,.00085);
    disc(group,dark,0,.057,0,.006,.0008);
  }else if(id==='svc-card'){
    box(group,dark,0,.004,0,.1,.008,.076,.003);
    box(group,teal,0,.008,0,.094,.001,.068);
    for(let j=-3;j<=3;j++)box(group,brass,j*.011,.009,-.026,.007,.001,.014);
    const lamps=Array.from({length:8},(_,i)=>{
      const x=(i-3.5)*.0105;
      box(group,black,x,.009,.018,.009,.002,.016);
      const part=joint(group,'Lot credit '+(i+1),x,.011,.018);
      box(part,light,0,0,0,.007,.001,.012);
      return part;
    });
    update=s=>lamps.forEach((v,i)=>{v.visible=i<s.lab.service.credits;});
  }else{
    disc(group,steel,0,0,.012,.009,.024,half);
    disc(group,teal,0,0,.035,.012,.034,half);
    for(let i=0;i<5;i++)ring(group,i===0?brass:black,0,0,.025+i*.006,.012,.0012,0);
    for(let j=0;j<4;j++)disc(group,black,0,0,.055+j*.005,.009-j*.001,.005,half);
    box(group,body,0,.012,.037,.004,.002,.017);
  }
  h.flush();
  return {group,update};
}

// The live instrument display is also the world-space magnifier source.
// Quantize animated graphics to keep uploads independent of the XR frame rate.
function monitor(api,h,p,id,title,x,y,z,w){
  const frame=joint(p,title+' bezel',x,y,z);
  frame.rotation.x=-.09;
  const size=w*.5625;
  h.box(frame,h.dark,0,0,-.019,w+.035,size+.035,.036,.009);
  h.box(frame,h.black,0,0,-.002,w+.009,size+.009,.005,.002);
  for(const k of side)h.screw(frame,k*(w*.5+.010),0,.0003);
  const canvas=api.screen(frame,id+' · '+title,0,0,.002,w,size);
  const g=canvas.getContext('2d');
  function write(str,x,y,font,color=paper,width=708){
    g.font='bold '+font+'px Arial';g.fillStyle=color;g.textBaseline='middle';g.textAlign='left';
    g.fillText(str,x,y,width);
  }
  function fill(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
  let stamp='';
  return (value,secondary,note,fraction,color=green,labels=null)=>{
    const level=Math.round(100*Math.min(1,Math.max(0,fraction)));
    const key=[value,secondary,note,level,color,labels].join('/');
    if(stamp===key)return;
    stamp=key;fill(0,0,768,432,'#102631');
    fill(0,0,768,68,paper);
    write(id+'     /     '+title,25,36,37,'#102631',611);
    write('SIM',667,37,31,'#954517',88);
    write(value,23,140,77,color);
    write(secondary,25,223,40);
    for(let i=0;i<40;i++){
      fill(26+18*i,278,14,i%5===0?33:24,i*2.5<level?color:'#2f4d57');
    }
    if(labels)write(labels,25,337,31,'#b6c6bd');
    write(note,24,labels?390:377,38,amber);
    canvas.refresh();
  };
}

function foundation(h,p,w=.575,d=.38,m=h.body){
  const {box,disc,steel,black}=h;
  for(const k of side)for(const j of side){
    disc(p,black,k*(w/2-.052),.011,j*(d/2-.046),.022,.022);
    disc(p,steel,k*(w/2-.052),.019,j*(d/2-.046),.021,.01);
  }
  box(p,m,0,.051,0,w,.062,d,.01);
  box(p,steel,0,.082,0,w-.012,.005,d-.012,.002);
  for(const k of side)h.screw(p,k*(w/2-.018),.052,d/2+.0005);
}

function pad(api,h,p,id,name,x,y,z,w=.132){
  h.box(p,h.dark,x,y-.006,z,w,.012,.118,.005);
  h.box(p,h.steel,x,y-.0006,z,w-.01,.002,.11,.001);
  if(!id.startsWith('svc-file-'))h.text(p,name,x,y-.004,z+.06,w-.01,.021);
  return api.slot(p,id,name,x,y+.001,z);
}

function key(api,h,p,id,verb,title,x,y,z,m=h.teal,w=.094){
  const name='service:'+id+':'+verb;
  h.box(p,h.black,x,y,z,w+.009,.045,.012,.005);
  const cap=joint(p,title+' key',x,y,z+.012);
  h.box(cap,m,0,0,0,w,.040,.017,.004);
  h.text(cap,title,0,0,.009,w-.008,.028,0,m===h.red?'#8e3c2c':'#145153');
  api.control(cap,name,title,0,0,.007,w+.004,.051,.025);
  // Button events are instantaneous. Rebound independently of the hand so
  // even a short trigger tap produces a visible mechanical stroke.
  let seen=0,rebound=0;
  return (s,dt)=>{
    const e=s.history?.at(-1);
    rebound=e?.seq!==seen&&e?.control===name?1:Math.max(0,rebound-dt*7);
    seen=e?.seq;
    cap.position.z=z+.012-.007*smooth(rebound);
  };
}

function knob(api,h,p,id,verb,title,x,y,z){
  const name='service:'+id+':'+verb;
  const r=joint(p,title+' handwheel',x,y,z);
  h.disc(p,h.dark,x,y,z,.053,.006,half);
  for(let j=0;j<24;j++){
    const a=j*tau/24;
    h.box(p,j%6?h.steel:h.brass,x-.048*Math.sin(a),y+.048*Math.cos(a),z+.004,.0015,j%6?.006:.010,.002,0,0,0,a);
  }
  h.disc(r,h.steel,0,0,.018,.037,.031,half);
  h.disc(r,h.teal,0,0,.034,.032,.003,half);
  for(let j=0;j<24;j++){
    const a=j*tau/24;
    h.box(r,h.dark,.037*Math.sin(a),.037*Math.cos(a),.018,.002,.003,.026,0,0,0,-a);
  }
  h.box(r,h.brass,0,.021,.037,.005,.028,.003);
  h.text(p,title,x,y-.067,z+.002,.122,.023);
  api.control(r,name,title,0,0,.020,.085,.085,.048,'dial');
  return angle=>{r.rotation.z=angle;};
}

function lever(api,h,p,id,verb,label,x,y,z,raised=false){
  const name='service:'+id+':'+verb;
  h.box(p,h.dark,x,y,z,.112,.121,.019,.005);
  h.box(p,h.black,x,y,z+.010,.024,.095,.005);
  const pivot=joint(p,label+' pivot',x,y,z+.008);
  h.disc(pivot,h.steel,0,0,.035,.007,.07,half);
  h.box(pivot,h.teal,0,0,.071,.105,.032,.026,.006);
  h.text(pivot,label,0,0,.085,.095,.025);
  api.control(pivot,name,label,0,0,.068,.114,.055,.044,'lever');
  // Move from the current detent toward the opposite one. An aborted
  // stroke springs back. Carriage and collider share this continuous pose.
  let t=+raised;
  return (on,dt,locked=false)=>{
    const travel=locked?0:Math.abs(api.travel(name)??0);
    t=slide(t,on?1-travel:travel,dt*3.5);
    const position=smooth(t);
    pivot.rotation.x=.53-position*1.06;
    return position;
  };
}
function panel(h,p,x,w,y=.29,z=.131){
  h.box(p,h.body,x,.084+y/2,z-.107,w,y,.214,.008);
  for(const k of side)h.screw(p,x+k*(w/2-.013),.099,z+.001);
}
function stand(h,p,x){
  h.box(p,h.steel,x,.242,-.134,.058,.326,.052,.005);
  h.box(p,h.dark,x,.394,-.102,.042,.042,.080,.004);
}
function archive(api,h,p,id){
  const {box,disc,text,dark,steel,body,brass,teal,light}=h;
  foundation(h,p,.578,.38,teal);
  box(p,body,0,.210,-.13,.574,.253,.116,.007);
  for(const k of side)box(p,body,-.083+k*.187,.163,.023,.021,.167,.245);
  box(p,steel,-.083,.226,.021,.366,.014,.234);
  for(const k of side)box(p,dark,-.083+k*.148,.098,.046,.021,.026,.232,.002);
  const drawer=joint(p,'Archive drawer',-.083,.118,0);
  box(drawer,dark,0,.003,0,.35,.015,.17,.003);
  box(drawer,teal,0,.014,.085,.352,.033,.013,.003);
  box(drawer,steel,0,.017,.098,.114,.013,.02,.003);
  for(const k of side){
    box(drawer,steel,k*.164,.02,0,.008,.022,.155);
    box(drawer,steel,k*.078,.013,0,.124,.016,.106);
  }
  const a=pad(api,h,drawer,'svc-file-a','FILE A',-.078,.032,0);
  const b=pad(api,h,drawer,'svc-file-b','FILE B',.078,.032,0);
  for(const k of side)text(drawer,k===1?'B':'A',.114*k,.016,.092,.039,.023);
  box(p,dark,.209,.186,.014,.145,.202,.235,.006);
  const handle=lever(api,h,p,id,'drawer','DRAWER',.209,.21,.132,true);
  const keyLamp=key(api,h,p,id,'lamp','LAMP',.209,.118,.132);
  for(const k of side)box(p,brass,-.082+.156*k,.275,-.04,.018,.126,.018);
  box(p,dark,-.082,.305,.047,.347,.031,.085,.007);
  const beam=joint(p,'Task lamp',-.082,.295,.047);
  box(beam,light,0,0,.03,.324,.009,.03);
  const patch=paint('Warm pool',0xf6cf6d,0,1,{transparent:true,opacity:.26,depthWrite:false});
  box(beam,patch,0,-.058,-.003,.34,.001,.18);
  for(let i=0;i<5;i++)disc(beam,light,(i-2)*.054,0,.044,.004,.004,half);
  box(p,teal,.110,.385,-.128,.335,.18,.102,.008);
  const display=monitor(api,h,p,id,'ARCHIVE',.105,.419,-.058,.293);
  return (s,held,dt)=>{
    const d=s.lab.service;
    const travel=handle(d.drawer,dt,held.some(k=>s.locations[k]?.startsWith('svc-file-')));
    drawer.position.z=-.03+.127*travel;
    a.userData.busy=b.userData.busy=travel!==+d.drawer;
    keyLamp(s,dt);beam.visible=d.lamp;
    const one=at(s,'svc-file-a',held),two=at(s,'svc-file-b',held);
    display(d.drawer?'Drawer open':'Latched','A · '+label(one)+'    B · '+label(two),
      d.lamp?'Task light on':'Task light off',(.5*!!one+.5*!!two));
  };
}

function gauge(api,h,p,id){
  const {box,disc,text,dark,steel,brass,teal}=h;
  foundation(h,p);
  stand(h,p,-.077);
  const display=monitor(api,h,p,id,'BENCH GAUGE',-.092,.388,-.027,.335);
  panel(h,p,.177,.189,.313);
  const turn=knob(api,h,p,id,'jaw','JAW',.176,.305,.134);
  const release=key(api,h,p,id,'open','RELEASE',.176,.19,.134);
  const mark=key(api,h,p,id,'mark','MARK',.176,.123,.134);
  const x=-.108;
  box(p,dark,x,.126,.040,.303,.081,.201,.006);
  for(const k of side)box(p,steel,x,.169,.044+k*.058,.290,.011,.015);
  disc(p,brass,x,.156,.145,.008,.26,0,0,half);
  api.slot(p,'svc-gauge','Measurement nest',x,.175,.044);
  const jaws=side.map(k=>{
    const jaw=joint(p,'Contact jaw '+k,x,.175,.044);
    box(jaw,steel,k*.008,.015,0,.016,.041,.14,.002);
    box(jaw,teal,k*.025,-.012,.073,.039,.036,.032,.003);
    box(jaw,brass,0,-.013,.091,.002,.027,.0018);
    return jaw;
  });
  for(let j=-20;j<=20;j++)box(p,steel,x+j*.006,.135,.142,.001,j%5?.007:.015,.001);
  text(p,'CONTACT  /  mm',x,.103,.143,.190,.026);
  return (s,held,dt)=>{
    const d=s.lab.service,part=at(s,'svc-gauge',held),width=span(part),touch=width===d.gap;
    jaws.forEach((q,i)=>{q.position.x=x+side[i]*d.gap*.0005;});
    turn((d.gap-120)*.155);release(s,dt);mark(s,dt);
    display(d.gap+' mm',label(part)+'    '+(touch?'Contact':part?'Jaw clear':''),
      !part?'Place A or B':d.fit?'Logged · release for transfer':touch?'Mark the width':'Turn the handwheel',(120-d.gap)/40,touch?green:amber);
  };
}

function weigh(api,h,p,id){
  const {box,disc,ring,text,dark,steel,brass,glass,teal}=h;
  foundation(h,p,.577,.394,dark);
  box(p,teal,-.076,.226,-.111,.386,.285,.088,.009);
  box(p,glass,-.076,.208,-.060,.372,.231,.005);
  for(const k of side){
    box(p,glass,-.076+k*.176,.208,.047,.005,.231,.219);
    box(p,steel,-.076+k*.176,.208,-.057,.009,.231,.009);
  }
  box(p,glass,-.076,.324,.047,.352,.006,.219);
  const beam=joint(p,'Balance pan',-.076,.128,.056);
  box(beam,steel,0,0,0,.319,.01,.154,.004);
  disc(p,dark,-.076,.101,.056,.061,.032);
  disc(p,brass,-.076,.117,.056,.053,.006);
  pad(api,h,beam,'svc-pan','LOAD',-.073,.014,0);
  pad(api,h,beam,'svc-check','CHECK',.073,.014,0);
  pad(api,h,p,'svc-cradle','10 g',.19,.113,.052);
  ring(p,brass,.19,.116,.052,.039,.002);
  text(p,'10.000 g',.193,.170,-.062,.120,.034);
  box(p,dark,.19,.179,-.080,.15,.074,.033,.004);
  const keys=['tare','log','clear'].map((v,i)=>key(api,h,p,id,v,v.toUpperCase(),(i-1)*.143,.051,.197,i===2?h.red:teal,.105));
  box(p,dark,-.076,.242,-.087,.262,.326,.048,.005);
  box(p,dark,-.071,.405,-.061,.27,.113,.066,.004);
  const display=monitor(api,h,p,id,'BALANCE',-.071,.421,-.012,.330);
  h.rib(p,.193,.243,-.054,6,.093);
  box(p,dark,.193,.27,-.07,.126,.09,.03,.004);
  let offset=0;
  return (s,held,dt)=>{
    const q=balance(s,held),d=s.lab.service;
    offset=slide(offset,q.gross*.000000083,dt*.074);beam.position.y=.128-offset;
    keys.forEach(f=>f(s,dt));
    display(q.over?'OVER':grams(q.net),'Tare '+grams(d.tare)+'     Gross '+grams(q.gross),
      q.over?'Remove a load':q.standard?'Reference seated':'Seat the standard on CHECK',
      q.gross/100000,q.over?warn:green,d.weight?'Stored   '+grams(d.weight.net):'Gross capacity   100.000 g');
  };
}

// One pinned flex hose. A sequence of tangent-aligned tubes forms a single
// instanced draw call. Shaft and curved lead share the same +Z exit vector.
function jumper(parent,plug,h){
  const root=new T.Vector3(-.214,.212,.185),tail=new T.Vector3(-.214,.179,.344);
  const bend=new T.Vector3(),end=new T.Vector3(),last=new T.Vector3(),lastBend=new T.Vector3();
  const curve=new T.CubicBezierCurve3(root,tail,bend,end);
  const count=28,shape=new T.CylinderGeometry(.006,.006,1,9,1,true);
  const hose=new T.InstancedMesh(shape,h.black,count);
  hose.frustumCulled=false;hose.name='Jumper hose';parent.add(hose);
  hose.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const segment=new T.Object3D(),up=new T.Vector3(0,1,0),dir=new T.Vector3();
  const prev=new T.Vector3(),next=new T.Vector3();
  return ()=>{
    hose.visible=plug.visible;
    if(!hose.visible)return;
    parent.worldToLocal(plug.localToWorld(end.set(0,0,.075)));
    parent.worldToLocal(plug.localToWorld(bend.set(0,0,.25)));
    bend.y-=.21;
    if(last.distanceToSquared(end)<1e-10&&lastBend.distanceToSquared(bend)<1e-10)return;
    last.copy(end);lastBend.copy(bend);
    prev.copy(root);
    for(let j=0;j<count;j++){
      curve.getPoint((j+1)/count,next);
      dir.subVectors(next,prev);
      segment.scale.y=dir.length()+.0014;
      segment.position.lerpVectors(prev,next,.5);
      segment.quaternion.setFromUnitVectors(up,dir.normalize());
      segment.updateMatrix();hose.setMatrixAt(j,segment.matrix);
      prev.copy(next);
    }
    hose.instanceMatrix.needsUpdate=true;
  };
}

function manifold(api,h,p,id){
  const {box,disc,ring,steel,brass,dark,body,teal,black,red,text}=h;
  foundation(h,p,.571,.366,dark);
  box(p,teal,0,.189,-.027,.545,.212,.301,.009);
  box(p,body,0,.190,.128,.534,.191,.009,.004);
  box(p,body,-.146,.370,-.025,.222,.247,.194,.007);
  disc(p,dark,-.146,.393,.083,.090,.027,half);
  disc(p,steel,-.146,.393,.098,.083,.007,half);
  disc(p,body,-.146,.393,.102,.075,.004,half);
  text(p,'LINK',-.146,.355,.106,.063,.023);
  for(let j=0;j<=16;j++){
    const angle=1.94-j*.2425;
    box(p,j>11?teal:j<4?red:dark,-.146-.063*Math.sin(angle),.393+.063*Math.cos(angle),.105,
      .0025,j%4?.008:.014,.001,0,0,0,angle);
  }
  const pointer=joint(p,'Line indicator',-.146,.393,.108);
  box(pointer,red,0,.026,0,.005,.077,.002);
  disc(pointer,dark,0,0,.002,.009,.005,half);
  box(p,dark,.117,.383,.007,.287,.178,.100,.006);
  const show=monitor(api,h,p,id,'SERVICE',.117,.393,.071,.25);
  for(const [x,slot,title] of [[-.214,'','OUT'],[-.087,'svc-bus','BUS'],[.036,'svc-park','PARK']]){
    disc(p,black,x,.212,.138,.034,.011,half);
    disc(p,brass,x,.212,.148,.025,.015,half);
    disc(p,dark,x,.212,.154,.017,.006,half);
    ring(p,slot==='svc-park'?steel:teal,x,.212,.160,.019,.003,0);
    text(p,title,x,.150,.136,.091,.025);
    if(slot)api.slot(p,slot,'Jumper · '+title,x,.212,.156);
    else disc(p,black,x,.212,.171,.011,.030,half);
  }
  const master=lever(api,h,p,id,'switch','LINE',.188,.194,.134,true);
  text(p,'16-04    /    16-10    /    06-08',-.087,.111,.135,.308,.021);
  let animate,needle=1;
  const run=(s,held,dt)=>{
    const d=s.lab.service,live=supply(s,held);
    master(d.master,dt,!!s.lab.print?.running?.['06-08']);animate?.();
    needle=slide(needle,+live,dt*4);
    pointer.rotation.z=1.94-3.88*smooth(needle);
    show(live?'Online':'Isolated','04 ledger    10 cage    06-08',
      !d.master?'Lift line switch':live?'3 registered stations':'Seat jumper at BUS',live?1:0,live?green:amber);
  };
  run.ready=all=>{animate=jumper(p,all.get('svc-link').group,h);};
  return run;
}

function ledger(api,h,p,id){
  const {box,text,brass,dark,body,teal,light}=h;
  foundation(h,p,.557,.346,teal);
  box(p,body,0,.273,-.116,.527,.383,.107,.008);
  const display=monitor(api,h,p,id,'LOT LEDGER',-.090,.338,-.040,.297);
  pad(api,h,p,'svc-wallet','LOT 27',-.181,.109,.073);
  pad(api,h,p,'svc-scan','READER',-.025,.109,.073);
  for(const k of side)box(p,teal,-.025+k*.057,.117,.073,.007,.023,.112,.002);
  for(let j=-3;j<=3;j++)box(p,brass,-.025+j*.011,.113,.047,.007,.004,.013);
  const bars=[];
  box(p,dark,.169,.337,-.025,.157,.225,.083,.007);
  for(let i=0;i<8;i++){
    box(p,teal,.169,.258+i*.017,.018,.12,.012,.003);
    const bar=joint(p,'Credit lamp '+i,.169,.258+i*.017,.020);
    box(bar,light,0,0,0,.116,.010,.002);
    bars.push(bar);
  }
  text(p,'CARD',.169,.416,.018,.096,.022);
  panel(h,p,.167,.181,.165,.128);
  const issue=key(api,h,p,id,'token','ISSUE',.167,.196,.130,teal,.128);
  const refund=key(api,h,p,id,'refund','RETURN',.167,.126,.130,dark,.128);
  h.rib(p,-.092,.129,-.061,6,.271);
  return (s,held,dt)=>{
    const d=s.lab.service,on=supply(s,held),here=at(s,'svc-scan',held);
    issue(s,dt);refund(s,dt);
    bars.forEach((b,i)=>{b.visible=on&&!!here&&i<d.credits;});
    display(on?here?d.credits+' / 8':'No card':'Offline','Lot 27    ·    Bank '+d.bank+' / 16',
      !on?'Check 16-14':here?'Transfer a test credit':'Move lot card to READER',
      here&&on?d.credits/8:0,on?green:amber,'DIGITAL CREDITS    /    DRY WITNESS');
  };
}

function slideGauge(api,h,p,id){
  const {box,disc,ring,text,steel,dark,body,teal,brass}=h;
  foundation(h,p,.574,.383);
  const x=-.10;
  box(p,body,x,.259,-.094,.345,.346,.165,.010);
  disc(p,dark,x,.254,.006,.148,.041,half);
  disc(p,steel,x,.254,.027,.136,.011,half);
  disc(p,dark,x,.254,.034,.116,.006,half);
  ring(p,brass,x,.254,.038,.109,.0035,0);
  for(let j=0;j<12;j++){
    const a=j*tau/12;
    h.screw(p,x+.128*Math.sin(a),.254+.128*Math.cos(a),.034);
  }
  // A metal gauge just outside the housing accepts one empty carrier.
  // No heating or chamber cycle is represented by the external slide.
  box(p,teal,x,.211,.040,.193,.065,.007);
  box(p,h.black,x,.209,.046,.118,.037,.005);
  for(const k of side){
    box(p,steel,x+k*.066,.209,.082,.014,.047,.072,.002);
    box(p,steel,x+k*.087,.154,.082,.013,.136,.051,.002);
    box(p,dark,x+k*.048,.157,.114,.013,.013,.142,.003);
    box(p,steel,x+k*.048,.124,.136,.018,.078,.039,.002);
    box(p,steel,x+k*.048,.171,.092,.013,.014,.079,.002);
  }
  text(p,'118  /  DRY FIT',x,.294,.043,.157,.024);
  const slidePart=joint(p,'External fit carriage',x,.179,.162);
  box(slidePart,steel,0,.005,0,.116,.012,.103,.003);
  box(slidePart,teal,0,-.012,.044,.138,.024,.012,.003);
  text(slidePart,'TRAY A',0,-.012,.051,.086,.020);
  const slot=api.slot(slidePart,'svc-rail','Fit carrier A',0,.011,0);
  panel(h,p,.179,.178,.35,.085);
  const display=monitor(api,h,p,id,'CARRIER FIT',.171,.365,.107,.197);
  const shift=lever(api,h,p,id,'slide','SLIDE',.174,.196,.114);
  return (s,held,dt)=>{
    const d=s.lab.service,seated=at(s,'svc-rail',held);
    const phase=shift(d.shuttle,dt,held.some(k=>s.locations[k]==='svc-rail'));
    slidePart.position.z=.162-.055*phase;
    slot.userData.busy=phase!==+d.shuttle;
    display(d.checked?'5 mm / side':seated?'Ready':'Open',seated?'Tray A    108 mm':'Empty fit gauge',
      d.shuttle?'Withdraw the slide':seated?'Move slide inward':'Bring tray A',phase);
  };
}

function rotary(api,h,p,id){
  const {box,disc,ring,text,dark,steel,body,brass,teal}=h;
  foundation(h,p,.567,.362,teal);
  const x=-.115;
  box(p,body,x,.132,.011,.266,.092,.284,.014);
  disc(p,dark,x,.181,.011,.119,.017);
  disc(p,steel,x,.193,.011,.116,.010);
  ring(p,dark,x,.198,.011,.102,.002);
  for(let j=0;j<16;j++){
    const a=j*tau/16;
    box(p,dark,x-.090*Math.sin(a),.199,.011+.09*Math.cos(a),.002,.001,.011,0,-a);
  }
  const rim=joint(p,'Thermal witness',x,.2,.011);
  const band=paint('Thermal overlay',0x175455,.44,.4);
  disc(rim,band,0,.002,0,.075,.004);
  ring(rim,brass,0,.003,0,.067,.0017);
  box(rim,body,0,.005,.056,.008,.002,.02);
  const slot=api.slot(rim,'svc-disc','Rotary puck B',0,.004,0);
  text(p,'ROTARY WITNESS',x,.137,.155,.204,.031);
  stand(h,p,x);
  const display=monitor(api,h,p,id,'THERMAL MODEL',x,.40,-.027,.300);
  panel(h,p,.161,.202,.288,.139);
  const dial=knob(api,h,p,id,'level','DRIVE',.158,.294,.142);
  const go=key(api,h,p,id,'start','SWEEP',.158,.181,.142);
  const stop=key(api,h,p,id,'stop','STOP',.158,.114,.142,h.red);
  const cool=new T.Color(0x145968),warm=new T.Color(0xff6d31);
  return (s,held,dt)=>{
    const d=s.lab.service,q=d.running[id],here=at(s,'svc-disc',held);
    const heat=energy(d);
    // An integral number of turns with smooth entry and exit.
    rim.rotation.y=-tau*d.power*smooth(q?.progress??0);
    band.color.lerpColors(cool,warm,heat);slot.userData.busy=!!q;
    dial((2-d.power)*.74);go(s,dt);stop(s,dt);
    display((100*heat).toFixed(0)+' %','Drive '+d.power+'    /    '+(q?'In sweep':'Idle'),
      !here?'Bring puck B':q?'Stop to discard sweep':d.power?'Press SWEEP':'Sweep to recover',heat,heat>.75?amber:green,'NORMALIZED ENERGY');
  };
}

function cageComparator(api,h,p,id){
  const {box,disc,text,steel,dark,teal,brass,black}=h;
  foundation(h,p,.57,.392,steel);
  const x=-.111;
  box(p,dark,x,.145,.028,.290,.112,.246,.009);
  box(p,black,x,.202,.028,.257,.006,.212,.004);
  for(const k of side){
    box(p,steel,x+.134*k,.154,.028,.020,.116,.228,.003);
    box(p,steel,x,.154,.028+k*.113,.253,.116,.018,.002);
    disc(p,steel,x+k*.100,.227,-.061,.008,.228);
  }
  text(p,'DRY CLEARANCE',x,.146,.153,.20,.028);
  const cage=joint(p,'Moving cage',x,.274,.028);
  for(let j=-5;j<=5;j++)box(cage,steel,.012*j,0,0,.002,.004,.109);
  for(const k of side){
    box(cage,teal,0,.007,k*.057,.172,.016,.009);
    box(cage,brass,k*.062,.015,0,.006,.033,.119);
    box(cage,steel,k*.096,.018,-.060,.020,.034,.018);
  }
  const slot=api.slot(cage,'svc-cage','Dry cage',0,.003,0);
  const eye=joint(p,'Clearance probe',x,.234,.133);
  box(eye,brass,0,0,0,.022,.037,.017,.003);
  box(eye,h.light,0,0,.01,.009,.016,.003);
  panel(h,p,.17,.202,.257,.115);
  box(p,dark,.154,.377,.039,.196,.151,.137,.006);
  const display=monitor(api,h,p,id,'DRY CAGE',.128,.411,.128,.277);
  const handle=lever(api,h,p,id,'cage','LIFT',.113,.179,.119,true);
  const start=key(api,h,p,id,'read','SCAN',.218,.221,.119,teal,.077);
  const stop=key(api,h,p,id,'stop','STOP',.218,.135,.119,h.red,.077);
  return (s,held,dt)=>{
    const d=s.lab.service,part=at(s,'svc-cage',held),q=d.running[id];
    const on=supply(s,held);
    start(s,dt);stop(s,dt);
    const up=handle(!d.down,dt,!!q||held.some(k=>s.locations[k]==='svc-cage'));
    cage.position.y=.208+.066*up;
    slot.userData.busy=up!==Number(!d.down)||!!q;
    eye.position.x=x-.059+.118*smooth(q?.progress??0);
    const last=d.report,matches=part&&last?.part===part;
    display(!on?'Offline':q?'Scanning':matches?last.clearance!=null?last.clearance+' mm / side':'Stopped':'Ready',
      label(part)+'     /     '+(d.down?'Lowered':'Raised'),
      !on?'Restore service at 16-14':!part?'Fit A or B':!d.down?'Lower the cage':q?'Checking fit':'Press SCAN',
      q?.progress??(matches&&last.clearance!=null?1:0),!on?amber:green);
  };
}

export function build(api){
  const groups=[
    ['16-15',archive],['16-03',gauge],['16-06',weigh],['16-14',manifold],
    ['16-04',ledger],['16-05',slideGauge],['16-09',rotary],['16-10',cageComparator]
  ];
  // Pair the instrument atlases without ever exceeding 32 legends per page.
  let h;
  const scenes=groups.map(([id,builder],i)=>{
    if(i%2===0)h=kit();
    const station=api.stations[id];
    const draw=builder(api,h,station,id);
    h.flush();
    return {station,draw};
  });
  const update=(s,held=[],dt=.016)=>{
    for(const {station,draw} of scenes)if(station.visible)draw(s,held,dt);
  };
  update.ready=all=>scenes.forEach(({draw})=>draw.ready?.(all));
  return update;
}
