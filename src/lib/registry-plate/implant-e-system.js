// Multi-component plates: *spaces between subassemblies are not anatomical*.
// Each actual source dimension is millimetres; see the variant-specific notes.
const S=(label,url)=>({label,url});
export const systems=[
 {id:'BTSD-FDA-0008',kind:'sentiva-302',extra:true,name:'SenTiva M1000 · generator and 302-20 interface',
  scope:'Same-scale comparison of the generator and the distal 2 mm lead configuration only. The two subassemblies are displayed side by side, not in their implanted positions.',
  documented:'M1000 nominal envelope 45 × 32 × 6.9 mm. The selected 302-20 has a 2 mm inner helical diameter, two stimulation contacts and a passive anchor tether; manufacturer lead table gives 8 mm center spacing. The separate complete lead is 43 cm, not the axial length shown.',
  assumptions:'*The generator silhouette and header outline approximate the manufacturer photo, not CAD. Helix turn count, pitch within each helix, silicone and metal widths, and exposed arcs are illustrative. The 2 mm lumen is a lead specification, not a measured nerve.*',
  omitted:'Internal electronics, actual connector bore/setscrew, complete lead cable, branching/interconnect paths, sutures, external programming system and body-scale placement.',
  placement:'Generator in the chest, with the two electrode helices at the left cervical vagus nerve. The third helix is an anchor, not a stimulation contact or a heart-rate recording site.',
  sources:[S('LivaNova · SenTiva M1000 physical characteristics and lead compatibility','https://www.livanova.com/getcontentasset/0dbf2b2e-59cb-4547-a376-db811aa11225/dfc3d011-8f63-43f6-9ed8-4b444333a1d0/tis-sentiva-spec-sheet.pdf'),S('FDA · Model 302 lead, p. 3','https://www.accessdata.fda.gov/cdrh_docs/pdf/P970003S207B.pdf'),S('LivaNova physician manual · lead physical characteristics, Table 20','https://www.livanova.co.jp/info/wp-content/uploads/2025/06/695d7c506ef0d663c4fcb527852fec7e.pdf'),S('Cyberonics model 302 · technical lead illustration (BfArM archive)','https://www.bfarm.de/SharedDocs/Kundeninfos/EN/01/2007/04586-07_kundeninfo_en.pdf?__blob=publicationFile')],
  parts:[['case','Titanium generator case','Hermetic case enclosing control, battery and sensing circuitry. The outline is approximate; the nominal envelope is for the entire generator, including its header.'],['header','Polyurethane header','Holds the lead connector. The real M1000 has one nominal 3.2 mm lead receptacle; the connector bore and setscrew are not modeled.'],['cuffs','Silicone helix carriers','Two silicone carriers support the tissue-facing electrode ribbons.'],['negative','Negative helical contact','One of two stimulating contacts on the Model 302. Its inner diameter follows the selected 2 mm version.'],['positive','Positive helical contact','Second contact of the bipolar nerve interface; its return path is not the separate anchoring tether.'],['anchor','Non-active anchor tether','Silicone support only. It is physically present alongside the two electrode helices and must not be counted as a third electrical site.']]},
 {id:'BTSD-ACAD-0079',kind:'pzt-mfb',extra:true,name:'Implanted PZT stimulator · resonant pair and bipolar stereotrode',
  scope:'A same-scale component plate for the 2020 fully implanted rat MFB experiment. It separates the two receivers to show their unequal lengths, rather than trying to fit a speculative case to a volume.',
  documented:'Two PZT/Metglas receivers: 4.3 × 2 mm and 5.4 × 2 mm. The specified bipolar PtIr stereotrode is 9 mm long (nominal 10 kΩ at 1 kHz). The two resonances produce phases of a single output, not two channels.',
  assumptions:'*The films are separated for inspection; their thickness partition, the stereotrode wire diameters, alignment and pitch are illustrative. The two wires are separated in the plate to distinguish the poles, not to claim an exposed-tip silhouette or separation.*',
  omitted:'Housing, magnet, direct-soldered components, encapsulation and internal wiring. The nominal 175 mm³ total assembly is not the product of a fitted bounding box.',
  placement:'In the freely moving rat preparation the electronics were at the skull under closed skin; the bipolar stereotrode reached the medial forebrain bundle. This is not the related skull-mounted PVDF/STN preparation.',
  sources:[S('Singer et al. · Fig. 5, Table 1 and STAR Methods; journal PDF','https://rnel.rice.edu/pubs/Singer%20et%20al.%20-%202020%20-%20Magnetoelectric%20Materials%20for%20Miniature%2C%20Wireless%20.pdf'),S('Published study · open article and figures','https://pmc.ncbi.nlm.nih.gov/articles/PMC7818389/')],
  parts:[['short','4.3 mm receiver','At 2 mm width this shorter resonant receiver forms one of the two complementary branches. The plate does not assign an electrode polarity from length alone.'],['long','5.4 mm receiver','The longer receiver has the same 2 mm width but a different resonance. These are acoustic resonances of the magnetically driven laminate, not neural pulse rates.'],['metal','Magnetostrictive layers','The Metglas layers strain in response to the alternating magnetic field. They are not the metal at the brain interface.'],['poles','9 mm bipolar stereotrode','Two electrical poles of one platinum-iridium stereotrode. The nominal length is sourced; transverse dimensions and contact exposure are not.']]}
];

