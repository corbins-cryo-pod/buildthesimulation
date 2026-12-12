// The last face of this cutaway is the model's z=0 electrode plane. The
// visible 160 µm of cable is a crop, not a rescaling of the simulated length.
// Atlas y increases down the page. Convert to Three's y-up exactly once.
import * as THREE from 'three';
import { fieldPlane, sampleAt } from './research-model.js';
import { atlasCenters } from './neural-atlas-geometry.js';

const TAU = 2 * Math.PI;
const LENGTH = 160;
const PERIOD = 4;
const GOLD = 0xffcc62, CORAL = 0xff8175, MINT = 0x85e7d0;
const BRASS = 0xd9ae6a, STEEL = 0x3b5252;
const v = (x,y,z) => new THREE.Vector3(x,y,z);
const clamp = n => Math.max(0, Math.min(1,n));
const paint = color => new THREE.Color(color);
// The Atlas angle increases clockwise, while Three's positive z rotation
// increases counterclockwise on the face of the projection.
const cuffRotation = setup => setup.design==='cuff' ? -THREE.MathUtils.degToRad(setup.angle??0) : 0;

// Bake local lighting into a small number of vertex-coloured buffers. This
// keeps the same contrast at the sunny projector, in night mode and on the
// desktop, without adding a light, shadow map or render pass per fibre.
function batch() {
  const positions = [], colors = [], indices = [];
  function surface(shape, color) {
    const {position, normal} = shape.attributes;
    const start = positions.length / 3;
    const base = paint(color);
    for (let i=0; i<position.count; ++i) {
      const x = normal.getX(i), y = normal.getY(i), z = normal.getZ(i);
      const diffuse = Math.max(0,-.49*x + .48*y + .72*z);
      const rim = Math.pow(Math.max(0,.83*x + .56*y),8);
      const light = .26 + .84*diffuse + .48*rim;
      positions.push(position.getX(i),position.getY(i),position.getZ(i));
      colors.push(base.r*light,base.g*light,base.b*light);
    }
    const count = shape.index?.count ?? position.count;
    for(let i=0; i<count; i++) indices.push(start + (shape.index ? shape.index.getX(i) : i));
    shape.dispose();
  }
  function geometry() {
    const result = new THREE.BufferGeometry();
    result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    result.setIndex(indices);
    return result;
  }
  return {surface,geometry};
}

function material(opacity=1) {
  const m = new THREE.MeshBasicMaterial({vertexColors:true, toneMapped:false,
    side:THREE.DoubleSide, fog:false, transparent:opacity<1, opacity, depthWrite:opacity===1});
  m.forceSinglePass = true;
  return m;
}

function cableGeometry() {
  // The nested annuli distinguish a light axonal core from its myelin.
  // Local radius one is later scaled to the individual Atlas fibre radius.
  const mesh = batch();
  function lathe(profile, color, start=0, span=TAU) {
    mesh.surface(new THREE.LatheGeometry(profile.map(([r,z])=>new THREE.Vector2(r,z)),20,start+Math.PI/2,span)
      .rotateX(Math.PI/2), color);
  }
  // A longitudinal cut through the sheath reveals the same 0.57 r core as
  // the transverse drawing. This is a cutaway, not a simulated gap in tissue.
  const a=2.14, b=3.23, back=-126, front=-30;
  lathe([[1,-LENGTH],[1,back]],0x748f90);
  lathe([[1,front],[1,0]],0x89a5a4);
  lathe([[1,back],[1,front]],0x89a5a4,b,TAU-b+a);
  lathe([[.57,back],[.57,front]],0xd5fff4,a,b-a);
  for(const angle of [a,b]){
    mesh.surface(new THREE.PlaneGeometry(.43,front-back).rotateX(Math.PI/2)
      .translate(.785,0,(back+front)*.5).rotateZ(angle),0x52676b);
  }
  for(const z of [back,front]) {
    mesh.surface(new THREE.RingGeometry(.57,1,8,1,a,b-a).translate(0,0,z),0xccffff);
  }
  for (const z of [0,-LENGTH]) {
    const front = z === 0;
    for (const [r1,r2,color] of [[0,.57,0xffffff],[.57,.72,0x3e5258],[.72,.81,0x92b5b6],
      [.81,.92,0x4a6d70],[.92,1,0xe5fffa]]) {
      const face = new THREE.RingGeometry(r1,r2,20);
      if(!front) face.rotateX(Math.PI);
      mesh.surface(face.translate(0,0,z),front ? color : paint(color).multiplyScalar(2.1));
    }
  }
  return mesh.geometry();
}

