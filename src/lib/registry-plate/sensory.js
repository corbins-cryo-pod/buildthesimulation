// Original inspection models; millimetres. Clinical photography and patient anatomy
// are not embedded. A published electrode map is not an implant shell or PCB layout.
const ref=(label,url)=>({label,url});
const D={
 abi:'BTSD-ACAD-0034',
 orion:'BTSD-FDA-0017',
 cam:'BTSD-ACAD-0094',
 mnis:'BTSD-ACAD-0100',merf:'BTSD-ACAD-0087',wh:'BTSD-ACAD-0092',
};
export const records={
 [D.abi]:{id:D.abi,kind:'abi541',extra:true,name:'ABI541 · brainstem interface and receiver',
 scope:'Exploded metrology plate, not an assembled surgical implant. The electrode bank is intentionally unregistered and shown beside the paddle rather than assigning unknown contact coordinates.',
 documented:'ABI541: 21 platinum faces of 0.7 mm diameter in three rows of seven. The 2025 HAS table specifies a 9.9 × 3.5 × 0.7 mm carrier and 23.5 × 22 × 3.9 mm titanium receiver case.',
 assumptions:'The contact bank is an inventory with display spacing only. Paddle outline, case corner radii, part orientations and exploded gaps are illustrative. The model follows HAS’s carrier dimensions; an earlier imaging study reports 8.5 × 3 mm backing for its mixed ABI24/ABI541 cohort.',
 omitted:'Magnet and coil, routing, extracranial return electrodes, mesh and lead contour are not reconstructed. No site pitch or patient placement map is asserted.',
 placement:'Paddle contacts the cochlear nucleus on the brainstem surface; the receiver is remote at the skull. The displayed gap is not anatomical lead length.',
 sources:[ref('HAS · ABI541 device table, section 3.2','https://www.has-sante.fr/upload/docs/evamed/CNEDIMTS-7549_NUCLEUS_ABI541_15%20juillet%202025_7549_modifiele07102025_avis.pdf'),ref('Clinical implant-position study · alternative reported backing dimensions','https://pmc.ncbi.nlm.nih.gov/articles/PMC5659929/'),ref('U.S. AccessGUDID · ABI541 identity','https://accessgudid.nlm.nih.gov/devices/09321502020404')],
 parts:[['case','Titanium case envelope','Only the receiver enclosure is shown, not the entire antenna/coil assembly. The case houses the implanted stimulation electronics.'],['carrier','Brainstem paddle envelope','9.9 × 3.5 × 0.7 mm, per the HAS device table. The tissue face is not a penetrating shank.'],['contacts','21 platinum disks · separate inventory','Each disk is 0.7 mm in diameter. They are exploded off the silicone to avoid claiming an unverified pitch or registration.']]},
 [D.orion]:{id:D.orion,kind:'orion',extra:true,name:'Orion · 60-node visual cortex array',
 scope:'Cortical surface contact field with individual platinum-gray islands and an illustrative supporting outline; not a skull receiver or full implant assembly.',
 documented:'60 addressable sites on ten staggered rows. Within-row pitch 4.2 mm; diagonal pitch 3 mm. A 2 mm cluster comprises 37 electrically joined circular contacts, each 0.2 mm in diameter. The skull-mounted module acts as the return in the study.',
 assumptions:'A three-ring hexagonal packing places 37 islands inside each 2 mm cluster. Internal island locations are illustrative, not a recovered lithographic mask. The macro-site occupancy follows the open pulse2percept reconstruction; the flat silicone crop, allowance and thickness are inferred, not a drawing of the actual perimeter.',
 omitted:'Individual site addressing, electrical traces, lead, receiver/stimulator, electrode–tissue gaps and subject-specific cortical folding are not reconstructed.',
 placement:'Medial occipital surface; stimulators sit on the cortical side of the dura. Physical site positions are not phosphene or visual-field coordinates.',
 sources:[ref('Oswalt et al. · Figure 1C and Methods: macro-sites, 37-contact clusters, monopolar return','https://doi.org/10.1016/j.brs.2021.08.024'),ref('Beauchamp et al. · investigated Orion configuration and stimulation sequences','https://pmc.ncbi.nlm.nih.gov/articles/PMC7331799/'),ref('pulse2percept · open reference layout, not manufacturer CAD','https://github.com/pulse2percept/pulse2percept/blob/master/pulse2percept/implants/cortex/orion.py')],
 parts:[['carrier','Silicone support · illustrative boundary','Flat supporting crop around the documented 60-site field; outline and thickness are not manufacturer dimensions.'],['contacts','2,220 contact islands · 60 addressable sites','Each 2 mm site is a group of 37 electrically joined 0.2 mm platinum-gray islands. No wafer mask or microcontact-level stimulation control is implied.']]},
 [D.cam]:{id:D.cam,kind:'neurocam',extra:true,name:'NeuroCam · 4,096-site active sensing field',
 scope:'Full 64 × 64 active region and a schematic TFT backplane cropped at the 9.6 mm square sampling boundary. Full sheet perimeter, cable and acquisition electronics are outside this plate.',
 documented:'The unit cell is 150 × 150 µm; its rectangular Au pad is 70 × 135 µm. The active area is 9.6 × 9.6 mm. The complete stack is under 30 µm, including a 25 µm polyimide substrate. Lanthanide-doped InZnO thin-film switches reduce fan-out to 128 lines.',
 assumptions:'Au pads are centered in their cells in this reconstruction. Oxide TFTs, two routing layers and passivation are schematic; strip widths, offsets, transistor outlines and thickness partition beyond the PI layer are illustrative. They show the selection principle, not fabrication masks.',
 omitted:'Interconnect vias, connection pads, off-chip amplifiers, complete passivation aperture mask and actual cranial curvature.',
 placement:'Flexible array apposed to rabbit cortex in the epilepsy experiment. Each pad senses a local cortical surface voltage; a 4,096-pixel field map is not a 4,096-neuron spike recording.',
 sources:[ref('Xie et al. · Figure 1: pixel geometry, device architecture and active area','https://doi.org/10.1016/j.scib.2025.11.030'),ref('Published Figure 1 and cross-sectional SEM','https://files.sciengine.com/pdfs/2095-9273/CA0DD379C55D44BDAA4D595C3DCB86EE.pdf'),ref('Tsinghua · implementation and multiplexed operation','https://www.tsinghua.edu.cn/info/1175/123501.htm')],
 parts:[['substrate','25 µm polyimide substrate','Flexible substrate at its reported thickness, cropped to the active region.'],['switches','TFT switching regions · schematic','One lanthanide-doped InZnO TFT per unit cell gates that electrode onto the acquisition lines. Toggle or isolate layers to inspect.'],['rows','64 row-select paths · schematic','Activating a row selects a group of surface sites; the strip locations are diagrammatic.'],['columns','64 column-readout paths · schematic','Column signals leave the array on a shared set of outputs.'],['passivation','Passivation between contacts','Dielectric surface covers the backplane outside the exposed Au sensing contacts.'],['contacts','4,096 gold sensing faces','64 rows × 64 columns at 150 µm center pitch; the 70 × 135 µm rectangular pads are not round electrodes.']]},
 [D.mnis]:{id:D.mnis,kind:'mnis',extra:true,name:'MNIS · insulated multimodal cortical sheet',
 scope:'Tissue-facing window of the 16-node PMOS sheet. This active-area cutout uses the 300 nm barrier configuration; transparent layers let you inspect the buried sensors. No exposed electrode is present.',
 documented:'The 4 × 4 nodes are 1.02 mm apart. Each 220 × 300 µm node includes a 220 × 200 µm gate. Across the 3.28 × 3.36 mm active field, 220 nm silicon sits behind the thermal oxide. Gate dielectrics are 50 nm SiO₂ and 15 nm alumina; Au is 50 nm and polyimide is 6 µm.',
 assumptions:'A node window represents a functional footprint, not a transistor mask. The silicon island and resistor serpentine are simplified; the position of the gate within each node, resistor turn count, routing and color/opacity are schematic. Real layers are not separated by display gaps.',
 omitted:'Kapton and adhesive backing, terminals, external readout electronics, dopant concentrations, lithographic detail and animal-specific curvature are not modeled.',
 placement:'The oxide touches the rat cortical surface in this acute study. A signal couples capacitively into buried silicon, light modulates semiconductor junctions, and the gold resistor follows local temperature; there is no on-array light emitter.',
 sources:[ref('Li et al. · Figure 1, §2.1: node geometry, 1.02 mm pitch and stack','https://doi.org/10.1002/advs.202512114'),ref('Authors’ Fudan repository copy · Figures 1 and 3: sensing mechanisms','https://iiinn.fudan.edu.cn/_upload/article/files/37/de/ae4f66484a0dacaf66d05ad2a71e/dd3b84c3-bfd7-4dfa-8fa3-1cb80edb4856.pdf')],
 parts:[['base','6 µm PI encapsulation','Backing of the reconstructed active film. Additional mechanical carrier material is omitted.'],['gates','16 buried gates','50 nm Au film, with a 220 × 200 µm top-gate footprint. These do not contact tissue.'],['resistors','Gold resistive thermal elements','Temperature changes gold resistance. The serpentine indicates this separate sensing mechanism; turn count is illustrative.'],['alumina','15 nm alumina gate dielectric','Part of the gate insulation, not the tissue-facing biofluid barrier.'],['gateoxide','50 nm silicon dioxide gate dielectric','Separates the buried metal from the patterned silicon.'],['nodes','16 PMOS sensing-node footprints','Each 220 × 300 µm node window contains a 220 nm silicon device layer. The external boundary represents the complete node, not an exposed electrode or exact silicon island.'],['barrier','300 nm tissue-facing silicon dioxide','Continuous outer film. Transparent rendering reveals the buried active structure without implying a physical aperture.']]},
 [D.merf]:{id:D.merf,kind:'merf',extra:true,name:'MERF · paired intracortical recording shanks',
 scope:'Two separately inspectable, full-length flexible shanks with true tip apertures and all 128 recording sites. The distal active band is only about one-tenth of the physical shank length.',
 documented:'Two 20 mm shanks each carry 64 circular Au sites modified with IrOₓ or PEDOT:PSS. Sites follow one shank edge at 30 µm pitch, are 25 µm across, and span 1.89 mm center to center. A 20 µm hole near each tip engages a removable shuttle.',
 assumptions:'The two shanks are displayed parallel at an arbitrary inspection gap; intershank spacing is adjustable, not fixed. The simplified 0.1 mm-wide, 1 µm film combines the reported approximate 100 µm² cross-section and 1 µm base thickness. Tip contour, first-site offset and amount of edge protrusion are illustrative. The selected coating is the 200 nm IrOₓ version.',
 omitted:'PCB, 128-channel readout, exact interconnect masks, protective chamber and temporary tungsten shuttle are excluded. Contact coating is not a metal sphere or a penetrating needle.',
 placement:'Flexible shanks enter macaque cortex for intracortical recording. The wired sites sample extracellular signals at many depths; the shuttle is removed after implantation.',
 sources:[ref('Research article · Figure 1 and experimental section (MERF geometry and coatings)','https://pmc.ncbi.nlm.nih.gov/articles/PMC10667845/'),ref('Institute of Neuroscience, Chinese Academy of Sciences · device and study','https://cebsit.cas.cn/yjz/zzt/xw/202310/t20231030_6910915.html')],
 parts:[['shanks','Pair of 20 mm polyimide shanks','Each flexible body is shown uncurling flat. The modeled gap is not a patient or manufacturing dimension.'],['eyes','Distal shuttle apertures','Open 20 µm diameter holes; a separate, removable tungsten wire engages each during insertion. Select to inspect the rim.'],['contacts','128 edge recording sites','Two rows of 64. Each IrOₓ-coated face is 25 µm across, with 30 µm between adjacent centers along its shank.']]},
 [D.wh]:{id:D.wh,kind:'wh01a',extra:true,name:'Nurotron WH-01A · cochlear-nucleus paddle',
 scope:'Paddle envelope and metrology inventory for the Nurotron 16-channel brainstem implant. The separate contact display does not assert an undocumented physical layout.',
 documented:'Nurotron describes a 5.5 × 3.5 mm planar array and labels sixteen 0.55 mm diameter intracranial electrodes in its ABI catalogue. The clinical study identifies the WH-01A subgroup and shows an adjacent intracranial contact as the reference in the Figure 1E evoked-response test.',
 assumptions:'Paddle thickness, outline rounding, orientation, display gap, and electrode-bank spacing are illustrative. The catalogue callout supplies diameter but does not specify a hardware revision.',
 omitted:'Receiver case, lead path, extracranial ring and plate, coil, magnet and polyester mesh are identified in the manufacturer illustration but not reconstructed from unmeasured dimensions. No physical pitch or channel numbering is claimed.',
 placement:'Paddle lies at the cochlear nucleus in the lateral recess of the fourth ventricle. It does not enter the cochlea; externally measured evoked responses are distinct from implanted stimulation contacts.',
 sources:[ref('Nurotron · 16-channel array and 5.5 × 3.5 mm footprint','https://nurotron.com/news/560.html'),ref('Nurotron · catalogue page 8, labeled 0.55 mm disks and remote components','https://nurotron.com/uploads/20230530/64759b21c8764.pdf'),ref('Zhang et al. · Figure 1E and implant subgroup identification','https://doi.org/10.1002/advs.202406092')],
 parts:[['carrier','5.5 × 3.5 mm paddle','Planar array envelope; thickness is unspecified, not a published measurement.'],['contacts','16 stimulating disks · separate inventory','A diameter of 0.55 mm is reported for each intracranial disk in the catalogue. The displayed grid counts the parts; it does not assign coordinates to the paddle.']]},

};
const palette={skin:0x8f7762,metal:0x9d9b90,pad:0xd6bd8e,under:0x5e5957,dielectric:0x85725f,oxide:0xa88969,col:0xbb9b75,row:0xac957e};
function hull(points){
 const p=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=(pts)=>{const a=[];for(const c of pts){while(a.length>=2){const b=a.at(-1),v=a.at(-2);if((b[0]-v[0])*(c[1]-v[1])-(b[1]-v[1])*(c[0]-v[0])>1e-8)break;a.pop()}a.push(c)}return a;};
 return [...half(p).slice(0,-1),...half([...p].reverse()).slice(0,-1)];
}
function orionNodes(){
 // Stagger and row occupancy of the open reference implementation. Its reversed
 // column naming puts A1 at the opposite end from J7. No clinical channel IDs.
 const omit=['A1','F7','G7','H6','H7','I6','I7','J5','J6','J7'];
 const ystep=Math.sqrt(3*3-2.1*2.1),out=[];
 for(let r=0;r<10;r++)for(let c=0;c<7;c++){
  if(omit.includes('ABCDEFGHIJ'[r]+(7-c)))continue;
  out.push([(c-3)*4.2+(r%2?-.25:.25)*4.2,(r-4.5)*ystep]);
 }
 return out;
}
export function make(T,record){
 const g=new T.Group();g.name=record.name;
 const mat=(key,kind)=>new T.MeshStandardMaterial({color:palette[key],metalness:kind==='metal'?.48:.08,roughness:kind==='metal'?.47:.7,side:T.DoubleSide});
 const add=(id,geo,color,kind)=>{const mesh=new T.Mesh(geo,mat(color,kind));mesh.name=id;mesh.userData.registryPart=id;g.add(mesh);return mesh;};
 const rounded=(id,cx,cy,z,w,h,depth,r,color,kind)=>{
  const x=-w/2,y=-h/2;const path=new T.Shape();path.moveTo(x+r,y);path.lineTo(-x-r,y);path.quadraticCurveTo(-x,y,-x,y+r);path.lineTo(-x,-y-r);path.quadraticCurveTo(-x,-y,-x-r,-y);path.lineTo(x+r,-y);path.quadraticCurveTo(x,-y,x,-y-r);path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);
  const mesh=add(id,new T.ExtrudeGeometry(path,{depth,bevelEnabled:false,curveSegments:8}),color,kind);mesh.position.set(cx,cy,z);return mesh;
 };
 // Batch only immutable tissue faces. The viewer can focus a representative
 // contact via featureSamples without incurring 4096 scene nodes/draw calls.
 function faces(id,center,z,w,h,color,sides=0,samples=center){
  const verts=[],indices=[],norms=[];
  for(const [cx,cy] of center){
   const n=verts.length/3;
   if(sides){
    verts.push(cx,cy,z);for(let k=0;k<sides;k++)verts.push(cx+w/2*Math.cos(k*2*Math.PI/sides),cy+h/2*Math.sin(k*2*Math.PI/sides),z);
    for(let k=0;k<sides;k++)indices.push(n,n+1+k,n+1+(k+1)%sides);
   }else{
    verts.push(cx-w/2,cy-h/2,z,cx+w/2,cy-h/2,z,cx+w/2,cy+h/2,z,cx-w/2,cy+h/2,z);indices.push(n,n+1,n+2,n,n+2,n+3);
   }
  }
  for(let n=0;n<verts.length/3;n++)norms.push(0,0,1);
  const b=new T.BufferGeometry();b.setAttribute('position',new T.Float32BufferAttribute(verts,3));b.setAttribute('normal',new T.Float32BufferAttribute(norms,3));b.setIndex(indices);const m=add(id,b,color,'metal');
  m.userData.featureCount=center.length;m.userData.featureSamples=[0,.26,.5,.78,1].map(q=>{const [x,y]=samples[Math.floor(q*(samples.length-1))];return{point:[x,y,z],size:[w,h,.00015]}});return m;
 }
 if(record.kind==='abi541'){
  // Receiver and paddle are offset for comparison, NOT connected by a made-up lead.
  rounded('case',0,15,0,23.5,22,3.9,3,'metal','metal');
  rounded('carrier',-6,0,0,9.9,3.5,.7,1.3,'skin');
  const a=[];for(let r=0;r<3;r++)for(let c=0;c<7;c++)a.push([4+(c-3)*1.05+(r===1?.35:0),(r-1)*1.12]);
  faces('contacts',a,.7,.7,.7,'pad',32);
 }else if(record.kind==='orion'){
  const nodes=orionNodes();const skirt=[];
  for(const [x,y] of nodes)for(let a=0;a<20;a++)skirt.push([x+1.45*Math.cos(a*2*Math.PI/20),y+1.45*Math.sin(a*2*Math.PI/20)]);
  const border=new T.Shape(hull(skirt).map(([x,y])=>new T.Vector2(x,y)));
  const carrier=add('carrier',new T.ExtrudeGeometry(border,{depth:.30,bevelEnabled:false}),'skin');carrier.position.z=-.30;
  const small=[];
  // Three complete hex shells: 1 + 6 + 12 + 18 = 37. 0.3-mm
  // illustrative internal pitch yields a 2 mm envelope with 0.2-mm islands.
  for(const [cx,cy] of nodes)for(let q=-3;q<=3;q++)for(let r=-3;r<=3;r++){
    if(Math.max(Math.abs(q),Math.abs(r),Math.abs(q+r))<=3)small.push([cx+.3*(q+r/2),cy+.3*Math.sqrt(3)/2*r]);
  }
  const m=faces('contacts',small,.0004,.2,.2,'pad',16);m.userData.groupCount=nodes.length;
  m.userData.featureSamples=[0,13,29,43,59].map(n=>({point:[...nodes[n],.0004],size:[2,2,.001]}));
 }else if(record.kind==='neurocam'){
  const box=(id,w,h,d,x,y,z,color)=>{const b=add(id,new T.BoxGeometry(w,h,d),color);b.position.set(x,y,z);return b;};
  box('substrate',9.6,9.6,.025,0,0,-.0125,'under');
  // Laminate diagram: 25 µm PI and 2.7 µm of illustrative layers.
  const pads=[],sw=[],rows=[],cols=[];for(let r=0;r<64;r++)for(let c=0;c<64;c++){const x=(c-31.5)*.150,y=(r-31.5)*.150;pads.push([x,y]);sw.push([x-.051,y-.039]);if(c===0)rows.push([0,y-.039]);if(r===0)cols.push([x-.051,0]);}
  faces('rows',rows,.00030,9.6,.010,'row');faces('columns',cols,.00068,.010,9.6,'col');faces('switches',sw,.0011,.027,.024,'oxide');
  // Insulating surface explicitly surrounds each aperture; pad faces remain
  // unoccluded (and can be isolated without showing them through a solid slab).
  const stripsX=[],stripsY=[];for(let c=0;c<=64;c++){const x=-4.8+c*.15;if(c!==0&&c!==64)stripsX.push([x,0]);}
  for(const [x,y] of pads)stripsY.push([x,y+.07125],[x,y-.07125]);
  faces('passivation',stripsX,.00225,.080,9.6,'dielectric');faces('passivation',stripsY,.00225,.070,.0075,'dielectric');
  // Outer half margins are separate: do not exceed the reported 9.6 mm field.
  faces('passivation',[[-4.78,0],[4.78,0]],.00225,.040,9.6,'dielectric');
  faces('contacts',pads,.0027,.070,.135,'pad');
 }else if(record.kind==='wh01a'){
  // Do not use dimensions from the other brainstem implants in the cohort.
  rounded('carrier',-2.7,0,0,5.5,3.5,.28,.75,'skin');
  const a=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)a.push([2.8+(c-1.5)*.91,(r-1.5)*.91]);faces('contacts',a,.28,.55,.55,'pad',32);
 }else if(record.kind==='merf'){
  const len=20,w=.1,t=.001,tip=-len/2,split=tip+.066,pads=[],tips=[];
  const outline=(id,shape)=>{
   const mesh=add(id,new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:24}),'skin');return mesh;
  };
  for(const x of [-.54,.54]){
   const main=new T.Shape();main.moveTo(x-w/2,split);main.lineTo(x+w/2,split);main.lineTo(x+w/2,len/2);main.lineTo(x-w/2,len/2);main.closePath();outline('shanks',main);
   // Tip material is a separately pickable face around a true empty aperture.
   const nose=new T.Shape();nose.moveTo(x-w/2,split);nose.quadraticCurveTo(x-.039,tip+.014,x-.012,tip);nose.lineTo(x+.012,tip);nose.quadraticCurveTo(x+.039,tip+.014,x+w/2,split);nose.closePath();
   const hole=new T.Path();hole.absarc(x,tip+.038,.010,0,Math.PI*2,true);nose.holes.push(hole);
   const m=outline('eyes',nose);m.userData.holeDiameter=.020;m.userData.featureSamples=[{point:[x,tip+.038,t],size:[.072,.065,t]}];tips.push([x,tip+.038]);
   for(let n=0;n<64;n++)pads.push([x+w/2-.009,tip+.083+n*.030]);
  }
  // The reported 200-nm IrOx finish leaves a flat circular top surface.
  const m=faces('contacts',pads,t+.0002,.025,.025,'pad',32);
  m.userData.featureSamples=[0,21,50,85,127].map(n=>({point:[...pads[n],t+.0002],size:[.08,.12,.0012]}));
 }else if(record.kind==='mnis'){
  const pts=[];for(let r=0;r<4;r++)for(let c=0;c<4;c++)pts.push([(c-1.5)*1.02,(r-1.5)*1.02]);
  const film=(id,x,y,z,w,h,d,col,alpha=1)=>{
   const m=add(id,new T.BoxGeometry(w,h,d),col,id==='gates'||id==='resistors'?'metal':'film');m.position.set(x,y,z+d/2);
   if(alpha<1){m.material.transparent=true;m.material.opacity=alpha;m.material.depthWrite=false;}
   return m;
  };
  // Bottom-to-top ordering; geometry retains actual film thickness, without
  // millimetre-scale gaps. Individual material groups can be hidden/isolated.
  const W=3.28,H=3.36,au=.00005,al=.000015,ox=.000050,si=.000220,thermal=.000300;
  film('base',0,0,-.006,W,H,.006,'under');
  for(const [x,y] of pts){
   film('gates',x,y-.045,0,.220,.200,au,'pad');
   // Compact resistive serpentine, not a reconstruction of a photomask.
   for(let c=0;c<5;c++){
    const a=x-.060+c*.030;film('resistors',a,y+.097,0,.008,.065,au,'row');
    if(c<4)film('resistors',a+.015,y+.097+(c%2?-.0285:.0285),0,.022,.008,au,'row');
   }
  }
  film('alumina',0,0,au,W,H,al,'oxide',.10);
  film('gateoxide',0,0,au+al,W,H,ox,'dielectric',.10);
  for(const [x,y] of pts){
   const m=film('nodes',x,y,au+al+ox,.220,.300,si,'pad',.47);
   // Local coords; viewer interpolates from the geometry's own transform.
   m.userData.featureCount=1;m.userData.featureSamples=[{point:[0,0,si/2],size:[.22,.30,si]}];
  }
  film('barrier',0,0,au+al+ox+si,W,H,thermal,'col',.16);
 }else throw new Error('Unknown sensory model: '+record.kind);
 return g;
}
