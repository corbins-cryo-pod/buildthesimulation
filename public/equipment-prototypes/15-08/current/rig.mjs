import {HTML_SHA,SOURCE_SHA,poseAt,observation,casterWitness} from './state.mjs';
export async function sha(buffer){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),x=>x.toString(16).padStart(2,'0')).join('')}
export async function decodeSource(buffer){if(await sha(buffer)!==HTML_SHA)throw Error('Original authored HTML integrity mismatch.');const s=new TextDecoder().decode(buffer),m=/globalThis\.__ICONEUS_GLB__="([A-Za-z0-9+/=]+)"/.exec(s);if(!m)throw Error('Embedded exact source missing.');const b=Uint8Array.from(atob(m[1]),x=>x.charCodeAt(0));if(await sha(b)!==SOURCE_SHA)throw Error('Source GLB integrity mismatch.');return b.buffer}
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||await sha(buffer)!==SOURCE_SHA)throw Error('Invalid pinned GLB.');
 const n=v.getUint32(12,true),start=20+n+8,j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
 if(j.nodes.length!==120||j.meshes.length!==108||j.materials.length!==24||j.extensionsUsed?.length||j.images?.length)throw Error('Unexpected source structure.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride||a.sparse||a.normalized)throw Error('Unsupported source accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const mats=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,transparent:m.alphaMode==='BLEND',opacity:c[3],depthWrite:m.alphaMode!=='BLEND',side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 let triangles=0,meshNodes=0;
 const meshes=j.meshes.map(m=>m.primitives.map(p=>{if(p.mode!==undefined&&p.mode!==4)throw Error('Unexpected topology.');const geo=new T.BufferGeometry();for(const[k,id]of Object.entries(p.attributes)){const name={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];if(!name)throw Error('Unsupported source attribute. '+k);geo.setAttribute(name,attr(id))}if(p.indices!==undefined)geo.setIndex(attr(p.indices));geo.computeBoundingBox();geo.computeBoundingSphere();return {geo,material:mats[p.material],tris:(geo.index?.count??geo.attributes.position.count)/3}}));
 const nodes=j.nodes.map(d=>{const g=new T.Group();g.name=d.name;if(d.matrix)g.applyMatrix4(new T.Matrix4().fromArray(d.matrix));if(d.translation)g.position.fromArray(d.translation);if(d.rotation)g.quaternion.fromArray(d.rotation);if(d.scale)g.scale.fromArray(d.scale);if(d.mesh!==undefined){meshNodes++;for(const p of meshes[d.mesh]){const m=new T.Mesh(p.geo,p.material);m.name=d.name+'-primitive';g.add(m);triangles+=p.tris}}return g});
 for(const[i,d]of j.nodes.entries())for(const c of d.children??[])nodes[i].add(nodes[c]);const root=new T.Group();root.name='Iconeus-One-exact-original';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 if(triangles!==25049||meshNodes!==108)throw Error('Source topology mismatch.');
 const node=name=>{const q=root.getObjectByName(name);if(!q)throw Error('Missing '+name);return q};

 const cart=node('CartRoot'),corridor=node('Corridor'),fixture=node('Fixture'),walls=[node('WallLeft'),node('WallRight')],floor=node('Floor');
 const casters=['FL','FR','RL','RR'].map(tag=>{const fork=node('CasterFork'+tag),wheel=node('CasterWheel'+tag);if(fork.parent!==cart||wheel.parent!==fork)throw Error('Source caster hierarchy mismatch.');return {tag,fork,wheel,x:fork.position.x,z:fork.position.z,yaw:fork.rotation.y,roll:wheel.rotation.x}});
 const keys=Object.fromEntries(['Home','Step','Turn','Check','Load','Export','Reset','Leave'].map(name=>{const o=node(name+'Key');if(o.parent!==fixture)throw Error('Source key hierarchy mismatch.');return [name.toLowerCase(),{node:o,home:o.position.y}]}));
 if(cart.parent!==corridor.parent||cart.parent!==fixture.parent||walls.some(w=>w.parent!==corridor))throw Error('Source station hierarchy mismatch.');
 const cartBounds=new T.Box3().setFromObject(cart),restCart=cart.position.clone();
 // Preserve all original wall mesh hierarchy; display-only translucent treatment matches prior teaching viewer.
 floor.traverse(o=>{if(o.isMesh)o.material=o.material.clone()});
 for(const wall of walls)wall.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.transparent=true;o.material.opacity=.64;o.material.depthWrite=false}});
 const outline=new T.LineLoop(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xd17a30,transparent:true,opacity:.98,depthTest:false}));outline.name='Authored rectangle witness (not body)';outline.renderOrder=7;cart.add(outline);
 const overlay=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xd17a30,transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide}));overlay.rotation.x=-Math.PI/2;overlay.position.y=.047;overlay.name='Authored footprint projected area';cart.add(overlay);
 return {root,node,nodes,triangles,meshNodes,hash:SOURCE_SHA,cart,corridor,fixture,walls,floor,casters,keys,outline,overlay,restCart,cartBounds,footprintSignature:'',route:null};
}
export const COLORS=Object.freeze({clear:0x68b493,overlap:0xf49367,grazing:0xe4c96b,unresolved:0xa7b5c6});
export function layout(T,r,route){
 if(r.route===route)return;r.route=route;
 const {widthMm,lengthMm}=route.footprint,rad=Math.hypot(widthMm,lengthMm)/2000,min=Math.min(...route.poses.map(p=>p.longitudinalMm/1000)),max=Math.max(...route.poses.map(p=>p.longitudinalMm/1000));
 const lo=Math.min(-1.51,min-rad-.2),hi=Math.max(1.51,max+rad+.2),spanX=Math.max(1.925,Math.abs(route.lateralOffsetMm)/1000+rad+.12,(route.corridorWidthMm??0)/2000+.12);
 r.corridor.position.z=(lo+hi)/2;r.corridor.scale.z=(hi-lo)/3.02;r.floor.scale.x=spanX/1.925;
 for(const [i,w] of r.walls.entries()){w.visible=route.corridorWidthMm!==null;if(w.visible)w.position.x=(i?1:-1)*route.corridorWidthMm/2000}
 r.corridor.traverse(o=>{if(/^(FloorLegend|CenterlineStripe|RouteEntry)/.test(o.name))o.visible=hi-lo<8});
 const w=widthMm/2000,l=lengthMm/2000;
 r.outline.geometry.dispose();r.outline.geometry=new T.BufferGeometry().setFromPoints([[-w,.05,-l],[w,.05,-l],[w,.05,l],[-w,.05,l]].map(p=>new T.Vector3(...p)));
 r.overlay.scale.set(w*2,l*2,1);r.root.updateMatrixWorld(true);
}
export function applyPose(T,r,route,tick){layout(T,r,route);const p=poseAt(route,tick),o=observation(route,p);r.cart.position.set(route.lateralOffsetMm/1000,r.restCart.y,p.longitudinalMm/1000);r.cart.rotation.y=p.yawDeg*Math.PI/180;
 for(const c of r.casters){const f=casterWitness(route,tick,c.x,c.z);c.fork.rotation.y=c.yaw+f.swivelRad;c.wheel.rotation.x=c.roll+f.rollRad}
 r.outline.material.color.setHex(COLORS[o.status]);r.overlay.material.color.setHex(COLORS[o.status]);r.root.updateMatrixWorld(true);return o;
}
export function nodeAction(o,root){let a=null;for(let x=o;x;x=x.parent){if(!x.visible)return null;if(x===root)return a;if(a===null&&/^(Home|Step|Turn|Check|Load|Export|Reset|Leave)Key$/.test(x.name))a=x.name.slice(0,-3).toLowerCase()}return null}
export function visible(o,root){for(let x=o;x;x=x.parent){if(!x.visible)return false;if(x===root)return true}return false}
export const VIEWS=Object.freeze({overview:[3.6,3.2,4.2],front:[0,.13,1],rear:[0,.13,-1],side:[1,.13,0],quarter:[.6,.13,.8],corridor:[.03,1,.26],console:[.04,1,.30],caster:[.64,.30,1]});
