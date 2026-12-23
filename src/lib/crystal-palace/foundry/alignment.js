// 02-01 / 02-03. The footprints and motion directions follow the Palace
// register. The close-up fixtures, operator panels and field views are
// teaching assemblies. The front edge of each machine is local z = 0.
import {support} from '../instrument-chassis.js';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';
import {drawPattern,makePattern} from './pattern.js';

const half=Math.PI/2,axis=-.091,travel=.160,loadZ=-.098,workZ=loadZ-travel;
const clamp=t=>Math.min(1,Math.max(0,t));
const smooth=t=>clamp(t)**2*(3-2*clamp(t));
const signed=x=>(x>0?'+':'')+x;
const mint='#91edd8',cream='#fff1d7',blue='#133037',yellow='#ffbe6c';

function enclosure(h,p,laser,base) {
  const {disc,box,steel,dark,enamel,text}=h;
  const w=laser?2.71:1.173,d=laser?1.361:1.015;
  const cover=laser?paint('MLA enclosure',0xe3e1da):enamel;
  const trim=laser?paint('Writer trim',0x17678c):h.blue;
  // Isolation frame, levelling feet and lower utility bay.
  for(const x of [w/2-.105,-w/2+.105])for(const z of [-.12,-d+.12]){
    disc(base,dark,x,.012,z,.05,.024);
    disc(base,steel,x,.055,z,.026,.069);
  }
  box(base,dark,0,.102,-d*.5,w-.111,.087,d-.14,.009);
  box(base,cover,0,.511,-d*.5,w-.049,.756,d-.044,.013);
  box(base,dark,0,.533,-.022,w-.075,.671,.01);
  const count=laser?6:3,div=(w-.08)/count;
  for(let i=0;i<count;i++){
    const x=div*(i-(count-1)/2);
    box(base,cover,x,.533,-.015,div-.005,.667,.014,.004);
    disc(base,steel,x+div/2-.058,.774,-.007,.019,.007,half);
    box(base,dark,x+div/2-.058,.774,-.003,.013,.004,.002);
    if(i===0||i===count-1)
      for(let k=0;k<9;k++)box(base,dark,x,.259+k*.016,-.007,div*.65,.006,.003);
  }
  box(base,trim,0,.881,-d*.5,w,.038,d,.008);
  box(base,dark,0,.917,-d*.5,w-.01,.038,d-.01,.008);
  // A separate overhead head and a rear wall set back from the load aperture.
  box(p,cover,0,1.22,-d/2-.25,w-.035,.568,d-.5,.016);
  box(p,dark,axis,1.211,-.48,.547,.563,.034);
  if(laser){
    for(const sign of [-1,1]){
      const side=(w/2-.385);
      const x=sign*(.385+side/2);
      box(p,cover,x,1.426,-d/2,side-.014,.977,d-.024,.022);
      box(p,trim,x,1.10,-.011,side-.014,.03,.007);
      box(p,dark,x,1.433,-.011,.014,.93,.004);
      for(const k of [-1,1]){
        box(p,steel,x+k*.056,1.315,-.01,.021,.21,.018,.004);
        box(p,dark,x+k*.056,1.315,-.001,.014,.198,.002);
      }
      for(let k=0;k<7;k++)box(p,steel,x-sign*.211,1.762+k*.013,-.011,.228,.006,.002);
    }
    box(p,cover,0,1.718,-d*.5,.769,.402,d-.018,.012);
    box(p,trim,0,1.528,-.01,.766,.032,.01);
    box(p,dark,0,1.93,-d*.5,w-.04,.039,d-.08,.009);
    text(p,'MLA 150     /     DIRECT WRITE',0,1.651,-.008,.54,.049,0,'#deded7','#144a6a');
  }else{
    // Suspended illumination column, lamp box and forward inspection hood.
    for(const sign of [-1,1]){
      box(p,cover,sign*.476,1.199,-.311,.192,.526,.562,.019);
      for(let i=0;i<8;i++)
        box(p,steel,sign*.476,1.259+i*.015,-.029,.11,.006,.002);
      box(p,trim,sign*.476,1.136,-.031,.191,.034,.01);
    }
    box(p,cover,0,1.518,-.55,1.127,.116,.921,.023);
    box(p,cover,axis,1.697,-.564,.373,.308,.76,.045);
    box(p,trim,axis,1.599,-.564,.374,.037,.76,.009);
    for(let k=0;k<9;k++)box(p,dark,axis,1.661+.014*k,-.183,.217,.006,.002);
    text(p,'MA6    /    CONTACT ALIGNER',axis,1.515,-.088,.451,.038,0,'#e1e6e1','#23353c');
  }
}

