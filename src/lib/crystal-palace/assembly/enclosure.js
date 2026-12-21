// Handling fixtures for the Phase III enclosure benches. Coordinates are metres
// relative to the front edge of the work deck. The UV shields, enlarged nests
// and readouts are teaching accessories on the Palace equipment envelopes.
import * as T from 'three';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';

const pi=Math.PI,half=pi/2,tau=2*pi,clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const slide=(v,t,d)=>v+Math.sign(t-v)*Math.min(d,Math.abs(v-t));
const ink='#102c34',paper='#fff5d9',mint='#97f6d4',gold='#ffc36f',red='#ff9585';
const sides=[-1,1];

function hardwareKit(){
  const h=hardware();
  const {disc,box,steel,dark}=h;
  const black=paint('Graphite rubber',0x182528,.09,.61);
  const cobalt=paint('Deep blue powdercoat',0x1c4271,.2,.38);
  const copper=paint('Copper fittings',0xdd975f,.55,.29);
  const fog=paint('Guard glass',0x6fa997,.07,.15,{transparent:true,opacity:.19,depthWrite:false});
  const danger=paint('Vermilion switch',0xc54532,.18,.34);
  function screw(p,x,y,z,r=.004){
    disc(p,steel,x,y,z,r,.003,half);
    box(p,dark,x,y,z+.0017,r*1.39,r*.21,.0005,0,0,0,.64);
  }
  function hose(p,m,r,points){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    const mesh=new T.Mesh(new T.TubeGeometry(path,24,r,8),m);
    mesh.name='Flexible service line';p.add(mesh);return mesh;
  }
  function vents(p,x,y,z,w,n){
    for(let i=0;i<n;i++){
      const level=y+.012*i;
      box(p,black,x,level,z,w,.007,.003);
      box(p,steel,x,level+.004,z+.003,w,.002,.006,0,-.5);
    }
  }
  return {...h,black,cobalt,copper,fog,danger,screw,hose,vents};
}

// Two rates for display updates. Physical poses follow the simulation tick,
// while the small displays only repaint for a new reading or progress step.
function display(api,h,p,id,title,x,y,z,w,rx=0){
  const mount=joint(p,title+' · bezel',x,y,z);
  mount.rotation.x=rx;
  h.box(mount,h.dark,0,0,-.016,w+.027,w*.5625+.028,.029,.009);
  h.box(mount,h.black,0,0,-.002,w+.011,w*.5625+.012,.003);
  h.disc(mount,h.green,w*.454,-w*.281-.007,.002,.0035,.002,half);
  const source=api.screen(mount,title+' · enlarge',0,0,0,w,w*.5625);
  const ctx=source.getContext('2d');
  const bar=(x,y,w,d,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,d);};
  function text(value,x,y,size,color=paper,width=720,right=false){
    ctx.font='bold '+size+'px Arial, sans-serif';
    ctx.textBaseline='middle';ctx.textAlign=right?'right':'left';ctx.fillStyle=color;
    ctx.fillText(String(value),x,y,width);
  }
  let last='';
  return ({serial,status,readout,detail,note,progress,graphic,tone=mint})=>{
    const pct=Math.round(100*clamp(progress||0));
    const key=[serial,status,readout,detail,note,tone,pct].join('|');
    if(key===last)return;
    last=key;
    bar(0,0,768,432,ink);bar(0,0,768,69,paper);
    text(id+'    /    '+title,20,36,35,ink,507);
    text(serial||'EMPTY',747,36,32,ink,207,true);
    text(status,19,129,51,tone,460);
    text(readout,19,227,67,paper,465);
    text(detail,19,303,31,'#adcac8',465);
    bar(0,348,768,10,'#42615f');bar(0,348,7.68*pct,10,tone);
    bar(0,358,768,74,'#1f4446');text(note,19,396,33,gold,730);
    graphic?.(bar,text,pct);
    source.refresh();
  };
}

function key(api,h,p,id,text,tip,x,y,w=.081,warn=false){
  const cap=joint(p,tip,x,y,.002);
  h.box(p,h.steel,x,y,0,w+.010,.067,.015,.006);
  h.box(p,h.black,x,y,.009,w+.005,.062,.005,.003);
  h.box(cap,warn?h.danger:h.green,0,0,.015,w,.055,.023,.004);
  h.text(cap,text,0,0,.027,w-.004,.026,0,warn?'#ac4735':'#0d665d');
  api.control(cap,id,tip,0,0,.017,w+.004,.064,.034);
  return down=>{cap.position.z=down?-.006:.002;};
}

function encoder(api,h,p,id,legend,tip,x,y){
  const {disc,box,steel,enamel,black,dark}=h;
  const shaft=joint(p,tip,x,y,0);
  disc(p,steel,x,y,.003,.034,.01,half);
  disc(shaft,black,0,0,.024,.030,.036,half);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    box(shaft,dark,.030*Math.sin(a),.030*Math.cos(a),.025,.004,.003,.034,0,0,0,-a);
  }
  for(let k=-3;k<=3;k++){
    const a=k*.49;
    box(p,steel,x+.041*Math.sin(a),y+.041*Math.cos(a),.003,.0016,.009,.002,0,0,0,-a);
  }
  disc(shaft,steel,0,0,.044,.026,.004,half);
  disc(shaft,dark,0,0,.046,.021,.002,half);
  box(shaft,enamel,0,.017,.048,.004,.021,.002);
  h.text(p,legend,x,y-.051,.002,.087,.024);
  api.control(shaft,id,tip,0,0,.021,.072,.073,.053,'dial');
  return angle=>{shaft.rotation.z=angle;};
}

