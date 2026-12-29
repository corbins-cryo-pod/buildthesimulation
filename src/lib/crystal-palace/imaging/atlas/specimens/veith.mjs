import {masks} from './veith-masks.mjs';

// All assembly and section coordinates are in µm. A CCW cap faces +z.
// Keep the rim and cap vertices independent for sharp lithographic boundaries.
function builder(){
  const xyz=[],indices=[];
  function cap([rings,tri],z,up=true,x=0,y=0){
    const start=xyz.length/3;
    for(const ring of rings)for(const p of ring)xyz.push(x+p[0],y+p[1],z);
    for(let i=0;i<tri.length;i+=3)
      indices.push(start+tri[i],start+tri[i+(up?1:2)],start+tri[i+(up?2:1)]);
  }
  function walls([rings],lo,hi,x=0,y=0){
    for(const r of rings){
      const k=xyz.length/3;
      for(const [u,v] of r)xyz.push(x+u,y+v,lo,x+u,y+v,hi);
      for(let i=0;i<r.length;i++){
        const a=k+2*i,b=k+2*((i+1)%r.length);
        indices.push(a,b,b+1,a,b+1,a+1);
      }
    }
  }
  function slab(profile,lo,hi){
    cap(profile,hi);cap(profile,lo,false);walls(profile,lo,hi);
  }
  return {cap,walls,slab,shape:{type:'mesh',xyz,indices}};
}
const m=masks,top=0,base=-.9,upper=-.425,lower=-.475,face=.05;
function part(id,name,material,mesh,group,instances=[{id,at:[0,0,0]}],exposed=[]){
  return {id,name,shape:mesh.shape,faces:{all:material},layers:[material],group,instances,exposed};
}
function area([rings]){
  return rings.reduce((a,r)=>a+r.reduce((acc,[x,y],i)=>{
    const [u,v]=r[(i+1)%r.length];return acc+(x*v-y*u)*.5;
  },0),0);
}
const idOf=i=>'V'+String(i+1).padStart(3,'0');
export function veith(){
  const polymer=builder(),trace=builder(),metal=builder(),guide=builder();
  polymer.cap([m.bottom[0].concat(m.top[2]),m.top[1]],top);
  polymer.cap(m.bottom,base,false);
  polymer.walls(m.bottom,base,top);
  function landing(s,x,y,inverse){
    s.walls(m.via,inverse?top:upper,inverse?upper:top,x,y);
    s.cap(m.landTop,upper,!inverse,x,y);
    s.walls(m.landBack,inverse?upper:lower,inverse?lower:upper,x,y);
    s.cap(m.landBack,lower,inverse,x,y);
  }
  metal.cap(m.pad,face);
  metal.walls(m.pad,top,face);
  metal.cap(m.padBack,top,false);
  landing(metal,0,0,false);
  const sites=m.pads.map(([x,y,hidden],index)=>{
    landing(polymer,x,y,true);
    const id=idOf(index);
    return {id,index,part:'contacts',instance:'Au-'+id,terminal:'T-'+id,face:'top',
      center:[x,y,face],areaUm2:area(m.pad),wetAreaUm2:null,detailClass:m.classes[index],
      positionSource:hidden?'3A reflected across x=0, arrow region':'3A visible, lattice fitted'};
  });
  for(const lane of m.tracks){
    trace.slab(lane,lower,upper);
    polymer.slab(lane,upper,lower);
  }
  for(const c of m.cuffs)guide.slab(c,0,130);
  const parts=[
    part('film','Perforated SU-8','SU8',polymer,'mesh'),
    part('contacts','Gold face, via and land','Au',metal,'gold',sites.map(t=>({id:t.instance,at:[...t.center.slice(0,2),0]})),['top']),
    part('runs','Buried line sections','Au-wire',trace,'tracks'),
    part('guide','Silicone cuff excerpts','silicone',guide,'ends',[
      {id:'cuff-front',at:[0,0,0]},{id:'cuff-rear',at:[0,0,base-130]}])
  ];
  // These closed sections are export context only, never interior electrodes.
  const detailContext=m.cuts.map(([floor,cover,wires,cores])=>{
    const skin=builder(),lines=builder(),core=builder(),back=builder();
    skin.slab(cover,upper,top);back.slab(floor,base,lower);
    for(const island of cores)core.slab(island,lower,upper);
    for(const cut of wires)lines.slab(cut,lower,upper);
    return [part('cover','Upper SU-8 section','SU8',skin,'mesh'),
      part('infill','Interconnect plane section','SU8',core,'mesh'),
      part('back','Lower SU-8 section','SU8',back,'mesh'),
      ...(wires.length?[part('sections','Buried line excerpts','Au-wire',lines,'tracks')]:[])];
  });
  const pores=[...m.holes.map(([x,y,h],i)=>({id:'P'+String(i+1).padStart(3,'0'),x,y,r:m.smallR,
    positionSource:h?'3A reflected across x=0, arrow region':'3A visible, lattice fitted'})),
    ...m.large.map(([x,y],i)=>({id:'C'+(i+1),x,y,r:m.largeR,positionSource:'3A visible, lattice fitted'}))];
  const material=(id,name,rgb,roughness,metal,transmission,yieldSE,opacity=1)=>({
    id,name,optical:{rgb,roughness,metal,transmission,profile:'plain',opacity},sem:{yield:yieldSE},
    electrical:{conductivitySm:null},mechanics:{youngPa:null},evidence:'process'});
  const field=(id,label,caption,center,span,tilt,na,roll=0)=>({
    id,label,caption,center,span,optTilt:tilt,semTilt:tilt,na,roll,axis:0,focus:0,fit:'square'});
  const source='https://pmc.ncbi.nlm.nih.gov/articles/PMC9939235/';
  return {format:'bts.atlas/1',id:'BTSD-PNI-0009-01',revision:'MPM.2021.r1',title:'Veith · mixed sieve',
    scope:'2021 mixed-porosity membrane · representative cuff sections · 84 sites',
    origin:'Central pore axis at the upper polymer surface',units:'um',axes:['right in 3A','up in 3A','out of film'],
    pose:{translation:[0,0,0],rotation:[0,0,0]},
    dimensions:{width:2000,length:2000,thickness:-base,face,pitch:m.pitch,viaR:m.viaR,landR:m.landR,padR:m.padR,
      upper,lower,guideHeight:130,guideBore:1500,guideOuter:1956,detailWidth:100},
    limits:[.6,14000],lod:{detailBelowUm:150,coarseBelowPx:1},
    materials:[
      material('SU8','SU-8 2000.5',[.42,.59,.62],.34,.05,.57,96,.68),
      material('Au','Exposed gold',[1,.68,.18],.24,.73,0,191),
      material('Au-wire','Embedded gold',[.94,.51,.085],.34,.64,0,168),
      material('silicone','Silicone cuff',[.81,.79,.70],.55,0,.24,127,.64)],
    parts,detailPart:'contacts',detailContext,sites,openings:[],
    membrane:{pores,outline:m.bottom[0][0],metrics:m.stats,paths:m.tracks.map(q=>q[0][0]),pathUnits:'um',apertureRepresentation:'indexed through walls'},
    terminals:sites.map(t=>({id:t.terminal,role:'sense',instance:t.instance,channel:null,
      lead:null,net:null,continuity:'face to buried land only',effectiveAreaUm2:null})),
    circuit:{kind:'passive',maxChannels:0,routing:null,references:[],returns:[],impedanceOhm:null,
      conditions:'Floating sites. No acquisition channels assigned. The animal assay used external electrodes.'},
    initial:sites.findIndex(t=>t.center[0]===50&&t.center[1]===50),
    fields:[field('pore','Pore','80 µm',[21,19],153,18,.20,-11),
      field('full','Sieve','4 clearances',[0,0],2180,5,.065),
      field('boundary','Clearance','280 µm',[-186,-204],408,12,.24,-5),
      {...field('contact','Gold','Via + face',[50,50],90,14,.32,10),follow:'site'},
      field('rim','Edge','0.9 µm film',[40,0],7,74,.85,-14)],
    provenance:[
      {id:'pores',status:'Reported · Figure 3',source:source+'#F3',uncertainty:null,note:'84 contacts, 80 µm round pores and four 280 µm clearances. The sleeve lumen is 1.5 mm.'},
      {id:'fit',status:'Fitted · 3A, C',source:source+'#F3',uncertainty:null,note:'100 µm pitch and 50 µm disks are estimates. Arrow regions are mirrored. Margin and eight cuts follow the released film. Each cuff is clipped to two arcs.'},
      {id:'process',status:'Methods and 3D',source,uncertainty:null,note:'Gold contacts and interconnects in SU-8. The 0.90 µm film borrows the initial design range. Relief, via, line sections and appearance are illustrative. Buried paths have no assigned external pins.'},
      {id:'study',status:'Publication record',source:'https://pubmed.ncbi.nlm.nih.gov/34147716/',uncertainty:null,note:'Veith et al., Biomaterials 275 (2021), 120924. Tissue integration study.'}]};
}
