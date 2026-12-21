// Nine removable bench inserts for a single keyed rigid phantom. Transform
// the slot itself so the carried part really rides the slide, tilt table
// and gait carriage. Local +Z faces the aisle, lab +Y points away from it.
import {Mesh,SphereGeometry,Matrix4,Quaternion,BufferAttribute} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {ids,modes,manual,tracks,settings,place,rack,phantom} from './register.js';
import {markers,witness,lobes,pose,drive,transform,inverse,count} from './register-model.js';
import {monitor} from './register-display.js';

const front=Math.PI/2,tau=Math.PI*2,x0=-.157,y0=.218;
const command=(id,k)=>'register:'+id+':'+k;
const step=(x,y,lim)=>Math.abs(y-x)<=lim?y:x+Math.sign(y-x)*lim;
const smooth=x=>x*x*(3-2*x);
const tint=[0x136e69,0x2d7286,0x245653,0x304e6b,0x365998,0x386470,0x2e7786,0x4a5290,0x765e60];
const mm=.001;
function ball(p,mat,x,y,z,rx,ry=rx,rz=rx){
  const obj=new Mesh(new SphereGeometry(1,20,14),mat);
  obj.scale.set(rx,ry,rz);obj.position.set(x,y,z);obj.name=mat.name;
  p.add(obj);
}
export function item(id){
  if(id!==phantom)return null;
  const group=joint(null,'Cast 01 · rigid landmark carrier');
  const h=palette(0x96aea3,0x25807d);
  const {dark,steel,band,box,disc,ring,brass,red,text}=h;
  box(group,dark,0,.002,0,.113,.004,.082,.002);
  box(group,steel,0,.0045,0,.109,.001,.078);
  box(group,band,0,.0057,0,.107,.0016,.076);
  box(group,red,-.048,.006,.039,.015,.002,.005);
  for(const dx of [-.052,.052])box(group,steel,dx,.0075,0,.003,.002,.046);
  const blue=paint('Left insert',0x3a85a8,.18,.32),green=paint('Right insert',0x79bd9e,.14,.37);
  const shell=paint('Clear cast',0xa9e3f5,.03,.13,{transparent:true,opacity:.26,depthWrite:false});
  for(const [i,[x,y,z,a,b,c]] of lobes.entries())
    ball(group,i%2?blue:green,x*mm,.018+z*mm,-y*mm,a*mm,c*mm,b*mm);
  ball(group,shell,0,.018,0,.036,.016,.028);
  for(const [i,[x,y,z]] of [...markers,witness].entries()){
    const u=x*mm,v=-y*mm,t=.018+z*mm;
    if(i<4){
      disc(group,dark,u,.005+(t-.005)*.5,v,.004,t-.005);
      ring(group,steel,u,t-.002,v,.004,.0007);
      text(group,'ABCD'[i],u-(x>0?.011:-.011),.00665,v,.011,.011,-front);
    }
    ball(group,i===4?red:brass,u,t,v,.0036);
  }
  text(group,'CAST  01',0,.00665,.033,.059,.009,-front);
  h.flush();return {group,update(){}};
}
function cabinet(h,p,id){
  const {box,disc,skin,band,dark,steel,black,text,brass}=h;
  for(const x of [-.238,.238])for(const z of [-.148,.129])disc(p,black,x,.007,z,.023,.014);
  box(p,skin,0,.08,-.016,.577,.136,.368,.015);
  box(p,band,0,.141,-.016,.578,.012,.37,.005);
  box(p,steel,0,.151,-.014,.577,.009,.376,.004);
  box(p,black,.11,.229,-.062,.32,.141,.232,.013);
  box(p,skin,.11,.239,-.06,.315,.129,.231,.011);
  for(let i=0;i<11;i++)box(p,dark,.07,.193+.008*i,.056,.133,.003,.003);
  for(const dir of [-1,1]){
    for(let j=0;j<10;j++)box(p,dark,dir*.2885,.077,-.122+.014*j,.002,.074,.006);
    disc(p,brass,dir*.256,.156,-.164,.006,.003);
  }
  // An engraved strip below the detector is visible at both viewing heights.
  box(p,dark,.116,.316,.045,.35,.036,.027,.004);
  text(p,id+'   /   '+modes[id][0].toUpperCase(),.116,.316,.0588,.324,.027);
}
function tray(api,h,p,id){
  const {dark,brass,box,steel,text,skin,black,lamp}=h;
  const x=.209;
  if(id==='15-01'){
    box(p,dark,x,.181,.105,.139,.054,.123,.005);
    box(p,steel,x,.208,.105,.135,.005,.121,.002);
    box(p,black,x,.211,.105,.12,.003,.101);
    for(const d of [-1,1])box(p,brass,x+.063*d,.215,.105,.005,.013,.095,.001);
    text(p,'CAST',x,.182,.167,.097,.027);
    api.slot(p,rack,'Cast return',x,.213,.108);
  }else{
    box(p,skin,x,.221,.099,.135,.126,.125,.009);
    box(p,dark,x,.224,.161,.122,.106,.006,.003);
    text(p,'FID   /   E',x,.251,.165,.103,.023);
    for(let i=0;i<5;i++){
      box(p,black,x+(i-2)*.02,.218,.166,.017,.014,.006);
      box(p,i===4?brass:lamp,x+(i-2)*.02,.218,.168,.013,.009,.003);
      box(p,steel,x+(i-2)*.02,.191,.166,.009,.01,.006);
    }
  }
}
function controls(api,h,p,id){
  const {dark,black,box,disc,text,steel,skin,brass,green,band,lamp}=h;
  const row=joint(p,'Motion control fascia',0,.081,.171);
  row.rotation.x=-.25;
  box(row,dark,0,0,-.006,.57,.139,.018,.006);
  const dials=[['x','X'],['y','Y'],['yaw','YAW'],['mode',modes[id][1]]];
  if(!manual(id))dials.push(['index',tracks(id)?'FRAME':'Z']);
  const knobs=dials.map(([op,label],i)=>{
    const x=(i-2.5)*.094;
    disc(row,black,x,.012,.005,.036,.005,front);
    text(row,label,x,-.048,.004,.083,.022);
    const wheel=joint(row,'Lead screw · '+label,x,.012,.009);
    disc(wheel,steel,0,0,.016,.028,.03,front);
    disc(wheel,black,0,0,.031,.025,.004,front);
    box(wheel,brass,0,.016,.033,.004,.016,.002);
    for(let k=0;k<20;k++){
      const a=k*tau/20;
      box(wheel,dark,.028*Math.sin(a),.028*Math.cos(a),.017,.003,.002,.026,0,0,0,-a);
    }
    for(let k=-6;k<=6;k++){
      const a=k*tau/16;
      box(row,k?skin:brass,x+.04*Math.sin(a),.012+.04*Math.cos(a),.005,.002,k%3?.004:.009,.001,0,0,0,-a);
    }
    api.control(row,command(id,op),label+' · turn dial',x,.012,.022,.079,.079,.059,'dial');
    return (d,dt)=>{
      const v=op==='index'?d.index*tau/(tracks(id)?count:17):op==='mode'?d.mode*front:
        op==='yaw'?d.yaw*.1:d[op]*.26;
      const delta=Math.atan2(Math.sin(v+wheel.rotation.z),Math.cos(v+wheel.rotation.z));
      wheel.rotation.z-=step(0,delta,dt*15);
    };
  });
  const buttons=[];
  function key(node,x,y,z,op){
    const label=op.toUpperCase(),k=command(id,op),b=joint(node,label,x,y,z);
    box(node,black,x,y,z,.085,.061,.014,.005);
    box(b,op==='run'?green:band,0,0,.014,.076,.049,.022,.005);
    text(b,label,0,0,.0252,.07,.024,0,op==='run'?'#0c675e':'#1e3845');
    const led=joint(node,'Status · '+label,x,y+.036,z+.009);
    box(led,lamp,0,0,0,.038,.005,.003);
    api.control(node,k,op==='run'?'Acquire or stop':op==='mark'?'Read next fiducial':'Toggle aligned view',
      x,y,z+.012,.085,.063,.046);
    let pulse=0,previous;
    buttons.push((d,dt,event,task)=>{
      if(previous!==event&&event?.control===k)pulse=.14;
      previous=event;
      const on=op==='run'?task:op==='mark'?d.marks.length:d.corrected;
      led.visible=!!on||pulse>0;
      b.position.z=step(b.position.z,z-(pulse>0?.009:on?.004:0),dt*.17);
      pulse-=dt;
    });
  }
  if(manual(id))key(row,.141,.007,.008,'mark');
  key(row,.235,.007,.008,'run');
  box(p,dark,.051,.226,.11,.159,.104,.081,.006);
  key(p,.078,.223,.15,'view');
  const lever=joint(p,'Lock lever',.002,.217,.15);
  disc(p,black,.002,.217,.15,.025,.014,front);
  box(lever,steel,0,0,.023,.012,.014,.051,.003);
  disc(lever,brass,0,0,.045,.013,.048,0,0,front);
  text(p,'LOCK',.002,.262,.151,.056,.019);
  api.control(p,command(id,'lock'),'Close or release the cradle',.002,.216,.173,.059,.089,.079,'lever');
  return (d,dt,event,task,latch)=>{
    lever.rotation.x=(2*latch-1)*.8;
    for(const dial of knobs)dial(d,dt);
    for(const key of buttons)key(d,dt,event,task);
  };
}
function cradle(api,h,p,id){
  const {box,steel,black,brass,disc,dark,ring}=h,tracked=tracks(id),bore=id==='15-05'||id==='15-06';
  const stage=joint(p,'Positioning rail',x0,y0,0);
  for(const f of [-1,1]){
    const x=f*.072;
    box(stage,black,x,-.04,.022,.022,.044,.29,.003);
    disc(stage,steel,x,-.019,.023,.005,.293,front);
    for(let k=0;k<23;k++)box(stage,brass,x+f*.012,-.02,.148-k*.011,.008,.001,.002);
  }
  const y=joint(stage,'Y carriage');
  box(y,dark,0,-.016,0,.178,.016,.127,.003);
  const x=joint(y,'X carriage');
  disc(x,steel,0,-.006,0,.075,.011);
  ring(x,brass,0,-.0006,0,.072,.0018);
  for(let j=0;j<36;j++){
    const a=tau*j/36;
    box(x,black,.067*Math.sin(a),0,.067*Math.cos(a),.001,.001,.007,0,0,a);
  }
  const rotary=joint(x,'Indexed platform',0,.023,0);
  const shoe=joint(rotary,'Gait shoe slide',0,-.023,0);
  const slot=api.slot(shoe,place(id),'Fiducial cradle',0,.005,0);
  box(shoe,black,0,.002,0,.123,.006,.09,.002);
  const jaws=[-1,1].map(f=>{
    const p=joint(shoe,'Retaining jaw');
    box(p,brass,0,.008,0,.007,.012,.069,.002);
    box(p,steel,f*.004,.005,0,.006,.016,.029,.002);
    disc(p,black,0,.0145,0,.003,.003);
    return [p,f];
  });
  const feet=[];
  if(tracked)for(const i of [-1,1])for(const k of [-1,1]){
    const foot=joint(shoe,'Stepping cam',i*.039,.006,k*.051);
    box(foot,black,0,0,0,.013,.02,.007);
    box(foot,brass,0,-.011,0,.024,.005,.011,.002);
    feet.push([foot,i*k]);
  }
  let latch=0;
  const basis=new Matrix4(),basisQuaternion=new Quaternion();
  return (d,dt,task)=>{
    const push=task?0:Math.min(1,Math.abs(api.travel(command(id,'lock'))??0));
    latch=step(latch,d.locked?1-push:push,dt*3.4);
    const lock=smooth(latch);
    const type=settings(id,d);
    const desiredZ=.104-lock*(bore?.147:.061)-lock*.001*type.y;
    y.position.z=step(y.position.z,desiredZ,dt*.6);
    x.position.x=step(x.position.x,lock*.001*type.x,dt*.055);
    // [X, Y, Z] mm becomes [X, Z, -Y] in the local Three.js frame.
    const [a,b,c]=pose(type).r;
    basis.set(a[0],a[2],-a[1],0,c[0],c[2],-c[1],0,-b[0],-b[2],b[1],0,0,0,0,1);
    rotary.quaternion.rotateTowards(basisQuaternion.setFromRotationMatrix(basis),dt*4);
    for(const [part,f] of jaws)part.position.x=f*(.072-lock*.012);
    let i=0,offset=null;
    if(tracked&&task){
      i=task.progress*(count-1);
      if(id==='15-03')offset=drive(d.mode,i);
      else{
        const record=task.scan.recorded,p=record.samples[Math.round(i)];
        if(p)offset=transform(inverse(record.fit),p);
      }
    }
    shoe.position.x=step(shoe.position.x,(offset?.[0]??0)*mm,dt*.16);
    shoe.position.z=step(shoe.position.z,-(offset?.[1]??0)*mm,dt*.16);
    for(const [foot,k] of feet){
      foot.rotation.z=k*Math.sin(i*Math.PI/3)*.59;
      foot.position.y=.008+.006*Math.max(0,k*Math.cos(i*Math.PI/3));
    }
    slot.userData.busy=!!task||latch!==(d.locked?1:0)||Math.abs(y.position.z-desiredZ)>.0001||
      Math.abs(x.position.x-lock*.001*type.x)>.0001||Math.abs(shoe.position.x)>.0001||
      rotary.quaternion.angleTo(basisQuaternion)>.0001;
    return lock;
  };
}
function frame(h,root,id){
  const {box,steel,black,skin,brass,lamp,band,disc,ring,glass}=h;
  for(const f of [-1,1]){
    const x=.108*f;
    box(root,black,x,.281,-.03,.027,.25,.061,.006);
    disc(root,steel,x,.301,-.002,.008,.297);
    box(root,skin,x,.363,-.002,.038,.045,.058,.006);
    for(let i=0;i<11;i++)box(root,brass,x,.225+.01*i,.005,.011,.002,.001);
    disc(root,brass,x,.452,-.002,.012,.012);
  }
  const bar=joint(root,'Traverse rail',0,.39,.01);
  for(const dy of [-.015,.015])disc(bar,steel,0,dy,0,.006,.215,0,0,front);
  const slide=joint(bar,'Optical centre');
  box(slide,band,0,0,0,.051,.051,.064,.006);
  if(id==='15-01'){
    disc(slide,black,0,-.035,0,.017,.052);
    disc(slide,steel,0,-.072,0,.012,.055);
    for(let k=0;k<4;k++)ring(slide,black,0,-.082+.007*k,0,.012,.001);
    disc(slide,brass,0,-.102,0,.007,.008);
    disc(slide,lamp,0,-.107,0,.003,.004);
  }else{
    // Keep the binocular head fixed. Only the objective traverses the
    // keyed plate, so even extreme offsets clear the adjacent monitor.
    const tower=joint(root,'Fixed binocular head',0,.393,.043);
    box(tower,skin,0,.057,-.009,.145,.114,.125,.013);
    box(tower,band,0,.014,-.009,.149,.019,.129,.006);
    disc(slide,black,0,-.041,0,.031,.058);
    ring(slide,steel,0,-.065,0,.031,.003);
    disc(slide,h.blue,0,-.071,0,.023,.006);
    for(const f of [-1,1]){
      const eye=joint(tower,'Stereo path',.031*f,.092,.015);
      eye.rotation.x=.57;
      disc(eye,black,0,.033,0,.022,.074);
      disc(eye,steel,0,.063,0,.023,.01);
      disc(eye,black,0,.079,0,.026,.025);
      disc(eye,h.blue,0,.092,0,.017,.003);
    }
  }
  const spot=joint(slide,'Optical sight');
  disc(spot,glass,0,-.065,0,.003,.13);
  for(let k=0;k<2;k++)box(spot,lamp,0,-.13,0,.014,.0006,.001,0,0,k*front);
  return (d,dt,job,lock)=>{
    const i=job?Math.min(4,Math.floor(job.progress*5)):d.marks.length;
    const [x,y,z]=transform(pose(settings(id,d)),markers[i]??witness);
    slide.position.x=step(slide.position.x,lock*x*mm,dt*.38);
    bar.position.z=step(bar.position.z,.043-y*mm*lock,dt*.33);
    spot.visible=lock>.99;
    spot.scale.y=(bar.position.y-y0-.026-z*mm)/.13;
  };
}

