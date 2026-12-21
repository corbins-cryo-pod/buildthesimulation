// All parts use metres, local +Z towards the user. Batch the paint and hardware
// by rigid assembly. Moving handles, sockets and their hit volumes stay together.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export function joint(parent, name, x=0, y=0, z=0) {
  const part = new T.Group();
  part.name = name;
  part.position.set(x,y,z);
  parent?.add(part);
  return part;
}

export function paint(name, color, metalness=.15, roughness=.38, more={}) {
  return new T.MeshStandardMaterial({name, color, metalness, roughness, ...more});
}

function batch(parent, material, geometries) {
  const mesh = new T.Mesh(geometries.length===1 ? geometries[0] : mergeGeometries(geometries),material);
  mesh.name = material.name;
  mesh.receiveShadow = !material.transparent;
  parent.add(mesh);
  return mesh;
}

function plates() {
  // Engraving is a single atlas shared by all four machines. Leave space
  // between plates for filtering, even with a steep view down onto the bench.
  if(typeof document==='undefined') return;
  const paper = document.createElement('canvas');
  paper.width=1024; paper.height=1024;
  const brush=paper.getContext('2d');
  if (!brush) return;
  const map=new T.CanvasTexture(paper);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const ink=new T.MeshBasicMaterial({name:'Screen-printed legends', map, toneMapped:false});
  let count=0;
  return function plate(text,w,h,bg,fg) {
    const x=(count%2)*512+4, y=Math.floor(count/2)*64+4;
    count++;
    if(y+56>paper.height) throw new Error('Culture instrument legend atlas is full');
    brush.fillStyle=bg;
    brush.fillRect(x-4,y-4,512,64);
    brush.fillStyle=fg;
    brush.textAlign='center';
    brush.textBaseline='middle';
    brush.font='bold 41px "Arial Narrow", Arial, sans-serif';
    const factor=Math.min(1,(w/h)*52/(brush.measureText(text).width+12));
    brush.save();
    brush.translate(x+252,y+29);
    brush.scale(504/56*h/w*factor,factor);
    brush.fillText(text,0,0);
    brush.restore();
    const geom=new T.PlaneGeometry(w,h);
    const uv=geom.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,(x+uv.getX(i)*504)/paper.width,1-(y+(1-uv.getY(i))*56)/paper.height);
    }
    return [geom,ink];
  };
}

