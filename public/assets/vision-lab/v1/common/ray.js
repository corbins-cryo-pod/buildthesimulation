/* Left-eye chief-ray registration, arbitrary pupil samples and path accounting.
 * Load after ../optics/eye.js. Distance and index conventions in ray.md.
 */
;(function (root) {
'use strict'
const eye = root.EyeOptic || (typeof require==='function' && require('../optics/eye.js'))
if (!eye) throw Error('Load EyeOptic before RelayRay')
const {sin,cos,tan,atan2,hypot,abs,max,min,PI}=Math
const rad=PI/180, c=.299792458  // mm per ps, exact in vacuum
const checked=(ok,reason)=>{if(!ok)throw new RangeError('RelayRay · '+reason)}
const keypoints=['Air reference','Front cornea','Back cornea','Physical stop','Front lens','Back lens','Retinal image']
const layerNames=['Cornea','Aqueous','Lens','Vitreous']
const cache=new Map()

// Compute the approximate dispersion slope in each medium from the four phase
// indices in the same eye prescription. Keep the tabulated phase index exact.
function dispersion(m){
  const entries=Object.entries(eye.indices)
  const q=entries.map(([lambda])=>(1000/+lambda)**2)
  const mean=q.reduce((a,b)=>a+b,0)/q.length
  const d=q.map(x=>x-mean),ss=d.reduce((s,a)=>s+a*a,0)
  return [m.nc,m.na,m.nl,m.nv].map((n,i)=>{
    const b=entries.reduce((s,[,indices],j)=>s+d[j]*indices[i],0)/ss
    return n+2*b*(1000/m.wavelength)**2
  })
}

// Existing solver takes coordinates of the ray in air, extrapolated to X = 0.
// A physical-stop sample must be aimed through both corneal surfaces.
function aim(m,ecc,y=0,z=0){
  const opt={...m,angle:-ecc}
  let u=1.12*y-3.12*tan(ecc*rad),v=1.12*z
  for(let j=0;j<24;j++){
    const ray=eye.trace(opt,u,v)
    checked(ray,'missed anterior cornea')
    const a=y-ray.aperture[0],b=z-ray.aperture[1]
    if(max(abs(a),abs(b))<3e-12){
      checked(!ray.blocked,'iris blocked requested ray')
      return ray
    }
    u+=1.10*a;v+=1.10*b
  }
  throw Error('RelayRay · cannot aim through stop')
}
function frame(options){
  const o=options||{}
  const key=[o.wavelength,o.demand,o.focus,o.pupil,o.nominal===true].join('/')
  if(cache.has(key))return cache.get(key)
  const model=eye.profile({...o,angle:-3.4}),retina=model.surfaces[4]
  const R=-retina.r*1000,axis=retina.x+retina.r
  const ref=aim(model,3.4).arcMm*1000
  const center=o.nominal===true?1000:ref
  // Invert the radial, rotationally invariant chief-ray map. Interpolate
  // eccentricity / distance as a smooth function of squared distance.
  const refAngles=[.10,1.6,3.4,4.7,6.25,7.9,9.98]
  const nodes=refAngles.map(a=>{
    const r=1000*aim(model,a).arcMm
    return {x:r*r,y:a/r}
  })
  for(const p of nodes){
    for(const t of nodes) if(t!==p)p.y/=p.x-t.x
  }
  function lookup(distance){
    let v=0
    for(const p of nodes){
      let term=p.y
      for(const t of nodes)if(t!==p)term*=distance*distance-t.x
      v+=term
    }
    return distance*v
  }
  const f={model,R,axis,ref,center,lookup,group:dispersion(model)}
  if(cache.size>=16)cache.clear()
  cache.set(key,f)
  return f
}
function locate(f,x,y){
  checked(Number.isFinite(x)&&Number.isFinite(y),'expected finite receptor coordinates in µm')
  const a=(x+f.center)/f.R,b=y/f.R
  const Y=sin(a)*cos(b),Z=-sin(b),w=hypot(Y,Z)
  const meridian=w?[Y/w,Z/w]:[1,0]
  const arcUm=f.R*atan2(w,cos(a)*cos(b)),ecc=f.lookup(arcUm)
  checked(arcUm<2750&&ecc<=9.98,'target outside near-axis interpolation range')
  const right=tan(ecc*rad)*meridian[0],up=tan(ecc*rad)*meridian[1]
  return {x,y,azimuthDeg:atan2(right,1)/rad,elevationDeg:atan2(up,hypot(1,right))/rad,
    eccentricityDeg:ecc,centerUm:f.center,centerAt3_4Um:f.ref,arcUm,meridian}
}
function field(options,x=0,y=0){return locate(frame(options),x,y)}
function patch(f,[X,Y,Z]){
  return [atan2(Y,X-f.axis)*f.R-f.center,-atan2(Z,hypot(Y,X-f.axis))*f.R]
}
function sampleRay(f,p,pupil){
  const m=f.model,[a,b]=p.meridian,[x,y]=pupil,r=m.pupil/2
  checked(Number.isFinite(x)&&Number.isFinite(y)&&hypot(x,y)<=1+1e-12,'use pupil fractions inside unit disk')
  const ray=aim(m,p.eccentricityDeg,r*(x*a-y*b),r*(-x*b-y*a))
  const points=ray.points.map(([X,Y,Z])=>[X,a*Y-b*Z,b*Y+a*Z])
  const hitUm=patch(f,points[6])
  const missUm=hypot(hitUm[0]-p.x,hitUm[1]-p.y)
  const lengths=[0],optical=[0],phasePs=[0],transitPs=[0]
  // lengths and times arrays start at the *cornea*. Air reference is omitted.
  for(let i=1;i<=5;i++){
    const d=ray.lengths[i+1]-ray.lengths[i],g=i<=2?i-1:i-2
    lengths.push(lengths.at(-1)+d)
    optical.push(optical.at(-1)+d*ray.media[i])
    phasePs.push(optical.at(-1)/c)
    transitPs.push(transitPs.at(-1)+d*f.group[g]/c)
  }
  const segments=[1,3,4,5].map((to,j)=>{
    const from=[0,1,3,4][j],mm=lengths[to]-lengths[from]
    const n=ray.media[to],oplMm=n*mm,ng=f.group[j]
    return {name:layerNames[j],n,ng,mm,oplMm,ps:oplMm/c,groupPs:ng*mm/c}
  })
  // Refraction angles relative to the local forward normal, independent of
  // the tilt of the surface or the choice of meridional plane.
  const vec=(d,e)=>d.map((v,i)=>v-e[i])
  const angle=([u,v,w],[a,b,d])=>atan2(hypot(v*d-w*b,w*a-u*d,u*b-v*a),u*a+v*b+w*d)/rad
  const interfaces=[1,2,4,5].map((k,j)=>{
    const s=m.surfaces[j],[X,Y,Z]=points[k],sign=Math.sign(s.r)
    const normal=[sign*(s.r-(1+s.q)*(X-s.x)),-sign*Y,-sign*Z]
    const prev=[0,1,2,4][j],next=[2,4,5,6][j]
    const incidenceDeg=angle(vec(points[k],points[prev]),normal)
    const refractionDeg=angle(vec(points[next],points[k]),normal)
    return {name:keypoints[k],point:k,n1:ray.media[k-1],n2:ray.media[k],incidenceDeg,refractionDeg}
  })
  return {pupil:[x,y],points,segments,interfaces,mm:lengths.at(-1),oplMm:optical.at(-1),
    ps:phasePs.at(-1),groupPs:transitPs.at(-1),hitUm,missUm,
    cumulative:{mm:lengths,oplMm:optical,ps:phasePs,groupPs:transitPs}}
}
function trace(options,x=0,y=0,pupil=[0,0]){
  const f=frame(options),p=locate(f,x,y)
  const chief=sampleRay(f,p,[0,0])
  checked(chief.missUm<1e-5,'inverse map failed chief-ray closure')
  const rays=[chief]
  for(let ring=0;ring<2;ring++){
    for(let i=0;i<8;i++){
      const t=(i+ring*.5)*PI/4,r=ring ? .96 : .55
      rays.push(sampleRay(f,p,[r*cos(t),r*sin(t)]))
    }
  }
  const sample=sampleRay(f,p,pupil)
  return {...p,chief,sample,rays,model:f.model,pointKeys:keypoints}
}
// For an independently specified visual field point, forward trace to the
// retinal image. The returned x and y describe the chief hit.
function project(options,azimuthDeg,elevationDeg,pupil=[0,0]){
  const f=frame(options)
  const az=azimuthDeg*rad,el=elevationDeg*rad
  const Y=sin(az)*cos(el),Z=sin(el),w=hypot(Y,Z)
  const eccentricityDeg=atan2(w,cos(az)*cos(el))/rad
  checked(eccentricityDeg<=9.98,'field point outside near-axis range')
  const meridian=w?[Y/w,Z/w]:[1,0]
  const p={azimuthDeg,elevationDeg,eccentricityDeg,meridian,x:0,y:0}
  const chief=sampleRay(f,p,[0,0])
  ;[p.x,p.y]=chief.hitUm
  chief.missUm=0
  return {...p,chief,sample:sampleRay(f,p,pupil),centerUm:f.center}
}
const api={field,trace,project}
root.RelayRay=api
if(typeof module!=='undefined'&&module.exports)module.exports=api
})(globalThis)
