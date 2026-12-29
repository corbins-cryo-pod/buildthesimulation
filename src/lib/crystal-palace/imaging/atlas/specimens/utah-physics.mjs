// All geometric inputs here are in µm. Section radii describe the outer contour
// of the conductor. A jacket adds 3 µm to the radius below its mask.
export const dimensions={
  rows:10,columns:10,pitch:400,width:4000,base:200,height:1500,kerf:60,
  glassRelief:9,pad:300,padStack:[.24,.62,.48],coating:3,Ti:.01,Pt:.5,
  metalStart:1370,exposure:50,range:[20,100],segments:48,detail:96,draft:16,
  EPa:130e9,beamEnd:1490,loadN:1e-6,
  bench:{Hz:1000,anchorOhm:492000,conductivitySm:1.5,conductorOhm:1000,
    temperatureK:295,bandHz:[300,5000],amplifierNvRootHz:5},
  // z, radius. Piecewise linear between registered sections. Last stations
  // round the end without a flat contact disk.
  profile:[[0,135],[2,129],[5,125],[10,120],[17,115],[26,109],[39,100],[55,90],
    [76,81],[100,73],[135,64],[175,58],[235,53],[300,50],[400,46],
    [520,42.5],[680,38],[800,35],[950,31],[1100,27.5],[1200,25],[1300,22],
    [1370,19.5],[1400,17.7],[1420,16],[1440,13.8],[1450,12.1],[1460,10.45],
    [1470,8.6],[1480,6.7],[1490,4.85],[1495,3.78],[1497.5,3.18],
    [1498.6,2.68],[1499.3,2.05],[1499.8,1.17],[1500,0]]
};
export function radius(profile,z){
  const i=profile.findIndex(p=>p[0]>=z);
  if(i<0||z<profile[0][0])throw RangeError('section outside shank');
  if(i===0)return profile[0][1];
  const [a,x]=profile[i-1],[b,y]=profile[i];
  return x+(y-x)*(z-a)/(b-a);
}
export function grid(p=dimensions){
  return Array.from({length:p.rows*p.columns},(_,index)=>{
    const row=Math.floor(index/p.columns),col=index%p.columns;
    return {id:'r'+row+'-c'+col,index,center:[(col-(p.columns-1)/2)*p.pitch,(row-(p.rows-1)/2)*p.pitch,p.height]};
  });
}
// Integrate only the exterior triangles before topEnd. Bottom closures,
// buried metal and the inner Ti/Pt boundary never enter either integral.
export function measure(g){
  let wet=0,projected=0;
  const v=g.xyz;
  for(let i=0;i<g.topEnd;i+=3){
    const a=g.indices[i]*3,b=g.indices[i+1]*3,c=g.indices[i+2]*3;
    const x=v[b]-v[a],y=v[b+1]-v[a+1],z=v[b+2]-v[a+2];
    const X=v[c]-v[a],Y=v[c+1]-v[a+1],Z=v[c+2]-v[a+2];
    const nz=x*Y-y*X;
    if(nz< -1e-9)throw Error('Reversed apex face');
    projected+=.5*nz;wet+=.5*Math.hypot(y*Z-z*Y,z*X-x*Z,nz);
  }
  return {wet,projected};
}
export function tipProfile(p,e){
  const edge=p.height-e;
  return [[edge,radius(p.profile,edge)],...p.profile.filter(q=>q[0]>edge)];
}
export function frustumArea(a){
  return a.slice(1).reduce((sum,[z,r],i)=>sum+Math.PI*(a[i][1]+r)*Math.hypot(z-a[i][0],r-a[i][1]),0);
}
// Euler–Bernoulli unit-load integration. Cross section varied along z.
// Both axes are equal by circular symmetry. The load stops short of the cap.
export function beam(p=dimensions,n=4096,scale=1,E=p.EPa,constantRadius=null){
  const h=p.beamEnd/n;
  let x=0,y=0;
  for(let i=0;i<n;i++){
    const z=(i+.5)*h;
    const r=(constantRadius??(radius(p.profile,z)-(z>=p.metalStart?p.Ti+p.Pt:0)))*scale*1e-6;
    const rx=r,ry=r,Ix=Math.PI*rx*ry**3/4,Iy=Math.PI*ry*rx**3/4;
    const moment=(p.beamEnd-z)*1e-6;
    x+=moment**2*h*1e-6/(E*Iy);y+=moment**2*h*1e-6/(E*Ix);
  }
  return {CxMperN:x,CyMperN:y,kxNperM:1/x,kyNperM:1/y,dxNm:x*p.loadN*1e9,dyNm:y*p.loadN*1e9};
}
// A one-frequency thought experiment, referenced to the remote bath. Calibrate
// the nominal magnitude only. Conditional phases are never measurements.
export function response(area,nominal,p=dimensions,phase=-75){
  const b=p.bench, access=A=>1/(4*b.conductivitySm*Math.sqrt(A/Math.PI)*1e-6);
  const angle=phase*Math.PI/180, R0=b.conductorOhm+access(nominal);
  const a=R0*Math.cos(angle);
  const m=(Math.sqrt(b.anchorOhm**2-R0**2+a*a)-a)*nominal/area;
  const re=m*Math.cos(angle),im=m*Math.sin(angle),rs=access(area),total=re+rs+b.conductorOhm;
  const bw=b.bandHz[1]-b.bandHz[0];
  return {areaUm2:area,Hz:b.Hz,interfacePhaseDeg:phase,interfaceReOhm:re,interfaceImOhm:im,
    accessOhm:rs,conductorOhm:b.conductorOhm,magnitudeOhm:Math.hypot(total,im),
    phaseDeg:Math.atan2(im,total)*180/Math.PI,
    // White Johnson floor of the series pair only. Interface PSD is unknown.
    seriesNoiseUv:Math.sqrt(4*1.380649e-23*b.temperatureK*(rs+b.conductorOhm)*bw)*1e6,
    electrodeNoiseUv:null,amplifierNoiseUv:b.amplifierNvRootHz*Math.sqrt(bw)*.001};
}
export function recordingChannel(spec,i){
  const s=spec.sites[i],t=spec.terminals.find(a=>a.id===s.terminal);
  return t?.connected===true&&t.instance===s.instance&&t.channel!==null?t.channel:null;
}
