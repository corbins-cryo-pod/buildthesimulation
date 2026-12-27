import * as T from 'three';
import {buildStudy} from '../../src/lib/registry-plate/studies.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
R.setSize(1520,912);R.outputColorSpace=T.SRGBColorSpace;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.77;
const scene=new T.Scene(),pm=new T.PMREMGenerator(R);
scene.environment=pm.fromScene(new RoomEnvironment(),.025).texture; scene.environmentIntensity=.44;
scene.add(new T.HemisphereLight(0xfff4e6,0x7c6151,.83));
for (const [a,c,p] of [[[.23,-1,2.8],0xfff4dc,2.18],[[-1.1,1,.5],0xdfeaff,.97],[[1,1,-1],0xffe7bc,.84]]){
 let light=new T.DirectionalLight(c,p);light.position.set(...a);scene.add(light)
}
const v=(...args)=>new T.Vector3(...args);
window.draw=(n,flat)=>{
  const group=buildStudy(n);
  scene.add(group);group.updateMatrixWorld(true);
  const bbox=new T.Box3().setFromObject(group),sz=bbox.getSize(v()),c=bbox.getCenter(v()),s=sz.length();
  let dir=flat?[.32,-.61,1.33]:[.67,-1.36,.91],up=flat?[.03,1,0]:[0,0,1];
  const long=sz.z>sz.x*2.1&&sz.z>sz.y*2.1, tall=sz.y>sz.x*1.45&&flat;
  if(long){dir=[.5,-1.5,.38];up=[.99,.16,.35]}
  if(tall){dir=[.66,-.22,1.2];up=[-.98,.35,0]}
  if([252,253,258,159,260].includes(n)&&!flat)dir=[1.56,-.54,1.25];
  if([209,239,42,94,267,265,272,201,224].includes(n))dir=[.28,-1.61,1.25];
  const cam=new T.OrthographicCamera(-1,1,1,-1,s*.001,s*10);
  cam.up.set(...up);cam.position.copy(c).addScaledVector(v(...dir).normalize(),s*3);cam.lookAt(c);cam.updateMatrixWorld(true);
  const bb=new T.Box3(),vert=v(),m=new T.Matrix4();
  group.traverse(o=>{
    if(!o.isMesh)return;
    m.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld);
    const p=o.geometry.attributes.position;
    for(let i=0;i<p.count;i++)bb.expandByPoint(vert.fromBufferAttribute(p,i).applyMatrix4(m));
  });
  const midpoint=bb.getCenter(v()),wh=bb.getSize(v()),aspect=5/3,span=Math.max(wh.x/aspect,wh.y)*.55;
  cam.left=midpoint.x-span*aspect;cam.right=midpoint.x+span*aspect;cam.top=midpoint.y+span;cam.bottom=midpoint.y-span;
  cam.updateProjectionMatrix();R.render(scene,cam);
  // Orthographic detail from the same model, without scaling individual features.
  const part={77:'contacts',98:'contacts',100:'contacts',164:'contacts',172:'contacts',191:'contacts',226:'sensor',227:'ends',229:'led',231:'contacts',235:'contacts',246:'contacts',259:'contacts',265:'contacts',277:'led'}[n];
  if(part){
    const selected=group.children.find(m=>m.name===part);
    const center=new T.Box3().setFromObject(selected).getCenter(v()).applyMatrix4(cam.matrixWorldInverse);
    const detail=span/({226:16,265:33,246:5,172:4,231:19,77:14,98:8,100:10}[n]||5);
    cam.left=center.x-1.6*detail;cam.right=center.x+1.6*detail;cam.top=center.y+detail;cam.bottom=center.y-detail;cam.updateProjectionMatrix();
    const top=[227,164,172,191,235,246,265].includes(n);
    const X=top?1006:30,Y=576;
    R.setScissorTest(true);R.setScissor(X-3,Y-3,486,306);
    R.setClearColor(0x827563,1);R.clear();R.setClearColor(0xe7e4db,1);
    R.setScissor(X,Y,480,300);R.setViewport(X,Y,480,300);
    R.render(scene,cam);R.setScissorTest(false);R.setViewport(0,0,1520,912);R.setClearColor(0,0);
  }
  const data=R.domElement.toDataURL('image/png').split(',')[1];
  scene.remove(group);for(const obj of new Set(group.children.flatMap(c=>[c.geometry,c.material])))obj.dispose();
  return data;
}
