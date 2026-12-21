import { joint, paint } from './fixtures-geometry.js';

const top=-Math.PI/2;
const move=(from,to,dt)=>from+(to-from)*Math.min(1,dt*9);

// The repository's 07-06 and 07-13 are closed exterior studies. Reuse the
// profiles from public/equipment/07-{06,13}/model.py. The transparent lid,
// opposed sockets and rising sample carrier are original teaching cutaways.
export function centrifuge(root,h) {
  const {box,disc,turn,ring,text,bezel,slot,control,enamel,steel,blue,dark,green,amber}=h;
  const body=joint(root,'5810 R',-.082);
  const rotor=joint(body,'Rotor axis',0,0,0);
  const lid=joint(body,'Viewing lid',0,.276,-.283);
  const status=paint('Spin indicator',0x339280,.16,.34);
  const dial=paint('Sightglass',0x6aa1aa,.08,.16,{opacity:.20,transparent:true,depthWrite:false});
  const edge=paint('Seal liner',0x455965,.36,.31);
  // The bowl is hollow. Frame its turned inner wall with four rails.
  for(const x of [-.305,.300]) for(const z of [-.246,.246]) disc(root,dark,x,.012,z,.021,.024);
  box(root,enamel,.267,.157,0,.166,.26,.605,.011);
  box(body,enamel,0,.072,0,.534,.102,.604,.009);
  for(const s of [-1,1]) {
    box(body,enamel,s*.240,.188,0,.054,.153,.600,.007);
    box(body,enamel,0,.188,s*.258,.528,.153,.088,.007);
    for(let i=0;i<10;i++) box(root,dark,.3501,.070+i*.019,s*.133,.001,.007,.22);
    disc(lid,steel,s*.182,0,0,.019,.087,0,0,Math.PI/2);
    box(body,dark,s*.181,.268,-.280,.050,.039,.039,.005);
  }
  // Fill the four corners between the square housing and the circular liner.
  for(const x of [-1,1]) for(const z of [-1,1]) {
    box(body,enamel,x*.179,.222,z*.179,.178,.082,.082,0,0,x*z*Math.PI/4);
  }
  disc(body,edge,0,.126,0,.222,.007);
  turn(body,steel,0,0,0,[[.234,.13],[.231,.253],[.226,.266],[.211,.266],[.202,.255],[.200,.161],[.175,.125]],64);
  ring(body,dark,0,.266,0,.220,.008);
  disc(rotor,dark,0,.142,0,.167,.025);
  disc(rotor,steel,0,.162,0,.087,.034);
  disc(rotor,edge,0,.199,0,.060,.059);
  disc(rotor,steel,0,.23,0,.047,.010);
  disc(rotor,dark,0,.237,0,.025,.008);
  box(rotor,amber,0,.242,0,.034,.003,.008);
  for(const s of [-1,1]){
    const x=s*.133;
    box(rotor,edge,s*.072,.164,0,.061,.042,.071,.005);
    turn(rotor,steel,x,0,0,[[.041,.151],[.046,.206],[.045,.219],[.029,.219],[.029,.157]]);
    disc(rotor,dark,x,.156,0,.029,.003);
    ring(rotor,s===1 ? amber : green,x,.22,0,.037,.005);
    slot(rotor,s===1?'right':'left',s===1?'Rotor B':'Rotor A',x,.158,0);
    text(rotor,s===1?'B':'A',x,.156,.081,.031,.031,top);
    for(const off of [-.089,.089]) {
      disc(rotor,steel,off,.156,s*.114,.013,.006);
      disc(rotor,dark,off,.1595,s*.114,.007,.002);
    }
  }

  // Clear viewing lid with a broad lift grip, also accessible while raised.
  disc(lid,dial,0,.034,.283,.206,.010);
  h.port(lid,enamel,0,.027,.283,.471,.446,.201);
  for(const s of [-1,1]){
    box(lid,enamel,s*.243,.033,.281,.050,.063,.591,.009);
    box(lid,enamel,0,.033,.281+s*.252,.493,.063,.097,.008);
  }
  ring(lid,edge,0,.042,.283,.206,.006);
  ring(lid,steel,0,.044,.283,.198,.002);
  box(lid,dark,0,.028,.585,.230,.051,.034,.009);
  box(lid,blue,0,.038,.605,.201,.043,.019,.007);
  text(lid,'LID',0,.038,.616,.169,.031,0,'#214d84');
  text(lid,'LIFT   /   CLOSE',0,.065,.546,.189,.035,top,'#214d84');
  control(lid,'lid','Centrifuge lid',0,.032,.576,.267,.109,.109);

  // A low inside grip can be reached even if the top leaves the field of view.
  const release=joint(lid,'Inside lid grip',0,0,.047);
  box(release,blue,0,0,0,.235,.012,.051,.005);
  text(release,'CLOSE LID',0,-.0065,0,.202,.037,-top,'#214d84');
  control(release,'lid','Close centrifuge lid',0,0,0,.258,.047,.082);
  box(body,edge,0,.209,.300,.513,.097,.011,.005);
  box(body,dark,-.081,.210,.306,.311,.079,.006,.003);
  text(body,'5810 R     /     ROTOR',-.079,.224,.310,.270,.031,0,'#14242c','#c1eee8');
  for(let i=0;i<18;i++) box(body,steel,-.208+i*.015,.191,.310,.011,.010,.003);
  const needle=joint(body,'Rotor tachometer',-.208,.191,.313);
  box(needle,status,0,0,0,.012,.021,.004);
  box(body,enamel,.157,.21,.309,.158,.080,.021,.007);
  box(body,green,.157,.21,.325,.141,.063,.023,.010);
  text(body,'RUN / STOP',.157,.21,.337,.131,.037,0,'#16665f');
  disc(body,status,.053,.21,.309,.011,.010,Math.PI/2);
  control(body,'run','Run or stop rotor',.157,.210,.324,.179,.103,.067);
  text(root,'REFRIGERATED',.265,.211,.3035,.143,.021,0,'#dde0d8','#355781');
  for(let i=0;i<7;i++) box(root,edge,.267,.056+i*.016,.3025,.120,.005,.002);
  // Storage nest and status screen on the refrigerated bay.
  box(root,dark,.265,.299,.147,.141,.024,.153,.008);
  ring(root,amber,.265,.313,.147,.037,.005);
  text(root,'BALANCE',.265,.312,.199,.115,.021,top);
  slot(root,'weight','Balance nest',.265,.312,.147);
  box(root,steel,.265,.365,-.192,.041,.188,.049,.006);
  bezel(root,.255,.485,-.135,.31);

  return {update({lid:open,speed,running,angle},dt) {
    release.visible=open>.75;
    lid.rotation.x=move(lid.rotation.x,-1.58*open,dt);
    // Use the model angle during motion, including a restored run. Index
    // back to the two accessible sockets when the brake has stopped the rotor.
    if(speed>0) rotor.rotation.y=angle??(rotor.rotation.y+speed*dt*14)%(2*Math.PI);
    else {
      if(rotor.rotation.y>Math.PI) rotor.rotation.y-=2*Math.PI;
      rotor.rotation.y=move(rotor.rotation.y,0,dt);
    }
    needle.position.x=-.208+.255*speed;
    status.emissive.setHex(running ? 0x27e8ba : speed>0 ? 0xe59832 : 0x133839);
  }};
}

