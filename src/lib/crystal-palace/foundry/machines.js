// Guided-process modules. SI dimensions and local +Z face the operator. The
// cabinet envelopes and CEE hinge axes come from the Palace register. These
// internal mechanisms and the tactile control strips are teaching additions.
import * as T from 'three';
import {support} from '../instrument-chassis.js';
import {hardware,joint,paint} from '../culture/fixtures-geometry.js';

const half=Math.PI/2,tau=2*Math.PI;
const clamp=v=>Math.max(0,Math.min(1,v));
const ramp=t=>clamp(t)**2*(3-2*clamp(t));
const damp=(a,b,max)=>a+Math.max(-max,Math.min(max,b-a));

const papers=['#e7ebe2','#1d4051'];

const models={
  '02-08':['Spin & bake','CEE   /   200CBX',.3555,.2415,.305],
  '02-10':['Developer','DELTA 12 AQ',.600,.4015,1.349],
  '03-01':['Evaporation','BJD   /   1800',.75925,.38175,1.668],
  '03-03':['Sputtering','PVD   /   75',.597,.527,1.905],
  '04-01':['Ion etch','PLASMAPRO   /   80',.381,.48639,1.527],
  '04-05':['Plasma ash','NANO   /   PARALLEL PLATE',.470,.6425,1.55584],
  '04-06':['Lift-off','WET BENCH   /   SIM',.9144,.440,1.680]
};

function fittings(){
  const h=hardware();
  const {disc,box,steel,dark}=h;
  const shadow=paint('Rubber isolation mount',0x111e26,.08,.6);
  const titanium=paint('Brushed titanium',0x7d9099,.42,.36);
  const brass=paint('Brass',0xe0b364,.45,.38);
  const stop=paint('Release',0xb23422,.16,.45);
  function bolt(p,x,y,z,r=.006){
    disc(p,steel,x,y,z,r,.003,half);
    box(p,shadow,x,y,z+.0017,r*1.22,r*.33,.0004,0,0,0,.61);
  }
  function vent(p,x,y,z,w,n,vertical=false){
    const g=joint(p,'Intake grille',x,y,z);
    g.rotation.z=vertical?half:0;
    for(let j=0;j<n;j++){
      const v=(j-(n-1)/2)*.015;
      box(g,dark,0,v,0,w,.007,.003);
      box(g,titanium,0,v+.004,.002,w,.002,.006,0,-.41);
    }
  }
  function gauge(p,x,y,z,r){
    disc(p,dark,x,y,z,r,.014,half);
    disc(p,steel,x,y,z+.009,r*.93,.008,half);
    disc(p,h.enamel,x,y,z+.014,r*.84,.002,half);
    for(let i=0;i<13;i++){
      const a=(i-6)*Math.PI/9;
      box(p,i>10?stop:dark,Math.sin(a)*r*.68,Math.cos(a)*r*.68,z+.0155,.002,r*.17,.001,0,0,0,-a);
    }
    const needle=joint(p,'Cycle gauge',x,y,z+.017);
    box(needle,stop,0,.24*r,0,.003,r*.77,.002);
    disc(p,dark,x,y,z+.02,.005,.006,half);
    return needle;
  }
  function tube(p,m,r,points){
    const curve=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));
    const t=new T.Mesh(new T.TubeGeometry(curve,18,r,8),m);
    p.add(t);
  }
  return {...h,bolt,vent,gauge,tube,brass,titanium,shadow,stop};
}

