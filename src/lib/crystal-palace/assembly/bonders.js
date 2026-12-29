// Operator assemblies from public/equipment/08-{01,03,06}/build-model.py
// and 08-02/geometry-source.mjs. The shortened stands, targeting keypads,
// screens and 50× package fixtures are adaptations for hand tracking.
// Machine coordinates are metres. +Z faces the operator, +Y is up.
import * as T from 'three';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';
import {wirePath} from './die.js';

const half=Math.PI/2;
const ink='#0b2631',ivory='#fff6e4',mint='#80f5cc',gold='#ffc161',warning='#ff907f',grey='#9bb6be';
const clamp=v=>Math.min(1,Math.max(0,v));
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
const span=(v,a,b)=>clamp((v-a)/(b-a));
const side=i=>i%2?1:-1,end=i=>i>1?1:-1;

function cable(g,mat,points,r=.003){
  const line=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
  const lead=new T.Mesh(new T.TubeGeometry(line,24,r,7),mat);
  g.add(lead);return lead;
}
function dial(api,h,g,x,id,label,n){
  const {box,steel,dark,enamel,disc,text}=h;
  const shaft=joint(g,label,x,.007,.003);
  disc(g,steel,x,.007,.002,.039,.006,half);
  disc(shaft,dark,0,0,.016,.030,.031,half);
  disc(shaft,steel,0,0,.032,.025,.003,half);
  disc(shaft,dark,0,0,.034,.022,.002,half);
  box(shaft,enamel,0,.014,.035,.004,.017,.002);
  for(let i=0;i<20;i++){
    const a=i*Math.PI/10;
    box(shaft,steel,.030*Math.sin(a),.030*Math.cos(a),.017,.002,.001,.023,0,0,0,-a);
  }
  const angle=i=>1.61*(i/(n-1)-.5);
  for(let i=0;i<n;i++){
    const a=angle(i);
    box(g,enamel,x+.044*Math.sin(a),.007+.044*Math.cos(a),.001,.002,.008,.002,0,0,0,-a);
  }
  text(g,label,x,-.051,.001,.095,.024);
  api.control(shaft,id,label,0,0,.018,.074,.074,.045,'dial');
  return i=>{shaft.rotation.z=-angle(i);};
}
function key(api,h,g,x,y,id,label,help,mat,bg){
  const cap=joint(g,help,x,y,.007);
  h.box(g,h.steel,x,y,.003,.074,.058,.006,.005);
  h.box(cap,mat,0,0,.007,.067,.051,.018,.005);
  h.text(cap,label,0,0,.0164,.064,.026,0,bg);
  api.control(cap,id,help,0,0,.007,.077,.064,.035);
  return pressed=>{cap.position.z=pressed?-.003:.007;};
}
function controls(api,h,g,id){
  const {box,disc,turn,steel,dark,green,amber,enamel,text}=h;
  const pull=id==='08-06',auto=id==='08-03';
  const bank=joint(g,'Switch bank',0,0,.090);
  const clear=key(api,h,bank,-.269,.473,'abort:'+id,'STOP','Stop cycle',h.red,'#9a3732');
  const remove=!pull&&key(api,h,bank,-.178,.473,'remove:'+id,'STRIP','Strip selected wire',amber,'#94521e');
  const program=auto&&key(api,h,bank,-.087,.473,'auto:'+id,'AUTO','Fill all open pads',green,'#0f7363');
  let lamp;
  if(!auto){
    lamp=joint(bank,'Cycle indicator',-.087,.486,.001);
    disc(bank,steel,-.087,.486,.001,.012,.004,half);
    disc(bank,dark,-.087,.486,.003,.009,.002,half);
    disc(lamp,h.light,0,0,.004,.009,.002,half);
    text(bank,pull?'LIFT':id==='08-01'?'BALL':'WEDGE',-.087,.457,.001,.074,.021);
    if(pull){
      for(let i=0;i<6;i++)box(bank,steel,-.212+.014*i,.473,.001,.004,.040,.002);
    }
  }
  const panel=joint(g,'Coordinate panel',-.178,.135,.153);panel.rotation.x=-.72;
  box(panel,steel,0,0,-.027,.308,.164,.045,.008);
  box(panel,dark,0,0,-.003,.300,.156,.006,.003);
  let wire,force,loop;
  const pads=[],nets=[];
  if(pull){
    wire=dial(api,h,panel,-.073,'wire:'+id,'WIRE',4);
    force=dial(api,h,panel,.073,'force:'+id,'LOAD',5);
  }else{
    // Matching quadrants, with lead-frame lands outside the die pads.
    // Physical keys leave the actual, much smaller package free to pick up.
    for(let i=0;i<4;i++)for(const land of [false,true]){
      const x=side(i)*(land?.108:.036),y=-end(i)*.036;
      const cap=joint(panel,(land?'N':'P')+(i+1),x,y,.012);
      box(cap,land?amber:h.blue,0,0,0,.059,.056,.019,.005);
      text(cap,cap.name,0,0,.0098,.047,.034,0,land?'#98511b':'#164e84');
      api.control(cap,(land?'net:':'pad:')+id+':'+i,(land?'Lead ':'Die pad ')+cap.name,0,0,0,.065,.063,.034);
      box(panel,dark,x,y,.004,.066,.063,.004,.004);
      (land?nets:pads).push(cap);
    }
  }
  const reticle=()=>{
    const light=joint(panel,'Target key');
    box(light,h.light,0,0,.007,.066,.063,.003,.003);
    return key=>{
      light.visible=!!key;
      if(key)light.position.set(key.position.x,key.position.y,0);
    };
  };
  const litPad=!pull&&reticle(),litNet=!pull&&reticle();
  const pod=joint(g,'Manipulator console',.259,.140,.175);
  pod.rotation.x=-.30;
  box(pod,dark,0,0,-.037,.132,.148,.074,.01);
  if(!pull)loop=dial(api,h,pod,0,'height:'+id,'LOOP',3);
  else{
    text(pod,'PROOF',0,.029,.001,.11,.034);
    text(pod,'PULL',0,-.019,.001,.11,.038,0,'#0e7466');
  }
  // Bellows and trigger ride on the same linkage as the grabbable lever.
  box(g,enamel,.259,.131,.038,.146,.167,.198,.014);
  disc(g,dark,.259,.217,.094,.049,.014);
  const pivot=joint(g,'Cycle lever',.259,.220,.094);
  turn(pivot,dark,0,0,0,[[.039,-.008],[.039,0],[.024,.006],[.032,.009],[.022,.016],[.026,.020],[.016,.029]]);
  disc(pivot,steel,0,.054,0,.009,.072);
  turn(pivot,dark,0,0,0,[[.009,.074],[.024,.081],[.026,.093],[.020,.122],[.024,.129],[.019,.135],[0,.135]]);
  disc(pivot,green,0,.136,0,.014,.009);
  box(pivot,dark,0,.103,.021,.052,.027,.009,.003);
  text(pivot,pull?'PULL':'BOND',0,.103,.026,.048,.023,0,'#0a6253');
  api.control(pivot,'run:'+id,pull?'Pull selected wire':'Start bond cycle',0,.101,0,.068,.088,.073,'lever');
  let lastStrip=null,stripTime=0,abortTime=0;
  return (q,bond,p,wasMoving,dt)=>{
    const deflect=Math.max(q.running?1:0,Math.abs(api.travel?.('run:'+id)||0));
    pivot.rotation.x=mix(pivot.rotation.x,.25+deflect*.68,clamp(dt*23));
    pivot.rotation.z=clamp(-bond.x*8+.5)*.42-.21;
    if(lamp)lamp.visible=q.running;
    if(wasMoving&&!q.running&&q.progress===0)abortTime=.15;
    clear(abortTime>0);abortTime-=dt;
    if(pull){wire(q.wire);force(q.force/2-1);return;}
    if(lastStrip?.pad===q.pad&&!p.bonds[q.pad])stripTime=.17;
    lastStrip=p.bonds[q.pad];
    remove(stripTime>0);stripTime-=dt;
    loop(q.height-1);
    litPad(pads[bond.pad]);litNet(nets[bond.net]);
    if(auto)program(q.auto);
    for(let i=0;i<4;i++){
      pads[i].position.z=bond.pad===i?.003:.016;
      nets[i].position.z=bond.net===i?.003:.016;
    }
  };
}

