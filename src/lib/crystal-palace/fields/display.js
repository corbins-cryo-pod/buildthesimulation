import {membraneVoltageColor,makeVoltageMarkers,updateVoltageMarkers} from '../../cortex/voltage-display.js';
import * as T from 'three';
import {buildDeviceMesh,disposeDeviceMesh} from '../../devices/geometry.js';
import {fieldAt} from './solve.js';

const vec=p=>new T.Vector3(...p);
const flat=(color,options={})=>new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide,...options});

// Preserve variable diameters and bends. Thin centerlines keep subpixel
// processes identifiable without increasing the radius used by the model.
export function makeNeuron(cell,neighbor=false){
  const root=new T.Group(), paths=[], colors=[], segments=[];
  const axis=new T.Vector3(0,1,0);
  const tint=neighbor?0xb5a7f6:0x94f1cf;
  const nodeColor=n=>neighbor?tint:n.insulated?0x76ada9:n.kind==='axon'||n.kind==='ais'?0xf3bd81:tint;
  let sphere;
  cell.nodes.forEach((n,i)=>{
    if(!n.areaUm2) return;
    if(n.kind==='soma' && cell.info.tissue!=='cochlea'){
      sphere=new T.Mesh(new T.SphereGeometry(n.diameterUm/2,28,20),new T.MeshStandardMaterial({color:tint,roughness:.45}));
      sphere.position.fromArray(n.centerUm);
      sphere.userData.node=i;
      root.add(sphere);
      return;
    }
    const color=new T.Color(nodeColor(n));
    for(let j=1;j<n.pathUm.length;j++){
      const a=vec(n.pathUm[j-1]), b=vec(n.pathUm[j]), delta=b.clone().sub(a);
      const length=delta.length();
      if(!length) continue;
      const r0=n.pathDiameterUm[j-1]/2, r1=n.pathDiameterUm[j]/2;
      const rotation=new T.Quaternion().setFromUnitVectors(axis,delta.normalize());
      const pose=new T.Matrix4().compose(a.clone().lerp(b,.5),rotation,new T.Vector3(r0,length,r0));
      segments.push({pose,color,i,ratio:r1/r0});
      paths.push(...a,...b);
      colors.push(...color,...color);
    }
  });
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(paths,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const lines=new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true,toneMapped:false}));
  root.add(lines);
  const sides=cell.info.modelId?7:20;
  const pos=[], normal=[], indices=[], owners=[], dyes=[];
  const point=new T.Vector3(),norm=new T.Vector3();
  for(const {pose,ratio,color,i} of segments){
    const start=pos.length/3;
    for(let j=0;j<sides;j++){
      const angle=j*2*Math.PI/sides, x=Math.cos(angle),z=Math.sin(angle);
      norm.set(x,0,z).transformDirection(pose);
      for(const y of [-.5,.5]){
        const r=y>0?ratio:1;
        point.set(r*x,y,r*z).applyMatrix4(pose);
        pos.push(...point); normal.push(...norm); dyes.push(...color); owners.push(i);
      }
      const l=start+2*j, r=start+2*((j+1)%sides);
      indices.push(l,l+1,r,r,l+1,r+1);
    }
  }
  const tubes=new T.BufferGeometry();
  tubes.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  tubes.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  tubes.setAttribute('color',new T.Float32BufferAttribute(dyes,3));
  tubes.setIndex(indices);
  const mesh=new T.Mesh(tubes,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}));
  root.add(mesh);
  function identify(ray) {
    const hit=ray.intersectObject(root,true)[0];
    if(!hit) return;
    if(hit.object===sphere) return sphere.userData.node;
    if(hit.object===lines) return segments[hit.index/2]?.i;
    return owners[hit.face.a];
  }
  const markers=makeVoltageMarkers(cell.nodes);
  markers.visible=false;
  markers.raycast=()=>{};
  root.add(markers);
  const absolute=cell.nodes.map(()=>new T.Color());
  let colored=false;
  function paint(run,frame){
    updateVoltageMarkers(markers,cell.nodes,run?.membraneMv?run:null,frame,1);
    if(!run&&!colored) return 0;
    const surface=tubes.attributes.color, stroke=geometry.attributes.color;
    if(!run){
      surface.array.set(dyes);stroke.array.set(colors);
      if(sphere)sphere.material.color.setHex(tint);
      surface.needsUpdate=stroke.needsUpdate=true;
      colored=false;
      return 0;
    }
    colored=true;
    const n=cell.nodes.length,row=(run.membraneMv??run.polarization).subarray(frame*n,(frame+1)*n);
    let peak=0;
    row.forEach((v,i)=>{if(cell.nodes[i].areaUm2)peak=Math.max(peak,Math.abs(v));});
    const high=new T.Color(0xff6332),low=new T.Color(0x378fff);
    if(run.membraneMv)row.forEach((v,i)=>membraneVoltageColor(v,absolute[i]));
    const palette=run.membraneMv?absolute:Array.from(row,v=>new T.Color(0x98b7b0).lerp(v<0?low:high,peak?Math.sqrt(Math.min(1,Math.abs(v)/peak)):0));
    for(let j=0;j<owners.length;j++) palette[owners[j]].toArray(surface.array,j*3);
    for(let j=0;j<segments.length;j++){
      palette[segments[j].i].toArray(stroke.array,j*6);
      palette[segments[j].i].toArray(stroke.array,j*6+3);
    }
    surface.needsUpdate=stroke.needsUpdate=true;
    if(sphere)sphere.material.color.copy(palette[sphere.userData.node]);
    return peak;
  }
  return {root,identify,paint,dispose:()=>disposeDeviceMesh(root)};
}

