// SI coordinates, +Z faces the operator. The two fixtures use the dimensions in
// public/equipment/{16-11/build-model.py,03-03/model-source.json}. The twin nests,
// flip loader and transparent inspection door are original virtual accessories.
import * as T from 'three';
import {support} from '../instrument-chassis.js';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';

const half=Math.PI/2, top=-half, tau=Math.PI*2;
const cream='#fff6db',mint='#88e2c9',ink='#112f31',gold='#ffbf76',quiet='#aacac5';
const sat=t=>Math.max(0,Math.min(1,t));
const ease=t=>sat(t)**2*(3-2*sat(t));
const approach=(v,target,rate)=>v+Math.max(-rate,Math.min(rate,target-v));

function lcd(canvas,draw) {
  const c=canvas.getContext('2d');
  function text(value,x,y,size,color=cream,width=710,align='left'){
    c.font='bold '+size+'px Arial, sans-serif';
    c.textBaseline='middle';c.textAlign=align;c.fillStyle=color;c.fillText(value,x,y,width);
  }
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h);}
  rect(0,0,768,432,ink);
  rect(0,0,768,70,cream);
  rect(0,354,768,78,'#204441');
  draw(text,rect);
  canvas.refresh();
}

// A soft-ended wafer tweezer. The lower leaf supports the underside and the
// upper pad grips the edge exclusion band clear of the central witness strip.
function tweezers(h,p) {
  const {box,steel,dark,green}=h;
  const t=joint(p,'Wafer tweezers',0,.0025,.041);
  for(const sign of [-1,1]) {
    box(t,steel,0,.032+sign*.004,.107,.016,.002,.078,.0008,-.27+sign*.090);
    box(t,steel,0,.013+sign*.006,.043,.013,.002,.058,.0006,-.32);
    box(t,steel,0,.003+sign*.005,.005,.017,.002,.022,.0005,-.25);
    box(t,dark,0,sign*.0036,-.001,.019,.002,.013,.0005);
    for(let j=0;j<13;j++) {
      box(t,dark,0,.023+sign*.008+j*(.00105-sign*.00036),.078+j*.004,.015,.0006,.001);
    }
  }
  box(t,green,0,.042,.146,.019,.008,.015,.002,-.26);
  return t;
}

// Truncate a circular 100 mm carrier at the keyed flat. Clip the coating at
// x=-18 mm so the visible edge is the same datum used in the measurement model.
function outline(radius,cut,side=0) {
  let pts=[];
  for(let i=0;i<96;i++)pts.push(new T.Vector2(radius*Math.cos(i*tau/96),radius*Math.sin(i*tau/96)));
  function clip(distance){
    const next=[];
    for(let i=0;i<pts.length;i++) {
      const a=pts[i],b=pts[(i+1)%pts.length],da=distance(a),db=distance(b);
      if(da>=0)next.push(a);
      if((da<0)!==(db<0))next.push(a.clone().lerp(b,da/(da-db)));
    }
    pts=next;
  }
  clip(p=>p.y+cut);
  if(side)clip(p=>side*(p.x+.018));
  return new T.Shape(pts);
}

