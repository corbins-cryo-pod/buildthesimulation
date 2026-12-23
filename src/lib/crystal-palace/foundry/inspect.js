// Original operator fixtures based on the moving assemblies in
// public/equipment/05-02/model.py and 05-07/build-model.py. The carrier
// retainers, source unit, low controls and abbreviated travel are virtual
// adaptations to the Palace tables. Metres, +Z toward the operator.
import * as T from 'three';
import {hardware, joint, paint} from '../culture/fixtures-geometry.js';
import {drawPattern} from './pattern.js';
import {active as seated, observe} from './model.js';

const half=Math.PI/2, tau=Math.PI*2;
const ink='#0c2631',ivory='#fff6df',mint='#7bf2cf',gold='#ffc375',red='#ff9677',faint='#adc6c9';
const clamp=x=>Math.min(1,Math.max(0,x));
const slide=(x,t,step)=>Math.abs(x-t)>step?x+Math.sign(t-x)*step:t;
const signed=(x,n=0)=>x===null?'—':(x>0?'+':'')+x.toFixed(n);
const ohms=x=>x==null?'OPEN':x>=1e3?(x/1e3).toFixed(3)+' kΩ':x.toFixed(2)+' Ω';

// Keep the transient reading and the run comparison on separate displays.
// The panel texture doubles as the selectable in-headset enlargement.
function monitor(api,h,g,label,x,y,z,width,pitch,render){
  const screen=joint(g,label,x,y,z);screen.rotation.x=pitch;
  h.box(screen,h.dark,0,0,-.017,width+.024,width*9/16+.025,.031,.008);
  h.box(screen,h.green,width*.43,-width*9/32-.006,0,.014,.002,.001);
  const canvas=api.screen(screen,label,0,0,0,width,width*9/16);
  const c=canvas.getContext('2d');
  const bar=(x,y,w,d,color)=>{c.fillStyle=color;c.fillRect(x,y,w,d);};
  const title=(s,x,y,size,color=ivory,w=730,align='left')=>{
    c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';
    c.font='bold '+size+'px Arial, sans-serif';c.fillText(s,x,y,w);
  };
  const draw={c,title,bar};
  let stamp;
  return (key,...args)=>{
    if(stamp===key)return;
    stamp=key;
    bar(0,0,768,432,ink);bar(0,0,768,56,ivory);
    bar(0,367,768,65,'#203f46');
    render(draw,...args);canvas.refresh();
  };
}
function dock(h,p){
  const {disc,dark,steel,green,ring,box}=h;
  disc(p,steel,0,-.003,0,.063,.006);
  disc(p,dark,0,-.001,0,.051,.002);
  ring(p,green,0,.001,0,.056,.002);
  box(p,steel,0,.0007,.0474,.029,.0014,.004);
  for(const x of [-1,1])disc(p,steel,x*.051,.001,0,.001,.002);
}
function dial(api,h,p,x,y,id,label,help){
  const {box,text,steel,dark,disc,enamel}=h;
  const body=joint(p,help,x,y,.007);
  disc(p,steel,x,y,.003,.033,.007,half);
  disc(body,dark,0,0,.015,.026,.030,half);
  for(let i=0;i<28;i++){
    const a=i*tau/28;
    box(body,steel,.0258*Math.sin(a),.0258*Math.cos(a),.017,.0014,.001,.018,0,0,0,-a);
  }
  for(let i=-4;i<=4;i++){
    const a=i*.38;
    box(p,enamel,x+.036*Math.sin(a),y+.036*Math.cos(a),.001,.001,.005,.001,0,0,0,-a);
  }
  disc(body,steel,0,0,.0305,.024,.002,half);
  disc(body,dark,0,0,.0315,.021,.002,half);
  box(body,enamel,0,.013,.033,.004,.016,.001);
  text(p,label,x,y-.05,.001,.086,.022);
  api.control(body,id,help,0,0,.014,.068,.068,.048,'dial');
  return angle=>{body.rotation.z=angle;};
}
function lever(api,h,p,x,y,id,label,help,amber=false){
  const {box,text,steel,dark,disc}=h;
  const pivot=joint(p,help,x,y,.011);
  box(p,steel,x,y,.003,.039,.078,.008,.003);
  box(p,dark,x,y,.008,.021,.068,.003,.002);
  disc(pivot,steel,0,0,.022,.006,.044,half);
  disc(pivot,amber?h.amber:h.green,0,0,.048,.013,.049,0,0,half);
  for(const a of [-.025,.025])disc(pivot,steel,a,0,.048,.010,.002,0,0,half);
  text(p,label,x,y-.055,.001,.078,.022);
  api.control(pivot,id,help,0,0,.037,.067,.077,.065,'lever');
  return t=>{pivot.rotation.x=(t-.5)*1.34;};
}
function key(api,h,p,x,y,id,label,help,w=.09,amber=false){
  const cap=joint(p,help,x,y,.004);
  h.box(p,h.steel,x,y,.003,w+.009,.061,.008,.004);
  h.box(cap,amber?h.amber:h.green,0,0,.01,w,.052,.021,.006);
  h.text(cap,label,0,0,.021,w-.006,.026,0,amber?'#b96927':'#116558','#fff7e6');
  api.control(cap,id,help,0,0,.012,w+.007,.066,.044);
  return on=>{cap.position.z=on?-.006:.004;};
}
function deck(h,p,x,y,z,width){
  const {box,dark,steel,disc}=h;
  const panel=joint(p,'Operator controls',x,y,z);
  panel.rotation.x=-.84;
  box(panel,steel,0,0,-.017,width,.150,.026,.006);
  box(panel,dark,0,0,-.003,width-.009,.141,.006,.003);
  for(const a of [-1,1])for(const b of [-1,1]){
    disc(panel,steel,a*(width/2-.012),b*.058,.0007,.0024,.0015,half);
    box(panel,dark,a*(width/2-.012),b*.058,.0017,.003,.0007,.0003);
  }
  return panel;
}
function jumper(p,material,points,r=.0028){
  const curve=new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)));
  const cable=new T.Mesh(new T.TubeGeometry(curve,24,r,7,false),material);
  p.add(cable);
}