function deck(h,p,x,y,z,w,rx=-.41){
  const base=joint(p,'Operator keys',x,y,z);
  base.rotation.x=rx;
  h.box(base,h.steel,0,0,-.019,w,.141,.033,.008);
  h.box(base,h.dark,0,0,-.003,w-.007,.135,.007,.004);
  for(const a of sides)for(const b of sides)h.screw(base,a*(w/2-.012),b*.055,.001,.003);
  return base;
}

function feet(h,p){
  for(const a of sides)for(const b of sides){
    h.disc(p,h.black,a*.256,.006,-.228+b*.179,.020,.012);
  }
}

function cabinet(h,p,w,d){
  const {box,disc,steel,dark,black,enamel,vents,screw}=h;
  box(p,dark,0,-.452,-d,w-.014,.812,2*d-.026,.01);
  box(p,steel,0,-.027,-d,w,.052,d*2,.008);
  for(const sx of sides){
    for(const sz of sides){
      const x=sx*(w/2-.052),z=-d+sz*(d-.062);
      disc(p,black,x,-.886,z,.037,.028);
      disc(p,steel,x,-.853,z,.017,.053);
    }
    const x=w*.25*sx;
    box(p,enamel,x,-.450,-.012,w/2-.012,.776,.024,.009);
    for(const a of sides)for(const b of sides)screw(p,x+a*(w*.25-.031),-.45+b*.36,.001,.005);
    for(const a of sides)box(p,steel,sx*.062,-.285+a*.081,.018,.026,.026,.033,.004);
    box(p,dark,sx*.062,-.285,.038,.024,.18,.024,.006);
    vents(p,x,-.752,.001,w*.30,9);
    box(p,enamel,(w/2-.009)*sx,-.45,-d,.018,.78,2*d-.032,.006);
  }
}