// The local origin is the front edge of the deck, 900 mm above the floor.
function pedestal(p,h,w,d,n){
  const {box,disc,dark,steel,shadow,titanium,enamel,bolt,vent}=h;
  box(p,shadow,0,-.467,-d,2*w-.016,.788,2*d-.024,.008);
  for(const s of [-1,1]){
    box(p,enamel,s*(w-.011),-.445,-d,.022,.807,d*2-.003,.004);
    for(const j of [-1,1]){
      const x=s*(w-.064),z=-d+j*(d-.072);
      disc(p,shadow,x,-.889,z,.034,.022);
      disc(p,steel,x,-.852,z,.016,.056);
    }
  }
  const step=(2*w-.058)/n;
  for(let i=0;i<n;i++){
    const x=step*(i-(n-1)/2);
    box(p,enamel,x,-.445,-.006,step-.006,.802,.020,.006);
    for(const k of [-1,1]){
      bolt(p,x+k*(step/2-.022),-.069,.005);
      bolt(p,x+k*(step/2-.022),-.815,.005);
    }
    vent(p,x,-.683,.005,step*.70,9);
    const s=i%2?-1:1,ax=x+s*(step/2-.060);
    for(const k of [-1,1])box(p,titanium,ax,-.25+k*.078,.017,.024,.026,.028,.003);
    box(p,dark,ax,-.25,.036,.019,.186,.026,.007);
    for(const k of [-1,1])box(p,steel,x-s*(step/2-.009),-.44+k*.24,.007,.018,.074,.022,.004);
  }
  box(p,titanium,0,-.021,-d,2*w,.042,2*d,.005);
}

function drawReadout(display,id,title,w,tool,ready,phase){
  const c=display.getContext('2d');
  const ink='#142e38',mint='#89e6ca',paper='#ffefd2',amber='#ffbf6b',metal='#e4ad57',resist='#94d6e9';
  function block(x,y,width,height,bg){c.fillStyle=bg;c.fillRect(x,y,width,height);}
  function label(text,x,y,size,max,color=paper,right=false){
    c.fillStyle=color;c.font='bold '+size+'px Arial';c.textBaseline='middle';
    c.textAlign=right?'right':'left';c.fillText(text,x,y,max);
  }
  block(0,0,768,432,ink);
  block(0,0,768,69,paper);
  label(id+'   /   '+title.toUpperCase(),22,36,34,490,ink);
  label(w?(w.serial??w.id.toUpperCase())+'    ·    R'+(w.rev??'—'):'EMPTY',744,36,34,210,ink,true);
  const completion=Math.floor(tool.progress*100);
  const status=!ready?'TRAVEL':tool.running?phase:tool.open?'OPEN':tool.progress===1?'DONE':'SEALED';
  label(status,22,123,53,356,mint);
  const coat=id.startsWith('03');
  label(coat?tool.nm+' nm set':w?w.stage.toUpperCase():'IDLE',743,123,40,333,amber,true);
  block(24,177,720,18,'#47696e');block(24,177,7.20*completion,18,mint);
  // Schematic section in the protected region and through one clear field.
  // Heights are magnified independently. Geometry is committed per cycle.
  if(w){
    const a=w.id==='a',dev=['developed','deposited','etched','finished'].includes(w.stage);
    const h=Math.round(w.nm*.09),x=23,y=296;
    block(x,y,400,31,'#8b9da9');
    const flanks=(level,t,color)=>{
      for(const side of [0,1])block(x+side*268,level,132,t,color);
    };
    const center=(level,t,color)=>block(x+132,level,136,t,color);
    if(w.nm){
      center(y-h,h,metal);
      if(w.stage==='deposited')flanks(y-48-h,h,metal);
      else if(w.stage!=='etched'&&w.stage!=='finished')flanks(y-h,h,metal);
    }
    if(w.resist){
      const level=y-48-(a?0:h);
      if(!dev||a)flanks(level,48,resist);
      if(!dev||!a)center(level,48,resist);
    }
    label(w.resist?'Resist':'No resist',744,245,33,285,w.resist?resist:paper,true);
    label(w.nm?w.nm+' nm metal':'No metal',744,303,33,285,w.nm?metal:paper,true);
  }else label('Section view   /   No carrier',23,272,39,706,'#98aaac');
  block(0,350,768,82,'#205057');
  const hint=!ready?'Wait for travel':tool.running?'Cycle locked':!w?tool.open?'Load wafer':'Open to load':
    tool.open?tool.progress===1?'Take wafer':'Close the blue handle':
    tool.progress===1?'Open to unload':'Press RUN';
  label(hint,22,392,36,418,paper);
  label(tool.running?completion+'%':'SIM   /   section',744,392,31,282,mint,true);
  display.refresh();
}

