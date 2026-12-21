// 04-07, 08-04, 08-05. Cabinet envelopes, optical pivots and stage details
// follow their Palace model.py / build-model.py assets. The transparent saw,
// loaders, 50× terminal fixtures and readouts are interactive teaching inserts.
// Metric frame, +Z toward operator, +Y upward, P1 at the far left.
import * as T from 'three';
import {hardware,paint,joint} from '../culture/fixtures-geometry.js';
import {drawPattern} from '../foundry/pattern.js';
import {item as waferItem} from '../foundry/design.js';

const half=Math.PI/2,tau=Math.PI*2;
const top=-half,clamp=x=>Math.max(0,Math.min(1,x));
const ramp=(p,a,b)=>clamp((p-a)/(b-a));
const ease=t=>t*t*(3-2*t);
const side=i=>i%2?1:-1, end=i=>i>1?1:-1;
const ink='#132e39',paper='#fff1d6',mint='#93ecce',ochre='#ffc475';
function kit(){
  const h=hardware();
  return {...h,
    gold:paint('Gold lead frame',0xffbf50,.61,.28),
    navy:paint('Gunmetal cabinet',0x30434c,.27,.36),
    black:paint('Vibration isolator',0x151e26,.13,.56),
    red:paint('Release',0xb64a32,.16,.42)};
}
function bolt(h,p,x,y,z,r=.004,rx=half){
  h.disc(p,h.steel,x,y,z,r,.002,rx);
  h.box(p,h.dark,x,y+.0012*Math.cos(rx),z+.0012*Math.sin(rx),r*1.37,.0003,r*.3,0,rx,.5);
}
function pipe(parent,mat,r,points){
  const spline=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
  const m=new T.Mesh(new T.TubeGeometry(spline,18,r,7),mat);
  m.castShadow=true;parent.add(m);return m;
}
// The grips meet the accessible edge of each part, leaving the view onto
// the die unobstructed. Compression is local to the tool, never to the die.
function tongs(h,p,z,t){
  const root=joint(p,'Spring pickup',0,t*.5,z-.004);
  const leaves=[];
  for(const k of [-1,1]){
    const leaf=joint(root,'Leaf',0,.041,.147);
    leaves.push([k,leaf]);
    const d=t*.5+.001,angle=-Math.atan2(.041-k*d,.14);
    h.box(leaf,h.steel,0,(-.041+k*d)*.5,-.070,.013,.0018,Math.hypot(.14,.041-k*d),.0006,angle);
    h.box(leaf,h.black,0,-.041+k*d,-.145,.013,.002,.014,.0007);
    for(let j=0;j<7;j++){
      const v=.013+j*.006;
      h.box(leaf,h.dark,0,k*.001+v*Math.tan(angle),-v,.013,.001,.0016,0,angle);
    }
  }
  h.box(root,h.green,0,.041,.147,.018,.010,.023,.002,-.24);
  let f=0;root.visible=false;
  return (held,dt)=>{
    root.visible=held;
    f=held?clamp(f+dt*7):0;
    for(const [k,leaf] of leaves)leaf.rotation.x=k*.068*(1-ease(f));
  };
}
function chip(h,p){
  h.box(p,h.steel,0,.0016,0,.064,.0032,.040,.0003);
  h.box(p,h.navy,0,.00355,0,.064,.0007,.040);
  h.disc(p,h.gold,-.0305,.004,-.018,.001,.0002);
  const surface=new T.Mesh(new T.PlaneGeometry(.060,.036),paint('Device field',0xffffff,.20,.36));
  surface.name='Device field · 50×';surface.rotation.x=top;
  surface.position.y=.004;p.add(surface);
  let prev;
  return pattern=>{
    if(!pattern||prev===pattern)return;
    prev=pattern;
    if(typeof document==='undefined')return;
    const m=surface.material,c=m.map?.image??document.createElement('canvas');
    if(!m.map){
      c.width=640;c.height=384;
      m.map=new T.CanvasTexture(c);m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;
      m.needsUpdate=true;
    }
    drawPattern(c.getContext('2d'),pattern,0,0,c.width,c.height);
    m.map.needsUpdate=true;
  };
}
function cover(h,p){
  const {box,steel,dark,black,glass}=h;
  // Raise the window above even the tallest crossed wire. The posts and
  // rim sit outside the lead landings so the finished bond stays intact.
  for(const k of [-1,1]){
    box(p,steel,k*.047,.0068,0,.002,.0136,.070,.0005);
    box(p,steel,0,.0068,k*.034,.092,.0136,.002,.0005);
    box(p,dark,0,.01365,k*.028,.092,.0007,.012,.0002);
    box(p,dark,k*.040,.01365,0,.015,.0007,.044,.0002);
    for(const j of [-1,1]){
      h.disc(p,steel,k*.042,.014,j*.028,.0022,.0004);
      box(p,black,k*.042,.0143,j*.028,.0033,.00025,.0006,0,0,.5);
    }
  }
  box(p,glass,0,.01365,0,.066,.0007,.045);
  box(p,black,0,.0141,.028,.043,.0002,.009);
  h.text(p,'WINDOW  /  P1',0,.0143,.028,.040,.007,top);
  h.disc(p,h.gold,-.030,.0141,-.028,.002,.0003);
}
function boardBody(h,p){
  const {box,disc,ring,gold,steel,black}=h;
  const mask=paint('Solder mask',0x075954,.16,.4);
  box(p,mask,0,.0025,0,.142,.005,.118,.0015);
  // Cross the two inner tracks on opposite copper layers. Plated vias
  // connect the bottom pair to the package feet and the top probe lands.
  const trace=paint('Masked copper',0x279885,.22,.34);
  for(let i=0;i<4;i++){
    const x=side(i),z=end(i),terminal=(i-1.5)*.030;
    box(p,gold,terminal,.005125,-.050,.016,.00025,.012);
    h.text(p,'N'+(i+1),terminal,.0053,-.050,.012,.007,top,ochre,ink);
    box(p,gold,x*.048,.00515,z*.026,.015,.0003,.010);
    const back=i>=2,level=back?-.0001:.00506;
    const branch=back?.037:-.038;
    box(p,trace,terminal,level,(-.050+branch)/2,.002,.0001,.05+branch);
    box(p,trace,(terminal+x*.048)/2,level,branch,Math.abs(terminal-x*.048)+.002,.0001,.002);
    box(p,trace,x*.048,level,(branch+z*.026)/2,.002,.0001,Math.abs(branch-z*.026));
    if(back)for(const [a,b] of [[terminal,-.050],[x*.048,z*.026]]){
      disc(p,gold,a,-.0001,b,.003,.0003);
      disc(p,black,a,-.0003,b,.0012,.0002);
    }
    disc(p,black,x*.063,.005,z*.051,.0037,.0001);
    ring(p,steel,x*.063,.005,z*.051,.0045,.001);
  }
  h.text(p,'A   /   B     •    4 PAD     /     I–V',0,.0052,.051,.076,.009,top);
  for(const k of [-1,1])for(let j=0;j<4;j++){
    box(p,black,.062*k,.0066,-.025+j*.016,.006,.003,.009,.0005);
    for(const s of [-1,1])box(p,steel,.062*k,.0068,-.025+j*.016+.004*s,.006,.003,.002);
  }
}
export function wirePath(b){
  const i=b.pad;
  const pad=[.020*side(i),.0146,.006*end(i)],lead=[.043*side(b.net),.0103,.026*end(b.net)];
  const peak=.018+.0015*b.height;
  const midway=(f,drop=0)=>[pad[0]+f*(lead[0]-pad[0]),peak-drop,pad[2]+f*(lead[2]-pad[2])];
  return b.broken?[pad,midway(.12),[.024*side(i),.017,.009*end(i)]]:
    [pad,midway(.096,.0008),midway(.16),midway(.40),midway(.72),midway(.81,.0008),lead];
}
function capsule(h,parent,board){
  const {box,disc,text,gold,steel,dark,red}=h;
  const base=joint(parent,'Lead frame',0,board?.005:0,0);
  const ceramic=paint('Alumina',0xece4ce,.11,.34);
  box(base,ceramic,0,.005,0,.106,.010,.084,.002);
  box(base,dark,0,.010,0,.068,.0001,.044);
  for(let i=0;i<4;i++){
    const x=side(i),z=end(i);
    box(base,gold,x*.047,.0101,z*.026,.012,.00025,.010);
    box(base,gold,x*.053,.005,z*.026,.0005,.010,.009);
    box(base,steel,x*.055,.0006,z*.026,.005,.0012,.010);
    text(base,'N'+(i+1),x*.043,.0103,z*.035,.012,.006,top);
  }
  disc(base,h.green,-.048,.0101,-.036,.002,.0004);
  const silicon=joint(base,'Attached die',0,.010,0);
  const update=chip(h,silicon);
  const encap=joint(base,'Welded window',0,.010,0);
  cover(h,encap);
  const seam=joint(base,'Seam bead');
  const fault=joint(seam,'Defective seam');
  for(const sign of [-1,1]){
    box(seam,steel,sign*.048,.011,0,.0014,.0012,.071);
    box(seam,steel,0,.011,sign*.035,.097,.0012,.0014);
  }
  box(fault,red,0,.0115,0,.006,.0018,.0026);
  const coat=joint(base,'Edge encapsulation');
  const amber=paint('Protective bead',0xba7629,.2,.23,{transparent:true,opacity:.6,depthWrite:false});
  for(const sign of [-1,1]){
    box(coat,amber,.049*sign,.011,0,.005,.006,.073,.002);
    box(coat,amber,0,.011,.036*sign,.098,.006,.005,.002);
  }
  const wires=Array.from({length:4},(_,i)=>{
    const frame=joint(base,'Wire P'+(i+1));
    disc(frame,gold,.020*side(i),.0144,.006*end(i),.0017,.001);
    // Keep a reusable sweep per wire. Topology and tube profile only change
    // when a bond is made, pulled, reworked or remapped to another lead.
    let last,loop,rest,deflection;
    return (b,test)=>{
      frame.visible=!!b;
      if(!b)return;
      const key=[b.net,b.height,b.broken,b.type].join('|');
      if(key!==last){
        last=key;
        if(loop){frame.remove(loop);loop.geometry.dispose();}
        loop=pipe(frame,b.type==='08-02'?steel:gold,.00053,wirePath(b));
        loop.name=b.broken?'Pulled tail':'Bridge to N'+(b.net+1);
        rest=loop.geometry.attributes.position.array.slice();
        deflection=0;
      }
      // The tester lifts this span while its bonded ends stay fixed.
      const u=test?.progress;
      const d=test?.running&&test.wire===i&&!b.broken?
        .0004*Math.min(test.force,b.strength)*ramp(u,.32,.77)*ramp(u,.88,.77):0;
      if(d===deflection)return;
      deflection=d;
      const attr=loop.geometry.attributes.position,uv=loop.geometry.attributes.uv;
      for(let j=0;j<attr.count;j++){
        const t=uv.getX(j);
        attr.setY(j,rest[3*j+1]+ease(1-Math.abs(t*2-1))*d);
      }
      attr.needsUpdate=true;
    };
  });
  return p=>{
    base.visible=!board||p.mounted;
    if(!base.visible)return;
    silicon.visible=p.attached;
    if(p.attached)update(p.pattern);
    encap.visible=seam.visible=p.sealed;
    fault.visible=p.seam>=0&&!!p.checks?.[p.seam]?.failed;
    if(fault.visible){
      const side=p.seam;
      fault.rotation.y=-half*side;
      fault.position.set([0,.048,0,-.048][side],0,[-.035,0,.035,0][side]);
    }
    coat.visible=p.coated;
    wires.forEach((draw,i)=>draw(p.bonds[i],p.tools['08-06']));
  };
}
export function item(id){
  if(id==='trainer')return waferItem(id);
  const group=joint(null,'Assembly · '+id),h=kit();
  const payload=joint(group,'Payload');
  const pickup=tongs(h,group,...({die:[.020,.004],lid:[.035,.014],pkg:[.042,.010],board:[.059,.005]})[id]);
  let refresh=()=>{};
  if(id==='die'){
    const draw=chip(h,payload);
    refresh=p=>{
      payload.rotation.y=-(p.cutTurn??0)*half;
      draw(p.pattern);
    };
  }else if(id==='lid')cover(h,payload);
  else{
    if(id==='board'){
      const blank=joint(payload,'Unrouted board'),pcb=joint(payload,'Etched PCB');
      h.box(blank,h.green,0,.0025,0,.142,.005,.118,.001);
      h.box(blank,h.gold,0,.0051,0,.138,.0002,.114);
      h.text(blank,'Cu    /    BLANK',0,.0053,0,.084,.016,top);
      boardBody(h,pcb);
      const mounted=capsule(h,pcb,true);
      refresh=p=>{blank.visible=!p.routed;pcb.visible=p.routed;mounted(p);};
    }else refresh=capsule(h,payload,false);
  }
  h.flush();
  return {group,update(s,held,dt=.016){
    pickup(held,dt);
    refresh(s.assembly);
  }};
}
function plinth(h,g,w,d,floor){
  const {box,disc,dark,steel,black,enamel}=h;
  box(g,dark,0,-.023,-d,w,.046,d*2,.008);
  if(!floor){
    for(const x of [-1,1])for(const z of [-1,1])
      disc(g,black,x*(w*.5-.05),-.057,-d+z*(d-.05),.023,.022);
    return;
  }
  box(g,black,0,-.469,-d,w-.038,.848,d*2-.054,.014);
  for(const k of [-1,1]){
    box(g,enamel,k*(w*.50-.013),-.455,-d,.026,.811,d*2-.006,.005);
    box(g,enamel,k*(w*.25-.006),-.455,-.012,w*.5-.029,.805,.023,.006);
    box(g,steel,k*(w*.25-.006),-.862,-.022,w*.5-.029,.008,.046);
    const x=k*(w*.5-.086);
    box(g,dark,x,-.239,.010,.034,.194,.024,.003);
    box(g,steel,x,-.238,.025,.019,.173,.016,.003);
    for(const z of [-.055,.055-2*d]){
      disc(g,steel,x,-.913,z,.024,.038);
      disc(g,black,x,-.939,z,.039,.014);
    }
    for(let n=0;n<12;n++)box(g,dark,k*.25*w,-.563-n*.014,.0003,w*.26,.007,.002);
  }
}
// Bezel, thumbwheels and positive-action keys share a 376 mm angled deck.
function panel(api,h,g,id,x,y,z,guard){
  const {box,disc,text,enamel,dark,steel,black,green,red,amber}=h;
  const base=joint(g,'Registration and cycle',x,y,z);
  box(base,steel,0,.294,-.121,.375,.227,.042,.010,-.10);
  box(base,dark,0,.294,-.104,.363,.213,.025,.009,-.10);
  const screen=api.screen(base,'Registration · '+id,0,.294,-.089,.343,.343*9/16,-.10);
  box(base,dark,0,.086,-.101,.378,.172,.143,.009);
  const deck=joint(base,'Operator deck',0,.091,-.014);
  deck.rotation.x=-.36;
  box(deck,enamel,0,0,-.027,.376,.184,.04,.006);
  const knobs=[];
  for(const [i,k] of ['x','y','turn'].entries()){
    const px=-.134+i*.089;
    const knob=joint(deck,k+' thumbwheel',px,.050,0);
    knobs.push(knob);
    text(deck,['ΔX','ΔY','90°'][i],px,.006,-.005,.067,.019);
    disc(knob,steel,0,0,.006,.034,.018,half);
    disc(knob,black,0,0,.021,.029,.027,half);
    for(let j=0;j<14;j++){
      const a=j*tau/14;
      box(knob,dark,.029*Math.sin(a),.001+.029*Math.cos(a),.022,.004,.004,.022,0,0,0,-a);
    }
    box(knob,amber,0,.019,.035,.004,.018,.002);
    api.control(deck,k+':'+id,['Register X','Register Y','Quarter turn'][i],px,.050,.021,.076,.075,.048,'dial');
  }
  const switches=[];
  for(const [i,k] of ['zero','run','abort'].entries()){
    const x=i===0?.135:i===1?-.076:.091,y=i===0?.045:-.046,w=i===0?.081:i===1?.166:.127;
    const key=joint(deck,'Key '+k,x,y,0);
    switches.push(key);
    box(deck,black,x,y,-.002,w+.009,.060,.010,.005);
    box(key,[dark,green,red][i],0,0,.012,w,.049,.023,.005);
    const legends=['ZERO',guard?'CUT':'ATTACH','ABORT'];
    text(key,legends[i],0,0,.024,w*.87,.028,0,['#233843','#11725e','#af3e34'][i]);
    api.control(deck,k+':'+id,legends[i],x,y,.014,w+.005,.056,.043);
  }
  let last='';
  return (tool,wafer,assembly,present)=>{
    const t=tool;
    knobs[0].rotation.z=-t.x*.12;knobs[1].rotation.z=-t.y*.12;knobs[2].rotation.z=-half*t.turn;
    switches[1].position.z=t.running?-.007:0;
    const key=[t.x,t.y,t.turn,t.open,t.running,Math.floor(t.progress*50),wafer?.serial,assembly.serial,assembly.source,assembly.attached,present].join('/');
    if(key===last)return;last=key;
    const c=screen.getContext('2d');
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const label=(s,x,y,n,color=paper,w=710)=>{
      c.font='bold '+n+'px Arial';c.textBaseline='middle';c.textAlign='left';
      c.fillStyle=color;c.fillText(s,x,y,w);
    };
    const angle=(t.turn+(guard?0:assembly.cutTurn??0))%4;
    const good=Math.abs(t.x)<=4&&Math.abs(t.y)<=4&&(guard||angle===0);
    rect(0,0,768,432,ink);rect(0,0,768,61,paper);
    label(id+'     /     '+(guard?'DICING':id==='08-04'?'DIE ATTACH':'OPTICAL ALIGNMENT'),22,32,31,ink,500);
    label(wafer?.serial??assembly.serial,540,32,29,ink,211);
    rect(23,80,380,245,'#0a2028');
    c.save();c.beginPath();c.rect(23,80,380,245);c.clip();
    c.translate(213,202);
    for(const k of [-1,1])for(const j of [-1,1]){
      c.strokeStyle=mint;c.lineWidth=3;c.strokeRect(k*120-14,j*72-14,28,28);
    }
    if(present||wafer){
      c.translate(t.x*3,-t.y*3);
      c.rotate(angle*half);
      const pattern=wafer?.pattern??assembly.pattern;
      if(pattern)drawPattern(c,pattern,-133,-80,266,160,{clear:true});
      for(const k of [-1,1])for(const j of [-1,1]){
        rect(k*120-10,j*72-2,20,4,ochre);rect(k*120-2,j*72-10,4,20,ochre);
      }
      if(guard){
        for(const k of [-1,1]){rect(-167,89*k,334,2,ochre);rect(k*143,-98,2,196,ochre);}
      }
    }
    c.restore();
    const sign=n=>(n>0?'+':'')+n;
    label('ΔX   '+sign(t.x)+' µm',426,112,40,mint,322);
    label('ΔY   '+sign(t.y)+' µm',426,170,40,mint,322);
    label('θ     '+angle*90+'°',426,229,40,mint,322);
    label(t.running?Math.round(100*t.progress)+'%':good?'REGISTERED':'OFF AXIS',426,291,31,good?mint:ochre,326);
    rect(22,341,722,10,'#476464');rect(22,341,t.progress*722,10,mint);
    const cue=guard?
      assembly.source?(t.open?'Lift the released die':'Open guard to recover die'):!wafer?'Load a finished wafer':t.open?'Pull the blue guard closed':'Ready to cut':
      assembly.attached?'Die attached   ·   transfer package':!present?'Seat carrier, then load die':'Press ATTACH to place';
    label(t.running?(guard?'Cutting the die perimeter':'Placing the die'):!good?'Turn the controls or press ZERO':cue,23,393,33,ochre);
    screen.refresh();
  };
}
// A sliding safety cover links the hand grip and the transparent shield.
// Ray tests and grips follow the handle throughout its full stroke.
function saw(api){
  const id='04-07',g=joint(api.stations[id],'Wafer dicing saw',0,.946,.525);
  const h=kit(),{box,disc,ring,text,steel,navy,black,dark,enamel,blue,amber,glass}=h;
  plinth(h,g,1.252,.525,true);
  const display=panel(api,h,g,id,.208,.050,.016,true);
  box(g,enamel,0,.280,-.647,1.245,.560,.785,.018);
  box(g,navy,0,.395,-.260,1.221,.303,.026,.008);
  box(g,dark,0,.504,-.239,1.215,.062,.020,.003);
  text(g,'04 • 07     /     PRECISION DICING',-.277,.504,-.227,.482,.045);
  const needles=[];
  for(const k of [-1,1]){
    const x=.511*k;
    box(g,enamel,x,.228,-.135,.186,.456,.268,.010);
    for(let i=0;i<12;i++)box(g,dark,x,.087+i*.012,.0005,.132,.006,.003);
    for(let j=0;j<2;j++){
      disc(g,steel,x,.296+.086*j,.003,.031,.014,half);
      const pivot=joint(g,'Indicator',x,.296+.086*j,.021);
      needles.push(pivot);
      disc(g,black,x,pivot.position.y,.014,.026,.012,half);
      for(let tick=-6;tick<=6;tick++){
        const a=tick*.28;
        box(g,tick===6?h.red:steel,x+Math.sin(a)*.022,pivot.position.y+Math.cos(a)*.022,.0205,
          .0012,tick%3?.003:.005,.0007,0,0,0,-a);
      }
      box(pivot,amber,0,.008,0,.002,.024,.001);
      disc(g,steel,x,pivot.position.y,.022,.003,.002,half);
    }
  }
  text(g,'VACUUM',-.511,.237,.002,.122,.020);
  text(g,'FEED',.511,.237,.002,.122,.020);
  text(g,'CHUCK',-.511,.338,.002,.122,.017);
  text(g,'SPINDLE',.511,.338,.002,.122,.017);
  box(g,enamel,.209,.024,-.115,.38,.048,.219,.005);
  box(g,dark,-.2,.030,-.125,.408,.060,.250,.009);
  const z=-.070,y=.106,X=-.193,out=-.053;
  for(const [x,label] of [[-.337,'TRAINER'],[X,'WAFER'],[out,'DIE']]){
    disc(g,black,x,.072,z,.060,.024);
    disc(g,steel,x,.090,z,.057,.012);
    text(g,label,x,.031,.001,.105,.028);
    if(x===X)continue;
    disc(g,navy,x,.101,z,.054,.010);
    ring(g,amber,x,.106,z,.052,.0015);
  }
  api.slot(g,'tray','Reference wafer',-.337,y,z);
  const cut=api.slot(g,'cut','Released die',out,y,z);
  const theta=joint(g,'Rotary chuck',X,y,z);
  disc(theta,navy,0,-.005,0,.055,.010);
  for(let i=1;i<=5;i++)ring(theta,steel,0,-.0001,0,i*.010,.00045);
  box(theta,amber,0,0,.050,.010,.001,.003);
  const chuck=api.slot(theta,id,'Wafer chuck',0,0,0);
  const scrap=new T.Shape();
  const flat=Math.asin(.045/.05);
  scrap.absarc(0,0,.050,-flat,Math.PI+flat,false);scrap.closePath();
  const hole=new T.Path();
  hole.moveTo(-.033,-.021).lineTo(-.033,.021).lineTo(.033,.021).lineTo(.033,-.021).closePath();
  scrap.holes.push(hole);
  const ringCut=new T.Mesh(new T.ExtrudeGeometry(scrap,{depth:.007,bevelEnabled:false}),navy);
  ringCut.rotation.x=top;ringCut.name='Singulated carrier';theta.add(ringCut);

  for(const x of [-.274,.008]){
    box(g,steel,x,.229,-.001,.014,.458,.019,.003);
    box(g,black,x,.226,.010,.003,.425,.004);
  }
  const gate=joint(g,'Interlocked shield',-.133,.28,.014);
  box(gate,glass,0,.097,0,.277,.194,.005);
  for(const k of [-1,1]){
    box(gate,navy,k*.141,.095,.001,.016,.197,.016,.003);
    box(gate,steel,k*.071,.016,.016,.022,.028,.033,.004);
    bolt(h,gate,k*.071,.016,.047);
  }
  box(gate,blue,0,.016,.036,.184,.031,.022,.006);
  text(gate,'GUARD',0,.016,.048,.101,.020,0,'#174f9b');
  box(gate,steel,0,.194,0,.292,.009,.008);
  api.control(gate,'door:'+id,'Safety guard',0,.016,.036,.201,.060,.066,'lever');

  // Two linear rails drive a Z slide, a rotary blade and a pickup collet.
  for(const k of [-1,1]){
    disc(g,steel,-.14,.269+.033*k,-.207,.009,.318,0,0,half);
    box(g,dark,-.14+k*.157,.269,-.208,.021,.098,.091,.004);
  }
  const slide=joint(g,'Bridge',X,.265,-.206);
  box(slide,steel,0,0,0,.063,.098,.055,.005);
  for(const k of [-1,1])disc(slide,steel,k*.017,0,.082,.006,.187,half);
  const axis=joint(slide,'Feed');
  box(axis,navy,0,0,0,.056,.064,.055,.005);
  const body=joint(axis,'Plunge');
  disc(body,steel,0,.072,0,.012,.088);
  disc(body,dark,0,.040,0,.020,.022);
  const spindle=joint(body,'Spindle');
  box(spindle,enamel,.024,.018,0,.034,.045,.049,.005);
  disc(spindle,steel,.013,0,0,.009,.037,0,0,half);
  const blade=joint(spindle,'Diamond wheel');
  disc(blade,steel,0,0,0,.022,.001,0,0,half);
  disc(blade,navy,0,0,0,.014,.004,0,0,half);
  for(let i=0;i<6;i++)
    disc(blade,amber,0,.010*Math.sin(i*tau/6),.010*Math.cos(i*tau/6),.0015,.0045,0,0,half);
  const nozzle=joint(body,'Lift collet');
  disc(nozzle,steel,0,.006,0,.007,.042);
  disc(nozzle,black,0,-.018,0,.012,.007);
  const transfer=joint(g,'Die in transit'),draw=chip(h,transfer);
  const voidDie=joint(theta,'Kerf');
  box(voidDie,black,0,.0078,0,.066,.0003,.042);
  h.flush();
  let open=1;
  return (s,held,dt)=>{
    const p=s.assembly,t=p.tools[id];
    const drag=Math.abs(api.travel?.('door:'+id)??0);
    const target=t.open?1:0,goal=target+(1-2*target)*.35*drag;
    open+=Math.max(-4*dt,Math.min(4*dt,goal-open));
    gate.position.y=.062+.189*ease(open);
    chuck.userData.busy=cut.userData.busy=open!==target;
    theta.position.x=X+t.x*.00025;
    theta.position.z=z-t.y*.00025;
    theta.rotation.y=-half*t.turn;
    const name=['a','b','trainer'].find(key=>s.locations[key]===id&&!held.includes(key));
    const wafer=name?s.wafers[name]:null;
    display(t,wafer,p,!!wafer);
    const u=t.running?t.progress:0;
    needles[0].rotation.z=1.68-2.4*(1-open);
    needles[1].rotation.z=1.68-2.8*(wafer&&!p.source?1-open:0);
    needles[2].rotation.z=1.68-3.36*t.progress;
    needles[3].rotation.z=1.68-2.9*ramp(u,0,.05)*ramp(u,.82,.77);
    const stroke=u*5,i=Math.floor(stroke),f=stroke-i;
    const approach=ease(ramp(f,0,.14))*ease(ramp(f,1,.86));
    const moving=i>=4;
    spindle.visible=!moving;nozzle.visible=moving;
    // Clockwise strokes follow the actual outline in chuck coordinates.
    const a=ease(ramp(f,.14,.86))*2-1;
    const dx=[-1,a,1,-a][i]??0,dz=[-a,-1,a,1][i]??0;
    const tx=theta.position.x,ty=theta.position.z;
    const c=Math.cos(theta.rotation.y),v=Math.sin(theta.rotation.y);
    const x=moving?tx+(out-tx)*ease(ramp(f,.2,.8)):tx+c*.0325*dx+v*.0205*dz;
    const reach=ease(ramp(u,0,.023))*ease(ramp(u,1,.980));
    const depth=moving?ty+(z-ty)*ease(ramp(f,.2,.8)):ty-v*.0325*dx+c*.0205*dz;
    const park=tx-c*.0325+v*.0205;
    slide.position.x=x+(park-x)*ease(ramp(u,.974,1));
    axis.position.z=.030+(depth+.176)*reach;
    // Index the turret only during the raised part of each return.
    spindle.rotation.y=theta.rotation.y+half*(i+ease(ramp(f,.87,1)));
    blade.rotation.x=u*300;
    const lift=moving?.046*ease(Math.min(1,Math.abs(f-.14)*10,Math.abs(f-.86)*10)):.046*(1-approach);
    body.position.y=y+.022-.265+lift+(moving?.004:0);
    transfer.visible=moving&&f>=.14;
    transfer.position.set(x,f>=.86?y:y+lift,depth);
    transfer.rotation.y=theta.rotation.y;
    if(transfer.visible)draw(wafer?.pattern);
    voidDie.visible=moving&&f>=.14;
    ringCut.visible=!!p.source;
  };
}
function attach(api,id){
  const optical=id==='08-05',d=optical?.403:.235;
  const g=joint(api.stations[id],optical?'Optical placer':'Pivot placer',0,optical?.946:.068,d);
  const h=kit(),{box,disc,ring,text,steel,navy,dark,black,amber,enamel,blue}=h;
  plinth(h,g,optical?1.636:.880,d,optical);
  const display=panel(api,h,g,id,.208,.050,.016,false);
  box(g,enamel,.208,.024,-.11,.378,.048,.22,.006);
  box(g,navy,.208,.185,-.192,.339,.279,.068,.006);
  if(optical){
    box(g,enamel,0,.242,-.598,1.621,.484,.392,.013);
    box(g,navy,0,.443,-.397,1.587,.058,.018,.003);
    text(g,'08 • 05     /     OPTICAL PLACEMENT',-.140,.443,-.386,.493,.042);
    for(const k of [-1,1]){
      box(g,dark,k*.604,.386,-.401,.267,.034,.004);
      for(let n=0;n<15;n++)box(g,steel,k*.604+.017*(n-7),.386,-.397,.004,.029,.004);
    }
    for(const k of [-1,1]){
      box(g,navy,k*.671,.165,-.208,.252,.330,.408,.012);
      box(g,steel,k*.671,.336,-.208,.224,.012,.378,.004);
      for(let i=0;i<12;i++)
        box(g,dark,k*.671,.344,-.348+i*.025,.199,.006,.009);
      box(g,enamel,k*.671,.168,-.001,.234,.301,.020,.011);
      disc(g,navy,k*.671,.169,.012,.078,.024,half);
      disc(g,steel,k*.671,.169,.037,.058,.042,half);
      disc(g,black,k*.671,.169,.060,.030,.009,half);
      for(let j=0;j<10;j++)disc(g,dark,k*.671+.045*Math.sin(tau*j/10),.169+.045*Math.cos(tau*j/10),.059,.006,.004,half);
    }
  }
  box(g,dark,-.202,.022,-.174,.418,.044,.351,.006);
  box(g,steel,-.202,.052,-.149,.412,.018,.296,.004);
  const z=-.071,y=.105,X=-.189,A=-.049;
  const plate=(x,label)=>{
    box(g,navy,x,.075,z,.129,.028,.124,.003);
    box(g,steel,x,.097,z,.119,.016,.106,.001);
    box(g,black,x,.104,z,.104,.002,.084);
    for(const k of [-1,1])for(const j of [-1,1])
      bolt(h,g,x+.053*k,.105,z+.046*j,.003,0);
    text(g,label,x,.025,.002,.114,.029);
  };
  if(!optical){
    plate(-.331,'CARRIER');
    api.slot(g,'socket','Ceramic package',-.331,y,z);
  }
  plate(X,'ATTACH');plate(A,'DIE');
  for(const k of [-1,1]){
    box(g,amber,X+k*.057,.110,z,.005,.010,.032);
    box(g,amber,X,.110,z+.044*k,.046,.010,.004);
  }
  const pkg=api.slot(g,id,'Package stage',X,y,z);
  const chuck=joint(g,'Die stage',A,y,z);
  disc(chuck,dark,0,.0005,0,.043,.001);
  ring(chuck,steel,0,.001,0,.039,.0006);
  box(chuck,amber,-.031,.001,-.024,.006,.0004,.003);
  const die=api.slot(g,optical?'chip05':'chip04','Singulated die',A,y+.001,z);

  // Camera with a concentric illuminator and a manual focus wheel.
  const camX=optical?-.333:-.277;
  box(g,navy,camX,.203,-.292,.069,.284,.078,.007);
  box(g,steel,camX,.343,-.241,.089,.046,.19,.005);
  for(let k of [-1,1]){
    disc(g,black,camX+k*.054,.343,-.212,.024,.032,0,0,half);
    disc(g,amber,camX+k*.070,.343,-.212,.018,.003,0,0,half);
  }
  const scope=joint(g,'Optics',camX,.343,-.156);
  scope.rotation.x=-.227;scope.rotation.z=.30;
  box(scope,enamel,0,.044,0,.065,.094,.063,.006);
  disc(scope,black,0,-.025,0,.026,.052);
  disc(scope,steel,0,-.056,0,.023,.012);
  disc(scope,black,0,-.067,0,.019,.017);
  ring(scope,amber,0,-.074,0,.022,.002);
  pipe(g,black,.006,[[camX,.43,-.156],[camX-.048,.47,-.227],[camX,.325,-.320]]);
  text(g,id+'   /   '+(optical?'VISION':'PIVOT'),camX,.383,-.122,.065,.021);

  // A constant-radius placement arc on the tabletop machine and an
  // orthogonal pair of crossed linear slides on the automated model.
  const center=(A+X)/2,radius=Math.SQRT2*(A-X)/2,depth=z-(A-X)/2;
  const arm=joint(g,optical?'Linear feed':'Rotary feed',center,.229,depth);
  const shoe=joint(arm,'Plunger guide',0,0,radius);
  if(optical){
    box(g,navy,-.104,.198,-.300,.219,.312,.08,.006);
    for(const k of [-1,1])disc(g,steel,-.126,.229+.026*k,-.22,.009,.308,0,0,half);
    box(arm,steel,0,0,-.081,.066,.085,.049,.006);
    for(const k of [-1,1])disc(shoe,steel,k*.02,0,-.080,.006,.216,half);
    box(shoe,enamel,0,0,0,.066,.053,.048,.005);
  }else{
    disc(g,steel,center,.137,depth,.033,.164);
    disc(g,black,center,.218,depth,.038,.029);
    disc(arm,amber,0,.008,0,.032,.018);
    disc(arm,steel,0,.022,0,.025,.016);
    box(arm,navy,0,0,radius*.50,.041,.026,radius,.006);
    box(arm,steel,0,.014,radius*.5,.017,.003,radius*.8,.001);
  }
  disc(shoe,blue,0,0,0,.027,.035);
  disc(shoe,steel,0,-.026,0,.018,.018);
  const lift=joint(shoe,'Vacuum collet');
  disc(lift,steel,0,.071,0,.010,.118);
  disc(lift,black,0,.008,0,.013,.016);
  disc(lift,amber,0,.021,0,.014,.006);
  disc(lift,navy,0,.135,0,.020,.026);
  h.flush();
  return (s,held)=>{
    const p=s.assembly,t=p.tools[id];
    const loaded=s.locations.pkg===id&&!held.includes('pkg')&&s.locations.die===(optical?'chip05':'chip04')&&!held.includes('die');
    display(t,null,p,loaded||p.attached&&s.locations.pkg===id&&!held.includes('pkg'));
    const u=t.running?t.progress:0;
    const approach=ease(ramp(u,0,.14)),retract=ease(ramp(u,.85,1));
    const a=ease(ramp(u,.315,.67));
    const drop=ease(ramp(u,.12,.21))*ease(ramp(u,.34,.23));
    const place=ease(ramp(u,.63,.74))*ease(ramp(u,.88,.79));
    const horizontal=ease(ramp(u,.005,.14))-retract;
    const dx=t.x*.00025*(1-a+retract),dz=-t.y*.00025*(1-a+retract);
    const headY=y+.004+.062*(1-drop-place)+.001*drop+.010*place;
    if(optical){
      arm.position.x=A+(X-A)*(a-retract)+dx;
      shoe.position.z=z-depth+dz-.084*(1-horizontal);
    }else{
      arm.rotation.y=(1-2*a)*Math.PI*.25+1.55*(1-approach)+retract*(1.55+half);
      // Compensate a small lateral trim with the optical stage carriage.
      arm.position.x=center+dx;arm.position.z=depth+dz;
    }
    lift.position.y=headY-.229;
    const moving=u>=.21&&u<.75;
    const x=optical?arm.position.x:arm.position.x+Math.sin(arm.rotation.y)*radius;
    const zz=optical?depth+shoe.position.z:arm.position.z+Math.cos(arm.rotation.y)*radius;
    chuck.position.set(A+t.x*.00025,y,z-t.y*.00025);
    chuck.rotation.y=die.rotation.y=-half*t.turn;
    die.position.set(moving?x:u>=.75?X:chuck.position.x,moving?headY-.004:u>=.75?y+.010:y+.001,moving?zz:u>=.75?z:chuck.position.z);
    die.userData.busy=pkg.userData.busy=t.running;
  };
}
export function die(api){
  const stages=[saw(api),attach(api,'08-04'),attach(api,'08-05')];
  return (s,held=[],dt=.016)=>{for(const draw of stages)draw(s,held,dt);};
}