// The little registration bars and the four-sided sniffer share the same
// coordinate system as the portable package. Rear, right, front, left.
const edges=['N','E','S','W'];
function perimeter(f){
  const u=(f+1)%1*4,q=u%1;
  if(u<1)return [q*2-1,-1];
  if(u<2)return [1,q*2-1];
  if(u<3)return [1-q*2,1];
  return [-1,1-q*2];
}
function seamDiagram(active,fault=-1,done=false,checks=[]){
  return (bar,text,progress)=>{
    bar(498,134,228,150,'#314d58');
    for(let i=0;i<4;i++){
      const [x,z]=perimeter((i+.5)/4);
      const tint=i===fault||checks[i]?.failed?red:checks[i]||done?mint:i===active?gold:'#74969b';
      text(edges[i],i===3?483:i===1?722:600,209+z*99,28,tint,42);
      bar(612+x*99-(x?6:102),209+z*62-(x?67:6),x?12:204,x?134:12,tint);
    }
    if(active>=0)text(edges[active],596,208,55,paper,60);
    if(progress>0&&progress<100){
      const [x,z]=perimeter(progress/100);
      bar(604+99*x,201+62*z,16,16,paper);
    }
  };
}
function trackDiagram(bar,text,pct){
  for(let n=0;n<4;n++){
    const x=529+n*56;
    const color=pct>=25*(n+1)?mint:gold;
    bar(x-13,121,26,33,color);
    bar(x-2,153,4,60-n*8,color);
    bar(x-17,209-n*8,19,4,color);
    bar(x-17,209-n*8,4,67+n*8,color);
    bar(x-28,266,26,29,color);
  }
}
function nest(api,h,p,id,title,x,y,z,board=false){
  const {box,disc,dark,steel,amber}=h;
  const g=joint(p,title,x,y,z);
  const w=board?.154:.123,d=board?.132:.099;
  box(g,steel,0,-.012,0,w,.019,d,.003);
  box(g,dark,0,-.002,0,w-.007,.004,d-.006);
  for(const a of sides)for(const b of sides){
    disc(g,a<0&&b<0?amber:steel,a*(w/2-.004),0,b*(d/2-.004),.0035,.008);
  }
  return api.slot(g,id,title,0,0,0);
}
function processKeys(api,h,p,id,go,spacing=.105){
  const start=key(api,h,p,'run:'+id,go,'Start · '+go,-spacing/2,0,spacing-.015);
  const abort=key(api,h,p,'abort:'+id,'ABORT','Cancel the current cycle',spacing/2,0,spacing-.015,true);
  return t=>{start(t.running);abort(false);};
}
function head(h,p,label,x,y,z){
  const carriage=joint(p,label,x,y,z);
  const {box,disc,cobalt,dark,steel,copper}=h;
  box(carriage,cobalt,0,.103,0,.091,.079,.076,.006);
  for(const i of sides)for(const j of sides)h.screw(carriage,i*.036,.103+j*.027,.039);
  for(let j=0;j<7;j++)box(carriage,dark,0,.084+j*.006,.039,.048,.003,.002);
  disc(carriage,steel,0,.048,0,.024,.050);
  disc(carriage,dark,0,.026,0,.027,.016);
  disc(carriage,copper,0,.013,0,.012,.011);
  disc(carriage,dark,0,.006,0,.005,.012);
  return carriage;
}
function gantry(h,p,x,y,d){
  const {box,disc,dark,steel}=h;
  for(const sign of sides){
    disc(p,steel,x+sign*.127,y,-d,.009,d*1.6,half);
    box(p,dark,x+sign*.127,y,-d*.25,.03,.037,.026,.004);
  }
  const axis=joint(p,'Cross slide',x,y,-d);
  for(const sign of sides){
    box(axis,dark,sign*.127,0,0,.043,.056,.071,.004);
    disc(axis,steel,0,.010*sign,0,.007,.265,0,0,half);
  }
  return axis;
}
function latch(api,h,p,id,x,y,z){
  for(const a of sides)h.box(p,h.steel,x+a*.075,y,z,.024,.030,.043,.005);
  const lever=joint(p,'Shutter handle',x,y,z+.029);
  h.box(lever,h.blue,0,0,0,.186,.038,.032,.006);
  h.text(lever,'GATE',0,0,.0162,.099,.026,0,'#204486');
  api.control(lever,'door:'+id,'Lift or lower gate',0,0,0,.188,.046,.042,'lever');
}
function floorTool(api,h,p,id){
  const weld=id==='08-08';
  const {box,text,disc,dark,steel,cobalt,enamel,black,amber,green,ring,screw,vents}=h;
  const width=weld?1.88:1.226,d=weld?.446:.366;
  cabinet(h,p,width,d);
  box(p,enamel,0,.422,-d-.141,width,.844,d*2-.282,.023);
  box(p,dark,0,.308,-.246,.834,.59,.078,.016);
  box(p,black,-.157,.312,-.220,.422,.557,.012);
  box(p,steel,-.156,.112,-.095,.459,.032,.228,.005);
  for(const [x,w] of [[-.415,(width-.836)/2],[.415,(width-.836)/2]]){
    const sx=Math.sign(x),cx=x+sx*w*.5;
    box(p,enamel,cx,.390,-.105,w,.774,.21,.009);
    box(p,cobalt,cx,.492,.003,w-.019,.023,.011);
    vents(p,cx,.119,0,w*.65,12);
    for(const a of sides)for(const b of sides)screw(p,cx+a*(w/2-.019),.39+b*.357,.005);
    if(weld){
      box(p,dark,cx,.625,0,.370,.146,.009);
      for(let i=0;i<11;i++)disc(p,i<7?green:amber,cx-.148+i*.029,.643,.012,.008,.015,half);
      for(let i=0;i<3;i++)box(p,steel,cx-.113+i*.114,.59,.013,.082,.014,.016);
    }
  }
  // Enclosed moving table with a window. Hold the shutter clear until
  // the carriage is fully home, then bring the head down to its focal plane.
  box(p,enamel,0,.687,-.088,.835,.204,.194,.011);
  box(p,cobalt,0,.594,.008,.835,.016,.010);
  for(const sx of [-.39,.063]){
    box(p,steel,sx,.321,-.034,.025,.583,.101,.004);
    box(p,dark,sx,.342,.021,.008,.481,.008);
  }
  const curtain=joint(p,'Interlocked shutter',-.165,0,.025);
  box(curtain,h.fog,0,.318,0,.429,.332,.004);
  box(curtain,enamel,0,.527,0,.434,.095,.021,.005);
  for(const x of [-.210,.210])box(curtain,cobalt,x,.312,0,.014,.353,.016);
  box(curtain,cobalt,0,.149,0,.434,.034,.020,.004);
  if(weld)latch(api,h,curtain,id,0,.147,.019);
  // A fixed strip above the opening covers the parked sliding glass.
  box(p,enamel,-.165,.666,.048,.454,.233,.021,.008);
  box(p,steel,-.165,.556,.057,.451,.013,.014);
  text(p,weld?'AMADA   /   SEAM CELL':'EVG   /   810',-.165,.628,.060,.351,.038);
  const stage=joint(p,'Loading shuttle',-.110,.162,-.050);
  box(stage,steel,-.072,-.027,0,.282,.022,.143,.006);
  for(const s of sides)box(p,dark,-.173+s*.099,.132,-.112,.013,.013,.254);
  const seat=nest(api,h,stage,id,'Package chuck',0,.003,0);
  const cap=weld?nest(api,h,stage,'cap','Lid receiver',-.145,.003,0):null;
  const jaws=[];
  if(weld){
    // A low, transverse slide supports both fingers as the lid clears its
    // pocket. Keep the fingers independent of the portable lid itself.
    for(const sign of sides){
      box(stage,dark,-.072,-.018,sign*.061,.255,.017,.013,.003);
      const finger=joint(stage,'Cover jaw');
      box(finger,steel,0,-.032,0,.021,.072,.011,.003);
      box(finger,cobalt,0,0,-sign*.009,.029,.010,.024,.002);
      box(finger,black,0,0,-sign*.022,.022,.009,.004);
      jaws.push({finger,sign});
    }
  }
  if(weld){
    // Independent supply holster, away from the two moving seats.
    const holster=joint(p,'Cover shelf',.245,.059,.007);
    box(holster,steel,0,-.018,-.036,.231,.031,.150,.006);
    nest(api,h,holster,'lidPark','Lid stock',0,.003,-.028);
    text(holster,'LID',0,-.016,.040,.102,.023);
  }
  text(stage,'PACKAGE',.011,-.025,.0716,.088,.018);
  if(weld)text(stage,'LID',-.132,-.025,.0716,.060,.018);
  box(p,enamel,.230,.374,-.103,.311,.412,.202,.007);
  const terminal=display(api,h,p,id,weld?'SEAM WELDER':'ACTIVATION',.225,.437,.027,.284,-.067);
  const panel=deck(h,p,.224,.229,.017,.298,-.14);
  const start=key(api,h,panel,'run:'+id,weld?'WELD':'START','Start cycle',weld?0:-.063,.006,.083);
  key(api,h,panel,'abort:'+id,'ABORT','Abort cycle',weld?.098:.063,.006,.083,true);
  let dial;
  if(weld){
    dial=encoder(api,h,panel,'fault:08-08','FAULT','Model a missed seam',-.096,.011);
    key(api,h,p,'unseal:08-08','UNSEAL','Remove lid for rework',-.316,.063,.102,true);
  }
  const torch=joint(p,weld?'Weld head':'Electrode',-.110,.258,-.132);
  const light=paint('Cycle light',weld?0xeda14c:0x8e8aff,.1,.2,{emissive:weld?0xff953d:0x8c7aff});
  let rail;
  const beam=joint(torch,'Active process');
  if(weld){
    rail=gantry(h,p,-.110,.401,.112);
    head(h,torch,'Objective',0,0,0);
    disc(beam,light,0,-.024,0,.0015,.048);
    disc(beam,light,0,-.048,0,.004,.003);
  }else{
    disc(torch,steel,0,.11,0,.083,.053);
    disc(torch,dark,0,.237,0,.031,.211);
    ring(torch,h.copper,0,.08,0,.072,.003);
    for(let j=-4;j<=4;j++)disc(beam,light,.014*j,.005,0,.003,.143);
  }
  return {seat,cap,stage,curtain,torch,rail,beam,start,dial,terminal,jaws};
}

