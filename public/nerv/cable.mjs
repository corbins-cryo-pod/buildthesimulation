/**
 * Nerve · local impulse experiments. Length µm, time ms, potential mV,
 * current nA, conductance µS, resistance MΩ, capacitance nF.
 * Equations and limitations in docs/nerv/micro.md.
 * MRG-type nodal kinetics as in src/lib/axon-interface/mrg.mjs (ModelDB 3810).
 * C-fiber ion currents from the peripheral shaft in Sundt et al. (ModelDB 187473).
 */
const { exp, expm1, PI } = Math
const quotient = (x,scale) => Math.abs(x) < 1e-6 ? scale - x/2 : x / expm1(x/scale)
const approach = (prev,inf,rate,step) => inf+(prev-inf)*exp(-step*rate)
function gate(prev,alpha,beta,step) {
  return approach(prev,alpha/(alpha+beta),alpha+beta,step)
}

export function nernstMv(ci,co,z,T=37) {
  if (![ci,co,z,T].every(Number.isFinite) || !(ci>0 && co>0 && z && T> -273.15)) throw new RangeError('Check concentrations, valence and temperature.')
  return 8.314462618*(273.15+T)*1e3*Math.log(co/ci)/(96485.33212*z)
}

// Each node has an active sodium transient, persistent sodium and slow potassium.
// For an unmyelinated cable every axial compartment has m,h,n,l gates.
function gateStepper(isNode,T) {
  const qNa=2.2**((T-20)/10), qH=2.9**((T-20)/10), qK=3**((T-36)/10)
  const qC=3**((T-30)/10), vT=1e-3*96480/(8.315*(T+273.16))
  if (isNode) return (a,i,v,dt) => {
    a.m[i]=gate(a.m[i], qNa*1.86*quotient(-v-21.4,10.3), qNa*.086*quotient(v+25.7,9.16),dt)
    a.h[i]=gate(a.h[i], qH*.062*quotient(v+114,11), qH*2.3/(1+exp(-(v+31.8)/13.4)),dt)
    a.n[i]=gate(a.n[i], qK*.3/(1+exp(-(v+53)/5)), qK*.03/(1+exp(-(v+90))),dt)
    a.p[i]=gate(a.p[i], qNa*.01*quotient(-v-27,10.2), qNa*.00025*quotient(v+34,10),dt)
  }
  return (a,i,v,dt) => {
    const mV=v+59, hV=v+71 // −6 mV and +6 mV shifts on the Traub–Miles form
    a.m[i]=gate(a.m[i], qC*.32*quotient(13.1-mV,4), qC*.28*quotient(mV-40.1,5),dt)
    a.h[i]=gate(a.h[i], qC*.128*exp((17-hV)/18), qC*4/(1+exp((40-hV)/5)),dt)
    const nx=-5*vT*(v+32), lp=exp(2*vT*(v+61))
    a.n[i]=approach(a.n[i],1/(1+exp(nx)),qC*.03*(1+exp(nx))/exp(.4*nx),dt)
    a.p[i]=approach(a.p[i],1/(1+lp),qC*.001*(1+lp)/lp,dt)
  }
}

function checked(v,lo,hi,what) {
  if (!Number.isFinite(v) || v<lo || v>hi) throw new RangeError(what+' outside the supported numerical range.')
  return v
}

