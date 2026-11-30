// Device-specific dimensional plates, lengths in mm. Coordinate convention:
// the authored x/y faces become the frontal x/z faces viewed from -Y.
const ref=(label,url)=>({label,url});
export const records={
 'BTSD-ACAD-0112':{
  id:'BTSD-ACAD-0112',kind:'nn-a1x16',extra:true,name:'NeuroNexus · A1x16-3mm-100-177',
  scope:'Complete 3 mm implanted silicon shank in the 15 µm A16 configuration, with all sixteen iridium sites. The proximal connector package is deliberately outside this plate.',
  documented:'The catalog drawing (p. 15) specifies the distal 50 µm registration, 100 µm pitch, 15 µm diameter, 1.5 mm first-to-last center span and 33/123 µm width callouts. The selected shank is 15 µm thick.',
  assumptions:'Straight pose and linear interpolation of the taper between dimension callouts; the proximal shank width is held constant to the shoulder. The exposed disks have nominal circular outlines. Routed traces are explanatory paths, not the mask or pin order.',
  omitted:'A16 connector, bond pads, microscopic layer stack, tip surface finish, tissue deformation and acquisition electronics.',
  placement:'A single penetrating shank samples a laminar profile, along its depth axis. Each of sixteen fixed positions senses extracellular voltage; the external headstage establishes acquisition bandwidth and reference.',
  sources:[ref('NeuroNexus penetrating-probe catalog v2.1 · drawing p. 015 (177 µm² variant)','https://solutions.neuronexus.com/hubfs/Penetrating_Probe_Catalog_V2.1.pdf#page=15'),ref('NeuroNexus · A1x16-3mm-100-177 SKU and 15 µm A16 option','https://www.neuronexus.com/products/electrodes/probe/prb_acl--a1x16_3mm_100_177')],
  parts:[['carrier','3 mm shank','The tapered, 15 µm-thick carrier fixes all sixteen sites along the same penetrating axis. It is not the headstage.'],['routes','*Trace paths*','Sixteen separate example paths connect the sites toward the proximal shoulder. Isolation layers, exact routing masks and connector pin numbers are not modeled.'],['contacts','16 iridium sites','Each circle is 15 µm in diameter, with a 100 µm center pitch. The first and last centers are 1,500 µm apart; including the two radii gives the 1,515 µm overall active span.']]
 },
 'BTSD-ACAD-0049':{
  id:'BTSD-ACAD-0049',kind:'net-type1',extra:true,name:'Modular NET · Type I, 128-channel active region',
  scope:'One Type I module: all 128 contacts and all eight one-micrometer-thick polymer shanks across the recording span, with removable shuttle wire segments shown. The shanks and wires are cropped beyond that span.',
  documented:'Eight shanks at 150 µm centers; each has sixteen 25 µm square sites at 60 µm pitch. The paper reports 60-to-30 µm shank taper, overall thickness 1 µm and temporary 25 µm tungsten shuttle wires.',
  assumptions:'The active-region outline interpolates the published width endpoints on an idealized straight shank; the crop beyond the outer rows and shuttle alignment are illustrative. Contact faces are nominal planar areas and do not reproduce porous PEDOT morphology.',
  omitted:'Proximal carrier chip and headstage, PEG volume, complete shuttle tips and lengths, microtrenches, internal thin-film routing, module-to-module spacing and final tissue deflection.',
  placement:'A rodent intracortical module samples a plane across depth and between shanks. The tungsten wires are insertion aids, not recording electrodes and not retained in the chronic interface; hide them to inspect the retained array.',
  sources:[ref('Zhao et al. · Methods and Fig. 1: 128-channel Type I layout, taper, shuttles','https://pmc.ncbi.nlm.nih.gov/articles/PMC10067539/'),ref('Type I module and implantation diagrams · Figure 1','https://www.nature.com/articles/s41551-022-00941-y/figures/1')],
  parts:[['shuttles','8 shuttles','Eight separate 25 µm-diameter shuttles support the 1 µm polymer shanks during placement. These are withdrawn, not left as chronic electrode sites.'],['carrier','8 NET shanks','The Type I shanks taper from 60 to 30 µm and are shown as undeformed ribbons. Actual shanks may move independently in tissue.'],['contacts','128 contacts','The coated gold sites form eight columns of sixteen. Each opening is 25 × 25 µm; axial center span is 900 µm and outer shank-center span is 1.05 mm.']]
 },
 'BTSD-ACAD-0081':{
  id:'BTSD-ACAD-0081',kind:'mote-2025',extra:true,name:'MOTE · differential optoelectronic recorder',
  scope:'2025 untethered recording mote: the nominal outer envelope, both recording pads, qualitative CMOS/PVLED organization and light-shield layer. No optical ray shape is represented as a stimulation field.',
  documented:'370 × 70 × 20 µm envelope in Figure 1c; two platinum recording pads 28.5 × 30.5 µm and 12.5 × 23 µm with 294.25 µm center separation. One AlGaAs PVLED powers the electronics and transmits the optical signal; one differential channel.',
  assumptions:'The published component relationship is reconstructed inside a rectangular bounding solid, not traced die perimeter (reported die area: 24,675 µm²). Positions transverse to the electrode pair, optical aperture dimensions, die layer subdivision and projected circuit block extents are illustrative. Do not recover a mask or illumination footprint from this plate.',
  omitted:'On-chip netlist, exact outline and openings, bonding geometry, individual nanometre dielectric layers, reporter optics and a patient-specific light-transport model.',
  placement:'Shallow mouse cortex in the reported experiments. The difference between the two local potentials drives pulse-position-modulated light. Incoming light powers the mote; outgoing light carries data, not a neural stimulation command.',
  sources:[ref('MOTE · published primary paper, Fig. 1c, Fig. 2 and design of differential amplifier','https://pmc.ncbi.nlm.nih.gov/articles/PMC12727521/'),ref('MOTE · Extended Data Table 2: circuit, area and power','https://www.nature.com/articles/s41928-025-01484-1/tables/2')],
  parts:[['die','CMOS die','Contains the amplifier and pulse-position encoder. The schematic block is not a circuit die photograph.'],['pvled','PVLED','The same junction harvests continuous shorter-wavelength light and emits longer-wavelength data pulses. Its drawn footprint is approximate.'],['barrier','Light shield','The thin-film barrier protects CMOS; a Pt layer helps block stray light on the chip. This translucent outline is a functional layer view, not a resolved film mask.'],['large','Larger Pt pad','28.5 × 30.5 µm. One terminal of one differential channel; not an independently addressed stimulator.'],['small','Small Pt pad','12.5 × 23 µm. Center-to-center spacing from the other pad is 294.25 µm. Neither contact is implicitly an electrical stimulation return.']]
 }
};
const col={silicon:0x575453,pi:0x917554,ir:0xd1c5af,pt:0xe3dacf,pedot:0x302c27,wire:0xa9a092,trace:0xc4a36f,diode:0xa78a65,chip:0x6d6458,glass:0xd9c8a9};
// Build only geometry for the named record. Three is passed by the common loader.
export function make(T,record){
 const g=new T.Group();g.rotation.x=Math.PI/2;g.name=record.name;
 const mats=new Map();function material(k){
   if(!mats.has(k))mats.set(k,new T.MeshStandardMaterial({color:col[k],metalness:['ir','pt','wire','trace'].includes(k)?.48:.1,roughness:k==='glass'?.40:.60,side:T.DoubleSide,transparent:k==='glass',opacity:k==='glass'?.3:1,depthWrite:k!=='glass'}));
   return mats.get(k);
 }
 const mesh=(part,geo,color,x=0,y=0,z=0)=>{const m=new T.Mesh(geo,material(color));m.name=part;m.userData.registryPart=part;m.position.set(x,y,z);g.add(m);return m;};
 const extr=(part,points,t,z,color,x=0)=>{const s=new T.Shape();s.moveTo(...points[0]);for(const p of points.slice(1))s.lineTo(...p);s.closePath();return mesh(part,new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false,curveSegments:1}),color,x,0,z);};
 function faces(part,points,z,w,h,color,round=false){
  const pos=[],ix=[];for(const [x,y] of points){
    let n=pos.length/3;
    if(round){pos.push(x,y,z);for(let i=0;i<32;i++){const a=i*Math.PI/16;pos.push(x+w/2*Math.cos(a),y+h/2*Math.sin(a),z);}
      for(let i=0;i<32;i++)ix.push(n,n+1+i,n+1+((i+1)%32));}
    else {pos.push(x-w/2,y-h/2,z,x+w/2,y-h/2,z,x+w/2,y+h/2,z,x-w/2,y+h/2,z);ix.push(n,n+1,n+2,n,n+2,n+3);}
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(ix);geom.computeVertexNormals();const m=mesh(part,geom,color);
  m.userData.featureCount=points.length;
  m.userData.featureSamples=[...new Set([0,Math.floor(points.length*.27),Math.floor(points.length*.52),Math.floor(points.length*.79),points.length-1])].map(i=>({point:[...points[i],z],size:[w,h,Math.min(w,h)/100]}));return m;
 }
 const box=(part,x,y,z,w,h,t,color)=>mesh(part,new T.BoxGeometry(w,h,t),color,x,y,z);
 if(record.kind==='nn-a1x16'){
  // y=0 is silicon tip; y=3 mm is the proximal shoulder. The three width
  // anchors constrain the carrier, not an implied manufacturer photomask.
  extr('carrier',[[0,0],[.0165,.05],[.0615,1.55],[.0615,3],[-.0615,3],[-.0615,1.55],[-.0165,.05]],.015,-.015,'silicon');
  const centers=Array.from({length:16},(_,i)=>[0,.05+i*.1]);
  // A separate, tapered fan of electrical paths. Each center receives its own
  // lane on alternating sides. The real layer stack and lane coordinates are
  // not available. Traces stop at the shoulder, outside the active lattice.
  const p=[],ix=[];function seg(a,b){const dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);const nx=dy/n*.00055,ny=-dx/n*.00055,k=p.length/3,z=.000012;
    p.push(a[0]-nx,a[1]-ny,z,a[0]+nx,a[1]+ny,z,b[0]+nx,b[1]+ny,z,b[0]-nx,b[1]-ny,z);ix.push(k,k+1,k+2,k,k+2,k+3);}
  centers.forEach((c,i)=>{const x=(i%2?1:-1)*(.009+Math.floor(i/2)*.004),turn=[x,c[1]+.012];seg(c,turn);seg(turn,[x,3]);});
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setIndex(ix);geom.computeVertexNormals();const routes=mesh('routes',geom,'trace');routes.userData.featureCount=16;
  faces('contacts',centers,.000023,.015,.015,'ir',true);
 } else if(record.kind==='net-type1'){
  const centers=[];
  for(let i=0;i<8;i++){const x=(i-3.5)*.150;
    // Cut boundaries deliberately flat, rather than inventing distal-tip or
    // neck geometry. 15 axial intervals = 0.90 mm, not 16 × 0.06 mm.
    extr('carrier',[[-.015,-.018],[.015,-.018],[.030,.918],[-.030,.918]],.001,-.001,'pi',x);
    const shaft=new T.CylinderGeometry(.0125,.0125,.936,24);mesh('shuttles',shaft,'wire',x,.45,-.0135);
    for(let j=0;j<16;j++)centers.push([x,j*.060]);
  }
  faces('contacts',centers,.000006,.025,.025,'pedot');
 } else if(record.kind==='mote-2025'){
  // Engineering envelope along x. Optical generator and sensing contacts are
  // different components. No shaders or drawn lobes imply light stimulation.
  const L=.370,W=.070,H=.020;
  box('die',0,0,-.0007,L,W,.0186,'silicon');
  // Topography approximated inside the 20 µm bounding envelope; these
  // thickness subdivisions are visualization choices, not layer specs.
  box('pvled',-.088,0,.0092,.062,.045,.0012,'diode');
  const surface=new T.Shape();surface.moveTo(-L/2,-W/2);surface.lineTo(L/2,-W/2);surface.lineTo(L/2,W/2);surface.lineTo(-L/2,W/2);surface.closePath();
  const windows=[[-.147125,0,.0285,.0305],[.147125,0,.0125,.023],[-.088,0,.062,.045]];
  for(const [x,y,w,h] of windows){const a=new T.Path();a.moveTo(x-w/2,y-h/2);a.lineTo(x-w/2,y+h/2);a.lineTo(x+w/2,y+h/2);a.lineTo(x+w/2,y-h/2);a.closePath();surface.holes.push(a);}
  mesh('barrier',new T.ExtrudeGeometry(surface,{depth:.0014,bevelEnabled:false}), 'glass',0,0,.0086);
  faces('large',[[-.147125,0]],.0100,.0285,.0305,'pt');faces('small',[[.147125,0]],.0100,.0125,.023,'pt');
 } else throw new Error('Unknown B-series research plate '+record.kind);
 return g;
}
