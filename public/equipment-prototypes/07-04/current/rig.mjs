// Exact original dormant frame and separate authored raster track lesson.
import {KEY_BODY,observation,TRACK} from "./state.mjs";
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
 must(!j.images?.length&&!j.textures?.length,"Unexpected images in pinned plain exterior");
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
// Exact original authored source node mesh centers for the detached desk keys.
// Inset rendered display is separately labeled and passive, never a proxy hit.
export const SOURCE_HANDLES=Object.freeze({
 select_complete:{action:"source-select",value:"complete",point:[0,.005,0]},
 select_cropped:{action:"source-select",value:"cropped",point:[0,.005,0]},
 select_blank:{action:"source-select",value:"blank",point:[0,.005,0]},
 drawing_display:{action:"source-view",value:null,point:[.112,0,.0025]}
});
export const HISTORY_TRANSLATION=Object.freeze([0,-.9205,1.25]);
export const BOARD_CENTER=Object.freeze([.735,0,.015]),DIAGRAM=Object.freeze({pixelXM:.0025,pixelYM:.002,originY:.089});
export const VIEWS=Object.freeze({whole:{p:[1.35,.98,2.2],t:[.25,.17,0],w:1.86},front:{p:[.25,.17,2],t:[.25,.17,0],w:1.64},rear:{p:[.25,.17,-2],t:[.25,.17,0],w:1.64},side:{p:[2,.17,0],t:[.25,.17,0],w:1.64},top:{p:[.25,2,.000001],t:[.25,.17,0],w:1.64},exterior:{p:[.45,.70,1.18],t:[-.218,.16,-.013],w:.77},"front-exterior":{p:[-.218,.16,1],t:[-.218,.16,-.013],w:.65},"rear-exterior":{p:[-.218,.16,-1],t:[-.218,.16,-.013],w:.65},desk:{p:[.45,.55,.9],t:[.255,.17,.04],w:.62},"desk-top":{p:[.255,1,.145001],t:[.255,.091,.145],w:.34},display:{p:[.255,.261,1],t:[.255,.261,-.009],w:.35},track:{p:[1.06,.63,.92],t:[.735,.15,.015],w:.61},"track-top":{p:[.735,1.3,.015001],t:[.735,.089,.015],w:.50}});
const vis=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=256,font=136}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.55};const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d");g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.font='600 '+font+'px "BTS Gothic",sans-serif';g.textAlign="center";g.textBaseline="middle";g.fillText(text,w/2,h/2,w-40);const m=g.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h}
}
export function buildRig(T,original,installed){
 const root=new T.Group();root.name="07-04 exact dormant CellCyte Gen 2 and independent inert archived tracks";const source=makeGLB(T,original,[]),prior=makeGLB(T,installed,[]);
 must(source.nodes.length===9&&source.j.meshes.length===9&&prior.nodes.length===7&&prior.j.meshes.length===7,"Pinned documentary topology changed");
 const bodyNames=["frame","rear_arch","fixed_deck","under_deck"],deskNames=["desk","drawing_display","select_complete","select_cropped","select_blank"];
 const body=new T.Group(),desk=new T.Group();body.name="Exact original passive CellCyte Gen 2 body";desk.name="Exact original detached static image desk";
 for(const n of source.nodes){must(n.parent===source.root&&(bodyNames.includes(n.name)||deskNames.includes(n.name)),"Unexpected source identity");(bodyNames.includes(n.name)?body:desk).add(n)}
 source.root.add(body,desk);
 for(const [n,h] of Object.entries(SOURCE_HANDLES)){const m=source.by[n]?.userData.metadata;must(m?.action===(h.action==="source-view"?"view":"select:"+h.value),"Exact original detached action changed")}
 prior.root.name="Exact historical dormant CellCyte Gen 2 body, rigid datum only";prior.root.position.fromArray(HISTORY_TRANSLATION);prior.root.traverse(o=>{if(o!==prior.root)o.userData={...o.userData,origin:"historical-passive-body",passive:true}});root.add(source.root,prior.root);
 const authoredDesk=new T.Group();authoredDesk.name="Authored inset raster and passive detached desk legend";desk.add(authoredDesk);
 const teaching=new T.Group();teaching.name="AUTHORED INERT ARCHIVED TRACK* · NOT THE IMAGER";teaching.position.fromArray(BOARD_CENTER);root.add(teaching);
 const labels=[],controls={},parts={};const standard=(c,r=.65,m=.08)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m}),mat={base:standard("#494943",.55,.24),steel:standard("#b9ae9b",.38,.56),board:standard("#dfd1b7",.66,.05),grid:standard("#92846d",.70,.04),marker:standard("#b1754b",.49,.12),fragment:standard("#ad7769",.55,.08),key:standard("#c0aa85",.5,.22)};
 function box(name,size,p,m,parent=teaching){const o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=name;o.position.fromArray(p);o.userData={origin:"authored-track-diagram",authored:true,passive:true};parent.add(o);parts[name]=o;return o}
 function label(name,text,w,h,p,opts={},rot=null,parent=teaching){const a=labelTex(T,text,opts),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name=name;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={origin:"authored-passive-label",authored:true,passive:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};parent.add(o);labels.push(o);return o}
 const flat=[-Math.PI/2,0,0],face={bg:"#ded0b6",fg:"#272824",font:120};
 const pixels=new Uint8Array(128*96*4);for(let i=0;i<pixels.length;i+=4)pixels.set([29,29,29,255],i);
 const texture=new T.DataTexture(pixels,128,96,T.RGBAFormat,T.UnsignedByteType);texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.NearestFilter;texture.magFilter=T.NearestFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 const screen=new T.Mesh(new T.PlaneGeometry(.18,.135),new T.MeshBasicMaterial({map:texture,side:T.FrontSide}));screen.name="authored inset exact original raster pixels";screen.position.set(.255,.261,-.0059);screen.userData={origin:"authored-source-display-overlay",authored:true,passive:true};authoredDesk.add(screen);
 label("source desk legend","COMPLETE · CLIPPED · BLANK*",.296,.025,[.255,.037,.1908],face,null,authoredDesk);
 const tray=box("independent archive illustration base",[.425,.034,.36],[0,.017,0],mat.base);
 for(const x of [-.19,.19])for(const z of [-.155,.155])box("passive diagram foot "+x+" "+z,[.035,.008,.038],[x,.004,z],mat.steel);
 box("independent display deck",[.405,.048,.33],[0,.057,-.005],mat.steel);
 box("pixel diagram background",[.32,.008,.192],[0,.085,-.04],mat.board);
 for(let x=-64;x<=64;x+=16)box("nominal X grid "+x,[.0009,.001,.192],[x*DIAGRAM.pixelXM,.0896,-.04],mat.grid);
 for(let y=-48;y<=48;y+=12)box("nominal Y grid "+y,[.32,.001,.0009],[0,.0896,-.04+y*DIAGRAM.pixelYM],mat.grid);
 const marker=box("same inert complete rectangle graphic",[40*DIAGRAM.pixelXM,.003,28*DIAGRAM.pixelYM],[0,.092,-.04],mat.marker);
 const fragment=box("visible clipped fragment graphic only",[40*DIAGRAM.pixelXM,.003,28*DIAGRAM.pixelYM],[0,.092,-.04],mat.fragment);fragment.visible=false;
 label("track top legend","ARCHIVED INERT TRACK* · NO ACQUISITION",.390,.034,[0,.0825,-.153],face,flat);
 label("track face legend","SYNTHETIC TRANSLATION* · NO SAMPLE",.401,.035,[0,.046,.181],face);
 label("track axes legend","X → · Y ↓ · NOMINAL PIXEL DIAGRAM*",.365,.027,[0,.0825,.075],face,flat);
 function key(name,text,x,action){const p=new T.Group();p.name=name;p.position.set(x,.081,.128);p.userData={origin:"authored-track-control",authored:true,action};teaching.add(p);const b=box(name+" key",[.086,.014,.057],[0,.009,0],mat.key,p);b.userData={...p.userData};const l=label(name+" label",text,.081,.041,[0,.017,0],face,flat,p);l.userData={...l.userData,origin:"authored-track-control",action};controls[name]=p}
 key("FIRST","FIRST*",-.151,"track-first");key("PREV","PREV*",-.050,"track-prev");key("NEXT","NEXT*",.050,"track-next");key("READ","READ*",.151,"track-evaluate");
 let mode="refined",state=null;
 function setVisibility(){source.root.visible=!!state&&mode!=="prior";body.visible=!!state&&mode==="source";desk.visible=!!state&&mode!=="prior";authoredDesk.visible=!!state&&mode==="refined";prior.root.visible=!!state&&mode!=="source";teaching.visible=!!state&&mode==="refined"}
 function pixelPosition(center){return [(center[0]-63.5)*DIAGRAM.pixelXM,.092,-.04+(center[1]-47.5)*DIAGRAM.pixelYM]}
 function apply(s,diagnostic=null){state=s;setVisibility();if(!s){marker.visible=false;fragment.visible=false;return}
  const raw=diagnostic?.sourcePanel?.result?.raster?.grayscale;must(raw?.length===128*96,"Original exact raster not available");
  for(let y=0;y<96;y++)for(let x=0;x<128;x++){const v=raw[y*128+x],i=((95-y)*128+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=v;pixels[i+3]=255}texture.needsUpdate=true;
  const q=observation(s.trackFrame);marker.visible=q.status==="complete";fragment.visible=q.status==="edge-clipped";
  if(marker.visible){marker.position.fromArray(pixelPosition(q.centerPx));marker.scale.set(1,1,1)}
  if(fragment.visible){const [l,t,r,b]=q.visibleBoundsPx;fragment.position.fromArray(pixelPosition([(l+r)/2,(t+b)/2]));fragment.scale.set((r-l+1)/40,1,(b-t+1)/28)}
  root.updateMatrixWorld(true)
 }
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown comparison mode");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){if(!state||mode!=="refined")return null;const h=ray.intersectObject(root,true).find(x=>vis(x.object));if(!h)return null;const o=h.object,n=o.userData.sourceNode,a=SOURCE_HANDLES[n],isSource=!!a&&o.userData.origin==="source"&&source.by[n]?.children.includes(o),authored=o.userData.origin==="authored-track-control";return {name:n??o.name,primitive:o.userData.primitive??null,origin:isSource?"source-detached-static-raster":authored?"authored-track-control":o.userData.origin??"passive",source:isSource,authored,action:isSource?a.action:authored?o.userData.action:null,value:isSource?a.value:null,faceIndex:h.faceIndex,worldPoint:h.point.toArray(),partLocal:o.worldToLocal(h.point.clone()).toArray()}}
 function target(name){if(!state||mode!=="refined")return null;const a=SOURCE_HANDLES[name],o=source.by[name];if(a&&o&&vis(o))return o.localToWorld(new T.Vector3(...a.point));if(controls[name]&&vis(controls[name]))return controls[name].localToWorld(new T.Vector3(0,.017,0));return null}
 function bounds(o,visibleOnly=false,sourceOnly=false){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh||(visibleOnly&&!vis(x))||(sourceOnly&&x.userData.origin!=="source"))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function vertexBounds(o){const b=new T.Box3();o.traverse(x=>{if(!x.isMesh)return;const a=x.geometry.attributes.position;for(let i=0;i<a.count;i++)b.expandByPoint(x.localToWorld(new T.Vector3().fromBufferAttribute(a,i)))});return b.isEmpty()?null:{min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}}
 function metrics(){if(!state)return null;return {bodyId:KEY_BODY,sourceBodyUUID:body.uuid,historyBodyUUID:prior.root.uuid,deskUUID:desk.uuid,sourceDisplayUUID:source.by.drawing_display.uuid,trackBoardUUID:teaching.uuid,trackBodyUUID:tray.uuid,markerUUID:marker.uuid,fragmentUUID:fragment.uuid,sourceFrame:state.sourceFrame,trackFrame:state.trackFrame,sourceBodyVisible:vis(body),historyBodyVisible:vis(prior.root),deskVisible:vis(desk),teachingVisible:vis(teaching),insetVisible:vis(screen),markerVisible:vis(marker),fragmentVisible:vis(fragment),markerLocal:vis(marker)?marker.position.toArray():null,fragmentLocal:vis(fragment)?fragment.position.toArray():null,fragmentScale:vis(fragment)?fragment.scale.toArray():null,sourceBox:bounds(body),historyBox:bounds(prior.root),sourceVertices:vertexBounds(body),historyVertices:vertexBounds(prior.root),deskBox:bounds(desk,false,true),authoredInsetAndLegendBox:bounds(authoredDesk),teachingBox:bounds(teaching),markerBox:vis(marker)?bounds(marker):null,fragmentBox:vis(fragment)?bounds(fragment):null,mode}}
 return Object.freeze({root,source,prior,body,desk,authoredDesk,teaching,tray,marker,fragment,screen,texture,labels,controls,apply,setMode,firstHit,target,metrics,view:n=>VIEWS[n]})
}
