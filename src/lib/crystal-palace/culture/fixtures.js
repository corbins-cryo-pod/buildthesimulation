import { joint, paint, hardware, loadShell } from './fixtures-geometry.js';
import { coldStore, centrifuge } from './fixtures-rotor.js';

const tilt=-Math.PI/18, top=-Math.PI/2;
const motion=(a,b)=>Math.max(0,Math.min(1,a*b));

// Native chamber, rail angle and tray datum from public/equipment/07-01/model-source.py.
// Rack, mixing pad, warming block and supply labels are virtual accessories.
function cabinet(root, h, cancelled) {
  const {box,disc,ring,turn,text,bezel,slot,control,enamel,steel,blue,dark,green,amber,glass}=h;
  const shell=joint(root,'Proxy housing');
  const sash=joint(root,'SashAssembly'), weight=joint(root,'Counterweight');
  const pane=joint(sash,'Proxy housing');
  const liner=paint('Illuminated work deck',0xb8c6c8,.47,.38,{emissive:0xa7c9d5});
  const lamp=paint('Task light',0xe7f7f5,.07,.27,{emissive:0xe3ffff});
  const thermal=paint('Block status',0x709ab4,.12,.37,{emissive:0x2878a1});
  box(shell,enamel,0,.047,0,1.297,.094,.8,.008);
  box(shell,liner,0,.100,.038,1.20,.010,.63);
  box(shell,liner,0,.50,-.313,1.20,.8,.075);
  for(const x of [-.625,.625]) {
    box(shell,enamel,x,.784,-.094,.05,1.568,.61);
    box(shell,blue,x,.435,.322,.05,.85,.018,.005,tilt);
  }
  box(shell,enamel,0,1.202,-.134,1.297,.724,.524,.012);
  box(shell,enamel,0,1.204,.19,1.294,.714,.045,.005,tilt);
  box(shell,enamel,0,.745,.274,1.26,.208,.05,.006,tilt);
  box(shell,blue,0,.851,.251,1.286,.014,.015);
  box(pane,glass,0,.31,-.055,1.20,.627,.005,0,tilt);
  const ready=loadShell('/equipment/07-01/cabinet.glb',shell,
    {SashAssembly:sash,Counterweight:weight},['SealedSample'],n=>{
      if(n.name==='ChamberLamp') return lamp;
      if(/^(Removable|Rear_liner|.*stainless_liner|Front_intake_perforations$)/.test(n.name)) return liner;
      if(n.material.transparent) return glass;
    },cancelled);

  // The glass moves clear of tall items. Controls follow the lower rail.
  box(sash,dark,0,.013,.005,1.188,.022,.013,.005,tilt);
  for(const x of [-.284,.284]) {
    box(sash,steel,x,.03,.02,.161,.018,.033,.006,tilt);
    box(sash,dark,x,.03,.039,.142,.021,.012,.005,tilt);
  }
  box(sash,blue,0,.017,.015,.160,.041,.014,.006,tilt);
  text(sash,'↕   SASH',0,.017,.023,.143,.029,tilt,'#21568a');
  control(sash,'sash','Slide sash',0,.024,.015,1.19,.068,.068);
  bezel(root,0,1.05,.265,.67,tilt);
  box(root,lamp,0,.625,.196,1.056,.016,.056,.006);
  // The original front-return panels share a plane. A proud trim covers
  // the seam, keeping the intake edge stable at changing camera distances.
  box(root,dark,0,.050,.400,1.2,.067,.005,.002);
  box(root,steel,0,.053,.404,1.169,.045,.005,.002);
  for(let i=0;i<72;i++) box(root,dark,(i-35.5)*.016,.053,.407,.007,.027,.002);
  box(root,dark,.399,.742,.308,.282,.087,.033,.011,tilt);
  box(root,green,.414,.742,.330,.215,.061,.026,.007,tilt);
  text(root,'WORK LIGHT',.414,.742,.344,.185,.041,tilt,'#186a64');
  disc(root,lamp,.287,.743,.33,.008,.016,Math.PI/2+tilt);
  control(root,'light','Cabinet light',.414,.742,.335,.253,.104,.065);
  text(root,'1300 SERIES  /  A2',-.404,.745,.321,.311,.040,tilt,'#cdd6da','#1f3e59');

  // Four clear front pads. The left pad has a rocker for mixing a vessel.
  box(root,dark,0,.108,.19,.794,.006,.17,.003);
  for(let i=0;i<4;i++){
    const x=-.30+i*.20;
    disc(root,steel,x,.113,.19,.078,.004);
    ring(root,i===0 ? amber : green,x,.115,.19,.077,.002);
    slot(root,'work'+(i+1),'Work pad '+(i+1),x,.116,.19);
    text(root,'0'+(i+1),x+.078,.112,.254,.024,.014,top);
  }
  box(root,dark,-.30,.112,.31,.133,.014,.058,.005);
  box(root,amber,-.30,.127,.31,.112,.018,.047,.007);
  text(root,'MIX',-.30,.1365,.31,.09,.038,top,'#cf914b','#242c30');
  control(root,'mix','Mix on pad 01',-.30,.127,.31,.143,.052,.070);

  box(root,steel,-.50,.143,.19,.159,.076,.16,.013);
  disc(root,dark,-.50,.182,.19,.048,.004);
  ring(root,thermal,-.50,.185,.19,.044,.005);
  turn(root,steel,-.50,.182,.19,[[.045,0],[.041,.011],[.031,.011],[.031,0]]);
  slot(root,'warm','Warming block',-.50,.184,.19);
  text(root,'THAW',-.50,.149,.271,.123,.034);
  box(root,thermal,-.50,.121,.271,.124,.006,.003);

  box(root,steel,-.15,.135,-.055,.455,.060,.153,.009);
  for(let i=0;i<3;i++) {
    const x=-.3+i*.15;
    disc(root,dark,x,.166,-.055,.057,.003);
    ring(root,blue,x,.169,-.055,.055,.004);
    slot(root,'b'+(i+1),'Media rack '+(i+1),x,.168,-.055);
  }
  text(root,'MEDIA  LIBRARY',-.15,.136,.0225,.289,.036);
  for(const [id,x] of [['spare',.157],['spare2',.34]]) {
    box(root,blue,x,.129,-.055,.172,.048,.16,.007);
    disc(root,enamel,x,.154,-.055,.072,.003);
    slot(root,id,'Dish reserve',x,.156,-.055);
    text(root,'DISH',x,.13,.026,.116,.026);
  }
  box(root,dark,.50,.112,-.055,.119,.014,.127,.005);
  slot(root,'bin','Waste dock',.50,.12,-.055);
  for(const [id,x,z,name] of [['tubeStand',-.50,-.055,'Tube stand'],['tool',.493,.19,'Pipette stand']]) {
    disc(root,dark,x,.115,z,.061,.02);
    turn(root,blue,x,.125,z,[[.054,0],[.041,.036],[.028,.036],[.028,0]]);
    slot(root,id,name,x,.125,z);
  }
  // Fork on an upright supports the parked pipette.
  box(root,steel,.493,.214,.133,.021,.199,.018,.004);
  for(const x of [.462,.524]) box(root,blue,x,.30,.17,.015,.017,.093,.003);
  box(root,blue,.493,.30,.134,.083,.021,.018,.004);
  text(root,'PIPETTE',.493,.107,.274,.13,.024,top);
  return {ready, update({sash:open,light,warming,thaw},dt){
    const y=.115+.439*motion(open,1);
    sash.position.y+=(y-sash.position.y)*motion(dt,9);
    sash.position.z=.380+Math.tan(tilt)*(sash.position.y-.105);
    weight.position.set(0,1.010+.308-sash.position.y,-.393);
    liner.emissiveIntensity=light ? .46 : .025;
    lamp.emissiveIntensity=light?2.5:.02;
    thermal.emissive.setHex(warming ? (thaw>=1 ? 0x32d796 : 0xf28533) : 0x134465);
  }};
}