export function coupon(id) {
  const ref=id==='reference', h=hardware();
  const group=joint(null,ref?'Reference carrier':'Witness carrier');
  const {text,box,steel}=h;
  function layer(name,r,flat,y,depth,material,side=0){
    const shape=outline(r,flat,side);
    const geom=depth?new T.ExtrudeGeometry(shape,{depth,bevelEnabled:false}):new T.ShapeGeometry(shape);
    const mesh=new T.Mesh(geom,material);
    mesh.name=name;
    mesh.position.y=y;mesh.rotation.x=top;group.add(mesh);
    return mesh;
  }
  layer('Keyed underplate',.050,.045,0,.00445,steel);
  const silicon=paint('Silicon',0x37516b,.60,.16);
  layer('Masked silicon',.049,.044,.00445,.00055,silicon,-1);
  const face=layer('Exposed silicon',.049,.044,.00445,.00055,silicon,1);
  // Substitute the exposed top surface after a deposition. Coplanar decals
  // would shimmer against silicon at the precision of a headset depth buffer.
  const film=layer('Conductive film',.049,.044,.005,0,paint('Film',0xd7bf83,.72,.22),1);
  face.geometry.clearGroups();
  // Replace the upper cap once with the separate clipped display plane.
  const pos=face.geometry.attributes.position,normal=face.geometry.attributes.normal;
  const keep=[];
  for(let i=0;i<pos.count;i+=3)if(normal.getZ(i)<.99)keep.push(i,i+1,i+2);
  face.geometry.setIndex(keep);
  const bare=layer('Bare surface',.049,.044,.005,0,silicon,1);
  const trench=joint(group,'Isolated witness strip');
  for(const sign of [-1,1]){
    box(trench,silicon,0,.00513,.012+sign*.0015,.022,.00012,.001);
    box(trench,silicon,sign*.0105,.00513,.012,.001,.00012,.002);
  }
  const badge=ref?'#175e6c':'#a84e27';
  text(group,ref?'REF':'C–01',0,.00575,-.032,.035,.011,top,badge);
  for(const x of [-.018,.018])for(const z of [-.021,.021]) {
    box(group,steel,x,.00550,z,.004,.00009,.00055);
    box(group,steel,x,.00550,z,.00055,.00009,.004);
  }
  const grip=tweezers(h,group);
  grip.visible=false;
  h.flush();
  return {group,update(s,isHeld){
    film.visible=s.coupons[id].nm>0;
    bare.visible=!film.visible;trench.visible=film.visible;
    grip.visible=!!isHeld;
  }};
}

function seatRing(h,root,x,y,z,color) {
  const {disc,ring,dark,steel,box}=h;
  disc(root,dark,x,y-.010,z,.071,.018);
  disc(root,steel,x,y-.005,z,.067,.007);
  disc(root,dark,x,y-.001,z,.052,.002);
  ring(root,color,x,y+.0008,z,.057,.003);
  for(const a of [-2.22,-.84,.84,2.22]){
    const X=x+.063*Math.sin(a),Z=z+.063*Math.cos(a);
    disc(root,dark,X,y-.0004,Z,.0028,.003);
    box(root,steel,X,y+.0012,Z,.0035,.0005,.00055);
  }
  for(const sign of [-1,1]){
    box(root,color,x+sign*.016,y+.0015,z+.048,.007,.003,.003);
    disc(root,steel,x+sign*.052,y+.001,z,.0018,.004);
  }
}