const ready=w=>w?.stage==='finished'&&w.pattern;
const tag=w=>!w?'NO WAFER':(w.id==='ref'?'REF':w.id.toUpperCase()+'   /   R'+(w.rev??'—'))+'   ·   '+w.stage.toUpperCase();
function opticalImage({c,bar,title},w,q,measured,focused) {
  title('05-02    /    OPTICAL PROFILE',19,29,30,ink,408);
  title(tag(w),747,29,27,ink,294,'right');
  const zoom=q.stage===0?1:2;
  const x=19,y=87,width=420,height=252;
  bar(x-3,y-3,width+6,height+6,'#517071');
  bar(x,y,width,height,'#112634');
  if(ready(w)){
    c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
    if(!focused)c.filter='blur('+(q.focus?Math.abs(q.focus)*5:3)+'px)';
    const shift=(1-zoom)*width/2-q.stage*width*.57;
    drawPattern(c,w.pattern,x+shift,y+(1-zoom)*height/2,width*zoom,height*zoom,{overlay:q.overlay});
    c.restore();
    bar(x+11,y+height-16,35*zoom,4,ivory);
    title('100 µm',x+8,y+height-32,17);
    for(const a of [-1,1]){
      bar(x+width/2-1,y+height/2+a*18-6,2,12,mint);
      bar(x+width/2+a*18-6,y+height/2-1,12,2,mint);
    }
  }else title(w?'NO FINAL FILM':'NO CARRIER',x+width/2,210,32,faint,395,'center');
  title((zoom===1?'FIELD':'FID '+(q.stage===-1?'L':'R'))+(q.overlay?'  +  DESIGN':''),463,93,26,faint,286);
  const have=focused&&ready(w)&&measured;
  title('LINE WIDTH',463,144,23,faint);
  title(have&&measured.width!=null?measured.width.toFixed(1)+' µm':'— µm',463,185,49,mint,284);
  title('ΔX   '+(have?signed(measured.dx):'—')+' µm',463,242,32,ivory,284);
  title('ΔY   '+(have?signed(measured.dy):'—')+' µm',463,285,32,ivory,284);
  title(have?(measured.fault==='none'?(measured.dx||measured.dy?'OFFSET':'REGISTERED'):'IMAGE   /   '+(measured.fault||'—').toUpperCase()):'FOCUS   '+signed(q.focus),463,334,26,have&&measured.fault!=='none'?red:faint,285);
  title(!w?'Seat the wafer on the stage':!ready(w)?'Finished surfaces only   ·   '+w.stage:
    !focused?(q.focus?'Adjust FOCUS to 0':'Stage moving…'):
    measured?'Saved   ·   move to the two-probe station':'Use MEASURE to record the overlay and width',20,401,29,gold);
}