function consolePanel(api,h,p,id,title){
  const {box,steel,titanium,dark,brass,shadow,green,stop,text,disc,bolt}=h;
  const coater=id==='02-08',deposit=id.startsWith('03');
  const x=coater?-.166:.164,y=coater?.113:.334;
  const w=coater?.266:.304;
  box(p,shadow,x,y,-.019,w+.034,w*9/16+.032,.046,.009);
  box(p,dark,x,y,.004,w+.016,w*9/16+.016,.005);
  const display=api.screen(p,title+' · section view',x,y,.007,w,w*9/16);
  const consoleY=coater?.117:.142;
  box(p,dark,.167,consoleY,-.004,.313,.163,.025,.007);
  for(const sx of [-1,1])for(const sy of [-1,1])bolt(p,.167+sx*.144,consoleY+sy*.069,.009,.004);
  const buttons=['run','abort'].map((action,i)=>{
    const cx=deposit?.17+i*.095:.103+i*.127;
    const width=deposit?.077:.099;
    const g=joint(p,action==='run'?'Cycle start':'Cycle cancel',cx,consoleY,.024);
    box(p,titanium,cx,consoleY,.013,width+.011,.087,.020,.009);
    box(g,i?stop:green,0,0,.003,width,.072,.030,.007);
    text(g,i?'ABORT':'RUN',0,0,.0183,width-.009,.031,0,i?'#ac3423':'#16665b');
    api.control(g,action+':'+id,(i?'Abort · ':'Run · ')+title,0,0,.013,width+.006,.081,.036);
    return g;
  });
  const lamp=paint('Run lamp',0x25605a);
  disc(p,lamp,.169,consoleY+.062,.013,.007,.011,half);
  let dial;
  if(deposit){
    const dx=.068;
    dial=joint(p,'Thickness selector',dx,consoleY,.016);
    disc(p,steel,dx,consoleY,.012,.040,.012,half);
    disc(dial,shadow,0,0,.018,.033,.040,half);
    for(let i=0;i<20;i++){
      const a=i*tau/20;
      disc(dial,dark,.033*Math.sin(a),.033*Math.cos(a),.019,.0026,.034,half);
    }
    for(let i=-2;i<=2;i++){
      const a=i*.71;
      box(p,steel,dx+.048*Math.sin(a),consoleY+.048*Math.cos(a),.010,.003,.011,.003,0,0,0,-a);
    }
    disc(dial,titanium,0,0,.039,.027,.004,half);
    box(dial,brass,0,.018,.042,.006,.030,.002);
    text(p,'nm',dx,consoleY-.058,.010,.049,.026);
    api.control(dial,'nm:'+id,'Film thickness · nm',0,0,.020,.084,.088,.053,'dial');
  }
  let last='',previous,press=0,which=-1;
  return (w,t,ready,phase,dt)=>{
    const key=[w?.serial,t.open,t.running,Math.floor(t.progress*100),t.nm,ready,w?.id,w?.rev,w?.stage,w?.nm,phase].join('/');
    if(key!==last){
      last=key;drawReadout(display,id,title,w,t,ready,phase);
      lamp.emissive.setHex(t.running?0x20ffbc:t.open?0x734200:0x01251b);
    }
    if(dial)dial.rotation.z=damp(dial.rotation.z,-(t.nm-200)*.71/50,dt*13);
    if(previous!==undefined&&previous!==t.running&&(t.running||!t.progress)){
      press=.145;which=t.running?0:1;
    }
    previous=t.running;
    for(let i=0;i<2;i++)buttons[i].position.z=.024-(which===i&&press>0?.010:0);
    press=Math.max(0,press-dt);
  };
}

