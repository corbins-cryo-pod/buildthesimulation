import {ORIGINAL,PIVOT,LIMIT,AOI,SAMPLE,fetchExact,verifyBytes} from './identity.mjs';
import {reflection,straight} from './state.mjs';
export const SOURCE=ORIGINAL.geometry;
const D=Math.PI/180,need=(x,m)=>{if(!x)throw Error(m)};
/** Exact original GLB topology and embedded authored nameplate, not a replacement model. */
export async function decodeOriginal(T,buffer,{bitmapFactory=typeof createImageBitmap==='function'?b=>globalThis.createImageBitmap(b):null}={}){
 await verifyBytes(buffer,SOURCE);
 const v=new DataView(buffer);need(v.getUint32(0,true)===0x46546c67&&v.getUint32(4,true)===2&&v.getUint32(8,true)===buffer.byteLength&&v.getUint32(16,true)===0x4e4f534a,'Original GLB structure invalid.');
 const n=v.getUint32(12,true),j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n))),start=20+n+8;
 need(v.getUint32(20+n+4,true)===0x004e4942&&j.nodes.length===11&&j.meshes.length===11&&j.materials.length===11&&j.images.length===2&&j.textures.length===2&&j.buffers.length===1&&!j.extensionsUsed?.length&&!j.animations?.length,'Original GLB topology invalid.');
 const textures=[];
 for(const t of j.textures){
  const image=j.images[t.source],b=j.bufferViews[image.bufferView];need(image.mimeType==='image/png'&&b.buffer===0,'Unexpected original texture.');
  if(bitmapFactory){
   const map=new T.Texture(await bitmapFactory(new Blob([new Uint8Array(buffer,start+(b.byteOffset||0),b.byteLength)],{type:image.mimeType})));
   map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;textures.push(map);
  }else textures.push(null);
 }
 const materials=j.materials.map(m=>{const p=m.pbrMetallicRoughness,c=p.baseColorFactor;return new T.MeshStandardMaterial({name:m.name,color:new T.Color(...c.slice(0,3)),metalness:p.metallicFactor,roughness:p.roughnessFactor,map:p.baseColorTexture?textures[p.baseColorTexture.index]:null,side:m.doubleSided?T.DoubleSide:T.FrontSide})});
 const attr=i=>{const a=j.accessors[i],b=j.bufferViews[a.bufferView],C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:null,N={VEC3:3,VEC2:2,SCALAR:1}[a.type];need(C&&N&&b.buffer===0&&!b.byteStride&&!a.sparse&&!a.normalized,'Unexpected donor accessor.');return new T.BufferAttribute(new C(buffer,start+(b.byteOffset||0)+(a.byteOffset||0),a.count*N),N)};
 let draws=0,triangles=0;
 const nodes=j.nodes.map(d=>{
  const o=new T.Group();o.name=d.name;need(d.mesh!==undefined&&!d.children?.length,'Expected flat named donor mesh.');
  if(d.translation)o.position.fromArray(d.translation);if(d.rotation)o.quaternion.fromArray(d.rotation);if(d.scale)o.scale.fromArray(d.scale);if(d.matrix)o.applyMatrix4(new T.Matrix4().fromArray(d.matrix));
  for(const [i,p]of j.meshes[d.mesh].primitives.entries()){
   need(p.mode===undefined||p.mode===4,'Unexpected donor primitive.');
   const g=new T.BufferGeometry();for(const [k,a]of Object.entries(p.attributes)){const label={POSITION:'position',NORMAL:'normal',TEXCOORD_0:'uv'}[k];need(label,'Unexpected donor attribute.');g.setAttribute(label,attr(a))}
   need(p.indices!==undefined,'Expected indexed donor primitive.');g.setIndex(attr(p.indices));g.computeBoundingBox();g.computeBoundingSphere();
   const mesh=new T.Mesh(g,materials[p.material]);mesh.name=d.name+'__source_'+i;mesh.userData.original=true;o.add(mesh);draws++;triangles+=g.index.count/3;
  }return o;
 });
 need(draws===36&&triangles===6662,'Exact original indexed topology mismatch.');
 const root=new T.Group();root.name='Woollam_alpha-SE_05-04';for(const i of j.scenes[j.scene].nodes)root.add(nodes[i]);root.updateMatrixWorld(true);
 root.userData.original={nodes:nodes.length,draws,triangles,materials:materials.length,embeddedTexturesDecoded:!!bitmapFactory};return root;
}
export async function loadOriginal(T,fetcher=fetch,options){return decodeOriginal(T,await fetchExact(SOURCE,fetcher),options)}
export function createRig(T,root,{canvasFactory=typeof document==='undefined'?null:()=>document.createElement('canvas')}={}){
 const exactNames=['frame','support_column','stage','sample','source_arm','source_indexer','detector_arm','detector_indexer','power','vacuum','fittings'];
 const find=name=>{const rows=root.children.filter(o=>o.name===name);need(rows.length===1,'Missing or ambiguous original node '+name);return rows[0]};
 exactNames.forEach(find);root.updateMatrixWorld(true);
 const nodes=Object.fromEntries(exactNames.map(k=>[k,find(k)])),box=o=>new T.Box3().setFromObject(o),donorBounds=box(root),size=donorBounds.getSize(new T.Vector3());
 need(Math.abs(size.x-.480)<.001&&Math.abs(size.y-.300)<.001&&Math.abs(size.z-.31051)<.001,'Original metric envelope mismatch.');
 const stage=nodes.stage,sample=nodes.sample,stageStart=stage.position.clone();
 const localSampleBox=box(sample),sampleTop=localSampleBox.max.y,sampleBottom=localSampleBox.min.y;
 need(Math.abs(sampleTop-PIVOT[1])<1e-7&&Math.abs(sampleTop-sampleBottom-.0023)<1e-7,'Original sample datum mismatch.');
 const starts={source:nodes.source_arm.quaternion.clone(),detector:nodes.detector_arm.quaternion.clone(),source_indexer:nodes.source_indexer.position.clone(),detector_indexer:nodes.detector_indexer.position.clone()};
 for(const side of ['source','detector'])need(nodes[side+'_arm'].position.distanceTo(new T.Vector3(...PIVOT))<1e-8,'Original pivot mismatch.');
 const mat=(color,metalness=.2,roughness=.4)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const dark=mat(0x252523,.12,.58),edge=mat(0x454440,.32,.38),silver=mat(0xa4a29a,.53,.33),steel=mat(0x7a7974,.65,.29),brass=mat(0xb9a57f,.5,.37),inset=mat(0x181817,.13,.55);
 const add=(o,name,g,m,pos=[0,0,0])=>{const mesh=new T.Mesh(g,m);mesh.name='Authored_'+name;mesh.position.fromArray(pos);o.add(mesh);return mesh};
 const cube=(o,name,sz,pos,m)=>add(o,name,new T.BoxGeometry(...sz),m,pos);
 const cylinder=(o,name,r,h,pos,m,n=40,axis='z')=>{const mesh=add(o,name,new T.CylinderGeometry(r,r,h,n),m,pos);if(axis==='z')mesh.rotation.x=Math.PI/2;return mesh};
 const mark=(o,k)=>{o.traverse(n=>{if(n.isMesh)n.userData.alphaControl=k})};
 function knurls(o,name,r,z,h,count,kind){
  const geom=new T.BoxGeometry(.0017,.0020,h),m=new T.InstancedMesh(geom,edge,count),obj=new T.Object3D();m.name='Authored_'+name;
  for(let i=0;i<count;i++){const a=i*2*Math.PI/count;obj.position.set(r*Math.cos(a),r*Math.sin(a),z);obj.rotation.set(0,0,a);obj.updateMatrix();m.setMatrixAt(i,obj.matrix)}
  m.instanceMatrix.needsUpdate=true;m.computeBoundingBox();m.computeBoundingSphere();o.add(m);if(kind)mark(m,kind);return m;
 }
 function screw(o,name,x,y,z,back=false){
  cylinder(o,name,.0028,.0015,[x,y,z],steel,20);
  cube(o,name+'_slot',[.0032,.00055,.00035],[x,y,z+(back?-.00085:.00085)],inset);
 }
 function plaque(o,name,label,width,height,pos,{back=false,base='#292925',ink='#e6d8b8'}={}){
  if(!canvasFactory)return null;
  const c=canvasFactory();c.width=1024;c.height=Math.max(96,Math.round(1024*height/width));const ctx=c.getContext('2d');need(ctx,'Authored legend texture unavailable.');
  ctx.fillStyle=base;ctx.fillRect(0,0,c.width,c.height);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(c.height*.54)+'px sans-serif';ctx.fillStyle=ink;ctx.fillText(label,c.width/2,c.height/2,c.width*.93);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const mesh=add(o,name,new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:tex}),pos);if(back)mesh.rotation.y=Math.PI;return mesh;
 }
 const anchors={};
 // Existing source housing intact. Authored exterior cover seams, fasteners and
 // support grips reference the documented components and richer historical comparator.
 for(const [side,sign]of [['source',-1],['detector',1]]){
  const arm=nodes[side+'_arm'],indexer=nodes[side+'_indexer'];
  for(const dx of [-.050,.050])for(const y of [-.029,.029])screw(arm,side+'_cover_screw_'+dx+'_'+y,sign*.153+dx,y,.0531);
  for(const y of [-.037,.037])cube(arm,side+'_seam_'+y,[.112,.0011,.001],[sign*.153,y,.0529],edge);
  for(const dx of [-.059,.059])cube(arm,side+'_side_seam_'+dx,[.001,.071,.001],[sign*.153+dx,0,.0529],edge);
  const gripRoot=new T.Group();gripRoot.name='Authored_'+side+'_support_knob';gripRoot.position.set(sign*.176,-.013,.066);arm.add(gripRoot);
  cylinder(gripRoot,side+'_support_shaft',.009,.018,[0,0,-.011],steel);
  cylinder(gripRoot,side+'_support_grip',.015,.024,[0,0,.007],dark);knurls(gripRoot,side+'_support_knurl',.0153,.007,.021,46,side+'-support');
  cylinder(gripRoot,side+'_support_end',.010,.001,[0,0,.0195],silver);mark(gripRoot,side+'-support');
  cylinder(indexer,side+'_pin_collar',.0105,.004,[0,0,.009],steel);
  knurls(indexer,side+'_pin_knurl',.0122,.021,.014,38,side+'-indexer');mark(indexer,side+'-indexer');
  plaque(arm,side+'_name',side==='source'?'SOURCE':'DETECTOR',.071,.015,[sign*.145,.024,.0539]);
  anchors[side+'-support']=gripRoot;anchors[side+'-indexer']=indexer;
  // Nominal engraved marker locations derived from original authored marker coordinates.
  for(const a of AOI){
   const f=(90-a)*D,x=sign*.188*Math.cos(f),y=.089+.188*Math.sin(f);
   plaque(nodes.frame,side+'_detent_'+a,String(a)+'°',.021,.008,[x,y+.0055,-.0635],{base:'#747772',ink:'#f4eedf'});
  }
  const collar=add(arm,side+'_optical_collar',new T.TorusGeometry(.011,.0011,10,42),steel,[sign*.055,0,0]);collar.rotation.y=Math.PI/2;
  if(canvasFactory){
   // Supplemental authored fixed plate outside the arm cover, matching the legacy
   // four nominal detents without pretending its position is surveyed.
   const c=canvasFactory();c.width=320;c.height=600;const ctx=c.getContext('2d');need(ctx,'Detent legend unavailable.');
   ctx.fillStyle='#6a6b66';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#ece8dc';ctx.font='bold 62px sans-serif';ctx.textAlign='center';
   [65,70,75,90].forEach((a,i)=>{const y=105+i*128;ctx.fillText(a+'°',160,y);ctx.fillRect(31,y+18,258,3)});
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;
   add(nodes.frame,side+'_fixed_detent_legend',new T.PlaneGeometry(.032,.060),new T.MeshBasicMaterial({map:tex}),[sign*.220,.170,-.0636]);
  }
 }
 // Additional readable authored nameplate, original embedded texture untouched.
 plaque(nodes.frame,'model_nameplate','J.A. WOOLLAM  /  alpha-SE',.145,.018,[.073,.267,-.0639]);
 plaque(nodes.frame,'front_legibility_overlay','J.A. WOOLLAM  /  alpha-SE  ·  SPECTROSCOPIC ELLIPSOMETER',.280,.012,[0,.039,.1562]);
 plaque(nodes.frame,'power_legend','POWER',.036,.008,[-.130,.267,-.0639]);
 // Rear original inferred connector positions, source-backed port types only.
 plaque(nodes.frame,'rear_usb','USB',.025,.010,[.096,.119,-.156],{back:true});
 plaque(nodes.frame,'rear_power','POWER',.043,.010,[.039,.128,-.156],{back:true});
 for(const x of [-.002,.124])for(const y of [.065,.137])screw(nodes.frame,'rear_service_'+x+'_'+y,x,y,-.1563,true);
 for(const x of [-.027,.027])cube(nodes.support_column,'stage_guide_'+x,[.007,.042,.008],[x,.105,-.022],steel);
 for(const x of [-.028,.028]){
  const screwRoot=new T.Group();screwRoot.name='Authored_captive_thumb_'+x;screwRoot.position.set(x,.120,-.0085);nodes.support_column.add(screwRoot);
  cylinder(screwRoot,'thumb_head_'+x,.006,.003,[0,0,.001],steel,30);knurls(screwRoot,'thumb_grip_'+x,.0061,.001,.003,26,null);
 }
 for(const x of [-.052,.052])for(const z of [-.036,.036])cylinder(stage,'captive_chuck_'+x+'_'+z,.0042,.002,[x,.090,z],steel,24,'y');
 // The source disc floats 0.7 mm above its dark inner surface. Three authored
 // support witnesses close precisely this nominal gap; not OEM chuck internals.
 for(let i=0;i<3;i++){const a=i*2*Math.PI/3;cylinder(stage,'nominal_support_witness_'+i,.003,.0007,[.033*Math.cos(a),.08635,.033*Math.sin(a)],dark,20,'y')}
 mark(stage,'stage');mark(sample,'sample');mark(nodes.power,'power');mark(nodes.vacuum,'vacuum');
 const vacuumIndicator=cylinder(nodes.vacuum,'vacuum_state_witness',.004,.001,[.012,.014,.017],brass,24);mark(vacuumIndicator,'vacuum');
 plaque(root,'vacuum_legend','VACUUM',.043,.009,[.164,.050,.154]);
 // Exactly one original source body transported; external authored teaching tray and
 // held position are explicitly outside nominal OEM envelope.
 const tray=new T.Group();tray.name='Authored_teaching_tray';tray.position.set(-.130,.005,.220);root.add(tray);
 mark(cube(tray,'tray_base',[.102,.008,.102],[0,.002,0],dark),'tray');
 for(const [x,z,sx,sz]of [[-.050,0,.003,.102],[.050,0,.003,.102],[0,-.050,.102,.003],[0,.050,.102,.003]])mark(cube(tray,'tray_edge_'+x+'_'+z,[sx,.005,sz],[x,.008,z],edge),'tray');
 plaque(tray,'tray_caption','REFERENCE  R0',.078,.009,[0,.007,.052]);
 anchors.stage=stage;anchors.sample=sample;anchors.tray=tray;anchors.power=nodes.power;anchors.vacuum=nodes.vacuum;
 const beamGeo=new T.BufferGeometry(),beamMat=new T.LineBasicMaterial({color:0xc89e4d,transparent:true,opacity:.95,depthTest:true});
 const beam=new T.Line(beamGeo,beamMat);beam.name='Authored_nominal_optical_path';root.add(beam);beam.visible=false;
 function point(side){return nodes[side+'_arm'].localToWorld(new T.Vector3(side==='source'?-.056:.056,0,0))}
 function project(s){
  for(const [side,sign]of [['source',-1],['detector',1]]){
   nodes[side+'_arm'].quaternion.copy(starts[side]).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),sign*(90-s[side])*D));
   nodes[side+'_indexer'].position.copy(starts[side+'_indexer']);if(s[side+'Pulled'])nodes[side+'_indexer'].position.z+=LIMIT.indexerTravelM;
  }
  stage.position.copy(stageStart);if(s.stage==='parked')stage.position.y+=LIMIT.parkM;
  if(s.custody==='seated'){if(sample.parent!==stage)stage.add(sample);sample.position.set(0,0,0)}
  else{
   if(sample.parent!==root)root.add(sample);
   sample.position.fromArray(s.custody==='tray'?[-.130,.011-sampleBottom,.220]:[-.045,.145-sampleBottom,.217]);
  }
  sample.quaternion.identity();
  nodes.power.traverse(o=>{if(o.isMesh&&o.material.name==='green'){o.material.color.set(s.power?0x43834b:0x283b31);o.material.emissive.set(s.power?0x698e54:0x151a14);o.material.emissiveIntensity=s.power?.45:0}});
  vacuumIndicator.material.emissive.set(s.vacuum?0xc8a35f:0x221d16);vacuumIndicator.material.emissiveIntensity=s.vacuum?.3:0;
  root.updateMatrixWorld(true);beam.visible=reflection(s)||straight(s);
  if(beam.visible){
   const a=root.worldToLocal(point('source')),b=root.worldToLocal(point('detector')),mid=new T.Vector3(...PIVOT);
   const next=[a,...(straight(s)?[]:[mid]),b];beam.geometry.setAttribute('position',new T.Float32BufferAttribute(next.flatMap(x=>x.toArray()),3));beam.geometry.computeBoundingSphere();
  }
 }
 function inspect(s){
  root.updateMatrixWorld(true);const b=box(sample),pivot=new T.Vector3(...PIVOT).applyMatrix4(root.matrixWorld);
  const ap=point('source'),dp=point('detector'),toAngle=p=>Math.acos(Math.min(1,Math.max(-1,p.clone().sub(pivot).normalize().dot(new T.Vector3(0,1,0).transformDirection(root.matrixWorld)))))/D;
  return {sourceSHA256:SOURCE.sha256,sourceTopology:root.userData.original,rootScale:root.scale.toArray(),nominalDonorEnvelopeM:size.toArray(),pivotM:PIVOT.slice(),actualSourceAngleDeg:toAngle(ap),actualDetectorAngleDeg:toAngle(dp),
   sourceApertureWorldM:ap.toArray(),detectorApertureWorldM:dp.toArray(),sourceIndexerM:nodes.source_indexer.position.toArray(),detectorIndexerM:nodes.detector_indexer.position.toArray(),
   stageYPositionM:stage.position.y,sampleId:SAMPLE.id,sampleParent:sample.parent.name,sampleCenterWorldM:b.getCenter(new T.Vector3()).toArray(),sampleTopM:b.max.y,
   beamVisible:beam.visible,reflectionPath:reflection(s),straightThroughInspection:straight(s),fullInstalledClearance:false,authoredTray:true};
 }
 function hit(ray){
  const hits=ray.intersectObject(root,true).filter(h=>{if(!h.object.isMesh)return false;for(let x=h.object;x;x=x.parent){if(!x.visible)return false;if(x===root)return true}return false});
  const h=hits[0];return h?{name:h.object.name,kind:h.object.userData.alphaControl??null,distance:h.distance}:null;
 }
 function anchorPoints(){
  root.updateMatrixWorld(true);const rows=Object.fromEntries(Object.entries(anchors).map(([k,o])=>[k,o.getWorldPosition(new T.Vector3())]));
  rows.stage=stage.localToWorld(new T.Vector3(0,.089,0));const sb=box(sample);rows.sample=sb.getCenter(new T.Vector3());rows.sample.y=sb.max.y;
  rows.tray=tray.localToWorld(new T.Vector3(0,.008,.048));
  rows.power=nodes.power.localToWorld(new T.Vector3(0,0,.010));rows.vacuum=nodes.vacuum.localToWorld(new T.Vector3(0,0,.025));
  for(const side of ['source','detector']){rows[side+'-support']=anchors[side+'-support'].localToWorld(new T.Vector3(0,0,.0195));rows[side+'-indexer']=anchors[side+'-indexer'].localToWorld(new T.Vector3(0,0,.029))}
  return rows;
 }
 return Object.freeze({root,project,inspect,hit,anchorPoints,sample,sourceModelBounds:donorBounds});
}
export function command(kind,s,{angle=70}={}){
 if(!s)return null;
 switch(kind){
 case 'sample':return {type:s.custody==='tray'?'pick':s.custody==='seated'?'lift':'return'};
 case 'tray':return {type:s.custody==='held'?'return':'pick'};
 case 'stage':return {type:'seat'};
 case 'power':return {type:'power',on:!s.power};
 case 'vacuum':return {type:'vacuum',on:!s.vacuum};
 case 'source-indexer':case 'detector-indexer':{const side=kind.split('-')[0];return {type:s[side+'Pulled']?'release':'pull',side}}
 case 'source-support':case 'detector-support':return {type:'index',side:kind.split('-')[0],angle};
 default:return null;
 }
}
