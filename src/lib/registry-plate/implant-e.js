import {systems,makeSystem} from './implant-e-system.js';
// Source-grounded research implant plates. Native geometry in millimetres.
// A plate is a particular experimental configuration, not every variant on its page.
const S=(label,url)=>({label,url});
const rec=(id,kind,name,scope,documented,assumptions,omitted,placement,sources,parts)=>({id,kind,extra:true,name,scope,documented,assumptions,omitted,placement,sources,parts});
const mebit=rec('BTSD-ACAD-0071','mebit-rat','ME-BIT · direct-contact rat assembly',
  'Open inspection arrangement for the 2022 rat nerve preparation. Rotate to see the component side. This is not the narrow, wire-ended pig vascular version.',
  'Two 1 × 1 mm gold electrodes, a roughly 4 × 3 mm receiving film, 127 µm PZT and 23 µm Metglas layers, and a 1 × 0.8 mm CMOS die. The paper reports 6.2 mm³ for the assembled rat prototype, not the view bounding box.',
  '*The figure says the pads are 2 mm apart without defining its endpoints. This plate illustrates a 2 mm center-to-center interpretation, not a measured pitch. The PCB crop, component registration, storage-capacitor and interconnect shapes, and display clearances are illustrative.*',
  'Actual PCB layout, bond count and pad map, encapsulation, full external coil and EMG electrodes. Nanometre-scale metal coating is not exaggerated into a slab.',
  'The two exposed board pads face the rat sciatic nerve. EMG in the original experiment was recorded separately from muscle, not from these pads.',
  [S('Chen et al. · Fig. 4a and Fabrication of ME-BITs','https://pmc.ncbi.nlm.nih.gov/articles/PMC9213237/'),S('Published study · direct and endovascular configurations','https://doi.org/10.1038/s41551-022-00873-7')],
  [['carrier','PCB section*','*The support and its component registration are illustrative; this is not a package outline.*'],['electrodes','Two gold pads','Each square electrode exposes 1 mm². They lie on the side opposite the onboard components.'],['metglas','Magnetostrictive layer','23 µm Metglas deforms under the applied magnetic field.'],['pzt','Piezoelectric layer','127 µm PZT converts the strain into a voltage. The two mechanical layers share the roughly 4 × 3 mm film footprint.'],['asic','CMOS control die','1 × 0.8 mm die rectifies energy, receives commands and controls the output; the article does not publish its layout here.'],['store','Storage capacitor*','An external capacitor buffers the stimulation energy. *Its drawn size and location are illustrative.*'],['bond','Connection diagram*','*The visible arc locates the film-to-board connection in principle; it is not a recovered bond trajectory or wire diameter.*']]);
const infinion=rec('BTSD-ACAD-0072','infinion-network','Networked SCS · Infinion 16 distal array',
  'A single porcine network node’s lead, limited to its contact-bearing region. The same transmitter could address other nodes; they are not additional channels of this lead.',
  'The primary study connected the two end contacts. The Infinion 16 technical table lists 16 contacts, 3 mm contact length, 1 mm edge gaps and a 1.3 mm shaft. That gives a 4 mm pitch and 63 mm from the first distal edge to the last proximal edge.',
  '*This plate follows the named lead’s manufacturer specification (platinum-iridium, 1.3 mm), not the study’s discrepant material/diameter wording (steel, 1.33 mm). Warm and neutral bands distinguish connectivity, not a difference in contact alloy. No polarity is assigned.*',
  'Non-contact tip, shaft beyond the last contact, connector, pulse-generator enclosure and traces. The cut ends are not exposed electrode faces.',
  'The 2025 experiment used the distal contacts in the dorsal lumbar epidural space in pigs. Muscle responses were recorded by separate electrodes.',
  [S('Woods et al. · spinal-stimulation device assembly and animal experiments','https://doi.org/10.1038/s41551-025-01489-3'),S('Authors’ open preprint · Epidural spinal cord stimulation devices','https://pmc.ncbi.nlm.nih.gov/articles/PMC11469518/'),S('Boston Scientific · Infinion 16 part specifications, printed p. 6','https://www.bostonscientific.com/content/dam/elabeling/nm/92395560-02_Rev_A_Percutaneous_Leads_IFU_US_EN_s.pdf')],
  [['connected','Two connected contacts','The two end contacts were wired to this research node; no stable polarity is assumed here.'],['unused','Fourteen unconnected contacts','These other metal bands remain physical sites, but were not fourteen additional connected stimulation outputs.'],['insulation','Axial insulating gaps','Fifteen 1 mm polyurethane intervals separate the 3 mm contact bands.']]);