// Preserve the native HERAcell hinge centres and shelf elevations. The inner
// seal follows the outer door with a delay, so their arcs never intersect.
function incubator(root,h,cancelled) {
  const {box,disc,ring,text,bezel,slot,control,enamel,steel,dark,green,glass}=h;
  const shell=joint(root,'Proxy housing');
  const door=joint(root,'OuterDoorPivot',.309,.465,.329);
  const inner=joint(root,'GlassDoorPivot',.253,.4545,.304);
  const skin=joint(door,'Proxy housing');
  const pane=joint(inner,'Proxy housing');
  const liner=paint('Chamber liner',0xb2bfbe,.5,.39,{emissive:0xe7cca2,emissiveIntensity:.25});
  for(const x of [-.278,.278]) box(shell,enamel,x,.467,0,.080,.865,.594,.005);
  box(shell,liner,0,.457,-.269,.478,.622,.054,.005);
  box(shell,enamel,0,.831,0,.637,.148,.606,.005);
  box(shell,enamel,0,.089,0,.637,.129,.606,.005);
  for(const y of [.225,.414,.603]) box(shell,steel,0,y-.003,.045,.423,.006,.465);
  box(skin,enamel,-.309,0,.011,.629,.870,.066,.012);
  box(skin,dark,-.309,.259,.051,.475,.124,.024,.006);
  box(pane,glass,-.253,0,0,.505,.643,.006);
  const ready=loadShell('/equipment/07-02/geometry/heracell-vios-160i.glb',shell,
    {OuterDoorPivot:door,GlassDoorPivot:inner},[],n=>{
      if(n.name.startsWith('Chamber') || n.name.startsWith('Shelf')) return liner;
      if(n.material.transparent) return glass;
    },cancelled);
  bezel(root,0,1.060,.222,.43);
  box(root,dark,0,.923,.171,.244,.045,.085,.005);
  box(door,dark,-.594,.245,.057,.060,.21,.036,.013);
  box(door,green,-.594,.245,.078,.051,.157,.012,.005);
  text(door,'PULL',-.594,.245,.085,.049,.019,0,'#166b66');
  text(door,'INCUBATE',-.179,.259,.068,.140,.052,0,'#0c2e38','#a7f4cc');
  text(door,'HERAcell   /   VIOS',-.31,.101,.045,.317,.041,0,'#e3e5de','#23343a');
  box(door,green,-.594,.246,-.036,.034,.167,.023,.006);
  control(door,'door','Incubator door',-.577,.244,.023,.117,.278,.161);
  // A second release sits on the exposed jamb. The main pull can leave
  // the camera's view as the operator looks into the opened chamber.
  const release=joint(root,'Inside door release',0,.814,.293);
  box(release,green,0,0,0,.214,.052,.012,.005);
  text(release,'CLOSE DOOR',0,0,.007,.193,.036,0,'#166b66');
  control(release,'door','Close incubator door',0,0,.003,.235,.075,.026);
  for(const [id,y] of [['upper',.603],['lower',.414]]) {
    disc(root,dark,0,y+.002,.191,.081,.004);
    ring(root,green,0,y+.004,.191,.078,.003);
    slot(root,id,id==='upper'?'Upper shelf':'Lower shelf',0,y+.005,.191);
    box(root,dark,0,y-.014,.277,.168,.029,.011,.004);
    text(root,id.toUpperCase(),0,y-.014,.283,.147,.024);
  }
  let position=0;
  return {ready, update(flags,dt){
    position+=(motion(flags.door,1)-position)*motion(dt,9);
    release.visible=flags.door>.75;
    door.rotation.y=1.65*motion(position,1.32);
    inner.rotation.y=1.48*motion(position-.24,1.32);
  }};
}

export function createFixtures() {
  const h=hardware();
  const stations={
    '07-01':joint(null,'07-01 · Culture cabinet'),
    '07-02':joint(null,'07-02 · Incubator'),
    '07-06':joint(null,'07-06 · Refrigerated centrifuge'),
    '07-13':joint(null,'07-13 · Cryogenic storage')
  };
  let disposed=false;
  const cancelled=()=>disposed;
  const a=cabinet(stations['07-01'],h,cancelled), b=incubator(stations['07-02'],h,cancelled);
  const c=centrifuge(stations['07-06'],h), d=coldStore(stations['07-13'],h);
  h.flush();
  const update=(flags,dt)=>{
    a.update(flags,dt); b.update(flags,dt); c.update(flags,dt); d.update(flags,dt);
  };
  update({sash:false,light:false,cryo:false,door:false,lid:false,speed:0,running:false,thaw:0,warming:false},1);
  return {stations,targets:h.targets,slots:h.slots,update,ready:Promise.all([a.ready,b.ready]),
    dispose(){ disposed=true; }};
}