function chuck(api,h,p,id,y=0){
  const {ring,box,steel,dark,brass,disc}=h;
  const stage=joint(p,'Keyed chuck',0,y,0);
  disc(stage,steel,0,-.010,0,.073,.019);
  disc(stage,dark,0,-.001,0,.055,.002);
  ring(stage,h.green,0,.0004,0,.059,.0023);
  for(let i=0;i<6;i++){
    const a=i*tau/6,r=.065;
    box(stage,i?steel:brass,r*Math.sin(a),.002,r*Math.cos(a),.011,.007,.017,.001,0,a);
  }
  const seat=api.slot(stage,id,models[id][0]+' · 100 mm',0,0,0);
  return {seat,stage};
}

function coater(api,h,p,id){
  const {box,disc,steel,dark,enamel,green,glass,ring,titanium,text,turn,shadow}=h;
  // Lids follow Palace spin_lid and bake_lid. The linked release and
  // sliding transfer cradle make the spin/bake pair a single load.
  const lids=[];
  box(p,dark,0,.016,-.241,.694,.032,.468,.012);
  box(p,enamel,0,.116,-.248,.711,.203,.467,.013);
  box(p,titanium,0,.214,-.24,.705,.012,.475,.004);
  const spinX=.176,bakeX=-.170,center=-.294;
  let heat;
  for(const bake of [false,true]){
    const x=bake?bakeX:spinX,axis=bake?-.4465:-.4375;
    const pivot=joint(p,bake?'Bake lid':'Spin lid',x,bake?.295:.274,axis);
    lids.push(pivot);
    const z=center-axis;
    box(p,steel,x,.244,axis,.21,.055,.034,.003);
    for(const sign of [-1,1]){
      disc(pivot,shadow,sign*.082,0,0,.014,.054,0,0,half);
      box(pivot,dark,sign*.082,0,.037,.019,.021,.074);
    }
    disc(pivot,glass,0,0,z,.142,.009);
    ring(pivot,dark,0,0,z,.138,.011);
    ring(pivot,steel,0,.008,z,.138,.003);
    for(const side of [-1,1])box(pivot,steel,side*.063,.008,z+.147,.014,.027,.055,.003);
    box(pivot,h.blue,0,.008,z+.177,.164,.036,.033,.007);
    text(pivot,'LID',0,.008,z+.194,.104,.030,0,'#244e8b');
    for(let j=0;j<8;j++){
      const a=tau*j/8;
      disc(pivot,steel,.138*Math.sin(a),.011,z+.138*Math.cos(a),.004,.004);
    }
    // Both sides of the hinge follow a common release.
    api.control(pivot,'door:'+id,bake?'Bake lid':'Spin lid',0,.008,z+.177,.170,.058,.055,'lever');
    text(p,bake?'BAKE    /    02':'SPIN    /    01',x,.221,-.066,.215,.032,-half,...papers);
    disc(p,dark,x,.222,center,.140,.006);
    if(bake){
      heat=paint('Hot plate',0x967051,.43,.42);
      disc(p,heat,x,.227,center,.115,.009);
      for(let i=0;i<5;i++)ring(p,titanium,x,.232,center,.077+i*.008,.001);
    }else{
      turn(p,steel,x,.225,center,[[.105,.002],[.124,.006],[.128,.019],[.135,.019],[.14,.001]]);
      ring(p,green,x,.231,center,.086,.001);
      disc(p,steel,x,.228,center,.040,.009);
    }
  }
  // The rail passes above the rims during transfer.
  const rail=joint(p,'Spin to bake transfer',spinX,.254,center);
  for(const side of [-1,1]){
    const z=center+side*.149;
    box(p,steel,0,.233,z,.515,.019,.011);
    box(rail,dark,0,-.013,side*.149,.024,.026,.016);
    box(rail,titanium,0,-.010,side*.103,.016,.008,.092);
  }
  const {stage,seat}=chuck(api,h,rail,id);
  let delivery;
  return {seat,update(open,t,loaded,dt){
    // Keep the chuck beneath the wafer until another machine owns it.
    // Return the empty shuttle to the spinner on release or rollback.
    const target=loaded?t.progress:0;
    delivery=target<(delivery??0)?damp(delivery,target,dt*1.6):target;
    const progress=delivery;
    if(progress!==target&&progress>.48)seat.userData.busy=true;
    const slide=ramp((progress-.54)/.14);
    rail.position.x=spinX+(bakeX-spinX)*slide;
    const traverse=ramp((progress-.49)/.07)*ramp((.735-progress)/.07);
    for(const lid of lids)lid.rotation.x=-1.31*open-.40*traverse;
    rail.position.y=.253+.024*traverse;
    // Ease angular velocity to zero before releasing the chuck to the rail.
    stage.rotation.y=t.running?16*tau*ramp(progress/.54):0;
    heat.emissive.setHex(t.running&&slide===1?0xb34c12:0x140b03);
    return slide===1?'BAKING':slide?'TRANSFER':'SPINNING';
  }};
}

