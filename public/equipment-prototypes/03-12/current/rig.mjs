import {SOURCE_HTML_SHA,SOURCE_SHA,SOURCE} from './state.mjs';
const digest=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
export async function originalBuffer(url){
 const r=await fetch(url);if(!r.ok||!crypto?.subtle)throw Error('Original source or integrity service unavailable.');
 const html=await r.arrayBuffer();if(html.byteLength!==4663479||await digest(html)!==SOURCE_HTML_SHA)throw Error('Original archived HTML integrity mismatch.');
 const m=new TextDecoder().decode(html).match(/Z2xURg[A-Za-z0-9+/=]+/);if(!m)throw Error('Original GLB missing.');
 const b=Uint8Array.from(atob(m[0]),c=>c.charCodeAt(0)).buffer;return b
}
// Parser only for the frozen source mesh-only GLB. No arbitrary asset loading.
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(buffer.byteLength!==2814628||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await digest(buffer)!==SOURCE_SHA)throw Error('Original GLB integrity mismatch.');
 const size=v.getUint32(12,true),start=20+size+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,size)));
 if(j.nodes.length!==321||j.meshes.length!==305||j.materials.length!==19||j.extensionsUsed?.length)throw Error('Unexpected authored source layout.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported donor accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const materials=j.materials.map(d=>{const p=d.pbrMetallicRoughness,c=p.baseColorFactor,transparent=d.alphaMode==='BLEND';return new T.MeshStandardMaterial({name:d.name,color:new T.Color(c[0],c[1],c[2]),opacity:c[3],transparent,depthWrite:!transparent,metalness:p.metallicFactor,roughness:p.roughnessFactor,side:d.doubleSided?T.DoubleSide:T.FrontSide})});
 const attrs={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'};let triangles=0;
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);
  if(d.mesh!==undefined)for(const p of j.meshes[d.mesh].primitives){if(p.mode!==undefined&&p.mode!==4)throw Error('Unsupported primitive.');const geo=new T.BufferGeometry();for(const[k,id]of Object.entries(p.attributes))geo.setAttribute(attrs[k],attr(id));geo.setIndex(attr(p.indices));triangles+=geo.index.count/3;geo.computeBoundingBox();geo.computeBoundingSphere();const mesh=new T.Mesh(geo,materials[p.material]);mesh.name=d.name+' · mesh';g.add(mesh)}return g});
 for(const[i,d]of j.nodes.entries())for(const child of d.children??[])nodes[i].add(nodes[child]);const root=new T.Group();root.name='Harrick source + teaching staging';for(const n of j.scenes[j.scene].nodes)root.add(nodes[n]);root.updateMatrixWorld(true);
 if(triangles!==56819)throw Error('Original triangle total mismatch.');
 function part(n){const p=root.getObjectByName(n);if(!p)throw Error('Missing authored part: '+n);return p}
 const door=part('DOOR_HINGE'),carrier=part('SAMPLE_CARRIER'),coupon=part('SAMPLE_COUPON'),valve=part('VALVE_LEVER'),gauge=part('GAUGE_POWER_ROCKER'),power=part('POWER_ROCKER'),rf=part('RF_SELECTOR_LOCKED_OFF'),meter=part('METER_TORR_SCREEN_CENTER'),sensor=part('TC_CABLE_SENSOR_ANCHOR'),socket=part('TC_CABLE_METER_ANCHOR');
 const pos=coupon.getWorldPosition(new T.Vector3());const staging=new T.Vector3(-.19,.0105,.2);
 // Keep the original single coupon node; no cloned or scaled bodies.
 root.attach(coupon);const pad=new T.Mesh(new T.BoxGeometry(.052,.010,.066),new T.MeshStandardMaterial({color:'#817667',roughness:.82}));pad.name='Inferred inert staging pad';pad.position.set(staging.x,.005,staging.z);root.add(pad);
 // Opaque teaching-only fascia: covers the native PRESSURE/TORR legends as well as the display; original meshes remain intact.
 const canvas=typeof document==='object'?document.createElement('canvas'):null;let overlay=null;
 if(canvas){canvas.width=640;canvas.height=480;const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const plane=new T.Mesh(new T.PlaneGeometry(.078,.058),new T.MeshBasicMaterial({map,toneMapped:false}));plane.name='Opaque dimensionless teaching fascia';plane.position.z=.0020;meter.add(plane);overlay={canvas,map,plane,printed:[part('Gauge panel PRESSURE'),part('Gauge panel TORR')],prev:''}}
 // Exact donor endpoints are retained. The inferred teaching tether has no electrical functionality.
 let tether=null;if(canvas){tether=new T.Line(new T.BufferGeometry().setFromPoints(Array.from({length:25},()=>new T.Vector3())),new T.LineBasicMaterial({color:'#4a4236'}));tether.name='Illustrative gauge tether';root.add(tether)}
 return {root,nodes,triangles,hash:SOURCE_SHA,door,carrier,coupon,valve,gauge,power,rf,meter,sensor,socket,pad,tether,overlay,staging,inboard:pos,carrierZ:carrier.position.z,doorQ:door.quaternion.clone(),valveQ:valve.quaternion.clone(),gaugeQ:gauge.quaternion.clone()}
}
export function poseOf(T,r,s){
 const door=s.door==='open'?1:0,carrier=s.carrier==='outside'?1:0;
 const body=s.custody==='holder'?r.inboard.clone().add(new T.Vector3(0,0,SOURCE.carrierTravelM*carrier)):r.staging.clone();
 return {axis:[door,carrier,s.mode==='equalizing'?1:0,s.gauge?1:0],body,index:s.index,gauge:s.gauge}
}
function applyDisplay(r,p){if(!r.overlay)return;const text=p.gauge?(p.index/1000).toFixed(1):'OFF';if(r.overlay.prev===text)return;r.overlay.prev=text;
 const c=r.overlay.canvas.getContext('2d');c.fillStyle='#292724';c.fillRect(0,0,640,480);c.strokeStyle='#c1ae91';c.lineWidth=5;c.strokeRect(9,9,622,462);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f0e3ce';c.font='bold 70px sans-serif';c.fillText('DIMENSIONLESS',320,75,594);c.fillStyle='#181614';c.fillRect(26,137,588,202);c.fillStyle=p.gauge?'#f6d8b5':'#a89c8e';c.font='bold 164px monospace';c.fillText(text,320,240,568);c.fillStyle='#f0e3ce';c.font='bold 78px sans-serif';c.fillText('NOT TORR',320,404,594);r.overlay.map.needsUpdate=true}
export function applyPose(T,r,p){const[d,ext,v,g]=p.axis;r.door.quaternion.copy(r.doorQ);r.door.rotateY(SOURCE.doorDeg*Math.PI/180*d);r.carrier.position.z=r.carrierZ+SOURCE.carrierTravelM*ext;r.coupon.position.copy(p.body);r.valve.quaternion.copy(r.valveQ);r.valve.rotateZ(.43*v);r.gauge.quaternion.copy(r.gaugeQ);r.gauge.rotateX((g?-.12:.12));r.root.updateMatrixWorld(true);
 if(r.tether){const a=r.root.worldToLocal(r.sensor.getWorldPosition(new T.Vector3())),b=r.root.worldToLocal(r.socket.getWorldPosition(new T.Vector3())),path=new T.CubicBezierCurve3(a,a.clone().add(new T.Vector3(0,.05,.04)),b.clone().add(new T.Vector3(-.01,.08,.15)),b);const attr=r.tether.geometry.attributes.position;for(let i=0;i<attr.count;i++){const x=path.getPoint(i/(attr.count-1));attr.setXYZ(i,x.x,x.y,x.z)}attr.needsUpdate=true;r.tether.geometry.computeBoundingSphere()}
 applyDisplay(r,p);
}
export function mixPose(T,a,b,u,c){const t=Math.max(0,Math.min(1,u)),e=t*t*(3-2*t),body=a.body.clone().lerp(b.body,e);if(c==='LOAD'||c==='RECOVER')body.y+=.04*Math.sin(Math.PI*t);return {axis:a.axis.map((v,i)=>v+(b.axis[i]-v)*e),body,index:b.index,gauge:b.gauge}}
const targets={DOOR_HINGE:'door',SAMPLE_CARRIER:'carrier',SAMPLE_COUPON:'coupon',VALVE_LEVER:'valve',GAUGE_POWER_ROCKER:'gauge',POWER_ROCKER:'power',RF_SELECTOR_LOCKED_OFF:'rf',METERING_KNOB_STATIC:'metering'};
export function nodeAction(o,root){let hit=null;for(let n=o;n;n=n.parent){if(!n.visible)return null;if(n===root)return hit;if(hit===null&&targets[n.name])hit=targets[n.name]}return null}
export const CAMERAS=Object.freeze({
 whole:{p:[.61,.54,.72],t:[.1,.1,.06]},
 front:{p:[.19,.18,.47],t:[.02,.11,.075]},
 chamber:{p:[.27,.29,.49],t:[-.067,.113,.16]},
 meter:{p:[.38,.22,.42],t:[.29,.065,.1]},
 rear:{p:[.57,.39,-.64],t:[.10,.1,-.02]}
});

// Read-only actual ray coverage of all source-legend bounding-box corners, not pixel recognition.
export function fasciaEvidence(T,r,camera,viewport){
 if(!r.overlay)return null;
 const plane=r.overlay.plane,project=v=>v.clone().project(camera);
 const corners=[[-.039,-.029],[.039,-.029],[.039,.029],[-.039,.029]].map(([x,y])=>project(plane.localToWorld(new T.Vector3(x,y,0))));
 const ray=new T.Raycaster(),origin=camera.getWorldPosition(new T.Vector3());
 const printed=r.overlay.printed.map(o=>{
  const b=new T.Box3().setFromObject(o);let covered=0,total=0,minGapM=Infinity;
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   const p=new T.Vector3(x,y,z),ndc=project(p);ray.setFromCamera(new T.Vector2(ndc.x,ndc.y),camera);
   const hit=ray.intersectObject(plane,false)[0];total++;if(hit&&hit.distance<origin.distanceTo(p)){covered++;minGapM=Math.min(minGapM,origin.distanceTo(p)-hit.distance)}
  }
  return {name:o.name,covered,total,minGapM:Number.isFinite(minGapM)?minGapM:null,originalVisible:o.visible}
 });
 return {labels:['DIMENSIONLESS','NOT TORR'],display:r.overlay.prev,sourceLegendCoverage:printed,screen:{width:(Math.max(...corners.map(p=>p.x))-Math.min(...corners.map(p=>p.x)))*viewport.w/2,height:(Math.max(...corners.map(p=>p.y))-Math.min(...corners.map(p=>p.y)))*viewport.h/2,allVisible:corners.every(p=>Math.abs(p.x)<=1&&Math.abs(p.y)<=1&&p.z>=-1&&p.z<=1)}}
}
