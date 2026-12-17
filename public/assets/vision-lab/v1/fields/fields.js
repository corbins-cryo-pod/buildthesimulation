// Retinal interface solver. See METHODS.md for equations, references and limits.
// All geometry in micrometres, time in milliseconds, applied current in µA.
// Usable in a browser, worker or Node without imports. No external side effects.
;(function(root) {
'use strict'
const PI=Math.PI, TWOPI=PI*2, SQRT3=Math.sqrt(3), abs=Math.abs, exp=Math.exp
const clip=(x,a,b)=>x<a?a:x>b?b:x
const B=162.1 // outer edge of INL in the generated segment
const nominal={
  argus:  {gap:20,width:.45,current:6,irradiance:0},
  prima:  {gap:40,width:9.8,current:0,irradiance:3},
  supra:  {gap:300,width:.5,current:65,irradiance:0},
  opto:   {gap:0,width:8,current:0,irradiance:.1},
  hybrid: {gap:20,width:.45,current:6,irradiance:.1}
}
function defaults(mode='argus'){
  if(!Object.hasOwn(nominal,mode))throw Error('Unknown interface')
  return {mode,x:310,y:0,pattern:'single',sigma:1,expression:1,target:'rgc',spot:50,
    profile:'layered',...nominal[mode]}
}
function parse(input={}){
  const o=defaults(input.mode)
  for(const k of Object.keys(o)){
    if(input[k]===undefined)continue
    if(typeof o[k]==='number'){
      if(!Number.isFinite(+input[k]))throw Error('Invalid parameter '+k)
      o[k]=+input[k]
    }else o[k]=input[k]
  }
  if(!(o.width>0 && o.width<=100 && o.spot>0 && o.sigma>0 && o.gap>=0 && o.gap<=1000 &&
    o.current>=0 && o.irradiance>=0 && o.expression>=0 && o.expression<=1))throw Error('Out of model range')
  if(!['rgc','bipolar'].includes(o.target))throw Error('Unknown target')
  if(!['single','cluster','image'].includes(o.pattern))throw Error('Unknown pattern')
  if(!['layered','uniform','literature'].includes(o.profile))throw Error('Unknown medium')
  if(o.mode==='opto'){o.current=0;o.gap=0}
  if(o.mode==='prima')o.current=0
  if(o.mode==='argus'||o.mode==='supra')o.irradiance=0
  return o
}
function anatomy(o){
  const pv=o.mode==='prima',sup=o.mode==='supra',op=o.mode==='opto',above=!pv&&!sup
  const z=op?null:pv?B+o.gap:sup?B+20+o.gap:-o.gap
  const [gcl,ipl,inl]=(o.profile==='uniform'?[.1,.1,.1]:o.profile==='literature'?
    [.0126,.0571,.0147]:[1/34,1/11,1/40]).map(s=>s*o.sigma)
  const layers=[]
  function add(name,z0,z1,sigma){if(z1>z0)layers.push({name,z0,z1,sigma})}
  add('Vitreous',above&&!op?z:-300,0,1.5)
  add('NFL',0,11.1,gcl)
  add('GCL',11.1,67.8,gcl)
  add('IPL',67.8,103,ipl)
  add('INL',103,B,inl)
  if(pv)add('Debris',B,z,.1*o.sigma)
  else{
    add('RPE / BrM',B,B+20,.001)
    add('Choroid',B+20,sup?z:B+320,.2779)
  }
  return {layers,z,sign:above?1:-1}
}

// J0 and J1 with a power series near the origin and corrected oscillatory
// asymptotics at large arguments. Only nonnegative real arguments are needed.
function asymptotic(n){
  const a=[1]
  for(let j=1;j<=17;j++)a.push(a.at(-1)*(4*n*n-(2*j-1)**2)/(8*j))
  return a
}
const series0=asymptotic(0),series1=asymptotic(1)
function asym(a,t,c,s){
  const u=-t*t
  let e=a[16],o=a[17]
  for(let j=14;j>=0;j-=2){e=a[j]+u*e;o=a[j+1]+u*o}
  return c*e-s*t*o
}
function bessel(x,out){
  if(x<12){
    const v=-.25*x*x
    let a=1,b=x*.5,f=a,h=b
    for(let j=1;j<=32;j++){
      a*=v/(j*j);b*=v/(j*(j+1));f+=a;h+=b
      if(abs(a)+abs(b)<2e-17)break
    }
    out[0]=f;out[1]=h
  }else{
    const t=1/x,w=Math.sqrt(2*t/PI),c=w*Math.cos(x-PI/4),s=w*Math.sin(x-PI/4)
    out[0]=asym(series0,t,c,s)
    out[1]=asym(series1,t,s,-c)
  }
}
function disk(x,b){
  if(x<1e-3)return 1-x*x/8+x**4/192
  bessel(x,b)
  return 2*b[1]/x
}
const rules={
  // Gaussian edge widths regularize ideal edges. Radial breakpoints expressed
  // as [outer radius, maximum sample spacing].
  argus:{r:100,inner:0,outer:0,pitch:575,blur:2,ranges:[[150,1.5],[550,3],[1800,9]]},
  prima:{r:14,inner:46,outer:50,pitch:100,blur:1,ranges:[[65,.75],[185,1.5],[550,4],[1200,12]]},
  supra:{r:500,inner:0,outer:0,pitch:1400,blur:8,ranges:[[650,5],[1400,10],[3400,20]]},
  opto:{r:0,inner:0,outer:0,pitch:0,blur:0}
}
const geom=m=>rules[m==='hybrid'?'argus':m]
// Positive abscissas and weights of 12-point Gauss–Legendre quadrature.
const abscissa=[.1252334085114689,.3678314989981802,.5873179542866175,.7699026741943047,.9041172563704749,.9815606342467192]
const weights=[.2491470458134028,.2334925365383548,.2031674267230659,.1600783285433462,.1069393259953184,.04717533638651183]
const basisCache=new Map(),kernelCache=new Map()
function remember(cache,key,value,max){
  if(cache.size>=max)cache.delete(cache.keys().next().value)
  cache.set(key,value)
  return value
}
function spaceGrid(ranges){
  let x=0
  const p=[0],segments=[]
  for(const [end,step] of ranges){
    if(end<=x)continue
    const n=Math.ceil((end-x)/step),h=(end-x)/n
    segments.push({x,end,i:p.length-1,n,h})
    for(let j=1;j<=n;j++)p.push(j===n?end:x+j*h)
    x=end
  }
  return {p,segments}
}
function spectralBasis(g,detail=1){
  const key=JSON.stringify([g,detail])
  if(basisCache.has(key))return basisCache.get(key)
  const radial=spaceGrid(g.ranges.map(([r,h])=>[r,h/detail]))
  // Each annular block gets enough frequencies for its own shortest period.
  // A boundary node is evaluated once and shared by its adjacent blocks.
  const bands=radial.segments.map((q,i)=>band(g,detail,radial.p,q.i+(i?1:0),q.i+q.n+1))
  const result={bands,radial,m:radial.p.length}
  return detail===1?remember(basisCache,key,result,3):result
}
function band(g,detail,radii,first,last){
  const R=radii[last-1],m=last-first
  const maxStep=15/((R+g.r+g.outer)*detail),maxK=6.4/g.blur
  const frequencies=[],amplitudes=[],spectra=[],b=[0,0]
  // Finer low-frequency panels resolve distant insulating and saline interfaces.
  let k0=0
  while(k0<maxK){
    const w=Math.min(maxStep, .00004/detail+k0*.6, maxK-k0)
    for(let j=0;j<12;j++){
      const i=j<6?5-j:j-6
      const k=k0+.5*w*(1+(j<6?-1:1)*abscissa[i])
      let src=disk(g.r*k,b)
      if(g.outer>0)src-=(g.outer**2*disk(g.outer*k,b)-g.inner**2*disk(g.inner*k,b))/(g.outer**2-g.inner**2)
      src*=exp(-.5*(g.blur*k)**2)
      frequencies.push(k);amplitudes.push(src*weights[i]*.5*w/TWOPI);spectra.push(src)
    }
    k0+=w
  }
  const k=Float64Array.from(frequencies),n=k.length
  const j0=new Float64Array(m*n),j1=new Float64Array(m*n)
  for(let j=0;j<m;j++){
    const r=radii[first+j],base=j*n
    for(let i=0;i<n;i++){
      bessel(k[i]*r,b)
      j0[base+i]=b[0]
      j1[base+i]=-k[i]*b[1]
    }
  }
  return {k,amplitudes,spectra,j0,j1,n,first,last}
}
function kernel(g,layers,z,sign,detail=1){
  // Use the side facing retinal tissue. A finite stack ends in a homogeneous
  // half-space. Current is defined positive into tissue from the active pole.
  const stack=sign===1?layers.slice():layers.slice().reverse()
  const key=JSON.stringify([g,stack,z,sign,detail])
  if(kernelCache.has(key))return kernelCache.get(key)
  const {bands,m,radial}=spectralBasis(g,detail)
  const n=bands.at(-1).n
  const parts=[]
  for(const layer of stack){
    const end=sign*((sign>0?layer.z1:layer.z0)-z),s=layer.sigma
    if(parts.length && parts.at(-1).s===s)parts.at(-1).end=end
    else parts.push({end,s,A:new Float64Array(n),Q:new Float64Array(n)})
  }
  parts.at(-1).end=Math.max(1200,parts.at(-1).end)
  for(let i=0;i<parts.length;i++){
    const p=parts[i];p.start=i?parts[i-1].end:0;p.span=p.end-p.start
  }
  const ranges=[]
  for(const p of parts){
    const breaks=[[g.blur*6,.6*g.blur],[g.blur*22,1.3*g.blur],[100,2.2],[260,3.5],[450,7],[Infinity,16]]
    let d=p.start
    for(const [limit,h] of breaks){
      const end=Math.min(p.end,limit)
      if(end>d){ranges.push([end,h/detail]);d=end}
    }
  }
  const vertical=spaceGrid(ranges)
  const N=vertical.p.length*m
  const V=new Float64Array(N),Vr=new Float64Array(N),J=new Float64Array(N),Jr=new Float64Array(N)
  const coeff=new Float64Array(n),flux=new Float64Array(n),sigmas=new Float64Array(vertical.p.length)
  let access
  for(const {k,amplitudes,spectra,j0,j1,n,first,last} of bands){
    // Admittance Y = -sigma * dV/dd / (k V). Transfer with decaying
    // exponentials only so high frequencies cannot overflow thin layers.
    access=0  // retain the value from the highest-resolution band
    for(let i=0;i<n;i++){
      const w=k[i]
      let Y=parts.at(-1).s
      for(let l=parts.length-1;l>=0;l--){
        const p=parts[l],a=(p.s-Y)/(p.s+Y)
        p.A[i]=a
        const u=a*exp(-2*w*p.span)
        Y=p.s*(1-u)/(1+u)
      }
      let value=amplitudes[i]/Y
      access+=value*spectra[i]
      for(const p of parts){
        const f=exp(-w*p.span)
        p.Q[i]=value/(1+p.A[i]*f*f)
        value=p.Q[i]*f*(1+p.A[i])
      }
    }
    let ix=0,nk=n
    for(let a=0;a<vertical.p.length;a++){
      const d=vertical.p[a]
      while(ix<parts.length-1 && d>=parts[ix].end-1e-9)ix++
      const p=parts[ix],within=d-p.start
      sigmas[a]=p.s
      while(nk>1 && k[nk-1]*d>23)nk--
      for(let i=0;i<nk;i++){
        const t=p.Q[i]*exp(-k[i]*within),r=p.A[i]*exp(-2*k[i]*(p.span-within))
        coeff[i]=t*(1+r)
        flux[i]=k[i]*p.s*t*(1-r)
      }
      for(let j=first;j<last;j++){
        const row=(j-first)*n,v=a*m+j
        let s0=0,s1=0,s2=0,s3=0
        for(let i=0;i<nk;i++){
          const u=j0[row+i],v=j1[row+i],c=coeff[i],f=flux[i]
          s0+=u*c;s1+=v*c;s2+=u*f;s3+=v*f
        }
        V[v]=s0;Vr[v]=s1;J[v]=s2;Jr[v]=s3
      }
    }
  }
  // Derivatives of the bicubic Hermite interpolant give E = -grad(V).
  // At interfaces normal current, rather than the normal field, is continuous.
  const rs=radial.segments,ds=vertical.segments,rr=radial.p,dd=vertical.p
  const rMax=rr.at(-1),dMax=dd.at(-1)
  function probe(r,d,out){
    if(!(d>=-1e-8 && d<=dMax && r>=0 && r<=rMax)){
      if(out)out[0]=out[1]=out[2]=NaN
      return NaN
    }
    d=Math.max(0,d)
    let h=rs[0],f=ds[0]
    for(let q=1;r>=h.end&&q<rs.length;q++)h=rs[q]
    for(let q=1;d>=f.end-1e-10&&q<ds.length;q++)f=ds[q]
    const ir=h.i+Math.min(h.n-1,Math.max(0,Math.floor((r-h.x)/h.h)))
    const iz=f.i+Math.min(f.n-1,Math.max(0,Math.floor((d-f.x)/f.h)))
    const hr=h.h,hd=f.h,x=(r-rr[ir])/hr,y=(d-dd[iz])/hd
    const k0=iz*m+ir,k1=k0+1,k2=k0+m,k3=k2+1
    const a=(1+2*x)*(1-x)*(1-x),b=hr*x*(1-x)*(1-x),c=1-a,e=hr*x*x*(x-1)
    const ax=6*x*(x-1)/hr,bx=1-4*x+3*x*x,ex=3*x*x-2*x
    const v0=a*V[k0]+b*Vr[k0]+c*V[k1]+e*Vr[k1]
    const v1=a*V[k2]+b*Vr[k2]+c*V[k3]+e*Vr[k3]
    const Y=-1/sigmas[iz]
    const q0=Y*(a*J[k0]+b*Jr[k0]+c*J[k1]+e*Jr[k1])
    const q1=Y*(a*J[k2]+b*Jr[k2]+c*J[k3]+e*Jr[k3])
    const ay=(1+2*y)*(1-y)*(1-y),by=hd*y*(1-y)*(1-y),cy=1-ay,ey=hd*y*y*(y-1)
    const v=ay*v0+by*q0+cy*v1+ey*q1
    if(!out)return v
    out[0]=v
    out[1]=-(ay*(ax*(V[k0]-V[k1])+bx*Vr[k0]+ex*Vr[k1])+cy*(ax*(V[k2]-V[k3])+bx*Vr[k2]+ex*Vr[k3])+
             Y*(by*(ax*(J[k0]-J[k1])+bx*Jr[k0]+ex*Jr[k1])+ey*(ax*(J[k2]-J[k3])+bx*Jr[k2]+ex*Jr[k3])))
    out[2]=-sign*(6*y*(y-1)/hd*(v0-v1)+(1-4*y+3*y*y)*q0+(3*y*y-2*y)*q1)
  }
  const result={probe,access:access*1000,rMax,dMax}
  return detail===1?remember(kernelCache,key,result,5):result
}

// Pulse-generator and independent photovoltaic-pixel models. nF × kΩ / 1000 = ms.
// The source in the annulus equals the negative of the central disk at all times.
function electrical(o,g,K){
  const segments=[],w=o.width,pv=o.mode==='prima',none=o.mode==='opto'
  const info={}
  let first=none?0:-o.current
  const push=(start,end,amp,tau=Infinity)=>{if(end>start)segments.push({start,end,amp,tau})}
  if(pv){
    const Ca=.06*PI*g.r**2,Cr=.06*PI*(g.outer**2-g.inner**2),C=Ca*Cr/(Ca+Cr)
    const Re=K.access,Rs=720,Ip=.5*1800*o.irradiance*.001,clamp=800 // mV, idealized 2-diode limit
    const tau=(Re+Rs)*C/1000,fast=Re*C/1000
    const Ilimit=clamp/Re,Ilinear=Ip*Rs/(Re+Rs)
    first=Math.min(Ilimit,Ilinear)
    let stop=w
    if(Ilinear>=Ilimit)stop=0
    else if(Ip*Rs>clamp)stop=Math.min(w,tau*Math.log(Rs*Ilinear/(Ip*Rs-clamp)))
    const h=exp(-stop/tau),branch=h*exp(-(w-stop)/fast)
    push(0,stop,1,tau);push(stop,w,h,fast)
    const delivered=-tau*Math.expm1(-stop/tau)-h*fast*Math.expm1(-(w-stop)/fast)
    push(w,Infinity,-delivered/tau,tau)
    Object.assign(info,{Ca,Cr,C,Re,Rs,Ip,clamp,tau,fast,stop,endCurrent:branch*first})
  }else if(!none){
    push(0,w,1);push(w,2*w,-1)
  }
  const illuminated=o.mode==='opto'||o.mode==='hybrid'
  const photoPeak=illuminated?(o.mode==='hybrid'?8:w):0
  const peak=pv?0:.99*w
  const edge=Math.max(...segments.map(p=>Number.isFinite(p.end)?p.end:0),photoPeak)
  const duration=Math.ceil(Math.max(edge+35,photoPeak?photoPeak+98:0,pv?w+6*info.tau:0))
  const breakpoints=Array.from(new Set([0,...segments.flatMap(p=>[p.start,p.end]),photoPeak].filter(Number.isFinite))).sort((a,b)=>a-b)
  function scale(t){
    if(t<0||none)return 0
    for(const p of segments)if(t<=p.end)return p.amp*exp(-(t-p.start)/p.tau)
    return 0
  }
  function charge(t){
    let q=0
    for(const p of segments){
      const dt=Math.min(t,p.end)-p.start
      if(dt<=0)break
      q+=p.amp*(p.tau===Infinity?dt:-p.tau*Math.expm1(-dt/p.tau))
    }
    return first*q
  }
  return {first,segments,circuit:info,duration,peak,photoPeak,breakpoints,scale,charge}
}
function convolution(dt,te,tm){
  if(dt<=0)return 0
  if(te===Infinity)return -Math.expm1(-dt/tm)
  const r=1-tm/te
  if(abs(r)<1e-7)return (dt/tm)*exp(-dt/tm)
  return (exp(-dt/te)-exp(-dt/tm))/r
}
// Response of a single RC membrane to the above piecewise exponential current.
function filtered(t,segments,tm){
  let s=0
  for(const p of segments){
    const stop=Math.min(t,p.end),dt=stop-p.start
    if(dt<=0)break
    const v=p.amp*convolution(dt,p.tau,tm)
    s+=stop<t?v*exp(-(t-stop)/tm):v
  }
  return s
}

// Opsin approximation to ChrimsonR-tdTomato whole-cell photocurrents. 595 nm.
// Photon flux in photons/cm²/s. The half-response and Hill slope are hypotheses.
const tauOff=15.8,fluxPerUnit=.1*595e-9/(6.62607015e-34*299792458)
function gate(intensity){
  const ratio=(intensity*fluxPerUnit/2.2e16)**.78
  return [ratio/(1+ratio),tauOff/(1+ratio)]
}
function openFrac(t,w,A,tau){
  if(t<=0||A<=0)return 0
  return -A*Math.expm1(-Math.min(t,w)/tau)*(t<=w?1:exp(-(t-w)/tauOff))
}
function photoFilter(t,w,A,tau,tm){
  if(t<=0||A<=0)return 0
  const d=Math.min(t,w)
  const y=A*(-Math.expm1(-d/tm)-convolution(d,tau,tm))
  return t<=w?y:y*exp(-(t-w)/tm)+openFrac(w,w,A,tau)*convolution(t-w,tauOff,tm)
}
const maxPicoamp=143.6/gate(3e17/fluxPerUnit)[0]
function inPatch(x,y){return x>=175&&x<=445&&y>=-80&&y<=80}
// Signed area inside a disk between the origin and the corner (x,y).
// Integrate min(|y|,sqrt(r²-u²)) in the first quadrant, then reflect.
function diskPrimitive(x,y,r){
  const a=Math.min(abs(x),r),b=Math.min(abs(y),r),s=x*y<0?-1:1
  const t=Math.sqrt(Math.max(0,r*r-b*b))
  if(a<=t)return s*a*b
  const h=Math.sqrt(Math.max(0,r*r-a*a))
  return .5*s*(t*b+a*h+r*r*(Math.asin(a/r)-Math.asin(t/r)))
}
function pixelArea(dx,dy,r){
  const u=abs(dx),v=abs(dy)
  if((u+.5)**2+(v+.5)**2<=r*r)return 1
  if(Math.max(u-.5,0)**2+Math.max(v-.5,0)**2>=r*r)return 0
  return clip(diskPrimitive(u+.5,v+.5,r)-diskPrimitive(u-.5,v+.5,r)
             -diskPrimitive(u+.5,v-.5,r)+diskPrimitive(u-.5,v-.5,r),0,1)
}
function layout(o,g,z,first,sample){
  function pixel(x,y){
    if(!inPatch(x,y))return 0
    const a=+sample(x,y)
    return Number.isFinite(a)?clip(a,0,1):0
  }
  const contacts=[],pv=o.mode==='prima',sup=o.mode==='supra',opt=o.mode==='opto'
  const image=o.pattern==='image',cluster=o.pattern==='cluster'
  if(image&&typeof sample!=='function')throw Error('Expected sample(x,y) for an image')
  function aperture(x,y){
    // Match every 1 µm source pixel. Integrate exact circle-square overlaps
    // at the edge of each pole, including partially covered pixels.
    const R=pv?g.inner:g.r
    const xmin=Math.max(Math.floor(x-R),175),xmax=Math.min(Math.ceil(x+R),445)
    const ymin=Math.max(Math.floor(y-R),-80),ymax=Math.min(Math.ceil(y+R),80)
    let total=0,area=0
    for(let i=xmin;i<xmax;i++)for(let j=ymin;j<ymax;j++){
      const dx=i+.5-x,dy=j+.5-y
      const w=pixelArea(dx,dy,R)-(pv?pixelArea(dx,dy,g.r):0)
      if(w<=0)continue
      total+=w*pixel(i+.5,j+.5);area+=w
    }
    // Outside the image a PV collecting surface is dark. For the larger
    // camera-driven electrical contacts, take a mean of the available image.
    return area?clip(total/(pv?PI*(g.inner**2-g.r**2):area),0,1):0
  }
  if(!opt){
    const hex=pv||sup,N=pv?4:1
    for(let i=-N;i<=N;i++)for(let j=-N;j<=N;j++){
      const dist=hex?Math.max(abs(i),abs(j),abs(i+j)):abs(i)+abs(j)
      if(dist>N)continue
      const x=o.x+g.pitch*(i+(hex?.5*j:0)),y=o.y+g.pitch*j*(hex?SQRT3/2:1)
      if(dist>1 && (x<100||x>520||y< -155||y>155))continue
      const gain=image?aperture(x,y):dist===0||cluster&&dist===1?1:0
      contacts.push({x,y,z,r:g.r,inner:g.inner,outer:g.outer,gain,current:first*gain,dist})
    }
    contacts.sort((a,b)=>a.dist-b.dist)
  }
  const sites=contacts.filter(c=>c.current!==0)
  function light(x,y,depth){
    if(!o.irradiance)return 0
    if(pv){
      if(abs(depth-z)>1e-5)return 0
      for(const a of contacts){
        const dx=abs(x-a.x),dy=abs(y-a.y)
        if(dx<=50 && dx+SQRT3*dy<=100)return a.gain*o.irradiance
      }
      return 0
    }
    // Sum Gaussian spots or use the irradiance image at the tissue surface.
    const D=o.spot**2,r2=(x-o.x)**2+(y-o.y)**2
    let spatial=image?pixel(x,y):exp(-2*r2/D)
    if(cluster)for(const i of [-1,1])spatial+=exp(-2*((x-o.x+i*1.6*o.spot)**2+(y-o.y)**2)/D)
    return clip(spatial,0,1)*o.irradiance*exp(-Math.max(0,depth)*.002)
  }
  return {contacts,sites,light}
}
function medium(o,geo,K,src,pulse){
  const {sites,light}=src,{sign,z:origin}=geo,{peak}=pulse
  const temp=new Float64Array(3)
  function sample(x,y,z,out){
    let mv=0,ex=0,ey=0,ez=0
    const d=(z-origin)*sign
    if(K && d< -1e-8){out[0]=out[1]=out[2]=out[3]=out[4]=NaN;return}
    for(let i=0;i<sites.length;i++){
      const a=sites[i],dx=x-a.x,dy=y-a.y,r=Math.sqrt(dx*dx+dy*dy)
      K.probe(r,d,temp)
      mv+=temp[0]*a.current
      const rad=r>0?temp[1]*a.current/r:0
      ex+=rad*dx;ey+=rad*dy;ez+=temp[2]*a.current
    }
    out[0]=mv*1e3;out[1]=ex*1e6;out[2]=ey*1e6;out[3]=ez*1e6
    out[4]=Math.sqrt(ex*ex+ey*ey+ez*ez)*1e6
  }
  function voltage(x,y,z){
    let sum=0
    const d=(z-origin)*sign
    for(let i=0;i<sites.length;i++){
      const a=sites[i],dx=x-a.x,dy=y-a.y
      sum+=K.probe(Math.sqrt(dx*dx+dy*dy),d,null)*a.current
    }
    return sum*1e3
  }
  const lightEnd=()=>o.mode==='prima'?o.width:pulse.photoPeak
  const top=gate(o.irradiance),buf=new Float64Array(5)
  function wave(t=peak){
    const scale=pulse.scale(t),lightScale=t>=0&&t<=lightEnd()&&o.irradiance?1:0
    const unitCurrent=pulse.first*scale,unitCharge=pulse.charge(t),gain=src.contacts[0]?.gain||0
    return {scale,lightScale,unitCurrent,unitCharge,current:unitCurrent*gain,
      charge:unitCharge*gain,irradiance:o.irradiance*lightScale,
      open:pulse.photoPeak?openFrac(t,pulse.photoPeak,top[0],top[1]):0}
  }
  function point(x,y,z,t=peak){
    const {scale,lightScale}=wave(t)
    sample(x,y,z,buf)
    return {mv:buf[0]*scale,ex:buf[1]*scale,ey:buf[2]*scale,ez:buf[3]*scale,
      E:buf[4]*abs(scale),light:lightScale*light(x,y,z)}
  }
  function plane(x0,x1,y0,y1,nx,ny,fixed,t,xy){
    if(!Number.isInteger(nx)||!Number.isInteger(ny)||nx<1||ny<1)throw Error('Expected positive grid counts.')
    const {scale,lightScale}=wave(t)
    const a=()=>new Float32Array(nx*ny),mv=a(),ex=a(),ey=a(),ez=a(),E=a(),L=a()
    const dx=(x1-x0)/Math.max(1,nx-1),dy=(y1-y0)/Math.max(1,ny-1)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const x=x0+dx*i,v=y0+dy*j,y=xy?v:fixed,z=xy?fixed:v,k=j*nx+i
      sample(x,y,z,buf)
      mv[k]=buf[0]*scale;ex[k]=buf[1]*scale;ey[k]=buf[2]*scale;ez[k]=buf[3]*scale
      E[k]=buf[4]*abs(scale);L[k]=light(x,y,z)*lightScale
    }
    return {mv,ex,ey,ez,E,light:L}
  }
  const grid=(x0,x1,z0,z1,nx,nz,y=0,t=peak)=>plane(x0,x1,z0,z1,nx,nz,y,t,false)
  const gridXY=(x0,x1,y0,y1,nx,ny,z,t=peak)=>plane(x0,x1,y0,y1,nx,ny,z,t,true)
  return {sample,voltage,point,grid,gridXY,wave}
}
const isRGC=t=>t==='onG'||t==='offG'||t==='onP'||t==='offP'
const isBC=t=>t==='onB'||t==='offB'||t==='rodB'
const ineligible=t=>t==='cone'||t==='rod'||t==='muller'||t==='rpe'
function curvature(points,voltage){
  // Sample at comparable arc intervals. Differentiate along the actual path,
  // including bends. Endpoints are excluded from the second-difference test.
  let best=0,pos=0,arc=0,next=0,count=0,prev=0,older=0
  const ds=12
  for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const len=Math.sqrt(x*x+y*y+z*z)
    if(len<=0)continue
    while(next<=arc+len){
      const f=(next-arc)/len
      const now=voltage(a[0]+f*x,a[1]+f*y,a[2]+f*z)
      if(count>=2){
        const v=(now-2*prev+older)*1000/(ds*ds)
        if(abs(v)>abs(best)){best=v;pos=next-ds}
      }
      older=prev;prev=now;next+=ds;count++
    }
    arc+=len
  }
  return [best,pos]
}

