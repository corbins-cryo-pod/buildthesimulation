// A desktop inspection uses the existing installed object and renderer.
// The camera looks down its calibrated local front. Neighboring cabinets
// cannot block it, even when the visitor can only stand behind the bench.
import {Color,HemisphereLight,PerspectiveCamera,Vector3} from 'three';

export function createInstrumentInspection(){
  const camera=new PerspectiveCamera(38,1,.005,80);
  const fill=new HemisphereLight(0xfff7e6,0xbec8cf,1.65);
  const backdrop=new Color(0x394744),center=new Vector3(),size=new Vector3(),direction=new Vector3();
  const hidden=[];
  return (renderer,scene,handle,width,height,zoom=1)=>{
    const anchor=handle?.anchor;
    if(!anchor?.visible||anchor.parent!==scene||!width||!height||handle.bounds.isEmpty())return false;
    anchor.updateWorldMatrix(true,false);
    handle.bounds.getCenter(center);
    const b=handle.group.userData.equipmentBounds;
    size.set(b[3]-b[0],b[4]-b[1],b[5]-b[2]);
    const small=width<=720;
    // Reserve the panel and the route strip without changing the model.
    const panel=small?0:Math.min(345,width*.45);
    const available=Math.min(width-panel,height*(small?.35:.76));
    const distance=size.length()*.5*Math.sqrt(1+(height/(available*Math.tan(camera.fov*Math.PI/360)))**2);
    direction.set(.36,.38,1).transformDirection(anchor.matrixWorld);
    camera.position.copy(center).addScaledVector(direction,distance);
    camera.lookAt(center);
    camera.zoom=zoom;
    camera.setViewOffset(width,height,panel*.5,small?height*.16:-height*.045,width,height);
    camera.updateMatrixWorld(true);
    const background=scene.background,fog=scene.fog;
    try{
      for(const child of scene.children){
        if(child===anchor||!child.visible||child.isLight)continue;
        hidden.push(child);child.visible=false;
      }
      scene.background=backdrop;scene.fog=null;scene.add(fill);
      renderer.render(scene,camera);
    }finally{
      fill.removeFromParent();scene.background=background;scene.fog=fog;
      for(const child of hidden)child.visible=true;
      hidden.length=0;
    }
    return true;
  };
}
