/**
 * Nerve • right upper limb. Seeded statistical anatomy, not a donor reconstruction.
 * SI-derived units: geometry µm, trajectory mm, conduction m/s, time ms.
 * Records returned by the builders have no closures and can be transferred by worker.
 * Method, choices, evidence and limitations are in docs/nerv/population.md.
 */
export const VERSION = 'nerv-r1'
export const ROOTS = ['C5','C6','C7','C8','T1']
export const DIGITS = ['Palm','Thumb','Index','Middle','Ring','Little']
export const NERVES = [
  'Median','Ulnar','Superficial radial','Median palmar cutaneous',
  'Dorsal ulnar cutaneous','Palmar ulnar cutaneous','Posterior interosseous',
  'Median · forearm','Ulnar · forearm','Radial · forearm','Musculocutaneous',
  'Axillary','Radial · arm','Medial cutaneous','Median · arm','Ulnar · arm',
  'Other plexus branch'
]
export const REGIONS = ['Palmar skin','Dorsal skin','Intrinsic hand','Wrist joint','Forearm muscles','Other limb','Unresolved']
const [SENS,MOT,SYM,UNK] = ['sensory','motor','sympathetic','unknown']
function kind(code, name, group, modality, endpoint, conduction, adaptation, color, um, sd, lo, hi) {
  return {code,name,group,modality,endpoint,conduction,adaptation,color,um,sd,lo,hi}
}
// Parameters are explicit model priors. Bounds apply to outer fiber diameter.
export const KINDS = [
  kind('FA-I','FA-I',SENS,'Contact and slip','Meissner corpuscles','Aβ','Rapid','#02867f',9.9,1.35,6.8,12.5),
  kind('SA-I','SA-I',SENS,'Pressure and edges','Merkel cell–neurite complexes','Aβ','Slow · irregular','#b14427',9.7,1.4,6.8,12.5),
  kind('FA-II','FA-II',SENS,'Vibration','Pacinian corpuscle','Aβ','Rapid','#4868b8',10.45,1.35,6.8,12.5),
  kind('SA-II','SA-II',SENS,'Skin strain','Stretch ending · morphology uncertain','Aβ','Slow · regular','#97701c',9.7,1.4,6.8,12.5),
  kind('HA','Hair afferent',SENS,'Hair movement','Hair follicle','Aβ','Rapid','#3e929d',8.2,1.5,5.5,12.2),
  kind('Aδ-M','Fast nociceptor',SENS,'High mechanical threshold','Free ending','Aδ','Phasic','#c24e32',3.5,1.05,1.5,5.5),
  kind('Aδ-C','Cold afferent',SENS,'Cooling','Free ending','Aδ','Phasic–tonic','#4975a2',3.1,1.08,1.3,5.5),
  kind('C-MH','Polymodal nociceptor',SENS,'Mechanical and heat','Free ending','C','Variable','#a93551',0.88,0.2,0.3,1.45),
  kind('C-W','Warm afferent',SENS,'Warming','Free ending','C','Phasic–tonic','#d17920',0.84,0.18,0.33,1.4),
  kind('C-LT','Low-threshold C',SENS,'Gentle stroking','Low-threshold cutaneous ending','C','Intermediate','#838549',0.97,0.2,0.4,1.48),
  kind('Ia','Primary spindle',SENS,'Length and velocity','Muscle spindle · annulospiral ending','Aα','Dynamic and static','#64723c',14.9,1.8,11,19),
  kind('Ib','Tendon organ',SENS,'Tension','Golgi tendon organ','Aα','Dynamic and static','#438174',14.2,1.75,10.5,18.8),
  kind('II','Secondary spindle',SENS,'Muscle length','Muscle spindle · flower spray','Aβ','Static','#80864a',9.2,1.4,6,12.8),
  kind('III','Group III muscle',SENS,'Mechanical load','Thin muscle afferent','Aδ','Dynamic','#af8055',3.1,1,1.4,5.3),
  kind('IV','Group IV muscle',SENS,'Metabolic load','Muscle free ending','C','Slow','#a3435d',0.82,0.17,0.32,1.39),
  kind('α','Alpha motor',MOT,'Somatic motor','Extrafusal motor end plates','Aα','Recruited','#ad4c75',13.7,2,9.5,18),
  kind('γ','Gamma motor',MOT,'Fusimotor','Intrafusal motor endings','Aγ','Recruited','#8a5197',6.1,1.3,3.5,9.1),
  kind('SS','Sudomotor',SYM,'Sweating','Eccrine sweat gland','C','Bursts','#2d8bad',0.78,0.19,0.29,1.35),
  kind('VS','Vasomotor',SYM,'Vascular tone','Vascular smooth muscle','C','Bursts','#905764',0.73,0.19,0.29,1.38),
  kind('U','Unresolved',UNK,'Unresolved','Unknown sensory ending','Undetermined','Unresolved','#88847e',0.88,0.22,0.38,1.45),
  kind('AJ','Joint afferent',SENS,'Joint movement','Articular receptor','Aβ','Dynamic','#667444',8.3,1.5,5.4,11.3),
  kind('C-C','Cold C afferent',SENS,'Cooling','Free ending','C','Phasic–tonic','#536fb5',0.84,0.16,0.34,1.42)
]
export const DEFAULTS = {scenario:'grip',digit:2,force:1.2,depth:1,speed:60,slip:1,direction:1,texture:1,temperature:37,trial:0}
export const DURATION = 6000
export const SECTIONS = {
  median:'Median nerve',ulnar:'Ulnar nerve',radial:'Superficial radial branches',wrist:'All wrist nerves',
  palmarMedian:'Median palmar cutaneous',dorsalUlnar:'Dorsal ulnar cutaneous',palmarUlnar:'Palmar ulnar cutaneous',pin:'Posterior interosseous · articular',
  foreMedian:'Distal forearm · median',foreUlnar:'Distal forearm · ulnar',foreRadial:'Distal forearm · superficial radial',
  outletMedian:'Carpal outlet · median',outletUlnar:'Guyon outlet · both divisions',thenar:'Recurrent thenar',deepUlnar:'Deep ulnar',superficialUlnar:'Superficial ulnar',
  branchRadial1:'Superficial radial · branch 1',branchRadial2:'Superficial radial · branch 2',branchRadial3:'Superficial radial · branch 3',
  armMedian:'Median · arm',armUlnar:'Ulnar · arm',armRadial:'Radial · arm',
  lateral:'Lateral cord',medial:'Medial cord',posterior:'Posterior cord',
  upper:'Upper trunk',middle:'Middle trunk',lower:'Lower trunk'
}
for (let d = 1; d <= 5; d++) {
  SECTIONS['digital'+d] = DIGITS[d]+' · proper palmar digital pair'
  SECTIONS['tips'+d] = DIGITS[d]+' · terminal arbor'
}
for (const L of ROOTS) {
  SECTIONS['mixed'+L] = L+' · mixed spinal nerve'
  SECTIONS['drg'+L] = L+' · dorsal root ganglion'
  SECTIONS['dorsal'+L] = L+' · dorsal root'
  SECTIONS['ventral'+L] = L+' · ventral root'
}
const PI = Math.PI, TAU = PI*2
const clip = (x,a,b) => x < a ? a : x > b ? b : x
const unit = v => clip(v,0,1)
function hash(x) {
  x = Math.imul(x ^ x>>>16,0x7feb352d)
  x = Math.imul(x ^ x>>>15,0x846ca68b)
  return (x ^ x>>>16) >>> 0
}
const U = a => hash(a) * (1/4294967296)
function rng(seed) {
  let x = hash(seed)
  return () => U(x = (x+0x9e3779b9)|0)
}
function normal(u) {
  return Math.sqrt(-2 * Math.log(1-u()))*Math.cos(TAU*u())
}
function choose(weights,u) {
  let j = 0
  while (j+1 < weights.length && (u-=weights[j]) >= 0) j++
  return j
}
function keySeed(k) {
  let a = 39
  for (let i=0;i<k.length;++i) a=hash(a^k.charCodeAt(i))
  return a
}
const byDigit = [
  [0,.32,.41,.25,.02], [0,.85,.15,0,0], [0,.45,.52,.03,0], [0,.09,.82,.09,0], [0,.02,.30,.66,.02], [0,0,.04,.86,.10]
]
const medHand = [0,0,.03,.56,.41]
const ulnHand = [0,0,0,.55,.45]
const ulnSkin = [[0,0,0,.76,.24],[0,0,0,.88,.12],[0,0,0,.89,.11]]
const proximal = [[0,.11,.51,.36,.02],[0,0,0,.70,.30],[0,.16,.54,.30,0]]
function weights(nerve,d,region) {
  if (region===2) return nerve===0?medHand:ulnHand
  if (nerve===1 || nerve===4 || nerve===5) return ulnSkin[d ? d===4?1:2 : 0]
  if (nerve===2 && !d) return [0,.61,.34,.05,0]
  if (nerve===6) return [0,.11,.65,.24,0]
  if (nerve>=7 && nerve<=9) return proximal[nerve-7]
  return byDigit[d]
}
const upper = [23300,36353,39653,31156,26507]  // NF200 profile counts in Liu et al. Table 1
const motor = [7841,7048,8467,5883,5788]
const sum = arr => arr.reduce((a,b)=>a+b,0)
const handKeys=['median','ulnar','radial','palmarMedian','dorsalUlnar','palmarUlnar','pin']
const bodyKeys=['armMedian','armUlnar','armRadial']
const handMuscles = [
  ['Abductor pollicis brevis','Opponens pollicis','Flexor pollicis brevis · superficial','First lumbrical','Second lumbrical'],
  ['Adductor pollicis','First dorsal interosseous','Other interossei','Third lumbrical','Fourth lumbrical','Hypothenar group','Palmaris brevis']
]
const distalNames = ['Wrist joint','Flexor digitorum superficialis','Flexor digitorum profundus · ulnar','Extensor digitorum','Anterior arm','Deltoid compartment','Posterior arm','Medial arm skin','Proximal median distribution','Proximal ulnar distribution','Other upper limb']
function muscleKind(r) {
  return r<.23 ? 10 : r<.4 ? 11 : r<.61 ? 12 : r<.78 ? 13 : 14
}
function cutaneousKind(r,hairy=false) {
  if (r<.205) return 5
  if (r<.271) return 6
  if (r<.282) return 21
  if (r<.68) return 7
  if (r<.75) return 8
  if (r<(hairy?.79:.752)) return 9
  if (r<.86) return 17
  if (r<.97) return 18
  return 19
}
function touch(r) { return r<.43 ? 0 : r<.68 ? 1 : r<.81 ? 2 : 3 }
function hairTouch(r) { return r<.53 ? 4 : r<.83 ? 5 : 6 }
function fine(r) { return r<.5 ? 7 : r<.595 ? 8 : r<.615 ? 21 : r<.66 ? 9 : r<.815 ? 17 : r<.97 ? 18 : 19 }
const intrinsic = (u) => u<.78 ? 15 : 16
const padDigit=(v,u) => v===0 ? (u<.08?0:u<.386?1:u<.65?2:u<.875?3:4) : (u<.12?0:u<.45?4:5)
function familiar(p,id) { return (hash(id ^ (p.seed+0x71ae95)) % 100000) / 100000 }
const groupOf = (p,id) => KINDS[p.kind[id]].group
function commonNerve(n) {
  return n===0 || n===3 || n===7 || n===14 ? 0 : n===1 || n===4 || n===5 || n===8 || n===15 ? 1 : n===2 || n===6 || n===9 || n===12 ? 2 : -1
}
function levelNerve(level,r,v) {
  if (level===0) return r<.4 ? 10 : r<.82 ? 11 : r<.94 ? 12 : 16
  if (level===1) return r<.32 ? 10 : r<.5 ? 11 : r<.68 ? 12 : r<.704 ? 14 : 16
  if (level===2) return r<.032 ? 14 : r<.35 ? 12 : r<.56 ? 10 : 16
  if (r<.011) return 15
  if (r<.031) return 14
  return !v && r<.4 ? 13 : level===3 && r<.52 ? 12 : 16
}
export function buildPopulation(opts={}) {
  const seed = opts.seed ?? 42, u = rng(seed)
  // Alternative smaller sensory scenario targets approximately 350k somatic paths.
  const capacity=opts.scenario==='capacity'
  const sensoryTotal = capacity?1000000-sum(motor)-30700:opts.scenario==='limb' ? 350000-sum(motor) : 425409
  const sensory = upper.map(value=>Math.round(sensoryTotal*value/sum(upper)))
  sensory[2] += sensoryTotal-sum(sensory)
  const sympathetic = [2800,6200,7300,8900,5500]
  const n = sensoryTotal+sum(motor)+sum(sympathetic)
  const b8=()=>new Uint8Array(n),f32=()=>new Float32Array(n)
  const p = {
    n,seed,version:VERSION,scenario:capacity?'capacity':opts.scenario==='limb'?'limb':'drg',variant:opts.variant||'typical',
    kind:b8(),nerve:b8(),digit:b8(),root:b8(),region:b8(),muscle:b8(),cord:b8(),trunk:b8(),branch:b8(),
    diameter:f32(),axon:f32(),velocity:f32(),internode:f32(),length:f32(),rx:f32(),ry:f32(),
    ends:b8(),wristDistance:f32(),radialBranch:b8(),cross:b8(),fa:0,sa:0
  }
  const rem = [sensory.slice(),motor.slice(),sympathetic.slice()]
  let next = 0
  function add(nerve,kind,region,d=0,root=-1,muscle=0) {
    const id=next++, m=KINDS[kind], group=m.group
    if (root===-1) root=choose(weights(nerve,d,region),u())
    const a=group===MOT?1:group===SYM?2:0
    if (--rem[a][root]<0) throw Error('Root allocation exceeds prior at '+ROOTS[root]+' group '+a)
    p.nerve[id]=nerve
    p.kind[id]=kind
    p.region[id]=region
    p.digit[id]=d
    p.muscle[id]=muscle
    p.root[id]=root
    const diam=clip(m.um+normal(u)*m.sd,m.lo,m.hi)
    const bare=m.conduction==='C'||kind===19
    const g=bare?1:clip((nerve===2?.56:.605)+normal(u)*.044,.45,.76)
    const v = bare ? clip(1.25*diam+normal(u)*.14,.36,2.08)
      : kind<=3 ? clip(5.92*diam+normal(u)*2.0,36,73)
      : clip((m.conduction==='Aδ'?4.45:5.72)*diam+normal(u)*1.8,3,116)
    p.diameter[id]=diam
    p.axon[id]=diam*g
    p.velocity[id]=v
    p.internode[id]=bare?0:diam*(83+26*u())
    const angle=TAU*u(), rr=Math.sqrt(u())
    p.rx[id]=rr*Math.cos(angle)
    p.ry[id]=rr*Math.sin(angle)
    // Ulnar and radial sides of the ring digit are complementary in the reference anatomy.
    if (d===4) p.rx[id]=(nerve===0?-1:1)*Math.abs(p.rx[id])
    p.ends[id]=kind<=1 ? 1+Math.floor(u()*5) : kind===3||kind===4 ? 1+Math.floor(u()*3) : 1
    p.radialBranch[id]=nerve===2 ? d===1?1 : d===2?2 : d?3 : 1+Math.floor(3*u()) : 0
    const trunk=root<2?0:root===2?1:2
    p.trunk[id]=trunk
    const cn=commonNerve(nerve)
    p.cord[id]=cn===2||nerve===11?2:cn===1||nerve===13||trunk===2?1:0
    // Variant exchanges a subset of fourth-digit afferents via an ulnar-to-median communicating branch.
    p.cross[id]=p.variant==='communication' && d===4 && nerve===1 && region===0 && U(id^seed)<.15 ? 1:0
    const wristToEnd = region===2 ? 33+47*u() : region===3 ? 10+12*u() :
      d ? [0,111,154,168,157,141][d]+20*u()-9 : 39+42*u()
    const total=nerve<7 ? wristToEnd+593+77*u()+root*5
      : nerve<10 ? 436+103*u() : 213+204*u()
    p.length[id]=group===SYM?total+33:total
    p.wristDistance[id]=nerve<7?wristToEnd:0
    p.branch[id]=nerve===0 && region===2 ? (muscle<3 ? 1 : 2)
      : nerve===1 ? (region===2 && muscle!==6 ? 3 : 4) : 0
  }
  function mainTrunk(nerve,total,tactile,nMotor,nMuscle) {
    for (let i=0;i<total;i++) {
      if (i<tactile) add(nerve,touch(u()),0,padDigit(nerve,u()))
      else if (i<tactile+nMotor+nMuscle) {
        const muscle=Math.floor(u()*handMuscles[nerve].length)
        add(nerve,i<tactile+nMotor?intrinsic(u()):muscleKind(u()),2,0,muscle===6?4:-1,muscle)
      } else add(nerve,cutaneousKind(u()),0,padDigit(nerve,u()))
    }
  }
  mainTrunk(0,42811,11300,470,862)
  mainTrunk(1,26610,4800,1230,1900)
  for (let i=0;i<16495;i++) {
    const d=u()
    add(2,i<6495?hairTouch(u()):fine(u()),1,d<.26?0:d<.53?1:d<.79?2:d<.98?3:4)
  }
  // First palmar sub-branch includes an explicit sample of 620 myelinated and 2037 unmyelinated fibers.
  const palmarStart=next
  for(let i=0;i<4237;i++){
    const j=i<2657?i:i-2657
    add(3,j<(i<2657?620:380) ? (j<(i<2657?350:200)?touch(u()):5) : fine(u()),0)
  }
  p.palmarStart=palmarStart
  for(let i=0;i<5840;i++) add(4,i<2150?hairTouch(u()):fine(u()),1,u()<.33?0:u()<.5?4:5)
  for(let i=0;i<2010;i++) add(5,i<350?touch(u()):cutaneousKind(u()),0)
  for(let i=0;i<1080;i++) add(6,i<180?20:u()<.44?5:7,3)
  p.wristN=next
  for(let nerve=7;nerve<=9;nerve++){
    const nv=[7100,4300,8300][nerve-7]
    for(let i=0;i<nv;i++) add(nerve,i<nv*.24?intrinsic(u()):muscleKind(u()),4)
  }
  p.distalN=next
  for(let l=0;l<5;l++){
    for(let t=0;t<3;t++) {
      while (rem[t][l]>0) {
        const n=levelNerve(l,u(),t===1)
        const x=u()
        const k=t===1?intrinsic(u()):t===2?(u()<.45?17:18)
          :x<.11?19:x<.3?4:x<.39?5:x<.53&&n!==13?muscleKind(u()):x<.91?7:21
        add(n,k,k===19?6:5,0,l)
      }
    }
  }
  if (next!==n) throw Error('Inconsistent anatomy allocation')
  ;[p.fa,p.sa]=samplePair(p,2)
  return p
}

