// Exact source dry furniture and footprint stand with separate abstract geometric lesson.
import {KEY_BODY,geometry,SHAPE,CASES} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)},eqVec=(a,b)=>a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<1e-12);
const componentNames={5123:Uint16Array,5125:Uint32Array,5126:Float32Array,5121:Uint8Array},componentCounts={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 must(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Invalid pinned GLB header");
 const n=v.getUint32(12,true),off=20+n;must(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(off+4,true)===0x004e4942&&off+8+v.getUint32(off,true)===b.byteLength,"Invalid pinned GLB chunks");
 return {j:JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),b,bin:off+8};
}
export function makeGLB(T,bytes,textures=null){
 const {j,b,bin}=decodeGLB(bytes),data=new DataView(b);
 must(!j.images?.length&&!j.textures?.length,"Unexpected images in pinned plain furniture");
 if(textures!==null)must(textures.length===(j.textures?.length??0),"Historical texture count changed");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported original accessor");const start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(a.count*c);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid original accessor range");for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"historical label "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(q.baseColorTexture){must(q.baseColorTexture.texCoord===0&&j.textures?.[q.baseColorTexture.index],"Unexpected historical label texture");if(textures)config.map=textures[q.baseColorTexture.index];}
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 // Both exact donor assets supply normals; no generated substitute normals.
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();let mat=mats[p.material];must(p.attributes.NORMAL!==undefined,"Unexpected missing original normal");return {g,mat}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"historical.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrixAutoUpdate=false}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate original identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const SOURCE_HANDLES=Object.freeze({Offline_footprint_token:{action:"next",point:[0,.0065,0]}});
export const BOARD_CENTER=Object.freeze([-1.39,.80,0]);
export const VIEWS=Object.freeze({whole:{p:[2.60,2.30,5.40],t:[-.26,.48,0],w:4.28},front:{p:[-.26,.48,5],t:[-.26,.48,0],w:3.85},rear:{p:[-.26,.48,-5],t:[-.26,.48,0],w:3.85},side:{p:[5,.48,0],t:[-.26,.48,0],w:3.85},top:{p:[-.26,5.48,.000001],t:[-.26,.48,0],w:3.85},furniture:{p:[1.65,1.60,3.10],t:[0,.49,0],w:2.12},"front-furniture":{p:[0,.48,3.0],t:[0,.48,0],w:1.86},"rear-furniture":{p:[0,.48,-3.0],t:[0,.48,0],w:1.86},footprint:{p:[1.106,2.25,.159001],t:[1.106,.700,.159],w:.54},abstract:{p:[-.45,1.75,2.1],t:[-1.39,.79,0],w:1.30},"abstract-top":{p:[-1.39,2.5,.000001],t:[-1.39,.84,0],w:1.20},relief:{p:[-.62,1.55,1.10],t:[-1.39,.86,-.15],w:1.05},ports:{p:[-1.39,2.4,.180001],t:[-1.39,.84,.18],w:.82}});
const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=256,font=136}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.70};const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='600 '+font+'px "BTS Gothic",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2,w-40);const m=g.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h}
}
export function buildRig(T,original,installed){
 const root=new T.Group();root.name="06-10 exact empty furniture and detached geometry lesson";const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,[]);
 must(source.nodes.length===38&&source.j.meshes.length===38&&prior.nodes.length===8&&prior.j.meshes.length===8,"Pinned dry station topology changed");
 const furniture=new T.Group(),stand=new T.Group();furniture.name="exact original dry furniture";stand.name="exact original detached footprint stand";
 // Identity reparenting only; donor root children all independent, no altered local transform.
 for(const n of source.nodes){must(n.parent===source.root,"Unexpected original hierarchy");must(n.name.startsWith("Dry_")||n.name.startsWith("Offline_"),"Unexpected source node identity");(n.name.startsWith("Dry_")?furniture:stand).add(n)}
 source.root.add(furniture,stand);const token=source.by.Offline_footprint_token;must(token&&source.by.Dry_bench_empty_top&&source.by.Offline_projection_top,"Missing exact source target");
 prior.root.name="exact historical dry furniture, rigid +1.58m Z datum";prior.root.position.z=1.58;prior.root.traverse(o=>{if(o!==prior.root)o.userData={...o.userData,origin:"historical-dry-furniture",passive:true}});root.add(source.root,prior.root);
 const board=new T.Group();board.name="AUTHORED EXTERNAL GEOMETRY TRAY · NO PROCESS";board.position.fromArray(BOARD_CENTER);root.add(board);const labels=[],parts={},controls={};const S=SHAPE.scaleMPerUnit;
 const standard=(c,r=.65,m=.08)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),mat={base:standard("#444541"),edge:standard("#bdb09a",.4,.4),plate:standard("#e7dbc5",.67,.03),master:standard("#ac7047",.48,.12),recess:standard("#438181",.54,.12),floor:standard("#88b2aa",.6,.03),guide:standard("#887759",.58,.12),key:standard("#c0aa85",.52,.18),baseMark:standard("#517b76",.49,.16),overlay:standard("#af7949",.49,.14),overlap:standard("#d7bc83",.43,.12)};
 function box(name,size,p,m,parent=board){const o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=name;o.position.fromArray(p);o.userData={origin:"authored-abstract-fixture",authored:true,passive:true};parent.add(o);parts[name]=o;return o}
 function label(name,text,w,h,p,opts={},rot=null,parent=board){const a=labelTex(T,text,opts),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name=name;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={origin:"authored-abstract-label",authored:true,passive:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};parent.add(o);labels.push(o);return o}
 const flat=[-Math.PI/2,0,0],face={bg:"#ded0b6",fg:"#272824",font:125};
 const standMark=label("footprint legend","FOOTPRINT* · DRAWING ONLY",.30,.025,[1.106,.6865,.005],face,flat,stand);
 const body=box("external abstract tray body",[.98,.030,.80],[0,0,0],mat.base);box("brushed inspection rim",[.966,.004,.784],[0,.013,0],mat.edge);
 for(const x of [-.44,.44])for(const z of [-.33,.33]){box("detached tray leg "+x+" "+z,[.036,.769,.036],[x,-.4025,z],mat.base);box("passive tray foot "+x+" "+z,[.055,.018,.055],[x,-.791,z],mat.edge)}
 for(const x of [-.475,.475])box("tray side rim "+x,[.014,.020,.768],[x,.025,0],mat.edge);for(const z of [-.388,.388])box("tray end rim "+z,[.96,.020,.012],[0,.025,z],mat.edge);
 // Complementary rectangular solid and exact recess. One independent authored
 // teaching pair, not an actual mold/material, no transfer or process action.
 const [L,W,H]=SHAPE.relief.map(x=>x*S),[OL,OW,TK]=SHAPE.outer.map(x=>x*S),baseY=.015,top=baseY+TK,z=-.145,mx=-.245,rx=.245;
 const master=box("abstract positive base",[OL,TK,OW],[mx,baseY+TK/2,z],mat.plate);
 const relief=box("abstract rectangular raised relief",[L,H,W],[mx,top+H/2,z],mat.master);
 const neg=new T.Group();neg.name="abstract negative geometry";neg.position.set(rx,0,z);board.add(neg);
 const floor=box("exact recess floor",[OL,TK-H,OW],[0,baseY+(TK-H)/2,0],mat.floor,neg);
 const wallY=top-H/2,side=(OW-W)/2,end=(OL-L)/2;
 for(const sign of [-1,1]){
  box("recess long wall "+sign,[OL,H,side],[0,wallY,sign*(W+side)/2],mat.recess,neg);
  box("recess end wall "+sign,[end,H,W],[sign*(L+end)/2,wallY,0],mat.recess,neg);
 }
 label("positive legend","POSITIVE RELIEF*",.34,.040,[mx,.0766,-.062],face,flat);label("negative legend","NEGATIVE RECESS*",.34,.040,[rx,.0766,-.062],face,flat);
 label("equal dimensions legend","100 × 28 × 8 · SAME IDEAL DIMENSIONS*",.76,.039,[0,.0167,.006],face,flat);
 // Separate square-outline graph overlay, rigid translation only. Positive
 // area is the graph convention, not actual fluid connectivity or sealing.
 const portZ=.18,sideM=SHAPE.portSide*S,overlay=new T.Group();overlay.name="rigid positive-area outline overlay";overlay.position.set(0,0,portZ);board.add(overlay);
 box("abstract registration diagram",[.70,.007,.184],[0,.0185,portZ],mat.plate);
 const marks={};function frame(name,x,y,z,m,parent){const k=.003;for(const sign of [-1,1]){box(name+" X edge "+sign,[k,.005,sideM],[x+sign*(sideM-k)/2,y,z],m,parent);box(name+" Z edge "+sign,[sideM,.005,k],[x,y,z+sign*(sideM-k)/2],m,parent)}}
 for(const [i,x] of SHAPE.portCenters.entries()){const id=["A","B"][i],X=x*S;frame("fixed outline "+id,X,.026,portZ,mat.baseMark,board);frame("translated outline "+id,X,.033,0,mat.overlay,overlay);marks[id]=box("evaluated overlap "+id,[sideM,.003,sideM],[X,.030,portZ],mat.overlap);marks[id].visible=false;label("port "+id+" legend",id+"*",.045,.026,[X,.023,.106],face,flat)}
 label("port condition legend","POSITIVE OVERLAP ONLY* · NO FLOW",.64,.037,[0,.023,.255],face,flat);
 label("external teaching plaque","COMPLEMENTARY GEOMETRY* · NO PROCESS",.91,.045,[0,-.001,.402]);
 function key(name,text,x,action){const p=new T.Group();p.name=name;p.position.set(x,.015,.334);p.userData={origin:"authored-abstract-control",authored:true,action};board.add(p);const b=box(name+" key",[.19,.014,.071],[0,.008,0],mat.key,p);b.userData={...p.userData};const l=label(name+" legend",text,.175,.052,[0,.016,0],face,flat,p);l.userData={...l.userData,origin:"authored-abstract-control",action};controls[name]=p}
 key("CASE","CASE*",-.235,"next-case");key("EVALUATE","EVAL*",0,"evaluate");key("CLEAR","CLEAR*",.235,"clear");
 let mode="refined",state=null;
 function setVisibility(){source.root.visible=!!state&&mode!=="prior";furniture.visible=!!state&&mode==="source";stand.visible=!!state&&mode!=="prior";standMark.visible=!!state&&mode==="refined";prior.root.visible=!!state&&mode!=="source";board.visible=!!state&&mode==="refined"}
 function apply(s){state=s;setVisibility();if(!s){for(const o of Object.values(marks))o.visible=false;return}
  const pose={aligned:0,diagonal:Math.atan2(.6,.8),right:Math.PI/2}[s.footprint.pose];must(Number.isFinite(pose),"Unknown original footprint orientation");token.rotation.y=-pose;
  const q=geometry(s.caseId);overlay.position.x=q.offsetX*S;
  const d=s.receipt?geometry(s.receipt.caseId):null;for(const id of ["A","B"]){const o=marks[id],p=d?.ports.find(x=>x.id===id),w=p?.overlapWidth??0;o.visible=!!d&&w>0;o.scale.x=Math.max(w/SHAPE.portSide,1e-9);if(w>0)o.position.x=(Math.max(p.baseBounds[0],p.overlayBounds[0])+w/2)*S}
  root.updateMatrixWorld(true)
 }
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown comparison mode");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){if(!state||mode!=="refined")return null;const h=ray.intersectObject(root,true).find(x=>vis(x.object));if(!h)return null;const o=h.object,n=o.userData.sourceNode,a=SOURCE_HANDLES[n],isSource=!!a&&o.userData.origin==="source"&&source.by[n]?.children.includes(o),authored=o.userData.origin==="authored-abstract-control";return {name:n??o.name,primitive:o.userData.primitive??null,origin:isSource?"source-footprint":authored?"authored-abstract-control":o.userData.origin??"passive",source:isSource,authored,action:isSource?a.action:authored?o.userData.action:null,value:null,faceIndex:h.faceIndex,worldPoint:h.point.toArray(),partLocal:o.worldToLocal(h.point.clone()).toArray()}}
 function target(name){if(!state||mode!=="refined")return null;const a=SOURCE_HANDLES[name],o=source.by[name];if(a&&o&&vis(o))return o.localToWorld(new T.Vector3(...a.point));if(controls[name]&&vis(controls[name]))return controls[name].localToWorld(new T.Vector3(-.04,.016,0));return null}
 function bounds(o,visibleOnly=false){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh||(visibleOnly&&!vis(x)))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function vertexBounds(o){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh)return;const a=x.geometry.attributes.position;for(let i=0;i<a.count;i++)b.expandByPoint(x.localToWorld(new T.Vector3().fromBufferAttribute(a,i)))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function metrics(){if(!state)return null;return {bodyId:KEY_BODY,boardUUID:board.uuid,bodyUUID:body.uuid,masterUUID:master.uuid,negativeUUID:neg.uuid,overlayUUID:overlay.uuid,tokenUUID:token.uuid,tokenYawRad:token.rotation.y,sourceFurnitureVisible:vis(furniture),priorFurnitureVisible:vis(prior.root),standVisible:vis(stand),boardVisible:vis(board),sourceBox:bounds(furniture),priorBox:bounds(prior.root),standBox:bounds(stand),tokenBox:bounds(token),tokenVertexBox:vertexBounds(token),boardBox:bounds(board),masterBox:bounds(master),reliefBox:bounds(relief),negativeBox:bounds(neg),recessFloorBox:bounds(floor),overlayOffsetM:overlay.position.x,overlapUUIDs:Object.fromEntries(Object.entries(marks).map(([k,o])=>[k,o.uuid])),overlapVisible:Object.fromEntries(Object.entries(marks).map(([k,o])=>[k,vis(o)])),overlapBox:Object.fromEntries(Object.entries(marks).map(([k,o])=>[k,vis(o)?bounds(o):null])),mode}}
 return Object.freeze({root,source,prior,furniture,stand,token,board,body,master,relief,negative:neg,floor,overlay,marks,labels,controls,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]})
}