// Clear sight lines to the loader from both seated and standing eye heights.
// The shutter travels before the tray extends, in reverse order on closing.
function tower(api,h,p,id){
  const {box,steel,dark,disc,ring,blue,glass,enamel,titanium,bolt,vent,shadow,brass,text}=h;
  const [,model,w,d,height]=models[id],top=height-.90;
  const wet=id==='04-06',liquid=wet||id==='02-10';
  const x=-.1625,back=-.419;
  pedestal(support(api,id,p,.9,d),h,w,d,w>.70?3:2);
  const trim=wet?steel:id==='04-05'?dark:blue;
  box(p,enamel,0,top-.030,-d,2*w,.060,2*d,.006);
  box(p,trim,0,top-.051,.001,2*w,.009,.003);
  text(p,model,0,top-.020,.002,.331,.031,0,...papers);
  box(p,enamel,0,(top-.06)/2,-d-.209,2*w,top-.06,2*d-.418);
  box(p,liquid?steel:titanium,x,.190,back,.342,.380,.01);
  for(const sign of [-1,1]){
    box(p,steel,x+sign*.166,.198,-.208,.016,.394,.412);
    box(p,dark,x+sign*.166,.198,.001,.014,.394,.006);
    for(let i=0;i<6;i++)bolt(p,x+sign*.166,.033+i*.064,.005,.004);
  }
  // The console is set into a raised support on the developer.
  box(p,enamel,.173,.215,-.224,.326,.430,.425,.009);
  if(top>.484)box(p,enamel,.173,(.424+top-.06)/2,-.225,.326,top-.484,.42);
  if(top>.49)box(p,titanium,x,(top+.335)/2,-.223,.324,top-.456,.417,.008);
  if(top>.688){
    vent(p,.150,.506,-.012,.22,6);
    text(p,(wet?'BATH':'CHAMBER')+'    /    '+id,x,.501,-.013,.242,.031);
  }
  const gauge=[];
  if(!liquid){
    for(let i=0;i<2;i++)gauge.push(h.gauge(p,x+(i-.5)*.128,top-.119,-.013,.044));
    if(w>.49){
      const w1=w-.346;
      for(const s of [-1,1]){
        const a=(w+.346)/2*s;
        box(p,enamel,a,(top-.06)/2,-.219,w1,top-.06,.434,.007);
        if(s>0){
          box(p,shadow,a,.405,.001,w1-.027,.712,.02,.003);
          for(let k=0;k<4;k++){
            const y=.154+k*.163;
            box(p,dark,a,y,.017,w1-.043,.145,.026,.003);
            box(p,steel,a,y+.023,.032,w1-.088,.066,.01);
            box(p,shadow,a,y+.023,.038,w1-.110,.043,.005);
            for(let j=0;j<6;j++)disc(p,j===k?brass:h.green,a+(j-2.5)*.020,y-.033,.036,.005,.013,half);
          }
        }else{
          vent(p,a,.154,.001,w1-.066,15);
          box(p,titanium,a,.493,.002,w1-.082,.330,.011,.004);
          for(let i=0;i<4;i++){
            disc(p,dark,a,.38+i*.074,.015,.024,.030,half);
            disc(p,i===3?h.stop:steel,a,.38+i*.074,.035,.019,.020,half);
          }
        }
      }
    }else for(const side of [-1,1])box(p,enamel,(w+.346)/2*side,(top-.06)/2,-.212,w-.346,top-.06,.424);
  }
  const shield=joint(p,liquid?'Splash screen':'Inspection gate',x,0,.017);
  const handleY=.048;
  if(liquid){
    box(shield,glass,0,.207,0,.307,.322,.009);
    for(const side of [-1,1])box(shield,steel,side*.152,.202,0,.013,.328,.018,.003);
    box(shield,steel,0,.358,0,.312,.023,.019,.002);
  }else{
    const flange=joint(shield,'Vacuum window',0,.207,0);
    flange.rotation.x=half;
    h.port(flange,enamel,0,0,0,.310,.330,.116);
    disc(shield,glass,0,.207,.013,.118,.012,half);
    ring(shield,titanium,0,.207,.016,.129,.017,0);
    ring(shield,steel,0,.207,.028,.120,.007,0);
    for(let i=0;i<12;i++)bolt(shield,.131*Math.sin(tau*i/12),.207+.131*Math.cos(tau*i/12),.033);
  }
  box(shield,titanium,0,handleY,0,.315,.040,.021,.004);
  for(const side of [-1,1])box(shield,steel,side*.095,handleY,.029,.019,.025,.05,.003);
  box(shield,blue,0,handleY,.051,.232,.040,.024,.007);
  text(shield,liquid?'SASH':'GATE',0,handleY,.0635,.116,.027,0,'#204e80');
  api.control(shield,'door:'+id,liquid?'Lift / lower splash shield':'Raise / lower gate',0,handleY,.046,.24,.064,.053,'lever');

  const carriage=joint(p,'Load carriage',x,.117,.055);
  const inverter=joint(carriage,'Inversion spindle');
  const {stage,seat}=chuck(api,h,inverter,id);
  const shaft=joint(p,'Linear guides',x,0,-.165);
  for(const side of [-1,1]){
    box(shaft,titanium,side*.115,0,-.077,.023,.04,.313,.003);
    box(carriage,steel,side*.106,0,-.062,.017,.032,.219,.003);
    disc(carriage,dark,side*.102,0,0,.017,.048,0,0,half);
    disc(carriage,steel,side*.081,0,0,.009,.043,0,0,half);
  }
  const work=joint(p,'Process cell',x,0,-.19);
  const process=liquid?liquidCell(h,work,p,wet,w):vacuumCell(h,work,id);
  return {seat,update(open,t){
    const travel=ramp((open-.55)/.45);
    const lift=ramp((open-.28)/.27);
    const drop=ramp(open/.28);
    const coat=id.startsWith('03');
    const y=coat?.255:wet?.038:.117;
    shield.position.y=.324*ramp(open/.34);
    carriage.position.z=-.19+.245*travel;
    carriage.position.y=y+(.117-y)*lift;
    shaft.position.y=carriage.position.y;
    inverter.rotation.x=coat?(1-ramp((lift-.12)/.66))*Math.PI:0;
    stage.rotation.y=t.running&&!wet?tau*(coat?3:1)*ramp(t.progress):0;
    for(let i=0;i<gauge.length;i++)gauge[i].rotation.z=t.running?(i?1.2:-1.4)+Math.sin(t.progress*4)*.27:2.1;
    return process(t,drop);
  }};
}