export function cableGeometry(fiber,{wrap=1,refine}={}) {
  const core=checked(+fiber.axon,.1,40,'Axon diameter')
  const outer=checked(+fiber.diameter,.1,50,'Fiber diameter')
  if (outer < core-1e-5) throw new RangeError('Axon exceeds sheath diameter.')
  const myelinated=outer-core>.015
  if(refine===undefined)refine=myelinated?3:1
  if (![1,2,3,4,6,8].includes(refine)) throw new RangeError('Refinement must be 1, 2, 3, 4, 6 or 8.')
  checked(wrap,.005,2,'Sheath fraction')
  const pitch=myelinated?checked(+(fiber.internode||outer*100),25,3000,'Internode length'):0
  const wraps=myelinated?Math.max(1,Math.round((outer-core)/.034*wrap)):0
  const active=[], elements=[]
  let distance=0
  const add=(kind,len,diameter,space=0,parts=1)=>{
    const L=len/parts
    for(let j=0;j<parts;j++) {
      const spike=kind==='Node'||kind==='Bare'
      const area=PI*diameter*L*.01  // S/cm² × area in µm² × 0.01 → µS
      const coatArea=PI*(core+(outer-core)*wrap)*L*.01
      if(spike)active.push(elements.length)
      elements.push({kind,x:distance+L/2,length:L,diameter,area,spike,
        axial:(myelinated?.7:1)*4*L/(PI*diameter*diameter),
        periax:space?.7*L/(PI*space*(diameter+space)):0,
        cm:area*(myelinated?.002:.001),
        cg:spike?0:coatArea*.0001/(2*wraps),
        gg:spike?0:coatArea*.001/(2*wraps),
        gl:area*(kind==='Node'?.007:kind==='MYSA'?.001:.0001)})
      distance+=L
    }
  }
  if(myelinated) {
    const neck=Math.min(core,.33*outer), flank=Math.min(46,pitch*.074)
    for(let j=0;j<=16;j++) {
      add('Node',1,neck,.002)
      if(j===16)break
      add('MYSA',3,neck,.002,refine)
      add('FLUT',flank,core,.004,refine)
      add('STIN',pitch-7-2*flank,core,.004,6*refine)
      add('FLUT',flank,core,.004,refine)
      add('MYSA',3,neck,.002,refine)
    }
  } else {
    const dx=20/refine
    add('Bare',2400+dx,core,0,120*refine+1)
  }
  const point=(i)=>myelinated?active[i]:active[i*refine]
  return {myelinated,pitch,wraps,core,outer,elements,active,refine,drive:point(myelinated?1:10),
    near:point(myelinated?4:30),far:point(myelinated?12:90)}
}

