// Human Retina · graded signals and ganglion-cell firing. See METHODS.md.
// Physical inputs in µm, ms and expected photoisomerizations per receptor per second.
// Pure JS, no DOM or network. No membrane parameters are fitted to the reconstructed cells.
;(function (root) {
 'use strict'
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
 const soft=x=>x/Math.sqrt(1+x*x)
 const duration=1200, stride=4, frames=duration/stride+1, onset=120, offset=880
 const times=Float64Array.from({length:frames},(_,k)=>k*stride)
 const types=['cone','rod','horizontal','onB','offB','rodB','aii','onA','offA','onG','offG','onP','offP','muller','rpe']
 const stimuli=['spot','field','edge','bar','grating','reverse','annulus','photo']
 // Stockman–Sharpe 2-degree energy fundamentals plus the CIE scotopic function.
 // Red 632.8 nm (linear interpolation), green 543 nm, blue 458 nm.
 // The modeled cone classes have equal catches in the white background.
 const bands={
    white:{L:1,M:1,S:1,rod:1},
    red:{L:.3587098,M:.05161336,S:0,rod:.0026668},
    green:{L:.906669,M:.999982,S:.00383286,rod:.599},
    blue:{L:.0602409,M:.107814,S:.81086,rod:.546}
 }
 const defaults={stimulus:'spot',contrast:.8,cx:0,cy:0,radius:30,angle:0,period:50,frequency:4,color:'white',mode:'day',surround:1,inhibition:1,psf:null}
 function options(input){
    const o=Object.assign({},defaults,input||{})
    for(const k of ['cx','cy','angle','radius','frequency','contrast','period','surround','inhibition']){
       o[k]=Number(o[k])
       if(!Number.isFinite(o[k]))throw Error('Expected a finite value for '+k)
    }
    if(!(o.radius>0&&o.period>0))throw Error('Radius and period must be positive.')
    o.contrast=clamp(o.contrast,-1,1)
    o.surround=clamp(o.surround,0,1)
    o.inhibition=clamp(o.inhibition,0,1)
    if(!stimuli.includes(o.stimulus))throw Error('Unknown stimulus '+o.stimulus)
    if(!Object.hasOwn(bands,o.color))throw Error('Unknown light color '+o.color)
    if(!['day','dim'].includes(o.mode))throw Error('Mode must be day or dim.')
    if(o.psf?.length){
       o.psf=Array.from(o.psf,q=>{
          if(!Number.isFinite(q[0])||!Number.isFinite(q[1]))throw Error('Invalid optical point offset')
          return [+q[0],+q[1]]
       })
    }else o.psf=null
    // Equal-energy class contrast is a convention. Area ratio from Chen et al.
    o.coneBackground=o.mode==='day'?10000:7.4
    o.rodBackground=o.coneBackground/.37
    return o
 }
 function photoPixels(photo,primary){
    const {width:w,height:h,data}=photo||{}
    if(!(w>0&&h>0&&Number.isInteger(w)&&Number.isInteger(h)&&(data?.length===w*h||data?.length===4*w*h)))throw Error('Photo requires width, height, and gray or RGBA data.')
    const sRGB=v=>(v/=255)<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)
    const luma=new Float32Array(w*h)
    if(data.length===w*h){
       const s=data instanceof Uint8Array||data instanceof Uint8ClampedArray?1/255:1
       for(let j=0;j<luma.length;j++)luma[j]=clamp(2*data[j]*s-1,-1,1)
    }else{
       const lut=Float32Array.from({length:256},(_,i)=>sRGB(i))
       for(let j=0;j<luma.length;j++){
          const a=4*j,Y=primary!=null?lut[data[a+primary]]:.2126*lut[data[a]]+.7152*lut[data[a+1]]+.0722*lut[data[a+2]]
          luma[j]=(2*Y-1)*data[a+3]/255
       }
    }
    return luma
 }
 function photoSampler(photo){
    const luma=photoPixels(photo),{width:w,height:h}=photo
    const fw=photo.fieldWidth||Math.max(270,160*w/h),fh=photo.fieldHeight||fw*h/w
    const sx=(photo.retinal?1:-1)*w/fw,sy=(photo.retinal?-1:1)*h/fh
    return function(x,y){
       const a=sx*x+(w-1)/2,b=sy*y+(h-1)/2
       if(a<-.5||b<-.5||a>w-.5||b>h-.5)return 0
       const u=clamp(a,0,w-1),v=clamp(b,0,h-1)
       const i=Math.floor(u),j=Math.floor(v),m=Math.min(i+1,w-1),n=Math.min(j+1,h-1)
       const f=u-i,g=v-j
       return (1-g)*((1-f)*luma[j*w+i]+f*luma[j*w+m])+g*((1-f)*luma[n*w+i]+f*luma[n*w+m])
    }
 }
 function optics(o){
    const rad=o.angle*Math.PI/180,X=Math.cos(rad),Y=Math.sin(rad)
    const p=o.psf||[[0,0]],r=o.radius,s=o.stimulus,phot=s==='photo'?photoSampler(o.photo):null
    const w=2*Math.PI/o.period,wt=2*Math.PI*o.frequency/1000,contrast=o.contrast
    const phase=p.map(q=>X*q[0]+Y*q[1])
    let ac=0,as=0
    if(s==='grating'){
       for(const d of phase){ac+=Math.cos(w*d);as+=Math.sin(w*d)}
       ac/=p.length;as/=p.length
    }
    // A smooth one-micrometre transition keeps finite-sampling boundaries well defined.
    const step=d=>d<=-.5?0:d>=.5?1:(d+.5)*(d+.5)*(2-2*d)
    let bar
    if(s==='bar'){
       const span=phase.reduce((x,y)=>Math.max(x,Math.abs(y)),0)+r+1
       const m=Math.ceil(8*span)
       if(m>100000)throw Error('Bar or blur extends too far beyond the retinal patch.')
       const table=new Float32Array(2*m+1)
       for(let j=0;j<table.length;j++){
          let sum=0
          for(let k=0;k<phase.length;k++)sum+=step(r-Math.abs((j-m)/8-phase[k]))
          table[j]=sum/phase.length
       }
       bar=d=>{
          let j=d*8+m
          if(j<=0||j>=2*m)return 0
          let a=j|0
          return table[a]+(table[a+1]-table[a])*(j-a)
       }
    }
    function spatial(x,y){
       x-=o.cx;y-=o.cy
       if(s==='field')return 1
       if(s==='bar'||s==='grating')return X*x+Y*y
       let sum=0
       for(let k=0;k<p.length;k++){
          const a=x-p[k][0],b=y-p[k][1]
          if(s==='edge')sum+=2*step(X*a+Y*b)-1
          else if(phot)sum+=phot(a,b)
          else{
             const d=Math.sqrt(a*a+b*b)
             sum+=s==='annulus'?step(2*r-d)-step(r-d):step(r-d)
          }
       }
       return sum/p.length
    }
    function value(param,t){
       if(t<onset||t>=offset)return 0
       if(s==='bar')return contrast*bar(param+180-360*(t-onset)/(offset-onset))
       if(s==='grating'){
          const a=w*param-wt*(t-onset)
          return contrast*(ac*Math.cos(a)+as*Math.sin(a))
       }
       return contrast*param*(s==='reverse'&&t>=500?-1:1)
    }
    return {spatial,value,sample:(x,y,t)=>value(spatial(x,y),t)}
 }
 function field(o){return optics(options(o)).sample}
 function sample(x,y,t,o){return field(o)(x,y,t)}

 // Equations 1–6 and Table 1 of Chen et al. 2024, with equilibrium enforced.
 // Positive inward current in the integrator, negative current in exported traces.
 const rates={
    cone:{sigma:22,eta:2000,gamma:10,beta:9,gd:31,tau:8},
    rod:{sigma:7.07,eta:2.53,gamma:4.2,beta:25,gd:14,tau:18}
 }
 function photoConstants(name,background,dt){
    const {sigma,eta,gamma,beta,gd,tau}=rates[name]
    const id=.01*gd**3,smax=17*gd*eta/sigma,R=gamma*background/sigma,P=(R+eta)/sigma
    // Find the single fixed point of C=(G/Gdark)^3 and P G=S(C).
    let lo=0,hi=1
    for(let j=0;j<66;j++){
       const q=(lo+hi)/2
       if(smax/(1+16*q**12)>P*gd*q)lo=q
       else hi=q
    }
    const q=(lo+hi)/2,C=q**3,G=gd*q,vm=-74/(1+.85*C)
    const hh=dt/2000
    return {R,P,G,C,vm,sigma,eta,gamma,beta,gd,tau,background,id,smax,dt,hh,
       rHalf:Math.exp(-hh*sigma),cHalf:-Math.expm1(-hh*beta)}
 }
 function photoCurve(k,channel,space,opt,full,start){
    const {sigma,eta,gamma,gd,id,tau,background,smax,dt,hh,rHalf,cHalf}=k
    const nsteps=Math.round(duration/dt),bin=Math.round(stride/dt),inv=1/(gd*gd*gd)
    const drive=full?null:new Float32Array(nsteps+1)
    const voltage=new Float32Array(frames),light=new Float32Array(frames)
    const out={drive,voltage,light,membraneCurrent:new Float64Array(frames)}
    if(full)for(const q of ['catchRate','current','cgmp','ca','opsin','pde','synthesis'])out[q]=new Float64Array(frames)
    let R=k.R,P=k.P,G=k.G,C=k.C,V=k.vm,perturbed=false
    if(start)({R,P,G,C,V,perturbed}=start)
    for(let j=0;j<=nsteps;j++){
       const t=j*dt
       if(drive)drive[j]=(V-k.vm)/5.5
       if(j%bin===0){
          const f=j/bin
          voltage[f]=V
          out.membraneCurrent[f]=.01*G*G*G*V/40
          light[f]=channel*opt.value(space,t)
          if(full){
             out.catchRate[f]=background*(1+channel*opt.value(space,t))
             out.current[f]=-.01*G*G*G;out.cgmp[f]=G;out.ca[f]=C;out.opsin[f]=R;out.pde[f]=P;out.synthesis[f]=smax/(1+16*C*C*C*C)
          }
       }
       if(j===nsteps)break
       const input=background*(1+channel*opt.value(space,t+.5*dt))
       if(!perturbed&&input===background)continue
       perturbed=true
       // For a constant source during this step, the first two reactions have a repeated pole.
       const target=gamma*input/sigma,eq=(target+eta)/sigma,dR=R-target
       const mid=eq+(P-eq+hh*dR)*rHalf
       P=eq+(P-eq+2*hh*dR)*rHalf*rHalf
       R=target+dR*rHalf*rHalf
       const i0=G*G*G*inv
       C+=cHalf*(i0-C)
       const gs=smax/(mid*(1+16*C*C*C*C))
       G+=(gs-G)*(-Math.expm1(-mid*2*hh))
       const i1=G*G*G*inv
       C+=cHalf*(i1-C)
       const g=1+.425*(i0+i1)
       V+=(-74/g-V)*(-Math.expm1(-dt*g/tau))
    }
    out.end={R,P,G,C,V,perturbed}
    out.perturbed=perturbed
    return out
 }
 const isGanglion=t=>t==='onG'||t==='offG'||t==='onP'||t==='offP'
 const isBC=t=>t==='onB'||t==='offB'
 function connection(pre,post){
    if(pre==='cone'&&post==='horizontal')return 'toH'
    if(pre==='horizontal'&&post==='cone')return 'hfb'
    if(pre==='cone'&&isBC(post))return 'toB'
    if(pre==='rod'&&post==='rodB')return 'toRB'
    if(pre==='rodB'&&post==='aii')return 'toAII'
    if(pre==='aii'&&post==='onB')return 'gap'
    if(pre==='aii'&&post==='offB')return 'gly'
    if(isBC(pre)&&(post==='onA'||post==='offA'))return 'toA'
    if(isBC(pre)&&isGanglion(post))return 'toG'
    if((pre==='onA'||pre==='offA'||pre==='aii')&&isGanglion(post))return 'inh'
    throw Error('Unexpected circuit connection '+pre+' → '+post)
 }
 function compile(cells,edges){
    const n=cells.length,by={},sets={},counts={}
    for(const k of types)by[k]=[]
    for(let i=0;i<n;i++){
       const c=cells[i]
       if(!types.includes(c.type))throw Error('Unknown retinal cell type '+c.type)
       if(c.id!=null&&c.id!==i)throw Error('Retinal cell IDs must match their indices')
       by[c.type].push(i)
    }
    for(const k of types)counts[k]=by[k].length
    for(const k of ['toH','hfb','toB','toRB','toAII','gap','gly','toA','toG','inh'])sets[k]=[]
    for(let q of edges){
       const a=q.pre,b=q.post,w=q.weight??1
       if(!Number.isInteger(a)||!Number.isInteger(b)||!cells[a]||!cells[b]||!Number.isFinite(w)||w<0)
          throw Error('Invalid circuit edge or weight')
       sets[connection(cells[a].type,cells[b].type)].push([a,b,w])
    }
    const syn={}
    for(const k of Object.keys(sets)){
       const rows=sets[k],m=rows.length,pre=new Int32Array(m),post=new Int32Array(m),weight=new Float64Array(m)
       const total=new Float64Array(n)
       for(let j=0;j<m;j++){
          const a=rows[j]
          pre[j]=a[0];post[j]=a[1];total[a[1]]+=a[2]
       }
       for(let j=0;j<m;j++)weight[j]=rows[j][2]/(total[post[j]]||1)
       syn[k]={m,pre,post,weight}
    }
    return {by,counts,syn}
 }
 function gather(s,source,dest){
    const {pre,post,weight,m}=s
    for(let j=0;j<m;j++)dest[post[j]]+=weight[j]*source[pre[j]]
 }
 function recordTrace(result,i,cells,cones,rods,opt,partial=false){
    const {n,spikes,options:o}=result,c=cells[i]
    if(!Number.isInteger(i)||!c)throw Error('Trace index does not exist.')
    const tr={id:i,t:times.slice(),spikes:spikes[i].slice(),type:c.type}
    if(!partial)for(const name of ['values','voltages','release','light']){
       const v=new Float32Array(frames)
       for(let j=0;j<frames;j++)v[j]=result[name][j*n+i]
       tr[name]=v
    }
    if(c.type==='cone'||c.type==='rod'){
       const channel=bands[o.color][c.type==='rod'?'rod':(c.subtype||'L')]
       const bio=photoCurve(c.type==='cone'?cones:rods,channel,(o.sampled?o.sampled[i]:opt.spatial(c.x,c.y)),opt,true,o.start?.photo[i])
       for(const key of ['catchRate','current','cgmp','ca','opsin','pde','synthesis','membraneCurrent'])tr[key]=bio[key]
    }
    if(o.implant){
       const driven=new Float32Array(frames)
       if(drivenType(o.implant,c.type))for(let f=0;f<frames;f++)driven[f]=deltaAt(o.implant,i,times[f])
       tr.implant_mV=driven
    }
    return tr
 }
 // Electric potential of a uniformly distributed finite line of current. Each
 // infinitesimal source has kernel 1/sqrt(distance²+r²), hence a finite on-axis
 // potential. Also return the analytic negative spatial gradient.
 function lineKernel(dx,dy,dz,r,L,k,out){
    const a=dz+.5*L,b=dz-.5*L
    const rho2=dx*dx+dy*dy+r*r
    const dA=Math.sqrt(rho2+a*a),dB=Math.sqrt(rho2+b*b)
    const h=k/L,trans=h*(a/dA-b/dB)/rho2
    out[0]+=h*Math.log(dz>=0?(a+dA)/(b+dB):(dB-b)/(dA-a))
    out[1]+=dx*trans
    out[2]+=dy*trans
    out[3]+=h*(1/dB-1/dA)
 }
 function fieldOptions(overrides){
    const o=Object.assign({conductivity:.3,r:1,zOuter:300,zInner:274,lOuter:26.6,lInner:23.6},overrides)
    for(const k of ['conductivity','r','zOuter','zInner','lOuter','lInner']){
       if(!Number.isFinite(o[k])||(!k.startsWith('z')&&o[k]<=0))throw Error('Invalid extracellular parameter '+k)
    }
    o.k=1/(4*Math.PI*o.conductivity)
    return o
 }
 function outputField(n){
    const a=()=>new Float64Array(n)
    return {potential:a(),Ex:a(),Ey:a(),Ez:a(),magnitude:a()}
 }
 function transfer(o,c,x,y,z,buf){
    const dx=x-c.x,dy=y-c.y
    buf.fill(0)
    lineKernel(dx,dy,z-o.zOuter,o.r,o.lOuter, o.k,buf)
    lineKernel(dx,dy,z-o.zInner,o.r,o.lInner,-o.k,buf)
 }
 function validProbe(x,y,z){
    if(!(Number.isFinite(x)&&Number.isFinite(y)&&Number.isFinite(z)))throw Error('Use three finite coordinates for a probe.')
 }
 // Source current in pA and distance in µm give µV and µV/µm = V/m.
 function createProbes(cells,ids,sources,rest){
    // Repeated current traces share a temporal basis. Sum the corresponding spatial
    // coefficients once per probe. Arbitrary images can have a unique basis per cell.
    const grouped=new Map()
    for(let j=0;j<ids.length;j++){
       const current=sources[j]
       if(!grouped.has(current))grouped.set(current,[])
       grouped.get(current).push(ids[j])
    }
    function probe(x,y,z,opts){
       validProbe(x,y,z)
       const o=fieldOptions(opts),output=outputField(frames)
       const {potential,Ex,Ey,Ez,magnitude}=output
       const tr=new Float64Array(4),perCell=new Float64Array(4)
       for(const [current,group] of grouped){
          tr.fill(0)
          for(let j=0;j<group.length;j++){
             transfer(o,cells[group[j]],x,y,z,perCell)
             for(let i=0;i<4;i++)tr[i]+=perCell[i]
          }
          const zero=rest?rest[group[0]]:current[0]
          for(let f=0;f<frames;f++){
             const a=current[f]-zero
             potential[f]+=a*tr[0]
             Ex[f]+=a*tr[1]
             Ey[f]+=a*tr[2]
             Ez[f]+=a*tr[3]
          }
       }
       for(let f=0;f<frames;f++)magnitude[f]=Math.hypot(Ex[f],Ey[f],Ez[f])
       output.t=times.slice()
       return output
    }
    function fieldMap(points,frame,opts){
       if(!Number.isInteger(frame)||frame<0||frame>=frames)throw Error('Invalid frame index.')
       const o=fieldOptions(opts),n=points.length,output=outputField(n)
       const {potential,Ex,Ey,Ez,magnitude}=output
       const tr=new Float64Array(4)
       for(const p of points)validProbe(p[0],p[1],p[2])
       for(let j=0;j<ids.length;j++){
          const current=sources[j],a=current[frame]-(rest?rest[ids[j]]:current[0])
          if(a===0)continue
          const c=cells[ids[j]]
          for(let i=0;i<n;i++){
             const p=points[i]
             transfer(o,c,p[0],p[1],p[2],tr)
             potential[i]+=a*tr[0]
             Ex[i]+=a*tr[1]
             Ey[i]+=a*tr[2]
             Ez[i]+=a*tr[3]
          }
       }
       for(let i=0;i<n;i++)magnitude[i]=Math.hypot(Ex[i],Ey[i],Ez[i])
       output.t=times[frame]
       return output
    }
    return {probe,fieldMap}
 }
 // Coupling protocol for one imposed field pulse. The scalar field solver has its
 // own passive membrane filter. Subtract prior residual polarization here so a
 // pulse isn't added as a fresh voltage at every integration step.
 function drivenType(p,type){
    if(isGanglion(type))return p.pathway!=='network'
    return (isBC(type)||type==='rodB')&&p.pathway!=='direct'
 }
 const bound=12  // mV, numerical guard for this small-signal experiment only
 function samplePulse(S){
    if(!S||typeof S.frame!=='function'||!Number.isFinite(S.duration)||S.duration<=0||S.duration>300)throw Error('A finite isolated field pulse is required.')
    const at=onset,end=S.duration,stop=at+end+4
    const times=new Set([0,end])
    // Keep every branch point. Resolve short phase edges even for 1 ms neural steps.
    for(let t=1;t<end;t++)times.add(t)
    for(const t of [0,...(S.breakpoints||[])]){
       if(!Number.isFinite(t))throw Error('Nonfinite pulse breakpoint')
       for(const delta of [0,.0125,.025,.05,.075,.1,.15,.2,.25,.3,.4,.5,.6,.75,.875,1,1.25,1.5,2])
          if(t+delta>=0&&t+delta<end)times.add(t+delta)
    }
    const sorted=Array.from(times).sort((a,b)=>a-b).filter((t,j,p)=>!j||t-p[j-1]>1e-9)
    if(sorted.length>500)throw Error('Unexpected pulse duration or sampling density')
    let flags,peakAbs=0
    const samples=sorted.map(t=>{
       const frame=Float32Array.from(S.frame(t))
       flags=flags||new Uint8Array(frame.length)
       if(flags.length!==frame.length||!frame.length)throw Error('Inconsistent response array length')
       for(let i=0;i<frame.length;i++){
          const a=frame[i],abs=Math.abs(a)
          if(!Number.isFinite(a))throw Error('Nonfinite polarization at cell '+i)
          peakAbs=Math.max(peakAbs,abs)
          if(abs>bound){flags[i]=1;frame[i]=clamp(a,-bound,bound)}
       }
       return frame
    })
    // Explicitly terminate any residual left at the end of the supplied passive tail.
    const tailAbs=samples[samples.length-1].reduce((m,x)=>Math.max(m,Math.abs(x)),0)
    samples.push(new Float32Array(flags.length))
    return {mode:S.options?.mode||S.mode||'pulse',model:S.model,settings:S.options,phaseCharge:S.phaseCharge,
            at,stop,duration:stop-at,times:[...sorted.map(t=>t+at),stop],
            samples,limited:flags.reduce((s,x)=>s+x,0),limitedIds:Array.from(flags.keys()).filter(i=>flags[i]),tailAbs,peakAbs,bound}
 }
 function validatePulse(p,n){
    if(!['all','direct','network'].includes(p?.pathway??'all'))throw Error('Expected all, direct or network pathway.')
    if(!p?.samples||!p?.times||p.at!==onset||!(p.stop>p.at&&p.stop<=offset)||p.times[0]!==p.at||
       p.times.at(-1)!==p.stop||p.samples.length!==p.times.length||p.samples.length>501)
       throw Error('Expected one sampled polarization pulse starting at 120 ms.')
    for(let j=0;j<p.times.length;j++){
       if(!Number.isFinite(p.times[j])||(j&&p.times[j]<=p.times[j-1]))throw Error('Pulse times must increase.')
       const v=p.samples[j]
       if(v.length!==n)throw Error('Pulse and graph must have the same cell count.')
       for(let i=0;i<n;i++){
          const a=v[i]
          if(!Number.isFinite(a)||Math.abs(a)>bound||((j===0||j===p.times.length-1)&&Math.abs(a)>1e-5))
             throw Error('Expected bounded, zero-ended voltage samples from VisionPhys.pulse()')
       }
    }
 }
 function segmentAt(p,t){
    const times=p.times,s=p.samples
    let l=0,h=times.length-1
    while(h-l>1){
       const m=(l+h)>>1
       if(times[m]<=t)l=m
       else h=m
    }
    return {t,a:s[l],b:s[h],mix:clamp((t-times[l])/(times[h]-times[l]),0,1),h}
 }
 function knotValue(k,i){return k.a[i]+(k.b[i]-k.a[i])*k.mix}
 function deltaAt(p,i,t){
    return t<=p.at||t>=p.stop?0:knotValue(segmentAt(p,t),i)
 }
 // Keep the usual step outside the pulse and insert exact event boundaries
 // plus all high-rate polarization samples. Never skip a 4 ms output frame.
 function pulseGrid(p,dt){
    const all=Array.from({length:duration/dt+1},(_,k)=>k*dt)
    for(const t of p.times)if(Math.abs(t-Math.round(t/dt)*dt)>1e-10)all.push(t)
    return all.sort((a,b)=>a-b)
 }
 // The original light solver has effective graded bipolar output. With imposed
 // fast terminal changes that convention can create instantaneous feed-through.
 // Use a finite release and receiver filter for the isolated pulse protocol.
 // A linear ramp between bounded terminal inputs has an analytic solution.
 function makeTerminal(n,cells){
    const input=new Float64Array(n),release=new Float64Array(n),post=new Float64Array(n)
    const ids=cells.filter(c=>isBC(c.type)||c.type==='rodB').map(c=>c.id)
    const r=1.5,q=1 // ms, assumed effective time constants
    let er,eq,cross,h
    function step(dt){
       h=dt;er=Math.exp(-h/r);eq=Math.exp(-h/q)
       cross=r/(r-q)*(er-eq)
    }
    function mean(i,u){
       const x0=input[i],x1=clamp(u,-1,1),s=(x1-x0)/h,R=release[i],Q=post[i]
       const a=R-x0+s*r
       const rr=x1-s*r+a*er
       const qq=x1-s*(r+q)+(Q-x0+s*(r+q))*eq+a*cross
       input[i]=x1;release[i]=rr;post[i]=qq
       // Integrate each first-order equation over the interval. Driving the
       // receiving circuit with the time mean avoids an early endpoint bias.
       return clamp(.5*(x0+x1)-(r*(rr-R)+q*(qq-Q))/h,-1,1)
    }
    function save(output,base){for(const i of ids)output[base+i]=release[i]}
    return {step,mean,save}
 }
 function membraneStep(V0,Veq,tau,begin,knots,i,threshold){
    let d0=0,V=V0,base=V0
    for(let j=1;j<knots.length;j++){
       const l=knots[j-1],r=knots[j]
       if(r.t<=begin)continue
       const left=Math.max(begin,l.t)
       const a=knotValue(l,i),b=knotValue(r,i),slope=(b-a)/(r.t-l.t)
       if(left===begin){
          d0=a+slope*(begin-l.t)
          base=V0-d0
       }
       const value=t=>base+(Veq-base)*(-Math.expm1((begin-t)/tau))+a+slope*(t-l.t)
       V=value(r.t)
       // A declining voltage ramp plus an exponential can have an interior maximum.
       let hi=r.t
       if(slope<0&&Veq>base){
          const turn=begin+tau*Math.log((Veq-base)/(-tau*slope))
          if(turn>left&&turn<r.t)hi=turn
       }
       if((hi===r.t?V:value(hi))>=threshold){
          let lo=left
          for(let k=0;k<25;k++){
             const t=(lo+hi)*.5
             if(value(t)>=threshold)hi=t
             else lo=t
          }
          return {hit:hi}
       }
    }
    return {V}
 }

 function create(cells,edges,input){
    const o=options(input),dt=Number(o.dt??1)
    if(![1,.5,.25,.125].includes(dt))throw Error('Use a 1, 0.5, 0.25 or 0.125 ms integration step.')
    o.dt=dt
    const n=cells.length,{by,counts,syn}=compile(cells,edges),opt=optics(o)
    // A temporal source is pre-integrated over optics and receptor entrance.
    // The sampled parameter is now a receptor ID. Channel weighting remains here.
    if(o.signal){
       if(typeof o.signal!=='function')throw Error('Expected a sampled contrast function')
       opt.value=(i,t)=>o.contrast*o.signal(i,t)
       o.sampled=Int32Array.from(cells,(_,i)=>i)
    }
    const initial=o.start,pulse=o.implant
    if(initial&&(initial.rgb!==!!o.rgb||initial.n!==n||initial.dt!==dt||initial.mode!==o.mode||initial.color!==o.color))throw Error('Continuation requires the same tissue, integration step, light band and background.')
    if(pulse){
       validatePulse(pulse,n)
       if(initial)throw Error('Implant studies start from the adapted background.')
       // Remove all incident contrast in the no-photoreceptor-drive scenario.
       opt.value=()=>0
       o.sampled=new Float64Array(n)
    }
    const f64=()=>new Float64Array(n),output=()=>new Float32Array(n*frames)
    const values=output(),voltages=output(),light=output(),release=output()
    const spikes=Array.from({length:n},()=>[])
    const photos=by.cone.concat(by.rod),amacrines=by.onA.concat(by.offA)
    const ganglia=by.onG.concat(by.offG,by.onP,by.offP)
    const cones=photoConstants('cone',o.coneBackground,dt),rods=photoConstants('rod',o.rodBackground,dt)
    const membrane=f64().fill(NaN),u=f64(),tx=f64(),tmp=f64(),aux=f64(),junction=f64()
    const after=f64(),heldTo=f64(),slow=f64(),isParasol=new Uint8Array(n)
    const steps=duration/dt,store=stride/dt
    function updates(h){
       const relax=tau=>-Math.expm1(-h/tau)
       return {hStep:relax(15),rbStep:relax(14),iiStep:relax(11),onStep:relax(9.5),
               offStep:relax(7),aStep:relax(22),avgStep:relax(50),afterDecay:Math.exp(-h/48)}
    }
    const usual=updates(dt),grid=pulse?pulseGrid(pulse,dt):null
    const inhibition=o.inhibition,surround=o.surround
    const sourceIds=[],sources=[],photoEnd={},baseCurrents=initial?.baseCurrents||f64()
    const retained=initialPhotoreceptors()
    function initialPhotoreceptors(){
       // Reuse exactly equal spatial profiles. This is especially helpful for uniform flashes.
       const cache=new Map(),curves=[]
       for(const i of photos){
          const c=cells[i],cone=c.type==='cone',channel=bands[o.color][cone?(c.subtype||'L'):'rod']
          if(channel==null||!Number.isFinite(c.x)||!Number.isFinite(c.y))throw Error('Invalid receptor type or position.')
          const space=(o.sampled?o.sampled[i]:opt.spatial(c.x,c.y)),key=(initial||o.signal)?i:c.type+' '+channel+' '+space
          if(!cache.has(key))cache.set(key,photoCurve(cone?cones:rods,channel,space,opt,false,initial?.photo[i]))
          const a=cache.get(key)
          photoEnd[i]=a.end
          if(!initial)baseCurrents[i]=a.membraneCurrent[0]
          curves.push(a.drive)
          if(a.perturbed){sourceIds.push(i);sources.push(a.membraneCurrent)}
          for(let f=0,j=i;f<frames;f++,j+=n){
             light[j]=a.light[f]
             voltages[j]=a.voltage[f]
          }
       }
       return curves
    }
    const threshold=-52,restG=(-650-74*2.2)/(10+2.8+2.2)
    for(const i of ganglia){
       membrane[i]=restG
       isParasol[i]=Number(cells[i].type.endsWith('P'))
    }
    if(initial){
       for(const [name,target] of Object.entries({membrane,u,tx,after,heldTo,slow}))target.set(initial[name])
    }
    // Dose sensitivity scenario. Use the externally filtered polarization exactly
    // once and let the neural circuit respond to the resulting terminal changes.
    const history=pulse?new Float64Array(n):null
    const shift=pulse?new Float64Array(n):null
    const driven=pulse?cells.filter(c=>drivenType(pulse,c.type)).map(c=>c.id):null
    const terminal=pulse?makeTerminal(n,cells):null
    const direct=pulse&&pulse.pathway!=='network'
    function snapshot(k){
       const base=(k/store)*n
       const write=(indices,rest)=>{
          for(let j=0;j<indices.length;j++){
             const i=indices[j]
             membrane[i]=rest+12*u[i]
          }
       }
       write(by.horizontal,-45)
       write(by.onB,-48)
       write(by.offB,-48)
       write(by.rodB,-48)
       write(by.aii,-48)
       write(amacrines,-49)
       values.set(u,base)
       release.set(tx,base)
       if(terminal)terminal.save(release,base)
       for(let i=0;i<n;i++)if(membrane[i]===membrane[i])voltages[base+i]=membrane[i]
       for(const i of by.muller)voltages[base+i]=NaN
       for(const i of by.rpe)voltages[base+i]=NaN
    }
    // Counterparts in METHODS.md. Reuse scratch vectors only for disjoint populations.
    for(let jStep=0;jStep<=(grid?grid.length-1:steps);jStep++){
       const t=grid?grid[jStep]:jStep*dt,k=grid?t/dt:jStep
       if(k===0&&initial){snapshot(0);continue}
       const previous=grid&&jStep?grid[jStep-1]:t-dt,h=t-previous
       const {hStep,rbStep,iiStep,onStep,offStep,aStep,avgStep,afterDecay}=h===dt?usual:updates(h)
       if(terminal)terminal.step(h)
       const inject=pulse&&t>pulse.at&&previous<pulse.stop
       let knots
       if(inject){
          history.set(shift)
          knots=[segmentAt(pulse,previous),segmentAt(pulse,t)]
          const {a,b,mix}=knots[1]
          for(const i of driven)shift[i]=a[i]+(b[i]-a[i])*mix
       }
       aux.fill(0)
       gather(syn.hfb,u,aux)
       for(let j=0;j<photos.length;j++){
          const i=photos[j],v=pulse?0:retained[j][k]
          u[i]=soft(v)
          tx[i]=soft(v-1.30*surround*aux[i])
       }
       tmp.fill(0)
       gather(syn.toH,tx,tmp)
       gather(syn.toB,tx,tmp)
       gather(syn.toRB,tx,tmp)
       for(let j=0;j<by.horizontal.length;j++){
          const i=by.horizontal[j]
          u[i]+=hStep*(tmp[i]-u[i])
          tx[i]=u[i]
       }
       for(let j=0;j<by.rodB.length;j++){
          const i=by.rodB[j]
          u[i]+=rbStep*(soft(-1.5*tmp[i])-u[i])
          if(inject)u[i]+=(shift[i]-(1-rbStep)*history[i])/12
          tx[i]=terminal?terminal.mean(i,u[i]):u[i]
       }
       gather(syn.toAII,tx,tmp)
       // Each stored AII → ON bipolar gap junction carries current in both directions.
       // The same current enters and leaves paired cells. AII has 4× the leak scale.
       junction.fill(0)
       const gap=syn.gap
       for(let j=0;j<gap.m;j++){
          const i=gap.pre[j],b=gap.post[j],d=.60*gap.weight[j]*(u[i]-u[b])
          junction[i]-=d
          junction[b]+=d
       }
       gather(syn.gly,u,aux)
       for(let j=0;j<by.aii.length;j++){
          const i=by.aii[j]
          u[i]+=iiStep*(soft(1.4*tmp[i])+.25*junction[i]-u[i])
          tx[i]=u[i]
       }
       for(let j=0;j<by.onB.length;j++){
          const i=by.onB[j]
          u[i]+=onStep*(soft(-1.5*tmp[i])+junction[i]-u[i])
          if(inject)u[i]+=(shift[i]-(1-onStep)*history[i])/12
          tx[i]=terminal?terminal.mean(i,u[i]):u[i]
       }
       for(let j=0;j<by.offB.length;j++){
          const i=by.offB[j]
          u[i]+=offStep*(soft(1.5*tmp[i]-.65*aux[i])-u[i])
          if(inject)u[i]+=(shift[i]-(1-offStep)*history[i])/12
          tx[i]=terminal?terminal.mean(i,u[i]):u[i]
       }
       gather(syn.toA,tx,tmp)
       for(let j=0;j<amacrines.length;j++){
          const i=amacrines[j]
          u[i]+=aStep*(soft(1.5*tmp[i])-u[i])
          tx[i]=u[i]
       }
       gather(syn.toG,tx,tmp)
       gather(syn.inh,tx,aux)
       for(let j=0;j<ganglia.length;j++){
          const i=ganglia[j],p=isParasol[i]
          let e=tmp[i]
          if(p){
             slow[i]+=avgStep*(e-slow[i])
             e=1.1*(e-.6*slow[i])
          }
          const gE=Math.max(.1,2.8+14*e),gI=Math.max(.1,2.2+3.1*inhibition*aux[i])
          const b=-650-74*gI,g=10+gE+gI
          // Drive excludes afterhyperpolarization. The membrane and spike times include it.
          u[i]=soft((b/g-restG+(inject?shift[i]:0))/10)
          if(k===0)continue
          const gK=after[i]*afterDecay
          after[i]=gK
          const begin=Math.max(heldTo[i],previous)
          if(begin>=t)continue
          const V0=membrane[i],Veq=(b-84*gK)/(g+gK),tau=(p?100:128)/(g+gK)
          if(inject&&direct){
             const response=membraneStep(V0,Veq,tau,begin,knots,i,threshold)
             if(response.hit==null){membrane[i]=response.V;continue}
             const hit=response.hit
             spikes[i].push(hit)
             heldTo[i]=hit+2
             membrane[i]=-63
             after[i]+=1.5*Math.exp((hit-t)/48)
             continue
          }
          const V=V0+(Veq-V0)*(-Math.expm1((begin-t)/tau))
          if(V>=threshold){
             const hit=begin+tau*Math.log((Veq-V0)/(Veq-threshold))
             spikes[i].push(hit)
             heldTo[i]=hit+2
             membrane[i]=-63
             after[i]+=1.5*Math.exp((hit-t)/48)
          }else membrane[i]=V
       }
       if(k%store===0)snapshot(k)
    }
    const stats={spikeCount:0,on:0,off:0,byType:{},counts}
    for(const t of ['onG','offG','onP','offP']){
       let count=0
       for(const i of by[t])count+=spikes[i].length
       stats.byType[t]=count
       stats[t.startsWith('on')?'on':'off']+=count
       stats.spikeCount+=count
    }
    const result={n,frames,duration,stride,options:o,stats,spikes,values,voltages,release,light}
    if(pulse)stats.implant={mode:pulse.mode,at:pulse.at,duration:pulse.stop-pulse.at,model:pulse.model,
       settings:pulse.settings,phaseCharge:pulse.phaseCharge,bound,tailAbs:pulse.tailAbs,
       pathway:pulse.pathway??'all',releaseMs:1.5,receiveMs:1,sampleKnots:pulse.times.length,adaptiveSteps:grid.length-1,
       limited:pulse.limitedIds?.filter(i=>drivenType(pulse,cells[i].type)).length??pulse.limited,
       peakAbs:pulse.peakAbs,silentReceptors:true,description:'Exploratory response to one imposed polarization. No modeled axon initiation.'}
    if(o.saveState){
       for(let j=0;j<n;j++)heldTo[j]=Math.max(0,heldTo[j]-duration)
       result.finalState={n,dt,rgb:!!o.rgb,mode:o.mode,color:o.color,photo:photoEnd,baseCurrents,membrane,u,tx,after,heldTo,slow}
    }
    Object.assign(result,createProbes(cells,sourceIds,sources,initial?baseCurrents:null))
    result.trace=(i,partial=false)=>recordTrace(result,i,cells,cones,rods,opt,partial)
    return result
 }
 const api={create,field,sample,photoPixels,pulse:samplePulse,deltaAt,defaults:{...defaults},stimuli:stimuli.slice(),bands,duration,stride,frames,onset,offset}
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 else root.VisionPhys=api
})(globalThis)