function liquidCell(h,work,p,wet,w){
  const {box,steel,disc,ring,enamel,glass,dark,brass,blue,shadow,titanium,tube,port,text}=h;
  const pool=paint('Bath',0x4bc4d7,.10,.13,{transparent:true,opacity:.53,depthWrite:false});
  const basin=joint(work,'Bath or bowl');
  port(basin,steel,0,.064,0,.293,.298,.122);
  h.turn(basin,titanium,0,0,0,[[.123,.078],[.120,.069],[.117,.012],[.045,.008]]);
  disc(basin,shadow,0,.009,0,.112,.002);
  const liquid=joint(basin,'Liquid meniscus');
  disc(liquid,pool,0,.059,0,.119,.002);
  for(let i=0;i<4;i++)ring(liquid,glass,0,.060,0,.024+i*.024,.001);
  if(wet){
    for(const side of [-1,1]){
      const x=(w+.345)/2*side;
      box(p,enamel,x,.33,-.414,w-.345,.660,.022);
      for(let j=0;j<10;j++)box(p,dark,x,.224+j*.021,-.402,w-.435,.011,.006);
      box(p,steel,x,.014,-.22,w-.349,.029,.438,.004);
      box(p,titanium,x,.026,-.216,.401,.026,.327,.006);
      box(p,dark,x,.041,-.216,.370,.007,.292,.004);
      box(p,glass,x,.052,-.216,.364,.015,.274);
      tube(p,steel,.013,[[x,.029,-.382],[x,.333,-.382],[x,.386,-.28],[x,.292,-.192]]);
      disc(p,blue,x,.29,-.19,.019,.05);
      box(p,steel,side*(w-.018),.367,-.213,.026,.730,.42);
      box(p,titanium,x,.635,-.211,w-.345,.072,.425,.009);
      text(p,side===1?'RINSE  /  SIM':'DRAIN  /  SIM',x,.637,.004,.225,.029);
    }
    const flakes=joint(basin,'Released islands');
    for(let i=0;i<12;i++){
      const a=tau*i/12;
      const r=.03+.06*(i%4)/4;
      box(flakes,brass,r*Math.sin(a),.061+i*.0003,r*Math.cos(a),.007,.001,.003,0,a*3);
    }
    return (t,clear)=>{
      flakes.visible=t.running&&t.progress>.24;
      flakes.rotation.y=1.6*t.progress;
      flakes.scale.x=flakes.scale.z=.35+1.12*t.progress;
      liquid.position.y=.002*Math.sin(40*t.progress)-.031*clear;
      return 'LIFT-OFF';
    };
  }
  for(const side of [-1,1]){
    const x=(w+.345)/2*side;
    box(p,steel,side*(w-.015),.188,-.216,.025,.377,.435);
    for(let j=0;j<2;j++){
      const u=x+.115*(j-.5);
      disc(p,glass,u,.129,-.204,.049,.258);
      disc(p,pool,u,.089,-.204,.047,.170);
      disc(p,enamel,u,.257,-.204,.046,.034);
      disc(p,brass,u,.281,-.204,.022,.021);
      tube(p,dark,.007,[[u,.288,-.204],[u,.34,-.204],[u,.334,-.367],[u,.293,-.409]]);
    }
    box(p,glass,x,.19,-.022,w-.37,.367,.008);
  }
  const boom=joint(work,'Dispense arm',-.108,.267,-.074);
  disc(work,steel,-.108,.14,-.074,.012,.274);
  box(boom,enamel,.067,0,0,.160,.030,.032,.004);
  disc(boom,brass,.131,-.023,0,.012,.038);
  const jet=joint(boom,'Dispense stream',.131,-.042,0);
  disc(jet,pool,0,-.051,0,.002,.102);
  return t=>{
    boom.rotation.y=-1.37+.77*ramp(t.progress*5)*ramp((1-t.progress)*5);
    jet.visible=t.running&&t.progress>.20&&t.progress<.80;
    liquid.visible=t.running;
    return 'DEVELOP';
  };
}

