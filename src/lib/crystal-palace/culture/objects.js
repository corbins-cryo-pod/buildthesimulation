// Hand props. Mesh coordinates below are in millimetres. The public group has
// its origin at the contact point, with Y up and +Z facing the operator.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MEDIA } from './model.js';

const tau = 2*Math.PI;
const ink = 0x263e46, ivory = 0xf9f7ea, seal = 0x45626b, gold = 0xefb629;
const labels = {
  vial:    ['N', 'Neurons', 'CRYO', 0x157790],
  balance: ['B', 'Balance', 'REFERENCE', 0x8a674b],
  tube:    ['T', 'Tube', 'RECEIVER', 0x765097],
  dish:    ['A', 'Culture A', 'DISH', 0x087d76],
  control: ['B', 'Culture B', 'DISH', 0x93416c],
  support: ['M1', MEDIA.support.label, 'MEDIUM', 0xab4157],
  matrix:  ['M2', MEDIA.matrix.label, 'MEDIUM', 0x996013],
  carrier: ['M3', MEDIA.carrier.label, 'MEDIUM', 0x146890],
  waste:   ['W', 'Waste', 'COLLECTION', 0x9e4428],
  pipette: ['1', 'Pipette', 'TRANSFER', gold],
};
const cylinder = (r,h,y) => new T.CylinderGeometry(r,r,h,32).translate(0,y,0);
const lathe = (points,n=32) => new T.LatheGeometry(points.map(([x,y])=>new T.Vector2(x,y)),n);

function mesh(parent, geometry, material) {
  const m = new T.Mesh(geometry,material);
  parent.add(m);
  return m;
}

// One draw per rigid assembly and finish, even for the cap ribs and graduations.
function batch(parent, clear=false) {
  const pieces = [];
  function add(g,color) {
    const {r,g:green,b} = new T.Color(color);
    const colors = new Float32Array(g.attributes.position.count*3);
    for (let i=0;i<colors.length;i+=3) { colors[i]=r; colors[i+1]=green; colors[i+2]=b; }
    g.setAttribute('color',new T.BufferAttribute(colors,3));
    pieces.push(g.index ? g.toNonIndexed() : g);
  }
  function finish() {
    if(!pieces.length)return;
    const m = mesh(parent,mergeGeometries(pieces),new T.MeshStandardMaterial({
      vertexColors:true, roughness:clear ? .16 : .38, metalness:clear ? .08 : .04,
      transparent:clear, opacity:clear ? .25 : 1, depthWrite:!clear,
    }));
    if(clear)m.renderOrder=2;
  }
  return {add,finish};
}

function print(parent,geometry,w,h,paint) {
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  const c=canvas.getContext('2d');
  if(!c)return;
  c.textBaseline='middle';
  paint(c);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  mesh(parent,geometry,new T.MeshStandardMaterial({map,roughness:.62}));
}

function band(parent,id,radius,centerY,height,arc) {
  const [code,title,kind,color]=labels[id];
  const stock = new T.CylinderGeometry(radius,radius,height,28,1,true,-arc/2,arc).translate(0,centerY,0);
  print(parent,stock,512,224,c=>{
    c.fillStyle='#fffbed'; c.fillRect(0,0,512,224);
    c.fillStyle='#'+color.toString(16).padStart(6,'0'); c.fillRect(0,0,512,58);
    c.fillStyle='#fff'; c.font='bold 37px monospace'; c.fillText(code,24,32);
    c.textAlign='right'; c.font='bold 30px monospace'; c.fillText(kind,488,32);
    c.fillStyle='#162d34'; c.textAlign='center'; c.font='bold 78px sans-serif'; c.fillText(title,256,117,470);
    c.fillRect(21,164,470,3);
    c.textAlign='left'; c.font='bold 25px monospace'; c.fillText('PALACE  /  07',23,194);
    for(let i=0;i<32;i++) c.fillRect(272+7*i,178,1+(i*code.charCodeAt(0)+i*i)%5,31);
  });
}