function optical(api){
  const h=hardware();
  const {box,turn,disc,ring,text,steel,dark,enamel,green,blue,amber}=h;
  const p=joint(api.stations['05-02'],'Contour · teaching optics',-.27);
  const finish=paint('Mineral grey powder coat',0x8b989b,.23,.35);
  const cyan=paint('Objective glass',0x41cbb1,.33,.12,{emissive:0x0d4b47});
  for(const x of [-.186,.186])for(const z of [-.19,.19])disc(p,dark,x,.011,z,.019,.022);
  box(p,enamel,0,.062,0,.484,.092,.508,.026);
  box(p,enamel,0,.11,-.020,.406,.082,.429,.025);
  box(p,finish,0,.15,.022,.344,.047,.351,.015);
  box(p,enamel,0,.354,-.141,.286,.443,.185,.037);
  box(p,dark,0,.340,-.038,.179,.335,.033,.009);
  for(const x of [-.054,.054]){
    box(p,steel,x,.326,-.014,.012,.261,.017,.002);
    for(let i=0;i<6;i++)disc(p,dark,x,.225+.043*i,-.005,.002,.001,half);
  }
  // Keep the specimen accessible from above while the focus head travels.
  box(p,dark,0,.185,.071,.269,.028,.29,.009);
  for(const x of [-.086,.086])box(p,steel,x,.204,.085,.014,.012,.279,.003);
  const stage=joint(p,'Interferometer XY stage',0,.216,.166);
  box(stage,dark,0,.009,0,.23,.026,.162,.007);
  box(stage,finish,0,.026,0,.223,.011,.154,.004);
  for(const x of [-.087,.087])for(const z of [-.060,.060]){
    disc(stage,steel,x,.032,z,.008,.002);
    box(stage,dark,x,.033,z,.009,.001,.0017);
  }
  box(stage,dark,0,.013,.084,.109,.022,.008,.004);
  const field=joint(stage,'Contour wafer datum',0,.038);
  dock(h,field);
  const seat=api.slot(field,'05-02','Optical stage',0,0,0);
  const head=joint(p,'Vertical scan head',0,0,0);
  box(head,finish,0,.515,.036,.276,.24,.240,.027);
  box(head,finish,0,.653,.031,.233,.120,.196,.027);
  box(head,finish,0,.706,.022,.195,.046,.166,.016);
  box(head,enamel,0,.552,.036,.28,.089,.245,.009);
  box(head,steel,0,.397,.036,.19,.019,.184,.008);
  for(let i=-5;i<=5;i++)box(head,dark,i*.016,.655,.129,.007,.046,.002);
  text(head,'CONTOUR    /    05–02',0,.551,.1595,.201,.037,0,'#dddeda','#153642');
  text(head,'Z   SCAN',.073,.461,.157,.087,.018);
  text(p,'OPTICAL   /   05-02',-.111,.065,.255,.17,.025,0,'#205297');
  for(let i=0;i<4;i++)disc(p,i?steel:green,.089+.022*i,.067,.254,.006,.005,half);
  const turret=joint(head,'Objective changer',0,.367,.023);
  disc(turret,dark,0,.005,0,.092,.03);
  ring(turret,steel,0,-.004,0,.091,.001);
  for(const i of [-1,1]){
    const cyl=joint(turret,'Objective',0,0,i*.054);
    turn(cyl,dark,0,0,0,[[.018,-.072],[.023,-.066],[.023,-.02],[.029,-.018],[.029,-.01]]);
    for(const y of [-.026,-.032,-.038])ring(cyl,steel,0,y,0,.023,.0009);
    disc(cyl,i===1?amber:blue,0,-.058,0,.0235,.006);
    disc(cyl,cyan,0,-.071,0,.016,.004);
  }
  const beam=paint('Inspection cone',0x8cffff,.03,.28,{transparent:true,opacity:.17,depthWrite:false});
  const light=joint(head,'Vertical scan illumination',0,.275,.077);
  turn(light,beam,0,0,0,[[.032,-.015],[.012,.018]]);
  const host=joint(api.stations['05-02'],'Topography console',.257);
  box(host,dark,0,.024,-.100,.314,.041,.22,.012);
  box(host,dark,0,.238,-.127,.081,.425,.048,.007);
  const display=monitor(api,h,host,'Optical profile',0,.406,-.064,.513,-.155,opticalImage);
  box(host,dark,0,.048,.113,.462,.09,.156,.009);
  box(host,dark,0,.122,.067,.462,.07,.071,.005);
  const panel=deck(h,host,0,.154,.151,.495);
  const stageKnob=dial(api,h,panel,-.181,.009,'stage','FIELD','Field · left, full or right');
  const focus=dial(api,h,panel,-.071,.009,'focus','FOCUS','Focus objective');
  const overlay=lever(api,h,panel,.038,.010,'overlay','MASK','Toggle mask overlay');
  const measure=key(api,h,panel,.154,.002,'measure','MEASURE','Measure overlay and line width',.130);
  jumper(host,dark,[[-.016,.15,-.15],[-.075,.03,-.213],[-.265,.011,-.209],[-.323,.063,-.173]]);
  h.flush();
  let shift=0,last,flash=0;
  return (s,held,dt)=>{
    const q=s.scope,w=seated(s,'05-02',held),z=w?.077:.166;
    stage.position.z=slide(stage.position.z,z,dt*.37);
    stage.position.x=slide(stage.position.x,w?-q.stage*.017:0,dt*.12);
    shift=slide(shift,w&&q.stage!==0?1:0,dt*2.4);
    turret.rotation.y=Math.PI*shift;
    if(last!==w?.optical){
      if(w?.optical)flash=.35;
      last=w?.optical;
    }
    flash=Math.max(0,flash-dt);
    const offset=w?q.focus*.004+Math.sin(shift*Math.PI)*.011:.036;
    head.position.y=slide(head.position.y,offset,dt*.17);
    seat.userData.busy=stage.position.z!==z||stage.position.x!==(w?-q.stage*.017:0)||head.position.y!==offset||shift%1!==0;
    light.visible=!!ready(w)&&!seat.userData.busy;
    if(light.visible)light.scale.y=1+offset/.033;
    stageKnob(-q.stage*1.12);focus(-q.focus*.54);
    overlay(clamp(Number(q.overlay)-(api.travel?.('overlay')||0)));measure(flash>0);
    const focused=!q.focus&&!seat.userData.busy;
    display([tag(w),q.focus,q.overlay,q.stage,focused,!!last].join('|'),w,q,last,focused);
  };
}

