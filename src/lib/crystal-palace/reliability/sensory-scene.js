// All phenotypes here are dry reference models. The removable tile and PCB
// travel through the same mechanical receiver on five tabletop readouts.
import * as T from 'three';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {retinalSurface} from '../../retina-lab/coordinates.mjs';
import {layersAt} from '../../retina-lab/anatomy.mjs';
import {ids,items,seat} from './sensory.js';
import {instruments,spine} from './sensory-model.js';
import {monitor} from './sensory-display.js';

const front=Math.PI/2,top=-front,tau=2*Math.PI;
const control=(id,op)=>'sensory:'+id+':'+op;
const slide=(v,to,d)=>Math.abs(v-to)<=d?to:v+Math.sign(to-v)*d;
const arc=(v,to,d)=>slide(v,v+Math.atan2(Math.sin(to-v),Math.cos(to-v)),d);

export function item(id){
  const h=palette(0xe4e7e2,0x276384),group=joint(null,items[id][0]);
  const {steel,box,ring,disc,band,black,brass,text}=h;
  box(group,steel,0,.004,0,.128,.008,.1,.003);
  box(group,band,0,.009,0,.125,.005,.098,.002);
  box(group,black,0,.012,-.003,.081,.002,.067,.002);
  for(let i=0;i<4;i++){
    const side=i%2?1:-1,x=.022*side,z=(i<2?-.016:.016)-.003;
    disc(group,brass,x,.013,z,.009,.001);
    ring(group,steel,x,.014,z,.011,.0008);
    box(group,brass,x+side*.017,.013,z,.018,.001,.001);
    text(group,'N'+(i+1),side*.051,.0126,z,.017,.012,top);
    box(group,brass,(i-1.5)*.027,.01175,-.044,.014,.001,.009);
  }
  for(const dx of [-1,1])for(const dz of [-1,1])disc(group,steel,dx*.057,.012,dz*.043,.002,.002);
  text(group,'SENSE  /  4',0,.012,.039,.069,.015,top);
  h.flush();
  return {group,update(){}};
}

function casework(api,h,p,id){
  const {skin,black,disc,box,band,steel,dark,text}=h;
  const info=instruments[id];
  box(p,black,0,.025,-.015,.553,.024,.35,.007);
  box(p,skin,0,.09,-.013,.574,.124,.366,.016);
  box(p,steel,0,.153,-.016,.569,.011,.37,.005);
  box(p,band,0,.139,-.013,.574,.006,.366);
  for(const sign of [-1,1]){
    for(const z of [-.146,.123])disc(p,black,.228*sign,.009,z,.024,.018);
    for(let i=0;i<11;i++)box(p,black,.287*sign,.083,-.133+i*.018,.001,.064,.007);
  }
  box(p,skin,0,.357,-.131,.57,.419,.127,.021);
  box(p,band,0,.548,-.085,.562,.037,.114,.01);
  box(p,black,0,.418,-.049,.555,.227,.052,.01);
  box(p,dark,.093,.419,-.02,.371,.22,.035,.011);
  box(p,band,.093,.419,0,.356,.203,.006);
  text(p,id+'    /    '+info.name.toUpperCase(),.092,.55,-.027,.335,.028);
  text(p,'TURN',-.186,.55,-.027,.107,.029);
  for(const side of [-1,1]){
    for(const y of [.318,.517]){
      disc(p,steel,side*.269,y,-.001,.004,.004,front);
      box(p,black,side*.269,y,.0012,.005,.001,.001,0,0,0,.8);
    }
  }
  const plaque=joint(p,'Bay identifiers',0,.268,-.063);
  box(plaque,dark,-.123,0,-.004,.228,.062,.011,.005);
  box(plaque,steel,-.123,0,.002,.216,.048,.003,.002);
  text(plaque,'ARRAY   /   N1 – N4',-.123,0,.004,.197,.035);
  for(let i=-2;i<=2;i++)box(plaque,black,.012,i*.01,.001,.028,.005,.004);
  if(id==='15-14'){
    box(plaque,dark,.148,0,-.004,.181,.055,.011,.004);
    text(plaque,'SENSE   /   TRAY',.148,0,.002,.159,.032);
  }
  return monitor(api.screen(p,id+' · '+info.name,.093,.419,.0036,.348,.19575),id);
}
function curve(p,label,path,r,m){
  const tube=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),path.length, r,8,false),m);
  tube.name=label;p.add(tube);
}