const has=(s,held,id,slot)=>s.locations[id]===slot&&!held.includes(id);
function chamber(api,h,p,id){
  const {seat,cap,stage,curtain,torch,rail,beam,start,dial,terminal,jaws}=floorTool(api,h,p,id);
  const weld=!!cap;
  let travel;
  return (s,held,dt)=>{
    const a=s.assembly,t=a.tools[id],loaded=has(s,held,'pkg',id),hasLid=has(s,held,'lid','cap');
    const open=weld?t.open:!t.running;
    const pull=weld&&!t.running?Math.abs(api.travel?.('door:'+id)??0):0;
    const target=open?1:0;
    travel=slide(travel??target,target+(1-2*target)*.30*pull,dt*(pull?7:weld?1.5:3.5));
    const moving=travel!==target;
    const lift=ease(travel/.48),out=ease((travel-.48)/.52);
    curtain.position.y=lift*.327;
    stage.position.z=-.137+.109*out;
    seat.userData.busy=moving||t.running;
    if(weld){
      cap.userData.busy=seat.userData.busy;
      cap.position.x=.145*(1-ease((travel-.57)/.34));
      cap.position.y=.045*ease((1-travel)*10)-.035*ease((.58-travel)*10);
      const grip=ease((1-travel)*20)*ease((travel-.415)/.068);
      for(const {finger,sign} of jaws){
        finger.position.set(cap.position.x-.179,.010+cap.position.y,sign*(.069-.010*grip));
      }
      dial(-a.seam*.85);
    }
    const [u,v]=weld?perimeter(t.progress):[0,0];
    beam.visible=t.running&&!moving;
    torch.position.set(-.110+u*.048,weld?(t.running?.237:.274):.258,-.137+v*.035);
    if(rail)rail.position.z=torch.position.z;
    start(t.running);
    const bad=weld&&a.seam>=0;
    const finished=weld?a.sealed:a.activated;
    const ready=!moving&&loaded&&(!weld||hasLid||a.sealed);
    const status=moving?'TRAVEL':!loaded?'READY':t.running?(weld?'WELDING':'ACTIVATING'):
      finished?(weld?'SEALED':'ACTIVATED'):!ready?'NEED LID':open&&weld?'LOADED':'READY';
    terminal({
      serial:loaded?a.serial:null,status,
      readout:t.running?Math.floor(t.progress*100)+' %':weld?(bad?'Gap '+edges[a.seam]:'Full seam'):'SURFACE',
      detail:weld?(a.sealed?'Check at 08-09':'Simulated seam'):'Simulated activation',
      note:moving?'Wait for travel':t.running?'Cycle in progress':!loaded?weld?'Seat package on the right':'Seat an open package':
        !ready?'Fit the lid in the left tray':weld&&open?finished?'Take package or close to repair':'Close the gate':
        finished&&weld?'Open to unload or weld to repair':finished?'Take the activated package':weld?'Press WELD':'Press START',
      tone:bad?gold:mint,progress:loaded?t.progress:0,
      graphic:weld?seamDiagram(-1,a.seam,a.sealed):(bar,text,pct)=>{
        for(let i=0;i<9;i++)bar(514+25*i,155,9,97,pct>10*i?mint:'#598282');
        bar(497,131,239,13,paper);bar(497,268,239,13,paper);
      }
    });
  };
}