function cameras(h,root,id){
  const {box,steel,dark,black,skin,brass,lamp,band,disc,ring,glass}=h;
  const gait=id==='15-03';
  box(root,skin,0,.291,-.108,.181,.276,.082,.013);
  box(root,band,0,.381,-.025,.199,.046,.207,.009);
  box(root,dark,0,.412,.032,.22,.021,.104,.004);
  for(let j=0;j<14;j++)box(root,black,-.074+.011*j,.311,-.066,.004,.054,.003);
  for(const f of [-1,1]){
    const lens=joint(root,'Tracking camera',f*.073,.379,.038);
    lens.rotation.z=-f*.38;
    box(lens,skin,0,.012,0,.059,.056,.081,.008);
    disc(lens,black,0,-.03,0,.023,.054);
    ring(lens,steel,0,-.044,0,.023,.002);
    disc(lens,h.blue,0,-.058,0,.019,.004);
    for(const j of [-1,1])disc(lens,lamp,.024*j,-.016,.023,.003,.002);
    if(gait){
      box(root,dark,f*.103,.21,.048,.01,.05,.208,.003);
      for(let j=0;j<16;j++)box(root,brass,f*.103,.237,-.038+j*.012,.01,.004,.003);
    }
  }
  const moving=joint(root,'Detection plane');
  box(moving,glass,0,.292,.048,.19,.077,.002);
  box(moving,lamp,0,.258,.048,.19,.001,.002);
  return (d,dt,job)=>{
    moving.visible=!!job;
    if(job)moving.position.z=.035*Math.sin(4*Math.PI*job.progress);
  };
}