// Magnified foveal section. Top is a curved, cut-away surface. Its open
// edge carries all nine depth boundaries from the shared Vision Laboratory.
function retina(p){
  const strips=[],colors=[],indices=[];
  const add=(x,y,z,col)=>{
    strips.push(x*.000109,y*.000109,z*.000090);
    const c=new T.Color(col);
    colors.push(c.r,c.g,c.b);
  };
  function row(start,n,vertical=false){
    for(let i=1;i<n;i++){
      const k=start+i,a=k-n;
      if(vertical)indices.push(a,k,a-1,k,k-1,a-1);
      else indices.push(a-1,k,a,a-1,k-1,k);
    }
  }
  for(let y=0;y<=20;y++){
    const base=strips.length/3;
    for(let x=-12;x<=12;x++){
      const u=x*40,v=(y-10)*40;
      add(u,v,retinalSurface(u,v),Math.hypot(u,v)<200?0x974439:0xb56146);
    }
    if(y)row(base,25);
  }
  for(const d of [-1,1]){
    for(let k=0;k<=9;k++){
      const base=strips.length/3;
      for(let x=-12;x<=12;x++){
        const u=x*40,v=d*400,layers=layersAt(u,v),l=layers[Math.max(0,k-1)];
        add(u,v,retinalSurface(u,v)-(k?l.bottom:0),l.color);
      }
      if(k)row(base,25,true);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(strips,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  const m=new T.Mesh(g,paint('Layer relief',0xffffff,.05,.65,{side:T.DoubleSide,vertexColors:true}));
  m.name='Foveal chart';p.add(m);
  const vein=paint('Vessel contrast',0x6a2f37),branch=paint('Vascular arcades',0xf0a46c);
  for(const sign of [-1,1])for(let k=0;k<3;k++){
    const path=Array.from({length:18},(_,i)=>{
      const u=i/17,x=-465+(910-k*220)*u,y=sign*(38+240*Math.sin(u*2.82)+k*80*u);
      return new T.Vector3(x*.000109,y*.000109,retinalSurface(x,y)*.00009+.0007);
    });
    curve(p,'Retinal relief',path,k?.00049:.00115,k?branch:vein);
  }
  return q=>new T.Vector3(q.x*.000109,q.y*.000109,(q.z+q.clearance)*.00009+.0035);
}
const atlasVector=([x,y,z])=>new T.Vector3((x+.12)*.019,-z*.019,y*.016);
function cochlea(p){
  const line=spine.displayPoints.map(atlasVector);
  curve(p,'OpenEar ZETA · registered centreline',line,.0079,paint('Lower spiral',0x408985));
  const upper=spine.displayPoints.map((point,i)=>{
    const v=atlasVector(point),[x,y,z]=spine.superiorNormals[i];
    return v.add(new T.Vector3(x,-z,y).multiplyScalar(.0105));
  });
  curve(p,'Schematic upper duct',upper,.0042,paint('Upper spiral',0xde9185));
  const lead=line.map(v=>v.clone().add(new T.Vector3(0,0,.0081)));
  curve(p,'Array fan-out',lead,.0011,paint('Reference arc',0xf6c068));
  return q=>atlasVector(q.point).add(new T.Vector3(0,0,.013+.000032*q.clearance));
}
function chart(api,h,p,id){
  const {box,disc,ring,steel,black,brass,band}=h;
  const eye=instruments[id].eye;
  const base=joint(p,'Index model',-.186,.419,.001);
  disc(base,steel,0,0,-.008,.091,.03,front);
  disc(base,black,0,0,.009,.086,.012,front);
  ring(base,brass,0,0,.015,.084,.0011,0);
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    box(base,i%8?steel:brass,.087*Math.sin(a),.087*Math.cos(a),.009,.0015,i%8?.003:.007,.005,0,0,0,-a);
  }
  const dial=joint(base,'Adapter drum',0,0,.014);
  ring(dial,band,0,0,.006,.078,.005,0);
  box(dial,brass,0,.079,.011,.01,.006,.002);
  api.control(base,control(id,'turn'),'Twist to index the adapter',0,0,.039,.159,.158,.096,'dial');
  const display=joint(base,eye?'Retinal layer chart':'Cochlear atlas',0,0,.051);
  display.rotation.x=eye?-.42:-.24;
  const place=eye?retina(display):cochlea(display);
  const contacts=Array.from({length:4},()=>{
    const pad=joint(display,'Projected contact');
    disc(pad,brass,0,0,0,.0046,.0014,front);
    const light=joint(pad,'Contribution');
    disc(light,h.lamp,0,0,.0014,.0037,.0015,front);
    const focus=joint(pad,'Selected site');
    ring(focus,steel,0,0,.002,.006,.001,0);
    return {pad,light,focus};
  });
  let last;
  return (m,dt,q)=>{
    dial.rotation.z=arc(dial.rotation.z,-m.turn*front,dt*7.5);
    const changed=q!==last;last=q;
    for(const [i,{pad,light,focus}] of contacts.entries()){
      const point=q?.points[i];
      pad.visible=!!point;
      if(!point||!changed)continue;
      pad.position.copy(place(point));
      const level=q.channels.reduce((a,c)=>a+(c.site===i?c.level:0),0);
      light.visible=level>0;
      light.scale.setScalar(.5+.5*Math.min(1,level));
      focus.visible=q.channels[m.channel].site===i;
    }
  };
}
function dock(api,h,p,id){
  const {box,disc,ring,steel,black,dark,band,brass,text}=h;
  const base=joint(p,'Four-terminal receiver',-.117,.159,.059);
  box(base,dark,0,.013,0,.222,.025,.208,.008);
  for(const x of [-.082,.082]){
    disc(base,steel,x,.031,0,.005,.204,front);
    box(base,black,x,.022,0,.012,.02,.207);
  }
  const rail=joint(base,'Translation screw',0,.034,0);
  disc(rail,black,0,.001,0,.103,.015);
  ring(rail,steel,0,.008,0,.101,.002);
  const platen=joint(rail,'Indexed rotary contact table',0,.015,0);
  disc(platen,steel,0,-.002,0,.096,.015);
  disc(platen,black,0,.006,0,.093,.003);
  ring(platen,brass,0,.007,0,.085,.0012);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.029;
    box(platen,brass,x,.008,-.052,.011,.001,.01);
  }
  const slot=api.slot(platen,seat(id),'Sensory table',0,.008,0);
  const jaws=[-1,1].map(side=>{
    const jaw=joint(platen,'Opposed clamp');
    box(jaw,steel,0,.014,0,.012,.017,.077,.002);
    box(jaw,black,-side*.006,.015,0,.002,.012,.067);
    for(const dz of [-.028,.028])disc(jaw,brass,0,.024,dz,.0028,.003);
    return jaw;
  });
  const lever=joint(p,'Clamping cam',-.254,.213,.153);
  box(p,dark,-.254,.184,.106,.05,.067,.09,.008);
  disc(lever,black,0,0,0,.022,.012,front);
  const shaft=joint(lever,'Cam handle');
  disc(shaft,steel,0,0,.022,.007,.046,front);
  disc(shaft,band,0,0,.046,.012,.044,0,0,front);
  box(shaft,brass,0,.012,.046,.022,.002,.006);
  box(p,dark,-.254,.235,.109,.049,.083,.044,.005);
  text(p,'LOCK',-.254,.262,.132,.045,.02);
  const key=control(id,'lock');
  api.control(lever,key,'Pull the cam lock',0,0,.026,.055,.078,.068,'lever');
  let fraction=0;
  return (m,dt,q)=>{
    const travel=api.travel(key),pull=Math.min(1,Math.abs(travel??0));
    fraction=slide(fraction,m.locked?1-pull:pull,dt*4.2);
    shaft.rotation.x=(2*fraction-1)*.64;
    const edge=(q?.item==='board'||q?.item==='dur-ref') ? .071 : .064;
    for(let i=0;i<2;i++)jaws[i].position.x=(2*i-1)*(.088-fraction*(.088-edge-.007));
    const target=-front*(m.locked?m.turn:0),z=m.locked?-.0024*m.position:0;
    platen.rotation.y=arc(platen.rotation.y,target,dt*8.8);
    rail.position.z=slide(rail.position.z,z,dt*.075);
    // During a pull the gate must allow the release to commit the detent.
    slot.userData.busy=travel===null&&(fraction!==Number(m.locked)||
      Math.abs(Math.sin((platen.rotation.y-target)/2))>.001||Math.abs(rail.position.z-z)>.0001);
  };
}
function head(api,h,p,id){
  const {box,disc,text,ring,steel,black,dark,band,brass,lamp}=h;
  const base=joint(p,'Reference transducer',.15,.159,.052);
  box(base,dark,0,.017,0,.241,.033,.214,.008);
  const rail=joint(base,'Phase lamps',0,.026,.111);
  const lamps=[];
  for(let n=0;n<4;n++){
    const x=(n-1.5)*.049;
    box(rail,black,x,-.009,0,.043,.021,.005);
    const light=joint(rail,'N'+(n+1)+' active',x,-.009,.003);
    box(light,lamp,0,0,0,.03,.006,.002);
    lamps.push(light);
  }
  let motion=()=>{};
  if(id==='15-14'){
    box(base,steel,0,.036,0,.218,.009,.177,.004);
    box(base,black,0,.041,0,.139,.003,.123);
    for(const sign of [-1,1]){
      box(base,brass,sign*.074,.044,0,.005,.008,.126);
      for(let i=-3;i<=3;i++)box(base,band,sign*.091,.041,.018*i,.011,.002,.009);
    }

    api.slot(base,'sense-home','SENSE tray',0,.043,0);
  }else if(id==='15-10'){
    // OCT teaching block and motorized line head.
    for(let n=0;n<9;n++)box(base,n%2?band:h.skin,0,.035+n*.003,.025,.133,.003,.075);
    for(const x of [-.088,.088])box(base,steel,x,.077,-.059,.014,.086,.024,.003);
    disc(base,steel,0,.112,-.056,.006,.195,0,0,front);
    const scanner=joint(base,'Optical slide');
    box(scanner,dark,0,.112,-.016,.046,.029,.105,.006);
    disc(scanner,steel,0,.087,.018,.018,.028);
    disc(scanner,black,0,.077,.018,.012,.011);
    const line=joint(scanner,'Raster line');
    box(line,lamp,0,.061,.022,.003,.004,.073);
    motion=(m,dt,q,t)=>{
      line.visible=!!q;
      scanner.position.x=slide(scanner.position.x,t?(t.progress-.5)*.131:.014*m.position,dt*.23);
      scanner.position.y=slide(scanner.position.y,(m.gap-1)*.003,dt*.08);
    };
  }else if(id==='15-11'){
    // A small cutaway integrating dome, with an annular indicator behind it.
    const bowl=joint(base,'Integrating dome',0,.077,-.031);
    bowl.rotation.x=1.21;
    h.turn(bowl,h.skin,0,0,0,[[0,0],[.018,.004],[.04,.016],[.054,.043],[.054,.058],
      [.049,.058],[.048,.044],[.036,.021],[.016,.01],[0,.009]],40);
    ring(bowl,steel,0,.058,0,.052,.003);
    disc(bowl,black,0,.01,0,.012,.002);
    const target=joint(bowl,'Signal aperture');
    disc(target,lamp,0,.012,0,.009,.002);
    for(const x of [-.077,.077]){
      box(base,band,x,.065,-.018,.015,.068,.033,.003);
      disc(base,steel,x,.087,-.012,.011,.06,0,0,front);
    }
    motion=(m,dt,q,t)=>{
      target.visible=!!q;const pulse=t ? .6+.4*Math.sin(t.progress*Math.PI) : .56;target.scale.set(pulse,1,pulse);
      bowl.rotation.x=slide(bowl.rotation.x,1.24+m.position*.057,dt*1.6);
    };
  }else if(id==='15-12'){
    const path=Array.from({length:21},(_,i)=>{
      const a=i*Math.PI/20;
      return new T.Vector3(.084*Math.cos(a),.068+.065*Math.sin(a),-.034);
    });
    curve(base,'Reference coupler arch',path,.007,black);
    const drivers=[];
    for(const sign of [-1,1]){
      const cup=joint(base,'Reference earpiece',.074*sign,.069,.008);
      cup.rotation.y=-sign*.64;
      disc(cup,steel,0,0,-.025,.033,.058,front);
      disc(cup,band,0,0,0,.036,.016,front);
      ring(cup,black,0,0,.015,.031,.009,0);
      disc(cup,dark,0,0,.013,.022,.003,front);
      for(let k=-2;k<=2;k++)box(cup,steel,.005*k,0,.015,.001,.031,.001);
      const driver=joint(cup,'Acquisition marker');
      ring(driver,lamp,0,0,.017,.019,.001,0);
      drivers.push(driver);
    }
    motion=(m,dt,q,t)=>drivers.forEach((k,i)=>{k.visible=!!q&&(t?Math.floor(t.progress*6)%2===i:m.channel%2===i);});
  }else{
    const comb=joint(base,'Unrolled contact demonstrator',0,.063,0);
    box(comb,band,0,0,0,.21,.054,.089,.007);
    disc(comb,black,0,.031,0,.012,.192,0,0,front);
    for(let i=-9;i<=9;i++){
      disc(comb,brass,i*.0097,.031,0,.0122,.0044,0,0,front);
      box(comb,steel,i*.0097,.027,.026,.001,.002,i%3?.006:.015);
    }
    text(comb,'REFERENCE ARC',0,0,.045,.182,.027);
    const index=joint(comb,'Atlas cursor');
    ring(index,lamp,0,.031,0,.016,.002,0,front);
    box(index,steel,0,.036,-.027,.005,.01,.027);
    motion=(m,dt,q,t)=>{
      const site=q?.points[q.channels[m.channel].site];
      index.visible=!!site;
      if(site)index.position.x=slide(index.position.x,((t?t.progress:site.place)-.5)*.182,dt*.36);
    };
  }
  return (m,dt,q,t)=>{
    for(const [n,light] of lamps.entries())light.visible=!!q?.channels[n].level;
    motion(m,dt,q,t);
  };
}

function controls(api,h,p,id){
  const {box,text,disc,dark,steel,black,brass}=h;
  const rail=joint(p,'Front controls',0,.084,.177);
  rail.rotation.x=-.18;
  box(rail,dark,0,0,-.006,.57,.126,.021,.007);
  const dialTips=[];
  const labels=[['channel','N'],['source','SOURCE'],['position',instruments[id].eye?'SHIFT':'PLACE'],['gap','GAP']];
  for(const [i,[op,label]] of labels.entries()){
    const x=-.238+i*.087;
    text(rail,label,x,-.046,.005,.073,.022);
    disc(rail,black,x,.011,.006,.035,.005,front);
    for(let j=-6;j<=6;j++){
      const a=j*Math.PI/8;
      box(rail,j?steel:brass,x+.037*Math.sin(a),.011+.037*Math.cos(a),.006,.0016,j%2?.003:.006,.002,0,0,0,-a);
    }
    const rotor=joint(rail,label+' knob',x,.011,.01);
    disc(rotor,steel,0,0,.017,.027,.033,front);
    for(let k=0;k<20;k++){
      const a=tau*k/20;
      box(rotor,black,.027*Math.cos(a),.027*Math.sin(a),.016,.003,.002,.028,0,0,0,a);
    }
    disc(rotor,black,0,0,.034,.024,.003,front);
    box(rotor,brass,0,.015,.037,.004,.016,.002);
    api.control(rail,control(id,op),label+' · twist or step',x,.011,.022,.072,.077,.057,'dial');
    dialTips.push((m,dt)=>{
      const target=op==='position'?-m.position*.48:op==='gap'?(2-m.gap)*.79:-m[op]*front;
      rotor.rotation.z=arc(rotor.rotation.z,target,dt*12);
    });
  }
  const keys=[['mute','MUTE',h.red],['save','SAVE',h.green],['compare','A/B',h.band]];
  for(const [i,[op,label,paint]] of keys.entries()){
    const x=.106+i*.069;
    box(rail,black,x,.003,.009,.063,.066,.012,.004);
    const b=joint(rail,label+' key',x,.003,.013);
    box(b,paint,0,0,.011,.054,.055,.024,.005);
    text(b,label,0,0,.024,.049,.023,0,['#a0392e','#166159','#193543'][i]);
    const light=joint(rail,label+' pilot',x,.042,.007);
    box(light,h.lamp,0,0,0,.026,.006,.003);
    const key=control(id,op);
    api.control(rail,key,label,x,.003,.022,.062,.072,.052);
    let pulse=0,last;
    dialTips.push((m,dt,q,t,event)=>{
      if(event!==last&&event?.control===key)pulse=.14;
      last=event;
      const on=i===0?!!q&&(m.muted&(1<<m.channel)):i===1?!!t:m.compare;
      b.position.z=slide(b.position.z,pulse>0?.003:on?.009:.013,dt*.15);
      light.visible=!!on||pulse>0||i===1&&!!m.saved;
      pulse-=dt;
    });
  }
  return (...args)=>{for(const move of dialTips)move(...args);};
}

export function build(api){
  const stations=ids.map(id=>{
    const p=api.stations[id],h=palette(0xdfdfd4,instruments[id].trim);
    const read=casework(api,h,p,id),turn=chart(api,h,p,id),clamp=dock(api,h,p,id);
    const pickup=head(api,h,p,id),face=controls(api,h,p,id);
    h.flush();
    return (s,held,dt)=>{
      if(!p.visible)return;
      const l=s.lab.sensory,m=l.stations[id],t=l.running[id],q=read(s,held);
      turn(m,dt,q);
      clamp(m,dt,q);
      pickup(m,dt,q,t);
      face(m,dt,q,t,s.history.at(-1));
    };
  });
  return (s,held=[],dt=.016)=>{for(const update of stations)update(s,held,dt);};
}
