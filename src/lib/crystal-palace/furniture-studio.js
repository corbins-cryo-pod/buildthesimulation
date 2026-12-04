import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { loadNavigationData } from './palace-navigation.js';
import { createTableLayout } from './table-layout.js';
import { createTableModel } from './table-model.js';
import controlViewpoints from './control-viewpoints.json';
import { cupId,cupFootprint,cupView } from './coffee-cup.js';
import { looseFootprints,handlingView } from './palace-loose-items.js';
import { deskFootprint } from './workstation-fixture.js';

const KEY='palace.furniture-studio.v1';
const round=n=>Math.round(n*10000)/10000;
const rect=([x,z,w,d,a])=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
const inside=([x,z],p)=>p.reduce((hit,[a,b],i)=>{const [c,d]=p[(i+1)%p.length];return (b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a?!hit:hit;},false);
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
const intersects=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10;
const overlap=(a,b)=>a.some(p=>inside(p,b))||b.some(p=>inside(p,a))||a.some((p,i)=>b.some((q,j)=>intersects(p,a[(i+1)%a.length],q,b[(j+1)%b.length])));
const transform=(p,x,z,yaw,cx,cz)=>[x+(p[0]-cx)*Math.cos(yaw)+(p[1]-cz)*Math.sin(yaw),z-(p[0]-cx)*Math.sin(yaw)+(p[1]-cz)*Math.cos(yaw)];
const segmentBox=([x,z,a,b],pad)=>[(x+a)/2,(z+b)/2,Math.hypot(a-x,b-z)/2+pad,pad,Math.atan2(z-b,a-x)];

export async function mountFurnitureStudio(host) {
  host.innerHTML='<style>.fs-grid{display:grid;grid-template-columns:minmax(0,1fr) 250px;gap:12px}.fs-view{height:min(72vh,740px);min-height:400px;position:relative;background:#232925;border:1px solid #8e8877}.fs-view canvas{width:100%;height:100%;display:block;touch-action:none}.fs-panel{display:flex;flex-direction:column;gap:10px;padding:12px;border:1px solid #8e8877}.fs-panel input,.fs-panel select,.fs-panel button,.fs-tools button{font:inherit;max-width:100%;padding:6px 8px}.fs-tools{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0}.fs-panel label{display:grid;grid-template-columns:1fr 95px;align-items:center;gap:6px}.fs-panel select{width:100%}.fs-panel p{margin:0;font-size:.85rem;line-height:1.45}.fs-tools button[aria-pressed=true]{background:#aa9462;color:#161a17}.fs-status{font-size:.9rem;margin:8px 0}.fs-panel .fs-warn{color:#b46e22;min-height:3em}@media(max-width:750px){.fs-grid{grid-template-columns:1fr}.fs-view{height:54vh;min-height:320px}}</style><div class="fs-tools"><button data-mode="translate" aria-pressed="true">Move</button><button data-mode="rotate" aria-pressed="false">Rotate</button><button data-view="top">Top view</button><button data-view="iso">3D view</button><button data-undo disabled>Undo</button><button data-redo disabled>Redo</button><button data-save>Save layout</button><button data-export>Export JSON</button><button data-import>Import JSON</button><input data-file type="file" accept=".json,application/json" hidden></div><div class="fs-grid"><div class="fs-view"></div><aside class="fs-panel"><strong>Furniture register</strong><select data-select aria-label="Select worktable"></select><p data-info>Loading the fitted worktables…</p><label>East / X (m)<input data-x type="number" step=".1"></label><label>South / Z (m)<input data-z type="number" step=".1"></label><label>Yaw (°)<input data-yaw type="number" step="5"></label><label>Snap to grid<input data-snap type="checkbox" checked></label><button data-home>Reset selected</button><button data-reset>Restore original layout</button><p class="fs-warn" data-warnings role="status"></p><p>Click a table or choose it from the register. Drag the coloured handles to move or rotate. Drag empty space to orbit; scroll to zoom; right-drag to pan.</p><p>Fixed walls and equipment are shown as planning guides; the fitted worktables use their actual generated models. Equipment on a worktable is represented by its footprint and travels with the table in this editor.</p></aside></div><p class="fs-status" role="status">Loading the current laboratory register…</p>';
  const $=s=>host.querySelector(s), viewport=$('.fs-view'), status=$('.fs-status');
  const say=s=>status.textContent=s;
  let renderer, observer, controls, gizmo, frame, disposed=false;
  const models=[];
  function dispose(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);observer?.disconnect();gizmo?.dispose();controls?.dispose();models.forEach(m=>m.dispose());renderer?.dispose();}
  document.addEventListener('astro:before-swap',dispose,{once:true});
  window.addEventListener('pagehide',dispose,{once:true});
  try{
    const {layout,footprints}=await loadNavigationData('/models/crystal-palace-vr/');
    if(disposed)return;
    const roomFootprints={...footprints,stations:{...footprints.stations,[cupId]:cupFootprint,...looseFootprints}};
    const plan=createTableLayout(roomFootprints,layout,[...controlViewpoints,cupView,handlingView]);
    const scene=new THREE.Scene();scene.background=new THREE.Color(0x303631);
    const radius=layout.groundRadius;
    const camera=new THREE.PerspectiveCamera(44,1,.05,Math.max(200,radius*12));
    renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
    renderer.outputColorSpace=THREE.SRGBColorSpace;viewport.append(renderer.domElement);
    controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.maxPolarAngle=Math.PI/2-.04;controls.minDistance=1.5;controls.maxDistance=radius*5;
    scene.add(new THREE.HemisphereLight(0xfaf7e7,0x77766c,2.2));
    const sun=new THREE.DirectionalLight(0xffeed3,3);sun.position.set(radius,20,-radius);scene.add(sun);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(radius,36),new THREE.MeshStandardMaterial({color:0x8a775b,roughness:.83,side:THREE.DoubleSide}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;scene.add(floor);
    const grid=new THREE.GridHelper(radius*2,Math.ceil(radius*2),0xbab39c,0x5c5d51);grid.position.y=-.012;grid.material.transparent=true;grid.material.opacity=.4;scene.add(grid);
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
    box(deskFootprint,fixtureMat);blockers.push({name:'internet workstation',polygon:rect(deskFootprint)});
    const stationOwner=new Map(), entries=new Map();
    for(const table of plan.tables){
      const cx=table.row[0],cz=table.row[1];
      const pivot=new THREE.Group();pivot.position.set(cx,0,cz);scene.add(pivot);
      const content=new THREE.Group();content.position.set(-cx,0,-cz);pivot.add(content);
      const model=createTableModel({tables:[table]});models.push(model);content.add(model.group);
      for(const m of table.modules){if(m.stationId)stationOwner.set(m.stationId,table.id);}
      const line=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(table.polygon.map(([x,z])=>new THREE.Vector3(x,.94,z))),new THREE.LineBasicMaterial({color:0xeec879,depthTest:false}));line.visible=false;line.renderOrder=20;content.add(line);
      const e={table,cx,cz,pivot,content,line,ids:table.modules.map(m=>m.stationId).filter(Boolean)};
      entries.set(table.id,e);
      $('[data-select]').append(new Option(table.id+' · '+(e.ids.join(', ')||'worktable'),table.id));
    }
    for(const [id,row] of Object.entries(roomFootprints.stations)){
      const e=entries.get(stationOwner.get(id));
      if(e)box(row,carriedMat,e.content);
      else {box(row,fixtureMat);blockers.push({name:id,polygon:rect(row)});}
    }
    const view=type=>{controls.target.set(0,0,0);camera.position.set(...(type==='top'?[0,radius*2.7,.001]:[radius*1.45,radius*1.8,radius*1.65]));controls.update();};
    view('iso');
    gizmo=new TransformControls(camera,renderer.domElement);scene.add(gizmo.getHelper());gizmo.setSize(.75);
    let selected=null,mode='translate',dragging=false,before=null;
    const undo=[],redo=[];
    function snapshot(){return [...entries.values()].map(e=>({id:e.table.id,sourceIndices:e.table.sourceIndices,stationIds:e.ids,x:round(e.pivot.position.x),z:round(e.pivot.position.z),yaw:round(e.pivot.rotation.y)}));}
    const base=snapshot(), signature=base.map(e=>e.id+':'+e.stationIds.join(',')+':'+e.x+':'+e.z).join('|');
    function data(){return {version:1,kind:'crystal-palace-furniture-layout',units:'metres/radians',register:signature,tables:snapshot()};}
    function valid(d){return d?.version===1&&d.kind==='crystal-palace-furniture-layout'&&d.register===signature&&Array.isArray(d.tables)&&d.tables.length===entries.size&&new Set(d.tables.map(t=>t.id)).size===entries.size&&d.tables.every(t=>entries.has(t.id)&&[t.x,t.z,t.yaw].every(Number.isFinite)&&Math.abs(t.x)<=radius*2&&Math.abs(t.z)<=radius*2&&Math.abs(t.yaw)<=Math.PI*100);}
    function apply(rows){for(const t of rows){const e=entries.get(t.id);e.pivot.position.set(t.x,0,t.z);e.pivot.rotation.set(0,t.yaw,0);}refresh();}
    function changed(previous){if(JSON.stringify(previous)!==JSON.stringify(snapshot())){undo.push(previous);redo.length=0;refresh();say('Unsaved changes · Save layout to keep this arrangement.');}}
    function polygon(e){return e.table.polygon.map(p=>transform(p,e.pivot.position.x,e.pivot.position.z,e.pivot.rotation.y,e.cx,e.cz));}
    function warnings(){if(!selected)return '';const p=polygon(selected), result=[];if(p.some(([x,z])=>Math.hypot(x,z)>radius))result.push('Outside the hall boundary');for(const b of blockers)if(overlap(p,b.polygon))result.push('Overlaps '+b.name);for(const e of entries.values())if(e!==selected&&overlap(p,polygon(e)))result.push('Overlaps '+e.table.id);return result.slice(0,5).join(' · ')||'No footprint overlap detected for selected table.';}
    function refresh(){if(selected){$('[data-x]').value=round(selected.pivot.position.x);$('[data-z]').value=round(selected.pivot.position.z);$('[data-yaw]').value=round(THREE.MathUtils.radToDeg(selected.pivot.rotation.y));$('[data-warnings]').textContent=warnings();}$('[data-undo]').disabled=!undo.length;$('[data-redo]').disabled=!redo.length;}
    function select(e){if(selected)selected.line.visible=false;selected=e;if(e){e.line.visible=true;gizmo.attach(e.pivot);$('[data-select]').value=e.table.id;$('[data-info]').textContent=e.ids.length?'Associated stations: '+e.ids.join(', '):'Standalone fitted worktable';}else gizmo.detach();refresh();}
    function setMode(m){mode=m;gizmo.setMode(m);gizmo.showX=m==='translate';gizmo.showZ=m==='translate';gizmo.showY=m==='rotate';host.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));}setMode('translate');
    function snap(){const on=$('[data-snap]').checked;gizmo.setTranslationSnap(on?.1:null);gizmo.setRotationSnap(on?THREE.MathUtils.degToRad(5):null);}$('[data-snap]').onchange=snap;snap();
    gizmo.addEventListener('dragging-changed',e=>{dragging=e.value;controls.enabled=!dragging;if(dragging)before=snapshot();else if(before){changed(before);before=null;}});
    gizmo.addEventListener('objectChange',()=>{if(selected){selected.pivot.position.y=0;selected.pivot.rotation.x=selected.pivot.rotation.z=0;refresh();}});
    const ray=new THREE.Raycaster(),point=new THREE.Vector3(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-.9);let start=null;
    renderer.domElement.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY,dragging:dragging||!!gizmo.axis,button:e.button};});
    renderer.domElement.addEventListener('pointerup',e=>{if(!start||start.button!==0||start.dragging||dragging||gizmo.axis||Math.hypot(e.clientX-start.x,e.clientY-start.y)>5){start=null;return;}start=null;const r=renderer.domElement.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);if(ray.ray.intersectPlane(plane,point)){const hit=[...entries.values()].find(v=>inside([point.x,point.z],polygon(v)));if(hit)select(hit);}});
    $('[data-select]').onchange=e=>select(entries.get(e.target.value));
    host.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
    host.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view));
    for(const name of ['x','z','yaw'])$('[data-'+name+']').onchange=e=>{if(!selected)return;const old=snapshot(),v=e.target.valueAsNumber;if(!Number.isFinite(v)){refresh();return;}if(name==='yaw')selected.pivot.rotation.y=THREE.MathUtils.degToRad(THREE.MathUtils.clamp(v,-18000,18000));else selected.pivot.position[name]=THREE.MathUtils.clamp(v,-radius*2,radius*2);changed(old);refresh();};
    $('[data-home]').onclick=()=>{if(selected){const old=snapshot();apply(base.filter(t=>t.id===selected.table.id));changed(old);}};
    $('[data-reset]').onclick=()=>{if(window.confirm('Restore all original furniture positions?')){const old=snapshot();apply(base);changed(old);}};
    $('[data-undo]').onclick=()=>{if(undo.length){redo.push(snapshot());apply(undo.pop());say('Unsaved changes · Undo applied.');}};
    $('[data-redo]').onclick=()=>{if(redo.length){undo.push(snapshot());apply(redo.pop());say('Unsaved changes · Redo applied.');}};
    $('[data-save]').onclick=()=>{try{localStorage.setItem(KEY,JSON.stringify(data()));say('Layout saved on this browser. Export JSON for a portable copy.');}catch{say('Browser storage unavailable. Export JSON instead.');}};
    $('[data-export]').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(data(),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='crystal-palace-furniture-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);say('Layout exported. Keep this file to transfer or apply the final arrangement.');};
    $('[data-import]').onclick=()=>$('[data-file]').click();
    $('[data-file]').onchange=async e=>{try{const f=e.target.files[0];if(!f)return;const d=JSON.parse(await f.text());if(!valid(d))throw Error('This layout does not match the current furniture register.');const old=snapshot();apply(d.tables);changed(old);say('Layout imported. Save to keep it on this browser.');}catch(err){say('Could not import: '+err.message);}finally{e.target.value='';}};
    select(entries.values().next().value);
    let restored=false;
    try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(valid(d)){apply(d.tables);restored=true;}}catch{}
    say(restored?'Saved layout restored from this browser.':entries.size+' fitted worktables ready · Arrange freely, then save or export.');
    observer=new ResizeObserver(()=>{const w=viewport.clientWidth,h=viewport.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();});observer.observe(viewport);
    function draw(){if(disposed)return;controls.update();renderer.render(scene,camera);frame=requestAnimationFrame(draw);}draw();
  }catch(error){say('Unable to open the furniture studio: '+error.message);console.error(error);dispose();}
}