function vacuumCell(h,work,id){
  const {box,disc,steel,brass,titanium,ring,dark,blue}=h;
  const coat=id.startsWith('03'),evap=id==='03-01',ash=id==='04-05';
  const plasma=joint(work,'Active discharge');
  const color=evap?0xffb549:coat?0x9869ef:ash?0xff7483:0x729cfc;
  const emit=new T.MeshBasicMaterial({color,blending:T.AdditiveBlending,opacity:.23,transparent:true,depthWrite:false});
  const shutter=joint(work,'Source shutter',-.105,.092,.052);
  let source;
  if(coat){
    disc(work,steel,0,.349,0,.098,.061);
    disc(work,dark,0,.305,0,.029,.061);
    const count=evap?6:3;
    for(let i=0;i<count;i++){
      const a=tau*i/count,x=.082*Math.sin(a),z=.083*Math.cos(a);
      const r=evap?.034:.043;
      disc(work,titanium,x,.043,z,r+.003,.083);
      disc(work,brass,x,.084,z,r,.004);
      ring(work,dark,x,.085,z,r,.003);
    }
    disc(work,dark,-.105,.05,.052,.011,.097);
    box(shutter,steel,.052,0,.011,.118,.006,.024);
    disc(shutter,steel,.105,0,.031,.047,.006);
    const cone=new T.CylinderGeometry(.063,.027,.178,28,1,true);
    cone.rotateX(-.49);
    const plume=new T.Mesh(cone,emit);plume.position.set(0,.165,.042);plasma.add(plume);
    source=paint('Source output',color);
    ring(work,source,0,.086,.083,.026,.004);
  }else{
    if(ash){
      for(let i=0;i<2;i++){
        const y=i?.277:.076;
        box(work,steel,0,y,0,.189,.018,.172,.003);
        for(const side of [-1,1])disc(work,blue,.08*side,i?.321:.045,0,.015,.058);
      }
      for(let k=-3;k<=3;k++)box(plasma,emit,k*.022,.201,0,.021,.132,.143);
    }else{
      for(const sign of [-1,1]){
        const y=.194+sign*.115;
        disc(work,titanium,0,y,0,.114,.041);
        disc(work,steel,0,y-sign*.023,0,.105,.010);
        ring(work,blue,0,y,0,.115,.009);
      }
      disc(plasma,emit,0,.19,0,.096,.118);
      for(let i=0;i<5;i++)ring(plasma,emit,0,.137+i*.027,0,.098,.005);
    }
  }
  return (t,clear)=>{
    const power=t.running&&clear===0;
    plasma.visible=power;
    emit.opacity=.25+.06*Math.sin(34*t.progress);
    if(source)source.emissive.setHex(power?color:0);
    shutter.rotation.y=power?.92:0;
    return coat?evap?'EVAPORATE':'SPUTTER':ash?'STRIPPING':'ETCHING';
  };
}

export function machines(api){
  const updates=[];
  for(const [id,[title,,,d]] of Object.entries(models)){
    const root=api.stations[id];
    if(!root)continue;
    const p=joint(root,title+' module',0,id==='02-08'?0:.9,d);
    const h=fittings();
    const {seat,update}=id==='02-08'?coater(api,h,p,id):tower(api,h,p,id);
    const display=consolePanel(api,h,p,id,title);
    h.flush();
    let position;
    updates.push((s,held,dt)=>{
      if(!root.visible)return;
      const t=s.tools[id];
      const object=Object.keys(s.locations).find(k=>s.locations[k]===id&&!held.includes(k));
      const w=s.wafers[object];
      const pull=t.running?0:clamp(Math.abs(api.travel?.('door:'+id)??0));
      const goal=t.open?1:0;
      position=damp(position??goal,t.open?1-.28*pull:.28*pull,dt*(pull?8:1.8));
      seat.userData.busy=Math.abs(position-goal)>=.001;
      const phase=update(position,t,!!w||held.some(k=>s.locations[k]===id),dt);
      display(w,t,!seat.userData.busy,phase,dt);
    });
  }
  return (s,held=[],dt=.016)=>{for(const update of updates)update(s,held,dt);};
}