function optics(h,p,laser){
  const {box,disc,ring,steel,dark,amber}=h;
  const sapphire=paint('Lens coating',0x214453,.27,.09,{emissive:0x0f2852});
  const emission=paint('Actinic field indicator',0x9469e2,.05,.5,
    {transparent:true,opacity:.21,depthWrite:false,emissive:0x5725a9});
  const carriage=joint(p,laser?'Write head':'Split-field optics',axis,1.34,workZ);
  const beam=joint(p,'Projection field',axis,1.11,workZ);
  if(laser){
    box(p,steel,axis,1.401,workZ,.376,.094,.143,.008);
    for(const z of [workZ-.051,workZ+.051])
      disc(p,dark,axis,1.338,z,.011,.375,0,0,half);
    box(carriage,dark,0,-.041,0,.12,.083,.132,.007);
    for(const [y,r,d,m] of [[-.087,.051,.016,steel],[-.123,.044,.058,dark],
      [-.15,.045,.009,amber],[-.171,.033,.039,steel],[-.19,.031,.004,sapphire]])
      disc(carriage,m,0,y,0,r,d);
    // Narrow line and illuminated spot move with the programmed raster.
    box(beam,emission,0,-.011,0,.0015,.093,.018);
    box(beam,sapphire,0,-.059,0,.0019,.0003,.018);
  }else{
    box(carriage,steel,0,.017,-.085,.274,.121,.199,.007);
    box(carriage,dark,0,-.022,0,.218,.08,.112,.006);
    disc(carriage,steel,0,.058,0,.055,.157);
    ring(carriage,dark,0,.092,0,.056,.006);
    for(const x of [-.043,.043]){
      for(const [y,r,d,m] of [[-.079,.033,.052,steel],[-.115,.029,.028,dark],
        [-.131,.027,.006,amber],[-.145,.022,.022,steel],[-.157,.019,.004,sapphire]])
        disc(carriage,m,x,y,0,r,d);
      const eyepiece=joint(carriage,'Viewing tube',x,.008,.047);
      eyepiece.rotation.x=1.23;
      for(const [y,r,d,m] of [[.069,.025,.134,dark],[.098,.028,.011,steel],
        [.132,.031,.034,dark],[.147,.023,.005,sapphire]])
        disc(eyepiece,m,0,y,0,r,d);
    }
    disc(beam,emission,0,.034,0,.053,.073);
  }
  beam.visible=false;
  return {carriage,beam};
}