function bore(h,root,id){
  const {box,disc,ring,black,skin,steel,band,brass,lamp}=h;
  const ct=id==='15-06',u=joint(root,'Scanner bore',0,.239,-.047);
  box(root,skin,0,.182,-.077,.237,.054,.214,.008);
  // Open arch leaves the sliding bed and its guide rods unobstructed.
  for(let k=-13;k<=13;k++){
    const a=k*.154;
    box(u,skin,.113*Math.sin(a),.113*Math.cos(a),0,.018,.024,.15,0,0,0,-a);
    box(u,band,.113*Math.sin(a),.113*Math.cos(a),.076,.018,.019,.006,0,0,0,-a);
    if(k%2===0)box(u,black,.113*Math.sin(a),.113*Math.cos(a),.08,.003,.012,.001,0,0,0,-a);
  }
  // The rotary indicator is a witness on the rear wall. The stage remains
  // outside its envelope even through a full turn.
  const rotor=joint(u,'Projection angle',0,0,-.09);
  disc(u,black,0,0,-.1,.109,.012,front);
  ring(u,steel,0,0,-.091,.083,.003,0);
  if(ct){
    box(rotor,brass,0,.078,0,.026,.017,.016,.004);
    for(let k=-4;k<=4;k++){
      const a=k*.1;
      box(rotor,lamp,.08*Math.sin(a),-.08*Math.cos(a),0,.006,.01,.014,0,0,0,a);
    }
  }else{
    for(let j=-2;j<=2;j++)ring(u,brass,0,0,j*.027,.1,.0017,0);
    box(rotor,lamp,0,0,.009,.164,.002,.003);
  }
  box(root,band,0,.377,-.069,.172,.066,.166,.014);
  for(const f of [-1,1]){
    disc(root,black,.056*f,.377,.016,.022,.008,front);
    ring(root,steel,.056*f,.377,.022,.019,.001,0);
    disc(root,brass,.056*f,.377,.023,.006,.003,front);
  }
  return (d,dt,job)=>{
    if(ct)rotor.rotation.z=job?job.progress*tau:d.mode*.45;
    else rotor.position.y=(job?(job.progress-.5)*2:(d.index-8)/8)*.055;
  };
}
function array(h,root,id){
  const {box,disc,ring,steel,black,skin,band,brass,lamp,glass,dark}=h;
  const line=id==='15-08',light=id==='15-09';
  box(root,skin,0,.324,-.121,.203,.337,.108,.014);
  box(root,band,0,.458,-.025,.218,.084,.281,.013);
  for(let i=0;i<11;i++)box(root,black,-.068+.014*i,.459,.116,.006,.043,.003);
  const sweep=joint(root,'Detector translation',0,.418,.043);
  if(light){
    disc(sweep,black,0,-.039,0,.039,.081);
    ring(sweep,brass,0,-.07,0,.039,.002);
    disc(sweep,h.blue,0,-.082,0,.028,.007);
    for(let k=0;k<12;k++){
      const a=tau*k/12;
      disc(sweep,lamp,.05*Math.sin(a),-.006,.05*Math.cos(a),.004,.007);
    }
    for(const f of [-1,1])box(root,dark,.108*f,.327,.031,.014,.179,.183);
    box(sweep,glass,0,-.095,.087,.212,.19,.004);
    box(sweep,steel,0,-.188,.087,.214,.006,.008);
  }else{
    for(const f of [-1,1])disc(root,steel,.065*f,.406,.023,.007,.186,front);
    box(sweep,steel,0,-.022,0,.156,.029,.058,.006);
    box(sweep,black,0,-.046,0,.097,.027,.048,.004);
    disc(sweep,skin,0,-.078,0,.021,.056);
    box(sweep,line?band:dark,0,-.113,0,line?.133:.065,.042,.037,.011);
    for(let i=0;i<(line?22:10);i++)box(sweep,brass,(i-(line?10.5:4.5))*.0055,-.135,0,.004,.004,.028);
  }
  const signal=joint(sweep,'Section cursor');
  box(signal,lamp,0,-.156,0,.109,.0008,.002);
  box(signal,glass,0,-.141,0,.109,.028,.001);
  return (d,dt,job,lock)=>{
    if(light)sweep.position.y=.57-.152*lock;
    else sweep.position.z=.043+(job?job.progress-.5:(d.index-8)/16)*.081;
    signal.visible=lock>.99;
    signal.position.y=(job?job.progress-.5:(d.index-8)/16)*.024;
  };
}