// Soma and arbor dipoles are spatially distinct. Positive output is
// depolarization at the ganglion soma or the bipolar presynaptic pole.
function twoPole(cell,sample,mv){
  const rgc=isRGC(cell.type),p=cell.center
  if(!p)return [0,1,0]
  const a=new Float64Array(5)
  sample(p[0],p[1],p[2],a)
  const diff=rgc?a[0]-mv:mv-a[0]
  const length=Math.hypot(p[0]-cell.x,p[1]-cell.y,p[2]-cell.z)
  const r=rgc?.53:.39,ga=1e3*PI*r*r/(1.5*Math.max(1,length))
  const fraction=rgc?(cell.type.endsWith('P')?.18:.49):.44
  const leak=rgc?15:1
  const g1=fraction*leak,g2=(1-fraction)*leak
  const tau0=restTau(cell.type)
  return [diff*ga*g2/(g1*g2+ga*(g1+g2)),tau0/(1+ga*(1/g1+1/g2)),diff]
}
function restTau(k){
  if(isRGC(k))return k.endsWith('P')?100/15:128/15
  return k==='rodB'?14:k==='onB'?9.5:7
}
// A spatial quadrature of the adjoint passive-cable operator. The mode
// projection is calibrated on the packed meshes in reduce.py. Entries in an
// installed table are indexed by the original canonical graph IDs.
const taus=Float64Array.from({length:16},(_,i)=>.0018*(14/.0018)**(i/15))
let table=null
function install(words){
  const bytes=new Uint8Array(words.buffer||words,words.byteOffset||0,words.byteLength)
  const count=bytes.length/40
  if(count!==110922)throw Error('Expected the 110,922-site retinal cable table')
  const ids=new Uint16Array(count),x=new Float32Array(count),y=new Float32Array(count),z=new Float32Array(count)
  const a=new Float32Array(count*16)
  function get(i,j){return bytes[i+2*j*count]+256*bytes[i+(2*j+1)*count]}
  let n=0,last=-1
  for(let i=0;i<count;i++){
    const id=get(i,0)
    if(id<last||id>=9939)throw Error('Invalid cable tag')
    if(last!==id)n++
    last=id;ids[i]=id
    x[i]=get(i,1)*.01-152
    y[i]=get(i,2)*.01-240
    z[i]=get(i,3)*.01-42
    for(let j=0;j<16;j++){
      const q=(get(i,j+4)<<16>>16)/16383
      a[i*16+j]=abs(q)*q
    }
  }
  if(n!==3166)throw Error('Cable population does not match the retina')
  table={count,n,ids,x,y,z,a}
  return {count,n}
}
function project(table,medium,base,n){
  const {count,ids,x,y,z,a}=table
  const coeff=new Float64Array(16*n)
  for(let i=0;i<count;i++){
    const id=ids[i]
    // The cable drive is invariant to adding a uniform extracellular voltage.
    const d=medium.voltage(x[i],y[i],z[i])-base.mv[id]
    for(let j=0;j<16;j++)coeff[id*16+j]+=d*a[i*16+j]
  }
  for(let i=0;i<n;i++){
    let dc=0
    for(let j=0;j<16;j++)dc+=coeff[i*16+j]
    base.drive[i]=dc
  }
  return coeff
}
function cableFilter(coeff,segments){
  const current=new Float64Array(16)
  let time=NaN
  return function(i,t){
    if(time!==t){
      for(let k=0;k<16;k++)current[k]=filtered(t,segments,taus[k])
      time=t
    }
    let v=0
    for(let k=0;k<16;k++)v+=coeff[16*i+k]*current[k]
    return v
  }
}
function responses(graph,o,pulse,src,M,axons){
  const C=graph.cells,n=C.length,f=()=>new Float32Array(n),valid=new Uint8Array(n)
  const base={valid}
  for(const k of ['mv','ex','ey','ez','E','light','drive','af','afArc','delta','tau'])base[k]=f()
  const b=base,buf=new Float64Array(5),A=f(),T=f(),clampI=f(),rest=f(),conductance=f()
  const neural=[],electrical=[],optical=[]
  const {peak,photoPeak}=pulse
  for(let i=0;i<n;i++){
    const c=C[i],t=c.type
    if(ineligible(t)||c.z>B)continue
    const {x,y,z}=c
    M.sample(x,y,z,buf)
    if(!Number.isFinite(buf[0]))continue
    valid[i]=1
    b.mv[i]=buf[0];b.ex[i]=buf[1];b.ey[i]=buf[2];b.ez[i]=buf[3];b.E[i]=buf[4]
    b.light[i]=src.light(x,y,z)
    if(!isRGC(t)&&!isBC(t))continue
    neural.push(i)
    if(src.sites.length){
      const [dv,tau,diff]=twoPole(c,M.sample,buf[0])
      b.drive[i]=dv;b.tau[i]=tau;b.delta[i]=diff
      electrical.push(i)
      if(axons?.[i]?.points){
        const [af,arc]=curvature(axons[i].points,M.voltage)
        b.af[i]=af;b.afArc[i]=arc
      }
    }
    if(photoPeak && (o.target==='rgc'?isRGC(t):isBC(t)) && b.light[i]>0 && o.expression>0){
      const [q,tau]=gate(b.light[i])
      A[i]=q;T[i]=tau;rest[i]=restTau(t)
      clampI[i]=-maxPicoamp*o.expression*(isRGC(t)?1:.1)
      conductance[i]=isRGC(t)?15:1
      optical.push(i)
    }
  }
  const useCable=table&&n===9939
  const electric=useCable&&electrical.length?cableFilter(project(table,M,b,n),pulse.segments):
     (i,t)=>b.drive[i]===0?0:b.drive[i]*filtered(t,pulse.segments,b.tau[i])
  const photo=(i,t)=>clampI[i]*openFrac(t,photoPeak,A[i],T[i])
  const opticalV=(i,t)=>A[i]===0?0:-clampI[i]/conductance[i]*photoFilter(t,photoPeak,A[i],T[i],rest[i])
  function cell(i,t=peak){
    if(!Number.isInteger(i)||!C[i])throw Error('Unknown cell')
    const {scale,lightScale}=M.wave(t)
    const e=electric(i,t),p=opticalV(i,t)
    return {id:i,valid:!!valid[i],mv:b.mv[i]*scale,E:b.E[i]*abs(scale),ex:b.ex[i]*scale,
      ey:b.ey[i]*scale,ez:b.ez[i]*scale,light:b.light[i]*lightScale,af:b.af[i]*scale,afArc:b.afArc[i],
      drive:b.drive[i]*scale,delta:b.delta[i]*scale,dv:e+p,photo:photo(i,t),electric:e,optical:p}
  }
  function frame(t=peak,out=f()){
    out.fill(0)
    for(let j=0;j<electrical.length;j++){const i=electrical[j];out[i]=electric(i,t)}
    for(let j=0;j<optical.length;j++){const i=optical[j];out[i]+=opticalV(i,t)}
    return out
  }
  function drive(t=peak,out=f()){
    const s=pulse.scale(t)
    for(let i=0;i<n;i++)out[i]=b.drive[i]*s
    return out
  }
  function photocurrent(t=peak,out=f()){
    out.fill(0)
    for(let j=0;j<optical.length;j++){const i=optical[j];out[i]=photo(i,t)}
    return out
  }
  return {base,cell,frame,drive,photo:photocurrent,model:useCable?'passive-cable':'two-pole'}
}
function solve(graph,input={},axons=null){
  if(!Array.isArray(graph?.cells))throw Error('Expected retinal graph')
  const options=parse(input),geo=anatomy(options),{z,layers,sign}=geo,g=geom(options.mode)
  const K=z===null?null:kernel(g,layers,z,sign)
  const pulse=electrical(options,g,K),{duration,peak,photoPeak,breakpoints,circuit}=pulse
  const src=layout(options,g,z,pulse.first,input.sample)
  const M=medium(options,geo,K,src,pulse)
  const {point,grid,gridXY,wave}=M
  const cells=responses(graph,options,pulse,src,M,axons)
  return {options,layers,z,sign,pitch:g.pitch,contacts:src.contacts,active:src.sites.length,duration,
    peak,photoPeak,breakpoints,circuit,point,grid,gridXY,wave,phaseCharge:wave(options.width).charge,
    ...cells}
}
const api={defaults,solve,install}
if(typeof module==='object'&&module.exports){
  module.exports=api
  Object.defineProperty(api,'validation',{value:{bessel,kernel,geom,anatomy,gate,filtered,photoFilter,openFrac}})
}else root.RetinaFields=api
})(typeof globalThis!=='undefined'?globalThis:self)
