// 01-01 · original metric mask workstation. All seat origins are at the
// bottom face, with the keyed flat toward the operator (+Z). The centre
// detail is magnified fiftyfold and shares a datum with the probe stage.
import * as T from 'three';
import {hardware, joint, paint} from '../culture/fixtures-geometry.js';
import {makePattern, defaultDesign, drawPattern, review} from './pattern.js';

const top=-Math.PI/2, tau=2*Math.PI;
const paper='#fff2d3', amber='#fdbe63', mint='#81edc6', ink='#102a2a';
const badge={a:'#06695e',b:'#a44922',ref:'#385573',mask:'#522e4a'};

function casework(root,h){
  const {box,disc,text,steel,enamel,dark}=h;
  const laminate=paint('Teak laminate',0x865035,.07,.48);
  const topcoat=paint('Anti-static coating',0x345a56,.04,.69);
  const shell=paint('Cadet green enamel',0x2f4e51,.20,.42);
  const trim=paint('Anodised champagne trim',0xc6ab72,.6,.27);
  // C-frame undercarriage, height adjustable feet and recessed drawers.
  for(const side of [-1,1]){
    const x=side*.595;
    for(const z of [-.26,.26])disc(root,dark,x,.014,z,.046,.028);
    box(root,steel,x,.046,0,.112,.04,.646,.012);
    box(root,shell,x,.441,-.1,.094,.775,.254,.014);
    box(root,enamel,x,.442,.035,.08,.746,.017,.006);
    box(root,steel,x,.812,0,.128,.067,.627,.008);
    box(root,enamel,x,.707,.138,.165,.16,.36,.009);
    for(const y of [.671,.745]){
      box(root,shell,x,y,.32,.151,.067,.014,.003);
      box(root,steel,x,y,.335,.098,.012,.021,.004);
    }
  }
  box(root,shell,0,.609,-.232,1.145,.41,.031,.014);
  box(root,dark,0,.832,0,1.36,.047,.646,.012);
  box(root,laminate,0,.877,0,1.392,.044,.706,.01);
  box(root,trim,0,.878,.352,1.36,.004,.002);
  box(root,topcoat,0,.898,0,1.366,.004,.682,.002);

  // Counterbalanced monitor on its yoke with a rear processor and vents.
  box(root,dark,0,.917,-.182,.65,.033,.282,.01);
  box(root,shell,0,1.036,-.257,.36,.22,.14,.02);
  box(root,enamel,0,1.25,-.191,.546,.32,.268,.037);
  for(const side of [-1,1]){
    const x=side*.361;
    box(root,steel,x,.922,-.122,.106,.045,.289,.008);
    box(root,shell,x,1.105,-.098,.057,.383,.085,.016);
    disc(root,dark,x,1.257,-.08,.061,.079,0,0,top);
    disc(root,trim,x+side*.041,1.257,-.08,.041,.009,0,0,top);
    const c=side*.547;
    box(root,dark,c,.915,-.11,.202,.031,.358,.013);
    box(root,enamel,c,1.072,-.11,.215,.291,.365,.019);
    box(root,shell,c,1.078,.068,.189,.26,.02,.007);
    for(let i=0;i<14;i++){
      box(root,dark,c,.989+i*.009,.079,.156,.004,.003);
      box(root,dark,c,1.217,-.223+i*.012,.152,.002,.005);
    }
    box(root,dark,c,1.151,.079,.155,.043,.012,.003);
    box(root,steel,c,1.163,.086,.13,.002,.002);
    box(root,dark,c,1.153,.086,.12,.007,.005);
    for(let i=0;i<3;i++)disc(root,i===0?h.green:trim,c-.064+i*.016,1.187,.078,.004,.005,top);
    text(root,side<0?'PLATE   /   A':'DATA   /   B',c,.96,.0795,.155,.018);
  }
  const crt=joint(root,'Pivoting CRT',0,1.295,.014);
  crt.rotation.x=-.21;
  box(crt,shell,0,0,-.073,.673,.399,.13,.032);
  box(crt,enamel,0,0,-.022,.676,.402,.039,.017);
  box(crt,dark,0,0,-.005,.644,.369,.019,.01);
  box(crt,trim,0,-.193,0,.147,.01,.006,.002);
  for(const x of [-.326,.326])for(const y of [-.188,.188]){
    disc(crt,steel,x,y,-.001,.004,.004,top);
    box(crt,dark,x,y,.0011,.006,.0009,.0004);
  }
  return crt;
}