function screwCap(parent,id,r,top,h) {
  const [code,,,color]=labels[id], rim=batch(parent), bottom=top-h;
  rim.add(lathe([[0,bottom],[r-.8,bottom],[r-.5,bottom+1.2],[r-.5,top-2],[r-2,top],[0,top]],48),color);
  rim.add(cylinder(r-.4,1.6,bottom+3),ivory);
  for(let i=0;i<32;i++){
    const rib=new T.BoxGeometry(1.4,h-7,1.2).translate(0,bottom+h/2+1,r-.65).rotateY(i*tau/32);
    rim.add(rib,color);
  }
  rim.finish();
  const disk=new T.CircleGeometry(r*.75,32).rotateX(-Math.PI/2).translate(0,top+.06,0);
  print(parent,disk,128,128,c=>{
    c.fillStyle='#fffcf2'; c.fillRect(0,0,128,128);
    c.font='bold 88px sans-serif'; c.textAlign='center';
    c.fillStyle='#'+color.toString(16).padStart(6,'0'); c.fillText(code,64,70,104);
  });
}

function graduations(solid,r,start,end) {
  for(let i=0;i<=12;i++){
    const y=start+(end-start)*i/12;
    const arc=i%3 ? .17 : .33;
    for(const side of [-1,1])solid.add(
      new T.CylinderGeometry(r,r,i%3 ? .7 : 1.3,3,1,true,side*1.37-arc/2,arc).translate(0,y,0),ink);
  }
}

function container(root,lid,id,solid,glass) {
  const small=['tube','balance','vial'].includes(id), bin=id==='waste', accent=labels[id][3];
  const r=small?22.5:44.4;
  const shoulder=small?78:120, neck=small?19:26, top=small?94:145;
  const conical=id==='tube';
  const floor=conical?[[0,3],[5,3],[r,26]]:[[0,1.5],[r-4,1.5],[r-.8,4],[r,9]];
  glass.add(lathe([...floor,[r,shoulder],[r-2,shoulder+4],[neck,top-6],[neck,top],[neck-2,top],[neck-2,top-6]]),0xd3eff6);
  // Molded shoulder bevel, handle facets and a pair of vertical sight lines.
  glass.add(lathe([[r-.4,shoulder-1.3],[r+.35,shoulder],[r-.8,shoulder+1.5]],48),0xf9ffff);
  for(const angle of [-.92,-.84,.90]){
    glass.add(new T.CylinderGeometry(r+.2,r+.2,shoulder-12,3,1,true,angle,angle===-.92 ? .06 : .025)
      .translate(0,6+shoulder/2,0),0xf8ffff);
  }
  solid.add(lathe([[r-3,0],[r,0],[r,2.4],[r-2,3],[r-3,3],[r-3,0]]),accent);
  if(conical)glass.add(lathe([[r-.3,2],[r-.3,26]]),0xcbe7e9);
  if(bin){
    solid.add(lathe([[25,142],[33,151],[39,163],[39,168],[37,170],[33,170],[24,149]]),accent);
    solid.add(cylinder(24,1,141),ink);
    for(let i=0;i<12;i++)solid.add(
      new T.CylinderGeometry(r+.3,r+.3,8,3,1,true,i*tau/12,.245).translate(0,106,0),gold);
  }else{
    solid.add(lathe([[neck,top-5],[neck+.6,top-3],[neck,top],[neck-2,top],[neck-2,top-4]]),ivory);
    solid.add(lathe([[neck,top-7],[neck+1.2,top-6],[neck,top-5]]),seal);
    screwCap(lid,id,small?25:30,small?110:170,small?21:29);
  }
  graduations(solid,r+.25,small?28:12,shoulder-4);
  band(root,id,r+.28,small?55:66,small?25:46,2.23);
  return {r:r-1.6,y:conical?5:4,h:shoulder-(conical?5:4),taper:conical?22:0};
}

