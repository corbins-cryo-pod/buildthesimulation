/* V1 scale in a local, equal-area chart. See cortex.md.
   Inputs are visual field angles in degrees, positive rightward and upward.
   Outputs describe a population retinotopy model, never individual targets. */
;(function(root){
'use strict'
const {PI,cos,sin,hypot,abs,atan2,log1p,expm1}=Math
// Himmelberg et al. (2025) PLOS Comput Biol, Eq 4 and Table 1, second row.
const A=17.9, B=1.2, a=0.20, b=0.03, H0=1+a, R0=3.4
const deg=180/PI
const H=t=>1+a*cos(2*t)-b*sin(t)
const M=(r,t)=>A*H(t)/(r+B)
const HH=r=>17.3/(r+0.75)
// Schneider et al. (2004), seven participants. Volume across LGN layers.
const L=r=>46.6*(r+.52)**(-2.43)
// Primitive of r L(r) in angular polar coordinates, offset at R0.
// Its product with dθ integrates to volume over the angular footprint.
const G=r=>46.6*((((r+.52)**(-.43)-(R0+.52)**(-.43))/(-.43))
                 -.52*((r+.52)**(-1.43)-(R0+.52)**(-1.43))/(-1.43))
// Integral from 0 to t of H(s)^2. This makes the chart Jacobian M^2.
function I(t){
  const c=cos(t)-1
  return t+a*sin(2*t)+2*b*c+a*a*(t/2+sin(4*t)/8)
      +b*b*(t/2-sin(2*t)/4)+a*b*((cos(3*t)-1)/3-c)
}
function point(azimuthDeg,elevationDeg){
  if(!Number.isFinite(azimuthDeg)||!Number.isFinite(elevationDeg))
    throw new TypeError('Expected finite angles in degrees')
  const x=azimuthDeg,y=elevationDeg
  if(abs(x)>90||abs(y)>90)throw new RangeError('Expected frontal sightline')
  const h=sin(x/deg)*cos(y/deg),k=sin(y/deg),d=hypot(h,k)
  const r=atan2(d,cos(x/deg)*cos(y/deg))*deg,t=atan2(k,abs(h)),p=atan2(k,h)*deg
  if(r<1.5-1e-12||r>9.5+1e-12) throw new RangeError('V1 fit covers 1.5 to 9.5 degrees eccentricity')
  const u=A*H0*log1p((r-R0)/(R0+B)),v=A*r*I(t)/(H0*(r+B))
  const field=x>0?'right':x<0?'left':'vertical meridian'
  const hemisphere=x>0?'left':x<0?'right':'boundary'
  const bank=y>0?'ventral':y<0?'dorsal':'horizontal meridian'
  const route=x>0?'uncrossed':x<0?'crossed':'boundary'
  const mmPerDeg=M(r,t)
  const lgnSector=y>0?'lateral-inferior':y<0?'medial-superior':'horizontal meridian'
  return {azimuthDeg,elevationDeg,rightDeg:x,upDeg:y,eccDeg:r,polarDeg:(p+360)%360,
          xDeg:r*h/d,yDeg:r*k/d,mmPerDeg,mm2PerDeg2:mmPerDeg**2,hhMmPerDeg:HH(r),
          uMm:u,vMm:v,hemisphere,bank,field,route,lgnSector,lgnMm3PerDeg2:L(r)}
}
// Optional reverse lookup in the displayed chart. Always use the same hemisphere.
function inverse(uMm,vMm,hemisphere='left'){
  if(![uMm,vMm].every(Number.isFinite)||!['left','right'].includes(hemisphere))return null
  const r=R0+(R0+B)*expm1(uMm/(A*H0))
  if(r<1.5-1e-12||r>9.5+1e-12)return null
  const target=vMm*H0*(r+B)/(A*r)
  let lo=-PI/2,hi=PI/2
  if(target<I(lo)-1e-12||target>I(hi)+1e-12)return null
  let t=0
  if(target){
    for(let j=0;j<52;j++){t=(lo+hi)/2;if(I(t)<target)lo=t;else hi=t}
  }
  return projected(r*cos(t)*(hemisphere==='left'?1:-1),r*sin(t))
}
// Convert polar-field coordinates (E cos θ,E sin θ) to true azimuth & elevation.
function projected(x,y){
  const r=hypot(x,y),s=sin(r/deg),c=cos(r/deg)
  const h=s*x/r,k=s*y/r
  return point(atan2(h,c)*deg,atan2(k,hypot(c,h))*deg)
}
// Eight-point Gauss-Legendre integration in one dimension.
const gl=[[.1834346424956498,.3626837833783620],[.5255324099163290,.3137066458778873],
          [.7966664774136267,.2223810344533745],[.9602898564975363,.1012285362903763]]
function integral(fn,start,end){
  const mid=(start+end)/2,half=(end-start)/2
  let sum=0
  for(const [x,w]of gl)sum+=w*(fn(mid-half*x)+fn(mid+half*x))
  return sum*half
}
const scale=(x,y,classic)=>classic?HH(hypot(x,y)):M(hypot(x,y),atan2(y,abs(x)))
// Predicted length along a straight segment in the angular field, in mm.
// Different hemispheres are separate charts. Return null for invalid comparisons.
function distance(p,q,classic=false){
  const x=p.xDeg,y=p.yDeg,dx=q.xDeg-x,dy=q.yDeg-y,d=hypot(dx,dy)
  if(!Number.isFinite(d)||p.hemisphere!==q.hemisphere||p.hemisphere==='boundary')return null
  if(d===0)return 0
  const t=Math.min(1,Math.max(0,-(x*dx+y*dy)/(d*d)))
  if(hypot(x+t*dx,y+t*dy)<1.5-1e-12)return null
  return d*integral(f=>scale(x+f*dx,y+f*dy,classic),0,1)
}
// Angular rectangle centered on the reference ray. Defaults only approximate
// the 270 by 160 micrometer patch. Supply span from the active ray solver.
function patch(widthDeg=270/287.4,heightDeg=160/287.4){
  if(![widthDeg,heightDeg].every(k=>Number.isFinite(k)&&k>0))
    throw new RangeError('Expected positive angular extents')
  const x0=R0-widthDeg/2,x1=R0+widthDeg/2,h=heightDeg/2
  if(x0<1.5||hypot(x1,h)>9.5)throw new RangeError('Patch outside fit bounds')
  const l=projected(x0,0),r=projected(x1,0),d=projected(R0,-h),u=projected(R0,h)
  const area=classic=>integral(x=>integral(y=>scale(x,y,classic)**2,-h,h),x0,x1)
  return {widthDeg,heightDeg,widthMm:distance(l,r),heightMm:distance(d,u),
          areaMm2:area(false),hhAreaMm2:area(true),
          lgnVolumeMm3:integral(x=>integral(y=>L(hypot(x,y)),-h,h),x0,x1),
          hhWidthMm:distance(l,r,true),hhHeightMm:distance(d,u,true)}
}
// Trace the actual 270 × 160 µm perimeter, keeping full optical settings.
// The two spans follow the center row and center column, respectively.
function footprint(field,n=64){
  if(typeof field!=='function'||!Number.isInteger(n)||n<4||n>1024)
    throw new TypeError('Expected field(xUm,yUm) and 4–1024 subdivisions')
  const get=(x,y)=>{
    const q=field(x,y),v=point(q.azimuthDeg,q.elevationDeg)
    if(v.hemisphere!=='left')throw new RangeError('Expected the left temporal retina')
    return v
  }
  const outline=[]
  for(const [x,y,dx,dy] of [[-135,-80,270,0],[135,-80,0,160],[135,80,-270,0],[-135,80,0,-160]])
    for(let j=0;j<n;j++)outline.push(get(x+j*dx/n,y+j*dy/n))
  const area=xy=>{
    let twice=0,z=xy(outline.at(-1))
    for(const v of outline){
      const w=xy(v)
      twice+=z[0]*w[1]-z[1]*w[0]
      z=w
    }
    return abs(twice)/2
  }
  const span=(x,y)=>{
    let last=get(-x,-y),angle=0,mm=0,classic=0
    for(let i=1;i<=n;i++){
      const p=get(x*(2*i/n-1),y*(2*i/n-1))
      angle+=hypot(p.xDeg-last.xDeg,p.yDeg-last.yDeg)
      mm+=distance(last,p)
      classic+=distance(last,p,true)
      last=p
    }
    return [angle,mm,classic]
  }
  const [widthDeg,widthMm,hhWidthMm]=span(135,0),[heightDeg,heightMm,hhHeightMm]=span(0,80)
  const us=outline.map(p=>p.uMm),vs=outline.map(p=>p.vMm)
  return {widthDeg,heightDeg,widthMm,heightMm,hhWidthMm,hhHeightMm,outline,
          uMin:Math.min(...us),uMax:Math.max(...us),vMin:Math.min(...vs),vMax:Math.max(...vs),
          areaDeg2:area(p=>[p.xDeg,p.yDeg]),areaMm2:area(p=>[p.uMm,p.vMm]),
          lgnVolumeMm3:area(p=>[G(p.eccDeg),atan2(p.yDeg,p.xDeg)]),
          hhAreaMm2:area(p=>[17.3*log1p((p.eccDeg-R0)/(R0+.75)),
                              p.eccDeg*p.hhMmPerDeg*atan2(p.yDeg,p.xDeg)])}
}
const api=Object.freeze({point,inverse,patch,distance,footprint})
if(typeof module==='object'&&module.exports)module.exports=api
else root.V1Map=api
})(globalThis)