// Static sheaths, hardware and wire outlines are batched separately so the
// transparent parts never write depth over the selectable fibre end faces.
function buildAnatomy(group, result) {
  const {design} = result.setup;
  const centers = atlasCenters(design);
  const solid = batch(), sheath = batch(), source = batch(), lines = [], hues = [];
  const point = (x,y,z)=>v(x,-y,z);
  function edge(a,b,color) {
    const c = paint(color);
    lines.push(a.x,a.y,a.z,b.x,b.y,b.z);
    hues.push(c.r,c.g,c.b,c.r,c.g,c.b);
  }
  function ring(x,y,z,rx,ry,color,start=0,span=TAU,segments=64) {
    const at = a=>v(x+rx*Math.cos(a),y+ry*Math.sin(a),z);
    let last = at(start);
    for(let i=1;i<=segments;i++) {
      const next = at(start+span*i/segments);
      edge(last,next,color); last=next;
    }
  }
  function sleeve(x,y,r,top,bottom,color,start=0,span=TAU,n=64) {
    const wall = new THREE.CylinderGeometry(r,r,top-bottom,n,1,true,start+Math.PI/2,span)
      .rotateX(Math.PI/2).translate(x,y,(top+bottom)*.5);
    sheath.surface(wall,color);
  }
  // Peel away the near wall; the longitudinal striations and scale ticks
  // reference the anatomical axes and stay attached when the model turns.
  const start=3.67, span=TAU-2.04;
  sleeve(0,0,116,-55,-LENGTH,0x88cab9,start,span,96);
  for(const z of [-LENGTH,-155,-55]) ring(0,0,z,116,116,0x70afab,start,span);
  for(let i=0;i<=30;i++) {
    const a = start + span*i/30;
    const axis = z=>v(116*Math.cos(a),116*Math.sin(a),z);
    edge(axis(-LENGTH),axis(-55),i%5 ? 0x325956 : 0x699c97);
  }
  ring(0,0,0,116,116,0x649690);
  for(let i=0;i<72;i++){
    const a=i*TAU/72, on=r=>v(r*Math.cos(a),r*Math.sin(a),0);
    edge(on(134),on(i%6 ? 136 : 141),i%6 ? 0x648e85 : 0xb4d9c9);
  }
  if(design==='sieve') {
    const plate = new THREE.Shape();
    plate.absellipse(0,0,108,104,0,TAU);
    for(const [x,down] of centers){
      const y=-down;
      const bore=new THREE.Path();
      bore.absarc(x,y,23,0,TAU,true); plate.holes.push(bore);
      sleeve(x,y,23,-6,-LENGTH,0x70c5bb);
      for(const z of [-LENGTH,-9,0])ring(x,y,z,23,23,z===0?BRASS:0x7cb0a9);
    }
    solid.surface(new THREE.ExtrudeGeometry(plate,{depth:7,curveSegments:24,bevelEnabled:false})
      .translate(0,0,-7.4),STEEL);
    ring(0,0,0,108,104,BRASS);
  } else if(design==='microchannel') {
    for(const [x] of centers){
      const plate = new THREE.Shape();
      plate.moveTo(-27,-56);plate.lineTo(27,-56);plate.lineTo(27,56);plate.lineTo(-27,56);plate.closePath();
      const bore=new THREE.Path();
      bore.moveTo(-21,-50);bore.lineTo(-21,50);bore.lineTo(21,50);bore.lineTo(21,-50);bore.closePath();
      plate.holes.push(bore);
      solid.surface(new THREE.ExtrudeGeometry(plate,{depth:7,bevelEnabled:false}).translate(x,0,-7.4),STEEL);
      for(const i of [-1,1]) {
        sheath.surface(new THREE.PlaneGeometry(LENGTH,112).rotateY(Math.PI/2).translate(x+i*27,0,-LENGTH/2),MINT);
        sheath.surface(new THREE.PlaneGeometry(54,LENGTH).rotateX(Math.PI/2).translate(x,i*56,-LENGTH/2),MINT);
        for(const z of [0,-LENGTH]){
          edge(v(x+i*27,-56,z),v(x+i*27,56,z),BRASS);
          edge(v(x-27,i*56,z),v(x+27,i*56,z),BRASS);
        }
        for(const j of [-1,1]) edge(v(x+i*27,j*56,0),v(x+i*27,j*56,-LENGTH),0x73b7ab);
      }
    }
  } else {
    for (const [i,[x,down]] of centers.entries()) {
      const y=-down, angle=.45-i*.42;
      const cross=(a,z,rx=42,ry=37)=>v(rx*Math.cos(a),ry*Math.sin(a),z)
        .applyAxisAngle(v(0,0,1),angle).add(v(x,y,0));
      sheath.surface(new THREE.CylinderGeometry(1,1,LENGTH-19,64,1,true)
        .rotateX(Math.PI/2).scale(42,37,1).rotateZ(angle).translate(x,y,-(LENGTH+19)*.5),0xa1dac8);
      for(let j=0;j<64;j++) {
        const a=j*TAU/64,b=(j+1)*TAU/64;
        for(const z of [0,-19,-LENGTH]) edge(cross(a,z),cross(b,z),z===0?0x98cec0:0x579890);
        edge(cross(a,0,38.4,33.8),cross(b,0,38.4,33.8),0x47756c);
        if(j%4===0) edge(cross(a,-LENGTH),cross(a,-19),0x426866);
      }
    }
    if(design==='cuff'){
      const shell=new THREE.Shape();
      shell.absarc(0,0,130,.08,TAU-.08,false);
      shell.absarc(0,0,122,TAU-.08,.08,true);
      shell.closePath();
      solid.surface(new THREE.ExtrudeGeometry(shell,{depth:25,bevelEnabled:false,curveSegments:64})
        .translate(0,0,-25.2),0x3c4b4d);
      // Keep the brass trim in the rotating batch, including the open seam.
      for(const z of [-25.4,0]) solid.surface(new THREE.RingGeometry(129,130.2,128,1,.08,TAU-.16)
        .translate(0,0,z),BRASS);
      solid.surface(new THREE.CylinderGeometry(130.2,130.2,1.2,128,1,true,.08+Math.PI/2,TAU-.16)
        .rotateX(Math.PI/2).translate(0,0,-22),BRASS);
      solid.surface(new THREE.RingGeometry(122.5,123.5,128,1,.08,TAU-.16),BRASS);
    } else {
      const ribbon = new THREE.Shape([[-139,-48],[-51,-42],[37,-38],[60,-35],[38,-32],[-51,-36],[-139,-41]]
        .map(([x,y])=>new THREE.Vector2(x,-y)));
      solid.surface(new THREE.ExtrudeGeometry(ribbon,{depth:10,bevelEnabled:false}).translate(0,0,-10.4),0x536067);
      for(const y of [-45,-43])edge(point(-139,y,0),point(44,y+9,0),BRASS);
    }
  }
  // Only the sampled electrodes have metal surfaces. Remote returns have
  // no local geometry. The overlay is a schematic, not a collision model.
  // Initially projected experiments may already have a rotated cuff.
  // Remove that pose once so future edits use only two rigid transforms.
  const rest = new THREE.Matrix4().makeRotationZ(-cuffRotation(result.setup));
  for(const {role,r,path,remote} of result.contacts) {
    if(remote || path.length<2) continue;
    const color = role==='source' ? 0xffb64f : 0x94cafe;
    const offset=role==='source'?result.setup.offset:0;
    const points=path.map(([x,y])=>point(x-offset,y,0).applyMatrix4(rest));
    const metal=role==='source'?source:solid;
    const curve=new THREE.CatmullRomCurve3(points);
    metal.surface(new THREE.TubeGeometry(curve,Math.max(8,points.length*2),r,12,false),color);
    for(const p of [points[0],points.at(-1)])
      metal.surface(new THREE.SphereGeometry(r,12,8).translate(p.x,p.y,p.z),color);
  }
  const lineGeometry = new THREE.BufferGeometry();
  lineGeometry.setAttribute('position',new THREE.Float32BufferAttribute(lines,3));
  lineGeometry.setAttribute('color',new THREE.Float32BufferAttribute(hues,3));
  const wire = new THREE.LineSegments(lineGeometry,new THREE.LineBasicMaterial({vertexColors:true,toneMapped:false,fog:false}));
  const shell = new THREE.Mesh(sheath.geometry(),material(.22));
  const interfaceMesh = new THREE.Mesh(solid.geometry(),material());
  const active=new THREE.Mesh(source.geometry(),material());
  wire.name='Section rims and axial guides'; shell.name='Cutaway sheaths';
  interfaceMesh.name='Interface and return'; active.name='C1';
  group.add(shell,wire,interfaceMesh,active);
  return {source:active,mount:interfaceMesh};
}