function dish(root,lid,id,solid,glass) {
  const color=labels[id][3];
  glass.add(lathe([[0,0],[65,0],[67,2],[67,23],[65,23],[65,3],[0,3]],48),0xbcdee4);
  solid.add(lathe([[65,.2],[67,.2],[67.4,2.2],[65,2.2]]),color);
  solid.add(lathe([[67,21.4],[67.4,22.6],[66,23],[65,22.8]]),0xd4e7e6);
  const cover=batch(lid,true), ring=batch(lid);
  cover.add(lathe([[68,12],[70,12],[70,28],[68,30],[0,30],[0,28],[68,28],[68,12]],48),0xd2f3fa);
  ring.add(lathe([[70,24],[70,27],[68,29]]),color);
  const arc=new T.CylinderGeometry(67.2,67.2,11,20,1,true,-.68,1.36).translate(0,14.1,0);
  print(root,arc,384,52,c=>{
    c.fillStyle='#'+color.toString(16).padStart(6,'0'); c.fillRect(0,0,384,52);
    c.textAlign='center'; c.font='bold 44px sans-serif'; c.fillStyle='#fffdf2';
    c.fillText('DISH   /   '+labels[id][0],192,29);
  });
  for(let i=0;i<8;i++){
    ring.add(new T.BoxGeometry(1.6,.55,5).translate(0,29.7,63).rotateY(i*tau/8),color);
  }
  cover.finish(); ring.finish();
  // A permanent short label leaves the centre of the fluid visible even with the lid fitted.
  const decal=new T.PlaneGeometry(64,15).rotateX(-Math.PI/2).translate(0,23.3,51);
  print(root,decal,384,90,c=>{
    c.fillStyle='#'+color.toString(16).padStart(6,'0'); c.fillRect(0,0,384,90);
    c.textAlign='center'; c.font='bold 60px sans-serif'; c.fillStyle='#fffdf2';
    c.fillText(labels[id][1].toUpperCase(),192,50);
  });
  return {r:64,y:3.2,h:16,taper:0};
}

// Silhouette and controls adapted from the room's 16-08 Research plus
// reference. Counter denotes one abstract simulator unit, never a real setting.
function pipette(root,button,solid,glass){
  solid.add(lathe([[2.6,39],[3.1,52],[5,80],[8.7,94],[9.5,102]]),seal);
  solid.add(lathe([[3.2,49],[4,61],[5.7,81],[7,87],[6.7,90]]),ivory);
  solid.add(lathe([[8,94],[11,101],[11.4,140],[13,183],[14.2,197],[11,205],[0,205]]),ivory);
  solid.add(cylinder(10,3,96),gold);
  solid.add(new RoundedBoxGeometry(24,10,18,2,3).rotateZ(.25).translate(-15,197,0),seal);
  solid.add(new RoundedBoxGeometry(12.5,27,4,2,1.7).translate(0,166,12.3),ink);
  solid.add(new RoundedBoxGeometry(10,11,8,2,2.4).translate(7,190,10),seal);
  solid.add(cylinder(11.4,12,211),gold);
  for(let i=0;i<22;i++)solid.add(new T.BoxGeometry(1.4,9,1.2).translate(0,211,11.4).rotateY(i*tau/22),gold);
  solid.add(cylinder(7.4,2,218),ink);
  const thumb=batch(button);
  thumb.add(cylinder(4,23,224),seal);
  thumb.add(lathe([[0,233],[9,233],[10,235],[10,238],[8,240],[0,240]]),gold);
  thumb.finish();
  print(root,new T.PlaneGeometry(9,23).translate(0,166,14.38),104,264,c=>{
    c.fillStyle='#f6f2df'; c.fillRect(0,0,104,264);
    c.font='bold 84px monospace'; c.textAlign='center';
    ['0','1','U'].forEach((v,i)=>{c.fillStyle=i===2?'#a04a1a':'#192b30';c.fillText(v,52,48+86*i);});
  });
  print(root,new T.PlaneGeometry(43,10).rotateZ(Math.PI/2).translate(0,125,11.7),384,96,c=>{
    c.fillStyle='#fffbe6'; c.fillRect(0,0,384,96); c.fillStyle='#14687b';
    c.font='bold 70px sans-serif'; c.textAlign='center'; c.fillText('PIPETTE',192,52);
  });
  glass.add(lathe([[.6,0],[1.1,0],[4.2,33],[5.1,39],[5.2,43],[4.3,43],[3.6,34],[.6,0]],20),0xbadde7);
  solid.add(cylinder(5.2,1,41),0xb6d7d8);
  return {r:3.8,y:.2,h:36,taper:36};
}

