// The cell and reader occupy adjacent bench inserts. The dry PCB dock routes
// N1 to the working lead. The three poles dip together on a guided carriage.
import * as T from 'three';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {controls,display,palette} from './instruments.js';
import {getChannel,readMeter} from './network.js';

const front=Math.PI/2;
const poles=['we','re','ce'];
const move=(q,on,dt)=>Math.max(0,Math.min(1,q+(on?dt:-dt)));
const ease=t=>t*t*(3-2*t);

function chassis(h,p,tall){
  const {box,disc,dark,black,skin,steel,band}=h;
  const face=tall?.026:.102,height=tall?.546:.478;
  for(const x of [-.18,.18])for(const z of [-.134,.136]){
    disc(p,black,x,.006,z,.022,.012);
    disc(p,steel,x,.013,z,.024,.004);
  }
  box(p,dark,0,.024,0,.455,.021,.35,.006);
  box(p,skin,0,.029+height/2,(face-.168)/2,.448,height,face+.168,.012);
  box(p,band,0,height+.018,face-.007,.433,.012,.016,.002);
  if(tall){
    box(p,steel,-.076,.452,.042,.270,.143,.050,.006);
    box(p,steel,.149,.376,.041,.127,.321,.056,.005);
  }
  for(const side of [-1,1]){
    for(let i=0;i<12;i++){
      box(p,dark,.224*side,.081+i*.012,-.080,.001,.004,.088,.001);
    }
    for(const y of [.048,height-.007]){
      disc(p,steel,.211*side,y,face,.004,.003,front);
      box(p,black,.211*side,y,face+.002,.005,.001,.0008,0,0,0,.63);
    }
  }
}

function dock(api,h,p){
  const {box,disc,text,steel,dark,green,black,brass}=h;
  // The deck follows the board frame. Edge stops sit outside its 142 × 118 mm
  // outline, and the rear leaf spring meets the leftmost 30 mm pitch finger.
  box(p,steel,.108,.061,.094,.151,.056,.088,.008);
  const tray=joint(p,'Dry PCB dock',.108,.112,.119);
  tray.rotation.x=.36;
  box(tray,dark,0,-.021,0,.198,.042,.171,.008);
  box(tray,green,0,-.001,0,.143,.002,.120,.002);
  for(const k of [-1,1]){
    box(tray,steel,k*.076,.004,0,.009,.018,.128,.002);
    for(const z of [-.054,.054])disc(tray,black,k*.076,.013,z,.003,.001);
    box(tray,steel,k*.051,.002,.063,.031,.012,.007,.001);
  }
  box(tray,black,0,.007,-.068,.138,.021,.016,.003);
  box(tray,brass,-.045,.0063,-.057,.009,.002,.019,.001);
  text(tray,'N1   /   WORKING',0,.018,-.068,.115,.014,-front);
  text(tray,'SEAT BOARD',0,.0004,0,.116,.026,-front);
  text(tray,'09-12   /   DRY DOCK',0,-.018,.086,.172,.027);
  return api.slot(tray,'09-12','Cell board dock',0,0,0);
}

// A latched plunger physically seats its brass contact. A second indicator is
// visible from above the instrument, even when a controller obscures the cap.
function contact(api,h,p,i,material){
  const {box,disc,ring,text,dark,brass,lamp,steel}=h;
  const id=poles[i],x=-.106+(i-1)*.072,y=.308;
  const base=joint(p,id.toUpperCase()+' socket',x,y,.122);
  disc(base,dark,0,0,0,.027,.006,front);
  ring(base,steel,0,0,.003,.022,.002,0);
  const plug=joint(base,id.toUpperCase()+' latch');
  disc(plug,brass,0,0,-.010,.010,.025,front);
  disc(plug,material,0,0,.004,.020,.015,front);
  ring(plug,dark,0,0,.008,.019,.001,0);
  text(plug,id.toUpperCase(),0,0,.012,.029,.018);
  const signal=joint(base,id.toUpperCase()+' connected',0,.030,0);
  box(signal,lamp,0,0,0,.027,.005,.006,.001);
  api.control(plug,'cell:'+id,'Latch '+id.toUpperCase(),0,0,.003,.059,.055,.029);
  let travel=0;
  return (on,dt)=>{
    travel=move(travel,on,dt*8);
    plug.position.z=.024-.017*ease(travel);
    signal.visible=travel===1;
  };
}