function tweezers(h,parent,mask){
  const {box,dark,steel,green}=h;
  const grip=joint(parent,'Carrier tongs',0,mask?.004:.0035,mask?.057:.042);
  const spring=[];
  for(const k of [-1,1]){
    const leaf=joint(grip,'Flexure',0,.036,.136);
    spring.push([leaf,k]);
    box(leaf,steel,0,-.016+k*.005,-.057,.017,.0016,.118,.0006,-.274+k*.064);
    box(leaf,steel,0,-.034+k*.006,-.122,.018,.0018,.024,.0007,-.23);
    box(leaf,dark,0,-.036+k*(mask?.005:.0045),-.136,.018,.0019,.013,.0006);
    for(let j=0;j<10;j++){
      box(leaf,dark,0,-.004+j*-.0015+k*(.004+j*.00038),-.015-j*.005,.016,.0007,.0013);
    }
  }
  box(grip,green,0,.036,.14,.023,.012,.019,.003,-.25);
  grip.visible=false;
  let a=0;
  return (held,dt)=>{
    grip.visible=!!held;
    a=held?Math.min(1,a+dt*8):0;
    if(held)for(const [leaf,k] of spring)leaf.rotation.x=k*.066*(1-a)**2;
  };
}

function waferShape(){
  const r=.05,a=Math.asin(.045/r);
  const path=new T.Shape();
  path.absarc(0,0,r,-a,Math.PI+a,false);
  path.closePath();
  return path;
}

export function surfaceFinish(stage,id){
  switch(stage){
    case 'mask':return ['#8db7c0','#f4ebd5',.21,.16];
    case 'metal':return ['#dfb971',null,.70,.23];
    case 'coated':return ['#695089',null,.20,.20];
    case 'exposed':return ['#695089',id==='a'?'#856496':'#59457d',.20,.22];
    case 'developed':return id==='a'?['#695089','#395978',.25,.24]:['#dfb971','#695089',.51,.25];
    case 'deposited':return ['#c79756','#f8d27d',.65,.26];
    case 'etched':return ['#395978','#695089',.33,.27];
    default:return ['#395978',null,.34,.28];
  }
}