// A swiveling sniffer carriage indexes one side at a time. Showing the
// previously sampled side explicitly prevents an untested edge reading good.
function detector(api,h,p,id){
  const {box,disc,ring,text,hose,steel,dark,enamel,black,copper,amber}=h;
  box(p,steel,0,.048,-.228,.603,.082,.438,.011);
  box(p,enamel,0,.173,-.342,.597,.266,.196,.012);
  box(p,dark,-.139,.112,-.113,.288,.048,.188,.008);
  const cx=-.135,cz=-.121;
  const seat=nest(api,h,p,id,'Leak fixture',cx,.159,cz);
  ring(p,steel,cx,.143,cz,.093,.004);
  for(let i=0;i<4;i++){
    const [u,v]=perimeter((i+.5)/4);
    text(p,edges[i],cx+u*.103,.1375,cz+v*.084,.026,.018,-half);
  }
  const arm=joint(p,'Leak sniffer',cx,.149,cz);
  ring(p,black,cx,.149,cz,.091,.0035);
  box(arm,dark,0,.021,-.09,.033,.05,.03,.005);
  disc(arm,steel,0,.044,-.087,.010,.067,half);
  disc(arm,copper,0,.044,-.058,.008,.025,half);
  disc(arm,steel,0,.038,-.047,.004,.019);
  const spot=joint(arm,'Sniffer witness',0,.031,-.047);
  disc(spot,amber,0,0,0,.006,.008);
  const pipe=joint(p,'Service head',-.247,.267,-.216);
  for(let i=0;i<5;i++)disc(pipe,i%2?black:steel,0,0,.006*i,.018,.006,half);
  hose(p,black,.008,[[-.247,.267,-.191],[-.279,.236,-.135],[-.277,.171,-.050],[-.232,.146,-.121]]);
  // Moving needle, arc and major marks track the last measured order.
  disc(p,dark,-.124,.292,-.223,.082,.055,half);
  disc(p,enamel,-.124,.292,-.194,.073,.005,half);
  for(let j=-6;j<=6;j++){
    const v=j*.227;
    box(p,j>2?h.danger:dark,-.124+.058*Math.sin(v),.292+.058*Math.cos(v),-.191,.002,j%2?.006:.012,.001,0,0,0,-v);
  }
  const needle=joint(p,'Detector needle',-.124,.292,-.188);
  box(needle,h.danger,0,.023,0,.0026,.06,.001);
  disc(needle,steel,0,0,.002,.006,.005,half);
  text(p,'HLT   160',-.124,.262,-.188,.083,.021);
  const screen=display(api,h,p,id,'LEAK CHECK',.140,.326,-.114,.29,-.14);
  const panel=deck(h,p,.144,.158,-.042,.3,-.60);
  const select=encoder(api,h,panel,'side:'+id,'EDGE','Index sniffer around seal',-.096,.01);
  const run=key(api,h,panel,'run:'+id,'READ','Probe this edge',.008,0,.081);
  key(api,h,panel,'abort:'+id,'ABORT','Stop reading',.102,0,.077,true);
  let angle;
  return (s,held,dt)=>{
    const a=s.assembly,t=a.tools[id],loaded=has(s,held,'pkg',id);
    const k=t.side;
    const goal=k*half,err=goal-(angle??goal);
    angle=(angle??goal)+slide(0,Math.atan2(Math.sin(err),Math.cos(err)),dt*6);
    const moving=Math.abs(Math.sin((angle-goal)*.5))>.0001;
    arm.rotation.y=-angle;
    // A rectangular package is narrower in Z than X.
    arm.scale.z=1+.21*Math.abs(Math.sin(angle));
    select(-angle);run(t.running);
    seat.userData.busy=moving||t.running;
    const checks=loaded?a.checks??[]:[];
    const count=checks.filter(Boolean).length;
    const failed=checks.some(q=>q?.failed);
    const sample=!moving&&!t.running?checks[k]:null;
    const test=sample?.failed;
    spot.visible=!!t.running;
    needle.rotation.z=slide(needle.rotation.z,sample?(test?-1.11:.87):t.running?.9*Math.cos(t.progress*tau):1.33,dt*5);
    screen({
      serial:loaded?a.serial:null,status:!loaded?'READY':moving?'INDEXING':t.running?'SAMPLING':
        sample?(test?'LEAK':'PASS')+'  /  '+edges[k]:'SIDE '+edges[k],
      readout:sample?sample.rate.toExponential(1):'—',detail:count+' / 4 edges   ·   model units',
      progress:loaded?t.progress:0,tone:test?red:mint,
      note:!loaded?'Seat a sealed package':!a.sealed?'Needs lid at 08-08':t.running?'Sampling edge '+edges[k]:
        failed?'Leak · return to 08-08 to repair':count===4?'All four edges passed':sample?'Select the next edge':'Index EDGE, then READ',
      graphic:seamDiagram(k,-1,false,checks)
    });
  };
}