function rack(api) {
  const root=api.stations['16-11'],h=hardware();
  const {box,disc,ring,dark,green,steel,enamel,amber,text}=h;
  const liner=paint('Anti-static liner',0x547578,.08,.64);
  const feet=paint('Conductive elastomer',0x24312f,.05,.67);
  // Preserve the 680 × 450 mm work surface. Both hands can reach either nest.
  for(const x of [-.291,.291])for(const z of [-.177,.177])disc(root,feet,x,.004,z,.022,.008);
  box(root,steel,0,.014,0,.68,.012,.45,.005);
  box(root,liner,0,.021,.015,.652,.0025,.384,.001);
  for(const sign of [-1,1]){
    const x=sign*.09, left=sign<0, color=left?green:amber, letter=left?'A':'B';
    box(root,enamel,x,.032,.097,.173,.022,.209,.007);
    seatRing(h,root,x,.059,.106,color);
    api.slot(root,left?'rackA':'rackB','Nest '+letter+' · 100 mm',x,.059,.106);
    text(root,letter+'    /    100 mm',x,.0433,.187,.133,.021,top,left?'#11605b':'#935126');
    for(const dx of [-.072,.072])for(const z of [.009,.186])disc(root,steel,x+dx,.0435,z,.004,.001);
    // Color-coded cassette fingers and a rear beam supporting the readout.
    box(root,dark,sign*.118,.094,-.172,.024,.14,.026,.003);
    box(root,steel,sign*.118,.032,-.172,.071,.024,.084,.003);
    const X=sign*.255;
    box(root,color,X,.028,-.117,.131,.011,.134,.004);
    for(const k of [-1,1]){
      box(root,color,X+k*.058,.074,-.117,.013,.096,.126,.004);
      for(let j=0;j<5;j++)box(root,enamel,X+k*.053,.043+j*.017,-.117,.015,.003,.120,.001);
    }
    box(root,color,X,.075,-.178,.113,.089,.011,.002);
    for(let j=0;j<7;j++)box(root,dark,X,.045+j*.01,-.171,.087,.006,.002);
  }
  box(root,steel,0,.153,-.172,.298,.035,.028,.006);
  const face=joint(root,'Carrier log',0,.233,-.067);face.rotation.x=-.54;
  box(face,dark,0,0,-.015,.388,.227,.029,.009);
  box(face,steel,0,0,-.031,.323,.188,.009,.004);
  const canvas=api.screen(face,'Carrier log',0,0,.0005,.364,.364*9/16);
  // A parked 75 mm fit gauge and separate spring tools.
  disc(root,steel,-.25,.032,.072,.046,.018);
  disc(root,dark,-.25,.042,.072,.0375,.002);
  ring(root,amber,-.25,.043,.072,.0395,.003);
  api.slot(root,'small','75 mm fit gauge',-.25,.043,.072);
  text(root,'75 mm   /   GAUGE',-.25,.0227,.153,.126,.019,top,'#463e33');
  for(const x of [.228,.289]){
    box(root,dark,x,.027,.086,.038,.009,.21,.004);
    for(const z of [.037,.158])box(root,liner,x,.034,z,.041,.006,.021,.002);
  }
  const tools=[.228,.289].map(x=>{
    const p=joint(root,'Tool recess',x,.055,-.023);
    p.rotation.x=.247;
    tweezers(h,p);
    return p;
  });
  text(root,'16–11   /   SAMPLE HANDLING',0,.0205,-.208,.286,.024,top);
  h.flush();
  let last='';
  return (s,held)=>{
    const a=s.coupons.reference,b=s.coupons.blank;
    const k=[a.revision,b.revision,...held,s.locations.reference,s.locations.blank].join('|');
    if(k===last)return;
    last=k;
    tools[0].visible=!held.includes('reference');tools[1].visible=!held.includes('blank');
    const places={rackA:'Nest A',rackB:'Nest B',chamber:'Chamber',stylus:'Stylus',probe:'Probe'};
    lcd(canvas,(t,r)=>{
      t('16–11     /     CARRIER LOG',22,36,32,ink);
      t('100 mm',745,36,31,ink,210,'right');
      for(const [j,item] of [a,b].entries()){
        const y=133+j*132;
        t(item.tag,24,y,51,j?gold:mint,163);
        t(held.includes(item.id)?'In hand':places[s.locations[item.id]]??'Away',215,y,42,cream,237);
        t(j?item.nm>0?'Coated':'Blank':'100 nm ref',745,y,40,quiet,249,'right');
      }
      r(24,198,720,2,'#49706e');
      t(held.includes('blank')?'Carry C–01 to the open chamber':held.includes('reference')?'REF is a check standard for the stylus':b.nm>0?'Check C–01 against REF at the stylus':s.locations.blank==='chamber'?'C–01 is in the sputter chamber':'Grip C–01 to lift with tweezers',24,394,34,gold);
    });
  };
}

