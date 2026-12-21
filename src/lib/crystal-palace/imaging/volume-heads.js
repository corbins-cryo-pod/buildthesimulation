// Exposed cutaways of the acquisition heads. The indexed, keyed carrier is
// constant between stations. Only the fixture moves, never the source object.
import {joint} from '../culture/fixtures-geometry.js';
const tau=2*Math.PI,face=Math.PI/2;
function bolts(h,g,r,z,count){
  for(let i=0;i<count;i++){
    const a=tau*i/count;
    h.disc(g,h.steel,r*Math.cos(a),r*Math.sin(a),z,.0032,.003,face);
  }
}
function lamp(h,g,x,y,z){
  const point=joint(g,'Read head light',x,y,z);
  h.disc(point,h.lamp,0,0,0,.007,.004,face);
  return point;
}
function lens(h,g,x,y,angle,r){
  const tube=joint(g,'Sectioned lens column',x,y,0);
  tube.rotation.z=angle;
  const {disc,ring,black,steel,skin,band,brass}=h;
  for(const [l,t,mat,k] of [[0,.025,black,.43],[.02,.021,steel,.68],[.05,.04,band,.92],
    [.08,.023,steel,1],[.107,.032,skin,.87],[.132,.011,black,.92],[.16,.044,steel,.77],[.19,.021,band,.66]]){
    disc(tube,mat,0,l,0,r*k,t);
  }
  for(const l of [.044,.055,.147,.159,.17])ring(tube,brass,0,l,0,r*(l<.1?.94:.79),.002);
  return tube;
}
function electron(h,g,kind){
  const {box,disc,ring,steel,black,band,brass,dark}=h;
  const dual=kind==='dual'||kind==='plasma';
  const tem=kind==='tilt'||kind==='lens';
  const head=joint(g,'Objective carriage',0,.289,0);
  const barrel=lens(h,head,0,0,0,tem?.082:dual?.043:.059);
  if(tem){
    disc(barrel,black,0,.216,0,.044,.045);
    box(g,dark,0,.537,0,.14,.031,.135,.009);
    for(const side of [-1,1]){
      disc(g,steel,.098*side,.409,.018,.012,.223);
      disc(g,black,.098*side,.409,.018,.018,.108);
    }
    if(kind==='tilt')for(const y of [.319,.358,.393])ring(g,h.blue,0,y,0,.09,.004);
  }else{
    disc(head,black,0,.213,0,.039,.032);
    disc(head,steel,0,.226,0,.027,.017);
    if(dual){
      const injector=lens(h,head,-.009,-.012,.48,kind==='plasma'?.033:.025);
      if(kind==='plasma')for(let i=0;i<4;i++)ring(injector,h.blue,0,.056+.016*i,0,.036,.003);
    }
    const detector=joint(head,'Annular detector',.02,.018,.029);
    detector.rotation.z=-.84;
    disc(detector,black,0,.061,0,.018,.080);
    disc(detector,steel,0,.018,0,.022,.015);
    ring(detector,brass,0,.01,0,.017,.003);
    disc(detector,band,0,.104,0,.024,.012);
  }
  const raster=joint(g,'Virtual detector raster',0,.224,0);
  box(raster,h.lamp,0,0,0,.118,.002,.002);
  const cut=joint(g,'Block face sweep',-.07,.228,0);
  if(kind==='block'){
    box(cut,steel,0,0,0,.023,.015,.154,.002);
    box(cut,brass,.009,-.005,0,.003,.004,.15);
  }
  return (u,setting,stage)=>{
    head.position.y=.294-.034*Math.sin(Math.PI*u);
    raster.visible=u>0;
    raster.position.z=.053-.106*((u*(dual?17:4))%1);
    cut.position.x=-.084+.168*(1-Math.cos(tau*u*17))/2;
    if(kind==='tilt')stage.rotation.z=setting*Math.PI/180;
    if(tem)head.rotation.y=u*Math.PI;
  };
}
function tomography(h,g){
  const {box,disc,ring,skin,steel,black,band}=h;
  const cradle=joint(g,'Micro CT gantry',0,.301,0);
  box(cradle,skin,0,.135,-.033,.241,.129,.168,.017);
  for(let i=0;i<4;i++)box(cradle,black,0,.16-.013*i,.053,.16,.005,.002);
  ring(cradle,steel,0,.091,0,.098,.008);
  const gantry=joint(cradle,'Source and detector',0,.09,0);
  for(const sign of [-1,1])box(gantry,steel,.103*sign,-.064,0,.017,.128,.027);
  box(gantry,band,.104,-.155,0,.022,.098,.135,.006);
  box(gantry,black,.092,-.155,0,.003,.079,.12);
  for(let i=-5;i<=5;i++)box(gantry,steel,.090,-.155,i*.01,.001,.079,.001);
  disc(gantry,black,-.104,-.155,0,.035,.045,0,0,face);
  disc(gantry,steel,-.081,-.155,0,.022,.017,0,0,face);
  disc(gantry,h.brass,-.069,-.155,0,.009,.007,0,0,face);
  const lampNode=lamp(h,cradle,0,.088,.055);
  return (u,k)=>{
    lampNode.visible=u>0;
    gantry.rotation.y=Math.PI*Math.floor(u*k)/k;
    gantry.position.y=.09-.012*Math.sin(Math.PI*u);
  };
}
function microtome(h,g,kind){
  const {box,disc,ring,steel,black,band,brass,skin}=h;
  const wheel=joint(g,'Microtome flywheel',0,.413,.053);
  disc(wheel,black,0,0,0,.098,.041,face);
  disc(wheel,band,0,0,.019,.09,.023,face);
  ring(wheel,steel,0,0,.032,.088,.006,0);
  for(let n=0;n<3;n++){
    const a=tau*n/3;
    box(wheel,steel,.048*Math.sin(a),.048*Math.cos(a),.032,.016,.075,.008,.002,0,0,-a);
  }
  disc(wheel,brass,0,0,.043,.019,.013,face);
  disc(wheel,black,.065,0,.058,.009,.055,face);
  bolts(h,wheel,.08,.033,12);
  const cutter=joint(g,'Digital section carriage',0,.237,0);
  for(const s of [-1,1])disc(g,steel,.103*s,.246,0,.009,.14);
  box(cutter,skin,0,0,0,.231,.027,.05,.007);
  box(cutter,black,0,-.012,.016,.154,.025,.022,.002);
  box(cutter,kind==='knife'?h.glass:steel,0,-.031,.018,.145,.028,.005,.001,.15);
  box(cutter,brass,0,-.044,.016,.146,.002,.003);
  if(kind==='cabinet'){
    for(const sign of [-1,1])for(let i=0;i<6;i++)box(g,steel,.10*sign,.323+i*.03,-.036,.028,.005,.061);
    box(g,h.glass,0,.409,.154,.242,.218,.004,.002);
  }
  if(kind==='knife'){
    box(g,h.blue,0,.302,-.060,.163,.024,.036);
    for(const x of [-.062,.062])disc(g,brass,x,.332,-.06,.006,.047);
  }
  return u=>{
    const t=u*17;
    wheel.rotation.z=-tau*t;
    cutter.position.y=.282-.028*(1-Math.cos(t*tau))/2;
    cutter.position.z=-.056+.107*(t%1);
  };
}
function replica(h,g,kind){
  const {disc,box,ring,band,steel,black,brass,skin,glass,lamp:green}=h;
  const press=joint(g,'Replica chamber');
  if(kind==='press'){
    for(const sign of [-1,1])disc(g,steel,sign*.095,.344,0,.016,.337);
    box(g,band,0,.499,0,.237,.054,.179,.006);
    disc(press,steel,0,.401,0,.037,.189);
    disc(press,black,0,.315,0,.068,.041);
    disc(press,brass,0,.292,0,.058,.01);
  }
  if(kind==='drum'){
    disc(press,steel,0,.403,0,.113,.035);
    disc(press,black,0,.375,0,.102,.033);
    for(let i=0;i<8;i++){
      const a=tau*i/8;
      disc(press,band,.074*Math.sin(a),.34,.074*Math.cos(a),.023,.071);
      disc(press,brass,.074*Math.sin(a),.304,.074*Math.cos(a),.014,.007);
    }
    disc(g,black,0,.45,0,.046,.087);
    disc(g,skin,0,.49,0,.082,.028);
  }
  if(kind==='bell'||kind==='ring'){
    disc(press,glass,0,.328,0,.106,.236);
    ring(press,steel,0,.213,0,.106,.008);
    disc(press,band,0,.446,0,.11,.028);
    disc(press,steel,0,.477,0,.065,.045);
    if(kind==='ring'){
      for(let i=0;i<7;i++)ring(press,brass,0,.259+i*.021,0,.107,.003);
    }else{
      for(const k of [-1,1]){
        disc(press,steel,k*.059,.380,0,.019,.098);
        disc(press,black,k*.059,.326,0,.025,.012);
      }
    }
  }
  if(kind==='vessel'){
    disc(press,steel,0,.371,0,.116,.216);
    for(const y of [.276,.428,.454])ring(press,band,0,y,0,.114,.008);
    disc(press,black,0,.48,0,.102,.023);
    const port=joint(press,'Porthole',0,.356,.115);
    disc(port,black,0,0,0,.057,.015,face);
    ring(port,brass,0,0,.011,.057,.006,0);
    bolts(h,port,.052,.012,10);
    disc(port,glass,0,0,.009,.043,.008,face);
    box(port,green,0,.012,.013,.057,.003,.002);
  }
  const lampRing=joint(press,'Analogue readout');
  ring(lampRing,green,0,.249,0,.093,.003);
  return (u,k)=>{
    press.position.y=-(kind==='press'?.052:.016)*Math.sin(u*Math.PI);
    if(kind==='drum')press.rotation.y=-tau*u*(k+1);
    lampRing.visible=u>0;
  };
}
export function head(h,g,kind){
  if(kind==='ct')return tomography(h,g);
  if(['knife','cabinet','rotary'].includes(kind))return microtome(h,g,kind);
  if(['press','drum','ring','vessel','bell'].includes(kind))return replica(h,g,kind);
  return electron(h,g,kind);
}
