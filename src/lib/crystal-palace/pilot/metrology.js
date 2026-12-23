// Metric workbenches registered to the local DektakXT and ResMap 178 assets.
// The two auxiliary control wedges and enlarged measurement diagrams are
// simulation fixtures. The carrier occupies an actual 100 mm chuck position.
import { hardware, joint, paint, loadShell } from '../culture/fixtures-geometry.js';
import { atFilm, scanX, probeReading } from './film.js';

const ink='#102d32', paper='#f6efdb', accent='#7be6c2', gold='#ffc681', muted='#abc4c3';
const half=Math.PI/2, limit=x=>Math.max(0,Math.min(1,x));
function move(x,to,dt,speed){
  const step=Math.max(0,dt)*speed;
  return Math.abs(to-x)<=step ? to : x+Math.sign(to-x)*step;
}
const signed=n=>(n<0?'−':'+')+Math.abs(n).toFixed(4);
const proxy=p=>joint(p,'Proxy housing');

// Use the beam sequence rather than the stored material thickness. For a
// reverse traverse, the first acquired point belongs on the right of the plot.
function monitor(canvas,heading,render) {
  const ctx=canvas.getContext('2d');
  let last;
  const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const text=(str,x,y,size,col=paper,width=718,align='left')=>{
    ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='middle';
    ctx.font='bold '+size+'px Arial, sans-serif';ctx.fillText(str,x,y,width);
  };
  return (stamp,coupon,...data)=>{
    if(stamp===last)return;
    last=stamp;
    rect(0,0,768,432,ink);rect(0,0,768,62,paper);
    text(heading,21,32,30,ink,435);
    text(coupon?coupon.tag+'   /   R'+coupon.revision:'NO SAMPLE',746,32,27,ink,270,'right');
    rect(0,362,768,70,'#244245');
    render({ctx,text,rect},coupon,...data);
    canvas.refresh();
  };
}

function plotScan({ctx,text,rect},coupon,q){
  const trace=coupon?q.trace:[],n=trace.length;
  const done=n>0&&q.heightNm!=null;
  text(done?q.heightNm.toFixed(1)+' nm':q.running?Math.floor(100*q.progress)+'%':'— nm',21,111,63,accent,344);
  text(q.position.toUpperCase()+'     '+(q.reverse?'← REV':'FWD →'),744,105,34,paper,355,'right');
  const yMax=Math.ceil(Math.max(50,...trace)/50)*50;
  const top=170,left=103,w=632,h=135;
  for(let i=0;i<=4;i++)rect(left,top+h*i/4,w,1,'#496b69');
  for(let i=0;i<=10;i++)rect(left+w*i/10,top,1,h,'#496b69');
  text(yMax,88,top,25,muted,77,'right');
  text('nm',88,236,24,muted,75,'right');text('0',88,305,25,muted,65,'right');
  if(n){
    ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.lineJoin='round';ctx.beginPath();
    let x=left;
    for(let j=0;j<n;j++){
      x=left+w*(q.reverse?1-j/200:j/200);
      ctx.lineTo(x,top+h-h*trace[j]/yMax);
    }
    ctx.stroke();
    if(q.running)rect(x-1,top,3,h,gold);
  }else text('NO TRACE',425,234,26,muted,340,'center');
  text('TRAVERSE    /    '+n+' SAMPLES',left,336,23,muted,631);
  text(q.running?'Scanning   ·   press SCAN again to stop':
    !coupon?(q.open?'Seat a coupon on the circular chuck':'Raise the hood to load'):
    done?'Select a new track or reverse the scan':'Set track to EDGE and press SCAN',21,398,30,gold);
}