function pvd(api) {
  const root=api.stations['03-03'],h=hardware();
  const {box,turn,disc,ring,text,dark,steel,enamel,blue,green,amber}=h;
  const gasket=paint('Seal',0x13212b,.08,.57);
  const nickel=paint('Chamber lining',0x93a8af,.55,.32,{emissive:0x19252a});
  const recess=paint('Rack trim',0x566b75,.34,.36);
  const pulse=new T.MeshBasicMaterial({
    name:'Window discharge',color:0x9a88ff,transparent:true,opacity:.75,
    depthWrite:false,blending:T.AdditiveBlending,vertexColors:true,side:T.DoubleSide
  });
  const plum=paint('Target sheath',0x7d7f95,.38,.27);
  const red=paint('Reset',0xb23b2d,.17,.35);
  const lamp=paint('Cycle indicator',0x198776,.14,.30);
  const goldTarget=paint('Witness source',0xc7a268,.54,.36);
  const glow=paint('Source discharge',0x745cb0,.10,.37);
  const cx=-.28;
  function fastener(parent,x,y,z,r=.005){
    disc(parent,steel,x,y,z,r,.004,half);
    box(parent,dark,x,y,z+.0021,r*1.17,r*.26,.0003);
  }
  // PVD 75 enclosed form, nominal 1194 × 1905 × 889 mm.
  const base=support(api,'03-03',root,0,0,'film');
  box(base,dark,0,.050,0,1.194,.100,.889,.009);
  box(root,enamel,0,1.855,0,1.194,.100,.889,.012);
  box(root,recess,0,1.01,-.431,1.17,1.68,.027);
  for(const x of [-.585,.025,.585])box(root,enamel,x,.953,0,.024,1.704,.889,.005);
  box(root,dark,cx,.407,0,.565,.61,.874);
  box(root,dark,.305,.951,0,.529,1.693,.874);
  for(const x of [cx,.306]){
    box(base,enamel,x,.401,.434,x<0?.572:.533,.591,.024,.005);
    for(let j=0;j<10;j++) {
      box(base,recess,x,.19+j*.022,.446,.365,.011,.002);
      box(base,steel,x,.196+j*.022,.448,.366,.003,.006);
    }
    box(base,dark,x-.204,.55,.453,.023,.132,.022,.008);
    for(const k of [-1,1]){
      fastener(base,x+k*.225,.66,.448,.008);
      fastener(base,x+k*.225,.135,.448,.008);
    }
  }
  box(root,dark,cx,1.230,-.18,.577,1.137,.510);
  box(root,enamel,cx,1.697,.267,.578,.210,.355,.004);
  box(root,enamel,cx,.801,.267,.578,.204,.355,.004);
  for(const s of [-1,1]){
    box(root,enamel,cx+s*.242,1.247,.276,.095,.688,.334,.005);
    box(root,nickel,cx+s*.185,1.24,.274,.014,.629,.334);
    box(root,nickel,cx,1.24+s*.316,.274,.37,.022,.334);
    box(root,recess,cx+s*.193,1.24,.445,.024,.664,.013);
    box(root,recess,cx,1.24+s*.322,.445,.386,.031,.013);
    for(let j=0;j<8;j++)fastener(root,cx+s*.193,.956+j*.081,.453);
  }
  box(root,nickel,cx,1.24,.078,.356,.610,.011);
  text(root,'PVD  75      /      RF   +   DC',cx,1.704,.4457,.418,.055,0,'#d9ded8','#244e75');
  box(root,blue,0,1.814,.446,1.186,.012,.003);
  text(root,'03–03      /      WITNESS  FILM',.308,1.861,.446,.43,.045,0,'#d9ded8','#244e75');
  // Front chamber controls. Pin bosses and clamp bolts are integral to the
  // movable inspection door. Inner grips can be reached from the front aisle.
  const door=joint(root,'Inspection door',-.521,1.242,.481);
  const frame=joint(door,'Observation port',.241,0,0);
  frame.rotation.x=half;
  h.port(frame,enamel,0,0,0,.475,.724,.132);
  disc(door,paint('Sight glass',0x94c5d3,.14,.19,{transparent:true,opacity:.18,depthWrite:false}),.241,0,0,.132,.008,half);
  for(const sign of [-1,1]){
    ring(door,recess,.241,0,sign*.010,.152,.024,0);
    ring(door,steel,.241,0,sign*.019,.144,.012,0);
    for(let j=0;j<12;j++){
      const a=tau*j/12;
      disc(door,gasket,.241+.153*Math.cos(a),.153*Math.sin(a),sign*.034,.006,.004,half);
    }
    box(door,enamel,.241,sign*.34,-.004,.477,.044,.031,.005);
    box(door,enamel,sign<0?.024:.456,0,-.004,.044,.652,.031,.006);
    box(root,dark,-.53,1.242+sign*.254,.456,.046,.104,.027,.008);
    disc(door,steel,0,sign*.254,0,.017,.113);
    disc(door,dark,0,sign*.254,0,.018,.009);
    for(const dy of [-.085,.085])box(door,recess,.443,dy,sign*.030,.034,.035,.066,.006);
    disc(door,blue,.443,0,sign*.061,.017,.173);
  }
  api.control(door,'door','Chamber handle',.443,0,0,.079,.227,.165,'lever');
  text(door,'PULL',.443,.151,.019,.064,.032,0,'#204e80');
  const grip=joint(door,'Inner release',.174,-.231,-.049);
  grip.rotation.y=Math.PI;
  for(const dx of [-.087,.087])box(grip,steel,dx,0,-.021,.023,.026,.050,.004);
  box(grip,blue,0,0,0,.205,.051,.030,.010);
  text(grip,'CLOSE',0,0,.016,.171,.035,0,'#204e80');
  api.control(grip,'door','Close chamber',0,0,0,.223,.084,.066,'lever');
  text(door,'INSPECTION  PORT',.241,.255,.015,.312,.033,0,'#d9ded8','#244e75');

  // Three assumed 76.2 mm targets. The rotating chuck flips to face the
  // sources only after the load carriage retracts into the chamber.
  const z=.265;
  // A transparent optical witness makes the open-shutter state visible through
  // the viewport even when the operator's eye is above the rotating platen.
  const discharge=joint(root,'Simulated glow',cx,1.04,z+.09);
  const plume=new T.LatheGeometry([[.038,0],[.045,.032],[.054,.105],[.061,.138],[.072,.188]].map(p=>new T.Vector2(...p)),32);
  const opacity=[];
  for(let i=0;i<plume.attributes.position.count;i++){
    const y=plume.attributes.position.getY(i);
    opacity.push(1,1,1,Math.max(0,1-y/.188)**2);
  }
  plume.setAttribute('color',new T.Float32BufferAttribute(opacity,4));
  discharge.add(new T.Mesh(plume,pulse));
  ring(discharge,glow,0,.006,0,.037,.003);
  for(let i=0;i<3;i++){
    const a=tau*i/3;
    const x=cx+.090*Math.sin(a),Z=z+.090*Math.cos(a);
    disc(root,dark,x,.958,Z,.043,.044);
    turn(root,steel,x,1.004,Z,[[.049,-.028],[.052,-.026],[.052,.015],[.049,.018],[.045,.024],[.038,.026],[.038,.023]]);
    ring(root,glow,x,1.029,Z,.041,.002);
    disc(root,i===0?goldTarget:plum,x,1.028,Z,.0381,.008);
    ring(root,steel,x,1.034,Z,.037,.0015);
  }
  const shutter=joint(root,'Source shutter',cx-.115,1.058,z+.088);
  disc(shutter,steel,0,-.061,0,.011,.122);
  box(shutter,nickel,.061,0,0,.125,.008,.027);
  disc(shutter,steel,.115,0,0,.056,.009);
  ring(shutter,dark,.115,.005,0,.046,.002);
  for(const side of [-1,1]){
    disc(root,recess,cx+side*.145,1.222,z,.015,.563);
    for(let j=0;j<12;j++)ring(root,steel,cx+side*.145,1.42-j*.026,z,.015,.002);
    box(root,steel,cx+side*.148,1.471,z,.04,.069,.11,.004);
  }
  const ram=joint(root,'Spindle coupling');
  disc(root,dark,cx,1.501,z,.062,.085);
  disc(ram,steel,cx,1.448,z,.021,.045);
  for(let i=0;i<6;i++)ring(ram,recess,cx,1.427+i*.006,z,.030,.0023);
  const loader=joint(root,'Linear loader',cx,1.18,.520);
  const guides=joint(root,'Rail guides',cx,1.18,z);
  for(const k of [-1,1]){
    // Telescoping rails retain overlap throughout the 255 mm travel.
    box(guides,recess,k*.131,0,.050,.021,.038,.20,.004);
    box(loader,nickel,k*.119,0,-.068,.018,.023,.17,.003);
    disc(loader,dark,k*.110,0,0,.014,.019,0,0,half);
  }
  const flip=joint(loader,'Inversion yoke');
  disc(flip,steel,0,0,0,.009,.238,0,0,half);
  const chuck=joint(flip,'Wafer spindle');
  disc(chuck,steel,0,0,0,.105,.024);
  ring(chuck,dark,0,.012,0,.084,.002);
  seatRing(h,chuck,0,.023,0,green);
  for(let j=0;j<8;j++){
    const a=tau*j/8;
    disc(chuck,recess,.094*Math.sin(a),.012,.094*Math.cos(a),.004,.002);
  }
  for(const sign of [-1,1])box(chuck,amber,sign*.080,.017,0,.030,.010,.015,.002);
  const seat=api.slot(chuck,'chamber','Sputter chuck · C–01',0,.023,0);
  text(chuck,'C–01',0,.0128,.080,.057,.019,top);
  text(root,'MOTORISED    /    100 mm',cx,.816,.446,.393,.038,0,'#d9ded8','#244e75');

  // Panel datum and monitor centre from the existing model. A dedicated
  // duration dial and tactile start and cancel buttons replace the keyboard.
  box(root,enamel,.306,1.25,.415,.527,1.085,.057,.006);
  box(root,dark,.306,1.415,.451,.496,.338,.022,.008);
  box(root,recess,.306,1.43,.466,.464,.288,.041,.009);
  box(root,gasket,.306,1.43,.489,.447,.263,.008,.004);
  const display=api.screen(root,'Witness monitor',.306,1.43,.494,.429,.429*9/16);
  box(root,recess,.306,1.079,.453,.494,.295,.029,.005);
  box(root,dark,.306,1.079,.471,.478,.279,.009,.005);
  for(const dx of [-.229,.229])for(const dy of [-.13,.13])fastener(root,.306+dx,1.079+dy,.4765);
  text(root,'SECONDS',.186,.989,.477,.161,.028,0,'#152d39');
  const knob=joint(root,'Duration selector',.185,1.088,.487);
  disc(root,steel,.185,1.088,.482,.067,.010,half);
  disc(knob,gasket,0,0,.02,.051,.048,half);
  disc(knob,recess,0,0,.045,.045,.006,half);
  disc(knob,steel,0,0,.049,.035,.004,half);
  box(knob,amber,0,.031,.052,.007,.036,.003);
  for(let j=0;j<30;j++){
    const a=tau*j/30;
    disc(knob,dark,.050*Math.sin(a),.050*Math.cos(a),.019,.003,.041,half);
  }
  for(let i=0;i<4;i++){
    const a=(i-1.5)*1.1;
    text(root,String(10+i*10),.185+.087*Math.sin(a),1.088+.087*Math.cos(a),.478,.040,.029,0,'#152d39');
  }
  api.control(knob,'duration','Run duration',0,0,.021,.125,.124,.066,'dial');
  const buttons=['deposit','abort'].map((id,i)=>{
    const x=.405,y=i?1.023:1.139;
    const p=joint(root,'Signal button',x,y,.49);
    box(root,steel,x,y,.484,.193,.091,.016,.006);
    box(p,i?red:green,0,0,.007,.176,.075,.029,.011);
    text(p,i?'ABORT':'RUN',0,0,.022,.137,.044,0,i?'#a73528':'#17665b');
    api.control(p,id,i?'Abort cycle':'Run coating',0,0,.009,.194,.098,.045);
    return p;
  });
  disc(root,lamp,.307,1.14,.49,.008,.008,half);
  box(root,gasket,.306,.822,.447,.48,.118,.009,.006);
  for(let i=0;i<27;i++)box(root,recess,.098+i*.016,.822,.454,.007,.088,.009);
  text(root,'SYNTHETIC    /    5×  CLOCK',.306,1.680,.445,.405,.046,0,'#d9ded8','#244e75');
  h.flush();

  let position,detent,previous,last='',press=0,which=0;
  const draw=(d,c,ready)=>{
    const completion=Math.floor(d.progress*100);
    const key=[d.open,d.running,c?.revision,d.seconds,completion,ready].join('|');
    if(last===key)return;
    last=key;
    lcd(display,(t,r)=>{
      const hint=!ready?'Loader moving':d.running?'Locked   ·   ABORT cancels this run':
        !c?(d.open?'Seat C–01 on the round chuck':'Pull the blue handle to load'):
        d.open?(c.nm?'Take C–01 to the stylus':'Pull the inner blue bar to close'):
        d.progress===1?'Open the door and lift C–01':'Turn the dial and press RUN';
      t('03–03    /    WITNESS SOURCE',22,36,30,ink,455);
      t(c?'C–01   /   R'+c.revision:'EMPTY',744,36,30,ink,245,'right');
      t(d.seconds+' s',24,137,69,mint,220);
      t(!ready?'TRANSFER':d.running?'RUNNING':d.open?'OPEN':d.progress===1?'COMPLETE':'CLOSED',744,137,45,cream,416,'right');
      r(24,208,720,30,'#375458');
      r(24,208,720*d.progress,30,mint);
      for(let i=0;i<11;i++)r(24+i*72,238,2,10,quiet);
      t('SIM   /   '+d.rate+' nm/s',24,294,33,quiet,424);
      t(completion+'%',744,294,45,cream,250,'right');
      t(hint,24,393,33,gold);
    });
  };
  return (s,held,dt)=>{
    const d=s.deposition, has=s.locations.blank==='chamber'&&!held.includes('blank');
    const travel=d.running?0:sat(Math.abs(api.travel?.('door')??0));
    const to=d.open?1:0;
    // Leave the chamber clear until the door has moved, then extend the tray.
    // During a pull show the finger displacement even before the latch trips.
    const target=d.open?1-.26*travel:.27*travel;
    position=approach(position??to,target,dt*(travel?6:1.8));
    const ready=Math.abs(position-to)<.001;
    seat.userData.busy=!ready;
    const lift=ease((position-.30)/.24),advance=ease((position-.54)/.37);
    door.rotation.y=-.84*ease(position/.30)-.64*ease((position-.55)/.45);
    loader.position.set(cx,1.414-.234*lift,z+(.520-z)*advance);
    guides.position.y=loader.position.y;
    ram.position.y=.04*ease(lift/.12);
    flip.rotation.x=Math.PI*(1-lift);
    chuck.rotation.y=d.angle;
    shutter.rotation.y=approach(shutter.rotation.y,d.shutter?1.36:0,10*dt);
    glow.emissive.setHex(d.running?0x774dff:0x11071a);
    discharge.visible=d.running;
    pulse.opacity=.47+.044*Math.sin(d.angle*4);
    lamp.emissive.setHex(d.running?0x10ffb0:0x021914);
    const angle=-(d.seconds/10-2.5)*1.1;
    detent=approach(detent??angle,angle,16*dt);
    knob.rotation.z=detent;
    if(previous!==undefined&&previous!==d.running&&(d.running||d.progress===0)){
      which=d.running?0:1;press=.145;
    }
    previous=d.running;
    for(let j=0;j<2;j++)buttons[j].position.z=.49-(which===j&&press>0?.012:0);
    press=Math.max(0,press-dt);
    draw(d,has?s.coupons.blank:null,ready);
  };
}

export function fabrication(api) {
  const updateRack=rack(api),updateSource=pvd(api);
  return (s,held=[],dt=.02)=>{
    updateRack(s,held);
    updateSource(s,held,dt);
  };
}
