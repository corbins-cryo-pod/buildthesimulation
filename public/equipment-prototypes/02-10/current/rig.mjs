import {stagePose,handlingPose,PINS,PIN_TRAVEL} from "./motion.mjs";
const need=(ok,m)=>{if(!ok)throw Error(m)};
export function decodeGLB(input){
 const b=input instanceof ArrayBuffer?input:input.buffer.slice(input.byteOffset,input.byteOffset+input.byteLength),v=new DataView(b);
 need(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===b.byteLength,"Unsupported source GLB header");
 const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(b,20,n))),at=20+n;
 need(v.getUint32(16,true)===0x4e4f534a&&v.getUint32(at+4,true)===0x004e4942&&at+8+v.getUint32(at,true)===b.byteLength,"Unsupported source GLB chunks");
 return {j,b,offset:at+8};
}
export function makeGLB(T,bytes){
 const {j,b,offset}=decodeGLB(bytes);
 const read=i=>{const a=j.accessors[i],w=j.bufferViews[a.bufferView],components=a.type==="VEC3"?3:a.type==="SCALAR"?1:0,C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null;
  need(C&&components&&w.buffer===0&&!w.byteStride&&!a.sparse,"Unexpected source accessor");
  return new C(b,offset+(w.byteOffset??0)+(a.byteOffset??0),a.count*components).slice();
 };
 const mats=j.materials.map(m=>{const q=m.pbrMetallicRoughness,rgba=q.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color().setRGB(...rgba.slice(0,3)),metalness:q.metallicFactor,roughness:q.roughnessFactor,opacity:rgba[3],transparent:m.alphaMode==="BLEND",depthWrite:m.alphaMode!=="BLEND",side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const geometries=j.meshes.map(m=>{need(m.primitives.length===1,"Unexpected source primitive");const p=m.primitives[0],g=new T.BufferGeometry();
  g.setAttribute("position",new T.BufferAttribute(read(p.attributes.POSITION),3));g.setAttribute("normal",new T.BufferAttribute(read(p.attributes.NORMAL),3));g.setIndex(new T.BufferAttribute(read(p.indices),1));g.computeBoundingBox();g.computeBoundingSphere();return {g,mat:mats[p.material]}});
 const nodes=j.nodes.map(n=>{const o=n.mesh===undefined?new T.Group():new T.Mesh(geometries[n.mesh].g,geometries[n.mesh].mat);o.name=n.name;o.position.fromArray(n.translation??[0,0,0]);o.quaternion.fromArray(n.rotation??[0,0,0,1]);o.scale.fromArray(n.scale??[1,1,1]);o.userData.source=true;return o});
 j.nodes.forEach((n,i)=>{for(const k of n.children??[])nodes[i].add(nodes[k])});const root=new T.Group();root.name="immutable-donor";for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 need(new Set(nodes.map(n=>n.name)).size===nodes.length,"Duplicate source identities");
 return {root,nodes,by:Object.fromEntries(nodes.map(n=>[n.name,n])),source:j};
}
const VIEWS=Object.freeze({
 whole:{p:[1.8,1.65,2.65],t:[0,.67,0],w:2.30},
 front:{p:[0,.67,3],t:[0,.67,0],w:2.04},
 rear:{p:[0,.67,-3],t:[0,.67,0],w:2.04},
 side:{p:[3,.67,0],t:[0,.67,0],w:2.04},
 left:{p:[-1.8,1.65,2.65],t:[0,.67,0],w:2.30},
 panel:{p:[.72,1.65,1.2],t:[.36,.99,.25],w:.62},
 fascia:{p:[-.30,.93,1.6],t:[-.30,.801,.395],w:.55},
 rearService:{p:[.25,.82,-1.5],t:[.25,.72,-.37],w:.75},
 bay:{p:[-.18,1.26,1.55],t:[-.18,1.08,.04],w:.92},
 chuck:{p:[.08,1.52,.80],t:[-.18,.965,.010],w:.42},
 input:{p:[-.40,1.25,.92],t:[-.428,.98,.007],w:.32},
 output:{p:[.09,1.25,.92],t:[.068,.98,.007],w:.32},
 service:{p:[.66,.68,1.7],t:[0,.42,.10],w:1.23},
 console:{p:[.40,1.22,1.35],t:[.40,1.155,-.03],w:.37}
});
export {VIEWS};
function textureLabel(T,text,w=1024,h=160,{bg="#222623",fg="#f1e5d0",font=100}={}){
 if(typeof document==="undefined")return null;
 const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle=bg;x.fillRect(0,0,w,h);x.fillStyle=fg;x.textAlign="center";x.textBaseline="middle";x.font=`600 ${font}px sans-serif`;x.fillText(text,w/2,h/2,w-20);const mt=x.measureText(text),tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.userData.inkFraction=(mt.actualBoundingBoxAscent+mt.actualBoundingBoxDescent)/h;return tex;
}
export function buildRig(T,originalBytes,historicBytes){
 const source=makeGLB(T,originalBytes),live=makeGLB(T,historicBytes),root=new T.Group();root.name="Delta12AQ comparison / one operating donor";
 const by=live.by,I=by.instrument,B=by.process_bay,required=["instrument","process_bay","loading_door","door_grip","sample_wafer","wafer_substrate","resist_surface","chuck_pivot","dispense_pivot","spray_indicator","transfer_carriage","fork_end_effector","cassette_input","cassette_output","monitor_display","start_button","stop_button","emergency_stop","input_tray","output_tray"];
 for(const n of required)need(by[n],"Missing historical source part: "+n);
 need(source.nodes.length===199&&live.nodes.length===212,"Source node count drift");
 root.add(live.root);source.root.visible=false;source.by.sample_wafer.visible=false;source.by.spray_indicator.visible=false;
 const details=[],changes=[],labels=[],liveControls=Object.freeze({door_grip:"door",start_button:"start",stop_button:"hold",emergency_stop:"hold",input_tray:"load",output_tray:"unload",wafer_substrate:"wafer",resist_surface:"wafer"});
 for(const [n,a] of Object.entries(liveControls))by[n].userData.action=a;
 function material(c,m=.10,r=.7){return new T.MeshStandardMaterial({color:c,metalness:m,roughness:r})}
 const steel=material(0xb0b7b6,.88,.28),chrome=material(0xd4dedc,.94,.20),cream=material(0xd9d7cc,.14,.48),black=material(0x292d2d,.12,.68),rubber=material(0x242727,.04,.83),pale=material(0xe0dfd6,.15,.42),dark=material(0x3d4545,.43,.46),amber=material(0xbb9960,.18,.42);
 function mesh(parent,name,geo,mat,p,rot=[0,0,0]){
  const o=new T.Mesh(geo,mat);o.name="DETAIL / "+name;o.position.fromArray(p);o.rotation.set(...rot);o.userData.detail=true;parent.add(o);details.push(o);return o;
 }
 const box=(p,n,sz,x,m=steel,r)=>mesh(p,n,new T.BoxGeometry(...sz),m,x,r);
 const cyl=(p,n,rad,h,x,m=chrome,r)=>mesh(p,n,new T.CylinderGeometry(rad,rad,h,28),m,x,r);
 const ring=(p,n,r,t,x,m=black,rotation=[0,0,0])=>mesh(p,n,new T.TorusGeometry(r,t,10,40),m,x,rotation);
 function appearance(n,mat){const o=by[n];if(!o?.isMesh)return;changes.push({o,original:o.material,refined:mat});}
 function label(parent,n,text,sz,p,rotation=[0,0,0],opt={}){
  const map=textureLabel(T,text,1024,192,opt),m=new T.MeshBasicMaterial({map,color:map?0xffffff:0x303331,side:T.DoubleSide,toneMapped:false});const o=mesh(parent,n,new T.PlaneGeometry(...sz),m,p,rotation);o.userData.label=text;o.userData.inkFraction=map?.userData.inkFraction??null;labels.push(o);return o;
 }
 // NIST oblique photograph: mirror-like lower access panels, center locks,
 // narrow dark fascia, right-hand computer, left process opening. Finish is
 // neutral because photograph was taken under orange cleanroom illumination.
 appearance("door_panel_left",steel);appearance("door_panel_right",steel);
 appearance("cabinet_left_wall",cream);appearance("cabinet_right_wall",cream);appearance("cabinet_rear",cream);
 appearance("worktop",chrome);appearance("header_dark_strip",black);appearance("delta12aq_badge",black);
 for(const side of ["left","right"]){const d=by["cabinet_door_"+side], sign=side==="left"?1:-1;
  for(const y of [-.339,.339])box(d,side+" horizontal door fold",[.55,.005,.003],[0,y,.0094],chrome);
  for(const x of [-.273,.273])box(d,side+" vertical door seam",[.004,.679,.003],[x,0,.0094],dark);
  ring(d,side+" lock bezel",.018,.0025,[sign*.228,.23,.019],chrome);
  const h=box(d,side+" lock slot",[.014,.002,.002],[sign*.228,.23,.021],black);h.rotation.z=.3;
  for(const x of [-.25,.25])for(const y of [-.31,.31])cyl(d,side+" panel fastening",.0028,.002,[x,y,.011],chrome,[Math.PI/2,0,0]);
 }
 for(const x of [-.581,.581])for(const y of [.11,.78])cyl(I,"cabinet corner seam fastener",.0028,.002,[x,y,.376],chrome,[Math.PI/2,0,0]);
 label(I,"plain family identity","12 AQ   /   SUSS MicroTec",[.26,.020],[-.43,.801,.399],undefined,{bg:"#202523",font:110});
 label(I,"model identity","DELTA 12 AQ",[.18,.020],[.40,.801,.395],undefined,{bg:"#202523",font:115});
 // Window retaining strips follow the actual moving loading_door node.
 const door=by.loading_door;
 appearance("door_glazing",new T.MeshStandardMaterial({color:0xd1c3a4,transparent:true,opacity:.32,metalness:.05,roughness:.18,depthWrite:false,side:T.DoubleSide}));
 appearance("door_lower_rail",chrome);appearance("door_grip",black);
 for(const x of [-.347,.347])box(door,"moving window black seal",[.012,.414,.009],[x,.219,.004],rubber);
 for(const y of [.013,.423])box(door,"moving window horizontal seal",[.70,.009,.009],[0,y,.004],rubber);
 for(const x of [-.352,.352])box(B,"fixed cream window jamb",[.021,.43,.012],[x,.22,.307],cream);
 box(B,"upper reveal",[.75,.014,.016],[0,.44,.306],cream);
 for(const x of [-.35,.35])for(const y of [.05,.36])cyl(B,"bay frame fastener",.003,.002,[x,y,.318],chrome,[Math.PI/2,0,0]);
 for(let i=0;i<4;i++){box(B,"source-photo passive fascia marker "+i,[.020,.007,.003],[-.325,.363-i*.019,.326],i===0?dark:i===1?amber:pale)}
 label(B,"bay identity","PROCESS BAY*",[.124,.023],[-.276,.427,.326],undefined,{bg:"#d9d7cc",fg:"#313330",font:115});
 // Rear and service details are marked inference: no reference rear photo.
 for(const x of [-.535,.535])for(const y of [.10,.79])cyl(I,"rear inferred screw",.003,.002,[x,y,-.386],chrome,[Math.PI/2,0,0]);
 for(let i=0;i<12;i++){const n=by["rear_vent_"+i];if(n){appearance(n,black);const p=n.position.toArray();box(I,"rear inferred grille lip",[n.scale.x,.003,.004],[p[0],p[1]-.004,p[2]-.003],chrome)}}
 label(I,"rear function assumption","SERVICE PANEL*",[.19,.022],[.26,.72,-.387],[0,Math.PI,0],{bg:"#d7d4c9",fg:"#313330",font:110});
 // Controls retain exact source physical meshes. Annular bezels stay below
 // button top and labels are adjacent, not synthetic through-click targets.
 for(const [id,cap] of [["emergency_stop","HOLD*"],["start_button","START*"],["stop_button","STOP*"]]){
  const o=by[id],p=o.position.toArray(),r=o.scale.x/2;
  ring(I,id+" retaining collar",r+.002,.002,[p[0],p[1]-.003,p[2]],chrome,[Math.PI/2,0,0]);
  label(I,id+" physical caption",cap,[.064,.026],[p[0],.888,p[2]+.040],[-Math.PI/2,0,0],{bg:"#d9d7cc",fg:"#242724",font:118});
 }
 const monitor=by.monitor_bezel, monitorP=monitor.position.toArray();
 appearance("monitor_bezel",black);appearance("keyboard",dark);appearance("monitor_support",chrome);
 for(const y of [-.101,.101])box(I,"display channel border",[.294,.005,.004],[monitorP[0],monitorP[1]+y,monitorP[2]+.023],dark,[-.1,0,0]);
 for(const x of [-.145,.145])box(I,"monitor edge",[.005,.220,.004],[monitorP[0]+x,monitorP[1],monitorP[2]+.023],dark,[-.1,0,0]);
 for(let i=0;i<4;i++)cyl(I,"monitor static LED",.002,.0015,[.50+i*.008,1.055,-.035],i===0?amber:dark,[Math.PI/2,0,0]);
 for(const n of live.nodes.filter(x=>x.name.startsWith("key_")))appearance(n,black);
 // Prior cassette slot guides and real fork tines are retained; add only
 // authored thin fixture identity cards, not an invented slot mechanism.
 for(const n of ["cassette_input","cassette_output"]){const c=by[n];label(c,n+" identity",n.endsWith("input")?"INPUT*":"OUTPUT*",[.103,.020],[0,.216,.095],undefined,{bg:"#343933",font:110});}
 for(const n of ["reservoir_0","reservoir_1","reservoir_2","waste_tank"])appearance(n,pale);
 const pins=PINS.map(([x,z],i)=>{const o=cyl(B,"authored lift witness "+i,.0018,.020,[x,.0547,.045+z],chrome);o.userData.inferredLift=true;return o});
 // Genuine source monitor action surface. It is an adjacent UI skin over the
 // exact source monitor display, not a replacement for the hardware mesh.
 let screen=null,screenCanvas=null,screenCtx=null,screenTex=null,screenRects=[];
 if(typeof document!=="undefined"){
  screenCanvas=document.createElement("canvas");screenCanvas.width=1040;screenCanvas.height=740;screenCtx=screenCanvas.getContext("2d");screenTex=new T.CanvasTexture(screenCanvas);screenTex.colorSpace=T.SRGBColorSpace;
  const o=by.monitor_display;screen=new T.Mesh(new T.PlaneGeometry(.267,.190),new T.MeshBasicMaterial({map:screenTex,toneMapped:false}));screen.name="source monitor teaching interface";screen.position.copy(o.position);screen.position.z+=.0035;screen.quaternion.copy(o.quaternion);screen.userData.screen=true;I.add(screen);
 }
 const wafer=by.sample_wafer;by.wafer_substrate.material=by.wafer_substrate.material.clone();by.resist_surface.material=by.resist_surface.material.clone();
 // False-colour local ROI overlay, never a whole-wafer film appearance.
 const roi=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide,depthWrite:false}));
 roi.name="local predicted mask overlay (false color)";roi.rotation.x=-Math.PI/2;roi.visible=false;roi.userData.action=null;wafer.add(roi);
 let roiOn=true,roiKey=null,roiTex=null;
 function updateROI(s,diagnostic){
  const r=diagnostic;roi.visible=!!r&&roiOn&&mode==="refined"&&wafer.visible;
  if(!r)return;
  const g=r.grid,[dx,dy]=g.spacingMm,[ox,oy]=g.originMm;roi.scale.set(g.nx*dx/1000,g.ny*dy/1000,1);
  roi.position.set((ox+g.nx*dx/2)/1000,s.source.sample.thicknessUm/2e6+.000002,-(oy+g.ny*dy/2)/1000);
  if(roiKey!==r){roiKey=r;roiTex?.dispose();const data=new Uint8Array(g.nx*g.ny*4);
   for(let i=0;i<g.open.length;i++){const q=g.thicknessNm[i]/r.recipe.initialNm,k=i*4;data[k]=Math.round(42+190*q);data[k+1]=Math.round(47+133*q);data[k+2]=Math.round(47+65*q);data[k+3]=255}
   roiTex=new T.DataTexture(data,g.nx,g.ny);roiTex.colorSpace=T.SRGBColorSpace;roiTex.magFilter=T.NearestFilter;roiTex.minFilter=T.NearestFilter;roiTex.needsUpdate=true;roi.material.map=roiTex;roi.material.needsUpdate=true;
  }
 }
 function roiTarget(){if(!roi.visible)return null;return {center:roi.getWorldPosition(new T.Vector3()).toArray(),width:Math.max(roi.scale.x,roi.scale.y)*1.5}}
 function toggleROI(x){roiOn=!!x;if(lastState&&known)updateROI(lastState,lastDiagnostic)}
 const inputSeat=by.cassette_input.position.clone(),outputSeat=by.cassette_output.position.clone();
 const oldDoor=by.loading_door.position.clone(),oldCar=by.transfer_carriage.position.clone(),oldFork=by.fork_end_effector.position.clone();
 const lamps=["status_lamp_0","status_lamp_1","status_lamp_2"].map(n=>by[n]);for(const o of lamps)o.material=o.material.clone();
 let mode="refined",cut=false,known=true,lastState=null,frame=0,lastHandling=null,lastDiagnostic=null;
 function setMode(next){
  need(["source","prior","refined"].includes(next),"Unknown comparison mode");mode=next;
  if(root.children.includes(source.root))root.remove(source.root);
  if(root.children.includes(live.root))root.remove(live.root);
  source.root.visible=mode==="source";live.root.visible=mode!=="source";root.add(mode==="source"?source.root:live.root);
  for(const d of details)d.visible=mode==="refined";
  for(const c of changes)c.o.material=mode==="refined"?c.refined:c.original;
  if(screen)screen.visible=mode!=="source";
  applyCut();if(lastState)apply(lastState,frame,known,lastHandling,lastDiagnostic);
 }
 const cutparts=["cabinet_door_left","cabinet_door_right","bay_left","bay_right","bay_roof","door_glazing"];
 function applyCut(){for(const g of [source,live])for(const n of cutparts)if(g.by[n])g.by[n].visible=!cut;
  for(const d of details)if(d.parent===door&&d.name.includes("seal"))d.visible=mode==="refined"&&!cut;
 }
 function setCut(x){cut=!!x;applyCut()}
 function paintScreen(s,diagnostic){
  if(!screenCtx)return;const c=screenCtx,w=1040,h=740; c.fillStyle="#222624";c.fillRect(0,0,w,h);c.fillStyle="#b9a98b";c.fillRect(0,0,w,70);c.fillStyle="#222624";c.font="bold 38px sans-serif";c.fillText("DELTA12AQ  /  VIRTUAL WORKCELL",24,49);
  c.fillStyle="#eee5d3";c.font="bold 48px sans-serif";c.fillText(s.power?(s.held?"VIRTUAL HOLD":s.phase.toUpperCase()):"CONSOLE OFF",24,141);
  c.font="29px monospace";c.fillText("BAY "+(s.door?"OPEN":"SEALED")+"  IN "+(s.inDock?"DOCK":"—")+"  OUT "+(s.outDock?"DOCK":"—"),24,197);
  c.font="30px sans-serif";c.fillText(s.source.sampleId.slice(0,48)+"  r"+s.source.revision,24,249);
  c.font="25px sans-serif";c.fillText("Custody: "+s.custody+"  /  "+(s.program??"No study"),24,291);
  c.fillText("No chemical flow · predicted local ROI only",24,334);
  if(s.receipt)c.fillText(diagnostic?diagnostic.metrics.openCells+" local diagnostic open cells":s.receipt.kind==="dry-transfer-only"?"Dry transfer only — no film result":"No live diagnostic available",24,375);
  const a=s.held?[["recover","RECOVER"]]:!s.power?[["power","ENABLE CONSOLE"]]:["complete","aborted"].includes(s.phase)?[["ack","ACKNOWLEDGE"]]:["transfer-in","dry-inspect","predict","rinse","dry","transfer-out","recover"].includes(s.phase)?[["hold","VIRTUAL HOLD"]]:[["programDry","DRY TRANSFER"],["programPredict","MODEL PREDICTION"],["dockInput","INPUT DOCK"],["dockOutput","OUTPUT DOCK"],["power","CONSOLE OFF"]];
  screenRects=a.map(([action,text],i)=>({action,text,x:24+(i%2)*510,y:416+Math.floor(i/2)*91,w:486,h:76}));
  for(const r of screenRects){c.fillStyle="#d3c4a9";c.fillRect(r.x,r.y,r.w,r.h);c.fillStyle="#252925";c.font="bold 29px sans-serif";c.fillText(r.text,r.x+15,r.y+48,r.w-30)}
  screenTex.needsUpdate=true;
 }
 function apply(s,f=0,stateKnown=true,handling=null,diagnostic=null){
  lastState=s;frame=f;known=stateKnown;lastHandling=handling;lastDiagnostic=diagnostic;root.visible=stateKnown;
  if(!stateKnown||!s){roi.visible=false;if(screen){screen.visible=false;screenRects=[]}return}
  if(mode==="source"){source.by.sample_wafer.visible=false;source.by.spray_indicator.visible=false;roi.visible=false;return}
  const p=handling?handlingPose(s,handling.phase,handling.before,f):stagePose(s,f);wafer.visible=p.wafer!==null;by.cassette_input.visible=s.inDock;by.cassette_output.visible=s.outDock;by.cassette_input.position.copy(inputSeat);by.cassette_output.position.copy(outputSeat);
  if(p.cassette){const c=by[p.cassette==="inDock"?"cassette_input":"cassette_output"];c.visible=p.showCassette;c.position.z+=p.offsetZ}
  if(p.wafer)wafer.position.fromArray(p.wafer);
  wafer.rotation.y=p.spin;by.chuck_pivot.rotation.y=p.spin;by.dispense_pivot.rotation.y=p.dispense;by.spray_indicator.visible=false;
  by.loading_door.position.copy(oldDoor);by.loading_door.position.y+=s.door?.302:0;
  by.transfer_carriage.position.copy(oldCar);by.transfer_carriage.position.x=p.fork[0];
  by.fork_end_effector.position.set(p.fork[0],p.fork[1]-.080,p.fork[2]+.240);
  for(const o of pins){o.visible=mode==="refined"&&p.pin>0;o.position.y=.0547+p.pin*PIN_TRAVEL}
  by.wafer_substrate.scale.y=s.source.sample.thicknessUm/1e6;
  // Entire wafer remains a neutral unmeasured geometry witness. The local
  // solver's rectangular ROI is not spread as a global material coating.
  by.resist_surface.visible=false;updateROI(s,diagnostic);
  by.wafer_substrate.material.color.setHex(0x7f8b91);
  lamps.forEach((o,i)=>o.material.emissive.setHex(s.power&&i===(s.held?2:s.phase==="idle"?0:1)?[0x24588b,0x288847,0xd33126][i]:0x000000));
  if(screen){screen.visible=true;paintScreen(s,diagnostic)}
  root.updateMatrixWorld(true);
 }
 function firstHit(raycaster){
  if(!known||mode!=="refined"||!root.visible)return null;
  const hits=raycaster.intersectObject(root,true).filter(({object:o})=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return o.isMesh});
  const h=hits[0];if(!h)return null;let action=h.object.userData.action??null;
  if(h.object.userData.screen&&h.uv){const x=h.uv.x*1040,y=(1-h.uv.y)*740;action=screenRects.find(r=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h)?.action??null}
  return {name:h.object.name,action,distance:h.distance,point:h.point.toArray()};
 }
 function metrics(){return {mode,known,rootVisible:root.visible,waferUUID:wafer.uuid,waferVisible:wafer.visible&&mode!=="source"&&known,waferLocal:wafer.position.toArray(),forkLocal:by.fork_end_effector.position.toArray(),doorRise:by.loading_door.position.y-oldDoor.y,cassetteInputUUID:by.cassette_input.uuid,cassetteOutputUUID:by.cassette_output.uuid,cassetteInputLocal:by.cassette_input.position.toArray(),cassetteOutputLocal:by.cassette_output.position.toArray(),handling:lastHandling?.phase??null,sourceNodes:source.nodes.length,historicNodes:live.nodes.length,detailCount:details.length,labels:labels.map(x=>x.userData.label)}}
 return {root,by,source,live,details,labels,pins,screen,roi,roiTarget,toggleROI,screenRects:()=>screenRects.map(x=>({...x})),setMode,setCut,apply,firstHit,metrics,views:VIEWS};
}
