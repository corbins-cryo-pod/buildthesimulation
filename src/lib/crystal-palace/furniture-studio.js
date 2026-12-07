import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { loadNavigationData } from './palace-navigation.js';
import { createTableLayout, createApprovedPalaceLayout } from './table-layout.js';
import approvedLayout from './approved-furniture-layout.json';
import { createTableModel } from './table-model.js';
import controlViewpoints from './control-viewpoints.json';
import { cupId,cupFootprint,cupView } from './coffee-cup.js';
import { looseFootprints,handlingView } from './palace-loose-items.js';
import { deskFootprint, makeWorkstation } from './workstation-fixture.js';

import {createDeviceLibrary,customTablePolygon,validTableSpec,makeCustomTable} from './scene-editor-assets.js';
const ORIGINAL_KEY='palace.furniture-studio.v1';
const MICROFAB_KEY='palace.furniture-studio.approved.v1';
const round=n=>Math.round(n*10000)/10000;
const rect=([x,z,w,d,a])=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
const inside=([x,z],p)=>p.reduce((hit,[a,b],i)=>{const [c,d]=p[(i+1)%p.length];return (b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a?!hit:hit;},false);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const intersects=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10;
const overlap=(a,b)=>a.some(p=>inside(p,b))||b.some(p=>inside(p,a))||a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length],q,b[(j+1)%b.length])));
const transform=(p,x,z,yaw,cx,cz)=>[x+(p[0]-cx)*Math.cos(yaw)+(p[1]-cz)*Math.sin(yaw),z-(p[0]-cx)*Math.sin(yaw)+(p[1]-cz)*Math.cos(yaw)];
const segmentBox=([x,z,a,b],pad)=>[(x+a)/2,(z+b)/2,Math.hypot(a-x,b-z)/2+pad,pad,Math.atan2(z-b,a-x)];

