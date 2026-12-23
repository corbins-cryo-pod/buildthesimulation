import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';

function release(root){
  const set=new Set();
  root.traverse(obj=>{
    if(obj.geometry)set.add(obj.geometry);
    if(obj.isInstancedMesh)set.add(obj);
    for(const m of [obj.material].flat())if(m){
      set.add(m);
      for(const v of Object.values(m))if(v?.isTexture)set.add(v);
    }
  });
  for(const v of set){v.source?.data?.close?.();v.dispose();}
}

export async function loadModel(url,signal){
  const file=new URL(url,location.href);
  const response=await fetch(file,{signal});
  if(!response.ok)throw Error('Missing asset');
  let data=await response.arrayBuffer();
  const h=new Uint8Array(data);
  if(h[0]===31&&h[1]===139){
    data=await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  signal.throwIfAborted();
  const result=await new GLTFLoader().parseAsync(data,new URL('.',file).href);
  const root=result.scene;
  if(signal.aborted){release(root);signal.throwIfAborted();}
  return bounds(root);
}

function bounds(root){
  const box=new T.Box3();
  root.updateMatrixWorld(true);
  root.traverseVisible(o=>{
    if(!o.geometry||o.material?.visible===false)return;
    if(o.isInstancedMesh && !o.boundingBox)o.computeBoundingBox();
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
    box.union((o.boundingBox||o.geometry.boundingBox).clone().applyMatrix4(o.matrixWorld));
  });
  const size=box.getSize(new T.Vector3());
  const span=Math.max(...size);
  if(!Number.isFinite(span)||span<=0){release(root);throw Error('Invalid bounds');}
  return {root,box,size,span};
}

async function loadInspection(item,signal){
  if(!item.visit)return loadModel(item.url,signal);
  const {phaseView}=await import('./phase-view.js');
  signal.throwIfAborted();
  const {part,rest,entries}=phaseView(item.id,item.visit);
  release(rest);
  if(part.getObjectByName('Support · '+item.id)){
    const {installChassis}=await import('../instrument-chassis.js');
    try{await installChassis(part,item.id,()=>signal.aborted,signal);}
    catch(e){if(!signal.aborted)console.warn('Using workflow support',item.id,e);}
    if(signal.aborted){release(part);signal.throwIfAborted();}
  }
  item.entries=entries;
  return bounds(part);
}

function shadow(){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),r=ctx.createRadialGradient(64,64,0,64,64,64);
  r.addColorStop(0,'rgba(0,0,0,.64)');r.addColorStop(.6,'rgba(0,0,0,.31)');r.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=r;ctx.fillRect(0,0,128,128);
  const s=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(c),transparent:true,depthWrite:false,side:T.DoubleSide
  }));
  s.rotation.x=-Math.PI/2;
  return s;
}

const views={iso:[.57,.36,1],front:[0,0,1],top:[0,1,.0001],side:[1,0,0]};
const length=v=>v<.001?Math.round(v*1e6)+' µm':v<1?+(v*1000).toPrecision(4)+' mm':+v.toPrecision(4)+' m';

