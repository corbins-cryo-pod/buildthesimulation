import {Box3, Group, Vector3} from 'three';

// A single full-size station in the focused room. Render the Palace host's
// live objects directly. Its mirror owns their materials and GPU resources.
export function createProbeDetail(scene){
  let current;
  const midpoint=new Vector3();
  function release(id){
    if(current?.id!==id)return;
    current.anchor.removeFromParent();
    current=null;
  }
  function request(id){
    if(current)release(current.id);
    const anchor=new Group(),group=new Group(),bounds=new Box3();
    anchor.name='Original instrument · '+id;
    anchor.add(group);scene.add(anchor);
    let mirror;
    const clearLive=()=>release(id);
    current={id,group,anchor,bounds,reset:clearLive,clearLive,
      setLive(source,modelBounds){
        if(mirror===source)return;
        mirror=source;
        const box=modelBounds();
        if(box.isEmpty())throw Error('Missing instrument bounds');
        box.getCenter(midpoint);
        group.position.set(-midpoint.x,-box.min.y,-midpoint.z);
        group.add(mirror);
        group.updateWorldMatrix(true,true);
        bounds.copy(box).applyMatrix4(group.matrixWorld);
      }};
    return current;
  }
  function pick(ray){
    if(!current?.group.children.length)return null;
    const hits=[];
    current.group.updateWorldMatrix(true,true);
    current.group.traverseVisible(o=>{
      if(o.geometry&&o.layers.test(ray.layers))o.raycast(ray,hits);
    });
    const hit=hits.sort((a,b)=>a.distance-b.distance)[0];
    if(!hit)return null;
    return {...hit,id:current.id,stationId:current.id,label:current.anchor.name};
  }
  function position(row){
    if(!current)return;
    const [x,z,,,yaw,,y]=row;
    current.anchor.position.set(x,y,z);
    current.anchor.rotation.y=yaw;
    current.anchor.updateMatrixWorld(true);
  }
  return {request,pick,release,position,get:()=>null};
}