function marker(target) {
  const shape = new THREE.BufferGeometry(), points=[];
  const r=10;
  for(const s of [-1,1]) for(const t of [-1,1]){
    if(target) points.push(s*r,t*(r-4),0, s*r,t*r,0, s*r,t*r,0, s*(r-4),t*r,0);
    else points.push(s*r,0,0, 0,t*r,0);
  }
  shape.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const reticle=new THREE.LineSegments(shape,new THREE.LineBasicMaterial({color:target?0xffe9ab:CORAL,toneMapped:false,fog:false}));
  reticle.name=target?'Target':'Strongest alternate';
  return reticle;
}

function place(reticle, fiber) {
  reticle.visible=!!fiber;
  if(!fiber) return;
  reticle.position.set(fiber.x,-fiber.y,4);
  reticle.scale.setScalar((fiber.r+3)/10);
  reticle.userData.fiber=fiber.id;
}

// Match the 2D plate's signed, symmetric square-root scale and sampling grid.
// The texture is shared across both eyes, with one texel per sampled point.
// Its UVs place the first row at the top of the Atlas, not the bottom.
function buildField(n) {
  const plane = new THREE.CircleGeometry(116,128);
  const {position,uv} = plane.attributes;
  for (let i=0;i<position.count;i++) {
    uv.setXY(i,.5+position.getX(i)/320,.5-position.getY(i)/320);
  }
  const map=new THREE.DataTexture(new Uint8Array(n*n*4),n,n);
  map.magFilter=map.minFilter=THREE.LinearFilter;
  map.colorSpace=THREE.SRGBColorSpace;
  const m=material(.92);
  m.vertexColors=false;
  m.map=map;
  const field=new THREE.Mesh(plane,m);
  field.name='Cathodic extracellular potential at z = 0';
  // Sub-micron depth bias allows the circles and markers to remain legible.
  field.position.z=-.1;
  field.renderOrder=2;
  return field;
}