function plotProbe({text,rect},coupon,q,r){
  const down=q.down&&!!coupon;
  text(r.ok?r.sheetOhms.toFixed(4)+' Ω/□':'— Ω/□',21,115,62,accent,456);
  text('SET   '+(q.polarity>0?'+':'−')+q.currentMa+' mA',744,108,34,paper,268,'right');
  rect(22,161,724,1,'#597979');
  // Schematic contact spacing is magnified. The 3D tips use 1 mm pitch.
  rect(31,293,311,12,coupon?gold:muted);
  for(let i=0;i<4;i++){
    const x=65+i*81,force=i===0||i===3,raised=i===1&&q.lifted;
    const c=raised?gold:force?paper:accent;
    text(['I+','V+','V−','I−'][i],x,193,25,c,75,'center');
    rect(x-7,215,14,24,c);
    rect(x-3,239,6,down&&!raised?54:25,c);
    if(down&&!raised)rect(x-7,289,14,5,c);
  }
  text('1 mm  /  TIP DETAIL',32,333,25,muted,310);
  text('SENSE VOLTAGE',389,201,25,muted,340);
  text(r.ok?signed(r.voltageMv)+' mV':'— mV',389,256,42,r.ok?paper:gold,355);
  text(!down?'RETRACTED':q.lifted?'V+ OPEN':r.ok?'CONTACT':'OPEN CIRCUIT',389,326,26,r.ok?accent:gold,338);
  text(!coupon?(q.open?'Seat a coupon on the circular chuck':'Raise the shield to load'):
    !down?'Pull the TIPS lever to engage':q.lifted?'Press V+ to restore the second contact':
    r.ok?'Reverse I± or raise TIPS to unload':r.message,21,398,30,gold);
}

// Sloping physical control deck below each display. Mesh colliders stay in
// the same frame as the moving knobs, lever and switch caps.
function consoleDeck(api,h,p,x,z,width){
  const {box,disc,text,dark,steel,enamel,green}=h;
  // The support wedge ends behind the face, clear of every legend.
  box(p,dark,x,.014,z,width,.026,.147,.006);
  for(let i=0;i<7;i++)
    box(p,dark,x,.028+.007*i,z-.0105*i,width-.012,.020+.014*i,.021,.002);
  const panel=joint(p,'Virtual control deck',x,.077,z);
  panel.rotation.x=-.85;
  box(panel,steel,0,0,0,width,.173,.027,.007);
  box(panel,dark,0,0,.013,width-.01,.162,.006,.004);
  for(const X of [-1,1])for(const Y of [-1,1]){
    disc(panel,steel,(width/2-.014)*X,.068*Y,.0165,.003,.002,half);
    box(panel,dark,(width/2-.014)*X,.068*Y,.0176,.004,.001,.0004);
  }
  function legend(x,label,w){text(panel,label,x,-.052,.017,w,.026);}
  function dial(x,id,label,caption){
    const axle=joint(panel,caption,x,.016,.018);
    disc(axle,steel,0,0,.005,.035,.009,half);
    disc(axle,dark,0,0,.022,.030,.034,half);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12;
      box(axle,steel,.029*Math.cos(a),.029*Math.sin(a),.023,.0018,.0018,.025);
    }
    disc(axle,steel,0,0,.04,.026,.003,half);
    disc(axle,dark,0,0,.042,.022,.003,half);
    box(axle,enamel,0,.013,.044,.005,.018,.001);
    for(const a of [-.99,0,.99])
      box(panel,enamel,x+.039*Math.sin(a),.016+.039*Math.cos(a),.0165,.002,.005,.001,0,0,-a);
    legend(x,label,.085);
    api.control(axle,id,caption,0,0,.022,.078,.08,.059,'dial');
    return index=>{axle.rotation.z=.99-index*.99;};
  }
  function key(x,id,label,caption,w,m=green){
    const cap=joint(panel,caption,x,.015,.02);
    box(panel,steel,x,.015,.018,w+.008,.066,.01,.005);
    box(cap,m,0,0,.012,w,.057,.024,.005);
    text(cap,label,0,0,.0246,w*.91,.029,0,
      m===green?'#176457':'#bc7836',m===green?'#ffffff':'#121f26');
    api.control(cap,id,caption,0,0,.015,w+.005,.071,.041);
    return on=>{cap.position.z=on?.010:.020;};
  }
  function lever(x){
    const pivot=joint(panel,'Tip carriage lever',x,.012,.026);
    box(panel,steel,x,.012,.020,.034,.087,.009,.004);
    box(panel,dark,x,.012,.025,.016,.081,.003,.001);
    disc(pivot,steel,0,0,.025,.006,.050,half);
    disc(pivot,green,0,0,.051,.014,.050,0,0,half);
    legend(x,'TIPS',.066);
    api.control(pivot,'tips','Lower or retract four tips',0,0,.044,.069,.085,.062,'lever');
    return down=>{pivot.rotation.x=(down-.5)*1.22;};
  }
  return {dial,key,lever};
}

