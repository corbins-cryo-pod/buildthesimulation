// Lumped steady conservation equations. µm, pL, s, amol and µM.
// Factor the banded matrix once. Each group then has its own daily sink vector.
import {railSize,pitchY} from './array-geometry.js'
function circuit(cfg,kind,flow,first){
 const A=cfg.out, stations=A?railSize(cfg):32, pitch=A?2:5, n=pitch*stations
 const [D,inlet,uptake,film]=[[2690,180,50,.2],[840,5000,12.5,.2],[80,1,0,.04]][kind]
 const loss=kind===2?Math.LN2/3600:0
 const q=(A?stations/8:4)*flow*1000/60
 const area=Math.PI*(cfg.port/2)**2
 const filmG=D*area/((A?cfg.compact?13:15:25)+5/film)/1000
 const height=cfg.compact?16:25
 const feedG=D*(A?140*height/pitchY(cfg):48*34/80)/1000
 const {w,t,h,r}=cfg
 const neck=A?0:D/1000/((w===t?12/t:12*Math.log(w/t)/(w-t))/h+(cfg.recess?16/(w*h):13/(t*r)))
 const volume=A?35.329+10*(area-225*Math.PI)/1000:
  (Math.PI*(400*16+225*20)+6*(w+t)*h+(cfg.recess?16*w*h:8*t*r))/1000
 const m=Array.from({length:n},()=>new Float64Array(n))
 const fixed=new Float64Array(n),b=new Float64Array(n)
 const link=(i,j,g)=>{m[i][i]+=g;m[j][j]+=g;m[i][j]-=g;m[j][i]-=g}
 for(let s=0;s<stations;s++){
  const k=s*pitch
  for(let a=0;a<(A?1:2);a++){
   const i=k+a,j=i+(A?1:2)
   link(i,j,filmG)
   m[i][i]+=q+loss*(A?140*height*pitchY(cfg)/1000:130.56)
   m[j][j]+=loss*volume
   if(s){link(i,i-pitch,feedG);m[i][i-pitch]-=q}
   if(A){
    // Diffusive access to the distal bath through the long slit.
    const g=D*30/(1000*(cfg.lengths?.[first+s]??495))
    m[j][j]+=g;fixed[j]+=g*(kind===2?0:inlet)
   }else link(j,k+4,neck)
  }
  if(!A){
   const j=k+4
   m[j][j]+=loss*800
   if(s)link(j,j-pitch,D/8)
   if(!s||s===31){
    const g=D/26
    m[j][j]+=g;fixed[j]+=g*(kind===2?0:inlet)
   }
  }
 }
 for(let i=0;i<n;i++){
  for(let j=i+1;j<=Math.min(n-1,i+pitch);j++){
   const a=m[j][i]/=m[i][i]
   for(let l=i+1;l<=Math.min(n-1,i+pitch);l++)m[j][l]-=a*m[i][l]
  }
 }
 return (demand,source,guideLoad,out)=>{
  b.set(fixed)
  b[0]=q*inlet*source
  if(!A)b[1]=q*inlet*source
  for(let s=0;s<stations;s++){
   const k=s*pitch
   if(A)b[k+1]-=uptake*demand[s]
   else{
    b[k+2]-=uptake*demand[2*s];b[k+3]-=uptake*demand[2*s+1]
    b[k+4]-=uptake*.5*guideLoad
   }
  }
  for(let i=0;i<n;i++){
   for(let j=Math.max(0,i-pitch);j<i;j++)b[i]-=m[i][j]*b[j]
  }
  for(let i=n-1;i>=0;i--){
   for(let j=i+1;j<=Math.min(n-1,i+pitch);j++)b[i]-=m[i][j]*b[j]
   b[i]/=m[i][i]
  }
  for(let i=0;i<out.length;i++)out[i]=Math.max(0,b[A?2*i+1:5*(i>>1)+2+i%2])
 }
}
export function supply(cfg,flow=1,first=0){
 const n=cfg.out?railSize(cfg):64
 const solvers=[0,1,2].map(k=>circuit(cfg,k,flow,first))
 const values=solvers.map(()=>new Float64Array(n))
 return (demand,glia,load)=>{
  solvers[0](demand,1,load,values[0])
  solvers[1](demand,1,load,values[1])
  solvers[2](demand,.35+.65*glia,load,values[2])
  return values
 }
}
const relax=(v,target,k)=>v+(target-v)*(-Math.expm1(-k))
// Daily reduction of the energy variables, followed by Study 08's injury law.
// Injury coefficients are held fixed. Trajectories are not tuned to a desired survival.
export function metabolism(c,day,o,g,ligand){
 const R=ligand/(.30+ligand)
 const substrate=Math.min(1,o/165,g/4900)
 const work=1-Math.exp(-c.length/220)
 const budget=(1.4-.32*work-.13*(1-Math.exp(-day/22)))*substrate*(.77+.30*R)*c.capacity
 c.atp=relax(c.atp,budget,1.6)
 const deficit=Math.min(1,Math.max(0,1-c.atp/1.1))
 const stress=.156*work+.40*deficit+.18*(1-substrate)
 const detox=.18+.32*R+.20*(1-deficit)
 c.redox=relax(c.redox,(.08+.65*stress+.35*deficit+.20*(1-R))/detox,detox)
 const repair=c.repair*(.12+.20*R)*(1-.7*deficit)
 c.damage=relax(c.damage,.30*c.redox/repair,repair)
 const d2=c.damage*c.damage
 c.primed=relax(c.primed,d2/(.55*.55+d2),.5)
 const u=(day-.5)/4.2
 const acute=Math.exp(-u)*(1+u+u*u/2+u**3/6+u**4/24)
 c.hazard+=.0445323404737764*acute*c.injury*(1.5-R)+.014822805994105792*c.primed
 c.energy=Math.max(0,Math.min(1,c.atp/1.12))*(.7+.4*R)/(1+.22*c.damage)
 return c.hazard<c.threshold
}
