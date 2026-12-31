import {sourceGeometry} from './original-model.mjs';
export const ASSETS=Object.freeze(['direct','history']),VIEWS=Object.freeze(['whole','front','rear','side','top','microscope','controller','detached']);
const views={
 direct:{whole:[[1.8,1.30,2.9],[.215,.196,0],1.64,.86],front:[[.215,.196,2.5],[.215,.196,0],1.53,.7],rear:[[.215,.196,-2.5],[.215,.196,0],1.53,.7],side:[[2.5,.196,0],[.215,.196,0],.8,.7],top:[[.215,3,.00001],[.215,0,0],1.53,.8],microscope:[[.45,.65,1.5],[-.248,.16,0],.75,.65],controller:[[.95,.65,1.5],[.257,.07,-.031],.80,.65],detached:[[.724,.24,1.55],[.724,.24,.17],.44,.54]},
 history:{whole:[[1.4,2.0,1.5],[-.129,1.08,-.679],1.4,.85],front:[[-.129,1.08,2],[-.129,1.08,-.679],1.20,.75],rear:[[-.129,1.08,-3],[-.129,1.08,-.679],1.20,.75],side:[[2,1.08,-.679],[-.129,1.08,-.679],.85,.75],top:[[-.129,3,-.67899],[-.129,1.08,-.679],1.20,.85],microscope:[[1.4,2,1.5],[-.129,1.08,-.679],1.4,.85],controller:[[1.4,2,1.5],[-.129,1.08,-.679],1.4,.85]}
};
export function fixedView(asset,name){if(!ASSETS.includes(asset)||!Object.hasOwn(views[asset],name))throw Error('Unknown original view');const [eye,target,width,height]=views[asset][name];return {eye:[...eye],target:[...target],width,height,near:.0001,far:20}}
export function buildRig(T,d,h){
 const direct=sourceGeometry(T,d),historical=sourceGeometry(T,h),root=new T.Group();root.add(direct.root,historical.root);let asset='direct',texture=null,overlay=null;
 function selectAsset(a){if(!ASSETS.includes(a))throw Error('Unknown original geometry');asset=a;direct.root.visible=a==='direct';historical.root.visible=a==='history';root.updateMatrixWorld(true)}
 function addGraphic(canvas){if(texture||!canvas||!direct.byName.has('INK_GAUGE_SCREEN'))throw Error('Detached display already registered or missing');
  texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  overlay=new T.Mesh(new T.PlaneGeometry(.2888,.190),new T.MeshBasicMaterial({map:texture,side:T.FrontSide,toneMapped:false}));overlay.name='Original detached graphic display overlay';overlay.position.z=.0025;direct.byName.get('INK_GAUGE_SCREEN').add(overlay);
  direct.tags.set(overlay,Object.freeze({asset:'direct',node:76,primitive:-1,name:overlay.name,source:false,authored:true,action:null,value:null,label:'Original detached printed graphic display; authored texture, passive'}));direct.meshes.push(overlay);root.updateMatrixWorld(true)
 }
 function updateGraphic(){if(texture)texture.needsUpdate=true}
 function nearest(ray){const a=asset==='direct'?direct:historical;if(!root.visible||!a.root.visible)return null;for(const hit of ray.intersectObject(a.root,true)){let visible=true;for(let o=hit.object;o;o=o.parent)if(!o.visible){visible=false;break}if(!visible)continue;const tag=a.tags.get(hit.object);if(!tag)throw Error('Unowned scene intersection');return {...tag,sourceUUID:hit.object.uuid,originalName:tag.name,nodeIndex:tag.node,faceIndex:hit.faceIndex,distance:hit.distance,world:hit.point.toArray()}}return null}
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');const sourceBounds={direct:bounds(direct.root),history:bounds(historical.root)},microscope=bounds(direct.byName.get('S3_DORMANT_MICROSCOPE')),controller=bounds(direct.byName.get('S3_DORMANT_CONTROLLER')),stand=bounds(direct.byName.get('DETACHED_STATIC_GRAPHIC_READER'));
 const match=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<.0001);
 const microscopeDatum=bounds(direct.byName.get('MICROSCOPE_DATUM')),controllerDatum=bounds(direct.byName.get('CONTROLLER_DATUM'));
 if(!match(microscope.size,[.45,.32,.48175])||!match(controller.size,[.432,.14,.583])||!match(microscopeDatum.size,[.45,.3095,.478])||!match(controllerDatum.size,[.432,.134,.577])||microscope.max[0]>=controller.min[0]||controller.max[0]>=stand.min[0]||!match(sourceBounds.history.min,[-.602,.92,-.9675])||!match(sourceBounds.history.max,[.344,1.24,-.3905]))throw Error('Original metric source bounds differ');
 direct.meshes=[...direct.tags.keys()];historical.meshes=[...historical.tags.keys()];return {root,direct,historical,selectAsset,nearest,sourceBounds,microscope,controller,microscopeDatum,controllerDatum,stand,addGraphic,updateGraphic,get asset(){return asset}};
}