// A separate review monitor shows the last *recorded* pair for each device.
// The lower panel always shows the live terminals. Removing either tip must
// open the lower circuit even when successful test data remains on the upper.
const pair=(a,b)=>'P'+(a+1)+'–P'+(b+1);
function compare({title,bar},a,b){
  title('PAIRED RUNS    /    SAVED MEASUREMENTS',19,29,29,ink);
  const rowNames=['Run','ΔX  /  ΔY   (µm)','Line   (µm)','Pad pair','Resistance','Sheet   (Ω/□)'];
  rowNames.forEach((s,i)=>{
    const y=84+i*51;
    if(i%2===1)bar(0,y-24,768,48,'#16343d');
    title(s,18,y,26,faint,196);
  });
  for(const [i,w] of [a,b].entries()){
    const o=w.optical,t=w.test;
    const data=[
      (i?'B  ·  WRITE':'A  ·  MASK')+(w.rev?'  R'+w.rev:''),
      o?signed(o.dx)+'  /  '+signed(o.dy):'—',
      o?.width!=null?o.width.toFixed(1):'—',
      t?pair(t.a,t.b):'—',
      !t?'—':t.status==='ok'?ohms(t.ohms):t.status.toUpperCase(),
      t?.sheet==null?'—':t.sheet.toFixed(3)
    ];
    data.forEach((s,j)=>title(s,350+i*268,84+j*51,29,j===4&&t&&t.status!=='ok'?red:j===0?gold:mint,247,'center'));
  }
  const complete=a.test&&b.test;
  const msg=!complete?'Use SWEEP to store one test per device':
    a.rev!==b.rev?'Different drawing revisions':a.mode!==b.mode?'Different comparison modes':
    a.test.a!==b.test.a||a.test.b!==b.test.b?'Different pad pairs':
    a.fault!==b.fault?'Different fault settings':
    a.nm!==b.nm?'Different film thicknesses':
    a.mode==='matched'?'Same revision   ·   matched films':'Same revision   ·   route-specific films';
  title(msg,19,400,28,gold);
}
function plot({bar,title,c},w,q,r,moving){
  title('05-07    /    LIVE DC',18,29,30,ink,360);
  title(tag(w),746,29,27,ink,336,'right');
  const down=q.leftTip&&q.rightTip;
  const blank=w?.stage==='blank';
  const enabled=!!r&&!moving;
  const connected=enabled&&r.ohms!=null;
  // Ideal source with a 10 mA current limit. Display actual voltage at the
  // sample rather than assuming that an overrange command was delivered.
  const ma=enabled?r.ma:0;
  const mv=enabled?r.mv:q.bias;
  title((moving?'MOVING':connected?ohms(r.ohms):'OPEN'),18,112,60,connected?mint:gold,344);
  title(pair(q.leftPad,q.rightPad)+'   '+(enabled?r.status.toUpperCase():'LIFT'),18,173,28,enabled&&r.status==='short'?red:ivory,338);
  title(signed(mv,2)+' mV',18,229,37,ivory,338);
  title(signed(ma,3)+' mA',18,276,37,ivory,338);
  title('SET   '+signed(q.bias)+' mV   ·   10 mA LIMIT',18,335,23,faint,340);
  const test=w?.tests[q.leftPad+'-'+q.rightPad]??w?.test;
  if(!test?.curve?.length||test.a!==q.leftPad||test.b!==q.rightPad||!enabled){
    title('PAD VIEW     /     ×50 MODEL',375,95,24,faint,369);
    if(ready(w)){
      drawPattern(c,w.pattern,373,118,360,216);
      for(const [pad,on] of [[q.leftPad,q.leftTip],[q.rightPad,q.rightTip]]){
        const x=553+(pad%2?120:-120),y=226+(pad>=2?36:-36);
        c.strokeStyle=on?mint:ivory;c.lineWidth=3;
        c.beginPath();c.arc(x,y,19,0,tau);c.stroke();
        title('P'+(pad+1),x+(pad%2?31:-31),y,18,on?mint:ivory,36,'center');
      }
    }else title('NO FINAL FILM',552,226,29,faint,343,'center');
  }else{
    const points=test.curve;
    const vmax=Math.max(1,...points.map(p=>Math.abs(p.mv)));
    const imax=Math.max(.01,...points.map(p=>Math.abs(p.ma)));
    title('SAVED   /   '+pair(test.a,test.b)+'   I–V',384,92,25,faint,355);
    for(let i=-2;i<=2;i++){
      bar(559+i*86,126,1.5,172,i?'#425b64':ivory);
      bar(387,212+i*43,344,1.5,i?'#425b64':ivory);
    }
    c.beginPath();
    for(const p of points){
      const x=559+p.mv/vmax*165,y=212-p.ma/imax*80;
      c.lineTo(x,y);bar(x-4,y-4,8,8,gold);
    }
    c.lineWidth=3;c.strokeStyle=mint;c.stroke();
    title('±'+imax.toFixed(2)+' mA   /   ±'+vmax.toFixed(1)+' mV',387,335,23,faint,345);
  }
  title(!w?'Seat the wafer on the gold chuck':blank&&down?'Blank control   ·   SWEEP to verify an open pair':
    !ready(w)&&!blank?'No finished leads':
    moving?'Positioning…':!down?'Lower the '+(!q.leftTip?'HI':'LO')+' lever to contact the pad':
    Math.abs(mv-q.bias)>.001?'Current limit   ·   actual voltage shown':
    test&&q.leftPad<2&&q.rightPad<2?'Lift LO and turn LO PAD to test P1–P4 isolation':'SWEEP stores the I–V   ·   raise both to unload',18,401,29,gold);
}

