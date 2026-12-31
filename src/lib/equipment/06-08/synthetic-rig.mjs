import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
// Independent dimensionless network diagram. Dimensions are display layout, not instrument/port geometry.
export function createRig(canvas,action,authority){
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));
 const scene=new THREE.Scene(), root=new THREE.Group();scene.add(root);
 const camera=new THREE.PerspectiveCamera(40,1,.01,20);camera.position.set(0,2.8,3.6);
 const orbit=new OrbitControls(camera,canvas);orbit.target.set(0,.22,0);orbit.minDistance=2;orbit.maxDistance=7;orbit.update();
 scene.add(new THREE.HemisphereLight(0xfff4db,0x777874,2.3));
 const lamp=new THREE.DirectionalLight(0xffffff,2.8);lamp.position.set(1,4,2);scene.add(lamp);
 // Fit the untouched default camera to the complete board bounding box. User orbit is not reset on resize.
 const fitCamera=new THREE.PerspectiveCamera(40,1,.01,20);fitCamera.position.copy(camera.position);fitCamera.lookAt(orbit.target);fitCamera.updateMatrixWorld();
 let fitX=0,fitY=0;const labelRedraw=[];
 const palette={tan:0xcbb794,ink:0x322f2a,steel:0x8f8d83,copper:0xaa714c,flow:0x567f87,alert:0xaa5a42};
 let disposed=false,press=null;
 // r182: a tracked mouse/pen with no held buttons is cleanup, never camera movement.
 const nativeMove=orbit._onPointerMove;
 orbit._onPointerMove=e=>{if(!e.isTrusted)return;if((e.pointerType==='mouse'||e.pointerType==='pen')&&e.buttons===0&&orbit._pointers.includes(e.pointerId)){clearPointer();orbit._onPointerUp(e);return}nativeMove(e)};
 const mat=color=>new THREE.MeshStandardMaterial({color,roughness:.55,metalness:.22});
 function box(name,size,at,color,act=null){const m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat(color));m.name=name;m.position.set(...at);root.add(m);if(act){m.userData.action=act}return m}
 function tube(name,points,color,r=.036){const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));const m=new THREE.Mesh(new THREE.TubeGeometry(path,36,r,12,false),mat(color));m.name=name;root.add(m);return m}
 function plaque(name,text,w,h,at){
  const c=document.createElement('canvas');c.width=640;c.height=180;const g=c.getContext('2d');
  const texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));m.name=name;m.position.set(...at);m.rotation.x=-Math.PI/2;root.add(m);
  let lastText=text;const update=t=>{lastText=t;g.fillStyle='#332f2a';g.fillRect(0,0,640,180);g.fillStyle='#eadbc1';g.font='700 43px "Twentieth Century", Arial, sans-serif';g.textAlign='center';g.textBaseline='middle';t.split('|').forEach((x,i,a)=>g.fillText(x,320,90+(i-(a.length-1)/2)*54,605));texture.needsUpdate=true};update(text);labelRedraw.push(()=>update(lastText));return update;
 }
 const base=box('Conceptual board',[3.2,.10,1.8],[0,-.05,0],palette.steel);
 const source=box('Virtual pressure boundary',[.42,.32,.48],[-1.18,.17,-.37],palette.copper);
 const r1=box('Synthetic resistance R1',[.36,.23,.34],[-.54,.13,-.37],palette.ink);
 const junction=box('Intermediate node',[.14,.14,.14],[0,.1,-.37],palette.tan);
 const r2=box('Synthetic resistance R2',[.36,.23,.34],[.52,.13,-.37],palette.ink);
 const outlet=box('Virtual zero pressure boundary',[.42,.32,.48],[1.18,.17,-.37],palette.steel);
 const line=tube('Series network',[[-1.18,.21,-.37],[-.54,.21,-.37],[0,.21,-.37],[.52,.21,-.37],[1.18,.21,-.37]],palette.flow);
 const sensor=box('Virtual flow observation',[.25,.25,.25],[0,.16,.05],palette.flow);
 tube('Observation branch',[[0,.12,-.37],[0,.12,.05]],palette.steel,.02);
 const p=plaque('Pressure label','P',.62,.19,[-1.18,.012,-.72]);
 const a=plaque('R1 label','R1',.48,.17,[-.54,.012,-.72]);
 const j=plaque('Node label','Node',.48,.17,[0,.012,-.72]);
 const b=plaque('R2 label','R2',.48,.17,[.52,.012,-.72]);
 plaque('Outlet label','Outlet P=0',.64,.19,[1.18,.012,-.72]);
 const s=plaque('Observation label','Sensor',.72,.18,[0,.012,.28]);
 const buttons=[];
 for(const [i,label,id,v] of [[0,'Reachable','profile','reachable'],[1,'Limited','profile','limited'],[2,'Alternate','profile','alternate'],[3,'P zero','zero',null]]){
  const x=-1.11+i*.74;const m=box('Synthetic '+label+' key',[.59,.10,.30],[x,.06,.65],palette.tan,[id,v]);buttons.push(m);
  plaque(label+' key label',label,.56,.22,[x,.114,.65]);
 }
 // Labels lie above keys; they are passive. Make the raycast ownership explicit by using only key list,
 // while raycasting all geometry and resolving labels to their parent key via exact mapping.
 for(const m of root.children){const key=buttons.find(q=>m.name===q.name.slice('Synthetic '.length,-4)+' key label');if(key)m.userData.action=key.userData.action}
 // Include every base, label and physical schematic key in the reference bounds, not merely the fitted center.
 root.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(root);
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const q=new THREE.Vector3(x,y,z).project(fitCamera);fitX=Math.max(fitX,Math.abs(q.x));fitY=Math.max(fitY,Math.abs(q.y))}
 const fitFov=aspect=>THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(20))*Math.max(1,fitX/(aspect*.95),fitY/.95)));
 canvas.style.backgroundColor='var(--viewer-bg)';
 const ray=new THREE.Raycaster(),v=new THREE.Vector2();
 function clearPointer(){press=null}
 let viewportWidth=0,viewportHeight=0;
 function syncViewport(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return false;if(r.width!==viewportWidth||r.height!==viewportHeight){camera.aspect=r.width/r.height;camera.fov=fitFov(camera.aspect);camera.updateProjectionMatrix();renderer.setSize(r.width,r.height,false);viewportWidth=r.width;viewportHeight=r.height}return true}
 function render(){if(disposed||renderer.getContext().isContextLost()||!syncViewport())return;const matte=getComputedStyle(canvas).getPropertyValue('--viewer-bg').trim();scene.background=new THREE.Color(matte||'#e8dfce');renderer.render(scene,camera)}
 const ro=new ResizeObserver(render);
 ro.observe(canvas);orbit.addEventListener('change',render);
 // Canvas textures are rasterized again after the pinned site heading face loads.
 document.fonts?.load('700 43px "Twentieth Century"').then(()=>{if(!disposed){labelRedraw.forEach(draw=>draw());render()}}).catch(()=>{});
 const theme=new MutationObserver(render);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
 const down=e=>{if(!e.isTrusted||e.button!==0||!e.isPrimary||!authority())return;press={id:e.pointerId,x:e.clientX,y:e.clientY,type:e.pointerType};};
 const up=e=>{const q=press;clearPointer();if(!q||!e.isTrusted||!e.isPrimary||e.pointerId!==q.id||e.pointerType!==q.type||e.button!==0||Math.hypot(e.clientX-q.x,e.clientY-q.y)>4||!authority())return;
  const r=canvas.getBoundingClientRect();if(e.clientX<r.left||e.clientX>=r.right||e.clientY<r.top||e.clientY>=r.bottom)return;
  v.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);ray.setFromCamera(v,camera);
  const first=ray.intersectObject(root,true).find(hit=>hit.object.visible);
  if(first?.object.userData.action){action(...first.object.userData.action)}
 };
 const move=e=>{if(press&&(e.pointerId!==press.id||Math.hypot(e.clientX-press.x,e.clientY-press.y)>4||e.pointerType!=='touch'&&e.buttons!==1))clearPointer()};
 canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointermove',move);
 for(const t of ['pointercancel','lostpointercapture','pointerleave'])canvas.addEventListener(t,clearPointer);
 function update(state,result){if(disposed||renderer.getContext().isContextLost())return;
  p('P '+result.final.p.toFixed(3));a('R1 '+result.r1);b('R2 '+result.r2);j('Node '+result.final.node.toFixed(3));s(state.sensor?'Sensor Q '+result.final.q.toFixed(3):'Sensor absent');
  line.material.color.set(result.final.limited?palette.alert:result.final.q>0?palette.flow:palette.steel);sensor.visible=state.sensor;
  buttons.forEach((m,i)=>{m.material.color.set(i<3&&['reachable','limited','alternate'][i]===state.profile?palette.copper:palette.tan)});
  render();
 }
 return {update,clearPointer,nativeLost:()=>renderer.getContext().isContextLost(),dispose(){disposed=true;clearPointer();ro.disconnect();theme.disconnect();orbit.dispose();renderer.dispose();root.traverse(m=>{m.geometry?.dispose();m.material?.map?.dispose();m.material?.dispose()})}};
}