export function makeProbe(placed,currents) {
  const {group,bodies,contacts}=buildDeviceMesh(placed.probe.model);
  if(placed.probe.model.kind==='flat-cuff'){
    bodies.traverse(o=>{if(o.material)Object.assign(o.material,{transparent:true,opacity:.18,depthWrite:false});});
  }
  const mats=new Set();
  // Instance the many identical sites. Their array indices are physical IDs.
  const {model,sites}=placed.probe;
  const first=contacts.children[0];
  const solid=model.kind==='time4h'||model.kind==='ultra';
  let geometry=first.geometry;
  if(solid){
    // These contact meshes start at the film base. Rebase their vertices on
    // the electrical surface without moving the solid or editing the export.
    first.updateMatrix();
    const origin=vec(sites[0].positionMm).applyMatrix4(first.matrix.clone().invert());
    geometry=geometry.clone().translate(-origin.x,-origin.y,-origin.z);
  }
  const pads=new T.InstancedMesh(geometry,flat(0xffffff),contacts.children.length);
  pads.material.polygonOffset=true;
  pads.material.polygonOffsetFactor=-1;
  pads.material.polygonOffsetUnits=-3;
  const pose=new T.Matrix4();
  contacts.children.forEach((m,i)=>{
    m.updateMatrix();
    pose.copy(m.matrix);
    if(solid){
      // 10 nm display offset along each exposed normal, including the reverse film.
      pose.setPosition(vec(sites[i].positionMm).addScaledVector(vec(sites[i].normal),.00001));
    }
    pads.setMatrixAt(i,pose);
    mats.add(m.material);
  });
  mats.forEach(m=>m.dispose());
  contacts.clear(); contacts.add(pads);
  group.matrixAutoUpdate=false;
  const cathode=new T.Color(0xffbd57),anode=new T.Color(0xed91fb),idle=new T.Color(0xc1d1d3);
  function update(next,drive) {
    group.matrix.copy(next.matrix);
    group.matrixWorldNeedsUpdate=true;
    for(let i=0;i<pads.count;i++){
      // Keep the field desk's fixed site/reference colors when no phase is supplied.
      const current=drive?drive.get(i):i===next.site.index?-1:i===next.ref?.index?1:0;
      pads.setColorAt(i,current<0?cathode:current>0?anode:idle);
    }
    pads.instanceColor.needsUpdate=true;
  }
  update(placed,currents);
  return {root:group,pads,bodies,update,dispose:()=>{pads.dispose();disposeDeviceMesh(group);}};
}

export function marker(color){
  const ring=new T.Mesh(new T.RingGeometry(.86,1,48),flat(color,{transparent:true,depthTest:false,depthWrite:false}));
  ring.renderOrder=5;
  return ring;
}

// Signed potential or field magnitude, plus directions of the in-plane
// projection of E. Log compression is for the display only.
export function fieldSlice(run,frame,state,center,span,res=100){
  const n=res, values=new Float32Array(n*n), rgba=new Uint8Array(n*n*4);
  const vectors=[], magnitude=state.layer==='field', sources=run.fieldSources(frame);
  const point=[0,0,center[2]];
  let max=0;
  for(let j=0;j<n;j++){
    point[1]=center[1]+((j+.5)/n-.5)*span;
    for(let i=0;i<n;i++){
      point[0]=center[0]+((i+.5)/n-.5)*span;
      const [v,x,y,z]=fieldAt(point,sources,state.sigma);
      const value=magnitude?Math.hypot(x,y,z):v;
      values[i+j*n]=value;
      max=Math.max(max,Math.abs(value));
      if(i%8===4 && j%8===4 && Math.hypot(x,y)>1e-14){
        const k=span*.014/Math.hypot(x,y),a=x*k,b=y*k;
        const [px,py,pz]=point,tx=px+a,ty=py+b;
        vectors.push(px-a,py-b,pz,tx,ty,pz,tx,ty,pz,tx-.56*a+.36*b,ty-.56*b-.36*a,pz,
          tx,ty,pz,tx-.56*a-.36*b,ty-.56*b+.36*a,pz);
      }
    }
  }
  for(let i=0;i<values.length;i++){
    const t=max?Math.asinh(35*Math.abs(values[i])/max)/Math.asinh(35):0;
    const rgb=magnitude?[255,192,78]:values[i]<0?[65,156,255]:[255,112,66];
    // Faint equipotential contours, in the same scale as the legend.
    const edge=Math.max(0,1-Math.abs(t*9-Math.round(t*9))*14)*t;
    const x=i%n, y=Math.floor(i/n);
    const fade=Math.min(1,Math.min(x,y,n-x-1,n-y-1)*8/n);
    rgba.set([...rgb,Math.round((162*t**2.25+48*edge)*fade)],i*4);
  }
  const map=new T.DataTexture(rgba,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const plane=new T.Mesh(new T.PlaneGeometry(span,span),flat(0xffffff,{map,transparent:true,depthWrite:false}));
  plane.position.fromArray(center);
  const line=new T.BufferGeometry();
  line.setAttribute('position',new T.Float32BufferAttribute(vectors,3));
  const arrows=new T.LineSegments(line,new T.LineBasicMaterial({color:0xe5f7ee,transparent:true,opacity:.44,depthWrite:false,toneMapped:false}));
  plane.renderOrder=1; arrows.renderOrder=2;
  const root=new T.Group();
  root.add(plane,arrows);
  return {root,max,dispose:()=>{map.dispose();disposeDeviceMesh(root);}};
}
