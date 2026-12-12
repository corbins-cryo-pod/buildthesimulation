import * as THREE from 'three';

// Surveyed unused patch of the existing stainless worktop (table-101); dimensions in metres.
// Neither the desk nor these captive inspection samples enter the room's movable register.
export const atlasMount = Object.freeze({x:4.16219,y:.9,z:-3.643,yaw:5.31540,width:.64,depth:.36});
export const atlasView = Object.freeze({id:'atlas',label:'Neural Interface Design Atlas',x:3.17384,y:0,z:-2.96245,yaw:5.31540,pitch:-.45});
export function makeAtlasFixture() {
  const group=new THREE.Group();
  group.name='Neural Interface Design Atlas | anchored specimen tray';
  group.position.set(atlasMount.x,atlasMount.y,atlasMount.z); group.rotation.y=atlasMount.yaw;
  const standard=(color,metalness=0,roughness=.5)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
  const stainless=standard(0xc3c2b3,.80,.31), graphite=standard(0x242621,.18,.58),
    brass=standard(0xbf9f72,.52,.32), ivory=standard(0xe6d1a9,.12,.46);
  function mesh(parent,geo,material,x,y,z){
    const object=new THREE.Mesh(geo,material);
    object.position.set(x,y,z); parent.add(object);return object;
  }
  const box=(parent,mat,x,y,z,w,h,d)=>mesh(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  box(group,stainless,0,.016,0,atlasMount.width,.032,atlasMount.depth);
  box(group,graphite,0,.033,0,.625,.008,.342);
  for(const side of [-1,1]) box(group,brass,side*.313,.043,0,.007,.021,.347);
  box(group,brass,0,.043,.170,.625,.021,.007);
  // The lacquered tilted title board is anchored above the tray, not attached to a camera.
  const board=new THREE.Group();board.position.set(0,.16,-.145);board.rotation.x=-.17;group.add(board);
  box(board,stainless,0,0,0,.632,.218,.016);
  let panelMat=graphite;
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas');c.width=1024;c.height=320;
    const ctx=c.getContext('2d');
    if(ctx){
      ctx.fillStyle='#242621';ctx.fillRect(0,0,c.width,c.height);
      ctx.fillStyle='#c4a775';ctx.fillRect(32,28,960,2);
      ctx.font='600 25px sans-serif';ctx.fillText('CRYSTAL PALACE   /   DESIGN COLLECTION',36,70);
      ctx.fillStyle='#dcc08d';ctx.fillRect(660,40,328,55);
      ctx.fillStyle='#232b28';ctx.font='bold 29px sans-serif';ctx.fillText('NERVE EXPERIMENT  ›',679,78,290);
      ctx.fillStyle='#fff1d6';ctx.font='bold 65px Georgia,serif';ctx.fillText('Neural Interface Design Atlas',32,153,955);
      ctx.fillStyle='#ddc69e';ctx.font='32px sans-serif';ctx.fillText('Choose a specimen or open the nerve experiment',35,213);
      ctx.font='23px sans-serif';ctx.fillText('I   CUFF',36,282);ctx.fillText('II   INTRAFASCICULAR',295,282);ctx.fillText('III   MICROCHANNEL',695,282);
      const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
      panelMat=new THREE.MeshBasicMaterial({map,toneMapped:false});
    }
  }
  const sign=mesh(board,new THREE.PlaneGeometry(.622,.207),panelMat,0,0,.0082);
  sign.name='Atlas experiment sign';
  ['cuff','intrafascicular','microchannel'].forEach((design,i)=>{
    const mount=new THREE.Group();mount.position.set((i-1)*.202,.043,.053);
    mount.name='Inspect '+design;mount.userData.atlasSpecimen=design;group.add(mount);
    mesh(mount,new THREE.CylinderGeometry(.082,.078,.018,32),stainless,0,.010,0);
    mesh(mount,new THREE.CylinderGeometry(.074,.074,.010,32),graphite,0,.023,0);
    if(i===0){
      const cuff=mesh(mount,new THREE.TorusGeometry(.043,.012,8,30,Math.PI*1.57),ivory,0,.044,0);
      cuff.rotation.x=-Math.PI/2;
      for(const x of [-.03,.03]) box(mount,brass,x,.053,0,.012,.009,.022);
    }else if(i===1){
      const shank=box(mount,ivory,0,.042,0,.017,.008,.121);shank.rotation.y=.67;
      for(let j=-1;j<=1;j++)box(mount,brass,j*.017,.049,j*.022,.011,.007,.011);
    }else{
      for(const x of [-.041,-.014,.014,.041])box(mount,ivory,x,.048,0,.009,.04,.091);
      box(mount,brass,-.01,.047,.017,.005,.013,.021);
    }
  });
  return group;
}

// Only visible, nearby physical specimens may capture rays. The room's navigation
// knows about walls, work surfaces, and the current (possibly edited) instrument poses.
export function pickAtlasFixture(fixture,ray,blocked) {
  if(!fixture)return null;
  const hit=ray.intersectObject(fixture,true)[0];
  if(!hit || hit.distance>4 || blocked?.(ray.ray.origin,ray.ray.direction,hit.distance-.006))return null;
  if(hit.object.name==='Atlas experiment sign' && hit.uv?.x>.63 && hit.uv.y>.68)
    return {experiment:true,distance:hit.distance};
  let specimen=hit.object;
  while(specimen && !specimen.userData.atlasSpecimen && specimen!==fixture)specimen=specimen.parent;
  return {design:specimen?.userData.atlasSpecimen,distance:hit.distance};
}

// A local in-world readout, independent of the editable layout and public saves.
export function updateAtlasSign(fixture,view){
  const map=fixture?.getObjectByName('Atlas experiment sign')?.material.map;
  if(!map||!view)return;
  const {result:r,activeId,specimens}=view;
  const active=specimens.find(s=>s.id===activeId);
  const label=r.overlaps.length?'Overlap · '+r.overlaps.join(', '):r.setup.drive?'Passive peak '+r.target.score.toPrecision(3)+' mV':'Zero drive';
  const line=[r.target.id,label,active?.stage||'draft',view.runs.length+(view.runs.length===1?' run':' runs')].join('    /    ');
  if(map.userData.line===line)return;
  map.userData.line=line;
  const ctx=map.image.getContext('2d');
  ctx.fillStyle='#242621';ctx.fillRect(24,173,975,60);
  ctx.fillStyle=r.overlaps.length?'#ff9581':'#94d8cc';ctx.font='bold 30px sans-serif';
  ctx.fillText(line,35,213,950);map.needsUpdate=true;
}