// Browsers can yield to input between batches. The synchronous wrapper uses
// exactly the same iteration order, with no clock-dependent parameters.
export function runCable(fiber,opts={}) {
  const steps=runCableSteps(fiber,opts)
  let r
  do { r=steps.next() } while(!r.done)
  return r.value
}
export function* runCableSteps(fiber,opts={}) {
  const geom=cableGeometry(fiber,opts)
  const {myelinated:my,elements:c,active,core,drive,near,far}=geom
  const dt=checked(+(opts.dt??(my?.001:.004)),.00005,.01,'Step')
  const T=checked(+(opts.temp??37),20,42,'Temperature')
  const availability=checked(+(opts.sodium??1),0,1.2,'Channel fraction')
  const duration=checked(+(opts.duration??(my?2.4:11)),.2,20,'Duration')
  const onset=my?.1:.2, width=my?.05:.4
  const amp=checked(+(opts.amp??(my?core*.80:.36*(core/.8)**1.5)),0,80,'Test current')
  const N=c.length, arr=()=>new Float64Array(N)
  const alpha=gateStepper(my,T), EL=my?-80:-60
  const gates={m:arr(),h:arr(),n:arr(),p:arr()}
  const {m,h,n,p}=gates
  const vi=arr().fill(EL), vp=arr(), old=arr().fill(EL), lastVp=opts.residual?arr():null
  const l=arr(), lp=arr(), area=arr(), cm=arr(), cg=arr(), sheath=arr(), leak=arr(), gl=arr()
  const ga=arr(), gk=arr()
  const axial=arr(), periax=arr(), B00=arr(),B01=arr(),B11=arr(),y0=arr(),y1=arr()
  for(let i=0;i<N;i++) {
    const k=c[i]
    if (i) {
      l[i]=2/(k.axial+c[i-1].axial)
      if(my)lp[i]=2/(k.periax+c[i-1].periax)
    }
    area[i]=k.area
    cm[i]=k.cm/dt; cg[i]=k.cg/dt
    // The periaxonal potential is fixed to bath at nodes and bare cable.
    sheath[i]=k.spike?(my?1e10*k.area:1e10):k.gg
    gl[i]=k.gl; leak[i]=my&&k.spike?-90:EL
    if(k.spike)alpha(gates,i,EL,Infinity)
    if(!my) {
      const na=.04*m[i]**3*h[i]*(EL-50), pot=.04*n[i]**3*p[i]*(EL+90)
      leak[i]=EL+(na+pot)/.0001
    }
  }
  for(let i=0;i<N;i++) {
    axial[i]=l[i]+(i+1<N?l[i+1]:0)
    periax[i]=lp[i]+(i+1<N?lp[i+1]:0)
  }
  const samples=Math.ceil(duration/dt)+1, trace=()=>new Float64Array(samples)
  const t=trace(),V=trace(),Vnear=trace(),Ina=trace(),Ik=trace(),Ileak=trace(),Vdrive=trace(),Vpc=trace()
  const start=my?Math.round(3/dt):0, stride=Math.max(1,Math.round((my?.005:.02)/dt))
  const field=new Float32Array(Math.ceil(samples/stride)*N), passed=arr().fill(NaN)
  let peak=-Infinity,rest,maxResidual=0,charge=0
  const mOpen=trace(),slowOpen=trace(),kOpen=trace(),Icapacitive=trace(),Ipersistent=trace()
  for(let step=my?1-start:0;step<samples;step++){
    if((step+start)%128===0)yield (step+start)/(samples+start)
    const ms=step*dt
    // Charge-preserving stimulus even when the pulse edges straddle samples.
    const inject=amp*Math.max(0,Math.min(ms,onset+width)-Math.max(ms-dt,onset))/dt
    charge+=inject*dt
    if(lastVp)lastVp.set(vp)
    if(step>=0) {
      mOpen[step]=m[far]**3*h[far]
      slowOpen[step]=my?p[far]**3:0
      kOpen[step]=my?n[far]:n[far]**3*p[far]
    }
    for(let j=0;j<active.length;j++) {
      const i=active[j]
      ga[i]=area[i]*availability*(my?3*m[i]**3*h[i]+.01*p[i]**3:.04*m[i]**3*h[i])
      gk[i]=area[i]*(my?.08*n[i]:.04*n[i]**3*p[i])
    }
    // Backward Euler on intracellular and periaxonal potentials. Each row is
    // a symmetric 2×2 block. Schur elimination leaves an O(N) cable solve.
    for(let i=0;i<N;i++) {
      const beta=cm[i]+gl[i]+ga[i]+gk[i]
      const rhs=cm[i]*old[i]+leak[i]*gl[i]+50*ga[i]-90*gk[i]
      let a=beta+axial[i],b=-beta,d=beta+periax[i]+cg[i]+sheath[i]
      let r0=rhs+(i===drive?inject:0),r1=cg[i]*vp[i]-rhs
      if(i){
        a-=l[i]*l[i]*B00[i-1]; b-=lp[i]*l[i]*B01[i-1]; d-=lp[i]*lp[i]*B11[i-1]
        r0+=l[i]*y0[i-1]; r1+=lp[i]*y1[i-1]
      }
      const det=a*d-b*b
      if (!(det>0)) throw new Error('Ill-conditioned cable matrix.')
      B00[i]=d/det; B01[i]=-b/det; B11[i]=a/det
      y0[i]=B00[i]*r0+B01[i]*r1
      y1[i]=B01[i]*r0+B11[i]*r1
    }
    for(let i=N-1;i>=0;i--) {
      const a=i+1<N?l[i+1]*vi[i+1]:0,b=i+1<N?lp[i+1]*vp[i+1]:0
      vi[i]=y0[i]+B00[i]*a+B01[i]*b
      vp[i]=y1[i]+B01[i]*a+B11[i]*b
    }
    const j0=step%stride===0 && step>=0?step/stride*N:-1
    for(let i=0;i<N;i++){
      const v=vi[i]-vp[i]
      if(!(v>=-220 && v<=150))throw new Error('Voltage outside solver range. Reduce the test current.')
      if(ms>=onset && old[i]<0 && v>=0 && Number.isNaN(passed[i]))passed[i]=ms-dt*v/(v-old[i])
      if(opts.residual) {
        const out=(i?l[i]*(vi[i]-vi[i-1]):0)+(i+1<N?l[i+1]*(vi[i]-vi[i+1]):0)
        const ionic=ga[i]*(v-50)+gk[i]*(v+90)+gl[i]*(v-leak[i])
        const ax=out+ionic+cm[i]*(v-old[i])-(i===drive?inject:0)
        const op=(i?lp[i]*(vp[i]-vp[i-1]):0)+(i+1<N?lp[i+1]*(vp[i]-vp[i+1]):0)
        const outer=out+op+cg[i]*(vp[i]-lastVp[i])+sheath[i]*vp[i]-(i===drive?inject:0)
        maxResidual=Math.max(maxResidual,Math.abs(ax),Math.abs(outer))
      }
      if(j0>=0)field[j0+i]=v
      if(step>=0&&i===far)Icapacitive[step]=cm[i]*(v-old[i])
      old[i]=v
    }
    for(let j=0;j<active.length;j++) {
      const i=active[j]; alpha(gates,i,old[i],dt)
    }
    if(step>=0){
      const v=old[far]
      t[step]=ms;V[step]=v;Vnear[step]=old[near];Vdrive[step]=old[drive]
      Ina[step]=ga[far]*(v-50);Ik[step]=gk[far]*(v+90);Ileak[step]=gl[far]*(v-leak[far])
      Vpc[step]=my?vp[far-1]:0
      Ipersistent[step]=area[far]*.01*availability*slowOpen[step]*(v-50)
      if(!step)rest=v
      peak=Math.max(peak,v)
    }
  }
  const delay=passed[far]-passed[near]
  const span=c[far].x-c[near].x
  const propagated=Number.isFinite(delay)&&delay>0&&passed[near]>passed[drive]
  return {geom,t,V,Vnear,Vdrive,Ina,Ik,Ileak,Vpc,passed,field,stride,dt,T,availability,
    mOpen,kOpen,slowOpen,Ipersistent,Icapacitive,charge,
    amp,onset,width,rest,peak,maxResidual,propagated,delay,span,velocity:propagated?span/1000/delay:NaN,
    leakReversal:leak[far]}
}

