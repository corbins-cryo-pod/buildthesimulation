import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {lengthLabel} from './anatomy/catalog.js';

export const projectorHome = new THREE.Vector3(0, 1.88, 0);
export const projectorSize = 2.8;
export const projectorView = {id:'hologram-station', label:'Atrium · Hologram station',
  x:0, y:0, z:3.5, yaw:0, pitch:.05};

export function createHologramStation() {
  const root = new THREE.Group();
  root.name = 'Atrium hologram projector';
  // A low brass inlay leaves the central crossing walkable from every aisle.
  const plate = new THREE.Group();
  plate.name='Projection floor';
  plate.scale.set(1.88,1,1.88);root.add(plate);
  const dark = new THREE.MeshStandardMaterial({color:0x293331, metalness:.48, roughness:.32});
  const brass = new THREE.MeshStandardMaterial({color:0xb59c66, metalness:.58, roughness:.34});
  const glass = new THREE.MeshBasicMaterial({color:0x6ce2d7, toneMapped:false});
  function disk(radius, height, y, material) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, height, 64), material);
    mesh.position.y = y;
    plate.add(mesh);
  }
  function ring(inner, outer, y) {
    return new THREE.RingGeometry(inner, outer, 80).rotateX(-Math.PI/2).translate(0,y,0);
  }
  function combine(parts, material) {
    const merged = mergeGeometries(parts.map(part => part.index ? part.toNonIndexed() : part));
    plate.add(new THREE.Mesh(merged, material));
  }
  disk(1.08,.028,.018,dark);
  disk(.30,.04,.051,brass);
  disk(.24,.022,.08,dark);
  const trim = [ring(1.043,1.077,.034), ring(.872,.881,.034), ring(.34,.35,.034)];
  const luminous = [ring(.991,1.002,.035), ring(.201,.225,.094), ring(.12,.128,.094),ring(.007,.075,.094)];
  for (let i=0; i<48; i++) {
    const major = i%4===0;
    trim.push(new THREE.BoxGeometry(major?.018:.009,.004,major?.089:.039)
      .translate(0,.034,.932).rotateY(i*Math.PI/24));
  }
  combine(trim,brass);
  combine(luminous,glass);
  const label = document.createElement('canvas');
  label.width=768; label.height=110;
  const ctx=label.getContext('2d');
  ctx.fillStyle='#263330';ctx.fillRect(0,0,label.width,label.height);
  ctx.textAlign='center';ctx.fillStyle='#f1dfae';ctx.font='bold 54px Georgia, serif';
  ctx.fillText('HOLOGRAM STATION',384,72);
  const ink = new THREE.CanvasTexture(label);
  ink.colorSpace=THREE.SRGBColorSpace;
  const plaque=new THREE.Mesh(new THREE.PlaneGeometry(.81,.116),new THREE.MeshBasicMaterial({map:ink}));
  plaque.rotation.x=-Math.PI/2;plaque.position.set(0,.038,.65);plate.add(plaque);

  const face=document.createElement('canvas');face.width=900;face.height=420;
  const display=new THREE.CanvasTexture(face);display.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Group();panel.name='Hologram control console';
  panel.position.set(1.67,1.55,.85);panel.rotation.set(-.08,-.50,0,'YXZ');panel.scale.setScalar(1.36);root.add(panel);
  const frame=new THREE.Mesh(new THREE.BoxGeometry(.81,.395,.035),brass);panel.add(frame);
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(.78,.364),new THREE.MeshBasicMaterial({map:display,toneMapped:false}));
  screen.position.z=.02;panel.add(screen);
  const pen=face.getContext('2d');
  let displayed;
  function caption(model){
    if(model===displayed)return;
    displayed=model;
    pen.fillStyle='#172824';pen.fillRect(0,0,900,420);
    pen.fillStyle='#a1e0cf';pen.font='600 58px sans-serif';pen.fillText('Hologram controls',36,84);
    pen.fillStyle='#eee3c4';pen.font='40px Georgia, serif';
    const words=(model||'Projector idle').split(' ');let line='',y=160;
    for(const word of words){const next=(line+' '+word).trim();
      if(line && pen.measureText(next).width>821 && y<244){pen.fillText(line,36,y,828);y+=46;line=word;}else line=next;}
    pen.fillText(line,36,y,828);
    pen.fillStyle='#35483d';pen.fillRect(28,295,844,89);
    pen.fillStyle='#ffe2a6';pen.font='600 45px sans-serif';pen.fillText('Open model library  ›',52,355);
    display.needsUpdate=true;
  }
  caption('Room & avatar');
  const lines=[];
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;
    lines.push(.13*Math.sin(a),.095,.13*Math.cos(a),.39*Math.sin(a),.78,.39*Math.cos(a));
  }
  const beam=new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(lines,3)),
    new THREE.LineBasicMaterial({color:0x60cfce,transparent:true,opacity:.22,depthWrite:false,toneMapped:false}));
  root.add(beam);
  const chartFace=document.createElement('canvas');chartFace.width=640;chartFace.height=340;
  const chartMap=new THREE.CanvasTexture(chartFace);chartMap.colorSpace=THREE.SRGBColorSpace;
  const chart=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.56),new THREE.MeshBasicMaterial({map:chartMap,toneMapped:false}));
  chart.position.set(-1.65,1.53,.85);chart.rotation.y=.50;root.add(chart);
  const chartPen=chartFace.getContext('2d'),extent=new THREE.Vector3();
  let lastItem, lastScale, lastStructure;
  function anatomyChart(item){
    const {bounds,plate,active}=item.anatomy;
    const part=plate.structures[active];
    const span=Math.max(...bounds.getSize(extent).toArray());
    chartPen.fillStyle='#19342f';chartPen.fillRect(0,0,640,340);
    chartPen.fillStyle='#a6daca';chartPen.font='bold 24px sans-serif';
    chartPen.fillText('ANATOMY    /    MODEL SPAN  '+lengthLabel(span),26,43,586);
    chartPen.fillStyle='#ffdc9d';chartPen.font='bold 36px Georgia,serif';
    chartPen.fillText(part?.[0]??plate.title,26,100,586);
    chartPen.fillStyle='#fff6df';chartPen.font='28px sans-serif';
    const copy=part?.[1]??'Select a surface to identify it. Use Anatomy atlas to isolate a structure. These are illustrative models.';
    let y=155, line='';
    for(const word of copy.split(' ')){
      const next=(line+' '+word).trim();
      if(line && chartPen.measureText(next).width>585 && y<290){
        chartPen.fillText(line,26,y,586);y+=35;line=word;
      }else line=next;
    }
    chartPen.fillText(line,26,y,586);chartMap.needsUpdate=true;
  }
  function plot(item) {
    chart.visible=!!item;
    if(!item || (lastItem===item && (item.anatomy ? lastStructure===item.anatomy.active : Math.abs(item.root.scale.x-lastScale)<.005)))return;
    lastItem=item;lastScale=item.root.scale.x;lastStructure=item.anatomy?.active;
    if(item.anatomy)return anatomyChart(item);
    const spans=item.bounds.getSize(extent).multiply(item.root.scale);
    chartPen.fillStyle='#efede2';chartPen.fillRect(0,0,640,340);
    chartPen.fillStyle='#293c36';chartPen.font='bold 31px Georgia, serif';
    chartPen.fillText('Projection dimensions',28,52);
    chartPen.font='21px sans-serif';chartPen.fillText('Model axes · displayed metres',28,85);
    const max=Math.max(...spans.toArray(),.01);
    for(const [i,value] of spans.toArray().entries()){
      const y=131+i*68;
      chartPen.fillStyle='#263c35';chartPen.fillText(['X','Y','Z'][i],29,y+15);
      chartPen.fillStyle='#52827a';chartPen.fillRect(78,y,383*value/max,18);
      chartPen.fillStyle='#263c35';chartPen.fillText(value.toFixed(2)+' m',490,y+16);
    }
    chartMap.needsUpdate=true;
  }
  const surface = plate.children[0];
  return {
    root,
    caption,
    update(projecting,item) { beam.visible=projecting;plot(item); },
    pick(ray,blocked) {
      if(!root.visible)return false;
      screen.updateWorldMatrix(true,false);surface.updateWorldMatrix(true,false);
      const hit=ray.intersectObjects([surface,screen],false)[0];
      return !!hit && hit.distance<=4.25 && !blocked?.(ray.ray.origin,ray.ray.direction,hit.distance);
    }
  };
}
