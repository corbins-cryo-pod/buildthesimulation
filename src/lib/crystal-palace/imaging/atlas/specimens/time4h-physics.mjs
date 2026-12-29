import {params,stack} from './time4h-data.mjs';
// Average potential of uniform flux panels on an insulating half-space.
// Analytic on the diagonal. For two disks average 1/r over both areas via
// the convergent angular expansion and independent radial moments.
export function mutual(a,d,terms=10){
  if(d===0)return 16/(3*Math.PI*a);
  let sum=1,b=1;
  for(let n=1;n<=terms;n++){
    b*=(2*n-1)/(2*n);
    let c=1,m=0;
    for(let k=0;k<=n;k++){
      m+=c*c/((k+1)*(n-k+1));c*=(n-k)/(k+1);
    }
    sum+=b*b*(a/d)**(2*n)*m;
  }
  return sum/d;
}
function cholesky(A,b){
  const x=b.slice(),N=b.length;
  for(let i=0;i<N;i++){
    for(let j=0;j<=i;j++){
      let v=A[i][j];
      for(let k=0;k<j;k++)v-=A[i][k]*A[j][k];
      A[i][j]=i===j?Math.sqrt(v):v/A[j][j];
    }
    for(let j=0;j<i;j++)x[i]-=A[i][j]*x[j];
    x[i]/=A[i][i];
  }
  for(let i=N-1;i>=0;i--){
    for(let j=i+1;j<N;j++)x[i]-=A[j][i]*x[j];
    x[i]/=A[i][i];
  }
  return x;
}
const solutions=new WeakMap();
export function solve(spec,idx=spec.initial,opts={}){
  const p=spec.parameters,chosen=spec.sites[idx],side=chosen.side;
  const source=chosen.role==='drive'?chosen:spec.sites.find(s=>s.id===side+(opts.active??4));
  const ground=spec.terminals.find(t=>t.id==='G'+side);
  const disks=ground.instances.map(id=>spec.sites.find(s=>s.instance===id));
  const sigma=opts.sigma??p.sigma,amps=opts.currentUA??p.currentUA,terms=opts.terms??10;
  if(!(sigma>0&&Number.isFinite(sigma)&&source&&Number.isFinite(amps)))throw Error('Invalid bench configuration');
  if(!solutions.has(spec))solutions.set(spec,new Map());
  const cache=solutions.get(spec),key=source.id+'-'+terms;
  if(!cache.has(key)){
    const a=source.diameterUm/2;
    const R=(x,y)=>mutual(a,Math.hypot(...x.center.map((v,j)=>v-y.center[j])),terms)*1e6/(2*Math.PI);
    const K=disks.map(x=>disks.map(y=>R(x,y))),v=disks.map(x=>R(x,source));
    const a1=cholesky(K.map(r=>r.slice()),v),a2=cholesky(K.map(r=>r.slice()),v.map(()=>1));
    const sum=x=>x.reduce((a,b)=>a+b,0);
    const ref=(sum(a1)-1)/sum(a2),q=a1.map((x,i)=>ref*a2[i]-x);
    const residual=Math.max(...K.map((row,i)=>Math.abs(v[i]+sum(row.map((x,j)=>x*q[j]))-ref)));
    cache.set(key,{ohm:R(source,source)+sum(v.map((x,i)=>q[i]*x))-ref,q,ref,residual});
  }
  const {ohm,q,residual}=cache.get(key),t=opts.widthUS??p.widthUS;
  const area=source.areaUm2,ret=ground.areaUm2,Q=amps*t/1000;
  return {source:source.id,return:ground.id,otherReturnUA:0,insulationUA:0,currentUA:amps,sigmaSm:sigma,
    activeUm2:area,groundUm2:ret,mediumOhm:ohm/sigma,mediumMV:ohm*amps/(1000*sigma),
    activeA_m2:amps*1e6/area,groundA_m2:-amps*1e6/ret,phaseNC:[Q,-Q],gapUS:p.gapUS,residualNC:Q-Q,
    leadOhm:null,interfaceOhm:null,electronicsOhm:null,
    netUA:amps*(1+q.reduce((x,y)=>x+y,0)),residualOhm:residual/sigma,
    returns:q.map((x,i)=>({id:disks[i].id,fraction:x,currentUA:amps*x}))};
}
export function bend(radius=params.foldRadius,p=params){
  // PI-only midline bridge. Equal-modulus sections under pure bending.
  const total=stack(p).total;
  if(!(radius>total/2))throw Error('Non-positive inner radius');
  return {neutralUm:total/2,radiusUm:radius,outer:total/(2*radius),inner:-total/(2*radius),
    freeUm:2*radius-total,arcUm:Math.PI*radius,secondMomentUm4:p.strip*total**3/12};
}