function optics(h,stage,pull,wedge){
  const {box,turn,disc,dark,steel,enamel,ring}=h;
  const scope=joint(stage,'Stereo viewer',pull?.035:0,pull?.275:wedge?.224:.218,-.118);
  box(scope,enamel,0,0,-.067,.127,.092,.174,.021);
  turn(scope,dark,0,0,0,[[.03,-.101],[.03,-.078],[.046,-.072],[.046,-.047],[.058,-.044],[.058,.022],[.04,.045],[0,.045]]);
  disc(scope,steel,0,-.103,0,.032,.009);
  disc(scope,h.lens,0,-.108,0,.025,.002);
  ring(scope,steel,0,-.061,0,.046,.002);
  for(const a of [-1,1]){
    disc(scope,dark,a*.075,0,-.048,.028,.032,0,0,half);
    disc(scope,steel,a*.092,0,-.048,.022,.003,0,0,half);
    const eye=joint(scope,'Diopter',a*.032,.023,0);
    eye.rotation.x=1.01;
    turn(eye,dark,0,0,0,[[.031,0],[.026,.047],[.02,.052],[.02,.071],[.029,.076],[.029,.094],[.019,.094],[.017,.086]]);
    ring(eye,steel,0,.033,0,.027,.002);
    disc(eye,h.lens,0,.089,0,.018,.003);
  }
}
function stand(h,g,id){
  const {box,disc,ring,turn,dark,enamel,steel,text}=h;
  const pull=id==='08-06',auto=id==='08-03',wedge=id==='08-02';
  const height=pull?.158:auto?.202:wedge?.153:.119;
  const stage=joint(g,'Workholder',.078,height,.143);
  for(const x of [-.292,.283])for(const z of [-.18,.18])disc(g,dark,x,.012,z,.024,.024);
  box(g,enamel,0,.041,0,.666,.054,.46,.014);
  box(g,dark,0,.023,0,.650,.008,.452,.004);
  box(g,enamel,-.178,.291,-.056,.309,.467,.270,.019);
  box(g,dark,-.178,.473,.082,.29,.079,.015,.006);
  box(g,steel,-.178,.195,.094,.294,.036,.03,.005);
  box(g,dark,-.178,.105,.095,.278,.082,.052,.005);
  for(let i=0;i<14;i++)box(g,dark,-.333,.345-i*.011,-.038,.001,.005,.126);
  const title=pull?'4000    /    PULL TEST':auto?'5630i   /   AUTOMATIC':wedge?'4523D   /   WEDGE':'7700E   /   BALL';
  text(g,title,.082,.048,.2305,.193,.026,0,auto?'#943632':'#123856');
  text(g,id,-.257,.048,.2305,.095,.022);
  box(g,dark,.078,.078,0,.203,.022,.437,.005);
  for(const x of [-.011,.167]){
    box(g,steel,x,.089,.091,.008,.003,.239,.001);
    for(const z of [.004,.196]){
      disc(g,dark,x,.091,z,.0025,.001);
      box(g,steel,x,.0916,z,.0008,.0004,.003);
    }
  }
  turn(stage,steel,0,0,0,[[.075,.075-height],[.075,-.024],[.086,-.018],[.086,-.009],[.08,-.008],[.08,-.0003],[0,-.0003]]);
  disc(stage,dark,0,-.002,0,.072,.004);
  ring(stage,steel,0,-.001,0,.069,.0014);
  for(let i=0;i<32;i++){
    const a=i*Math.PI/16;
    box(stage,dark,.077*Math.sin(a),.0002,.077*Math.cos(a),.001,.0005,i%4?.004:.009,0,a);
  }
  if(height>.12){
    for(const y of [-.029,-.038,-.041])
      ring(stage,dark,0,y,0,.075,.001);
  }else{
    // Insulating band under the low heater platen.
    disc(stage,h.amber,0,-.0255,0,.077,.007);
  }
  if(auto){
    for(const x of [-.006,.279]){
      box(g,enamel,x,.307,-.121,.088,.492,.201,.013);
      box(g,steel,x,.309,-.017,.036,.408,.008,.003);
    }
    box(g,enamel,.136,.531,-.104,.394,.128,.244,.014);
    box(g,dark,.136,.529,.024,.368,.107,.017,.004);
    for(const y of [.495,.558])disc(g,steel,.134,y,.042,.009,.359,0,0,half);
    box(g,enamel,.132,.613,-.104,.313,.051,.172,.008);
  }else{
    box(g,enamel,.115,.256,-.138,.213,.401,.185,.026);
    box(g,dark,.098,.246,-.039,.147,.324,.018,.006);
    for(const x of [.052,.142])disc(g,steel,x,.246,-.026,.008,.312);
    optics(h,stage,pull,wedge);
    if(pull){
      box(g,enamel,.111,.49,-.147,.207,.11,.167,.018);
      cable(g,dark,[[.163,.507,-.07],[.246,.552,-.021],[.272,.474,.034],[.22,.389,.047],[.158,.302,.024]],.006);
    }
  }
  if(pull)return {stage};
  const sx=.243,sy=auto?.405:wedge?.471:.428;
  if(!auto)box(g,dark,.207,.381,-.083,.096,.036,.03,.005);
  box(g,dark,sx,sy-.056,-.083,.027,.153,.029,.006);
  disc(g,steel,sx,sy,-.04,.008,.13,half);
  const reel=joint(g,'Wire spool',sx,sy,0);
  for(const z of [-.021,.021])disc(reel,steel,0,0,z,.054,.004,half);
  disc(reel,h.wire,0,0,0,.045,.038,half);
  disc(reel,dark,0,0,.026,.016,.009,half);
  for(let i=0;i<6;i++)disc(reel,dark,.037*Math.cos(i*Math.PI/3),.037*Math.sin(i*Math.PI/3),.023,.009,.001,half);
  ring(reel,h.wire,0,0,.023,.049,.002,0);
  disc(reel,h.wire,0,0,.032,.008,.004,half);
  return {stage,reel};
}

