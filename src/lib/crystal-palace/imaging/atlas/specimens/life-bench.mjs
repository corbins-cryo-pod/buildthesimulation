// No dependency on camera, field or the length of the display crop.
export function activeWall(spec){
  const site=spec.sites[0],terminal=spec.terminals.find(t=>t.id===site.terminal);
  const part=spec.parts.find(p=>p.id===site.part);
  if(site.face!=='wall'||!part.exposed.includes('wall')||terminal?.instance!==site.instance||
     !part.instances.some(i=>i.id===site.instance))throw Error('Missing wire surface');
  const {xyz,indices,faceCuts:[start,end]}=part.shape;
  let min=Infinity,max=-Infinity,r=0,area=0;
  for(let i=start;i<end;i+=3){
    const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
    for(const k of [a,b,c]){
      min=Math.min(min,xyz[k]);max=Math.max(max,xyz[k]);r=Math.max(r,Math.hypot(xyz[k+1],xyz[k+2]));
      if(Math.abs(Math.hypot(xyz[k+1],xyz[k+2])-spec.dimensions.coreDiameter/2)>1e-7)throw Error('Non-cylindrical vertex');
    }
    const u=xyz[b]-xyz[a],v=xyz[b+1]-xyz[a+1],w=xyz[b+2]-xyz[a+2];
    const U=xyz[c]-xyz[a],V=xyz[c+1]-xyz[a+1],W=xyz[c+2]-xyz[a+2];
    const nx=v*W-w*V,ny=w*U-u*W,nz=u*V-v*U;
    if(Math.abs(nx)>1e-7||ny*xyz[a+1]+nz*xyz[a+2]<=0)throw Error('Cap or inverted facet');
    area+=Math.hypot(nx,ny,nz)/2;
  }
  const L=max-min,wet=2*Math.PI*r*L;
  if(Math.abs(min-site.mask.xUm[0])+Math.abs(max-site.mask.xUm[1])>1e-7||
    Math.abs(area/wet-1)>1e-5||Math.abs(wet-site.wetAreaUm2)>1e-6)throw Error('Area/mask discrepancy');
  return {site:site.id,terminal:terminal.id,centerUm:site.center,firstIndex:start,indexCount:end-start,
    xUm:[min,max],radiusUm:r,activeUm:L,facetAreaUm2:area,wetUm2:wet,projectedUm2:2*r*L,effectiveUm2:null};
}
export function section(d,D,Ec,Ej){
  const I=Math.PI*d**4/64,J=Math.PI*(D**4-d**4)/64;
  return {coreI_m4:I,jacketI_m4:J,bareNm2:Ec*I,coveredNm2:Ec*I+Ej*J,ratio:1+Ej*J/(Ec*I)};
}
// +I distributed uniformly. −I on an infinitely remote return. SI inputs.
export function fieldSI(L,sigma,I,r,x=0){
  if(!(r>0&&L>0&&sigma>0))throw Error('Positive distances and conductivity required');
  const k=I/(4*Math.PI*sigma);
  return {lineV:k*(Math.asinh((L/2-x)/r)+Math.asinh((L/2+x)/r))/L,pointV:k/Math.hypot(r,x)};
}
export function calculateLife(spec,options={}){
  const wall=activeWall(spec),s={...spec.circuit.bench,...options};
  const [m,j]=['PtIr','PTFE'].map(id=>spec.materials.find(m=>m.id===id));
  const d=2*wall.radiusUm*1e-6,D=spec.dimensions.width*1e-6,L=wall.activeUm*1e-6,A=wall.wetUm2*1e-12;
  const I=s.currentUA*1e-6,sigma=s.mediumSm,a=d/2;
  if(s.selected!==wall.terminal||![sigma,s.feedMm,s.phaseUs,s.currentUA].every(v=>Number.isFinite(v)&&v>0))throw Error('Invalid test setup');
  const mechanical=section(d,D,m.mechanics.youngPa,j.mechanics.youngPa);
  const sensitivity=[275e6,620e6].map(E=>({jacketPa:E,...section(d,D,m.mechanics.youngPa,E)}));
  const rho=1/m.electrical.conductivitySm,perMetre=rho/(Math.PI*a*a);
  const coreOhm=perMetre*s.feedMm*.001;
  // Mean of the regularized line potential evaluated at the cylinder radius.
  const accessOhm=(Math.asinh(L/a)-(Math.hypot(a,L)-a)/L)/(2*Math.PI*sigma*L);
  const rows=[.05,.1,.25,.5,1,2,5,10,50].map(rMm=>{
    const {lineV,pointV}=fieldSI(L,sigma,I,rMm*.001);
    return {rMm,lineUv:lineV*1e6,pointUv:pointV*1e6,ratio:lineV/pointV};
  });
  const R=s.interfaceOhmM2/A,C=s.interfaceFperM2*A,tau=R*C;
  const impedance=[100,1000,10000].map(hz=>{
    const x=2*Math.PI*hz*tau,realOhm=R/(1+x*x),imagOhm=-x*realOhm;
    return {hz,realOhm,imagOhm,magOhm:Math.hypot(realOhm,imagOhm),phaseDeg:-Math.atan(x)*180/Math.PI};
  });
  const [lo,hi]=s.bandHz,B=hi-lo,f=2*Math.PI*tau;
  const noise=ohmHz=>1e6*Math.sqrt(4*1.380649e-23*s.temperatureK*ohmHz);
  const noiseUvRms={bandHz:s.bandHz,core:noise(coreOhm*B),medium:noise(accessOhm*B),
    interface:noise(R*(Math.atan(f*hi)-Math.atan(f*lo))/f),amplifier:s.ampNvRootHz*Math.sqrt(B)*.001};
  const Q=I*s.phaseUs*1e3;
  const pulse={positiveNc:Q,negativeNc:-Q*s.reverseRatio,residualNc:Q*(1-s.reverseRatio),sourceUA:s.currentUA,returnUA:-s.currentUA};
  return {wall,mechanical,sensitivity,inputs:s,coreOhm,perMetre,accessOhm,rows,pulse,noiseUvRms,
    illustrativeRC:{Rohm:R,Cfarad:C,impedance},measuredImpedance:null};
}
