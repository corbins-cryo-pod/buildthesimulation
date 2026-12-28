// One renderer-neutral, metric ACCEPTED payload recipe shared by the existing
// bonder and future detached inspection views. A visual recipe is NOT custody,
// new acceptance, electrical/optical data or permission to attach a scene node.
// Keep the model's teaching geometry, source provenance and host pose separate.
import {previewBond,STOCKS} from './engine.mjs';
const um=1e-6, trustedRecipes=new WeakSet();
const scope='Authored simulated workpiece geometry only; no new bond, custody, calibration, measured continuity, material or optical result.';
export const PAYLOAD_VISUAL=Object.freeze({
 substrateSizeUm:Object.freeze([4000,4000,220]),substrateCenterZUm:-120,
 padThicknessUm:5,padCenterZUm:-2,
 appearances:Object.freeze({coupon:Object.freeze({color:0x494d47,roughness:.57,metalness:0}),
  gold:Object.freeze({color:0xd1a751,roughness:.57,metalness:.42}),
  guard:Object.freeze({color:0xa19b93,roughness:.57,metalness:0})})
});
const need=(ok,m)=>{if(!ok)throw Error(m);};
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(x);
function data(o,k){
 const d=Object.getOwnPropertyDescriptor(o,k);
 need(d?.enumerable&&Object.hasOwn(d,'value'),'Expected inert source geometry field: '+k);
 return d.value;
}
function plain(o){
 need(!!o&&Object.getPrototypeOf(o)===Object.prototype,'Expected inert source geometry record.');
 return o;
}
function dense(a,n=null,limit=4096){
 need(Array.isArray(a)&&Object.getPrototypeOf(a)===Array.prototype,'Expected dense source geometry array.');
 const length=Object.getOwnPropertyDescriptor(a,'length')?.value;
 need(Number.isSafeInteger(length)&&length>=0&&length<=limit&&(n===null||length===n)&&
  Reflect.ownKeys(a).length===length+1,'Sparse or extended source geometry array.');
 return Array.from({length},(_,i)=>data(a,String(i)));
}
function vector(a,n){
 const v=dense(a,n);need(v.every(finite),'Nonfinite source metric coordinate.');return v;
}
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function sourcePad(p){
 plain(p);
 const padId=data(p,'id'),netId=data(p,'netId'),centerUm=vector(data(p,'centerUm'),3),sizeUm=vector(data(p,'sizeUm'),2);
 need(id(padId)&&id(netId)&&sizeUm.every(v=>v>0),'Invalid source pad geometry.');
 return {id:padId,netId,centerUm,sizeUm};
}
function sourceKeepout(p){
 plain(p);
 const keepoutId=data(p,'id'),minUm=vector(data(p,'minUm'),2),maxUm=vector(data(p,'maxUm'),2),topUm=data(p,'topUm');
 need(id(keepoutId)&&minUm.every((v,i)=>maxUm[i]>v)&&finite(topUm)&&topUm>=0,'Invalid source keep-out geometry.');
 return {id:keepoutId,minUm,maxUm,topUm};
}
function stockOf(stock){
 plain(stock);
 const sid=data(stock,'id'),expected=typeof sid==='string'&&Object.hasOwn(STOCKS,sid)&&STOCKS[sid];
 need(expected&&Object.keys(expected).every(k=>data(stock,k)===expected[k]),'Unsupported source stock dimensions.');
 return {...expected};
}
function curvePoint(p){
 plain(p);
 const [xUm,yUm,centerZUm,lowerZUm,upperZUm]=['xUm','yUm','centerZUm','lowerZUm','upperZUm'].map(k=>data(p,k));
 need([xUm,yUm,centerZUm,lowerZUm,upperZUm].every(finite)&&lowerZUm<=centerZUm&&centerZUm<=upperZUm,
  'Invalid finite source ribbon point.');
 return {xUm,yUm,centerZUm,lowerZUm,upperZUm};
}
function bondVisual(b,accepted){
 plain(b);
 const fromPadId=data(b,'fromPadId'),toPadId=data(b,'toPadId'),stock=stockOf(data(b,'stock')),
   points=dense(data(b,'points'),null,2048).map(curvePoint);
 need(id(fromPadId)&&id(toPadId)&&fromPadId!==toPadId&&points.length>=2,'Invalid source ribbon endpoints.');
 const a=points[0],z=points.at(-1);
 need(Math.hypot(z.xUm-a.xUm,z.yUm-a.yUm)>0,'Degenerate source ribbon span.');
 if(!accepted)return {fromPadId,toPadId,stock,points};
 const bondId=data(b,'bondId'),netId=data(b,'netId');
 need(data(b,'ok')===true&&id(bondId)&&id(netId),'Only existing accepted virtual ribbons form the accepted payload.');
 return {bondId,fromPadId,toPadId,netId,stock,points};
}
function recipeOf({sampleId,inputRevision,revision,pads,keepouts,bonds,centroidUm}){
 const p=dense(pads,null,256).map(sourcePad),k=dense(keepouts,null,128).map(sourceKeepout),r=dense(bonds,null,128).map(b=>bondVisual(b,true)),
  c=vector(centroidUm,2);
 need(id(sampleId)&&Number.isSafeInteger(inputRevision)&&inputRevision>=0&&Number.isSafeInteger(revision)&&
   revision===inputRevision+r.length&&p.length>=2,'Invalid accepted visual source revision.');
 const midpoint=[0,1].map(i=>(Math.min(...p.map(x=>x.centerUm[i]))+Math.max(...p.map(x=>x.centerUm[i])))/2);
 need(equal(c,midpoint),'Payload centroid differs from the original pad-center origin.');
 need(p.every(x=>Math.abs(x.centerUm[2])<=1e-9&&x.centerUm.slice(0,2).every((v,i)=>Math.abs(v-c[i])+x.sizeUm[i]/2<=1800))&&
   k.every(o=>o.topUm<=500&&o.minUm.every((v,i)=>Math.abs(v-c[i])<=1900)&&o.maxUm.every((v,i)=>Math.abs(v-c[i])<=1900)),
   'Source geometry is outside the existing flat native holder.');
 const unique=new Set([...p.map(x=>x.id),...k.map(x=>x.id)]);
 need(unique.size===p.length+k.length,'Ambiguous source geometry identities.');
 for(const [i,b] of r.entries()){
  const a=p.find(x=>x.id===b.fromPadId),z=p.find(x=>x.id===b.toPadId);
  need(a&&z&&b.bondId==='08-02:r'+(inputRevision+i+1)&&a.netId===b.netId&&z.netId===b.netId&&
    Math.abs(b.points[0].xUm-a.centerUm[0])<=1e-9&&Math.abs(b.points[0].yUm-a.centerUm[1])<=1e-9&&
    Math.abs(b.points.at(-1).xUm-z.centerUm[0])<=1e-9&&Math.abs(b.points.at(-1).yUm-z.centerUm[1])<=1e-9,
    'Existing accepted geometry edge/source endpoints differ.');
 }
 const recipe=freeze({schema:'bts.accepted-metric-workpiece-visual.v1',scope,sourceStationId:'08-02',sampleId,inputRevision,revision,
  units:'um',coordinateFrame:'package-local-z-up',centroidUm:c,pads:p,keepouts:k,bonds:r,
  visual:PAYLOAD_VISUAL,operationQualified:false,authority:false,measuredContinuity:null});
 trustedRecipes.add(recipe);return recipe;
}
// The unchanged engine's WeakSet guard runs before it checks the null settings.
// Use that exact typed refusal only to establish existing assembly provenance;
// no bond preview, export, mutation, JSON serialization or caller getters.
// Read the canonical frozen geometry itself, retaining signed finite values.
function requireTrustedAssembly(assembly){
 let code=null;
 try{previewBond(assembly,null);}catch(e){code=e?.code;}
 need(code==='INVALID_SETTINGS'&&Object.isFrozen(assembly),'Require the existing engine-owned assembly.');
}
export function acceptedRecipeFromAssembly(assembly,centroidUm){
 requireTrustedAssembly(assembly);
 const m=plain(data(assembly,'input'));
 need(Object.isFrozen(m)&&data(m,'units')==='um'&&data(m,'coordinateFrame')==='package-local-z-up',
  'Invalid original source frame.');
 return recipeOf({sampleId:data(m,'sampleId'),inputRevision:data(m,'revision'),revision:data(assembly,'revision'),
  pads:data(m,'pads'),keepouts:data(m,'keepouts'),bonds:data(assembly,'bonds'),centroidUm});
}
export function createAcceptedWorkpieceMaterials(T){
 const a=PAYLOAD_VISUAL.appearances;
 // Same constructor/property defaults as the original bonder. These
 // appearance materials are caller-owned, not evidence of metallurgy.
 return {coupon:new T.MeshStandardMaterial({color:a.coupon.color,roughness:a.coupon.roughness}),
  gold:new T.MeshStandardMaterial({color:a.gold.color,roughness:a.gold.roughness,metalness:a.gold.metalness}),
  guard:new T.MeshStandardMaterial({color:a.guard.color,roughness:a.guard.roughness})};
}
function meshFromGeometry(T,g,material){
 try{return new T.Mesh(g,material);}
 catch(e){try{g.dispose();}catch(cleanup){throw new AggregateError([e,cleanup],'Detached mesh construction and cleanup failed.',{cause:e});}throw e;}
}
const box=(T,w,h,d,material)=>meshFromGeometry(T,new T.BoxGeometry(w,h,d),material);
function cleanNew(meshes,cause){
 const errors=[cause];
 for(const m of meshes)try{m.geometry.dispose();}catch(e){errors.push(e);}
 if(errors.length>1)throw new AggregateError(errors,'Detached payload construction and cleanup failed.',{cause});
 throw cause;
}
function ribbon(T,q,ctr,material){
 // Exact original native-rig numeric expression/order, including Float32
 // packing, index winding, computed normals and endpoint flat faces.
 const pos=[],inds=[],half=q.stock.widthUm/2;
 const first=q.points[0],last=q.points.at(-1),dx=last.xUm-first.xUm,dy=last.yUm-first.yUm,len=Math.hypot(dx,dy);
 const x0=-dy*half/len, y0=dx*half/len;
 for(const p of q.points){
  for(const [j,z] of [[-1,p.lowerZUm],[1,p.lowerZUm],[1,p.upperZUm],[-1,p.upperZUm]])
   pos.push((p.xUm+x0*j-ctr[0])*um,z*um,-(p.yUm+y0*j-ctr[1])*um);
 }
 for(let i=1;i<q.points.length;i++){const A=(i-1)*4,B=i*4;for(let j=0;j<4;j++){const k=(j+1)%4;inds.push(A+j,B+j,B+k,A+j,B+k,A+k);}}
 const end=(q.points.length-1)*4;inds.push(0,1,2,0,2,3,end,end+2,end+1,end,end+3,end+2);
 const geo=new T.BufferGeometry();
 try{geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(inds);geo.computeVertexNormals();}
 catch(e){try{geo.dispose();}catch(cleanup){throw new AggregateError([e,cleanup],'Detached ribbon construction and cleanup failed.',{cause:e});}throw e;}
 return meshFromGeometry(T,geo,material);
}
function ribbonParts(T,q,ctr,material,accepted){
 const out=[];
 try{
  const w=ribbon(T,q,ctr,material);w.name=accepted?'Accepted ribbon '+q.bondId:'Predicted ribbon route';out.push(w);
  const first=q.points[0],last=q.points.at(-1),angle=Math.atan2(last.yUm-first.yUm,last.xUm-first.xUm);
  for(const [i,p] of [first,last].entries()){
   const m=box(T,q.stock.footLengthUm*um,q.stock.thicknessUm*um,q.stock.footWidthUm*um,material);out.push(m);
   m.position.set((p.xUm-ctr[0])*um,p.centerZUm*um,-(p.yUm-ctr[1])*um);m.rotation.y=angle;
   m.name=(accepted?'Accepted contact ':'Predicted contact ')+(i?q.toPadId:q.fromPadId);
  }
  return out;
 }catch(e){cleanNew(out,e);}
}
// Existing trial/failed/predicted geometry stays explicitly predicted. This
// helper cannot emit an accepted name or accepted descriptor for a preview.
export function predictedRibbonMeshes(T,q,centroidUm,material){
 return ribbonParts(T,bondVisual(q,false),vector(centroidUm,2),material,false);
}
// One detached ordered mesh array. No scene, parent, mount, receiver or
// custody mutation. The host must own display lifetime and unique occupancy.
export function createAcceptedWorkpieceMeshes(T,recipe,materials){
 need(trustedRecipes.has(recipe),'Require a trusted existing accepted visual recipe.');
 const {coupon,gold,guard}=materials,ctr=recipe.centroidUm,out=[];
 need([coupon,gold,guard].every(m=>m instanceof T.MeshStandardMaterial),'Use caller-owned original appearance materials.');
 try{
  // The original source constants are written in metres: .004, .00022,
  // .004 and -.00012, not a repeated derivation with another rounding path.
  const sub=box(T,.004,.00022,.004,coupon);out.push(sub);sub.name='Inert coupon · '+recipe.sampleId;sub.position.y=-.00012;
  for(const pad of recipe.pads){
   const mark=box(T,pad.sizeUm[0]*um,.000005,pad.sizeUm[1]*um,gold);out.push(mark);mark.name='Physical pad '+pad.id;
   mark.position.set((pad.centerUm[0]-ctr[0])*um,-.000002,-(pad.centerUm[1]-ctr[1])*um);
  }
  for(const o of recipe.keepouts){const [x,y]=o.minUm,[X,Y]=o.maxUm,b=box(T,(X-x)*um,o.topUm*um,(Y-y)*um,guard);
   out.push(b);b.name='Physical keep-out '+o.id;b.position.set(((X+x)/2-ctr[0])*um,o.topUm*.5*um,-((Y+y)/2-ctr[1])*um);}
  for(const b of recipe.bonds)out.push(...ribbonParts(T,b,ctr,gold,true));
  for(const mesh of out){mesh.castShadow=true;mesh.receiveShadow=true;}
  return out;
 }catch(e){cleanNew(out,e);}
}