// Hardware already bakes each component into its parent's coordinates.
// Collapse differently tinted finishes within each rigid joint. Preserve
// glass, luminous indicators, label maps and the exact interaction meshes.
function consolidate(root,coating){
  const groups=[];
  root.traverse(o=>{if(o.isGroup)groups.push(o);});
  for(const p of groups){
    const parts=p.children.filter(o=>o.isMesh&&o.material.visible&&o.material.isMeshStandardMaterial&&
      !o.material.transparent&&!o.material.map&&!o.material.emissive.getHex()&&!o.geometry.index);
    if(parts.length<2)continue;
    const meshes=parts.map(o=>{
      const g=o.geometry,c=o.material.color,values=new Uint8Array(g.attributes.position.count*3);
      const rgb=[c.r,c.g,c.b].map(x=>Math.round(x*255));
      for(let i=0;i<values.length;i+=3)values.set(rgb,i);
      g.setAttribute('color',new BufferAttribute(values,3,true));
      return g;
    });
    const batch=new Mesh(mergeGeometries(meshes),coating);
    batch.receiveShadow=true;batch.name='Hardware · '+p.name;
    for(const part of parts)part.removeFromParent();
    p.add(batch);
  }
}

export function build(api){
  const coating=paint('Anodized assembly',0xffffff,.30,.365,{vertexColors:true});
  const benches=ids.map((id,i)=>{
    const h=palette(0xe4e8de,tint[i]),p=api.stations[id];
    cabinet(h,p,id);tray(api,h,p,id);
    const display=monitor(api,h,p,id),panel=controls(api,h,p,id);
    const stage=cradle(api,h,p,id);
    const optical=joint(p,'Detector module',x0,0,0);
    const detector=(manual(id)?frame:tracks(id)?cameras:i<6?bore:array)(h,optical,id);
    h.flush();consolidate(p,coating);
    return (s,held,dt)=>{
      if(!p.visible)return;
      const q=s.lab.register,d=q.stations[id],task=q.running[id];
      const latch=stage(d,dt,task);
      panel(d,dt,s.history?.at(-1),task,latch);
      detector(d,dt,task,latch);
      display(s,held);
    };
  });
  return (s,held=[],dt=.016)=>{for(const update of benches)update(s,held,dt);};
}