// Keep the full wire's cross-section intact while the tool feeds the loop.
// Draw ranges reveal successive rings without allocating meshes per frame.
function feeder(stage,h,i){
  const trail=joint(stage,'Growing wire P'+(i+1));
  h.disc(trail,h.wire,side(i)*.020,.01465,end(i)*.006,.0016,.0007);
  const bridge=new T.Mesh(new T.BufferGeometry(),h.wire);
  trail.add(bridge);
  let key,arc;
  return (net,height,t)=>{
    trail.visible=t>=0;
    if(!trail.visible)return;
    const next=height*4+net;
    if(next!==key){
      key=next;
      arc=new T.CatmullRomCurve3(wirePath({pad:i,net,height,broken:false}).map(q=>new T.Vector3(...q)));
      bridge.geometry.dispose();
      bridge.geometry=new T.TubeGeometry(arc,48,.00053,7);
    }
    bridge.geometry.setDrawRange(0,Math.floor(t*48)*7*6);
    return arc.getPointAt(t);
  };
}

function mechanism(h,stage,id,reel){
  const {box,disc,turn,text,steel,dark,enamel}=h;
  const pull=id==='08-06',ball=id==='08-01',auto=id==='08-03';
  const carriage=joint(stage,'X slide');
  const head=joint(carriage,'Z slide');
  const plunger=joint(head,'Vertical plunger',0,.049);
  const tip=joint(plunger,pull?'Under-wire hook':ball?'Ball capillary':'Wedge foot');
  if(auto){
    box(carriage,dark,0,.322,-.076,.094,.105,.058,.007);
    box(carriage,h.red,0,.325,-.015,.136,.136,.109,.019);
    text(carriage,'XY   /   5630i',0,.326,.040,.106,.021,0,'#982d2d');
    for(const x of [-.036,.036]){
      disc(carriage,steel,x,.185,-.03,.012,.154);
      disc(carriage,dark,x,.20,-.03,.019,.077);
    }
    box(carriage,dark,0,.125,-.035,.112,.045,.099,.005);
    box(head,steel,0,.094,0,.063,.019,.054,.004);
    cable(carriage,dark,[[.038,.372,-.04],[.075,.427,-.052],[.084,.43,-.127],[.056,.376,-.152]],.006);
  }else{
    box(carriage,steel,0,.088,-.15,.078,.05,.084,.005);
    box(carriage,dark,0,.078,-.105,.066,.041,.032,.005);
  }
  for(const a of [-1,1])disc(head,steel,a*.018,.079,-.092,.006,.185,half);
  box(head,dark,0,.081,-.008,.053,.028,.049,.007);
  disc(plunger,steel,0,.049,0,.007,.069);
  if(pull){
    box(plunger,dark,0,.053,0,.088,.054,.063,.009);
    box(plunger,enamel,0,.053,.031,.080,.043,.003,.003);
    text(plunger,'WP100g',0,.053,.033,.071,.021,0,'#e7e4de',ink);
    turn(tip,steel,0,0,0,[[.002,.012],[.005,.017],[.006,.026]]);
    cable(tip,steel,[[0,.016,0],[0,.010,-.004],[0,.001,-.004],[0,0,0],[0,0,.002],[0,.002,.003]],.00062);
    return {tip,plunger,head,carriage};
  }
  box(plunger,dark,0,.036,-.043,.021,.019,.095,.003);
  disc(plunger,steel,0,.036,-.063,.013,.054,half);
  disc(tip,dark,0,.026,0,.009,.016);
  if(ball){
    turn(tip,enamel,0,0,0,[[.0008,0],[.0014,.004],[.003,.010],[.003,.021]]);
    disc(tip,h.wire,0,.0007,0,.00145,.0014);
  }else{
    box(tip,steel,0,.012,0,.004,.020,.005,.001);
    box(tip,steel,0,.003,.001,.002,.005,.004,.0004,-.36);
    box(tip,h.wire,0,.0004,.0006,.0027,.0008,.004,.0003);
    cable(tip,h.wire,[[0,.029,-.031],[0,.013,-.012],[0,.003,-.002],[0,0,.001]],.00048);
  }
  // A taut span links the fixed payout reel to the travelling wire guide.
  const feed=joint(stage,'Wire feed');
  disc(feed,h.wire,0,0,0,.00075,1);
  const guide=new T.Vector3(),up=new T.Vector3(0,1,0);
  const outlet=reel.position.clone().sub(stage.position).add(new T.Vector3(-.045,0,0));
  return {tip,plunger,head,carriage,feedWire(x,y,z,sweep){
    guide.set(x,y+.082,z);
    feed.position.lerpVectors(guide,outlet,.5);
    guide.sub(outlet);
    feed.scale.y=guide.length();
    feed.quaternion.setFromUnitVectors(up,guide.normalize());
    reel.rotation.z=-sweep*2;
  }};
}

