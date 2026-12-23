import {BufferAttribute,Matrix4,Mesh} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {ids,scopes} from './micro.js';
import {loaded} from './session.js';
import {monitor} from './micro-display.js';

const front=Math.PI/2,tau=Math.PI*2;
const X=-.162,Z=.053;
const nudge=(v,to,max)=>Math.abs(v-to)<=max?to:v+Math.sign(to-v)*max;
const clamp=v=>Math.min(1,Math.abs(v));
const wrapAngle=(from,to,step)=>nudge(from,from+Math.atan2(Math.sin(to-from),Math.cos(to-from)),step);
const command=(id,op)=>'micro:'+id+':'+op;

// Nested rigid subassemblies are merged once, leaving moving parts,
// textured labels, emissive lamps, glass and ray targets independent.
const movable=new WeakSet();
function moving(...args){
  const group=joint(...args);
  movable.add(group);
  return group;
}
function batchHardware(root,finish,h){
  const materials=new Set(Object.values(h));
  const parts=new Map();
  function collect(node,anchor){
    if(movable.has(node))anchor=node;
    if(node.isMesh&&materials.has(node.material)&&node.material.isMeshStandardMaterial&&!node.material.transparent&&
       !node.material.map&&node.material.emissive.getHex()===0&&node.material.visible){
      if(!parts.has(anchor))parts.set(anchor,[]);
      parts.get(anchor).push(node);
    }
    for(const child of node.children)collect(child,anchor);
  }
  collect(root,root);
  root.updateWorldMatrix(true,true);
  for(const [anchor,meshes] of parts){
    if(meshes.length<2)continue;
    const inverse=new Matrix4().copy(anchor.matrixWorld).invert(),transform=new Matrix4();
    const painted=meshes.map(mesh=>{
      const g=mesh.geometry,colors=new Uint8Array(g.attributes.position.count*3);
      const c=mesh.material.color;
      const r=Math.round(255*c.r),b=Math.round(255*c.b),green=Math.round(255*c.g);
      for(let i=0;i<colors.length;i+=3){
        colors[i]=r;colors[i+1]=green;colors[i+2]=b;
      }
      g.setAttribute('color',new BufferAttribute(colors,3,true));
      g.applyMatrix4(transform.multiplyMatrices(inverse,mesh.matrixWorld));
      mesh.removeFromParent();
      return g;
    });
    const solid=new Mesh(mergeGeometries(painted),finish);
    solid.name='Batched '+anchor.name;solid.receiveShadow=true;
    anchor.add(solid);
  }
}

function chassis(h,p,id){
  const {skin,box,steel,black,band,disc,dark}=h;
  box(p,skin,0,.082,-.023,.582,.138,.363,.019);
  box(p,dark,0,.019,-.018,.559,.021,.356,.007);
  for(const x of [-.23,.23]){
    for(const z of [-.131,.117])disc(p,black,x,.008,z,.023,.016);
    for(let i=0;i<12;i++)box(p,black,Math.sign(x)*.291,.077,-.142+i*.017,.003,.065,.006);
  }
  box(p,steel,0,.151,-.018,.571,.008,.373,.004);
  box(p,band,0,.145,-.019,.581,.006,.373);
  box(p,black,.109,.258,-.096,.045,.208,.047,.005);
  box(p,steel,.109,.267,-.073,.02,.178,.013);
  const screen=joint(p,'Optical bench display',.112,.442,-.009);
  box(screen,band,0,0,-.043,.337,.246,.051,.012);
  box(screen,dark,0,0,-.014,.343,.242,.034,.008);
  box(screen,black,0,0,.002,.328,.188,.003);
  h.text(screen,'12  /  '+scopes[id].label.toUpperCase(),0,.106,.0035,.296,.024);
  h.text(screen,'SYNTHETIC     •     µm',0,-.105,.0035,.211,.02);
  for(let i=0;i<9;i++)box(screen,black,.109+i*.006,-.106,.004,.003,.013,.003);
  return screen;
}