function dock(h,stage,y){
  const {disc,ring,steel,green,dark,box}=h;
  disc(stage,steel,0,y-.002,0,.058,.004);
  disc(stage,dark,0,y-.0008,0,.051,.0016);
  ring(stage,green,0,y+.0003,0,.054,.002);
  box(stage,steel,0,y+.001,.0475,.028,.002,.003);
  for(const x of [-.0515,.0515])disc(stage,steel,x,y+.001,0,.00145,.003);
}

// Dimensions and joint offsets from 05-01/build-model.py. The stage parks
// forward for access, then returns under the fixed transducer for a scan.
export function profilometer(api){
  const h=hardware(),{box,text,disc,dark,steel,enamel,green,blue,glass,amber}=h;
  const p=joint(api.stations['05-01'],'DektakXT',.2165);
  const shell=proxy(p),hood=joint(p,'hood_hinge',0,.425,-.161);
  const stage=joint(p,'scan_stage',0,.16,.113),tower=joint(p,'stylus_tower',0,.346,.047);
  const lid=proxy(hood),slide=proxy(stage),arm=proxy(tower);
  box(shell,enamel,0,.077,0,.594,.132,.546,.009);
  box(shell,blue,0,.143,-.007,.548,.021,.455,.006);
  box(shell,enamel,0,.128,.251,.566,.100,.042,.006);
  box(shell,enamel,0,.199,-.244,.556,.164,.049,.009);
  for(const sign of [-1,1]){
    box(shell,enamel,sign*.274,.181,-.016,.038,.111,.480,.007);
    box(shell,steel,sign*.217,.233,-.083,.039,.203,.100,.006,0,0,sign*.38);
    for(const z of [-.184,.197])box(shell,dark,sign*.224,.006,z,.061,.012,.062,.003);
  }
  box(shell,steel,0,.344,-.086,.380,.041,.100,.007);
  box(shell,dark,-.537,.013,-.100,.243,.026,.158,.005);
  box(shell,dark,-.537,.129,-.110,.065,.229,.051,.004);
  box(shell,dark,-.537,.306,-.078,.386,.238,.038,.007);
  box(lid,glass,0,0,.112,.472,.007,.251,.002,.05);
  box(lid,glass,0,-.027,.303,.512,.007,.126,.002,.386);
  box(lid,glass,0,-.114,.394,.538,.007,.152,.002,1.10);
  box(lid,dark,0,-.177,.426,.512,.015,.011,.004);
  box(slide,dark,0,.001,0,.189,.028,.160,.003);
  box(slide,dark,0,.024,0,.138,.023,.119,.003);
  box(slide,steel,0,.041,0,.114,.019,.103,.003);
  box(slide,enamel,0,.053,0,.102,.006,.081,.002);
  box(arm,blue,0,.002,-.016,.145,.083,.101,.011);
  box(arm,dark,-.014,-.047,.007,.060,.016,.042,.002);
  box(arm,amber,-.015,-.061,.010,.037,.009,.027,.001);
  disc(arm,steel,0,-.074,.010,.001,.012);
  text(shell,'DektakXT',-.164,.086,.274,.133,.026,0,'#d7dddb','#253546');

  // Lock the hinge pins to the rear bulkhead and guide the transducer
  // against a pair of rails. These stay in place while the cover rotates.
  for(const sign of [-1,1]){
    box(p,steel,sign*.133,.35,-.195,.026,.164,.026,.005,-.42);
    disc(p,dark,sign*.133,.425,-.161,.014,.037,0,0,half);
    disc(p,steel,sign*.133,.425,-.161,.008,.041,0,0,half);
    box(p,dark,sign*.053,.322,-.028,.014,.111,.025,.003);
    disc(p,steel,sign*.053,.324,-.009,.005,.108);
    box(p,steel,sign*.164,.167,.067,.017,.022,.208,.003);
    for(let i=0;i<5;i++)disc(p,dark,sign*.164,.178,.001+i*.036,.003,.001);
  }
  box(p,blue,0,.341,-.045,.157,.055,.033,.004);
  box(p,steel,0,.356,-.028,.159,.013,.013,.002);
  // A short assist tab allows a seated operator to reach the open hood.
  const tab=joint(p,'Hood pull tab',.207,.164,.269);
  box(tab,dark,0,0,0,.12,.053,.018,.004);
  box(tab,green,0,0,.015,.106,.034,.022,.005);
  text(tab,'HOOD',0,0,.0267,.084,.021,0,'#12615a');
  api.control(tab,'hood','Close the raised hood',0,0,.016,.128,.068,.046,'lever');
  // Keep new grips in both the full and network-independent rigs.
  box(hood,green,0,-.182,.437,.154,.039,.022,.005);
  text(hood,'HOOD',0,-.182,.4485,.10,.026,0,'#12615a');
  api.control(hood,'hood','Lift or close the hood',0,-.182,.434,.178,.075,.064,'lever');
  dock(h,stage,.057);
  const seat=api.slot(stage,'stylus','Stylus stage',0,.057,0);
  box(stage,dark,0,.016,.078,.114,.029,.005,.002);
  text(stage,'100 mm',0,.016,.081,.083,.019);
  for(const sign of [-1,1])for(let j=0;j<4;j++)
    disc(stage,steel,sign*.076,.012,.101+j*.004,.009,.001,half);
  box(p,steel,0,.149,.196,.250,.012,.040,.003);
  for(let i=-10;i<=10;i++)
    box(p,dark,i*.010,.1553,.201,.00085,.0005,i%5?.009:.017);
  const redraw=monitor(api.screen(p,'Stylus profile',-.537,.307,-.053,.358,.2014),
    '05-01   /   PROFILOMETER',plotScan);
  const panel=consoleDeck(api,h,p,-.537,.155,.350);
  const position=panel.dial(-.106,'position','TRACK','Choose edge, bare or film');
  const reverse=panel.key(.003,'reverse','REV','Reverse traverse',.073,amber);
  const start=panel.key(.104,'scan','SCAN','Start or stop scan',.082);
  h.flush();
  const tint=paint('Smoked draft hood',0x5a99aa,.06,.22,{transparent:true,opacity:.12,depthWrite:false});
  loadShell('/equipment/05-01/dektakxt.glb',shell,
    {hood_hinge:hood,scan_stage:stage,stylus_tower:tower},['coupon_anchor','hood_handle'],
    n=>n.name==='hood_shell'?tint:undefined,api.cancelled??(()=>!p.parent));
  let open=1;
  return (s,held,dt)=>{
    const q=s.scan,id=atFilm(s,'stylus',held),coupon=s.coupons[id];
    const travel=api.travel?.('hood');
    const target=limit((q.open?1:0)+(q.running?0:travel||0));
    open=move(open,target,dt,3.2);
    hood.rotation.x=-1.11701*open;
    tab.visible=open>.70;
    const x=coupon ? (q.probeX??(.5-scanX(s))*.1) : 0;
    // Lift before translating the sample toward the user.
    const retracted=tower.position.y>=.341, z=q.running||!retracted ? .057 : .113;
    stage.position.z=move(stage.position.z,z,dt,.50);
    stage.position.x=q.running?x:move(stage.position.x,x,dt,.34);
    tower.position.y=move(tower.position.y,q.running&&stage.position.z===.057?.302:.346,dt,.5);
    seat.userData.busy=Math.abs(open-Number(q.open))>.01||
      (!q.running&&(!retracted||stage.position.z<.112||Math.abs(stage.position.x-x)>.0001));
    position(['edge','bare','film'].indexOf(q.position));
    reverse(q.reverse);start(q.running);
    redraw([id,q.open,q.position,q.reverse,q.running,q.trace.length,q.heightNm].join('|'),coupon,q);
  };
}

