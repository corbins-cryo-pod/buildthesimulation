// Three is the repository-pinned vendor module, supplied by the verified app.
// Original direct/history bytes are decoded separately; only the historical
// root is rigidly aligned by the measured original table center.
const LABELS=Object.freeze({
 large_active_tabletop:'Metric active-table anchor: 1200 × 900 × 860 mm',
 lsm_scan_head_external:'LSM scan-head exterior; internal optics unmodeled',
 airyscan_2_external:'Airyscan 2 detector exterior; no proprietary data processing',
 nominal_side_port_cover:'Documentary side-port coupling cover',
 observer_inverted_lower:'Inverted microscope stand exterior',
 observer_support_column:'Inverted stand support column',
 stage_plate:'Inert stage plate; no measured travel or motor',
 inert_stage_insert:'Inert stage insert; no specimen preparation',
 stage_guard_colored:'Opaque colored guard; not a qualified interlock',
 nonfunctional_knob:'Inactive knob; no documented motion or control',
 external_inactive_module:'Disconnected external power/source enclosure',
 generic_display:'Generic workstation, not OEM ZEN controls',
 display_glass:'Generic display glass',
 section_display_anchor:'Authored source display anchor',
 plane_select_overlay:'Virtual plane selector—cycles XY, XZ, YZ only',
 '76_by_26_mm_synthetic_slide_glass':'Historical inert slide geometry; no measured sample or movement',
 Dry_10x_045_M27_objective_barrel:'Historical objective-barrel model label; optical performance unverified',
 Dry_objective_upward_front_optic:'Historical upward-facing optic proxy',
 Tilting_condenser_head:'Historical condenser head; fixed in this exhibit',
 LSM_FixedAmberShield:'Historical fixed amber shield; not an interlock',
 Exposed_precision_X_guide:'Historical X guide; exact motion and travel unknown',
 Exposed_precision_Y_guide:'Historical Y guide; exact motion and travel unknown',
 Holder_leaf_spring:'Historical modeled retaining spring; preload unknown'
});
export const VIEWS=Object.freeze({
 whole:{eye:[3.05,2.60,4.15],target:[.15,.75,0],width:2.95,height:1.95},
 front:{eye:[.15,.83,4.30],target:[.15,.75,0],width:2.7,height:1.75},
 rear:{eye:[.15,1.02,-4.3],target:[.15,.75,0],width:2.7,height:1.75},
 side:{eye:[3.7,1.1,0],target:[.1,.75,0],width:1.4,height:1.8},
 top:{eye:[.15,4.2,.0012],target:[.15,.72,0],width:2.7,height:1.35},
 scan:{eye:[-1.35,1.95,2.2],target:[-.28,1.09,0],width:1.18,height:.86},
 detector:{eye:[-.9,1.87,-1.8],target:[-.281,1.171,-.21],width:.58,height:.46},
 stage:{eye:[1.35,1.95,1.65],target:[.183,1.19,.068],width:.56,height:.46},
 display:{eye:[1.31,1.43,1.56],target:[.97,1.01,.03],width:.73,height:.66},
 phantom:{eye:[.42,.32,.43],target:[0,0,0],width:.34,height:.34}
});
export function viewFor(name){const v=VIEWS[name];if(!v)throw Error('Unknown fixed camera.');return {eye:[...v.eye],target:[...v.target],width:v.width,height:v.height,near:.00004,far:15};}
const textFor=n=>LABELS[n]??LABELS[n.replace(/^12-03_·_/,'').replace(/\.\d+$/,'')]??(/^LSM_Key_|^mark_/.test(n)?'Historical virtual keypad/legend geometry; passive, not OEM operation':n.replace(/_/g,' ')+' · original source geometry');
function addGeometry(T,p){
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p.positions,3));g.setAttribute('normal',new T.BufferAttribute(p.normals,3));if(p.uv)g.setAttribute('uv',new T.BufferAttribute(p.uv,2));g.setIndex(new T.BufferAttribute(p.indices,1));g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function source(T,m){
 const r=new T.Group();r.name='Original_LSM980_'+m.asset;r.position.set(...m.rigidOffset);
 const mats=m.material.map(v=>{
  const [x,y,z,a]=v.baseColorFactor;return new T.MeshStandardMaterial({name:v.name,color:new T.Color().setRGB(x,y,z,T.LinearSRGBColorSpace),metalness:v.metallicFactor,roughness:v.roughnessFactor,side:v.doubleSided?T.DoubleSide:T.FrontSide,opacity:a,transparent:a<1});
 });
 const tags=new Map(),byName=new Map();
 for(const n of m.nodes){
  const g=new T.Group();g.name=n.name;
  if(n.transform.matrix){g.matrix.fromArray(n.transform.matrix);g.matrixAutoUpdate=false}
  else{g.position.fromArray(n.transform.translation);g.quaternion.fromArray(n.transform.rotation);g.scale.fromArray(n.transform.scale)}
  r.add(g);byName.set(n.name,g);
  for(const p of n.parts){let mesh=new T.Mesh(addGeometry(T,p),mats[p.material]);mesh.name=n.name+' / '+p.index;g.add(mesh);tags.set(mesh,Object.freeze({asset:m.asset,node:n.index,primitive:p.index,name:n.name,action:n.action,source:true,authored:false,label:textFor(n.name)}));}
 }
 return {root:r,tags,byName};
}
function createPhantom(T){
 const r=new T.Group();r.name='Detached_analytic_volume';let children=[];
 function clear(){for(const o of children){r.remove(o);o.geometry?.dispose();o.material?.map?.dispose();o.material?.dispose()}children=[]}
 function rebuild(model,theme){
  clear();
  const colors=theme==='dark'?[[35,34,31],[237,224,195]]:[[231,222,206],[57,49,38]];
  for(const p of model.planes){
   const [nx,ny]=p.plane.shape,c=document.createElement('canvas');c.width=nx;c.height=ny;const ctx=c.getContext('2d'),img=ctx.createImageData(nx,ny);
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const v=Math.max(0,Math.min(1,p.plane.values[i+nx*j]-.04)),k=4*(i+nx*(ny-1-j));
    for(let ch=0;ch<3;ch++)img.data[k+ch]=Math.round(colors[0][ch]+(colors[1][ch]-colors[0][ch])*v);
    img.data[k+3]=255;
   }ctx.putImageData(img,0,0);
   const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.NearestFilter;map.generateMipmaps=false;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.cornersMagnifiedM.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));g.setIndex([0,1,2,0,2,3]);
   const o=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,transparent:true,opacity:p.selected?.91:.36,depthWrite:false}));o.name='Analytic '+p.name+' section';r.add(o);children.push(o);
   const segments=[];for(let i=0;i<4;i++)segments.push(...p.cornersMagnifiedM[i],...p.cornersMagnifiedM[(i+1)%4]);
   const outline=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(segments,3)),new T.LineBasicMaterial({color:p.selected?0xb48d52:0x7e807c}));r.add(outline);children.push(outline);
  }
  const cross=model.crossUm.map(x=>x*model.metresPerUm),lower=model.lowerUm.map(x=>x*model.metresPerUm),upper=model.upperUm.map(x=>x*model.metresPerUm),lines=[];
  for(let i=0;i<3;i++){let a=cross.slice(),b=cross.slice();a[i]=lower[i];b[i]=upper[i];lines.push(...a,...b)}
  const l=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(lines,3)),new T.LineBasicMaterial({color:theme==='dark'?0xf1dfb5:0x3b3223,depthTest:false}));l.renderOrder=5;r.add(l);children.push(l);
 }
 return {root:r,rebuild,clear};
}
export function createRig(T,direct,history,plot){
 const root=new T.Group(),d=source(T,direct),h=source(T,history),phantom=createPhantom(T);root.add(d.root,h.root,phantom.root);
 const anchor=d.byName.get('section_display_anchor');if(!anchor)throw Error('Missing original display anchor.');
 const tex=new T.CanvasTexture(plot);tex.colorSpace=T.SRGBColorSpace;
 const display=new T.Mesh(new T.PlaneGeometry(.411,.254),new T.MeshBasicMaterial({map:tex}));display.name='Authored exact plane display overlay';anchor.add(display);
 d.tags.set(display,Object.freeze({asset:'direct',node:null,primitive:null,name:display.name,source:false,authored:true,action:null,label:'Live detached analytic plane, not an instrument acquisition.'}));
 let selected='direct';
 function choose(asset){if(!['direct','history','phantom'].includes(asset))throw Error('Unknown viewer source.');selected=asset;d.root.visible=asset==='direct';h.root.visible=asset==='history';phantom.root.visible=asset==='phantom';root.updateMatrixWorld(true)}
 function nearest(ray){
  const current=selected==='direct'?d:selected==='history'?h:null;
  if(!current)return null;
  for(const hit of ray.intersectObject(current.root,true)){
   let o=hit.object,visible=true;for(let x=o;x;x=x.parent)if(!x.visible){visible=false;break}
   if(!visible||!current.tags.has(o))continue;
   const tag=current.tags.get(o);return {...tag,uuid:o.uuid,point:hit.point.toArray(),distance:hit.distance,faceIndex:hit.faceIndex};
  }return null;
 }
 function refresh(model,theme){tex.needsUpdate=true;phantom.rebuild(model,theme);root.updateMatrixWorld(true)}
 choose('direct');
 return Object.freeze({root,choose,nearest,refresh,get asset(){return selected},direct:d,history:h,views:VIEWS});
}