function shadeField(field,{samples,peak}) {
  const map=field.material.map, pixels=map.image.data;
  for(let i=0;i<samples.length;i++){
    const strength=peak ? Math.sqrt(Math.abs(samples[i])/peak) : 0;
    const negative=samples[i]<0;
    pixels[4*i]=15+(negative?36:238)*strength;
    pixels[4*i+1]=36+(negative?115:140)*strength;
    pixels[4*i+2]=42+(negative?188:34)*strength;
    pixels[4*i+3]=255;
  }
  map.needsUpdate=true;
}

function release(group) {
  group.traverse(node=>{
    if(node.isInstancedMesh) node.dispose();
    node.material?.map?.dispose();
    node.material?.dispose();
    node.geometry?.dispose();
  });
  group.clear();
}

export function createResearchProjection(initialResult, initialOptions={}) {
  const root=new THREE.Group(), specimen = new THREE.Group();
  root.name='Design Atlas • transverse nerve experiment';
  specimen.name='Atlas coordinates (µm)';
  specimen.scale.setScalar(1/320);
  // Keep world pose independent of updates. The specimen is oblique to show
  // depth and the exposed section as soon as a visitor opens the projection.
  const pose = new THREE.Group();
  pose.rotation.set(.24,.43,0,'YXZ');
  specimen.position.z=LENGTH/640;
  root.add(pose); pose.add(specimen);
  let result, layer='anatomy', phase=null, time=0, shown=0, fieldPeak=0, maxScore=0;
  let cables, source, mount, field, tints, targetMark, rivalMark;
  let disposed=false, lastSample=-1, mapDirty=true;
  let badge;
  function setCaption(label){
    if(badge)badge.visible=!!label;
    if(!label||typeof document==='undefined')return;
    const text=label+'   /   '+result.target.id+'   /   '+Number(result.target.score.toPrecision(3))+' mV';
    if(badge?.name===text)return;
    if(!badge){
      const canvas=document.createElement('canvas');
      canvas.width=640;canvas.height=80;
      const map=new THREE.CanvasTexture(canvas);
      map.colorSpace=THREE.SRGBColorSpace;
      badge=new THREE.Mesh(new THREE.PlaneGeometry(1,.125),
        new THREE.MeshBasicMaterial({map,toneMapped:false}));
      badge.position.set(0,.59,.18);root.add(badge);
    }
    badge.name=text;
    const ctx=badge.material.map.image.getContext('2d');
    ctx.fillStyle='#142522';ctx.fillRect(0,0,640,80);
    ctx.fillStyle=label==='WORKING'?'#ffd184':'#a3efe0';ctx.fillRect(0,0,8,80);
    ctx.textAlign='center';ctx.font='bold 37px sans-serif';ctx.fillText(text,322,53,590);
    badge.material.map.needsUpdate=true;
  }
  const transform = new THREE.Matrix4(), color = new THREE.Color();
  function rebuild(next) {
    const prev=result?.setup, {fibers,setup}=next;
    const geometryChanged=!prev || prev.design!==setup.design || prev.opposing!==setup.opposing;
    if(geometryChanged){
      release(specimen);
      ({source,mount}=buildAnatomy(specimen,next));
      field=null;
      cables=new THREE.InstancedMesh(cableGeometry(),material(),fibers.length);
      cables.name='Pickable Atlas fibres';
      fibers.forEach((f,i)=>{
        transform.makeScale(f.r,f.r,1).setPosition(f.x,-f.y,0);
        cables.setMatrixAt(i,transform);
        cables.setColorAt(i,color);
      });
      cables.instanceColor.setUsage(THREE.DynamicDrawUsage);
      targetMark=marker(true); rivalMark=marker(false);
      specimen.add(cables,targetMark,rivalMark);
    }
    if(geometryChanged || setup.angle!==prev.angle || setup.offset!==prev.offset || setup.drive!==prev.drive ||
        setup.conductivity!==prev.conductivity){
      fieldPeak=0;
      mapDirty=true;
    }
    result=next;
    maxScore=Math.max(0,...fibers.map(f=>f.score));
    // Both contacts turn around the nerve. The C1 translation stays in
    // Atlas x, applied after the rotation in the electrode's own matrix.
    mount.rotation.z=source.rotation.z=cuffRotation(setup);
    source.position.x=setup.offset;
    const rival=maxScore>0 ? result.rival : null;
    tints=fibers.map(f=>paint(f.id===result.target.id ? GOLD : f.id===rival?.id ? CORAL : MINT));
    place(targetMark,result.target);
    place(rivalMark,rival);
    lastSample=-1;
  }
  function tick(seconds) {
    if(disposed) return;
    if(Number.isFinite(seconds))time=seconds;
    shown=phase ?? ((time%PERIOD+PERIOD)%PERIOD)/PERIOD;
    // The trace is sampled at each fibre's own peak axial site. Its encoding
    // is deliberately non-propagating. This model has no action potentials.
    const times = result.times;
    const sample = layer==='response' ? sampleAt(times,shown*times.at(-1)) : -2;
    if(sample===lastSample)return;
    lastSample=sample;
    const a=Math.max(0,Math.floor(sample)), b=Math.min(times.length-1,a+1);
    for (let i=0;i<result.fibers.length;i++) {
      const {trace}=result.fibers[i];
      const value=sample<0 || !maxScore ? 0 : THREE.MathUtils.lerp(trace[a],trace[b],sample-a)/maxScore;
      const light=sample<0 ? 1 : .19+clamp(value)*1.66;
      color.copy(tints[i]).multiplyScalar(light);
      cables.setColorAt(i,color);
    }
    cables.instanceColor.needsUpdate=true;
  }
  function update(next=result, options={}) {
    if(disposed) return;
    if(next!==result) rebuild(next);
    if('caption' in options)setCaption(options.caption);
    if(options.layer) layer=options.layer;
    if('phase' in options) phase=Number.isFinite(options.phase)?clamp(options.phase):null;
    if(layer==='field' && mapDirty) {
      const view=fieldPlane(result.setup);
      if(!field){
        field=buildField(view.n);
        specimen.add(field);
      }
      shadeField(field,view);
      fieldPeak=view.peak;
      mapDirty=false;
    }
    if(field) field.visible=layer==='field';
    tick(time);
  }
  const local = new THREE.Ray(), inverse = new THREE.Matrix4();
  function setLocalRay(ray) {
    const input=ray?.ray ?? ray;
    if(disposed || !input?.origin || !input?.direction)return false;
    for(let obj=root;obj;obj=obj.parent) if(!obj.visible)return false;
    // Include the parent grips, projector pose and user scaling.
    specimen.updateWorldMatrix(true,false);
    local.copy(input).applyMatrix4(inverse.copy(specimen.matrixWorld).invert());
    return local.direction.lengthSq()>.99 && Number.isFinite(local.origin.lengthSq());
  }
  function firstFiberHit() {
    // Analytic finite cylinder tests avoid a mesh raycast for all 21 cables.
    const {origin:o,direction:d}=local;
    let min=0,max=Infinity;
    if(Math.abs(d.z)<1e-10) {
      if(o.z < -LENGTH || o.z>0)return null;
    } else {
      const a=-o.z/d.z,b=(-LENGTH-o.z)/d.z;
      min=Math.max(0,Math.min(a,b));max=Math.max(a,b);
      if(max<min)return null;
    }
    const a=d.x*d.x+d.y*d.y;
    let best=Infinity, id=null;
    for(const f of result.fibers){
      const x=o.x-f.x,y=o.y+f.y, b=x*d.x+y*d.y, c=x*x+y*y-f.r*f.r;
      const disc=b*b-a*c;
      if(disc<0 || (a<1e-16 && c>0)) continue;
      const delta=Math.sqrt(disc);
      const near=a<1e-16?min:Math.max(min,(-b-delta)/a);
      const far=a<1e-16?max:Math.min(max,(-b+delta)/a);
      if(near<=far && near<best){best=near;id=f.id;}
    }
    return id ? {id,distance:best} : null;
  }
  function pick(ray) {
    return setLocalRay(ray) ? firstFiberHit()?.id ?? null : null;
  }

  // The true control axis is local x in micrometres. Hitting a curved pad
  // halfway along its arc must preserve that grip point on the first move.
  function planeX(ray) {
    if(!setLocalRay(ray) || Math.abs(local.direction.z)<.15) return null;
    const t=-local.origin.z/local.direction.z;
    return t<0 ? null : local.origin.x+t*local.direction.x;
  }
  const pathA=v(), pathB=v(), nearest=v();
  function beginShift(ray) {
    const startX=planeX(ray);
    if(startX===null)return null;
    const {path,r}=result.contacts[0];
    let distance=Infinity, depth=Infinity;
    // The local line segments are the same as the field quadrature.
    // Extra aim tolerance applies to empty space only, so a nearby fibre
    // remains selectable even if its centre is close to C1.
    for(let i=1;i<path.length;i++){
      pathA.set(path[i-1][0],-path[i-1][1],0);
      pathB.set(path[i][0],-path[i][1],0);
      const d=local.distanceSqToSegment(pathA,pathB,nearest);
      if(d<distance){
        distance=d;
        depth=nearest.distanceTo(local.origin);
      }
    }
    if(distance>(r+4)**2)return null;
    const hit=firstFiberHit();
    if(hit && (distance>r*r || hit.distance<depth-Math.sqrt(r*r-distance)-1e-5))return null;
    const handle=source, start=result.setup.offset, angle=result.setup.angle;
    return nextRay=>{
      if(handle!==source || angle!==result.setup.angle)return null;
      const x=planeX(nextRay);
      if(x===null)return null;
      if(Math.abs(x-startX)<.5)return start;
      return THREE.MathUtils.clamp(Math.round(start+x-startX),-20,20) || 0;
    };
  }
  function dispose() {
    if(disposed)return;
    disposed=true;
    root.removeFromParent();
    release(specimen);
    if(badge){badge.material.map.dispose();badge.material.dispose();badge.geometry.dispose();badge=null;}
    root.clear();
    cables=source=mount=field=tints=targetMark=rivalMark=result=null;
  }
  update(initialResult,initialOptions);
  return {root,update,tick,pick,beginShift,dispose,get fieldPeak(){return fieldPeak;},get phase(){return shown;},get maxScore(){return maxScore;}};
}
