// A front attachment for stations with a fixed housing, a sealed opening
// or a different sample size. The drawer takes the actual transferable
// article. All dimensions here describe the *virtual attachment*, not
// measured internals of the equipment behind it. No independently running
// exhibit or second process clock. Progress, pause, reverse and cancellation
// are all driven by the same work order as the hand controls.
const heads={
  '02-06':['field','Projection slide'],
  '02-07':['spin','Spin insert'],
  '03-03':['target','Deposition drawer'],
  '03-08':['ring','Coating drawer'],
  '03-12':['coil','Plasma slide'],
  '04-03':['plenum','Etch drawer'],
  '04-08':['wheel','Grinding slide'],
  '04-09':['pad','Planarization slide']
};
export const supportsDrawer=id=>Object.hasOwn(heads,id);
export const drawerName=id=>heads[id]?.[1];

function smooth(t){
  const x=Math.min(1,Math.max(0,t));
  return x*x*(3-2*x);
}
const turn=2*Math.PI;
const steel=0x91a6a9,graphite=0x203b44,brass=0xd6aa5d,ceramic=0xe6dcc8,blue=0x255665;

// Keep the drive and process heads between the handoff rests. The inner
// edges are at -125 and +108 mm in the operator frame. Forward stop leaves
// the full diameter clear of the spindle. Rear stop is in front of the case.
export function createDrawer(T,frame,api,box,part){
  const x=-.008,y=1.115,front=-.41,back=-.637,seat=new T.Vector3();
  const mount=part(frame,'Workpiece drawer',x,y,back);
  mount.visible=false;
  const parts=new Map(),stock=new Map();
  function turned(parent,name,r,h,u,v,w,color,finish=.54){
    const key=r+'/'+h;
    if(!parts.has(key))parts.set(key,new T.CylinderGeometry(r,r,h,40));
    if(!stock.has(color))stock.set(color,new T.MeshStandardMaterial({color,metalness:finish,roughness:.41}));
    const m=new T.Mesh(parts.get(key),stock.get(color));
    m.name=name;m.position.set(u,v,w);parent.add(m);return m;
  }
  function ring(parent,name,r,t,u,v,w,color){
    const m=new T.Mesh(new T.TorusGeometry(r,t,6,48),stock.get(color));
    m.name=name;m.position.set(u,v,w);m.rotation.x=Math.PI/2;parent.add(m);return m;
  }
  // Tie both existing posts together below the handoff plane. A slider
  // rides on paired guideways with the two stops outside the seating area.
  box(mount,.54,.037,.042,0,-.084,.165,graphite);
  box(mount,.206,.031,.35,0,-.051,.062,blue);
  box(mount,.14,.026,.17,0,-.052,.285,blue);
  for(const sign of [-1,1]){
    box(mount,.018,.024,.44,.084*sign,-.029,.112,steel,.78);
    box(mount,.004,.022,.44,.084*sign,-.026,.112,graphite);
    box(mount,.014,.221,.023,.096*sign,.056,-.122,graphite);
    box(mount,.005,.176,.009,.096*sign,.080,-.108,brass);
  }
  box(mount,.212,.02,.05,0,.159,-.111,blue);
  for(const sign of [-1,1])box(mount,.016,.019,.16,sign*.096,.159,-.035,blue);
  const bridge=box(mount,.182,.019,.023,0,.159,0,steel,.62);
  const shoe=box(mount,.039,.025,.034,0,.147,0,blue);
  const guide=turned(mount,'Quill',.017,.119,0,.102,0,steel);
  const carriage=part(mount,'Linear sled');
  box(carriage,.212,.013,.212,0,-.0165,0,steel,.67);
  box(carriage,.207,.003,.207,0,-.0085,0,graphite);
  const spindle=part(carriage,'Workpiece spindle');
  const disc=turned(spindle,'Lapped face',.102,.007,0,-.0035,0,graphite,.15);
  const plate=box(spindle,.203,.007,.203,0,-.0035,0,graphite);
  turned(spindle,'Hub',.012,.0001,0,.00005,0,brass);
  for(const radius of [.035,.054,.078,.094]){
    ring(spindle,'Concentric datum',radius,.00035,0,-.0003,0,steel);
  }
  const pins=[];
  for(const sign of [-1,1]){
    const pin=part(spindle,'Rim stop');
    box(pin,.004,.006,.009,0,.001,0,brass,.7);
    box(pin,.001,.003,.006,-.002*sign,.0015,0,graphite,.05);
    pins.push({sign,pin});
    box(carriage,.01,.01,.026,.041*sign,-.017,.117,steel);
  }
  const grip=box(carriage,.093,.014,.015,0,-.017,.129,brass,.68);
  grip.name='Drawer handle';
  api.control(carriage,'tool/lock','Slide and secure the workpiece',0,-.017,.13,.102,.031,.036,'lever');
  const dial=part(carriage,'Registration wheel',-.081,-.017,.12);
  turned(dial,'Registration wheel rim',.016,.023,0,0,0,graphite).rotation.x=Math.PI/2;
  box(dial,.003,.013,.002,0,.008,.012,ceramic);
  api.control(carriage,'tool/align','Register the field',-.081,-.017,.12,.04,.04,.039,'dial');
  const start=turned(carriage,'Cycle switch',.015,.016,.081,-.017,.117,0x329575,.2);
  start.rotation.x=Math.PI/2;
  api.control(carriage,'tool/start','Run this operation',.081,-.017,.118,.04,.04,.033);

  const ram=part(mount,'Tool slide');
  turned(ram,'Head clamp',.027,.015,0,.031,0,graphite);
  const tips={};
  for(const [key,title] of Object.values(heads)){
    const tip=tips[key]=part(ram,title);tip.visible=false;
  }
  const field=tips.field;
  turned(field,'Objective',.021,.021,0,.014,0,graphite);
  turned(field,'Aperture',.017,.007,0,.0035,0,brass);
  turned(field,'Lens',.012,.002,0,.0005,0,0x608794);
  const patch=part(mount,'Active projection field');
  for(const sign of [-1,1]){
    box(patch,.022,.0006,.001,0,0,sign*.009,0x8accff);
    box(patch,.001,.0006,.018,sign*.011,0,0,0x8accff);
  }
  turned(tips.spin,'Dispense arm',.009,.02,0,.015,0,ceramic);
  turned(tips.spin,'Dispense orifice',.002,.007,0,.0035,0,steel);
  const shutter=part(tips.target,'Rotating target shield');
  turned(shutter,'Target',.05,.017,0,.014,0,steel);
  turned(shutter,'Shutter',.041,.005,0,.003,0,graphite);
  box(shutter,.029,.001,.004,.024,0,0,brass);
  turned(tips.ring,'Gas distributor',.03,.02,0,.015,0,steel);
  for(const radius of [.034,.047,.060])ring(tips.ring,'Distribution ring',radius,.0023,0,.007,0,brass);
  box(tips.ring,.123,.004,.006,0,.011,0,steel);
  turned(tips.coil,'Window',.044,.023,0,.012,0,ceramic);
  for(let i=0;i<4;i++)ring(tips.coil,'Induction coil',.046,.002,0,.004+i*.006,0,brass);
  turned(tips.plenum,'Distribution head',.069,.02,0,.014,0,steel);
  ring(tips.plenum,'Shield ring',.067,.003,0,.004,0,graphite);
  // One mesh for the whole radial perforation pattern.
  const ports=new T.InstancedMesh(new T.CylinderGeometry(.002,.001,.001,8),stock.get(graphite),36);
  ports.name='Plenum openings';
  for(let i=0;i<36;i++){
    const r=i<12?.028:.05,a=i<12?i*turn/12:i*turn/24;
    ports.setMatrixAt(i,new T.Matrix4().makeTranslation(r*Math.cos(a),.0039,r*Math.sin(a)));
  }
  tips.plenum.add(ports);
  const glow=ring(ram,'Discharge indicator',.053,.0024,0,.003,0,brass);
  glow.material=new T.MeshBasicMaterial({color:0x83dafa,transparent:true,depthWrite:false,toneMapped:false});
  for(const [head,label,color] of [[tips.wheel,'Grinding wheel',0x69777b],[tips.pad,'Compliant pad',0xbe905c]]){
    turned(head,'Backing plate',.055,.015,0,.015,0,steel);
    turned(head,label,.054,.008,0,.004,0,color,.1);
    box(head,.017,.004,.003,.045,.023,0,brass);
  }

  return function update(s,display,auto,dt,chuck){
    const {info,insertion:u}=display;
    mount.visible=info.kind==='fixture'&&supportsDrawer(info.id);
    if(!mount.visible)return false;
    const kind=heads[info.id][0];
    for(const k in tips)tips[k].visible=k===kind;
    const data=chuck.getObjectByName('Current article')?.userData;
    const width=data?.width||.20,depth=data?.depth||width;
    const faceW=data?.fieldWidth||width,faceD=data?.fieldDepth||depth;
    const height=(data?.height||.005)+(display.step?.surfaceFeatures?.carrierAfter?.valueOf()===true ? .0052 : 0);
    const rectangular=width!==depth||data?.shape!=='wafer';
    disc.visible=!rectangular;
    plate.visible=rectangular;
    const feed=smooth((u-.45)/.55);
    const closing=smooth((u-.33)/.12);
    carriage.position.z=(front-back)*(1-feed);
    grip.position.z=.129+.012*Math.abs(api.travel('tool/lock')||0);
    for(const {sign,pin} of pins)pin.position.x=sign*(.103-(.103-width/2-.0026)*closing);
    // No wall-clock animation. Pause freezes the slide, aperture, switch,
    // tool and article together. Stop retracts without silently filing.
    const p=u===1&&s.running?s.progress:0;
    const down=smooth(p/.21)*smooth((1-p)/.21);
    const run=smooth((p-.18)/.64);
    dial.rotation.z=-(s.offset||0)*.37;
    start.position.z=.117-.006*down;
    const spot=kind==='field',spin=kind==='spin',polish=kind==='wheel'||kind==='pad';
    const dx=spot?Math.min(faceW*.31,.058):polish?Math.min(faceW*.18,.042):0;
    const dz=spot?Math.min(faceD*.25,.031):0;
    const lat=turn*run;
    const lateral=down*dx*(spot?Math.sin(3*lat):Math.sin(lat))+.001*(s.offset||0)*feed;
    const cross=down*dz*(run*2-1);
    // The quill traverses on the rear bridge. Transfer occurs with it
    // fully raised. Contact tools land only on the tracked central area.
    const reach=polish?0:spot?.023:spin?.01:.039;
    ram.position.set(lateral,.113+(height+reach-.113)*down,cross);
    bridge.position.z=cross;
    shoe.position.set(lateral,.147,cross);
    guide.position.set(lateral,.0875+ram.position.y/2,cross);
    guide.scale.y=(.105-ram.position.y+.01)/.119;
    const wheelScale=Math.min(1,Math.min(faceW,faceD)*.60/.11);
    for(const tool of [tips.wheel,tips.pad]){
      tool.scale.set(wheelScale,1,wheelScale);
      tool.rotation.y=turn*(kind==='wheel'?4:2)*run;
    }
    shutter.rotation.y=turn*run;
    spindle.rotation.y=spin?turn*4*run:0;
    patch.visible=spot&&down>.75;
    patch.position.set(lateral,height+.00025,cross);
    glow.visible=(kind==='plenum'||kind==='coil'||kind==='target')&&down>.15;
    glow.material.opacity=down*(kind==='plenum'?.72+.23*Math.cos(lat*5):.85);
    if(u>0){
      // First rise vertically over the transfer rest and its guides,
      // then clear the front edge of the bridge. Only a seated article
      // may travel down the guideways. Reverse the identical path to unload.
      const lift=.063*(smooth(u/.09)-smooth((u-.25)/.08));
      const handoff=smooth((u-.065)/.21);
      chuck.position.lerp(seat.set(x,y+.00035,back+carriage.position.z),handoff);
      chuck.position.y+=lift;
      chuck.quaternion.slerp(spindle.quaternion,handoff);
      chuck.userData.surface=true;
    }
    return true;
  };
}
