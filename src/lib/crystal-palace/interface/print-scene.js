// Magnified dry patterning fixtures. The physical plate, split reference line
// and force pad move with the same scene graph used for hand ray casting.
import * as T from 'three';
import {joint,paint} from '../culture/fixtures-geometry.js';
import {palette,lead} from '../assembly/instruments.js';
import {ids,modes,response,contact,thermal,makePart,displaced} from './print.js';

const half=Math.PI/2,tau=2*Math.PI,clamp=T.MathUtils.clamp;
const cream='#fff3d8',mint='#7cead7',amber='#ffd07b',red='#ff8978',dim='#98b8ca',night='#102535';
const cases={
  '06-01':['FOCAL SPOT',0xeeeade,0x0a6075],
  '06-02':['DUAL PATH',0xdddeda,0x14836e],
  '06-03':['PROJECTION',0xc7d3d8,0x504898],
  '06-04':['SLICE STACK',0x2c424f,0xa94f21],
  '06-05':['AXIAL YARNS',0xe3e4d9,0x87602f],
  '06-06':['BAND DENSITY',0x92a8ae,0x1b5865],
  '06-07':['TWIN CHANNEL',0xe3e6dc,0x136179],
  '06-08':['REGULATOR',0x566474,0x146257],
  '06-09':['DRY PISTON',0xe6e2d8,0x335a83],
  '06-10':['NEGATIVE JIG',0xe0e4dd,0x0f6659],
  '06-11':['THERMAL STEP',0xa7b6b8,0x993d35],
  '06-12':['SPRING TEST',0xe1ded3,0x424b7e]
};
const step=(a,b,dt,speed=4)=>a+clamp(b-a,-dt*speed,dt*speed);
const stroke=u=>Math.min(1,Math.max(0,Math.min(u,1-u)*6));
const panel=(g,id)=>joint(g,'Dry rig · '+id);
const dark='#122c39';
const ink='#d9f9ef';
const present=(s,i,k,held)=>s.locations[i]===k&&!held.includes(i);

