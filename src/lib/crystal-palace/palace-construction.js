import {twoHandTransform} from './two-hand-transform.js';
import * as THREE from 'three';
import {createDeviceLibrary,makeCustomTable,validTableSpec} from './scene-editor-assets.js';
import {createTableModel} from './table-model.js';
import {makeWorkstation,deskFootprint} from './workstation-fixture.js';
import {navigationFromData} from './palace-navigation.js';
import zones from '../../data/equipment/zones.json' with {type:'json'};

const KEY='palace.furniture-studio.approved.v1';
const round=n=>Math.round(n*10000)/10000;
const rect=([x,z,w,d,a])=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>[x+u*Math.cos(a)+v*Math.sin(a),z-u*Math.sin(a)+v*Math.cos(a)]);
const defaultSpec=()=>({shape:'curved',width:2,depth:1,radius:3,arc:60,height:.9});
const copy=v=>JSON.parse(JSON.stringify(v));
const transform=(p,x,z,a)=>[x+p[0]*Math.cos(a)+p[1]*Math.sin(a),z-p[0]*Math.sin(a)+p[1]*Math.cos(a)];
export function constructionRegister(plan){return plan.tables.map(t=>t.id+':'+t.modules.map(m=>m.stationId).filter(Boolean).join(',')+':'+round(t.row[0])+':'+round(t.row[1])).join('|');}
export function constructionData(register,rows){return {version:2,kind:'crystal-palace-furniture-layout',units:'metres/radians',register,editableWorkstation:true,tables:copy(rows)};}
export function validateConstruction(d,register,tableIds,deviceIds,radius){
  return d?.version===2&&d.kind==='crystal-palace-furniture-layout'&&d.register===register&&Array.isArray(d.tables)&&d.tables.length<=1200&&new Set(d.tables.map(t=>t.id)).size===d.tables.length&&d.tables.every(t=>typeof t.id==='string'&&t.id.length<100&&[t.x,t.y,t.z,t.yaw].every(Number.isFinite)&&Math.abs(t.x)<=radius*2&&Math.abs(t.z)<=radius*2&&t.y>=0&&t.y<=8&&Math.abs(t.yaw)<=Math.PI*100&&(t.kind==='table'?tableIds.has(t.id)&&t.y===0:t.kind==='device'?deviceIds.has(t.source):t.kind==='custom'&&validTableSpec(t.spec)&&t.y===0));
}
export function createConstructionMode({scene,host,layout,footprints,plan,base,onNavigation,onActive,announce,prepare,onChange}){
  const root=new THREE.Group();root.name='Palace construction draft';root.visible=false;scene.add(root);
  const library=createDeviceLibrary(base), tableMap=new Map(plan.tables.map(t=>[t.id,t])), deviceMap=new Map([...Object.entries(footprints.stations),['atrium-workstation',deskFootprint]]);
  const signature=constructionRegister(plan), entries=new Map(), resources=[];
  const original=[...plan.tables.map(t=>({id:t.id,kind:'table',source:null,spec:null,sourceIndices:t.sourceIndices,stationIds:t.modules.map(m=>m.stationId).filter(Boolean),x:round(t.row[0]),y:0,z:round(t.row[1]),yaw:0})),...Array.from(deviceMap,([id,row])=>({id:'device:'+id,kind:'device',source:id,spec:null,sourceIndices:[],stationIds:[],x:round(plan.revisedFootprints?.stations[id]?.[0]??row[0]),y:round(plan.revisedFootprints?.stations[id]?.[6]??row[6]??0),z:round(plan.revisedFootprints?.stations[id]?.[1]??row[1]),yaw:round(plan.defaultPoses?.[id]?.[3]??0)}))];
  let active=false,closed=false,started=false,rows=copy(original),selected=null,placing=false,held=null,pending=null,undo=[],redo=[],counter=0,step=0,spec=defaultSpec(),page='main',offset=0,deviceGroup=null,message='Choose Empty room or continue from the original layout.',confirmEmpty=false,deviceDetail=false;
  const panelCanvas=document.createElement('canvas');panelCanvas.width=960;panelCanvas.height=720;const ctx=panelCanvas.getContext('2d');
  const tex=new THREE.CanvasTexture(panelCanvas);tex.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(1.24,.93),new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,depthTest:false}));
  panel.renderOrder=999;panel.visible=false;scene.add(panel);
  const marker=new THREE.Mesh(new THREE.RingGeometry(.08,.105,32),new THREE.MeshBasicMaterial({color:0xe8c381,side:THREE.DoubleSide,depthTest:false}));marker.rotation.x=-Math.PI/2;marker.visible=false;scene.add(marker);
  const outline=new THREE.BoxHelper(new THREE.Object3D(),0xe8c381);outline.visible=false;scene.add(outline);
  const desktop=document.createElement('section');desktop.hidden=true;desktop.style.cssText='border:1px solid #9c9076;padding:10px;display:none;gap:6px;flex-wrap:wrap;align-items:center';host.append(desktop);
  const buttons=[];const ray=new THREE.Raycaster();ray.far=25;const point=new THREE.Vector3(), quat=new THREE.Quaternion();
  const floorPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0);
  const fallbackMat=new THREE.MeshStandardMaterial({color:0x8b9892,roughness:.65});
  let grid=null;
  const snap=value=>step?Math.round(value/step)*step:value;
  function replaceGrid(){
    if(grid){grid.removeFromParent();grid.geometry.dispose();grid.material.dispose();grid=null;}
    if(!step)return;
    const divisions=2*Math.ceil(layout.groundRadius/step);
    grid=new THREE.GridHelper(divisions*step,divisions,0xc1a67b,0x848477);
    grid.position.y=.015;grid.material.transparent=true;grid.material.opacity=.25;root.add(grid);
  }
  function getRow(){return rows.find(r=>r.id===selected);}
  function label(r){return r.kind==='device'?(r.source==='atrium-workstation'?'Internet workstation':library.sources.get(r.source)?.label||r.source):r.kind==='custom'?'Custom '+r.spec.shape+' table':r.id;}
  function snapshot(){return copy(rows);}
  function setMessage(m){message=m;announce(m);paint();}
  function unique(prefix){let id;do{id=prefix+':vr-'+(++counter);}while(rows.some(r=>r.id===id)||entries.has(id));return id;}
  function install(e,model){
    const row=deviceMap.get(e.source);if(!model||!row)return false;
    e.content.clear();const offset=new THREE.Group();offset.position.set(-row[0],-(row[6]??0),-row[1]);offset.add(model);e.content.add(offset);return true;
  }
  function make(r){
    const pivot=new THREE.Group(),content=new THREE.Group();pivot.add(content);root.add(pivot);
    const e={pivot,content,source:r.source,kind:r.kind,spec:r.spec};
    if(r.kind==='table'){
      const t=tableMap.get(r.id),model=createTableModel({tables:[t]});resources.push(model);content.add(model.group);content.position.set(-t.row[0],0,-t.row[1]);
      e.polygon=t.polygon.map(([x,z])=>[x-t.row[0],z-t.row[1]]);e.height=t.row[5];
    }else if(r.kind==='custom'){
      const model=makeCustomTable(r.spec);resources.push(model);content.add(model.group);e.polygon=model.polygon;e.height=r.spec.height;
    }else{
      const row=deviceMap.get(r.source),[x,z,w,d,a,top=.9,bottom=0]=row;
      e.polygon=rect([0,0,w,d,a]);e.height=top-bottom;
      if(r.source==='atrium-workstation'){
        const c=document.createElement('canvas');c.width=256;c.height=160;const g=c.getContext('2d');g.fillStyle='#26332e';g.fillRect(0,0,256,160);g.fillStyle='#dfd4b6';g.font='14px monospace';g.fillText('BUILD THE SIMULATION',44,78);const model=makeWorkstation(c);install(e,model.group);e.height=1.75;
      }else if(!install(e,library.clone(r.source))){
        const g=new THREE.BoxGeometry(w*2,Math.max(.03,top-bottom),d*2),m=new THREE.Mesh(g,fallbackMat);m.position.y=(top-bottom)/2;m.rotation.y=a;content.add(m);resources.push({dispose:()=>g.dispose()});
      }
    }
    prepare?.(pivot);entries.set(r.id,e);return e;
  }
  function sync(){
    for(const e of entries.values())e.pivot.visible=false;
    for(const r of rows){let e=entries.get(r.id);if(e&&e.kind==='custom'&&JSON.stringify(e.spec)!==JSON.stringify(r.spec)){e.pivot.removeFromParent();entries.delete(r.id);e=null;}if(!e)e=make(r);e.pivot.visible=true;e.pivot.position.set(r.x,r.y,r.z);e.pivot.rotation.set(0,r.yaw,0);}
    if(selected&&!getRow())selected=null;
    updateOutline();paint();
  }
  function updateOutline(){const e=entries.get(selected);outline.visible=active&&!!getRow()&&!!e;if(outline.visible){e.pivot.updateWorldMatrix(true,true);outline.setFromObject(e.pivot);}}
  function collisionRows(){
    const benches=[],stations={};
    for(const r of rows){
      const e=entries.get(r.id);if(!e)continue;
      if(r.kind==='device'){const row=deviceMap.get(r.source);stations[r.id]=[r.x,r.z,row[2],row[3],row[4]+r.yaw,r.y+e.height,r.y];continue;}
      // Conservative short rectangular slices for curved tops, rather than blocking the entire inside of the arc.
      const p=e.polygon,half=p.length/2;
      if(p.length>4&&Number.isInteger(half)){
        for(let i=0;i<half-1;i++){const a=p[i],b=p[i+1],c=p[p.length-2-i],d=p[p.length-1-i];const poly=[a,b,c,d].map(v=>transform(v,r.x,r.z,r.yaw));const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);benches.push([(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2,(Math.max(...xs)-Math.min(...xs))/2,(Math.max(...zs)-Math.min(...zs))/2,0,e.height,0]);}
      }else{
        const poly=p.map(v=>transform(v,r.x,r.z,r.yaw)),xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);benches.push([(Math.max(...xs)+Math.min(...xs))/2,(Math.max(...zs)+Math.min(...zs))/2,(Math.max(...xs)-Math.min(...xs))/2,(Math.max(...zs)-Math.min(...zs))/2,0,e.height,0]);
      }
    }
    return {benches,stations,doorways:footprints.doorways};
  }
  function rebuild(){try{onNavigation(navigationFromData(layout,collisionRows()));}catch{onNavigation(navigationFromData(layout,{benches:[],stations:{},doorways:footprints.doorways}));setMessage('Draft blocks the original entry points; wall-only navigation is active.');}}
  function commit(before){if(JSON.stringify(before)===JSON.stringify(rows))return;undo.push(before);if(undo.length>40)undo.shift();redo=[];sync();rebuild();}
  function undoEdit(){if(pending){cancel();return;}if(!undo.length)return;redo.push(snapshot());rows=undo.pop();placing=false;held=null;sync();rebuild();setMessage('Undo applied.');}
  function redoEdit(){if(pending){cancel();return;}if(!redo.length)return;undo.push(snapshot());rows=redo.pop();placing=false;held=null;sync();rebuild();setMessage('Redo applied.');}
  function save(){if(pending||held){setMessage('Finish or cancel the current placement before saving.');return false;}try{localStorage.setItem(KEY,JSON.stringify(constructionData(signature,rows)));setMessage('Layout saved on this headset. Return later to continue or export from Layout Studio.');return true;}catch{setMessage('Storage unavailable. Keep the draft open and export on screen.');return false;}}
  function restoreSaved(){try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(!validateConstruction(d,signature,tableMap,deviceMap,layout.groundRadius)){setMessage('No compatible saved layout on this device.');return;}const old=snapshot();rows=copy(d.tables);commit(old);setMessage('Saved layout opened.');}catch{setMessage('Saved layout could not be opened.');}}
  function empty(){if(!confirmEmpty){confirmEmpty=true;setMessage('Select Confirm empty room to clear all movable objects.');return;}const old=snapshot();rows=[];selected=null;placing=false;confirmEmpty=false;commit(old);setMessage('Empty room ready. Add tables and equipment.');}
  function add(kind,source){if(pending)cancel();const old=snapshot(),id=unique(kind==='device'?'copy':'custom'),r={id,kind,source:source??null,spec:kind==='custom'?copy(spec):null,sourceIndices:[],stationIds:[],x:0,y:0,z:0,yaw:0};rows.push(r);selected=id;pending={before:old,id};sync();entries.get(id).pivot.visible=false;outline.visible=false;placing=true;panel.visible=false;setMessage('Aim at the floor or tabletop and press trigger to place.');}
  function deviceList(){return Array.from(deviceMap.keys()).filter(id=>deviceGroup==='props'?!/^\d{2}-\d{2}$/.test(id):deviceGroup?id.startsWith(deviceGroup+'-'):true);}
  function action(key){
    if(pending&&key!=='save')cancel();
    if(key!=='empty')confirmEmpty=false;
    const r=getRow();
    if(key==='empty')empty();
    else if(key==='original'){const old=snapshot();rows=copy(original);selected=null;placing=false;commit(old);setMessage('Original arrangement restored.');}
    else if(key==='saved')restoreSaved();
    else if(key==='save')save();
    else if(key==='exit')exit();
    else if(key==='undo')undoEdit();
    else if(key==='redo')redoEdit();
    else if(key==='devices'||key==='furniture'||key==='main'){page=key;offset=0;if(key==='devices')deviceGroup=null;paint();}
    else if(key.startsWith('group:')){deviceGroup=key.slice(6);page='devices';offset=0;paint();}
    else if(key==='groups'){deviceGroup=null;offset=0;paint();}
    else if(key==='prev'){offset=Math.max(0,offset-8);paint();}
    else if(key==='next'){offset=Math.min(Math.max(0,Math.floor((deviceList().length-1)/8)*8),offset+8);paint();}
    else if(key.startsWith('device:'))add('device',key.slice(7));
    else if(key==='add-table')add('custom');
    else if(key==='shape'){spec.shape=spec.shape==='curved'?'straight':'curved';paint();}
    else if(key==='grid'){const steps=[0,.1,.25,.5,1];step=steps[(steps.indexOf(step)+1)%steps.length];replaceGrid();paint();}
    else if(key.startsWith('spec:')){const [,name,amount]=key.split(':');const next={...spec,[name]:round(spec[name]+Number(amount))};if(validTableSpec(next))spec=next;paint();}
    else if(key==='move'&&r){placing=true;panel.visible=false;setMessage('Aim at the new location and press trigger.');}
    else if(key==='remove'&&r){const old=snapshot();rows=rows.filter(v=>v.id!==selected);selected=null;placing=false;commit(old);}
    else if(key==='duplicate'&&r){if(r.kind==='table'){setMessage('Use the curved/straight table builder to add new furniture.');return;}const old=snapshot(),d=copy(r);d.id=unique(r.kind==='device'?'copy':'custom');d.x+=step||.25;rows.push(d);selected=d.id;pending={before:old,id:d.id};sync();entries.get(d.id).pivot.visible=false;outline.visible=false;placing=true;panel.visible=false;}
    else if((key==='rotate+'||key==='rotate-')&&r){const old=snapshot();r.yaw=round(r.yaw+(key==='rotate+'?1:-1)*Math.PI/12);commit(old);}
    else if(key==='ring'&&r?.kind==='custom'&&r.spec.shape==='curved'){const old=snapshot(),a=Math.atan2(r.z,r.x);r.x=round(r.spec.radius*Math.cos(a));r.z=round(r.spec.radius*Math.sin(a));r.yaw=round(Math.atan2(-r.x,-r.z));commit(old);}
    else if(key==='detail'&&r?.kind==='device'){const id=r.id;setMessage('Loading detailed model…');library.detail(r.source).then(model=>{if(closed)return;const e=entries.get(id);if(model&&e&&install(e,model)){prepare?.(e.pivot);setMessage('Detailed geometry loaded.');}else setMessage('No separate detailed asset available.');}).catch(()=>setMessage('Detailed model failed to load.'));}
    else if(key==='export'){const url=URL.createObjectURL(new Blob([JSON.stringify(constructionData(signature,rows),null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='crystal-palace-furniture-layout.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
  }
  function paint(){
    if(closed)return;buttons.length=0;ctx.fillStyle='#252c28';ctx.fillRect(0,0,960,720);ctx.strokeStyle='#b3a17e';ctx.lineWidth=3;ctx.strokeRect(10,10,940,700);
    ctx.fillStyle='#e2d0a9';ctx.font='bold 34px Georgia';ctx.fillText('CRYSTAL PALACE · CONSTRUCTION',28,53);ctx.font='20px sans-serif';ctx.fillText(('Selected: '+(getRow()?label(getRow()):'none')+' · '+rows.length+' objects').slice(0,78),30,86);
    function b(x,y,w,h,text,key){ctx.fillStyle='#414943';ctx.fillRect(x,y,w,h);ctx.strokeStyle='#9b9074';ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);ctx.fillStyle='#f1e8d6';ctx.font='22px sans-serif';ctx.fillText(text.slice(0,Math.floor(w/12)),x+10,y+h/2+7);buttons.push({x,y,w,h,key,text});}
    if(page==='main'){
      const items=[[confirmEmpty?'Confirm empty room':'Empty room','empty'],['Original layout','original'],['Furniture builder','furniture'],['Equipment library','devices'],['Move selected','move'],['Remove selected','remove'],['Duplicate','duplicate'],['Detailed model','detail'],['Rotate −15°','rotate-'],['Rotate +15°','rotate+'],['Undo','undo'],['Redo','redo'],[step?'Grid '+step+' m':'Grid off','grid'],['Load saved draft','saved'],['Save draft','save'],['Exit construction','exit']];
      items.forEach(([t,k],i)=>b(30+(i%2)*455,110+Math.floor(i/2)*61,440,52,t,k));
    }else if(page==='devices'){
      if(!deviceGroup){const groups=[...zones.map(z=>[z.id+' '+z.name,'group:'+z.id]),['Loose props & workstation','group:props'],['Back','main']];groups.forEach(([name,key],i)=>b(30+i%2*455,105+Math.floor(i/2)*55,440,49,name,key));}
      else{deviceList().slice(offset,offset+8).forEach((id,i)=>b(30,110+i*51,900,45,label({kind:'device',source:id}), 'device:'+id));
        b(30,530,215,48,'Previous','prev');b(255,530,215,48,'Next','next');b(480,530,215,48,'Categories','groups');b(705,530,225,48,'Back','main');}
    }else{
      b(30,110,900,48,'Shape: '+spec.shape,'shape');
      const fields=spec.shape==='curved'?[['radius','Radius',.25],['arc','Arc degrees',5],['depth','Depth',.1],['height','Height',.05]]:[['width','Width',.25],['depth','Depth',.1],['height','Height',.05]];
      fields.forEach(([k,t,v],i)=>{const y=170+i*64;b(30,y,140,52,'−','spec:'+k+':'+(-v));ctx.fillStyle='#e4d6b8';ctx.font='24px sans-serif';ctx.fillText(t+': '+spec[k],190,y+33);b(790,y,140,52,'+','spec:'+k+':'+v);});
      b(30,450,440,54,'Create table','add-table');b(490,450,440,54,'Align selected to ring','ring');b(30,520,900,48,'Back','main');
    }
    ctx.font='19px sans-serif';ctx.fillStyle='#d4c49f';const words=message.split(' ');let line='',y=635;for(const w of words){if(ctx.measureText(line+' '+w).width>890){ctx.fillText(line,30,y);line=w;y+=25;}else line+=(line?' ':'')+w;}ctx.fillText(line,30,y);tex.needsUpdate=true;
    if(active){desktop.replaceChildren();const title=document.createElement('strong');title.textContent='Construction draft · '+rows.length+' objects';desktop.append(title);for(const item of buttons){const el=document.createElement('button');el.type='button';el.textContent=item.text;el.onclick=()=>action(item.key);desktop.append(el);}const exp=document.createElement('button');exp.textContent='Export layout JSON';exp.onclick=()=>action('export');desktop.append(exp);}
    onChange?.();
  }
  function summon(camera){if(!active)return;if(pending||held)cancel();camera.updateWorldMatrix(true,false);const pos=new THREE.Vector3(),dir=new THREE.Vector3();camera.getWorldPosition(pos);camera.getWorldDirection(dir);dir.y=0;if(dir.lengthSq()<.01)dir.set(0,0,-1);dir.normalize();panel.position.copy(pos).addScaledVector(dir,1.45);panel.position.y=pos.y-.08;panel.lookAt(pos);panel.visible=true;placing=false;paint();}
  function enter(camera,xr){if(closed||active)return;active=true;root.visible=true;desktop.hidden=false;desktop.style.display=xr?'none':'flex';onActive(true);sync();rebuild();if(xr)summon(camera);if(!started){started=true;library.start().then(()=>{if(closed)return;for(const [id,e] of entries)if(e.kind==='device'&&e.source!=='atrium-workstation'){const model=library.clone(e.source);if(model){install(e,model);prepare?.(e.pivot);}}paint();}).catch(()=>setMessage('Device geometry unavailable; footprint guides remain.'));}setMessage('Construction mode: use the menu, or select an object and place it.');}
  function exit(){if(!active)return;if(pending||held)cancel();active=false;root.visible=false;panel.visible=false;marker.visible=false;outline.visible=false;held=null;placing=false;desktop.hidden=true;desktop.style.display='none';onActive(false);announce('Returned to the original scientific simulation. Draft remains available.');}
  function setRay(controller){controller.getWorldPosition(ray.ray.origin);controller.getWorldQuaternion(quat);ray.ray.direction.set(0,0,-1).applyQuaternion(quat);ray.far=25;return ray;}
  function pick(r){root.updateWorldMatrix(true,true);const visible=rows.map(v=>entries.get(v.id)?.pivot).filter(v=>v?.visible);const hits=r.intersectObjects(visible,true);for(const h of hits){if(h.object.material?.visible===false)continue;let n=h.object;while(n&&!visible.includes(n))n=n.parent;if(n){for(const [id,e] of entries)if(e.pivot===n)return id;}}return null;}
  function placement(r,row){
    if(!row)return null;root.updateWorldMatrix(true,true);const hit=r.intersectObjects(rows.filter(v=>v.id!==row.id&&v.kind!=='device').map(v=>entries.get(v.id).pivot),true).find(h=>h.object.material?.visible!==false&&h.point.y>.5);
    if(row.kind==='device'&&hit){point.copy(hit.point);}else if(!r.ray.intersectPlane(floorPlane,point))return null;
    const x=snap(point.x),z=snap(point.z),y=row.kind==='device'&&hit?round(hit.point.y):0;
    if(Math.hypot(x,z)>layout.groundRadius-.2||r.ray.origin.distanceTo(point)>24)return null;return {x,z,y};
  }
  function click(r){if(!active)return false;
    if(panel.visible){panel.updateMatrixWorld(true);const h=r.intersectObject(panel)[0];if(h?.uv){const x=h.uv.x*960,y=(1-h.uv.y)*720,b=buttons.find(v=>x>=v.x&&x<=v.x+v.w&&y>=v.y&&y<=v.y+v.h);if(b)action(b.key);return true;}}
    if(placing&&getRow()){const p=placement(r,getRow());if(p){const old=pending?.before??snapshot();Object.assign(getRow(),p);pending=null;placing=false;marker.visible=false;commit(old);setMessage('Object placed.');}return true;}
    const id=pick(r);if(id){selected=id;updateOutline();paint();return true;}return false;
  }
  const dragMatrix=new THREE.Matrix4(), dragPosition=new THREE.Vector3(), dragAngles=new THREE.Euler(0,0,0,'YXZ');
  function rebase(controller){
    const pivot=entries.get(selected).pivot;
    controller.updateWorldMatrix(true,false);pivot.updateWorldMatrix(true,false);
    held.controller=controller;held.inverse=controller.matrixWorld.clone().invert();held.initial=pivot.matrixWorld.clone();
    held.partner=null;held.pair=null;
  }
  function gripStart(controller){
    if(!active||placing)return;
    const id=pick(setRay(controller));
    if(!id)return;
    if(held){
      if(id!==selected||held.controller===controller||held.partner)return;
      const pivot=entries.get(selected).pivot;pivot.updateWorldMatrix(true,false);
      held.partner=controller;held.pair=twoHandTransform(held.controller,controller,pivot.matrixWorld,true);
      return;
    }
    selected=id;held={before:snapshot()};rebase(controller);
    panel.visible=false;updateOutline();paint();
  }
  function gripEnd(controller){
    if(!held||(held.controller!==controller&&held.partner!==controller))return;
    if(held.partner){rebase(held.partner===controller?held.controller:held.partner);return;}
    const old=held.before;held=null;commit(old);marker.visible=false;
  }
  function frame(controllers,axes){
    if(!active)return;
    const row=getRow();
    if(held&&row){
      held.controller.updateWorldMatrix(true,false);
      const matrix=held.pair?held.pair(axes):dragMatrix.multiplyMatrices(held.controller.matrixWorld,held.inverse).multiply(held.initial);
      dragPosition.setFromMatrixPosition(matrix);dragAngles.setFromRotationMatrix(matrix,'YXZ');
      if(Math.hypot(dragPosition.x,dragPosition.z)<=layout.groundRadius-.2){
        row.x=snap(dragPosition.x);row.z=snap(dragPosition.z);row.y=row.kind==='device'?THREE.MathUtils.clamp(dragPosition.y,0,8):0;
        row.yaw=step?Math.round(dragAngles.y/(Math.PI/36))*Math.PI/36:dragAngles.y;
        const pivot=entries.get(selected).pivot;pivot.position.set(row.x,row.y,row.z);pivot.rotation.y=row.yaw;updateOutline();
      }
    }
    marker.visible=false;for(const item of controllers){item.aiming=false;item.line.visible=item.controller.visible;item.line.scale.z=4;item.line.material.color.setHex(0xe8c381);if(placing&&getRow()&&item.controller.visible){const p=placement(setRay(item.controller),getRow());if(p){marker.position.set(p.x,p.y+.02,p.z);marker.visible=true;item.line.scale.z=ray.ray.origin.distanceTo(marker.position);if(pending){const e=entries.get(selected);e.pivot.visible=true;e.pivot.position.set(p.x,p.y,p.z);}}}}}
  function cancel(){if(pending){rows=pending.before;pending=null;selected=null;sync();}if(held){rows=held.before;held=null;sync();}placing=false;marker.visible=false;setMessage('Placement cancelled.');}
  return {get twoHanded(){return !!held?.partner;},get active(){return active;},get placing(){return placing||!!held;},enter,exit,summon,click,setRay,frame,gripStart,gripEnd,undo:undoEdit,cancel,rotate(){action('rotate+');},save,
    hidePanel(){panel.visible=false;marker.visible=false;},
    menuModel(){return {title:page==='devices'?(deviceGroup?'Equipment library · '+(zones.find(z=>z.id===deviceGroup)?.name||'Loose props')+' · '+(Math.floor(offset/8)+1)+' / '+Math.max(1,Math.ceil(deviceList().length/8)):'Choose an equipment category'):page==='furniture'?'Furniture builder':getRow()?'Selected: '+label(getRow()):'Construction tools',items:buttons.map(({key,text})=>{if(key.startsWith('spec:')){const [,name,delta]=key.split(':');return {key,text:(Number(delta)>0?'+ ':'− ')+name+' · '+spec[name]+(name==='arc'?'°':' m')};}return {key,text};}),message};},
    menuAction(key){action(key);return {placing:placing||!!held,active,message};},
    sessionEnd(){if(held)cancel();panel.visible=false;if(active)desktop.style.display='flex';},dispose(){closed=true;library.dispose();resources.forEach(r=>r.dispose());root.removeFromParent();panel.removeFromParent();marker.removeFromParent();outline.removeFromParent();panel.geometry.dispose();panel.material.dispose();tex.dispose();marker.geometry.dispose();marker.material.dispose();outline.geometry.dispose();outline.material.dispose();grid?.geometry.dispose();grid?.material.dispose();fallbackMat.dispose();desktop.remove();}};
}