function trajectory(h,stage,id,reel){
  const {tip,plunger,head,carriage,feedWire}=mechanism(h,stage,id,reel);
  const pull=id==='08-06';
  const feed=pull?[]:[0,1,2,3].map(i=>feeder(stage,h,i));
  const marker=joint(stage,'Optical targeting rings');
  const chip=joint(marker,'Die reticle'),land=joint(marker,'Lead reticle');
  h.ring(chip,h.green,0,0,0,.005,.00065);
  h.ring(land,h.amber,0,0,0,.006,.0007);
  let lastPad,lastNet,hoverLead=false,loop;
  let sweep=0,travelStart=0,fromX=0,fromZ=0;
  return (q,p,loaded,dt)=>{
    const active=loaded&&p.attached&&!p.sealed;
    const running=active&&q.running;
    const pending=q.auto?[0,1,2,3].filter(i=>!p.bonds[i]||p.bonds[i].broken):null;
    const batch=(pending?.length||1)*clamp(q.progress);
    const index=Math.max(0,Math.min((pending?.length||1)-1,Math.floor(batch)));
    const t=running?batch-index:0;
    const pad=pull?q.wire:pending?pending[index]??-1:q.pad;
    const b=p.bonds[pad];
    const net=pull?b?.net??-1:pending?pad:q.net;
    const px=side(pad)*.020,pz=end(pad)*.006,nx=side(net)*.043,nz=end(net)*.026;
    marker.visible=active;
    chip.visible=pad>=0;land.visible=net>=0;
    chip.position.set(px,.01545,pz);
    land.position.set(nx,.0112,nz);
    const dx=nx-px,dz=nz-pz;
    let x=0,y=.049,z=-.049,force=0;
    if(pull){
      if(active&&b){
        // Approach the free side of the loop, slide the hook under its
        // apex, take up slack, load and finally unload and withdraw.
        const angle=Math.atan2(dx,dz)+half;
        tip.rotation.y=angle;
        const inPlane=.009*(1-span(t,.19,.30)+span(t,.86,.94));
        if(lastPad!==pad||lastNet!==net||loop?.height!==b.height){
          const points=wirePath({...b,broken:false});
          loop={height:b.height,centre:points[Math.floor(points.length/2)]};
          lastPad=pad;lastNet=net;
        }
        x=loop.centre[0]+inPlane*Math.sin(angle);
        z=loop.centre[2]+inPlane*Math.cos(angle);
        force=Math.min(b.strength,q.force)*span(t,.32,.77)*(1-span(t,.77,.88));
        const engaged=loop.centre[1]-.00115+force*.0004;
        const clearance=.003*(1-span(t,.27,.32)+span(t,.82,.87));
        y=mix(.040,engaged-clearance,span(t,0,.19)*(1-span(t,.93,1)));
      }
    }else{
      if(lastPad!==pad)hoverLead=false;
      else if(net!==lastNet)hoverLead=net>=0;
      lastNet=net;lastPad=pad;
      if(id!=='08-01'&&pad>=0&&net>=0)tip.rotation.y=Math.atan2(dx,dz);
      if(active&&(pad>=0||net>=0)){
        const atLead=pad<0||(!running&&hoverLead&&net>=0);
        x=atLead?nx:px;z=atLead?nz:pz;y=.038;
      }
      const travel=ease(span(t,.21,.72));
      for(let i=0;i<4;i++){
        const prior=pending?.indexOf(i);
        let amount=-1;
        if(running&&i===pad&&t>=.14)amount=travel;
        else if(running&&prior>=0&&prior<index)amount=1;
        const path=feed[i](i===pad?net:i,q.height,amount);
        if(path&&i===pad){x=path.x;y=path.y;z=path.z;}
      }
      if(running){
        // Move above the next pad before approaching it vertically.
        // Keep the spool angle continuous across cycles and on cancellation.
        if(t<.14){
          const previous=pending?.[index-1];
          const aim=ease(span(t,0,.09));
          x=mix(previous==null?fromX:side(previous)*.043,x,aim);
          z=mix(previous==null?fromZ:end(previous)*.026,z,aim);
          y=mix(.038,.0146,ease(span(t,.09,.14)));
        }
        if(t>.83)y=mix(.0103,.038,ease((t-.83)/.17));
        sweep=travelStart+index+travel;
      }else{
        fromX=carriage.position.x;fromZ=head.position.z;
        travelStart=sweep;
      }
    }
    const rate=running?1:clamp(dt*16);
    carriage.position.x=mix(carriage.position.x,x,rate);
    head.position.z=mix(head.position.z,z,rate);
    plunger.position.y=mix(plunger.position.y,y,rate);
    feedWire?.(carriage.position.x,plunger.position.y,head.position.z,sweep);
    return {x,pad,net,t,force,index,total:pending?.length};
  };
}