function positioner(api,h,p,side){
  const {box,disc,steel,dark,amber,text,green,turn}=h;
  const lead=side<0?'HI':'LO',color=side<0?amber:green;
  const prefix=side<0?'left':'right';
  const x=side*.172;
  const base=joint(p,lead+' carriage',x,.26,.072);
  box(base,steel,0,.008,0,.1,.015,.126,.004);
  for(const d of [-1,1])box(base,dark,d*.032,.018,0,.009,.008,.121,.001);
  const sled=joint(base,lead+' longitudinal slide');
  box(sled,dark,0,.04,0,.082,.039,.082,.004);
  box(sled,steel,0,.063,0,.087,.008,.091,.001);
  box(sled,steel,0,.032,.044,.047,.014,.013,.003);
  disc(sled,steel,0,.041,.065,.008,.046,half);
  const thumb=joint(sled,'Micrometer · '+lead,0,.041,.088);
  disc(thumb,dark,0,0,0,.014,.022,half);
  box(thumb,steel,0,.014,0,.002,.001,.020);
  disc(sled,steel,0,.041,.100,.011,.003,half);
  text(sled,lead,0,.041,.102,.018,.012);
  disc(sled,steel,side*.061,.042,0,.006,.046,0,0,half);
  disc(sled,dark,side*.084,.042,0,.013,.021,0,0,half);
  for(let i=0;i<3;i++)disc(sled,steel,side*(.077+.003*i),.042,0,.0135,.001,0,0,half);
  const raised=joint(sled,lead+' vertical slide');
  box(raised,color,-side*.007,.079,0,.052,.023,.032,.004);
  for(const d of [-1,1])disc(raised,steel,d*.014,.054,0,.003,.045);
  disc(raised,steel,0,.098,0,.006,.024);
  disc(raised,dark,0,.111,0,.013,.018);
  disc(raised,color,0,.121,0,.009,.002);

  // The two illustrated needles track the ×50 die on the actual carrier.
  // Landing centres are ±400 µm, ±120 µm, magnified to ±20 mm, ±6 mm.
  const tip=joint(raised,'Probe '+lead+' · contact',-side*.152,-.013,-.048);
  const needle=joint(tip,'Tungsten needle');
  needle.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(side*.074,.039,.026).normalize());
  turn(needle,steel,0,0,0,[[0,0],[.00065,.003],[.0016,.050],[.003,.057],[.003,.09]]);
  const rod=joint(tip,'Probe holder');
  const a=new T.Vector3(side*.074,.039,.026),b=new T.Vector3(side*.144,.092,.048);
  rod.position.copy(a).lerp(b,.5);
  rod.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.clone().sub(a).normalize());
  disc(rod,amber,0,0,0,.0045,a.distanceTo(b));
  for(const y of [-.029,0,.028])disc(rod,dark,0,y,0,.0057,.008);
  disc(tip,color,0,.001,0,.0006,.002);

  const panel=deck(h,p,x,.156,.161,.199);
  const row=dial(api,h,panel,.044*side,.009,prefix+'Pad',lead+' PAD','Select '+lead+' pad');
  const engage=lever(api,h,panel,-.045*side,.010,prefix+'Tip',lead,'Lower or lift '+lead,side<0);
  // Both micrometers are also graspable directly. The lower deck links to
  // the same axes for seated viewing when the microscope occludes the arm.
  api.control(sled,prefix+'Pad','Translate '+lead+' to the other pad',0,.041,.09,.048,.048,.044,'dial');
  api.control(raised,prefix+'Tip','Lift or lower '+lead+' at the arm',0,.112,0,.052,.054,.054,'lever');
  const lift=.026;
  raised.position.y=lift;sled.position.z=-.006;
  return (q,dt,allowed)=>{
    const pad=q[prefix+'Pad'],down=q[prefix+'Tip'],z=pad<2?-.006:.006;
    // Retract fully before lateral travel, including rapid alternate grips.
    if(raised.position.y===lift)sled.position.z=slide(sled.position.z,z,.090*dt);
    const target=down&&allowed&&sled.position.z===z?0:lift;
    raised.position.y=slide(raised.position.y,target,.126*dt);
    thumb.rotation.z=-sled.position.z*205;
    row(thumb.rotation.z*.75);
    engage(clamp(1-raised.position.y/lift-(api.travel?.(prefix+'Tip')||0)));
    return raised.position.y!==(down?0:lift)||sled.position.z!==z;
  };
}

