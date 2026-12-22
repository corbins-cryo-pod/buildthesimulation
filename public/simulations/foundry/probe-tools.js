// Movable bench fixtures for the Palace probe carrier. Dimensions in mm inside
// the scaled group. Travel is illustrative, deliberately clear of the enlarged
// exhibit envelope (160 × 110 × 85 mm). No dimensions describe a process tool.
const stations = {
  '01-01':'drawing', '01-05':'reader',
  '02-01':'aligner', '02-03':'writer', '02-06':'projection', '02-07':'coating', '02-12':'objective',
  '03-01':'evaporation', '03-02':'evaporation', '03-03':'sputter', '03-07':'film',
  '03-08':'film', '03-12':'plasma',
  '04-01':'plasma', '04-02':'inductive', '04-03':'deep', '04-06':'bath', '04-07':'saw',
  '04-08':'grinder', '04-09':'polisher',
  '05-01':'stylus', '05-02':'objective', '05-07':'probes', '06-07':'flow',
  '08-02':'bonder', '08-04':'placement', '08-10':'dispenser',
  '09-01':'cell', '09-02':'analyzer', '09-03':'probes', '09-12':'cell',
  '10-13':'reader', '12-01':'objective', '16-09':'press', '16-11':'intake', '16-13':'connector'
};
function fixture(s){
  if(s.mode==='external'||s.nativeHold)return 'receipt';
  if(s.mode==='review'||s.nonphysical||s.effect==='none')return 'drawing';
  // Reference replays use this independent teaching mechanism. They never
  // drive an Equipment Register asset or move its carrier poses.
  if(s.effect==='fill'&&s.equipmentId==='04-09')return 'comparator';
  if(s.equipmentId==='12-01'&&s.effect==='assemble'){
    if(/wind/i.test(s.machine))return 'roller';
    if(/fold/i.test(s.machine))return 'press';
  }
  if(s.equipmentId==='08-10'&&s.effect==='assemble')return 'placement';
  if(s.equipmentId==='09-12'&&/cylinder/i.test(s.machine))return 'roller';
  if(s.equipmentId==='03-03'&&s.kind==='inspection')return 'objective';
  // A machine name or an action verb in prose does not establish capability.
  if(s.mode==='reference'&&!s.equipmentId)return 'comparator';
  return stations[s.equipmentId]||'receipt';
}

const tau = 2*Math.PI;
const clamp = x=>Math.max(0,Math.min(1,x));
function ease(p,a,b){
  const t=clamp((p-a)/(b-a));
  return t*t*(3-2*t);
}

