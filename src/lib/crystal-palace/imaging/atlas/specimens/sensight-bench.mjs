// Steady conduction in a coaxial bath. The exact axial mean is a 2D
// annulus problem for insulating end planes. All lengths inside mesh in µm.
import {assembly,applyMatrix} from '../geometry.mjs';
const pi=Math.PI;
const cache=new WeakMap();
export function faces(spec,index){
 if(!cache.has(spec))cache.set(spec,new Map());
 const map=cache.get(spec);
 if(map.has(index))return map.get(index);
 const site=spec.sites[index],item=assembly(spec).items.find(o=>o.obj.id===site.instance);
 if(!item||!item.part.exposed.includes(site.face)||!spec.terminals.some(t=>t.id===site.terminal&&t.instance===site.instance))throw Error('Missing terminal boundary');
 const {idx,v}=item.standard,{firstIndex:start,indexCount:count}=site.mask;
 if(count!==item.part.shape.outerCount||start!==0)throw Error('Inconsistent outer mask');
 const pos=i=>applyMatrix(item.rot,Array.from(v.subarray(i*3,i*3+3))).map((x,j)=>x+item.at[j]);
 const list=[];let area=0,minDot=Infinity;
 for(let j=start;j<start+count;j+=3){
   const a=pos(idx[j]),b=pos(idx[j+1]),c=pos(idx[j+2]);
   const [x,y,z]=b.map((q,k)=>q-a[k]),[u,h,w]=c.map((q,k)=>q-a[k]);
   const normal=[y*w-z*h,z*u-x*w,x*h-y*u],mag=Math.hypot(...normal);
   const q=a.map((f,i)=>(f+b[i]+c[i])/3);
   const dot=(normal[0]*q[0]+normal[2]*q[2])/(mag*Math.hypot(q[0],q[2]));
   if(!(dot>0))throw Error('Inward flux face');
   minDot=Math.min(minDot,dot);
   const mm2=mag/2e6;
   area+=mm2;list.push({a,b,c,mm2});
 }
 const value={list,area,minDot};map.set(index,value);return value;
}
export function section(spec){
 const d=spec.dimensions.width/1000,L=spec.parameters.length/1000,n=spec.parameters.resolution;
 let A=0,I=0;
 // Polygonal section of the annulus reconstructed from its central row.
 const {v}=assembly(spec).items.find(o=>o.site?.id==='0').standard;
 const row=[];
 for(let i=0;i<v.length&&row.length<n;i+=3)if(v[i+1]===L*500)row.push([v[i]/1000,v[i+2]/1000]);
 if(row.length!==n)throw Error('Section row');
 for(let i=0;i<n;i++){
   const [x,z]=row[i],[X,Z]=row[(i+1)%n],cross=z*X-x*Z;
   A+=cross/2;I+=cross*(z*z+z*Z+Z*Z)/12;
 }
 return {areaMm2:A,secondMomentMm4:I,analyticMm4:pi*d**4/64,idealBandMm2:pi*d*L,
   normalizedEI:[0,.4,.7,.9].map(ratio=>({innerOuterRatio:ratio,EIoverSolid:1-ratio**4}))};
}
const modeCache=new WeakMap();
function moments(spec,index,N,refine){
 const f=faces(spec,index);
 if(!modeCache.has(f))modeCache.set(f,new Map());
 const map=modeCache.get(f),key=N+':'+refine;
 if(map.has(key))return map.get(key);
 const co=new Float64Array(N+1),si=new Float64Array(N+1);
 // Equal flux per unit triangulated area. Project packet charges radially
 // onto the reference cylinder. This preserves their total even on easing.
 for(const {a,b,c,mm2} of f.list){
   for(const [u,v,w] of refine?[[4,1,1],[1,4,1],[1,1,4]]:[[1,1,1]]){
     const x=u*a[0]+v*b[0]+w*c[0],z=u*a[2]+v*b[2]+w*c[2],r=Math.hypot(x,z);
     const C=z/r,S=x/r;let X=mm2/f.area/(refine?3:1),Y=0;
     for(let n=0;n<=N;n++){
       co[n]+=X;si[n]+=Y;const old=X;X=X*C-Y*S;Y=old*S+Y*C;
     }
   }
 }
 map.set(key,{co,si});return {co,si};
}
export function solve(spec,{ids=['1a'],weights,conductivity=.2,radiusMm=1.5,returnMm=6,heightMm=20,amplitudeMa=1,modes=32,samples=180,spin=0,refine=true,phaseUs=60}={}){
 const a=spec.dimensions.width/2000,r=radiusMm,b=returnMm;
 if(!(a<r&&r<=b&&heightMm>=spec.dimensions.length/1000&&conductivity>0&&amplitudeMa>0&&phaseUs>0&&ids.length&&new Set(ids).size===ids.length))throw Error('Invalid bath or sources');
 weights??=ids.map(()=>1);
 const sum=weights.reduce((x,y)=>x+y,0);
 if(!(sum>0&&weights.length===ids.length&&weights.every(x=>x>=0)))throw Error('Invalid weights');
 const C=new Float64Array(modes+1),S=new Float64Array(modes+1);
 const drive=ids.map((id,i)=>{
   const index=spec.sites.findIndex(s=>s.id===id);
   if(index<0)throw Error('Only exposed sites may be driven');
   const site=spec.sites[index],m=moments(spec,index,modes,refine),fraction=weights[i]/sum;
   for(let n=0;n<=modes;n++){C[n]+=m.co[n]*fraction;S[n]+=m.si[n]*fraction}
   const currentMa=fraction*amplitudeMa,areaMm2=faces(spec,index).area;
   return {id,terminal:site.terminal,currentMa,meshAreaMm2:areaMm2,averageMaPerMm2:currentMa/areaMm2};
 });
 const curve=[],out=[];
 const scale=amplitudeMa/(2*pi*conductivity*heightMm); // mA / mm = A / m
 for(let j=0;j<samples;j++){
   const angle=j*360/samples,t=(angle-spin)*pi/180;
   let q=C[0]*Math.log(b/r),flux=C[0];
   for(let n=1;n<=modes;n++){
     const M=C[n]*Math.cos(n*t)+S[n]*Math.sin(n*t),den=1+(a/b)**(2*n);
     q+=2*M*(a/r)**n*(1-(r/b)**(2*n))/(n*den);
     flux+=4*M*(a/b)**n/den;
   }
   curve.push({angle,mV:1000*scale*q});
   out.push(-amplitudeMa*flux/samples);
 }
 const returnMa=out.reduce((a,b)=>a+b,0),phaseNc=phaseUs*amplitudeMa;
 return {drive,curve,returnMa,balanceMa:amplitudeMa+returnMa,phaseNc:[phaseNc,-phaseNc],residualNc:phaseNc+(-phaseNc),
   parameters:{radiusMm,returnMm,heightMm,conductivity,amplitudeMa,modes,samples,spin,refine,phaseUs}};
}