function chassis(h,g,id){
  const {box,disc,text,skin,steel,black,band}=h;
  box(g,skin,0,.058,0,.574,.077,.416,.012);
  box(g,steel,0,.094,0,.566,.010,.407,.004);
  box(g,band,0,.058,.208,.556,.051,.004);
  for(const x of [-.245,.245]){
    for(const z of [-.163,.163])disc(g,black,x,.012,z,.025,.024);
    for(let i=-3;i<=3;i++)box(g,black,x*.95+.011*i,.058,.211,.005,.026,.002);
  }
  text(g,id+'   /   '+cases[id][0],0,.058,.211,.348,.037,0,dark,ink);
  for(const x of [-.272,.272])disc(g,steel,x,.057,.211,.005,.002,half);
}
function knurled(api,h,g,id,name,label,x,y,z=.132){
  const {box,disc,text,steel,black,enamel,amber}=h;
  const shaft=joint(g,'Detented '+label,x,y,z);
  disc(g,black,x,y,z-.008,.036,.017,half);
  for(let j=0;j<9;j++){
    const a=(j-4)*.54;
    box(g,j===4?amber:enamel,x-.043*Math.sin(a),y+.043*Math.cos(a),z-.001,.002,j%2?.005:.009,.002,0,0,0,a);
  }
  disc(shaft,steel,0,0,.018,.03,.036,half);
  for(let j=0;j<20;j++){
    const a=j*tau/20;
    box(shaft,black,.029*Math.sin(a),.029*Math.cos(a),.018,.003,.003,.030);
  }
  disc(shaft,black,0,0,.037,.025,.003,half);
  box(shaft,amber,0,.016,.040,.004,.023,.002);
  text(g,label,x,y-.052,z-.001,.103,.023);
  api.control(g,'print:'+id+':'+name,label,x,y,z+.014,.081,.079,.056,'dial');
  return (value,count)=>{shaft.rotation.z=2.16-value*4.32/(count-1);};
}
function key(api,h,g,id,op,label,x,y,tone=h.green,z=.132,w=.096){
  h.box(g,h.black,x,y,z-.006,w+.009,.061,.018,.005);
  h.box(g,tone,x,y,z+.005,w,.051,.022,.006);
  const color=tone===h.red?'#932e24':tone===h.band?'#24475b':'#136451';
  h.text(g,label,x,y,z+.0165,w-.008,.035,0,color);
  api.control(g,'print:'+id+':'+op,label,x,y,z+.012,w+.002,.061,.041);
}
function lever(api,h,g,id,op,label,x,y,z){
  const k='print:'+id+':'+op;
  const {box,disc,text,black,steel,blue}=h;
  const handle=joint(g,'Linkage · '+label,x,y,z);
  box(g,black,x,y,z-.017,.053,.131,.022,.006);
  box(g,steel,x,y,z-.005,.023,.103,.006);
  box(handle,black,0,0,.033,.016,.014,.067,.003);
  disc(handle,blue,0,0,.059,.015,.074,0,0,half);
  for(const a of [-1,1])disc(handle,steel,a*.037,0,.059,.012,.004,0,0,half);
  text(g,label,x,label==='GUARD'?y+.068:label==='ADVANCE'?y+.086:y-.081,z,.084,.022);
  api.control(handle,k,label,0,0,.055,.079,.045,.047,'lever');
  let at=-1;
  return (set,dt)=>{
    const gesture=api.travel?.(k);
    const target=set?1:-1;
    at=step(at,gesture==null?target:target*(1-2*Math.min(.95,Math.abs(gesture))),dt,8);
    handle.rotation.x=-.69*at;
  };
}
function cradle(api,h,g,seat,label,x,y,z){
  h.box(g,h.black,x,y-.010,z,.136,.020,.131,.005);
  h.box(g,h.steel,x,y-.002,z,.126,.004,.12,.002);
  for(const a of [-1,1]){
    h.box(g,h.brass,x+.061*a,y+.004,z,.004,.009,.082);
    h.box(g,h.steel,x+.032*a,y+.005,z-.055,.012,.010,.009);
  }
  h.text(g,label,x,y-.002,z+.066,.124,.023);
  return api.slot(g,seat,label,x,y,z);
}
function monitor(api,h,g,id,x,y,z,w){
  h.bezel(g,x,y,z,w);
  const view=api.screen(g,'Readout '+id,x,y,z,w,w*.5625),c=view.getContext('2d');
  let dirty='';
  return (stamp,draw)=>{
    if(dirty===stamp)return;dirty=stamp;
    const txt=(s,x,y,n=31,color=cream,maxWidth=730,align='left')=>{
      c.fillStyle=color;c.font='bold '+n+'px Arial';c.textBaseline='middle';c.textAlign=align;
      c.fillText(String(s),x,y,maxWidth);
    };
    const rect=(x,y,w,hh,color)=>{c.fillStyle=color;c.fillRect(x,y,w,hh);};
    const line=(pts,color,width=4)=>{
      c.lineWidth=width;c.strokeStyle=color;c.beginPath();
      for(const [i,[x,y]] of pts.entries())i?c.lineTo(x,y):c.moveTo(x,y);
      c.stroke();
    };
    rect(0,0,768,432,night);
    rect(0,0,768,58,cream);
    txt(id+'    '+cases[id][0],17,31,34,night,445);
    txt('DRY MODEL',747,31,30,night,260,'right');
    draw(txt,rect,line);
    view.refresh();
  };
}
function drawRegions(rect,txt,part,x,y,w,hh){
  for(let i=0;i<4;i++){
    const r=part?.regions[i],dx=x+(i%2)*w*.5,dy=y+Math.floor(i/2)*hh*.5;
    const color=!r?dim:r.dropped?red:r.unresolved?amber:mint;
    rect(dx,dy,w*.5-6,hh*.5-6,'#234356');
    txt(i+1,dx+9,dy+19,26,color,25);
    const span=Math.min(w*.037,10);
    if(!r||r.dropped||r.unresolved)txt(r?.dropped?'×':r?'?':'–',dx+w*.27,dy+hh*.24,50,color,55,'center');
    else for(const cx of r.centres)rect(dx+w*.27+span*cx-6,dy+hh*.075,12,hh*.30,color);
  }
}
function toolLine(v){
  if(v.strands)return v.strands[0].material+' under '+v.strands[1].material+'  ·  V '+v.strands[0].volume.toFixed(2);
  if(v.layers)return 'Layer widths   '+v.layers.join(' · ');
  if(v.slices)return v.clipped?'Outside volume':'10 slices in bounds';
  if(v.angles)return 'Axial order   '+v.order.toFixed(2);
  if(v.bands)return 'Band ratio   '+v.bands[1]/v.bands[0]+' : 1';
  return 'Spacing > '+v.limit+' grid units';
}
function plateFixture(h,g){
  const {box,disc,enamel,brass,black}=h;
  box(g,black,0,.005,0,.113,.010,.101,.004);
  box(g,enamel,0,.010,0,.107,.002,.094,.001);
  for(const x of [-.048,.048])for(const z of [-.041,.041])disc(g,brass,x,.011,z,.0024,.002);
  h.text(g,'P  1    2',0,.012,-.042,.06,.009,-half);
  const mask=joint(g,'Drawing');
  // The same four test sites retain the manufacturing signature even after
  // removal. One instance batch holds all raised features, including layers.
  const solid=new T.InstancedMesh(new T.BoxGeometry(1,1,1),paint('Dry relief',0xffffff,.28,.35),48);
  solid.name='As-built surface';solid.count=0;solid.frustumCulled=false;
  mask.add(solid);
  const pose=new T.Object3D();
  const centers=Array.from({length:4},(_,i)=>{
    const x=i%2?.025:-.025,z=i<2?-.019:.019;
    box(mask,black,x,.012,z,.045,.002,.034);
    return {x,z};
  });
  let last;
  return s=>{
    const p=s.lab.print,v=p.part;
    mask.visible=!!p.drawing;
    if(v===last)return;
    last=v;solid.count=0;
    v?.regions.forEach((r,i)=>{
      if(r.dropped)return;
      const {x,z}=centers[i];
      function add(x0,y0,z0,w,d,ht,material,rotation=0){
        pose.position.set(x+x0,.013+y0+ht/2,z+z0);
        pose.scale.set(w,ht,d);pose.rotation.y=rotation;pose.updateMatrix();
        solid.setMatrixAt(solid.count,pose.matrix);
        solid.setColorAt(solid.count++,material.color);
      }
      if(r.unresolved)add(0,0,0,.017,.024,.006,h.amber);
      else if(v.strands){
        for(const {material,z:layer} of v.strands)
          add(0,layer*.004,0,.006,.026,.004,material==='A'?brass:h.green,material==='A'?0:half);
      }else if(v.layers){
        v.layers.forEach((size,j)=>{if(size)add(0,.003*j,0,.009*size,.024,.003,j%2?h.green:brass);});
      }else if(v.slices){
        for(let j=0;j<v.slices;j++)add(v.setting*.003,0.001*j,0,v.clipped?.015:.023,.021,.001,j%2?h.amber:brass);
      }else if(v.angles){
        v.angles.forEach((a,j)=>add(0,.0002*j,(j-5.5)*.0012,.018,.001,.0012,j%2?h.amber:brass,a));
      }else if(v.bands){
        v.bands.forEach((n,b)=>{
          for(let j=0;j<n;j++){
            const dist=(b-1+(j+.5)/n)*.013;
            add(Math.sin(v.angle)*dist,0,Math.cos(v.angle)*dist,.025,.001,.003,b?h.green:brass,v.angle);
          }
        });
      }else for(const pos of r.centres)add(.003*pos,0,0,.004,.027,.008,pos>0?h.green:brass);
    });
    solid.instanceMatrix.needsUpdate=true;
    if(solid.instanceColor)solid.instanceColor.needsUpdate=true;
  };
}
export function item(id){
  const h=palette(0xd8e0d7,0x166c71),g=joint(null,'Reference · '+id);
  let update=()=>{};
  if(id==='pr-plate')update=plateFixture(h,g);
  else if(id==='pr-pad'){
    h.disc(g,h.black,0,.004,0,.048,.008);
    const pad=joint(g,'Elastic travel',0,.008,0);
    h.disc(pad,h.green,0,.022,0,.038,.044);
    for(let i=0;i<6;i++)h.ring(pad,h.steel,0,.004+i*.007,0,.038,.001);
    h.disc(pad,h.amber,0,.044,0,.036,.002);
    h.ring(pad,h.dark,0,.0451,0,.022,.0008);
    update=(s,held,dt=.016)=>{
      const seated=!held&&s.locations[id]==='pr-06-12';
      pad.scale.y=step(pad.scale.y,seated?1-contact(s.lab.print.ram).displacement*.005/.045:1,dt,3);
    };
  }else{
    const boot=id==='pr-in'?h.blue:h.red;
    h.disc(g,h.steel,0,0,.010,.008,.020,half);
    h.disc(g,boot,0,0,.030,.014,.031,half);
    for(let j=0;j<4;j++)h.ring(g,h.steel,0,0,.018+.007*j,.014,.001,0);
    h.disc(g,boot,0,0,.055,.009,.025,half);
    h.disc(g,h.black,0,0,.074,.006,.016,half);
  }
  h.flush();
  return {group:g,update};
}