// A single morphing fill mesh. For a cone of height t, the volume below z
// is proportional to z³/(3t²). Above t the cross section is constant.
function liquid(root,{r,y,h,taper},plate) {
  const profile=[[0,0],[1,0],[1,.25],[1,.91],[1,1],[.94,.96],[0,.96]];
  const n=plate?44:24;
  const geo=lathe(profile,n);
  const body=mesh(root,geo,new T.MeshStandardMaterial({
    color:0xffffff,transparent:true,depthWrite:false,opacity:plate ? .54 : .75,roughness:.19,
  }));
  body.renderOrder=1;
  body.position.y=y;
  body.visible=false;
  let previous=-1, previousX=0, previousZ=0;
  function update(fill,color,slope){
    body.material.color.setHex(color);
    const volume=fill*(h-taper*2/3);
    const depth=volume<taper/3?Math.cbrt(3*volume*taper*taper):volume+taper*2/3;
    const scale=Math.min(1,Math.min(depth*.55,h-depth+1.5)/(r*Math.max(.01,slope.length())));
    const dx=slope.x*scale,dz=slope.y*scale;
    if(fill!==previous || dx!==previousX || dz!==previousZ){
      previous=fill; previousX=dx; previousZ=dz;
      body.visible=depth>0;
      if(!body.visible)return 0;
      const p=geo.attributes.position;
      for(let i=0;i<=n;i++){
        const s=Math.sin(i*tau/n), c=Math.cos(i*tau/n);
        for(let j=0;j<profile.length;j++){
          const [radius,height]=profile[j];
          const z=j===2 && taper?Math.min(taper,depth*.9):depth*height;
          const actual=r*radius*(taper?Math.max(.08,Math.min(z/taper,1)):1);
          const offset=(s*dx+c*dz)*actual*height;
          p.setXYZ(i*profile.length+j,s*actual,z+offset,c*actual);
        }
      }
      p.needsUpdate=true;
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
    }
    return depth;
  }
  return update;
}

// Enlarged markers convey relative aggregation at arm's length. The actual
// simulated field is drawn by the linked microscope, never by this overlay.
function specimen(root,shape,plate) {
  const {r,y,taper}=shape;
  const dots=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshStandardMaterial({roughness:.38}),80);
  dots.visible=false; dots.count=0;
  root.add(dots);
  const pellet=plate?null:mesh(root,new T.SphereGeometry(1,20,10),new T.MeshStandardMaterial({color:0xffdfa1}));
  if(pellet){pellet.visible=false; pellet.position.y=y;}
  const matrix = new T.Matrix4(), color=new T.Color();
  const offsets=Array.from({length:80},(_,i)=>({
    angle:i*2.39996,
    radius:Math.sqrt((i*.371+.13)%1),
    height:.15+.68*((i*.537+.19)%1),
  }));
  let previous='';
  return ({pelleted=0,cells=0,clumps=0,attached=0},depth)=>{
    const count=Math.min(80,Math.ceil((cells-pelleted)/3));
    const clusterCount=Math.min(count,Math.round(clumps/3));
    const bound=Math.min(count,Math.ceil(attached/3));
    const key=[count,clusterCount,bound,pelleted,depth].join(',');
    if(key===previous)return;
    previous=key;
    if(pellet){
      pellet.visible=pelleted>0;
      const fraction=Math.cbrt(pelleted/240), size=(taper?6:14)*fraction;
      pellet.scale.set(size,(taper?6:3)*fraction,size);
      pellet.position.y=y+(taper?7:3)*fraction;
    }
    dots.visible=count>0;
    dots.count=count;
    if(!count)return;
    for(let i=0;i<count;i++){
      const fixed=i<bound;
      const clumped=!fixed && i>=count-clusterCount;
      const k=clumped?i-i%6:i;
      const {angle:a,radius,height}=offsets[k];
      const t=fixed?0:height;
      const z=Math.max(1.2,t*depth);
      const limit=taper?Math.min(1,z/taper):1;
      const d=r*limit*(clumped ? .61 : .84)*radius;
      const size=plate?1.84:1.24;
      const offset=clumped?size*1.74:0;
      matrix.makeScale(size,fixed ? .62 : size,size);
      matrix.setPosition(d*Math.cos(a)+offset*Math.cos(i*tau/6),y+z,d*Math.sin(a)+offset*Math.sin(i*tau/6));
      dots.setMatrixAt(i,matrix);
      dots.setColorAt(i,color.setHex(fixed?0x0c5856:clumped?0xffca6b:0xffffee));
    }
    dots.instanceMatrix.needsUpdate=true;
    dots.instanceColor.needsUpdate=true;
    dots.computeBoundingSphere();
  };
}