export function samplePair(p,digit=2) {
  const ids=[-1,-1],best=[Infinity,Infinity]
  for (let i=0;i<p.wristN;++i) {
    const k=p.kind[i]
    if(k>1||p.digit[i]!==digit) continue
    const score=p.rx[i]**2+p.ry[i]**2+.09*(1-familiar(p,i))
    if (score<best[k]) { ids[k]=i; best[k]=score }
  }
  return ids
}

// Routing uses the same predicates for inspection, section count and graph export.
// Peripheral sensory paths are traversed distal to proximal. Motor and postganglionic
// paths are traversed from their respective efferent origins toward the hand.
const trunkKeys=['upper','middle','lower'],cordKeys=['lateral','medial','posterior']
const endKeys=['thenar',null,'deepUlnar','superficialUlnar']
const foreKeys=['foreMedian','foreUlnar','foreRadial']
const terminal = (p,id) => p.region[id]===0 && p.digit[id]>0 && p.nerve[id]<2
function matches(p,id,key) {
  const n=p.nerve[id]
  switch (key) {
    case 'median':return n===0
    case 'ulnar':return n===1
    case 'radial':return n===2
    case 'palmarMedian':return n===3
    case 'dorsalUlnar':return n===4
    case 'palmarUlnar':return n===5
    case 'pin':return n===6
    case 'wrist':return n<7
    case 'foreMedian':return n===0||n===3
    case 'foreUlnar':return n===1||n===4||n===5
    case 'foreRadial':return n===2
    case 'outletMedian':return n===0
    case 'outletUlnar':return n===1
    case 'thenar':return p.branch[id]===1
    case 'deepUlnar':return p.branch[id]===3
    case 'superficialUlnar':return p.branch[id]===4
    case 'armMedian':return commonNerve(n)===0
    case 'armUlnar':return commonNerve(n)===1
    case 'armRadial':return commonNerve(n)===2
    case 'lateral':return p.cord[id]===0
    case 'medial':return p.cord[id]===1
    case 'posterior':return p.cord[id]===2
    case 'upper':return p.trunk[id]===0
    case 'middle':return p.trunk[id]===1
    case 'lower':return p.trunk[id]===2
  }
  if(key.startsWith('branchRadial')) return p.radialBranch[id]===+key.slice(-1)
  if(key.startsWith('digital')||key.startsWith('tips')) return terminal(p,id) && p.digit[id]===+key.slice(-1)
  if(!key.endsWith(ROOTS[p.root[id]])) return false
  if(groupOf(p,id)===SYM) return false
  if(key.startsWith('mixed')) return true
  if(key.startsWith('ventral')) return groupOf(p,id)===MOT
  return groupOf(p,id)!==MOT
}
export function stationOf(p,id) {
  const n=p.nerve[id]
  return handKeys[n] || bodyKeys[commonNerve(n)] || cordKeys[p.cord[id]]
}
function shoulder(p,id) {
  return p.length[id]- (groupOf(p,id)===SYM?33:0)
}
// Piecewise length parameter in millimetres, measured from the signal origin.
// Branch b marks a distinct terminal twig. The response generator resolves its
// transduction sites into one propagated parent spike train.
function mm(p,id,key,b=0) {
  const total=p.length[id], L=shoulder(p,id), wrist=p.wristDistance[id], n=p.nerve[id]
  let d
  if(key.startsWith('tips')) d=b===0?.35:3.45+.32*b
  else if(key.startsWith('digital')) d=wrist-73
  else if(key.startsWith('outlet')) d=wrist-22
  else if(key==='deepUlnar'||key==='superficialUlnar'||key==='thenar') d=wrist-28
  else if(key.startsWith('fore')) d=wrist+101
  else if(key.startsWith('arm')) d=n<7?wrist+.65*(L-wrist):.68*(L-140)
  else if(key==='posterior'||key==='lateral'||key==='medial') d=L-140
  else if(key==='upper'||key==='middle'||key==='lower') d=L-93
  else if(key.startsWith('mixed')) d=L-44
  else if(key.startsWith('drg')) d=L-33
  else if(key.startsWith('dorsal')&&key!=='dorsalUlnar'||key.startsWith('ventral')) d=L-8
  else d=wrist
  d=clip(d,0,L)
  const group=groupOf(p,id)
  return group===MOT||group===SYM?total-d:d
}
function conductionTime(p,id,key,d) {
  if(/^dorsal[CT]/.test(key)) {
    const central=Math.max(0,d-p.length[id]+33)
    const taper=p.internode[id]?.87:.7
    return (d-central)/p.velocity[id]+central/(taper*p.velocity[id])
  }
  return d/p.velocity[id]
}
export function path(p,id) {
  if(!(id>=0 && id<p.n)) return []
  const n=p.nerve[id],root=ROOTS[p.root[id]],cn=commonNerve(n)
  const keys=[]
  if (terminal(p,id)) keys.push('tips'+p.digit[id],'digital'+p.digit[id])
  if (endKeys[p.branch[id]-1]) keys.push(endKeys[p.branch[id]-1])
  if(n===0||n===1) keys.push(n?'outletUlnar':'outletMedian')
  if(n===2) keys.push('branchRadial'+p.radialBranch[id])
  if(n<7) keys.push(handKeys[n])
  if(n<6) keys.push(foreKeys[cn])
  if(cn>=0) keys.push(bodyKeys[cn])
  keys.push(cordKeys[p.cord[id]],trunkKeys[p.trunk[id]])
  const g=groupOf(p,id)
  if(g!==SYM) {
    keys.push('mixed'+root)
    if(g===MOT) keys.push('ventral'+root)
    else keys.push('drg'+root,'dorsal'+root)
  }
  if(g===MOT||g===SYM) keys.reverse()
  return keys.map(key=>{
    const d=mm(p,id,key)
    return {key,name:SECTIONS[key],distance:d,delay:conductionTime(p,id,key,d)}
  })
}
function target(p,id) {
  const reg=p.region[id],n=p.nerve[id],digit=p.digit[id]
  if(p.kind[id]===19 || reg===6) return 'Unresolved'
  if(reg===2) return handMuscles[n][p.muscle[id]]
  if(n>=6) return distalNames[n-6]
  if(!digit) return ['Palm','Palm','Dorsoradial hand','Thenar palm','Dorsoulnar hand','Hypothenar palm'][n]
  const pad=reg===0? ' pad':' dorsum'
  return DIGITS[digit]+pad
}
function origin(p,id) {
  const g=groupOf(p,id)
  return g===MOT?ROOTS[p.root[id]]+' ventral horn':g===SYM?'Sympathetic chain':target(p,id)
}
export function describe(p,id) {
  if(!Number.isInteger(id)||id<0||id>=p.n) return null
  const m=KINDS[p.kind[id]], n=p.nerve[id], R=ROOTS[p.root[id]], t=target(p,id)
  const side=m.group===MOT||m.group===SYM
  const way=path(p,id)
  const names=way.map(a=>a.name)
  if(p.cross[id]) names.splice(2,0,'Median–ulnar communicating branch')
  const nerve=NERVES[n], root=m.group===SYM?'Sympathetic chain':R
  const prior=n<10 ? weights(n,p.digit[id],p.region[id]).slice() : []
  return {
    ...m,id,code:m.code,kind:m.name,name:'Right '+t.toLowerCase()+' · '+nerve+' · '+m.code,
    nerve,digit:p.digit[id],target:t,root,rootLevel:R,probabilities:m.group===SYM||p.muscle[id]===6?[]:prior,
    region:REGIONS[p.region[id]],diameter:p.diameter[id],axon:p.axon[id],velocity:p.velocity[id],
    gRatio:p.internode[id] ? p.axon[id]/p.diameter[id] : null,
    internode:p.internode[id],length:p.length[id],route:names,direction:side?'Efferent':'Afferent',
    origin:origin(p,id),terminus:side?t:R+' spinal cord',confidence:m.group===UNK?'Unresolved':'Inferred · synthetic',
    subfields:p.ends[id],crossing:!!p.cross[id],stations:way,rf:[p.rx[id],p.ry[id]],
    somaId:m.group===SYM?'SG-'+id:m.group===MOT?'MN-'+id:'DRG-'+id
  }
}