export function hardware() {
  const sets=new Map(), targets=[], slots=[];
  let plate;
  const enamel=paint('Porcelain enamel',0xe8e9e2);
  const steel=paint('Machined steel',0xbfc9c6,.59,.32);
  const dark=paint('Graphite',0x233641,.21,.44);
  const blue=paint('Cobalt enamel',0x2456a0);
  const green=paint('Jade switch',0x208c82,.22,.33,{emissive:0x05312c});
  const amber=paint('Amber switch',0xd0944c);
  const glass=paint('Tinted glass',0xb0dde4,.05,.15,{transparent:true,opacity:.12,depthWrite:false});
  const proxy=new T.MeshBasicMaterial({name:'Handle proximity',visible:false});
  const rot=new T.Matrix4();
  function part(parent,m,g,x,y,z,rx=0,ry=0,rz=0) {
    if(!sets.has(parent)) sets.set(parent,new Map());
    const layers=sets.get(parent);
    if(!layers.has(m)) layers.set(m,[]);
    if(g.index) g=g.toNonIndexed();
    if(rx||ry||rz) g.applyMatrix4(rot.makeRotationFromEuler(new T.Euler(rx,ry,rz)));
    g.translate(x,y,z);
    layers.get(m).push(g);
  }
  function box(p,m,x,y,z,w,h,d,r=0,rx=0,ry=0,rz=0) {
    part(p,m,r ? new RoundedBoxGeometry(w,h,d,1,r) : new T.BoxGeometry(w,h,d),x,y,z,rx,ry,rz);
  }
  function disc(p,m,x,y,z,r,h,rx=0,ry=0,rz=0) {
    const n=r>.19?64:r>.045?36:20;
    part(p,m,new T.CylinderGeometry(r,r,h,n),x,y,z,rx,ry,rz);
  }
  function turn(p,m,x,y,z,section,n=40) {
    part(p,m,new T.LatheGeometry(section.map(([r,l])=>new T.Vector2(r,l)),n),x,y,z);
  }
  function ring(p,m,x,y,z,r,w,rx=-Math.PI/2,ry=0,rz=0) {
    part(p,m,new T.TorusGeometry(r,w,6,r>.19?64:36),x,y,z,rx,ry,rz);
  }
  function port(p,m,x,y,z,w,d,r) {
    const frame=new T.Shape();
    frame.moveTo(-w/2,-d/2).lineTo(w/2,-d/2).lineTo(w/2,d/2).lineTo(-w/2,d/2).closePath();
    const hole=new T.Path();
    hole.absarc(0,0,r,0,2*Math.PI,true);
    frame.holes.push(hole);
    const geometry=new T.ExtrudeGeometry(frame,{depth:.013,bevelEnabled:false,curveSegments:28});
    part(p,m,geometry,x,y,z,-Math.PI/2);
  }
  function text(p,msg,x,y,z,w,h,rx=0,bg='#173039',fg='#fff4d9') {
    plate??=plates();
    if(!plate) return;
    const [g,m]=plate(msg,w,h,bg,fg);
    part(p,m,g,x,y,z,rx);
  }
  function control(parent,id,label,x,y,z,w,h,d) {
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),proxy);
    mesh.name=label;
    mesh.position.set(x,y,z);
    parent.add(mesh);
    targets.push({id,mesh,label});
  }
  function slot(parent,id,label,x,y,z) {
    const anchor=joint(parent,label,x,y,z);
    slots.push({id,anchor,label});
    return anchor;
  }
  function bezel(p,x,y,z,w,rx=0) {
    const d=.016;
    box(p,dark,x,y+d*Math.sin(rx),z-d*Math.cos(rx),w+.028,w*9/16+.028,.024,.01,rx);
  }
  function flush(){
    for(const [parent,layers] of sets) {
      for(const [m,geometries] of layers) batch(parent,m,geometries);
    }
    sets.clear();
  }
  return {enamel,steel,dark,blue,green,amber,glass,box,disc,turn,ring,port,text,slot,control,bezel,flush,slots,targets};
}

// Keep the local touch targets, pivots and shelf datums alive from the first
// frame. If a network request fails, the proxy shell remains fully operable.
// The source GLBs contain no texture maps. Remove incidental UVs so mixed
// primitive layouts from the Blender exports can safely share a draw call.
export function loadShell(url, shell, groups, omit, prepare, cancelled) {
  if(typeof window==='undefined') return Promise.resolve(false);
  const loader=new GLTFLoader();
  return loader.loadAsync(url).then(({scene})=>{
    if(cancelled()) return false;
    const joints=Object.entries(groups).map(([name,pivot])=>[scene.getObjectByName(name),pivot]);
    if(joints.some(([source])=>!source)) return false;
    for(const name of omit) scene.getObjectByName(name)?.removeFromParent();
    for(const [source] of joints) source.removeFromParent();
    const pending=[];
    for(const [origin,anchor] of [[scene,shell.parent],...joints]) {
      const group=joint(null,'Reference housing');
      const layers=new Map();
      origin.position.set(0,0,0);
      origin.updateMatrixWorld(true);
      origin.traverse(node=>{
        if(!node.isMesh) return;
        const material=prepare(node) || node.material;
        const geometry=node.geometry.index ? node.geometry.toNonIndexed() : node.geometry.clone();
        for(const key of Object.keys(geometry.attributes)) {
          if(key!=='position' && key!=='normal') geometry.deleteAttribute(key);
        }
        geometry.applyMatrix4(node.matrixWorld);
        if(!layers.has(material)) layers.set(material,[]);
        layers.get(material).push(geometry);
      });
      for(const [m,g] of layers) batch(group,m,g);
      pending.push([anchor,group]);
    }
    const fallback=[shell,...joints.map(([,pivot])=>pivot.getObjectByName('Proxy housing'))];
    for(const box of fallback) {
      if(!box) continue;
      box.removeFromParent();
      box.traverse(o=>o.geometry?.dispose());
    }
    for(const [parent,group] of pending) parent.add(group);
    return true;
  }).catch(()=>false);
}