// A damped free surface follows lateral hand acceleration. Limit it to the
// available headspace. The visual displacement never changes the ledger.
function freeSurface(group) {
  const position=new T.Vector3(), last=new T.Vector3(), local=new T.Vector3(), previous=new T.Vector3();
  const rotation=new T.Quaternion(), slope=new T.Vector2(), speed=new T.Vector2();
  let moving=false;
  return (held,thaw,viscosity,delta)=>{
    if(!held&&!moving&&!slope.lengthSq()&&!speed.lengthSq())return slope;
    const dt=Math.min(.04,delta);
    if(dt<=0 || !thaw){
      moving=false; speed.set(0,0); return slope.set(0,0);
    }
    if(held){
      group.getWorldPosition(position);
      group.getWorldQuaternion(rotation);
      if(moving){
        local.subVectors(position,last).multiplyScalar(1/dt).clampLength(0,1.2);
        local.sub(previous).applyQuaternion(rotation.invert());
        speed.x-=local.x*1.8; speed.y-=local.z*1.8;
        previous.subVectors(position,last).multiplyScalar(1/dt).clampLength(0,1.2);
      }else previous.set(0,0,0);
      last.copy(position);
    }
    moving=held;
    speed.addScaledVector(slope,-195*dt).multiplyScalar(Math.exp(-(6+viscosity*2)*dt));
    slope.addScaledVector(speed,dt).clampLength(0,.24);
    if(slope.lengthSq()<1e-6&&speed.lengthSq()<1e-4){slope.set(0,0);speed.set(0,0);}
    return slope;
  };
}

export function createObject(id) {
  if(!Object.hasOwn(labels,id))throw Error('Unknown culture object '+id);
  const group=new T.Group(), root=new T.Group(), lid=new T.Group();
  const plate=id==='dish'||id==='control', pip=id==='pipette';
  group.name=labels[id][1];
  root.scale.setScalar(.001);
  group.add(root); root.add(lid);
  const solid=batch(root), glass=batch(root,true);
  const shape=pip?pipette(root,lid,solid,glass):plate?dish(root,lid,id,solid,glass):container(root,lid,id,solid,glass);
  solid.finish(); glass.finish();
  const fill=liquid(root,shape,plate), surface=freeSurface(group);
  const markers=plate||id==='tube'||id==='vial'||id==='balance'?specimen(root,shape,plate):null;
  let open,level;
  function update(summary,flags={},dt=0) {
    const target=flags.open?1:0;
    if(pip)lid.position.y=-11*T.MathUtils.clamp(flags.plunger||0,0,1);
    else if(id!=='waste'){
      open=open===undefined||!dt?target:T.MathUtils.damp(open,target,27,dt);
      lid.visible=open<.96;
      lid.rotation.y=plate?0:open*1.8;
      lid.position.y=open*(plate?25:19);
    }
    if(!summary)return;
    const to=T.MathUtils.clamp(summary.fill,0,1);
    level=level===undefined||!dt?to:T.MathUtils.damp(level,to,24,dt);
    if(Math.abs(level-to)<.001)level=to;
    const slope=surface(!pip&&flags.held,summary.thaw,summary.viscosity||1,dt);
    const depth=fill(level,summary.color,slope);
    markers?.(summary,depth);
  }
  return {group,update};
}
