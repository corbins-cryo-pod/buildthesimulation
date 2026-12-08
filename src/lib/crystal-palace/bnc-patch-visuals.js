// World-space visuals for virtual BNC patching. Positions are the mating
// plane in metres, both normals point OUT of the jack (away from chassis).
// No circuit or real-instrument settings are represented here.
import {
  BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry,
  DynamicDrawUsage, Group, LatheGeometry, LinearFilter, Mesh, MeshStandardMaterial,
  Sphere, Sprite, SpriteMaterial, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const FORWARD=new Vector3(0,0,1), UP=new Vector3(0,1,0);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const TAU=2*Math.PI;
export const BNC_CABLE_RADIUS=.0030;
export const BNC_END_TAIL=.051;
export const BNC_PATCH_STATUS=Object.freeze({
  idle:Object.freeze({name:'Available',hue:0xb6a178}),
  free:Object.freeze({name:'Free end',hue:0xcba76c}),
  hover:Object.freeze({name:'Select',hue:0xffd583}),
  selected:Object.freeze({name:'Held',hue:0xf1c373}),
  compatible:Object.freeze({name:'Can connect',hue:0x95ce96}),
  connected:Object.freeze({name:'Connected',hue:0x88bfaa}),
  occupied:Object.freeze({name:'Occupied',hue:0xc5a978}),
  incompatible:Object.freeze({name:'Not compatible',hue:0xe39480}),
  error:Object.freeze({name:'Not connected',hue:0xe39480}),
});
const statusFor=s=>Object.hasOwn(BNC_PATCH_STATUS,s)?s:'idle';
const baseName=s=>typeof s==='string'?s.trim().slice(0,90):'';

function vector(input) {
  const v=new Vector3();
  if(Array.isArray(input)&&input.length===3)v.fromArray(input);
  else if(input&&typeof input==='object')v.set(input.x,input.y,input.z);
  else return null;
  return Number.isFinite(v.x)&&Number.isFinite(v.y)&&Number.isFinite(v.z)?v:null;
}
function pose(position,normal) {
  const p=vector(position),n=vector(normal);
  return p&&n&&n.lengthSq()>1e-12 ? [p,n.normalize()] : null;
}
const mat=(name,color,metalness=.0,roughness=.63)=>
  new MeshStandardMaterial({name,color,metalness,roughness});
const coat=(name,color)=>new MeshStandardMaterial({name,color,roughness:.47,metalness:.20,emissive:color,emissiveIntensity:.22});

function lathe(points,n=20) {
  const g=new LatheGeometry(points.map(([r,z])=>new Vector2(r,z)),n);
  return g.rotateX(Math.PI/2);
}
function cylinder(r1,r2,len,z,n=18) {
  return new CylinderGeometry(r1,r2,len,n).rotateX(Math.PI/2).translate(0,0,z);
}
function block(w,h,d,x,y,z) {return new BoxGeometry(w,h,d).translate(x,y,z);}
function combine(geometries) {
  if(geometries.length===1)return geometries[0];
  const merged=mergeGeometries(geometries);
  for(const g of geometries)g.dispose();
  return merged;
}
function sleeveSlots() {
  // The nickel shell has two genuine open bayonet slots with a short turn.
  // In local +Z the cable trails backwards; the shell's opening is at -Z.
  const p=[],uv=[],indices=[], segments=40, outer=.0081, inside=.00673;
  const levels=[-.0057,-.0019,.0013,.0060];
  const put=(radius,i,j)=>{
    const angle=i*TAU/segments;
    p.push(Math.cos(angle)*radius,Math.sin(angle)*radius,levels[j]);
    uv.push(i/segments,j/3);
  };
  const solid=(i,j)=>{
    if(j<0||j>=levels.length-1)return false;
    const around=((i+segments)%segments)%(segments/2);
    return j===0 ? around>0&&around<segments/2-1 :
      j===1 ? around>1&&around<segments/2-1 : true;
  };
  const append=(a,...local)=>{for(const k of local)indices.push(a+k);};
  for(let i=0;i<segments;i++)for(let j=0;j<levels.length-1;j++){
    if(!solid(i,j))continue;
    const a=p.length/3;
    put(outer,i,j);put(outer,i+1,j);put(outer,i+1,j+1);put(outer,i,j+1);
    put(inside,i,j);put(inside,i+1,j);put(inside,i+1,j+1);put(inside,i,j+1);
    append(a,0,1,2,0,2,3,4,6,5,4,7,6);
    // Exposed caps and slot walls only: no internal strips, duplicate faces
    // or accidental highlight along a ring between two adjacent solid cells.
    if(!solid(i,j-1))append(a,0,4,5,0,5,1);
    if(!solid(i,j+1))append(a,3,2,6,3,6,7);
    if(!solid(i-1,j))append(a,0,3,7,0,7,4);
    if(!solid(i+1,j))append(a,1,5,6,1,6,2);
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
  g.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}
function makeLibrary(){
  const materials={
    nickel:mat('BNC · brushed nickel',0xb5b6ad,.72,.30),
    brass:mat('BNC · plated contacts',0xb99958,.66,.32),
    resin:mat('BNC · insulating polymer',0xddd8c1,.05,.64),
    dark:mat('BNC · rubber strain relief',0x282625,.08,.70),
    rim:mat('BNC · recessed electrical cavity',0x18181a,.03,.80),
  };
  const indicator=Object.fromEntries(Object.entries(BNC_PATCH_STATUS).map(([s,x])=>[s,coat('BNC · '+x.name,x.hue)]));
  const port=[
    ['nickel',combine([
      // Hex panel nut, lock washer, projecting body, two bayonet pegs.
      cylinder(.0100,.0100,.0025,-.0154,6),cylinder(.0092,.0092,.0018,-.0136,16),
      lathe([[0,-.013],[.0064,-.013],[.00647,-.002],[.00619,0],[.00452,0],
        [.00452,-.0089],[0,-.0089]]),
      ...[-1,1].map(s=>cylinder(.00124,.00124,.0023,0,12).rotateY(Math.PI/2).translate(s*.00735,0,-.0040)),
    ])],
    ['resin',lathe([[0,-.0084],[.00431,-.0084],[.00431,-.0016],[.00112,-.0016],[.00112,-.0070],[0,-.0070]])],
    ['brass',lathe([[0,-.0072],[.00113,-.0072],[.00113,-.00145],[.00053,-.00145],[.00053,-.0064],[0,-.0064]],12)],
    ['rim',cylinder(.00053,.00053,.00035,-.0062,10)],
    ['indicator',lathe([[0,-.0173],[.0108,-.0173],[.0108,-.0157],[.0095,-.0157],[.0095,-.0173]],20)],
  ];
  const gripRidges=[];
  for(let i=0;i<18;i++){
    const a=i*TAU/18;
    gripRidges.push(block(.00112,.00079,.0085,0,.00775,.0099).rotateZ(a));
  }
  const end=[
    ['nickel',combine([sleeveSlots(),lathe([
      [.00675,.0048],[.00805,.0048],[.00817,.0061],[.00784,.0150],[.00637,.0173],
      [.0059,.021],[.0056,.024],[0,.024],
    ]),cylinder(.0053,.0053,.0137,.0255,6),...gripRidges])],
    ['brass',lathe([[0,-.00485],[.00029,-.00485],[.00058,-.0039],[.00058,.005],[0,.005]],12)],
    ['resin',lathe([[.00063,.00027],[.0018,.00027],[.0018,.0038],[0,.0038]],16)],
    ['dark',combine([lathe([[0,.029],[.0053,.029],[.0059,.032],[.0051,.035],[.0046,.040],
      [.00405,.045],[.00314,.051],[0,.051]],16),
      ...[.035,.038,.041,.044,.047].map((z,i)=>lathe([[.0031,z],[.00525-.00045*i,z],[.00525-.00045*i,z+.0015],[.0031,z+.0015]],14))])],
    ['indicator',lathe([[0,.0275],[.00534,.0275],[.00534,.0313],[0,.0313]],16)],
  ];
  return {materials,indicator,port,end,dispose(){
    for(const [,g] of [...port,...end])g.dispose();
    for(const m of [...Object.values(materials),...Object.values(indicator)])m.dispose();
  }};
}

function makeLabel(doc) {
  const canvas=doc?.createElement?.('canvas');
  if(!canvas)return null;
  canvas.width=768;canvas.height=172;
  const c=canvas.getContext?.('2d');
  if(!c)return null;
  const texture=new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  texture.minFilter=LinearFilter;
  texture.generateMipmaps=false;
  const sprite=new Sprite(new SpriteMaterial({map:texture,transparent:true,depthTest:true,depthWrite:false,toneMapped:false}));
  sprite.renderOrder=4;
  sprite.scale.set(.218,.049,1);
  sprite.visible=false;
  return {sprite,texture,c,key:null};
}
function renderLabel(item,doc) {
  const show=item.label&&(item.showLabel||['hover','selected','compatible','incompatible','error'].includes(item.status));
  if(!show){if(item.tag)item.tag.sprite.visible=false;return;}
  if(!item.tag){
    item.tag=makeLabel(doc);
    if(!item.tag)return;
    item.group.parent?.add(item.tag.sprite);
  }
  const {sprite,texture,c}=item.tag;
  sprite.position.copy(item.group.position)
    .addScaledVector(item.normal,item.kind==='end'?.041:.018).addScaledVector(UP,.046);
  sprite.visible=item.group.visible;
  const key=item.label+'|'+item.status;
  if(item.tag.key===key)return;
  item.tag.key=key;
  const {name,hue}=BNC_PATCH_STATUS[item.status],tone='#'+hue.toString(16).padStart(6,'0');
  c.clearRect(0,0,768,172);
  c.fillStyle='#292620';c.fillRect(0,0,768,172);
  c.lineWidth=5;c.strokeStyle='#ae9874';c.strokeRect(3,3,762,166);
  c.fillStyle=tone;c.fillRect(0,0,15,172);
  c.fillStyle='#fff3df';c.font='600 48px \"URW Gothic\", \"Century Gothic\", Futura, sans-serif';c.fillText(item.label,31,65,705);
  c.fillStyle=tone;c.font='650 37px \"URW Gothic\", \"Century Gothic\", Futura, sans-serif';c.fillText(name,31,128,705);
  texture.needsUpdate=true;
}
function removeLabel(item){
  item.tag?.sprite.removeFromParent();
  item.tag?.sprite.material.dispose();
  item.tag?.texture.dispose();
  item.tag=null;
}

const CABLE_STEPS=40, SIDES=7;
function sampleY(y,t,start,end,floor,radius) {
  if(!Number.isFinite(floor))return y;
  const min=floor+radius+.0012;
  // A support plane constrains sag, never drags either connector out of its
  // socket. The landing influence fades out at endpoints below that support.
  const a=start>=min?1:clamp(t/.20,0,1),b=end>=min?1:clamp((1-t)/.20,0,1);
  return y+Math.max(0,min-y)*Math.min(a,b);
}
function cablePath(a,aNormal,b,bNormal,options,out) {
  const {radius,tableY,slack=.08,bend=1}=options;
  const span=a.distanceTo(b), h=clamp(.145*span+.025,.045,.28);
  const c1=a.clone().addScaledVector(aNormal,h), c2=b.clone().addScaledVector(bNormal,h);
  const sideways=FORWARD.clone().crossVectors(UP,c2.clone().sub(c1));
  if(sideways.lengthSq()<1e-8)sideways.set(1,0,0);else sideways.normalize();
  const curve=clamp(slack,0,.64), sag=clamp(.075*span+.36*curve,.008,.42);
  const sweep=curve*(bend<0?-1:1);
  const scratch=new Vector3();
  for(let i=0;i<out.length;i++){
    const t=i/(out.length-1),u=1-t, p=out[i], hump=Math.sin(Math.PI*t)**2;
    p.copy(a).multiplyScalar(u**3).addScaledVector(c1,3*u*u*t)
      .addScaledVector(c2,3*u*t*t).addScaledVector(b,t**3);
    p.addScaledVector(sideways,sweep*hump);
    p.y=sampleY(p.y-sag*hump,t,a.y,b.y,tableY,radius);
    if(i===0)p.copy(a);else if(i===out.length-1)p.copy(b);
    else if(p.distanceToSquared(out[i-1])<1e-14)p.addScaledVector(scratch.copy(sideways),1e-5);
  }
}
function leadMesh(){
  const g=new BufferGeometry();
  const count=(CABLE_STEPS+1)*SIDES;
  for(const k of ['position','normal'])g.setAttribute(k,new BufferAttribute(new Float32Array(count*3),3).setUsage(DynamicDrawUsage));
  const idx=[];
  for(let t=0;t<CABLE_STEPS;t++)for(let j=0;j<SIDES;j++){
    const a=t*SIDES+j,b=t*SIDES+(j+1)%SIDES;
    idx.push(a,b,b+SIDES,a,b+SIDES,a+SIDES);
  }
  g.setIndex(idx);
  const material=mat('BNC patch lead · rubber jacket',0x322d2b,.06,.70);
  const mesh=new Mesh(g,material);
  mesh.receiveShadow=true;mesh.castShadow=false;
  return {mesh,centers:Array.from({length:CABLE_STEPS+1},()=>new Vector3()),signature:null};
}
function drawCable(lead,options){
  const {centers,mesh}=lead,g=mesh.geometry;
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),tangent=new Vector3(),side=new Vector3(),up=new Vector3(),radial=new Vector3();
  for(let i=0;i<centers.length;i++){
    const center=centers[i];
    tangent.copy(centers[Math.min(i+1,CABLE_STEPS)]).sub(centers[Math.max(0,i-1)]);
    if(tangent.lengthSq()<1e-12)tangent.copy(FORWARD);else tangent.normalize();
    // Parallel transport the previous radial frame to avoid a twist when a
    // grabbed lead runs from vertical to horizontal relative to the camera.
    side.addScaledVector(tangent,-side.dot(tangent));
    if(side.lengthSq()<1e-12)side.crossVectors(Math.abs(tangent.y)<.9?UP:FORWARD,tangent);
    side.normalize();up.crossVectors(tangent,side);
    for(let j=0;j<SIDES;j++){
      const angle=j*TAU/SIDES,k=i*SIDES+j;
      radial.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));
      n.setXYZ(k,radial.x,radial.y,radial.z);
      p.setXYZ(k,center.x+radial.x*options.radius,center.y+radial.y*options.radius,center.z+radial.z*options.radius);
    }
  }
  p.needsUpdate=true;n.needsUpdate=true;
  g.computeBoundingSphere();
}

