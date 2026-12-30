// Metric original Ts2-FL GLB geometry. All source controls retain their
// authored coordinates. The separate inert tray is a teaching accessory.
import * as T from 'three';
const vec=(x,y,z)=>new T.Vector3(x,y,z);
export const POSES=Object.freeze({
 whole:Object.freeze({from:[-.90,.60,1.05],target:[-.08,.235,.02]}),
 holder:Object.freeze({from:[-.38,.36,.29],target:[-.035,.203,.0]}),
 turret:Object.freeze({from:[-.000019516655185806095,.165,.07525041331615366],target:[-.000019516655185812526,.12827554868320906,-.02974958668384634]}),
 focus:Object.freeze({from:[-.39,.135,.285],target:[-.075,.065,.105]}),
 stage:Object.freeze({from:[.42,.20,.13],target:[.109,.075,-.087]}),
 tray:Object.freeze({from:[-.43,.36,.23],target:[-.30,.205,0]}),
 camera:Object.freeze({from:[-.42,.40,.54],target:[-.126,.261,.218]})
});
export const TRAY_X=-.30,TRAY_Y=.2034,LIFT=.035;
function required(model,name){const n=model.getObjectByName(name);if(!n)throw Error('Missing exact source part '+name);return n}
function ancestorsVisible(x){for(let n=x;n;n=n.parent)if(!n.visible)return false;return true}
function inside(x,parent){for(let n=x;n;n=n.parent)if(n===parent)return true;return false}
export function buildMicrometerRig(model){
 const root=new T.Group();root.name='07-03 original source and inert tray';root.add(model);
 const carrier=required(model,'SpecimenCarrier'),ruler=required(model,'StageMicrometer'),alternate=required(model,'SpecimenSlide');
 const turret=required(model,'NosepieceIndex'),grip=required(model,'Turret_grip_band'),focus=required(model,'FocusCarriage');
 const knobs=['FineFocusL','FineFocusR'].map(n=>required(model,n)),stageKnob=required(model,'Stage_translation_controls');
 const holder=required(model,'C-S-HS_slide_holder');
 // Authored source alternative is not a second specimen in this exercise.
 alternate.visible=false;root.updateMatrixWorld(true);
 const home={ruler:ruler.position.clone(),turret:turret.quaternion.clone(),focus:focus.position.clone(),stage:carrier.position.clone(),knob:knobs.map(n=>n.quaternion.clone())};
 const sourceRulerWorld=ruler.matrixWorld.clone();
 model.attach(ruler);root.updateMatrixWorld(true);
 const tray=new T.Group();tray.name='Inert teaching tray assembly (not Nikon equipment)';
 function block(name,s,x,y,z,color){const m=new T.Mesh(new T.BoxGeometry(...s),new T.MeshStandardMaterial({color,roughness:.75,metalness:.12}));m.name=name;m.position.set(x,y,z);tray.add(m);return m}
 const trayTop=block('Virtual dry tray', [.106,.006,.054],TRAY_X,TRAY_Y-.003,0,0x9d896a);
 block('Inert tray pedestal',[.10,.199,.055],TRAY_X,.0995,0,0x57534a);root.add(tray);
 const q=new T.Quaternion(),y=vec(0,1,0),x=vec(1,0,0);
 function setMechanics(s){
  turret.quaternion.copy(home.turret).multiply(q.setFromAxisAngle(y,s.objective===20?-2*Math.PI/5:0));
  const um=s.focusHalfUm/2;
  focus.position.copy(home.focus);focus.position.y+=um*1e-6;
  knobs.forEach((n,i)=>n.quaternion.copy(home.knob[i]).multiply(q.setFromAxisAngle(x,um/200*2*Math.PI)));
  carrier.position.copy(home.stage);carrier.position.x-=s.xUm*1e-6;carrier.position.z+=s.yUm*1e-6;
  root.updateMatrixWorld(true);
 }
 function seated(){root.updateMatrixWorld(true);return model.worldToLocal(carrier.localToWorld(home.ruler.clone()))}
 const parked=()=>vec(TRAY_X,TRAY_Y,0);
 function place(s){setMechanics(s);ruler.position.copy(s.location==='holder'?seated():parked());root.updateMatrixWorld(true)}
 function motion(from,to){
  setMechanics(to);
  const a=from.location==='holder'?seated():parked(),b=to.location==='holder'?seated():parked();
  const safe=Math.max(a.y,b.y)+LIFT;
  return [a,vec(a.x,safe,a.z),vec(b.x,safe,b.z),b];
 }
 function sample(points,t){
  if(!Array.isArray(points)||points.length!==4||!Number.isFinite(t))throw Error('Invalid inert transfer interpolation');
  const f=T.MathUtils.clamp(t,0,1);
  if(f===1)return points[3].clone();
  const scaled=f*3,i=Math.min(2,Math.floor(scaled));return points[i].clone().lerp(points[i+1],scaled-i);
 }
 function poseAt(points,t){ruler.position.copy(sample(points,t));root.updateMatrixWorld(true)}
 function firstHit(ray){
  root.updateMatrixWorld(true);const h=ray.intersectObject(root,true).find(q=>ancestorsVisible(q.object));
  if(!h)return null;
  const o=h.object;
  let action=null;
  if(inside(o,ruler)||o===holder||o===trayTop)action='transfer';
  else if(inside(o,grip))action='index';
  else if(knobs.some(n=>inside(o,n)))action='focus';
  else if(inside(o,stageKnob))action='stage';
  // The camera head, all static optical and casing geometry remain blockers.
  return {action,name:o.name,object:o,distance:h.distance,point:h.point.clone()};
 }
 function sourcePose(){root.updateMatrixWorld(true);return {ruler:ruler.matrixWorld.toArray(),carrier:carrier.matrixWorld.toArray(),turret:turret.matrixWorld.toArray(),focus:focus.matrixWorld.toArray(),knobs:knobs.map(n=>n.matrixWorld.toArray()),sourceRulerWorld:sourceRulerWorld.toArray()}}
 return {root,model,carrier,ruler,alternate,turret,grip,focus,knobs,stageKnob,holder,tray,trayTop,home,place,motion,poseAt,sample,firstHit,sourcePose};
}
