import {solid} from '../geometry.mjs';
import {route1110} from './ultra-physics.mjs';
import {package1110} from './ultra-package.mjs';
const sheet='https://www.neuropixels.org/_files/ugd/328966_5e6cfe79dad24d74b3f9a7ca97561f56.pdf';
const paper='https://www.steinmetzlab.net/papers/Ye%20et%20al%20-%202025%20-%20Neuron.pdf';
const wiring='https://github.com/billkarsh/SpikeGLX/blob/3339958bcc175f5f907f5c349f3c065e58ad54e1/Src-imro/IMROTbl_T1110.cpp';
export const device1110='BTSD-ACAD-0056';
export const revision1110='NP1110-HD.1.0';
export function areas1110(g){
 let xy=0,wet=0;
 for(let j=0;j<g.bottom;j+=3){
  const [a,b,c]=[0,1,2].map(k=>3*g.idx[j+k]),v=g.v;
  const u=[0,1,2].map(k=>v[b+k]-v[a+k]),q=[0,1,2].map(k=>v[c+k]-v[a+k]);
  const z=u[0]*q[1]-u[1]*q[0];
  if(j<g.top)xy+=z/2;
  wet+=Math.hypot(u[1]*q[2]-u[2]*q[1],u[2]*q[0]-u[0]*q[2],z)/2;
 }
 return {xy,wet};
}
// Height field with twelve actual blind furrows in two combs. Join the skirt
// and bottom to the upper loop. No additive dark stripes or artificial faces.
function tipMetal(d){
 const {refEnd:end,refHalf:w,refApex:start,refZ:z}=d,half=y=>1+(w-1)*(y-start)/(end-start);
 const xs=[-1,1],ys=[start,end-14,end-9.5,end-9.37,end-2.5,end-2.37,end];
 const slots=Array.from({length:12},(_,i)=>(i<6?-1:1)*(6+1.8*(i%6)));
 for(const x of slots)for(const t of [-.24,-.135,.135,.24])xs.push((x+t)/w);
 xs.sort((a,b)=>a-b);
 const xyz=[],indices=[],N=xs.length,M=ys.length;
 for(let j=0;j<M;j++)for(let i=0;i<N;i++){
  const x=xs[i]*w,y=ys[j],k=j*N+i,low=j>=3&&j<=4&&slots.some(t=>Math.abs(x-t)<.18);
  xyz.push(xs[i]*half(y),y,z-(low?.115:0));
  if(i&&j)indices.push(k-N-1,k-N,k,k-N-1,k,k-1);
 }
 const loop=[];
 for(let i=0;i<N;i++)loop.push(i);
 for(let j=1;j<M;j++)loop.push(N*(j+1)-1);
 for(let i=N-2;i>=0;i--)loop.push((M-1)*N+i);
 for(let j=M-2;j>0;j--)loop.push(j*N);
 const center=xyz.length/3;xyz.push(0,(end+start)/2,0);
 for(const k of loop)xyz.push(xyz[3*k],xyz[3*k+1],0);
 for(let j=0;j<loop.length;j++){
  const n=(j+1)%loop.length,a=center+j+1,b=center+n+1;
  indices.push(a,b,loop[n],a,loop[n],loop[j],center,b,a);
 }
 return {type:'mesh',xyz,indices};
}
export function ultra(){
 const d={width:70,length:10000,thickness:24,taper:175,first:182,rows:768,columns:8,pitch:6,size:5,
  radius:.26,grooves:1,spacing:1.6,slotWidth:.34,slotLength:1.15,relief:.22,depth:.125,
  nitride:.34,oxide:.38,refZ:.205,refApex:29,refEnd:175.3,refHalf:29.8,
  package:{baseW:6200,baseL:10700,smdW:7200,smdL:12200,spacerW:3900,spacerL:8500,capW:4800,capL:7300,
   baseT:1800,flexW:4300,flexL:39500,flexT:80}};
 const parts=[],terminals=[],w=d.width/2,xy=[[0,0],[w,d.taper],[w,d.length],[-w,d.length],[-w,d.taper]];
 const film={type:'film',edge:w,taper:d.taper,limit:d.length,row:d.pitch,col:d.pitch,first:d.first,rows:d.rows};
 function coat(id,name,z,h,mat,exposed){
  parts.push({id,name,registry:'shank',shape:{type:'prism',xy,height:h},instances:[{id:id+'-body',at:[0,0,z]}],faces:{all:mat},layers:[mat],surface:film,exposed});
 }
 coat('back','Back oxide',-d.thickness,d.oxide,'oxide',['bottom','wall']);
 coat('core','Silicon shank',-d.thickness+d.oxide,d.thickness-d.nitride-d.oxide,'silicon',['wall']);
 coat('face','Front passivation',-d.nitride,d.nitride,'nitride',['top','wall']);
 parts.push({id:'reference',registry:'reference',name:'Tip reference',shape:tipMetal(d),faces:{all:'ref'},layers:['ref'],
  instances:[{id:'tip',at:[0,0,0]}],exposed:['top']});
 const {size,relief,grooves,spacing,depth,slotWidth,slotLength,radius}=d;
 const shape={type:'grooved',size,relief,grooves,spacing,depth,slotWidth,slotLength,radius};
 const area=areas1110(solid(shape)),instances=[],sites=[];
 for(let i=0;i<d.rows*d.columns;i++){
  const id='U'+String(i).padStart(4,'0'),x=(i%d.columns-(d.columns-1)/2)*d.pitch,y=d.first+Math.floor(i/d.columns)*d.pitch;
  instances.push({id,at:[x,y,0],rotation:[0,0,90]});
  sites.push({id,index:i,part:'sites',instance:id,terminal:'T'+id,center:[x,y,relief-depth],face:'top',
   areaUm2:area.xy,wetAreaUm2:area.wet,exposedFaces:['top','wall'],effectiveUm2:null,nominalUm2:size**2});
  terminals.push({id:'T'+id,instance:id,role:'sense',channel:null});
 }
 parts.push({id:'sites',registry:'contacts',name:'Porous TiN',shape,instances,faces:{all:'tin'},exposed:['top','wall'],layers:['tin']});
 terminals.push({id:'TIP',role:'reference',instance:'tip',channel:null,center:[0,110,d.refZ]});
 package1110(d,p=>parts.push(p),terminals);
 const routing=Array.from({length:16},(_,bank)=>Array.from({length:384},(_,ch)=>[sites[route1110(bank,ch).index].terminal,ch]));
 const mat=(id,name,rgb,metal,roughness,yieldSE,profile='plain',transmission=0)=>({id,name,
  optical:{rgb,metal,roughness,transmission,profile},sem:{yield:yieldSE},mechanics:{youngPa:id==='silicon'?169e9:null},
  electrical:{conductivitySm:null},evidence:'appearance'});
 const field=(id,label,caption,center,span,extra={})=>({id,label,caption,center,span,na:.82,roll:0,semTilt:0,optTilt:0,axis:0,...extra});
 const evidence=(id,status,source,note)=>({id,status,source,note,uncertainty:null});
 return {format:'bts.atlas/1',id:device1110,title:'Neuropixels Ultra',revision:revision1110,scope:'NP1110 · shank and capped probe with straight flex',
  units:'um',origin:'Distal apex at passivation plane. Row 0 at +182 µm assumed.',axes:['across','toward base','outward'],
  pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:d,initial:67,minNA:.06,limits:[1.4,100000],
  materials:[
   mat('tin','Porous TiN',[.33,.275,.21],.57,.57,137,'porous'),mat('ref','Tip metal · assumed TiN',[.62,.54,.40],.55,.45,159),
   mat('silicon','Silicon',[.17,.185,.21],.34,.41,68,'etched'),mat('nitride','Silicon nitride',[.53,.57,.61],.26,.37,90,'plain',.07),
   mat('oxide','Silicon dioxide',[.42,.47,.52],.08,.35,116,'dielectric',.10),
   mat('spacerSi','Silicon spacer',[.17,.185,.21],.34,.41,68),
   mat('epoxy','H70E exterior',[.038,.039,.048],.04,.46,53),mat('cap','Metal cap',[.63,.64,.66],.63,.24,177),
   mat('pcb','Component carrier',[.038,.083,.098],.06,.52,76),mat('chip','Encapsulation',[.024,.027,.038],.12,.5,64),
   mat('ceramic','Passive ceramic',[.42,.32,.235],.08,.47,131),mat('solder','Termination metal',[.67,.66,.64],.65,.29,184),
   mat('rim','Marking',[.54,.55,.52],.22,.51,120),mat('flex','Amber flex film',[.44,.155,.034],.17,.39,83,'plain',.12),
   mat('copper','Covered conductor',[.235,.072,.024],.34,.48,135),mat('metal','Exposed finish',[.88,.53,.16],.60,.24,194)],
  parts,sites,terminals,openings:[],detailPart:'sites',lod:{detailBelowUm:4.5,coarseBelowPx:8,livePixels:600000},
  circuit:{kind:'recording',maxChannels:384,references:terminals.filter(t=>t.role==='reference').map(t=>t.id),
    returns:terminals.filter(t=>t.role==='return').map(t=>t.id),routing,impedanceOhm:700000,phaseDeg:null,frequencyHz:1000,medium:'PBS',
    conditions:'Dense banks only · external REF and GND tied to Pt in saline for noise. Tip reference disconnected. AP 300–10,000 Hz.',
    noiseAPtypUV:5.9,mode:2,ye:{testOhm:500000,baselineOhm:100000,inputOhm:27200000,ampUV:5.4,electrodeUV:5,baselineUV:2.7,deltaUV:.26,ci95UV:[.19,.34]}},
  fields:[
   field('array','Array','8 columns',[0,230],60,{fit:'tile',follow:'row',range:[d.first+27,d.first+767*d.pitch-27],focus:relief}),
   field('tip','Tip','175 µm',[0,143],348,{fit:'diagonal',semTilt:27,axis:22,na:.35}),
   field('contact','Contact','5 µm',[0,0],7.3,{fit:'square',follow:'site',roll:14}),
   field('corners','Corners','4 sites',[0,0],8.2,{fit:'square',follow:'site',neighbor:[3,3],roll:12}),
   field('gap','Gap','1 µm',[0,0],5.4,{fit:'square',follow:'site',neighbor:[3,0]}),
   field('rim','Rim','TiN',[0,0],2.8,{fit:'square',follow:'site',neighbor:[2.36,0],semTilt:24,roll:18}),
   field('wall','Flank','24 µm',[-39,230],60,{fit:'wall',follow:'row',range:[209,4784],semTilt:62,optTilt:62,roll:34}),
   field('full','Shank','10 mm',[0,5000],10600,{fit:'long',roll:90,na:.23}),
   field('base','Base','Metal cap',[0,21400],28400,{fit:'long',roll:90,na:.17}),
   field('probe','Probe','Straight flex',[0,39200],86000,{fit:'long',roll:90,na:.16})],
  provenance:[
   evidence('nominal','Reported',sheet+'#page=3','imec p. 3 · 70 × 24 µm shaft, 10 mm long, 175 µm chisel. 768 rows of eight porous TiN sites. PBS impedance ≈700 kΩ at 1 kHz.'),
   evidence('appearance','Reconstructed',sheet+'#page=2','Figs. 1–2 · One transverse depression per site. Relief height, depth, rim rounding, film thicknesses, grain, reflected colors and detector levels are illustrative. First center at 182 µm assumed.'),
   evidence('package','Mixed',sheet+'#page=4','Fig. 3 · Capped probe. Nominal package spans, straight pose. Components, terminal outlines and placement approximated. Detachable headstage excluded.'),
   evidence('noise','Reported',paper+'#page=4','Ye et al. Fig. 1A shows paired recesses. Fig. 1G and p. 3967 report +0.26 µV saline RMS (95% CI 0.19–0.34).'),
   evidence('bench','Estimate',paper+'#page=20','STAR Methods e2–3 · 500 kΩ is a test-structure estimate. Quadrature noise and the magnitude ratio are model comparisons.'),
   evidence('routing','Calculated',wiring,'SpikeGLX T1110 · ALL mode, A = B for all 24 groups. Channels and physical sites are zero based.'),
   evidence('mechanics','Assumed','https://micromachine.stanford.edu/~hopcroft/Publications/Hopcroft_Youngs_Modulus_Silicon.pdf#page=9','Homogeneous section. Two example orientations, 130 and 169 GPa. Actual crystal orientation unknown.')
  ]};
}
// Paper-only optical comparison. Never use this crop to assign outputs.
export function yeSurface(){
 const s=ultra();s.id='U-FIG1A';s.title='Ultra · Ye Fig. 1A';s.revision='FIG1A-illustration.1';
 s.scope='Comparative two-slot surface · dimensions estimated · no wiring assignment';
 const shape=s.parts.find(p=>p.id==='sites').shape;
 Object.assign(shape,{grooves:2,spacing:1.92,slotWidth:.42,slotLength:2.63});
 Object.assign(s.dimensions,shape);const area=areas1110(solid(shape));
 for(const t of s.sites){t.areaUm2=area.xy;t.wetAreaUm2=area.wet;t.center[2]=shape.relief}
 s.circuit.routing=null;s.circuit.impedanceOhm=null;s.circuit.conditions='Illustrative surface on the same envelope. Hardware identity unresolved.';
 s.provenance=s.provenance.filter(p=>['noise','nominal'].includes(p.id));
 s.provenance.push({id:'appearance',status:'Illustrative',source:paper+'#page=4',note:'Paired recesses per Fig. 1A. Reconstruction on the NP1110 carrier for comparison only.',uncertainty:null});
 return s;
}
