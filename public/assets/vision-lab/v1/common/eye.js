/* Human eye optics. Lengths inside this solver are millimeters.
 * Reference surfaces and wavelength indices are in Escudero-Sanz & Navarro (1999),
 * Tables 1–2. Accommodation adapts Navarro et al. (1985) Tables 4–5.
 * See OPTICS.md for assumptions, signs, numerical checks and references.
 */
;(function(root){
'use strict'
const {PI, hypot, sqrt, sin, cos, tan, abs, atan2, min, max, floor, round, exp, log1p} = Math
const TAU=2*PI, RAD=PI/180, END=23.9203, R=12, CX=END-R
const indices=Object.freeze({
   '458':Object.freeze([1.3828,1.3445,1.4292,1.3428]),
   '543':Object.freeze([1.3777,1.3391,1.4222,1.3377]),
   '589.3':Object.freeze([1.376,1.3374,1.42,1.336]),
   '632.8':Object.freeze([1.3747,1.336,1.4183,1.3347])
})
const colors=['#ffc16b','#e5fff3','#5ddaf6']
const clip=(x,a=0,b=1)=>min(b,max(a,x))
const sq=x=>x*x
const lerp=(a,b,f)=>a+(b-a)*f
const sat=(x,a,b)=>clip((x-a)/(b-a))
const smooth=(x,a=0,b=1)=>{let t=sat(x,a,b);return t*t*(3-2*t)}
const value=(x,f,a,b)=>x==null||!Number.isFinite(+x)?f:clip(+x,a,b)
function canonical(opts={}){
   const wavelength=(+opts.wavelength in indices)?+opts.wavelength:543
   const pupil=value(opts.pupil,3,1,7),focus=value(opts.focus,0,0,6),demand=value(opts.demand,0,0,6)
   const angle=value(opts.angle,0,-10,10)
   return {wavelength,pupil,focus,demand,angle}
}
function profile(opts){
   const opt=canonical(opts),A=opt.focus,u=log1p(A)
   const [nc,na,nl,nv]=indices[opt.wavelength]
   const stop=3.60-.05*u,post=7.60+.05*u,n=nl+.00009*A*(10+A)
   const make=(name,x,r,q,index)=>({name,x,r,q,index})
   const surfaces=[
      make('anterior_cornea',0,7.72,-.26,nc),
      make('posterior_cornea',.55,6.5,0,na),
      make('anterior_lens',stop,10.2-1.75*u,-3.1316-.34*u,n),
      make('posterior_lens',post,-6+.2294*u,-1-.125*u,nv),
      make('retina',END,-R,0,nv)
   ]
   return {...opt,surfaces,stop,post,nc,na,nl:n,nv,diam:opt.pupil,VER:opt.demand*.001}
}
function sag(s,h){return s.x+h*h/(s.r*(1+sqrt(max(0,1-(1+s.q)*sq(h/s.r)))))}
const invalid=msg=>{throw new RangeError('EyeOptic • '+msg)}
// Solve the implicit conic exactly, choosing the sheet containing the vertex.
// Spherical and hyperbolic conics, paraboloids and on-axis rays share this path.
function cross(p,d,s){
   const u=p[0]-s.x,v=p[1],w=p[2],h=1+s.q
   const a=h*d[0]*d[0]+d[1]*d[1]+d[2]*d[2]
   const b=(h*u-s.r)*d[0]+v*d[1]+w*d[2]
   const c=u*(h*u-2*s.r)+v*v+w*w
   const disc=b*b-a*c
   if(disc<0)return null
   const denom=-b+(b<0?1:-1)*sqrt(disc)
   const t1=denom?c/denom:0,t2=a?denom/a:Infinity
   const valid=t=>Number.isFinite(t)&&t>=-1e-9&&(s.r-h*(u+t*d[0]))*s.r>0
   let t=valid(t1)?t1:t2
   if(!valid(t))return null
   return [p[0]+t*d[0],p[1]+t*d[1],p[2]+t*d[2]]
}
function unit(x,y,z){const v=1/sqrt(x*x+y*y+z*z);return [x*v,y*v,z*v]}
function normal(p,s){
   const sign=s.r>0?1:-1
   return unit(((p[0]-s.x)*(1+s.q)-s.r)*sign,p[1]*sign,p[2]*sign)
}
function bend(d,p,s,fromN){
   const axis=normal(p,s),ci=-(axis[0]*d[0]+axis[1]*d[1]+axis[2]*d[2])
   const eta=fromN/s.index,t=1-eta*eta*(1-ci*ci)
   if(t<0||ci<=0)return null
   const f=eta*ci-sqrt(t)
   return [eta*d[0]+f*axis[0],eta*d[1]+f*axis[1],eta*d[2]+f*axis[2]]
}
function incident(m,u,v,fieldSlope){
   const dy=m.VER*u-fieldSlope,dz=m.VER*v,d=unit(1,dy,dz)
   // u and v are heights extrapolated in air to the anterior tangent plane x=0.
   return {p:[0,u,v],d}
}
function before(m,u,v,f){
   const s=m.surfaces
   const {p,d}=incident(m,u,v,f)
   const p1=cross(p,d,s[0])
   if(!p1||sq(p1[1])+sq(p1[2])>sq(5.85))return null
   const d1=bend(d,p1,s[0],1),p2=d1&&cross(p1,d1,s[1])
   if(!p2)return null
   const d2=bend(d1,p2,s[1],m.nc)
   if(!d2)return null
   const t=(m.stop-p2[0])/d2[0]
   if(t<=0)return null
   const aperture=[m.stop,p2[1]+t*d2[1],p2[2]+t*d2[2]]
   return {p,d,p1,p2,d1,d2,aperture}
}
function after(m,b){
   const p=b.aperture,s=m.surfaces
   if(sq(p[1])+sq(p[2])>sq(m.diam/2)+1e-9)return null
   const p3=cross(p,b.d2,s[2]),d3=p3&&bend(b.d2,p3,s[2],m.na)
   const p4=d3&&cross(p3,d3,s[3]),d4=p4&&bend(d3,p4,s[3],m.nl)
   const hit=d4&&cross(p4,d4,s[4])
   if(!hit)return null
   return {p3,p4,d3,d4,hit}
}
// Invert the cornea-to-stop map. Every pupil test is performed on the refracted ray.
function shoot(m,y,z,f){
   let u=1.12*y+3.12*f,v=1.12*z
   let p
   for(let k=0;k<16;k++){
      p=before(m,u,v,f)
      if(!p)return null
      const a=y-p.aperture[1],b=z-p.aperture[2]
      if(max(abs(a),abs(b))<1e-11)return p
      u+=1.10*a;v+=1.10*b
   }
   return p&&max(abs(y-p.aperture[1]),abs(z-p.aperture[2]))<1e-10?p:null
}
function arc(p){return R*atan2(p[1],p[0]-CX)}
function paraxial(m){
   const u=1e-5,mm={...m,VER:0},b=before(mm,u,0,0),h=after(mm,b)
   const powerD=-1000*m.nv*h.d4[1]/u
   const x=h.p4[0]-h.p4[1]*h.d4[0]/h.d4[1]
   const t=after(m,before(m,u,0,0))
   return {powerD,posteriorFocusMm:x,axisFocusMm:t.p4[0]-t.p4[1]*t.d4[0]/t.d4[1]}
}
function path(m,angle,b,startX=-8){
   if(!b)return null
   const h=after(m,b),d=b.d,t=startX/d[0]
   const entry=[startX,b.p[1]+t*d[1],b.p[2]+t*d[2]]
   const points=[entry,b.p1,b.p2,b.aperture]
   const media=[1,m.nc,m.na]
   if(h){points.push(h.p3,h.p4,h.hit);media.push(m.na,m.nl,m.nv)}
   const lengths=[0],optical=[0]
   for(let i=1;i<points.length;i++){
      const a=points[i-1],c=points[i],l=hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2])
      lengths.push(lengths[i-1]+l)
      optical.push(optical[i-1]+l*media[i-1])
   }
   const blocked=!h
   return {angle,air:[b.p[1],b.p[2]],points,media,lengths,optical,blocked,
      aperture:b.aperture.slice(1),arcMm:h?arc(h.hit):null}
}
function trace(opts={},u=0,v=0){
   const m=profile(opts)
   return path(m,m.angle,before(m,u,v,tan(m.angle*RAD)))
}
const samples=new Map()
function pupilNodes(n){
   if(samples.has(n))return samples.get(n)
   const a=[[0,0]]
   // Fourfold symmetry cancels on-axis sampling bias in both transverse directions.
   const groups=(n-1)/4
   for(let j=0;j<groups;j++){
      const r=sqrt((j+.5)/groups),angle=(j+.5)*PI*(3-sqrt(5))*.25
      const y=r*cos(angle),z=r*sin(angle)
      a.push([y,z],[-z,y],[-y,-z],[z,-y])
   }
   samples.set(n,a)
   return a
}
function sampleStop(m,angle,n,retain=false){
   const f=tan(RAD*angle),r=m.diam*.5,xyz=[],air=[],pupil=[],directions=[]
   let cx=0,cy=0,cz=0
   for(const [y,z] of pupilNodes(n)){
      const b=shoot(m,r*y,r*z,f)
      if(!b)invalid('Corneal ray could not reach the requested iris point.')
      const h=after(m,b)
      if(!h)invalid('A traced pupil ray missed the optical surface.')
      const hit=h.hit
      xyz.push(hit);cx+=hit[0];cy+=hit[1];cz+=hit[2]
      if(retain){air.push(b.p.slice(1));pupil.push([r*y,r*z]);directions.push(h.d4)}
   }
   cx/=n;cy/=n;cz/=n
   const beta=atan2(cy,cx-CX),s=sin(beta),c=cos(beta)
   const spot=xyz.map(p=>[1000*(p[2]-cz),1000*((p[1]-cy)*c-(p[0]-cx)*s)])
   const radial=spot.map(p=>hypot(p[0],p[1])).sort((a,b)=>a-b)
   const rmsUm=sqrt(radial.reduce((a,b)=>a+b*b,0)/n)
   return {centroidUm:1000*R*beta,rmsUm,spot,radial,
        chiefArcUm:arc(xyz[0])*1000,
        radius80Um:radial[Math.ceil(.8*n)-1],
        ...(retain?{xyz,air,pupil,directions}:{})}
}
const mem=new Map()
function collect(m,opts){
   const res=sampleStop(m,m.angle,641)
   const chief=a=>{
      const b=shoot(m,0,0,tan(a*RAD))
      return after(m,b).hit
   }
   const h=.01,halfAngle=min(3.75,12-abs(m.angle))
   const umPerDeg=1000*(arc(chief(m.angle-h))-arc(chief(m.angle+h)))/(2*h)
   const spanUm=1000*(arc(chief(m.angle-halfAngle))-arc(chief(m.angle+halfAngle)))
   const angles=[m.angle+halfAngle,m.angle,m.angle-halfAngle]
   const groups=angles.map((angle,i)=>{
      const f=tan(angle*RAD),r=m.diam*.5
      let rays=[]
      for(let k=-5;k<=5;k++){
         const b=shoot(m,.989*r*k/5,0,f)
         rays.push(path(m,angle,b))
      }
      // The nearest ghost paths terminate on the iris. They never reach the lens.
      const stops=[]
      for(const sign of [-1,1])for(const off of [.24,.6]){
         const b=shoot(m,sign*(r+off),0,f)
         if(b)stops.push(path(m,angle,b))
      }
      return {angle,color:colors[i],rays,stops,chief:rays[5]}
   })
   const edges=[-1,1].map(t=>shoot(m,t*m.diam*.5,0,tan(m.angle*RAD)).p[1])
   const {spot,rmsUm,radius80Um,centroidUm,chiefArcUm}=res
   return {opts,spot,rmsUm,radius80Um,centroidUm,chiefArcUm,
        umPerDeg,spanUm,halfAngleDeg:halfAngle,pupilAreaMM2:PI*sq(m.diam/2),
        entranceWidthMm:edges[1]-edges[0],...paraxial(m),groups,model:m}
}
function measure(opts={}){
   const opt=canonical(opts),key=Object.values(opt).join('/')
   if(mem.has(key))return mem.get(key)
   const v=collect(profile(opt),opt)
   if(mem.size>=10)mem.delete(mem.keys().next().value)
   mem.set(key,v)
   return v
}
function exportRays(opts={}){
   const m=measure(opts)
   return {lengthUnits:'mm',axes:'X posterior from anterior corneal vertex. Y up. Z transverse.',
      pointKeys:['air','front_cornea','back_cornea','stop','front_lens','back_lens','retina'],
      model:m.model,groups:m.groups}
}
function exportSpot(opts={},n=641){
   const m=profile(opts)
   const count=4*round(value(n,641,5,8193)*.25)+1
   const {radial,...sample}=sampleStop(m,m.angle,count,true)
   return {model:m,...sample}
}
/* Scalar diffraction in direction-cosine space. Optical path at a sampled
 * pupil ray ends on the chief-ray intercept, by a straight vitreous segment
 * from the actual posterior lens sample. Remove piston and constant carrier.
 * All monochromatic calculations use micrometers after evaluating the paths.
 */