function stages(api,h,p,id,laser){
  const {box,disc,ring,text,steel,dark,green,glass}=h;
  for(const x of [-.063,.063]){
    box(p,dark,axis+x,.969,-.216,.041,.062,.368,.004);
    disc(p,steel,axis+x,1.004,-.216,.011,.354,half);
  }
  const shuttle=joint(p,'Transport drawer',axis,1.019,loadZ);
  box(shuttle,steel,0,0,0,.158,.023,.162,.005);
  for(const x of [-.065,.065])for(const z of [-.061,.061])
    disc(shuttle,dark,x,.012,z,.004,.002);
  const chuck=joint(shuttle,'Vacuum chuck',0,.026,0);
  disc(chuck,steel,0,-.013,0,.062,.015);
  disc(chuck,dark,0,-.004,0,.055,.008);
  ring(chuck,green,0,-.002,0,.053,.0022);
  for(const r of [.019,.031,.042])ring(chuck,steel,0,-.0001,0,r,.0006);
  for(let k=0;k<8;k++)disc(chuck,dark,.031*Math.cos(k*Math.PI/4),0,.031*Math.sin(k*Math.PI/4),.0017,.001);
  box(chuck,steel,0,.002,.0475,.029,.004,.003);
  const sample=api.slot(chuck,id,'Wafer chuck · '+id,0,0,0);
  let frame,mask,hatch,rails,piston;
  if(!laser){
    frame=joint(p,'Mask holder',-.27,1.104,-.138);
    // Through-opening under the plate and two sprung locating ears.
    h.port(frame,steel,0,-.013,0,.163,.164,.056);
    ring(frame,dark,0,.0006,0,.057,.0013);
    for(const side of [-1,1]){
      box(frame,dark,.068*side,.001,0,.013,.015,.148,.002);
      box(frame,green,.068*side,.009,0,.011,.004,.035,.001);
      for(const z of [-.057,.057])disc(frame,steel,.068*side,.009,z,.003,.003);
    }
    box(frame,dark,0,0,.076,.136,.016,.014,.002);
    text(frame,'MASK',0,0,.0832,.078,.014);
    // The transverse rail stays behind the chuck. Parallel arms carry
    // the cassette forward for loading without crossing the open wafer.
    rails=joint(p,'Mask cross slide',-.270,1.085,-.373);
    piston=joint(shuttle,'Stage lift',0,.002,0);
    disc(piston,steel,0,0,0,.043,.018);
    for(const side of [-1,1]){
      disc(p,steel,-.18,1.085+.011*side,-.373,.006,.391,0,0,half);
      box(p,dark,-.18+.19*side,1.054,-.373,.012,.104,.05,.002);
      box(rails,dark,.067*side,0,0,.027,.045,.049,.002);
      disc(rails,steel,.067*side,-.002,.101,.005,.221,half);
      box(frame,steel,.067*side,-.017,-.053,.014,.015,.040,.002);
    }
    mask=api.slot(frame,'frame','Contact frame · photomask',0,0,0);
  }else{
    hatch=joint(p,'Loading window',-.187,1.219,-.027);
    // The shutter slides down out of the way of the front chuck. It has a
    // narrow glazed section to see the moving stage during a write.
    box(hatch,glass,0,0,0,.348,.489,.005);
    for(const side of [-1,1]){
      box(hatch,steel,side*.177,0,0,.014,.508,.021,.003);
      box(hatch,dark,0,side*.246,0,.357,.017,.021,.003);
      box(p,dark,-.187+.188*side,1.221,-.027,.009,.548,.031,.003);
    }
    text(hatch,'DIRECT WRITE',0,.245,.011,.159,.016);
  }
  const {carriage,beam}=optics(h,p,laser);
  // Separate retraction into the optical field from the final lift
  // of the stage. The plate remains fixed relative to the two objectives.
  return function animate(t,cycle,dx,dy,carrier){
    const park=smooth(t/.66),lift=smooth((t-.66)/.34);
    const writing=laser&&cycle.running;
    const sweep=cycle.progress*20;
    const line=Math.min(19,Math.floor(sweep));
    const phase=(line%2?1:0)+(line%2?-1:1)*(sweep-line);
    const sx=writing?.06*(phase-.5):0, sz=writing?.036*(line/19-.5):0;
    const locked=t!==Number(!cycle.open);
    sample.userData.busy=locked||cycle.running;
    shuttle.position.z=loadZ-travel*park-sz;
    // Keep physical micrometer scale on the chuck. The monitor magnifies it.
    chuck.position.set(-sx-lift*dx*1e-6,.026+lift*(laser?0:.052),lift*dy*1e-6);
    if(frame){
      frame.position.x=-.270+(axis+.270)*park;
      frame.position.z=-.138-.120*park;
      rails.position.x=frame.position.x;
      piston.scale.y=1+lift*.052/.018;
      piston.position.y=.006+lift*.026;
      mask.userData.busy=sample.userData.busy;
    }
    if(hatch){
      hatch.position.y=1.219-.546*(1-lift);
      hatch.visible=lift>0;
    }
    carriage.position.y=1.34+.003*cycle.focus;
    beam.visible=cycle.running&&!!carrier&&lift===1;
    if(beam.visible)beam.children[0].material.opacity=(laser?.65:.22)+.065*Math.cos(38*cycle.progress);
  };
}

