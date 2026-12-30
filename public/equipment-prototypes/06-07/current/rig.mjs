// Exact closed cabinet comparators and original detached drawing; independent abstract parallel board.
import {KEY_BODY,network,number} from "./state.mjs";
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
 // or an invented vertex attribute. Both pinned MFCS assets have missing normals.
 const flatMats=new Map();
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];if(p.attributes.NORMAL===undefined&&mat.isMeshStandardMaterial){must(j.nodes.length===57&&((j.meshes.length===22&&!j.images?.length)||(j.meshes.length===24&&j.images?.length===2)),"Unexpected missing normals outside pinned MFCS assets");if(!flatMats.has(mat)){const flat=mat.clone();flat.flatShading=true;flatMats.set(mat,flat)}mat=flatMats.get(mat)}return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const SOURCE_HANDLES=Object.freeze({Panel_pair_key:{action:"cycle",point:[0,0,.5]},Panel_mirror_key:{action:"mirror",point:[0,0,.5]}});
export const BOARD_CENTER=Object.freeze([-.275,.080,.023]);
export const VIEWS=Object.freeze({whole:{p:[.54,.44,1.15],t:[.004,.076,.015],w:.98},front:{p:[0,.085,1.0],t:[0,.085,.014],w:.92},rear:{p:[0,.085,-1.0],t:[0,.085,.014],w:.92},side:{p:[1,.085,.014],t:[0,.085,.014],w:.92},top:{p:[0,1.085,.014001],t:[0,.085,.014],w:.92},cabinet:{p:[.20,.22,.66],t:[0,.031,0],w:.39},fascia:{p:[0,.032,.55],t:[0,.032,.085],w:.26},"rear-fascia":{p:[0,.032,-.55],t:[0,.032,-.083],w:.26},panel:{p:[.282,.112,.55],t:[.282,.112,.030],w:.26},board:{p:[-.10,.29,.43],t:[-.275,.080,.023],w:.32},"board-top":{p:[-.275,.58,.023001],t:[-.275,.080,.023],w:.29},branches:{p:[-.275,.38,.023001],t:[-.275,.080,.023],w:.21}});
const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=256,font=136}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.70};const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='600 '+font+'px "BTS Gothic",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2,w-40);const m=g.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h}
}
export function buildRig(T,original,installed,historyTextures=null,panelTexture=null,readoutTexture=null){
 const root=new T.Group();root.name="06-07 exact closed MFCS-EZ and independent abstract network";const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,historyTextures);
 must(source.nodes.length===57&&source.j.meshes.length===22&&prior.nodes.length===57&&prior.j.meshes.length===24,"Pinned MFCS topology changed");const cabinet=source.by.Cabinet,panel=source.by.Detached_chart;
 must(cabinet&&panel&&source.by.Plot_texture_datum&&source.by.Panel_pair_key&&source.by.Panel_mirror_key,"Pinned source drawing identity changed");source.root.name="exact original cabinet and detached drawing";prior.root.name="exact historical cabinet only, same datum";prior.root.traverse(o=>{if(o!==prior.root)o.userData={...o.userData,origin:"historical-closed-exterior",passive:true}});root.add(source.root,prior.root);
 // Same exact detached source original display datum and dimensions used by
 // original client. No second source panel or source body. Cabinet controls and
 // all blind caps remain passive, regardless of authored teaching selection.
 if(panelTexture){const o=new T.Mesh(new T.PlaneGeometry(.184,.091),new T.MeshBasicMaterial({map:panelTexture,toneMapped:false}));o.name="original detached drawing display";o.userData={origin:"source-panel-overlay",passive:true};source.by.Plot_texture_datum.add(o)}
 const board=new T.Group();board.name="EXTERNAL / abstract parallel network · not machine";board.position.fromArray(BOARD_CENTER);root.add(board);
 const labels=[],parts={},bars={},controls={};const standard=(c,r=.65,m=.08)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),mat={base:standard("#444541"),edge:standard("#bdb09a",.4,.4),plate:standard("#e7dbc5",.67,.03),A:standard("#ab6c46",.5,.06),B:standard("#4e7677",.5,.06),outline:standard("#93846f",.8,0),key:standard("#b4a17e",.52,.18),boundary:standard("#5b625e",.55,.1)};
 function box(name,size,p,m,parent=board){const o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=name;o.position.fromArray(p);o.userData={origin:"authored-abstract-fixture",authored:true,passive:true};parent.add(o);parts[name]=o;return o}
 function label(name,text,w,h,p,opts={},rot=null,parent=board){const a=labelTex(T,text,opts),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name=name;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={origin:"authored-abstract-label",authored:true,passive:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};parent.add(o);labels.push(o);return o}
 const flat=[-Math.PI/2,0,0],face={bg:"#ded0b6",fg:"#272824",font:125};const sourceLabels=new T.Group();sourceLabels.name="authored source-key labels, no machine control";panel.add(sourceLabels);
 label("pair legend","PAIR*",.051,.006,[-.051,.0655,.022],face,null,sourceLabels);label("mirror legend","MIRROR*",.051,.006,[.051,.0655,.022],face,null,sourceLabels);
 const body=box("abstract teaching board",[.232,.014,.168],[0,-.010,0],mat.base);box("brushed bench top",[.220,.005,.157],[0,-.0015,0],mat.edge);
 for(const x of [-.092,.092])for(const z of [-.059,.059]){box("passive board leg "+x+" "+z,[.012,.062,.012],[x,-.048,z],mat.base);box("passive board foot "+x+" "+z,[.025,.002,.022],[x,-.079,z],mat.edge)}
 for(const x of [-.109,.109])box("passive board side "+x,[.005,.011,.150],[x,.004,0],mat.edge);for(const z of [-.076,.076])box("passive board edge "+z,[.212,.009,.005],[0,.002,z],mat.edge);
 box("mathematical network plate",[.196,.003,.105],[0,.003,-.014],mat.plate);
 // Flat abstract lines and boundary blocks, explicitly not tubing or actual
 // reservoirs. Exact fixed visual geometry; indicator length is an authored
 // normalized mathematical magnitude, not a channel dimension or fluid motion.
 for(const x of [-.080,.080]){box("fixed abstract boundary "+x,[.016,.005,.064],[x,.007,-.014],mat.boundary);box("fixed link "+x,[.003,.002,.050],[x>0?.068:-.068,.006,-.014],mat.outline)}
 for(const [id,z] of [["A",-.038],["B",.010]]){
  box("fixed branch guide "+id,[.136,.0015,.010],[0,.0055,z],mat.outline);bars[id]=box("predicted magnitude indicator "+id,[.106,.003,.007],[0,.008,z],mat[id]);bars[id].userData={origin:"authored-abstract-indicator",authored:true,passive:true,branch:id};
  label("branch "+id,id+"*",.019,.010,[-.045,.0063,z-.009],{bg:id==="A"?"#ab6c46":"#4e7677",fg:"#fff0d8",font:130},flat);
 }
 label("boundary left","BOUNDARY L*",.066,.009,[-.063,.0052,-.061],face,flat);label("boundary right","BOUNDARY R*",.066,.009,[.063,.0052,-.061],face,flat);
 label("ideal equation","Q = Δp / R  ·  FIXED MATH*",.148,.011,[0,.0054,.026],face,flat);
 label("external teaching plaque","PARALLEL NETWORK* · NO CONNECTION",.211,.015,[0,-.006,.0841]);
 if(readoutTexture){const o=new T.Mesh(new T.PlaneGeometry(.202,.010),new T.MeshBasicMaterial({map:readoutTexture,toneMapped:false}));o.position.set(0,.0076,-.073);o.rotation.x=-Math.PI/2;o.name="authored abstract case readout";o.userData={origin:"authored-abstract-label",passive:true};board.add(o)}
 function key(name,text,x,action){const p=new T.Group();p.name=name;p.position.set(x,.001,.055);p.userData={origin:"authored-abstract-control",authored:true,action};board.add(p);const b=box(name+" key",[.058,.006,.026],[0,.004,0],mat.key,p);b.userData={...p.userData};const l=label(name+" legend",text,.053,.015,[0,.0072,0],face,flat,p);l.userData={...l.userData,origin:"authored-abstract-control",action};controls[name]=p}
 key("CASE","CASE*",-.064,"next-case");key("EVALUATE","EVAL*",0,"evaluate");key("CLEAR","CLEAR*",.064,"clear");
 let mode="refined",state=null;
 function setVisibility(){source.root.visible=!!state&&mode!=="prior";cabinet.visible=!!state&&mode==="source";panel.visible=!!state&&mode!=="prior";sourceLabels.visible=!!state&&mode==="refined";prior.root.visible=!!state&&mode!=="source";board.visible=!!state&&mode==="refined"}
 function apply(s){state=s;setVisibility();if(!s){for(const o of Object.values(bars))o.visible=false;return}const d=s.receipt?network(s.receipt.caseId):null;
  for(const id of ["A","B"]){const o=bars[id],v=d?number(d.branches.find(q=>q.id===id).flowNLPerSecond):0;must(Number.isFinite(v)&&v>=0&&v<=20,"Unexpected fixed mathematical indicator");const f=v/20;o.visible=!!d&&f>0;o.scale.x=Math.max(f,1e-9);o.position.x=-.053+.053*f}
  root.updateMatrixWorld(true)
 }
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown comparison mode");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){if(!state||mode!=="refined")return null;const h=ray.intersectObject(root,true).find(x=>vis(x.object));if(!h)return null;const o=h.object,n=o.userData.sourceNode,a=SOURCE_HANDLES[n],isSource=!!a&&o.userData.origin==="source"&&source.by[n]?.children.includes(o),authored=o.userData.origin==="authored-abstract-control";return {name:n??o.name,primitive:o.userData.primitive??null,origin:isSource?"source-panel":authored?"authored-abstract-control":o.userData.origin??"passive",source:isSource,authored,action:isSource?a.action:authored?o.userData.action:null,value:null,faceIndex:h.faceIndex,worldPoint:h.point.toArray(),partLocal:o.worldToLocal(h.point.clone()).toArray()}}
 function target(name){if(!state||mode!=="refined")return null;const a=SOURCE_HANDLES[name],o=source.by[name];if(a&&o&&vis(o))return o.localToWorld(new T.Vector3(...a.point));if(controls[name]&&vis(controls[name]))return controls[name].localToWorld(new T.Vector3(-.016,.0072,0));return null}
 function bounds(o,visibleOnly=false){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh||(visibleOnly&&!vis(x)))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function metrics(){if(!state)return null;return {bodyId:KEY_BODY,boardUUID:board.uuid,bodyUUID:body.uuid,branchUUIDs:Object.fromEntries(Object.entries(bars).map(([k,o])=>[k,o.uuid])),branchVisible:Object.fromEntries(Object.entries(bars).map(([k,o])=>[k,vis(o)])),branchBox:Object.fromEntries(Object.entries(bars).map(([k,o])=>[k,vis(o)?bounds(o):null])),panelUUID:panel.uuid,sourceKeyUUIDs:[source.by.Panel_pair_key.uuid,source.by.Panel_mirror_key.uuid],sourceCabinetVisible:vis(cabinet),priorCabinetVisible:vis(prior.root),panelVisible:vis(panel),boardVisible:vis(board),sourceBox:bounds(cabinet),priorBox:bounds(prior.root),panelBox:bounds(panel),boardBox:bounds(board),mode}}
 return Object.freeze({root,source,prior,cabinet,panel,board,body,bars,labels,controls,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]})
}