const stn=rec('BTSD-ACAD-0078','pvdf-stn-array','PVDF headstage · STN electrode array section',
  'An inspection section through the four separate platinum-iridium microwires for the rat STN experiment. The headstage itself and the separate MFB stereotrode are not drawn.',
  'STAR Methods identify a 2 × 2 Microprobes array, 600 µm spacing on both axes, and 75 µm electrodes. The 10 kΩ nominal impedance is not a structural dimension.',
  '*The 75 µm value is used as nominal wire diameter, not the size of an exposed tip. The 1 mm section length and coplanar cut ends are for inspection, not the electrodes’ lengths or end shapes. Row names locate a wire and do not assign a polarity or a channel.*',
  'Tip taper, exposed area, insulation thickness, return wiring, full electrode lengths, skull fixation and the PVDF/Metglas headstage.',
  'The four electrodes interface with the rat subthalamic nucleus; the two receiving films remain in the head-mounted assembly and provide opposite phases of a common output.',
  [S('Singer et al. · STAR Methods, Surgical procedures (journal PDF hosted by Rice)','https://rnel.rice.edu/pubs/Singer%20et%20al.%20-%202020%20-%20Magnetoelectric%20Materials%20for%20Miniature%2C%20Wireless%20.pdf'),S('Microprobes · catalog variations; tip size is a distinct specification','https://www.microprobes.com/products/multichannel-arrays/mea')],
  [['a1','Row A · first wire','A nominal 75 µm wire section. Its cut end is not an electrode exposure specification.'],['a2','Row A · second wire','Across the row, 600 µm separates the centerlines.'],['b1','Row B · first wire','The second row is 600 µm from the first; the black space between wires is not a carrier.'],['b2','Row B · second wire','Completes a four-electrode square. Four physical sites do not imply four independently programmable outputs.']]);
const mend=rec('BTSD-ACAD-0080','mend-cutaway','MEND · single nanodisc cutaway',
  'A sector cutaway of one representative hexagonal particle, not the injected population or a segmented microscopy volume. Different sectors are peeled away to make the shell sequence inspectable.',
  'TEM population diameters progress from 231 ± 29 nm (magnetite core) to 240 ± 42 nm (first shell) and 250 ± 41 nm (finished disc). Core thickness is 31 ± 9 nm; the paper summarizes finished thickness as 50 nm.',
  '*Mean diameters from different synthesis stages set nominal tip-to-tip outlines. Their differences are not measured local shell thicknesses. The middle-layer axial extent, uniform shell offsets and regular hexagon are illustration choices; each particle can differ substantially.*',
  'Individual grain and domain structure, surface ligands, tissue distribution and membrane contact. This is neither a local voltage map nor an axon-activation prediction.',
  'The authors studied populations distributed in targeted mouse brain tissue. There is no wired stimulating contact, electrode pitch, battery or addressable radio inside a particle.',
  [S('Kim et al. · material characterization and microscopy, Fig. 1','https://pmc.ncbi.nlm.nih.gov/articles/PMC11750723/'),S('Authors’ underlying research dataset','https://doi.org/10.6084/m9.figshare.26771680')],
  [['core','Magnetite core','Fe₃O₄, the hexagonal magnetic template. Core diameter and thickness are ensemble statistics.'],['ferrite','Cobalt ferrite shell','CoFe₂O₄ modifies the magnetic and magnetostrictive response. The cutaway follows the layer order, not an exactly measured local shell boundary.'],['titanate','Barium titanate shell','Outer piezoelectric BaTiO₃ converts strain to an electrical response. The cut faces are not real particle surfaces.']]);
export const records=Object.fromEntries([mebit,infinion,stn,mend,...systems].map(r=>[r.id,r]));