// 05-06/build-model.py locates the ResMap lifting head and loaded chuck at
// Z=29 mm. Offset the head to the uniform band of this witness, X=18 mm.
// Four separately modeled spring contacts retain the registered 1 mm pitch.
function fourPoint(api){
  const h=hardware(),{box,text,turn,disc,ring,dark,steel,enamel,green,amber,blue}=h;
  const p=joint(api.stations['05-06'],'ResMap 178',-.2225);
  const shell=proxy(p),shield=joint(p,'shield_hinge',0,.241,-.106);
  const stage=joint(p,'stage_xz',0,-.049,.100);
  const lid=proxy(shield),slide=proxy(stage);
  box(shell,enamel,0,.074,0,.296,.112,.474,.006);
  box(shell,enamel,0,.103,.237,.305,.162,.008,.003);
  box(shell,dark,0,.119,.031,.244,.024,.369);
  box(shell,dark,0,.184,-.119,.238,.110,.069,.004);
  box(shell,enamel,0,.228,-.188,.305,.050,.105,.004);
  for(const sign of [-1,1]){
    box(shell,enamel,sign*.137,.184,0,.028,.104,.468,.006);
    for(const z of [-.196,.196])disc(shell,dark,sign*.128,.009,z,.013,.018);
    disc(shell,steel,sign*.093,.139,.019,.003,.286,half);
  }
  text(shell,'ResMap   /   178',0,.106,.242,.256,.049,0,'#dbd0b5','#433f38');
  box(lid,dark,0,.006,.168,.244,.014,.332,.003);
  box(lid,dark,0,-.017,.329,.244,.060,.018,.003);
  box(slide,dark,0,.188,0,.138,.015,.183);
  disc(slide,dark,0,.200,0,.107,.013);
  for(const r of [.062,.086,.105])ring(slide,r>.100?amber:steel,0,.206,0,r,.001);
  box(shield,green,0,-.016,.346,.137,.034,.022,.006);
  text(shield,'SHIELD',0,-.016,.3575,.105,.022,0,'#12615a');
  api.control(shield,'shield','Lift or close probe shield',0,-.016,.343,.158,.064,.056,'lever');
  const tab=joint(p,'Shield pull tab',0,.050,.245);
  box(tab,dark,0,0,0,.141,.040,.012,.003);
  box(tab,green,0,0,.012,.124,.034,.012,.004);
  text(tab,'SHIELD',0,0,.0188,.102,.022,0,'#12615a');
  api.control(tab,'shield','Close the raised shield',0,0,.013,.16,.060,.039,'lever');
  dock(h,stage,.211);
  const seat=api.slot(stage,'probe','Four-point chuck',0,.211,0);
  // Contact planes are .162 m (tray) and .167 m (coupon).
  const actuator=joint(p,'Probe gantry',.018,0,.029);
  box(actuator,dark,0,.218,-.097,.043,.036,.052,.003);
  box(actuator,dark,0,.223,-.044,.035,.019,.096,.004);
  box(actuator,steel,0,.213,-.044,.018,.004,.093,.001);
  for(const sign of [-1,1])disc(actuator,steel,sign*.012,.198,-.004,.002,.044);
  const head=joint(actuator,'Four-point head',0,.175,0);
  box(head,steel,0,.033,0,.026,.034,.024,.002);
  disc(head,steel,0,.016,0,.0127,.015);
  disc(head,dark,0,.008,0,.0056,.009);
  box(head,blue,0,.043,.012,.009,.006,.004);
  const vPlus=joint(head,'V+ sprung contact');
  for(let i=0;i<4;i++){
    const m=i===0||i===3?amber:green;
    turn(i===1?vPlus:head,m,(i-1.5)*.001,0,0,
      [[0,0],[.0002,.0002],[.0002,.003],[.00032,.0031],[.00032,.0048]],12);
  }
  const host=joint(p,'Mapping console',.425,0,0);
  box(host,dark,0,.012,-.037,.233,.016,.137,.005);
  box(host,dark,0,.123,-.158,.056,.222,.028,.004);
  box(host,dark,0,.279,-.134,.345,.225,.030,.006);
  // Route the host lead over the bench behind the stage.
  for(let i=0;i<3;i++){
    const a=[[.152,.134,-.158],[.208,.012,-.158],[.410,.012,-.158]][i];
    const b=[[.208,.012,-.158],[.410,.012,-.158],[.425,.202,-.158]][i];
    disc(p,dark,(a[0]+b[0])/2,(a[1]+b[1])/2,a[2],.003,Math.hypot(b[0]-a[0],b[1]-a[1]),0,0,-Math.atan2(b[0]-a[0],b[1]-a[1]));
  }
  const redraw=monitor(api.screen(host,'Four-point readout',0,.279,-.118,.325,.18281),
    '05-06   /   FOUR TIPS',plotProbe);
  const panel=consoleDeck(api,h,host,0,.145,.346);
  const tips=panel.lever(-.129);
  const current=panel.dial(-.044,'current','mA','Select test current');
  const polarity=panel.key(.044,'polarity','I ±','Reverse polarity',.060,amber);
  const contact=panel.key(.125,'contact','V+','Lift or reseat V+',.060);
  h.flush();
  loadShell('/equipment/05-06/resmap-178.glb',shell,
    {shield_hinge:shield,stage_xz:stage},['film','arm','probe_lift','host'],
    undefined,api.cancelled??(()=>!p.parent));
  let open=1,lever=0;
  return (s,held,dt)=>{
    const q=s.probe,id=atFilm(s,'probe',held),coupon=s.coupons[id];
    const travel=api.travel?.('shield');
    open=move(open,limit((q.open?1:0)+(q.down?0:travel||0)),dt,3.5);
    shield.rotation.x=-1.70*open;
    tab.visible=open>.70;
    lever=move(lever,limit((q.down?1:0)-(api.travel?.('tips')||0)),dt,6.5);
    tips(lever);
    current([1,5,10].indexOf(q.currentMa));
    polarity(q.polarity<0);contact(q.lifted);
    const z=q.down||head.position.y<.174 ? .029 : .100;
    stage.position.z=move(stage.position.z,z,dt,.44);
    head.position.y=move(head.position.y,q.down&&stage.position.z===.029?.167:.175,dt,.064);
    vPlus.position.y=move(vPlus.position.y,q.lifted?.0023:0,dt,.032);
    seat.userData.busy=Math.abs(open-Number(q.open))>.01||(!q.down&&stage.position.z<.099);
    const seated=q.down&&head.position.y<=.16701;
    const value=probeReading(s,held);
    const r=!seated&&q.down?{ok:false,message:'Engaging contacts…'}:value;
    redraw([id,q.open,q.down,q.currentMa,q.polarity,q.lifted,seated,r.voltageMv].join('|'),coupon,q,r);
  };
}

export function metrology(api){
  const stylus=profilometer(api),probe=fourPoint(api);
  return (s,held,dt)=>{stylus(s,held,dt);probe(s,held,dt);};
}