function cord(p,x,material){
  // Local helix axis scales with the carriage, keeping both ends seated.
  const points=[];
  const r=.006;
  for(let i=0;i<=80;i++){
    const a=i*Math.PI/5;
    points.push(new T.Vector3(r*Math.sin(a),i*.075/80,r*(1-Math.cos(a))));
  }
  const mesh=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),96,.0014,6,false),material);
  mesh.name='Coiled lead';
  mesh.position.set(x,0,0);
  p.add(mesh);
  return y=>{
    mesh.position.y=y;
    mesh.scale.y=(.268-y)/.075;
  };
}

function bath(api,h,p){
  const {box,disc,ring,text,steel,skin,dark,amber,blue,green,glass,brass,black}=h;
  const materials=[green,blue,amber];
  const fluid=paint('Electrolyte',0x32ced9,.04,.18,{transparent:true,opacity:.44,depthWrite:false});
  const edge=paint('Glass edge',0xcbeef6,.16,.15,{transparent:true,opacity:.68,depthWrite:false});
  box(p,dark,-.106,.308,.068,.239,.080,.106,.007);
  const contacts=materials.map((color,i)=>contact(api,h,p,i,color));
  const tank=joint(p,'Immersion bath',-.106,0,.102);
  disc(tank,steel,0,.040,0,.085,.012);
  disc(tank,black,0,.047,0,.076,.004);
  h.turn(tank,glass,0,.048,0,[[0,0],[.071,0],[.075,.004],[.075,.105],[.071,.105],[.071,.006],[0,.006]],48);
  ring(tank,edge,0,.153,0,.073,.0025);
  ring(tank,edge,0,.052,0,.073,.002);
  for(let i=0;i<9;i++){
    box(tank,skin,0,.063+i*.010,.075,i%2?.011:.021,.001,.001);
  }
  const fill=joint(tank,'Solution level',0,.054,0);
  disc(fill,fluid,0,.034,0,.0708,.068);
  ring(fill,edge,0,.068,0,.069,.001);

  // Two linear guides constrain the yoke and keep the tips clear of the
  // rim throughout its stroke. The amber handle is integral to the yoke.
  for(const x of [-.063,.063]){
    disc(tank,steel,x,.151,-.064,.005,.233);
    disc(tank,dark,x,.042,-.064,.009,.014);
  }
  const arm=joint(tank,'Immersion carriage');
  box(arm,steel,0,.008,-.034,.145,.016,.103,.007);
  disc(arm,dark,0,.008,0,.071,.016);
  for(const x of [-.063,.063])disc(arm,black,x,.008,-.064,.009,.025);
  const coils=materials.map((material,i)=>{
    const x=(i-1)*.037,id=poles[i],r=[.006,.008,.007][i];
    disc(arm,material,x,.013,0,.013,.021);
    ring(arm,steel,x,.020,0,.013,.001);
    const tip=joint(arm,id.toUpperCase()+' tip',x,-.060,0);
    disc(tip,i===1?edge:skin,0,.039,0,r,.044);
    disc(tip,i===0?brass:i===1?steel:dark,0,.009,0,r*.82,.018);
    return cord(tank,x,material);
  });
  const pivot=joint(arm,'Handle hinge',-.085,.008,-.018);
  const grip=joint(pivot,'Immersion handle',0,0,.078);
  box(grip,steel,.012,0,-.034,.036,.015,.096,.003);
  box(grip,amber,0,0,0,.079,.033,.029,.006);
  text(grip,'DIP  ↕',0,0,.015,.069,.022);
  api.control(grip,'cell:down','Raise or lower the cell',0,0,0,.087,.051,.046,'lever');

  let stroke=0;
  return (state,dt)=>{
    contacts.forEach((update,i)=>update(state[poles[i]],dt));
    pivot.rotation.x=-.34*(api.travel?.('cell:down')??0);
    stroke=move(stroke,state.down,dt/.44);
    arm.position.y=.224-.066*ease(stroke);
    for(const coil of coils)coil(arm.position.y+.024);
    // Volume conservation for three immersed cylinders. The developing
    // meniscus follows the level of the liquid, not the carriage.
    const depth=Math.max(0,.122-(arm.position.y-.060));
    const area=.006**2+.008**2+.007**2;
    fill.scale.y=1+depth*area/(.071**2-area)/.068;
    return stroke>0&&stroke<1;
  };
}