// Meshes are semantic features; moving the camera or isolating a part never
// changes their geometry, a scale readout, or their physical-site counts.
export function make(T,r){
 if(systems.some(s=>s.id===r.id))return makeSystem(T,r);
 const root=new T.Group();root.name=r.name;
 const mat=(color,metalness=.2)=>new T.MeshStandardMaterial({color,metalness,roughness:.51,side:T.DoubleSide});
 const colors={pcb:mat(0x756252),ag:mat(0xb8afa0,.46),gold:mat(0xe0bb77,.53),ceramic:mat(0xb69a70),silicon:mat(0x575551),polymer:mat(0x6d6051),probe:mat(0xd1c6b5,.5),ferrite:mat(0xa3825f),titanate:mat(0xd1bb93),core:mat(0x635b51)};
 const add=(key,name,geometry,material,x=0,y=0,z=0)=>{const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.userData.registryPart=key;mesh.position.set(x,y,z);root.add(mesh);return mesh;};
 const box=(key,name,w,h,t,mat,x,y,z)=>add(key,name,new T.BoxGeometry(w,h,t),mat,x,y,z);
 const rod=(key,name,rad,h,m,x,y,z,open=false)=>{const a=new T.CylinderGeometry(rad,rad,h,48,1,open);a.rotateX(Math.PI/2);return add(key,name,a,m,x,y,z);};
 if(r.kind===mebit.kind){
  // Tissue-facing side points +Z. Components are exposed on the reverse.
  const pcbT=.16;box('carrier','board section',4.18,4.35,pcbT,colors.pcb,0,0,0);
  for(const [i,y] of [-1,1].entries()){
   const m=add('electrodes','tissue pad '+(i+1),new T.PlaneGeometry(1,1),colors.gold,0,y,pcbT/2+.00003);
   m.userData.featureSamples=[{point:[0,0,0],size:[1,1,0]}];
  }
  const layerY=.55,z=-pcbT/2;
  box('metglas','strain layer',4,3,.023,colors.ag,0,layerY,z-.023/2);
  box('pzt','piezoelectric layer',4,3,.127,colors.ceramic,0,layerY,z-.023-.127/2);
  box('asic','control die',1,.8,.16,colors.silicon,-.55,-1.52,z-.08);
  box('store','capacitor body',.82,.56,.34,colors.ceramic,.85,-1.52,z-.17);
  for(const dx of [-.36,.36])box('store','capacitor termination',.1,.562,.342,colors.ag,.85+dx,-1.52,z-.17);
  const curve=new T.CatmullRomCurve3([new T.Vector3(1.64,-.76,z-.15),new T.Vector3(1.68,-.94,z-.33),new T.Vector3(1.68,-1.11,z-.27),new T.Vector3(1.67,-1.29,z)]);
  add('bond','schematic film bond',new T.TubeGeometry(curve,20,.017,8,false),colors.gold);
 }else if(r.kind===infinion.kind){
  // No face discs at our artificial cross-section endpoints. A 63 mm span
  // rather than a 64 mm 16*pitch estimate; no invented tip or tail length.
  for(let i=0;i<16;i++){const connected=i<2,k=connected?'connected':'unused';
   rod(k,'lead electrode '+(i+1),.65,3,connected?colors.gold:colors.probe,0,0,-30+i*4,true);
   if(i<15)rod('insulation','insulating interval '+(i+1),.65,1,colors.polymer,0,0,-28+i*4,true);
  }
 }else if(r.kind===stn.kind){
  [['a1',-.30,-.30],['a2',.30,-.30],['b1',-.30,.30],['b2',.30,.30]].forEach(([k,x,y])=>rod(k,k+' wire section',.075/2,1,colors.probe,x,y,0));
 }else if(r.kind===mend.kind){
  const nm=1e-6;
  function plate(k,name,start,end,R,inner,t,z,m){
   // The outline is a true regular hexagon from end to end through selected
   // vertices. Crown walls and lids are split so isolation shows hollow shells.
   const ring=(rad,i)=>[rad*nm*Math.cos(i*Math.PI/3),rad*nm*Math.sin(i*Math.PI/3)];
   const outer=Array.from({length:end-start+1},(_,j)=>ring(R,start+j));let path;
   if(inner===0 && end-start===6) path=outer.slice(0,-1);
   else if(inner===0)path=[[0,0],...outer];
   else path=[...outer,...Array.from({length:end-start+1},(_,j)=>ring(inner,end-j))];
   // Build in unit-nm, then scale the geometry to mm (triangulation tolerances).
   const shape=new T.Shape();path.forEach(([x,y],i)=>shape[i?'lineTo':'moveTo'](x/nm,y/nm));shape.closePath();
   const geo=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:1});geo.scale(nm,nm,nm);
   return add(k,name,geo,m,0,0,z*nm);
  }
  plate('core','magnetite core',0,6,115.5,0,31,-15.5,colors.core);
  function shell(k,R,inner,t,tin,first,last,m){const cap=(t-tin)/2;
    plate(k,k+' lower lid',first,last,R,0,cap,-t/2,m);
    plate(k,k+' wall',first,last,R,inner,tin,-tin/2,m);
    plate(k,k+' upper lid',first,last,R,0,cap,tin/2,m);
  }
  shell('ferrite',120,115.5,40,31,0,5,colors.ferrite);
  shell('titanate',125,120,50,40,0,4,colors.titanate);
 }else throw new Error('Unknown research implant plate: '+r.kind);
 return root;
}