function phaseData(m){
   const f=tan(m.angle*RAD),D=m.VER
   const chief=after(m,shoot(m,0,0,f)).hit,beta=arc(chief)/R,s=sin(beta),c=cos(beta)
   function sample(y,z){
      const b=shoot(m,y*m.diam*.5,z*m.diam*.5,f),h=after(m,b)
      const [X,Y,Z]=b.p1
      // Stable finite-object path difference relative to the corneal vertex.
      const incoming=(2*(X-f*Y)+D*(X*X+Y*Y+Z*Z))/(hypot(1+D*X,D*Y-f,D*Z)+hypot(1,f))
      const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const L=dist(h.p4,chief)
      const opl=incoming+m.nc*dist(b.p1,b.p2)+m.na*dist(b.p2,h.p3)+m.nl*dist(h.p3,h.p4)+m.nv*L
      const k=m.nv/L
      const v=(h.p4[1]-chief[1])*c-(h.p4[0]-chief[0])*s
      return [k*h.p4[2],k*v,opl,(y*y+z*z)]
   }
   const [q0,q1,piston]=sample(0,0)
   const raw=[]
   let span=0
   // Reflection in the meridional plane leaves both OPD and stop membership unchanged.
   for(let r=1;r<=12;r++){
      const v=sin(.5*PI*r/12)
      for(let i=0;i<=18;i++){
         const a=PI*i/18,[x,y,p,t]=sample(v*cos(a),v*sin(a))
         const qx=x-q0,qy=y-q1
         span=max(span,hypot(qx,qy))
         raw.push([qx,qy,1000*(p-piston),t])
      }
   }
   return {span,raw,normalized:(y,z)=>{
      const [x,w,p,t]=sample(y,z)
      return [(x-q0)/span,(w-q1)/span,1000*(p-piston),t]
   }}
}
// Smooth scalar residuals are inexpensive to evaluate on an adaptive Fourier grid.
// Fit by orthogonalizing a two-dimensional monomial basis with repeated projection.
function wavefit(m,degree=10){
   const {span,raw,normalized}=phaseData(m)
   raw.push([0,0,0,0])
   const n=raw.length,columns=[],rows=[],basis=[]
   for(let j=0;j<=degree;j+=2)for(let i=0;i<=degree-j;i++)basis.push([j,i])
   const d=basis.length
   for(let k=0;k<d;k++){
      const [j,i]=basis[k]
      const col=Float64Array.from(raw,p=>Math.pow(p[0]/span,j)*Math.pow(p[1]/span,i))
      const coeff=new Float64Array(d)
      coeff[k]=1
      for(let pass=0;pass<2;pass++)for(let l=0;l<k;l++){
         const c=columns[l],r=rows[l]
         let u=0
         for(let t=0;t<n;t++)u+=col[t]*c[t]
         for(let t=0;t<n;t++)col[t]-=u*c[t]
         for(let t=0;t<=l;t++)coeff[t]-=u*r[t]
      }
      let norm=0
      for(let t=0;t<n;t++)norm+=col[t]*col[t]
      norm=1/sqrt(norm)
      for(let t=0;t<n;t++)col[t]*=norm
      for(let t=0;t<=k;t++)coeff[t]*=norm
      columns.push(col);rows.push(coeff)
   }
   const w=new Float64Array(d),a=new Float64Array(d)
   for(let k=0;k<d;k++){
      const col=columns[k],row=rows[k]
      let pw=0,pa=0
      for(let i=0;i<n;i++){pw+=col[i]*raw[i][2];pa+=col[i]*raw[i][3]}
      for(let i=0;i<=k;i++){w[i]+=row[i]*pw;a[i]+=row[i]*pa}
   }
   const horizontal=(y,ww,aa)=>{
      let k=0
      for(let j=0;j<=degree;j+=2){
         let x=0,h=0
         for(let i=degree-j;i>=0;i--){x=x*y+w[k+i];h=h*y+a[k+i]}
         ww[j/2]=x;aa[j/2]=h;k+=degree-j+1
      }
   }
   const dd=1+floor(degree/2),ww=new Float64Array(dd),aa=new Float64Array(dd)
   function at(x,y){
      horizontal(y,ww,aa)
      let q=0,t=0
      for(let i=dd-1;i>=0;i--){q=q*x*x+ww[i];t=t*x*x+aa[i]}
      return [q,t]
   }
   let opdErr=0,stopErr=0
   for(let i=0;i<57;i++){
      const v=sqrt((i+.5)/57),t=2.39996323*i
      const [x,y,q,r]=normalized(v*cos(t),v*sin(t))
      const [u,g]=at(x,y);opdErr=max(opdErr,abs(u-q));stopErr=max(stopErr,abs(g-r))
   }
   return {span,dd,horizontal,at,opdErr,stopErr}
}
function Fourier2(a,b,n){
   const cosines=new Float64Array(n/2),sines=new Float64Array(n/2),order=new Uint32Array(n)
   for(let i=0;i<n/2;i++){cosines[i]=cos(TAU*i/n);sines[i]=-sin(TAU*i/n)}
   for(let i=1,j=0;i<n;i++){
      let bit=n>>1;while(j&bit){j^=bit;bit>>=1}
      j^=bit;order[i]=j
   }
   const re=new Float64Array(n),im=new Float64Array(n)
   function fft(start,step){
      for(let i=0,k=start;i<n;i++,k+=step){const j=order[i];re[j]=a[k];im[j]=b[k]}
      for(let group=2;group<=n;group*=2){
         const half=group>>1,jump=n/group
         for(let i=0;i<n;i+=group)for(let j=i,l=i+half,h=0;j<i+half;j++,l++,h+=jump){
            const u=re[l]*cosines[h]-im[l]*sines[h],v=im[l]*cosines[h]+re[l]*sines[h]
            re[l]=re[j]-u;im[l]=im[j]-v
            re[j]+=u;im[j]+=v
         }
      }
      for(let i=0,k=start;i<n;i++,k+=step){a[k]=re[i];b[k]=im[i]}
   }
   for(let i=0;i<n;i++)fft(i*n,1)
   for(let i=0;i<n;i++)fft(i,n)
}
const angularMaps=new WeakMap()
function waveGrid(opts={},options={}){
   const meas=measure(opts),m=meas.model
   const fit=wavefit(m)
   const waveUm=m.wavelength*.001
   // Field of view must contain the geometrical footprint and diffraction skirt.
   const geoMax=max(...meas.spot.map(([x,y])=>hypot(x,y+meas.centroidUm-meas.chiefArcUm)))
   const halfSize=ceilToEven(max(40,2*fit.span/waveUm*(1.32*geoMax+14)))
   const need=max(256,halfSize*(halfSize<86?5:halfSize<196?4:halfSize<360?3.6:2.4))
   const N=options.N||min(2048,2**Math.ceil(Math.log2(need)))
   const cells=options.cells||min(N/2-4,halfSize)
   if(!Number.isInteger(cells)||cells<4||cells>N/2-3)invalid('Pupil radius requires an integer from 4 to N/2−3 cells.')
   if(cells<halfSize*.99&&!options.ideal)invalid('Diffraction grid would alias this field.')
   if(!Number.isInteger(N)||N<64||N>4096||(N&(N-1)))invalid('FFT size must be a power of two.')
   const dq=fit.span/cells, pitchUm=waveUm/(N*dq), k=TAU/waveUm
   const a=new Float64Array(N*N),b=new Float64Array(N*N),density=new Float32Array(N*N)
   const dd=fit.dd,w=new Float64Array(dd),h=new Float64Array(dd)
   let mass=0,ar=0,ai=0
   for(let i=-cells-2;i<=cells+2;i++){
      const y=i/cells
      fit.horizontal(y,w,h)
      for(let j=-cells-2;j<=cells+2;j++){
         const x=j/cells,q=x*x
         if(q+y*y>1.02)continue
         let path=0,r2=0
         for(let p=dd-1;p>=0;p--){path=path*q+w[p];r2=r2*q+h[p]}
         const amp=clip((1-r2)*.5*cells+.5)
         if(!amp)continue
         const phase=options.ideal?0:path*k
         const u=amp*cos(phase),v=amp*sin(phase)
         mass+=amp;ar+=u;ai+=v
         const idx=((i+N)%N)*N+((j+N)%N)
         a[idx]=u;b[idx]=v
      }
   }
   if(!mass)invalid('Empty pupil.')
   Fourier2(a,b,N)
   let flux=0,peak=0
   for(let i=0;i<N*N;i++){
      const x=a[i]*a[i]+b[i]*b[i]
      flux+=x;peak=max(x,peak)
   }
   const half=N>>1,mask=N-1
   const radial=new Float64Array(N*12)
   let cx=0,cy=0
   for(let i=0;i<N;i++){
      const y=(i+half)&mask
      for(let j=0;j<N;j++){
         const x=(j+half)&mask,p=y*N+x
         const intensity=(a[p]*a[p]+b[p]*b[p])/flux
         density[i*N+j]=intensity
         cx+=(j-half)*intensity;cy+=(i-half)*intensity
      }
   }
   // Encircled energy is measured about the intensity centroid with 12x12 area bins
   // per pixel over the inner region to stabilize small pupils on a discrete lattice.
   const side=12
   for(let i=0;i<N;i++)for(let j=0;j<N;j++){
      const y=i-half-cy,x=j-half-cx,energy=density[i*N+j],r=sqrt(x*x+y*y)
      if(r>20){radial[round(r*side)]+=energy;continue}
      for(let u=0;u<side;u++)for(let v=0;v<side;v++){
         const rr=sqrt(sq(x+(u+.5)/side-.5)+sq(y+(v+.5)/side-.5))
         radial[round(rr*side)]+=energy/(side*side)
      }
   }
   function encircled(q){
      let sum=0
      for(let i=0;i<radial.length;i++){
         if(sum+radial[i]>=q)return max(0,i-.5+(q-sum)/radial[i])/side*pitchUm
         sum+=radial[i]
      }
      return NaN
   }
   const result={size:N,pitchUm,pixels:density,radius50Um:encircled(.5),radius80Um:encircled(.8),
      radius95Um:encircled(.95),chiefEnergy:(ar*ar+ai*ai)/(mass*mass),peakRatio:peak/(mass*mass),
      centroidPx:[half+cx,half+cy],offsetUm:[cx*pitchUm,cy*pitchUm],
      angularRadius:fit.span,steps:cells,maxPhaseErrNm:1000*fit.opdErr,maxStopR2Err:fit.stopErr}
   angularMaps.set(result,{encircled,axial:m.angle===0,samples:new Map()})
   return result
}
function ceilToEven(x){return 2*Math.ceil(x/2)}
const waveCache=new Map()
function gridSamples(grid,n){
   // Equal-energy annuli resolve the PSF core and skirts even with a few dozen
   // quadrature points. Use a meridional reflection for each direction, then
   // balance the small discrete first-moment error before applying to a pattern.
   const {size:N,pitchUm,pixels,centroidPx}=grid
   const [cx,cy]=centroidPx,tables=angularMaps.get(grid)
   if(!tables)invalid('Missing diffraction quadrature.')
   if(tables.samples.has(n))return tables.samples.get(n).map(q=>q.slice())
   const pairs=floor(n/2),out=[]
   let first=0,targetX=0
   const {encircled,axial}=tables
   function density(x,y){
      const i=floor(x),j=floor(y)
      if(i<0||j<0||i>=N-1||j>=N-1)return 0
      const k=j*N+i,v=y-j,u=x-i
      return lerp(lerp(pixels[k],pixels[k+1],u),lerp(pixels[k+N],pixels[k+N+1],u),v)
   }
   const bins=256,weights=new Float64Array(bins)
   for(let j=0;j<pairs;j++){
      const t=(j+.5)/pairs
      const r=encircled(t)
      let q=((j+1)*.6180339887498948)%1
      let share=.5
      if(!axial){
         const a=encircled(t-.31/pairs)/pitchUm,b=r/pitchUm,c=encircled(t+.31/pairs)/pitchUm
         let mass=0,marginal=0
         for(let i=0;i<bins;i++){
            const angle=PI*((i+.5)/bins-.5)
            const x=cos(angle),y=sin(angle)
            const energy=(density(cx+x*a,cy+y*a)+density(cx+x*c,cy+y*c)+2*density(cx+x*b,cy+y*b))
            mass+=energy;marginal+=x*x*energy
            weights[i]=mass
         }
         if(mass>0){
            share=marginal/mass
            let i=0;const goal=mass*q
            while(i<bins-1&&weights[i]<goal)i++
            const lo=i?weights[i-1]:0
            q=(i+(goal-lo)/(weights[i]-lo||1))/bins
         }
      }
      const theta=(q-.5)*PI
      const u=cos(theta)*r,v=sin(theta)*r
      targetX+=2*r*r*share
      out.push([u,v],[-u,v]);first+=v*2
   }
   if(n%2)out.push([0,0])
   // Small in-annulus rotations enforce a centered footprint and approximate
   // the second-moment anisotropy of the intensity on the sampled annuli.
   for(let pass=0;pass<8;pass++){
      let a=0,b=0,c=0
      for(const [u,v] of out){
         const p=u*u;a+=p;b-=2*p*v;c+=4*p*v*v
      }
      const err=a-targetX,det=a*c-b*b
      if(!a||max(abs(first),abs(err))<1e-9)break
      const coupled=n>=10&&det>1e-14*a*c
      const k=coupled?(first*c-err*b)/det:first/a,h=coupled?(err*a-first*b)/det:0
      first=0
      for(let q of out){
         const [u,v]=q,theta=clip(u*(k-2*v*h),-.53,.53)
         const co=cos(theta),si=sin(theta)
         q[0]=u*co+v*si;q[1]=v*co-u*si;first+=q[1]
      }
   }
   if(abs(first)>1e-9)for(const q of out)q[1]-=first/n
   if(tables.samples.size>5)tables.samples.clear()
   tables.samples.set(n,out.map(q=>q.slice()))
   return out
}
function psf(opts={},n=64){
   const opt=canonical(opts),key=Object.values(opt).join('/')
   let grid=waveCache.get(key)
   if(!grid){
      grid=waveGrid(opts)
      if(waveCache.size>=3)waveCache.delete(waveCache.keys().next().value)
      if(grid.size>1024)waveCache.clear()
      waveCache.set(key,grid)
   }
   const count=round(value(n,64,1,4096))
   return {...grid,spot:gridSamples(grid,count)}
}

