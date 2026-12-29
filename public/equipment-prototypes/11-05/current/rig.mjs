// Exact November donor GLB. Only source-named pose, key, cable and LCD changes.
export const SOURCE_SHA='41916fac0a83ae24f4591b6e09e3def6d8541bb70aa18ed3f20192bcac2e7d33';
const nodeKeys={Key_Lambda:'lambda',Key_Delta:'delta',Key_Backlight:'backlight',Key_Up:'up',Key_Down:'down',Key_Left:'left',Key_Right:'right',Key_OK:'ok',Power_slider:'power',Plug_DB9:'db9',Port_DB9:'db9',Plug_Fiber:'fiber',Port_Fiber:'fiber',BTS_DarkShield:'cover'};
export function nodeAction(object,root){
 let action=null;for(let o=object;o;o=o.parent){if(!o.visible)return null;if(o===root)return action;if(!action&&nodeKeys[o.name])action=nodeKeys[o.name]}return null
}
export async function loadRig(T,buffer){
 const v=new DataView(buffer);if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength)throw Error('Invalid donor GLB');
 if(!globalThis.crypto?.subtle)throw Error('Secure model integrity check unavailable.');
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),n=>n.toString(16).padStart(2,'0')).join('');
 if(sha!==SOURCE_SHA)throw Error('Donor GLB hash mismatch.');
 const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),start=20+n+8;
 if(j.nodes.length!==228||j.meshes.length!==200||j.materials.length!==14||j.extensionsUsed?.length)throw Error('Unexpected donor layout.');
 const attr=id=>{const a=j.accessors[id],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];if(!C||!N||b.byteStride)throw Error('Unexpected donor accessor');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(c[0],c[1],c[2]),metalness:p.metallicFactor,roughness:p.roughnessFactor,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 // Source fixture and plinth are teaching aids rather than manufacturer hardware; neutral theme only.
 materials[11].color.set('#665e51');materials[13].color.set('#777168');
 const nodes=j.nodes.map(d=>{
 let o=new T.Group();if(d.mesh!==undefined){const p=j.meshes[d.mesh].primitives;if(p.length!==1)throw Error('Unexpected donor mesh');const q=p[0],g=new T.BufferGeometry();for(const [k,a] of Object.entries(q.attributes))g.setAttribute({POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k],attr(a));if(q.indices!==undefined)g.setIndex(attr(q.indices));o=new T.Mesh(g,materials[q.material]);}
 o.name=d.name;if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);return o});
 j.nodes.forEach((d,i)=>d.children?.forEach(k=>nodes[i].add(nodes[k])));
 const root=new T.Group();root.name='11-05';j.scenes[j.scene].nodes.forEach(i=>root.add(nodes[i]));root.updateMatrixWorld(true);
 const named=Object.fromEntries(nodes.map(o=>[o.name,o]));const required=[...Object.keys(nodeKeys).filter(k=>k!=='BTS_DarkShield'),'Screen_TL','Screen_TR','Screen_BL','Screen_BR','Pose_Seated_DB9','Pose_Seated_Fiber','CableTail_DB9','CableTail_Fiber','CableTangent_DB9','CableTangent_Fiber','DB9_Coil_Outlet','DB9_Coil_Tangent','Fictional_Fiber_Origin','Fictional_Fiber_Tangent','Analog_SMA_OUT_electrical','Disconnected_DB9_Cord','Disconnected_Fiber_Cord','DB9_Way_00','DB9_Way_01','DB9_Way_02','Fiber_Way_00','Fiber_Way_01','Fiber_Way_02'];
 for(const k of required)if(!named[k])throw Error('Missing source node '+k);
 const local=o=>root.worldToLocal(o.getWorldPosition(new T.Vector3()));
 const plugs={};for(const k of ['DB9','Fiber']){
 const p=named['Plug_'+k],goal=p.parent.worldToLocal(named['Pose_Seated_'+k].getWorldPosition(new T.Vector3()));plugs[k]={p,stow:p.position.clone(),goal};
 }
 const cap=new T.Group();cap.name='BTS_DarkShield';const cylinder=new T.Mesh(new T.CylinderGeometry(.0068,.0068,.011,32),new T.MeshStandardMaterial({color:'#24221e',roughness:.85}));cylinder.rotation.x=Math.PI/2;cap.add(cylinder);
 const grip=new T.Mesh(new T.CylinderGeometry(.0075,.0075,.002,32),new T.MeshStandardMaterial({color:'#524d43',roughness:.9}));grip.position.z=.0055;grip.rotation.x=Math.PI/2;cap.add(grip);
 cap.position.copy(local(named.Port_Fiber)).add(new T.Vector3(0,0,.007));root.add(cap);cap.visible=false;
 const screen=document.createElement('canvas');screen.width=640;screen.height=480;
 const tex=new T.CanvasTexture(screen);tex.colorSpace=T.SRGBColorSpace;
 const corners=['Screen_TL','Screen_BL','Screen_BR','Screen_TR'].map(k=>{const p=local(named[k]);p.y+=.00022;return p.toArray()});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(corners.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,1,0,0,1,0,1,1],2));g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();const lcd=new T.Mesh(g,new T.MeshBasicMaterial({map:tex,toneMapped:false,side:T.DoubleSide}));lcd.name='BTS_LiveLCD';root.add(lcd);
 const rig={T,root,named,local,plugs,cap,screen,tex,lcd,cables:{},lengths:{},lastPose:'',sliderHome:named.Power_slider.position.clone()};
 named.Disconnected_DB9_Cord.visible=false;named.Disconnected_Fiber_Cord.visible=false;
 return rig
}
function route(rig,key,length){
 const {T,root,named,local}=rig,prefix=key==='DB9'?'DB9':'Fiber';
 const start=local(named[key==='DB9'?'DB9_Coil_Outlet':'Fictional_Fiber_Origin']),a=local(named[key==='DB9'?'DB9_Coil_Tangent':'Fictional_Fiber_Tangent']),end=local(named['CableTail_'+key]),b=local(named['CableTangent_'+key]);
 const ways=[0,1,2].map(i=>local(named[prefix+'_Way_0'+i])),axis=b.clone().sub(a),d=axis.lengthSq();
 const base=ways.map(w=>a.clone().addScaledVector(axis,Math.max(0,Math.min(1,w.clone().sub(a).dot(axis)/d))));
 const curve=f=>new T.CatmullRomCurve3([start,a,...ways.map((w,i)=>{const q=base[i].clone().lerp(w,f);q.y=w.y;return q}),b,end],false,'centripetal');
 let lo=0,hi=2;while(curve(hi).getLength()<length&&hi<8)hi*=1.5;
 for(let i=0;i<26;i++){const m=(lo+hi)/2;if(curve(m).getLength()<length)lo=m;else hi=m}
 const c=curve((lo+hi)/2);if(Math.abs(c.getLength()-length)>.0001)throw Error('Donor cable length cannot be maintained.');
 const g=new T.TubeGeometry(c,72,key==='DB9'?.0018:.0012,8,false);
 if(rig.cables[key]){rig.cables[key].geometry.dispose();rig.cables[key].geometry=g}else{const m=new T.Mesh(g,new T.MeshStandardMaterial({color:key==='DB9'?'#242421':'#bb7936',roughness:.83}));m.name='LiveCord_'+key;root.add(m);rig.cables[key]=m}
 rig.lengths[key]=c.getLength()
}
export function updateRig(rig,s){
 const id=[s.db9,s.fiber,s.cover,s.power].join(':');if(id===rig.lastPose)return;rig.lastPose=id;
 rig.plugs.DB9.p.position.copy(s.db9?rig.plugs.DB9.goal:rig.plugs.DB9.stow);
 rig.plugs.Fiber.p.position.copy(s.fiber?rig.plugs.Fiber.goal:rig.plugs.Fiber.stow);
 rig.cap.visible=s.cover;rig.named.Power_slider.position.copy(rig.sliderHome);if(s.power)rig.named.Power_slider.position.z+=.004; // approximate travel, donor control visual only
 rig.root.updateMatrixWorld(true);route(rig,'DB9',.16284142357632112);route(rig,'Fiber',.10618331073812094);
}
export function drawLCD(rig,s,r,menu){
 const c=rig.screen.getContext('2d');c.fillStyle=s.power?(s.backlight?'#ded9b4':'#898673'):'#52564a';c.fillRect(0,0,640,480);
 if(s.power){c.fillStyle='#242923';c.font='bold 27px monospace';c.fillText('PM100D / VIRTUAL',18,36);c.font='23px monospace';c.fillText((s.db9?'S120C':'NO SENSOR')+'    '+s.lambda+' nm',18,69);
 c.strokeStyle='#353a2e';c.strokeRect(14,85,612,174);c.font='25px monospace';c.fillText(s.relative?'RELATIVE':'OPTICAL POWER',28,118);c.font='bold 58px monospace';c.fillText(r.valid?(r.value===null?'—':Number(r.value.toPrecision(5))+' '+r.unit):'—',28,190,580);
 c.font='20px monospace';c.fillText(r.status,28,228,580);if(r.valid){c.strokeRect(28,240,580,10);c.fillRect(28,240,580*Math.min(1,r.rangeFraction),10)}
 const options=menu.options;for(let i=0;i<options.length;i++){const x=14+(i%4)*153,y=289+Math.floor(i/4)*60;if(i===menu.focus){c.fillStyle='#35382b';c.fillRect(x,y,148,54);c.fillStyle='#f4efd4'}else{c.strokeStyle='#565747';c.strokeRect(x,y,148,54);c.fillStyle='#303429'}c.font='20px monospace';c.fillText(String(options[i]),x+7,y+33,134)}
 c.fillStyle='#303429';c.font='19px monospace';c.fillText('Authored response / no calibration',18,454)}
 rig.tex.needsUpdate=true
}
