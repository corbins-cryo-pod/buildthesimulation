import {D,half,outside,posed} from './fine-data.mjs';
export function section(sites,angle=0,radius=D.radius,wall=D.wall){
 const a=angle*Math.PI/180,c=Math.cos(a);
 return {angle,wallUm:wall,webUm:Math.min(wall-D.recess-D.foil-D.back,
   D.right-D.snapX-D.flare,D.snapX-D.bore-D.width/2),
   sideWebUm:-D.width/2-D.left,straightUm:D.width-2*radius,
   curvaturePerMm:1000/radius,areaMm2:(D.width*D.height-(4-Math.PI)*radius**2)*1e-6,
   rows:sites.map(s=>{const t=posed(s,angle);
    return {id:s.id,closedCenter:s.center,center:t.center,normal:t.normal,
     // Gap on the world-Y line at this transformed mouth, excluding the recess.
     gapUm:2*(half*c+(s.center[0]+D.width/2)*Math.sin(a)),
     shortestSideLigamentUm:D.width/2-radius-Math.abs(s.center[0])-D.diameter/2,
     outerCoverUm:wall-D.recess-D.foil-D.back};
   })};
}
export function charge(microAmp,phaseUs,secondUs=phaseUs){
 const cathodicNc=-microAmp*phaseUs/1000,anodicNc=microAmp*secondUs/1000;
 return {cathodicNc,anodicNc,residualNc:cathodicNc+anodicNc};
}
// Cell-centred finite volume solution of div(sigma grad V)=0. Stiffness per
// interior face is sigma*h. Missing neighbours are insulating, except the
// two ideal baths at half a cell. No edge crosses a silicone face.
export function solve(sites,index=2,ends=false,h=125,sigma=1,rectangular=false){
 const src=sites[index],sink=ends?null:sites[(index+4)%8];
 const [nx,ny,nz]=[D.width,D.height,D.depth].map(l=>l/h);
 if(![nx,ny,nz].every(Number.isInteger)||!(sigma>0))throw Error('Bad grid or medium');
 const plane=nx*ny,n=plane*nz,vec=()=>new Float64Array(n),G=sigma*h*1e-6;
 const u=vec(),b=vec(),p=vec(),q=vec(),mask=new Uint8Array(plane),edges=new Uint8Array(n);
 const x=i=>(i+.5-nx/2)*h,y=j=>(j+.5-ny/2)*h,z=k=>(k+.5-nz/2)*h;
 const r=D.radius;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)
   mask[j*nx+i]=+(rectangular||Math.hypot(Math.max(0,Math.abs(x(i))-D.width/2+r),Math.max(0,Math.abs(y(j))-half+r))<=r);
 let count=0;
 for(let k=0;k<nz;k++)for(let l=0;l<plane;l++)if(mask[l]){
   count++;const t=k*plane+l,i=l%nx;
   edges[t]=(i&&mask[l-1]?1:0)|(i+1<nx&&mask[l+1]?2:0)|(mask[l-nx]?4:0)|(mask[l+nx]?8:0)|
     (k?16:0)|(k+1<nz?32:0)|(ends&&(!k||k===nz-1)?64:0);
 }
 // Integrate a uniform normal flux across the circular mask by subcells.
 function inject(s,sign){
   if(!s||s.face!=='top'||s.normal[1]!==-s.side||Math.abs(s.center[1])!==half+D.recess)throw Error('Only closed exposed floors');
   const [a,,c]=s.center,row=s.side===1?ny-1:0,weights=[];
   const radius=Math.sqrt(s.areaUm2/Math.PI),sub=16;
   let sum=0;
   for(let k=0;k<nz;k++)for(let i=0;i<nx;i++){
     const t=k*plane+row*nx+i;
     if(Math.abs(x(i)-a)>radius+h||Math.abs(z(k)-c)>radius+h||!edges[t])continue;
     let w=0;
     for(let m=0;m<sub;m++)for(let l=0;l<sub;l++)
       w+=((x(i)-a+h*((m+.5)/sub-.5))**2+(z(k)-c+h*((l+.5)/sub-.5))**2<=radius**2);
     if(w){weights.push([t,w]);sum+=w}
   }
   if(!sum)throw Error('Missing aperture');
   for(const [t,w] of weights)b[t]+=sign*w/sum;
   return {key:s.key,areaMm2:sum*(h/sub)**2*1e-6,weights:weights.map(([t,w])=>[t,w/sum])};
 }
 const A=inject(src,1),B=sink?inject(sink,-1):null;
 const residual=b.slice();p.set(b);
 let rr=b.reduce((s,x)=>s+x*x,0),rr0=rr,iter=0;
 for(;iter<1600&&rr>rr0*1e-17;iter++){
   let pq=0;
   for(let t=0;t<n;t++){
     const e=edges[t];if(!e)continue;
     const v=p[t],s=(e&1?v-p[t-1]:0)+(e&2?v-p[t+1]:0)+(e&4?v-p[t-nx]:0)+(e&8?v-p[t+nx]:0)+
       (e&16?v-p[t-plane]:0)+(e&32?v-p[t+plane]:0)+(e&64?2*v:0);
     q[t]=s;pq+=v*s;
   }
   const alpha=rr/pq;let next=0;
   for(let t=0;t<n;t++){u[t]+=alpha*p[t];residual[t]-=alpha*q[t];next+=residual[t]**2}
   for(let t=0;t<n;t++)p[t]=residual[t]+next/rr*p[t];rr=next;
 }
 if(rr>rr0*1e-15)throw Error('Unconverged field');
 const endFlux=[0,0];let maxBalance=0,total=0;
 for(let t=0;t<n;t++)if(edges[t]){
   const e=edges[t];let flow=0;
   for(const [bit,step] of [[1,-1],[2,1],[4,-nx],[8,nx],[16,-plane],[32,plane]])if(e&bit)flow+=u[t]-u[t+step];
   if(e&64){flow+=2*u[t];endFlux[+(t>=plane)]+=2*u[t]}
   maxBalance=Math.max(maxBalance,Math.abs(flow-b[t]));total+=u[t];
 }
 const datum=ends?0:total/count;
 for(let t=0;t<n;t++)u[t]=edges[t]?(u[t]-datum)/G:0;
 // Extrapolate from each cell centre to the aperture mouth. Recess is a
 // short parallel-sided liquid column in series. No interface impedance.
 function mouth(m,sign){return m.weights.reduce((s,[t,w])=>s+w*(u[t]+sign*.5*w/G),0)}
 const liquidColumn=D.recess*1e-6/(sigma*src.areaUm2*1e-12);
 const a=mouth(A,1),b0=B?mouth(B,-1):0;
 const slice=(k)=>Array.from({length:plane},(_,t)=>mask[t]?u[k*plane+t]:null);
 const k=Math.min(nz-1,Math.floor(src.center[2]/h+nz/2));
 const map=slice(k),peak=map.reduce((m,x)=>Math.max(m,Math.abs(x)),0);
 return {nx,ny,nz,h,sigma,ends,count,iter,source:src.terminal,sink:sink?.terminal??'Both end planes',
  relativeResidual:Math.sqrt(rr/rr0),maxBalance,endFlux,returnFraction:ends?endFlux[0]+endFlux[1]:B.weights.reduce((s,[t])=>s-b[t],0),
  insulatedFlux:0,mouthOhm:a-b0,wellOhm:liquidColumn*(B?2:1),resistanceOhm:a-b0+liquidColumn*(B?2:1),
  maskMm2:A.areaMm2,sectionZUm:z(k),peakOhm:peak,map,normalized:map.map(v=>v===null?null:v/peak)};
}