function deck(api,h,p,id){
  const {dark,black,box,disc,text,steel,skin,brass,green,band}=h;
  const strip=joint(p,'Stage and lens controls',0,.081,.172);
  strip.rotation.x=-.22;
  box(strip,dark,0,0,-.005,.576,.139,.02,.007);
  const row=[['x','X'],['y','Y'],['z','Z'],['lens','LENS'],['mode',scopes[id].dial]];
  const drives=row.map(([op,label],i)=>{
    const x=(i-2.5)*.094;
    text(strip,label,x,-.047,.0053,.082,.023);
    disc(strip,black,x,.012,.008,.036,.006,front);
    for(let j=-6;j<=6;j++){
      const a=j*Math.PI/8;
      box(strip,j===0?brass:skin,x+.04*Math.sin(a),.012+.04*Math.cos(a),.006,.002,j%3?.003:.007,.001,0,0,0,-a);
    }
    const dial=moving(strip,label+' drum',x,.012,.011);
    disc(dial,steel,0,0,.017,.029,.034,front);
    for(let j=0;j<22;j++){
      const a=j*tau/22;
      box(dial,dark,.029*Math.sin(a),.029*Math.cos(a),.016,.003,.002,.028,0,0,0,-a);
    }
    disc(dial,dark,0,0,.034,.026,.004,front);
    box(dial,brass,0,.016,.037,.004,.015,.002);
    const key=command(id,op);
    api.control(strip,key,label+' · twist or step',x,.012,.023,.079,.079,.058,'dial');
    return (m,dt)=>{
      const unit=op==='lens'?tau/5:op==='mode'?tau/scopes[id].steps.length:
        op==='z'?1.52:.32;
      dial.rotation.z=wrapAngle(dial.rotation.z,-m[op]*unit,dt*18);
    };
  });
  const buttons=[];
  function button(parent,x,y,z,op,width){
    const key=command(id,op),scan=op==='scan';
    box(parent,black,x,y,z,width+.008,.062,.012,.005);
    const b=moving(parent,op+' plunger',x,y,z);
    box(b,scan?green:band,0,0,.013,width,.049,.023,.004);
    text(b,op.toUpperCase(),0,0,.0247,width*.96,.024,0,scan?'#0f6358':'#16333f');
    const led=moving(parent,op+' indicator',x,y+.035,z+.009);
    box(led,h.lamp,0,0,0,.025,.005,.002);
    api.control(parent,key,scan?'Scan or stop':op==='home'?'Reset XYZ and marks':op==='fine'?'Toggle fine travel':'Mark A / B',x,y,z+.011,width+.007,.063,.05);
    let pulse=0,prev;
    buttons.push((m,dt,event,running)=>{
      const on=scan?running:op==='fine'?m.fine:op==='mark'?m.marks.length>0:false;
      if(event!==prev&&event?.control===key)pulse=.13;
      prev=event;
      b.position.z=nudge(b.position.z,z-(pulse>0?.009:on?.004:0),dt*.18);
      led.visible=!!on||pulse>0;
      pulse-=dt;
    });
  }
  button(strip,.235,.01,.01,'scan',.078);
  const keys=joint(p,'Position memory bank',.055,.214,.121);
  keys.rotation.x=-.24;
  box(keys,dark,0,-.002,-.041,.191,.106,.092,.011);
  box(keys,steel,0,-.004,.006,.183,.084,.007,.004);
  for(const [i,op] of ['fine','mark','home'].entries())button(keys,(i-1)*.059,.001,.011,op,.047);
  return (m,dt,event,running)=>{
    for(const move of drives)move(m,dt);
    for(const push of buttons)push(m,dt,event,running);
  };
}

