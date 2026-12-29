/**
 * Nerve • intracellular microscope / local cable experiment
 * Analytic orthographic sections through a tapered axon and oriented quadric
 * volumes. The identification buffer is independent of stain and focus.
 * Reconstructed features, scales and transfer assumptions in docs/nerv/micro.md.
 */
import { nernstMv, runCableSteps, transductionProbe } from './cable.mjs'

const {PI,cos,sin,sqrt,abs,min,max,round,ceil,floor,hypot}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const fmt=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—'
const escapeHTML=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const TAU=PI*2
function random(seed){
  let state=(Number(seed)||6711)>>>0
  return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
}
function ordinal(type,number){return type+' · '+String(number).padStart(3,'0')}
const rgb=hex=>[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))
const sources={
  node:['Human peripheral node • dSTORM','https://pubmed.ncbi.nlm.nih.gov/37146836/'],
  nerve:['Adult human lower limb • immunostaining','https://pmc.ncbi.nlm.nih.gov/articles/PMC12707587/'],
  tem:['Human cervical vagus • electron microscopy','https://pmc.ncbi.nlm.nih.gov/articles/PMC8668909/'],
  ganglion:['Human ganglion • light and electron microscopy','https://pmc.ncbi.nlm.nih.gov/articles/PMC11913768/'],
  drg:['Human sensory ganglia • histology','https://pmc.ncbi.nlm.nih.gov/articles/PMC6598622/'],
  endplate:['Human motor terminal • glial staining','https://pmc.ncbi.nlm.nih.gov/articles/PMC8093923/'],
  transcript:['Human ganglion • single-nucleus RNA','https://discover.pennsieve.io/datasets/480'],
  digital:['Human digital skin • immunolabeling','https://pmc.ncbi.nlm.nih.gov/articles/PMC5696134/'],
  mech:['Human cutaneous corpuscles • review','https://pmc.ncbi.nlm.nih.gov/articles/PMC7827880/'],
  stretch:['Human digital skin • Ruffini morphology','https://pmc.ncbi.nlm.nih.gov/articles/PMC7754963/'],
  thermal:['Human forearm • TRP immunolabeling','https://pubmed.ncbi.nlm.nih.gov/19482060/'],
  potassium:['Human sural control • Kᵥ1.2','https://pmc.ncbi.nlm.nih.gov/articles/PMC4841771/'],
  small:['Human C fibers • microneurography','https://doi.org/10.1152/jn.00109.2018'],
  sympathetic:['Human skin sympathetic activity','https://pmc.ncbi.nlm.nih.gov/articles/PMC7907024/'],
  motor:['Human hand motor units • precision grip','https://pmc.ncbi.nlm.nih.gov/articles/PMC5792194/'],
  spindle:['Human muscle spindle afferents','https://pmc.ncbi.nlm.nih.gov/articles/PMC2655390/'],
  myelin:['McIntyre, Richardson & Grill • kinetics','https://modeldb.science/3810'],
  bare:['Sundt, Gamper & Jaffe • kinetics','https://modeldb.science/187473']
}
// Palette columns are gross dissection, H&E-like, electron density and
// conceptual immunofluorescence. No flat photograph is used for anatomy.
const tissue={}
function add(key,name,colors,role,protein,source,context='Anatomy'){
  const [gross,light,em,tag]=colors.split(' ')
  tissue[key]={name,role,protein,source,context,rgb:[rgb(gross),rgb(light),rgb(tag),[+em,+em,+em]]}
}
add('axon','Axoplasm','dc9754 ebafab 176 ffb65c','The cytoplasm inside the axolemma carries organelles and longitudinal filaments. Axial current flows along this conductor.','Neurofilaments · βIII-tubulin','nerve','Axial resistance')
add('axolemma','Axolemma','eeba56 b46281 67 f5d456','The excitable lipid membrane separates cytoplasmic and extracellular charge. Its capacitance sets how much current changes the voltage.','Ion channels · Na⁺/K⁺ ATPase','myelin','Membrane voltage')
add('node','Node of Ranvier','fbae42 d17a6d 114 ffc649','A narrow break in the insulating sheath. Sodium current regenerates the impulse, while potassium current helps repolarize the node.','Naᵥ1.6 · ankyrin-G · neurofascin-186','node','Active nodal current')
add('paranode','Paranodal junction','c36347 b65d76 98 e97450','Successive Schwann-cell loops contact the axon along paranodal junctions. They limit current leakage and separate channel domains.','Axonal Caspr-1 and contactin-1 · glial NF155','node','MYSA coupling')
add('loop','Paranodal loop','cb7755 ca86a0 142 c57989','A terminal turn of the Schwann membrane expands into a cytoplasmic loop. The progression of modeled turns toward the membrane follows a tapered junction.','Glial neurofascin-155 · axonal contactin-1 and Caspr','node')
add('juxta','Juxtaparanode','5eb7a5 925387 101 8be9a8','Axonal potassium channels cluster beneath compact myelin next to the paranode. Here this domain has a passive electrical load.','Kᵥ1.1 / Kᵥ1.2 · Caspr-2','potassium')
add('myelin','Compact myelin','a5c3b6 9d6a8c 61 35e8ac','Repeated membrane layers raise resistance and lower capacitance. Vary the retained thickness on the test copy below.','MPZ · PMP22 · MBP · lipid layers','nerve','Lamellar capacitance and leak')
add('incisure','Schmidt–Lanterman incisure','6a8c86 815181 137 60c1a1','A narrow spiral of Schwann-cell cytoplasm traverses compact myelin. The slanted cleft links outer and inner cytoplasmic compartments.','Connexin 32 · myelin-associated glycoprotein','nerve')
add('periax','Periaxonal space','573e30 f3ddd2 211 183f56','Fluid between axolemma and Schwann-cell membrane carries longitudinal current in the double cable. The nanometre gap becomes visible at high zoom.','Extracellular ions','myelin','Periaxonal resistance')
add('schwann','Myelinating Schwann cell','628f85 c584a2 155 60e2c1','One glial cell wraps one internode. An outer cytoplasmic rim remains continuous with its nucleus and noncompact myelin.','S100β · SOX10 · MPZ','nerve')
add('microvillus','Schwann-cell microvilli','dbcca2 d99ca1 107 98d6cd','Fine glial protrusions border the exposed node and participate in nodal organization.','Gliomedin · NrCAM','node')
add('remak','Remak Schwann cell','77a49c b3789d 153 509d92','A nonmyelinating Schwann cell ensheathes several thin axons in separate cytoplasmic pockets. Each axon can conduct its own impulses.','S100β · SOX10 · NGFR with co-labeling','nerve')
add('mesaxon','Mesaxon','9acebc 844676 71 83c68d','Two apposed Schwann-cell membranes join the surface of the glial pocket to the exterior.','Glial plasma membranes','tem')
add('basal','Basal lamina','b4c995 dfa2b1 86 c8da8b','Extracellular matrix surrounds the outer glial membrane and provides mechanical support.','Laminin · collagen IV','nerve')
add('nucleus','Nucleus','676090 5e3473 108 819aff','The nuclear envelope encloses chromatin. Darker patches mark denser heterochromatin.','DNA · histones','ganglion')
add('nucleolus','Nucleolus','493251 462255 55 b9a2ff','Ribosomal RNA is produced and ribosome subunits begin to assemble here.','rRNA · nucleolin','drg')
add('mito','Mitochondrion','cb6943 b76769 127 e77948','Cristae increase inner membrane area for oxidative phosphorylation. ATP powers ion pumps and transport.','Respiratory complexes · ATP synthase','tem')
add('vesicle','Transport vesicle','d8c188 9d6399 183 b9a35b','Membrane-bound cargo moves along the axon using molecular motors.','Kinesin · dynein','tem')
add('tubulin','Microtubule','e5d9ad c6978d 82 fbb652','Longitudinal microtubules provide tracks for transport within the axoplasm.','α- and β-tubulin','tem')
add('filament','Neurofilament','a1714e 985e7b 93 b1824d','Intermediate filaments support axonal caliber. Their orientation here follows the local shaft.','NEFL · NEFM · NEFH','nerve')
add('skeleton','Cortical lattice','cb8c4b e09c8a 91 f2c571','Submembrane actin and spectrin organize a periodic scaffold. The modeled spacing follows the roughly 190 nm period observed in human peripheral nerve.','Actin · β2-spectrin · ankyrin','node')
add('collagen','Collagen fibrils','a7ac90 dc949e 152 527678','Wavy endoneurial matrix supports the nerve and permits small displacements.','Collagens I and III','nerve')
add('fibroblast','Stromal cell','72a48d c47995 147 65c6a7','Interstitial cells support and organize extracellular matrix. Cell assignment requires more than one positive marker.','CD34 · Thy-1 in some stromal populations','nerve')
add('soma','Sensory neuron soma','c98d57 e8a398 169 d99751','The peripheral and central branches meet at a T-junction. A short stem connects the cell body to this continuous axonal route.','Neuronal cytoskeleton · sensory subtype markers','drg')
add('satellite','Satellite glia','799b99 ad7ca3 153 68c4c2','A thin glial envelope surrounds each sensory neuronal soma. Glia regulate the local chemical environment.','S100β · glutamine synthetase','ganglion')
add('immune','Macrophage','977493 a76390 126 c76ec5','A resident immune cell samples surrounding material and clears debris.','CD163 · CD68','drg')
add('roughER','Rough endoplasmic reticulum','9175a7 6a4780 89 866fc4','Ribosomes attached to these stacked cisternae synthesize membrane and secreted proteins.','Ribosomal RNA · membrane-bound ribosomes','drg')
add('lipofuscin','Lipofuscin granule','b18338 b07541 50 e5c652','Residual pigment granules can accumulate in adult sensory neurons.','Oxidized lipid and protein residues','drg')
add('endothelium','Capillary endothelium','a34a3f ba5772 114 ed4e56','An endothelial lining bounds the capillary lumen. Ganglion permeability differs from endoneurial barrier permeability.','PECAM1 · junctional proteins','ganglion')
add('pericyte','Pericyte','9b8164 9b648b 126 59a7a0','A mural cell extends along the outer capillary wall and contributes to local vascular support.','PDGFRβ · CSPG4 candidate markers','ganglion')
add('heminode','Spike initiation region','da7438 bd6158 96 fecc3f','The terminal generator potential spreads to the excitable afferent. Crossing threshold can initiate a spike. This schematic position is inferred.','Voltage-gated sodium channels · subtype and density unresolved','mech')
add('fold','Postsynaptic membrane','dbab8d 9d5777 85 68c2b7','Acetylcholine opens ligand-gated receptors on muscle, depolarizing the folded membrane.','Nicotinic acetylcholine receptor · acetylcholinesterase','endplate')
add('blood','Erythrocyte','bc4231 d64a54 63 783538','An oxygen-carrying blood cell within the capillary lumen.','Hemoglobin','ganglion')
add('lumen','Vascular lumen','583737 eec8bd 197 12172a','Blood and plasma travel inside the endothelial lining.','Plasma · electrolytes','ganglion')
add('muscle','Muscle fiber','bb6355 cb717d 140 b06851','Parallel contractile units develop tension. Extrafusal fibers move the load. Intrafusal fibers set spindle sensitivity.','Actin · myosin · titin','spindle')
add('terminal','Afferent ending','e8a74e a66874 131 f8b14c','Deformation can change receptor current and produce a graded generator potential. Impulses arise at an excitable region along the afferent.','Mechanosensitive channel distribution depends on ending','mech')
add('merkel','Merkel cell','b18ca6 89507e 139 6dd88d','This epithelial sensory cell responds to indentation with a graded potential and contributes to the sustained SA-I response. Spikes propagate in the associated neurite.','PIEZO2 · cytokeratin 20','digital')
add('lamella','Lamellar cell','7eb2a4 d992a2 148 66d1ad','Lamellar cells and the spaces between them shape the strain reaching the axon. Their packing differs between Meissner and Pacinian organs.','S100-positive inner lamellae · outer capsule markers vary','mech')
add('capsule','Corpuscle capsule','77968b ecb3ab 160 418b67','The outer connective tissue structure transmits and redistributes pressure.','Collagen · capsular cell markers','mech')
add('epithelial','Epidermal cells','ca9668 e49790 167 b27559','Epithelial cells surround the cutaneous sensory ending.','Keratins','digital')
add('motor','Motor bouton','de9949 ca6c7c 118 ffbe56','Calcium entry at a presynaptic terminal triggers acetylcholine release. Receptors in the postsynaptic membrane produce an end-plate potential.','Acetylcholine · presynaptic Caᵥ2.1 · muscle nicotinic receptor','endplate')
add('gland','Eccrine gland','738dc2 906b95 134 817fea','Cholinergic sympathetic varicosities influence secretion in the coiled gland.','Acetylcholine · muscarinic receptors','sympathetic')
add('hair','Hair shaft','905435 814572 77 aa8350','Displacement of the shaft deforms the follicle and nearby sensory terminals.','Keratin','mech')
add('unresolved','Unresolved target','967b58 996273 127 cc9854','The target and transduction mechanism for this modeled parent remain unknown.','No assignment','transcript')
const endingInfo={
  'FA-I':['Meissner corpuscle','Light contact and slip deform stacked lamellae in a dermal papilla. The fast-adapting afferent responds strongly during change.','PIEZO2 immunoreactivity in afferent endings','digital'],
  'SA-I':['Merkel cell–neurite complex','One afferent can contact several basal Merkel cells. Their graded responses contribute to firing in the afferent during sustained loading.','PIEZO2 · epithelial–neurite coupling','digital'],
  'FA-II':['Pacinian corpuscle','Concentric layers filter sustained pressure and couple brisk mechanical transients to the central ending.','Mechanosensitive afferent · lamellar cells','mech'],
  'SA-II':['Stretch-sensitive ending','The spindle-shaped Ruffini-like geometry is a hypothesis. Human SA-II physiology alone cannot identify the receptor shape.','Collagen coupling · molecular assignment uncertain','stretch'],
  'Aδ-C':['Cold-sensitive ending','Cooling shifts the probability of sensory channel opening and changes afferent firing.','TRPM8 candidate','thermal'],
  'C-W':['Warm-sensitive ending','Heating can change firing dynamically and then tonically. The molecular identity of this individual model fiber is unknown.','Warm transduction unresolved','small'],
  'C-MH':['Polymodal ending','Noxious heat and mechanical stress can recruit activity in a thin, unmyelinated axon.','TRPV1 candidate · Naᵥ1.7 / Naᵥ1.8','thermal'],
  'Aδ-M':['Thin mechanonociceptor','The terminal arbor loses its myelin before entering superficial skin. High mechanical loads can recruit the ending.','Voltage-gated Na⁺ channels','small'],
  'HA':['Perifollicular ending','Deflection of the shaft deforms nearby terminals. Encircling and longitudinal branches are shown in a stylized hair follicle.','Mechanosensitive terminal · subtype inferred','mech'],
  'C-LT':['Low-threshold C ending','An unmyelinated low-threshold afferent can encode gentle movement across hairy skin. The endpoint and its geometry remain inferred for this parent.','Terminal channel complement unresolved','small'],
  'III':['Group III muscle ending','A thinly myelinated afferent can respond to deformation around muscle and the local vasculature.','Mechanical and chemical sensitivity vary','spindle'],
  'IV':['Group IV muscle ending','An unmyelinated muscle afferent can respond to the local chemical environment during contraction.','ATP and proton sensitivity are plausible · subtype unresolved','spindle'],
  'AJ':['Articular ending','Displacement of the joint capsule strains local sensory branches. This shape is one inferred arrangement.','Mechanosensitive afferent · subtype unresolved','mech'],
  'Ia':['Primary spindle ending','The annulospiral afferent wraps central portions of intrafusal fibers and responds to length and rate of stretch.','PIEZO2-associated proprioception','spindle'],
  'II':['Secondary spindle ending','Flower-spray branches near the equatorial region respond to intrafusal fiber length.','PIEZO2-associated proprioception','spindle'],
  'Ib':['Golgi tendon organ','Branching terminals between tendon collagen bundles respond to tension.','Mechanosensitive terminal','spindle'],
  'SS':['Sudomotor varicosity','Postganglionic sympathetic fibers release acetylcholine onto eccrine secretory coils.','Acetylcholine · muscarinic signaling','sympathetic'],
  'VS':['Vasomotor varicosity','Noradrenergic sympathetic fibers act on vascular smooth muscle, changing vessel tone.','Noradrenaline · adrenergic receptors','sympathetic']
}
endingInfo['C-C']=endingInfo['Aδ-C']

