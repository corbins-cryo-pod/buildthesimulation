// Exact closed source cabinet and detached ruler; independent authored inert geometry.
import {KEY_BODY,geometric} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)},eqVec=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-12);
const componentNames={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function embeddedImages(bytes){
 const {j,b,bin}=decodeGLB(bytes);
 return (j.images??[]).map(im=>{const v=j.bufferViews[im.bufferView];must(im.mimeType==="image/png"&&!im.uri&&v.buffer===0,"Unexpected historical image");return new Uint8Array(b,bin+(v.byteOffset??0),v.byteLength).slice()});
}
// Only pinned existing historical label textures. No fetched imagery or
// substitutes. CPU geometry tests may omit textures, actual viewer must load.
export async function prepareHistoricalTextures(T,bytes){
 const {j}=decodeGLB(bytes),images=embeddedImages(bytes);
 must(images.length===2&&j.textures?.length===2&&typeof createImageBitmap==="function","Exact historical label textures unavailable");
 const bitmaps=await Promise.all(images.map(b=>createImageBitmap(new Blob([b],{type:"image/png"}),{imageOrientation:"none",premultiplyAlpha:"none",colorSpaceConversion:"none"})));
 return j.textures.map(q=>{const s=j.samplers[q.sampler];must(s.magFilter===9729&&s.minFilter===9987&&s.wrapS===33071&&s.wrapT===33071,"Unexpected historical label sampler");
  const t=new T.Texture(bitmaps[q.source]);t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;return t});
}
export function makeGLB(T,bytes,textures=null){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 must(!j.images?.length||j.images.length===2,"Unexpected original images");
 if(textures!==null)must(textures.length===(j.textures?.length??0),"Historical texture count changed");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"historical label "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(q.baseColorTexture){must(q.baseColorTexture.texCoord===0&&j.textures?.[q.baseColorTexture.index],"Unexpected historical label texture");if(textures)config.map=textures[q.baseColorTexture.index];}
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 // glTF 2.0 requires flat normals if NORMAL is absent. Three's GLTFLoader
 // likewise selects a cloned flat-shaded material for those primitives.
 // Preserve every supplied POSITION, index, matrix, source material factor
 // and label; use derivative face normals at rendering, not shared mutation
 // or an invented vertex attribute. Exact original source has all normals.
 const flatMats=new Map();
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];if(p.attributes.NORMAL===undefined&&mat.isMeshStandardMaterial){must(j.nodes.length===34&&j.images?.length===2,"Missing original source normals");if(!flatMats.has(mat)){const flat=mat.clone();flat.flatShading=true;flatMats.set(mat,flat)}mat=flatMats.get(mat)}return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const SOURCE_HANDLES=Object.freeze({CARD_LEFT:{action:"read",value:"L",point:[-.020,0,.0035]},TAG_CARD_LEFT:{action:"read",value:"L"},CARD_RIGHT:{action:"read",value:"R",point:[.020,0,.0035]},TAG_CARD_RIGHT:{action:"read",value:"R"}});
export const TRAY_CENTER=Object.freeze([.045,.105,.48]);
export const VIEWS=Object.freeze({
 whole:{p:[1.12,1.03,2.15],t:[.20,.24,.13],w:1.85},front:{p:[.20,.24,2.13],t:[.20,.24,.13],w:1.60},rear:{p:[.20,.24,-1.87],t:[.20,.24,.13],w:1.60},side:{p:[2.20,.24,.13],t:[.20,.24,.13],w:1.55},top:{p:[.20,2.24,.130001],t:[.20,.24,.13],w:1.65},
 cabinet:{p:[.65,.66,1.70],t:[0,.25,0],w:1.12},fascia:{p:[0,.25,1.65],t:[0,.25,0],w:.90},ruler:{p:[.632,.214,1.15],t:[.632,.214,.16],w:.42},tray:{p:[.19,.34,.72],t:[.045,.105,.48],w:.34},crossing:{p:[.08,.20,.62],t:[.045,.107,.48],w:.070}, "tray-top":{p:[.045,.65,.480001],t:[.045,.105,.48],w:.24}
});
const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=256,font=136}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.70};
 const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;const c=canvas.getContext("2d");c.fillStyle=bg;c.fillRect(0,0,w,h);c.fillStyle=fg;c.font='600 '+font+'px "BTS Gothic",sans-serif';c.textAlign="center";c.textBaseline="middle";c.fillText(text,w/2,h/2,w-40);const m=c.measureText(text),texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h}
}
export function buildRig(T,original,installed,historyTextures=null,rulerTexture=null){
 const root=new T.Group();root.name="06-02 exact closed device and independent inert teaching witness";
 const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,historyTextures);
 must(source.nodes.length===30&&source.j.meshes.length===28&&prior.nodes.length===34&&prior.j.meshes.length===22,"Pinned BIO X6 topology changed");
 const cabinet=source.by.BIO_X6_GEN3_CLOSED,ruler=source.by.DETACHED_GENERIC_RULER;
 must(cabinet&&ruler&&source.by.RULER_SCREEN&&source.by.CARD_LEFT&&source.by.CARD_RIGHT,"Pinned source ruler identity changed");
 source.root.name="exact original source with detached ruler";prior.root.name="exact historical closed cabinet, rigid Y datum correction −0.760 m";
 prior.root.position.y=-.760;prior.root.traverse(o=>{if(o!==prior.root)o.userData={...o.userData,origin:"historical-closed-exterior",passive:true}});root.add(source.root,prior.root);
 // One underlying source reader, reused in both source/refined modes; one
 // historical cabinet, reused in prior/refined. No geometry graft, duplicates
 // or inferred inner hardware. The source cabinet stays untouched.
 if(rulerTexture){const screen=new T.Mesh(new T.PlaneGeometry(.291,.1549),new T.MeshBasicMaterial({map:rulerTexture}));screen.name="authored ruler display overlay on exact source";screen.position.z=.0024;screen.userData={origin:"source-ruler-overlay",sourceNode:"RULER_SCREEN",passive:true};source.by.RULER_SCREEN.add(screen)}
 const tray=new T.Group();tray.name="EXTERNAL / abstract line token tray · not machine";tray.position.fromArray(TRAY_CENTER);root.add(tray);
 const labels=[],parts={},bar={},plan={},controls={};const standard=(c,rough=.65,metal=.08)=>new T.MeshStandardMaterial({color:c,roughness:rough,metalness:metal}),mat={base:standard("#444541"),edge:standard("#bdb09a",.4,.4),plate:standard("#e7dbc5",.67,.03),A:standard("#ab6c46",.5,.06),B:standard("#4e7677",.5,.06),outline:standard("#93846f",.8,0),key:standard("#b4a17e",.52,.18),marker:standard("#33342f",.5,.1)};
 function box(name,size,p,m,parent=tray){const o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=name;o.position.fromArray(p);o.userData={origin:"authored-inert-fixture",authored:true,passive:true};parent.add(o);parts[name]=o;return o}
 function label(name,text,w,h,p,opts={},rot=null,parent=tray){const a=labelTex(T,text,opts),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name=name;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={origin:"authored-inert-label",authored:true,passive:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};parent.add(o);labels.push(o);return o}
 const flat=[-Math.PI/2,0,0];
 const body=box("inert teaching tray body",[.230,.018,.160],[0,-.017,0],mat.base);
 box("brushed tray top",[.218,.004,.148],[0,-.006,0],mat.edge);
 for(const x of [-.093,.093])for(const z of [-.057,.057]){box("passive leg "+x+" "+z,[.013,.079,.013],[x,-.0655,z],mat.base);box("passive foot "+x+" "+z,[.027,.003,.023],[x,-.1035,z],mat.edge)}
 for(const x of [-.104,.104])box("passive tray side "+x,[.006,.015,.145],[x,.002,0],mat.edge);
 for(const z of [-.068,.068])box("passive tray edge "+z,[.202,.010,.006],[0,0,z],mat.edge);
 box("abstract geometry plate",[.060,.002,.050],[0,-.001,0],mat.plate);
 for(const [x,z] of [[-.044,-.034],[-.044,.034],[.044,-.034],[.044,.034]]){const o=new T.Mesh(new T.CylinderGeometry(.0024,.0024,.0016,18),mat.edge);o.position.set(x,-.003,z);o.name="passive plate reference stud";o.userData={origin:"authored-inert-fixture",authored:true,passive:true};tray.add(o)}
 const gridmat=new T.MeshBasicMaterial({color:"#b9a98e"});for(let i=-2;i<=2;i++){box("plate x grid "+i,[.00016,.0001,.048],[i*.01,.00007,0],gridmat);box("plate z grid "+i,[.056,.0001,.00016],[0,.00007,i*.01],gridmat)}
 // Exact nominal line geometry, not a nozzle or printed-material shape. Each
 // bar is one persistent mesh, rescaled instead of regenerated across motion
 // or WebGL generations. Planned lines are separate thin line witnesses.
 for(const q of geometric("AB").rows){
  const alongX=q.startUm[1]===q.endUm[1],w=q.widthUm/1e6,h=q.heightUm/1e6,L=q.lengthUm/1e6;
  bar[q.id]=box("abstract line token "+q.id,[alongX?1:w,h,alongX?w:1],[0,h/2,0],mat[q.id]);
  bar[q.id].userData={origin:"authored-inert-line",authored:true,passive:true,token:q.id,toolToken:q.toolToken};
  plan[q.id]=box("planned centerline "+q.id,[alongX?L:.00024,.0001,alongX?.00024:L],[0,.00013,0],mat[q.id]);
 }
 const marker=box("abstract order cursor",[.0027,.0027,.0027],[0,.004,0],mat.marker);marker.visible=false;
 const face={bg:"#ded0b6",fg:"#272824",font:125};
 label("external educational plaque","ABSTRACT LINE GEOMETRY* · NO MACHINE",.205,.018,[0,.002,.0781]);
 label("plate orientation","FIXED NOMINAL TOKEN PLATE*",.066,.008,[0,.0002,-.029],face,flat);
 label("token A","A · T1",.020,.006,[-.020,.0002,-.019],{bg:"#ab6c46",fg:"#fff0d8",font:126},flat);
 label("token B","B · T2",.020,.006,[.020,.0002,-.019],{bg:"#4e7677",fg:"#fff0d8",font:126},flat);
 label("plate 10mm datum","10 mm* GRID",.034,.007,[0,.0002,.028],face,flat);
 function key(name,text,x,z,action){const p=new T.Group();p.name=name;p.position.set(x,0,z);p.userData={origin:"authored-inert-control",authored:true,action};tray.add(p);
  const b=box(name+" key",[.040,.006,.026],[0,.004,0],mat.key,p);b.userData={...p.userData};const l=label(name+" legend",text,.038,.016,[0,.0072,0],face,flat,p);l.userData={...l.userData,origin:"authored-inert-control",action};controls[name]=p;return p}
 key("ORDER","ORDER*",-.077,-.020,"order");key("PREVIEW","VIEW*",.077,-.020,"start");key("ACK","ACK*",.077,.028,"ack");key("HOLD","HOLD*",-.077,.028,"hold");
 // Macro cursor and plate do not masquerade as any manufacturer hardware.
 let mode="refined",state=null,last=null;
 function setVisibility(){
  source.root.visible=!!state&&mode!=="prior";cabinet.visible=!!state&&mode==="source";ruler.visible=!!state&&mode!=="prior";prior.root.visible=!!state&&mode!=="source";tray.visible=!!state&&mode==="refined";
 }
 function apply(s,frame=null){
  state=s;last=frame;setVisibility();if(!s){marker.visible=false;for(const o of Object.values(bar))o.visible=false;return}
  const d=geometric(s.receipt?.order??s.order);let progress=frame?.progress??(s.receipt?2:0);
  if(!Number.isFinite(progress)||progress<0||progress>2)throw Error("Invalid inert geometric preview fraction");
  for(const q of d.rows){
   const o=bar[q.id],frac=Math.max(0,Math.min(1,progress-q.index)),alongX=q.startUm[1]===q.endUm[1],L=q.lengthUm/1e6,dx=(q.endUm[0]-q.startUm[0])/1e6,dz=(q.endUm[1]-q.startUm[1])/1e6;
   o.visible=frac>0;o.scale.set(alongX?L*Math.max(frac,1e-9):1,1,alongX?1:L*Math.max(frac,1e-9));o.position.set(q.startUm[0]/1e6+dx*frac/2,(q.baseUm+q.heightUm/2)/1e6,q.startUm[1]/1e6+dz*frac/2)
  }
  marker.visible=!!frame;if(frame){const idx=Math.min(1,Math.floor(progress)),q=d.rows[idx],f=Math.min(1,progress-idx);marker.position.set((q.startUm[0]+f*(q.endUm[0]-q.startUm[0]))/1e6,q.topUm/1e6+.003,(q.startUm[1]+f*(q.endUm[1]-q.startUm[1]))/1e6)}
  root.updateMatrixWorld(true);
 }
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown comparison mode");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){
  if(!state||mode!=="refined")return null;const hit=ray.intersectObject(root,true).find(x=>vis(x.object));if(!hit)return null;
  const o=hit.object,n=o.userData.sourceNode,h=SOURCE_HANDLES[n],isSource=!!h&&o.userData.origin==="source"&&source.by[n]?.children.includes(o),authored=o.userData.origin==="authored-inert-control";
  return {name:n??o.name,primitive:o.userData.primitive??null,origin:isSource?"source-ruler":authored?"authored-inert-control":o.userData.origin??"passive",source:isSource,authored,action:isSource?h.action:authored?o.userData.action:null,value:isSource?h.value:null,faceIndex:hit.faceIndex,worldPoint:hit.point.toArray(),partLocal:o.worldToLocal(hit.point.clone()).toArray()};
 }
 function target(name){
  if(!state||mode!=="refined")return null;const h=SOURCE_HANDLES[name],o=source.by[name];if(h?.point&&o&&vis(o))return o.localToWorld(new T.Vector3(...h.point));
  if(controls[name]&&vis(controls[name]))return controls[name].localToWorld(new T.Vector3(-.010,.0072,0));return null;
 }
 function bounds(o,visibleOnly=false){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh||(visibleOnly&&!vis(x)))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function metrics(){if(!state)return null;return {bodyId:KEY_BODY,trayUUID:tray.uuid,bodyUUID:body.uuid,markerUUID:marker.uuid,lineUUIDs:Object.fromEntries(Object.entries(bar).map(([k,v])=>[k,v.uuid])),lineVisible:Object.fromEntries(Object.entries(bar).map(([k,v])=>[k,vis(v)])),lineBox:Object.fromEntries(Object.entries(bar).map(([k,v])=>[k,vis(v)?bounds(v):null])),rulerUUID:ruler.uuid,sourceKeyUUIDs:[source.by.CARD_LEFT.uuid,source.by.CARD_RIGHT.uuid],sourceCabinetVisible:vis(cabinet),priorCabinetVisible:vis(prior.root),rulerVisible:vis(ruler),trayVisible:vis(tray),sourceBox:bounds(cabinet),priorBox:bounds(prior.root),rulerBox:bounds(ruler),trayBox:bounds(tray),mode,frame:last?{...last}:null}}
 return Object.freeze({root,source,prior,cabinet,ruler,tray,body,bar,marker,labels,controls,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]})
}