function parking(api,h,p,id){
  const {dark,brass,box,steel,text}=h;
  const x=.219;
  const station=id==='12-01'?'REF':id==='12-02'?'FILM':null;
  if(station){
    box(p,dark,x,.183,.049,.137,.056,.19,.008);
    box(p,steel,x,.211,.049,.13,.008,.172,.004);
    box(p,dark,x,.214,.049,.115,.005,.159);
    for(const dx of [-.064,.064])box(p,brass,x+dx,.216,.049,.004,.008,.135);
    text(p,station,x,.183,.1445,.101,.027);
    api.slot(p,station==='REF'?'img-refhome':'img-filmhome',station+' return',x,.218,.051);
  }else{
    box(p,h.skin,x,.209,.016,.13,.107,.211,.009);
    box(p,dark,x,.21,.121,.119,.082,.004,.003);
    text(p,id,x,.229,.1235,.098,.025);
    for(let j=-4;j<=4;j++)box(p,h.black,x+j*.01,.193,.124,.006,.026,.002);
    for(let j=-2;j<=2;j++)box(p,steel,x,.2615,.032+j*.016,.1,.002,.005);
  }
}

function stage(api,h,p,id,inverted){
  const {dark,black,steel,brass,box,disc,ring,band}=h;
  const base=joint(p,'Cross slide',X,0,Z);
  // An open carriage projects forward of the objective so that a carried
  // package can be lowered into the jaws without intersecting the head.
  const sy=inverted?.302:.248;
  const frame=moving(base,'Y carriage',0,sy,.043);
  for(const dx of [-.083,.083]){
    disc(base,steel,dx,sy-.045,-.026,.007,.266,front);
    box(base,black,dx,(sy+.108)/2,.012,.017,sy-.185,.151);
    box(frame,steel,dx,-.034,-.015,.033,.021,.12,.004);
  }
  const slide=moving(frame,'X rack');
  h.port(slide,black,0,-.016,0,.21,.165,.048);
  ring(slide,brass,0,-.002,0,.049,.002);
  for(let k=-10;k<=10;k++)box(slide,steel,.009*k,-.003,.079,.001,.0015,k%5?.005:.013);
  for(const dx of [-.089,.089])box(slide,steel,dx,-.003,0,.008,.007,.149);
  const slot=api.slot(slide,'img-'+id,'Optical stage',0,0,0);
  const jaws=[-1,1].map(d=>{
    const grip=moving(slide,'Leaf spring');
    box(grip,brass,d*.004,.009,0,.012,.007,.094,.002);
    box(grip,steel,d*.009,.004,0,.013,.021,.044,.002);
    disc(grip,black,d*.008,.015,0,.004,.003);
    return [grip,d];
  });
  const rail=joint(p,'Stage lock bracket',-.257,.212,.156);
  box(rail,dark,0,-.019,-.027,.052,.078,.061,.008);
  disc(rail,black,0,.004,0,.023,.013,front);
  const latch=moving(rail,'Cam lever',0,.004,.001);
  disc(latch,steel,0,0,.022,.008,.046,front);
  disc(latch,band,0,0,.046,.012,.043,0,0,front);
  box(latch,brass,0,.012,.046,.026,.002,.005);
  h.text(rail,'LOCK',.061,-.008,.004,.061,.023);
  box(rail,dark,.055,-.008,-.01,.081,.033,.027,.004);
  const key=command(id,'lock');
  api.control(rail,key,'Cam lock',0,.004,.026,.055,.082,.078,'lever');
  let q=0;
  return (m,dt,task,item)=>{
    const drag=clamp(api.travel(key)??0);
    q=nudge(q,m.locked?1-drag:drag,dt*3.8);
    latch.rotation.x=(2*q-1)*.72;
    // Jaw travel follows the carrier's rendered mechanical width. A die
    // needs considerably more travel than the package or a routed board.
    const edge={die:.032,board:.071,pkg:.053,a:.05,b:.05,trainer:.05,'pr-plate':.0565,'rec-ref':.0645}[item]??.058;
    for(const [grip,d] of jaws)grip.position.x=d*(.091*(1-q)+q*(edge+.002));
    const tiles=task&&id==='12-10'?[2,3,4,1][m.mode]:0;
    const i=tiles?Math.floor(tiles*tiles*task.progress):0,j=tiles?Math.floor(i/tiles):0;
    const offset=tiles?((j%2?tiles-1-i%tiles:i%tiles)-(tiles-1)/2)*.007:0;
    const angle=id==='12-07'?-m.mode*front*q:0;
    const dx=.000017*(-m.x*Math.cos(angle)+m.y*Math.sin(angle))+offset;
    const dy=.000017*(m.x*Math.sin(angle)+m.y*Math.cos(angle))+(tiles?(j-(tiles-1)/2)*.007:0);
    slide.position.x=nudge(slide.position.x,q*dx,dt*.105);
    frame.position.z=nudge(frame.position.z,(1-q)*.043+q*dy,dt*.21);
    frame.position.y=nudge(frame.position.y,sy-q*m.z*.000091,dt*.15);
    slide.rotation.y=wrapAngle(slide.rotation.y,angle,dt*9);
    // The common scan gate observes movement. A second SCAN press during
    // exposure must still reach the stop circuit, independent of the slide.
    slot.userData.busy=!task&&(q!==(m.locked?1:0)||Math.abs(frame.position.z-((1-q)*.043+q*dy))>.0001||
      Math.abs(slide.position.x-q*dx)>.0001||Math.abs(frame.position.y-(sy-q*m.z*.000091))>.0001||
      Math.abs(Math.sin((slide.rotation.y-angle)/2))>.001);
  };
}