const fiberNo=id=>'N'+String(Number(id)+1).padStart(6,'0')
const lineColor='#25443c',testColor='#b3492c'
const cap=1e5
const axes=[[1,0,0],[0,1,0],[0,0,1]]
function spin(axis) {
  const L=hypot(...axis)||1
  const [a,b,c]=axis.map(k=>k/L), l=hypot(a,b)
  if(l<1e-8)return [[0,0,c],[1,0,0],[0,c,0]]
  return [[a,b,c],[-b/l,a/l,0],[-a*c/l,-b*c/l,l]]
}
function add3(a,b){return [a[0]+b[0],a[1]+b[1],a[2]+b[2]]}
function sub3(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
function lerp(a,b,t){return a+(b-a)*t}
function nice(x) {
  const base=10**floor(Math.log10(x)), z=x/base
  return base*(z<2?1:z<5?2:5)
}
const names=['Dissection','Brightfield','Fluorescence','TEM']
const modes=['fiber','soma','ending']
const modeName={fiber:'Axon',soma:'Cell body',ending:'End organ'}

// The same finite volumes support dissection, a focal slab, and a thin TEM slice.
// A hit stores the cell / organelle identifier, depth and local texture intensity.
class Glass {
  constructor(w,h,s,f,radius,quick=false) {
    this.quick=quick
    this.s=s;this.f=f;this.r=radius
    this.w=w;this.h=h
    this.id=new Uint16Array(w*h)
    this.z=new Float32Array(w*h).fill(-cap)
    this.tint=new Float32Array(w*h)
    this.cut=new Uint8Array(w*h)
    this.parts=[{kind:'background',name:'Surrounding field'}]
    this.focus=s.section*radius
    this.thickness=s.view===1?+s.slab:s.view===2?min(s.slab,.7):.070
    this.front=s.view?this.focus+this.thickness/2:cap
    this.back=s.view?this.focus-this.thickness/2:-cap
    this.scale=min(w/1.72,h)*s.zoom/(2*radius)
    this.cx=w/2+s.panX*this.scale
    this.cy=h/2+s.panY*this.scale
    this.cr=cos(s.roll*PI/180);this.sr=sin(s.roll*PI/180)
    this.ct=cos(s.tilt*PI/180);this.st=sin(s.tilt*PI/180)
    this.bounds=[this.cx,this.cy]
    this.next={}
    const seed=s.site==='fiber'&&!condition(f)?min(f.id,...(f.companions||[]).map(x=>x.id)):f.id
    this.seed=random(seed*3571+3003+(s.site==='ending'?s.field*21611:0))
    this.objCut=!s.view ? this.plane(radius*(1.05-1.36*s.peel),-.025) : null
  }
  part(kind,extra={}) {
    const label=this.next[kind]=(this.next[kind]||0)+1
    const handle=this.parts.length
    const info={...tissue[kind],kind,label,handle,site:[],...extra}
    this.parts.push(info)
    return handle
  }
  rot([x,y,z]) {
    const v=y*this.cr-z*this.sr, t=y*this.sr+z*this.cr
    return [x*this.ct-t*this.st,v,x*this.st+t*this.ct]
  }
  project(p) {
    const [u,v,d]=this.rot(p)
    return [u*this.scale+this.cx,v*this.scale+this.cy,d]
  }
  // Local clipping plane z ≤ intercept + slope·x, which turns with the specimen.
  plane(intercept,slope=0) {
    return [intercept,this.st*this.cr+slope*this.ct,this.sr,this.ct*this.cr-slope*this.st]
  }
  // Ray against an oriented triaxial ellipsoid. Cache terms common to adjacent pixels.
  ell(id,center,radii,axis=axes[0],clip=this.objCut,tone=1) {
    const {w,h,scale:k,cx,cy,z,tint,cut,front,back}=this
    if(this.s.isolate&&this.s.site==='fiber'&&this.parts[id].owner!==this.f.id)return
    if(this.s.isolate&&this.parts[id].glia)return
    const [u0,v0,d0]=this.project(center)
    const r=typeof radii==='number'?[radii,radii,radii]:radii
    const R=max(...r)
    const part=this.parts[id]
    if(part.site.length===0)part.site=[u0,v0]
    if(d0-R>front||d0+R<back||u0+R*k<0||u0-R*k>w||v0+R*k<0||v0-R*k>h)return
    const q=axis===axes[0]?axes:spin(axis)
    let aa=0,ab=0,ac=0,bb=0,bc=0,cc=0,uw=0,vh=0
    for(let j=0;j<3;j++){
      const [u,v,d]=this.rot(q[j]),inv=1/(r[j]*r[j])
      aa+=u*u*inv;ab+=u*v*inv;ac+=u*d*inv
      bb+=v*v*inv;bc+=v*d*inv;cc+=d*d*inv
      uw+=u*u/inv;vh+=v*v/inv
    }
    const x0=max(0,ceil(u0-sqrt(uw)*k)),x1=min(w-1,floor(u0+sqrt(uw)*k))
    const y0=max(0,ceil(v0-sqrt(vh)*k)),y1=min(h-1,floor(v0+sqrt(vh)*k))
    const [P,A,B,C]=clip||[0,0,0,1]
    const invc=1/cc,ap=aa-ac*ac*invc,bp=bb-bc*bc*invc,abp=2*(ab-ac*bc*invc)
    const textured=part.kind==='mito'||part.kind==='nucleus'||part.kind==='muscle'
    const [nu,nv,nd]=textured?this.rot(q[0]):axes[0]
    for(let y=y0;y<=y1;y++){
      const dy=(y-v0)/k, edge=1-bp*dy*dy
      const a=P+B*(y-cy)/k
      for(let x=x0;x<=x1;x++){
        const i=y*w+x,dx=(x-u0)/k
        const pd=edge-dx*(ap*dx+abp*dy)
        if(pd<0)continue
        const hh=sqrt(pd*invc),mid=d0-(ac*dx+bc*dy)*invc,top=mid+hh
        let hi=min(front,top),lo=max(back,mid-hh)
        if(clip){
          const lim=a+A*(x-cx)/k
          if(abs(C)<1e-7){if(lim<0)continue}
          else if(C>0) hi=min(hi,lim/C)
          else lo=max(lo,lim/C)
        }
        if(hi<lo||hi<z[i]-1e-5)continue
        const atCut=hi<top-1e-6
        let t=tone
        if(textured) {
          const axial=nu*dx+nv*dy+nd*(hi-d0)
          if(part.kind==='mito'){
            const band=sin(axial*65+1.2*cos(dy*21.8+dx*17.2)+.47*sin(dx*7))
            t*=band>.38?.68:1.14
          }
          if(part.kind==='nucleus'){
            const p=dx*10+dy*17,q=dy*21-dx*14
            const fleck=.57*sin(dx*6+sin(dy*15))+.84*cos(3*dx-4*dy)+sin(15*dx+cos(dy*8)*7)
              +.69*cos(p+sin(2*q))+.41*sin(p*1.58+q*1.63)
            t*=1.005-.173*clamp(fleck,-1.79,1.79)-.09*cos(2.7*p-.94*q)
            if(pd<.08)t*=.58
          }
          if(part.kind==='muscle') t*=.94+.105*cos(axial*TAU/2.4)
        }
        if(pd<.098||atCut&&top-hi<.021)t*=.70
        if(this.s.view===2&&!atCut)t*=.55+.45*clamp((hi-back)/this.thickness)
        this.id[i]=id;z[i]=hi;tint[i]=t;cut[i]=atCut?1:0
      }
    }
  }
  // Intersect the union of a finite cylinder and its two hemispherical ends.
  // Using a shared radius at adjoining vertices avoids a string of beads.
  capsule(index,a,b,r,clip,tone,L){
    const {w,h,scale:k,cx,cy,id,z,tint,cut,front,back}=this
    if(this.s.isolate&&this.s.site==='fiber'&&(this.parts[index].owner!==this.f.id||this.parts[index].glia))return
    const [u0,v0,d0]=this.project(a),[u1,v1,d1]=this.project(b)
    if(min(d0,d1)-r>front||max(d0,d1)+r<back)return
    const xl=max(0,ceil(min(u0,u1)-r*k)),xr=min(w-1,floor(max(u0,u1)+r*k))
    const yl=max(0,ceil(min(v0,v1)-r*k)),yr=min(h-1,floor(max(v0,v1)+r*k))
    if(xl>xr||yl>yr)return
    const ax=(u1-u0)/(k*L),ay=(v1-v0)/(k*L),az=(d1-d0)/L
    const transverse=ax*ax+ay*ay
    const [P,A,B,C]=clip||[0,0,0,1]
    const muscle=this.parts[index].kind==='muscle'
    for(let y=yl;y<=yr;y++){
      const dy=(y-v0)/k,dy1=(y-v1)/k,y0=r*r-dy*dy,y1=r*r-dy1*dy1
      const intercept=P+B*(y-cy)/k
      for(let x=xl;x<=xr;x++){
        const i=y*w+x,dx=(x-u0)/k,dx1=(x-u1)/k
        const q=ax*dx+ay*dy
        const f=y0-dx*dx,s=y1-dx1*dx1
        let top=-cap,bottom=cap
        if(f>=0){top=d0+sqrt(f);bottom=d0-sqrt(f)}
        if(s>=0){top=max(top,d1+sqrt(s));bottom=min(bottom,d1-sqrt(s))}
        const det=q*q+transverse*f
        if(det>=0&&transverse>1e-10){
          let l=(az*q-sqrt(det))/transverse,u=(az*q+sqrt(det))/transverse
          if(abs(az)>1e-8){
            const edge0=-q/az,edge1=(L-q)/az
            l=max(l,min(edge0,edge1))
            u=min(u,max(edge0,edge1))
          }else if(q<0||q>L)u=l-1
          if(l<=u){top=max(top,d0+u);bottom=min(bottom,d0+l)}
        }
        if(top<z[i]-1e-5||bottom>front)continue
        let hi=min(front,top),lo=max(back,bottom)
        if(clip){
          const limit=intercept+A*(x-cx)/k
          if(abs(C)<1e-8){if(limit<0)continue}
          else if(C>0)hi=min(hi,limit/C)
          else lo=max(lo,limit/C)
        }
        if(hi<lo||hi<z[i]-1e-5)continue
        const sliced=hi<top-1e-7
        let value=tone
        if(sliced&&top-hi<min(.018,.14*r))value*=.68
        if(muscle)value*=.96+.11*cos((q+az*(hi-d0))*TAU/2.4)
        id[i]=index;z[i]=hi;tint[i]=value;cut[i]=sliced?1:0
      }
    }
  }
  link(id,a,b,r,clip=this.objCut,tone=1) {
    const d=sub3(b,a),L=hypot(...d)
    if(L===0){this.ell(id,a,r,axes[0],clip,tone);return}
    if(r*this.scale>.7||this.s.site!=='fiber'){this.capsule(id,a,b,r,clip,tone,L);return}
    this.ell(id,[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],[L*.72+r*.5,r,r],d,clip,tone)
  }
  path(id,pts,r,clip=this.objCut,tone=1) {
    for(let i=1;i<pts.length;i++)this.link(id,pts[i-1],pts[i],typeof r==='number'?r:r(i/pts.length),clip,tone)
  }
  curve(id,fn,steps,r,clip=this.objCut,tone=1) {
    let a=fn(0)
    for(let i=1;i<=steps;i++) {
      const b=fn(i/steps)
      this.link(id,a,b,typeof r==='number'?r:r(i/steps),clip,tone)
      a=b
    }
  }
  image() {
    const {w,h,id,z,tint,parts,s,cut}=this
    const {view}=s
    const image=new ImageData(w,h), buf=image.data
    const bg=[[23,38,38],[247,236,223],[7,15,28],[205,205,199]][view]
    const p=parts.map((t,i)=>i?t.rgb[view]:bg)
    const showTag=view===2&&s.marker
    const dim=parts.map(v=>showTag&&v.kind!==s.marker)
    const relief=[1,.18,.19,.13][view], noise=[5,9,11,37][view]
    const mult=this.scale, rand=random(72317)
    const light=-.57,up=-.58
    if(this.quick){
      for(let i=0;i<id.length;i++){
        const palette=p[id[i]],j=i*4
        const gradient=clamp((z[i+w]-z[i-w])*mult,-1,1)||0
        let value=id[i]?tint[i]*(.92+.23*relief*gradient):1
        if(dim[id[i]])value*=.13
        buf[j]=palette[0]*value;buf[j+1]=palette[1]*value
        buf[j+2]=palette[2]*value;buf[j+3]=255
      }
      return image
    }
    for(let y=0;y<h;y++){
      const v=(y-h/2)/h
      for(let x=0;x<w;x++){
        const i=y*w+x,k=id[i],u=(x-w/2)/w
        let shade=1,spec=0,bloom=0
        const d=z[i],low=1-(view===1?.06:.54)*(u*u+v*v)
        if(k){
          const dx=clamp((z[i-1]-z[i+1])*mult/2,-2,2)||0,dy=clamp((z[i-w]-z[i+w])*mult/2,-2,2)||0
          const m=1/sqrt(dx*dx+dy*dy+1)
          const l=max(0,(dx*light+dy*up+.68)*m)
          const gl=max(0,(-.32*dx-.39*dy+.86)*m)
          // Ambient occlusion from the layer nearest the camera.
          const a=max(2,round(w*.008)), b=max(3,round(w*.021))
          const r=.45*a/mult,r2=.42*b/mult
          const ao=(z[i+a]>d+r)+(z[i-a]>d+r)+(z[i-a*w]>d+r)+(z[i+a*w]>d+r)
            +(z[i+b*w+b]>d+r2)+(z[i-b*w-b]>d+r2)+(z[i+b*w-b]>d+r2)+(z[i-b*w+b]>d+r2)
          const edges=(id[i-1]!==k)+(id[i-w]!==k)+(id[i+1]!==k)+(id[i+w]!==k)
          shade=(1+relief*(.87*l-.52))*(1-ao*.053)
          const edgeFactor=parts[k].kind==='myelin'?.015:view===3?.21:view===2?-.17:.082
          shade*=max(.18,1-edgeFactor*edges)
          if(!cut[i])spec=relief*(56*gl**22+18*(1-m)**2)
          shade*=tint[i]
          if(view===2) {
            const depth=clamp((d-this.back)/this.thickness)
            shade*=dim[k]?.13:.36+.72*depth
          }
          if(view===3){
            const lowgrain=sin(.12*x+.28*y+2*sin(y*.13))+cos(x*.4-y*.32)+cos(y*.72+x*.61)
            shade*=1+.037*lowgrain
          }
          if(!view&&cut[i]){
            const a=.026*sin(x*.103+y*.24)+.023*sin(y*.413+sin(x*.117))+rand()*.085
            shade*=.92+a-.063*sin(y*.071+x*.020)
          }
        } else if(!view) {
          bloom=17*(.87-v*v-2.4*u*u)+7*sin(.017*x-.017*y)
        }
        const grain=(rand()+rand()-1)*noise*(view===2&&!k?.24:1)
        const color=p[k],j=i*4
        const add=(spec+bloom)*low+grain
        const gain=shade*low
        buf[j]=color[0]*gain+add;buf[j+1]=color[1]*gain+add;buf[j+2]=color[2]*gain+add;buf[j+3]=255
      }
    }
    return image
  }
}


// Ray intersection with measured-caliber profiles. The continuous shaft and
// its sheath share the same local axis. Dimensions are never changed by zoom.
function shaft(g,base,outer,inner,length,who,option={}) {
  const {w,h,scale:k,s,id,z,tint,cut,ct,st,cr,sr}=g
  const [xc,yc,dc]=g.project(base)
  const {glia=false,owner=null,main=false,edgeClip=null}=option
  const r=inner/2,R=outer/2,my=outer-inner>.015
  const part=(kind,more)=>g.part(kind,{who,owner,...more})
  const core=glia?part('remak'):part('axon',main?{}:{name:'Companion axon'})
  const membrane=part(glia?'basal':'axolemma')
  const node=my?part('node'):0
  const paranode=my?part('paranode'):0
  const juxta=my?part('juxta'):0
  const basal=my?part('basal'):0
  const cells=my?[0,1].map(side=>'Schwann '+(side===0?'A':'B')+' · '+fiberNo(owner)):[]
  const schwann=cells.map(who=>part('schwann',{who,glia:true}))
  const wraps=max(1,round((outer-inner)/.034))
  const sheath=cells.map(who=>Array.from({length:wraps},(_,j)=>part('myelin',{who,turn:j+1,wraps,glia:true})))
  const incisure=my?part('incisure'):0
  const loops=cells.map(who=>Array.from({length:wraps},(_,j)=>part('loop',{who,turn:j+1,wraps,glia:true})))
  const periax=my?part('periax'):0
  const mes=my?part('mesaxon'):0
  if(main) {
    g.coreId=core;g.landmark=my?node:core
    g.coreAxis=base
  }
  const visit=glia?null:part('skeleton')
  const extent=length/2
  const maxRadius=R*1.035
  const seed=g.seed()
  const nucleusX=-extent*.26
  const neck=my?min(.33*outer/inner,1):1
  const stage=my&&s.middle?(g.f.internode||g.f.diameter*100)/2:0
  const phase=x=>my?abs(x+stage):10
  const expansion=x=>{
    if(!my)return 1
    const u=clamp((phase(x)-.5)/(3.1+R*.55))
    return lerp(neck,1,u*u*(3-2*u))
  }
  const steps=min(24000,max(500,ceil(length*k*3)))
  const gain=steps/length
  function profile(X){
    const x=X+stage,dx=abs(x)
    const ease=clamp((dx-.5)/max(1.5,min(4,outer*.58)))
    const fraction=sin(ease*PI/2)
    const undulation=1+.009*sin(5.2*x+seed*66)+.007*sin(.97*x+seed*15)+.002*cos(11*x+seed)
    const a=r*expansion(X)*undulation
    return [a,a+(R*undulation-a)*fraction,dx]
  }
  const ax=new Float32Array(steps+1),skin=new Float32Array(steps+1)
  for(let j=0;j<=steps;j++){
    const [a,b]=profile(j/gain-extent)
    ax[j]=a;skin[j]=b
  }
  const tx=abs(ct*extent)+abs(st*maxRadius)
  const xmin=max(0,floor(xc-k*tx)),xmax=min(w-1,ceil(xc+k*tx))
  const ymin=max(0,floor(yc-k*maxRadius)),ymax=min(h-1,ceil(yc+k*maxRadius))
  const face=!s.view&&s.peel>.001
  const coatPlane=face?g.plane(R*(1.15-1.85*s.peel),-.42*s.peel):null
  const corePlane=edgeClip||(face?g.plane(r*(1.7-1.72*s.peel),-.4*s.peel):null)
  const reticleWidth=min(.04,1/k*.88+.004)
  const scaleStep=max(.034,5.75/k)
  const junctionLength=min(4,.58*outer)
  const hit=(radii,rad,plane,coat)=>{
    const [P,A,B,C]=plane||[0,0,0,1]
    const visits=g.quick?12:34,bisections=g.quick?5:10
    for(let py=ymin;py<=ymax;py++) {
      const vRaw=(py-yc)/k, v=vRaw*(1+.011*sin(10.3*vRaw/R+1)+.007*cos(24*vRaw/R+.05))
      const span2=rad*rad-v*v
      if(span2<0)continue
      const span=sqrt(span2), edge=P+B*(py-g.cy)/k
      for(let px=xmin;px<=xmax;px++){
        const i=py*w+px,uRaw=(px-xc)/k,u=uRaw*(1+.013*st*st*sin(9.6*uRaw/R+v*2.23))
        let hi=g.front-dc,lo=g.back-dc
        if(plane){
          const lim=edge+A*(px-g.cx)/k
          if(abs(C)<1e-6){if(lim<0)continue}
          else if(C>0) hi=min(hi,lim/C-dc)
          else lo=max(lo,lim/C-dc)
        }
        if(hi<lo||hi+dc<z[i]-1e-5) continue
        const clipAt=hi
        if(abs(ct)>.0001) {
          const center=u*st/ct,L=span/abs(ct)
          hi=min(hi,center+L);lo=max(lo,center-L)
        } else if(u*u>span2)continue
        if(abs(st)>.0001) {
          const center=-u*ct/st,L=extent/abs(st)
          hi=min(hi,center+L);lo=max(lo,center-L)
        } else if(abs(u)>extent)continue
        if(hi<lo||hi+dc<z[i]-1e-5)continue
        let zz=hi,idx=0,depth=0,xyz=0,ok=false
        const step=(hi-lo)/visits
        for(let j=0;j<=visits;j++,zz-=step){
          const x=u*ct+zz*st, z0=zz*ct-u*st
          const zsq=v*v+z0*z0
          idx=clamp(round((x+extent)*gain),0,steps)
          if(zsq<=radii[idx]*radii[idx]){
            if(j>0) {
              let upper=zz+step
              for(let b=0;b<bisections;b++) {
                const mid=(upper+zz)/2,xx=u*ct+mid*st,dd=mid*ct-u*st
                const rad=radii[clamp(round((xx+extent)*gain),0,steps)]
                if(v*v+dd*dd<=rad*rad)zz=mid
                else upper=mid
              }
            }
            xyz=u*ct+zz*st;depth=zz*ct-u*st
            idx=clamp(round((xyz+extent)*gain),0,steps)
            ok=true;break
          }
        }
        if(!ok||zz+dc<z[i]-1e-5)continue
        const cutFace=abs(zz-clipAt)<1e-6||abs(xyz)>extent-.001
        const dist=sqrt(depth*depth+v*v),dx=phase(xyz),a=ax[idx],b=skin[idx]
        const y=v*cr+depth*sr,z0=depth*cr-v*sr
        const theta=Math.atan2(z0,y),side=xyz+stage<0?0:1
        let pick=core,weight=1
        if(coat && dist>a+1e-5) {
          const dr=dist-a,wall=b-a,innerFrac=dr/(wall+.00001)
          if(b-dist<min(.035,wall*.05)){
            pick=(cutFace||Math.abs(theta-xyz*.17)<.04)?basal:schwann[side]
            weight=.93+.08*cos(13*theta+.8*sin(xyz*.72+theta*4))
          } else if(b-dist<min(.09,wall*.13)) {
            pick=schwann[side]
          } else if(dr<.004) {
            pick=periax
          } else if(dx<.5+junctionLength*(1-innerFrac*.54)) {
            // Map each outer turn onto a successively more nodal attachment.
            const taper=clamp((dx-.5)/(junctionLength*(1-innerFrac*.54)))
            const turn=1-taper*(1-innerFrac)
            const n=clamp(floor(turn*wraps),0,wraps-1)
            pick=dr<.028?paranode:loops[side][n]
            const resolved=min(wraps,k*junctionLength*.22)
            weight=.85+.135*cos(turn*resolved*TAU)+.055*sin(14*turn)
          } else if(dr<min(.065,wall*.3)&&dx<6.1) {
            pick=juxta
          } else if(abs(theta+.84+.4*sin(xyz*.41))<.022){
            pick=mes
          } else if(abs(xyz+extent*.40+innerFrac*R*.96+.19*sin(theta*2))<.089*R) {
            pick=incisure;weight=.89+.21*cos(innerFrac*R*42)
          } else {
            const turn=clamp(floor((dr-.004)/max(wall-.097,.001)*wraps+.135*theta),0,wraps-1)
            pick=sheath[side][turn]
            // Physical repeat at resolvable scale, wider textured bands in overview.
            const period=clamp((k*.017-1.3)/1.5)
            const t=dr-.004+.0023*theta+.002*sin(11*theta+xyz)
            const fine=TAU*t/.017
            const contrast=(.75*cos(fine)-.32*cos(2*fine))*period+
              cos(TAU*t/scaleStep)*(1-period)
            weight=.994+(.087+.35*period)*contrast+.037*sin(15*t)+.047*sin(xyz*2+4*theta)
          }
        } else {
          const gap=a-dist
          if(gap<reticleWidth||!cutFace){
            pick=membrane
            if(my && dx<.52)pick=node
            else if(my&&dx<2.2)pick=paranode
            else if(my&&dx<4.7&&gap<.012)pick=juxta
            weight=.965+.073*sin(theta*13+.8*sin(xyz*2))+.045*cos(31*theta+xyz*.5)
            if(pick===node)weight+=.056*cos(TAU*xyz/.19)
          } else if(!glia&&gap<.052&&cos(xyz*TAU/.19)>.3)pick=visit
          else {
            const corrugation=sin(1.2*xyz+.9*y)+.59*cos(1.5*xyz+z0*5)
            weight=.99+.072*sin(24*y+corrugation+2*theta)+.052*cos(42*z0+xyz)+.047*sin(7*xyz+3*y)+.063*cos(theta*62+xyz)
            if(glia)weight+=.061*cos(xyz*3.5+theta*9)
          }
        }
        z[i]=zz+dc
        id[i]=pick
        cut[i]=cutFace?1:0
        tint[i]=weight
      }
    }
  }
  if(my&&!s.isolate)hit(skin,maxRadius,coatPlane,true)
  if(!s.isolate||main)hit(ax,r*1.035,corePlane,false)
  if(glia)return
  function organelle(x,y,z0){return add3(base,[x,y*expansion(x),z0*expansion(x)])}
  const internal=corePlane?corePlane.slice():null
  if(internal&&!edgeClip)internal[0]+=r*.20
  const rnd=g.seed
  const fiberLines=min(260,max(25,round(coreDiameter()*31)))
  function coreDiameter(){return 2*r}
  for(let j=0;j<fiberLines;j++) {
    const angle=rnd()*TAU,rr=.91*r*sqrt(rnd())
    const phase=rnd()*5
    const key=j%3===0?'tubulin':'filament'
    const t=g.part(key,{owner,who})
    const radius=max(key==='tubulin'?.0125:.005,s.view?0:.54/k)
    g.curve(t,u=>{
      const x=(u*2-1)*extent,y=cos(angle)*rr+.024*r*sin(1.2*x+phase)
      return organelle(x,y,sin(angle)*rr+.023*r*cos(1.4*x+phase))
    },g.quick?8:28,radius,internal,.91+.21*rnd())
  }
  for(let j=0;j<min(68,ceil(r*7+6));j++){
    const x=(rnd()*1.86-.93)*extent,ang=rnd()*TAU,rr=r*.67*sqrt(rnd())
    const rad=min(.12+.10*rnd(),r*.23*expansion(x))
    const center=organelle(x,rr*cos(ang),rr*sin(ang))
    g.ell(part('mito'),center,[min(.82+.36*rnd(),extent*.22),rad,rad*.9],[1,.087*cos(ang),.042*sin(ang)],internal)
  }
  for(let j=0;j<min(210,ceil(r*65));j++){
    const x=(rnd()*1.91-.953)*extent,ang=rnd()*TAU,rr=r*.87*sqrt(rnd())
    g.ell(part('vesicle'),organelle(x,rr*cos(ang),rr*sin(ang)),min(.021+.045*rnd(),r*.09),axes[0],internal)
  }
  if(my) {
    if(s.middle){
      const center=[nucleusX,-.95*R,.17*R]
      g.ell(schwann[1],center,[extent*.45,.237*R,.32*R],[1,.02,.056],coatPlane)
      g.ell(part('nucleus',{name:'Schwann-cell nucleus',glia:true,who:cells[1]}),
        add3(center,[0,-.066*R,.092*R]),[extent*.343,.14*R,.181*R],[1,.044,.094],coatPlane)
    }
    for(let j=0;j<62;j++) {
      const a=rnd()*TAU,inner=neck*r,outer=inner+R*(.072+.17*rnd())
      const x=(.43+rnd()*.32)*(j%2?-1:1)
      if(abs(x-stage)>extent)continue
      const finger=part('microvillus',{glia:true,who:cells[+(x>0)]})
      g.curve(finger,t=>{
        const d=lerp(outer,inner,t),phi=a+.068*sin(PI*t)
        return [x*(1.42-.98*t)-stage,cos(phi)*d,sin(phi)*d]
      },5,min(.064,r*.046),null)
    }
  }
}
function fiberView(g) {
  const {f,s}=g
  const my=f.diameter-f.axon>.015, D=f.diameter
  const R=g.r, extent=R*1.61
  const rnd=g.seed
  // Endoneurial collagen outside the projected axis.
  for(let j=0;j<42;j++){
    const y=R*(.62+.39*rnd())*(j%2?1:-1)
    const z=R*(rnd()-.7),phase=TAU*rnd()
    g.curve(g.part('collagen'),t=>[(t*2-1)*extent*1.23,y+R*.028*sin(t*15+phase),z+.045*R*cos(t*17+phase)],24,.004*R,null,.25+.21*rnd())
  }
  if(my) {
    shaft(g,[0,0,0],D,f.axon,2*extent,fiberNo(f.id),{main:true,owner:f.id})
    return
  }
  const {bundle,outer}=remakArrangement(f)
  const peel=s.peel
  const focus=bundle.find(v=>v.id===f.id)
  const center=s.isolate?-focus.y:0,shift=s.isolate?-focus.z:0
  const cutLevel=1.12*outer-1.78*outer*peel+(s.isolate?0:focus.z*min(1,peel/.60))
  const clip=!s.view&&peel>.001?g.plane(cutLevel,-.075*peel):null
  shaft(g,[0,0,0],outer*2,outer*2,2*extent,'Remak bundle',{glia:true,edgeClip:clip})
  for(const item of bundle) {
    const {y,z,d,id}=item
    const body=[0,y+center,z+shift], who=fiberNo(id)
    shaft(g,body,d,d,2*extent,who,{main:id===f.id,owner:id,edgeClip:clip})
    const norm=hypot(y,z)||.01,A=norm<.03?0:y/norm,B=norm<.03?1:z/norm
    const a=norm+d*.51,b=outer
    const slit=g.part('mesaxon',{owner:id,who,glia:true})
    const phi=Math.atan2(B,A)
    for(let j=0;j<2;j++) {
      g.curve(slit,t=>[(t*2-1)*extent,cos(phi+.025*j)*a,sin(phi+.025*j)*a],10,.009,clip)
    }
    if(outer-a>.01&&abs(s.tilt)>62) {
      for(let j=0;j<2;j++)g.link(slit,[0,A*a-B*.021*j,B*a+A*.021*j],[0,A*b-B*.021*j,B*b+A*.021*j],.012,clip)
    }
  }
  g.ell(g.part('nucleus',{name:'Remak Schwann-cell nucleus'}),[-extent*.43,-outer*.89,outer*.21],[extent*.38,.18*outer,.23*outer],axes[0],clip)
}
function remakArrangement(f) {
  const all=[{id:f.id,axon:f.axon},...(f.companions||[]).filter(a=>a.id!==f.id&&a.axon>0)].sort((a,b)=>a.id-b.id)
  if(all.length===1)return {bundle:[{id:f.id,y:0,z:0,d:f.axon}],outer:f.axon*.93}
  // Preserve the same neighbor arrangement when selecting a different pocket.
  const maxD=max(...all.map(a=>a.axon)),rad=(maxD+.17)/(2*sin(PI/all.length))
  const bundle=all.map((item,i)=>({id:item.id,y:cos(TAU*i/all.length)*rad,z:sin(TAU*i/all.length)*rad,d:item.axon}))
  return {bundle,outer:rad+maxD/2+.19}
}


const somaCache=new WeakMap()
function somaRadius(f) {
  if(f.group==='motor')return 34
  if(f.group==='sympathetic')return 17
  if(!somaCache.has(f)){
    let r
    try{r=f.getSoma?.()?.r}catch{r=null}
    somaCache.set(f,r>0?r:clamp(12+f.diameter*1.27,9,34))
  }
  return somaCache.get(f)
}
function somaView(g){
  const {f}=g, R=somaRadius(f), rnd=g.seed, motor=f.group==='motor', sym=f.group==='sympathetic'
  const cell=fiberNo(f.id), C=[-.21*R,.20*R,0]
  // Vascular wall, lumen and red cells are nested in the same section plane.
  const endo=g.part('endothelium'), lumen=g.part('lumen')
  const capillary=t=>[1.24*R+R*.10*sin(t*6),R*(3*t-1.5),.061*R*cos(t*4)]
  g.curve(g.part('basal',{name:'Vascular basal lamina'}),capillary,21,4.32)
  for(const t of [.29,.72]){
    const p=add3(capillary(t),[-4.1,.15,.35])
    g.ell(g.part('pericyte'),p,[5.9,1.53,1.3],[-.08,1,.16])
    g.ell(g.part('nucleus',{name:'Pericyte nucleus'}),p,[2.91,1.09,.93],[-.08,1,.16])
  }
  g.curve(endo,capillary,21,4.1)
  g.curve(lumen,capillary,21,3.32)
  for(let j=0;j<floor(R*.22)+2;j++) {
    const a=capillary((j+.38)/(floor(R*.22)+2))
    g.ell(g.part('blood'),a,[3.14,2.53,1.7],[.08,1,.18])
  }
  for(let j=0;j<34;j++){
    const angle=TAU*rnd(), d=R*(1.28+rnd()*.44)
    const center=add3(C,[cos(angle)*d,sin(angle)*d,R*(rnd()-.48)])
    if(center[0]>R)continue
    const a=[-sin(angle),cos(angle),.16]
    if(j%6===0){
      g.ell(g.part('immune'),center,[.201*R,.155*R,.13*R],a)
      g.ell(g.part('nucleus',{name:'Macrophage nucleus'}),add3(center,[0,0,R*.04]),[R*.09,R*.10,R*.08],a)
    }else g.ell(g.part('fibroblast'),center,[R*.27,R*.031,R*.072],a)
  }
  const stem=g.part('axon',{who:cell,name:motor?'Motor axon':sym?'Postganglionic process':'Stem and T-junction',role:motor?'This axon exits through the ventral root. A motor soma lies in the ventral horn.':sym?'The postganglionic axon leaves a sympathetic ganglion and joins peripheral nerves or arterial plexuses.':'The continuous peripheral and central processes meet here. A short side stem reaches the sensory soma. There is no intervening synapse.'})
  if(motor||sym){
    for(let j=0;j<7;j++){
      const ph=TAU*j/7
      const branch=t=>add3(C,[cos(ph)*R*(.7+t),sin(ph)*R*(.65+t),R*.31*sin(ph+t*4)])
      g.curve(j?g.part('axon',{name:'Dendritic process'}):stem,branch,10,t=>R*(.165-.12*t))
    }
  } else {
    const radius=clamp(f.axon/2,.035*R,.111*R)
    g.curve(stem,t=>[C[0]+R*(.25*sin(t*TAU*.91)+.08*t),C[1]-R*(.77+.8*t),.018*R*cos(t*PI)],30,radius)
    g.curve(stem,t=>[R*(t*4.62-2.31),C[1]-1.57*R+.045*R*sin(TAU*t),.018*R*cos(t*PI)],40,radius)
    const satellites=max(4,floor(TAU*R/11))
    for(let k=0;k<satellites;k++){
      const a=TAU*k/satellites
      if(sin(a)<-.97)continue
      const cosA=cos(a),sinA=sin(a),P=add3(C,[1.009*R*cosA,1.001*R*sinA,.039*R*cos(6*a)])
      const axis=[-sinA,cosA,.09*sin(a*4)]
      const who='drg'+f.root+'-SG'+f.id+'.'+k
      const id=g.part('satellite',{who})
      const span=R*PI/satellites
      g.ell(g.part('basal',{name:'Glial basal lamina',who}),P,[span*1.17,.09*R,.169*R],axis)
      g.ell(id,P,[span*1.13,.080*R,.164*R],axis)
      if(k%2===0)g.ell(g.part('nucleus',{name:'Satellite-cell nucleus',who}),add3(P,[.028*R*cosA,.028*R*sinA,.027*R]),[.108*R,.054*R,.075*R],axis)
    }
  }
  const soma=g.part('soma',{who:cell,...(motor?{name:'Ventral horn soma',role:'A lower motor neuron has multiple dendrites and one efferent axon. Its path leaves through the ventral root and bypasses sensory ganglia.',source:'motor'}:sym?{name:'Sympathetic soma',role:'This multipolar cell resides in a sympathetic ganglion. Its postganglionic axon reaches a peripheral effector.',source:'sympathetic'}:{})})
  g.landmark=soma;g.coreId=stem
  g.ell(g.part('axolemma',{name:'Somatic membrane',who:cell}),C,R*1.001)
  g.ell(soma,C,R*.99)
  const origin=add3(C,[-R*.094,R*.031,R*.015])
  for(let j=0;j<550;j++){
    const a=rnd()*TAU,r=(.45+.511*rnd())*R
    const depth=R*(rnd()-.49)*1.38
    if(hypot(r,depth)>.91*R)continue
    const dir=[-sin(a),cos(a),.18*cos(5*a)],p=add3(C,[r*cos(a),r*sin(a),depth])
    if(j%3===0){
      const id=g.part('roughER')
      for(let k=-1;k<=1;k++){
        const q=add3(p,[cos(a)*k*.011*R,sin(a)*k*.011*R,0])
        g.ell(id,q,[.086*R,.004*R,.058*R],dir)
      }
    }else if(j%3===1)g.ell(g.part('mito'),p,[1.18,.28,.31],dir)
    else {
      const kind=p[0]>R*.1&&p[1]>R*.12?'lipofuscin':'vesicle'
      g.ell(g.part(kind),p,[.51,.29,.31],dir)
    }
  }
  g.ell(g.part('nucleus',{who:cell,name:'Neuronal nucleus'}),origin,[.389*R,.401*R,.37*R])
  g.ell(g.part('nucleolus',{who:cell}),add3(origin,[-R*.086,-R*.078,.025*R]),.097*R)
}
const endSizes={'FA-I':65,'SA-I':58,'FA-II':435,'SA-II':158,Ia:235,Ib:196,II:235,'γ':248,'α':64,SS:145,VS:62,HA:95}
function endView(g) {
  const {f,r:R}=g,code=f.code,rnd=g.seed
  const motor=f.group==='motor', sympathetic=f.group==='sympathetic'
  let spec=endingInfo[code]
  const kind=code==='U'?'unresolved':motor?'motor':'terminal'
  let change=spec?{name:spec[0],role:spec[1],protein:spec[2],source:spec[3]}:{}
  const term=g.part(kind,{who:f.code==='U'?fiberNo(f.id):'E-'+f.id+'-'+g.s.field,...change})
  g.coreId=g.landmark=term
  const rr=clamp(f.axon/2,R*.012,R*.046)
  const nerve=g.part('axon',{who:fiberNo(f.id),name:motor||sympathetic?'Efferent axon':'Afferent axon'})
  const p=(a,b,c=0)=>[R*a,R*b,R*c]
  const cable=(fn,a=.030,b=a,steps=30,i=term)=>g.curve(i,fn,steps,t=>R*lerp(a,b,t))
  const stripe=(id,a,b,r)=>g.link(id,p(...a),p(...b),r*R)
  const dot=(id,ctr,rad,ax=axes[0])=>g.ell(id,p(...ctr),p(...rad),ax)
  const drape=(z=.018)=> {
    for(let i=0;i<24;i++) {
      const y=R*(rnd()*2-1),phase=rnd()*PI
      g.curve(g.part('collagen'),t=>p(t*3.45-1.73,y/R+.036*sin(t*12+phase),-.41+.27*cos(3*t+phase)),18,z*R,g.objCut,.34)
    }
  }
  drape(.007)
  if(['FA-I','SA-I','FA-II','SA-II'].includes(code)){
    const ax=code==='FA-I'?[-.34,.819,0]:code==='SA-I'?[-.54,.81,0]:[-1.317,.014,0]
    const direction=code==='FA-I'?[.21,-.38,0]:code==='SA-I'?[.34,-.38,0]:[1,0,0]
    dot(g.part('heminode',{who:fiberNo(f.id)}),ax,[rr/R*1.48,rr/R*1.22,rr/R*1.21],direction)
  }
  if(code==='U') {
    stripe(term,[-1.4,0],[.45,0],rr/R)
    return
  }
  if(code==='FA-I'){
    const skew=rnd()*.055-.0275
    dot(g.part('capsule'),[0,-.04,0],[.451,.712,.39])
    for(let j=0;j<15;j++) {
      const y=-.666+.088*j+skew,frac=sqrt(max(.052,1-((y+.04)/.71)**2)),wid=.389*frac
      const a=[1,(j%2?1:-1)*.078+skew,.009]
      const xx=(j%2?1:-1)*.047
      const who=ordinal('Lamellar cell',j+1)
      dot(g.part('lamella',{who}),[xx,y,0],[wid,.052,.348*frac],a)
      dot(g.part('nucleus',{name:'Lamellar-cell nucleus',who}),[(j%2?1:-1)*wid*.91,y,.014],[.069,.029,.058],a)
    }
    stripe(nerve,[-.44,1],[-.23,.62],rr/R)
    cable(t=>p(-.21*cos(t*TAU*7),.64-t*1.27,.12*sin(t*TAU*7)),.035,.012,128)
    for(let j=0;j<6;j++){
      const y=.58-j*.184
      cable(t=>p(.17-.45*t,y-.029*sin(PI*t),.016+.06*cos(t*PI)),.018,.009,8)
    }
  } else if(code==='SA-I') {
    const boundary=x=>.07*cos(x*6)-.1
    for(let l=0;l<4;l++)for(let j=-6;j<=6;j++){
      const x=j*.195+(l%2)*.091+.025*(rnd()-.5)
      const ctr=[x,boundary(x)-l*.207-.129+.026*(rnd()-.5),rnd()*.05-.019]
      const tilt=[1,.31*sin(j*2+l)+.24*(rnd()-.5),0]
      dot(g.part('epithelial'),ctr,[.109+.04*rnd(),.134+.028*rnd(),.17],tilt)
      dot(g.part('nucleus',{name:'Keratinocyte nucleus'}),add3(ctr,[rnd()*.03-.014,rnd()*.03-.014,0]),[.047+.016*rnd(),.059+.024*rnd(),.086],tilt)
    }
    cable(t=>p(-1.4+t*2.8,boundary(-1.4+t*2.8)+.081,0),.014,.014,47,g.part('basal'))
    stripe(nerve,[-.71,1],[-.37,.62],rr/R)
    for(let j=-2;j<=2;j++) {
      const x=.42*j, y=boundary(x),who=ordinal('Merkel cell',j+3)
      cable(t=>p(lerp(-.37,x,t)+.059*sin(6*t),lerp(.63,y+.099,t),-.016+.008*sin(t*4)),.026,.014,16)
      dot(term,[x,y+.099,0],[.126,.040,.109])
      dot(g.part('merkel',{who}),[x,y-.007,0],[.098,.105,.13])
      dot(g.part('nucleus',{name:'Merkel-cell nucleus',who}),[x,y-.026,0],[.061,.055,.071])
      for(let q=0;q<15;q++)dot(g.part('vesicle'),[x+(rnd()-.5)*.119,y+.052+rnd()*.016,rnd()*.061],[.005,.005,.005])
    }
  } else if(code==='FA-II'||code==='SA-II'||code==='AJ') {
    const pac=code==='FA-II',layers=pac?33:7
    dot(g.part('capsule'),[.07,0,0],[1.236,.766,.65])
    for(let i=0;i<layers;i++) {
      const u=i/layers,r=(1-u)*.655+.075,len=1.184-.679*u
      const ctr=[.07+.015*cos(i*.7),.011*sin(i*.43),0]
      const who=ordinal('Lamellar envelope',i+1)
      g.ell(g.part('lamella',{who}),p(...ctr),p(len,r,r*.86),axes[0],g.objCut,i%2?.79:1.17)
      if(i%4===0){
        const a=TAU*rnd()
        dot(g.part('nucleus',{name:'Lamellar-cell nucleus',who}),[ctr[0]+(len-.009)*cos(a),ctr[1]+(r-.011)*sin(a),.016],[.036,.009,.037],[-len*sin(a),r*cos(a),0])
      }
    }
    stripe(nerve,[-1.7,.022],[-.48,0],rr/R)
    stripe(term,[-.48,0],[.55,.001],.026)
    if(!pac)for(let j=-4;j<=4;j++)cable(t=>p(-.4+.89*t,j*.027*sin(t*3.6),j*.004),.011,.006)
  } else if(['Ia','II','γ','Ib'].includes(code)) {
    const tendon=code==='Ib'
    dot(g.part('capsule'),[0,0,0],[1.4,.52,.45])
    for(let j=-2;j<=2;j++){
      const i=g.part(tendon?'collagen':'muscle')
      const y=.146*j
      cable(t=>p(3.6*t-1.8,y+.016*cos(8*t),.042*sin(t*5+j)),.058,.06,26,i)
      if(!tendon)for(let n=-2;n<=2;n++)dot(g.part('nucleus',{name:'Intrafusal nucleus'}),[.082*n,y,.047],[.031,.025,.028])
    }
    const off=code==='Ia'?0:code==='γ'?.94:-.44
    stripe(nerve,[-.34,-1],[off-.26,-.382],rr/R)
    for(let j=-2;j<=2;j++){
      const y=.146*j
      stripe(term,[off-.26,-.382],[off-.24,y],.012)
      if(code==='Ia')cable(t=>p(-.24+.48*t,y+.081*cos(t*TAU*7),.074*sin(t*TAU*7)),.013,.012,98)
      else for(let m=-2;m<=2;m++) {
        cable(t=>p(off-.24+t*.52,y+m*.026*t+.022*sin(8*t),.045),.014,.007,14)
        dot(term,[off+.29,y+m*.029,.044],[.036,.017,.036])
      }
    }
  } else if(code==='α') {
    for(let j=0;j<4;j++){
      const y=.09+j*.23
      stripe(g.part('muscle'),[-1.67,y],[1.67,y],.13)
    }
    stripe(nerve,[-.96,-1],[-.21,-.59],rr/R)
    const fold=g.part('fold')
    cable(t=>p(1.97*t-.99,-.029+.022*sin(68*TAU*t),.017),.009,.009,440,fold)
    for(let i=-1;i<=1;i++){
      const ctr=[i*.68,-.137,-.018]
      dot(g.part('schwann',{name:'Terminal Schwann cell',role:'A specialized nonmyelinating glial cell covers motor terminals.',protein:'S100β · terminal glial markers',source:'endplate'}),ctr,[.39,.047,.049])
      dot(g.part('nucleus',{name:'Terminal glial nucleus'}),[i*.68,-.158,.019],[.048,.032,.041])
    }
    for(let j=-5;j<=5;j++){
      const x=.193*j
      cable(t=>p(lerp(-.21,x,t)+.04*sin(7*t),-.59+t*.50,.08*cos(3*t)),.023,.016,19)
      dot(term,[x-.001,-.074,.023],[.087,.053,.074])
      for(let m=0;m<11;m++)dot(g.part('vesicle',{name:'Synaptic vesicle'}),[x+(rnd()-.5)*.124,-.048+(rnd()-.48)*.022,.026],[.006,.006,.006])
    }
  } else if(code==='SS'||code==='VS') {
    if(code==='VS'){
      dot(g.part('muscle',{name:'Vascular smooth muscle'}),[0,0,0],[2.14,.38,.38])
      dot(g.part('endothelium'),[0,0,0],[2.14,.313,.306])
      dot(g.part('lumen'),[0,0,0],[2.13,.27,.26])
      cable(t=>p(t*2.8-1.4,.428*cos(TAU*4*t),.417*sin(TAU*4*t)),.019,.012,102)
    }else {
      const coil=g.part('gland')
      cable(t=>p(.524*cos(t*TAU*8),-.48+t+.196*sin(t*TAU*8),.238*sin(t*TAU*5)),.084,.081,204,coil)
      cable(t=>p(.655*cos(t*TAU*5),-.59+1.18*t,.213*sin(t*TAU*5)),.024,.016,120)
    }
    for(let j=0;j<36;j++){
      const t=j/36,ang=TAU*t
      dot(term,code==='VS'?[t*2.8-1.4,.428*cos(ang*4),.417*sin(ang*4)]:[.655*cos(ang*5),-.59+1.18*t,.213*sin(ang*5)],[.046,.035,.038])
    }
  } else if(code==='III'||code==='IV'){
    for(let j=-2;j<=2;j++){
      const y=.36*j
      stripe(g.part('muscle'),[-1.8,y],[1.8,y+.053],.141)
      dot(g.part('nucleus',{name:'Peripheral myonucleus'}),[.6*cos(3*j),y-.115,.025],[.093,.031,.046])
    }
    stripe(nerve,[-1.32,.18],[-.66,.17],rr/R)
    for(let j=-2;j<=2;j++){
      const tx=.24+rnd()*.9,ty=.18+.36*j
      cable(t=>p(lerp(-.68,tx,t)+.056*sin(t*11),lerp(.17,ty,t)+.021*sin(17*t),.041),.016,.008,36)
      dot(term,[tx-.056,ty-.018,.041],[.042,.019,.024])
    }
  } else {
    if(code==='HA'||code==='C-LT'&&String(f.region).startsWith('Dorsal')){
      stripe(g.part('epithelial',{name:'Follicular epithelium'}),[-.41,.69],[.18,-.55],.27)
      stripe(g.part('hair'),[-.34,.52],[.33,-1.1],.128)
      cable(t=>p(-.31+.42*t+.268*cos(TAU*5*t),.49-.89*t,.266*sin(TAU*5*t)),.023,.013,120)
      stripe(nerve,[-1.15,.98],[-.54,.42],rr/R)
      for(let j=0;j<18;j++){
        const a=TAU*j/18
        cable(t=>p(-.431+.26*t+.281*cos(a),.662-.528*t,.274*sin(a)),.012,.006,17)
      }
      return
    }
    for(let j=0;j<2;j++)for(let n=-6;n<=6;n++) {
      const y=-.61-j*.22+sin(n)*.041
      dot(g.part('epithelial'),[n*.22,y,-.112],[.145,.177,.175])
      dot(g.part('nucleus'),[n*.22,y,-.065],[.041,.073,.105])
    }
    stripe(nerve,[-.34,1],[0,.52],rr/R)
    for(let j=-4;j<=4;j++){
      const end=j*.293,stop=.73+.64*rnd()
      cable(t=>p(end*t+.05*sin(t*14),.52-t*stop,.09*sin(4*t+j)),.017,.007,24)
      for(let a=0;a<3;a++){
        const c=.27+.22*a
        cable(t=>p(end*c+.05*sin(c*14)+(rnd()-.5)*.021+.22*t,.52-c*stop-.24*t,.09*sin(4*c+j)),.009,.004,8)
      }
    }
  }
}


const refs=key=>{
  const src=sources[key]||sources.nerve
  return '<a href="'+src[1]+'" target="_blank" rel="noopener noreferrer">'+src[0]+' →</a>'
}
const button=(key,label,extra='')=>'<button type="button" data-act="'+key+'" '+extra+'>'+label+'</button>'
const dial=(id,title,a,b,step,value)=>'<label><output data-mi="'+id+'Out"></output>'+title+
  '<input data-mi="'+id+'" type="range" min="'+a+'" max="'+b+'" step="'+step+'" value="'+value+'" aria-label="'+title+'"></label>'
const canvas=id=>'<canvas aria-hidden="true" data-mi="'+id+'"></canvas>'
function template(){
  return [
    '<div class="mi-bar"><div><h2>Fiber microscope</h2><p class="mi-caption" data-mi="identity"></p></div>',
    '<div class="mi-group" role="group" aria-label="Specimen">',
    '<label class="mi-field" data-mi="fieldLabel" hidden>Ending <select data-mi="field" aria-label="Ending branch"></select></label>',
    ...modes.map(key=>button('site-'+key,modeName[key])),
    '</div></div><div class="mi-bar"><div class="mi-group" role="group" aria-label="Imaging">',
    ...names.map((label,i)=>button('view-'+i,label)),
    '</div><div class="mi-group">',
    button('source','Source plate'),button('long','Longitudinal'),button('cross','Transverse'),button('reset','Reset view'),
    '</div></div>',
    '<div data-mi="board" class="mi-board"><figure class="mi-plate">',
    '<div data-mi="stage" class="mi-stage" tabindex="0" role="group" aria-label="Reconstructed specimen. Drag to rotate. Shift-drag to move. Arrow keys to rotate. Plus or minus to zoom. Select a structure or use the inventory.">',
    canvas('specimen'),canvas('glow'),canvas('labels'),
    '<div class="mi-flag"><span data-mi="flag"></span><span data-mi="pulseLabel"></span></div>',
    '<div class="mi-scale"><span data-mi="scale"></span><i data-mi="ruler"></i></div>',
    '<div class="mi-tooltip" data-mi="tip" hidden></div>',
    '<div class="mi-tool">',button('minus','−','aria-label="Zoom out"'),button('plus','+','aria-label="Zoom in"'),
    button('move','Pan'),button('measure','Measure'),button('save','PNG','aria-label="Save specimen PNG"'),'</div></div>',
    '<p data-mi="caliper" class="mi-caliper" hidden></p>',
    '<div class="mi-instrument">',
    dial('tilt','Tilt',-90,90,1,13),dial('roll','Roll',-180,180,1,9),
    dial('peel','Dissect',0,100,1,80),dial('zoom','Zoom',1,50,.1,1),
    '</div><div class="mi-instrument" data-mi="optics" hidden>',
    dial('section','Plane depth',-100,100,.2,0),dial('focus','Defocus',0,2,.01,0),
    dial('slab','Thickness',.1,2.5,.1,.6),
    '<label>Label channel<select class="mi-wide" data-mi="tag" aria-label="Label channel"></select></label></div>',
    '<div class="mi-bar"><span class="mi-caption" data-mi="hint">Drag to turn · Shift-drag or pan to move · Scroll to enlarge · Select any visible structure</span>',
    '<div class="mi-group">',button('middle','Mid-internode'),button('isolate','Axon only'),button('pulse','Spike marks'),button('labels','Callouts'),'</div></div>',
    '<figcaption class="mi-caption" data-mi="technique" style="padding-top:7px"></figcaption>',
    '</figure><figure class="mi-ref" data-mi="ref" hidden>',
    '<div class="mi-side-head"><h4>Published figure</h4>',button('hide','Close'),'</div>',
    '<select data-mi="references" class="mi-wide" aria-label="Reference micrograph"></select>',
    '<div class="mi-photograph" data-mi="viewport" tabindex="0"><img data-mi="photo" alt=""></div>',
    '<div class="mi-split"><span class="mi-caption">Independent scale</span>',button('native','Native pixels'),'</div>',
    '<figcaption data-mi="credit" class="mi-caption"></figcaption>',
    '</figure><aside class="mi-sidebar"><div>',
    '<div class="mi-side-head"><h4>Structure</h4><span class="mi-number" data-mi="visible"></span></div>',
    '<select data-mi="parts" class="mi-wide" aria-label="Visible structure"></select>',
    '<div class="mi-split" style="margin-top:7px"><span data-mi="counter" class="mi-number"></span>',
    '<div class="mi-group">',button('prev','←','aria-label="Previous instance"'),button('next','→','aria-label="Next instance"'),button('center','Locate'),'</div></div>',
    '<div data-mi="detail" class="mi-section mi-inspection" aria-live="polite"></div>',
    '</div><div class="mi-section"><h4>Specimen dimensions</h4><div data-mi="dimensions"></div>',
    '<div data-mi="chem" class="mi-section"></div>',
    '<div data-mi="target" class="mi-section" hidden></div>',
    '</div></aside></div>',
    '<section class="mi-transduce" data-mi="probe" hidden>',
    '<div class="mi-bar"><div><h2>Receptor potential</h2><p class="mi-caption">Local deformation experiment · independent of the hand trial</p></div>',
    '<span class="mi-number" data-mi="probeLabel"></span></div>',
    '<div class="mi-circuit"><div class="mi-traces">',
    '<span class="mi-key"><i style="color:#25443c"></i>Afferent terminal <span class="mi-key" data-mi="merkelKey">',
    '<i style="color:#9d4326"></i>Merkel cell</span><i style="border-top-style:dashed"></i>Illustrative threshold</span>',
    '<canvas data-mi="graded" class="mi-graded" role="img" aria-label="Normalized deformation and simulated graded voltages over 300 milliseconds"></canvas></div>',
    '<div class="mi-dials">',dial('load','Relative deformation',0,100,1,75),dial('ramp','Ramp duration',2,55,1,25),
    '<div data-mi="receptorNumbers"></div><p class="mi-caption" data-mi="receptorEvidence"></p></div></div>',
    '<details><summary>How this example adapts</summary><div data-mi="probeMethod" class="mi-method"></div></details></section>',
    '<section class="mi-cable">',
    '<div class="mi-bar"><div><h2>Impulse propagation</h2><p class="mi-caption" data-mi="solver"></p></div>',
    '<div class="mi-group">',button('resetc','Reset copy'),button('csv','Traces CSV'),'</div></div>',
    '<div class="mi-circuit"><div class="mi-traces">',
    '<div class="mi-split"><span class="mi-key">',
    '<i style="color:#25443c"></i>Original <i style="color:#b3492c"></i>Test copy <i style="border-top-style:dashed"></i>Near site</span>',
    '<span class="mi-number" data-mi="time"></span></div>',
    '<canvas data-mi="plot" class="mi-plot" role="img" aria-label="Simulated membrane voltages and currents. Move over the chart or use the time slider to inspect a sample."></canvas>',
    '<canvas data-mi="cable" class="mi-propagate" role="img" aria-label="Simulated voltage along the original and altered cable"></canvas>',
    '<div class="mi-row">',button('play','Play'),'<label style="flex:1">Sample time<input data-mi="cursor" type="range" value="0" min="0" max="1000" step="1" aria-label="Cable sample time"></label>',
    '<span class="mi-caption">1 ms per second</span></div>',
    '<p class="mi-caption" data-mi="current"></p><p class="mi-caption" data-mi="gates"></p></div>',
    '<div><div class="mi-dials">',
    dial('temp','Temperature',24,40,.5,31),dial('sodium','Available Na⁺ channels',0,100,1,75),
    dial('wrap','Retained myelin',1,100,1,62),
    '<div class="mi-split">',button('run','Solve both cables','class="mi-action"'),'<span class="mi-caption" data-mi="status" role="status"></span></div>',
    '<p data-mi="error" class="mi-alert" role="alert" hidden></p>',
    '</div><div data-mi="comparison" aria-live="polite"></div>',
    '<p class="mi-caption" data-mi="window"></p>',
    '</div></div>',
    '<details><summary>Membrane equations, ion gradients and evidence</summary><div class="mi-method" data-mi="methods"></div></details>',
    '</section>'
  ].join('')
}
const row=(a,b,c)=>'<tr><td>'+a+'</td><td>'+b+'</td>'+(c!=null?'<td>'+c+'</td>':'')+'</tr>'
const table=(rows,head=[],classes='')=>'<table class="mi-table '+classes+'">'+
  (head.length?'<thead><tr>'+head.map(a=>'<th>'+a+'</th>').join('')+'</tr></thead>':'')+'<tbody>'+rows.join('')+'</tbody></table>'
function condition(f) {
  return f.diameter-f.axon>.015
}
function radius(f,site){
  if(site==='soma')return somaRadius(f)*1.625
  if(site==='ending')return endSizes[f.code]||70
  return condition(f)?f.diameter*.896:remakArrangement(f).outer*1.54
}
function dimensions(f,s) {
  const my=condition(f)
  const rows=[row('Axon',fmt(f.axon,3)+' µm'),row('Outer fiber',fmt(f.diameter,3)+' µm')]
  if(my)rows.push(row('g-ratio',fmt(f.axon/f.diameter,3)),row('Sheath',fmt((f.diameter-f.axon)/2,3)+' µm'),
    row('Wraps ≈',String(round((f.diameter-f.axon)/.034))),row('Internode',fmt(f.internode||f.diameter*100,0)+' µm'))
  else rows.push(row('Local pockets',String(remakArrangement(f).bundle.length)))
  if(s.site==='soma')rows.push(row('Soma Ø ≈',fmt(somaRadius(f)*2,1)+' µm'))
  return table(rows)+
    '<p class="mi-caption">'+(my?'Wrap count assumes a 17 nm membrane repeat.':'The selected core and any supplied neighboring profiles share a reconstructed glial envelope.')+
    ' All subcellular positions are modeled.</p>'
}
function methodText(r,test) {
  const {geom:g}=r, my=g.myelinated
  const ions=[['Na⁺',15,145,1],['K⁺',140,4,1],['Ca²⁺',.0001,1.2,2],['Cl⁻',10,120,-1]]
  return [
    '<div><h4>Reference membrane</h4><p>Both runs inject the same single intracellular pulse. The comparison starts at 37 °C and uses a straight cable with sealed ends. Replaying the local solver leaves the hand trial unchanged.</p>',
    '<p>',my?
    'Each of 17 active nodes borders attachment zones, paranodal flanks and internodal compartments. Two coupled conductors represent the axoplasm and periaxonal fluid. The membrane has transient and persistent Na⁺, slow K⁺ and leak currents.':
    'A 2.4 mm shaft between the first and last compartment centers has gated Na⁺ and delayed rectifier K⁺ current at every compartment. This follows the peripheral branch of the Sundt sensory model. A T-junction and ganglion are outside this experiment.',
    '</p><p class="mi-caption">Cₘ dVₘ/dt = I<sub>in</sub> − I<sub>axial,out</sub> − Σ gⱼ(Vₘ − Eⱼ). Gates approach equilibrium exponentially. Voltage and axial current use an implicit step of ',
    fmt(r.dt*1000,1),' µs. A successful event crosses 0 mV upward at the drive, near and far sites in that order. Delay runs from near to far.</p>',
    table([
      row('Compartments',g.elements.length),
      row('Active membrane',my?'2 µF/cm²':'1 µF/cm²'),
      row('Peak Na⁺ conductance',my?'3 + 0.01 S/cm²':'0.04 S/cm²'),
      row('Peak K⁺ conductance',my?'0.08 S/cm²':'0.04 S/cm²'),
      row('Axial resistivity',my?'70 Ω cm':'100 Ω cm'),
      row('Axial resistance at probe',fmt(g.elements[g.far].axial,3)+' MΩ'),
      row('Leak reversal',fmt(r.leakReversal,1)+' mV'),
      ...(my?[row('Internodal periaxonal gap','4 nm'),row('Sheath capacitance',fmt(.1/(2*g.wraps)*1000,3)+' nF/cm²')]:[])
    ]),
    '<p class="mi-caption">',my?refs('myelin'):refs('bare'),'. ',
    my?'The original motor model used specific outer calibers from 5.7 to 16 µm. Other geometries and sensory kinetics are extrapolations.':
      'This peripheral sensory shaft has no terminal, soma or branch. Transfer to sympathetic axons is exploratory.',
    ' In the seed-42 comparison across 66 parents, the mean absolute difference between this cable and population speeds for the ',
    my?'42 myelinated shafts was 15.24 m/s.':'24 unmyelinated shafts was 0.65 m/s.',
    ' The comparison uses three parents per functional class at 37 °C.</p></div>',
    '<div><h4>Illustrative ionic gradients</h4>',
    table(ions.map(([nm,ci,co,z])=>'<tr><td>'+nm+'</td><td>'+ci+'</td><td>'+co+'</td><td>'+fmt(nernstMv(ci,co,z),1)+'</td><td>'+fmt(nernstMv(ci,co,z,test.T),1)+'</td></tr>'),['Ion','In · mM','Out · mM','37 °C',fmt(test.T,1)+' °C']),
    '<p class="mi-caption">Nernst potential in mV at the reference and test temperatures. E = RT ln(c<sub>out</sub>/c<sub>in</sub>) / zF. Concentrations are illustrative. The ion-channel equations use fixed Na⁺ and K⁺ reversal potentials of +50 and −90 mV. Ca²⁺, Cl⁻, Na⁺/K⁺ pumping and metabolic depletion are anatomical context. They do not vary in this short calculation.</p>',
    '<h4 style="margin-top:16px">What the labels mean</h4><p>Protein labels describe candidate molecules and published localization in comparable structures. Stain intensities are simulated. RNA measurements alone cannot identify the protein complement or terminal field of this individual axon.</p>',
    '<p class="mi-caption">',refs('node'),' · ',refs('nerve'),' · ',refs('transcript'),'</p></div>'
  ].join('')
}
function chartContext(canvas){
  const scale=min(2,devicePixelRatio||1)
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return null
  if(canvas.width!==round(w*scale))canvas.width=round(w*scale)
  if(canvas.height!==round(h*scale))canvas.height=round(h*scale)
  const ct=canvas.getContext('2d')
  ct.setTransform(scale,0,0,scale,0,0)
  ct.clearRect(0,0,w,h)
  ct.font='11px Arial'
  return {ct,w,h}
}
function rule(ct,x0,y0,x1,y1,color,width=1,dash=[]){
  ct.beginPath();ct.moveTo(x0,y0);ct.lineTo(x1,y1)
  ct.strokeStyle=color;ct.lineWidth=width;ct.setLineDash(dash);ct.stroke()
  ct.setLineDash([])
}
function tracePlots(canvas,base,test,cursor) {
  const chart=chartContext(canvas)
  if(!chart)return
  const {ct,w,h}=chart
  const left=49,right=w-15,width=right-left,N=base.t.length
  const near=i=>left+width*i/(N-1)
  const range=field=>{
    let a=.00001
    for(const result of [base,test])for(const v of result[field])a=max(a,abs(v))
    const unit=10**(floor(Math.log10(a))-1)
    return ceil(a/unit)*unit
  }
  const na=range('Ina'),k=range('Ik')
  const axis=round(h*.405),mid=round(h*.68)
  const strips=[
    [19,axis-11,-100,60,'Membrane · mV',['Vnear','V'],[-80,-40,0,40]],
    [axis+16,mid-8,-na*1.06,.08*na,'Na⁺ current · nA',['Ina'],[-na,-na/2,0]],
    [mid+15,h-24,-k*.08,k*1.06,'K⁺ current · nA',['Ik'],[0,k/2,k]]
  ]
  for(const [minY,maxY,low,high,title,fields,values] of strips) {
    const ordinate=v=>maxY-(v-low)/(high-low)*(maxY-minY)
    ct.fillStyle=lineColor;ct.textAlign='left';ct.fillText(title,left,minY-7)
    ct.textAlign='right'
    for(const value of values){
      const y=ordinate(value)
      rule(ct,left,y,right,y,value?'#d2d5c9':'#85968b')
      const label=value&&abs(value)<.001?value.toExponential(1):String(+value.toPrecision(2))
      ct.fillStyle='#374c42';ct.fillText(label,left-6,y+3)
    }
    for(let j=0;j<=4;j++){
      const x=left+width*j/4
      rule(ct,x,minY,x,maxY,'#c6cdc1',.6,[3,3])
      if(fields[0]==='Ik'){
        ct.textAlign=j===0?'left':j===4?'right':'center'
        ct.fillStyle=lineColor;ct.fillText(fmt(base.t[N-1]*j/4,2)+(j===4?' ms':''),x,maxY+17)
      }
    }
    ct.fillStyle='#c0ae6838';ct.fillRect(near(base.onset/base.dt),minY,width*base.width/base.t[N-1],maxY-minY)
    for(const [r,color] of [[base,lineColor],[test,testColor]]) {
      for(const field of fields){
        ct.strokeStyle=color;ct.lineWidth=field==='Vnear'?1.1:1.7
        ct.beginPath()
        ct.setLineDash(field==='Vnear'?[4,3]:[])
        for(let j=0;j<N;j++)ct.lineTo(near(j),ordinate(r[field][j]))
        ct.stroke();ct.setLineDash([])
        ct.beginPath();ct.fillStyle=color
        ct.arc(near(cursor),ordinate(r[field][cursor]),2.3,0,TAU);ct.fill()
      }
    }
    rule(ct,near(cursor),minY,near(cursor),maxY,'#544931',.9)
  }
}
function gradedPlot(canvas,r) {
  const chart=chartContext(canvas)
  if(!chart)return
  const {ct,w,h}=chart
  const left=44,width=w-left-12
  const x=t=>left+width*t/300, y=v=>h-31-(v+70)*(h-125)/70
  const drive=a=>62-35*a
  ct.textAlign='left';ct.fillStyle=lineColor;ct.fillText('Deformation',left,14)
  ct.fillText('Potential · mV',left,85)
  for(let k=0;k<=6;k++){
    const px=x(k*50)
    rule(ct,px,23,px,64,'#d0d2c5',.8,[2,3])
    rule(ct,px,y(-70),px,y(0),'#d0d2c5',.8,[2,3])
    ct.textAlign=k===6?'right':'center'
    ct.fillText(k===6?'300 ms':String(k*50),px,h-9)
  }
  ct.textAlign='right'
  for(const q of [0,1]){
    rule(ct,left,drive(q),w-10,drive(q),'#ccd0c0')
    ct.fillText(q===1?'100%':'0',left-7,drive(q)+3)
  }
  for(const v of [-70,-54,-30,0]){
    const threshold=v===r.threshold
    rule(ct,left,y(v),w-10,y(v),threshold?'#735239':'#ccd0c0',1,threshold?[4,4]:[])
    ct.fillText(String(v),left-7,y(v)+3)
  }
  const line=(a,fn,color)=>{
    ct.beginPath()
    for(let i=0;i<a.length;i++)ct.lineTo(x(r.t[i]),fn(a[i]))
    ct.lineWidth=1.8;ct.strokeStyle=color;ct.stroke()
  }
  line(r.x,drive,'#426686')
  line(r.terminal,y,lineColor)
  if(r.merkel)line(r.merkel,y,testColor)
  if(r.first!==null){
    ct.fillStyle='#9d4326'
    ct.beginPath();ct.arc(x(r.first),y(r.threshold),3.5,0,TAU);ct.fill()
  }
}

function voltageColor(v){
  const p=clamp((v+80)/110)
  return 'rgb('+round(lerp(46,249,p))+','+round(lerp(80,173,p))+','+round(lerp(90,33,p))+')'
}
function propagation(canvas,base,test,idx) {
  const chart=chartContext(canvas)
  if(!chart)return
  const {ct,w}=chart
  const x0=66, width=w-x0-10
  for(const [r,y,name] of [[base,25,'Original'],[test,51,'Copy']]) {
    const {geom,field,stride}=r,c=geom.elements
    const start=c[0].x, span=c.at(-1).x-start
    const x=z=>x0+width*(z-start)/span
    const t=round(idx/stride)
    const offset=min(t* c.length,field.length-c.length)
    ct.fillStyle=lineColor;ct.fillText(name,0,y+4)
    for(let j=0;j<c.length;j++) {
      const p=c[j],x1=max(x0,x(p.x-p.length/2)),x2=min(w-10,x(p.x+p.length/2))
      const v=field[offset+j]
      ct.fillStyle=voltageColor(v)
      ct.fillRect(x1,y-6,max(.65,x2-x1+.25),12)
    }
    if(geom.myelinated)for(const j of geom.active){
      ct.fillStyle=voltageColor(field[offset+j]);ct.fillRect(x(c[j].x)-1.4,y-9,2.8,18)
    }
    if(r===base) {
      ct.fillStyle='#3b5046'
      for(const [j,a] of [[geom.drive,'In'],[geom.near,'Near'],[geom.far,'Far']]){
        ct.textAlign='center';ct.fillText(a,x(c[j].x),10)
      }
      ct.textAlign='left'
    }
  }
  const grad=ct.createLinearGradient(x0,0,x0+77,0)
  grad.addColorStop(0,voltageColor(-80));grad.addColorStop(1,voltageColor(30))
  ct.fillStyle=grad;ct.fillRect(x0,70,77,7)
  ct.fillStyle=lineColor;ct.fillText('−80 to +30 mV',x0+82,77)
  if(w>370){ct.textAlign='right';ct.fillText('Near to far '+fmt(base.span/1000,2)+' mm',w-10,77)}
}


function downloadLocal(name,blob){
  const u=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=u;a.download=name;a.click()
  setTimeout(()=>URL.revokeObjectURL(u),15000)
}
function exportPair(f,base,test) {
  const fields=['Vdrive','Vnear','V','Ina','Ik','Ileak','Vpc','Ipersistent','Icapacitive','mOpen','kOpen','slowOpen']
  const labels=['input_mV','near_mV','far_mV','Na_nA','K_nA','leak_nA','adjacent_periaxonal_mV','persistent_Na_nA','capacitive_nA','fast_Na_open_fraction','K_open_fraction','persistent_Na_open_fraction']
  const cfg=['fiber_id','time_ms','current_nA','axon_um','fiber_um','pitch_um','probe_span_um','reference_wraps','copy_temperature_C','copy_na_fraction','copy_wraps']
  const rows=[[...cfg,...labels.map(x=>'original_'+x),...labels.map(x=>'copy_'+x)].join(',')]
  for(let i=0;i<base.t.length;i++){
    const t=base.t[i]
    const current=base.amp*max(0,min(t,base.onset+base.width)-max(t-base.dt,base.onset))/base.dt
    rows.push([fiberNo(f.id),fmt(t,6),fmt(current,9),base.geom.core,base.geom.outer,base.geom.pitch,base.span,base.geom.wraps,test.T,test.availability,test.geom.wraps,
      ...[base,test].flatMap(r=>fields.map(k=>['Vpc','Ipersistent','slowOpen'].includes(k)&&!r.geom.myelinated?'':fmt(r[k][i],10)))].join(','))
  }
  downloadLocal('Nerve-'+fiberNo(f.id)+'-local-cable.csv',new Blob([rows.join('\r\n')],{type:'text/csv'}))
}
function compareTable(base,test,f) {
  const pair=(name,fn)=>row(name,fn(base),fn(test))
  return table([
    pair('Temperature · °C',r=>fmt(r.T,1)),
    pair('Available Na⁺',r=>round(100*r.availability)+'%'),
    ...(base.geom.myelinated?[pair('Wraps',r=>r.geom.wraps)]:[]),
    pair('At rest · mV',r=>fmt(r.rest,1)),
    pair('Far peak · mV',r=>fmt(r.peak,1)),
    pair('Propagation',r=>r.propagated?'Passed':'No crossing'),
    pair('Delay · ms',r=>r.propagated?fmt(r.delay,3):'—'),
    pair('Speed · m/s',r=>fmt(r.velocity,2)),
    pair('Population · m/s',r=>r===base?fmt(f.velocity,2):'—')
  ],['Measure','Original','Copy'],'mi-copy')
}
// Marker evidence and electrical conductance are intentionally separate.
// A visible juxtaparanodal molecular domain does not create an extra current.
function chemistry(g,part){
  const {kind:k}=part,f=g.f,my=condition(f),ending=g.s.site==='ending'
  const evidence={
    node:'Human peripheral nodal organization. Channel subtype assignment is inferred.',
    skeleton:'About 190 nm periodicity in human peripheral nerve.',
    paranode:'Human paranodal localization. Contact geometry is reconstructed.',
    loop:'The membrane turn number and its termination are reconstructed.',
    juxta:'Kᵥ1.2 labeling in control human sural nerve.',
    schwann:ending?'S100 in terminal glia at human neuromuscular junctions.':'Schwann markers in human lower-limb nerve.',
    remak:'Human peripheral nerve. NGFR alone cannot identify a Remak cell.',
    myelin:'MPZ localization in human peripheral nerve. Composition per turn is unknown.',
    immune:'CD163 staining in human ganglia.',
    merkel:'PIEZO2 immunoreactivity in human digital Merkel cells.',
    terminal:['SA-I','FA-I'].includes(f.code)?'Human digital labeling in Merkel cells and Meissner endings.':
      part.source==='thermal'?'TRP labeling in human forearm skin. Individual tuning is inferred.':'Functional assignment inferred from the modeled target.'
  }
  const wraps=max(1,round((f.diameter-f.axon)/.034))
  const loc={
    node:'Active model densities in S/cm². Fast Na⁺ 3, persistent Na⁺ 0.01 and slow K⁺ 0.08.',
    axolemma:my?'Nodal capacitance 2 µF/cm². Internodal axolemma is passive.':'Continuous membrane. Na⁺ and delayed rectifier K⁺ each reach 0.04 S/cm². Capacitance 1 µF/cm².',
    axon:'Axoplasmic resistivity '+(my?'70':'100')+' Ω cm.',
    myelin:'Series sheath '+fmt(.1e3/(2*wraps),3)+' nF/cm² and '+fmt(.001e6/(2*wraps),3)+' µS/cm².',
    paranode:'3 µm attachment segments. Leak density 0.001 S/cm².',
    periax:'Fluid path width 2 nm at attachments and 4 nm along internodes.',
    juxta:'The juxtaparanodal compartment is passive. The Kᵥ1 domains are displayed as anatomy.'
  }
  const simulation=g.s.site==='fiber'&&part.owner===f.id?loc[k]:
    ending&&['merkel','terminal','heminode'].includes(k)&&['FA-I','SA-I','FA-II','SA-II'].includes(f.code)?
      'The local deformation model below computes graded voltage and a threshold criterion.':null
  const sensory=f.group==='sensory'||f.group==='unknown'
  const RNA=sensory?'Human ganglion RNA atlases resolve sensory cell types. Gene expression, distal channel density and protein counts for this modeled parent are unknown.':'No transcriptome or protein counts are assigned to this efferent.'
  return '<h4>Composition</h4><p>'+escapeHTML(part.protein)+'</p>'+
    '<p class="mi-caption">'+escapeHTML(simulation||'Anatomical context. No separate dynamic current.')+'</p>'+
    '<details><summary>Evidence &amp; uncertainty</summary><p><b>Protein</b> · '+
    escapeHTML(evidence[k]||'Candidate or structural label. Localization on this particular modeled structure remains uncertain.')+
    '</p><p><b>RNA</b> · '+RNA+'</p>'+
    '<p class="mi-caption">'+(sensory?refs('transcript')+'<br>':'')+(simulation&&g.s.site==='fiber'?refs(my?'myelin':'bare'):'')+'</p></details>'
}

// Adjacency is defined on visible projected boundaries. It is useful for
// navigating connected image regions, never as proof of a synapse.
function visibleNeighbors(g,part){
  if(part.adjacent)return part.adjacent
  const score=new Map(),{id,w}=g
  const add=p=>{if(p&&p!==part.handle)score.set(p,(score.get(p)||0)+1)}
  for(let i=0;i<id.length;i++){
    if(id[i]!==part.handle)continue
    if(i%w!==0)add(id[i-1])
    if(i%w!==w-1)add(id[i+1])
    add(id[i-w]);add(id[i+w])
  }
  part.adjacent=[...score].sort((a,b)=>b[1]-a[1]).map(([k])=>g.parts[k])
  return part.adjacent
}
function collect(g) {
  const {w,id,parts}=g
  const mask=[],groups=new Map()
  const shaftMarks=['node','axolemma','axon','skeleton','tubulin','filament']
  for(let a=1;a<parts.length;a++){
    const p=parts[a]
    p.x=0;p.y=0;p.n=0;p.nearest=Infinity
    p.active=p.owner===g.f.id&&shaftMarks.includes(p.kind)
  }
  for(let i=0;i<id.length;i++){
    if(!id[i])continue
    const p=parts[id[i]],x=i%w,y=floor(i/w)
    p.x+=x;p.y+=y;p.n++
    if(p.active){
      const axis=(x-g.cx)/g.scale*g.ct+g.z[i]*g.st
      if(abs(axis)<min(.56,g.f.axon*.42)||abs(g.st)>.94)mask.push(i)
    }
  }
  for(const p of parts){
    if(!p.n)continue
    p.x/=p.n;p.y/=p.n
    if(!groups.has(p.kind))groups.set(p.kind,[])
    groups.get(p.kind).push(p)
  }
  for(let i=0;i<id.length;i++){
    if(!id[i])continue
    const p=parts[id[i]],x=i%w,y=floor(i/w)
    const dist=(x-p.x)**2+(y-p.y)**2
    if(dist<p.nearest){p.nearest=dist;p.i=i}
  }
  g.mask=mask
  g.groups=groups
  g.count=parts.reduce((n,p)=>n+(p.n?1:0),0)
}
function paintLabels(canvas,g,s,chosen,measure) {
  const chart=chartContext(canvas)
  if(!chart)return
  const {ct,w,h}=chart
  const hx=w/g.w,hy=h/g.h
  const p=chosen?g.parts[chosen]:null
  const size=w>620?13:w>430?12:11
  ct.font='600 '+size+'px Arial';ct.textBaseline='middle'
  const points=[]
  const draw=(item,selected)=>{
    if(!item?.n)return
    const x=(item.i%g.w)*hx,y=floor(item.i/g.w)*hy
    const label=item.name
    const color=selected?'#ffcf74':'#fffbdf'
    const tw=ct.measureText(label).width+15
    const left=x<w*.5
    const tx=left?12:w-tw-12
    const edge=left?tx+tw:tx
    const offset=x<240||x>w-240?61:36
    let ty=clamp(y+(y<h*.5?-offset:offset),57,h-65)
    for(let j=0;j<7&&points.some(v=>abs(v.x-tx)<tw&&abs(v.y-ty)<27);j++)ty+=y<h*.5?29:-29
    if(ty>h-48||ty<44)return
    const elbow=edge+(left?12:-12)
    ct.beginPath();ct.moveTo(x,y);ct.lineTo(elbow,ty);ct.lineTo(edge,ty)
    ct.lineWidth=3;ct.strokeStyle='#14222299';ct.stroke()
    ct.lineWidth=1;ct.strokeStyle=color;ct.stroke()
    ct.fillStyle='#132423dc';ct.fillRect(tx,ty-11,tw,22)
    ct.fillStyle=color;ct.fillText(label,tx+7,ty)
    ct.beginPath();ct.arc(x,y,selected?4:3,0,TAU);ct.fill()
    ct.strokeStyle='#152723';ct.lineWidth=1.2;ct.stroke()
    if(selected) {
      ct.beginPath();ct.arc(x,y,8,0,TAU);ct.strokeStyle=color;ct.lineWidth=1;ct.stroke()
    }
    points.push({x:tx,y:ty})
  }
  if(s.labels) {
    draw(p,true)
    const used=new Set([p?.kind])
    const candidates=Array.from(g.groups.values()).map(a=>a.reduce((best,x)=>x.n>best.n?x:best))
    const priority=['node','myelin','axon','nucleus','terminal','soma','satellite','lamella','merkel','paranode','microvillus','mito','muscle','collagen']
    candidates.sort((a,b)=>(priority.indexOf(a.kind)+1||99)-(priority.indexOf(b.kind)+1||99))
    for(const item of candidates) {
      if(points.length>=(w>550?4:w>360?2:1))break
      if(item.n<18||used.has(item.kind))continue
      const x=(item.i%g.w)*hx,y=floor(item.i/g.w)*hy
      if(x<16||x>w-16||y<38||y>h-38)continue
      if(p?.n && abs(x-(p.i%g.w)*hx)<42 && abs(y-floor(p.i/g.w)*hy)<45)continue
      draw(item,false);used.add(item.kind)
    }
  }
  if(s.mark&&p?.n) {
    const id=g.id
    ct.fillStyle='#f5ae37b3'
    for(let q=0;q<id.length;q++)if(id[q]===chosen &&
      (id[q+1]!==chosen||id[q-1]!==chosen||id[q+g.w]!==chosen||id[q-g.w]!==chosen))
      ct.fillRect(q%g.w*hx,floor(q/g.w)*hy,1.3,1.3)
  }
  if(measure.length) {
    for(const a of measure) {
      ct.beginPath();ct.arc(a.x,a.y,4,0,TAU);ct.fillStyle='#fff5b3';ct.fill()
      ct.strokeStyle='#18252b';ct.stroke()
    }
    if(measure.length>1){
      const [a,b]=measure
      rule(ct,a.x,a.y,b.x,b.y,'#113c33',3);rule(ct,a.x,a.y,b.x,b.y,'#fff8ce',1.4)
    }
  }
}
function siteCaption(f,site,middle=false){
  if(site==='fiber')return condition(f)?middle?'Mid-internode':'Node & paranodes':'Remak bundle'
  if(site==='ending')return f.endpoint||'Terminal field'
  return f.group==='motor'?'Ventral horn':f.group==='sympathetic'?'Sympathetic ganglion':(f.root||'')+' sensory ganglion'
}

// Keep the selected figure independent of model magnification and focus.
function sourceChoice(f,site,view){
  if(site==='fiber'){
    if(!condition(f))return 'segmentation'
    return view===3?'myelin-tem':view===2?'median-axons':'median-myelin'
  }
  if(site==='soma'){
    if(f.group==='motor')return 'endplate'
    if(f.group==='sympathetic')return 'sweat'
    return view===1?'satellites':'c5'
  }
  const targets={'FA-I':'meissner','SA-I':'merkel','FA-II':'pacinian','SA-II':'ruffini',Ia:'spindle',II:'spindle','γ':'spindle','α':'endplate',SS:'sweat'}
  if(targets[f.code])return targets[f.code]
  return ['Ib','III','IV'].includes(f.code)?'spindle':'skin'
}

export function mountMicro(el,initialFiber) {
  if(!el)throw new Error('A microscope container is required.')
  const root=document.createElement('div')
  root.className='nervMicro'
  root.innerHTML=template()
  el.replaceChildren(root)
  const inputs=Object.fromEntries([...root.querySelectorAll('[data-mi]')].map(o=>[o.dataset.mi,o]))
  const flags=Object.fromEntries([...root.querySelectorAll('[data-act]')].map(o=>[o.dataset.act,o]))
  const u=inputs,b=flags,stage=u.stage
  const abort=new AbortController()
  const on=(obj,key,fn,opt={})=>obj.addEventListener(key,fn,{...opt,signal:abort.signal})
  let alive=true,f=initialFiber,glass=null,chosen=0,preferred=0,original=null,test=null,selectedTime=0
  let idle=0,anim=0,paint=0,solveTimer=0,playStart=0,activeSince=0,mouse=null
  let lastWidth=0,lastHeight=0
  let ms=0,visibilityMs=24,measure=[],lastT=-1
  const dflt={tilt:-17,roll:-12,peel:.57,zoom:1,section:0,slab:.6,focus:0,panX:0,panY:0,marker:'',middle:false,isolate:false}
  const s={site:'fiber',view:0,field:0,...dflt,pulse:true,labels:true,mark:false,tool:'rotate'}
  let plates=[],wanted='',native=false,restoreTime=null
  function state(){
    const values=[1,f.id,s.site,s.view,s.tilt,s.roll,s.peel,s.zoom,s.panX,s.panY,s.section,
      s.slab,s.focus,+s.pulse,+s.labels,s.marker,preferred||chosen,+(!!preferred||s.mark),+u.temp.value,+u.sodium.value,
      +u.wrap.value,selectedTime,wanted,+native,+s.middle,+s.isolate,+u.load.value,+u.ramp.value,s.field]
    return values.map(a=>typeof a==='number'?Math.round(a*1e5)/1e5:a).join('~')
  }
  function restore(){
    const raw=new URLSearchParams(location.hash.slice(1)).get('mi')
    if(!raw||raw.length>500)return
    const v=raw.split('~')
    if(v[0]!=='1'||v.length<24||+v[1]!==f.id||!modes.includes(v[2]))return
    const num=(i,a,b)=>clamp(Number.isFinite(+v[i])?+v[i]:a,a,b)
    Object.assign(s,{site:v[2],view:round(num(3,0,3)),tilt:num(4,-90,90),roll:num(5,-180,180),
      peel:num(6,0,1),zoom:num(7,1,50),panX:num(8,-1200,1200),panY:num(9,-1200,1200),
      section:num(10,-1,1),slab:num(11,.1,2.5),focus:num(12,0,2),pulse:v[13]==='1',
      labels:v[14]==='1',marker:Object.hasOwn(tissue,v[15])?v[15]:'',mark:v[17]==='1'})
    chosen=round(num(16,0,65535))
    preferred=s.mark?chosen:0
    s.middle=v[24]==='1';s.isolate=v[25]==='1'
    if(v.length>=28){u.load.value=num(26,0,100);u.ramp.value=num(27,2,55)}
    if(v.length>=29)s.field=round(num(28,0,max(0,(f.subfields||1)-1)))
    u.temp.value=num(18,24,40)
    u.sodium.value=num(19,0,100)
    u.wrap.value=num(20,1,100)
    restoreTime=num(21,0,11)
    if(v[22]&&/^[a-z0-9-]+$/.test(v[22]))loadPlate(v[22],v[23]==='1')
  }
  function showPlate(id,pixels=false){
    const src=plates.find(a=>a.id===id)||plates[0]
    if(!src)return
    wanted=src.id;native=pixels;u.references.value=wanted
    press('native',native);u.viewport.dataset.native=native?'1':'0'
    u.photo.src=src.image;u.photo.alt=src.title+' · '+src.method
    u.photo.hidden=false
    const credit=[src.authors+' ('+src.year+'). '+src.panel+'.',src.method+'. '+src.scale+'.',src.sample,src.note]
    u.credit.innerHTML=credit.map(c=>'<p>'+escapeHTML(c)+'</p>').join('')+
      '<p><a href="'+escapeHTML(src.url)+'" target="_blank" rel="noopener noreferrer">Paper ↗</a> · '+
      '<a href="'+escapeHTML(src.license)+'" target="_blank" rel="noopener noreferrer">License ↗</a> · '+
      '<a href="'+escapeHTML(src.image)+'" target="_blank" rel="noopener noreferrer">Original figure ↗</a></p>'
  }
  async function loadPlate(id,pixels=false){
    wanted=id;native=!!pixels
    const active=!!wanted
    press('source',active);u.ref.hidden=!active
    u.board.classList.toggle('mi-paired',active)
    if(!active)return
    if(!plates.length){
      u.credit.textContent='Loading published plates…'
      try{
        const refs=await import('./refs.mjs')
        if(!alive||wanted!==id)return
        plates=refs.plates
      }catch{
        u.credit.textContent='The figure collection could not load. Follow the paper link under Structure.'
        return
      }
      u.references.innerHTML=plates.map(a=>'<option value="'+escapeHTML(a.id)+'">'+escapeHTML(a.group+' · '+a.title)+'</option>').join('')
    }
    showPlate(id,pixels)
  }
  on(u.references,'change',()=>showPlate(u.references.value))
  on(u.photo,'error',()=>{u.photo.hidden=true})
  const press=(key,on)=>b[key].setAttribute('aria-pressed',String(!!on))
  const available=()=>alive&&f&&stage.clientWidth>0&&stage.clientHeight>0
  function setUI(){
    modes.forEach(m=>press('site-'+m,s.site===m))
    names.forEach((_,j)=>press('view-'+j,s.view===j))
    press('long',s.tilt===0);press('cross',abs(s.tilt)===90)
    press('pulse',s.pulse);press('labels',s.labels)
    press('move',s.tool==='pan');press('measure',s.tool==='measure')
    stage.style.cursor=s.tool==='measure'?'crosshair':s.tool==='pan'?'move':'grab'
    u.optics.hidden=!s.view;u.peel.disabled=!!s.view;u.tag.disabled=s.view!==2
    u.slab.disabled=s.view===3;u.pulseLabel.hidden=!s.pulse
    for(const key of ['tilt','roll','peel','zoom','section','focus','slab']){
      let x=s[key]
      if(key==='peel'||key==='section')x*=100
      u[key].value=x
      const text=key==='zoom'?fmt(x,1)+'×':key==='peel'?round(x)+'%':
        key==='section'?fmt(s.section*radius(f,s.site),2)+' µm':key==='focus'?fmt(x,2)+' µm':
        key==='slab'?(s.view===3?'70 nm':fmt(s.view===2?min(x,.7):x,1)+' µm'):round(x)+'°'
      u[key+'Out'].textContent=text
      u[key].setAttribute('aria-valuetext',text)
    }
    u.identity.textContent=[fiberNo(f.id),f.nerve,f.conduction,f.name||f.code].filter(Boolean).join(' · ')
    u.flag.textContent='MODEL  /  '+siteCaption(f,s.site,s.middle)
    b.isolate.hidden=s.site!=='fiber'
    b.middle.hidden=s.site!=='fiber'||!condition(f)
    press('middle',s.middle);press('isolate',s.isolate)
    b.middle.textContent=s.middle?'Return to node':'Mid-internode'
    u.fieldLabel.hidden=s.site!=='ending'||!(f.subfields>1)
    u.dimensions.innerHTML=dimensions(f,s)
    probe()
    const plate=['Oblique cutaway. Surface shading comes from the clipped volume.','H&E-like contrast through a finite tissue slab. Hematoxylin darkens nuclei and eosin colors the cytoplasm.','Synthetic composite with class colors for inferred label sites. Select a structure to isolate its signal.','70 nm section. Simulated electron density and grain expose membrane layers, cristae and cytoskeleton.'][s.view]
    u.technique.textContent=plate+' '+(s.site==='fiber'?'The bright mark identifies a local axon crossing.':'The clock shows arrivals at the selected recording plane.')+' Geometry and staining are reconstructed.'
    u.caliper.hidden=s.tool!=='measure'
    if(s.tool==='measure')u.caliper.textContent='Select two points to measure the projected distance.'
    u.target.hidden=s.site!=='ending'
    if(!u.target.hidden) {
      const evidence=endingInfo[f.code]||[]
      u.target.innerHTML='<h4>Target</h4><p>'+escapeHTML(f.endpoint)+'</p><p class="mi-caption">'+escapeHTML(f.modality)+' · '+escapeHTML(f.conduction)+'</p><p>'+(evidence[1]||tissue[f.code==='U'?'unresolved':f.group==='motor'?'motor':'terminal'].role)+'</p>'
    }
  }
  function detail() {
    const part=glass?.parts[chosen]
    if(!part?.n){
      u.detail.innerHTML='<p>No tissue at this plane. Return to the middle or reset the view.</p>'
      u.chem.innerHTML=''
      u.counter.textContent='0 visible'
      b.prev.disabled=b.next.disabled=b.center.disabled=true
      return
    }
    const group=glass.groups.get(part.kind),j=group.indexOf(part)
    u.counter.textContent=(j+1)+' / '+group.length+' visible'
    b.prev.disabled=b.next.disabled=group.length<2;b.center.disabled=false
    u.parts.value=part.kind
    const target=part.owner!=null&&part.owner!==f.id&&typeof f.onSelect==='function'
    const neighbors=visibleNeighbors(glass,part)
    const prefix=part.owner==null?fiberNo(f.id):fiberNo(part.owner)
    const location=s.site==='fiber'?(s.middle?'mid':'shaft'):s.site==='ending'?'end-'+s.field:s.site
    const code=prefix+' / '+location+' / '+part.kind+'-'+part.label
    u.detail.innerHTML=[
      '<h3>'+escapeHTML(part.name)+'</h3>',
      preferred&&preferred!==chosen&&glass.parts[preferred]?'<p class="mi-caption">'+escapeHTML(glass.parts[preferred].name)+' is outside the visible section.</p>':'',
      '<p class="mi-number">'+escapeHTML(code)+'</p>',
      part.who&&part.who!==prefix?'<p class="mi-caption">'+escapeHTML(part.who)+'</p>':'',
      part.turn?'<p>Turn '+part.turn+' of '+part.wraps+' from the axon. Each turn belongs to one continuous Schwann-cell membrane.</p>':'',
      '<p>'+escapeHTML(part.role)+'</p>',
      target?'<p>'+button('follow','Follow '+fiberNo(part.owner))+'</p>':'',
      '<p class="mi-caption">'+refs(part.source)+'</p>',
      neighbors.length?'<select class="mi-wide mi-neighbors" aria-label="Adjacent projected profiles" data-linked><option value="">At this boundary ('+neighbors.length+')</option>'+
        neighbors.map(v=>'<option value="'+v.handle+'">'+escapeHTML(v.name+' · '+v.label)+'</option>').join('')+'</select>':''
    ].join('')
    u.chem.innerHTML=chemistry(glass,part)
  }
  function choose(handle,mark=true,manual=true) {
    if(!glass)return
    if(manual)preferred=handle
    chosen=handle;s.mark=mark
    paintLabels(u.labels,glass,s,chosen,measure)
    detail()
  }
  function collectUI(g) {
    const options=[...g.groups].sort(([a],[b])=>tissue[a].name.localeCompare(tissue[b].name))
    u.parts.innerHTML=options.map(([id,p])=>'<option value="'+id+'">'+escapeHTML(p[0].name)+' ('+p.length+')</option>').join('')
    u.tag.innerHTML='<option value="">Composite</option>'+options.map(([id,p])=>'<option value="'+id+'">'+escapeHTML(p[0].name)+'</option>').join('')
    if(s.marker&&!g.groups.has(s.marker)){
      const absent='<option value="'+s.marker+'">'+escapeHTML(tissue[s.marker].name)+' · outside plane</option>'
      u.tag.insertAdjacentHTML('beforeend',absent)
    }
    u.tag.value=s.marker
    u.visible.textContent=g.count+' objects'
    const suggested=g.parts[preferred]?.n?preferred:g.parts[chosen]?.n?chosen:g.parts[g.landmark]?.n?g.landmark:
      g.parts.reduce((a,q)=>q.n>(a?.n||0)?q:a,null)?.handle
    choose(suggested||0,!!preferred&&preferred===suggested,false)
  }
  function draw(low=false){
    if(!available())return
    const w=stage.clientWidth,h=stage.clientHeight
    const dpr=low?min(.69,306/w):min(max(1,devicePixelRatio||1),1460/w)
    const iw=round(w*dpr),ih=round(h*dpr)
    const g=new Glass(iw,ih,s,f,radius(f,s.site),low)
    lastWidth=w;lastHeight=h
    if(s.site==='fiber')fiberView(g)
    if(s.site==='soma')somaView(g)
    if(s.site==='ending')endView(g)
    glass=g
    const can=u.specimen,ct=can.getContext('2d')
    can.width=iw;can.height=ih
    ct.putImageData(g.image(),0,0)
    const pointSpread=[0,.29,.21,.007][s.view]
    const blur=pointSpread?sqrt(pointSpread**2+s.focus**2)*g.scale/dpr/2.35:0
    can.style.filter=blur>.16?'blur('+min(22,blur)+'px)':'none'
    const realScale=g.scale/dpr,bar=nice(.163*w/realScale)
    u.scale.textContent=bar<1?fmt(bar*1000,0)+' nm':fmt(bar,0)+' µm'
    u.ruler.style.width=(bar*realScale)+'px'
    u.glow.width=iw;u.glow.height=ih
    if(low) {
      const context=chartContext(u.labels)
      if(context)context.ct.clearRect(0,0,w,h)
      return
    }
    collect(g)
    collectUI(g)
    const glow=u.glow.getContext('2d'),mask=glow.createImageData(iw,ih)
    for(const q of g.mask) {
      const j=q*4
      mask.data[j]=255;mask.data[j+1]=172;mask.data[j+2]=34;mask.data[j+3]=224
    }
    glow.putImageData(mask,0,0)
    u.glow.style.filter='blur(1px)'
    lastT=-1
    tick(ms,visibilityMs)
  }
  function render(quick=false) {
    clearTimeout(idle)
    if(paint)cancelAnimationFrame(paint)
    paint=requestAnimationFrame(()=>{paint=0;draw(quick)})
    if(quick)idle=setTimeout(()=>{if(paint)cancelAnimationFrame(paint);paint=0;draw(false)},210)
  }
  function resetMeasurement(){measure=[];u.tip.hidden=true}
  function look(quick=false) {
    resetMeasurement()
    setUI()
    render(quick)
  }
  function resetView(){
    Object.assign(s,dflt)
    if(s.site!=='fiber'){
      s.peel=.767
      s.tilt=-9
      s.roll=3
    }
    s.tool='rotate';s.mark=false;chosen=preferred=0;look()
  }
  function zoomTo(factor,x=stage.clientWidth/2,y=stage.clientHeight/2){
    const prev=s.zoom,next=clamp(prev*factor,1,50)
    if(prev===next)return
    if(glass){
      s.panX+=(x/stage.clientWidth-.5)*glass.w/glass.scale*(prev/next-1)
      s.panY+=(y/stage.clientHeight-.5)*glass.h/glass.scale*(prev/next-1)
    }
    if(next===1)s.panX=s.panY=0
    s.zoom=next;look(true)
  }
  function tick(t,windowMs=24) {
    ms=t;visibilityMs=windowMs
    if(!s.pulse||!available()){
      if(u.glow.style.opacity!=='0')u.glow.style.opacity='0'
      return
    }
    const times=f.times||[]
    let lo=0,hi=times.length
    while(lo<hi){const b=(lo+hi)>>>1;if(times[b]<=ms)lo=b+1;else hi=b}
    const latest=times[lo-1],age=ms-latest
    let hit=lo
    while(hit>0&&times[hit-1]>ms-visibilityMs)hit--
    const live=age>=0&&age<max(.01,visibilityMs)
    const alpha=live?clamp(1-age/visibilityMs):0
    u.glow.style.opacity=String(alpha)
    const key=lo*131072+hit+(live?1:0)
    if(lastT===key)return
    lastT=key
    u.pulseLabel.dataset.active=live?'1':'0'
    u.pulseLabel.textContent=f.group==='unknown'?'Unresolved':lo?
      (live&&lo-hit>1?String(lo-hit)+' spikes · latest ':'Spike '+lo+' · ')+fmt(latest,2)+' ms':'No crossing yet'
  }


  function probe(){
    u.probe.hidden=s.site!=='ending'||!['FA-I','FA-II','SA-I','SA-II'].includes(f.code)
    if(u.probe.hidden)return
    const r=transductionProbe(f.code,{load:+u.load.value/100,ramp:+u.ramp.value})
    u.loadOut.value=u.load.value+'%'
    u.rampOut.value=u.ramp.value+' ms'
    u.merkelKey.hidden=!r.merkel
    u.probeLabel.textContent=f.code+' · '+(f.adaptation||f.endpoint)
    u.receptorNumbers.innerHTML=table([
      row('Peak terminal',fmt(r.peak,1)+' mV'),
      ...(r.merkel?[row('Peak Merkel cell',fmt(max(...r.merkel),1)+' mV')]:[]),
      row('Threshold',r.threshold+' mV'),
      row('First crossing',r.first===null?'None':fmt(r.first,2)+' ms'),
      row('Above threshold',fmt(r.above,2)+' ms')])
    u.receptorEvidence.textContent=r.merkel?
      'The Merkel cell has a graded response. The afferent initiates propagating spikes. Here, the red dot marks a candidate initiation time.':
      'The terminal potential can reach threshold at the nearby excitable region. This experiment shows a voltage criterion without adding spikes to the trial.'
    const supported=f.code==='FA-I'||f.code==='SA-I'
    const equation=r.merkel?'Merkel g = 1.32q + 0.34x. Terminal g = 1.53q + 2.15(Vcell + 65)/65.':
      'Terminal g = '+(f.code==='FA-II'?'3.9q':f.code==='SA-II'?'1.53q + 0.51x':'1.53q')+'.'
    u.probeMethod.innerHTML='<div><h4>Input and adaptation</h4><p>The load x rises from 30 ms and starts to fall at 220 ms. Adaptation follows τ da/dt = x − a with τ = '+r.adaptation+' ms. The transient drive q = |x − a| responds to both onset and release.</p>'+
      '<p class="mi-caption">'+(supported?'PIEZO2 labeling supports mechanosensitivity in human digital Merkel cells and Meissner endings.':'The cited human digital study did not establish PIEZO2 labeling in Pacinian or Ruffini corpuscles. This transfer function assumes a mechanical response without assigning a channel subtype.')+' '+refs('digital')+'</p></div>'+
      '<div><h4>Graded membrane</h4><p>τ dV/dt = E − V − gV. Terminal τ = 4 ms and E = −70 mV. '+
      (r.merkel?'Merkel τ = 8 ms and E = −65 mV. ':'')+equation+
      '</p><p class="mi-caption">Conductance g is relative to leak. Each step holds the drive constant for 0.25 ms and uses exponential integration. The time constants, gains and threshold are illustrative assumptions. The threshold does not reset the graded membrane, and the plotted voltage is independent of the pulse injected below.</p></div>'
    gradedPlot(u.graded,r)
  }
  on(u.load,'input',probe);on(u.ramp,'input',probe)
  function charts(){
    if(!original||!test||!available())return
    const N=original.t.length
    const i=clamp(round(selectedTime/original.dt),0,N-1)
    u.cursor.max=N-1;u.cursor.value=i
    u.time.textContent=fmt(original.t[i],3)+' ms'
    tracePlots(u.plot,original,test,i)
    propagation(u.cable,original,test,i)
    u.current.textContent='Copy at far site  ·  '+fmt(test.V[i],2)+' mV  ·  Na⁺ '+fmt(test.Ina[i],4)+' nA  ·  K⁺ '+fmt(test.Ik[i],4)+' nA  ·  leak '+fmt(test.Ileak[i],4)+' nA'
    u.gates.textContent='Gate fractions  ·  fast Na⁺ '+fmt(test.mOpen[i]*100,3)+'%'+(test.geom.myelinated?'  ·  persistent Na⁺ '+fmt(test.slowOpen[i]*100,3)+'%':'')+'  ·  K⁺ '+fmt(test.kOpen[i]*100,3)+'%'
  }
  function stop(){
    if(anim)cancelAnimationFrame(anim)
    anim=0;playStart=0
    b.play.textContent='Play'
  }
  function start(){
    if(anim||!test){stop();return}
    playStart=performance.now()
    b.play.textContent='Ⅱ Pause'
    if(selectedTime>=test.t.at(-1)-.0001)selectedTime=0
    activeSince=selectedTime
    const next=now=>{
      if(!alive||!test||!available()){stop();return}
      selectedTime=clamp(activeSince+(now-playStart)/1000,0,test.t.at(-1))
      charts()
      if(selectedTime<test.t.at(-1))anim=requestAnimationFrame(next);else stop()
    }
    anim=requestAnimationFrame(next)
  }
  function config(){
    const temp=Number(u.temp.value),sodium=u.sodium.value/100,wrap=u.wrap.value/100
    u.tempOut.value=fmt(temp,1)+' °C'
    u.sodiumOut.value=round(sodium*100)+'%'
    u.wrap.disabled=!condition(f);u.wrapOut.value=condition(f)?round(wrap*100)+'%':'Bare'
    return {temp,sodium,wrap}
  }
  let solveId=0
  async function compute(fiber,opts,id){
    const iterator=runCableSteps(fiber,opts)
    let deadline=performance.now()+12
    for(;;){
      if(id!==solveId||!alive)return null
      const next=iterator.next()
      if(next.done)return next.value
      if(performance.now()>=deadline){
        if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
        else await new Promise(resolve=>setTimeout(resolve,0))
        deadline=performance.now()+12
      }
    }
  }
  function solve(){
    const id=++solveId
    clearTimeout(solveTimer);stop()
    const params=config()
    u.error.hidden=true
    u.status.textContent='Solving…';b.run.disabled=b.csv.disabled=b.play.disabled=true
    solveTimer=setTimeout(async()=>{
      if(!alive)return
      try {
        const base=original||await compute(f,{},id)
        if(id!==solveId||!base||!alive)return
        const copy=params.temp===37&&params.sodium===1&&(params.wrap===1||!base.geom.myelinated)?
          base:await compute(f,params,id)
        if(id!==solveId||!copy||!alive)return
        original=base
        test=copy
        const {geom,amp,width}=original
        const my=geom.myelinated
        u.solver.textContent=(my?'Double cable · MRG-type nodal currents':'Continuous membrane · Sundt-type peripheral currents')+' · '+fiberNo(f.id)
        u.comparison.innerHTML=compareTable(original,test,f)
        u.window.textContent=fmt(amp,3)+' nA for '+fmt(width,2)+' ms. Probe spacing '+fmt(original.span/1000,2)+' mm. No crossing means the threshold test failed within '+fmt(original.t.at(-1),1)+' ms. Population events keep their independently assigned speed.'
        u.methods.innerHTML=methodText(original,test)
        const now=config()
        u.status.textContent=Object.keys(params).some(k=>now[k]!==params[k])?'Changes pending':'Local simulation'
        selectedTime=restoreTime??(original.passed[geom.far]||original.t.at(-1)*.3)
        restoreTime=null
        charts()
        b.csv.disabled=b.play.disabled=false
      } catch(e){
        if(id!==solveId||!alive)return
        u.error.hidden=false;u.error.textContent=e.message
        u.status.textContent='Cannot solve'
        u.comparison.innerHTML='';u.methods.innerHTML=''
        u.window.textContent=u.current.textContent=u.gates.textContent=''
        test=null;b.csv.disabled=b.play.disabled=true
        chartContext(u.cable);chartContext(u.plot)
      } finally {if(id===solveId)b.run.disabled=false}
    },34)
  }
  function setTimeFromPointer(e){
    if(!test)return
    stop()
    const rect=u.plot.getBoundingClientRect()
    selectedTime=clamp((e.clientX-rect.left-49)/(rect.width-64))*test.t.at(-1)
    charts()
  }
  function save(){
    if(!glass)return
    if(glass.quick){clearTimeout(idle);draw()}
    const can=document.createElement('canvas')
    const w=can.width=glass.w,h=can.height=glass.h
    const ct=can.getContext('2d')
    ct.filter=u.specimen.style.filter;ct.drawImage(u.specimen,0,0)
    ct.filter='none'
    ct.drawImage(u.labels,0,0,w,h)
    const ratio=w/stage.clientWidth
    ct.scale(ratio,ratio)
    ct.font='12px Arial';ct.fillStyle='#10221ee8';ct.fillRect(0,0,w,33)
    ct.fillStyle='#fff';ct.fillText('Nerve · '+fiberNo(f.id)+' · '+names[s.view]+' · Modeled',11,21)
    const width=parseFloat(u.ruler.style.width),x=w/ratio-23,y=h/ratio-18
    ct.fillStyle='#10221ee8';ct.fillRect(x-width-14,y-27,width+28,37)
    ct.fillStyle='white';ct.textAlign='right';ct.fillText(u.scale.textContent,x,y-7)
    rule(ct,x-width,y,x,y,'white',2)
    can.toBlob(blob=>{if(blob)downloadLocal('Nerve-'+fiberNo(f.id)+'-'+s.site+'-'+s.view+'.png',blob)})
  }
  function keyAction(action){
    if(!action)return
    if(action==='source'||action==='hide'){loadPlate(wanted?'':sourceChoice(f,s.site,s.view));return}
    if(action==='native'){showPlate(wanted,!native);return}
    if(action.startsWith('site-')){
      s.site=action.slice(5)
      if(wanted)loadPlate(sourceChoice(f,s.site,s.view))
      resetView();return
    }
    if(action.startsWith('view-')) {
      s.view=+action.slice(5);s.section=0;s.marker=''
      if(s.view===3&&s.site==='fiber'&&s.zoom<=1.01){
        s.tilt=90
        s.section=condition(f)?.65:0
      }
      look();return
    }
    if(action==='reset'){resetView();return}
    if(action==='isolate'||action==='middle'){
      s[action]=!s[action]
      s.zoom=1;s.panX=s.panY=0;chosen=preferred=0;s.mark=false
      if(action==='middle')s.section=0
      look();return
    }
    if(action==='minus'||action==='plus'){zoomTo(action==='minus'?.65:1.5);return}
    if(action==='long'||action==='cross'){
      s.tilt=action==='long'?0:90;s.roll=0;s.panX=s.panY=0;s.zoom=1
      s.section=action==='cross'&&s.site==='fiber'&&condition(f)?.65:0
      if(s.view===0&&s.site==='fiber')s.peel=action==='cross'?0:.60
      look();return
    }
    if(action==='pulse'||action==='labels'){
      s[action]=!s[action];setUI();lastT=-1;tick(ms,visibilityMs)
      if(glass?.groups)paintLabels(u.labels,glass,s,chosen,measure)
      return
    }
    if(action==='move'||action==='measure'){
      const tool=action==='move'?'pan':'measure'
      s.tool=s.tool===tool?'rotate':tool
      resetMeasurement();setUI()
      if(glass?.groups)paintLabels(u.labels,glass,s,chosen,measure)
      return
    }
    if(action==='play'){start();return}
    if(action==='save'){save();return}
    if(action==='run'){solve();return}
    if(action==='resetc'){u.temp.value=37;u.sodium.value=u.wrap.value=100;solve();return}
    if(action==='csv'&&original&&test){exportPair(f,original,test);return}
    if(!glass?.groups)return
    const item=glass.parts[chosen]
    if(!item?.n)return
    if(action==='follow'&&item.owner!=null&&f.onSelect)f.onSelect(item.owner)
    if(action==='next'||action==='prev'){
      const group=glass.groups.get(item.kind)
      const i=(group.indexOf(item)+(action==='next'?1:-1)+group.length)%group.length
      choose(group[i].handle)
    }
    if(action==='center') {
      s.panX-=((item.i%glass.w)-glass.w/2)/glass.scale
      s.panY-=(floor(item.i/glass.w)-glass.h/2)/glass.scale
      s.zoom=min(50,s.zoom*min(5,max(1.4,sqrt(glass.w*glass.h/item.n)*.135)))
      preferred=chosen;s.mark=true;look()
    }
  }
  on(root,'click',e=>{const a=e.target.closest('button[data-act]');if(a)keyAction(a.dataset.act)})
  on(u.detail,'change',e=>{
    if(e.target.hasAttribute('data-linked')&&glass?.groups&&e.target.value)choose(+e.target.value)
  })
  on(u.parts,'change',()=>{
    const group=glass?.groups?.get(u.parts.value)
    if(group?.length)choose(group.reduce((a,c)=>c.n>a.n?c:a).handle)
  })
  on(u.tag,'change',()=>{s.marker=u.tag.value;look()})
  on(u.field,'change',()=>{s.field=+u.field.value;chosen=preferred=0;s.mark=false;look()})
  for(const name of ['tilt','roll','peel','zoom','section','focus','slab']) {
    on(u[name],'input',()=>{
      s[name]=+u[name].value/(name==='peel'||name==='section'?100:1)
      if(name==='zoom'&&s.zoom===1)s.panX=s.panY=0
      look(true)
    })
  }
  for(const name of ['temp','sodium','wrap'])on(u[name],'input',()=>{
    config();u.status.textContent='Changes pending'
  })
  on(u.cursor,'input',()=>{if(test){stop();selectedTime=u.cursor.value*test.dt;charts()}})
  on(u.plot,'pointermove',e=>{if(e.pointerType==='mouse'&&!anim)setTimeFromPointer(e)})
  on(u.plot,'pointerdown',setTimeFromPointer)
  function pos(e) {
    const r=stage.getBoundingClientRect()
    const x=e.clientX-r.left,y=e.clientY-r.top
    const idx=glass?floor(x*glass.w/r.width)+glass.w*floor(y*glass.h/r.height):-1
    return {x,y,hit:glass?.id[idx]||0}
  }
  on(stage,'pointerdown',e=>{
    if(e.target.closest('button')||!glass||e.button>0)return
    stage.setPointerCapture(e.pointerId)
    mouse={...pos(e),move:e.shiftKey||s.tool==='pan',tilt:s.tilt,roll:s.roll,
      px:s.panX,py:s.panY,um:glass.w/(stage.clientWidth*glass.scale)}
    u.tip.hidden=true
  })
  on(stage,'pointermove',e=>{
    const p=pos(e)
    if(mouse){
      const dx=p.x-mouse.x,dy=p.y-mouse.y
      if(hypot(dx,dy)<3||s.tool==='measure')return
      mouse.moved=true
      if(mouse.move) {
        s.panX=mouse.px+dx*mouse.um;s.panY=mouse.py+dy*mouse.um
      }else {
        s.tilt=clamp(mouse.tilt+dx*.35,-90,90)
        s.roll=((mouse.roll-dy*.55+900)%360)-180
      }
      look(true)
    }else if(p.hit&&!e.target.closest('button')){
      u.tip.hidden=false
      const hover=glass.parts[p.hit]
      u.tip.textContent=hover.name+(hover.turn?' · turn '+hover.turn:'')
      u.tip.style.left=clamp(p.x+14,4,max(stage.clientWidth-u.tip.offsetWidth-5,5))+'px'
      u.tip.style.top=clamp(p.y-32,5,stage.clientHeight-40)+'px'
    }else u.tip.hidden=true
  })
  on(stage,'pointercancel',()=>{mouse=null;render()})
  on(stage,'pointerup',e=>{
    if(!mouse)return
    const {moved}=mouse
    mouse=null;u.tip.hidden=true
    if(moved||!glass?.groups){render();return}
    const p=pos(e)
    if(s.tool==='measure'){
      if(measure.length===2)measure=[]
      measure.push(p)
      if(measure.length===2){
        const dist=hypot(measure[0].x-p.x,measure[0].y-p.y)*glass.w/(stage.clientWidth*glass.scale)
        u.caliper.textContent='Projected distance · '+(dist>=1?fmt(dist,3)+' µm':fmt(dist*1000,1)+' nm')
      }else u.caliper.textContent='Select the second point.'
      paintLabels(u.labels,glass,s,chosen,measure)
    }else if(p.hit)choose(p.hit)
  })
  on(stage,'pointerleave',()=>{u.tip.hidden=true})
  on(stage,'wheel',e=>{
    if(!glass||e.ctrlKey)return
    e.preventDefault()
    const p=pos(e)
    zoomTo(Math.exp(-clamp(e.deltaY,-120,120)*.0028),p.x,p.y)
  },{passive:false})
  on(stage,'keydown',e=>{
    if(e.target!==stage)return
    if(e.key==='+'||e.key==='=')zoomTo(1.35)
    else if(e.key==='-')zoomTo(.72)
    else if(e.key==='Home')resetView()
    else if(e.key.startsWith('Arrow')){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight')s.tilt=clamp(s.tilt+(e.key==='ArrowLeft'?-5:5),-90,90)
      else s.roll=clamp(s.roll+(e.key==='ArrowUp'?5:-5),-180,180)
      look(true)
    }else return
    e.preventDefault()
  })
  let previous=''
  function update(next) {
    if(!next||!alive)return
    const hash=[next.id,next.diameter,next.axon,next.internode,next.code,(next.companions||[]).map(x=>x.id).join('.')].join('/')
    f=next
    if(previous===hash){lastT=-1;tick(ms,visibilityMs);if(test)u.comparison.innerHTML=compareTable(original,test,f);return}
    const first=!previous
    previous=hash
    chosen=preferred=0;s.mark=false;s.panX=s.panY=0;s.zoom=1
    if(s.site==='fiber'&&abs(s.tilt)===90)s.section=condition(f)?.65:0
    if(!condition(f))s.middle=false
    s.field=0
    if(first)restore()
    else if(wanted)loadPlate(sourceChoice(f,s.site,s.view))
    u.field.innerHTML=Array.from({length:max(1,f.subfields||1)},(_,i)=>
      '<option value="'+i+'">E-'+Number(f.id)+'-'+i+'</option>').join('')
    u.field.value=s.field
    original=test=null;lastT=-1
    u.comparison.innerHTML=u.current.textContent=u.gates.textContent=u.window.textContent=u.methods.innerHTML=''
    chartContext(u.plot);chartContext(u.cable)
    look();solve()
  }
  const observer=new ResizeObserver(()=>{
    if(!available()){lastWidth=lastHeight=0;stop();return}
    if(stage.clientWidth===lastWidth&&stage.clientHeight===lastHeight)return
    resetMeasurement()
    if(!paint)render()
    charts();probe()
  })
  observer.observe(stage)
  function destroy(){
    alive=false;solveId++;abort.abort();observer.disconnect();stop();cancelAnimationFrame(paint)
    clearTimeout(idle);clearTimeout(solveTimer);glass=original=test=null;root.remove()
  }
  update(initialFiber)
  return {update,destroy,tick,state}
}