// Cross-sections. Only the currently requested slice is materialized.
// A fascicle lives in a rotated elliptical coordinate chart; 64 continuous
// contour samples give the radius relative to this chart. Packets must clear
// each other and the perineurial inner boundary before placement is accepted.
const countTargets = {
  median:20,ulnar:14,foreMedian:20,foreUlnar:14,foreRadial:7,
  outletMedian:18,deepUlnar:7,superficialUlnar:10,thenar:3,
  palmarMedian:4,dorsalUlnar:5,palmarUlnar:3,pin:2,
  branchRadial1:3,branchRadial2:2,branchRadial3:2,
  armMedian:17,armUlnar:15,armRadial:19
}
const stationSize = { median:8.6,ulnar:5.3,foreMedian:8.7,foreUlnar:6.6,outletMedian:8.4 }
const stationAspect = {median:1.42,foreMedian:1.25,foreUlnar:1.16,ulnar:1.19,outletMedian:1.55}
function boundary(u) {
  const phase=[TAU*u(),TAU*u(),TAU*u(),TAU*u()]
  return Float32Array.from({length:64},(_,i)=>{
    const t=TAU*i/64
    return 1+.035*Math.cos(3*t+phase[0])+.026*Math.sin(4*t+phase[1])+.014*Math.cos(7*t+phase[2])+.006*Math.sin(11*t+phase[3])
  })
}
function sampleShape(profile,angle) {
  const i=angle*(64/TAU)+64,j=i|0
  return profile[j&63]+(i-j)*(profile[(j+1)&63]-profile[j&63])
}
export function bundlePoint(b,theta,dilation=1) {
  const a=b.angle, k=dilation*sampleShape(b.shape,theta)
  const x=k*b.rx*Math.cos(theta), y=k*b.ry*Math.sin(theta)
  return {x:b.x+x*Math.cos(a)-y*Math.sin(a),y:b.y+x*Math.sin(a)+y*Math.cos(a)}
}
export function insideBundle(b,x,y) {
  const dx=x-b.x,dy=y-b.y,c=Math.cos(b.angle),sn=Math.sin(b.angle)
  const xx=(c*dx+sn*dy)/b.rx, yy=(c*dy-sn*dx)/b.ry
  return xx*xx+yy*yy<=sampleShape(b.shape,Math.atan2(yy,xx))**2
}
function baseSlice(key,n) {
  const f=()=>new Float32Array(n)
  return {key,name:SECTIONS[key],n,ids:new Uint32Array(n),x:f(),y:f(),r:f(),inner:f(),distance:f(),delay:f(),branch:new Uint8Array(n),
    f:new Uint16Array(n),remak:new Int32Array(n).fill(-1),rx:0,ry:0,bundles:[],cells:[],somas:[],parts:[]}
}
function sliceForKey(p,key) {
  const limit=countTargets[key]&& !key.startsWith('arm') || key==='outletUlnar'||key.startsWith('digital')||key.startsWith('tips') ? p.wristN : p.n
  const tips=key.startsWith('tips')
  const central=/^dorsal[CT]/.test(key)
  const first=key.startsWith('digital')||tips ? p.palmarStart : limit
  const ids=[],branches=[]
  for(let i=0;i<first;i++){
    if(key!=='capacity' && !matches(p,i,key)) continue
    const m=tips?p.ends[i]:1
    for(let b=0;b<m;b++) { ids.push(i);branches.push(b) }
  }
  const s=baseSlice(key,ids.length)
  s.ids.set(ids);s.branch.set(branches)
  for(let i=0;i<s.n;i++) {
    const id=s.ids[i],d=mm(p,id,key,s.branch[i])
    s.distance[i]=d
    s.delay[i]=conductionTime(p,id,key,d)
    // At the terminal inspection plane, daughter neurites have lost their proximal myelin.
    s.r[i]=tips? Math.min(1.35,p.axon[id]*.5/Math.sqrt(p.ends[id])) : .5*p.diameter[id]
    s.inner[i]=tips?s.r[i]:.5*p.axon[id]
    if(central) {
      const taper=p.internode[id]?.87:.70
      s.r[i]*=taper
      s.inner[i]*=taper
    }
  }
  return s
}
function partitions(p,s,u) {
  const key=s.key, n=s.n, num=key==='capacity'?256:countTargets[key] || (key.startsWith('digital')?7:key.startsWith('tips')?10
    :key.startsWith('ventral')?7:key.startsWith('drg')||key.startsWith('dorsal')?17
    :key.startsWith('mixed')?18:Math.round(15+Math.sqrt(n/550)))
  const groups=Array.from({length:num},()=>[])
  // Non-uniform area and partial somatotopy, with non-exclusive territories.
  const w=Float64Array.from(groups,()=>.53+1.02*u())
  let total=sum(w)
  const lookup=new Uint16Array(512)
  for(let k=0;k<lookup.length;k++) {
    let x=total*(k+.5)/lookup.length,j=0
    while(j+1<num && (x-=w[j])>0) j++
    lookup[k]=j
  }
  for(let i=0;i<n;i++) {
    const id=s.ids[i]
    let v=u()
    if(u()<.48) {
      const zone=s.ids[i]<p.wristN?(p.digit[id]||p.nerve[id]+2):p.nerve[id]
      v=(zone*.38197+.35*u()+.035*p.kind[id])%1
    }
    let f=lookup[Math.floor(v*lookup.length)]
    if(key.startsWith('digital')) f=(p.rx[id]<0?0:3)+Math.floor(v*(p.rx[id]<0?3:4))
    if(key.startsWith('branchRadial')) f=Math.floor(v*num)
    if(p.variant==='bifid'&&key==='median') f=(p.digit[id]>2?10:0)+Math.floor(v*10)
    groups[f].push(i)
    s.f[i]=f
  }
  return groups
}
function cellRecord(id,type,x,y,rx,ry,angle,f,parent=-1) {
  return {id,type,x,y,rx,ry,angle,f,parent}
}
function candidates(p,s,list,u,f) {
  const packs=[],bare=[[],[]]
  const tips=s.key.startsWith('tips')
  function cell(type,r,h,parent=-1) {
    const j=packs.length
    packs.push({r:r+.45,i:-1,cell:cellRecord(s.key+'-'+f+'-'+j,type,0,0,r,h,TAU*u(),f,parent)})
  }
  for(const i of list) {
    if(s.r[i]===s.inner[i]&&!tips) {
      bare[groupOf(p,s.ids[i])===SYM ? 1 : 0].push(i)
    } else {
      const nucleus=!tips&&u()<.017
      const radius=s.r[i]
      // Reserve an eccentric packet for a myelinating Schwann nucleus when it cuts the plane.
      packs.push({r:radius+(nucleus?3.7:.42),i,nucleus})
    }
  }
  for (const members of bare) {
    for(let j=0;j<members.length;){
      const m=Math.min(members.length-j,3+Math.floor(10*u()))
      const ids=members.slice(j,j+m)
      j+=m
      const center=m>6?1:0, ring=m-center
      let max=0
      for(const i of ids) max=Math.max(max,s.r[i])
      const space=(max+.14)
      const radius=m===1?0:space*Math.max(center?2.22:1.04,1.17/Math.sin(PI/ring))
      packs.push({r:radius+max+.69,i:-1,ids,radius})
    }
  }
  // Endoneurial cells and capillary profiles have their own collision envelopes.
  for(let i=0;i<list.length/38;i++) {
    const t=u()
    if(t<.62)cell('Endoneurial fibroblast',4.2+1.8*u(),1.1+.7*u())
    else if(t<.75)cell('Macrophage',4.8+1.8*u(),2.7+u())
    else if(t<.82)cell('Mast cell',4.1+1.3*u(),3.3+.7*u())
    else cell('Capillary',4.7+1.9*u(),3.4+.85*u())
  }
  // Broad radius buckets place large objects first while preserving local variation.
  const bins=Array.from({length:45},()=>[])
  let area=0
  for(const pack of packs) { bins[Math.min(44,Math.floor(pack.r*3))].push(pack); area+=pack.r**2 }
  const order=[]
  for(let i=bins.length-1;i>=0;i--) for(const item of bins[i]) order.push(item)
  return {order,area}
}
// Grid pitch exceeds twice the largest possible reserved radius.
function fill(b,order,u) {
  const {rx,ry,shape}=b, pitch=30,lim=Math.min(rx,ry)
  const n=Math.ceil(rx*2.3/pitch)+8,height=Math.ceil(ry*2.3/pitch)+8
  const head=new Int32Array(n*height),next=new Int32Array(order.length)
  for(let i=0;i<order.length;i++) {
    const obj=order[i]
    let accepted=false
    attempt:for(let k=0;k<130;k++){
      const a=TAU*u()
      // Inward offset uses a Lipschitz bound on the angular shape field.
      const q=Math.sqrt(u())*(sampleShape(shape,a)-1.65*(obj.r+.58)/lim)
      const x=q*rx*Math.cos(a),y=q*ry*Math.sin(a)
      const h=Math.floor(x/pitch+n*.5)+Math.floor(y/pitch+height*.5)*n
      for (let row=h-n;row<=h+n;row+=n) for(let col=row-1;col<=row+1;col++) {
        for (let e=head[col];e!==0;e=next[e-1]) {
          const other=order[e-1]
          if((x-other.x)**2+(y-other.y)**2<(obj.r+other.r)**2) continue attempt
        }
      }
      next[i]=head[h]
      head[h]=i+1
      obj.x=x;obj.y=y;accepted=true
      break
    }
    if(!accepted) return false
  }
  return true
}
function buildBundle(p,s,list,u,f) {
  const {order,area} = candidates(p,s,list,u,f)
  const aspect=Math.sqrt(.75+.75*u())
  const radius=Math.max(32,Math.sqrt(area/(.372+.036*u())))
  const b={x:0,y:0,rx:radius*aspect,ry:radius/aspect,angle:TAU*u(),shape:boundary(u),f,n:list.length,wall:4.5+7*u()}
  for(let tries=0;!fill(b,order,u);tries++) {
    if(tries===12) throw Error('No packing solution for '+s.key+' fascicle '+f)
    b.rx*=1.046; b.ry*=1.046
  }
  const c=Math.cos(b.angle),sn=Math.sin(b.angle)
  const cells=[]
  let radiusMax=Math.max(...b.shape)
  for (const pack of order) {
    let x=c*pack.x-sn*pack.y, y=c*pack.y+sn*pack.x
    if (pack.cell) {
      const cell=pack.cell
      cell.x=x; cell.y=y
      cells.push(cell)
      if(cell.type==='Capillary') {
        const a=cell.angle
        cells.push(cellRecord(cell.id+'-e','Endothelial cell',x+Math.cos(a)*cell.rx*.8,y+Math.sin(a)*cell.rx*.8,1.55,.58,a+PI/2,f))
        if(u()<.6) cells.push(cellRecord(cell.id+'-p','Pericyte',x-Math.cos(a)*cell.rx*.92,y-Math.sin(a)*cell.rx*.92,1.85,.71,a+PI/2,f))
      }
    } else if(pack.ids) {
      const m=pack.ids.length, center=m>6?1:0
      const a=TAU*u(),group=pack.ids[0]
      const cell=cellRecord(s.key+'-R'+group,'Remak Schwann cell',x,y,pack.r-.11,pack.r-.11,a,f,s.ids[group])
      cell.profile=group
      cell.occupancy=m
      cells.push(cell)
      for(let j=0;j<m;j++){
        const i=pack.ids[j],r=j<center?0:pack.radius
        const t=a+TAU*(j+.075*(u()-.5))/(m-center)
        s.x[i]=x+r*Math.cos(t)
        s.y[i]=y+r*Math.sin(t)
        s.remak[i]=group
      }
    } else {
      const i=pack.i
      if(pack.nucleus) {
        const a=TAU*u()
        x-=1.7*Math.cos(a);y-=1.7*Math.sin(a)
        const v=s.r[i]+1.58
        cells.push(cellRecord(s.key+'-S'+s.ids[i],'Myelinating Schwann cell',x+Math.cos(a)*v,y+Math.sin(a)*v,2.55,1.46,a+PI/2,f,s.ids[i]))
      }
      s.x[i]=x;s.y[i]=y
    }
  }
  const per=Math.floor(TAU*Math.sqrt(b.rx*b.ry)/20)
  const offset=TAU*u()
  for(let j=0;j<per;j++) {
    const t=offset+TAU*(j+.15*u())/per
    const point=bundlePoint(b,t,1+b.wall*.48/Math.min(b.rx,b.ry))
    cells.push(cellRecord(s.key+'-P'+f+'.'+j,'Perineurial cell',point.x,point.y,4.5+2*u(),1.1+.35*u(),t+b.angle+PI*.5,f))
  }
  return {b,c,s:sn,cells,radiusMax}
}
function proj(a,x,y) {
  const {b,c,s,radiusMax}=a
  return Math.sqrt((b.rx*(x*c+y*s))**2+(b.ry*(y*c-x*s))**2)*radiusMax+b.wall+5
}
function placeBundles(expanded,aspect,u,split=false) {
  const n=expanded.length
  const start=TAU*u()
  let radius=0
  for(const a of expanded) radius+=a.b.rx*a.b.ry
  radius=Math.sqrt(radius/.61)
  for(let i=0;i<n;i++) {
    const a=expanded[i],t=start+2.39996*i
    const rr=radius*Math.sqrt((i+.25)/n)
    a.b.x=rr*aspect*Math.cos(t)
    a.b.y=rr*Math.sin(t)/aspect
    if(split) a.b.x=(i>=10?1:-1)*(Math.abs(a.b.x)+.21*radius)
  }
  if(n===1) {expanded[0].b.x=0;expanded[0].b.y=0}
  else for(let step=0;step<80;step++) {
    let moved=false
    for(let i=0;i<n;i++) {
      if(step<55 && !split) {
        const q=expanded[i], f=q.b
        const radiusMax=Math.max(f.rx,f.ry)*q.radiusMax+f.wall+5
        const L=Math.hypot(f.x/aspect,f.y*aspect)
        if(L+radiusMax>radius && L>0) {
          const k=1-.40*Math.min(.15,(L+radiusMax-radius)/L)
          f.x*=k;f.y*=k;moved=true
        }
      }
      const a=expanded[i],b=a.b
      for(let j=i+1;j<n;j++){
        const d=expanded[j],e=d.b,dx=e.x-b.x,dy=e.y-b.y
        const dist=Math.sqrt(dx*dx+dy*dy)||.01
        if(dist>1.1*(Math.max(b.rx,b.ry)+Math.max(e.rx,e.ry))+50) continue
        const x=dx/dist,y=dy/dist
        const overlap=proj(a,x,y)+proj(d,x,y)+(split&&i<10&&j>=10?120:10)-dist
        if(overlap>.001) {
          const factor=(overlap+.01)*.501
          b.x-=x*factor;b.y-=y*factor
          e.x+=x*factor;e.y+=y*factor
          moved=true
        }
      }
    }
    if(!moved) break
  }
  let ext=0,minScale=1
  for(let i=0;i<n;i++) for(let j=0;j<i;j++){
    const a=expanded[i],d=expanded[j],dx=a.b.x-d.b.x,dy=a.b.y-d.b.y,dist=Math.hypot(dx,dy)||.01
    const x=dx/dist,y=dy/dist
    minScale=Math.max(minScale,(proj(a,x,y)+proj(d,x,y)+3)/dist)
  }
  if(minScale>1)for(const a of expanded){a.b.x*=minScale;a.b.y*=minScale}
  for(const a of expanded) for(let k=0;k<64;k++) {
    const theta=TAU*k/64,x=Math.cos(theta)/aspect,y=Math.sin(theta)*aspect
    const len=Math.hypot(x,y)
    ext=Math.max(ext,a.b.x*x+a.b.y*y+len*proj(a,x/len,y/len))
  }
  return ext+54
}
function epineurium(s,u) {
  const bundles=s.bundles
  const total=Math.floor(PI*s.rx*s.ry/14500)
  const whole=[]
  // Stroma is excluded from the intrafascicular volume.
  for(let j=0;j<total;j++) {
    const random=u(),fat=random<.69
    const major=fat?15+20*u():random<.88?6+4*u():13+20*u()
    const minor=major*(fat?.68+.28*u():random<.88?.15+.14*u():.68+.27*u())
    attempt:for(let it=0;it<16;it++){
      const r=Math.sqrt(u())*(.976-major/Math.min(s.rx,s.ry)),t=u()*TAU
      const x=r*s.rx*Math.cos(t),y=r*s.ry*Math.sin(t)
      for(const b of bundles){
        const dx=x-b.x,dy=y-b.y
        if(dx*dx+dy*dy<(1.087*Math.max(b.rx,b.ry)+b.wall+major)**2) continue attempt
      }
      for(const a of whole) if((a.x-x)**2+(a.y-y)**2<(a.rx+major+1)**2) continue attempt
      const c=cellRecord(s.key+'-E'+j,fat?'Adipocyte':random<.88?'Epineurial fibroblast':'Vasa nervorum',x,y,major,minor,TAU*u(),-1)
      whole.push(c)
      break
    }
  }
  for(const c of whole)s.cells.push(c)
}
function unitSlice(p,key) {
  const u=rng(p.seed^keySeed(key))
  const s=sliceForKey(p,key)
  const groups=partitions(p,s,u)
  const expanded=groups.map((list,f)=>buildBundle(p,s,list,u,f))
  const a=Math.sqrt(stationAspect[key]||1.02+.21*u())
  const minArea=stationSize[key]||0
  const radius=Math.max(Math.sqrt(minArea*1e6/PI),placeBundles(expanded,a,u,p.variant==='bifid'&&key==='median'))
  s.rx=radius*a
  s.ry=radius/a
  for (const {b,cells} of expanded) {
    s.bundles.push(b)
    for(const c of cells) {
      c.x+=b.x;c.y+=b.y
      s.cells.push(c)
    }
  }
  for(let i=0;i<s.n;i++) {
    const b=s.bundles[s.f[i]]
    s.x[i]+=b.x;s.y[i]+=b.y
  }
  if(!/^(capacity|dorsalC|dorsalT|ventral|drg|tips)/.test(key)) epineurium(s,u)
  return s
}
const WRIST=[
  ['median',-3140,-6940],['ulnar',11440,-7970],
  ['branchRadial1',-20900,-1000],['branchRadial2',-20800,2780],['branchRadial3',-18400,4800],
  ['palmarMedian',-6600,-9680],['dorsalUlnar',18200,4860],['palmarUlnar',13700,-9850],['pin',-1300,7460]
]
function join(p,key,components) {
  const units=components.map(([part,x,y])=>({data:unitSlice(p,part),x,y}))
  if(key==='outletUlnar'||key==='radial') {
    const span=sum(units.map(v=>v.data.rx*2))+120*(units.length-1)
    let x=-span*.5
    for(const unit of units){unit.x=x+unit.data.rx;x+=unit.data.rx*2+120}
  }
  const s=baseSlice(key,sum(units.map(v=>v.data.n)))
  let offset=0
  for(const {data:d,x,y} of units) {
    const f=s.bundles.length
    s.parts.push({key:d.key,x,y,rx:d.rx,ry:d.ry,start:offset,end:offset+d.n,angle:0})
    for(const k of ['ids','r','inner','branch','distance','delay']) s[k].set(d[k],offset)
    for(let i=0;i<d.n;i++) {
      s.x[offset+i]=d.x[i]+x; s.y[offset+i]=d.y[i]+y
      s.f[offset+i]=d.f[i]+f
      if(d.remak[i]>=0) s.remak[offset+i]=offset+d.remak[i]
    }
    for (const b of d.bundles) {
      b.x+=x;b.y+=y;b.f+=f
      s.bundles.push(b)
    }
    for (const cell of d.cells) {
      cell.x+=x; cell.y+=y
      if(cell.f>=0) cell.f+=f
      if(cell.profile!=null) cell.profile+=offset
      s.cells.push(cell)
    }
    offset+=d.n
    s.rx=Math.max(s.rx,Math.abs(x)+d.rx)
    s.ry=Math.max(s.ry,Math.abs(y)+d.ry)
  }
  if(key==='wrist') {s.rx=26300;s.ry=15100}
  else {s.rx*=1.1;s.ry*=1.22}
  return s
}

