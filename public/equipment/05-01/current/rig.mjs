import {PINS} from './state.mjs';
import {sha} from './session.mjs';
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(await sha(buffer)!==PINS.modelSha256||v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('Original Dektak model integrity mismatch.');
 const n=v.getUint32(12,true),start=n+28,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==34||j.meshes.length!==24||j.materials.length!==9||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected original topology.');
 function attr(id,index=false){const a=j.accessors[id],b=j.bufferViews[a.bufferView],N={SCALAR:1,VEC2:2,VEC3:3}[a.type];
  if(!N||a.componentType!==(index?5123:5126)||b.byteStride||a.sparse||a.normalized||(index&&N!==1))throw Error('Unsupported exact source accessor.');
  const C=index?Uint16Array:Float32Array;return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)}
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let triangles=0;const root=new T.Group();root.name='Exact original 05-01 DektakXT';
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);
  if(d.mesh!==undefined)for(const p of j.meshes[d.mesh].primitives){const geo=new T.BufferGeometry();
   for(const[k,id]of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];if(!name)throw Error('Unsupported source attribute.');geo.setAttribute(name,attr(id))}
   geo.setIndex(attr(p.indices,true));geo.computeBoundingBox();geo.computeBoundingSphere();triangles+=geo.index.count/3;
   const m=new T.Mesh(geo,mats[p.material]);m.name=d.name+' primitive';g.add(m)}
  return g});
 for(const[i,d]of j.nodes.entries())for(const k of d.children??[])nodes[i].add(nodes[k]);
 for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==5613)throw Error('Original triangle count mismatch.');
 function node(name){const x=nodes.filter(x=>x.name===name);if(x.length!==1)throw Error('Missing or duplicate source node '+name);return x[0]}
 const anchor=node('bts_bench_anchor'),hood=node('hood_hinge'),tower=node('stylus_tower'),stage=node('scan_stage'),coupon=node('coupon_anchor'),tip=node('stylus_tip'),led=node('status_lamp').children[0],display=node('display_anchor');
 const bounds=new T.Box3().setFromObject(root),seat=anchor.worldToLocal(coupon.getWorldPosition(new T.Vector3())),stationTip=anchor.worldToLocal(tip.getWorldPosition(new T.Vector3()));
 if(coupon.parent!==stage||tip.parent!==tower||node('hood_handle').parent!==hood||seat.distanceTo(stationTip)>2e-7)throw Error('Original specimen/stylus datum mismatch.');
 anchor.attach(coupon); // preserve one original coupon body and face, never hide/replace it
 const park=new T.Vector3(.392,.017,.235);
 const cradle=new T.Mesh(new T.BoxGeometry(.070,.008,.074),new T.MeshStandardMaterial({color:0x81705b,metalness:.22,roughness:.72}));cradle.position.set(park.x,.008,park.z);cradle.name='Authored passive coupon cradle';anchor.add(cradle);
 led.material=led.material.clone();
 return {root,nodes,triangles,hash:PINS.modelSha256,node,anchor,hood,tower,stage,coupon,tip,led,display,bounds,seat,park,stageBase:stage.position.clone(),towerBase:tower.position.clone(),cradle,monitor:null};
}
export function installMonitor(T,r){if(typeof document==='undefined')return;const canvas=document.createElement('canvas');canvas.width=700;canvas.height=403;const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;
 const screen=new T.Mesh(new T.PlaneGeometry(.358,.207),new T.MeshBasicMaterial({map:tex,toneMapped:false}));screen.position.z=.001;screen.name='Educational simulated profile display';screen.raycast=()=>{};r.display.add(screen);r.monitor={canvas,tex}}
export function pose(r,s){return {body:(s.loaded?r.seat:r.park).clone(),loaded:s.loaded,hood:s.hood?-64*Math.PI/180:0,tower:s.down?0:.044,power:s.power,delta:0}}
export function applyPose(r,p){r.hood.rotation.x=p.hood;r.tower.position.copy(r.towerBase);r.tower.position.y+=p.tower;r.stage.position.copy(r.stageBase);r.stage.position.z+=p.delta;r.coupon.position.copy(p.body);if(p.loaded)r.coupon.position.z+=p.delta;
 r.led.material.color.set(p.power?'#68f298':'#3a5a42');r.led.material.emissive.set(p.power?'#258941':'#000000');r.root.updateMatrixWorld(true)}
function trajectory(r,t,loaded){const V=r.seat.constructor,stops=[r.park,new V(r.park.x,.260,.350),new V(0,.260,.350),new V(r.seat.x,.260,r.seat.z),r.seat];if(!loaded)stops.reverse();
 const u=Math.min(stops.length-1,t*(stops.length-1)),i=Math.min(stops.length-2,Math.floor(u)),f=u-i,k=f*f*(3-2*f);return stops[i].clone().lerp(stops[i+1],k)}
export function mixPose(r,a,b,t){const k=t*t*(3-2*t),p={...b,body:a.body.clone().lerp(b.body,k),hood:a.hood+(b.hood-a.hood)*k,tower:a.tower+(b.tower-a.tower)*k,delta:a.delta+(b.delta-a.delta)*k};if(a.loaded!==b.loaded)p.body=trajectory(r,t,b.loaded);applyPose(r,p)}
export function scanPose(r,s,trace,t){const p=pose(r,s),i=Math.min(trace.length-1,Math.floor(t*trace.length));p.delta=(trace[i].x-(trace[0].x+trace.at(-1).x)/2)/1e6;applyPose(r,p);return i}
export function recoveryPoses(r,s,end){const a=pose(r,s),up={...a,tower:.044},open={...up,hood:s.loaded?-64*Math.PI/180:up.hood},park={...open,loaded:false,body:r.park.clone()},closed={...park,hood:0},b=pose(r,end);return [a,up,open,park,closed,b]}
export function nodeAction(o,root){let a=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return a;
 if(x.name==='hood_handle')a='hood';else if(['coupon_anchor','sample_action','Authored passive coupon cradle'].includes(x.name))a='load';else if(x.name==='stylus_tower')a='tower';else if(x.name==='station_start')a='scan';else if(['front_power_button','status_lamp'].includes(x.name))a='power'}return null}
export function pickSource(ray,r){const hits=ray.intersectObject(r.root,true);for(const hit of hits){if(!hit.object.visible)continue;const action=nodeAction(hit.object,r.root);if(action)return {action,object:hit.object};
  if(hit.object.material?.transparent&&hit.object.material.opacity<.6)continue;return {action:null,object:hit.object}}return null}
export const VIEWS=Object.freeze({
 overview:{p:[.75,.62,1.3],t:[-.13,.22,.045],span:1.12},
 front:{p:[-.10,.25,1.5],t:[-.10,.25,.01],span:1.10},
 rear:{p:[-.10,.25,-1.5],t:[-.10,.25,.01],span:1.10},
 side:{p:[1.4,.25,.01],t:[-.10,.25,.01],span:1.10},
 quarter:{p:[.80,.25,1.2],t:[-.10,.25,.01],span:1.10},
 stage:{p:[.30,.47,.66],t:[0,.245,.067],span:.53},
 cradle:{p:[.64,.45,.71],t:[.24,.135,.20],span:.65},
 tower:{p:[.24,.37,.58],t:[0,.265,.057],span:.34},
 display:{p:[-.537,.31,.65],t:[-.537,.31,-.054],span:.43}
});
