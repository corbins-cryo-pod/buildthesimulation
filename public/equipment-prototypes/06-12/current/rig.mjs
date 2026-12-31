import {sourceGeometry} from './original-model.mjs';
export const ASSETS=Object.freeze(['direct','history']),VIEWS=Object.freeze(['whole','front','rear','side','top','detail','keys']);
const common=Object.freeze({whole:{eye:[-.35,.49,.89],target:[0,.12,.035],width:.78,height:.38},front:{eye:[0,.12,1.2],target:[0,.12,0],width:.66,height:.30},rear:{eye:[0,.12,-1.2],target:[0,.12,0],width:.66,height:.30},side:{eye:[1.1,.12,0],target:[0,.12,0],width:.26,height:.32},top:{eye:[0,1.2,.00001],target:[0,.12,.03],width:.67,height:.30},detail:{eye:[.25,.25,.35],target:[.16,.115,.008],width:.21,height:.13},keys:{eye:[.13,.30,.34],target:[.071,.018,.127],width:.18,height:.095}});
export function fixedView(asset,name){if(!ASSETS.includes(asset)||!VIEWS.includes(name)||asset==='history'&&name==='keys')throw Error('Unknown original view');const v=common[name];return {...v,eye:[...v.eye],target:[...v.target],near:.0001,far:20}}
export function buildRig(T,d,h,textures){
 const direct=sourceGeometry(T,d),historical=sourceGeometry(T,h,textures),root=new T.Group();root.add(direct.root,historical.root);let asset='direct';
 function selectAsset(a){if(!ASSETS.includes(a))throw Error('Unknown original geometry');asset=a;direct.root.visible=a==='direct';historical.root.visible=a==='history';root.updateMatrixWorld(true)}
 function nearest(ray){const a=asset==='direct'?direct:historical;if(!root.visible||!a.root.visible)return null;for(const hit of ray.intersectObject(a.root,true)){let visible=true;for(let o=hit.object;o;o=o.parent)if(!o.visible){visible=false;break}if(!visible)continue;const tag=a.tags.get(hit.object);if(!tag)throw Error('Unowned scene intersection');return {...tag,sourceUUID:hit.object.uuid,originalName:tag.name,nodeIndex:tag.node,value:null,faceIndex:hit.faceIndex,distance:hit.distance,world:hit.point.toArray()}}return null}
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');const sourceBounds={direct:bounds(direct.root),history:bounds(historical.root)},cabinet=bounds(direct.byName.get('Device')),stand=bounds(direct.byName.get('Detached_virtual_key_pad'));
 if(!cabinet.size.every((x,i)=>Math.abs(x-[.56,.24,.14][i])<.0001)||stand.min[2]<=cabinet.max[2]||!sourceBounds.history.size.every((x,i)=>Math.abs(x-[.56,.24,.14][i])<.0001)||!['min','max'].every(k=>sourceBounds.history[k].every((v,i)=>Math.abs(v-cabinet[k][i])<1e-7)))throw Error('Original metric source bounds differ');
 const pivots=['Virtual_motor_datum','Virtual_follower','Virtual_spring_strip'].map(n=>direct.byName.get(n)),original=pivots.map(p=>({x:p.position.x,sx:p.scale.x}));
 function refresh(p){
  if(!p||![p.travelUm,p.beamDeflectionUm,p.springCompressionUm].every(Number.isFinite)||p.travelUm<0||p.travelUm>160)throw Error('Invalid dry preview');
  // Exact original source motion: do not scale the independent documentary shell.
  pivots[0].position.x=original[0].x-p.travelUm*1e-6;
  pivots[1].position.x=original[1].x-(p.travelUm-p.beamDeflectionUm)*1e-6;
  pivots[2].position.x=original[2].x-p.springCompressionUm*.5e-6;
  pivots[2].scale.x=original[2].sx*(1-p.springCompressionUm/15000);
  root.updateMatrixWorld(true)
 }
 direct.meshes=[...direct.tags.keys()];historical.meshes=[...historical.tags.keys()];return {root,direct,historical,selectAsset,nearest,refresh,sourceBounds,cabinet,stand,get asset(){return asset}};
}