function consolePanel(api,h,p,id,laser){
  const {box,disc,text,dark,steel,enamel,green,amber}=h;
  const x=.193;
  box(p,enamel,x,1.198,-.21,.366,.526,.331,.015);
  box(p,dark,x,1.19,-.045,.356,.512,.012,.011);
  box(p,steel,x,1.195,-.037,.344,.004,.004);
  const width=.326;
  h.bezel(p,x,1.322,-.029,width,-.046);
  const display=api.screen(p,laser?'Direct write · field view':'Contact · split-field view',x,1.322,-.029,width,width*9/16,-.046);
  const knobs=['dx','dy','focus'].map((key,i)=>{
    const u=x+.109*(i-1),v=1.130;
    const dial=joint(p,'Micrometer '+key,u,v,-.039);
    disc(p,steel,u,v,-.038,.034,.009,half);
    disc(dial,dark,0,0,.020,.029,.033,half);
    for(let k=0;k<30;k++){
      const a=k*Math.PI/15;
      box(dial,steel,.028*Math.sin(a),.028*Math.cos(a),.020,.0022,.003,.031,0,0,-a);
    }
    disc(dial,steel,0,0,.037,.028,.005,half);
    disc(dial,dark,0,0,.040,.024,.002,half);
    box(dial,enamel,0,.014,.0415,.004,.019,.002);
    for(let k=-5;k<=5;k++){
      const a=k*Math.PI/9;
      box(p,enamel,u+.041*Math.sin(a),v+.041*Math.cos(a),-.038,.0015,k%5?.005:.009,.004,0,0,-a);
    }
    text(p,['Δ X','Δ Y','FOCUS'][i],u,1.062,-.0375,.085,.027);
    api.control(dial,key+':'+id,['Register X · 2 µm','Register Y · 2 µm','Optical focus'][i],0,0,.024,.074,.074,.046,'dial');
    return dial;
  });
  const caps=['zero','run','abort'].map((key,i)=>{
    const u=x+.109*(i-1),v=.989;
    const cap=joint(p,key+' switch',u,v,-.034);
    box(p,steel,u,v,-.037,.095,.067,.01,.004);
    box(cap,[h.blue,green,amber][i],0,0,.008,.086,.055,.023,.006);
    text(cap,['ALIGN',laser?'WRITE':'EXPOSE','ABORT'][i],0,0,.020,.081,.028,0,['#204887','#196457','#ab6131'][i]);
    api.control(cap,key+':'+id,['Zero registration',laser?'Write fields':'Expose mask','Abort exposure'][i],0,0,.009,.092,.071,.039);
    return cap;
  });
  const handle=joint(p,laser?'Hatch lever':'Contact lever',-.174,.973,-.034);
  box(p,dark,-.176,.966,-.087,.386,.061,.144,.006);
  box(p,steel,-.174,.973,-.016,.188,.042,.005,.004);
  for(const u of [-.075,.075])disc(handle,steel,u,0,.022,.007,.05,half);
  disc(handle,green,0,0,.046,.015,.19,0,0,half);
  const badge=joint(handle,'Grip legend',0,0,.046);
  text(badge,laser?'HATCH':'CLAMP',0,0,.0155,.106,.021,0,'#156255');
  api.control(handle,'door:'+id,laser?'Load window · stage':'Slide frame · close contact',0,0,.04,.218,.046,.05,'lever');
  const indicator=paint('Exposure indicator',0x134b40,.12,.43);
  if(laser){
    // Secondary stacklight for a user looking down the aisle.
    box(p,dark,-.52,1.555,-.021,.075,.186,.034,.008);
    for(const [i,m] of [green,indicator,amber].entries()){
      disc(p,m,-.52,1.5+i*.055,.004,.021,.019,half);
      h.ring(p,steel,-.52,1.5+i*.055,.006,.024,.0025,0);
    }
    text(p,'EXPOSURE',-.52,1.687,-.011,.164,.029,0,'#185875');
  }
  disc(p,indicator,-.031,.967,-.012,.012,.009,half);
  // Momentary pneumatic keys rebound. The lamp continues to show a
  // running exposure even after its initiating key has returned.
  let previous,press=0,pressed=-1;
  return {display,move(t,cycle,dt){
    handle.rotation.x=(t-.5)*.82;
    badge.rotation.x=-handle.rotation.x-.15;
    knobs[0].rotation.z=-cycle.dx*Math.PI/36;
    knobs[1].rotation.z=-cycle.dy*Math.PI/36;
    knobs[2].rotation.z=-cycle.focus*Math.PI/4;
    if(previous && previous.running!==cycle.running){
      pressed=cycle.running?1:cycle.progress===0?2:-1;
      press=.18;
    }else if(previous && previous.dx!==cycle.dx&&previous.dy!==cycle.dy){
      pressed=0;press=.18;
    }
    previous??={};
    previous.running=cycle.running;
    previous.dx=cycle.dx;
    previous.dy=cycle.dy;
    for(let i=0;i<caps.length;i++)
      caps[i].position.z=i===pressed?-.034-.01*smooth(press/.18):-.034;
    press=Math.max(0,press-dt);
    indicator.emissive.setHex(cycle.running?0xd56c20:t===1?0x26986e:0x021617);
  }};
}