// Side-by-side drawing controls and scan cradle. The applied record points to
// an issued plate revision, so changing the drawing cannot rewrite a scan.
function master(api,h,g,id){
  const {box,disc,ring,text,band,steel,black,amber:gold}=h;
  box(g,h.skin,0,.31,-.079,.566,.425,.25,.013);
  box(g,band,-.162,.206,-.007,.233,.201,.088,.008);
  const screen=monitor(api,h,g,id,.033,.403,.103,.363);
  for(const a of [-1,1]){
    box(g,steel,a*.245,.361,.054,.023,.29,.015);
    disc(g,black,a*.245,.413,.066,.013,.010,half);
  }
  const stage=joint(g,'Negative master');
  box(stage,steel,-.162,.115,.111,.194,.03,.177,.008);
  cradle(api,h,stage,'pr-06-10','MASTER',-.162,.139,.113);
  const carriage=joint(g,'Port alignment jig',-.162,.246,.111);
  box(carriage,black,0,.025,-.018,.143,.012,.084,.003);
  ring(carriage,gold,0,.026,.001,.017,.003);
  for(const a of [-1,1])disc(carriage,steel,.061*a,0,0,.005,.060);
  text(g,'PORT',-.162,.257,.105,.072,.020);
  for(const j of [-1,1]){
    disc(g,steel,-.162+j*.093,.196,.034,.011,.146);
    box(g,black,-.162+j*.093,.265,.069,.027,.019,.086,.003);
  }
  box(g,band,-.162,.281,.105,.202,.019,.022,.004);
  for(let j=-6;j<=6;j++)box(g,j?steel:gold,-.162+j*.009,.281,.117,.002,j%2?.007:.014,.001);
  box(g,black,.117,.192,.071,.328,.183,.099,.005);
  const pitch=knurled(api,h,g,id,'pitch','PITCH',-.001,.228);
  const skip=knurled(api,h,g,id,'skip','SKIP',.113,.228);
  const offset=knurled(api,h,g,id,'offset','PORT',.229,.228);
  key(api,h,g,id,'issue','ISSUE',-.001,.128,band);
  key(api,h,g,id,'scan','SCAN',.113,.128);
  key(api,h,g,id,'link','LINK',.229,.128);
  return (s,held,dt)=>{
    const p=s.lab.print,has=present(s,'pr-plate','pr-06-10',held),d=p.drawing,m=p.inspection,q=p.published;
    const film=s.lab.links.film;
    pitch(p.pitch-1,6);skip(p.omit,5);offset(p.offset+3,7);
    carriage.position.x=step(carriage.position.x,-.162+p.offset*.009,dt,.2);
    screen([p.pitch,p.omit,p.offset,p.serial,has,!!p.part,!!m,q?.serial,film?.nm].join('/'),(txt,rect)=>{
      drawRegions(rect,txt,has?m?p.part:d?makePart({...d,omit:0},'06-01',0):null:null,18,81,251,238);
      const label=!has?'Plate away':!d?'Blank':m?'Scan '+m.serial:'Plate '+d.serial;
      txt(label,293,102,44,mint,446);
      txt('Draft   '+p.pitch+'   /   skip '+(p.omit||'–')+'   /   offset '+p.offset,293,155,31,cream,451);
      const issue=!has?'Seat plate':m?(!m.masterFit.registered?'Port misaligned':m.clipped?'Outside build':m.unresolved.length?'Unresolved '+m.unresolved.join(', '):m.missing.length?'Missing '+m.missing.join(', '):'Full match'):p.part?'Scan to compare':d?'Ready for tool':'Set draft then issue';
      txt(issue,293,208,37,m&&issue!=='Full match'?amber:cream,451);
      txt(d?'Plate pitch  '+d.pitch+'   /   depth  −2':'Dry replica',293,262,32,dim,450);
      txt('I   '+(film?film.nm+' nm film':'No film witness'),18,349,30,dim,345);
      txt(q?'LINK   '+q.serial+'   /   omit '+(q.mask||'–'):'No mask linked',747,349,30,mint,360,'right');
      txt('ISSUE replaces plate    /    LINK sets recording mask',18,399,29,cream);
    });
  };
}