// Metering carriage with a glass barrel and a piston. The start/end ramps
// bring the nozzle into contact and clear the work before it can be lifted.
function dispenser(api,h,p,id){
  const {box,disc,ring,hose,text,steel,dark,enamel,cobalt,copper,black}=h;
  const x=-.147,z=-.118,y=.112;
  box(p,enamel,0,.044,-.228,.602,.088,.442,.014);
  box(p,steel,x,.089,-.171,.288,.009,.290);
  box(p,dark,x,.253,-.353,.299,.366,.149,.014);
  box(p,cobalt,x,.416,-.267,.296,.055,.026,.006);
  text(p,'ULTIMUS   V',x+.086,.417,-.253,.111,.023);
  const seat=nest(api,h,p,id,'Coating fixture',x,y,z);
  const bead=Array.from({length:4},(_,i)=>{
    const [u,v]=perimeter(i/4),[dx,dz]=perimeter((i+1)/4);
    const part=joint(p,'Encapsulant bead',x+u*.049,y+.011,z+v*.036);
    const length=Math.hypot((dx-u)*.049,(dz-v)*.036);
    part.rotation.y=Math.atan2((dx-u)*.049,(dz-v)*.036);
    box(part,h.amber,0,0,length/2,.003,.002,length,.0006);
    return part;
  });
  const axis=gantry(h,p,x,.307,.163);
  const holder=joint(axis,'Reservoir carriage');
  box(holder,steel,0,0,0,.078,.072,.04,.006);
  const barrel=joint(holder,'Cartridge',0,0,.041);
  disc(barrel,h.fog,0,.148,0,.024,.16);
  for(const j of [.072,.14,.222])ring(barrel,steel,0,j,0,.024,.003);
  disc(barrel,cobalt,0,.225,0,.030,.022);
  disc(barrel,steel,0,.243,0,.012,.025);
  disc(barrel,copper,0,.061,0,.020,.023);
  disc(barrel,black,0,.042,0,.011,.021);
  disc(barrel,steel,0,.016,0,.003,.032);
  for(let i=0;i<11;i++)box(barrel,dark,0,.089+i*.012,.024,i%5?.009:.018,.0018,.001);
  const piston=joint(barrel,'Metering piston');
  disc(piston,black,0,0,0,.022,.008);
  const resin=joint(barrel,'Encapsulant');
  disc(resin,h.amber,0,.125,0,.021,.105);
  const drop=joint(barrel,'Dispense witness');
  disc(drop,h.amber,0,-.002,0,.003,.006);
  hose(barrel,black,.004,[[0,.251,0],[.011,.279,-.053],[.051,.208,-.091],[.043,.152,-.108]]);
  box(p,enamel,.152,.258,-.279,.286,.365,.293,.013);
  const screen=display(api,h,p,id,'DISPENSER',.151,.331,-.100,.250,-.11);
  const keys=processKeys(api,h,deck(h,p,.151,.151,-.052,.269,-.53),id,'COAT');
  return (s,held)=>{
    const a=s.assembly,t=a.tools[id],loaded=has(s,held,'pkg',id);
    const depth=t.running?ease(t.progress/.14)*ease((1-t.progress)/.14):0;
    const dose=t.running?clamp((t.progress-.14)/.72):0;
    const [u,v]=perimeter(dose);
    for(let i=0;i<4;i++){
      bead[i].scale.z=clamp(4*dose-i);
      bead[i].visible=t.running&&bead[i].scale.z>0;
    }
    axis.position.z=z-.041+v*.038*depth;
    holder.position.x=u*.051*depth;
    barrel.position.y=y+.112-.307-.098*depth;
    piston.position.y=.18-dose*.071;
    resin.scale.y=1-.677*dose;
    resin.position.y=.0725*(1-resin.scale.y);
    drop.visible=depth>.97;
    keys(t);seat.userData.busy=t.running;
    screen({
      serial:loaded?a.serial:null,status:!loaded?'READY':t.running?'DISPENSING':a.coated?'COATED':'LOADED',
      readout:t.running?Math.round(dose*100)+' %':'PERIMETER',detail:'Encapsulant model',
      progress:loaded?t.progress:0,graphic:seamDiagram(t.running?Math.min(3,Math.floor(dose*4)):-1,-1,loaded&&a.coated),
      note:!loaded?'Seat the package':t.running?'Tracing the outer edge':a.coated?'Carry to board mount':'Press COAT'
    });
  };
}

