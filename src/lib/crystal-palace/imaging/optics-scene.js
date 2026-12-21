import {InstancedMesh,Matrix4,CircleGeometry,Mesh,Vector3,TubeGeometry,CatmullRomCurve3,MeshBasicMaterial} from 'three';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {sample as mounted} from './session.js';
import {ids,controls,handles,bands,path,periods,widths,array} from './optics.js';
import {opticsDisplay} from './optics-display.js';

const half=Math.PI/2,tau=Math.PI*2;
const approach=(v,to,step)=>Math.abs(v-to)<=step?to:v+Math.sign(to-v)*step;
const colors=[0x6cacff,0x7bffb2,0xff8273];
const trims=[0x356577,0x186466,0x713e39,0x435873,0x245693,0x27726a,0x326071,0x32436c,0x433b55,0x1c6464];
const key=(id,k)=>'optics:'+id+':'+k;
const turn=(api,command,value)=>{
  const [,id,op]=command.split(':');
  const paired=handles[id]?.[1]===op?key(id,handles[id][0]):null;
  const t=Math.min(1,Math.abs(api.travel(command)??(paired?api.travel(paired):0)??0));
  return value?1-t:t;
};
function lead(p,mat,points,r=.003){
  const path=new CatmullRomCurve3(points.map(v=>new Vector3(...v)));
  const cable=new Mesh(new TubeGeometry(path,30,r,8,false),mat);
  cable.name='Jacketed patch lead';p.add(cable);return cable;
}
function bolts(h,p,x,y,z,w,d){
  for(const i of [-1,1])for(const j of [-1,1]){
    h.disc(p,h.steel,x+i*w,y,z+j*d,.004,.003);
    h.box(p,h.black,x+i*w,y+.0016,z+j*d,.005,.0004,.001,0,0,.67);
  }
}
function collar(h,p,x,y,z,r){
  h.disc(p,h.steel,x,y,z,r,.029,half);
  h.disc(p,h.dark,x,y,z+.015,r*.85,.003,half);
  h.ring(p,h.brass,x,y,z+.016,.56*r,.002,0);
  h.disc(p,h.black,x,y,z+.018,.4*r,.003,half);
}
function ribbed(h,p,x,y,z,r,d,mat){
  h.disc(p,mat,x,y,z,r,d,half);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    h.box(p,h.black,x+r*Math.sin(a),y+r*Math.cos(a),z,.0025,.002,d*.86,0,0,0,-a);
  }
}
export function item(id){
  const h=palette(0xcadacb,0x296957),group=joint(null,id);
  const {disc,ring,box,text,steel,brass,black,band}=h;
  const opaque=id==='opt-stop',lens=id==='opt-lens';
  const accent=opaque?h.red:lens?band:h.amber;
  const glass=paint('Coated optic',lens?0x79ddf4:0x735957,.23,.18,{transparent:true,opacity:lens?.38:.78});
  disc(group,black,0,.004,0,.043,.008);
  disc(group,steel,0,.011,0,.039,.007);
  ring(group,accent,0,.013,0,.034,.002);
  disc(group,black,0,.02,0,.013,.019);
  disc(group,brass,0,.026,0,.008,.012);
  box(group,accent,0,.019,.037,.068,.026,.013,.003);
  text(group,opaque?'STOP':lens?'LENS':'½ ND',0,.019,.044,.064,.021,0,
    opaque?'#983c30':lens?'#205653':'#805627');
  ring(group,black,0,.060,0,.029,.006,0,half);
  ring(group,steel,-.005,.060,0,.026,.0017,0,half);
  ring(group,accent,.005,.060,0,.027,.002,0,half);
  disc(group,opaque?black:glass,0,.060,0,.025,lens?.008:.002,0,0,half);
  if(opaque)box(group,h.red,0,.06,.033,.011,.04,.004);
  if(lens)for(const sign of [-1,1])ring(group,glass,sign*.005,.060,0,.016,.0015,0,half);
  h.flush();return {group,update(){}};
}