export function item(id){
  const mask=id==='mask',h=hardware(),group=joint(null,mask?'Photomask':'Wafer '+id);
  const {box,steel,text}=h;
  const height=mask?.008:.007;
  const geometry=mask?new T.PlaneGeometry(.12,.12):new T.ShapeGeometry(waferShape(),48);
  const face=new T.Mesh(geometry,paint('Wafer surface',0x264054,.34,.28));
  face.rotation.x=top;face.position.y=height;group.add(face);
  if(mask){
    box(group,paint('Mask glass',0xc0e5e7,.12,.21),0,.0035,0,.12,.007,.12,.001);
    for(let i of [-1,1]){
      box(group,steel,0,.004,i*.057,.12,.008,.006);
      box(group,steel,i*.057,.004,0,.006,.008,.108);
    }
  }else{
    const plate=new T.Mesh(new T.ExtrudeGeometry(waferShape(),{depth:.0063,bevelEnabled:false,curveSegments:48}),steel);
    plate.name='D-flat carrier';
    plate.rotation.x=top;group.add(plate);
  }
  const grip=tweezers(h,group,mask);
  text(group,mask?'MASK':id==='ref'?'REF':id.toUpperCase(),0,height+.0006,-.034,.028,.01,top,badge[id]);
  for(const x of [-.032,.032])for(const z of [-.024,.024]){
    box(group,steel,x,height+.0003,z,.005,.0004,.0008);
    box(group,steel,x,height+.0003,z,.0008,.0004,.005);
  }
  h.flush();
  // Single texture per wafer, changed only on process transitions.
  let c,texture;
  if(typeof document!=='undefined'){
    c=document.createElement('canvas');c.width=c.height=512;
    texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    if(!mask){
      const uv=geometry.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,.5+uv.getX(i)*10,.5+uv.getY(i)*10);
    }
    face.material.map=texture;
  }
  let last;
  return {group,update(s,held,dt=.1){
    grip(held,dt);
    const w=s.wafers[id];
    const stage=mask?'mask':w.stage;
    const key=mask?s.issue:w.stage+'|'+w.serial+'|'+w.rev+'|'+w.nm;
    if(last===key)return;
    last=key;
    // At development the polarities diverge. A has openings in the
    // resist over a bare field. B has resist islands over a metal field.
    // Only a finished die is drawn with unobstructed gold conductors.
    const [base,feature,metalness,roughness]=surfaceFinish(stage,id);
    face.material.metalness=metalness;
    face.material.roughness=roughness;
    if(!texture){face.material.color.set(base);return;}
    face.material.color.set(0xffffff);
    const ctx=c.getContext('2d'),units=c.width/(mask?120:100);
    ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
    const plate=mask?s.revisions.find(r=>r.id===s.issue):null;
    const part=mask?plate&&makePattern(plate.design):w.pattern??makePattern(w.design??defaultDesign(),{nm:0});
    if(part){
      drawPattern(ctx,part,256-30*units,256-18*units,60*units,36*units,{clear:true,mask,feature});
      ctx.fillStyle=paper;ctx.font='bold 27px monospace';ctx.textAlign='center';
      ctx.fillText((mask?'R'+s.issue:w.rev?'R'+w.rev+'  '+stage:w.serial).toUpperCase(),256,256+33*units,225);
    }
    texture.needsUpdate=true;
  }};
}

function drawConsole(c,s,check){
  const pen=c.getContext('2d'),d=s.design;
  const rect=(x,y,w,h,color)=>{pen.fillStyle=color;pen.fillRect(x,y,w,h);};
  const label=(msg,x,y,n,w,color=paper,align='left')=>{
    pen.font='bold '+n+'px Arial';pen.fillStyle=color;pen.textBaseline='middle';pen.textAlign=align;
    pen.fillText(String(msg),x,y,w);
  };
  rect(0,0,768,432,ink);rect(0,0,768,51,paper);
  label('01–01   /   MASK DRAFTING',16,27,30,421,ink);
  label(s.revision?'REVIEWED  R'+s.revision:'DRAFT',750,27,29,274,s.revision?'#116359':'#9b411e','right');
  const p=makePattern(d);
  drawPattern(pen,p,10,63,495,297,{mask:true});
  rect(514,67,2,286,'#577a75');
  label('DIMENSIONS  /  µm',532,82,22,218,mint);
  const rows=[['Width',d.width],['Pitch',d.spacing],['Bend',d.bend],['Offset',d.offset],['Pad',d.shape]];
  for(const [i,[name,val]] of rows.entries()){
    const y=118+i*35;
    label(name,532,y,28,109,'#afc6bf');
    label(val,749,y,30,101,paper,'right');
  }
  rect(530,281,219,2,'#577a75');
  label(s.mode==='matched'?'Matched':'Process',531,310,25,118,mint);
  label(s.fault.toUpperCase(),749,310,23,96,s.fault==='none'?paper:amber,'right');
  label(s.issue?'Issued   R'+s.issue:'No issued plate',531,344,25,218);
  rect(0,373,768,59,check.ok?'#1a4844':'#792e27');
  label(check.ok?'Gap  '+Number(check.clearance.toFixed(2))+' µm':check.message,16,404,27,355,check.ok?mint:paper);
  const msg=s.confirm>0?'Confirm reblank':!check.ok?'Adjust layout':!s.revision?'1    REVIEW':s.issue!==s.revision?'2    ISSUE':s.route==='etch'?'B   /   Direct write':'A   /   Contact';
  label(msg,748,404,31,376,amber,'right');
  c.refresh();
}