// Each working head uses its own motion, with a shared operator panel and
// retractable window. Motions are in the mounted stage's coordinate frame.
function objective(h,p){
  const {box,disc,steel,black,brass,glass}=h;
  const bridge=joint(p,'Fine focus bridge',0,.379,.007);
  box(bridge,h.skin,0,.017,-.061,.181,.064,.147,.008);
  for(let j=-1;j<=1;j++){
    const tube=joint(bridge,'Objective turret',j*.044,0,.021);
    tube.rotation.z=-j*.25;
    disc(tube,steel,0,-.023,0,.021,.063);
    disc(tube,black,0,-.049,0,.022,.017);
    disc(tube,brass,0,-.058,0,.018,.004);
    disc(tube,glass,0,-.062,0,.013,.004);
  }
  const beam=joint(bridge,'Spot',0,-.066,.021);
  h.turn(beam,h.lamp,0,0,0,[[0,-.047],[.001,-.047],[.004,0],[0,0]],12);
  return (u,k)=>{
    bridge.position.x=Math.sin(u*tau*5)*.041;
    bridge.position.y=.379-.097*stroke(u);
    bridge.position.z=.007+u*.048;
    beam.visible=u>.14&&u<.86;
    beam.scale.x=beam.scale.z=k+1;
  };
}
function writing(h,p){
  const heads=[];
  for(const a of [-1,1])h.disc(p,h.steel,0,.338+.027*a,-.021,.007,.242,0,0,half);
  const shuttle=joint(p,'Dual carriage',0,.330,.02);
  h.box(shuttle,h.dark,0,.006,-.014,.097,.061,.052,.007);
  for(const a of [-1,1]){
    const tip=joint(shuttle,a<0?'Stylus A':'Stylus B',a*.026,0,.034);
    h.disc(tip,h.steel,0,0,0,.015,.145);
    h.disc(tip,a<0?h.amber:h.green,0,.014,0,.018,.089);
    h.disc(tip,h.black,0,.069,0,.019,.014);
    h.turn(tip,h.brass,0,-.074,0,[[0,0],[.013,0],[.003,-.028],[0,-.028]]);
    h.text(tip,a<0?'A':'B',0,.021,.0182,.020,.025);
    heads.push(tip);
  }
  return (u,k)=>{
    const on=Number((u>=.5)!==Boolean(k));
    shuttle.position.x=.029*(1-2*on)+.035*Math.sin(u*tau*3);
    shuttle.position.z=.015+.029*Math.cos(u*tau*2);
    heads.forEach((tip,i)=>{tip.position.y=i===on?-.054*stroke((2*u)%1):0;});
  };
}
function optical(h,p,id){
  const projection=id==='06-03';
  const {box,steel,disc,band,black}=h;
  const lift=joint(p,'Layer carrier',0,.356,.039);
  box(lift,steel,0,0,0,.149,.019,.121,.004);
  box(lift,black,0,-.012,0,.133,.012,.109);
  box(lift,band,0,.039,-.083,.093,.093,.064,.007);
  for(const a of [-1,1]){
    disc(p,steel,a*.065,.315,-.068,.005,.242);
    box(p,band,a*.093,.199,.038,.012,.046,.164);
  }
  box(p,h.glass,0,.202,.114,.184,.036,.006);
  if(projection){
    disc(lift,steel,0,-.026,0,.038,.027);
    disc(lift,h.black,0,-.043,0,.034,.015);
  }
  const planes=Array.from({length:projection?3:10},(_,i)=>{
    const slab=joint(p,'Layer '+(i+1),0,.176+i*(projection?.009:.005),.04);
    box(slab,i%2?h.lamp:h.band,0,0,0,.093,projection?.008:.004,.076,.001);
    return slab;
  });
  return (u,k)=>{
    const up=stroke(u);
    lift.position.y=.356-up*(projection?.086:.157-u*.039);
    lift.position.x=projection?0:k*.011;
    planes.forEach((slab,i)=>{
      slab.visible=(i+1)/planes.length<=u*1.28&&(!projection||k!==2);
      slab.position.x=lift.position.x;
      if(projection)slab.scale.x=(k===1?3-i:1+i)/3;
    });
  };
}
function collector(h,p,id){
  const {box,disc,steel,black,band,amber}=h;
  const single=id==='06-05';
  const rollers=(single?[0]:[-1,1]).map(a=>{
    const y=.312+a*.073;
    disc(p,steel,0,y,.017,.011,.233,0,0,half);
    const roll=joint(p,'Collector roller',0,y,.017);
    const r=single?.062:.032;
    disc(roll,steel,0,0,0,r,.171,0,0,half);
    for(const side of [-1,1]){
      disc(roll,band,side*.087,0,0,r+.005,.013,0,0,half);
      for(let i=0;i<8;i++){
        const angle=tau*i/8;
        box(roll,amber,side*.086,r*Math.sin(angle),r*Math.cos(angle),.009,.009,.012,0,-angle);
      }
    }
    for(let j=0;j<6;j++){
      const angle=tau*j/6;
      box(roll,black,0,r*Math.sin(angle),r*Math.cos(angle),.17,.002,.002);
    }
    return roll;
  });
  const witness=joint(p,'Fiber image',0,.306,.100);
  if(!single)box(witness,h.enamel,0,0,-.031,.148,.149,.006);
  const strings=Array.from({length:12},(_,j)=>{
    const g=joint(witness,'Yarn '+j,0,0,.001*j);
    box(g,j%2?h.amber:h.brass,0,0,0,.119,.002,.001);
    return g;
  });
  const bar=joint(p,'Monitor head',0,.412,.06);
  box(bar,band,0,0,0,.046,.037,.043,.004);
  disc(bar,black,0,-.021,0,.012,.022);
  return (u,k)=>{
    rollers.forEach(r=>{r.rotation.x=tau*5*u;});
    bar.position.x=Math.sin(4*tau*u)*.068;
    witness.rotation.z=single?0:k*half;
    strings.forEach((g,j)=>{
      g.position.y=single?(j-5.5)*.007:j<4?-.055+.013*j:.006+(j-4)*.0065;
      g.rotation.z=single?(j-5.5)*Math.PI/12*[0,.6,1][k]:0;
      g.visible=u>(j+1)/16;
    });
  };
}
function thermalFixture(h,p){
  h.box(p,h.steel,0,.29,-.092,.22,.275,.012);
  const fan=joint(p,'Convection fan',0,.326,-.074);
  h.ring(fan,h.dark,0,0,0,.078,.004,0);
  h.disc(fan,h.dark,0,0,0,.018,.019,half);
  const bars=[];
  for(let j=0;j<8;j++){
    const a=j*tau/8;
    h.box(fan,h.band,.045*Math.cos(a),.045*Math.sin(a),0,.061,.018,.012,.002,0,0,a+.31);
    if(j<6){
      const bar=joint(p,'Thermal step',-.095+j*.038,.219,-.073);
      h.disc(bar,h.amber,0,0,0,.005,.034,0,0,half);
      bars.push(bar);
    }
  }
  for(const x of [-.097,.097])for(let j=0;j<8;j++)
    h.disc(p,h.steel,x,.175+j*.031,.039,.002,.185,half);
  return (u,k)=>{
    fan.rotation.z=u*tau*7;
    bars.forEach((bar,i)=>{bar.visible=thermal(4*u,2**k)*6>i;});
  };
}
function patternRig(api,h,g,id){
  const {box,disc,steel,skin,black,band,text}=h;
  const oven=id==='06-11',painted=id==='06-04';
  const top=oven?.521:painted?.55:.495;
  box(g,skin,0,(top+.099)/2,-.155,.56,top-.099,.104,.012);
  box(g,skin,.136,(top+.103)/2,-.004,.293,top-.1,.257,.013);
  box(g,black,.136,.210,.123,.275,.205,.009,.003);
  const p=joint(g,'Working chamber',-.139,0,0);
  box(p,black,0,.285,-.099,.247,.316,.010);
  box(p,steel,0,.113,.017,.245,.029,.291,.008);
  for(const side of [-1,1]){
    box(p,skin,side*.127,.293,.015,.016,.377,.255,.003);
    disc(p,steel,side*.107,.289,-.071,.007,.336);
    box(p,band,side*.124,.287,.146,.017,.348,.011);
  }
  box(p,band,0,top-.024,.021,.276,.056,.296,.008);
  for(let j=-7;j<=7;j++)box(p,black,j*.011,top-.024,.169,.006,.029,.003);
  box(g,band,.136,top-.02,.125,.278,.035,.008);
  text(g,'06   /   '+cases[id][0],.136,top-.021,.13,.244,.028);
  const bed=joint(p,'Travel stage',0,.132,.078);
  const nest=cradle(api,h,bed,'pr-'+id,'PLATE',0,.012,0);
  const curtain=joint(p,'Retracting shield',0,top-.041,.156);
  const pane=paint('Dry safety shield',painted?0xffa667:0xa5d6ff,0,.22,{transparent:true,opacity:painted?.28:.17,depthWrite:false});
  box(curtain,pane,0,-.154,0,.229,.309,.004);
  const cross=joint(p,'Sliding bar',0,top-.042,.160);
  box(cross,steel,0,0,0,.242,.014,.012,.003);
  box(cross,h.black,0,0,.007,.075,.008,.004);
  const drive=lever(api,h,g,id,'cover','GUARD',.034,.228,.134);
  const tune=knurled(api,h,g,id,'tool',modes[id][0].toUpperCase(),.184,.238);
  key(api,h,g,id,'run',oven?'STEP':'START',.100,.148);
  key(api,h,g,id,'abort','STOP',.219,.148,h.red);
  const y=.390;
  const screen=monitor(api,h,g,id,.135,y,.139,.247);
  const head=oven?thermalFixture(h,p):id==='06-01'?objective(h,p):id==='06-02'?writing(h,p):
    ['06-03','06-04'].includes(id)?optical(h,p,id):collector(h,p,id);
  let guard=0;
  return (s,held,dt)=>{
    const q=s.lab.print,closed=q.guard[id],job=q.running[id],u=job?.progress??0;
    const k=q.selector[id],a=present(s,'pr-plate','pr-'+id,held),d=q.drawing;
    const [name,choices]=modes[id];
    drive(closed,dt);tune(k,choices.length);
    guard=step(guard,+closed,dt,2.4);
    curtain.scale.y=Math.max(.001,guard*((top-.162)/.309));
    cross.position.y=top-.042-(top-.162)*guard;
    bed.position.z=.078-.048*guard;
    nest.userData.busy=guard!==+closed||!!job;
    head(u,k);
    screen([guard.toFixed(1),k,!!job,Math.floor(u*35),a,d?.serial,!!q.part,q.finish?.level].join('/'),(txt,rect,line)=>{
      const done=oven?q.finish:q.part;
      const status=job?'ACTIVE':!a?'EMPTY':done?'COMPLETE':closed?'READY':'OPEN';
      txt(status,20,104,44,job?mint:cream,374);
      txt(name+'    '+choices[k],747,104,35,amber,331,'right');
      if(oven){
        const tau=job||!done||!a?2**k:done.tau;
        const t=job?u:done&&a?1:0;
        for(let i=0;i<4;i++)rect(31,164+i*42,417,2,'#315263');
        const sample=t=>[34+405*t,301-138*thermal(4*t,tau)];
        line(Array.from({length:41},(_,i)=>sample(i/40)),dim);
        const [x,y]=sample(t);
        rect(x-7,y-7,14,14,amber);
        txt((100*thermal(4*t,tau)).toFixed(1)+'%',473,201,48,mint,264);
        txt('Step response',473,258,29,dim,264);
      }else{
        const v=a&&q.part?q.part:makePart(d??{pitch:4,omit:0,serial:0},id,k);
        drawRegions(rect,txt,v,20,148,283,171);
        txt(!a?'Test grid':done?'Result':'Preview',337,181,38,dim,381);
        txt(toolLine(v),337,233,34,v.clipped?red:mint,404);
        txt('Limit   '+v.limit+' grid units',337,286,31,dim,409);
      }
      rect(20,340,727,10,'#365060');rect(20,340,727*(job?u:done&&a?1:0),10,mint);
      txt(oven?'Model time   /   cure unknown':!a?'Load an issued plate':job?'Writing   '+Math.floor(u*100)+' %':done?'Return for inspection':closed?'Press START':'Close the guard',20,394,35,cream);
    });
  };
}

