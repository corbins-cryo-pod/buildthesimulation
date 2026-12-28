// Source-backed 4523D six-button group, OEM Fig. 4-3 (printed p.4-3,
// PDF page 53). The donor merges six anonymous grey key meshes; retain
// them and add named frontal surfaces at their authored local centers.
// Exact legends/electrical roles follow the 4523D/4523AD panel, never the
// 4524D N.E.F.O. panel. Label texture and small pulse are authored.
import {buttonLegend} from './lcd.mjs';
import {panelOf} from './device.mjs';
const descriptors=[
 {name:'setup',label:['SET UP'],surface:'Right_SETUP',x:.010,y:.009,type:'unsupported',notice:'SET UP applies bond force in the real instrument. Force calibration is not modeled.'},
 {name:'test',label:['TEST'],surface:'Right_TEST',x:.025,y:.009,type:'unsupported',notice:'TEST activates the real ultrasonic generator. Ultrasonic diagnostics and calibration are not modeled.'},
 {name:'panelReset',label:['RESET'],surface:'Right_RESET',x:.040,y:.009,type:'panelReset'},
 {name:'areaLight',label:['LIGHT'],surface:'Right_LIGHT',x:.010,y:-.006,type:'areaLight',indicator:'light'},
 {name:'loadClamp',label:['CLAMP','OPEN'],surface:'Right_CLAMP_OPEN',x:.025,y:-.006,type:'loadClamp',indicator:'clampOpen'},
 {name:'highReset',label:['HIGH','RESET'],surface:'Right_HIGH_RESET',x:.040,y:-.006,type:'resetHeight',indicator:'resetHigh'}
];
export const RIGHT_PANEL_ROLES=descriptors.map(d=>({name:d.name,surface:d.surface,centerM:[d.x,d.y,.0043],type:d.type}));
export function rightPanel(T,parent,register){
 if(!parent?.isObject3D)throw Error('Missing 4523D Temperature Panel.');
 const items=[];
 for(const d of descriptors){
  const group=new T.Group();group.name=d.surface;group.position.set(d.x,d.y,.0043);parent.add(group);
  const skin=new T.MeshStandardMaterial({color:0x5e605e,roughness:.78});
  const cap=new T.Mesh(new T.CircleGeometry(.0055,32),skin);cap.name=d.surface+' · face';group.add(cap);
  const texture=buttonLegend(T,d.label),ink=new T.MeshBasicMaterial({map:texture,transparent:true,toneMapped:false,depthWrite:false});
  const legend=new T.Mesh(new T.PlaneGeometry(.0094,.0086),ink);legend.position.set(0,-.00045,.0001);group.add(legend);
  const indicator=new T.Mesh(new T.CircleGeometry(.00065,16),new T.MeshBasicMaterial({color:0x303a2e,toneMapped:false}));
  indicator.position.set(0,.0041,.00013);group.add(indicator);
  register(group,{type:d.type,surface:d.surface,...(d.notice?{notice:d.notice}:{})});
  items.push({d,group,cap,legend,indicator,texture,until:0});
 }
 function advance(s,time){
  const p=panelOf(s);
  for(const x of items){
   x.group.position.z=.0043-(time<x.until?.00012:0);
   const on=s.power&&x.d.indicator&&p[x.d.indicator];
   x.indicator.material.color.set(on?0x8edf63:0x303a2e);
  }
 }
 function pulse(action,now){
  if(!Number.isFinite(now))return;
  for(const x of items)if(x.d.surface===action?.surface)x.until=now+160;
 }
 function restoreNeutral(){for(const x of items){x.until=0;x.group.position.z=.0043;}}
 function get(name){return items.find(x=>x.d.name===name)?.group??null;}
 function dispose(){
  for(const x of items){x.group.removeFromParent();for(const o of [x.cap,x.legend,x.indicator]){o.geometry.dispose();o.material.dispose();}x.texture.dispose();}
 }
 return {advance,pulse,restoreNeutral,get,dispose};
}
