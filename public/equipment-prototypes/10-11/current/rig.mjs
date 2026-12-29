import {GRID,site,REF_INDEX} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)};
const componentNames={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function makeGLB(T,bytes){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported source accessor");const n=a.count*c,start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT;const out=new C(n);for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"source material "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 const geos=j.meshes.map(m=>{must(m.primitives.length===1,"Unsupported source primitive count");const p=m.primitives[0],g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]]){if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();return {g,mat:mats[p.material]}});
 const nodes=j.nodes.map((n,i)=>{const o=n.mesh===undefined?new T.Group():new T.Mesh(geos[n.mesh].g,geos[n.mesh].mat);o.name=n.name??"source.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale)}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData.origin="source";return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate source identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
function labelTex(T,text,{bg="#282925",fg="#e7d9be",w=1024,h=192,font=130}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.74};
 const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font="600 "+font+"px sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(text,w/2,h/2,w-36);const m=x.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h};
}
export const INSTALLED_ALIGNMENT=Object.freeze([.003,-.9295,.549]); // hub datum, no per-model fitting: prior recorder offset remains
export const PARK_DELTA=Object.freeze([.103,-.021,.017]);
export const VIEWS=Object.freeze({
 whole:{p:[.5,.38,.62],t:[-.008,.045,-.041],w:.63},
 front:{p:[-.008,.045,.70],t:[-.008,.045,-.041],w:.62},
 rear:{p:[-.008,.045,-.70],t:[-.008,.045,-.041],w:.62},
 side:{p:[.8,.045,-.041],t:[-.008,.045,-.041],w:.50},
 top:{p:[-.008,.75,-.040999],t:[-.008,.045,-.041],w:.64},
 hub:{p:[-.106,.135,.6],t:[-.106,.045,.04],w:.32},
 ports:{p:[-.106,.11,-.6],t:[-.106,.045,-.139],w:.32},
 recorder:{p:[.29,.29,.37],t:[.124,.020,.018],w:.21},
 ring:{p:[.124,.18,.081],t:[.124,.035,.04],w:.039},
 sensor:{p:[.1225,.16,.039001],t:[.1225,.0325,.039],w:.012},
 array:{p:[.124,.16,.040001],t:[.124,.0325,.04],w:.0046},
 parked:{p:[.36,.22,.28],t:[.177,.030,.049],w:.20},
 tray:{p:[.227,.18,.098],t:[.227,.017,.057],w:.045}
});
export function handlingPose(fromMounted,toMounted,f){
 // Authored lift, horizontal transfer, and seat. Identical source chip throughout.
 const clamped=Math.max(0,Math.min(1,f)),a=fromMounted?[0,0,0]:PARK_DELTA,b=toMounted?[0,0,0]:PARK_DELTA,lift=.035;
 if(clamped<=1/3)return [a[0],a[1]+lift*clamped*3,a[2]];
 if(clamped<=2/3){let g=clamped*3-1;return [a[0]+(b[0]-a[0])*g,a[1]+lift+(b[1]-a[1])*g,a[2]+(b[2]-a[2])*g]}
 return [b[0],b[1]+lift*(3-clamped*3),b[2]];
}
export function buildRig(T,original,installed){
 const root=new T.Group();root.name="maxone-station";
 const source=makeGLB(T,original),prior=makeGLB(T,installed),live=makeGLB(T,original);must(source.nodes.length===42&&prior.nodes.length===38&&live.nodes.length===42,"Exact model topology unavailable");
 source.root.name="immutable-original";prior.root.name="immutable-installed-comparator";prior.root.position.fromArray(INSTALLED_ALIGNMENT);live.root.name="refined-source-one-chip";root.add(source.root,prior.root,live.root);
 const by=live.by;for(const n of ["MAXONE_PASSIVE_SYSTEM","MAXONE_HUB","HUB_DATUM","HUB_STATUS","MAXONE_RECORDER","RECORDER_DATUM","PSM_CHIP","CHIP_CARRIER","PSM_RING","SENSING_AREA","carrier_ring_seat","dark_seat","illustrative_shortened_data_link"])must(by[n],"Named source part missing "+n);
 const chip=by.PSM_CHIP,sensor=by.SENSING_AREA,origin=chip.position.clone();must(sensor.parent===chip&&chip.parent===by.MAXONE_RECORDER,"Same source chip hierarchy required");
 const detail=new T.Group();detail.name="authored-exterior-and-teaching-fixture";live.root.add(detail);const labels=[],parts=[],annotation=new Set();
 const mat=(name,color,metalness=0,roughness=.5)=>new T.MeshStandardMaterial({name,color,metalness,roughness});
 const silver=mat("Brushed nickel",0x9b9b92,.62,.35),black=mat("Graphite polymer",0x232925,.04,.62),cream=mat("Warm silver fascia",0xb6b5a8,.25,.47),gold=mat("Playing card warm bronze",0x84633b,.35,.42),blue=mat("Illustrative data strain relief",0x13465c,.08,.55),green=mat("Status witness LED muted",0x1c4931,.1,.42);
 function mesh(n,g,m,p,rot=null,parent=detail){const o=new T.Mesh(g,m);o.name="DETAIL / "+n;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData.authored=true;parent.add(o);parts.push(o);return o}
 function box(n,d,p,m=cream,parent=detail){return mesh(n,new T.BoxGeometry(...d),m,p,null,parent)}
 function cylinder(n,r,h,p,m=silver,rot=null,parent=detail){return mesh(n,new T.CylinderGeometry(r,r,h,40),m,p,rot,parent)}
 function label(n,text,w,h,p,opts={},parent=detail,rot=null){const a=labelTex(T,text,opts),o=mesh(n,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x302e29,side:T.DoubleSide}),p,rot,parent);o.userData.legend=text;o.userData.inkFraction=a.inkFraction;o.userData.labelHeight=h;labels.push(o);annotation.add(o);return o}
 // Actual source dimensions, front/rear port position and original printed text are unchanged.
 // Narrow seams, screw heads and strain relief are authored exterior impressions,
 // not extra live controls, pinouts or evidence of a particular serial configuration.
 for(const x of [-.245,.033]){
  for(const y of [.0075,.0825])box("hub side seam "+x+" "+y,[.0006,.0012,.169],[x,y,-.045],black);
  for(const z of [-.125,.035])for(const y of [.013,.077]){
   cylinder("hub side screw "+x+" "+z+" "+y,.0021,.001,[x,y,z],silver,[0,0,Math.PI/2]);box("side screw slot "+x+" "+z+" "+y,[.00035,.00055,.0025],[x,y,z],black)
  }
 }
 for(const x of [-.238,.026])for(const z of [-.128,.037]){
  cylinder("hub lid fastener "+x+" "+z,.00155,.00065,[x,.0902,z],silver);box("hub lid slot "+x+" "+z,[.0018,.00025,.0004],[x,.09065,z],black);
 }
 box("front lower inset line",[.258,.0013,.0008],[-.106,.015,.050],silver);
 label("hub identifier","MAXONE  /  HUB",.113,.018,[-.106,.0906,-.044],{bg:"#a5a59a",fg:"#252925",font:128},detail,[-Math.PI/2,0,0]);
 label("source passive status legend","STATUS · PASSIVE",.061,.0075,[-.036,.017,.0505],{bg:"#30332e",fg:"#e4d9c0",font:106});
 for(const x of [-.237,.025])for(const y of [.013,.077]){
  cylinder("hub rear screw "+x+" "+y,.0017,.001,[x,y,-.140],silver,[Math.PI/2,0,0]);
 }
 // Source cable/socket shapes remain exact. Added chamfer-like clips are deliberately passive.
 for(const x of [.080,.168])for(const z of [-.049,.084]){
  cylinder("recorder upper fastener "+x+" "+z,.0013,.00055,[x,.0252,z],silver);
  box("recorder upper fastener slot "+x+" "+z,[.0015,.00024,.00038],[x,.0256,z],black)
 }
 for(const x of [.077,.171])box("recorder edge seam "+x,[.0005,.0011,.136],[x,.006,.018],black);
 // Ring/ceramic carrier are one original source group. Inferred fine details
 // sit outside the optically open sensor; no cover or fabricated electrode terminals.
 for(const x of [-.0124,.0124])for(const z of [-.0116,.0116])cylinder("chip carrier fastener "+x+" "+z,.0005,.00018,[x,.00285,z],gold,null,chip);
 label("chip carrier identity","PSM*",.0088,.0024,[0,.00294,.0129],{bg:"#b6b5a8",fg:"#252925",font:135},chip,[-Math.PI/2,0,0]);
 // One source array face and physically accurate nominal pitch/site size.
 // The overlaid squares are ideal coordinate annotation, not fabricated layers,
 // switch-matrix conductors, or individually controllable physical contacts.
 const sites=new T.InstancedMesh(new T.PlaneGeometry(11.5e-6,11.5e-6),new T.MeshBasicMaterial({color:0xffffff,side:T.FrontSide}),GRID.siteCount);
 sites.name="IDEAL / 26400 nominal coordinate sites";sites.userData.annotation=true;sites.rotation.x=-Math.PI/2;sites.position.set(0,.000051,0);sensor.add(sites);annotation.add(sites);
 const matrix=new T.Matrix4(),color=new T.Color();
 for(let i=0;i<GRID.siteCount;i++){const q=site(i);matrix.makeTranslation(q.xUm*1e-6,q.yUm*1e-6,0);sites.setMatrixAt(i,matrix);sites.setColorAt(i,color.set(0xb59c72))}
 sites.instanceMatrix.needsUpdate=true;sites.instanceColor.needsUpdate=true;
 const focus=new T.Mesh(new T.RingGeometry(11e-6,18e-6,24),new T.MeshBasicMaterial({color:0xf2f1e6,side:T.DoubleSide}));focus.name="IDEAL / selected coordinate cursor";focus.rotation.x=-Math.PI/2;focus.position.y=.000053;sensor.add(focus);annotation.add(focus);
 // A distinct teaching fixture tray and run plaque are not OEM device controls.
 const parking=box("authored dry park tray",[.045,.004,.054],[.227,.002,.057],black);
 box("authored tray support",[.034,.004,.034],[.227,.006,.057],silver);
 for(const x of [.207,.247])box("tray lateral rim "+x,[.002,.006,.041],[x,.005,.057],cream);
 for(const z of [.037,.077])box("tray end rim "+z,[.041,.006,.002],[.227,.005,z],cream);
 label("dry tray legend","DRY PARK*",.038,.005,[.227,.0041,.082],{font:132},detail,[-Math.PI/2,0,0]);
 box("authored replay teaching plaque base",[.063,.008,.045],[-.153,.004,.0735],black);
 const replay=box("authored replay plaque physical button",[.061,.004,.029],[-.153,.010,.079],cream);
 label("virtual replay plaque","REPLAY*",.056,.018,[-.153,.0121,.079],{font:135},detail,[-Math.PI/2,0,0]);
 label("replay origin note","TEACHING ONLY*",.056,.007,[-.153,.0081,.061],{font:118},detail,[-Math.PI/2,0,0]);
 const ringMaterial=by.HUB_STATUS.material.clone();by.HUB_STATUS.material=ringMaterial;
 let mode="refined",state=null,lastColor="",lastDiagnostic=null;
 const names=Object.freeze({chip:"PSM_CHIP",sensor:"SENSING_AREA",status:"HUB_STATUS",replay:replay.name});
 function setMode(m){must(["source","prior","refined"].includes(m),"Unknown comparator");mode=m;source.root.visible=!!state&&m==="source";prior.root.visible=!!state&&m==="prior";live.root.visible=!!state&&m==="refined";root.updateMatrixWorld(true)}
 function updateMap(s,d){
  const k=JSON.stringify([s.focus,s.routes,d?.request?.sequence??null]);if(k===lastColor&&d===lastDiagnostic)return;lastColor=k;lastDiagnostic=d;
  const route=new Set(s.routes),vals=d?.originalOutput?.mapV;
  for(let i=0;i<GRID.siteCount;i++){const v=vals?.[i];sites.setColorAt(i,color.set(v===null||v===undefined?(route.has(i)?0x77766c:0xb59c72):v===0?0x303632:0xe5b45c))}
  sites.instanceColor.needsUpdate=true;const q=site(s.focus);focus.position.x=q.xUm*1e-6;focus.position.z=-q.yUm*1e-6;
 }
 function apply(s,pose=null,d=null){state=s;setMode(mode);if(!s){focus.visible=false;return}
  const delta=pose??(s.mounted?[0,0,0]:PARK_DELTA);chip.position.copy(origin).add(new T.Vector3(...delta));focus.visible=s.mounted;sites.visible=true;updateMap(s,d);ringMaterial.color.set(s.phase==="running"?0x8f6e37:s.phase==="complete"?0x3a7650:0x16452c);ringMaterial.emissive.set(s.phase==="running"?0x4f3412:0x000000);root.updateMatrixWorld(true)}
 function visible(o){for(let q=o;q;q=q.parent)if(!q.visible)return false;return true}
 function member(o,parent){for(let q=o;q;q=q.parent)if(q===parent)return true;return false}
 function firstHit(ray){
  if(!state||mode!=="refined")return null;
  root.updateMatrixWorld(true);
  const objects=[];live.root.traverse(o=>{if(o.isMesh&&visible(o)&&!annotation.has(o))objects.push(o)});
  const h=ray.intersectObjects(objects,false)[0];if(!h)return null;
  const o=h.object,p=root.worldToLocal(h.point.clone()),l=o.worldToLocal(h.point.clone());let action=null,value=null;
  if(o===sensor&&state.mounted){
   // Only top face of exact source sensor: never through ring, board or side.
   if(l.y>=.0000499&&Math.abs(l.x)<=.0019250001&&Math.abs(l.z)<=.0010500001){
    const col=Math.min(GRID.width-1,Math.max(0,Math.floor((l.x*1e6+1925)/GRID.pitchUm))),row=Math.min(GRID.height-1,Math.max(0,Math.floor((-l.z*1e6+1050)/GRID.pitchUm)));value=row*GRID.width+col;action="focus";
   }
  }else if(member(o,chip)&&o!==sensor&&o.userData.origin==="source"){action="mount"}
  else if(o===replay){action="run"}
  return {name:o.name,action,value,localPoint:p.toArray(),partLocal:l.toArray(),faceIndex:h.faceIndex??null,source:o.userData.origin==="source",authored:!!o.userData.authored};
 }
 function target(n,i=REF_INDEX){
  if(!state||mode!=="refined")return null;
  if(n==="sensor"){const q=site(i);return sensor.localToWorld(new T.Vector3(q.xUm*1e-6,.00005,-q.yUm*1e-6))}
  if(n==="chip")return chip.localToWorld(new T.Vector3(.01075,.0108,0));
  const o=n==="replay"?replay:by[n];if(!o||!visible(o))return null;const q=o.geometry?.boundingBox?.getCenter(new T.Vector3())??new T.Vector3();if(o===replay)q.y=.002;return o.localToWorld(q);
 }
 function metrics(){if(!state)return null;const bounds=o=>{const b=new T.Box3();o.traverse(k=>{if(k.isMesh&&k.userData.origin==="source"){k.geometry.computeBoundingBox();b.union(k.geometry.boundingBox.clone().applyMatrix4(k.matrixWorld))}});return b};const box=o=>{const b=bounds(o);return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
  return {chipUUID:chip.uuid,sensorUUID:sensor.uuid,sourceHubUUID:by.HUB_DATUM.uuid,sourceRecorderUUID:by.RECORDER_DATUM.uuid,chipLocal:chip.position.toArray(),chipDelta:chip.position.clone().sub(origin).toArray(),sensorWorld:sensor.getWorldPosition(new T.Vector3()).toArray(),chipVisible:visible(chip),sensorVisible:visible(sensor),mounted:state.mounted,focus:state.focus,physicalSites:GRID.siteCount,routeCount:state.routes.length,sourceChip:box(chip),sourceSensor:box(sensor),hub:box(by.HUB_DATUM),recorder:box(by.RECORDER_DATUM),mode,priorSensor:box(prior.by.Sense_Area_exact),sourceDatum:box(source.by.SENSING_AREA),annotationCount:sites.count};
 }
 return Object.freeze({root,source,prior,live,by,chip,sensor,labels,parts,names,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]});
}