export function makeSystem(T,r){
 const g=new T.Group();g.name=r.name;
 const material=(c,m=.20)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:.52,side:T.DoubleSide});
 const ti=material(0xbdb4a4,.44),header=material(0xcab89a),elast=material(0x9c8b72),metal=material(0xe0c49b,.49),pzt=material(0xb89b76),glas=material(0x7b7369,.45);
 function A(k,name,geo,mat,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.name=name;m.userData.registryPart=k;m.position.set(x,y,z);g.add(m);return m;}
 if(r.kind==='sentiva-302'){
  // Source-constrained envelope. Case and header occupy complementary regions
  // for contact-free surface selection; the depicted contours are not measured.
  const caseBody=new T.Shape();
  caseBody.moveTo(-22.5,2);caseBody.quadraticCurveTo(-22.5,-16,-4,-16);caseBody.lineTo(4,-16);
  caseBody.quadraticCurveTo(22.5,-16,22.5,1);caseBody.quadraticCurveTo(22.5,5,20,6.7);
  caseBody.bezierCurveTo(12,12,0,8,-13,8.5);caseBody.lineTo(-20,8.2);caseBody.quadraticCurveTo(-22.5,6,-22.5,2);
  A('case','titanium IPG',new T.ExtrudeGeometry(caseBody,{depth:6.9,bevelEnabled:false,curveSegments:24}),ti,0,0,-3.45);
  const h=new T.Shape();h.moveTo(-20,8.2);h.lineTo(-13,8.5);h.bezierCurveTo(0,8,12,12,20,6.7);
  h.quadraticCurveTo(18.4,13,11,14);h.lineTo(-11,16);h.lineTo(-18.5,16);h.quadraticCurveTo(-20,13,-20,8.2);
  A('header','polyurethane component envelope',new T.ExtrudeGeometry(h,{depth:5.8,bevelEnabled:false,curveSegments:24}),header,0,0,-2.9);
  // Helices are true ribbons, not painted rings. Distal interface is laid out
  // along +Y beside the IPG. 2 mm bore, 8 mm centers are the dimensional anchors.
  const helixX=28;
  function ribbon(k,name,center,ri,ro,w,ang,pitch,m){
   const n=120, pos=[],nrm=[],ix=[];
   const make=(p,x,y,z)=>{p.push(x,y,z);};
   for(let i=0;i<=n;i++){const a=(i/n-.5)*ang, cy=center+pitch*a/(2*Math.PI);
    for(const [R,dy] of [[ri,-w/2],[ro,-w/2],[ro,w/2],[ri,w/2]])make(pos,helixX+R*Math.cos(a),cy+dy,R*Math.sin(a));}
   for(let i=0;i<n;i++)for(let j=0;j<4;j++){const a=4*i+j,b=4*i+(j+1)%4,c=a+4,d=b+4;ix.push(a,b,d,a,d,c);}
   ix.push(0,2,1,0,3,2,4*n,4*n+1,4*n+2,4*n,4*n+2,4*n+3);
   const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));geom.setIndex(ix);geom.computeVertexNormals();return A(k,name,geom,m);
  }
  // Source figure: negative -> positive -> passive anchor in longitudinal order.
  for(const [center,id] of [[8,'negative'],[0,'positive'],[-8,'anchor']]){
   const support=id==='anchor'?'anchor':'cuffs';
   ribbon(support,id+' silicone',center,id==='anchor'?1:1.016,1.195,1.28,2*Math.PI*1.20,2.45,elast);
   if(id!=='anchor')ribbon(id,id+' platinum ribbon',center,1,1.015,.68,2*Math.PI*.96,2.45,metal);
  }
 }else if(r.kind==='pzt-mfb'){
  // Receiver stack thickness and spatial arrangement are documentary diagrams,
  // not derived from the assembly volume or from the other PVDF experiment.
  for(const [k,len,x] of [['short',4.3,-1.45],['long',5.4,1.45]]){
   A(k,k+' PZT laminate',new T.BoxGeometry(2,len,.07),pzt,x,.0,.035);
   A('metal',k+' Metglas laminate',new T.BoxGeometry(2,len,.025),glas,x,0,-.0125);
  }
  for(const [i,x] of [3.25,3.45].entries()){
   A('poles','stereotrode pole '+(i+1),new T.CylinderGeometry(.057,.057,9,32),metal,x,0,0);
  }
 }else throw Error('Unknown multi-assembly plate');
 return g;
}