function channelRig(api,h,g,id){
  const {box,disc,ring,text,steel,skin,black,blue,red:brick}=h;
  box(g,skin,0,.307,-.029,.556,.418,.294,.017);
  box(g,black,0,.296,.122,.54,.39,.012,.007);
  const screen=monitor(api,h,g,id,.133,.390,.141,.239);
  const drive=knurled(api,h,g,id,'drive','DRIVE',.100,.220);
  const valve=lever(api,h,g,id,'valve','VALVE',.225,.210,.132);
  key(api,h,g,id,'source','SOURCE',-.006,.259,h.band,.134,.097);
  key(api,h,g,id,'store','STORE',-.006,.153,h.green,.134,.097);
  const tethers=[];
  const paths=[];
  const cy=.388,cx=-.135;
  box(g,steel,cx,cy,.132,.249,.174,.016,.005);
  box(g,h.black,cx,cy,.142,.236,.159,.006,.005);
  for(const a of [-1,1]){
    const color=a<0?blue:brick;
    const x=cx+.098*a;
    for(const [y,k,label] of [[cy,a<0?'pr-inlet':'pr-outlet',a<0?'IN':'OUT'],
      [.256,a<0?'pr-rest-in':'pr-rest-out','PARK']]){
      const rest=y!==cy;
      const px=rest?-.166+a*.056:x;
      disc(g,steel,px,y,.15,.023,.019,half);
      ring(g,color,px,y,.162,.017,.004,0);
      disc(g,black,px,y,.161,.012,.003,half);
      text(g,label,px,y-.043,.161,.058,.022);
      api.slot(g,k,label+' · '+(a<0?'drive':'return'),px,y,.165);
      if(rest){
        const base=new T.Vector3(px,.148,.153);
        disc(g,color,px,.148,.139,.014,.023,half);
        disc(g,steel,px,.148,.152,.009,.011,half);
        tethers.push({base,id:a<0?'pr-in':'pr-out',color:a<0?0x3376ba:0xbd5647,sign:a});
      }
    }
    const path=new T.CurvePath();
    const points=[[-.098,0],[-.075,0],[-.057,a*.047],[.057,a*.047],[.075,0],[.098,0]]
      .map(([x,y])=>new T.Vector3(x+cx,y+cy,.151));
    for(let i=1;i<points.length;i++)path.add(new T.LineCurve3(points[i-1],points[i]));
    const shell=new T.Mesh(new T.TubeGeometry(path,26,.008,8,false),h.glass);
    shell.name='Transparent model lane';g.add(shell);
    paths.push(path);
  }
  const beads=new T.InstancedMesh(new T.SphereGeometry(.0042,9,6),h.lamp,16);
  beads.name='Dry reference markers';beads.frustumCulled=false;g.add(beads);
  const pt=new T.Vector3(),pose=new T.Matrix4();
  let phase=0;
  const draw=(s,held,dt)=>{
    const p=s.lab.print,f=p.flow,r=response(s,held);
    drive(f.drive,9);valve(f.open,dt);
    for(const cable of tethers)cable.flex?.(dt,held.includes(cable.id));
    beads.visible=r.connected&&r.branch>0;
    if(beads.visible){
      phase=(phase+r.branch*dt*.36)%1;
      paths.forEach((path,k)=>{
        for(let j=0;j<8;j++){
          path.getPoint((phase+j/8)%1,pt);pose.makeTranslation(pt.x,pt.y,pt.z);
          beads.setMatrixAt(k*8+j,pose);
        }
      });
      beads.instanceMatrix.needsUpdate=true;
    }
    screen([f.drive,f.source,f.open,r.total.toFixed(2),r.inlet,r.outlet,r.ready,p.stored[id]?.total].join('/'),(txt,rect)=>{
      txt(f.source?'REMOTE 06-08':'LOCAL',24,105,42,mint,340);
      txt('Q   '+r.total.toFixed(2),744,104,48,cream,336,'right');
      for(let i=0;i<2;i++){
        const y=177+i*67;
        txt(i?'B':'A',21,y,42);
        rect(80,y-17,432,35,'#243f56');rect(80,y-17,108*r.branch,35,i?amber:mint);
        txt(r.branch.toFixed(2),730,y,45,cream,190,'right');
      }
      txt('Transit   '+(r.residence?r.residence.toFixed(2):'–'),21,318,33,dim,369);
      txt('Saved   '+(p.stored[id]?.total.toFixed(2)??'–'),742,318,33,dim,336,'right');
      txt(!r.inlet?'Connect IN':!r.outlet?'Connect OUT':!f.open?'Valve shut':f.source&&!r.ready?'Service offline':f.source&&!r.branch?'Apply regulator at 06-08':'Parallel paths   /   model units',23,388,36,r.connected?cream:amber);
    });
  };
  draw.ready=items=>{for(const t of tethers)t.flex=lead(g,t.base,items.get(t.id).group,t.color,t.sign);};
  return draw;
}
function gauge(h,g,x,y,z,caption){
  h.disc(g,h.black,x,y,z,.056,.026,half);
  h.disc(g,h.steel,x,y,z+.014,.053,.008,half);
  h.disc(g,h.enamel,x,y,z+.019,.048,.004,half);
  for(let j=0;j<=8;j++){
    const a=(4-j)*.54;
    h.box(g,j===8?h.red:h.black,x-.040*Math.sin(a),y+.040*Math.cos(a),z+.022,.002,.007,.001,0,0,0,a);
  }
  h.text(g,caption,x,y-.021,z+.022,.066,.017,0,'#fff3d8',dark);
  const hand=joint(g,'Indicator · '+caption,x,y,z+.024);
  h.disc(hand,h.black,0,0,0,.006,.006,half);
  h.box(hand,h.red,0,.019,0,.003,.038,.002);
  return v=>{hand.rotation.z=(4-clamp(v,0,8))*.54;};
}
function regulator(api,h,g,id){
  boxPanel(h,g,.452);
  const screen=monitor(api,h,g,id,.119,.334,.130,.261);
  for(const x of [-.214,-.079]){
    h.box(g,h.dark,x,.328,.101,.128,.215,.043,.007);
    h.box(g,h.enamel,x,.326,.125,.119,.2,.011,.006);
    for(const a of [-1,1]){
      const v=x+a*.028;
      h.disc(g,h.steel,v,.261,.138,.016,.018,half);
      h.ring(g,h.green,v,.261,.148,.010,.002,0);
      h.disc(g,h.black,v,.261,.150,.006,.004,half);
    }
  }
  const gauge1=gauge(h,g,-.214,.356,.137,'TARGET');
  const gauge2=gauge(h,g,-.079,.356,.137,'ACTUAL');
  const target=knurled(api,h,g,id,'target','TARGET',-.209,.162);
  const limit=knurled(api,h,g,id,'limit','LIMIT',-.082,.162);
  key(api,h,g,id,'run','APPLY',.075,.194);
  key(api,h,g,id,'abort','STOP',.199,.194,h.red);
  key(api,h,g,id,'store','STORE',.137,.124,h.band,.132,.144);
  return (s,held)=>{
    const p=s.lab.print,f=p.flow,r=response(s,held),job=p.running[id],sample=p.stored[id];
    gauge1(f.target);gauge2(r.regulator);
    target(f.target-1,8);limit(f.limit-1,8);
    screen([f.target,f.limit,r.regulator.toFixed(2),r.ready,!!job,sample?.pressure,f.setting?.from].join('/'),(txt,rect,line)=>{
      txt('Set  '+f.target+'     Limit  '+f.limit,20,101,36,cream,448);
      txt(r.regulator.toFixed(2),735,99,48,mint,222,'right');
      for(let i=0;i<5;i++)rect(27,145+i*42,710,2,'#304c63');
      const height=p=>315-20*p;
      rect(26,height(f.limit),710,3,red);
      rect(26,height(f.target)-4,710,3,amber);
      if(r.ready){
        const u=job?.progress??1,a=job?.from??f.setting?.from??0,b=job?.to??f.setting?.to??0;
        line(Array.from({length:50},(_,i)=>{
          const v=u*i/49;
          return [29+696*v,height(a+(b-a)*thermal(v*5,1))];
        }),mint,6);
      }
      txt(!r.ready?'Restore line at 16-14':job?'Settling':r.limited?'Target exceeds limit':Math.abs(f.target-r.regulator)<.06?'Within 0.06':'Apply regulator',22,359,34,r.ready?cream:red);
      txt('Saved   '+(sample?.pressure.toFixed(2)??'–')+'     /     feed to 06-07',22,402,28,dim);
    });
  };
}
function boxPanel(h,g,top){
  h.box(g,h.skin,0,(top+.096)/2,-.05,.562,top-.096,.33,.011);
  h.box(g,h.black,0,(top+.096)/2,.115,.55,top-.116,.017,.006);
}
function piston(api,h,g,id){
  const {disc,box,text,dark,steel,band,black,glass}=h;
  boxPanel(h,g,.512);
  const screen=monitor(api,h,g,id,.090,.410,.133,.267);
  const dose=knurled(api,h,g,id,'step','STROKE',-.177,.412);
  const leverArm=lever(api,h,g,id,'advance','ADVANCE',.21,.207,.132);
  key(api,h,g,id,'home','RETURN',-.16,.145,band);
  key(api,h,g,id,'store','STORE',-.027,.145);
  const y=.252;
  for(const x of [-.24,.120]){
    box(g,steel,x,y-.007,.149,.029,.13,.063,.006);
    disc(g,black,x,y,.167,.044,.031,0,0,half);
    disc(g,band,x,y,.167,.037,.034,0,0,half);
  }
  disc(g,glass,-.059,y,.164,.027,.311,0,0,half);
  const sweep=joint(g,'Swept volume',-.205,y,.164);
  disc(sweep,h.amber,.106,0,0,.021,.212,0,0,half);
  const rod=joint(g,'Pushrod',.010,y,.164);
  const stem=joint(rod,'Telescopic shaft');
  disc(stem,steel,.051,0,0,.009,.102,0,0,half);
  disc(rod,black,0,0,0,.026,.013,0,0,half);
  box(rod,dark,.010,.021,0,.018,.078,.039,.003);
  const screw=joint(g,'Drive screw',-.059,y+.055,.151);
  disc(screw,steel,0,0,0,.008,.353,0,0,half);
  box(screw,black,0,.007,0,.344,.003,.003);
  for(let i=0;i<=20;i++){
    const x=.01-i*.0106;
    box(g,black,x,y-.018,.185,.0015,i%2?.009:.018,.004);
  }
  text(g,'10          8          6          4          2          0',-.096,.213,.189,.244,.023);
  let travel=0;
  return (s,held,dt)=>{
    const p=s.lab.print,f=p.flow;
    travel=step(travel,f.travel,dt,16);
    rod.position.x=.01-.0212*travel;
    stem.scale.x=1+.0212*travel/.102;
    sweep.scale.x=Math.max(.002,1-travel/10);
    screw.rotation.x=travel*tau*.6;
    dose(f.step-1,4);leverArm(travel<f.travel,dt);
    screen([f.step,travel.toFixed(2),p.stored[id]?.volume].join('/'),(txt,rect)=>{
      txt('STROKE  '+f.step,23,105,35,dim,346);
      txt('x  '+travel.toFixed(1),737,103,48,cream,355,'right');
      txt(displaced(travel).toFixed(2),22,210,97,mint,385);
      txt('swept units³',740,222,41,cream,325,'right');
      rect(25,289,713,34,'#32526b');rect(25,289,713*travel/10,34,amber);
      txt('V = π r² x   /   r = 2',22,382,35);
      txt('Held   '+(p.stored[id]?.volume.toFixed(1)??'–'),739,382,33,dim,278,'right');
    });
  };
}
function spring(api,h,g,id){
  const {box,disc,black,steel,band,skin}=h;
  box(g,skin,0,.31,-.12,.559,.421,.181,.012);
  box(g,black,.139,.299,.04,.271,.392,.157,.006);
  const screen=monitor(api,h,g,id,.135,.393,.13,.24);
  const depth=knurled(api,h,g,id,'depth','DEPTH',.139,.237);
  key(api,h,g,id,'home','HOME',.074,.137,h.band);
  key(api,h,g,id,'store','STORE',.207,.137);
  box(g,steel,-.137,.121,.100,.278,.045,.212,.006);
  cradle(api,h,g,'pr-store','PARK',-.207,.159,.107);
  const seat=cradle(api,h,g,'pr-06-12','LOAD',-.067,.159,.107);
  disc(g,steel,-.067,.319,-.002,.021,.354);
  const ram=joint(g,'Load cell',-.067,.365,.107);
  box(ram,band,0,.004,-.043,.095,.071,.156,.007);
  disc(ram,black,0,-.050,0,.029,.065);
  disc(ram,steel,0,-.101,0,.011,.049);
  disc(ram,black,0,-.133,0,.021,.015);
  let position=0;
  return (s,held,dt)=>{
    const p=s.lab.print,has=present(s,'pr-pad','pr-06-12',held),v=contact(p.ram);
    position=step(position,p.ram,dt,26);
    ram.position.y=.3625-position*.005;
    seat.userData.busy=position!==p.ram;
    depth(p.ram,9);
    screen([has,p.ram,p.stored[id]?.load].join('/'),(txt,rect,line)=>{
      txt(!has?'Seat witness':v.load?'In contact':'No load',18,109,43,mint,444);
      txt('x  '+p.ram,742,109,49,cream,253,'right');
      for(let i=0;i<5;i++)rect(38,156+i*39,376,2,'#2e4f62');
      line([[38,309],[132,309],[414,156]],dim);
      if(has)rect(30+47*p.ram,301-10.2*v.load,16,16,amber);
      txt('F    '+v.load.toFixed(1),463,194,40,cream,268);
      txt('δ    '+v.displacement,463,257,40,mint,268);
      txt('F = 2.5 δ',21,375,43);
      txt('Saved   '+(p.stored[id]?.load??'–'),745,378,33,dim,327,'right');
    });
  };
}
export function build(api){
  const rigs=ids.map(id=>{
    const g=panel(api.stations[id],id),[,shell,trim]=cases[id],h=palette(shell,trim);
    chassis(h,g,id);
    const factory=({'06-07':channelRig,'06-08':regulator,'06-09':piston,'06-10':master,'06-12':spring})[id]??patternRig;
    const run=factory(api,h,g,id);
    h.flush();
    return {id,run};
  });
  const update=(s,held,dt=.016)=>{
    for(const {id,run} of rigs)if(api.stations[id].visible)run(s,held,dt);
  };
  update.ready=items=>rigs.forEach(({run})=>run.ready?.(items));
  return update;
}