const drgAtlas=new WeakMap()
const activeCore=new WeakMap()
function drgCore(p,key) {
  const prev=activeCore.get(p)
  if (prev?.key===key) return prev
  const s=unitSlice(p,key)
  activeCore.set(p,s)
  return s
}
const ROOT_LENGTH=[7600,8800,9900,9270,7900]
// Place ganglion somata in a tapered peri-axonal mantle. The full 3-D record
// stays stable while viewing thinner slabs. Only sensory / unresolved afferents
// receive a soma here. The stem is a side connection off the conducting path.
function populateSomas(p,level,sectionData) {
  let atlas=drgAtlas.get(p)
  if(!atlas){atlas=[];drgAtlas.set(p,atlas)}
  if(atlas[level]) return atlas[level]
  const s=sectionData || drgCore(p,'drg'+ROOTS[level]), n=s.n
  const scale=Math.max(1.34,Math.sqrt([14,17,18.86,17.5,15][level]*1e6/(PI*s.rx*s.ry)))
  const x=new Float32Array(n),y=new Float32Array(n),z=new Float32Array(n),r=new Float32Array(n)
  const u=rng(p.seed^(0x334a517+level)),length=ROOT_LENGTH[level]
  const rx=s.rx*scale,ry=s.ry*scale
  const pitch=80,nx=Math.ceil(2*rx/pitch)+6,ny=Math.ceil(2*ry/pitch)+6,nz=Math.ceil(length/pitch)+6
  const grid=new Int32Array(nx*ny*nz),next=new Int32Array(n),iMap=new Int32Array(p.n)
  const pos={x,y,z,r,rx,ry,length,ids:s.ids.slice(),iMap}
  for(let i=0;i<n;i++) {
    const id=s.ids[i]
    iMap[id]=i+1
    r[i]=clip(12+p.diameter[id]*1.27+2.5*normal(u),9,34)
    const radialMin=(1.008/scale)+(r[i]+5)/Math.min(rx,ry)
    const radialMax=1-(r[i]+5)/Math.min(rx,ry)
    let success=false
    attempt:for(let k=0;k<200;k++) {
      const a=u()*TAU,v=(u()-.5)*(length-95),taper=1-.14*(2*v/length)**2
      const rr=Math.sqrt(radialMin**2+((radialMax*taper)**2-radialMin**2)*u())
      const xx=rx*rr*Math.cos(a),yy=ry*rr*Math.sin(a)
      const g=Math.floor(xx/pitch+nx*.5)+Math.floor(yy/pitch+ny*.5)*nx+Math.floor(v/pitch+nz*.5)*nx*ny
      for(let b=g-nx*ny;b<=g+nx*ny;b+=nx*ny)
        for(let c=b-nx;c<=b+nx;c+=nx)
          for(let h=c-1;h<=c+1;h++)
            for(let e=grid[h];e>0;e=next[e-1]) {
              const j=e-1
              if((x[j]-xx)**2+(y[j]-yy)**2+(z[j]-v)**2<(r[j]+r[i]+6)**2)continue attempt
            }
      x[i]=xx;y[i]=yy;z[i]=v
      next[i]=grid[g];grid[g]=i+1
      success=true
      break
    }
    if (!success) throw Error('Soma packing failed at '+ROOTS[level]+', '+id)
  }
  atlas[level]=pos
  return pos
}
export function soma(p,id) {
  if(!Number.isInteger(id)||id<0||id>=p.n||groupOf(p,id)===MOT||groupOf(p,id)===SYM)return null
  const a=populateSomas(p,p.root[id]),i=a.iMap[id]-1
  return i<0?null:{id,x:a.x[i],y:a.y[i],z:a.z[i],r:a.r[i]}
}
function addSomaticLayer(p,s,opts) {
  const a=populateSomas(p,ROOTS.indexOf(s.key.slice(-2)),s)
  const z=clip(opts.z||0,-a.length*.5,a.length*.5)
  const thickness=clip(opts.thickness??80,.1,a.length)
  const scale=1-.14*(2*z/a.length)**2
  s.z=z;s.thickness=thickness;s.length=a.length;s.coreRx=s.rx;s.coreRy=s.ry
  s.rx=a.rx*scale;s.ry=a.ry*scale
  if(z!==0) {
    for(let i=0;i<s.n;i++) {
      s.distance[i]+=z/1000
      s.delay[i]=s.distance[i]/p.velocity[s.ids[i]]
    }
  }
  for(let i=0;i<a.ids.length;i++){
    const dz=Math.max(0,Math.abs(a.z[i]-z)-thickness*.5)
    if(dz>a.r[i]) continue
    const id=a.ids[i],x=a.x[i],y=a.y[i],r=Math.sqrt(a.r[i]**2-dz**2)
    s.somas.push({id,x,y,z:a.z[i],r,radius:a.r[i],profile:i})
    const count=Math.max(4,Math.floor(TAU*r/11))
    for(let k=0;k<count;k++) {
      const ang=TAU*(k+.2*U(id+k))/count
      s.cells.push(cellRecord(s.key+'-SG'+id+'.'+k,'Satellite glial cell',
        x+(r+1.5)*Math.cos(ang),y+(r+1.5)*Math.sin(ang),3.7,1.5,ang+PI/2,-1,id))
    }
  }
}
export function section(p,key='median',opts={}) {
  if(key==='capacity'&&p.scenario==='capacity'){
    const s=unitSlice(p,key)
    s.name='Synthetic load test'
    return s
  }
  if(!Object.hasOwn(SECTIONS,key))throw new RangeError('Unknown station '+key)
  if(key==='wrist')return join(p,key,WRIST)
  if(key==='radial')return join(p,key,[['branchRadial1',-1660,0],['branchRadial2',0,0],['branchRadial3',1660,0]])
  if(key==='outletUlnar') {
    const s=join(p,key,[['deepUlnar',-870,450],['superficialUlnar',790,-380]])
    for(let i=0;i<s.n;i++){
      const id=s.ids[i]
      s.distance[i]=mm(p,id,key)
      s.delay[i]=s.distance[i]/p.velocity[id]
    }
    return s
  }
  if(key.startsWith('drg')) {
    const core=drgCore(p,key)
    const s={...core,somas:[],cells:core.cells.slice(),distance:core.distance.slice(),delay:core.delay.slice()}
    addSomaticLayer(p,s,opts)
    return s
  }
  return unitSlice(p,key)
}