// Weighted slide switches, engraved bezels and sprung keys share the same
// finger targets as their VR controls. Detents rotate the knurled hubs.
function deck(api,h,p,id){
  const {steel,dark,black,brass,band,text,box,disc,ring}=h;
  const panel=joint(p,'Optical control rail',0,.084,.149);panel.rotation.x=-.18;
  box(panel,dark,0,0,-.018,.559,.136,.046,.009);
  const pitch=.54/controls[id].length;
  const updates=controls[id].map(([op,label,kind],i)=>{
    const x=(i-(controls[id].length-1)*.5)*pitch;
    const command=key(id,op),act=joint(panel,label+' linkage',x,.013,.008);
    const proxy=(w,height,d,mode)=>api.control(panel,command,label,x,.013,.033,w,height,d,mode);
    text(panel,label,x,-.048,.006,Math.min(.119,pitch*.95),.024);
    if(kind==='lever'){
      box(panel,black,x,.013,.005,.064,.088,.009,.004);
      box(panel,steel,x,.013,.011,.022,.081,.006,.002);
      box(panel,black,x,.013,.015,.014,.07,.004);
      disc(act,steel,0,0,.021,.007,.046,half);
      disc(act,band,0,0,.04,.013,.067,0,0,half);
      for(const sign of [-1,1])ring(act,brass,sign*.027,0,.04,.013,.0018,0,half);
      const lamp=joint(panel,'Enabled',x+.039,.046,.011);
      disc(lamp,h.lamp,0,0,0,.005,.005,half);
      proxy(.08,.09,.062,'lever');
      return (o,dt)=>{
        lamp.visible=o[op];act.rotation.x=approach(act.rotation.x,.62-1.24*turn(api,command,o[op]),10*dt);
      };
    }
    if(kind==='button'){
      box(panel,black,x,.014,.01,.092,.058,.01,.005);
      box(act,h.green,0,0,.016,.081,.047,.023,.005);
      text(act,label,0,0,.028,.08,.025,0,'#197869');
      proxy(.092,.063,.048,'button');
      let previous,remaining=0;
      return (o,dt,s)=>{
        const last=s.history.at(-1);
        if(previous!==last&&last?.control===command)remaining=.15;
        previous=last;remaining=Math.max(0,remaining-dt);
        act.position.z=approach(act.position.z,remaining>0?-.003:.008,dt*.21);
      };
    }
    disc(panel,black,x,.014,.008,.036,.006,half);
    ring(panel,steel,x,.014,.011,.034,.0015,0);
    for(let j=-5;j<=5;j++){
      const a=j*.456;
      box(panel,j?steel:brass,x+.041*Math.sin(a),.014+.041*Math.cos(a),.006,.002,j%5?.005:.009,.001,0,0,0,-a);
    }
    ribbed(h,act,0,0,.018,.029,.031,dark);
    disc(act,steel,0,0,.034,.026,.004,half);
    disc(act,black,0,0,.037,.022,.004,half);
    box(act,brass,0,.018,.04,.004,.018,.002);
    proxy(.08,.08,.062,'dial');
    const zero=({level:4,flux:4,drive:4,band:1,color:1,cal:1,width:1,period:1,
      exposure:2,gain:1,phase:3,amp:1,pupil:4,ratio:2,site:1,loss:3})[op]??0;
    return (o,dt)=>{act.rotation.z=approach(act.rotation.z,(zero-o[op])*.456,15*dt);};
  });
  return (o,dt,s)=>updates.forEach(fn=>fn(o,dt,s));
}
function casing(api,h,p,id){
  const rail=id==='11-06';
  const {box,text,disc,steel,black,dark,band,skin}=h;
  box(p,skin,0,.086,-.04,.57,.141,.328,.014);
  box(p,black,0,.016,-.034,.542,.018,.335,.004);
  box(p,dark,0,.156,-.016,.558,.009,.37,.004);
  for(const i of [-1,1]){
    for(let k=0;k<12;k++)box(p,black,i*.285,.095,-.14+.018*k,.001,.058,.008);
    for(const j of [-1,1])disc(p,black,i*.24,.006,.141*j,.022,.014);
    box(p,steel,.223*i,.307,-.174,.018,.298,.034,.003);
  }
  bolts(h,p,0,.161,-.015,.263,.167);
  const y=rail?.513:.469,z=rail?-.135:-.075,w=rail?.386:.433;
  const panel=joint(p,'Telemetry',0,y,z);
  box(panel,skin,0,0,-.027,.484,w*9/16+.05,.064,.014);
  box(panel,black,0,0,.004,w+.018,w*9/16+.018,.007,.004);
  box(panel,band,0,w*9/32+.022,-.022,.476,.016,.048,.003);
  for(let i=0;i<7;i++)box(panel,dark,.244,.008+.015*i,-.024,.009,.005,.041);
  for(const i of [-1,1])box(panel,dark,.223*i,-.032,(-.164-z)/2-.03,.016,.044,.164+z);
  const c=api.screen(panel,id+' · Optical telemetry',0,0,.009,w,w*9/16);
  
  return opticsDisplay(c,id);
}

