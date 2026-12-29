// Positions are µm. Analytic local half-space bench, with the can at infinity.
// Solve for |Jz| in an isotropic ohmic conductor with uniform prescribed flux.
export function electrode(s,k){
  const a=s.sites[k],p=s.parts.find(p=>p.id===a?.part),t=s.terminals.find(t=>t.id===a?.terminal);
  if(!a||!p?.exposed.includes('top')||a.face!=='top'||t?.role!=='drive'||a.instance!==t.instance||!p.instances.some(o=>o.id===a.instance))throw Error('Missing exposed drive');
  return {site:a,terminal:t,radius:Math.sqrt(a.areaUm2/Math.PI)};
}
export function pulse(s,k,disabled=[]){
  const {site,terminal}=electrode(s,k),w=s.circuit.waveform;
  if(!s.circuit.returns.some(id=>s.terminals.some(t=>t.id===id&&t.role==='return')))throw Error('Missing return');
  const I=disabled.includes(terminal.id)?0:w.benchUa,Q=I*w.phaseMs,N=w.trainMs*w.frequencyHz/1000;
  return {id:site.id,terminal:terminal.id,return:s.circuit.returns[0],driveUa:[-I,I],returnUa:[I,-I],phasesNc:[-Q,Q],pulses:N,
    residualNc:N*(-Q+Q),densityUcCm2:1e5*Q/site.areaUm2,projectedMm2:site.areaUm2*1e-6};
}
function integrate(a,n,fn){
  let sum=0;
  for(let i=0;i<n;i++){
    const r=a*Math.sqrt((i+.5)/n);
    for(let j=0;j<4*n;j++){
      const theta=Math.PI*(j+.5)/(2*n);
      sum+=fn(r*Math.cos(theta),r*Math.sin(theta));
    }
  }
  return sum/(4*n*n);
}
export function flux(s,k,g,dx=0,dy=0,n=24){
  if(!(g>0))throw RangeError('Positive gap required');
  const {radius:a}=electrode(s,k);
  return integrate(a,n,(u,v)=>g/((u-dx)**2+(v-dy)**2+g*g)**1.5)/(2*Math.PI);
}
export function capture(s,k,g,n=20){
  const {radius:a,site}=electrode(s,k),{halfX:X,deck:Y}=s.dimensions;
  const F=(x,y)=>Math.atan2(x*y,g*Math.hypot(x,y,g));
  return integrate(a,n,(u,v)=>{
    const x=site.center[0]+u,y=site.center[1]+v;
    return (F(X-x,Y-y)-F(-X-x,Y-y)-F(X-x,-Y-y)+F(-X-x,-Y-y))/(2*Math.PI);
  });
}
export function spread(s,k,g,disabled=[],n=32){
  const {radius:a,site}=electrode(s,k),I=pulse(s,k,disabled).driveUa[1];
  const peak=(1-g/Math.hypot(g,a))/(Math.PI*a*a);
  return {id:site.id,gapUm:g,peakAm2:peak*I*1e6,byPitch:[0,.5,1,2].map(t=>I?(t?flux(s,k,g,t*s.dimensions.pitch,0,n)/peak:1):0),
     windowFraction:I?capture(s,k,g,n):0,planeFluxUa:I};
}
// Nominal contact plane is the neutral surface for kinematics only.
export function bend([x,y,z],R){
  if(!R)return [x,y,z];
  if(R<10000||R>16000)throw RangeError('Illustrative radius 10–16 mm');
  return [(R+z)*Math.sin(x/R),y,(R+z)*Math.cos(x/R)-R];
}
export function mechanics(s,k,R,g){
  const {site}=electrode(s,k),D=s.dimensions,q=bend(site.center,R),t=R?site.center[0]/R:0;
  const n=[Math.sin(t),0,Math.cos(t)],targetZ=g,cover=bend([site.center[0],site.center[1],D.recess],R);
  const far=bend([D.halfX,0,0],R),near=bend([-D.halfX,0,0],R);
  return {id:site.id,Rum:R||null,center:q,normal:n,angleDeg:t*180/Math.PI,sagUm:-far[2],chordUm:far[0]-near[0],
    arcPitchUm:D.pitch,chordPitchUm:R?2*R*Math.sin(.5*D.pitch/R):D.pitch,
    diskVerticalGapUm:targetZ-q[2],carrierVerticalGapUm:targetZ-cover[2],diskNormalGapUm:(targetZ-q[2])/n[2],
    coreMaxStrain:R?Math.max(D.back+D.trace+D.metal,D.recess)/R:0};
}
// Adaptive bisection of long edges before wrapping. This keeps the chord
// error below 0.13 µm at 10 mm radius. No change to the metric input array.
function deformed(shape,R){
  const v=shape.xyz.slice(),indices=[],midpoints=new Map();
  function split(a,b,c){
    const ab=Math.abs(v[3*a]-v[3*b]),bc=Math.abs(v[3*b]-v[3*c]),ca=Math.abs(v[3*c]-v[3*a]);
    if(Math.max(ab,bc,ca)<=99){indices.push(a,b,c);return}
    if(bc>ab&&bc>=ca)[a,b,c]=[b,c,a];else if(ca>ab&&ca>bc)[a,b,c]=[c,a,b];
    const key=Math.min(a,b)*10000000+Math.max(a,b);
    let m=midpoints.get(key);
    if(m===undefined){m=v.length/3;midpoints.set(key,m);for(let j=0;j<3;j++)v.push(.5*(v[3*a+j]+v[3*b+j]))}
    split(a,m,c);split(m,b,c);
  }
  const idx=shape.indices;
  for(let i=0;i<idx.length;i+=3)split(idx[i],idx[i+1],idx[i+2]);
  for(let i=0;i<v.length;i+=3){const [x,y,z]=bend([v[i],v[i+1],v[i+2]],R);v[i]=x;v[i+2]=z}
  return {type:'mesh',xyz:v,indices};
}
export function bentSpecimen(s,R){
  if(!R)return s;
  const sites=s.sites.map((site,i)=>{const {center,normal}=mechanics(s,i,R,100);return {...site,center,normal}});
  const parts=s.parts.map(p=>({...p,shape:deformed(p.shape,R),instances:p.instances.map(o=>({...o,at:bend(o.at,R),rotation:[0,o.at[0]/R*180/Math.PI,0]}))}));
  return {...s,parts,sites,revision:s.revision+'-pose-'+R,scope:s.scope+' · cylindrical display only',detailContext:[],radiusUm:R};
}