// Prescribed mechanics and independent sensory/motor point processes. All times
// below are biological milliseconds. Rendering never feeds back into the generator.
const smooth=x=>{ x=unit(x);return x*x*(3-2*x) }
function ramp(t,t0,t1){return smooth((t-t0)/(t1-t0))}
function pulse(t,lo,hi,edge){return ramp(t,lo,lo+edge)-ramp(t,hi-edge,hi)}
function bell(t,center,width){const d=(t-center)/width;return Math.exp(-d*d)}
function config(o={}) {
  const a={...DEFAULTS,...o}
  a.freq=clip(a.freq|| (a.scenario==='flutter'?30:225),1,500)
  a.speed=clip(a.speed,1,300)
  a.direction=a.direction>=0?1:-1
  a.texture=clip(a.texture,0,4)
  a.slip=clip(a.slip,0,3)
  a.force=clip(a.force,0,12)
  a.depth=clip(a.depth,0,8)
  return a
}
function mechanics(t,a){
  let force=0,depth=0,shear=0,slip=0,lift=0,motor=0,temperature=32,position=0,phase='Rest'
  let onset=0,offset=0,osc=0,load=0,strain=0,adjust=0
  const sign=a.direction,task=a.scenario
  if (task==='grip'||task==='pinch') {
    phase=t<155?'Approach':t<570?'Pinch':t<1250?'Lift':t<2510?'Hold':t<2765&&a.slip?'Slip':t<3060&&a.slip?'Correct':t<3890?'Hold':t<4370?'Set down':t<4740?'Release':'Rest'
    const contact=ramp(t,155,570)-ramp(t,4360,4740)
    lift=ramp(t,610,1250)-ramp(t,3890,4350)
    slip=bell(t,2650,83)*a.slip
    adjust=(ramp(t,2690,2970)-ramp(t,3400,3940))*a.slip
    force=a.force*contact*(1+.07*lift+.29*adjust-.11*slip)
    depth=a.depth*Math.sqrt(Math.max(0,force/(a.force||1.2)))
    shear=sign*a.force*(.43*lift+.13*slip-.04*adjust)
    motor=clip(a.force/1.2,0,2.5)*(ramp(t,45,460)-ramp(t,4250,4630))*(1+.21*lift+.42*adjust)
    onset=bell(t,313,143)*contact**.35+ .53*bell(t,436,172)*contact
    offset=bell(t,4625,126)*contact**.35
    load=bell(t,830,130)+bell(t,4190,92)
    position=sign*a.slip*.84*(ramp(t,2510,2770)-ramp(t,2800,3050))
  } else if (task==='edge') {
    const span=20000/a.speed
    const tt=t-430
    const t0=tt<0 ? -1 : tt%(span+550)
    const contact=pulse(t0,0,span,Math.min(24,span*.14))*unit((5800-t)/100)
    phase=contact>0?'Sweep':'Reposition'
    position=sign*clip(t0*a.speed/1000-10,-10,10)
    force=a.force*contact;depth=a.depth*contact;shear=force*.26*sign
  } else if (task==='tap') {
    const tt=(t+620)%980
    const contact=t<5120?pulse(tt,0,160,52):0
    force=contact*a.force;depth=contact*a.depth
    onset=bell(tt,35,18)*contact**.32;offset=bell(tt,131,20)*contact**.32
    phase=contact>0?'Tap':'Rest'
  } else if(task==='move') {
    const v=ramp(t,410,860)-ramp(t,4840,5400)
    motor=v*(.55-.44*Math.cos(TAU*(t-420)/1150))
    lift=v*(.5-.5*Math.cos(TAU*(t-525)/1150))
    position=lift*17
    strain=sign*lift
    phase=lift>.01?'Flex and extend':'Rest'
  } else if(task!=='rest') {
    const contact=pulse(t,250,4560,260)
    force=a.force*contact;depth=a.depth*contact
    onset=bell(t,371,90)*contact**.33;offset=bell(t,4430,92)*contact**.33
    if(contact>0)phase=task==='warm'?'Warming':task==='cool'?'Cooling':task==='stretch'?'Stretch':
      task==='flutter'?'Flutter':task==='vibration'?'Vibration':'Steady pressure'
    if(task==='warm'||task==='cool') temperature+= (task==='warm'?8:-12)*(ramp(t,300,1610)-ramp(t,4080,5320))
    if(task==='flutter'||task==='vibration') {
      osc=Math.sin(TAU*(t-250)*a.freq/1000)*contact*a.texture
      depth=Math.max(0,depth*(1+.25*osc))
      force=Math.max(0,force*(1+.19*osc))
    }
    if(task==='stretch') {
      strain=sign*(ramp(t,650,1640)-ramp(t,3440,4250))
      shear=a.force*.73*strain;position=strain*3.5
      load=bell(t,1145,280)+bell(t,3845,210)
    }
  }
  return {phase,force,depth,shear,slip,lift,motor,temperature,position,onset,offset,osc,load,strain,adjust}
}
export function stimulus(t,options) { return mechanics(t,config(options)) }