export function createViewer(canvas,plates,caption) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.autoClear=false;
  const camera=new T.OrthographicCamera(-1,1,1,-1,.001,100);
  camera.position.set(...views.iso).setLength(6);
  const controls=new OrbitControls(camera,canvas);
  controls.minZoom=.28;controls.maxZoom=30;controls.zoomSpeed=.9;controls.enableDamping=false;
  const mapper=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  const env=mapper.fromScene(room,.03);room.dispose();mapper.dispose();
  let width=0,height=0,items=[],request,wire=false,disposed=false,frame=0;
  const pickRay=new T.Raycaster();
  function resize(){
    width=canvas.clientWidth;height=canvas.clientHeight;
    if(width&&height)renderer.setSize(width,height,false);
    draw();
  }
  function draw(){
    if(disposed||!height||!width)return;
    if(frame)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      renderer.setScissorTest(false);renderer.clear();
      const count=items.length;
      if(!count)return;
      const w=width/count;
      // Identical projection, pose and zoom for both normalized models.
      const half=Math.max(.77,.79*height/w);
      camera.top=half;camera.bottom=-half;camera.left=-half*w/height;camera.right=half*w/height;
      camera.updateProjectionMatrix();
      renderer.setScissorTest(true);
      for(const [i,item] of items.entries()){
        if(!item.scene)continue;
        renderer.setScissor(i*w,0,w,height);renderer.setViewport(i*w,0,w,height);
        renderer.render(item.scene,camera);
      }
      renderer.setScissorTest(false);
    });
  }
  function pose(id='iso'){
    camera.position.set(...views[id]).setLength(6);
    controls.target.set(0,0,0);camera.zoom=1;
    controls.update();draw();
  }
  function applyWire(item){
    item.root?.traverse(obj=>{
      if(!obj.isMesh)return;
      for(const mat of [obj.material].flat())mat.wireframe=wire;
    });
  }
  function clear(){
    request?.abort();
    for(const i of items)if(i.scene)release(i.scene);
    items=[];plates.replaceChildren();caption.textContent='';
  }
  function display(list){
    clear();request=new AbortController();
    const {signal}=request;
    items=list.map(spec=>{
      const {title}=spec;
      const label=document.createElement('div'),name=document.createElement('strong'),status=document.createElement('span');
      name.textContent=title;status.textContent='Loading geometry…';
      label.append(name,status);plates.append(label);
      return {...spec,status};
    });
    pose();
    for(const item of items)loadInspection(item,signal).then(({root,size,span,box})=>{
      if(signal.aborted){release(root);return;}
      const scene=new T.Scene(),base=new T.Group(),ground=shadow();
      base.add(root);base.scale.setScalar(1/span);
      base.position.copy(box.getCenter(new T.Vector3())).multiplyScalar(-1/span);
      ground.scale.set(Math.max(.22,size.x/span*1.68),Math.max(.25,size.z/span*1.68),1);
      ground.position.y=-size.y/span/2-.008;
      scene.environment=env.texture;scene.environmentIntensity=.6;
      const key=new T.DirectionalLight(0xfff5e3,1.9),rim=new T.DirectionalLight(0xc3edff,1.4);
      key.position.set(2,4,3);rim.position.set(-2,3,-3);
      scene.add(base,ground,key,rim,new T.HemisphereLight(0xf8fcff,0xbbab9d,1.1));
      Object.assign(item,{root,scene});applyWire(item);
      item.status.textContent=[...size].map(length).join(' × ');
      if(item.entries)item.ready(item.entries,(entry)=>mark(item,entry.mesh,entry.label));
      draw();
    }).catch(()=>{
      if(!signal.aborted)item.status.textContent=item.visit?'Preview unavailable · use Visit in lab':'3D unavailable · open the source under Versions';
    });
  }
  let start;
  function down(e){start=[e.clientX,e.clientY];}
  function up(e){
    if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return;
    const rect=canvas.getBoundingClientRect(),ratio=(e.clientX-rect.left)/rect.width*items.length;
    const item=items[Math.floor(ratio)];
    for(const i of items)if(i.outline)i.outline.visible=false;
    caption.textContent='';draw();
    if(!item?.root)return;
    pickRay.setFromCamera({x:(ratio%1)*2-1,y:1-(e.clientY-rect.top)/rect.height*2},camera);
    const pick=pickRay.intersectObjects(item.entries?.map(e=>e.mesh)||[],false)[0];
    const target=item.entries?.find(t=>t.mesh===pick?.object);
    if(target){mark(item,target.mesh,target.label);return;}
    const hit=pickRay.intersectObject(item.root,true).find(h=>{
      if(!h.object.isMesh||h.object.material?.visible===false)return false;
      for(let o=h.object;o;o=o.parent)if(!o.visible)return false;
      return true;
    });
    if(!hit)return;
    mark(item,hit.object,null,hit.instanceId);
  }
  function mark(item,m,label,instanceId){
    for(const i of items)if(i.outline)i.outline.visible=false;
    const name=label||m.name||m.parent?.name||'Mesh '+m.id;
    caption.textContent=[item.title,name.replaceAll('_',' '),m.material?.name].filter(Boolean).join(' · ');
    if(!item.outline){
      const line=new T.Box3Helper(new T.Box3(),0xffbe65);
      line.material.depthTest=false;line.renderOrder=100;item.outline=line;item.scene.add(line);
    }
    if(m.isInstancedMesh&&instanceId!==undefined){
      const matrix=new T.Matrix4();m.getMatrixAt(instanceId,matrix);
      m.geometry.computeBoundingBox();
      item.outline.box.copy(m.geometry.boundingBox).applyMatrix4(matrix.premultiply(m.matrixWorld));
    }else item.outline.box.setFromObject(m);
    item.outline.visible=true;
    if(label){
      const box=item.outline.box,size=box.getSize(new T.Vector3());
      const extent=Math.max(...size,.045);
      box.expandByScalar(.004);
      camera.position.sub(controls.target);
      box.getCenter(controls.target);
      camera.position.add(controls.target);
      camera.zoom=T.MathUtils.clamp(.42/extent,1.3,6);
      controls.update();
    }
    draw();
  }
  controls.addEventListener('change',draw);
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointerup',up);
  const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
  return {display,pose,clear(){clear();draw();},zoom(amount){
    camera.zoom=T.MathUtils.clamp(camera.zoom*amount,controls.minZoom,controls.maxZoom);draw();
  },wire(value){wire=value;items.forEach(applyWire);draw();},dispose(){
    disposed=true;cancelAnimationFrame(frame);observer.disconnect();clear();controls.dispose();
    canvas.removeEventListener('pointerdown',down);canvas.removeEventListener('pointerup',up);
    env.dispose();renderer.dispose();
  }};
}