export async function mountFurnitureStudio(host) {
  const microfab=new URL(location.href).searchParams.get('layout')!=='original';
  const KEY=microfab?MICROFAB_KEY:ORIGINAL_KEY;
  host.innerHTML='<style>.fs-grid{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:12px}.fs-view{height:min(72vh,740px);min-height:400px;position:relative;background:#232925;border:1px solid #8e8877}.fs-view canvas{width:100%;height:100%;display:block;touch-action:none}.fs-panel{max-height:min(72vh,740px);overflow:auto;display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid #8e8877}.fs-panel input,.fs-panel select,.fs-panel button,.fs-tools button{font:inherit;max-width:100%;padding:6px 8px}.fs-tools{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.fs-panel label{display:grid;grid-template-columns:1fr 95px;align-items:center;gap:6px}.fs-panel select{width:100%}.fs-panel p{margin:0;font-size:.85rem;line-height:1.45}.fs-tools button[aria-pressed=true]{background:#aa9462;color:#161a17}.fs-status{font-size:.9rem;margin:8px 0}.fs-panel .fs-warn{color:#b46e22;min-height:3em}@media(max-width:750px){.fs-grid{grid-template-columns:1fr}.fs-view{height:54vh;min-height:320px}}</style><div class="fs-tools"><button data-load-microfab>Revised microfabrication</button><button data-load-original>Original Palace</button><button data-full-view>Whole Palace view</button><button data-empty title="Clear all movable furniture and equipment, keeping the room">Start empty room</button><button data-original title="Restore the original laboratory layout">Original layout</button><button data-kind="device" aria-pressed="false">Devices</button><button data-kind="table" aria-pressed="false">Furniture</button><button data-kind="all" aria-pressed="true">All objects</button><button data-place aria-pressed="false">Place selected here</button><button data-mode="translate" aria-pressed="true">Move</button><button data-mode="rotate" aria-pressed="false">Rotate</button><button data-view="top">Top view</button><button data-view="iso">3D view</button><button data-undo disabled>Undo</button><button data-redo disabled>Redo</button><button data-save>Save layout</button><button data-export>Export JSON</button><button data-import>Import JSON</button><input data-file type="file" accept=".json,application/json" hidden></div><div class="fs-quick" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0"><strong>Selected object:</strong><select data-quick-select aria-label="Choose a device or furniture" style="flex:1;min-width:180px;max-width:100%;font:inherit;padding:7px"></select><button data-quick-focus>Focus object</button><button data-quick-remove>Remove object</button><span data-quick-info style="flex-basis:100%;font-size:.9rem">Choose Devices or Furniture, select an object, then drag its handles or use Place selected here.</span></div><div class="fs-grid"><div class="fs-view"></div><aside class="fs-panel"><strong>Scene objects</strong><input data-filter placeholder="Search scene objects"><select data-select aria-label="Select scene object"></select><div style="display:flex;gap:5px"><button data-remove>Remove</button><button data-duplicate>Duplicate</button><button data-focus>Focus</button></div><label>Elevation (m)<input data-y type="number" step=".1"></label><button data-detail>Load selected detail</button><strong>Device library</strong><input data-library-search placeholder="Search device name or ID"><select data-library aria-label="Device library"></select><button data-add-device>Add device</button><strong>New furniture</strong><label>Shape<select data-shape><option value="curved">Curved</option><option value="straight">Straight</option></select></label><label>Width (m)<input data-width type="number" value="2" min=".5" max="8" step=".1"></label><label>Depth (m)<input data-depth type="number" value="1" min=".4" max="2" step=".1"></label><label>Radius (m)<input data-radius type="number" value="3" min=".5" max="10" step=".1"></label><label>Arc (°)<input data-arc type="number" value="60" min="15" max="150" step="5"></label><label>Height (m)<input data-height type="number" value=".9" min=".65" max="1.2" step=".05"></label><button data-add-table>Create table</button><button data-align-ring>Align curved table to hall ring</button><label>Grid spacing<select data-spacing><option value=".1">0.10 m</option><option value=".25">0.25 m</option><option value=".5">0.50 m</option><option value="1">1.00 m</option></select></label><p data-info>Loading the fitted worktables…</p><label>East / X (m)<input data-x type="number" step=".1"></label><label>South / Z (m)<input data-z type="number" step=".1"></label><label>Yaw (°)<input data-yaw type="number" step="5"></label><label>Snap to grid<input data-snap type="checkbox"></label><button data-home>Reset selected</button><button data-reset>Restore original layout</button><p class="fs-warn" data-warnings role="status"></p><p>Click a table or choose it from the register. Drag the coloured handles to move or rotate. Drag empty space to orbit; scroll to zoom; right-drag to pan.</p><p>Walls remain fixed. Devices, workstation and tables move independently. Use elevation to place devices on tables. Select a device and load its original detailed model. Changes are drafts until explicitly applied to the laboratory.</p></aside></div><p class="fs-status" role="status">Loading the current laboratory register…</p>';
  const $=s=>host.querySelector(s), viewport=$('.fs-view'), status=$('.fs-status');
  const say=s=>status.textContent=s;
  let renderer, observer, controls, gizmo, frame, disposed=false;
  const models=[]; const library=createDeviceLibrary();
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();gizmo?.dispose();controls?.dispose();models.forEach(m=>m.dispose());library.dispose();renderer?.dispose();}
  document.addEventListener('astro:before-swap',dispose,{once:true});
  window.addEventListener('pagehide',dispose,{once:true});
  try{
    const {layout,footprints}=await loadNavigationData('/models/crystal-palace-vr/');
    if(disposed)return;
    const roomFootprints={...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
    const plan=(microfab?createApprovedPalaceLayout:createTableLayout)(roomFootprints,layout,[...controlViewpoints,cupView,handlingView],approvedLayout);
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x303631);
    const radius=layout.groundRadius;
    const camera=new THREE.PerspectiveCamera(44,1,.05,Math.max(200,radius*12));
    renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    renderer.outputColorSpace=THREE.SRGBColorSpace;viewport.append(renderer.domElement);
    controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI/2-.04;controls.minDistance=1.5;controls.maxDistance=radius*5;
    scene.add(new THREE.HemisphereLight(0xfaf7e7,0x77766c,2.2));
    const sun=new THREE.DirectionalLight(0xffeed3,3);sun.position.set(radius,20,-radius);scene.add(sun);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(radius,36),new THREE.MeshStandardMaterial({color:0x8a775b,roughness:.83,side:THREE.DoubleSide}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;scene.add(floor);
    let grid=new THREE.GridHelper(radius*2,Math.ceil(radius*2),0xbab39c,0x5c5d51);grid.position.y=-.012;grid.material.transparent=true;grid.material.opacity=.4;scene.add(grid);
    const fixtureMat=new THREE.MeshStandardMaterial({color:0x8b9a90,roughness:.7,transparent:true,opacity:.58});
    const carriedMat=new THREE.MeshStandardMaterial({color:0x596963,roughness:.55,transparent:true,opacity:.7});
    const wallMat=new THREE.MeshStandardMaterial({color:0xc5c3a9,roughness:.7,transparent:true,opacity:.35});
    const blockers=[];
    function box(row,material,parent=scene){
      const [x,z,w,d,a,top=.9,bottom=0]=row;
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(Math.max(.02,w*2),Math.max(.03,top-bottom),Math.max(.02,d*2)),material);
      mesh.position.set(x,(top+bottom)/2,z);mesh.rotation.y=a;parent.add(mesh);return mesh;
    }
    for(const w of layout.walls){const row=segmentBox(w,(w[5]??.05)+.03);box([...row,.75,0],wallMat);blockers.push({name:'wall',polygon:rect(row)});}
    for(const d of footprints.doorways){const row=segmentBox(d,.38);blockers.push({name:'doorway',polygon:rect(row)});const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(d[0],.03,d[1]),new THREE.Vector3(d[2],.03,d[3])]);scene.add(new THREE.Line(g,new THREE.LineBasicMaterial({color:0xe5bc65})));}
    const workstationId='atrium-workstation';
    const stationOwner=new Map(), entries=new Map();
    for(const table of plan.tables){
      const cx=table.row[0],cz=table.row[1];
      const pivot=new THREE.Group();pivot.position.set(cx,0,cz);scene.add(pivot);
      const content=new THREE.Group();content.position.set(-cx,0,-cz);pivot.add(content);
      const model=createTableModel({tables:[table]});models.push(model);content.add(model.group);
      for(const m of table.modules){if(m.stationId)stationOwner.set(m.stationId,table.id);}
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(table.polygon.map(([x,z])=>new THREE.Vector3(x,.94,z))),new THREE.LineBasicMaterial({color:0xeec879,depthTest:false}));line.visible=false;line.renderOrder=20;content.add(line);
      const e={table,cx,cz,pivot,content,line,kind:"table",label:table.id==='microfab-horseshoe'?'Microfabrication C-table':table.id==='microfab-atrium-desk'?'Private atrium workstation':table.id,ids:table.modules.map(m=>m.stationId).filter(Boolean),bottom:0};
      entries.set(table.id,e);
      $('[data-select]').append(new Option(table.id+' · '+(e.ids.join(', ')||'worktable'),table.id));
    }
    const deviceRows=new Map([...Object.entries(plan.sourceFootprints?.stations??roomFootprints.stations),[workstationId,deskFootprint]]);
    let sequence=0;
    function makeEntry(id,kind,label,p,position,source=null,spec=null){
      const pivot=new THREE.Group();pivot.position.set(...position);scene.add(pivot);
      const content=new THREE.Group();pivot.add(content);
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(p.map(([x,z])=>new THREE.Vector3(x,.025,z))),new THREE.LineBasicMaterial({color:0xeec879,depthTest:false}));
      line.visible=false;line.renderOrder=20;pivot.add(line);
      const e={table:{id,polygon:p,sourceIndices:[]},cx:0,cz:0,pivot,content,line,kind,label,source,spec,ids:[],bottom:position[1]};
      entries.set(id,e);return e;
    }
    function installModel(e,model,high=false){
      if(!model)return false;
      const row=deviceRows.get(e.source);e.content.clear();
      const offset=new THREE.Group();offset.position.set(-row[0],-(row[6]??0),-row[1]);offset.add(model);e.content.add(offset);e.detail=high;
      return true;
    }
    function makeDevice(id,source){
      const row=deviceRows.get(source);if(!row)return null;
      const [x,z,w,d,a,top=.9,bottom=0]=row;
      const placed=plan.revisedFootprints?.stations[source]??row;
      const e=makeEntry(id,'device',(source===workstationId?'Atrium internet workstation':library.sources.get(source)?.label||source),rect([0,0,w,d,a]),[placed[0],placed[6]??0,placed[1]],source);
      e.pivot.rotation.y=plan.defaultPoses?.[source]?.[3]??0;
      const guide=box([0,0,w,d,a,top-bottom,0],carriedMat,e.content);
      e.placeholder=guide;
      if(source===workstationId){const display=document.createElement('canvas');display.width=256;display.height=160;const ctx=display.getContext('2d');if(ctx){ctx.fillStyle='#283631';ctx.fillRect(0,0,256,160);ctx.fillStyle='#d5ccab';ctx.font='14px monospace';ctx.fillText('BUILD THE SIMULATION',44,78);}installModel(e,makeWorkstation(display).group,true);}else installModel(e,library.clone(source));return e;
    }
    function makeTable(id,spec){
      const e=makeEntry(id,'custom','Custom '+spec.shape+' table',customTablePolygon(spec),[0,0,0],null,{...spec});
      const model=makeCustomTable(spec);models.push(model);e.content.add(model.group);return e;
    }
    for(const id of deviceRows.keys())makeDevice('device:'+id,id);
    function nextId(prefix){let id;do{id=prefix+':'+(++sequence);}while(entries.has(id));return id;}
    let fullView=!microfab;
    const view=type=>{if(fullView){controls.target.set(0,0,0);camera.position.set(...(type==='top'?[0,radius*2.7,.001]:[radius*1.45,radius*1.8,radius*1.65]));}else{controls.target.set(-6.5,0,-6.5);camera.position.set(...(type==='top'?[-6.5,27,-6.499]:[7,17,9]));}controls.update();};
    view('iso');
    gizmo=new TransformControls(camera,renderer.domElement);scene.add(gizmo.getHelper());gizmo.setSize(.75);
    let kindFilter="all",placing=false;let selected=null,mode='translate',dragging=false,before=null;
    const undo=[],redo=[];
    function snapshot(){return [...entries.values()].filter(e=>e.pivot.visible).map(e=>({id:e.table.id,kind:e.kind,source:e.source??null,spec:e.spec??null,sourceIndices:e.table.sourceIndices,stationIds:e.ids,x:round(e.pivot.position.x),y:round(e.pivot.position.y),z:round(e.pivot.position.z),yaw:round(e.pivot.rotation.y)}));}
    const base=snapshot(), signature=base.filter(e=>e.kind==='table').map(e=>e.id+':'+e.stationIds.join(',')+':'+e.x+':'+e.z).join('|');
    function data(){return {version:2,kind:'crystal-palace-furniture-layout',units:'metres/radians',register:signature,editableWorkstation:true,tables:snapshot()};}
    function normalize(d){if(d?.version===1&&d.register===signature&&Array.isArray(d.tables)){const moved=new Map(d.tables.map(t=>[t.id,t]));return {...d,version:2,tables:[...base.filter(t=>t.kind==='device').map(t=>{const id=stationOwner.get(t.source),p=moved.get(id),home=entries.get(id);if(!p||!home)return t;const [x,z]=transform([t.x,t.z],p.x,p.z,p.yaw,home.cx,home.cz);return {...t,x,z,yaw:p.yaw};}),...d.tables.map(t=>({...t,kind:'table',y:0}))]};}if(d?.version===2&&!d.editableWorkstation&&Array.isArray(d.tables)){return {...d,editableWorkstation:true,tables:[...d.tables,...(d.tables.some(t=>t.source===workstationId)?[]:base.filter(t=>t.source===workstationId))]};}return d;}
    function valid(d){return d?.version===2&&d.kind==='crystal-palace-furniture-layout'&&d.register===signature&&Array.isArray(d.tables)&&d.tables.length<=1200&&new Set(d.tables.map(t=>t.id)).size===d.tables.length&&d.tables.every(t=>typeof t.id==='string'&&t.id.length<100&&[t.x,t.y,t.z,t.yaw].every(Number.isFinite)&&Math.abs(t.x)<=radius*2&&Math.abs(t.z)<=radius*2&&t.y>=0&&t.y<=8&&Math.abs(t.yaw)<=Math.PI*100&&(t.kind==='table'?base.some(b=>b.kind==='table'&&b.id===t.id):t.kind==='device'?deviceRows.has(t.source)&&(!entries.has(t.id)||entries.get(t.id).kind==='device'&&entries.get(t.id).source===t.source):t.kind==='custom'&&validTableSpec(t.spec)&&(!entries.has(t.id)||entries.get(t.id).kind==='custom'&&JSON.stringify(entries.get(t.id).spec)===JSON.stringify(t.spec))));}
    function updateRegister(){
      const filter=$('[data-filter]').value.toLowerCase(), boxes=[$('[data-select]'),$('[data-quick-select]')];
      for(const selectBox of boxes){selectBox.replaceChildren(new Option('Choose an object…',''));for(const e of entries.values())if(e.pivot.visible&&(kindFilter==='all'||(kindFilter==='device'?e.kind==='device':e.kind!=='device'))&&(e.label+' '+e.table.id).toLowerCase().includes(filter))selectBox.append(new Option(e.label+' · '+e.table.id,e.table.id));if(selected)selectBox.value=selected.table.id;}
    }
    function apply(rows,partial=false){
      if(!partial)for(const e of entries.values())e.pivot.visible=false;
      for(const t of rows){
        let e=entries.get(t.id);
        if(!e)e=t.kind==='device'?makeDevice(t.id,t.source):t.kind==='custom'?makeTable(t.id,t.spec):null;
        if(!e)continue;e.pivot.visible=true;e.pivot.position.set(t.x,t.y??0,t.z);e.pivot.rotation.set(0,t.yaw,0);
      }
      if(selected&&!selected.pivot.visible)select(null);updateRegister();refresh();
    }
    function changed(previous){if(JSON.stringify(previous)!==JSON.stringify(snapshot())){undo.push(previous);redo.length=0;updateRegister();refresh();say('Unsaved changes · Save layout to keep this arrangement.');}}
    function polygon(e){return e.table.polygon.map(p=>transform(p,e.pivot.position.x,e.pivot.position.z,e.pivot.rotation.y,e.cx,e.cz));}
    function warnings(){if(!selected)return '';const p=polygon(selected), result=[];if(p.some(([x,z])=>Math.hypot(x,z)>radius))result.push('Outside the hall boundary');for(const b of blockers)if(overlap(p,b.polygon))result.push('Overlaps '+b.name);for(const e of entries.values())if(e!==selected&&e.pivot.visible&&Math.abs(e.pivot.position.y-selected.pivot.position.y)<.3&&overlap(p,polygon(e)))result.push('Overlaps '+e.table.id);return result.slice(0,5).join(' · ')||'No footprint overlap detected for selected table.';}
    function refresh(){$('[data-place]').disabled=!selected;$('[data-quick-focus]').disabled=!selected;$('[data-quick-remove]').disabled=!selected;if(!selected){$('[data-quick-select]').value='';$('[data-quick-info]').textContent='Choose an object to move.';}for(const key of ['remove','duplicate','focus','home','detail'])$('[data-'+key+']').disabled=!selected;if(selected){$('[data-y]').value=round(selected.pivot.position.y);$('[data-y]').disabled=selected.kind!=='device';$('[data-detail]').disabled=selected.kind!=='device';$('[data-x]').value=round(selected.pivot.position.x);$('[data-z]').value=round(selected.pivot.position.z);$('[data-yaw]').value=round(THREE.MathUtils.radToDeg(selected.pivot.rotation.y));$('[data-warnings]').textContent=warnings();}$('[data-undo]').disabled=!undo.length;$('[data-redo]').disabled=!redo.length;}
    function select(e){placing=false;$('[data-place]').setAttribute('aria-pressed','false');if(selected)selected.line.visible=false;selected=e;if(e){e.line.visible=true;gizmo.attach(e.pivot);$('[data-select]').value=e.table.id;$('[data-quick-select]').value=e.table.id;$('[data-quick-info]').textContent='Selected: '+e.label+' · drag handles or choose Place selected here.';$('[data-info]').textContent=e.kind==='device'?(e.detail?'Detailed model · ':'Device · ')+e.label:e.ids.length?'Original associated stations: '+e.ids.join(', '):e.label;}else {gizmo.detach();$('[data-info]').textContent='Select an object';}setMode(mode);refresh();}
    function setMode(m){mode=m;gizmo.setMode(m);gizmo.showX=m==='translate';gizmo.showZ=m==='translate';gizmo.showY=m==='rotate'||(m==='translate'&&selected?.kind==='device');host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));}setMode('translate');
    function snap(){const on=$('[data-snap]').checked,step=Number($('[data-spacing]').value);gizmo.setTranslationSnap(on?step:null);gizmo.setRotationSnap(on?THREE.MathUtils.degToRad(5):null);grid.geometry.dispose();grid.material.dispose();scene.remove(grid);const divisions=2*Math.ceil(radius/step);grid=new THREE.GridHelper(divisions*step,divisions,0xbab39c,0x5c5d51);grid.position.y=-.012;grid.material.transparent=true;grid.material.opacity=step<.25?.18:.35;grid.visible=on;scene.add(grid);}$('[data-snap]').onchange=snap;$('[data-spacing]').onchange=snap;snap();
    gizmo.addEventListener('dragging-changed',e=>{dragging=e.value;controls.enabled=!dragging;if(dragging)before=snapshot();else if(before){changed(before);before=null;}});
    gizmo.addEventListener('objectChange',()=>{if(selected){selected.pivot.position.y=selected.kind==='device'?THREE.MathUtils.clamp(selected.pivot.position.y,0,8):0;selected.pivot.rotation.x=selected.pivot.rotation.z=0;refresh();}});
    const ray=new THREE.Raycaster(),point=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.9);let start=null;
    renderer.domElement.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,dragging:dragging||!!gizmo.axis,button:e.button};});
    renderer.domElement.addEventListener('pointerup',e=>{if(!start||start.button!==0||start.dragging||dragging||gizmo.axis||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){start=null;return;}start=null;const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);if(placing&&selected){const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),-selected.pivot.position.y);if(ray.ray.intersectPlane(floorPlane,point)){const old=snapshot(),step=Number($('[data-spacing]').value),q=v=>$('[data-snap]').checked?Math.round(v/step)*step:v;selected.pivot.position.x=q(point.x);selected.pivot.position.z=q(point.z);placing=false;$('[data-place]').setAttribute('aria-pressed','false');changed(old);refresh();}return;}const visible=[...entries.values()].filter(v=>v.pivot.visible&&(kindFilter==='all'||(kindFilter==='device'?v.kind==='device':v.kind!=='device')));const roots=visible.map(v=>v.content);const hits=ray.intersectObjects(roots,true).filter(h=>h.object.visible&&h.object.material?.visible!==false);for(const h of hits){let n=h.object;while(n&&!roots.includes(n))n=n.parent;const hit=visible.find(v=>v.content===n);if(hit){select(hit);return;}}if(ray.ray.intersectPlane(plane,point)){const hit=visible.find(v=>inside([point.x,point.z],polygon(v)));if(hit)select(hit);}});
    $('[data-select]').onchange=e=>select(entries.get(e.target.value));$('[data-quick-select]').onchange=e=>select(entries.get(e.target.value));
    host.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{kindFilter=b.dataset.kind;placing=false;$('[data-place]').setAttribute('aria-pressed','false');host.querySelectorAll('[data-kind]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));$('[data-filter]').value='';if(selected&&kindFilter!=='all'&&(kindFilter==='device')!==(selected.kind==='device'))select(null);updateRegister();});
    $('[data-place]').onclick=()=>{if(!selected)return;placing=!placing;$('[data-place]').setAttribute('aria-pressed',String(placing));$('[data-quick-info]').textContent=placing?'Click the desired position in the 3D view.':'Placement cancelled.';};
    $('[data-quick-focus]').onclick=()=>$('[data-focus]').click();$('[data-quick-remove]').onclick=()=>$('[data-remove]').click();
    host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
    host.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
    $('[data-full-view]').onclick=()=>{fullView=!fullView;$('[data-full-view]').textContent=fullView?'Microfabrication view':'Whole Palace view';view('iso');};
    function switchLayout(next){if((next==='microfab')===microfab){fullView=!microfab;view('iso');return;}if(undo.length&&!window.confirm('Switch layouts? Export or save your draft first if needed.'))return;const url=new URL(location.href);url.searchParams.set('layout',next);location.href=url.href;}
    $('[data-load-microfab]').onclick=()=>switchLayout('microfab');$('[data-load-original]').onclick=()=>switchLayout('original');
    $('[data-load-microfab]').setAttribute('aria-pressed',String(microfab));$('[data-load-original]').setAttribute('aria-pressed',String(!microfab));
    for(const name of ['x','y','z','yaw'])$('[data-'+name+']').onchange=e=>{if(!selected)return;const old=snapshot(),v=e.target.valueAsNumber;if(!Number.isFinite(v)){refresh();return;}if(name==='yaw')selected.pivot.rotation.y=THREE.MathUtils.degToRad(THREE.MathUtils.clamp(v,-18000,18000));else if(name==='y')selected.pivot.position.y=selected.kind==='device'?THREE.MathUtils.clamp(v,0,8):0;else selected.pivot.position[name]=THREE.MathUtils.clamp(v,-radius*2,radius*2);changed(old);refresh();};
    $('[data-home]').onclick=()=>{if(selected){const old=snapshot();const original=base.find(t=>t.id===selected.table.id);if(original)apply([original],true);else {selected.pivot.position.set(0,selected.bottom,0);selected.pivot.rotation.y=0;}changed(old);}};
    function restoreOriginal(){if(window.confirm('Restore all original objects and remove additions?')){const old=snapshot();apply(base);changed(old);say('Original layout restored. Undo to recover your previous arrangement.');}}
    $('[data-reset]').onclick=restoreOriginal;$('[data-original]').onclick=restoreOriginal;
    $('[data-empty]').onclick=()=>{const old=snapshot();if(!old.length){say('Room is already empty. Add furniture or devices from the library.');return;}if(!window.confirm('Remove all movable furniture and equipment from this draft? Your saved layout stays unchanged until you save. You can undo this.'))return;select(null);apply([]);changed(old);say('Empty room ready. Add custom tables or devices from the library. Undo restores your previous layout.');};
    $('[data-undo]').onclick=()=>{if(undo.length){redo.push(snapshot());apply(undo.pop());say('Unsaved changes · Undo applied.');}};
    $('[data-redo]').onclick=()=>{if(redo.length){undo.push(snapshot());apply(redo.pop());say('Unsaved changes · Redo applied.');}};
    $('[data-save]').onclick=()=>{try{localStorage.setItem(KEY,JSON.stringify(data()));say('Layout saved on this browser. Export JSON for a portable copy.');}catch{say('Browser storage unavailable. Export JSON instead.');}};
    $('[data-export]').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='crystal-palace-furniture-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Layout exported. Keep this file to transfer or apply the final arrangement.');};
    $('[data-import]').onclick=()=>$('[data-file]').click();
    $('[data-file]').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const d=normalize(JSON.parse(await f.text()));if(!valid(d))throw Error('This layout does not match the current furniture register.');const old=snapshot();apply(d.tables);changed(old);say('Layout imported. Save to keep it on this browser.');}catch(err){say('Could not import: '+err.message);}finally{e.target.value='';}};
    function addAt(e){
      const step=Number($('[data-spacing]').value),q=v=>$('[data-snap]').checked?Math.round(v/step)*step:v;
      e.pivot.position.x=q(controls.target.x);e.pivot.position.z=q(controls.target.z);return e;
    }
    function libraryOptions(){const filter=$('[data-library-search]').value.toLowerCase(),selectBox=$('[data-library]');selectBox.replaceChildren();for(const [id] of deviceRows){const label=id===workstationId?'Atrium internet workstation':library.sources.get(id)?.label||id;if((label+' '+id).toLowerCase().includes(filter))selectBox.append(new Option(label+' · '+id,id));}}
    $('[data-filter]').oninput=updateRegister;$('[data-library-search]').oninput=libraryOptions;libraryOptions();updateRegister();
    $('[data-remove]').onclick=()=>{if(!selected)return;const old=snapshot();selected.pivot.visible=false;select(null);changed(old);};
    $('[data-duplicate]').onclick=()=>{if(!selected)return;const old=snapshot(),s=selected;let e;if(s.kind==='device')e=makeDevice(nextId('copy'),s.source);else if(s.kind==='custom')e=makeTable(nextId('custom'),s.spec);else {say('Create a new straight or curved table using the furniture builder.');return;}e.pivot.position.copy(s.pivot.position);e.pivot.position.x+=Number($('[data-spacing]').value);e.pivot.rotation.copy(s.pivot.rotation);select(e);changed(old);};
    $('[data-focus]').onclick=()=>{if(!selected)return;const p=selected.pivot.position;controls.target.copy(p);camera.position.copy(p).add(new THREE.Vector3(2.6,2.4,3.2));controls.update();};
    $('[data-add-device]').onclick=()=>{const source=$('[data-library]').value;if(!source)return;const old=snapshot(),e=addAt(makeDevice(nextId('copy'),source));select(e);changed(old);};
    $('[data-add-table]').onclick=()=>{const spec={shape:$('[data-shape]').value};for(const k of ['width','depth','radius','arc','height'])spec[k]=$('[data-'+k+']').valueAsNumber;if(!validTableSpec(spec)){say('Invalid table dimensions. Check width, depth, radius, arc and height.');return;}const old=snapshot(),e=addAt(makeTable(nextId('custom'),spec));select(e);changed(old);};
    $('[data-align-ring]').onclick=()=>{if(selected?.kind!=='custom'||selected.spec.shape!=='curved'){say('Select a custom curved table first.');return;}const old=snapshot(),p=selected.pivot.position,angle=Math.atan2(p.z,p.x),r=selected.spec.radius;p.set(r*Math.cos(angle),0,r*Math.sin(angle));selected.pivot.rotation.y=Math.atan2(-p.x,-p.z);changed(old);refresh();};
    $('[data-detail]').onclick=async()=>{const e=selected;if(e?.kind!=='device')return;say('Loading original detailed geometry for '+e.label+'…');try{const model=await library.detail(e.source);if(disposed)return;if(installModel(e,model,true)){if(selected===e)select(e);say('Original detailed model loaded for '+e.label);}else say('No separate detail model available for '+e.label+'.');}catch(err){say('Detailed geometry could not load: '+err.message);}};
    library.start().then(()=>{if(disposed)return;let n=0;for(const e of entries.values())if(e.kind==='device'){const source=library.sources.get(e.source);if(source){e.label=source.label;if(!e.detail&&installModel(e,library.clone(e.source)))n++;}}libraryOptions();updateRegister();if(selected)select(selected);say(n+' actual device models loaded. Select a device and load its detailed geometry.');}).catch(err=>{if(!disposed)say('Device models unavailable; footprint guides remain: '+err.message);});
    select((microfab&&entries.get('custom:7'))||entries.values().next().value);
    let restored=false;
    try{const d=normalize(JSON.parse(localStorage.getItem(KEY)||'null'));if(valid(d)){apply(d.tables);restored=true;}}catch{}
    say(restored?(snapshot().length?'Saved layout restored from this browser.':'Saved empty room restored. Add furniture or devices.') :(microfab?'Revised microfabrication layout loaded · ':'Original Palace layout loaded · ')+entries.size+' objects ready. Arrange freely, then save or export.');
    observer=new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();});observer.observe(viewport);
    function draw(){if(disposed)return;controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(draw);}draw();
  }catch(error){say('Unable to open the furniture studio: '+error.message);console.error(error);dispose();}
}