const BIN=10
const N_BINS=DURATION/BIN
function drives(a) {
  // Shared temporal drive functions. Rates are expected spike counts / second.
  const basis=Array.from({length:KINDS.length+4},()=>new Float32Array(N_BINS))
  const counts=new Uint8Array(basis.length)
  const level=Math.sqrt(a.force/1.2)*Math.sqrt(a.depth),texture=a.texture
  const adapt=a.scenario==='grip'?290:380
  for(let b=0;b<N_BINS;b++) {
    const t=(b+.5)*BIN,v=mechanics(t,a)
    const contact=Math.sqrt(v.force/1.2)*Math.sqrt(Math.max(0,v.depth))
    const rise=v.onset*level, fall=v.offset*level, change=Math.abs(v.load)*level
    const slip=v.slip*level*(.54+.46*texture)
    const edge=rise+fall
    const phasic=rise+.72*fall+.14*change
    const relax=Math.exp(-Math.max(0,t-adapt)/870)
    const motion=unit(Math.abs(v.lift-mechanics(t-BIN,a).lift)*50)
    const high=Math.max(0,v.depth-3.2)+Math.max(0,v.force-5)/3
    const heat=Math.max(0,v.temperature-33)
    const cold=Math.max(0,31-v.temperature)
    const cue=(v.motor>0||contact>0||v.lift>0) ? 1:0
    const load=.48*v.motor+.52*contact
    const d=basis
    d[0][b]=86*phasic+121*slip+7*change
    d[1][b]=contact*(28+17*relax)+54*rise+19*slip+6*change
    d[2][b]=28*edge+74*change+93*slip*texture
    d[3][b]=contact*12+7*rise
    d[4][b]=52*edge+32*slip+12*change
    d[5][b]=51*high
    d[6][b]=cold*2.5+14*bell(t,950,400)*unit(cold)
    d[7][b]=19*high+18*Math.max(0,heat-9)
    d[8][b]=heat*2.4+10*bell(t,900,420)*unit(heat)
    d[9][b]=4*contact+16*slip+6*rise
    d[10][b]=10*v.motor+48*motion+13*Math.abs(v.strain)
    d[11][b]=18*v.motor+8*load
    d[12][b]=12*v.motor+7*v.lift+8*Math.abs(v.strain)
    d[13][b]=7*Math.max(0,load-.65)+9*motion
    d[14][b]=3*Math.max(0,load-1.3)
    d[15][b]=v.motor
    d[16][b]=v.motor*.8+motion*.2
    d[17][b]=(cue*(1.3*bell(t,1150,192)+1.5*bell(t,3230,230))+heat*.19)
    d[18][b]=.5*bell(t,1720,220)+.6*bell(t,4520,196)+cold*.16
    d[20][b]=24*motion+9*Math.abs(v.strain)
    d[21][b]=cold*1.2
    d[22][b]=v.shear*17
    d[23][b]=v.position
    d[24][b]=contact
    d[25][b]=v.motor
    for(let k=0;k<counts.length;k++) if(d[k][b]!==0)counts[k]=1
  }
  return {a,basis,counts}
}
function prepared(p,id,stim,out) {
  const k=p.kind[id],nerve=p.nerve[id],d=p.digit[id],reg=p.region[id]
  if(k===19) return
  const {a,basis,counts}=stim
  const initial=hash((id+34512)^p.seed)
  const prop=familiar(p,id)
  const base=(k===3&&prop<.34?5.3*prop+.74:k===6?1.55*prop:k===8?1.3*prop:k===21?1.1*prop:
      (k===10||k===12)&&reg<=4?4.7+7*prop :k===17?.12*prop:k===18?.25*prop:0)
  const vibrate=(a.scenario==='flutter'||a.scenario==='vibration') && k<=2
  const edge=a.scenario==='edge'&&(k<=4||k===9)
  if(!base&&!counts[k]&&!vibrate&&!edge&&!(k===3&&counts[22])) return
  const involved=d===a.digit||((a.scenario==='grip'||a.scenario==='pinch')&&d===(a.digit===1?2:1))
  const muscle=k>=10&&k<=16
  const broad=k===2||k===3
  let spatial=1
  const x=p.rx[id]-(a.x||0),y=p.ry[id]-(a.y||0)
  if(reg>=5) spatial=0
  else if(reg===0||reg===1) {
    const side=(a.surface==='dorsal')===(reg===1)
    const spread=broad?.93:.38+.08*Math.min(2,a.depth)
    const radius=edge?y*y:x*x+y*y
    spatial=(side?1:k===2?.15:0)*(involved?1:k===2 ? .095: k===3 && !d ? .2:0)*Math.exp(-radius/(2*spread**2))
    if(k===17||k===18) spatial=involved?1:.45
  } else if(muscle) {
    const activeHand=nerve===0 || nerve===1&&p.muscle[id]<=2 || reg===4
    spatial=activeHand ? 1 : a.digit>=4 ? .9 : .13
  }
  if(!base && spatial<.002) return
  const fineTouch=k===0||k===1, motorUnit=k===15||k===16
  // A static, heterogeneous property field is distinct from the trial-dependent jitter.
  const gain=(.41+1.14*prop)*spatial
  const jitter=hash(initial^Math.imul((a.trial|0)+23,809))
  let seed=jitter
  const f=()=> U(seed=(seed+0x9e3779b9)|0)
  const baselineThreshold=.035+.22*U(initial+32)
  const firstHalfWidth=(k===3?.11:motorUnit?.22:k<=2?.38:.65)
  const minimumInterval=(k===2?1.8:k===0||k===1?2.5:p.internode[id]?3:7)
  const phase=U(initial+1)
  let previous=-100
  if (vibrate&&gain>.025&&a.force>0&&a.depth>0&&a.texture>0) {
    // Phase locking must be integrated on vibration cycles, not on the 10-ms envelope grid.
    const f0=a.freq, optimum=k===0?35:k===1?12:210
    const q=Math.exp(-.5*(Math.log(f0/optimum)/(k===1?.83:.99))**2)
    const capture=unit(q*gain*1.15*Math.sqrt(a.depth*a.force)*a.texture)
    const step=1000/f0, eps=Math.min(step*.1,.7)
    for(let t=300+phase*step;t<4500;t+=step) {
      const time=t+(f()-.5)*eps
      if(time-previous>=minimumInterval&&f()<capture*pulse(t,280,4500,160)){
        out(time);previous=time
      }
    }
    return
  }
  if(edge&&gain>.04&&a.force>0&&a.depth>0) {
    // Scan a 20-mm span. Multiple ending sites converge on one parent process.
    const span=2e4/a.speed
    const fields=p.ends[id],orient=clip(a.angle||0,-45,45)*PI/180
    const center=430+(10+a.direction*(7.5*x-6*y*Math.tan(orient)))*1000/a.speed
    const sigma=(broad?1.5:.54)*1000/a.speed
    const peak=(k===0?174:k===1?115:95)*(a.speed/60)**.38
    const w=Math.min(3,sigma*.5)
    const locations=[]
    for(let j=0;j<fields;j++)locations.push((U(initial+81+j)-.5)*2.6*1000/a.speed)
    let remain=f()
    for(let t0=center;t0<5800+span;t0+=span+550) {
      const pad=4.6*sigma+2*1000/a.speed
      for(let t=Math.max(430,t0-pad);t<Math.min(5800,t0+pad);t+=w) {
        let q=0
        for(let j=0;j<fields;j++)q=Math.max(q,bell(t,t0+locations[j],sigma))
        const rate=(q+((k===1&&Math.abs(t-t0)<2*sigma)?.06:0))*gain*peak*Math.sqrt(a.depth*a.force/.4)
        const mass=Math.min(280,rate)*w*.001
        if(mass>remain) {
          const time=t+w*remain/mass
          if(time<5800&&time-previous>=minimumInterval) {out(time);previous=time}
          remain+=1+firstHalfWidth*(f()+f()-1)
        }
        remain-=mass
      }
    }
    return
  }
  const drive=basis[k],shear=basis[22],bias=2*phase-1
  const sustain=base?base*(.79+.42*f()):0
  const threshold=motorUnit?.018+1.82*phase**1.4:baselineThreshold
  const count=k===3 ? counts[k]||counts[22] : counts[k]
  if(!count || spatial<.002) {
    if(!sustain) return
    const isi=1000/sustain
    for(let t=f()*isi;t<DURATION;t+=isi*(1+firstHalfWidth*(f()+f()-1))) out(t)
    return
  }
  const contactGain=fineTouch?spatial<baselineThreshold?0:gain:gain
  if(!contactGain&&!base) return
  let remain=Math.max(.002,f())
  const maxRate=k===2?345:p.internode[id]?235:66
  for(let b=0;b<N_BINS;b++) {
    let rate=drive[b]*contactGain+sustain
    if (k===3) rate+=shear[b]*bias*gain
    if (motorUnit) {
      const driveAbove=drive[b]*spatial-threshold
      rate=driveAbove>0 ? 6+4.1*driveAbove+2.3*prop : 0
    }
    if(rate<=0) continue
    const mass=Math.min(maxRate,rate)*(BIN/1000)
    while(remain<mass) {
      const t=(b+remain/mass)*BIN
      if(t-previous>=minimumInterval) {out(t);previous=t}
      remain+=1+firstHalfWidth*(f()+f()-1)
    }
    remain-=mass
  }
}
// The point-process input basis is shared by all trials under the same control
// settings. Cache only the immutable envelopes. Never cache events or random state.
let recentDrive=null
function sharedDrive(o) {
  const a=config(o)
  const k=[a.scenario,a.force,a.depth,a.speed,a.slip,a.direction,a.texture,a.freq].join('|')
  if(recentDrive?.key===k)return {...recentDrive.drive,a}
  const drive=drives(a)
  recentDrive={key:k,drive}
  return drive
}
export function train(p,id,o={}) {
  const events=[]
  prepared(p,id,sharedDrive(o),t=>events.push(t))
  return Float32Array.from(events)
}
export function delayMs(lengthMm,velocity,temperature=37) {
  return lengthMm/(velocity*Math.pow(1.30,(clip(temperature,15,43)-37)/10))
}
export function trial(p,s,o={}) {
  const stim=sharedDrive(o),a=stim.a
  // Compressed sparse rows preserve the sequence attached to each membrane profile.
  const index=new Uint32Array(s.n+1),delays=new Float32Array(s.n)
  let times=new Float32Array(Math.max(3000,s.n*14)),used=0,delay=0
  const add=(t)=>{
    const arrival=Math.fround(Math.fround(t)+delay)
    if(arrival>=DURATION) return
    if(used>=times.length){
      const next=new Float32Array(Math.ceil(1.5*times.length))
      next.set(times); times=next
    }
    times[used++]=arrival
  }
  const adjustment=Math.pow(1.3,(37-clip(a.temperature,15,43))/10)
  for(let i=0;i<s.n;i++){
    const id=s.ids[i]
    delays[i]=s.delay[i]*adjustment
    delay=delays[i]
    prepared(p,id,stim,add)
    index[i+1]=used
  }
  return {times:times.slice(0,used),index,delays,duration:DURATION,options:a}
}
export function lowerBound(arr,lo,hi,t) {
  while(lo<hi) {
    const m=(lo+hi)>>>1
    if(arr[m]<t)lo=m+1
    else hi=m
  }
  return lo
}
export function counts(p,s,tr,t0=0,t1=tr.duration,indices=null) {
  const seen=new Uint8Array(p.n),multi=s.key.startsWith('tips')
  const stats={profiles:0,axons:0,parents:0,active:0,events:0,sensory:0,motor:0,sympathetic:0,unknown:0,branches:0,uniqueEvents:0}
  const n=indices?indices.length:s.n
  // For multi-branch arbors the same parent event can cross several sections of daughter membrane.
  const eventSet=multi?new Set():null
  for(let j=0;j<n;j++){
    const i=indices?indices[j]:j,id=s.ids[i],a=tr.index[i],b=tr.index[i+1]
    const lo=t0<=0?a:lowerBound(tr.times,a,b,t0)
    const hi=t1>=tr.duration?b:lowerBound(tr.times,lo,b,t1)
    stats.profiles++
    if(seen[id]===0) {
      seen[id]=1
      stats.parents++
      stats.axons++
      stats[groupOf(p,id)]++
    } else stats.branches++
    if(hi>lo) {
      stats.events+=hi-lo
      if(seen[id]===1) {stats.active++;seen[id]=2}
      if(multi)for(let k=lo;k<hi;k++)eventSet.add(id*65536+(k-a))
    }
  }
  stats.uniqueEvents=multi?eventSet.size:stats.events
  return stats
}

