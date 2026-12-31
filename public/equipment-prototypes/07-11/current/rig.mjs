import {sourceGeometry} from './original-model.mjs';
import {ROWS,COLS,IDS} from './plate.mjs';
export const ASSETS=Object.freeze(['direct','history','teaching']),VIEWS=Object.freeze(['whole','front','rear','side','top','detail','monitor']);
const direct={
 whole:{eye:[.95,.75,1.5],target:[.12,.18,0],width:1.1,height:.8},
 front:{eye:[.12,.18,1.6],target:[.12,.18,0],width:1.08,height:.55},
 rear:{eye:[-.091,.17,-1.6],target:[-.091,.17,0],width:.57,height:.48},
 side:{eye:[1.5,.17,0],target:[-.091,.17,0],width:.84,height:.48},
 top:{eye:[.12,1.8,.00001],target:[.12,.18,0],width:1.08,height:.84},
 detail:{eye:[-.49,.46,.85],target:[-.12,.23,.29],width:.46,height:.34},
 monitor:{eye:[.365,.30,.85],target:[.365,.244,.188],width:.40,height:.39}
},history={
 whole:{eye:[.74,1.69,.23],target:[-.091,1.083,-1.245],width:.94,height:.70},
 front:{eye:[-.091,1.083,.15],target:[-.091,1.083,-1.245],width:.64,height:.47},
 rear:{eye:[-.091,1.083,-2.75],target:[-.091,1.083,-1.245],width:.64,height:.47},
 side:{eye:[1.3,1.083,-1.245],target:[-.091,1.083,-1.245],width:.84,height:.47},
 top:{eye:[-.091,2.7,-1.24499],target:[-.091,1.083,-1.245],width:.64,height:.84},
 detail:{eye:[-.55,1.37,-.35],target:[-.12,1.16,-.98],width:.48,height:.34}
},teaching={whole:{eye:[.8,.94,1.12],target:[0,.07,0],width:1.0,height:.75},top:{eye:[0,1.8,.00001],target:[0,.07,0],width:.94,height:.70}};
const views={direct,history,teaching};
export function viewAllowed(asset,name){return ASSETS.includes(asset)&&VIEWS.includes(name)&&Object.hasOwn(views[asset],name)}
export function fixedView(asset,name){if(!viewAllowed(asset,name))throw Error('Unknown inspection view');const v=views[asset][name];return {...v,eye:[...v.eye],target:[...v.target],near:.0001,far:20}}
export function buildRig(T,d,h,monitorTexture,labelFactory){
 if(!monitorTexture?.isTexture||typeof labelFactory!=='function')throw Error('Detached teaching display textures unavailable.');
 const original=sourceGeometry(T,d),historical=sourceGeometry(T,h),root=new T.Group(),diagram=new T.Group(),tags=new Map();diagram.name='Independent unitless coordinate board';root.add(original.root,historical.root,diagram);
 const mat=(color,metal=.1,rough=.64)=>new T.MeshStandardMaterial({color,metalness:metal,roughness:rough});
 const board=mat(0xddd1b8),dark=mat(0x343230,.2),known=mat(0x8c9f9b),excluded=mat(0x99968d),over=mat(0xc09153),unknown=mat(0x675c58),sel=mat(0xe9c778,.25);
 const add=(name,geo,m,pos,tag={})=>{const o=new T.Mesh(geo,m);o.name=name;o.position.set(...pos);diagram.add(o);tags.set(o,Object.freeze({asset:'teaching',node:null,primitive:null,name,source:false,authored:true,action:null,value:null,label:name,...tag}));return o};
 const screen=new T.Mesh(new T.PlaneGeometry(.272,.170),new T.MeshBasicMaterial({map:monitorTexture,side:T.DoubleSide,toneMapped:false}));screen.name='Authored detached fixed chart overlay';screen.position.z=.0019;original.byName.get('CHART_SCREEN').add(screen);
 original.tags.set(screen,Object.freeze({asset:'direct',node:null,primitive:null,name:screen.name,source:false,authored:true,action:null,value:null,label:'Separate authored fixed chart on original detached teaching prop, not instrument display'}));
 add('Stationary fictional board',new T.BoxGeometry(.77,.031,.57),board,[0,.016,0]);
 const cells=[];
 for(const [i,id]of IDS.entries()){
  const x=(i%6-2.5)*.112,z=(Math.floor(i/6)-1.5)*.112,k={node:i,action:'point',value:id,label:'Fictional coordinate '+id+' · select for exact authored record'};
  const pad=add(id+' coordinate tile',new T.BoxGeometry(.104,.018,.104),dark,[x,.045,z],k);
  const marker=add(id+' unitless display bar',new T.BoxGeometry(.038,1,.040),known,[x,.059,z-.025],k);
  const miss=add(id+' missing marker',new T.BoxGeometry(.038,.012,.040),unknown,[x,.063,z-.025],k);
  const zero=add(id+' explicit zero mark',new T.BoxGeometry(.038,.004,.040),known,[x,.057,z-.025],k);
  const map=labelFactory(id);if(!map?.isTexture)throw Error('Missing exact coordinate label');
  const label=add(id+' coordinate plaque',new T.PlaneGeometry(.087,.044),new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}),[x,.056,z+.027],k);label.rotation.x=-Math.PI/2;
  const outline=add(id+' selected rim',new T.BoxGeometry(.108,.003,.108),sel,[x,.035,z],k);
  cells.push({id,pad,marker,miss,zero,label,outline});
 }
 let asset='direct';const sourceBounds={};
 const meshes={direct:[...original.tags.keys()],history:[...historical.tags.keys()],teaching:[...tags.keys()]};
 function selectAsset(a){if(!ASSETS.includes(a))throw Error('Unknown original geometry');asset=a;original.root.visible=a==='direct';historical.root.visible=a==='history';diagram.visible=a==='teaching';root.updateMatrixWorld(true)}
 function nearest(ray){const selected=asset==='direct'?original.root:asset==='history'?historical.root:diagram,lookup=asset==='direct'?original.tags:asset==='history'?historical.tags:tags;if(!root.visible||!selected.visible)return null;for(const hit of ray.intersectObject(selected,true)){let visible=true;for(let o=hit.object;o;o=o.parent)if(!o.visible){visible=false;break}if(!visible)continue;const tag=lookup.get(hit.object);if(!tag)throw Error('Unowned scene intersection');return {...tag,sourceUUID:hit.object.uuid,originalName:tag.name,nodeIndex:tag.node,value:tag.value??null,faceIndex:hit.faceIndex,distance:hit.distance,world:hit.point.toArray()}}return null}
 const bounds=o=>{o.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(o,true);return {min:a.min.toArray(),max:a.max.toArray(),size:a.getSize(new T.Vector3()).toArray()}};
 selectAsset('direct');sourceBounds.direct=bounds(original.root);sourceBounds.history=bounds(historical.root);
 const cabinet=bounds(original.byName.get('I3X_STANDALONE_DORMANT')),stand=bounds(original.byName.get('DETACHED_STATIC_INTENSITY_READER'));
 if(!cabinet.size.every((x,i)=>Math.abs(x-[.392,.325,.6055][i])<5e-5)||stand.min[0]<=cabinet.max[0]||!sourceBounds.history.size.every((x,i)=>Math.abs(x-[.392,.325,.60551497][i])<5e-5))throw Error('Original metric source bounds differ');
 function refresh(r){const p=r?.plate;if(!p||p.records.length!==24||p.records.some((v,i)=>v.id!==IDS[i]))throw Error('Invalid fictional board');
  for(const [i,v]of p.records.entries()){const c=cells[i],color=v.above?over:v.member?known:excluded;c.pad.material=v.member?dark:excluded;c.marker.visible=v.display!==null&&v.display>0;c.miss.visible=v.display===null;c.zero.visible=v.display===0;c.marker.material=c.zero.material=color;c.miss.material=unknown;const height=(v.display??0)*.0024;c.marker.scale.y=Math.max(.0001,height);c.marker.position.y=.056+height/2;c.outline.visible=v.id===p.selected.id}
  monitorTexture.needsUpdate=true;root.updateMatrixWorld(true);
 }
 original.meshes=[...original.tags.keys()];historical.meshes=[...historical.tags.keys()];return {root,direct:original,historical,diagram,meshes,selectAsset,nearest,refresh,sourceBounds,cabinet,stand,cells,get asset(){return asset}};
}
