// Exact original GLB source geometry, separate immutable historical comparator,
// and one live source plug/lead. Source mesh identities remain stable.
import {ENDPOINTS} from "./state.mjs";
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
 must(!j.images?.length,"Unexpected source image data");
 const read=i=>{const a=j.accessors[i],v=j.bufferViews[a.bufferView],C=componentNames[a.componentType],c=componentCounts[a.type];must(C&&c&&v.buffer===0&&!a.sparse&&!a.normalized,"Unsupported source accessor");const n=a.count*c,start=bin+(v.byteOffset??0)+(a.byteOffset??0),stride=v.byteStride??c*C.BYTES_PER_ELEMENT,out=new C(n);must(start>=bin&&start+(a.count-1)*stride+c*C.BYTES_PER_ELEMENT<=b.byteLength,"Invalid source accessor range");for(let k=0;k<a.count;k++)for(let l=0;l<c;l++){const o=start+k*stride+l*C.BYTES_PER_ELEMENT;out[k*c+l]=C===Float32Array?data.getFloat32(o,true):C===Uint16Array?data.getUint16(o,true):C===Uint32Array?data.getUint32(o,true):data.getUint8(o)}return [out,c]};
 const mats=j.materials.map((m,i)=>{const q=m.pbrMetallicRoughness??{},rgba=q.baseColorFactor??[1,1,1,1],config={name:m.name??"source material "+i,color:new T.Color().setRGB(...rgba.slice(0,3)),opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide};
  if(m.extensions?.KHR_materials_unlit)return new T.MeshBasicMaterial(config);
  return new T.MeshStandardMaterial({...config,metalness:q.metallicFactor??1,roughness:q.roughnessFactor??1,emissive:new T.Color().setRGB(...(m.emissiveFactor??[0,0,0])),emissiveIntensity:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength??1});
 });
 const geos=j.meshes.map(m=>m.primitives.map(p=>{const g=new T.BufferGeometry();must((p.mode??4)===4,"Unexpected primitive mode");for(const [key,name] of [["POSITION","position"],["NORMAL","normal"],["TEXCOORD_0","uv"]])if(p.attributes[key]!==undefined){const [a,c]=read(p.attributes[key]);g.setAttribute(name,new T.BufferAttribute(a,c))}if(p.indices!==undefined){const [a,c]=read(p.indices);g.setIndex(new T.BufferAttribute(a,c))}g.computeBoundingBox();g.computeBoundingSphere();return {g,mat:mats[p.material]}}));
 const nodes=j.nodes.map((n,i)=>{const o=new T.Group();o.name=n.name??"source.node."+i;if(n.matrix){o.matrix.fromArray(n.matrix);o.matrix.decompose(o.position,o.quaternion,o.scale)}else{o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1])}o.userData={origin:"source",sourceNode:o.name,metadata:n.extras??null};if(n.mesh!==undefined)for(const [k,x] of geos[n.mesh].entries()){const primitive=new T.Mesh(x.g,x.mat);primitive.name=o.name+"/primitive-"+k;primitive.userData={origin:"source",sourceNode:o.name,primitive:k};o.add(primitive)}return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();for(const i of j.scenes[j.scene??0].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);must(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate source identity");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),j};
}
export const HISTORICAL_FOOTPRINT_OFFSET=Object.freeze([0,0,.04775]); // only footprint centre. Different native axes, port locations, no rotation or scale.
export const TRAVEL_M=.018;
export const VIEWS=Object.freeze({
 whole:{p:[.38,.28,.45],t:[0,.048,.04775],w:.43},
 front:{p:[0,.065,.48],t:[0,.048,.04775],w:.37},
 rear:{p:[0,.065,-.45],t:[0,.048,.04775],w:.37},
 side:{p:[.55,.045,.04775],t:[0,.048,.04775],w:.38},
 top:{p:[0,.55,.047751],t:[0,.048,.04775],w:.40},
 source:{p:[-.107,.105,.20],t:[-.066,.060,.043],w:.096},
 receiver:{p:[.132,.103,.20],t:[.066,.067,.047],w:.081},
 jacks:{p:[.02,.093,.32],t:[.018,.071,.027],w:.207},
 witnesses:{p:[.011,.215,.19],t:[.013,.042,.076],w:.14},
 sma:{p:[-.045,.078,.18405],t:[-.027,.031,.09105],w:.070},
 usb:{p:[.032,.074,.192],t:[.012,.031,.093],w:.070},
 ffc:{p:[.041,.20,.085001],t:[.041,.04,.078],w:.066},
 path:{p:[0,.30,.1101],t:[0,.06,.11],w:.19},
 history:{p:[.08,.26,.15],t:[0,.045,.044],w:.30}
});
export function receiveOffset(fromLinked,toLinked,f){const a=fromLinked?-TRAVEL_M:0,b=toLinked?-TRAVEL_M:0;return a+(b-a)*Math.max(0,Math.min(1,f))}
export function pathPoints(solver,radius,offset){
 const pts=solver.cablePoints(radius,false).map(v=>[...v]);must(pts.length===28&&pts[0][0]===-.066&&pts[0][1]===.067&&pts[0][2]===.059&&pts.at(-1)[0]===.066&&pts.at(-1)[1]===.067&&pts.at(-1)[2]===.077,"Original centerline source changed");
 pts.at(-1)[2]+=offset;return pts;
}
function labelTex(T,text,{bg="#282925",fg="#eadcc2",w=1024,h=192,font=130}={}){
 if(typeof document==="undefined")return {texture:null,inkFraction:.74};
 const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.font='600 '+font+'px "BTS Gothic", sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText(text,w/2,h/2,w-36);const m=x.measureText(text),texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;return {texture,inkFraction:(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent)/h};
}
export const HANDLES=Object.freeze({
 receive_plug_bnc:{action:"toggle",port:ENDPOINTS.receiver,point:[.0057,0,.009]},
 sink_bnc:{action:"sink",value:"BNC",port:ENDPOINTS.receiver,point:[.0078,0,-.0045]},
 sink_sma:{action:"sink",value:"SMA",port:ENDPOINTS.SMA,point:[.0027,0,.007]},
 sink_usb:{action:"sink",value:"USB",port:ENDPOINTS.USB,point:[.0056,0,.003]},
 sink_ffc:{action:"sink",value:"FFC",port:ENDPOINTS.FFC,point:[.001,0,.0018]},
 display_sma:{action:"plug",value:"SMA",point:[0,.0033,.001]},
 display_usb:{action:"plug",value:"USB",point:[0,.004,.012]},
 display_ffc:{action:"plug",value:"FFC",point:[0,.00035,.005]},
 pulse_button:{action:"pulse",point:[0,0,.004]}
});
export function buildRig(T,original,installed,solver){
 const root=new T.Group();root.name="connector-bench-station";const source=makeGLB(T,original),prior=makeGLB(T,installed),live=makeGLB(T,original);
 must(source.nodes.length===16&&live.nodes.length===16&&prior.nodes.length===153&&source.j.meshes.reduce((n,m)=>n+m.primitives.length,0)===49,"Exact source bench topology unavailable");
 source.root.name="immutable-original-standing";prior.root.name="immutable-history-flat";prior.root.position.fromArray(HISTORICAL_FOOTPRINT_OFFSET);live.root.name="refined-source-standing-one-lead";root.add(source.root,prior.root,live.root);
 const by=live.by;for(const n of ["panel","tray","feet","source_jack","source_plug","sink_bnc","receive_plug_bnc","bnc_lead","sink_sma","display_sma","sink_usb","display_usb","sink_ffc","display_ffc","holders","pulse_button"])must(by[n],"Named source part missing "+n);
 for(const [n,h] of Object.entries(HANDLES)){const src=by[n].userData.metadata;must(src?.action===(h.value?h.action+":"+h.value:h.action)&&(!h.port||src.portId===h.port),"Exact source named interaction mismatch "+n)}
 const plug=by.receive_plug_bnc,lead=by.bnc_lead.children[0],sourcePlug=by.source_plug,origin=plug.position.clone();must(lead?.isMesh&&by.bnc_lead.children.length===1&&eqVec(origin,[.066,.067,.048]),"Exact original free end");
 // No overlay or replacement of source contacts, locking parts or port geometry.
 // New exterior markings are explicitly authored generic teaching labels.
 const detail=new T.Group();detail.name="authored-operator-legends";live.root.add(detail);const labels=[],parts=[];
 const label=(n,text,w,h,p,options={},rot=null)=>{const a=labelTex(T,text,options),o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x282925,side:T.DoubleSide}));o.name="DETAIL / "+n;o.position.fromArray(p);if(rot)o.rotation.set(...rot);o.userData={authored:true,legend:text,labelHeight:h,inkFraction:a.inkFraction};detail.add(o);labels.push(o);parts.push(o);return o};
 // Small original-design teaching bench trim: no extra sockets, vents or
 // undocumented hardware. All geometry is passive and outside source handles.
 const trim=new T.MeshStandardMaterial({name:"Authored brushed frame trim",color:0x918b78,metalness:.45,roughness:.54});
 const edgeMat=new T.MeshStandardMaterial({name:"Authored graphite protective edge",color:0x34342f,metalness:.08,roughness:.7});
 function staticBox(n,d,p,m){const o=new T.Mesh(new T.BoxGeometry(...d),m);o.name="DETAIL / "+n;o.position.fromArray(p);o.userData.authored=true;detail.add(o);parts.push(o)}
 staticBox("left enclosure perimeter seam",[.0014,.081,.0009],[-.1073,.051,.0219],trim);
 staticBox("right enclosure perimeter seam",[.0014,.081,.0009],[.1073,.051,.0219],trim);
 staticBox("top enclosure perimeter seam",[.214,.0012,.0009],[0,.0911,.0219],trim);
 staticBox("lower enclosure perimeter seam",[.214,.0012,.0009],[0,.0109,.0219],trim);
 staticBox("left tray edge guard",[.0028,.0024,.219],[-.1194,.0106,.066],edgeMat);
 staticBox("right tray edge guard",[.0028,.0024,.219],[.1194,.0106,.066],edgeMat);
 staticBox("front tray edge guard",[.236,.0024,.0028],[0,.0106,.1764],edgeMat);
 const fine={bg:"#dcd2b9",fg:"#272824",font:128};const faceY=.085;
 label("source printed identifier","BNC OUT",.030,.007,[-.066,faceY,.0228],fine);
 label("sma witness identifier","SMA*",.025,.007,[-.027,faceY,.0228],fine);
 label("usb witness identifier","USB-A*",.025,.007,[.012,faceY,.0228],fine);
 label("ffc witness identifier","FFC*",.020,.007,[.041,faceY,.0228],fine);
 label("receiver printed identifier","BNC IN",.026,.007,[.067,faceY,.0228],fine);
 label("dry pulse control legend","PULSE*",.031,.0065,[-.066,.020,.0228],fine);
 label("tray bench identification","PASSIVE CONNECTOR BENCH*",.111,.009,[0,.0103,.164],{font:132},[-Math.PI/2,0,0]);
 label("left fixed endpoint notice","SOURCE FIXED*",.047,.007,[-.086,.0104,.124],{font:115},[-Math.PI/2,0,0]);
 label("witness display notice","REFERENCE SAMPLES ONLY*",.080,.007,[.011,.0104,.116],{font:115},[-Math.PI/2,0,0]);
 label("path guide notice","GUIDE · NOT CABLE RATING*",.078,.007,[.069,.0104,.152],{font:115},[-Math.PI/2,0,0]);
 // Authored finish only on live materials; source geometry and comparison are exact.
 for(const o of live.nodes)for(const mesh of o.children)if(mesh.isMesh){const m=mesh.material.clone();if(m.name==="steel"||m.name==="silver"){m.metalness=.68;m.roughness=.34}else if(m.name==="ink"||m.name==="rubber"){m.roughness=.73}else if(o.name==="tray"){m.color.set("#45443b");m.roughness=.75}else if(m.name==="blue"){m.color.set("#32616d");m.roughness=.72}mesh.material=m}
 const pulseMarker=new T.Mesh(new T.SphereGeometry(.0034,20,12),new T.MeshBasicMaterial({color:0xf1bb74}));pulseMarker.name="DETAIL / authored pulse route marker";pulseMarker.userData={authored:true};pulseMarker.visible=false;detail.add(pulseMarker);
 let state=null,mode="refined",currentOffset=0,routeKey="",currentPoints=null;
 function setVisibility(){source.root.visible=!!state&&mode==="source";prior.root.visible=!!state&&mode==="prior";live.root.visible=!!state&&mode==="refined"}
 const visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};
 function apply(s,offset=null,pulseFraction=null){
  state=s;setVisibility();pulseMarker.visible=false;if(!s)return;
  currentOffset=offset??(s.linked?-TRAVEL_M:0);plug.position.copy(origin);plug.position.z+=currentOffset;
  const key=s.configuration.radiusMm+":"+currentOffset;
  if(key!==routeKey){routeKey=key;currentPoints=pathPoints(solver,s.configuration.radiusMm,currentOffset);const points=currentPoints.map(v=>new T.Vector3(...v)),curve=new T.CurvePath();for(let k=1;k<points.length;k++)curve.add(new T.LineCurve3(points[k-1],points[k]));const geom=new T.TubeGeometry(curve,126,.002,10,false);lead.geometry.dispose();lead.geometry=geom}
  // An authored progress marker along the nominal guide, not a propagating
  // electromagnetic wave, calibrated time, or measured electrical field.
  if(pulseFraction!==null&&s.linked&&currentPoints){const points=currentPoints.map(v=>new T.Vector3(...v)),curve=new T.CurvePath();for(let k=1;k<points.length;k++)curve.add(new T.LineCurve3(points[k-1],points[k]));pulseMarker.position.copy(curve.getPoint(Math.max(0,Math.min(1,pulseFraction))));pulseMarker.visible=true;}
  // Actual source pulse pushbutton remains its original physical node. Its lamp
  // color is authored virtual status only, never a measured signal.
  const lamp=by.pulse_button.children.find(o=>o.isMesh&&o.material.name==="lamp");if(lamp)lamp.material.color.set(pulseFraction!==null?"#c9a363":s.linked?"#aa8b49":"#8b795e");
  root.updateMatrixWorld(true);
 }
 // Retire only the dynamic lead's old renderer-generation registrations
 // before native context restoration. The CPU clone keeps exact same path
 // and mesh identity; its new object has no pre-loss dispose listeners.
 function retireDynamicLeadOnLoss(gl){
  if(!gl||gl.isContextLost()!==true)return false;
  const old=lead.geometry,next=old.clone();lead.geometry=next;
  // Real context is still lost: Three deregisters old attributes and VAO
  // now, never asking the restored context to delete obsolete GPU handles.
  old.dispose();return true;
 }
 function setMode(next){must(["source","prior","refined"].includes(next),"Unknown model comparison");mode=next;setVisibility();root.updateMatrixWorld(true)}
 function firstHit(ray){
  if(!state||mode!=="refined")return null;
  const hit=ray.intersectObject(live.root,true).find(x=>visible(x.object));if(!hit)return null;const o=hit.object,n=o.userData.sourceNode,h=HANDLES[n];
  return {name:n??o.name,primitive:o.userData.primitive??null,source:o.userData.origin==="source",authored:!!o.userData.authored,action:h?.action??null,value:h?.value??null,port:h?.port??null,localPoint:live.root.worldToLocal(hit.point.clone()).toArray(),partLocal:o.worldToLocal(hit.point.clone()).toArray(),faceIndex:hit.faceIndex};
 }
 function target(name){
  if(!state||mode!=="refined")return null;const o=by[name];if(!o)return null;
  const p=HANDLES[name]?.point??({source_plug:[-.0605,.067,.049],source_jack:[-.074,.067,.023],bnc_lead:currentPoints?.[14],panel:[0,.090,.022]})[name];return p?o.localToWorld(new T.Vector3(...p)):null;
 }
 function metrics(){
  if(!state)return null;
  const box=o=>{const b=new T.Box3();o.traverse(x=>{if(!x.isMesh||(x===pulseMarker&&!pulseMarker.visible))return;x.geometry.computeBoundingBox();b.union(x.geometry.boundingBox.clone().applyMatrix4(x.matrixWorld))});return {min:b.min.toArray(),max:b.max.toArray(),size:b.getSize(new T.Vector3()).toArray()}};
  return {plugUUID:plug.uuid,leadUUID:lead.uuid,sourcePlugUUID:sourcePlug.uuid,sourceJackUUID:by.source_jack.uuid,sinkJackUUID:by.sink_bnc.uuid,plugLocal:plug.position.toArray(),offsetM:currentOffset,sourceCableExit:currentPoints?.[0],receiverCableExit:currentPoints?.at(-1),guidePoints:currentPoints?.map(p=>[...p]),guideRadiusMm:state.configuration.radiusMm,guideLengthM:currentPoints?.slice(1).reduce((n,p,i)=>n+Math.hypot(...p.map((x,j)=>x-currentPoints[i][j])),0),plugVisible:visible(plug),leadVisible:visible(lead),linked:state.linked,pulseMarkerVisible:visible(pulseMarker),pulseMarkerWorld:pulseMarker.visible?pulseMarker.getWorldPosition(new T.Vector3()).toArray():null,mode,sourceBox:box(source.root),historicalBox:box(prior.root),refinedBox:box(live.root),sourcePlug:box(sourcePlug),receiverPlug:box(plug),sourceJack:box(by.source_jack),sinkJack:box(by.sink_bnc)};
 }
 return Object.freeze({root,source,prior,live,by,plug,lead,sourcePlug,labels,parts,apply,retireDynamicLeadOnLoss,setMode,firstHit,target,metrics,view:n=>VIEWS[n]});
}
const eqVec=(a,b)=>a.toArray().every((x,i)=>x===b[i]);