// Local, illustrative deformation step. This is a graded response experiment,
// isolated from both population spike generation and the injected-current cable.
// Transfer constants are declared assumptions, not individual human fits.
export function transductionProbe(code,{load=.75,ramp=25}={}) {
  checked(load,0,1,'Mechanical drive')
  checked(ramp,2,55,'Rise time')
  const adaptation={'FA-I':14,'SA-I':22,'FA-II':3,'SA-II':67}[code]
  if(!adaptation)throw new RangeError('A cutaneous FA or SA class is required.')
  const N=1201,dt=.25,threshold=-54
  const vector=()=>new Float64Array(N)
  const t=vector(),x=vector(),transient=vector(),terminal=vector()
  const merkel=code==='SA-I'?vector():null
  let a=0,cell=-65,neuron=-70,first=null,above=0,peak=-Infinity
  const passive=(v,e,tau,g)=>approach(v,e/(1+g),(1+g)/tau,dt)
  for(let i=0;i<N;i++){
    const ms=i*dt
    t[i]=ms
    x[i]=load*Math.max(0,Math.min(1,(ms-30)/ramp,(220+ramp-ms)/ramp))
    a=approach(a,x[i],1/adaptation,dt)
    transient[i]=Math.abs(x[i]-a)
    if(merkel){
      cell=passive(cell,-65,8,1.32*transient[i]+.34*x[i])
      merkel[i]=cell
    }
    const coupling=merkel?2.15*(cell+65)/65:code==='SA-II'?.51*x[i]:0
    const gain=code==='FA-II'?3.9:1.53
    neuron=passive(neuron,-70,4,gain*transient[i]+coupling)
    terminal[i]=neuron
    peak=Math.max(peak,neuron)
    if(neuron>=threshold){first??=ms;above+=dt}
  }
  return {t,x,transient,terminal,merkel,dt,load,ramp,adaptation,threshold,first,above,peak}
}
