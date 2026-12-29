// Source immutable GLB, exact native installed visual comparator, one dynamic refined donor.
import {PORTS,wired} from "./state.mjs";
const must=(x,m)=>{if(!x)throw Error(m)};
export const INSTALLED_ALIGNMENT=Object.freeze([.11,-1.01,.96]); // exact translation of same source chassis and both fixture pads; no scale
export const VIEWS=Object.freeze({
 whole:{p:[.91,.74,1.23],t:[.10,.165,0],w:1.13},
 front:{p:[.105,.165,1.6],t:[.105,.165,0],w:.95},
 rear:{p:[.105,.165,-1.6],t:[.105,.165,0],w:.95},
 side:{p:[1.5,.165,0],t:[.105,.165,0],w:.91},
 left:{p:[-1.1,.62,.96],t:[.105,.165,0],w:1.13},
 console:{p:[-.034,.171,1.2],t:[-.034,.171,.293],w:.355},
 panel:{p:[.39,.44,.91],t:[.132,.211,.287],w:.29},
 rearModule:{p:[-.065,.252,-1.1],t:[-.065,.25,-.29],w:.29},
 fixture:{p:[.55,.40,.77],t:[.335,.073,.218],w:.28},
 pads:{p:[.42,.26,.66],t:[.335,.067,.218],w:.137},
 ports:{p:[.03,.30,-1],t:[-.02,.24,-.296],w:.36}
});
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
const hitPorts={force:"SMU Force",common:"SMU Common",lcur:"CMU LCUR",lpot:"CMU LPOT",hpot:"CMU HPOT",hcur:"CMU HCUR"};
export function buildRig(T,original,installed){
 const root=new T.Group();root.name="b1500a-station";const source=makeGLB(T,original),prior=makeGLB(T,installed),live=makeGLB(T,original);must(source.nodes.length===46&&prior.nodes.length===91&&live.nodes.length===46,"Expected exact 46-node source and 91-node installed comparator");
 source.root.name="original-unchanged";prior.root.name="installed-static-comparator";prior.root.position.fromArray(INSTALLED_ALIGNMENT);live.root.name="refined-dynamic-source";root.add(source.root,prior.root,live.root);
 const by=live.by;const physical=["chassis","probe_travel","probe_tip_0","probe_tip_1","probe_housing_0","probe_housing_1","contact_hi","contact_lo","fixture_pad_hi","fixture_pad_lo","Coupon board","front_standby","front_stop","front_measure","rotary_encoder","display_anchor","display_panel","wiring_IV","wiring_CV",...Object.keys(hitPorts).map(x=>"port_"+x)];for(const n of physical)must(by[n],"Named source part missing "+n);
 // Exact immutable source cable mesh topology. The first two rings of
 // each source lead have 14 vertices including seam duplicates, with 12
 // physical triangles spanning their proximal segment. No new geometry or
 // invisible target is introduced. An actual first hit on one of these
 // triangles may detach only this exact connected named source lead.
 const ownLeadPorts=new Map();
 for(const [key,name] of Object.entries(hitPorts)){
  const lead=by[name],g=lead?.geometry,idx=g?.index;must(lead?.isMesh&&g.attributes.position.count===252&&idx?.count===1260,"Exact source lead topology missing "+name);
  const proximal=[];for(let i=0;i<idx.count;i+=3){const a=idx.getX(i),b=idx.getX(i+1),c=idx.getX(i+2);if(a<14&&b<14&&c<14)proximal.push(i/3)}
  must(proximal.length===12&&proximal.every((n,i)=>n===i),"Exact source proximal lead faces missing "+name);
  ownLeadPorts.set(lead,{key,faces:new Set(proximal)});
 }
 const detail=new T.Group();detail.name="authored-family-detail";live.root.add(detail);const labels=[],parts=[];
 const mat=(name,c,m=0,r=.5)=>new T.MeshStandardMaterial({name,color:c,metalness:m,roughness:r});
 const black=mat("Charcoal polymer",0x30332f,.05,.5),silver=mat("Brushed warm nickel",0x9b9b91,.62,.32),ivory=mat("Warm grey powder coat",0xb2b0a2,.10,.57),rubber=mat("Dark rubber",0x20231f,.02,.75),copper=mat("Authored trace marker",0xb69250,.55,.35),green=mat("Measurement witness lamp",0x285832,.15,.35),board=mat("Passive reference board",0x355a48,.08,.7);
 function mesh(n,g,m,p,rot=null,parent=detail){const x=new T.Mesh(g,m);x.name="DETAIL / "+n;x.position.fromArray(p);if(rot)x.rotation.set(...rot);x.userData.authored=true;parent.add(x);parts.push(x);return x}
 function box(n,d,p,m=ivory,parent=detail){return mesh(n,new T.BoxGeometry(...d),m,p,null,parent)}
 function cyl(n,r,h,p,m=silver,rot=[Math.PI/2,0,0],parent=detail){return mesh(n,new T.CylinderGeometry(r,r,h,32),m,p,rot,parent)}
 function label(n,text,w,h,p,opts={},parent=detail){
  const a=labelTex(T,text,opts),o=mesh(n,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a.texture,color:a.texture?0xffffff:0x302e29,side:T.DoubleSide}),p,opts.back?[0,Math.PI,0]:null,parent);o.userData.legend=text;o.userData.inkFraction=a.inkFraction;o.userData.labelHeight=h;labels.push(o);return o;
 }
 // Refined source explicitly removes donor's fictional pushbutton and
 // covers its old printed Measure legend with a flush authored status card.
 by.front_measure.visible=false;
 box("measurement status legend correction",[.031,.009,.0011],[.145,.313,.292],ivory);
 const led=cyl("measurement status lamp",.0024,.0017,[.145,.301,.2915],green);cyl("measurement lamp surround",.004,.0013,[.145,.301,.291],black);
 label("measurement status identity","MEAS.*",.025,.007,[.145,.3129,.2931],{bg:"#b2b0a2",fg:"#252825",font:132});
 label("family identity","B1500A  /  KEYSIGHT",.174,.010,[.000,.318,.2899],{bg:"#c5c3b5",fg:"#272b27",font:114});
 label("operator legend","PASSIVE TEACHING WORKCELL*",.189,.009,[.005,.039,.291],{bg:"#bdbbad",fg:"#292b28",font:115});
 // Fine exterior details are authored on source-compatible surfaces.
 for(const sign of [-1,1]){
  for(const y of [.023,.310]){
   box("side edge rail "+sign+" "+y,[.0025,.007,.512],[sign*.208,y,.005],rubber);
  }
  for(const z of [-.255,.255])for(const y of [.040,.301]){
   const o=cyl("side fastener "+sign+" "+z+" "+y,.0018,.0014,[sign*.209,y,z],silver,[0,0,Math.PI/2]);
   const slot=box("fastener recess "+sign+" "+z+" "+y,[.0008,.00065,.0024],[sign*.210,y,z],black);
  }
 }
 // Source rear modules retain exact source socket positions and cable geometry.
 // Small labels are on blank exterior portions; no fictitious extra terminals.
 // These explanatory cards are explicitly for the neighboring numbered
 // populated slots. Keep source printed connector/module legends uncovered.
 // The actual source blank covers in slots 8 and 10 support these cards.
 label("HRSMU named bay","SLOT 7 · B1517A TRIAX*",.094,.009,[-.09,.2515,-.2907],{back:true,font:105});
 label("MFCMU named bay","SLOT 9 · B1520A CMU*",.090,.009,[-.09,.308,-.2907],{back:true,font:105});
 label("source configuration note","VIRTUAL SLOT CONFIGURATION*",.184,.010,[-.082,.321,-.289],{back:true,font:100});
 const portLabelY={force:.209,common:.117,lcur:.267,lpot:.267,hpot:.267,hcur:.267};
 for(const [key,n] of Object.entries(hitPorts)){
  const a=by["port_"+key].position;
  // Existing connectors are not replaced or covered. A small drawn ring
  // sits on the actual socket face as a distinct visible typed locator.
  const radius=key==="force"?.008:key==="common"?.0043:.0054;
  const ring=mesh("socket registry ring "+key,new T.TorusGeometry(radius+.001,.00045,8,40),key==="force"||key==="common"?silver:copper,[a.x,a.y,a.z+.004],null);
  // Passive ring identifies existing actual port, not an independent connector.
  ring.userData.port=key;ring.userData.origin="authored locator";
  label("port label "+key,key.toUpperCase(),key==="common"?.021:.024,.0074,[a.x,portLabelY[key],-.291],{back:true,font:111});
 }
 label("sense passive note","SENSE · NO MODEL*",.034,.0074,[by.port_sense.position.x,.209,-.291],{back:true,font:112});
 // Source schematic fixture retained: light authored locator label and cover
 // outline are static, explicitly not a real prober/interlock.
 for(const x of [.257,.413]){box("fixture rear post "+x,[.006,.070,.006],[x,.071,.140],silver);box("fixture rear foot "+x,[.020,.005,.018],[x,.041,.140],black)}
 box("fixture rear brace",[.159,.006,.006],[.335,.106,.140],silver);
 label("fixture title","PASSIVE COUPON FIXTURE*",.139,.010,[.335,.109,.144],{font:105});
 const hiLabel=label("HI pad legend","HI",.017,.005,[.314,.0567,.247],{font:140}),loLabel=label("LO pad legend","LO",.017,.005,[.356,.0567,.247],{font:140});hiLabel.rotation.x=loLabel.rotation.x=-Math.PI/2;
 const component=new T.Group();component.name="DETAIL / authored component identity";detail.add(component);
 const comp=box("component package",[.009,.003,.005],[.335,.0572,.234],black,component);
 for(const s of [-1,1])box("component end marker "+s,[.002,.0031,.0052],[.335+s*.0047,.0572,.234],silver,component);
 for(const s of [-1,1])box("illustrative route marker "+s,[.009,.0003,.0012],[.335+s*.008,.0555,.234],copper,component);
 const couponCard=label("coupon identity","R-CAL-1K",.067,.010,[.335,.0567,.250],{font:112});couponCard.rotation.x=-Math.PI/2;
 // Physical source screen is a canvas aligned to the exact donor active face.
 let screen=null,screenCanvas=null,screenTexture=null,screenRects=[];
 if(typeof document!=="undefined"){screenCanvas=document.createElement("canvas");screenCanvas.width=1200;screenCanvas.height=900;screenTexture=new T.CanvasTexture(screenCanvas);screenTexture.colorSpace=T.SRGBColorSpace}
 screen=mesh("authored virtual touchscreen",new T.PlaneGeometry(.3048,.2286),new T.MeshBasicMaterial({map:screenTexture,color:screenTexture?0xffffff:0x242624,side:T.FrontSide}),[-.034,.171,.2937]);screen.userData.screen=true;
 function paint(s,d){
  if(!screenCanvas)return;const c=screenCanvas.getContext("2d"),w=1200,h=900;c.fillStyle="#252825";c.fillRect(0,0,w,h);c.fillStyle="#c9b897";c.fillRect(20,20,w-40,70);c.fillStyle="#252825";c.font="600 40px sans-serif";c.textBaseline="middle";c.fillText("B1500A / PASSIVE TEACHING WORKCELL",36,55);
  c.fillStyle="#eadcc1";c.font="600 45px sans-serif";c.fillText(s.power?s.mode+" · "+s.phase.toUpperCase():"STANDBY",36,135);c.font="32px monospace";c.fillText(s.fixture.sampleId+" / r"+s.fixture.revision,36,194);
  c.fillText("HI "+s.fixture.contacts.find(x=>x.role==="HI").id+"   LO "+s.fixture.contacts.find(x=>x.role==="LO").id,36,239);c.fillText((wired(s)?"LEADS READY":"LEADS OPEN")+" / "+(s.probeDown?"PROBES SEATED":"PROBES RAISED"),36,280);c.fillText("IDEAL NUMERICAL MODEL ONLY",36,324);
  const pts=d?.originalOutput?.points??[];if(pts.length){c.strokeStyle="#b9aa8a";c.lineWidth=2;c.strokeRect(38,360,1124,310);const ys=pts.map(p=>s.mode==="IV"?p.currentA:p.capacitanceF),xs=pts.map(p=>p.commandV),min=Math.min(...ys,0),max=Math.max(...ys,0),dx=Math.max(...xs)-Math.min(...xs)||1,dy=max-min||1;c.strokeStyle="#d5aa73";c.lineWidth=5;c.beginPath();pts.forEach((p,i)=>{const x=50+(xs[i]-Math.min(...xs))/dx*1100,y=658-(ys[i]-min)/dy*286;i?c.lineTo(x,y):c.moveTo(x,y)});c.stroke();c.fillStyle="#e8dabb";c.font="29px monospace";c.fillText(d.originalOutput.summary,54,390)}
  else{c.fillStyle="#887f6c";c.font="33px sans-serif";c.fillText("No local diagnostic request shown",52,435)}
  screenRects=[];const controls=s.phase==="running"?[["stop","STOP VIRTUAL RUN"]]:s.phase==="held"?[["recover","RECOVER"]]:["complete","stopped"].includes(s.phase)?[["ack","ACKNOWLEDGE"]]:s.power?[["run","RUN IDEAL MODEL"]]:!s.connected.length&&!s.probeDown?[["mode-IV","SELECT IV"],["mode-CV","SELECT CV"]]:[];
  for(const [i,[action,text]] of controls.entries()){const r={action,text,x:36+i*576,y:716,w:550,h:86};screenRects.push(r);c.fillStyle="#bfac87";c.fillRect(r.x,r.y,r.w,r.h);c.fillStyle="#242724";c.font="600 32px sans-serif";c.fillText(text,r.x+18,r.y+44,r.w-36)}
  c.fillStyle="#a79b84";c.font="24px sans-serif";c.fillText("Authored virtual UI · not EasyEXPERT or a measurement",36,858);screenTexture.needsUpdate=true;
 }
 const originalSeat=by.probe_travel.position.y;by.led_standby.material=by.led_standby.material.clone();let painted="";
 let mode="refined",known=false,phase=null,lastS=null,lastDiagnostic=null;
 function setMode(m){must(["source","prior","refined"].includes(m),"Unknown model");mode=m;source.root.visible=m==="source";prior.root.visible=m==="prior";live.root.visible=m==="refined";}
 setMode(mode);
 function apply(s,lift=null,d=null){
  known=!!s;root.visible=known;lastS=s;lastDiagnostic=d;
  if(!s){screen.visible=false;screenRects=[];painted="";return}
  phase=s.phase;const f=lift===null?(s.probeDown?0:1):lift;must(Number.isFinite(f)&&f>=0&&f<=1,"Invalid probe pose");
  by.probe_travel.position.y=originalSeat+.014*f;
  for(const [port,n] of Object.entries(hitPorts))by[n].visible=s.connected.includes(port);
  by.wiring_IV.visible=s.mode==="IV";by.wiring_CV.visible=s.mode==="CV";
  by.led_standby.material.emissive?.setHex(s.power?0x255b2a:0x000000);
  led.material.emissive.setHex(s.phase==="running"?0x3ca34b:0x000000);
  const caption=s.fixture.sampleId+" r"+s.fixture.revision;
  if(lastS&&couponCard.userData.legend!==caption){
   const a=labelTex(T,caption,{font:112});couponCard.material.map?.dispose?.();couponCard.material.map=a.texture;couponCard.material.needsUpdate=true;couponCard.userData.legend=caption;couponCard.userData.inkFraction=a.inkFraction;
  }
  comp.material=s.fixture.kind==="resistor"?black:ivory;screen.visible=true;const signature=JSON.stringify({power:s.power,mode:s.mode,phase:s.phase,fixture:s.fixture,probeDown:s.probeDown,connected:s.connected,receipt:s.receipt});if(signature!==painted){painted=signature;paint(s,d)}root.updateMatrixWorld(true);
 }
 function firstHit(ray){
  if(!known||mode!=="refined"||!root.visible)return null;
  const hit=ray.intersectObject(live.root,true).find(x=>{if(!x.object.isMesh)return false;for(let o=x.object;o;o=o.parent)if(!o.visible)return false;return true});if(!hit)return null;
  const o=hit.object,name=o.name,p=live.root.worldToLocal(hit.point.clone());let action=null,port=null;
  if(o===screen&&hit.uv){const x=hit.uv.x*1200,y=(1-hit.uv.y)*900;action=screenRects.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action??null}
  else if(o===by.front_standby)action="power";
  else if(o===by.front_stop)action="stop";
  else if(o===by.rotary_encoder)action="dial";
  // The original separate rotary mesh is partly covered by its own merged
  // physical cap in the immutable donor. Restrict the actual first cap hit
  // to the measured source knob footprint rather than use an invisible proxy.
  else if(name==="Static Warm light grey instrument front"&&Math.hypot(p.x-by.rotary_encoder.position.x,p.y-by.rotary_encoder.position.y)<=.014&&p.z>=.288&&p.z<=.299)action="dial";
  else if([by.probe_housing_0,by.probe_housing_1,by.probe_tip_0,by.probe_tip_1].includes(o))action="seat";
  else if(o.userData.port)port=o.userData.port;
  else if(ownLeadPorts.has(o)){
   // Connected source lead may occlude its own socket (notably Common).
   // Accept only the actual first physical triangle in its pinned proximal
   // segment, for that own active typed port. Distal named cable faces never
   // enter the generic socket proximity path or alias a neighboring port.
   const lead=ownLeadPorts.get(o),f=hit.face,i=hit.faceIndex,idx=o.geometry.index;
   if(lastS.connected.includes(lead.key)&&PORTS[lastS.mode].includes(lead.key)&&Number.isInteger(i)&&lead.faces.has(i)&&f&&[f.a,f.b,f.c].every((n,j)=>Number.isInteger(n)&&n>=0&&n<14&&n===idx.getX(i*3+j)))port=lead.key;
  }
  else if(name.startsWith("Static ")){
   // Actual first static source mesh only. Local radial test at an exact
   // existing rear socket; never ray through body or invisible hotspot.
   const hitPort=Object.keys(hitPorts).find(k=>{const a=by["port_"+k].position,r=k==="force"?.009:k==="common"?.0053:.0064;return Math.hypot(p.x-a.x,p.y-a.y)<=r&&p.z>=a.z-.004&&p.z<=a.z+.015});if(hitPort)port=hitPort;
  }
  if(port&&PORTS[lastS.mode].includes(port))action="port:"+port;
  return {name,action,port,point:hit.point.toArray(),localPoint:p.toArray(),distance:hit.distance};
 }
 function metrics(){return {mode,known,visible:root.visible,refinedVisible:live.root.visible&&root.visible,sourceNodes:source.nodes.length,installedNodes:prior.nodes.length,details:parts.length,probeUUID:by.probe_travel.uuid,tipUUIDs:[by.probe_tip_0.uuid,by.probe_tip_1.uuid],probeLocal:by.probe_travel.position.toArray(),probeLiftM:by.probe_travel.position.y-originalSeat,boardUUID:by["Coupon board"].uuid,contactUUIDs:[by.contact_hi.uuid,by.contact_lo.uuid],ports:Object.fromEntries(Object.entries(hitPorts).map(([k,n])=>[k,{leadUUID:by[n].uuid,anchorUUID:by["port_"+k].uuid,visible:by[n].visible&&by[n].parent.visible,anchor:by["port_"+k].position.toArray()}])),phase}}
 function target(name,local=[0,0,0]){const o=by[name]??parts.find(x=>x.name===name);return o?o.localToWorld(new T.Vector3(...local)):null}
 function screenPoint(action){const r=screenRects.find(x=>x.action===action);return r?screen.localToWorld(new T.Vector3((r.x+r.w/2)/1200*.3048-.1524,.1143-(r.y+r.h/2)/900*.2286,0)):null}
 return {root,source,prior,live,parts,labels,VIEWS,apply,setMode,firstHit,metrics,target,screenPoint,get mode(){return mode}};
}
