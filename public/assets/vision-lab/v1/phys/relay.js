// Optical stimulus, direct input labels, axon propagation and perturbation experiment.
// Supports shared entrance integration, continuous movies and perturbation controls.
;(function(root){
'use strict'
const V=root.VisionPhys||require('./engine.js'),Eye=root.EyeOptic||require('../../vision/optics/eye.js')
const sol={stim:'F',cx:0,cy:0,contrast:.8,pupil:3,demand:0,focus:0,mode:'day',color:'white',aperture:true,surround:1,inhibition:1,psfN:128,radius:30,angle:0,frequency:4,period:50}
const sensor=c=>c.type==='cone'||c.type==='rod',rgc=c=>/^(on|off)(P|G)$/.test(c.type),bc=c=>c.type==='onB'||c.type==='offB'
const sum=v=>v.reduce((a,b)=>a+b,0)
function optics(s){s={...sol,...s};return {angle:-3.4,demand:s.demand,focus:s.focus,pupil:s.pupil,wavelength:(s.rgb&&['photo','video'].includes(kind(s))?543:({white:543,green:543,blue:458,red:632.8})[s.color])}}
function graph(g){
 const C=g.cells,ins=C.map(()=>[]),outs=C.map(()=>[]),G=[],P=[],cones=[],map={},rows={},links=C.map(()=>[]),pairs=[]
 for(let e of g.edges){ins[e.post].push(e);outs[e.pre].push(e)}
 for(let c of C){
  if(sensor(c)){P.push(c.id);if(c.type==='cone')cones.push(c.id)}
  if(!rgc(c))continue
  const i=c.id;G.push(i)
  const edges=ins[i].filter(e=>bc(C[e.pre])),total=sum(edges.map(e=>e.weight))
  let list=edges.map(e=>({route:[C[e.pre].parentCone,e.pre,i],weight:e.weight/total})).sort((a,b)=>b.weight-a.weight)
  const center=['x','y'].map(a=>sum(list.map(q=>C[q.route[0]][a]*q.weight)))
  rows[i]={id:i,x:center[0],y:center[1],list}
  for(let l of list)links[l.route[0]].push(l)
 }
 for(let i of cones){
  const a=links[i].find(l=>C[l.route[2]].type==='onG'),b=links[i].find(l=>C[l.route[2]].type==='offG')
  pairs.push([i,a.route[2],b.route[2]])
  links[i].sort((a,b)=>b.weight-a.weight||a.route.at(-1)-b.route.at(-1))
 }
 function rods(i){
  if(links[i].length)return links[i]
  // One representative shortest-displacement path per target. This score does not set physiological weights.
  let agg=new Map()
  for(let a of outs[i])for(let h of outs[a.post])for(let b of outs[h.post])for(let e of outs[b.post]){
   if(!rgc(C[e.post]))continue
   let k=e.post,m=rows[k],route=[i,a.post,h.post,b.post,k],c=C[i]
   let d=Math.hypot(c.x-m.x,c.y-m.y),old=agg.get(k)
   let cost=0
   for(let [f,j] of [[a.post,h.post],[h.post,b.post],[b.post,k]])cost+=Math.hypot(C[f].x-C[j].x,C[f].y-C[j].y)
   if(!old||old.cost>cost)agg.set(k,{route,d,cost})
  }
  return links[i]=Array.from(agg.values()).sort((a,b)=>a.d-b.d)
 }
 return {C,ins,outs,G,P,cones,rows,links,pairs,from:i=>C[i].type==='rod'?rods(i):links[i]}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const step=d=>d<=-.5?0:d>=.5?1:(d+.5)*(d+.5)*(2-2*d)
const kind=s=>({letter:'F',annulus:'ring'})[s.stim??s.stimulus]||(s.stim??s.stimulus??'F')
const dynamic=s=>['video','bar','grating'].includes(kind(s))
function normalize(s={}){
 const o={...sol,...s,stim:kind(s)}
 if(!['spot','F','photo','video','field','ring','reverse','edge','bar','grating'].includes(o.stim))throw Error('Unknown source '+o.stim)
 for(const k of ['cx','cy','radius','contrast','pupil','demand','focus','angle','frequency','period','surround','inhibition']){
   o[k]=Number(o[k]);if(!Number.isFinite(o[k]))throw Error('Expected a finite '+k)
 }
 if(!(o.radius>0&&o.period>0))throw Error('Use a positive radius and period.')
 o.contrast=clamp(o.contrast,-1,1)
 o.rgb=!!o.rgb&&!o.implant&&(o.stim==='photo'||o.stim==='video')
 if(o.rgb)o.color='white'
 if(!['day','dim'].includes(o.mode)||!Object.hasOwn(V.bands,o.color))throw Error('Unknown background or light band.')
 return o
}
function windowFor(s){
 const v=kind(s)==='video'?s.video:null
 return [v?.carry?0:120,v?.openEnd?1200:880]
}
function visible(s,t){
 const [a,b]=windowFor(s)
 return t>=a&&t<b
}
function frameIndex(s,t){
 const v=s.video
 if(!v?.frames?.length)return -1
 const [a,b]=windowFor(s)
 return clamp(Math.floor((t-a)*(v.fps==null?v.frames.length/(b-a):v.fps/1000)),0,v.frames.length-1)
}
function letter(){
 const data=new Uint8Array(270*160)
 for(let y=19;y<141;y++)data.fill(255,y*270+89,y*270+(y<40?181:y>=68&&y<88?163:111))
 return data
}
function picture(raw,info){
 const data=raw?.data??raw
 const width=raw?.width??info?.width??270,height=raw?.height??info?.height??160
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||
  !(data?.length===width*height||data?.length===4*width*height))throw Error('Expected row-major gray or RGBA pixels.')
 const fieldWidth=raw?.fieldWidth??info?.fieldWidth??270,fieldHeight=raw?.fieldHeight??info?.fieldHeight??160
 if(!Number.isFinite(fieldWidth)||!Number.isFinite(fieldHeight)||fieldWidth<=0||fieldHeight<=0)throw Error('Expected a positive image extent.')
 return {width,height,data,fieldWidth,fieldHeight}
}
function videoSettings(o){
 const v=o.video
 if(!Array.isArray(v?.frames)||v.frames.length<1||v.frames.length>100)throw Error('Video requires 1 to 100 frames.')
 if(v.fps!=null&&!(Number.isFinite(v.fps)&&v.fps>0&&v.fps<=240))throw Error('Invalid movie frame rate')
 const [on,off]=windowFor(o),n=v.frames.length,rate=v.fps==null?n/(off-on):v.fps/1000
 const images=v.frames.map(f=>picture(f,v)),{width:w,height:h,fieldWidth:fw,fieldHeight:fh}=images[0]
 if(w*h*n>18000000||images.some(a=>a.width!==w||a.height!==h||a.fieldWidth!==fw||a.fieldHeight!==fh))
   throw Error('Provide equally sized video images at a common scale (prefer 270 × 160).')
 return {images,w,h,fw,fh,n,on,off,rate}
}
// Upright source coordinates in µm. The object x and y axes run right and down
// on screen. Draw the inverted left-eye mosaic at (−x,−y). This is the sole
// horizontal reflection relative to the earlier sectional camera convention.
function stimulus(s){
 const o=normalize(s),f=o.stim==='F',p=o.stim==='photo'
 if(f||p){
   const photo=picture(f?letter():o.photo)
   const get=V.field({stimulus:'photo',contrast:1,photo})
   return (x,y)=>get(o.cx-x,y-o.cy,440)
 }
 if(o.stim==='video'){
   const {images,n,on,rate}=videoSettings(o),cache=[]
   return (x,y,t=440)=>{
      const j=clamp(Math.floor((t-on)*rate),0,n-1)
      const get=cache[j]||(cache[j]=V.field({stimulus:'photo',contrast:1,photo:images[j]}))
      return get(o.cx-x,y-o.cy,440)
   }
 }
 const phi=o.angle*Math.PI/180,c=Math.cos(phi),d=Math.sin(phi)
 const proj=(x,y)=>c*(x-o.cx)+d*(y-o.cy)
 if(o.stim==='field')return ()=>1
 if(o.stim==='edge')return (x,y)=>2*step(proj(x,y))-1
 if(o.stim==='bar')return (x,y,t=440)=>step(o.radius-Math.abs(proj(x,y)+180-360*(clamp(t,120,880)-120)/760))
 if(o.stim==='grating')return (x,y,t=440)=>Math.cos(2*Math.PI*(proj(x,y)/o.period-o.frequency*(clamp(t,120,880)-120)/1000))
 const mask=V.field({stimulus:o.stim==='ring'?'annulus':'spot',contrast:1,cx:o.cx,cy:o.cy,radius:o.radius})
 return o.stim==='reverse'?(x,y,t=440)=>(t>=500?-1:1)*mask(x,y,440):(x,y)=>mask(x,y,440)
}
function samples(radial=3,sectors=8){
 const v=[]
 if(!radial)return [[0,0]]
 if(!Number.isInteger(radial)||radial<1||!Number.isInteger(sectors)||sectors<1||radial*sectors>512)throw Error('Invalid aperture quadrature.')
 for(let i=0;i<radial;i++)for(let j=0;j<sectors;j++){
  let r=Math.sqrt((i+.5)/radial),t=(j+i*.381966)*Math.PI*2/sectors
  v.push([r*Math.cos(t),r*Math.sin(t)])
 }
 return v
}
// Each projected aperture is a sparse linear combination of source pixels. Accumulate
// bilinear weights just once per receptor. Reuse the weights for all supplied frames,
// with zero contrast outside the crop and in the optional masked input disc.
function movieProjector(o,len,n,band){
 const {w,h,fw,fh,images,n:frames,on,off,rate}=videoSettings(o)
 const input=images.map(p=>V.photoPixels(p,band?.channel))
 const projected=band?.out??new Float64Array(frames*len)
 const idx=new Int32Array(w*h),weights=new Float64Array(w*h)
 const xs=w/fw,ys=h/fh,midX=(w-1)/2,midY=(h-1)/2
 let nnz=0
 function add(i,v){
   if(v===0)return
   if(weights[i]===0)idx[nnz++]=i
   weights[i]+=v
 }
 function at(x,y){
   let a=(x-o.cx)*xs+midX,b=(y-o.cy)*ys+midY
   if(a<-.5||b<-.5||a>w-.5||b>h-.5)return
   a=clamp(a,0,w-1);b=clamp(b,0,h-1)
   const u=a|0,v=b|0,hi=Math.min(w-1,u+1),lo=Math.min(h-1,v+1),rx=a-u,ry=b-v
   add(v*w+u,(1-ry)*(1-rx));add(v*w+hi,(1-ry)*rx)
   add(lo*w+u,ry*(1-rx));add(lo*w+hi,ry*rx)
 }
 function finish(i){
   for(let j=0;j<frames;j++){
      const pixels=input[j]
      let a=0
      for(let k=0;k<nnz;k++)a+=weights[idx[k]]*pixels[idx[k]]
      if(band)projected[j*len+i]+=band.coefficient[i]*clamp(a/n,-1,1)
      else projected[j*len+i]=clamp(a/n,-1,1)
   }
   for(let k=0;k<nnz;k++)weights[idx[k]]=0
   nnz=0
 }
 // Held frames are integrated at each receptor step midpoint. Never reset
 // adaptation or spike history between source frames.
 function signal(i,t){
   if(t<on||t>=off)return 0
   return clamp(projected[Math.min(frames-1,Math.floor((t-on)*rate))*len+i],-1,1)
 }
 return {at,finish,signal}
}
// The grating is harmonic. Two Fourier moments suffice for the exact response
// to every phase of the same spatial quadrature.
function gratingProjector(o,len,n){
 const c=Math.cos(o.angle*Math.PI/180),s=Math.sin(o.angle*Math.PI/180),w=2*Math.PI/o.period
 const re=new Float64Array(len),im=new Float64Array(len),freq=2*Math.PI*o.frequency/1000
 let a=0,b=0
 function at(x,y){
   const p=w*(c*(x-o.cx)+s*(y-o.cy))
   a+=Math.cos(p);b+=Math.sin(p)
 }
 function finish(i){re[i]=a/n;im[i]=b/n;a=b=0}
 function signal(i,t){
   if(t<120||t>=880)return 0
   const arg=freq*(t-120)
   return clamp(re[i]*Math.cos(arg)+im[i]*Math.sin(arg),-1,1)
 }
 return {at,finish,signal}
}
// Tabulate the bar edge CDF at 1/8 µm. Each sample contributes to eight
// transition entries and the running total of the samples behind that edge.
function barProjector(o,len,n){
 const c=Math.cos(o.angle*Math.PI/180),s=Math.sin(o.angle*Math.PI/180),r=o.radius
 const table=Array(len),half=Math.ceil(8*(r+181)),small=r<.5
 if(half>100000)throw Error('Bar extends too far beyond the receptor mosaic.')
 const width=2*half+1,acc=new Float64Array(width),tail=new Float64Array(width)
 let lo=width-1,hi=0,total=0
 function at(x,y){
    const z=c*(x-o.cx)+s*(y-o.cy),m=Math.floor(z*8)+half
    const start=Math.min(width-1,Math.max(0,m-(small?8:4)))
    const end=Math.max(0,Math.min(width-1,m+(small?9:5)))
    if(!small){tail[end]++;total++}
    lo=Math.min(lo,start);hi=Math.max(hi,end)
    for(let j=start;j<end;j++)acc[j]+=small?step(r-Math.abs((j-half)/8-z)):step((j-half)/8-z)
 }
 function finish(i){
    if(lo<=hi){
      const values=new Float32Array(hi-lo+1)
      let a=0
      for(let j=lo;j<=hi;j++){
         a+=tail[j];values[j-lo]=(a+acc[j])/n;tail[j]=acc[j]=0
      }
      table[i]={values,offset:half-lo,max:total/n}
    }
    lo=width-1;hi=total=0
 }
 function lookup(q,x){
    const z=x*8+q.offset
    if(z<0)return 0
    if(z>=q.values.length-1)return q.max
    const k=z|0
    return q.values[k]+(q.values[k+1]-q.values[k])*(z-k)
 }
 function signal(i,t){
   const profile=table[i]
   if(!profile||t<120||t>=880)return 0
   const u=360*(t-120)/760-180
   return clamp(small?lookup(profile,u):lookup(profile,u+r)-lookup(profile,u-r),0,1)
 }
 return {at,finish,signal}
}
// An optional *ideal three-line projector*, not a recovery of the scene spectrum.
// Linear R, G and B are equal-radiant-power source primaries. Each subtype
// adapts to its own equal-primary gray. Integrate each color with its own PSF,
// then combine catches before the nonlinear outer-segment equations.
const emitters=['red','green','blue']
function rgbRadiance(g,o,cut){
 const v=o.stim==='photo'?{frames:[o.photo]}:o.video
 if(!v?.frames?.length||v.frames.length>100)throw Error('Provide video frames for RGB projection.')
 const out=new Float64Array(v.frames.length*g.cells.length)
 const weights={}
 for(const key of ['L','M','S','rod']){
   const sensitivity=emitters.map(t=>V.bands[t][key]),norm=sum(sensitivity)
   weights[key]=sensitivity.map(x=>x/norm)
 }
 const bands=emitters.map(color=>{
    const config={...o,rgb:false,stim:'video',video:v,color},opt=optics(config)
    const psf=Eye.psf(opt,o.psfN),eye=Eye.measure(opt)
    return {config,psf,eye,wavelength:opt.wavelength}
 })
 const ref=bands[1],data=[]
 let projection
 for(let channel=0;channel<3;channel++){
    const {config,psf,eye,wavelength}=bands[channel]
    // First-order spatial registration about 3.4 degrees. Keep the green
    // reference fixed, then offset each chromatic centroid and magnification.
    const dx=(eye.chiefArcUm+psf.offsetUm[1])-(ref.eye.chiefArcUm+ref.psf.offsetUm[1])
    const dy=ref.psf.offsetUm[0]-psf.offsetUm[0]
    const sx=eye.umPerDeg/ref.eye.umPerDeg,sy=eye.chiefArcUm/ref.eye.chiefArcUm
    data.push({color:config.color,wavelength,dx,dy,sx,sy,r50:psf.radius50Um,r80:psf.radius80Um})
    const coefficient=new Float64Array(g.cells.length)
    for(const c of g.cells)if(sensor(c))coefficient[c.id]=weights[c.type==='rod'?'rod':c.subtype||'L'][channel]
    const p=singleBand(g,config,cut,{psf,coefficient,out,channel,dx,dy,sx,sy})
    if(channel===1)projection=p
 }
 // Preserve the displayed green ray bundle and radii. The signal closure reads
 // the sum of the three planes. Materialize the central snapshot only after all.
 for(const c of g.cells)if(sensor(c))projection.vals[c.id]=projection.signal(c.id,440)
 const rgb={model:'Ideal equal-power primaries, linear RGB. Spectrum unknown.',weights,bands:data,referenceNm:543}
 if(o.stim==='photo')return {...projection,rgb}
 projection.rgb=rgb
 return projection
}
function radiance(g,s,cut){
 const o=normalize(s)
 return o.rgb?rgbRadiance(g,o,cut):singleBand(g,o,cut)
}
function singleBand(g,o,cut,band){
 const psf=band?.psf||Eye.psf(optics(o),o.psfN)
 const points=psf.spot.map(([z,x])=>[x,-z])
 const a=samples(o.aperture?(o.radial||3):0,o.sectors||8),n=points.length*a.length
 const vals=new Float64Array(g.cells.length),off=g.cells[cut?.id]
 const result={vals,points,r50:psf.radius50Um,r80:psf.radius80Um,n}
 if(o.implant)return result
 if(cut&&(!off||!sensor(off)||!['mask','clamp'].includes(cut.kind)||(cut.kind==='mask'&&!(Number.isFinite(cut.radius)&&cut.radius>0))))throw Error('Choose a valid receptor and intervention.')
 const spatial=({bar:barProjector,grating:gratingProjector,video:movieProjector})[o.stim]
 const projector=spatial?.(o,g.cells.length,n,band),source=projector?null:stimulus(o)
 if(projector)Object.defineProperty(result,'signal',{value:projector.signal})
 const mask=cut?.kind==='mask',threshold=mask?cut.radius**2:0
 for(const c of g.cells){
  if(!sensor(c))continue
  if(cut?.kind==='clamp'&&off===c)continue
  let r=c.innerD/2,w=0
  for(let j=0;j<a.length;j++){
   const x=c.x+a[j][0]*r,y=c.y+a[j][1]*r
   for(let k=0;k<points.length;k++){
     let u=x-points[k][0],v=y-points[k][1]
     if(band){u=(u-band.dx)/band.sx;v=(v-band.dy)/band.sy}
     if(mask&&(u-off.x)**2+(v-off.y)**2<threshold)continue
     if(projector)projector.at(u,v)
     else w+=source(u,v)
   }
  }
  if(projector){projector.finish(c.id);vals[c.id]=projector.signal(c.id,440)}
  else vals[c.id]=w/n
 }
 return result
}
function solve(g,s,cut,initial){
 const o=normalize(s)
 if(o.stim==='video'&&o.video?.carry&&!initial)throw Error('Play a previous open-ended video window before continuing.')
 if(initial&&!(o.stim==='video'&&o.video?.carry))throw Error('Unexpected start state for an independent trial.')
 if(cut&&o.implant)throw Error('Feature removal requires a trial with optical receptor drive.')
 const light=radiance(g,o,cut)
 const trial=V.create(g.cells,g.edges,{stimulus:o.stim==='reverse'?'reverse':'spot',sampled:light.vals,
   contrast:o.contrast,color:o.color,mode:o.mode,surround:o.surround,inhibition:o.inhibition,
   dt:o.dt??1,signal:light.signal,rgb:o.rgb,start:initial,saveState:o.stim==='video'&&o.video?.openEnd,implant:o.implant})
 if(light.rgb)trial.stats.rgb=light.rgb
 if(!trial.options.sampled)throw Error('Missing integrated input')
 return {trial,light}
}
function transfer(g,run){
 const {n,frames,duration,stride,stats,voltages,values,release,spikes,light}=run.trial
 return {n,frames,duration,stride,stats,voltages,values,release,spikes,light,projection:run.light}
}
function completeTrace(trial,tr){
 if(!tr)return tr
 for(const name of ['values','voltages','release','light']){
   if(tr[name]?.length===trial.frames)continue
   const v=new Float32Array(trial.frames)
   for(let f=0;f<trial.frames;f++)v[f]=trial[name][f*trial.n+tr.id]
   tr[name]=v
 }
 return tr
}
function changedInput(c,s,a,b){
 const scale=clamp(s.contrast??sol.contrast,-1,1),ch=V.bands[s.color??'white'][c.type==='cone'?(c.subtype||'L'):'rod']
 const q=v=>Math.fround(ch*(scale*v)),id=c.id
 // The transferred matrices may already be in the UI thread.
 if(a.signal){
    for(let f=0;f<V.frames;f++){
       const t=f*V.stride
       if(Math.abs(q(a.signal(id,t))-q(b.signal(id,t)))>1e-5)return true
    }
    return false
 }
 return Math.abs(q(a.vals[id])-q(b.vals[id]))>1e-5
}
function testCut(g,s,base,cut){
 s=normalize(s)
 let other=solve(g,s,cut,base.trial.options.start),b=other.trial,A=base.trial,counts={},shifts={},receptors=0,changed=0,lost=0,gained=0,timing=0
 for(let c of g.cells){
   let i=c.id
   if(sensor(c)&&changedInput(c,s,base.light,other.light))receptors++
   if(!rgc(c))continue
   const x=A.spikes[i],y=b.spikes[i],delta=x.length-y.length
   counts[i]=delta
   if(delta!==0){changed++;delta>0?lost+=delta:gained-=delta}
   else if(x.length){const shift=Math.max(...x.map((a,j)=>Math.abs(a-y[j])));if(shift>=1){timing++;shifts[i]=shift}}
 }
 return {cut,counts,shifts,receptors,changed,lost,gained,timing,spikes:b.spikes,total:b.stats.spikeCount}
}
function speed(t){return t.endsWith('G')?.56:.68}
const latency=(ax,scale=1)=>ax.lengthUm/(1000*speed(ax.type)*scale)
function pearson(a,b){
 const n=a.length,x=sum(a)/n,y=sum(b)/n
 let aa=0,ab=0,bb=0
 for(let i=0;i<n;i++){const u=a[i]-x,v=b[i]-y;aa+=u*u;ab+=u*v;bb+=v*v}
 return aa&&bb?ab/Math.sqrt(aa*bb):null
}
const count=(v,t=880,start=120)=>{let i=0;for(let x of v)if(x>=start&&x<t)i++;return i}
function score(z,s,tr){
 if(dynamic(s)||s.implant||(s.rgb&&kind(s)==='photo')||kind(s)==='reverse')return null
 const src=stimulus(s),a=z.pairs.map(([i])=>(s.contrast??sol.contrast)*src(z.C[i].x,z.C[i].y)),b=z.pairs.map(([,p,m])=>count(tr.spikes[p])-count(tr.spikes[m]))
 return pearson(a,b)
}
const api={defaults:sol,completeTrace,frameIndex,windowFor,visible,normalize,pulse:V.pulse,graph,solve,transfer,stimulus,radiance,optics,testCut,speed,latency,count,score,sensor,rgc}
if(typeof module!=='undefined'&&module.exports)module.exports=api
root.PathLab=api
})(globalThis)