function mill(api,h,p,id){
  const {box,disc,text,steel,dark,enamel,cobalt,copper,black}=h;
  const x=-.041,y=.142,z=-.113;
  box(p,dark,0,.043,-.231,.61,.080,.441,.013);
  box(p,enamel,0,.254,-.379,.605,.403,.152,.013);
  box(p,steel,-.109,.105,-.159,.38,.041,.287,.005);
  box(p,black,x,.249,-.297,.228,.298,.017);
  // Board magazine at the left, free of the moving spindle and shield.
  nest(api,h,p,'stock','Board stock',-.217,y,z,true);
  text(p,'STOCK',-.217,.105,-.013,.132,.022);
  text(p,'ROUTER',x,.105,-.013,.132,.022);
  box(p,dark,-.223,.19,-.255,.138,.055,.061,.007);
  for(let i=0;i<6;i++){
    const sx=-.272+i*.019;
    disc(p,steel,sx,.232,-.251,.007,.043);
    disc(p,copper,sx,.253,-.251,.008,.012);
    disc(p,steel,sx,.271,-.251,.003,.024);
  }
  const seat=nest(api,h,p,id,'Milling stage',x,y,z,true);
  // Cut marks belong to the fixture until the stock becomes a routed PCB.
  // On abort all four passes disappear with the cancelled cycle.
  const passes=Array.from({length:4},(_,i)=>{
    const start=(i-1.5)*.030,finish=i%2?.048:-.048,stop=i<2?-.026:.026;
    const channel=joint(p,'Trace '+(i+1),x+start,y+.0054,z-.05);
    const branch=joint(p,'Land '+(i+1),x+start,y+.0054,z+stop);
    box(channel,black,0,0,.5,.002,.0001,1);
    box(branch,black,Math.sign(finish-start)*.5,0,0,1,.0001,.002);
    return {channel,branch,start,finish,stop};
  });
  for(const s of sides){
    box(p,enamel,x+s*.097,.259,-.147,.018,.275,.282,.005);
    box(p,cobalt,x+s*.097,.277,-.012,.008,.312,.020,.003);
    disc(p,steel,x+s*.074,.282,-.154,.007,.262,half);
  }
  box(p,cobalt,x,.422,-.159,.225,.062,.311,.009);
  text(p,'LPKF   /   ProtoMat',x,.419,-.002,.204,.032);
  const shield=joint(p,'Interlocked shield',x,0,.001);
  const guard=joint(shield,'Retractable guard',0,.148,0);
  box(guard,h.fog,0,.113,0,.171,.236,.006);
  box(shield,steel,0,.148,0,.186,.022,.019,.005);
  latch(api,h,shield,id,0,.148,.008);
  const slideAxis=joint(p,'Cutter slide',x,.269,z);
  box(slideAxis,steel,0,.015,-.037,.174,.028,.033,.004);
  const spindle=head(h,slideAxis,'Spindle',0,0,0);
  const endmill=joint(spindle,'End mill');
  disc(endmill,steel,0,-.008,0,.0023,.016);
  for(const s of sides)box(endmill,copper,s*.002,-.008,0,.002,.016,.002,0,.21);
  box(p,cobalt,.185,.245,-.176,.223,.330,.257,.009);
  const screen=display(api,h,p,id,'PCB MILL',.185,.318,-.019,.199,-.11);
  const keys=processKeys(api,h,deck(h,p,.186,.148,-.035,.212,-.46),id,'ROUTE',.093);
  let travel;
  return (s,held,dt)=>{
    const a=s.assembly,t=a.tools[id],loaded=has(s,held,'board',id);
    const pull=t.running?0:Math.abs(api.travel?.('door:'+id)??0);
    const target=t.open?1:0;
    travel=slide(travel??target,target+(1-2*target)*.36*pull,dt*(pull?7:2));
    shield.position.y=.185*ease(travel);
    guard.scale.y=1-.72*ease(travel);
    const busy=t.running||travel!==target;
    seat.userData.busy=busy;
    keys(t);
    // Retract to traverse between contact lands, then lower onto copper.
    const u=clamp((t.progress-.07)/.86)*3.99999;
    const line=Math.floor(u),part=u-line;
    const down=t.running&&travel===0?ease(t.progress/.07)*ease((1-t.progress)/.07):0;
    const cut=ease((part-.12)/.1)*ease((1-part)/.11);
    for(const [i,pass] of passes.entries()){
      const {channel,branch,stop,start,finish}=pass;
      const length=clamp((u-i-.22)/.33)*(.05+stop);
      const width=clamp((u-i-.55)/.34)*(finish-start);
      channel.visible=t.running&&length>0;
      branch.visible=t.running&&width!==0;
      channel.scale.z=length;
      branch.scale.x=Math.abs(width);
      if(i===line){
        const prev=passes[i-1],traverse=ease(part/.12);
        const fromX=prev?.finish??start,fromZ=prev?.stop??-.05;
        spindle.position.x=(fromX+traverse*(start-fromX)+width)*down;
        slideAxis.position.z=z+(fromZ-traverse*(fromZ+.05)+length)*down-.097*(1-down);
      }
    }
    spindle.position.y=-.077*down-.029*cut*down;
    endmill.rotation.y=t.progress*16*tau;
    const stocked=has(s,held,'board','stock');
    screen({
      serial:loaded?'PCB 01':null,status:!loaded?'READY':t.running?'ROUTING':a.routed?'ROUTED':'BLANK',
      readout:t.running?'P'+(line+1):t.open?'OPEN':'LOCKED',detail:'4-channel coupon',
      progress:loaded?t.progress:0,graphic:trackDiagram,
      note:!loaded?stocked?'Move stock to the router':'Seat a board in the router':busy?'Wait for the spindle':
        !t.open?a.routed?'Open gate to unload':'Press ROUTE':a.routed?'Take board to 08-12':'Close the gate'
    });
  };
}