function dial(h,api,rail,x,id,title,angle){
  const {disc,box,text,dark,steel,enamel,green}=h;
  const dial=joint(rail,'Selector · '+id,x,0,.008);
  disc(rail,dark,x,0,0,.034,.008,top);
  for(let i=-5;i<=5;i++){
    const a=.44*i;
    box(rail,steel,x+.03*Math.sin(a),.03*Math.cos(a),.0046,.0016,.004,.001,0,0,-a);
  }
  disc(rail,steel,x,0,.014,.024,.022,top);
  disc(dial,dark,0,0,.016,.020,.014,top);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    box(dial,dark,.0239*Math.sin(a),.0239*Math.cos(a),.008,.0015,.0015,.016,0,0,-a);
  }
  disc(rail,green,x,0,.031,.014,.001,top);
  box(dial,enamel,0,.013,.024,.004,.018,.002);
  text(rail,title,x,.045,.004,.099,.022);
  api.control(rail,id,title,x,0,.015,.09,.078,.053,'dial');
  return (s,dt)=>{
    const end=angle(s);
    dial.rotation.z+=(end-dial.rotation.z)*(1-Math.exp(-dt*28));
  };
}

function key(h,api,parent,x,y,id,title,paint,back,w,on){
  const {box,dark,text}=h;
  box(parent,dark,x,y,0,w+.006,.052,.009,.004);
  const key=joint(parent,'Key · '+id,x,y,.013);
  box(key,paint,0,0,0,w,.046,.018,.004);
  text(key,title,0,0,.0095,w-.004,.026,0,back);
  const light=joint(key,'Status · '+id,0,.017,.01);
  box(light,new T.MeshBasicMaterial({color:0xffefb4}),0,0,0,w*.49,.003,.001);
  api.control(parent,id,title,x,y,.013,w+.002,.051,.032);
  return (s,dt)=>{
    light.visible=!!on(s);
    key.position.z+=((light.visible?.007:.013)-key.position.z)*(1-Math.exp(-dt*30));
  };
}

