// The installed device and its live mirror remain owned by the Palace.
// Only the traveller, two rests and the portable test strip move with us.
import {createProbeTransport} from './probe-transport.js';
import {nativePose,nativeTarget} from './probe-native-map.js';
import {analyzer} from './physics-hardware.js';
import {receipt} from './probe-state.js';

const ink='#142f30',paper='#fff5de',brass='#ffd085',mint='#9ee7d5';
export function buildStation(T,line,api,layer,driver,scan,monitor){
  const enamel=0x254848,metal=0xc49b59;
  const paints=new Map();
  function box(parent,w,h,d,x,y,z,color,metalness=.22){
    if(!paints.has(color))paints.set(color,new T.MeshStandardMaterial({color,metalness,roughness:.38}));
    const m=new T.Mesh(new T.BoxGeometry(w,h,d),paints.get(color));
    m.position.set(x,y,z);parent.add(m);return m;
  }
  function part(parent,name,x=0,y=0,z=0,yaw=0){
    const g=new T.Group();parent.add(g);g.name=name;
    g.position.set(x,y,z);g.rotation.y=yaw;return g;
  }
  const frame=part(layer,'Probe transfer stands');
  const transport=createProbeTransport(T,line,api),{shelf,chuck}=transport;
  const left=part(frame,'Workpiece rest',-.278,1.102,-.472,.38);
  const right=part(frame,'Transfer rest',.261,1.102,-.472,-.38);
  left.add(shelf);frame.add(chuck);
  for(const g of [left,right]){
    box(g,.234,.016,.234,0,-.023,0,enamel);
    box(g,.236,.003,.235,0,-.029,0,metal,.65);
    box(g,.037,.46,.034,0,-.26,-.067,0x77888a,.6);
    box(g,.049,.61,.046,0,-.797,-.067,enamel);
    box(g,.205,.018,.19,0,-1.093,-.018,0x343e3e);
    box(g,.024,.018,.126,0,-.024,-.155,0x738585,.56);
    box(g,.019,.091,.019,0,.023,-.21,0x738585,.56);
  }
  box(right,.222,.01465,.222,0,-.007675,0,0x213432);
  const jaws=[];
  for(const side of [-1,1]){
    const g=part(right,'Spring guide',side*.109,0,0);
    box(g,.009,.007,.109,0,.001,0,metal,.65);
    box(g,.004,.005,.105,-side*.005,.001,0,0x131e20);
    jaws.push(g);
  }
  // The strip is an accessory with its own contacts. Do not add training
  // pads to a mask, to the wafer or to an instrument's source geometry.
  const reader=part(right,'Probe model test strip',0,-.012,.064);
  const strip=part(reader,'Transfer contacts',0,0,.019);
  box(strip,.136,.012,.011,0,.006,.054,0x416e67);
  const meter=part(frame,'Portable readout',.357,1.257,-.60,-.55);
  const updateReader=analyzer(T,line,reader,strip,api,box,meter);
  const index=api.screen(meter,'Probe transfer status',0,.068,.002,.31,.065);
  index.width=1024;index.height=216;
  box(meter,.321,.076,.015,0,.068,-.008,enamel);
  const deck=part(frame,'Probe traveller',-.362,1.349,-.598,.55);
  box(deck,.338,.328,.018,0,0,-.012,enamel);
  box(deck,.341,.331,.004,0,0,-.022,metal,.54);
  const panel=api.screen(deck,'Read the probe order',0,.065,.001,.317,.178);
  panel.width=1024;panel.height=576;
  const arms=[left,right].map(rest=>box(frame,.018,.018,1,0,0,0,0x748885,.5));
  const base=new T.Vector3(),tip=new T.Vector3(),axis=new T.Vector3(0,0,1);
  function reach(i,rest,panel,y){
    rest.updateMatrix();panel.updateMatrix();
    base.set(0,.056,-.21).applyMatrix4(rest.matrix);
    tip.set(0,y,-.035).applyMatrix4(panel.matrix);
    const arm=arms[i];
    arm.position.lerpVectors(base,tip,.5);
    arm.scale.z=base.distanceTo(tip);
    arm.quaternion.setFromUnitVectors(axis,tip.sub(base).normalize());
  }
  const labels={},keys=[
    ['automatic','AUTO'],['autoOnce','ONE'],['autoRate','1×'],['manual','MAN'],
    ['lock','LOCK','lever'],['align','ALIGN','dial'],['run','RUN'],['next','NEXT'],
    ['prevProbe','‹ KIT'],['nextProbe','KIT ›'],['page','PAGE'],['panel','PANEL']
  ];
  const aux=[['fault','FAULT'],['select','ID +','dial'],['model','MODEL']];
  if(['02','03','09'].includes(line.id))aux.push(['face',line.id==='03'?'FACE':'BANK']);
  function button(p,[id,label,mode='button'],x,y,w,h){
    const cap=box(p,w,h,.011,x,y,.005,0x111e1f);
    const face=document.createElement('canvas');face.width=288;face.height=116;
    const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
    const tag=new T.Mesh(new T.PlaneGeometry(w-.004,h-.003),new T.MeshBasicMaterial({map,toneMapped:false}));
    tag.position.z=.0057;cap.add(tag);
    api.control(p,id,label,x,y,.009,w,h,.015,mode);
    labels[id]=(name,color=paper)=>{
      const c=face.getContext('2d');c.fillStyle=color;c.fillRect(0,0,288,116);
      c.fillStyle=ink;c.font='bold 73px Arial';c.textAlign='center';c.fillText(name,144,85,262);
      map.needsUpdate=true;
    };
    labels[id](label);
    return cap;
  }
  const buttons=keys.map((key,i)=>button(deck,key,(i%4-1.5)*.081,-.05-.043*Math.floor(i/4),.078,.039));
  box(meter,.32,.05,.019,0,-.053,-.01,enamel);
  aux.forEach((key,i)=>button(meter,key,(i-(aux.length-1)*.5)*.078,-.053,.074,.037));
  const marker=new T.Mesh(new T.TorusGeometry(.022,.002,6,32),new T.MeshBasicMaterial({color:0xffbd66,toneMapped:false}));
  marker.name='Instrument landmark';frame.add(marker);
  const world=new T.Matrix4(),inverse=new T.Matrix4(),local=new T.Matrix4();
  const q=new T.Quaternion(),v=new T.Vector3(),one=new T.Vector3(1,1,1),focus=new T.Vector3();
  const cart=new T.Matrix4(),approach=new T.Matrix4(),r=new T.Euler();
  let land,last='',lastKeys='',lastLabel='',spread=0;
  function place(s,display,a){
    const {info,root,group,step,insertion:u}=display;
    marker.visible=false;
    frame.updateWorldMatrix(true,false);
    inverse.copy(frame.matrixWorld).invert();
    right.updateMatrix();cart.copy(right.matrix);
    cart.decompose(chuck.position,chuck.quaternion,chuck.scale);
    chuck.userData.staged=true;
    if(!group||!root)return;
    group.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);
    world.multiplyMatrices(group.matrixWorld,root.matrixWorld);
    local.multiplyMatrices(inverse,world);
    if(info.kind!=='native'){
      if(info.target&&!receipt(step)&&!s.preview){
        marker.position.fromArray(nativeTarget(info,root)??info.target).applyMatrix4(local);
        marker.lookAt(frame.getWorldPosition(focus).setY(land.y+1.44));
        marker.translateZ(.023);
        marker.visible=true;
      }
      return;
    }
    if(!u){driver.pose();return;}
    // First lift clear of the right-hand guide. Follow the authored path
    // only after reaching its entry pose. Reverse the same path to unload.
    const pose=nativePose(step,Math.max(0,(u-.28)/.72),land.station,root);
    driver.pose(pose.nodeOps,info.hideNodes);
    approach.compose(v.fromArray(pose.position),q.setFromEuler(r.set(...pose.rotation,'XYZ')),one);
    local.multiply(approach).decompose(v,q,one);one.set(1,1,1);
    const t=Math.min(1,u/.28),p=t*t*(3-2*t);
    chuck.position.lerp(v,p);chuck.position.y+=.085*Math.sin(Math.PI*p);
    chuck.quaternion.slerp(q,p);chuck.userData.staged=false;
  }
  function displayIndex(s,a,info,root){
    const title=s.preview?'MODEL   /   ENLARGED VIEW':
      a.problem?'HOLD  /  PANEL TO RETRY':info.id+'   /   '+(info.kind==='record'?'RECORD ONLY':receipt(driver.display().step)?'STAGED  /  REVIEW':
        info.kind==='native'?'NATIVE FIXTURE':'STAGED BESIDE INSTRUMENT');
    const note=s.preview?'BACK restores your workpiece':a.problem||
      (info.kind!=='record'&&info.id==='01-01'?'Console uses a two-contact sample':null)||
      (info.kind!=='record'&&info.id==='05-07'?'The probe tips touch a reference resistor':null)||
      (info.targetLabel&&root&&!receipt(driver.display().step)?'Ring · '+info.targetLabel:info.reason);
    const value=title+note+s.serial+a.commands;
    if(value===lastLabel)return;lastLabel=value;
    const c=index.getContext('2d');
    c.fillStyle=ink;c.fillRect(0,0,1024,216);
    c.font='bold 52px Arial';c.fillStyle=brass;c.fillText(title,24,62,976);
    c.font='41px Arial';c.fillStyle=paper;c.fillText(note,24,124,976);
    c.fillStyle=mint;c.font='bold 38px monospace';c.fillText(s.serial+'   /   '+a.commands+' PANEL ACTIONS',24,186,976);
    index.refresh();
  }
  return {
    remount:true,
    visit(s,stop){
      land=stop;frame.position.set(stop.x,stop.y,stop.z);frame.rotation.y=stop.yaw;
      driver.visit(s,stop);last=lastKeys=lastLabel='';
    },
    enabled:id=>land?.station===id,
    travel:id=>['prevProbe','nextProbe','next','log'].includes(id),
    occluded:driver.occluded,gate:()=>null,item:()=>transport.item,
    update(s,held,dt){
      const display=driver.display(),{info,step,root}=display,a=driver.status(s);
      const elapsed=a.mode==='paused'?0:dt;
      // Swing both instruments outward during playback to leave an
      // uninterrupted view of the machine and the workpiece in transit.
      const open=a.mode==='manual'?0:1;
      spread+=(open-spread)*(1-Math.exp(-8*elapsed));
      deck.position.x=-.362-.128*spread;
      meter.position.x=.357+.128*spread;
      deck.rotation.y=.55+.14*spread;meter.rotation.y=-deck.rotation.y;
      reach(0,left,deck,-.118);reach(1,right,meter,-.055);
      place(s,display,a);
      transport.update(s,held,a,elapsed);
      const closed=s.locked&&info.kind!=='native';
      for(const jaw of jaws){
        const limit=Math.min(.109,Math.max(.033,(transport.item.group.getObjectByName('Current article')?.userData.width||.2)/2+.007));
        const x=closed?limit:.11;
        jaw.position.x+=(Math.sign(jaw.position.x)*x-jaw.position.x)*(1-Math.exp(-20*elapsed));
      }
      buttons[4].position.z=.005+.013*Math.abs(api.travel('lock')||0);
      reader.visible=s.index===line.total-1||s.physics.down||s.physics.page===2;
      updateReader(s,elapsed);
      displayIndex(s,a,info,root);
      const b=s.physics;
      const state=[a.caption,s.serial,s.page,s.index,s.history.length,s.seat,s.locked,s.ack,s.offset,s.preview,s.fault,s.face,
        s.bank,s.traceBack,s.running,Math.round(s.progress*50),held.length,b.knob,b.channel,b.page,b.step,b.freq,b.load,b.down,JSON.stringify(b.values),JSON.stringify(b.targets)].join('/');
      if(state!==last){
        const lot=scan.data(s,state,()=>{last='';});
        monitor(panel,line,s,land,held,lot,{...a,native:true,caption:a.mode==='manual'&&!a.problem?driver.model.hint(s,land.station,held):a.caption});
        last=state;
      }
      const flags=[a.mode,a.rate,b.page,s.page,s.locked,s.ack,s.running,s.preview,s.fault>0,s.history.length].join('/');
      if(flags!==lastKeys){
        labels.automatic(a.mode==='running'?'PAUSE':a.mode==='paused'?'RESUME':'AUTO',mint);
        labels.manual('MAN',a.mode==='manual'?brass:paper);labels.autoRate(a.rate+'×');
        labels.lock(s.locked?'FREE':'LOCK',s.locked?mint:brass);
        labels.align(receipt(step)?s.ack?'ACK ✓':'ACK':'ALIGN',mint);
        labels.run(s.running?a.mode==='manual'?'STOP':'PAUSE':receipt(step)?'FILE':'RUN',brass);
        labels.select(s.page===4&&!b.page?'EVENT':'ID +');labels.fault(s.fault?'CLEAR':'FAULT');
        labels.model(s.preview?'BACK':'MODEL',brass);labels.panel('PANEL',mint);
        labels.page(!s.page&&s.history.length&&!b.page?'CHANGES':'PAGE');
        lastKeys=flags;
      }
    },
    dispose:transport.dispose
  };
}