function monitor(api,h,g,id){
  const panel=joint(g,'Inspection monitor',-.178,.323,.104);
  panel.rotation.x=-.115;
  h.bezel(panel,0,0,0,.276);
  const canvas=api.screen(panel,id+' · magnify work',0,0,0,.276,.276*9/16);
  const c=canvas.getContext('2d');
  const bar=(x,y,w,d,color)=>{c.fillStyle=color;c.fillRect(x,y,w,d);};
  const text=(s,x,y,size,color=ivory,width=728,align='left')=>{
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font='bold '+size+'px Arial, sans-serif';c.fillText(s,x,y,width);
  };
  const line=(points,color,w=5)=>{
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    c.strokeStyle=color;c.lineWidth=w;c.stroke();
  };
  const pad=i=>[221+side(i)*73,212+end(i)*36];
  const net=i=>[221+side(i)*158,212+end(i)*93];
  // The profile redraws the same spline that the head follows in 3D.
  let profileKey,outline;
  function profile(i,j,height,t,active){
    const key=height*16+i*4+j;
    if(key!==profileKey){
      const points=wirePath({pad:i,net:j,height,broken:false});
      const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
      const a=curve.points[0],b=curve.points.at(-1);
      outline=curve.getSpacedPoints(48).map(v=>[475+243*(v.x-a.x)/(b.x-a.x),336-(v.y-.0103)*4800]);
      profileKey=key;
    }
    bar(451,316,92,32,'#294c58');bar(451,314,48,5,gold);
    bar(663,336,80,12,'#294c58');bar(695,333,48,5,gold);
    c.setLineDash([6,5]);
    line(outline,grey,3);
    c.setLineDash([]);
    if(!active)return;
    const phase=ease(span(t,.21,.72));
    const path=outline.slice(0,1+Math.floor(48*phase));
    line(path,gold,6);
    const [x,y]=path.at(-1);
    const lift=24*(1-span(t,.09,.14)+span(t,.83,1));
    line([[x,249],[x,y-lift]],mint,9);
  }
  function map(bonds,q,pose,active){
    bar(17,72,408,280,'#32525c');
    bar(101,143,240,138,'#102832');
    for(const b of bonds)if(b){
      const a=pad(b.pad),z=net(b.net);
      line([a,b.broken?[mix(a[0],z[0],.54),mix(a[1],z[1],.54)]:z],b.broken?warning:gold,9);
      if(b.broken)text('×',(a[0]+z[0])*.5,(a[1]+z[1])*.5,50,warning,38,'center');
    }
    const {pad:i,net:j,t}=pose;
    if(i>=0&&j>=0){
      c.setLineDash([8,7]);line([pad(i),net(j)],mint,4);c.setLineDash([]);
      if(active)line([pad(i),net(j).map((v,k)=>mix(pad(i)[k],v,ease(span(t,.21,.72))))],ivory,8);
    }
    for(let k=0;k<4;k++)for(const land of [false,true]){
      const [x,y]=land?net(k):pad(k);
      if(k===(land?j:i))bar(x-40,y-30,80,60,mint);
      bar(x-34,y-24,68,48,land?'#98511b':'#164e84');
      text((land?'N':'P')+(k+1),x,y,33,ivory,62,'center');
    }
    text('DIE',220,108,27,grey,94,'center');
    text('LEADS',220,317,27,grey,120,'center');
    text((q.auto?(active?'AUTO   '+(pose.index+1)+' / '+pose.total:'AUTO'):'P'+(i<0?'–':i+1)+' → N'+(j<0?'–':j+1)),452,112,45,mint,296);
    text('LOOP   '+q.height+' / 3',452,177,32,ivory,291);
    text('INTACT   '+bonds.filter(b=>b&&!b.broken).length+' / 4',452,224,32,gold,291);
    if(i>=0&&j>=0)profile(i,j,q.height,t,active);
    else text('PADS → LEADS',452,300,29,grey,291);
    if(active)bar(0,360,768*q.progress,7,mint);
  }
  function plot(p,q,pose,loaded){
    const running=loaded&&q.running;
    const result=loaded&&p.pull?.wire===q.wire?p.pull:null;
    const peak=running?Math.min(q.force,p.bonds[q.wire]?.strength??0):result?Math.min(result.force,result.strength):0;
    const failed=!running&&result?.broken;
    const color=failed?warning:mint;
    const now=running?q.progress:result?1:0;
    const y=f=>331-f*23;
    for(const v of [0,2,4,6,8,10]){
      line([[67,y(v)],[419,y(v)]],'#35525a',2);
      text(v,49,y(v),25,grey,43,'right');
    }
    for(let i=0;i<6;i++)line([[67+i*70,101],[67+i*70,331]],'#35525a',2);
    if(now){
      const samples=[];
      for(let i=0;i<=80;i++){
        const t=Math.min(i/80,now);
        const load=peak*span(t,.32,.77)*(1-span(t,.77,failed?.785:.88));
        samples.push([67+t*350,y(load)]);
        if(t>=now)break;
      }
      line(samples,color,6);
    }
    text('P'+(q.wire+1)+'    /    '+q.force+' gf',451,107,42,ivory,290);
    text(running?'LIVE LOAD':'LAST PEAK',451,172,26,grey,290);
    text(now?(running?pose.force:peak).toFixed(1)+' gf':'—',451,222,52,color,290);
    text(running?'PULLING':failed?'BROKEN':result?'INTACT':'READY',451,303,35,color,290);
  }
  const title=({'08-01':'BALL BOND','08-02':'WEDGE BOND','08-03':'WIRE PROGRAM','08-06':'PULL  /  SIMULATED gf'})[id];
  const none=[null,null,null,null];
  let last='';
  return (q,p,pose,loaded)=>{
    const bonds=loaded?p.bonds:none;
    const {pad:i,net:j}=pose;
    const stamp=[loaded,p.attached,p.sealed,p.serial,i,j,q.height,q.auto,q.force,q.running,
      Math.round(q.progress*48),...bonds.map(b=>b?b.net+(b.broken?'!':'✓'):'-'),
      p.pull?.wire,p.pull?.strength,p.pull?.force,p.pull?.broken].join('|');
    if(last===stamp)return;
    last=stamp;
    bar(0,0,768,432,ink);bar(0,0,768,56,ivory);bar(0,367,768,65,'#20444a');
    text(title,19,29,31,ink,458);
    text(loaded?p.serial:'EMPTY',746,29,29,ink,251,'right');
    const pull=id==='08-06';
    if(pull)plot(p,q,pose,loaded);
    else map(bonds,q,pose,q.running);
    const b=bonds[i];
    const prompt=!loaded?'Seat the package on the round stage':!p.attached?'Attach a die at 08-04 or 08-05':p.sealed?'Remove lid at 08-08 for access':
      q.running?'Cycle in progress   ·   STOP to cancel':
      pull?(!b?'Select a bonded WIRE':b.broken?'Rebond this wire before pulling': 'Select WIRE and LOAD, then pull the lever'):
      q.auto?(pose.total?'Pull BOND to fill '+pose.total+' open pads':'All wires fitted   ·   AUTO to edit'):
      i<0&&bonds.every(b=>b&&!b.broken)?'All wires fitted   ·   test at 08-06':
      i<0?'Choose a blue die pad  ·  P1 to P4':b&&!b.broken?'STRIP to remove P'+(i+1)+' or choose another pad':
      j<0?'Choose an amber lead  ·  N1 to N4':'Set LOOP, then pull BOND';
    text(prompt,19,401,30,gold);
    canvas.refresh();
  };
}

