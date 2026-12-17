// Usage: node verify.cjs ../app/data [--refine] [--volume] [--sensitivity] [--out file.json]
// The Vision Pathways Kit vision/models folder can substitute for ../app/data.
'use strict'
const F=require('./fields.js'),V=F.validation
const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib')
const assert=require('node:assert/strict')
const source=process.argv[2], refine=process.argv.includes('--refine')
const read=f=>fs.readFileSync(path.resolve(f))
function input(dir,k){
  const local=path.resolve(dir,k==='axons'?'../relay/axons.json':k+'.json')
  if(fs.existsSync(local))return JSON.parse(read(local))
  const meta=JSON.parse(read(path.resolve(dir,'manifest.json')))[k]
  const bytes=Buffer.concat(Array.from({length:meta.chunks},(_,i)=>read(path.resolve(dir,meta.file+'-'+i+'.bin'))))
  assert.equal(bytes.length,meta.bytes)
  return JSON.parse(zlib.gunzipSync(bytes))
}
const G=input(source,'graph'),axons=input(source,'axons')
const file=path.join(__dirname,'table.bin')
const ac=zlib.gunzipSync(fs.existsSync(file)?read(file):
  Buffer.concat([0,1,2,3,4].map(i=>read(file+'.'+i))))
const shape=F.install(new Uint16Array(ac.buffer,ac.byteOffset,ac.byteLength/2))
const abs=Math.abs
const less=(x,t,msg)=>assert.ok(x<=t,msg+' '+x+' > '+t)
const out={shape,modes:{},metrics:{}}
// Independent J0 and J1 reference values from scipy.special.
const pairs=[[0,1,0],[1,.7651976865579665,.44005058574493355],[6,.15064525725099695,-.27668385812756563],
  [11.9999,.04766696575487088,-.2234537343990497],[12,.04768931079683335,-.2234471044906276],
  [20,.16702466434058322,.0668331241758502],[37,.010862369724900046,-.13058003873375648],
  [100,.01998585030422333,-.0771453520141123],[650,-.014327335075683768,.027812398473643713],
  [5500,.0015370963286978037,.01064844405439099]]