export function coldStore(root,h) {
  const {box,disc,turn,ring,text,bezel,slot,control,enamel,steel,blue,dark,green,amber}=h;
  const vessel=joint(root,'LS6000 · storage',-.40);
  const cap=joint(vessel,'Blue cover',0,.947,-.194);
  const rack=joint(vessel,'Lifting cassette');
  const alloy=paint('Satin aluminium',0xced4d0,.67,.35,{emissive:0x151c20});
  const lining=paint('Cold recess',0x4d7b92,.39,.3,{emissive:0x285876});
  const section=[[.300,0],[.315,.007],[.328,.022],[.335,.045],[.335,.115]];
  for(const y of [.174,.195,.216,.237,.258,.279,.394,.415,.436,.457,.478,.499]) {
    section.push([.336,y-.006],[.3415,y],[.336,y+.007]);
  }
  section.push([.337,.630],[.339,.700],[.336,.719],[.325,.742],[.293,.792],[.247,.850],[.200,.910],[.194,.928]);
  turn(vessel,alloy,0,0,0,section,72);
  disc(vessel,dark,0,.008,0,.301,.016);
  turn(vessel,steel,0,0,0,[[.192,.917],[.199,.921],[.199,.944],[.196,.948],[.175,.948],[.171,.933],[.171,.742]],64);
  disc(vessel,lining,0,.754,0,.172,.019);
  ring(vessel,dark,0,.948,0,.182,.006);
  ring(vessel,blue,0,.712,0,.335,.007);
  for(const s of [-1,1]){
    ring(vessel,steel,s*.283,.837,0,.053,.009,top,0,s*.54);
    box(vessel,steel,s*.253,.827,0,.053,.023,.11,.008);
    disc(cap,steel,s*.094,0,0,.016,.064,0,0,Math.PI/2);
  }
  box(vessel,blue,0,.601,.337,.208,.077,.013,.005);
  text(vessel,'LS6000',0,.601,.344,.181,.044,0,'#224a84');
  turn(cap,blue,0,0,.194,[[0,.004],[.197,.004],[.202,.010],[.202,.027],[.197,.035],[.174,.044],[0,.044]],64);
  disc(cap,steel,0,.003,.194,.162,.009);
  ring(cap,dark,0,-.001,.194,.142,.008);
  for(const x of [-.071,.071]) box(cap,steel,x,.067,.194,.025,.064,.044,.007);
  box(cap,dark,0,.097,.194,.171,.022,.047,.009);
  text(cap,'LIFT',0,.109,.194,.135,.040,top);
  text(cap,'CRYO   /   01',0,.045,.301,.189,.043,top,'#204b87');
  control(cap,'cryo','Cryogenic cover',0,.052,.194,.326,.140,.301);

  disc(rack,lining,0,-.011,0,.156,.022);
  ring(rack,steel,0,0,0,.15,.004);
  ring(rack,amber,0,.003,0,.041,.004);
  for(let i=0;i<8;i++) {
    const t=i*Math.PI/4,x=.105*Math.cos(t),z=.105*Math.sin(t);
    disc(rack,dark,x,.001,z,.028,.003);
    ring(rack,steel,x,.004,z,.029,.003);
  }
  for(const x of [-.150,.150]) disc(rack,steel,x,-.101,0,.008,.198);
  slot(rack,'rack','Neural culture cassette',0,.004,0);

  // Static interpretation stand in the reference becomes a working wayfinder.
  for(const x of [.232,.708]) for(const z of [-.078,.222]) {
    box(root,steel,x,.410,z,.033,.82,.033,.004);
    box(root,dark,x,.018,z,.045,.036,.045,.004);
  }
  box(root,dark,.47,.814,.072,.589,.054,.425,.011);
  box(root,steel,.47,.921,-.022,.071,.187,.060,.008);
  box(root,dark,.47,.861,.171,.38,.032,.125,.007);
  text(root,'CULTURE   /   07',.47,.878,.171,.322,.061,top);
  box(root,green,.47,.845,.074,.552,.009,.399,.003);
  bezel(root,.47,1.125,.067,.66);

  let opening=0;
  return {update({cryo},dt){
    opening=move(opening,Number(cryo),dt);
    cap.rotation.x=-1.79*Math.min(1,opening*1.75);
    rack.position.y=.805+.166*Math.max(0,(opening-.42)/.58);
  }};
}