function instrument(api,id){
  const h=hardware();
  h.light=new T.MeshBasicMaterial({color:0x78ffcf,toneMapped:false});
  h.red=paint('Signal red',0xc63432,.18,.27);
  h.lens=paint('Coated optics',0x2d7e9c,.5,.14);
  h.wire=id==='08-02'?h.steel:paint('Bond wire',0xf4ba41,.58,.29,{emissive:0x462406});
  const g=joint(api.stations[id],id+' · operator fixture');
  const {stage,reel}=stand(h,g,id);
  const seat=api.slot(stage,id,'Package · '+id,0,0,0);
  const motion=trajectory(h,stage,id,reel);
  const handles=controls(api,h,g,id);
  const panel=monitor(api,h,g,id);
  h.flush();
  return (s,held,dt)=>{
    if(!api.stations[id].visible)return;
    const p=s.assembly,q=p.tools[id];
    const loaded=s.locations.pkg===id&&!held.includes('pkg');
    const pose=motion(q,p,loaded,dt);
    handles(q,pose,p,seat.userData.busy,dt);
    panel(q,p,pose,loaded);
    seat.userData.busy=q.running;
  };
}

export function bonders(api,{nativeWedge=false}={}){
  // Only the explicit legacy comparator constructs the old 50× wedge insert.
  // The native route caller owns a single full-scale rig at 08-02.
  const set=['08-01','08-02','08-03','08-06'].filter(id=>api.stations[id]&&(!nativeWedge||id!=='08-02')).map(id=>instrument(api,id));
  return (s,held,dt)=>{for(const update of set)update(s,held,dt);};
}