// Continuous local tube intersections. Positive z points proximally. The normal
// is expressed in the specimen frame and offsets/coordinates in micrometres.
// For a folded polyline count transverse crossings; an exact shared vertex is
// emitted once, a tangent touch is omitted and coplanar spans are indeterminate.
export function intersectPolyline(points,normal=[0,0,1],offset=0,eps=1e-8){
  const length=Math.hypot(...normal)
  if(!(length>0))throw new RangeError('Section normal must have positive norm.')
  const hits=[]
  let prev=-1,d=0
  const signed = a=>(a[0]*normal[0]+a[1]*normal[1]+a[2]*normal[2])/length-offset
  for(let i=0;i<points.length;i++){
    const v=signed(points[i])
    if(Math.abs(v)<=eps)continue
    if(prev!==-1 && d*v<0) {
      if(i===prev+1){
        const t=d/(d-v),a=points[prev],b=points[i]
        hits.push({segment:prev,t,direction:Math.sign(v),point:[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]})
      }else if(i===prev+2){
        hits.push({segment:prev+1,t:0,direction:Math.sign(v),point:points[prev+1].slice(0,3)})
      }else{
        hits.push({segment:prev+1,through:i-1,indeterminate:true})
      }
    }
    prev=i;d=v
  }
  return hits
}
// A local segment's coordinates lie on a plane z = depth + x*tan(tilt).
// Do not mix the camera angle with specimen tilt. The display applies secant
// stretching, so the returned x,y retain their transverse chart coordinates.
export function obliqueSection(p,s,{depth=0,tilt=0}={}) {
  if(!Number.isFinite(tilt)||Math.abs(tilt)>=Math.PI/2||!Number.isFinite(depth))throw new RangeError('Tilt or depth outside local chart.')
  const delay=new Float32Array(s.n),distance=new Float32Array(s.n),axial=new Float32Array(s.n)
  const slope=Math.tan(tilt)
  for(let i=0;i<s.n;i++) {
    const id=s.ids[i],g=groupOf(p,id)
    const sign=g===MOT||g===SYM||s.branch[i]>0?-1:1
    const z=depth+s.x[i]*slope
    axial[i]=z
    const d=s.distance[i]+sign*z/1000
    if(d<0||d>p.length[id]) throw new RangeError('Cut leaves the local fiber segment.')
    distance[i]=d
    delay[i]=conductionTime(p,id,s.key,d)
  }
  return {...s,delay,distance,axial,tilt,depth}
}
// Reproducible longitudinal identity without allocating a separate object per node.
export function internodeAt(p,s,i,z=0) {
  const id=s.ids[i],g=groupOf(p,id)
  const signed=g===MOT||g===SYM||s.branch[i]>0?-1:1
  const d=s.distance[i]*1000+z*signed
  const stride=s.r[i]===s.inner[i]?0:p.internode[id], start=U(id^p.seed)*stride
  const node=stride?Math.floor((d+start)/stride):null
  const begin=stride?node*stride-start:null
  return {
    id,branch:s.branch[i],axial:z,distance:d*.001,segment:s.key+'-'+id+'-'+s.branch[i],
    node,cell:stride?'SC-'+id+'-'+node:s.remak[i]<0?null:(s.cells.find(c=>c.profile===s.remak[i])?.id??null),
    fraction:stride?(d-begin)/stride:null,start:begin,end:stride?begin+stride:null
  }
}
export function endings(p,id) {
  const n=p.ends[id],seed=hash((id+34512)^p.seed)
  return Array.from({length:n},(_,j)=>({
    id:'E-'+id+'-'+j,parent:id,branch:j,
    x:p.rx[id]*7.5+(U(seed+81+j)-.5)*2.6,
    y:p.ry[id]*7.5+(U(seed+201+j)-.5)*2.6
  }))
}

