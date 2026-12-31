import {sourceGeometry} from './original-model.mjs';
import {TRAYS,ROWS,COLS,SLOTS,VIALS,BATCHES} from './session.mjs';
export const VIEWS=Object.freeze(['whole','vessel','poster','desk','desk-top']);
const directions=Object.freeze({whole:[1.1,.8,1.9],vessel:[.25,.55,1.3],poster:[.15,.18,1.2],desk:[.85,.95,1.3],'desk-top':[0,1,.00001]});
export const BATCH_COLORS=Object.freeze([0xb99a68,0x9a6a4c,0x77776d,0x87928a]);
export function coordinate(slot){
 const i=SLOTS.indexOf(slot);if(i<0)throw Error('Unknown fictional tray coordinate');
 const t=Math.floor(i/12),r=Math.floor(i%12/4),c=i%4;
 return [((t%2)-.5)*.57+(c-1.5)*.105,.047,((Math.floor(t/2))-.5)*.47+(r-1)*.105];
}
export function buildRig(T,model,posterTexture,labelFactory){
 if(!posterTexture?.isTexture||typeof labelFactory!=='function')throw Error('Verified poster and fictional label textures required');
 const original=sourceGeometry(T,model),root=new T.Group(),desk=new T.Group();desk.name='Separate fictional dry index desk';root.add(original.root,desk);
 const labels=[],tags=new Map(),mat=(color,metalness=.12)=>new T.MeshStandardMaterial({color,metalness,roughness:.64});
 const trayMat=mat(0xa19a87),padMat=mat(0x68645c),rimMat=mat(0xe6c78b),tokenMats=BATCH_COLORS.map(c=>mat(c,.22));
 const add=(name,geometry,material,pos,owner=null)=>{const o=new T.Mesh(geometry,material);o.name=name;o.position.set(...pos);desk.add(o);tags.set(o,Object.freeze({source:false,authored:true,asset:'desk',node:null,primitive:null,name,...(owner??{action:null,value:null,label:name+' · independent fictional desk surface'})}));return o};
 const label=(text,pos,size=[.092,.042],owner=null)=>{const m=new T.MeshBasicMaterial({map:labelFactory(text),side:T.DoubleSide,toneMapped:false,transparent:false});const o=add('Fictional label '+text,new T.PlaneGeometry(...size),m,pos,owner);o.rotation.x=-Math.PI/2;labels.push(o);return o};
 const screen=new T.Mesh(new T.PlaneGeometry(.328,.222),new T.MeshBasicMaterial({map:posterTexture,side:T.DoubleSide,toneMapped:false}));screen.name='Independent original poster rendering';original.byName.get('packing_display_anchor').add(screen);original.tags.set(screen,Object.freeze({asset:'direct',node:null,primitive:null,name:screen.name,source:false,authored:true,action:null,value:null,label:'Unrelated original poster artwork; never an instrument status display.'}));
 const vessel=original.byName.get('instrument_anchor');
 if(!vessel)throw Error('Original sealed vessel anchor absent');
 const trays=[],pads=new Map(),tokens=new Map();
 for(let i=0;i<TRAYS.length;i++){
  const name=TRAYS[i],center=[((i%2)-.5)*.57,.019,((Math.floor(i/2))-.5)*.47];
  trays.push(add('Independent fictional tray '+name,new T.BoxGeometry(.51,.035,.41),trayMat,center));
  label(name+'  DRY INDEX',[center[0],.042,center[2]-.177],[.35,.045]);
 }
 for(const slot of SLOTS){
  const [x,y,z]=coordinate(slot),owner={action:'slot',value:slot,label:slot+' · fictional coordinate only'};
  const floor=add('Fictional slot '+slot,new T.BoxGeometry(.093,.014,.091),padMat,[x,y,z],owner);
  const lip=add('Selected slot rim '+slot,new T.BoxGeometry(.099,.004,.096),rimMat,[x,y-.009,z],owner);lip.visible=false;
  label(slot,[x,y+.008,z+.029],[.086,.027],owner);pads.set(slot,{floor,lip});
 }
 const checkout=[.68,.047,0];
 add('Independent checked-out marker pad',new T.BoxGeometry(.22,.035,.22),trayMat,[checkout[0],.022,checkout[2]]);
 label('CHECKED OUT',[checkout[0],.044,checkout[2]-.075],[.19,.036]);
 for(const v of VIALS){
  const owner={action:'select',value:v.id,label:v.id+' · '+v.batch+' · fictional dry record token'};
  const stem=add(v.id+' abstract identity marker',new T.CylinderGeometry(.024,.025,.048,20),tokenMats[BATCHES.indexOf(v.batch)],[0,.082,0],owner);
  const cap=label(v.id,[0,.108,0],[.048,.030],owner);
  const ring=add(v.id+' selected token rim',new T.CylinderGeometry(.031,.031,.004,20),rimMat,[0,.058,0],owner);
  tokens.set(v.id,{stem,cap,ring});
 }
 function update(state){
  for(const [slot,o]of pads)o.lip.visible=state.slot===slot;
  for(const [id,o]of tokens){const loc=state.positions[id],p=loc===null?checkout:coordinate(loc);o.stem.position.set(p[0],p[1]+.033,p[2]-.014);o.cap.position.set(p[0],p[1]+.058,p[2]-.014);o.ring.position.set(p[0],p[1]+.010,p[2]-.014);o.ring.visible=state.selected===id}
  desk.updateMatrixWorld(true);
 }
 const meshes={direct:[...original.tags.keys()],desk:[...tags.keys()]};
 function active(view){if(!VIEWS.includes(view))throw Error('Unknown fixed view');original.root.visible=!view.startsWith('desk');desk.visible=view.startsWith('desk');return original.root.visible?'direct':'desk'}
 function bounds(view){root.updateMatrixWorld(true);if(view==='vessel')return new T.Box3().setFromObject(vessel);if(view==='poster'){const q=new T.Box3();for(const n of ['detached_poster_screen','detached_screen_glass','detached_packing_switch','detached_poster_mount','detached_packing_stand'])q.union(new T.Box3().setFromObject(original.byName.get(n)));return q}return new T.Box3().setFromObject(view.startsWith('desk')?desk:original.root)}
 function pick(ray,view){const which=view.startsWith('desk')?'desk':'direct',owners=which==='desk'?tags:original.tags,rows=ray.intersectObjects(meshes[which].filter(m=>m.visible),false);const h=rows[0];return h?{owner:owners.get(h.object),hit:h}:null}
 return {root,original,desk,meshes,tags,pads,tokens,active,bounds,update,pick};
}
export function fitCamera(T,camera,orbit,box,view,aspect){
 if(!VIEWS.includes(view)||!Number.isFinite(aspect)||aspect<=0||box.isEmpty())return false;
 const target=box.getCenter(new T.Vector3()),d=new T.Vector3(...directions[view]).normalize(),up=new T.Vector3(0,1,0),right=new T.Vector3().crossVectors(up,d).normalize(),vertical=new T.Vector3().crossVectors(d,right).normalize();
 const f=Math.tan(camera.fov*Math.PI/360),margin=.84;let distance=.1;
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const v=new T.Vector3(x,y,z).sub(target),depth=v.dot(d);distance=Math.max(distance,depth+Math.abs(v.dot(right))/(f*aspect*margin),depth+Math.abs(v.dot(vertical))/(f*margin),depth+.05)}
 camera.aspect=aspect;camera.position.copy(target).addScaledVector(d,distance);camera.zoom=1;camera.updateProjectionMatrix();orbit.target.copy(target);orbit.update();camera.updateMatrixWorld(true);return true;
}
