// Visual-only source geometry revision of the 4523D right control panel.
// The frozen donor packs six 11mm diameter caps into one material mesh.
// Original editable-source export matched all 552 triangles (92 per cap)
// uniquely, max vertex residual 0.002634µm, exact tessellation.
// Original mesh data and geometry remain owned by caller; no coplanar cap
// overlay and no new faux heater values.
import {faceLabel} from './label-texture.mjs';
import {panelOf} from './device.mjs';
const roles=[
 {name:'setup',label:['SET','UP'],surface:'Right_SETUP',type:'unsupported',indicator:'unmodeled',notice:'SET UP applies bond force in the real instrument. Force calibration is not modeled.'},
 {name:'test',label:['TEST'],surface:'Right_TEST',type:'unsupported',indicator:'unmodeled',notice:'TEST activates the real ultrasonic generator. Ultrasonic diagnostics and calibration are not modeled.'},
 {name:'panelReset',label:['RESET'],surface:'Right_RESET',type:'panelReset'},
 {name:'areaLight',label:['LIGHT'],surface:'Right_LIGHT',type:'areaLight'},
 {name:'loadClamp',label:['CLAMP','OPEN'],surface:'Right_CLAMP_OPEN',type:'loadClamp',indicator:'clampOpen'},
 {name:'highReset',label:['HIGH','RESET'],surface:'Right_HIGH_RESET',type:'resetHeight',indicator:'resetHigh'}
];
const centers=[
 [.01000000536441803,.009000003337860107,.0025000013411045074],
 [.025000005960464478,.009000003337860107,.0025000013411045074],
 [.03999999165534973,.009000003337860107,.0025000013411045074],
 [.01000000536441803,-.00599999725818634,.0025000013411045074],
 [.025000005960464478,-.00599999725818634,.0025000013411045074],
 [.03999999165534973,-.00599999725818634,.0025000013411045074]
];
const ACTIVE=new WeakSet();
export const SOURCE_CAP_FNV='4525a5c1',CAP_TRIANGLES=92,CAP_TOTAL=552,CAP_DIAMETER_M=.011;
export const RIGHT_PANEL_ROLES=roles.map((r,i)=>({name:r.name,surface:r.surface,centerM:[centers[i][0],centers[i][1],.004],type:r.type}));
const raw=o=>o.userData?.name??o.name;
function unique(root,name){const a=[];root.traverse(o=>{if(raw(o)===name)a.push(o);});if(a.length!==1)throw Error('Missing or ambiguous original panel part: '+name);return a[0];}
function signature(indices){let v=2166136261;for(const x of indices)v=Math.imul(v^x,16777619)>>>0;return v.toString(16).padStart(8,'0');}
function capGeometry(T,packed,center,start){
 const g=packed.geometry,src=g.index.array.subarray(start*3,(start+CAP_TRIANGLES)*3),mapped=new src.constructor(src.length),uniqueIds=[],lookup=new Map();
 for(const [i,k] of src.entries()){if(!lookup.has(k)){lookup.set(k,uniqueIds.length);uniqueIds.push(k);}mapped[i]=lookup.get(k);}
 const out=new T.BufferGeometry();
 for(const [name,a] of Object.entries(g.attributes)){
  if(name==='uv')continue;
  const arr=new a.array.constructor(uniqueIds.length*a.itemSize);
  uniqueIds.forEach((k,i)=>arr.set(a.array.subarray(k*a.itemSize,(k+1)*a.itemSize),i*a.itemSize));out.setAttribute(name,new T.BufferAttribute(arr,a.itemSize,a.normalized));
 }
 const uv=new Float32Array(uniqueIds.length*2),p=new T.Vector3();
 for(const [j,k] of uniqueIds.entries()){p.fromBufferAttribute(g.attributes.position,k).applyMatrix4(packed.matrix);uv[j*2]=.5+(p.x-center[0])/CAP_DIAMETER_M;uv[j*2+1]=.5+(p.y-center[1])/CAP_DIAMETER_M;}
 out.setAttribute('uv',new T.BufferAttribute(uv,2));out.setIndex(new T.BufferAttribute(mapped,1));out.computeBoundingBox();out.computeBoundingSphere();return out;
}
function displayGeometry(T,mesh){
 const g=mesh.geometry.clone(),p=g.attributes.position,b=new T.Box3().setFromBufferAttribute(p),uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[2*i]=(p.getX(i)-b.min.x)/(b.max.x-b.min.x);uv[2*i+1]=(p.getY(i)-b.min.y)/(b.max.y-b.min.y);}
 g.setAttribute('uv',new T.BufferAttribute(uv,2));return g;
}
export function rightPanel(T,parent,register){
 if(ACTIVE.has(parent))throw Error('This exact right panel already has a live visual binding.');
 const packed=unique(parent,'Temperature_Panel • Gray keycaps'),display=unique(parent,'Heater dark display');
 if(!packed.isMesh||packed.parent!==parent||packed.geometry.index.count!==CAP_TOTAL*3||signature(packed.geometry.index.array)!==SOURCE_CAP_FNV||!display.isMesh)throw Error('Exact original right panel geometry required.');
 packed.updateMatrix();const oldVisible=packed.visible,oldDisplay={geometry:display.geometry,material:display.material},items=[];let displayLabel=null,displayOwn=null,dead=false;
 function dispose(){
  if(dead)return;dead=true;
  for(const a of items){a.group.removeFromParent();a.mesh.geometry.dispose();a.mesh.material.dispose();a.label.dispose();}
  packed.visible=oldVisible;if(displayOwn){display.geometry=oldDisplay.geometry;display.material=oldDisplay.material;displayOwn.geometry.dispose();displayOwn.material.dispose();}displayLabel?.dispose();ACTIVE.delete(parent);
 }
 try{
  for(const [i,r] of roles.entries()){
   const center=centers[i],group=new T.Group();group.name=r.surface;group.position.fromArray(center);group.updateMatrix();
   const label=faceLabel(T,r.label,{indicator:!!r.indicator,indicatorPosition:[.26,.80],maxTextWidth:.77,maxTextHeight:.49});
   const mesh=new T.Mesh(capGeometry(T,packed,center,i*CAP_TRIANGLES),new T.MeshStandardMaterial({map:label.texture,color:0xffffff,metalness:0,roughness:.84}));
   mesh.name=r.surface+' · original physical cap';mesh.castShadow=packed.castShadow;mesh.receiveShadow=packed.receiveShadow;
   mesh.matrixAutoUpdate=false;mesh.matrix.copy(group.matrix).invert().multiply(packed.matrix);mesh.matrixWorldNeedsUpdate=true;
   group.add(mesh);parent.add(group);items.push({r,group,mesh,label,center,until:0});register(group,{type:r.type,surface:r.surface,...(r.notice?{notice:r.notice}:{})});
  }
  packed.visible=false;
  displayLabel=faceLabel(T,['UNMODELED'],{width:256,height:80,base:[48,43,37,255],ink:[237,206,150,255],maxTextWidth:.88,maxTextHeight:.57});
  displayOwn={geometry:displayGeometry(T,display),material:new T.MeshBasicMaterial({map:displayLabel.texture,toneMapped:false})};display.geometry=displayOwn.geometry;display.material=displayOwn.material;ACTIVE.add(parent);
 }catch(e){dispose();throw e;}
 function advance(s,time){const p=panelOf(s);for(const a of items){a.group.position.z=a.center[2]-(time<a.until?.00035:0);a.label.paint(!!(s.power&&['clampOpen','resetHigh'].includes(a.r.indicator)&&p[a.r.indicator]));}}
 function pulse(action,time){if(!Number.isFinite(time))return;for(const a of items)if(action?.surface===a.r.surface)a.until=time+160;}
 function restoreNeutral(){for(const a of items){a.until=0;a.group.position.fromArray(a.center);}}
 return {items,display,displayStatus:'UNMODELED',advance,pulse,restoreNeutral,get:name=>items.find(a=>a.r.name===name)?.group??null,dispose};
}