// The section is illustrative outside the four central optical interfaces.
// World units are mm. Screen coordinates use negative optical Y.
const lc=5.85, ca=sag(profile().surfaces[0],lc), limbus=atan2(lc,ca-CX)
const disc=4.76/R, chord=.073, ora=1.835, CH=0.255
const radlim=hypot(CX-ca,lc)
function outer(t){
   const a=abs(t)
   return R+CH+.996-1.19*smooth(a,.34,1.89)
      -(R+CH+.996-1.19-radlim)*smooth(a,1.68,limbus)
}
function scl(t){return .49+.506*(1-smooth(abs(t),.34,1.62))+.045*smooth(abs(t),2,2.6)}
function coat(t){return .145+.11*(1-smooth(abs(t),.22,1.95))}
function fundus(t){return outer(t)-scl(t)-coat(t)}
function neural(t){
   const a=abs(t)
   return (.31-.195*exp(-sq(a/.043))-.168*smooth(a,.14,1.61))*(1-.82*smooth(a,1.63,ora))
}
function P(t,r){return [CX+r*cos(t),r*sin(t)]}
function speck(seed){
   return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
}
function glide(ctx,x,y,X,Y,stops){
   return colorsOn(ctx.createLinearGradient(x,y,X,Y),stops)
}
function glow(ctx,x,y,r,stops){
   return colorsOn(ctx.createRadialGradient(x,y,0,x,y,r),stops)
}
function colorsOn(g,stops){stops.forEach(([q,v])=>g.addColorStop(q,v));return g}
function pathLine(c,a,col,w,close=false){
   if(!a.length)return
   c.beginPath();c.moveTo(...a[0])
   for(let i=1;i<a.length;i++)c.lineTo(...a[i])
   if(close)c.closePath()
   if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function curve(c,arr,col,w){
   c.beginPath();c.moveTo(...arr[0])
   for(let i=1;i<arr.length;i++){
      const q=arr[i];if(q.length===6)c.bezierCurveTo(...q)
      else if(q.length===4)c.quadraticCurveTo(...q)
      else c.lineTo(...q)
   }
   if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke()}
   else{c.closePath();c.fillStyle=col;c.fill()}
}
function ellipse(c,x,y,a,b,rot,col,w=0){
   c.beginPath();c.ellipse(x,y,a,b,rot,0,TAU)
   if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function glowSpot(c,x,y,r,color){ellipse(c,x,y,r,r,0,glow(c,x,y,r,[[0,color],[1,color.slice(0,7)+'00']]))}
function steps(n,from,to,fn){return Array.from({length:n+1},(_,i)=>fn(lerp(from,to,i/n),i/n))}
function ribbon(c,from,to,num,lo,hi,col){
   const a=steps(num,from,to,lo),b=steps(num,to,from,hi)
   pathLine(c,a.concat(b),col)
}
function surface(x1,x2,y1,y2,r){
   return [x1+(x2-x1)*r,y1+(y2-y1)*r]
}
function boxCanvas(w,h){
   let c
   if(typeof document!=='undefined'){c=document.createElement('canvas');c.width=w;c.height=h}
   else if(typeof OffscreenCanvas!=='undefined')c=new OffscreenCanvas(w,h)
   else invalid('Drawing requires Canvas 2D.')
   const g=c.getContext('2d',{willReadFrequently:true})
   return [c,g]
}
function shape(c,m){
   const f=m.surfaces[0],s=m.surfaces[1]
   c.beginPath();c.moveTo(ca,-lc)
   for(let i=0;i<=180;i++){const y=lc*(2*i/180-1);c.lineTo(sag(f,y),y)}
   for(let i=0;i<=800;i++){const a=limbus*(1-2*i/800);c.lineTo(...P(a,outer(a)))}
   c.closePath()
}
function vitreous(c,m,random){
   c.save()
   shape(c,m);c.clip()
   const gl=glow(c,10.6,-1.3,14,[[0,'#182d39'],[.37,'#1a333f'],[.58,'#233f48'],[.72,'#454347'],[.82,'#633f37'],[.96,'#873720'],[1,'#49261e']])
   c.fillStyle=gl;c.fillRect(-1,-15,30,30)
   // A cutaway also reveals the far inner wall. Suppress these silhouettes
   // against the brighter section margin and the optical bundle.
   const wall=glow(c,21.9,3.6,15,[[0,'#b6522c77'],[.35,'#ae4d2d56'],[.7,'#7f43313a'],[1,'#bf4b2a00']])
   c.fillStyle=wall;c.fillRect(0,-14,28,28)
   function vessel(x,y,h,d,w,sg,j,k){
      if(j>4||w<.006)return
      let px=x,py=y,wd=w
      for(let i=0;i<10;i++){
         h+=(random()-.5)*.46+sg*.065
         const tx=px+cos(h)*d/10,ty=py+sin(h)*d/10
         const col=k?'#162d39b6':'#77231ade'
         curve(c,[[px,py],[(px+tx)*.5+(random()-.5)*.14,(py+ty)*.5+(random()-.5)*.14,tx,ty]],col,wd)
         if((i===2||i===6)&&random()<.91)vessel(tx,ty,h+(i===2?1:-1)*(.3+random()*.56),d*(.36+random()*.43),wd*.57,-sg,j+1,k)
         px=tx;py=ty;wd*=.94
      }
   }
   c.save()
   c.globalAlpha=.57;c.lineCap='round'
   for(let i=0;i<9;i++){
      const [x,y]=P(disc,11.6),a=PI*.48+.355*i
      vessel(x,y,a,8+random()*10,.095+random()*.049,i<4?1:-1,1,i%2)
   }
   c.restore()
   // Fine vitreous striae, light falloff and corneal reflections.
   for(let i=0;i<75;i++){
      let y=(random()-.5)*19,a=random()
      curve(c,[[6.4,y*.49],[8.4,y*.72,13.8+a,y*1.05,21.8-a,y*.89]],i%3?'#d2fbff07':'#99cad709',.008+random()*.025)
   }
   const mist=glow(c,11.5,.2,12,[[0,'#1b3f4c86'],[.5,'#33535c7d'],[.78,'#26434b25'],[.94,'#812f2000'],[1,'#dc6f2352']])
   c.fillStyle=mist;c.fillRect(-1,-14,28,28)
   ellipse(c,14.1,-6.05,6.55,1.72,-.12,'#a8d2dd07')
   curve(c,[[8.9,-6.78],[12.81,-10.1,17.63,-8.66,18.87,-7.05],[16.12,-8.47,11.94,-7.74,8.9,-6.78]],'#b5d8e613')
   curve(c,[[9.16,-7.06],[11.93,-9.12,16.3,-9.16,18.50,-7.27]],'#dcecf514',.057)
   const rim=glow(c,CX,0,12.2,[[0,'#38110c00'],[.74,'#38110c00'],[.86,'#45181433'],[.93,'#280c0a62'],[.98,'#ba603552'],[1,'#a0421e64']])
   c.fillStyle=rim;c.fillRect(1,-13,25,26)
   glowSpot(c,7.63,-5.7,8,'#cbe5e815')
   const lo=glide(c,2,0,9,0,[[0,'#09212bc0'],[.55,'#85542635'],[1,'#ffd58400']])
   c.fillStyle=lo;c.fillRect(-1,-12,10,24)
   c.restore()
}
function band(c,lo,hi,t1,t2,paint,n=356){
   ribbon(c,t1,t2,n,t=>P(t,lo(t)),t=>P(t,hi(t)),paint)
}
function nerve(c,random,pass){
   const ax=disc,base=P(ax,R-.38)
   function center(u){
      return [base[0]+8.43*u+.5*sin(u*2.55),base[1]+3.08*u+.46*sin(u*PI)]
   }
   function at(u,v){
      const [x,y]=center(u),a=atan2(3.08+.46*PI*cos(u*PI),8.43+1.275*cos(u*2.55))
      return [x-v*sin(a),y+v*cos(a)]
   }
   const w=u=>.84+.598*smooth(u,.02,.36)-.24*smooth(u,.36,.92)
   const s=u=>1.72+.82*smooth(u,-.05,.30)-.39*smooth(u,.31,.98)
   function strip(a,b,lo,hi,col){ribbon(c,a,b,64,u=>at(u,lo(u)),u=>at(u,hi(u)),col)}
   function line(a,b,fn,col,r){pathLine(c,steps(60,a,b,u=>at(u,fn(u))),col,r)}
   if(!pass){
      strip(.04,1,u=>-s(u),s,glide(c,28,4.8,26.5,9.2,[[0,'#f2d8aa'],[.14,'#a88965'],[.29,'#746554'],[.75,'#64594b'],[.96,'#c6ab7c'],[1,'#857258']]))
      for(let k of [-1,1]){
         strip(.04,1,u=>k*(w(u)+.14),u=>k*(s(u)-.43),'#18282e')
         for(let i=0;i<40;i++){
            const r=random()*.39,phase=random()*6.28
            line(.08+random()*.08,.93+random()*.07,u=>k*(s(u)-r+.025*sin(12*u+phase)),random()<.6?'#624d3c65':'#ffeed778',.011+random()*.018)
         }
         for(let i=0;i<115;i++){
            const u=random()*.93+.04
            pathLine(c,[at(u,k*(w(u)+.13)),at(u+.014,k*(s(u)-.34))],random()<.6?'#e9bc7749':'#ce9c5545',.011+random()*.012)
         }
         line(.05,1,u=>k*(w(u)+.08),'#815842',.115)
         line(.05,1,u=>k*(s(u)-.015),'#ead0a5bb',.05)
      }
   }
   const end=pass?.30:1
   strip(0,end,u=>-w(u),w,glide(c,27,4.7,26.1,7.3,[[0,'#ce9a65'],[.21,'#edc881'],[.44,'#e4b178'],[.88,'#b2844b'],[1,'#835b3c']]))
   for(let i=0;i<129;i++){
      const d=(random()-.5)*2,z=random()*TAU,v=random()
      line(0,end,u=>w(u)*d+.034*sin(z+17*u),v>.55?'#fee6ad85':v>.19?'#9765357d':'#6638238f',random()*.036+.008)
   }
   for(let k=-1;k<=1;k+=2){
      line(.01,end,u=>.12*k+.056*sin(9*u),'#452f22',.207)
      line(.01,end,u=>.12*k+.056*sin(9*u),k>0?'#ab4232':'#315971',.151)
      line(.01,end,u=>.12*k-.04+.056*sin(9*u),k>0?'#ef8f68':'#7c9dab',.035)
   }
   if(pass){
      for(let i=0;i<24;i++){
         const u=.052+.083*random()
         pathLine(c,steps(18,-.78,.78,v=>at(u+.033*cos(v*1.5),v)),'#e8c28b9b',.015)
      }
      for(let k of [-1,1])for(let i=0;i<34;i++){
         const u=random(),v=.09+u*.746
         const a=P(disc+k*(.06+u*.18),fundus(disc)-.05-u*.22)
         const e=at(.055,v*k)
         curve(c,[e,[e[0]-.54,e[1]-.20,a[0]+k*.32,a[1]-.4,a[0],a[1]]],random()<.5?'#fee0a19b':'#a54d218e',.018)
      }
   }else{
      const [x,y]=center(1),o=.212
      ellipse(c,x,y,.56,s(1),o,'#856548')
      ellipse(c,x+.023,y,.54,s(1)-.13,o,'#e2c8a0')
      ellipse(c,x+.03,y,.44,s(1)-.42,o,'#29373b')
      ellipse(c,x+.046,y,.34,w(1)+.1,o,'#916136')
      for(let i=0;i<76;i++){
         const t=i*2.39996,r=sqrt(i/76)
         ellipse(c,x+.07+.28*r*cos(t)-.24*r*sin(t),y+1.16*r*sin(t)+.05*r*cos(t),.035,.12,o,i%3?'#dcaa62':'#efd19a')
      }
   }
}
function walls(c,random){
   // True optical image positions run along the retinal reference sphere.
   // Wall thickness and surface textures here are explanatory context.
   const high=t=>outer(t),mid=t=>outer(t)-scl(t),low=t=>fundus(t)
   const width=t=>neural(t)
   const outerColor=glide(c,9,-12,16,12,[[0,'#c4ad92'],[.08,'#e5cfb5'],[.24,'#f4e9d4'],[.53,'#d2bca1'],[.81,'#baa38c'],[1,'#736253']])
   band(c,mid,high,-limbus,limbus,outerColor,890)
   for(let i=0;i<670;i++){
      const a=(random()-.5)*2*limbus,b=min(limbus,a+.02+random()*.42),u=random(),ph=random()*TAU
      pathLine(c,steps(14,a,b,(t,j)=>P(t,outer(t)-scl(t)*u+.024*sin(t*15+ph)+.014*sin(t*46-.7*j))),
         random()<.5?'#71412b33':'#fff1d534',.008+random()*.018)
   }
   for(let i=0;i<240;i++){
      const a=(random()-.5)*2*limbus,b=min(limbus,a+.008+random()*.18),ph=random()*6.28
      pathLine(c,steps(8,a,b,t=>P(t,outer(t)-.005+random()*.012)),random()<.65?'#fff3e28b':'#e6d7c982',.028)
   }
   for(let [a,b] of [[-limbus,disc-chord],[disc+chord,limbus]]){
      band(c,low,mid,a,b,'#7c301f')
      band(c,t=>mid(t)-.062,mid,a,b,'#57251f')
      band(c,low,t=>low(t)+.063,a,b,'#bd5c42')
      for(let i=0;i<470;i++){
         const t=a+(b-a)*random()
         const r=low(t)+coat(t)*(.37+.27*random())
         const [x,y]=P(t,r)
         ellipse(c,x,y,.028+random()*.032,.046+random()*.128,t,random()<.5?'#e8905d':'#cc6548')
         ellipse(c,x,y,.015+random()*.018,.05+random()*.069,t,random()<.5?'#821e27':'#401921')
      }
      const aa=max(a,-ora),bb=min(b,ora)
      if(bb>aa){
         const levels=[[0,'#1b1619'],[.11,'#e68d50'],[.23,'#fed286'],[.31,'#a87845'],[.47,'#945745'],[.56,'#d7ab83'],[.68,'#efc167'],[.80,'#e7974c'],[.91,'#ffd493'],[1,'#ffe5b8']]
         band(c,t=>low(t)-width(t),low,aa,bb,'#eca06d')
         for(let i=1;i<levels.length;i++){
            const [f,col]=levels[i],r=levels[i-1][0]
            band(c,t=>low(t)-width(t)*f,t=>low(t)-width(t)*r,aa,bb,col)
         }
         for(let i=0;i<530;i++){
            const t=aa+(bb-aa)*i/529
            pathLine(c,[P(t,low(t)-.015),P(t,low(t)-width(t)*.38)],i%3?'#7d3e247a':'#ffefd888',.013)
         }
         for(let i=0;i<160;i++){
            const t=aa+(bb-aa)*random()
            pathLine(c,steps(8,t,min(bb,t+.035+random()*.07),q=>P(q,low(q)-width(q)*.97)),i%2?'#ffdfbd':'#b15d34',.016)
         }
      }
      band(c,t=>low(t)-.02,t=>low(t)+.018,a,b,'#372022')
   }
}
function cornea(c,m,random){
   const m0=m.surfaces[0],m1=m.surfaces[1]
   const p=(s,y)=>[sag(s,y),y],w=5.28
   const coat=glide(c,0,-lc,0,lc,[[0,'#d8c4a0'],[.083,'#78aba9'],[.24,'#5796a0'],[.53,'#2b6070'],[.8,'#417784'],[.93,'#7bb3b9'],[1,'#d6bd9a']])
   function layer(y,r){
       const t=(abs(y)/lc),z=y*(w/lc),x1=sag(m1,min(abs(y),w))+.036*smooth(abs(y),w,lc)
       return [lerp(sag(m0,y),x1,r),lerp(y,clip(y,-w,w),r)]
   }
   ribbon(c,-lc,lc,222,y=>p(m0,y),y=>layer(y,1),coat)
   for(let j=0;j<40;j++){
       const a=random(),phase=random()*6.28
       pathLine(c,steps(150,-lc,lc,y=>layer(y,a+.022*sin(y*2+phase))),j%3?'#c6ece522':'#15415730',random()*.025+.008)
   }
   pathLine(c,steps(169,-lc,lc,y=>p(m1,clip(y,-w,w))),'#addbd480',.042)
   pathLine(c,steps(185,-lc,lc,y=>p(m0,y)),'#d9fffbde',.068)
   pathLine(c,steps(115,-5.5,-1.3,y=>layer(y,.18)),'#d9fffb88',.057)
   pathLine(c,steps(36,-4.12,-3.05,y=>layer(y,.02)),'#f8fffcee',.12)
   curve(c,[[ca,-lc],...steps(94,-lc,lc,y=>p(m0,y)),[3.15,5.54],[m.stop-.01,-5.36]],glide(c,.01,0,3.55,0,[[0,'#558c8d1d'],[.70,'#44788d20'],[1,'#a1e7ec19']]))
}
function suspension(c,m,random,active=false){
   const aperture=m.diam*.5,s=m.stop
   for(const sign of [-1,1]){
      c.save();c.scale(1,sign)
      if(!active){
      curve(c,[[ca,lc],[2.86,5.4,2.85,5.28,3.15,5.08],[3.83,4.75,4.33,5.25,4.9,5.88],[6.08,7.26,7.33,9.51,9.13,10.4],[8.7,10.97,5.87,9.7,4.04,7.4],[3.36,6.6,2.9,5.94,ca,lc]],glide(c,2.8,5.1,7.2,9.82,[[0,'#b16c4a'],[.31,'#762d28'],[.76,'#421e23'],[1,'#321e20']]))
      for(let j=0;j<93;j++){
         let d=random(),e=random()
         curve(c,[[3.02+.74*e,5.21+d],[4.04+d,5.49+d,5.87,8.95+d,8.46,10.55]],j%3?'#e28a5469':'#4f151986',random()*.033+.011)
      }
      curve(c,[[3.67,5.49],[4.05,5.96,4.44,5.36,5.27,5.68],[5.08,5.92,5.25,6.37,6.04,6.29],[6.05,6.88,6.46,7.12,6.94,7.42],[7.42,8.01,7.41,8.62,8.45,9.76],[6.18,9.55,4.02,6.45,3.67,5.49]],'#411d20')
      for(let i=0;i<12;i++){
         const theta=i/11,q=random()*.1,x=3.77+theta*2.31,y=5.14+.31*theta+2.61*theta*theta
         curve(c,[[x,y+.42],[x-.07,y+.12,x+.035,y+.06,x+.21,y+.02-q],[x+.57,y-.14-q,x+.78,y+.23,x+.35,y+.21],[x+.25,y+.29,x+.26,y+.43,x+.19,y+.6]],i%2?'#602531':'#843633')
         curve(c,[[x+.03,y+.45],[x+.08,y+.17,x+.19,y+.09,x+.39,y+.07],[x+.68,y+.02,x+.51,y+.14,x+.22,y+.15]],'#e48052aa',.031)
      }
      for(let j=0;j<72;j++){
         const k=j/72,u=random(),r=random()
         const xx=4.52+1.80*k,yy=5.14+1.16*k+u*.27
         const aim=4.55+1.46*r
         curve(c,[[xx,yy],[(xx+aim)*.5+.11*k,(yy+4.19)*.5,aim,4.21-.35*abs(r-.46)]],
           j%3?'#f4e3bb77':'#b4e7ed6c',random()*.021+.007)
      }
      c.restore();continue
      }
      const a=aperture
      curve(c,[[3.56,5.49],[s+.29,4.73,s+.19,a+.51,s+.02,a],[s-.26,a,s-.52,a+.42,s-.62,a+.97],[2.75,4.66,3.08,5.49,3.56,5.49]],glide(c,s-.80,0,s+.21,0,[[0,'#448c87'],[.20,'#77ae92'],[.37,'#c59a57'],[.57,'#9d602b'],[.77,'#60361f'],[1,'#372325']]))
      curve(c,[[3.67,5.43],[s+.34,4.38,s+.19,a+.51,s+.02,a]],'#27181f',.109)
      for(let j=0;j<71;j++){
         const u=random(),omega=random()*TAU
         curve(c,[[s-.25*u,a+.032+random()*.39],[s-.58*u,a+.45,2.9+.8*(1-u),4.52+.22*cos(omega),3.08+(1-u)*.67,5.27]],j%3?'#fcbe645c':'#17333579',.011+random()*.029)
      }
      ellipse(c,s-.1,a+.19,.176,.226,.24,'#241922')
      ellipse(c,s-.128,a+.205,.101,.165,.24,'#925b32')
      ellipse(c,ca+.33,lc-.21,.178,.256,.16,'#302025')
      ellipse(c,ca+.33,lc-.21,.098,.175,.16,'#668888')
      c.restore()
   }
}
function lens(c,m,random){
   const front=m.surfaces[2],back=m.surfaces[3],mid=(m.stop+m.post)*.5
   const h=3.91,hmax=4.60-.026*m.focus
   const ax=sag(front,h),bx=sag(back,h),gap=(bx-ax)*.5
   const eq=(ax+bx)*.5
   function cap(t,sign){
      const a=t*PI
      return [eq-gap*cos(a),sign*(h+(hmax-h)*sin(a))]
   }
   const rim=[...steps(164,-h,h,y=>[sag(front,y),y]),...steps(48,0,1,t=>cap(t,1)),...steps(164,h,-h,y=>[sag(back,y),y]),...steps(48,1,0,t=>cap(t,-1))]
   const paint=glide(c,m.stop,-.16,m.post,.23,[[0,'#b6e6e5c5'],[.10,'#87a6a0b3'],[.34,'#bb904b88'],[.68,'#b57838ba'],[.94,'#819faead'],[1,'#d7d5a3a9']])
   glowSpot(c,7.8,.45,4.83,'#00172773')
   c.save()
   pathLine(c,rim,paint);c.clip()
   const k=glide(c,5,-hmax,5,hmax,[[0,'#eadeb1e1'],[.12,'#f7da9263'],[.38,'#fffac839'],[.64,'#e6b46c35'],[.94,'#996c4154'],[1,'#4d5c6696']])
   pathLine(c,rim,k)
   ellipse(c,mid,.10,1.2,2.95,-.047,glow(c,mid,.13,3.1,[[0,'#ffe4a55a'],[.64,'#ffe6a33c'],[1,'#ffefa300']]))
   const rings=rim.filter((_,i)=>i%3===0)
   for(let i=0;i<51;i++){
      let r=.13+.88*sqrt((i+.5)/51),f=random()*6.2
      let k=0
      const a=rings.map(([x,y])=>{
         k++
         return [mid+(x-mid)*Math.pow(r,1.2)+.018*cos(k*.08+f),y*r+.02*sin(k*.062+f)]
      })
      pathLine(c,a,i%3?'#fff5cb4a':'#634e2f39',.009+random()*.017,true)
   }
   for(let i=0;i<58;i++){
      let u=random(),s=i%2?-1:1
      curve(c,[[5.15+u*.43,s*(hmax+.1)],[4.67+u*1.65,s*4.1,3.3+u*3.85,s*.80,3.5+u*3.9,.02]],i%3?'#fff2cf2a':'#3c403629',.015)
   }
   ellipse(c,4.39,-2.47,.186,1.34,.312,'#fffbcd33')
   c.restore()
   pathLine(c,rim,'#fff7c9de',.057,true)
   pathLine(c,steps(96,-3.8,-1.26,y=>[sag(front,y)+.103,y]),'#fcfcd6d9',.054)
   pathLine(c,steps(92,-3.5,-.18,y=>[sag(back,y)-.09,y]),'#fff3bb73',.039)
}
let rendered=null,cachedLens=null,cachedIris=null
function paintedSection(m,targetScale){
   const density=clip(ceilToEven(targetScale*1.35),36,98)
   const key=density
   if(rendered&&rendered.key===key)return rendered
   const [can,c]=boxCanvas(35*density,28*density)
   c.scale(density,density);c.translate(1,14)
   const random=speck(597054)
   c.lineCap='round';c.lineJoin='round'
   nerve(c,random,false)
   vitreous(c,m,random)
   suspension(c,profile(),random)
   cornea(c,profile(),random)
   walls(c,random)
   nerve(c,random,true)
   // Enable subtle subpixel variation in the biological tissue while keeping the
   // coordinate math and labels independent of the display raster.
   const px=c.getImageData(0,0,can.width,can.height),d=px.data
   for(let j=0;j<d.length;j+=4){
      if(!d[j+3])continue
      const delta=(random()+random()-1)*(d[j]>d[j+2]?14:5)
      d[j]+=delta;d[j+1]+=delta;d[j+2]+=delta*.88
   }
   c.putImageData(px,0,0)
   rendered={key,can}
   return rendered
}

function movingSection(c,m,scale){
   const density=clip(ceilToEven(scale*1.20),30,88)
   const lensKey=m.focus+'/'+density,irisKey=lensKey+'/'+m.pupil
   if(!cachedLens||cachedLens.key!==lensKey){
      const [can,g]=boxCanvas(density*11,density*11)
      g.scale(density,density);g.translate(-2,5.5)
      g.lineCap='round';g.lineJoin='round'
      lens(g,m,speck(161803))
      cachedLens={key:lensKey,can}
   }
   if(!cachedIris||cachedIris.key!==irisKey){
      const [can,g]=boxCanvas(density*5,density*12)
      g.scale(density,density);g.translate(-1,6)
      g.lineCap='round';g.lineJoin='round'
      suspension(g,m,speck(314159),true)
      cachedIris={key:irisKey,can}
   }
   c.drawImage(cachedIris.can,1,-6,5,12)
   c.drawImage(cachedLens.can,2,-5.5,11,11)
}

// Figure and animated ray overlay. All ray path coordinates are shared with exportRays().
const ivory='#f4e6d1',paper='#cce1db',aqua='#88cec0'
function label(c,t,x,y,size,al='center',color=paper,mono=false,weight=450){
   c.save()
   c.font=weight+' '+size+'px '+(mono?'Mono,"IBM Plex Mono",monospace':'Plex,Sans,"IBM Plex Sans",sans-serif')
   c.textAlign=al;c.textBaseline='middle';c.fillStyle=color
   c.fillText(t,x,y)
   c.restore()
}
function letter(c,x,y,r,inv){
   c.save()
   c.translate(x,y);c.scale(inv?-r:r,inv?-r:r)
   const paint=glide(c,0,-1,0,1,[[0,colors[0]],[.22,'#ffd59a'],[.5,colors[1]],[.78,'#99e9fd'],[1,colors[2]]])
   pathLine(c,[[-.56,-1],[.77,-1],[.77,-.67],[-.18,-.67],[-.18,-.19],[.60,-.19],[.60,.14],[-.18,.14],[-.18,1],[-.56,1]],paint)
   c.restore()
}
// This large optotype is an inset of the angular target. Apply the transverse
// PSF samples in the local tangent frame, scaled to the chief-ray image height.
let cachedGlyph=null
function invertedGlyph(meas){
   if(cachedGlyph&&cachedGlyph.meas===meas)return cachedGlyph.can

   const N=224,r=.35*N,n=512
   const [can,c]=boxCanvas(N,N)
   const p=psf(meas.opts,n),z=2*r/meas.spanUm,diff=new Float32Array((N+1)*N*4)
   const stops=[[0,255,193,107],[.22,255,213,154],[.50,229,255,243],[.78,153,233,253],[1,93,218,246]]
   function bar(x0,x1,y0,y1,dy){
      x0=clip(x0,0,N);x1=clip(x1,0,N)
      if(x0===x1)return
      let L=floor(x0),R=floor(x1),a=x0-L,b=x1-R
      for(let j=max(0,floor(y0));j<min(N,y1);j++){
         const v=clip(.50+(dy-j-.5)/(2*r))
         const k=v<.22?0:v<.50?1:v<.78?2:3
         const u=stops[k],w=stops[k+1],t=sat(v,u[0],w[0]),f=(min(y1,j+1)-max(y0,j))/n
         const a0=(j*(N+1)+L)*4,b0=(j*(N+1)+R)*4
         for(let z=0;z<4;z++){
            const h=z===3?f:lerp(u[z+1],w[z+1],t)*f
            diff[a0+z]+=(1-a)*h;diff[b0+z]-=(1-b)*h
            if(a)diff[a0+4+z]+=a*h
            if(b)diff[b0+4+z]-=b*h
         }
      }
   }
   for(let [u,v] of p.spot){
      const x=N/2+z*u,y=N/2-z*v
      bar(x+.18*r,x+.56*r,y-r,y+r,y)
      bar(x-.77*r,x+.18*r,y+.67*r,y+r,y)
      bar(x-.6*r,x+.18*r,y-.14*r,y+.19*r,y)
   }
   const pix=c.createImageData(N,N),data=pix.data
   for(let j=0;j<N;j++){
      let red=0,green=0,blue=0,a=0
      for(let i=0;i<N;i++){
         const k=(j*(N+1)+i)*4,d=(j*N+i)*4
         red+=diff[k];green+=diff[k+1];blue+=diff[k+2];a+=diff[k+3]
         if(a<1e-5)continue
         data[d]=red/a;data[d+1]=green/a;data[d+2]=blue/a;data[d+3]=255*a
      }
   }
   c.putImageData(pix,0,0)
   cachedGlyph={meas,can}
   return can
}
function target(c,x,y,r,inv,meas,alpha){
   c.save()
   const f=glow(c,x,y,r,[[0,'#163643'],[.77,'#102630'],[1,'#112933']])
   ellipse(c,x,y,r,r,0,f)
   ellipse(c,x,y,r,r,0,'#46707a',.031)
   for(let j=0;j<48;j++){
      const a=j*TAU/48,d=j%12===0?.155:j%3?.042:.080
      pathLine(c,[[x+cos(a)*(r+.017),y+sin(a)*(r+.017)],[x+cos(a)*(r+.017+d),y+sin(a)*(r+.017+d)]],j%12?'#5e8085':'#c3dfd5',.026)
   }
   if(inv){
      c.save()
      c.globalAlpha=alpha
      c.beginPath();c.arc(x,y,r-.025,0,TAU);c.clip()
      c.drawImage(invertedGlyph(meas),x-r,y-r,2*r,2*r)
      c.restore()
   }else letter(c,x,y,.70*r,false)
   c.restore()
}
function partial(ray,at){
   const a=ray.points,b=ray.optical
   const out=[]
   for(let i=0;i<a.length;i++){
      let [x,y]=a[i]
      if(at<b[i]){
         if(i){
           const u=sat(at,b[i-1],b[i])
           out.push([lerp(a[i-1][0],x,u),-lerp(a[i-1][1],y,u)])
         }
         break
      }
      out.push([x,-y])
   }
   return out
}
function light(c,meas,t,s){
   const groups=meas.groups,order=[1,2,0]
   const maxOpt=max(...groups.flatMap(g=>g.rays.map(p=>p.optical.at(-1))))
   const ds=1/s,q=t*maxOpt
   if(q>0){
      const paths=groups.map(g=>g.rays.map(p=>partial(p,q)))
      c.save()
      c.globalCompositeOperation='lighter'
      for(const k of order){
         const g=groups[k],col=g.color
         const rail=paths[k]
         pathLine(c,rail[0].concat(rail.at(-1).slice().reverse()),col+(k===1?'0a':'14'))
         for(let i of [1,3,5,7,9]){
            pathLine(c,rail[i],col+(k===1?'08':'0e'),.126)
         }
      }
      c.restore()
      for(const k of order){
         const g=groups[k],col=g.color
         const rail=paths[k]
         c.save()
         c.setLineDash([.105,.18])
         for(const ray of g.stops){
            const trail=partial(ray,q)
            pathLine(c,trail,col+(k===1?'59':'4d'),max(.023,.53*ds))
         }
         c.restore()
         for(let i of [0,2,4,6,8,10,5]){
            const chief=i===5
            pathLine(c,rail[i],col+(chief?'f5':k===1?'75':'a1'),max(chief?.061:.035,ds*(chief?1.02:.6)))
            if(q<g.rays[i].optical.at(-1)){
               const [x,y]=rail[i].at(-1)
               glowSpot(c,x,y,.43,col+'87')
               ellipse(c,x,y,.068,.068,0,'#fff9e3')
            }
         }
         if(q>g.chief.optical.at(-1)-.05){
            const [x,y]=rail[5].at(-1)
            glowSpot(c,x,y,.89,col+'d2')
            ellipse(c,x,y,.122,.122,0,'#061c21')
            ellipse(c,x,y,.094,.094,0,col)
         }
      }
   }
}
function draw(ctx,W,H,opts={}){
   const c=ctx,m=measure(opts),model=m.model,T=value(opts.time,1,0,1)
   if(!(W>0&&H>0))return m
   const D=hypot(c.getTransform().a,c.getTransform().b)
   const tall=W/H<1.015
   const s=tall?min(W/39.8,H/47):min(W/50,H/29.4)
   const x0=(W/2)-(tall?13.48:10)*s,y0=H*.499
   const xPos=x=>x0+x*s,yPos=y=>y0+y*s
   const scale=max(min(W/960,H/595),.71)
   const font=min(1.70*s,max(11.0,15.8*scale)),foot=min(1.44*s,max(9,11.8*scale))
   const xLeft=tall?2.3:-11.46,xRight=tall?21.3:31.46
   const yLeft=tall?-17.1:0,yRight=tall?18.6:0
   const radius=tall?3.2:2.68
   c.save()
   c.beginPath();c.rect(0,0,W,H);c.clip()
   c.fillStyle='#0a171e';c.fillRect(0,0,W,H)
   const gl=glow(c,xPos(CX),y0,s*18,[[0,'#23434b'],[.67,'#11292f'],[.85,'#0d1f25a6'],[1,'#0a171e00']])
   c.fillStyle=gl;c.fillRect(0,0,W,H)
   c.save()
   c.translate(x0,y0);c.scale(s,s)
   c.lineJoin='round';c.lineCap='round';c.imageSmoothingEnabled=true
   c.drawImage(paintedSection(model,s*D).can,-1,-14,35,28)
   movingSection(c,model,s*D)
   c.setLineDash([.19,.26])
   pathLine(c,[[tall?-5.1:-8.15,0],[25.7,0]],'#a2c6c058',max(.027,.56/s))
   c.setLineDash([])
   const hit=m.groups[1].chief.points.at(-1)
   const sideA=atan2(yRight+hit[1],xRight-hit[0])
   if(!tall){
      const a=[hit[0]+.36*cos(sideA),-hit[1]+.36*sin(sideA)]
      const b=[xRight-(radius+.26)*cos(sideA),yRight-(radius+.26)*sin(sideA)]
      c.setLineDash([.14,.18])
      pathLine(c,[a,b],'#cadfd4a1',max(.03,.69/s))
      c.setLineDash([])
   }
   if(tall){
      c.save()
      c.beginPath();c.rect(-5.1,-12,36,24);c.clip()
   }
   light(c,m,T,s)
   if(tall)c.restore()
   target(c,xLeft,yLeft,radius,false,m,1)
   target(c,xRight,yRight,radius,true,m,smooth(T,.945,1))
   c.restore()
   function annotation(txt,a,b,d,dir=1,sz=font){
      const aa=[xPos(a[0]),yPos(a[1])],bb=[xPos(b[0]),yPos(b[1])]
      const dd=[xPos(d),bb[1]]
      c.save()
      c.lineJoin='round'
      pathLine(c,[aa,bb,dd],'#bfdfd7aa',max(.75,.97*scale))
      ellipse(c,...aa,max(1.11,1.72*scale),max(1.11,1.72*scale),0,'#ffefcf')
      label(c,txt,dd[0]+.34*dir*s,dd[1],sz,dir===1?'left':'right',ivory)
      c.restore()
   }
   function caption(t,v,x,y,wh){
      if(tall){
         label(c,t,xPos(x+wh*(radius+1.32)),yPos(y)-font*.60,font,wh===1?'left':'right',ivory)
         label(c,v,xPos(x+wh*(radius+1.32)),yPos(y)+font*.70,foot,wh===1?'left':'right',aqua,true)
      }else{
         label(c,t,xPos(x),yPos(y-radius-.93),font,'center',ivory)
         label(c,v,xPos(x),yPos(y+radius+1.06),foot,'center',aqua,true)
      }
   }
   if(opts.labels!==false){
   caption('Object',(m.halfAngleDeg*2).toFixed(1)+'°',xLeft,yLeft,1)
   caption(!tall&&W<510?'Image':'Retinal image',(m.spanUm/1000).toFixed(2)+' mm',xRight,yRight,-1)
   if(tall){
      annotation('Cornea',[sag(model.surfaces[0],4.65),-4.65],[.86,-8.39],.39,-1)
      annotation('Iris',[model.stop-.16,4.15],[1.45,8.8],.43,-1)
      annotation('Lens',[5.45,-3.38],[3.76,-12.03],2.27,-1)
      annotation('Retina',P(-.66,11.73),[22.95,-11.37],23.75,1)
      annotation('Optic nerve',[28,7.07],[25.37,12.85],24.50,-1)
   }else{
      annotation('Cornea',[sag(model.surfaces[0],4.62),-4.62],[-.72,-7.38],-2.6,-1)
      annotation('Iris',[model.stop-.19,4.14],[.85,7.29],-2.6,-1)
      annotation('Lens',[5.42,-3.59],[2.96,-10.25],.8,-1)
      annotation('Retina',P(-.64,fundus(-.64)-neural(-.64)*.51),[23.7,-10.32],25.53)
      annotation('Choroid',P(-.544,fundus(-.544)+coat(-.544)*.47),[24.15,-8.53],25.53)
      annotation('Sclera',P(-.42,outer(-.42)-scl(-.42)*.5),[25.04,-6.75],25.53)
      if(s<13)annotation('Optic nerve',[28.21,7.5],[28.84,12.35],28.03,-1)
      else annotation('Optic nerve',[27.41,6.84],[26.1,10.75],25.53,-1)
      annotation('Zonules',[5.46,4.86],[2.70,10.27],.8,-1)
      label(c,'Vitreous',xPos(13.6),yPos(5.66),font,'center','#d6e0d6')
   }
   }
   if(opts.scaleBar!==false){
      const r=max(.85,scale)
      const a=xPos(tall?-4.75:-13.95),b=a+5*s,y=yPos(tall?20.1:12.65)
      pathLine(c,[[a,y-r*4],[a,y],[b,y],[b,y-r*4]],'#c3d5cc',1.24*r)
      label(c,'5 mm',a+s*2.5,y-11.5*r,foot,'center',paper,true)
   }
   c.restore()
   return m
}
let cachedMap=null
function heatTone(v){
   const q=log1p(max(0,v)*500)/log1p(500)
   return [round(10+245*sq(q)),round(23+224*q),round(30+220*q-90*q*q)]
}
function drawPSF(c,W,H,opts={}){
   const map=psf(opts),n=map.size,v=map.pixels
   if(!cachedMap||cachedMap.v!==v){
      let high=0
      for(const q of v)high=max(q,high)
      const [can,g]=boxCanvas(n,n),px=g.createImageData(n,n),d=px.data
      for(let i=0;i<n*n;i++){
         const rgb=heatTone(v[i]/high)
         const j=4*((n-1-floor(i/n))*n+i%n)
         d[j]=rgb[0];d[j+1]=rgb[1];d[j+2]=rgb[2];d[j+3]=255
      }
      g.putImageData(px,0,0)
      cachedMap={v,can}
   }
   c.save()
   c.beginPath();c.rect(0,0,W,H);c.clip()
   c.fillStyle='#0a171e';c.fillRect(0,0,W,H)
   const span=value(opts.spanUm,max(13,map.radius80Um*4.26),1,3000)
   const k=min(W,H),s=k/span,u=clip(min(W/840,H/560),.8,2.1)
   const tx=15.4*u,foot=12.8*u
   const w=n*map.pitchUm*s,x0=W*.5,y0=H*.49
   const caption=opts.labels!==false&&W>=306&&H>=248
   const [cx,cy]=map.centroidPx
   const field=min(k*.424,(min(cx,cy,n-cx,n-cy)-1)*s*map.pitchUm)
   c.save()
   c.imageSmoothingEnabled=true
   c.beginPath();c.arc(x0,y0,field,0,TAU);c.clip()
   c.drawImage(cachedMap.can,x0-(cx+.5)*s*map.pitchUm,y0-(n-cy-.5)*s*map.pitchUm,w,w)
   c.restore()
   if(caption){
      ellipse(c,x0,y0,field,field,0,'#74afa76e',.86*u)
      for(let j=0;j<96;j++){
         const a=j*TAU/96,r=field+u,b=r+u*(j%24?j%4?1.7:3.9:7.1)
         pathLine(c,[[x0+cos(a)*r,y0+sin(a)*r],[x0+cos(a)*b,y0+sin(a)*b]],j%24?'#6ab5ac63':'#a0cbbecc',.80*u)
      }
   }
   const valid=caption&&s*map.radius80Um<k*.326
   if(valid){
      const compact=W<565||H<315
      for(let [f,r,hue,sign] of [[50,map.radius50Um,'#fdf7cf',-1],[80,map.radius80Um,'#9cf5e8',1]]){
         c.save()
         c.setLineDash([u*4,u*4.5]);c.lineCap='round'
         ellipse(c,x0,y0,s*r,s*r,0,'#051319aa',3.1*u)
         ellipse(c,x0,y0,s*r,s*r,0,hue+'c9',1.08*u)
         c.setLineDash([])
         const phi=sign<0?-PI*.788:.212*PI
         const hitX=x0+cos(phi)*s*r,hitY=y0+sin(phi)*s*r
         const ex=x0+sign*(compact?k*.183:min(W*.5-u*132,max(k*.36,W*.17))),ey=y0+sign*(compact?k*.384:k*.257)
         const side=compact?0:sign*max(.04*k,12)
         pathLine(c,[[hitX,hitY],[ex,ey],[ex+side,ey]],'#06151baf',3.2*u)
         pathLine(c,[[hitX,hitY],[ex,ey],[ex+side,ey]],hue+'ce',u)
         ellipse(c,hitX,hitY,2.65*u,2.65*u,0,hue)
         c.shadowColor='#071015';c.shadowBlur=5
         if(compact){
            label(c,f+'%  '+r.toFixed(2)+' µm',ex,ey+sign*1.24*tx,foot*1.04,'center',hue,true)
         }else{
            const pos=ex+side+sign*u*8,align=sign>0?'left':'right'
            label(c,f+'% of energy',pos,ey-.68*tx,tx,align,hue)
            label(c,'r = '+r.toFixed(2)+' µm',pos,ey+.83*tx,foot,align,ivory,true)
         }
         c.restore()
      }
   }
   if(opts.scaleBar!==false){
      const v=span/4.2,p=Math.pow(10,floor(Math.log10(v))),sz=p*([1,2,5].filter(x=>v>=x*p).at(-1)||1)
      const a=W*.065,y=H*.92
      pathLine(c,[[a,y-u*3.8],[a,y],[a+sz*s,y],[a+sz*s,y-u*3.8]],paper,1.25*u)
      label(c,+sz.toPrecision(2)+' µm',a,y-13*u,foot,'left',ivory,true)
   }
   if(caption&&W>550&&H>340){
      const y=H*.896,x=W*.68,len=W*.25
      const g=c.createLinearGradient(x,y,x+len,y)
      for(let i=0;i<=64;i++)g.addColorStop(i/64,'rgb('+heatTone(Math.pow(10,3*(i/64-1))).join(',')+')')
      c.fillStyle=g;c.fillRect(x,y,len,6*u)
      label(c,'Relative intensity',x,y-1.15*foot,tx*.93,'left',paper)
      for(let i=0;i<4;i++){
         label(c,['0.1%','1%','10%','100%'][i],x+i*len/3,y+1.75*foot,foot*.92,'center',paper,true)
      }
   }
   c.restore()
   return map
}

const api={draw,drawPSF,psf,waveGrid,indices,profile,trace,measure,exportRays,exportSpot}
root.EyeOptic=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)