function fieldDisplay(canvas,laser,w,tool,revision,drawing,dx,dy,mask,moving){
  const c=canvas.getContext('2d');
  function rect(x,y,b,h,color){c.fillStyle=color;c.fillRect(x,y,b,h);}
  function text(value,x,y,size,color=cream,width=720){
    c.textAlign='left';c.textBaseline='middle';c.fillStyle=color;
    c.font='bold '+size+'px Arial, sans-serif';c.fillText(value,x,y,width);
  }
  const {running,open,progress,focus}=tool;
  const done=w?.stage==='exposed';
  const percent=Math.round(progress*100);
  const message=moving?'Stage in motion':running?'Exposure locked   /   '+percent+' %':
    done?open?'Transfer wafer to developer':'Open to retrieve wafer':
    !revision?'Issue the reviewed artwork at 01-01':
    !mask?'Seat the mask in the square frame':!w?'Seat wafer on the round chuck':
    w.rev!==revision?'Revision mismatch':w.stage!=='coated'?'Resist required':
    open?laser?'Close HATCH to register':'Slide CLAMP to register':
    focus!==0?'Refocus at 0':dx||dy?'Turn X / Y or press ALIGN to correct':
    laser?'Registered   /   press WRITE':'Registered   /   press EXPOSE';
  rect(0,0,768,432,blue);
  rect(0,0,768,66,cream);
  text(laser?'02–03    /    MLA   150':'02–01    /    MA6',19,34,35,blue,396);
  text((w?'WAFER '+w.id.toUpperCase():'EMPTY')+'   ·   '+(revision?'R'+revision:'—'),445,34,32,blue,296);
  const scale=1.76;
  const pattern=drawing&&mask?makePattern(drawing,{dx,dy}):null;
  c.save();
  if(focus)c.filter='blur('+Math.abs(focus)*2+'px)';
  if(laser){
    drawPattern(c,pattern,16,82,430,258,{mask:true,overlay:true});
    // Cross-field fiducials and the live write cursor share the same map.
    for(let k=1;k<4;k++)rect(16+430*k/4,82,1,258,'#528698');
    if(running){
      const row=Math.min(19,Math.floor(progress*20));
      const u=progress*20-row,x=16+430*(row%2?1-u:u),y=82+row*258/20;
      rect(16,82,430,y-82,'rgba(127,102,232,.37)');
      rect(row%2?x:16,y,430*u,13,'rgba(127,102,232,.37)');
      rect(x-2,y,4,13,cream);
    }
  }else{
    for(const x of [121,341]){
      const y=211;
      c.save();c.beginPath();c.arc(x,y,101,0,Math.PI*2);c.clip();
      rect(x-102,y-102,204,204,'#09191f');
      // The square is on the substrate. The illuminated cross lives on
      // the mask. Both objectives view a different mark in the same frame.
      if(w){
        c.strokeStyle=mint;c.lineWidth=4;
        c.strokeRect(x-38*scale,y-38*scale,76*scale,76*scale);
        for(const sign of [-1,1]){
          rect(x+sign*85-9,y-1,18,2,mint);
          rect(x-1,y+sign*85-9,2,18,mint);
        }
      }
      if(pattern){
        const mx=x+dx*scale,my=y-dy*scale;
        rect(mx-30*scale,my-5*scale,60*scale,10*scale,yellow);
        rect(mx-5*scale,my-30*scale,10*scale,60*scale,yellow);
      }
      if(running)rect(x-102,y-102,204,204,'rgba(184,131,255,.32)');
      c.restore();c.strokeStyle='#89a29e';c.lineWidth=3;c.stroke();
    }
    text('F1',25,98,25,mint);text('F2',246,98,25,mint);
    rect(164,331,20*scale,4,cream);text('20 µm',209,332,23);
  }
  c.restore();
  text(w&&mask&&!open&&!moving?'OVERLAY  /  µm':'SET   /   µm',476,105,29,mint,277);
  for(const [i,key] of ['X','Y','F'].entries()){
    const y=167+64*i,value=[dx,dy,focus][i];
    text(key,478,y,35);
    text(signed(value),555,y,45,value?yellow:mint,185);
  }
  rect(0,356,768,76,'#204441');
  rect(0,354,768*progress,5,mint);
  text(message,20,395,34,yellow);
  canvas.refresh();
}