export function design(api){
  const h=hardware(),{box,text,disc,dark,steel,green,amber:ochre,blue,enamel,ring}=h;
  const root=api.stations['01-01'];
  const screen=api.screen(casework(root,h),'Mask layout · inspect',0,0,.005,.618,.618*9/16);
  const updates=[];
  for(const [i,id] of ['a','b'].entries()){
    const side=i?1:-1;
    const panel=joint(root,'Route ledger '+id,side*.528,1.323,.079);
    panel.rotation.set(-.15,-side*.32,0,'YXZ');
    box(panel,dark,0,0,-.022,.259,.158,.041,.01);
    box(panel,steel,0,0,-.045,.209,.122,.008,.004);
    // A short pivot mount lets the two displays face the operator without
    // masking the air slots in either side of the enclosure.
    box(root,steel,side*.545,1.226,-.032,.072,.021,.083,.003);
    box(root,dark,side*.545,1.268,-.032,.037,.099,.042,.004);
    disc(root,steel,side*.545,1.308,-.032,.027,.045,0,0,top);
    box(root,dark,side*.545,1.307,.007,.038,.036,.085,.005);
    const canvas=api.screen(panel,id.toUpperCase()+' · run ledger',0,0,0,.238,.238*9/16);
    let stamp;
    updates.push(s=>{
      const w=s.wafers[id],key=[w.serial,w.stage,w.optical?.width,w.optical?.dx,w.test?.a,w.test?.b,w.test?.status,s.issue,w.rev,s.locations[id]].join('/');
      if(key===stamp)return;
      stamp=key;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle=ink;ctx.fillRect(0,0,768,432);
      ctx.fillStyle=badge[id];ctx.fillRect(0,0,768,77);
      const line=(str,x,y,n,col=paper,w=715)=>{
        ctx.fillStyle=col;ctx.textAlign='left';ctx.textBaseline='middle';
        ctx.font='bold '+n+'px Arial';ctx.fillText(str,x,y,w);
      };
      line(w.serial+'   /   '+(i?'MASKLESS':'CONTACT')+(w.rev?'    R'+w.rev:''),22,41,50);
      if(!w.rev){
        line(i?'Etch':'Lift-off',24,150,78,mint);
        line(i?'Use the writer file':'Carry the glass mask',24,243,48);
        line(i?'Start at the sputter tool':'Seat mask in the aligner',24,302,46);
        line(s.issue?'R'+s.issue+'   /   READY':'AWAITING ISSUE',24,389,49,amber);
      }else{
        const m=w.optical,t=w.test;
        if(w.pattern)drawPattern(ctx,w.pattern,14,84,340,204,{overlay:true});
        else line(w.stage.toUpperCase(),20,180,43,mint,303);
        line(w.stage.toUpperCase()+'   '+(w.nm?w.nm+' nm':''),369,116,39,mint,381);
        line(m?'Δ '+m.dx+', '+m.dy+' µm':'Optics pending',369,183,39,paper,379);
        line('Line    '+(m?.width!=null?m.width+' µm':'—'),369,241,40,paper,372);
        line(t?'P'+(t.a+1)+'–P'+(t.b+1)+'    '+t.status.toUpperCase()+'    '+(t.ohms==null?'':t.ohms.toFixed(2)+' Ω'):'Electrical test pending',23,320,44,amber);
        line(w.mode.toUpperCase()+'   /   '+w.fault.toUpperCase()+(t?.sheet==null?'':'   Model '+t.sheet.toFixed(3)+' Ω/□'),23,388,38);
      }
      canvas.refresh();
    });
  }
  const rail=joint(root,'Encoder shelf',0,1.027,.115);
  rail.rotation.x=-.69;
  box(root,dark,0,.954,.072,.889,.108,.116,.01);
  box(rail,enamel,0,0,-.02,.896,.129,.038,.009);
  box(rail,dark,0,0,-.004,.878,.116,.009,.004);
  const controls=api.probe?[
    ['channel','Path',s=>-.15*s.order.channel],
    ['stride','Step',s=>.55*s.order.step],
    ['param','Parameter',s=>-.43*s.order.knob],
    ['trim','Trim',s=>.45*s.order.trim],
    ['align','Align',s=>s.order.offset*.51],
    ['frequency','Hz',s=>-.45*s.order.freq],
    ['inputLoad','Load',s=>-.47*s.order.load],
    ['select','Test ID',s=>-.18*s.order.fault]
  ]:[
    ['revision','History',s=>-(s.revision||0)*Math.PI/6],
    ['width','Width',s=>(28-s.design.width)*.103],
    ['spacing','Pitch',s=>(180-s.design.spacing)*.026],
    ['bend','Bend',s=>-.026*s.design.bend],
    ['offset','Offset',s=>-.035*s.design.offset],
    ['shape','Pad',s=>s.design.shape==='round'?.86:-.86],
    ['mode','Model',s=>s.mode==='matched'?.86:-.86],
    ['fault','Fault',s=>1.6-1.06*['none','shift','open','short'].indexOf(s.fault)]
  ];
  for(const [i,[id,name,angle]] of controls.entries()){
    updates.push(dial(h,api,rail,(i-3.5)*.108,id,name,angle));
  }

  // Four nests stay at the operator edge. The plate has its own travel
  // rails and can't be mistaken for a circular wafer holder.
  box(root,dark,0,.912,.238,.946,.023,.225,.01);
  for(const [i,[id,name,title,m]] of [
    ['nestA','a','A    CONTACT',green],['nestB','b','B    WRITER',ochre],['nestR','ref','CONTROL',blue]
  ].entries()){
    const x=-.388+.15*i;
    box(root,enamel,x,.931,.26,.145,.018,.17,.005);
    disc(root,steel,x,.941,.25,.067,.004);
    disc(root,dark,x,.944,.25,.055,.003);
    ring(root,m,x,.945,.25,.057,.0035);
    for(const k of [-1,1]){
      disc(root,m,x+.052*k,.946,.25,.002,.004);
      box(root,m,x+k*.015,.947,.297,.005,.004,.004);
    }
    text(root,title,x,.941,.326,.124,.024,top,badge[name]);
    api.slot(root,id,title+' · wafer nest',x,.946,.25);
  }
  const holder=joint(root,'Plate travel',.374,.94,.25);
  box(holder,steel,0,-.008,0,.175,.017,.174,.003);
  box(holder,dark,0,.001,0,.132,.002,.132);
  for(const k of [-1,1]){
    box(holder,enamel,k*.072,.005,0,.015,.012,.145,.003);
    box(holder,steel,k*.072,.012,0,.005,.003,.15);
    box(holder,green,k*.038,.004,-.065,.014,.006,.005);
  }
  text(holder,'PHOTOMASK',0,.001,.078,.12,.018,top,badge.mask);
  api.slot(holder,'printer','Mask plate · output',0,.002,0);
  const carriage=joint(holder,'Plate proof scanner',0,0,-.076);
  for(const k of [-1,1])box(carriage,steel,k*.072,.019,0,.017,.018,.018,.002);
  box(carriage,dark,0,.03,0,.161,.012,.016,.003);
  const scanLine=joint(carriage,'Registration light',0,.0104,0);
  box(scanLine,new T.MeshBasicMaterial({color:0x89feea}),0,0,0,.117,.0004,.002);
  const keys=joint(root,'Mechanical key bank',.141,.967,.255);
  keys.rotation.x=-1.078;
  box(keys,enamel,0,0,-.021,.262,.197,.038,.008);
  const row=api.probe?[
    ['lock','LOCK',green,badge.a,s=>s.order.locked],
    ['scope','SCOPE',ochre,badge.b,s=>s.order.page],
    ['review','1  REVIEW',green,badge.a,s=>s.order.checked],
    ['issue','2  ISSUE',green,badge.a,s=>s.order.running||s.order.filed],
    ['fault','FAULT',ochre,'#953a23',s=>s.order.fault]
  ]:[
    ['lift','A   LIFT',green,badge.a,s=>s.route==='lift'],
    ['etch','B   ETCH',ochre,badge.b,s=>s.route==='etch'],
    ['review','1  REVIEW',green,badge.a,s=>s.revision],
    ['issue','2  ISSUE',green,badge.a,s=>s.issue&&s.issue===s.revision],
    ['replace','REBLANK',ochre,'#953a23',s=>s.confirm>0]
  ];
  for(const [i,args] of row.entries()){
    const [id,title,paint,back,on]=args;
    updates.push(key(h,api,keys,i%2?.062:-.062,.061-Math.floor(i/2)*.061,id,title,paint,back,.114,on));
  }
  text(keys,'01–01',.062,-.061,-.001,.11,.035);
  for(const x of [-.574,.574]){
    box(root,steel,x,.914,.237,.164,.027,.198,.008);
    box(root,dark,x,.928,.237,.15,.008,.181,.004);
    for(const sign of [-1,1]){
      box(root,enamel,x+sign*.033,.935,.237,.032,.007,.168,.002);
      box(root,dark,x+sign*.033,.939,.237,.024,.004,.156,.002);
    }
  }
  const parked=[];
  for(const [id,x] of [['a',-.607],['b',-.541],['ref',.541],['mask',.607]]){
    const tool=joint(root,'Parked tongs · '+id,x,.95,.145);
    tool.rotation.x=.24;
    const spring=tweezers(h,tool,id==='mask');
    spring(true,0);parked.push([id,tool]);
  }
  h.flush();
  let previous='',issued,elapsed=1;
  return function update(s,held,dt=.016){
    if(issued!==undefined&&s.issue!==issued&&s.issue)elapsed=0;
    issued=s.issue;
    elapsed=Math.min(1,elapsed+dt*1.55);
    const scanning=elapsed<1&&!held.includes('mask')&&s.locations.mask==='printer';
    scanLine.visible=scanning;
    carriage.position.z=-.076+(scanning?.147*Math.sin(Math.PI*elapsed)**2:0);
    for(const [id,tool] of parked)tool.visible=!held.includes(id);
    for(const apply of updates)apply(s,dt);
    const key=[s.route,s.revision,s.issue,s.mode,s.fault,s.confirm>0,...Object.values(s.design)].join('/');
    if(key===previous)return;
    previous=key;
    if(!api.probe)drawConsole(screen,s,review(s.design));
  };
}