export function makeTool(T,stage){
  const key=fixture(stage);
  const group=new T.Group();
  group.scale.setScalar(.001);
  group.name='Probe fixture · '+key;
  group.userData={fixture:key,station:stage.equipmentId||'',role:stage.mode,
    description:'Enlarged teaching fixture. Motion illustrates a task, with no calibration or qualification.'};
  const boxGeo=new T.BoxGeometry(), cylinderGeo=new T.CylinderGeometry(1,1,1,24);
  const paint=color=>new T.MeshStandardMaterial({color,roughness:.51,metalness:.24});
  const light=(color,opacity=1)=>new T.MeshBasicMaterial({color,toneMapped:false,
    transparent:opacity<1,opacity,depthWrite:opacity===1});
  const enamel=paint(0x486d69), iron=paint(0x233738),steel=paint(0xb2c6c4),
    ivory=paint(0xf1e4bd),brass=paint(0xc99656),signal=light(0x64ffc1);
  const part=(parent,x,y,z,name)=>{
    const o=new T.Group();o.name=name;o.position.set(x,y,z);parent.add(o);return o;
  };
  function mesh(parent,geo,mat,x,y,z,w,h,d){
    const o=new T.Mesh(geo,mat);
    o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o;
  }
  const box=(parent,mat,...dims)=>mesh(parent,boxGeo,mat,...dims);
  function cylinder(parent,mat,x,y,z,r,h,axis='y'){
    const o=mesh(parent,cylinderGeo,mat,x,y,z,r,h,r);
    if(axis==='z')o.rotation.x=tau/4;
    if(axis==='x')o.rotation.z=tau/4;
    return o;
  }
  // Only the side guides meet the carrier. Leave the sight line from the
  // front open even for a low seated viewpoint and avoid a second floor.
  const jaws=[];
  for(const side of [-1,1]){
    const x=side*101;
    box(group,iron,x,4,0,36,8,146);
    box(group,enamel,x,10,-8,33,5,119);
    box(group,steel,x,13,6,9,2,81);
    for(const z of [-58,62])cylinder(group,brass,x,z>0?9:13,z,4,3);
    const jaw=part(group,x,0,0,'Registration jaw');
    box(jaw,steel,0,9,6,17,11,36);
    box(jaw,brass,-side*7,6,6,5,9,26);
    box(jaw,iron,1,16,6,9,3,20);
    jaws.push([side,jaw]);
  }
  box(group,iron,0,5,-69,188,10,16);
  box(group,signal,0,11,-69,48,3,5);
  let animate=()=>{};
  // This rack records a handoff. No tool passes over the specimen.
  if(key==='receipt'||key==='intake'||key==='drawing'||key==='reader'){
    const ticket=key==='receipt', bus=key==='reader';
    const holder=part(group,0,10,-70,'Document rack');
    box(holder,enamel,0,21,0,158,42,11);
    box(holder,iron,0,26,6,138,24,3);
    if(bus){
      for(let i=0;i<12;i++)box(holder,brass,i*11-60,23,8,6,15,2);
      const cursor=box(holder,signal,-60,37,9,8,3,2);
      animate=(_,p)=>{cursor.position.x=-60+11*Math.round(p*11);};
    }else{
      const slip=part(holder,0,0,0,'Traveler');
      box(slip,ivory,0,53,2,119,41,2);
      box(slip,ticket?paint(0xcc6630):enamel,-40,62,3.3,28,14,1);
      for(let i=0;i<4;i++)box(slip,iron,14,47+6*i,3.3,58+i*4,2,1);
      if(key==='drawing'){
        box(slip,enamel,-40,46,3.3,25,2,1);
        box(slip,enamel,-40,46,3.3,2,10,1);
      }
      animate=(lift,p)=>{slip.position.y=lift*14+(p===1?3:0);};
    }
  }else if(key==='flow'||key==='cell'||key==='bath'){
    // Sight tubes stay outside the dry carrier. The markers show motion,
    // never a measured flow rate, bath chemistry or live impedance.
    const flow=key==='flow',cell=key==='cell';
    const glass=light(0x99e6e4,.24),color=light(cell?0xefa758:0x74ccfa,.8);
    const markers=[];
    for(const side of [-1,1]){
      const x=side*103;
      cylinder(group,iron,x,24,-38,13,24);
      cylinder(group,glass,x,69,-38,11,66);
      cylinder(group,steel,x,105,-38,12,7);
      for(let i=1;i<5;i++)box(group,ivory,x+side*6,36+i*12,-28,6,1,1);
      markers.push(cylinder(group,color,x,67,-38,9,flow?10:47));
      if(cell){
        cylinder(group,brass,x,73,-38,2,91);
        cylinder(group,iron,x,118,-38,6,10);
      }
    }
    box(group,enamel,0,55,-71,202,12,11);
    box(group,steel,0,68,-71,201,5,5);
    if(!cell)box(group,glass,0,35,-64,172,54,3);
    animate=(lift,p)=>{
      markers.forEach((o,i)=>{
        o.position.y=flow?47+40*(i?1-p:p):67+lift*(i?-7:7);
      });
    };
  }else{
    // Rear bridge with a travelling carriage and a telescoping vertical slide.
    for(const side of [-1,1]){
      const x=side*103;
      box(group,enamel,x,74,-62,24,125,24);
      box(group,steel,x,84,-49,11,100,3);
      box(group,iron,x,135,-62,31,28,28);
      cylinder(group,brass,x,135,-47,6,4,'z');
    }
    for(const y of [129,141])cylinder(group,steel,0,y,-63,3.5,192,'x');
    const sled=part(group,0,0,0,'Cross slide');
    box(sled,enamel,0,135,-63,45,28,29);
    box(sled,iron,0,135,-29,19,12,58);
    box(sled,stage.mode==='reference'?brass:ivory,0,142,-31,14,2,34);
    const head=part(sled,0,130,0,'Tool head');
    box(head,enamel,0,5,0,32,23,27);
    box(head,signal,0,7,14,16,3,2);
    const moving=[];
    let sweep=46,drop=10;
    const optic=(r=12)=>{
      cylinder(head,steel,0,-10,0,r+2,12);
      cylinder(head,iron,0,-18,0,r,6);
      cylinder(head,brass,0,-21,0,r+1,2);
      cylinder(head,light(0x96e8ff),0,-23,0,r-2,2);
    };
    const beam=(color,w,d)=>{
      const b=box(head,light(color,.25),0,-62,0,w,74,d);
      moving.push((a)=>{b.visible=a>.35;b.material.opacity=.11+.21*a;});
    };
    if(['comparator','objective','projection','writer','aligner'].includes(key)){
      optic(key==='projection'?17:11);
      if(key==='aligner'||key==='projection'){
        sweep=9;
        box(head,light(0x9acee2,.25),0,-25,0,108,2,70);
        for(const x of [-44,44]){
          box(head,iron,x,-24,15,11,1,2);
          box(head,iron,x,-24,15,2,1,11);
        }
      }
      if(key==='objective'||key==='comparator'){
        for(const side of [-1,1])cylinder(head,iron,side*11,14,4,6,12,'z');
      }
      beam(key==='writer'?0xc997ff:0x78e0ef,key==='writer'?2:28,key==='comparator'?2:15);
    }else if(['evaporation','sputter','film','plasma','inductive','deep'].includes(key)){
      const reactor=['plasma','inductive','deep'].includes(key);
      sweep=0;
      cylinder(head,iron,0,-10,0,41,8);
      cylinder(head,steel,0,-16,0,45,5);
      cylinder(head,reactor?ivory:brass,0,-20,0,33,3);
      if(key==='inductive'||key==='deep'){
        for(let i=0;i<(key==='deep'?4:2);i++){
          const ring=new T.Mesh(new T.TorusGeometry(32,2,6,32),brass);
          ring.rotation.x=tau/4;ring.position.y=i*5-4;head.add(ring);
        }
      }
      const field=light(reactor?0xd09dff:key==='sputter'?0x67e2ff:0xffdc8e,.17);
      const plume=new T.Mesh(new T.CylinderGeometry(key==='evaporation'?6:31,46,74,32,1,true),field);
      plume.position.y=-59;head.add(plume);
      moving.push((a,p)=>{plume.visible=a>.4;field.opacity=a*(.18+.06*Math.sin(tau*p*(key==='deep'?6:2)));});
    }else if(key==='saw'||key==='grinder'||key==='polisher'||key==='roller'){
      const wheel=part(head,0,-12,0,'Arbor');
      if(key==='saw'){
        drop=6;
        cylinder(head,iron,0,-5,0,7,27,'z');
        cylinder(wheel,steel,0,0,14,19,3,'z');
        cylinder(wheel,brass,0,0,17,7,4,'z');
        box(wheel,iron,0,13,16,3,7,1);
      }else if(key==='roller'){
        sweep=0;
        cylinder(wheel,steel,0,0,0,11,127,'x');
        for(const x of [-58,58])cylinder(wheel,brass,x,0,0,13,8,'x');
        box(wheel,iron,0,10,1,109,2,4);
      }else{
        sweep=28;
        cylinder(wheel,steel,0,0,0,30,13);
        cylinder(wheel,key==='grinder'?iron:ivory,0,-10,0,34,9);
        box(wheel,brass,24,7,0,11,2,5);
      }
      const axis=key==='saw'?'z':key==='roller'?'x':'y';
      moving.push((a,p)=>{wheel.rotation[axis]=tau*ease(p,.08,.92)*(key==='roller'?2:5);});
    }else if(['probes','analyzer','connector','press','placement'].includes(key)){
      const tips=key==='analyzer'?4:key==='connector'?12:2;
      const plate=key==='press'||key==='placement';
      const reach=plate?45:62;
      sweep=plate?8:4;drop=8;
      box(head,steel,0,-9,0,2*reach+9,9,17);
      if(plate){
        box(head,iron,0,-18,0,2*reach,10,44);
        box(head,ivory,0,-24,0,2*reach,3,42);
      }else for(let i=0;i<tips;i++){
        const x=reach*(2*i/(tips-1)-1);
        cylinder(head,iron,x,-16,0,tips===12?4:6,11);
        cylinder(head,brass,x,-24,0,2,10);
      }
    }else{ // Stylus, wire bonder, coating arm and encapsulation dispenser.
      cylinder(head,steel,0,-12,0,7,16);
      cylinder(head,brass,0,-23,0,2,10);
      drop=8;
      if(key==='bonder'){
        cylinder(head,iron,15,-7,0,9,12,'z');
        cylinder(head,brass,15,-7,7,5,3,'z');
        box(head,brass,8,-14,6,1,19,1).rotation.z=-.77;
        moving.push((a,p)=>{head.position.y+=3*a*Math.sin(tau*p*6);});
      }else if(key==='stylus'){
        box(head,iron,9,-25,0,21,3,4);
        cylinder(head,brass,18,-28,0,1.5,6);
      }else{
        const bead=cylinder(head,light(0xe6bc68,.65),0,-41,0,2.7,7);
        moving.push((a,p)=>{bead.visible=a>.8;bead.position.y=-33-60*((p*6)%1);});
      }
    }
    animate=(lift,p)=>{
      sled.position.x=-sweep+2*sweep*ease(p,.17,.83);
      head.position.y=130-drop*lift;
      for(const move of moving)move(lift,p);
    };
  }
  function update(progress,locked,running){
    const p=clamp(Number.isFinite(progress)?progress:0);
    const active=!!running&&!!locked;
    for(const [side,jaw] of jaws)jaw.position.x=side*(locked?89.5:101);
    signal.color.setHex(active?0xffbc47:locked?0x67ffd0:0x688889);
    animate(active?ease(p,0,.17)*(1-ease(p,.83,1)):0,active||p===1?p:0);
  }
  update(0,false,false);
  return {group,update};
}