function probe(api){
  const h=hardware(),{box,disc,ring,text,dark,steel,enamel,amber}=h;
  const p=joint(api.stations['05-07'],'Summit · two-probe stage',-.235);
  const navy=paint('Bridge enamel',0x203b59,.27,.28);
  const black=paint('Black cable',0x1a1f21,.12,.6);
  const orange=paint('Source lead',0xb54e39,.1,.42);
  for(const x of [-.24,.24])for(const z of [-.173,.165])disc(p,black,x,.014,z,.019,.028);
  box(p,steel,0,.068,-.023,.594,.09,.427,.013);
  box(p,navy,0,.151,-.094,.576,.119,.283,.009);
  box(p,dark,0,.121,.11,.539,.035,.149,.006);
  for(const side of [-1,1]){
    box(p,steel,side*.197,.238,.005,.174,.044,.336,.005);
    for(let i=0;i<10;i++)disc(p,dark,side*.273,.260,.124-.029*i,.003,.001);
    box(p,navy,side*.25,.351,-.162,.047,.212,.05,.004);
    box(p,steel,side*.25,.278,-.162,.071,.032,.071,.004);
    box(p,steel,side*.052,.150,.09,.02,.021,.28,.004);
    jumper(p,side<0?orange:black,[[side*.17,.362,.070],[side*.218,.414,.024],[side*.198,.362,-.123],[side*.185,.204,-.196]]);
  }
  box(p,navy,0,.456,-.164,.56,.054,.066,.008);
  text(p,'SUMMIT   /   PROBE STATION',.165,.455,-.13,.213,.024,0,'#182d49');
  box(p,steel,0,.486,-.164,.521,.007,.062,.002);
  box(p,navy,0,.512,-.085,.111,.133,.166,.009);
  box(p,dark,0,.535,.002,.084,.188,.086,.005);
  disc(p,steel,0,.44,.024,.035,.091);
  disc(p,dark,0,.395,.024,.03,.046);
  ring(p,amber,0,.378,.024,.03,.002);
  for(const side of [-1,1]){
    disc(p,dark,side*.057,.554,0,.023,.04,0,0,half);
    disc(p,steel,side*.077,.554,0,.017,.003,0,0,half);
  }
  const tray=joint(p,'Chuck drawer',0,0,.143);
  box(tray,steel,0,.176,0,.163,.031,.141,.006);
  disc(tray,dark,0,.201,0,.081,.036);
  disc(tray,steel,0,.225,0,.091,.017);
  disc(tray,amber,0,.234,0,.091,.004);
  for(const r of [.068,.076,.084])ring(tray,dark,0,.236,0,r,.0008);
  const holder=joint(tray,'Probe wafer datum',0,.24);
  dock(h,holder);
  const seat=api.slot(holder,'05-07','Probe chuck',0,0,0);
  const arms=[positioner(api,h,p,-1),positioner(api,h,p,1)];
  const source=joint(api.stations['05-07'],'Virtual source meter',.309);
  box(source,dark,0,.022,-.092,.312,.042,.218,.007);
  box(source,dark,0,.308,-.153,.082,.531,.053,.005);
  box(source,enamel,0,.056,.061,.394,.096,.26,.012);
  box(source,enamel,0,.127,.012,.394,.069,.125,.011);
  box(source,enamel,.158,.125,.119,.078,.077,.144,.009);
  const controls=deck(h,source,-.02,.150,.151,.294);
  const bias=dial(api,h,controls,-.081,.009,'bias','mV','Source voltage');
  const sweep=key(api,h,controls,.050,0,'sweep','SWEEP','Acquire a bipolar sweep',.120);
  text(source,'SOURCE   /   10 mA LIMIT',-.032,.053,.192,.217,.023);
  for(const side of [-1,1]){
    const color=side<0?orange:black,x=.163;
    disc(source,dark,x,.094+side*.028,.193,.019,.008,half);
    disc(source,color,x,.094+side*.028,.207,.010,.027,half);
    jumper(source,color,[[x,.094+side*.028,.219],[.142,.044+side*.016,.238],[.031,.012,.219+side*.011],
      [-.172,.012,.218+side*.011],[-.238,.044,.136],[-.24,.066,.059]]);
  }
  const main=monitor(api,h,source,'Live DC probes',0,.308,-.047,.425,-.137,plot);
  const report=monitor(api,h,source,'Paired device report',0,.588,-.078,.425,-.063,compare);
  h.flush();
  let prev,lastPair,active,lastTest,free=true,flash=0,summary=[],serial=0;
  return (s,held,dt)=>{
    const w=seated(s,'05-07',held),q=s.meter;
    const down=q.leftTip||q.rightTip,z=down?.024:.143;
    if(down||free)tray.position.z=slide(tray.position.z,z,.48*dt);
    const left=arms[0](q,dt,tray.position.z===.024),right=arms[1](q,dt,tray.position.z===.024);
    active=left||right;free=!active&&!down;
    const moving=active||z!==tray.position.z;
    seat.userData.busy=moving;
    bias(1.55-[-100,-50,-10,10,50,100].indexOf(q.bias)*.62);
    if(lastTest!==w?.test){
      if(w?.test)flash=.32;
      lastTest=w?.test;
    }
    flash=Math.max(0,flash-dt);sweep(flash>0);
    const read=!moving&&q.leftTip&&q.rightTip;
    const stamp=[tag(w),q.leftPad,q.rightPad,q.leftTip,q.rightTip,q.bias,moving,w?.test?.mv,w?.test?.a,w?.test?.b].join('|');
    if(prev!==w?.pattern||lastPair!==stamp){
      prev=w?.pattern;lastPair=stamp;
      const measured=api.probe?null:w?.stage==='blank'?{ohms:null,status:'open',ma:0,mv:q.bias}:read&&observe(w,q);
      main(++serial,w,q,read?measured:null,moving);
    }
    const {a,b}=s.wafers;
    if(a!==summary[0]||b!==summary[1]||a.optical!==summary[2]||b.optical!==summary[3]||
       a.test!==summary[4]||b.test!==summary[5]||a.rev!==summary[6]||b.rev!==summary[7]){
      summary=[a,b,a.optical,b.optical,a.test,b.test,a.rev,b.rev];
      report(++serial,a,b);
    }
  };
}

export function inspect(api){
  const image=api.stations['05-02']&&optical(api),dc=api.stations['05-07']&&probe(api);
  return (s,held,dt)=>{
    if(api.stations['05-02']?.visible)image(s,held,dt);
    if(api.stations['05-07']?.visible)dc(s,held,dt);
  };
}