function build(api,id,front,laser){
  const p=joint(api.stations[id],laser?'MLA 150':'MA6',0,0,front);
  const h=hardware();
  enclosure(h,p,laser,support(api,id,p,0,front));
  const move=stages(api,h,p,id,laser),panel=consolePanel(api,h,p,id,laser);
  h.flush();
  let position,last='';
  return (s,held,dt)=>{
    if(!api.stations[id].visible)return;
    const tool=s.tools[id];
    const wafer=Object.keys(s.locations).find(k=>s.locations[k]===id&&!held.includes(k));
    const w=s.wafers[wafer];
    const frame=laser||s.locations.mask==='frame'&&!held.includes('mask');
    const fault=w?.fault??s.fault;
    const dx=tool.dx+(fault==='shift'?18:0),dy=tool.dy-(fault==='shift'?12:0);
    const target=tool.open?0:1;
    const drag=api.travel?.('door:'+id)??0;
    const to=tool.running?1:target+(1-2*target)*Math.abs(drag)*.49;
    position??=target;
    position+=Math.sign(to-position)*Math.min(Math.abs(to-position),dt*1.95);
    const moving=position!==target;
    move(position,tool,dx,dy,w);
    panel.move(position,tool,dt);
    const key=[w?.id,w?.stage,w?.rev,frame,s.issue,dx,dy,tool.focus,tool.open,moving,tool.running,
      Math.round(tool.progress*100)].join('/');
    if(key===last)return;
    last=key;
    const design=s.revisions[s.issue-1]?.design;
    fieldDisplay(panel.display,laser,w,tool,s.issue,design,dx,dy,frame,moving);
  };
}

export function alignment(api){
  const contact=api.stations['02-01']&&build(api,'02-01',.5075,false),writer=api.stations['02-03']&&build(api,'02-03',.6805,true);
  return (s,held,dt)=>{
    contact?.(s,held,dt);
    writer?.(s,held,dt);
  };
}