function specimenSeat(api,h,p,id,x,y,z){
  const {disc,ring,box,text,steel,brass,dark,black}=h;
  disc(p,black,x,y-.009,z,.092,.016);
  disc(p,dark,x,y-.002,z,.086,.004);
  ring(p,steel,x,y,z,.087,.0018);
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    box(p,i%6?steel:brass,x+.083*Math.sin(a),y+.0002,z+.083*Math.cos(a),.0017,.0005,i%6?.003:.007,0,0,a);
  }
  text(p,'CARRIER',x,y-.015,z+(id==='11-06'?.104:.093),.098,.021);
  return api.slot(p,'img-'+id,'Imaging carrier',x,y,z);
}
function breadboard(api,h,p,id){
  const {disc,ring,box,text,black,steel,dark,brass}=h;
  const z=.077,y=.192,axis=y+.060;
  box(p,steel,0,y-.016,0,.554,.032,.36,.004);
  // A single indexed grid avoids hundreds of hidden cylinder walls on Quest.
  const holes=new InstancedMesh(new CircleGeometry(.0028,10),black,21*13);
  const matrix=new Matrix4().makeRotationX(-half);
  holes.name='25 mm mounting pitch';
  for(let i=-10;i<=10;i++)for(let j=-6;j<=6;j++)
    holes.setMatrixAt((i+10)*13+j+6,matrix.setPosition(.025*i,y+.00025,.025*j));
  p.add(holes);
  // Three storage cones over the rear edge preserve a clear view of the rail.
  const shelf=joint(p,'Accessory shelf',0,.29,-.096);
  box(shelf,dark,0,-.009,0,.533,.018,.114,.005);
  for(const i of [-1,1])box(shelf,steel,.255*i,-.061,0,.023,.116,.103,.005);
  const seat=(parent,name,label,x,y,z)=>{
    disc(parent,black,x,y,z,.05,.002);
    ring(parent,brass,x,y+.001,z,.047,.0012);
    text(parent,label,x,y-(parent===shelf?.009:.016),z+(parent===shelf?.058:.104),.106,.022);
    return api.slot(parent,'opt-'+name,label,x,y+.001,z);
  };
  seat(shelf,'parka','STOP',-.169,0,0);seat(shelf,'parkb','ND',0,0,0);seat(shelf,'parkc','SPARE',.169,0,0);
  for(const sign of [-1,1])box(p,black,-.085,y+.003,z+sign*.046,.302,.006,.006);
  const carriage=joint(p,'Lens translation slide',-.15,y,z);
  seat(carriage,'rail','LENS',0,0,0);seat(p,'filter','FILTER',0,y,z);
  const dock=specimenSeat(api,h,p,id,.152,y+.002,z);
  const clamp=joint(p,'Swing clamp',.251,y+.031,z);
  disc(p,steel,.251,y+.016,z,.011,.036);
  disc(clamp,dark,0,0,0,.014,.025);
  api.control(clamp,key(id,'arm'),'Swing carrier clamp',-.019,.009,0,.060,.048,.044,'lever');
  box(clamp,brass,-.022,0,0,.053,.008,.017,.002);
  box(clamp,h.green,-.045,-.005,0,.023,.014,.025,.004);
  const head=joint(p,'Fold mirror',.152,axis+.039,z);
  box(p,dark,.250,.234,.008,.022,.110,.026,.005);
  box(p,steel,.208,axis+.042,.009,.101,.019,.02,.003);
  box(p,steel,.155,axis+.042,.044,.018,.019,.076,.003);
  box(head,black,0,-.028,0,.029,.067,.061,.004,0,0,.78);
  box(head,steel,-.012,-.038,0,.004,.061,.055,.001,0,0,.78);
  disc(p,black,-.25,axis,z,.025,.059,0,0,half);
  disc(p,steel,-.216,axis,z,.018,.012,0,0,half);
  box(p,black,-.25,y+.02,z,.026,.04,.024);
  for(let j=0;j<4;j++)ring(p,brass,-.258+j*.009,axis,z,.025,.0012,0,half);
  const coating=new MeshBasicMaterial({color:colors[0],transparent:true,opacity:.8,depthWrite:false});
  const guide=[0,1,2,3].map(i=>{
    const ray=joint(p,'Optical reference '+i);
    if(i<3)box(ray,coating,.5,0,0,1,.0035,.0035);
    else box(ray,coating,0,-.5,0,.0035,1,.0035);
    return ray;
  });
  return (o,dt,s,q)=>{
    const to=turn(api,key(id,'lock'),o.lock);
    clamp.rotation.y=approach(clamp.rotation.y,-half*(1-to),6*dt);
    dock.userData.busy=o.lock||clamp.rotation.y!==-half;
    carriage.position.x=approach(carriage.position.x,-q.spacing*.001,.075*dt);
    head.rotation.x=approach(head.rotation.x,o.dy*.04,dt);
    head.rotation.z=approach(head.rotation.z,o.dx*.04,dt);
    coating.color.setHex(colors[q.band]);
    coating.opacity=.2+.65*q.fiber;
    const positions=[-.21,carriage.position.x,0,.14];
    for(let i=0;i<3;i++){
      const ray=guide[i];
      ray.position.set(positions[i],axis,z);
      ray.scale.set(positions[i+1]-positions[i],1,1);
      ray.visible=!!(i<2?q.fiber:q.power);
    }
    const out=guide[3];
    out.visible=!!q.target;
    out.position.set(.14,axis,z);
    out.scale.y=.053;
    out.rotation.set(-o.dy*.08,0,o.dx*.08);
  };
}

