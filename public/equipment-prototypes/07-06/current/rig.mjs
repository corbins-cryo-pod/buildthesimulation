import {sourceGeometry} from './original-model.mjs';
import {SLOTS,MAX_TOKEN} from './balance.mjs';
export const ASSETS=Object.freeze(['direct','history','teaching']),VIEWS=Object.freeze(['whole','front','rear','side','top','detail','monitor']);
const common={
 whole:{eye:[1.24,.94,1.88],target:[.20,.17,0],width:1.36,height:.69},
 front:{eye:[0,.17,2],target:[0,.17,0],width:.84,height:.44},
 rear:{eye:[0,.17,-2],target:[0,.17,0],width:.84,height:.44},
 side:{eye:[1.9,.17,0],target:[0,.17,0],width:.78,height:.44},
 top:{eye:[0,2,.00001],target:[0,.17,0],width:.86,height:.84},
 detail:{eye:[.42,.42,.75],target:[.04,.22,.28],width:.37,height:.30},
 monitor:{eye:[.83,.49,.68],target:[.614,.167,.06],width:.43,height:.38}
},teaching={
 whole:{eye:[.78,1.05,1.04],target:[0,.1,0],width:.98,height:.88},
 top:{eye:[0,1.85,.00001],target:[0,.06,0],width:.94,height:.91}
};
export function viewAllowed(asset,name){return ASSETS.includes(asset)&&VIEWS.includes(name)&&(asset==='teaching'?name==='whole'||name==='top':asset!=='history'||name!=='monitor')}
export function fixedView(asset,name){if(!viewAllowed(asset,name))throw Error('Unknown inspection view');const v=(asset==='teaching'?teaching:common)[name];return {...v,eye:[...v.eye],target:[...v.target],near:.0001,far:20}}
export function buildRig(T,d,h,monitorTexture,labelFactory){
 if(!monitorTexture?.isTexture||typeof labelFactory!=='function')throw Error('Detached teaching display textures unavailable.');
 const direct=sourceGeometry(T,d),historical=sourceGeometry(T,h),root=new T.Group(),diagram=new T.Group(),tags=new Map();diagram.name='Independent dimensionless rotor illustration';root.add(direct.root,historical.root,diagram);
 const mat=(color,metal=.18,rough=.55)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});
 const metal=mat(0x64686a,.64,.32),dark=mat(0x30312f,.25,.52),accent=mat(0xc0995f,.38,.46),token=mat(0x96713c,.2,.43),board=mat(0xddd1b8,.02,.8);
 const add=(name,geo,m,pos,tag={},group=diagram)=>{const o=new T.Mesh(geo,m);o.name=name;o.position.set(...pos);group.add(o);tags.set(o,Object.freeze({asset:'teaching',node:null,primitive:null,name,source:false,authored:true,action:null,label:name,...tag}));return o};
 const screen=new T.Mesh(new T.PlaneGeometry(.275,.188),new T.MeshBasicMaterial({map:monitorTexture,side:T.DoubleSide,toneMapped:false}));screen.name='Authored original-card display overlay';direct.byName.get('detached_statics_screen_anchor').add(screen);
 direct.tags.set(screen,Object.freeze({asset:'direct',node:null,primitive:null,name:screen.name,source:false,authored:true,action:null,label:'Separate authored statics drawing on retained monitor, not instrument display'}));
 add('Stationary conceptual backing',new T.CylinderGeometry(.44,.44,.022,80),board,[0,.011,0]);
 add('Idealized hub',new T.CylinderGeometry(.056,.075,.045,48),metal,[0,.047,0],{label:'Conceptual central datum; not a reconstructed motor or rotor'});
 for(const r of [.11,.22,.33]){const o=add('Dimensionless radius guide '+Math.round(r/.11),new T.TorusGeometry(r,.0019,8,80),dark,[0,.024,0],{label:'Normalized radial coordinate guide; no physical length'});o.rotation.x=-Math.PI/2}
 const carriers=[],direction=[[1,0],[0,-1],[-1,0],[0,1]];
 for(let i=0;i<4;i++){
  const slot=SLOTS[i],g=new T.Group();g.name='Authored carrier '+slot;diagram.add(g);
  const k={node:i,action:'cycle'+slot,label:'Conceptual carrier '+slot+' · select to increase count (wrap 6 to 0)'};
  const foot=add(slot+' virtual mass pad',new T.BoxGeometry(.084,.028,.084),accent,[0,.042,0],k,g);
  add(slot+' virtual bucket rim',new T.TorusGeometry(.034,.005,10,36),metal,[0,.061,0],k,g).rotation.x=-Math.PI/2;
  const map=labelFactory(slot);if(!map?.isTexture)throw Error('Authored cardinal label texture unavailable');
  const [dx,dz]=direction[i],label=add(slot+' cardinal label',new T.PlaneGeometry(.052,.042),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}),[dx*.05,.038,dz*.05],k,g);label.rotation.x=-Math.PI/2;
  const cells=[];for(let j=0;j<MAX_TOKEN;j++)cells.push(add(slot+' abstract mass token '+(j+1),new T.CylinderGeometry(.026,.026,.0105,32),token,[0,.071+j*.013,0],k,g));
  const arm=add(slot+' conceptual radial link',new T.BoxGeometry(1,.018,.017),metal,[0,.035,0],{label:'Idealized radial link; not a real rotating part'});if(i%2)arm.rotation.y=Math.PI/2;
  carriers.push({slot,g,foot,cells,arm,direction:direction[i]})
 }
 const arrow=add('First moment vector shaft',new T.CylinderGeometry(.003,.003,1,12),dark,[0,.16,0],{label:'Dimensionless first-moment resultant; not acceleration or safety judgment'});
 const head=add('First moment vector tip',new T.ConeGeometry(.012,.026,16),dark,[0,.16,0]);
 const zero=add('Zero resultant marker',new T.TorusGeometry(.026,.0034,10,40),dark,[0,.16,0],{label:'Zero first moment in idealized point-mass model; not machine safety'});zero.rotation.x=-Math.PI/2;
 let asset='direct';const sourceBounds={};
 function selectAsset(a){if(!ASSETS.includes(a))throw Error('Unknown original geometry');asset=a;direct.root.visible=a==='direct';historical.root.visible=a==='history';diagram.visible=a==='teaching';root.updateMatrixWorld(true)}
 const meshes={direct:[...direct.tags.keys()],history:[...historical.tags.keys()],teaching:[...tags.keys()]};
 function nearest(ray){const selected=asset==='direct'?direct.root:asset==='history'?historical.root:diagram,lookup=asset==='direct'?direct.tags:asset==='history'?historical.tags:tags;if(!root.visible||!selected.visible)return null;
  for(const hit of ray.intersectObject(selected,true)){let visible=true;for(let o=hit.object;o;o=o.parent)if(!o.visible){visible=false;break}if(!visible)continue;const tag=lookup.get(hit.object);if(!tag)throw Error('Unowned scene intersection');return {...tag,sourceUUID:hit.object.uuid,originalName:tag.name,nodeIndex:tag.node,value:null,faceIndex:hit.faceIndex,distance:hit.distance,world:hit.point.toArray()}}return null
 }
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');sourceBounds.direct=bounds(direct.root);sourceBounds.history=bounds(historical.root);
 const cabinet=bounds(direct.byName.get('instrument_anchor')),stand=bounds(direct.byName.get('detached_statics_badge'));
 if(!cabinet.size.every((x,i)=>Math.abs(x-[.7,.345,.608][i])<1e-7)||stand.min[0]<=cabinet.max[0]||!sourceBounds.history.size.every((x,i)=>Math.abs(x-[.7,.345,.60882][i])<1e-7)||!sourceBounds.history.min.every((v,i)=>Math.abs(v-cabinet.min[i])<1e-7))throw Error('Original metric source bounds differ');
 const up=new T.Vector3(0,1,0);
 function refresh(r){
  const b=r?.balance;if(!b||![1,2,3].includes(b.radius)||b.points.length!==4||b.points.some((p,i)=>p.slot!==SLOTS[i]||!Number.isSafeInteger(p.mass)||p.mass<0||p.mass>MAX_TOKEN))throw Error('Invalid authored rotor preview');
  for(const [i,c]of carriers.entries()){const d=.11*b.radius,[x,z]=c.direction;c.g.position.set(x*d,0,z*d);c.arm.position.set(x*d/2,.035,z*d/2);c.arm.scale.x=d;c.cells.forEach((o,j)=>o.visible=j<b.points[i].mass)}
  const v=new T.Vector3(b.vector[0],0,-b.vector[1]),length=v.length(),display=.012*length;arrow.visible=head.visible=length>0;zero.visible=length===0;
  if(length>0){v.normalize();arrow.position.copy(v).multiplyScalar(display/2);arrow.position.y=.16;arrow.quaternion.setFromUnitVectors(up,v);arrow.scale.y=display;head.position.copy(v).multiplyScalar(display+.013);head.position.y=.16;head.quaternion.setFromUnitVectors(up,v)}
  monitorTexture.needsUpdate=true;root.updateMatrixWorld(true)
 }
 direct.meshes=[...direct.tags.keys()];historical.meshes=[...historical.tags.keys()];return {root,direct,historical,diagram,meshes,selectAsset,nearest,refresh,sourceBounds,cabinet,stand,carriers,get asset(){return asset}};
}