// A vacuum pickup on the registration slide places the package. Its origin is
// the same datum as the final, integrated package on the PCB, including Y.
function rework(api,h,p,id){
  const {box,disc,text,hose,black,copper,dark,steel,enamel,cobalt}=h;
  const px=-.215,bx=-.054,y=.122,z=-.113;
  box(p,dark,0,.041,-.222,.605,.078,.437,.011);
  box(p,h.green,-.134,.085,-.176,.331,.01,.327,.004);
  box(p,steel,-.135,.09,-.119,.319,.025,.172,.004);
  const board=nest(api,h,p,id,'PCB cradle',bx,y,z,true);
  const part=nest(api,h,p,'mount','Package receiver',px,y,z);
  text(p,'PACKAGE',px,.057,-.002,.107,.024);
  text(p,'PCB',bx+.013,.057,-.002,.072,.024);
  // Stand, interchangeable handpieces and leads.
  box(p,black,-.143,.110,-.361,.272,.068,.146,.011);
  for(const [i,color] of [[0,cobalt],[1,copper]]){
    const x=-.246+i*.096;
    const iron=joint(p,'Handpiece',x,.141,-.334);
    iron.rotation.x=-.28;
    disc(iron,dark,0,.04,0,.027,.093);
    disc(iron,steel,0,.085,0,.031,.013);
    disc(iron,copper,0,.099,0,.009,.020);
    disc(iron,black,0,.173,0,.017,.143);
    disc(iron,color,0,.134,0,.020,.059);
    disc(iron,steel,0,.236,0,.018,.009);
    for(let k=0;k<5;k++)disc(iron,black,0,.25+.005*k,0,.009-k*.0008,.004);
    hose(p,black,.005,[[x,.400,-.406],[x+.038,.43,-.412],[x+.050,.302,-.366],
      [x+.052,.194,-.309],[.038,.265+i*.03,-.296]]);
  }
  for(const x of [-.285,.017])box(p,steel,x,.204,-.203,.021,.251,.032,.005);
  for(const y of [.266,.299])disc(p,steel,-.134,y,-.196,.009,.321,0,0,half);
  const cart=joint(p,'Vacuum transfer');
  box(cart,cobalt,0,.279,-.164,.068,.059,.118,.007);
  for(const x of sides)h.screw(cart,.023*x,.278,-.104);
  const plunger=joint(cart,'Vacuum pickup');
  disc(plunger,steel,0,.099,0,.012,.143);
  disc(plunger,black,0,.014,0,.027,.028);
  for(let k=0;k<3;k++)disc(plunger,dark,0,.006+k*.009,0,.029,.004);
  // Opposed copper contact shoes spring down to the four peripheral lands
  // only after the package sits flush. Both retract before the cart homes.
  const shoes=joint(cart,'Spring contacts',0,0,z);
  for(const sign of sides){
    box(shoes,cobalt,sign*.028,.054,0,.065,.013,.016,.003);
    box(shoes,black,sign*.055,.046,0,.014,.019,.066,.002);
    for(const end of sides){
      disc(shoes,steel,sign*.055,.027,end*.026,.005,.034);
      disc(shoes,copper,sign*.055,.006,end*.026,.003,.012);
    }
  }
  // One row of detented registration knobs with angular witness strips.
  box(p,enamel,.169,.283,-.248,.267,.459,.380,.014);
  box(p,steel,.169,.419,-.042,.259,.170,.043,.009);
  box(p,dark,.169,.170,-.052,.254,.259,.050,.006);
  const screen=display(api,h,p,id,'REWORK',.169,.422,-.003,.233,-.09);
  const panel=deck(h,p,.169,.250,-.016,.271,-.48);
  const xDial=encoder(api,h,panel,'x:'+id,'X','Move registration X',-.088,.010);
  const yDial=encoder(api,h,panel,'y:'+id,'Y','Move registration Y',0,.010);
  const rDial=encoder(api,h,panel,'turn:'+id,'ROT','Rotate package',.088,.010);
  const keys=deck(h,p,.169,.097,-.016,.271,-.28);
  const start=key(api,h,keys,'run:'+id,'MOUNT','Mount package',-.088,.006,.074);
  key(api,h,keys,'abort:'+id,'ABORT','Abort placement',0,.006,.074,true);
  key(api,h,keys,'remove:'+id,'LIFT','Remove package for rework',.088,.006,.074,true);
  key(api,h,p,'zero:'+id,'HOME','Home registration',-.120,.045,.066);
  return (s,held)=>{
    const a=s.assembly,t=a.tools[id],pcb=has(s,held,'board',id),pkg=has(s,held,'pkg','mount')&&!a.mounted;
    const k=t.running?t.progress:0,carry=ease((k-.28)/.36),lift=ease((k-.15)/.13)*ease((.78-k)/.14);
    const move=carry*ease((1-k)/.13),tip=ease(k/.15)*ease((.94-k)/.16);
    const gx=t.x*.0006,gz=t.y*.0006;
    part.position.set((bx-px)*carry+gx*(1-carry),.053*lift+.005*carry,gz*(1-carry));
    part.rotation.y=-t.turn*half;
    cart.position.x=px+(bx-px)*move+gx*(1-move);
    plunger.position.y=y+.024+.086*(1-tip)+part.position.y;
    plunger.position.z=z+part.position.z;
    const contact=ease((k-.70)/.08)*ease((.865-k)/.056);
    shoes.position.y=y+.096-contact*.091;
    shoes.position.z=z+part.position.z;
    board.userData.busy=part.userData.busy=t.running;
    xDial(-t.x*.092);yDial(-t.y*.092);rDial(-t.turn*half);start(t.running);
    const aligned=!t.turn&&Math.max(Math.abs(t.x),Math.abs(t.y))<=4;
    screen({
      serial:pkg||pcb&&a.mounted?a.serial:null,
      status:t.running?'MOUNTING':!pcb?'NEED PCB':a.mounted?'MOUNTED':!pkg?'NEED PART':aligned?'ALIGNED':'OFFSET',
      readout:t.x+'  /  '+t.y,detail:'X / Y   µm       '+t.turn*90+'°',
      note:t.running?contact>.8?'Contacting four lands':'Placing package':!pcb?'Seat the routed board':a.mounted?'Take PCB or LIFT for rework':
        !a.routed?'Route the board at 08-11':!pkg?'Seat package on the left':!aligned?'Register X / Y and ROT or HOME':'Press MOUNT',
      tone:aligned?mint:gold,progress:pcb?t.progress:0,
      graphic:(bar)=>{
        bar(503,110,223,191,'#204946');
        for(const a of sides)for(const b of sides){
          bar(605+a*72,199+b*57,18,17,mint);
          const c=Math.cos(t.turn*half),d=Math.sin(t.turn*half);
          bar(610+4*t.x+a*72*c-b*57*d,204+4*t.y+b*57*c+a*72*d,8,8,aligned?paper:gold);
        }
        bar(551,205,126,3,'#71948a');bar(612,171,3,73,'#71948a');
      }
    });
  };
}

const instruments={'08-07':chamber,'08-08':chamber,'08-09':detector,'08-10':dispenser,'08-11':mill,'08-12':rework};
export function enclosure(api){
  const stations=[];
  for(const [id,build] of Object.entries(instruments)){
    const root=api.stations[id];
    if(!root)continue;
    const floor=build===chamber;
    const depth=id==='08-07'?.366:id==='08-08'?.446:.23;
    const p=joint(root,'Assembly · '+id,0,floor?.9:0,depth);
    const h=hardwareKit();
    if(!floor)feet(h,p);
    stations.push({root,update:build(api,h,p,id)});
    h.flush();
  }
  return (s,held=[],dt=.016)=>{
    for(const {root,update} of stations)if(root.visible)update(s,held,dt);
  };
}