/**
 * A scene-local owner of all connector geometry, textures and hit proxies.
 * State remains with the caller. No event listeners or global objects are
 * created. Mutations are idempotent, safe in desktop and WebXR render loops.
 */
export function createBncPatchVisuals({parent,doc=typeof document==='undefined'?null:document}={}) {
  const group=new Group();group.name='Virtual BNC patch leads';parent?.add(group);
  const ports=new Map(),ends=new Map(),leads=new Map();
  let library,disposed=false;
  const proxy=new Sphere(),point=new Vector3(),centre=new Vector3();
  function put(kind,collection,id,data={}){
    if(disposed||(typeof id!=='string'||!id))return null;
    const last=collection.get(id);
    const current=pose(data.position??last?.group.position,data.normal??last?.normal);
    if(!current)return null;
    library??=makeLibrary();
    let item=last;
    if(!item){
      const node=new Group();
      item={kind,group:node,object:node,position:node.position,normal:new Vector3(),label:'',status:kind==='end'?'free':'idle',tag:null,id,showLabel:false};
      for(const [type,geometry] of library[kind]){
        const mesh=new Mesh(geometry,type==='indicator'?library.indicator[item.status]:library.materials[type]);
        mesh.castShadow=false;mesh.receiveShadow=false;
        node.add(mesh);
        if(type==='indicator')item.indicator=mesh;
      }
      group.add(node);collection.set(id,item);
    }
    const [position,normal]=current;
    item.group.position.copy(position);
    item.normal.copy(normal);
    item.group.quaternion.setFromUnitVectors(FORWARD,normal);
    if(typeof data.label==='string')item.label=baseName(data.label);
    if(typeof data.showLabel==='boolean')item.showLabel=data.showLabel;
    if(data.visible!==undefined)item.group.visible=Boolean(data.visible);
    item.group.name=item.label||('Virtual BNC '+kind+' · '+id);
    item.group.userData={bncKind:kind,bncId:id,bncStatus:item.status,bncLabel:item.label};
    change(item,data.status);
    return item;
  }
  function change(item,requested){
    if(!item)return false;
    if(requested!==undefined)item.status=statusFor(requested);
    item.group.userData.bncStatus=item.status;
    item.indicator.material=library.indicator[item.status];
    renderLabel(item,doc);
    return true;
  }
  function tail(input){
    const record=typeof input==='string'?ends.get(input):input;
    if(!record||record.group?.visible===false||record.visible===false)return null;
    const p=pose(record.position,record.normal);
    return p?[p[0].addScaledVector(p[1],BNC_END_TAIL),p[1]]:null;
  }
  function setLead(id,data){
    if(disposed||!id||!data)return null;
    let lead=leads.get(id);
    let a=tail(data.a),b=tail(data.b);
    if(!a||!b||a[0].distanceToSquared(b[0])<1e-10){
      // A drag may transiently bring both ends to the same point.
      if(lead?.mesh)lead.mesh.visible=false;
      return null;
    }
    if(!lead){
      lead=leadMesh();lead.mesh.name='Virtual BNC lead · '+id;
      leads.set(id,lead);group.add(lead.mesh);
    }
    const opts={radius:Number.isFinite(data.radius)?clamp(data.radius,.0015,.008):BNC_CABLE_RADIUS,
      tableY:Number.isFinite(data.tableY)?data.tableY:null,
      slack:Number.isFinite(data.slack)?data.slack:.08,bend:Number.isFinite(data.bend)?data.bend:1};
    const stamp=[...a[0],...a[1],...b[0],...b[1],opts.radius,opts.tableY,opts.slack,opts.bend];
    if(!lead.signature||stamp.some((v,i)=>v!==lead.signature[i])){
      cablePath(...a,...b,opts,lead.centers);drawCable(lead,opts);
      lead.signature=stamp;
    }
    const status=statusFor(data.status);
    lead.mesh.userData.bncStatus=status;
    lead.mesh.material.color.setHex(status==='selected'?0x5a4840:status==='error'?0x6b473f:0x322d2b);
    lead.mesh.visible=data.visible!==false;
    return lead;
  }
  function hitTest(raycaster,{ports:wantPorts=true,ends:wantEnds=true}={}){
    if(disposed||!raycaster?.ray||!group.visible)return null;
    const ray=raycaster.ray, originProjection=ray.origin.dot(ray.direction);
    let best=null,bestNormal=null,bestAxisDistance=Infinity,bestMiss=Infinity;
    function collect(items,radius){
      for(const item of items.values()){
        if(!item.group.visible)continue;
        if(item.kind==='port'&&ray.direction.dot(item.normal)>=-.08)continue;
        const offset=item.kind==='end'?BNC_END_TAIL*.46:0;
        centre.copy(item.group.position).addScaledVector(item.normal,offset);
        proxy.center.copy(centre);proxy.radius=radius;
        const hit=ray.intersectSphere(proxy,point);
        if(!hit)continue;
        const distance=ray.origin.distanceTo(hit);
        if(distance<(raycaster.near??0)||distance>(raycaster.far??Infinity))continue;
        // A proxy should make small hardware easier to hit, not override the
        // nearest body or select a socket behind the viewer's actual ray.
        const axisDistance=centre.dot(ray.direction)-originProjection;
        const miss=ray.distanceSqToPoint(centre);
        // Neighbouring sockets on the same face have overlapping thumb-
        // sized hit proxies. Oblique rays may ENTER the neighbour's sphere
        // earlier even when centered on the intended jack. In that small
        // coplanar depth band, use the jack center; retain nearest geometry
        // precedence for cable ends and targets on distinct planes.
        const sameFace=item.kind==='port'&&best?.kind==='port'&&
          item.normal.dot(bestNormal)>.94&&Math.abs(axisDistance-bestAxisDistance)<.042;
        if(!best||(sameFace ? miss<bestMiss-1e-12 : distance<best.distance)){
          best={kind:item.kind,id:item.id,object:item.group,distance,point:hit.clone(),label:item.label,status:item.status};
          bestNormal=item.normal;bestAxisDistance=axisDistance;bestMiss=miss;
        }
      }
    }
    if(wantEnds)collect(ends,.032);
    if(wantPorts)collect(ports,.0205);
    return best;
  }
  function remove(collection,id){
    const item=collection.get(id);if(!item)return false;
    removeLabel(item);
    item.group.removeFromParent();collection.delete(id);return true;
  }
  function removeLead(id){
    const wire=leads.get(id);
    if(!wire)return false;
    wire.mesh.removeFromParent();wire.mesh.geometry.dispose();wire.mesh.material.dispose();
    leads.delete(id);return true;
  }
  function dispose(){
    if(disposed)return;
    for(const id of [...leads.keys()])removeLead(id);
    for(const id of [...ends.keys()])remove(ends,id);
    for(const id of [...ports.keys()])remove(ports,id);
    library?.dispose();group.removeFromParent();disposed=true;
  }
  return {
    group,dispose,hitTest,setLead,removeLead,
    setPort:(id,data)=>put('port',ports,id,data),setEnd:(id,data)=>put('end',ends,id,data),
    getPort:id=>ports.get(id)??null,getEnd:id=>ends.get(id)??null,
    removePort:id=>remove(ports,id),removeEnd:id=>remove(ends,id),
    setPortStatus:(id,status)=>change(ports.get(id),status),setEndStatus:(id,status)=>change(ends.get(id),status),
  };
}
