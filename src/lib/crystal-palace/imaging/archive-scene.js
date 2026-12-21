// Enlarged consoles and transport sleds share the same holder dimensions.
// All moving contacts, plugs and hit targets are children of their pivots.
import {joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {archiveDisplay} from './archive-display.js';
import {ids,nas,gpu,cpu,deck} from './archive.js';
import {frames,hasData,loaded} from './session.js';

const front=Math.PI/2,tau=2*Math.PI;
const ctl=(id,op)=>'archive:'+id+':'+op;
const follow=(a,b,step)=>a+Math.sign(b-a)*Math.min(Math.abs(b-a),step);
const specs={
  [nas]:[0x425361,0x13736d,'01-06     /     NAS    ·    WRITE ONCE'],
  [gpu]:[0x344451,0x993929,'01-03     /     GPU    ·    IMAGE PAIR'],
  [cpu]:[0xd2d8cd,0x20568a,'01-02     /     MODEL    ·    SECTION']
};
function screw(h,p,x,y,z){
  h.disc(p,h.steel,x,y,z,.0034,.002,front);
  h.box(p,h.black,x,y,z+.0012,.0048,.0008,.0008,0,0,0,-.73);
}
const driveX=id=>id===cpu?-.149:id===gpu?-.194:0;
function chassis(h,p,id,api){
  const {box,disc,steel,black,dark,skin,band,text}=h;
  for(const x of [-.245,.245])for(const z of [-.134,.145]){
    disc(p,black,x,.006,z,.023,.012);disc(p,steel,x,.013,z,.019,.005);
  }
  box(p,dark,0,.026,-.009,.579,.035,.403,.009);
  box(p,skin,0,.044,-.009,.573,.013,.396,.005);
  // Side cheeks leave a genuine clearance tunnel for the keyed cartridge.
  const opening=driveX(id);
  box(p,black,0,.189,-.073,.562,.143,.211,.010);
  box(p,black,0,.084,-.107,.562,.068,.143,.006);
  for(const d of [-1,1]){
    const edge=opening+.069*d;
    box(p,black,(edge+d*.281)/2,.083,0,Math.abs(d*.281-edge),.067,.067,.005);
  }
  box(p,skin,0,.202,.063,.57,.117,.085,.009);
  box(p,dark,0,.260,.069,.55,.005,.048,.001);
  for(const x of [-.277,.277]){
    box(p,steel,x,.102,-.033,.01,.117,.221,.002);
    box(p,black,x,.103,.078,.013,.120,.008,.002);
  }
  for(const x of [-.271,.271])for(const y of [.156,.247])screw(h,p,x,y,.106);
  for(const x of [-.105,.105])box(p,dark,x,.291,-.105,.042,.146,.048,.008);
  box(p,steel,0,.309,-.098,.303,.033,.064,.012);
  for(let i=-17;i<=17;i++)box(p,black,i*.014,.263,-.042,.007,.003,.056,.001);
  const screen=joint(p,'Tilting IPS display · '+id,0,.439,.014);
  screen.rotation.x=-.054;
  box(screen,black,0,0,-.055,.55,.335,.111,.013);
  box(screen,skin,0,0,-.018,.553,.333,.036,.011);
  box(screen,dark,0,-.009,.001,.520,.294,.006,.002);
  box(screen,band,0,.146,0,.545,.032,.012,.003);
  text(screen,specs[id][2],0,.146,.0061,.409,.027);
  for(const x of [-.257,.257])screw(h,screen,x,.146,.006);
  for(const x of [-.268,.268]){
    for(let j=0;j<18;j++)box(screen,black,x,.095-j*.012,.001,.007,.003,.002,.0008);
  }
  return archiveDisplay(api.screen(screen,id+' · Image data',0,-.008,.005,.506,.284625),id);
}
function latch(h,p,id,api){
  const {box,disc,black,steel,band,amber,text}=h;
  const x=-.232,y=.212;
  box(p,black,x,y,.107,.044,.077,.009,.004);
  for(const u of [-1,1])box(p,steel,x+.019*u,y,.115,.004,.074,.008,.001);
  const lever=joint(p,'Drive lever · '+id,x,y,.130);
  disc(lever,steel,0,0,-.010,.012,.028,front);
  box(lever,band,0,0,-.001,.042,.023,.019,.004);
  box(lever,amber,0,0,.008,.064,.025,.022,.005);
  for(let i=-6;i<=6;i++)box(lever,steel,i*.004,0,.019,.001,.015,.001);
  text(p,'LATCH',x,.165,.106,.071,.020);
  const key=ctl(id,'latch');
  api.control(lever,key,'Slide the cartridge latch',0,0,.008,.077,.046,.058,'lever');
  let value=0;
  return (s,dt)=>{
    const locked=s.lab.archive.locked[id];
    const hand=Math.min(1,Math.abs(api.travel(key)??0)*1.55);
    value=follow(value,locked?1-hand:hand,dt*5.5);
    lever.position.y=y-.019+.039*value;
    return value;
  };
}
function drive(h,p,id,api){
  const {box,steel,dark,black,amber,lamp,text,brass}=h;
  const x=driveX(id);
  const slide=joint(p,'Spring drive · '+id,x,.059,.119);
  box(p,black,x,.114,.035,.171,.045,.022,.005);
  box(p,steel,x,.098,.049,.153,.009,.011,.002);
  for(const d of [-1,1])box(p,steel,x+d*.074,.074,.049,.006,.041,.011,.001);
  box(p,black,x,.052,.106,.143,.003,.155);
  for(const d of [-1,1]){
    box(p,steel,x+.063*d,.062,.106,.006,.014,.158,.002);
    box(slide,steel,.056*d,.006,0,.008,.018,.097,.002);
    box(slide,black,.055*d,.014,-.033,.009,.009,.022,.002);
  }
  box(slide,dark,0,-.001,0,.118,.009,.096,.003);
  for(let i=-6;i<=6;i++)box(slide,brass,i*.005,.007,-.040,.003,.006,.012,.001);
  box(slide,black,0,.004,.046,.130,.029,.013,.003);
  text(slide,'IMAGE   /   MEDIA',0,.005,.053,.114,.020);
  const slot=api.slot(slide,deck(id),'Insert image cartridge',0,.0035,0);
  const indicator=joint(p,'Read lamp',x+.045,.122,.049);
  const writing=joint(p,'Transfer lamp',x+.068,.122,.049);
  box(indicator,lamp,0,0,0,.014,.006,.004);box(writing,amber,0,0,0,.014,.006,.004);
  const lever=latch(h,p,id,api);
  return (s,held,dt)=>{
    const a=s.lab.archive,t=lever(s,dt);
    slide.position.z=.119-.071*t*t*(3-2*t);
    slot.userData.busy=t>0&&t<1;
    indicator.visible=hasData(s,id,held);
    writing.visible=!!a.running[id]&&Math.floor(a.running[id].progress*20)%2===0;
  };
}
function dial(h,p,id,api,op,label,x,pos){
  const {box,disc,ring,text,dark,steel,black,band,enamel,brass}=h;
  const y=.219;
  disc(p,black,x,y,.110,.034,.010,front);
  ring(p,steel,x,y,.117,.029,.002,0);
  const body=joint(p,'Indexed '+label+' · '+id,x,y,.117);
  disc(body,dark,0,0,.014,.026,.027,front);
  disc(body,black,0,0,.027,.023,.003,front);
  disc(body,band,0,0,.029,.018,.003,front);
  box(body,brass,0,.015,.031,.004,.021,.001);
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    box(body,steel,.026*Math.sin(a),.026*Math.cos(a),.014,.0012,.0016,.022,0,0,0,-a);
    if(i%2===0)box(p,enamel,x+.031*Math.sin(a),y+.031*Math.cos(a),.116,.0015,.004,.001,0,0,0,-a);
  }
  text(p,label,x,.158,.106,.073,.019);
  api.control(body,ctl(id,op),'Turn '+label,0,0,.01,.079,.071,.048,'dial');
  return (s,held,dt)=>{
    const a=pos(s.lab.archive,s),delta=-a*tau/24-body.rotation.z;
    body.rotation.z=follow(body.rotation.z,body.rotation.z+Math.atan2(Math.sin(delta),Math.cos(delta)),dt*11);
  };
}
function button(h,p,id,api,op,label,x,m){
  const {box,black,steel,text}=h;
  const y=.219;
  const cap=joint(p,'Keycap · '+label,x,y,.118);
  box(p,black,x,y,.109,.078,.049,.007,.006);
  box(p,steel,x,y,.114,.074,.044,.007,.005);
  box(cap,m??h.green,0,0,.007,.069,.040,.024,.006);
  text(cap,label,0,0,.0191,.063,.022);
  api.control(cap,ctl(id,op),label,0,0,.01,.079,.067,.059);
  let last;
  const key=ctl(id,op);
  return (s,held,dt)=>{
    const event=s.history?.at(-1);
    if(last!==event&&event?.control===key)cap.position.z=.107;
    else cap.position.z=follow(cap.position.z,.118,dt*.084);
    last=event;
  };
}
// A populated drive rack with a separate write activity bar. Source selection
// advances only through captured frames in the current instrument buffer.
function rack(h,p,id,api){
  const {box,steel,dark,black,text,disc,lamp,band}=h;
  const meter=joint(p,'Write progress',-.109,.216,.115);
  box(p,black,0,.216,.112,.228,.041,.004,.003);
  for(let i=0;i<31;i++)box(meter,lamp,(i+.5)*.007,0,0,.005,.023,.003);
  text(p,'TRANSFER',0,.165,.106,.113,.020);
  for(const d of [-1,1]){
    const x=d*.181;
    box(p,dark,x,.093,.078,.178,.082,.099,.006);
    for(let j=0;j<3;j++){
      const y=.067+j*.026;
      box(p,black,x,y,.130,.169,.022,.011,.003);
      box(p,steel,x-.066,y,.138,.020,.015,.007,.002);
      for(let i=0;i<14;i++)box(p,steel,x-.048+i*.008,y,.136,.001,.012,.001);
      for(let i=0;i<2;i++)disc(p,i?lamp:band,x+.066+.009*i,y,.137,.0028,.003,front);
    }
    for(const side of [-1,1]){
      const X=x+.084*side;
      box(p,steel,X,.094,.151,.005,.067,.006,.001);
      for(const z of [.064,.124])box(p,steel,X,z,.138,.005,.005,.027);
    }
  }
  return [dial(h,p,id,api,'source','SOURCE',-.155,(a,s)=>a.source??((frames(s).at(-1)?.n??0)+1)),
    button(h,p,id,api,'write','WRITE',.208),s=>{
      meter.visible=!!s.lab.archive.running[nas];
      meter.scale.x=s.lab.archive.running[nas]?.progress??1;
    }];
}
// The reversible centre index is mechanically coupled to the wipe position.
function comparator(h,p,id,api){
  const {box,disc,steel,band,black,dark,brass,text}=h;
  box(p,black,.08,.091,.079,.353,.077,.100,.007);
  for(let i=0;i<3;i++){
    const x=-.039+i*.053;
    disc(p,steel,x,.092,.132,.024,.008,front);
    disc(p,black,x,.092,.137,.022,.003,front);
    for(let j=0;j<7;j++){
      const r=j*tau/7;
      box(p,steel,x+.012*Math.sin(r),.092+.012*Math.cos(r),.139,.007,.013,.001,.001,0,0,-r+.52);
    }
    disc(p,band,x,.092,.142,.006,.005,front);
  }
  // A pair of backlit bars shows the two stored model continuity states.
  // Keep the lamps dark until the selected revisions have been measured.
  box(p,black,.17,.116,.132,.138,.016,.007,.002);
  const indicators=[.139,.201].map(x=>[h.lamp,h.amber].map(material=>{
    const strip=joint(p,'Trace lamp',x,.116,.137);
    box(strip,material,0,0,0,.054,.009,.003,.001);
    return strip;
  }));
  for(let i=0;i<15;i++)box(p,steel,.095+.011*i,.085,.132,.003,.022,.005);
  box(p,dark,.077,.062,.154,.349,.023,.039,.003);
  box(p,black,.077,.063,.175,.349,.021,.007);
  text(p,'A',-.079,.063,.179,.029,.019);text(p,'B',.235,.063,.179,.029,.019);
  for(let j=-5;j<=5;j++)box(p,steel,.078+.026*j,.062,.180,.003,.012,.002);
  const pointer=joint(p,'Wipe indicator',.078,.057,.185);
  box(pointer,brass,0,0,0,.016,.028,.005,.002);
  const dialAt=(op,label,x)=>dial(h,p,id,api,op,label,x,a=>a[op]);
  return [dialAt('a','A',-.139),dialAt('b','B',-.047),dialAt('split','WIPE',.045),
    button(h,p,id,api,'view','VIEW',.136,h.band),button(h,p,id,api,'mark','MARK',.225),
    (s,held,dt)=>{
      const a=s.lab.archive,r=a.comparison;
      pointer.position.x=follow(pointer.position.x,.078+.026*(a.split-5),dt*.45);
      const enabled=a.locked[id]&&a.display===3&&r?.trace&&
        r.a===a.saved[a.a]?.n&&r.b===a.saved[a.b]?.n;
      for(let i=0;i<2;i++){
        const pair=indicators[i],open=enabled&&r.trace[i?'after':'before'].ohms===null;
        pair[0].visible=!!enabled&&!open;pair[1].visible=!!open;
      }
    }];
}
function solver(h,p,id,api){
  const {disc,box,text,ring,steel,black,brass,glass,lamp}=h;
  const x=.139,z=.103;
  disc(p,black,x,.060,z,.105,.021);disc(p,steel,x,.074,z,.098,.010);
  disc(p,black,x,.081,z,.091,.005);ring(p,brass,x,.084,z,.089,.0016);
  for(let j=0;j<20;j++){
    const t=tau*j/20;
    box(p,steel,x+.095*Math.sin(t),.080,z+.095*Math.cos(t),.002,.001,.005,0,0,t);
  }
  text(p,'MATCH',x,.064,.208,.094,.021);
  api.slot(p,'img-'+id,'Optional specimen match plate',x,.084,z);
  for(const d of [-1,1]){
    box(p,steel,x+d*.108,.086,z,.006,.010,.191);
    box(p,black,x+d*.108,.092,z,.002,.002,.19);
  }
  const cursor=joint(p,'Section locator',x,.095,z);
  for(const d of [-1,1]){
    box(cursor,brass,d*.108,0,0,.011,.014,.019,.002);
    box(cursor,lamp,d*.091,.002,0,.022,.003,.004);
  }
  // The dashed light line stays over the preview plate as LINE turns.
  const trace=joint(cursor,'Section guide');
  for(let i=-8;i<=8;i++)box(trace,lamp,i*.009,.001,0,.006,.001,.0017);
  ring(p,glass,x,.086,z,.084,.0016);
  return [dial(h,p,id,api,'frame','FRAME',-.139,a=>a.frame),
    dial(h,p,id,api,'line','LINE',-.047,a=>a.line),
    dial(h,p,id,api,'channel','CH',.045,a=>a.channel),
    button(h,p,id,api,'trace','TRACE',.136,h.band),button(h,p,id,api,'solve','SOLVE',.225),
    (s,held,dt)=>{
      cursor.position.z=follow(cursor.position.z,z-.008*s.lab.archive.line,dt*.24);
      trace.visible=!loaded(s,id,held);
    }];
}
export function build(api){
  const update=ids.map(id=>{
    const p=api.stations[id],h=palette(...specs[id]);
    const refresh=chassis(h,p,id,api),tray=drive(h,p,id,api);
    const motion=(id===nas?rack:id===gpu?comparator:solver)(h,p,id,api);
    h.flush();
    return (s,held,dt)=>{
      if(!p.visible)return;
      tray(s,held,dt);
      for(const step of motion)step(s,held,dt);
      refresh(s,held);
    };
  });
  return (s,held,dt=.016)=>{for(const step of update)step(s,held,dt);};
}
