// A common removable 580 mm pedestal exposes the dry carrier, the latch
// and the moving sections of each instrument at a reachable scale.
import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial} from 'three';
import {joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {head} from './volume-heads.js';
import {ids,instruments,isStack,consoleId,sliceRaster,position} from './volume.js';
import {instrumentDisplay,resliceDisplay,cloud} from './volume-display.js';

const half=Math.PI/2,tau=2*Math.PI;
const ctrl=(id,op)=>'volume:'+id+':'+op;
const colors=[
  [0xe3e6e1,0x1f567f],[0xd8dddf,0x255e96],[0xacc1c0,0x126868],
  [0xe5e0d1,0x186167],[0xc5d4d4,0x1b5678],[0xe6e4de,0x27788d],
  [0xd3cfb8,0x9d4331],[0xc2c7bb,0x8c4438],[0xebe8dc,0x39769d],
  [0xc7d2d3,0x255277],[0xced4cb,0x902c27],[0xd3dcd1,0x127f71],
  [0xb5c1c9,0x234575],[0xdfd7cb,0x913f2c],[0xdce8e3,0x12675e],
  [0xb3c5be,0x205062]
];
const move=(x,to,d)=>x+Math.sign(to-x)*Math.min(d,Math.abs(to-x));
const ease=u=>u*u*(3-2*u);
function chassis(h,g,id){
  const {disc,box,text,steel,dark,black,skin,band}=h;
  for(const x of [-.24,.24])for(const z of [-.16,.16]){
    disc(g,black,x,.012,z,.025,.024);disc(g,steel,x,.025,z,.022,.014);
  }
  box(g,skin,0,.055,0,.574,.070,.414,.012);
  box(g,dark,0,.091,0,.567,.011,.405,.003);
  box(g,steel,0,.098,0,.548,.005,.389);
  box(g,band,-.144,.056,.206,.272,.047,.007,.002);
  box(g,skin,0,.291,-.125,.565,.44,.137,.019);
  box(g,black,-.154,.313,-.051,.247,.404,.016,.004);
  box(g,band,-.154,.524,-.023,.249,.024,.204,.005);
  box(g,skin,.126,.277,.038,.314,.507,.202,.01);
  box(g,dark,.126,.277,.14,.31,.5,.009,.004);
  box(g,band,.126,.509,.146,.294,.022,.003);
  for(const side of [-1,1]){
    for(let i=0;i<8;i++)box(g,black,.283*side,.366+i*.011,-.128,.002,.005,.071,.0005);
    for(const y of [.067,.494])disc(g,steel,.126+side*.146,y,.147,.004,.005,half);
  }
  const label=id===consoleId?'VOLUME':'D R Y  ·  '+(isStack(id)?'STACK':'IMAGE');
  text(g,id+'   /   '+label,-.144,.056,.21,.244,.035);
  text(g,id===consoleId?'SECTION REGISTER':instruments[id][0],.126,.509,.148,.248,.021);
}
function dial(api,h,g,id,op,label,x,y){
  const {disc,ring,box,text,black,steel,band,amber}=h;
  const stem=joint(g,'Encoder · '+label,x,y,.146);
  disc(g,black,x,y,.148,.04,.012,half);
  for(let i=-5;i<=5;i++){
    const a=i*.47;
    box(g,i?h.enamel:amber,x-.042*Math.sin(a),y+.042*Math.cos(a),.154,.002,i%5?.005:.008,.002,0,0,0,a);
  }
  ring(stem,steel,0,0,.017,.028,.004,0);
  disc(stem,band,0,0,.023,.03,.032,half);
  disc(stem,black,0,0,.039,.024,.004,half);
  for(let i=0;i<20;i++){
    const a=tau*i/20;
    box(stem,steel,.03*Math.sin(a),.03*Math.cos(a),.026,.002,.002,.026,0,0,0,-a);
  }
  box(stem,amber,0,.016,.042,.003,.021,.001);
  text(g,label,x,y-.049,.148,.092,.021,0,'#173039');
  api.control(g,ctrl(id,op),label,x,y,.169,.085,.078,.049,'dial');
  return (k,count)=>{stem.rotation.z=count?2.33-4.66*k/(count-1):-k*.303;};
}
function button(api,h,g,id,op,label,x,y,tone){
  const {box,text,black}=h;
  const key=joint(g,'Push key · '+label,x,y,.15);
  box(g,black,x,y,.151,.091,.064,.012,.005);
  box(key,tone,0,0,.013,.081,.049,.023,.005);
  text(key,label,0,0,.025,.078,.033,0,tone===h.red?'#9a342b':tone===h.green?'#126056':'#244465');
  const lit=joint(key,'Indicator · '+label);
  box(lit,h.lamp,0,.020,.025,.033,.004,.002);
  api.control(key,ctrl(id,op),label,0,0,.012,.083,.063,.033);
  let down=0;
  return (active,dt)=>{
    down=move(down,+active,dt*12);
    key.position.z=.15-.008*down;lit.visible=!!active;
  };
}
function lever(api,h,g,id){
  const {box,disc,text,steel,black,amber}=h;
  const code=ctrl(id,'lock'),x=.021,y=.218;
  box(g,black,x,y,.148,.054,.114,.012,.006);
  box(g,steel,x,y,.155,.022,.095,.006,.003);
  const pull=joint(g,'Stage latch',x,y,.157);
  box(pull,black,0,0,.015,.018,.013,.033,.002);
  disc(pull,amber,0,0,.035,.014,.068,0,0,half);
  for(const k of [-1,1])disc(pull,steel,k*.034,0,.035,.011,.003,0,0,half);
  text(g,'LATCH',x,.28,.164,.085,.022);
  api.control(pull,code,'Pull carrier latch',0,0,.033,.078,.038,.028,'lever');
  let value=0;
  return (closed,dt)=>{
    const gesture=Math.min(1,Math.abs(api.travel(code)??0));
    value=move(value,closed?1-gesture:gesture,dt*5);
    pull.position.y=y-.027+.054*value;
    return value;
  };
}
function rig(api,h,g,id){
  const {box,disc,ring,steel,dark,black,band,brass,text}=h;
  const [,label,values,kind]=instruments[id];
  const left=joint(g,'Cradle · '+id,-.154,0,0);
  const engine=head(h,left,kind);
  // Independent rack and carrier. The tilted TEM holder only rolls while
  // fully docked. A partial latch pull previews the travel before release.
  for(const x of [-.086,.086]){
    box(left,black,x,.107,0,.024,.012,.37,.004);
    disc(left,steel,x,.117,0,.005,.349,half);
  }
  const shuttle=joint(left,'Shuttle · '+id,0,.133,.109);
  box(shuttle,dark,0,-.007,0,.201,.015,.17,.004);
  const stage=joint(shuttle,'Specimen goniometer');
  disc(stage,band,0,.003,0,.093,.015);
  ring(stage,steel,0,.01,0,.088,.004);
  disc(stage,black,0,.012,0,.081,.006);
  for(let i=0;i<16;i++){
    const a=tau*i/16;
    box(stage,i%4?steel:brass,.085*Math.sin(a),.015,.085*Math.cos(a),.002,.001,.006,0,a);
  }
  text(shuttle,'CARRIER',0,-.006,.086,.10,.015);
  const seat=api.slot(stage,'img-'+id,'Replica seat · '+id,0,.015,0);
  const jaws=[-1,1].map(sign=>{
    const jaw=joint(stage,'Keyed clamp');
    box(jaw,steel,0,.021,0,.012,.038,.087,.002);
    box(jaw,black,-sign*.006,.030,0,.003,.018,.072);
    return jaw;
  });
  box(g,h.black,.119,.056,.209,.227,.055,.007,.002);
  box(g,h.band,.119,.056,.213,.216,.046,.008,.002);
  text(g,'TARGET   /   XY',.119,.056,.2175,.19,.031);
  api.control(g,ctrl(id,'target'),'Centre, microscope or fiducial',.119,.056,.214,.213,.049,.011);
  const lock=lever(api,h,g,id);
  const tuning=dial(api,h,g,id,'set',label,.12,.235);
  const zoom=dial(api,h,g,id,'zoom','FIELD',.224,.235);
  const scan=button(api,h,g,id,'scan','SCAN',.122,.132,h.green);
  const stop=button(api,h,g,id,'stop','STOP',.224,.132,h.red);
  const skip=isStack(id)?button(api,h,g,id,'gap','GAP 10',.021,.132,h.band):null;
  if(!skip)text(g,'REPLICA',.021,.132,.149,.087,.023);
  const screen=instrumentDisplay(api,h,g,id);
  let motion=0,dx=0,dz=0;
  return (s,held,dt)=>{
    const state=s.lab.volume,deck=state.stations[id],job=state.running[id];
    const target=lock(deck.locked,dt);
    motion=move(motion,target,3.4*dt);
    const u=ease(motion);
    dx=move(dx,-(deck.origin?.x??0)*.000022*u,.12*dt);
    dz=move(dz,(deck.origin?.y??0)*.000022*u,.12*dt);
    stage.position.x=dx;stage.position.z=dz;
    shuttle.position.z=.109*(1-u);
    jaws.forEach((jaw,i)=>jaw.position.x=(i?1:-1)*(.104-.015*u));
    seat.userData.busy=motion!==+deck.locked||!!job;
    const setting=values[deck.setting];
    engine(job?.progress??0,kind==='tilt'?setting*u:setting,stage);
    tuning(deck.setting,values.length);zoom(deck.zoom,4);
    scan(!!job,dt);stop(false,dt);skip?.(deck.skip,dt);
    screen(s,held);
  };
}
function consoleRig(api,h,g){
  const {box,disc,ring,text,band,black,steel,glass}=h;
  const id=consoleId,left=joint(g,'Volume display case',-.158,.122,.014);
  disc(left,black,0,0,0,.116,.039);
  disc(left,band,0,.023,0,.112,.013);
  ring(left,steel,0,.035,0,.107,.004);
  disc(left,glass,0,.179,0,.108,.283);
  ring(left,steel,0,.323,0,.107,.004);
  box(left,black,0,.334,0,.223,.02,.216,.006);
  text(left,'Z EXPANDED',0,.334,.109,.19,.018);
  const wheel=joint(left,'Yaw pointer');
  box(wheel,h.amber,0,.036,.106,.017,.007,.021,.002);
  for(let i=0;i<24;i++){
    const a=tau*i/24;
    box(left,steel,.104*Math.sin(a),.032,.104*Math.cos(a),.002,.002,.011,0,a);
  }
  api.control(left,ctrl(id,'angle'),'Rotate voxel volume',0,.158,.073,.198,.273,.146,'dial');
  const draw=cloud(h,g);
  const screen=resliceDisplay(api,h,g);
  const x=dial(api,h,g,id,'x','X',.02,.235);
  const y=dial(api,h,g,id,'y','Y',.122,.235);
  const z=dial(api,h,g,id,'z','Z PLANE',.224,.235);
  const reset=button(api,h,g,id,'home','ZERO',.02,.132,h.band);
  const save=button(api,h,g,id,'save','SAVE',.224,.132,h.green);
  text(g,'GRIP 3D',.122,.132,.149,.091,.023);
  return (s,held,dt)=>{
    const q=s.lab.volume,c=q.cursor;
    wheel.rotation.y=c.angle*tau/24;
    x(c.i);y(c.j);z(c.index,17);reset(false,dt);
    const snap=q.last[id],point=q.stack&&position(q.stack.volume,c);
    save(!!q.stack&&snap?.parent===q.stack.n&&snap.volume.index===c.index&&
      snap.volume.x===point.x&&snap.volume.y===point.y&&snap.volume.angle===c.angle,dt);
    draw(q);screen(q);
  };
}
// Group the stationary opaque finishes of each rigid moving part into
// one draw call. Keep glass, labels, signals, live screens and colliders
// independent. The palette builder already transformed these into local
// coordinates. Do not bake pivots, or the physical and hand poses diverge.
function batchFinishes(root,finish){
  const groups=[];
  root.traverse(node=>{if(node.isGroup)groups.push(node);});
  for(const parent of groups){
    const meshes=parent.children.filter(({isMesh,material:m,geometry:g})=>
      isMesh&&m.isMeshStandardMaterial&&!m.transparent&&!m.map&&
      !m.emissive.getHex()&&!g.index);
    if(meshes.length<2)continue;
    const count=meshes.reduce((sum,o)=>sum+o.geometry.attributes.position.count,0);
    const positions=new Float32Array(count*3),normals=new Float32Array(count*3);
    const color=new Uint8Array(count*3);
    let offset=0;
    for(const part of meshes){
      const {position,normal}=part.geometry.attributes,albedo=part.material.color;
      positions.set(position.array,offset);normals.set(normal.array,offset);
      const r=Math.round(albedo.r*255),g=Math.round(albedo.g*255),b=Math.round(albedo.b*255);
      for(let i=0;i<position.count;i++){color[offset++]=r;color[offset++]=g;color[offset++]=b;}
      parent.remove(part);part.geometry.dispose();
    }
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(positions,3));
    geometry.setAttribute('normal',new BufferAttribute(normals,3));
    geometry.setAttribute('color',new BufferAttribute(color,3,true));
    const skin=new Mesh(geometry,finish);
    skin.receiveShadow=true;skin.name='Instrument finish';parent.add(skin);
  }
}
export function build(api){
  const finish=new MeshStandardMaterial({vertexColors:true,metalness:.28,roughness:.38});

  const decks=ids.map((id,i)=>{
    const g=joint(api.stations[id],'Replica instrument · '+id);
    const h=palette(...colors[i]);chassis(h,g,id);
    const run=id===consoleId?consoleRig(api,h,g):rig(api,h,g,id);
    h.flush();batchFinishes(g,finish);return {id,run};
  });
  return (s,held,dt=.016)=>{
    // Compute sections progressively during travel. No early frame is
    // exposed. Cancelling a cycle discards its private raster cache.
    for(const id in s.lab.volume.running){
      const job=s.lab.volume.running[id];
      const v=job.frame.volume;
      if(v.planes>1)sliceRaster(job.frame,Math.min(v.planes-1,Math.floor(job.progress*v.planes)));
    }
    for(const {id,run} of decks)if(api.stations[id].visible)run(s,held,dt);
  };
}