const basic=out.metrics,b=[]
basic.besselAbs=Math.max(...pairs.map(([x,q,w])=>{V.bessel(x,b);return Math.max(abs(q-b[0]),abs(w-b[1]))}))
less(basic.besselAbs,5e-10,'Bessel')
function axis(a,d,sigma) {
  const l=Math.hypot(d,a)
  return [1/(Math.PI*sigma*(l+d)),1/(Math.PI*sigma*l*(l+d))]
}
function ratio(test,ref){return Math.abs(test-ref)/Math.abs(ref)}
function axisTest(g,sigma,second=null) {
  const depth=60,stack=[{z0:0,z1:depth,sigma}]
  if(second)stack.push({z0:depth,z1:200,sigma:second})
  const K=V.kernel(g,stack,0,1),point=[]
  let phi=0,ez=0
  for(const d of second?[0,5,15,30,55,59.97]:[0,3,10,20,40,80,160,300,500]){
    const [v,e]=axis(g.r,d,sigma)
    let potential=v,field=e
    if(second){
      // Image series in a finite first layer and infinite second layer.
      const R=(sigma-second)/(sigma+second)
      for(let j=1;j<=120;j++){
        const a=axis(g.r,2*j*depth+d,sigma),b=axis(g.r,2*j*depth-d,sigma)
        potential+=(a[0]+b[0])*R**j
        field+=(a[1]-b[1])*R**j
      }
    }else if(g.outer){
      const [x,m]=axis(g.outer,d,sigma),[y,n]=axis(g.inner,d,sigma)
      potential-=(x*g.outer**2-y*g.inner**2)/(g.outer**2-g.inner**2)
      field-=(m*g.outer**2-n*g.inner**2)/(g.outer**2-g.inner**2)
    }
    K.probe(0,d,point)
    phi=Math.max(phi,ratio(point[0],potential))
    ez=Math.max(ez,ratio(point[2],field))
  }
  return {maxRelativePotential:phi,maxRelativeField:ez}
}
basic.disk=axisTest(V.geom('argus'),.1)
basic.layeredDisk=axisTest(V.geom('argus'),.1,.033)
basic.ring=axisTest(V.geom('prima'),.1)
console.log('Axis checks',basic)
for(const a of [basic.disk,basic.layeredDisk,basic.ring]){
  less(a.maxRelativePotential,.015,'axis potential')
  less(a.maxRelativeField,.015,'axis field')
}
const cases={}
for(const mode of ['argus','prima','supra','opto','hybrid']){
  const S=F.solve(G,{mode},axons)
  cases[mode]=S
  const m=out.modes[mode]={}
  assert.equal(S.model,'passive-cable')
  assert.equal(S.base.valid.reduce((a,b)=>a+b,0),4933)
  assert.ok(S.frame(0).every(v=>v===0))
  assert.ok(S.duration<300)
  let vmax=0,phantoms=0,agree=0
  const touched=new Set()
  const instants=[...S.breakpoints,...Array.from({length:48},(_,j)=>S.duration*(j/47)**2)]
  for(const t of instants){
    const q=S.frame(t)
    assert.ok(q.every(Number.isFinite))
    for(let i=0;i<q.length;i++){
      if(!S.base.valid[i]&&q[i])phantoms++
      if(abs(q[i])>12)touched.add(i)
      vmax=Math.max(vmax,abs(q[i]))
    }
    for(const i of [366,5232,5233,5234,5235,7097,8615]){
      const c=S.cell(i,t)
      agree=Math.max(agree,abs(q[i]-c.dv))
    }
  }
  Object.assign(m,{peakAbsoluteMv:vmax,outside12mV:touched.size,maxEndResidualMv:Math.max(...S.frame(S.duration).map(abs)),
    centerPhaseChargeNc:S.phaseCharge,activeContacts:S.active,centralProbe:S.cell(5233,mode==='prima'?1:S.peak)})
  assert.equal(phantoms,0);less(agree,.00001,'cell/frame discrepancy')
  if(mode==='opto'){
    assert.equal(S.base.E.some(x=>x!==0),false)
    assert.equal(S.base.mv.some(x=>x!==0),false)
    assert.ok(S.cell(5233,S.photoPeak).photo<0)
    assert.equal(S.cell(5232,S.photoPeak).photo,0)
    const dark=F.solve(G,{mode,expression:0})
    assert.ok(dark.frame(12).every(x=>x===0))
    continue
  }
  const g=V.geom(mode),K=V.kernel(g,S.layers,S.z,S.sign)
  let delta=0,relativeGradient=0,total=0
  const p=[],v=[],q=[]
  const upper=S.layers.filter(l=>Math.min(abs(l.z0-S.z),abs(l.z1-S.z))<1e-6)[0]
  // Integrate signed normal current across the plane using the field alone.
  const h=g.blur*.1,R=Math.max(g.outer,g.r)+g.blur*8
  for(let i=0;i*h<R;i++){
    const r=(i+.5)*h
    K.probe(r,0,p)
    total+=p[2]*upper.sigma*S.sign*2*Math.PI*r*h
  }
  m.outwardSourcePerUnit=total
  less(abs(total-(g.outer?0:1)),.0015,'charge conservation')
  for(let j=1;j<S.layers.length;j++){
    const l=S.layers[j-1],r=S.layers[j]
    for(const rho of [0,14,57,80,120,215,400]){
      K.probe(rho,S.sign*(r.z0-S.z-.000001),v)
      K.probe(rho,S.sign*(r.z0-S.z+.000001),q)
      delta=Math.max(delta,abs(q[0]-v[0]),abs(q[1]-v[1]),abs(q[2]*r.sigma-v[2]*l.sigma))
    }
  }
  m.interfaceJumpPerUnit=delta
  less(delta,2e-6,'interface discontinuity')
  const step=1e-4
  for(let j=0;j<15;j++){
    const x=180+j*15,y=10.02+j,z=5.3+j*9.7
    const u=S.point(x,y,z)
    const E=[u.ex,u.ey,u.ez]
    for(let l=0;l<3;l++){
      const a=[x,y,z],b=[x,y,z];a[l]-=step;b[l]+=step
      const D=(S.point(...a).mv-S.point(...b).mv)*1000/(2*step)
      relativeGradient=Math.max(relativeGradient,abs(D-E[l])/Math.max(1,u.E))
    }
  }
  m.numericGradientRelative=relativeGradient
  less(relativeGradient,5e-6,'spatial gradient')
  const w=S.options.width,N=50000
  let qq=0
  const steps=[...S.breakpoints,S.duration]
  for(let j=1;j<steps.length;j++){
    const dt=(steps[j]-steps[j-1])/N
    for(let i=0;i<N;i++)qq+=S.wave(steps[j-1]+(i+.5)*dt).current*dt
  }
  m.quadratureVsAnalyticCharge=abs(qq-S.wave(S.duration).charge)
  less(m.quadratureVsAnalyticCharge,1e-6,'waveform integral')
  less(abs(S.wave(S.duration).charge/S.phaseCharge),.0025,'recovery residual')
  const dark=F.solve(G,{mode,pattern:'image',sample:()=>0})
  assert.ok(dark.frame(w).every(x=>x===0))
  if(mode==='hybrid'){
    const a=cases.argus.frame(.35),b=cases.opto.frame(.35),sum=S.frame(.35)
    m.hybridResidual=Math.max(...a.map((e,i)=>abs(e+b[i]-sum[i])))
    less(m.hybridResidual,.00001,'hybrid superposition')
  }
  console.log(mode,'I integrated',total,'gradient',relativeGradient,'peak',m.peakAbsoluteMv)
}
// Independent forward integration of the two-state opsin and passive membrane.
// Integrate both the illuminated part and recovery from one rectangular flash.
{
  const S=cases.opto,id=5233,photons=.1*595e-9/(299792458*6.62607015e-34)
  const off=1/15.8,on=off*(photons*S.base.light[id]/2.2e16)**.78
  const maxCurrent=143.6*(1+(2.2e16/3e17)**.78),dt=.0002
  let gate=0,u=0,worst=0,currentError=0
  for(let j=1;j<=250000;j++){
    const I=-gate*maxCurrent
    u+=dt*(-15*u-I)/128
    gate+=dt*((dt*(j-.5)<S.photoPeak?on:0)*(1-gate)-off*gate)
    if(j%1000===0){
      const q=S.cell(id,j*dt)
      worst=Math.max(worst,abs(u-q.optical))
      currentError=Math.max(currentError,abs(-gate*maxCurrent-q.photo))
    }
  }
  basic.maxOpticalMvError=worst;basic.maxPhotocurrentPaError=currentError
  less(worst,.0003,'optical voltage convolution')
  less(currentError,.003,'optical current')
}
// Current conservation, diode complementarity and voltage constraints for
// the linear, clipping and immediate-clamp regimes of the pixel circuit.
{
  let worst=0
  for(const irradiance of [.4,3,8]){
    const q=F.solve({cells:[]},{mode:'prima',irradiance})
    const {Re,Rs,Ip,clamp,C}=q.circuit
    for(let j=0;j<5000;j++){
      const wave=q.wave(q.duration*(j/4999)**2)
      const v=wave.unitCurrent*Re+wave.unitCharge*1000/C
      const throughClamp=Ip*wave.lightScale-v/Rs-wave.unitCurrent
      worst=Math.max(worst,Math.max(0,-throughClamp)/Ip,Math.max(0,v-clamp)/clamp,
                     abs(throughClamp*(clamp-v))/(Ip*clamp))
    }
  }
  basic.maxNormalizedCircuitResidual=worst
  less(worst,1e-10,'PV circuit consistency')
  const dir=F.solve({cells:[]},{mode:'prima',pattern:'image',sample:x=>+(x>375)})
  const wave=dir.wave(dir.options.width)
  assert.ok(wave.charge===0&&wave.unitCharge>0&&dir.active>0)
}
// No resolution outside the finite source. Reversing a left/right masked
// image in retinal coordinates must reverse the PRIMA drive centroid.
{
  const signs=[]
  function weighted(S){
    const n=S.contacts.reduce((s,a)=>s+a.gain,0)
    return S.contacts.reduce((s,a)=>s+(a.x-310)*a.gain,0)/n
  }
  for(const side of [-1,1]){
    const q=F.solve({cells:[]},{mode:'prima',pattern:'image',sample:(x,y)=>+(side*(x-310)>0)})
    signs.push(weighted(q))
    assert.ok(weighted(q)*side>0)
    for(const a of q.contacts)assert.ok(a.gain>=0&&a.gain<=1)
  }
  basic.maskedImageCentroidsUm=signs
  less(Math.abs(signs[0]+signs[1]),.1,'reflection symmetry')
  basic.whiteImageDrivenContacts={};basic.whiteImageGainSum={}
  for(const mode of ['argus','prima','supra','hybrid']){
    const q=F.solve({cells:[]},{mode,pattern:'image',sample:()=>1})
    basic.whiteImageDrivenContacts[mode]=q.active
    basic.whiteImageGainSum[mode]=q.contacts.reduce((v,c)=>v+c.gain,0)
    less(abs(q.contacts[0].gain-1),1e-12,'photometric aperture')
  }
  // Analytical illuminated area for a vertical cut through an off-grid ring.
  const x=312.381,edge=319,h=edge-x
  const mask=F.solve({cells:[]},{mode:'prima',x,y:-3.702,pattern:'image',sample:x=>+(x>edge)})
  const {r,inner,gain}=mask.contacts[0]
  const cap=a=>a*a*Math.acos(h/a)-h*Math.sqrt(a*a-h*h)
  const exact=(cap(inner)-cap(r))/(Math.PI*(inner*inner-r*r))
  basic.circularPixelAreaError=abs(gain-exact)
  less(basic.circularPixelAreaError,1e-12,'image mask integral')
}
if(refine)for(const mode of ['argus','prima','supra']){
  const S=cases[mode],g=V.geom(mode),K=V.kernel(g,S.layers,S.z,S.sign),R=V.kernel(g,S.layers,S.z,S.sign,1.55)
  const p=[],q=[]
  let n=0,dv=0,v=0,de=0,e=0,pv=0,pe=0
  for(let j=0;j<=36;j++)for(let i=0;i<=80;i++){
    const r=g.r*(i+.32)/24,z=(j+.13)*162.1/37,d=S.sign*(z-S.z)
    K.probe(r,d,p);R.probe(r,d,q)
    n++;dv+=(q[0]-p[0])**2;v+=q[0]**2
    de+=(q[1]-p[1])**2+(q[2]-p[2])**2;e+=q[1]**2+q[2]**2
    pv=Math.max(pv,abs(q[0]-p[0])*1000*abs(S.contacts[0].current))
    pe=Math.max(pe,Math.hypot(q[1]-p[1],q[2]-p[2])*1e6*abs(S.contacts[0].current))
  }
  const m=out.modes[mode].refinement={n,ratio:1.55,potentialRmsRatio:Math.sqrt(dv/v),fieldRmsRatio:Math.sqrt(de/e),maxMv:pv,maxVm:pe}
  console.log(mode,m)
  less(m.potentialRmsRatio,.001,'refined potential')
  less(m.fieldRmsRatio,.001,'refined field')
}
// Independent conservative axisymmetric discretization in Python. It uses
// real-space Gaussian contact profiles and no spectral transforms.
if(process.argv.includes('--volume')){
  const input={}
  for(const mode of ['argus','prima','supra']){
    const s=cases[mode],{sign,z,layers}=s,g=V.geom(mode)
    const rmax=mode==='argus'?180:mode==='prima'?100:800
    const points=[]
    for(let j=0;j<26;j++)for(const depth of [4.5,6,13.9,18,23,30,38,44,51,57,62,72,80,91,98,108,115,123,130,142,152,157]){
      const r=(j+.5)*rmax/26
      const probe=s.point(s.options.x+r,s.options.y,depth)
      points.push([r,(depth-z)*sign,probe.mv,probe.ex,probe.ez])
    }
    input[mode]={g,z,layers,sign,current:s.contacts[0].current,points}
  }
  const data=require('node:child_process').execFileSync('python',[path.join(__dirname,'verify_cable.py'),'--volume'],
     {input:JSON.stringify(input),encoding:'utf8'})
  const report=JSON.parse(data)
  for(const [mode,[coarse,fine]] of Object.entries(report)){
    assert.ok(fine.probes===572&&fine.cells>coarse.cells)
    less(fine.fieldRmsRatio,Math.min(coarse.fieldRmsRatio,.001),'finite-volume field')
    less(fine.potentialRmsRatio,Math.min(coarse.potentialRmsRatio,.001),'finite-volume potential')
    console.log(mode,'finite-volume refinement',coarse.cells,fine.cells,fine.fieldRmsRatio)
    out.modes[mode].finiteVolume={coarse,fine}
  }
}
// Numerical sensitivity on the modeled population. Compare output voltages
// prior to spike-engine clipping, with the same pulse settings in each mode.
if(process.argv.includes('--sensitivity')){
  const populations={}
  for(const [name,types] of [['rgc',['onG','offG','onP','offP']],['bipolar',['onB','offB','rodB']]]){
    populations[name]=G.cells.map((c,i)=>types.includes(c.type)?i:-1).filter(i=>i>=0)
  }
  function distribution(S){
    const w=S.options.width,points=new Set(S.breakpoints)
    for(let j=0;j<=64;j++){
      points.add(w*(j/64)**2)
      points.add(w+(S.duration-w)*(j/64)**3)
    }
    const q=new Float32Array(G.cells.length),max=new Float32Array(q.length)
    for(const t of points){
      S.frame(t,q)
      for(let i=0;i<q.length;i++)max[i]=Math.max(max[i],abs(q[i]))
    }
    const out={}
    for(const [name,index] of Object.entries(populations)){
      const a=index.map(i=>max[i]).sort((a,b)=>a-b)
      assert.ok(a.every(Number.isFinite))
      out[name]={n:a.length,p50:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)],max:a.at(-1)}
    }
    return out
  }
  const variations=out.peakMvSensitivity=[]
  for(const [mode,near,far] of [['argus',5,100],['prima',10,80],['supra',150,450]]){
    for(const o of [{},{profile:'literature'},{profile:'uniform'},{gap:near},{gap:far}]){
      const S=Object.keys(o).length?F.solve(G,{mode,...o}):cases[mode]
      const d={mode,gap:S.options.gap,profile:S.options.profile,...distribution(S)}
      variations.push(d)
      console.log(d.mode,d.gap,d.profile,'p95',d.rgc.p95,d.bipolar.p95)
    }
  }
  // Deliberately drive the linear approximation beyond its domain to
  // demonstrate the need for a warning on unphysically large responses.
  const stress=F.solve(G,{mode:'argus',x:445,y:-80,pattern:'cluster',gap:5,
                         profile:'literature',sigma:.5,width:2,current:100})
  out.outOfRegimeExample={options:stress.options,unclippedMv:distribution(stress)}
}
if(process.argv.includes('--out'))fs.writeFileSync(process.argv[process.argv.indexOf('--out')+1],JSON.stringify(out,null,2)+'\n')
console.log('All tests passed')
