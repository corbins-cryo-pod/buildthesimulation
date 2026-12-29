import {mesh,cover,aperture,bay,contact,ribbon,skirt,path,lead} from './argus-shapes.mjs';
export const argusId='BTSD-FDA-0016';
export const argusSources=[
  ['grid','Beyeler et al. · Methods, p. 10 and Fig. 1D','https://courses.washington.edu/viscog/publications/Beyeler_SciRep_2019.pdf','Subjects 2–4. 6 × 10 flat 200 µm disks on 525 µm pitch. The drawing is panel D despite the Methods cross-reference to B.'],
  ['outline','Estimated from Fig. 1D','https://pmc.ncbi.nlm.nih.gov/articles/PMC6591412/','The skirt and opening are scaled to pitch. The flat cable ends at an illustrative cut. No tack is installed.'],
  ['manual','FDA · Table 1.1 and p. 22','https://www.accessdata.fda.gov/cdrh_docs/pdf11/h110002c.pdf','Polymer, silicone buffer and conductors. Handle on the back of the distal array.'],
  ['fda','FDA H110002 · pp. 10–11, Fig. 2','https://www.accessdata.fda.gov/cdrh_docs/pdf11/H110002B.pdf','60 physical electrodes, 55 enabled in this original labeling example. Enabled sites for each study subject remain unknown.'],
  ['pt','Dorn et al. · Methods','https://jamanetwork.com/journals/jamaophthalmology/fullarticle/1375731','High surface area platinum gray. The exposed geometric footprint is 0.031416 mm². Electrochemical area is unknown.'],
  ['texture','Second Sight · SEM, slide 9','https://www-cs.ccny.cuny.edu/~zhu/MAP4VIP/Slides/MAP4VIP_Argus%20II%20Retinal%20Prosthesis%20System.pdf#page=9','Simulated clusters based on a material example, 10 µm bar. Relief amplitude, reflectance and electron yield are illustrative.'],
  ['edge','OCT · p. 3','https://journals.healio.com/doi/epdf/10.3928/23258160-20161031-03','Independent array envelope 9 × 5.5 mm. Proximal cable and fixation opening, distal grasping handle.'],
  ['carrier','Dual-metal field · §3.2.1.1','https://jscholarship.library.jhu.edu/server/api/core/bitstreams/b1a9ea4d-096d-4556-b32d-4ced94044492/content#page=87','5.25 × 3.15 mm nominal field apart from silicone perimeter. This reconstruction uses a smooth skirt.'],
  ['case','Kandagor et al. · §2.1, p. 141','https://ndl.ethernet.edu.et/bitstream/123456789/43518/1/228.pdf.pdf#page=155','Remote metal case return beyond this array crop. The bench model takes its distance to infinity.'],
  ['assumptions','Assumed section and routing','Model assumptions','6 µm recess, 8 µm contact build, 2 µm trace, 40 µm backing. Insulated routing is one possible fan-out. Handle profile, edge section and all appearance parameters are estimates.']
].map(([id,status,source,note])=>({id,status,source,note,uncertainty:null}));
export function argus(){
  const P=525,R=100;
  const D={pitch:P,radius:R,rows:6,cols:10,halfX:5*P,deck:3*P,neck:-5430,cut:-6850,
    holeX:-3660,holeR:715,metal:8,trace:2,traceWidth:8,recess:6,back:40,cableHalf:1060,
    width:10550,length:5460,thickness:253};
  const base=-D.metal-D.trace,lo=base-D.back,h=D.recess;
  const parts=[],sites=[],terminals=[],contacts=[];
  function add(id,name,shape,mat,group,instances=[{id,at:[0,0,0]}]){
    const p={id,name,shape,group,layers:[mat],faces:{all:mat},exposed:[],instances};
    parts.push(p);return p;
  }
  add('sheet','Array backing',ribbon(-D.halfX,D.halfX,D.deck,lo,base),'back','carrier');
  add('seat','Fixation land',bay(lo,base,D),'back','fixation');
  add('window','Fixation aperture',bay(-D.metal,h,D),'film','fixation');
  add('skirt','Silicone skirt',skirt(D),'silicone','skirt');
  add('tail','Ribbon backing',ribbon(D.cut,D.neck,D.cableHalf,lo,base),'back','cable');
  add('jacket','Ribbon insulation',ribbon(D.cut,D.neck,D.cableHalf,-D.metal,h),'film','cable');
  // A small gripping rib on the vitreal face. Foot lands on the backing.
  add('grip','Grasping rib',ribbon(2415,2580,460,-210,lo),'grip','grip');
  const masks=[];
  for(let i=0;i<D.rows*D.cols;i++){
    const row=Math.floor(i/D.cols),col=i%D.cols,id='ABCDEF'[row]+(col+1);
    const x=(col-4.5)*P,y=(row-2.5)*P;
    const at=[x,y,0],instance='Pt-'+id,terminal='T-'+id;
    const site={id,index:i,row,col,part:'disks',instance,terminal,face:'top',center:at,
      normal:[0,0,1],areaUm2:Math.PI*R**2,wetAreaUm2:null,effectiveAreaUm2:null,labId:'E'+String(i+1).padStart(2,'0')};
    sites.push(site);contacts.push({id:instance,at});
    const route=path(site,D),wire='lead-'+id;
    terminals.push({id:terminal,role:'drive',instance,channel:null,wire,routeUm:route,physicalContinuity:null,enabled:null});
    add(wire,'Buried trace '+id,lead(route,D),'wire','leads');
    masks.push({id:'well-'+id,at});
  }
  add('passivation','Windowed insulation',cover(0,0,D),'film','mask',masks).continuous=true;
  const disk=add('disks','Platinum gray',contact(D),'pt','contacts',contacts);
  disk.exposed=['top'];disk.shape.fine=contact(D,true);
  terminals.push({id:'RET-CASE',role:'return',instance:null,external:true,channel:null,description:'Remote electronics case, outside array crop'});
  const material=(id,name,rgb,roughness,metal,transmission,yieldSE,evidence)=>({id,name,exportOpacity:1-transmission,
    optical:{rgb,roughness,metal,transmission,profile:'plain'},sem:{yield:yieldSE},electrical:{conductivitySm:null},mechanics:{youngPa:null},evidence});
  const field=(id,label,caption,span,na,shift=0,tilt=0)=>({id,label,caption,span,na,center:[0,0],roll:0,axis:90,semTilt:tilt,optTilt:tilt,follow:'site',shift});
  return {id:argusId,title:'Argus II',format:'bts.atlas/1',revision:'Beyeler-S2-S4.1.0',units:'um',
    scope:'Epiretinal array · subjects 2–4 · estimated skirt, section and lead layout',
    axes:['toward column 10','toward row F','toward retina'],origin:'Field midpoint, nominal platinum plane',
    pose:{translation:[0,0,0],rotation:[0,0,0]},dimensions:D,limits:[5,32000],initial:24,initialMode:'both',initialEye:false,wrapEdge:true,livePixels:580000,
    materials:[
      material('back','Polymer backing',[.48,.274,.067],.49,.045,0,84,'manual'),
      material('film','Thin film insulation',[.83,.575,.226],.32,.025,.32,76,'manual'),
      material('silicone','Silicone perimeter',[.75,.745,.64],.24,.01,.54,98,'carrier'),
      material('wire','Conductor surrogate',[.93,.745,.36],.35,.63,0,159,'assumptions'),
      material('pt','Platinum gray',[.184,.201,.216],.88,.61,0,141,'pt'),
      material('grip','Handle polymer',[.68,.51,.19],.4,.03,.08,93,'edge')],
    parts,sites,terminals,openings:[],meshOpenings:[{id:'fixation',parts:['seat','window'],through:true,center:[D.holeX,0],radius:D.holeR},
      ...sites.map(a=>({id:'rim-'+a.id,part:'passivation',through:false,floor:a.instance,center:a.center.slice(0,2),radius:R}))],
    circuit:{kind:'stimulation',maxChannels:60,returns:['RET-CASE'],references:[],routing:null,impedanceOhm:null,impedancePhaseDeg:null,
      labeling:{configuration:'H110002 original',physical:60,enabled:55,map:null},subjects:[2,3,4].map(id=>({id,enabled:null,map:null})),
      waveform:{phaseMs:.45,interphaseMs:0,frequencyHz:20,trainMs:250,first:'cathodic',studyAmplitude:'2 × individual threshold',benchUa:50},
      conditions:'Study enable maps and impedance spectra unknown. Remote case return. All drive examples are synthetic.'},
    lod:{detailBelowUm:510,coarseBelowPx:12},detailPart:'disks',
    detailContext:[{id:'local-lead',name:'Truncated lead',bySite:terminals.slice(0,60).map((t,i)=>{const [x,y]=sites[i].center;return lead([[-P/2,t.routeUm[4][1]-y],...t.routeUm.slice(-3).map(([u,v])=>[u-x,v-y])],D)}),faces:{all:'wire'}},{id:'local-window',name:'Local passivation',shape:cover(0,0,D),faces:{all:'film'}},
      {id:'local-backing',name:'Local substrate',shape:ribbon(-P/2,P/2,P/2,lo,base),faces:{all:'back'}}],
    fields:[
      field('landing','First view','Adjacent',625,.36,180),
      {...field('full','Array','60 sites',11900,.16),follow:undefined,center:[-1575,0],fit:'array'},
      field('pair','Pair','525 µm',850,.32,262.5),
      {...field('contact','Disk','200 µm',275,.57),fit:'square'},
      field('rim','Perimeter','Film',86,.68,100,24),
      field('grain','Pt gray','Surface',51,.89,0,2)],
    provenance:argusSources};
}