function reader(h,p){
  const {box,disc,text,dark,steel,black,lamp}=h;
  box(p,dark,0,.466,.103,.403,.054,.012,.005);
  text(p,'REFERENCE 600+',-.110,.466,.110,.159,.028);
  const indicators=poles.map((id,i)=>{
    const x=.022+i*.069;
    disc(p,black,x,.466,.111,.009,.005,front);
    const light=joint(p,id.toUpperCase()+' continuity',x,.466,.115);
    disc(light,lamp,0,0,0,.006,.003,front);
    text(p,id.toUpperCase(),x+.025,.466,.110,.031,.019);
    return light;
  });
  // The custom readout is mounted above the front cell cable connector.
  box(p,steel,-.141,.216,.109,.124,.031,.015,.004);
  box(p,black,-.141,.216,.117,.092,.022,.007,.004);
  for(const x of [-.191,-.091])disc(p,dark,x,.216,.120,.004,.009,front);
  for(let row=0;row<2;row++)for(let i=0;i<9-row;i++){
    disc(p,h.brass,-.141+(i-4+row*.5)*.009,.212+row*.008,.121,.0016,.003,front);
  }
  text(p,'09-12   /   THREE-ELECTRODE LINK',.062,.216,.103,.251,.027);
  return state=>indicators.forEach((light,i)=>{light.visible=state[poles[i]];});
}

export function cell(api){
  const fixture=api.stations['09-12'],pot=api.stations['09-01'];
  const h=palette(0xebeae1,0x168782),r=palette(0xe3e5df,0x237e90);
  chassis(h,fixture,true);chassis(r,pot,false);
  const seat=dock(api,h,fixture),immerse=bath(api,h,fixture),lamps=reader(r,pot);
  const panels=[
    ['09-12',controls(api,h,fixture,'09-12',.149,.376,.109,true),
      display(api,h,fixture,'09-12',-.076,.452,.089,.280)],
    ['09-01',controls(api,r,pot,'09-01',0,.113,.141,false),
      display(api,r,pot,'09-01',0,.332,.135,.329)]
  ].map(([id,turn,draw])=>({id,turn,draw,stroke:0}));
  h.flush();r.flush();
  let last;
  return (s,held,dt=.016)=>{
    if(!fixture.visible&&!pot.visible)return;
    const p=s.assembly,c=p.cell;
    const moving=immerse(c,dt);
    seat.userData.busy=moving;
    lamps(c);
    const next=[p.serial,p.rev,s.locations.board,held.includes('board'),moving,c.down,c.we,c.ce,c.re,
      ...p.meters['09-01'].indices,...p.meters['09-12'].indices].join('/');
    for(const panel of panels){
      const saved=p.meters[panel.id].saved;
      if(last!==next||panel.saved!==saved){
        if(last&&saved&&saved!==panel.saved)panel.stroke=1;
        panel.saved=saved;
        panel.channel=getChannel(s,panel.id);
        if(api.probe)continue;
        const q=readMeter(s,panel.id,held);
        panel.draw(panel.channel,moving?{...q,status:'invalid',value:'—',detail:'Carriage moving',curve:[]}:q);
      }
      panel.turn(panel.channel,Math.max(panel.stroke,api.travel?.(panel.channel.key.id)??0));
      panel.stroke=Math.max(0,panel.stroke-dt*8);
    }
    last=next;
  };
}
