// All anchor coordinates in metres, original authored source geometry.
export const SOURCE=Object.freeze({viewerHtml:'/equipment-prototypes/11-07/index.html',archive:'/equipment-prototypes/11-07/source/sha256-f4953a40b23d787daaa0cd4d4aa3a5d3b1530a422a3384e36ec8ea11c7524f3a.html.txt',htmlSha256:'f4953a40b23d787daaa0cd4d4aa3a5d3b1530a422a3384e36ec8ea11c7524f3a',glbSha256:'3436a444c99284dd91c41f161f82d1e9d9c66f92d0db2dfe0056e196ed369ee0',bytes:2122488,nodes:303});
const hex=a=>Array.from(new Uint8Array(a),x=>x.toString(16).padStart(2,'0')).join('');
export async function loadOriginal(T,fetcher=fetch){
 const response=await fetcher(SOURCE.archive);if(!response.ok)throw Error('Original model unavailable.');
 const bytes=await response.arrayBuffer();if(hex(await crypto.subtle.digest('SHA-256',bytes))!==SOURCE.htmlSha256)throw Error('Original prototype integrity mismatch.');
 const doc=new DOMParser().parseFromString(new TextDecoder().decode(bytes),'text/html'),tag=doc.getElementById('glb');
 if(!tag)throw Error('Missing embedded authored GLB.');
 const bin=Uint8Array.from(atob(tag.textContent.trim()),c=>c.charCodeAt(0));
 if(bin.byteLength!==SOURCE.bytes||hex(await crypto.subtle.digest('SHA-256',bin))!==SOURCE.glbSha256)throw Error('Authored GLB integrity mismatch.');
 return decodeOriginal(T,bin.buffer);
}
function decodeOriginal(T,buffer){
 const view=new DataView(buffer);
 if(view.getUint32(0,true)!==0x46546c67||view.getUint32(4,true)!==2||view.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid donor GLB');
 const len=view.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,len))),start=20+len+8;
 if(j.nodes.length!==303||j.meshes.length!==286||j.materials.length!==16||j.extensionsUsed?.length)throw Error('Unexpected source mesh layout');
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride)throw Error('Unexpected source accessor');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 // Neutralize only the authored fixture/plinth; OEM-like material distinctions remain.
 materials[0].color.set('#655e54');materials[13].color.set('#777168');
 const nodes=j.nodes.map(d=>{let o=new T.Group();if(d.mesh!==undefined){const ps=j.meshes[d.mesh].primitives;if(ps.length!==1)throw Error('Unexpected source primitive');const q=ps[0],g=new T.BufferGeometry();for(const [k,a] of Object.entries(q.attributes))g.setAttribute({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k],attr(a));if(q.indices!==undefined)g.setIndex(attr(q.indices));o=new T.Mesh(g,materials[q.material])}o.name=d.name;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);return o});
 j.nodes.forEach((d,i)=>d.children?.forEach(k=>nodes[i].add(nodes[k])));
 const root=new T.Group();root.name='11-07';j.scenes[j.scene].nodes.forEach(i=>root.add(nodes[i]));root.updateMatrixWorld(true);return {scene:root};
}
const required=['Control_Knob','Control_Pointer','Mode_Selector','Limit_indicator','CaptiveTail','CaptiveTangent','DC_socket','BNC_shield','Fixture_body','SMA_source_inner_barrel'];
const ports={electrical:'Electrical',source:'Fiber_Source',receiver:'Fiber_Receiver'};
export function createRig(T,model){
 const root=model.scene||model,find=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing original node: '+n);return o};required.forEach(find);
 root.updateMatrixWorld(true);
 const local=o=>root.worldToLocal(o.getWorldPosition(new T.Vector3()));
 const mark=(o,action)=>o.traverse(n=>{if(n.isMesh)n.userData.control=action});
 const connects={};
 for(const [key,name] of Object.entries(ports)){
  const plug=find('Plug_'+name),pose=find('Pose_Seated_'+name),port=find('Port_'+name),tail=find('CableTail_'+name),tangent=find('CableTangent_'+name);
  const stow=plug.position.clone(),seat=plug.parent.worldToLocal(pose.getWorldPosition(new T.Vector3()));
  connects[key]={plug,stow,seat,tail,tangent};
  mark(plug,{type:'connect',name:key});
 }
 for(const n of ['M8_socket_rim','M8_socket_body','M8_panel_hex'])mark(find(n),{type:'connect',name:'electrical'});
 for(const n of ['SMA_source_threaded_sleeve','SMA_source_inner_barrel'])mark(find(n),{type:'connect',name:'source'});
 for(const n of ['Fixture_SMA_hex','Fixture_SMA_sleeve'])mark(find(n),{type:'connect',name:'receiver'});
 for(const n of ['Disconnected_Electrical_Cord','Disconnected_Fiber_Cord'])find(n).visible=false;
 // Group original knob, knurls and pointer at the authored spindle; static scale is left untouched.
 const knob=find('Control_Knob'),knobPivot=new T.Group();knobPivot.name='Current_Knob_Pivot';knobPivot.position.copy(local(knob));root.add(knobPivot);root.updateMatrixWorld(true);
 const knobParts=[];root.traverse(o=>{if(o.name==='Control_Knob'||o.name==='Control_Pointer'||/^Knob_knurl_/.test(o.name))knobParts.push(o)});
 knobParts.forEach(o=>knobPivot.attach(o));mark(knobPivot,{type:'knob'});
 const selector=find('Mode_Selector'),modeParts=[selector];root.traverse(o=>{if(/^Selector_rib/.test(o.name))modeParts.push(o)});
 const modeOrigins=modeParts.map(o=>o.position.clone());modeParts.forEach(o=>mark(o,{type:'mode'}));
 // The historical donor did not model the separate front limit-control screw. These added metric
 // features are inferred placement/size, not documented internal CAD. No hardware connection.
 const metal=new T.MeshStandardMaterial({color:0xb5b5ad,metalness:.85,roughness:.28});
 const rubber=new T.MeshStandardMaterial({color:0x262522,roughness:.84});
 const dark=new T.MeshStandardMaterial({color:0x33312e,roughness:.68});
 const pale=new T.MeshStandardMaterial({color:0xe2d8bd,roughness:.62});
 
 function cyl(r,h,m){const o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.rotation.x=Math.PI/2;return o}
 const dial=new T.Group();dial.name='Inferred_front_current_limit_control';dial.position.set(-.087,.021,-.031);root.add(dial);
 const screw=cyl(.0045,.002,metal);dial.add(screw);
 const slot=new T.Mesh(new T.BoxGeometry(.0066,.0012,.0011),dark);slot.position.z=-.0016;dial.add(slot);mark(dial,{type:'limit'});
 // Recreate only documented dial markings as an authored readable exterior overlay.
 // Exact decal and knob size are inferred; driver scale includes 1.2 A, which selected head forbids.
 const decal=document.createElement('canvas');decal.width=512;decal.height=512;
 const ctx=decal.getContext('2d');ctx.clearRect(0,0,512,512);ctx.fillStyle='#e7e0ce';ctx.strokeStyle='#e7e0ce';ctx.lineWidth=4;ctx.textAlign='center';ctx.font='bold 30px sans-serif';
 for(const value of [.2,.35,.5,.7,1,1.2]){
   const angle=(135+(value-.2)*270)*Math.PI/180,x=256+145*Math.cos(angle),y=235+145*Math.sin(angle);
   ctx.beginPath();ctx.moveTo(256+107*Math.cos(angle),235+107*Math.sin(angle));ctx.lineTo(256+123*Math.cos(angle),235+123*Math.sin(angle));ctx.stroke();
   ctx.fillText(value===1?'1.0':String(value),x,y+11);
 }
 ctx.font='bold 26px sans-serif';ctx.fillText('A',256,360);ctx.font='bold 29px sans-serif';ctx.fillText('CURRENT LIMIT',256,449);
 const decalTex=new T.CanvasTexture(decal);decalTex.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(.037,.037),new T.MeshBasicMaterial({map:decalTex,transparent:true,depthWrite:false,side:T.FrontSide,toneMapped:false}));face.rotation.y=Math.PI;face.position.set(-.087,.0195,-.0306);face.name='Authored_inferred_current_limit_scale';root.add(face);
 // A clear decal is intentionally not a hit target.
 face.raycast=()=>{};
 // Separate local BNC and DC plugs fit original exterior anchors. Their leads route to a
 // virtual boundary, not physical power supply or a duplicated signal generator.
 for(const [key,anchor] of [['dc','DC_socket'],['mod','BNC_shield']]){
  const origin=local(find(anchor)),plug=new T.Group();plug.name='Authored_virtual_'+key+'_plug';root.add(plug);
  const radius=key==='mod'?.0048:.0038;const end=cyl(radius,.007,metal);end.position.z=.0035;plug.add(end);
  const boot=cyl(radius*.8,.008,rubber);boot.position.z=.011;plug.add(boot);
  const tail=new T.Object3D();tail.position.z=.015;plug.add(tail);const tangent=new T.Object3D();tangent.position.z=.022;plug.add(tangent);
  const seat=origin.clone().add(new T.Vector3(0,0,key==='mod'?.004:.002)),stow=seat.clone().add(new T.Vector3(0,0,.020));plug.position.copy(stow);
  connects[key]={plug,seat,stow,tail,tangent};mark(plug,{type:'connect',name:key});mark(find(anchor),{type:'connect',name:key});
 }
 // Authored limit indicator stays passive: its actual switching behavior is not validated.
 find('Limit_indicator');
 const cableMat=new T.MeshStandardMaterial({color:0x343130,roughness:.82});
 const fiberMat=new T.MeshStandardMaterial({color:0xc2a76a,roughness:.62});
 const cables={};
 function route(key){const mesh=new T.Mesh(new T.BufferGeometry(),key==='fiber'?fiberMat:cableMat);mesh.name='Authored_virtual_route_'+key;root.add(mesh);cables[key]=mesh}
 for(const key of ['electrical','fiber','dc','mod'])route(key);
 // Route along an explicit elevated slack spline. Rendered route is illustrative, not
 // a bending/stress model or thread-torque verification.
 const lengths={};
 const setCable=(key,pts,r,target=null)=>{
  let curve;
  if(target===null)curve=new T.CatmullRomCurve3(pts,false,'centripetal');
  else{
   let lo=0,hi=.16;for(let i=0;i<24;i++){const m=(lo+hi)/2;curve=new T.CatmullRomCurve3(pts(m),false,'centripetal');if(curve.getLength()<target)lo=m;else hi=m}
   curve=new T.CatmullRomCurve3(pts((lo+hi)/2),false,'centripetal');if(Math.abs(curve.getLength()-target)>.0001)throw Error('Authored cable length cannot be satisfied: '+key);
  }
  const g=new T.TubeGeometry(curve,88,r,8,false);
  lengths[key]=curve.getLength();cables[key].geometry.dispose();cables[key].geometry=g;
 };
 let previous=null;
 function update(s){
  const sig=JSON.stringify([s.connections,s.knob,s.mode,s.limit_mA,s.hold,s.mod_mV]);if(sig===previous)return;previous=sig;
  for(const [key,item] of Object.entries(connects))item.plug.position.copy(s.connections[key]?item.seat:item.stow);
  knobPivot.rotation.y=((s.knob===null?-12:s.knob*2.7)-135)*Math.PI/180;
  const dx={CW:.007,TRIG:0,MOD:-.007}[s.mode];modeParts.forEach((o,i)=>o.position.copy(modeOrigins[i]).add(new T.Vector3(dx,0,0)));
  dial.rotation.z=-(s.limit_mA-200)/1000*Math.PI*1.5;
  
  root.updateMatrixWorld(true);
  const a=local(find('CaptiveTail')),b=local(find('CaptiveTangent')),e=connects.electrical;
  // Preserve original 394 mm electrical and 170 mm fiber teaching centerlines through seating.
  const et=local(e.tail),eg=local(e.tangent),cx=Math.min(et.x-.058,a.x-.117),hz=Math.min(a.z-.03,-.068),uz=Math.max(et.z+.024,.097),v=(x,y,z)=>new T.Vector3(x,y,z);
  setCable('electrical',p=>[a,b,v(a.x-.02,.003,hz),v(cx+.009-p,.002,hz),v(cx-p,.002,-.019),v(cx-p,.002,uz-.014),v(cx+.019-p,.003,uz),eg,et],.0016,.394);
  const f=connects.source,g=connects.receiver,ft=local(f.tail),fg=local(f.tangent),gt=local(g.tail),gg=local(g.tangent),mz=Math.max(ft.z,gt.z)+.03;
  setCable('fiber',p=>[ft,fg,v(ft.x+.012,.005,mz+p),v((ft.x+gt.x)/2,.003,mz+.012+p),v(gt.x-.012,.005,mz+p),gg,gt],.00135,.17);
  for(const [i,key] of ['dc','mod'].entries()){
   const d=connects[key];setCable(key,[local(d.tail),local(d.tangent),new T.Vector3(-.16+i*.015,.008,.105),new T.Vector3(-.19+i*.014,.004,.072)],.0015);
  }
 }
 function pick(raycaster){for(const hit of raycaster.intersectObject(root,true)){let o=hit.object,visible=true;for(let p=o;p;p=p.parent)if(!p.visible)visible=false;if(!visible)continue;if(o.userData.control)return o.userData.control;else return null}return null}
 return Object.freeze({root,update,pick,cableLengths:()=>Object.freeze({...lengths}),anchors:Object.freeze(Object.fromEntries(Object.entries(connects).map(([k,v])=>[k,[...v.seat.toArray()]]))),dispose:()=>{root.traverse(o=>{if(o.isMesh){o.geometry?.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material?.dispose()}})}});
}