// Each optical source stays enclosed. Colored pilot lamps represent the
// electronic drive, with the unselected arm mechanically bypassed.
function sources(api,h,p,id){
  const diode=id==='11-02',x=diode?.117:-.118;
  const {box,disc,ring,text,steel,dark,black,band,skin}=h;
  const body=joint(p,'Sealed reference module',x,.235,.04);
  box(body,diode?dark:steel,0,0,0,.248,.134,.200,.012);
  box(body,band,0,-.004,.103,.238,.11,.009,.003);
  for(let n=0;n<12;n++)box(body,black,-.104+n*.019,.068,-.01,.009,.020,.15,.002);
  const emitter=joint(body,'Opaque head',-.045,-.005,.108);
  ribbed(h,emitter,0,0,.015,.037,.027,black);
  disc(emitter,steel,0,0,.031,.03,.01,half);
  ring(emitter,black,0,0,.037,.026,.003,0);
  disc(emitter,black,0,0,.039,.023,.005,half);
  text(emitter,'CAP',0,0,.042,.04,.016);
  const lamp=joint(body,'Reference LED',.067,.018,.113);
  const luminous=new MeshBasicMaterial({color:colors[0]});
  ring(body,steel,.067,.018,.111,.015,.004,0);disc(lamp,luminous,0,0,.003,.012,.007,half);
  text(body,diode?'LD':'LED',.067,-.026,.109,.068,.022);
  const drive=joint(p,'Pilot harness',-x,.245,.044);
  box(drive,skin,0,0,0,.193,.163,.187,.01);
  for(const sign of [-1,1])collar(h,drive,sign*.043,-.025,.102,.018);
  text(drive,diode?'SEALED  /  LD':'SPECTRAL  /  LED',0,.047,.094,.179,.029);
  lead(drive,black,[[-.043,-.025,.122],[-.043,-.025,.151],[0,-.055,.161],[.043,-.025,.151],[.043,-.025,.122]]);
  const selector=joint(drive,'Selector indicator',0,.016,.096);
  box(selector,h.lamp,0,0,.001,.029,.012,.005,.002);
  for(let i=0;i<3;i++)box(drive,paint(bands[i],colors[i]),.044*(i-1),.016,.095,.036,.018,.002,.001);
  let phase=0;
  return (o,dt)=>{
    phase=(phase+dt*10)%periods[o.period];
    lamp.visible=(diode?o.diode:o.led&&!o.diode)&&(!o.pulse||phase<widths[o.width]);
    const channel=diode?o.color:o.band;
    luminous.color.setHex(colors[channel]);
    selector.position.x=approach(selector.position.x,.044*(channel-1),dt*.44);
  };
}
function gate(api,h,p){
  const {disc,ring,box,text,steel,skin,black,band}=h;
  const body=joint(p,'Clock distributor',0,.245,.022);
  box(body,skin,0,0,0,.501,.159,.208,.012);
  box(body,black,0,.028,.102,.462,.071,.014,.004);
  const lamps=[];
  for(let j=0;j<10;j++){
    const x=(j-4.5)*.044;
    ring(body,steel,x,.03,.111,.013,.0025,0);
    disc(body,band,x,.03,.111,.011,.004,half);
    const led=joint(body,'Pulse '+(j+1),x,.03,.115);
    disc(led,h.lamp,0,0,0,.011,.004,half);
    lamps.push(led);
  }
  for(let j=0;j<4;j++){
    const x=(j-1.5)*.113;
    collar(h,body,x-.031,-.036,.115,.016);
    text(body,['CLK','TRIG','OUT','SYNC'][j],x+.019,-.036,.107,.057,.023);
  }
  let time=0;
  return (o,dt)=>{
    time=(time+dt*24)%(10*periods[o.period]);
    const active=Math.floor(time/periods[o.period]);
    lamps.forEach((m,i)=>m.visible=!o.pulse||i===active&&time%periods[o.period]<widths[o.width]);
  };
}
function link(api,h,p,id){
  const {box,disc,ring,text,steel,black,dark,brass}=h;
  const body=joint(p,'Fiber coupling bench',0,.238,.063);
  box(body,dark,0,-.064,0,.512,.025,.188,.005);
  for(const j of [-1,1])disc(body,steel,0,-.042,j*.056,.005,.433,0,0,half);
  const receiver=joint(body,'Fiber receiver',-.148,0,0);
  box(receiver,h.skin,0,0,0,.168,.13,.157,.012);
  text(receiver,'RECEIVER',0,.017,.079,.126,.032);
  disc(receiver,steel,.094,0,0,.028,.038,0,0,half);
  disc(receiver,black,.11,0,0,.017,.021,0,0,half);
  const plug=joint(body,'Optical quick disconnect');
  const pull=joint(plug,'Pull axis',.082,.02,.052);
  pull.rotation.y=half;
  api.control(pull,key(id,'coupler'),'Slide fiber coupler',0,0,0,.069,.068,.053,'lever');
  disc(plug,brass,.014,0,0,.009,.041,0,0,half);
  disc(plug,steel,.052,0,0,.021,.052,0,0,half);
  for(let i=0;i<6;i++)ring(plug,black,.035+i*.007,0,0,.021,.0012,0,half);
  box(plug,h.band,.082,0,0,.029,.090,.108,.005);
  box(plug,h.green,.082,.033,.056,.031,.026,.028,.004);
  for(const sign of [-1,1])disc(plug,steel,.082,-.042,sign*.056,.011,.028,0,0,half);
  lead(plug,black,[[.093,0,0],[.128,0,0],[.135,-.02,-.095],[.094,-.04,-.126]],.006);
  const iris=joint(body,'Loss shutter',.156,.011,.025);
  box(body,h.skin,.154,.006,.010,.109,.116,.135,.004);
  box(body,dark,.154,.015,.08,.075,.067,.007,.005);
  box(iris,brass,0,0,.06,.057,.008,.006,.001);
  text(body,'COUPLER',.154,-.034,.084,.093,.023);
  return (o,dt)=>{
    const q=turn(api,key(id,'linked'),o.linked);
    plug.position.x=approach(plug.position.x,.005-q*.046,.19*dt);
    iris.position.y=approach(iris.position.y,.041-.009*o.loss,dt*.12);
  };
}
function detector(api,h,p,id){
  const {disc,ring,box,text,steel,brass,dark,black}=h;
  const rail=joint(p,'Detector track',0,.176,.043);
  box(rail,black,0,0,0,.498,.03,.199,.006);
  for(const z of [-.054,.054])disc(rail,steel,0,.031,z,.006,.45,0,0,half);
  for(let k=-20;k<=20;k++)box(rail,k===0?brass:steel,.010*k,.016,.079,.002,.001,k%4?.009:.022);
  const sensor=joint(rail,'Moving detector');
  const vernier=joint(sensor,'Vernier adjuster',0,.084,.034);
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    box(vernier,i?steel:brass,.044*Math.sin(a),.044*Math.cos(a),.002,.002,i?.004:.008,.002,0,0,0,-a);
  }
  api.control(sensor,key(id,'traverse'),'Turn detector ring',0,.084,.037,.103,.101,.046,'dial');
  box(sensor,dark,0,.032,0,.135,.027,.134,.003);
  box(sensor,brass,0,.041,.066,.003,.004,.021);
  disc(sensor,black,0,.084,0,.051,.056,half);
  disc(sensor,steel,0,.084,.029,.046,.006,half);
  disc(sensor,dark,0,.084,.035,.039,.009,half);
  disc(sensor,h.blue,0,.084,.041,.027,.003,half);
  ring(sensor,brass,0,.084,.043,.031,.0014,0);
  text(rail,'10% TAP',0,0,.101,.11,.022);
  const guide=joint(rail,'Tap fiducial',0,.084,.053);
  box(guide,h.lamp,0,0,0,.017,.002,.002);
  box(guide,h.lamp,0,0,0,.002,.017,.002);
  return (o,dt,s,q)=>{
    sensor.position.x=approach(sensor.position.x,o.tap*.030,.35*dt);
    vernier.rotation.z=approach(vernier.rotation.z,-o.tap*.46,dt*6);
    guide.visible=!!q.power;
  };
}
function photometer(api,h,p){
  const {box,disc,ring,black,steel,brass,band}=h;
  const cube=joint(p,'Dichroic cube',0,.242,.048);
  box(cube,black,0,0,0,.143,.137,.155,.008);
  box(cube,h.glass,0,0,.079,.114,.106,.008,.005);
  box(cube,brass,0,0,.082,.138,.006,.003,0,0,0,.72);
  for(const j of [-1,1]){
    const x=j*.184;
    box(cube,band,x,0,0,.120,.15,.14,.008);
    disc(cube,steel,j*.095,0,0,.022,.08,0,0,half);
    ring(cube,brass,j*.101,0,0,.023,.003,0,half);
    collar(h,cube,x,.031,.078,.017);
    h.text(cube,j===-1?'A':'B',x,-.046,.071,.065,.024);
    lead(cube,j===1?h.amber:h.green,[[x,.031,.096],[x,.031,.13],[j*.108,-.032,.143],[j*.046,-.033,.11],[j*.04,-.033,.086]]);
  }
  const balance=joint(cube,'A-B balance',0,.047,.088);
  disc(balance,h.lamp,0,0,0,.007,.007,half);
  return (o,dt,s,q,spec)=>{
    balance.position.x=approach(balance.position.x,(2-o.ratio)*.02,dt*.19);
    balance.visible=!!(spec&&o.lock&&q.target);
  };
}
function pupil(api,h,p,id){
  const {box,disc,black,steel,brass,dark}=h;
  const rack=joint(p,'Hologram reference enclosure',0,.237,.04);
  box(rack,dark,0,0,0,.485,.146,.135,.007);
  box(rack,black,0,0,.069,.418,.12,.007,.004);
  const cells=[];
  for(let j=-7;j<=7;j++){
    const m=joint(rack,'Phase strip '+j,j*.025,0,.078);
    box(m,h.green,0,0,0,.021,.071,.006);
    box(m,brass,0,.035,.004,.021,.003,.005);
    cells.push(m);
  }
  box(rack,h.glass,0,0,.094,.428,.126,.008,.004);
  for(const sign of [-1,1])disc(rack,steel,sign*.226,0,.074,.008,.009,half);
  return (o,dt)=>{
    const active=turn(api,key(id,'grating'),o.grating);
    cells.forEach((m,j)=>{
      const phase=(j-7)*o.ramp/17;
      m.visible=!active||Math.abs(j-7)<=o.pupil+1;
      m.position.y=approach(m.position.y,(phase-Math.floor(phase)-.5)*.041*active,dt*.23);
    });
  };
}
function cameraBody(api,h,p,id){
  const {box,disc,ring,dark,black,steel,band}=h;
  const housing=joint(p,'CMOS receiver',0,.243,.010);
  box(housing,h.skin,0,0,0,.331,.162,.188,.012);
  box(housing,dark,0,.008,.097,.179,.135,.011,.006);
  for(const sign of [-1,1]){
    for(let n=0;n<7;n++)box(housing,black,.126*sign,.053-.015*n,.095,.045,.007,.003);
    box(housing,black,.197*sign,-.007,.044,.078,.091,.045,.007);
    collar(h,housing,.209*sign,0,.062,.022);
    lead(housing,black,[[sign*.209,0,.085],[sign*.209,0,.121],
      [sign*.255,-.009,.115],[sign*.247,-.023,-.136],[sign*.132,0,-.136],[sign*.13,0,-.088]]);
  }
  const lens=joint(housing,'Mechanical shutter',0,0,.109);
  disc(lens,steel,0,0,.009,.064,.018,half);
  ribbed(h,lens,0,0,.038,.059,.041,black);
  ring(lens,band,0,0,.058,.052,.003,0);
  disc(lens,h.blue,0,0,.060,.046,.003,half);
  disc(lens,h.glass,0,0,.062,.043,.004,half);
  const blades=[-1,1].map(sign=>{
    const door=joint(lens,'Curtain '+sign);
    box(door,dark,0,0,.066,.049,.095,.003);
    return door;
  });
  let last,elapsed=1;
  return (o,dt)=>{
    if(last!==o.frames&&last!=null)elapsed=0;
    last=o.frames;elapsed=Math.min(1,elapsed+dt*3.5);
    const shift=.075-.05*Math.sin(Math.PI*elapsed)**2;
    blades.forEach((b,j)=>b.position.x=(j?1:-1)*shift);
    lens.rotation.z=approach(lens.rotation.z,.2*(o.exposure-3),5*dt);
  };
}
function arrayFixture(api,h,p,id){
  const {box,disc,brass,steel,dark,black,band}=h;
  const dock=specimenSeat(api,h,p,id,0,.188,.047);
  for(const sign of [-1,1]){
    box(p,black,.175*sign,.222,-.023,.031,.121,.048,.003);
    box(p,steel,.175*sign,.221,.01,.011,.118,.022);
    collar(h,p,.229*sign,.218,.056,.018);
    lead(p,sign<0?black:h.red,[[.229*sign,.218,.072],[.229*sign,.214,.121],
      [.182*sign,.184,.138],[.132*sign,.198,.083],[.091*sign,.182,.072]]);
  }
  const head=joint(p,'Array contact bridge',0,.305,.047);
  box(head,band,0,0,-.035,.386,.027,.043,.004);
  box(head,h.green,.121,0,-.012,.069,.024,.018,.004);
  api.control(head,key(id,'press'),'Move contact bridge',.121,0,-.008,.082,.051,.039,'lever');
  for(const sign of [-1,1])box(head,brass,.175*sign,-.011,-.033,.029,.036,.03,.004);
  const stage=joint(head,'Selected emitter');
  box(stage,black,0,0,-.012,.035,.024,.076,.003);
  disc(stage,steel,0,-.024,0,.018,.048);
  disc(stage,brass,0,-.047,0,.014,.009);
  const lamp=joint(stage,'Projected spot');
  disc(lamp,h.lamp,0,-.055,0,.009,.008);
  return (o,dt,s,q,spec)=>{
    const to=turn(api,key(id,'power'),o.power);
    head.position.y=approach(head.position.y,.304-.016*to,.13*dt);
    dock.userData.busy=o.power||head.position.y!==.304;
    const m=spec&&array(o,spec).metrics;
    stage.position.x=approach(stage.position.x,m?m.x*.0001:0,.2*dt);
    stage.position.z=approach(stage.position.z,m?-m.y*.0001:0,.2*dt);
    lamp.visible=!!(o.power&&spec);
  };
}
const devices={
  '11-06':breadboard,'11-01':sources,'11-02':sources,'11-03':gate,'11-07':link,
  '11-05':detector,'11-04':photometer,'11-09':pupil,'11-08':cameraBody,'11-10':arrayFixture
};
function instrument(api,id){
  const p=api.stations[id],h=palette(0xe7e5dc,trims[ids.indexOf(id)]);
  const draw=casing(api,h,p,id),updateControls=deck(api,h,p,id);
  const move=devices[id](api,h,p,id);
  h.flush();
  let dirty=true;
  return (o,dt,s,q,bench,arraySpec,change)=>{
    dirty=dirty||change;
    if(!p.visible)return;
    const spec=id==='11-10'?arraySpec:bench;
    if(dirty){draw(o,q,spec);dirty=false;}
    move(o,dt,s,q,spec);updateControls(o,dt,s);
  };
}
export function build(api){
  const machines=ids.map(id=>instrument(api,id));
  let previous,lastEvent,lastHeld,optical,bench,arraySpec;
  return (s,held=[],dt=.016)=>{
    const o=s.lab.optics,event=s.history.at(-1),reserved=held.join('/');
    const change=previous!==o||event!==lastEvent||reserved!==lastHeld;
    if(change){
      previous=o;lastEvent=event;lastHeld=reserved;
      bench=mounted(s,'11-06',held);
      arraySpec=mounted(s,'11-10',held);
      optical=path(s,held);
    }
    for(const step of machines)step(o,dt,s,optical,bench,arraySpec,change);
  };
}