function turret(api,h,p,id,inverted){
  const {disc,ring,box,steel,black,brass,red,green,blue,amber,band}=h;
  const axis=joint(p,'Parfocal objective carrier',X,inverted?.173:.429,Z-.053);
  if(inverted)axis.rotation.x=Math.PI;
  const hub=moving(axis,'Objective turret');
  disc(hub,black,0,0,0,.078,.028);
  disc(hub,steel,0,-.013,0,.076,.009);
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    box(hub,steel,Math.sin(a)*.078,.003,Math.cos(a)*.078,.002,.014,.003,0,0,a);
  }
  for(let i=0;i<5;i++){
    const a=i*tau/5,dx=.053*Math.sin(a),dz=.053*Math.cos(a);
    const len=.048+i*.004;
    disc(hub,black,dx,-.025,dz,.02,.016);
    disc(hub,steel,dx,-.02-len*.5,dz,.017,len);
    disc(hub,[red,amber,green,blue,band][i],dx,-.012-len,dz,.018,.007);
    disc(hub,black,dx,-.023-len,dz,.014,.01);
    disc(hub,blue,dx,-.0285-len,dz,.011,.002);
    ring(hub,brass,dx,-.028-len,dz,.011,.001);
  }
  if(!inverted)api.control(axis,command(id,'revolve'),'Rotate objective',0,-.01,.05,.153,.055,.064,'dial');
  return (m,dt)=>{hub.rotation.y=wrapAngle(hub.rotation.y,-m.lens*tau/5+(inverted?Math.PI:0),dt*7.5);};
}
function bino(h,p){
  const {disc,box,ring,black,blue,skin,steel,band}=h;
  const head=joint(p,'Binocular head',X,.514,.018);
  head.rotation.x=.64;
  box(head,skin,0,.024,.019,.158,.062,.099,.017);
  box(head,band,0,.048,.029,.16,.021,.068,.007);
  for(const side of [-1,1]){
    const x=.037*side;
    disc(head,black,x,.084,.032,.023,.066);
    for(let i=0;i<5;i++)ring(head,steel,x,.068+i*.006,.032,.023,.001);
    disc(head,black,x,.121,.032,.029,.024);
    ring(head,steel,x,.134,.032,.024,.001);
    disc(head,blue,x,.134,.032,.018,.003);
    disc(head,h.dark,x,.1354,.032,.014,.001);
    disc(head,steel,x-.006,.136,.037,.003,.001);
  }
}
function head(api,h,p,id){
  const {disc,box,ring,black,dark,skin,steel,brass,band,lamp,glass}=h;
  const inverted=['12-02','12-05'].includes(id);
  const sheet=id==='12-07'||id==='12-08';
  const scanner=id==='12-10';
  const stereo=id==='12-01',disk=id==='12-05',sim=id==='12-09';
  const mast=joint(p,'Optical column',X,0,-.139);
  box(mast,skin,0,.313,0,.132,.316,.089,.016);
  box(mast,band,0,.365,.042,.109,.182,.014,.004);
  for(const d of [-1,1]){
    disc(mast,steel,.035*d,.307,.054,.007,.273);
    for(let j=0;j<9;j++)box(mast,dark,.066*d,.3+.012*j,0,.004,.003,.052);
  }
  box(mast,dark,0,.29,.057,.028,.236,.009);
  for(let i=0;i<22;i++)box(mast,steel,0,.190+.009*i,.062,.023,.002,.003);

  const moves=[];
  if(!sheet&&!scanner){
    moves.push(turret(api,h,p,id,inverted));
    if(stereo||inverted)bino(h,p);
    box(p,skin,X,.483,-.028,.144,.086,.292,.018);
    box(p,band,X,.464,.115,.147,.029,.012,.004);
    disc(p,dark,X,.448,.001,.057,.028);
    if(inverted){
      disc(p,steel,X,.416,Z,.028,.067);
      disc(p,black,X,.383,Z,.036,.021);
      ring(p,brass,X,.375,Z,.031,.003);
    }
    if(stereo){
      for(const d of [-1,1]){
        const light=joint(p,'Raking illuminator',X+d*.094,.417,.06);
        light.rotation.z=-d*.47;
        disc(light,steel,0,-.013,0,.014,.074);
        disc(light,black,0,-.055,0,.022,.026);
        disc(light,lamp,0,-.069,0,.017,.004);
      }
    }
    if(disk){
      const rotor=moving(p,'Spinning pinhole disk',X,.472,.125);
      disc(rotor,black,0,0,0,.045,.015,front);
      for(let i=0;i<24;i++){
        const a=i*tau/24,r=.015+.023*(i%4)/3;
        disc(rotor,steel,Math.sin(a)*r,Math.cos(a)*r,.008,.002,.002,front);
      }
      disc(rotor,band,0,0,.01,.012,.005,front);
      ring(p,steel,X,.472,.133,.046,.002,0);
      moves.push((m,dt,task)=>{if(m.locked)rotor.rotation.z+=dt*(task?18:3);});
    }
    if(!stereo&&!inverted){
      const module=joint(p,'Imaging head',X,.557,.003);
      box(module,band,0,0,0,.188,.079,.122,.009);
      box(module,black,0,0,.063,.167,.06,.005,.003);
      if(sim){
        const grille=moving(module,'Phase plate');
        for(let j=-6;j<=6;j++)box(grille,steel,j*.011,0,.067,.003,.05,.002);
        moves.push((m,dt)=>{grille.position.x=nudge(grille.position.x,.002*m.mode,.04*dt);});
      }else if(id==='12-04'){
        for(const d of [-1,1]){
          ring(module,steel,.042*d,0,.067,.021,.002,0);
          if(d<0)disc(module,lamp,-.042,0,.067,.011,.002,front);
          else ring(module,lamp,.042,0,.067,.011,.004,0);
        }
      }else if(id==='12-06'){
        for(let j=0;j<10;j++)box(module,steel,-.071+.0156*j,0,.067,.005,j%2?.015:.036,.003);
      }else if(id==='12-11'){
        for(const d of [-1,1]){
          box(module,brass,d*.042,0,.067,.002,.038,.003);
          box(module,brass,0,d*.019,.067,.086,.002,.003);
        }
      }else{
        const iris=moving(module,'Conjugate pinhole',0,0,.067);
        ring(module,brass,0,0,.069,.022,.002,0);
        disc(iris,lamp,0,0,.002,.009,.002,front);
        moves.push((m,dt)=>{
          const irisScale=nudge(iris.scale.x,[1,.5,2,.01][m.mode],dt*4);
          iris.scale.set(irisScale,irisScale,1);
        });
      }
      h.text(p,scopes[id].name.toUpperCase(),X,.489,.119,.129,.029);
    }
  }else if(scanner){
    box(p,skin,X,.454,-.03,.229,.198,.298,.018);
    box(p,black,X,.357,.042,.194,.023,.132,.004);
    box(p,band,X,.469,.116,.232,.073,.012,.005);
    h.text(p,'TILE ARRAY',X,.472,.123,.176,.029);
    for(let i=0;i<11;i++)box(p,dark,X-.09+.018*i,.526,.119,.008,.017,.004);
    const line=moving(p,'Line scan optical block',X,.345,Z);
    box(line,steel,0,-.006,0,.165,.018,.039,.004);
    box(line,lamp,0,-.016,0,.154,.003,.005);
    moves.push((m,dt,task)=>{
      const t=task?.progress??0;
      line.position.z=Z+.047*Math.sin(2*Math.PI*t);
      line.position.y=.345-.004*m.lens;
    });
  }else{
    box(p,skin,X,.472,-.037,.234,.156,.24,.019);
    box(p,dark,X,.398,.022,.206,.027,.155,.007);
    box(p,glass,X,.363,.14,.212,.162,.005);
    for(const d of [-1,1]){
      box(p,band,X+d*.111,.377,.105,.013,.19,.083,.004);
      disc(p,steel,X+d*.087,.319,Z,.023,.044,0,0,front);
      disc(p,black,X+d*.063,.319,Z,.015,.019,0,0,front);
      disc(p,lamp,X+d*.053,.319,Z,.009,.003,0,0,front);
    }
    const detection=moving(p,'Collection objective',X,.388,Z);
    disc(detection,black,0,-.018,0,.028,.04);
    ring(detection,brass,0,-.038,0,.026,.002);
    const n=id==='12-08'?5:1;
    for(let i=0;i<n;i++)box(p,band,X,.479+.015*(i-(n-1)*.5),.084,.147,.006,.003);
    const light=moving(p,'Section illumination',X,.308,Z);
    box(light,glass,0,0,0,.104,.002,.1);
    box(light,lamp,0,0,.052,.104,.001,.001);
    moves.push((m,dt,task)=>{
      light.visible=m.locked;
      light.position.y=.308+.00009*m.z+(task?.progress??0)*.012;
      detection.position.y=.388-.002*m.lens;
    });
  }
  const beam=moving(p,'Acquisition indicator',X,.17,.136);
  box(beam,lamp,0,0,0,.111,.005,.002);
  return (m,dt,task)=>{
    beam.visible=!!task;
    for(const move of moves)move(m,dt,task);
  };
}
export function build(api){
  // Share each label atlas between two stations. Rigid subassemblies are
  // batched separately so the lock, XY slide and nosepiece move on their axes.
  const finish=paint('Enamel and hardware',0xffffff,.24,.375,{vertexColors:true});
  let h;
  const banks=ids.filter(id=>api.stations[id]).map((id,i)=>{
    if(!(i%2))h=palette(0xe3e5de,scopes[id].color);
    else h.band=paint('Scope trim',scopes[id].color,.19,.38);
    const p=api.stations[id],screen=monitor(api,chassis(h,p,id),id);
    const panel=deck(api,h,p,id),carriage=stage(api,h,p,id,['12-02','12-05'].includes(id));
    parking(api,h,p,id);
    const optics=head(api,h,p,id);
    h.flush();
    batchHardware(p,finish,h);
    return (s,held,dt)=>{
      if(!p.visible)return;
      const lab=s.lab.micro,m=lab.scopes[id],task=lab.running[id];
      panel(m,dt,s.history?.at(-1),!!task);
      carriage(m,dt,task,m.locked?loaded(s,id,held):null);
      optics(m,dt,task);
      if(!api.probe)screen(s,held);
    };
  });
  return (s,held=[],dt=.016)=>{for(const update of banks)update(s,held,dt);};
}
