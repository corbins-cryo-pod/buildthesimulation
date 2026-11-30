// Configuration-specific, source-bounded assemblies. All coordinates are mm.
// These are authored technical reconstructions, not patient MRI or vendor CAD.
const ref = (label,url)=>({label,url});
const TUM='BTSD-IMBCI-0013', MSE='BTSD-PNI-0009-02',WELL='BTSD-IMBCI-00SCBH-01';
export const records={
 [TUM]:{id:TUM,kind:'tum-four-ua',extra:true,name:'TUM grasp-network BCI · four-array assembly',
  scope:'Four 8 × 8 arrays, every shank and recording tip, four illustrative lead envelopes, and the common percutaneous port. Unfolded bench arrangement, not cortical coordinates.',
  documented:'Wagner 2026: four arrays of 64 silicon needles, 1.5 mm long, with iridium oxide and fine braided conductors terminating in one titanium pedestal. The Blackrock Utah family lists 400 µm pitch.',
  assumptions:'*The 400 µm family pitch, 3.2 mm carrier width and 256-channel CerePort envelope (19 mm flange, 10.7 mm neck, 16.5 mm height) are reference geometry, not measurements of the MM hardware. Carrier thickness, pin taper, exposed tip length, lead arcs and port recess are schematic.*',
  omitted:'No guessed patient-specific spacing, lead trajectory, exposed tip area, conductor pin map, hidden PCB routing or external electronics. Orbit, isolate and zoom a tip to inspect the array at its own scale.',
  placement:'In case MM the four implants sampled the left dorsal premotor, primary motor hand and posterior parietal grasp network. In this inspection pose the recording tips point out toward the viewer, not along a patient-coordinate axis.',
  sources:[ref('Wagner et al. · participant MM, array hardware and Figs. 1–2','https://doi.org/10.1227/ons.0000000000002067'),ref('TUM · participant-specific anatomy and decoder','https://www.tum.de/en/news-and-events/all-news/press-releases/details/controlling-movements-with-the-mind'),ref('Blackrock · Utah family pitch and 256-port reference envelope','https://blackrockneurotech.com/products/utah-array/')],
  parts:[['carriers','Four array bases','Four separate silicon carriers support 8 rows × 8 columns each. Their display positions do not locate individual cortical areas.'],['shanks','256 penetrating shanks','Each silicon shank is 1.5 mm from its carrier to the apex. The taper is reconstructed.'],['tips','256 IrOx tips','Separate recording interfaces near cortical neurons. Tip coating extent is illustrated, not a measured exposed area.'],['leads','Four lead bundles','One depicted bundle connects each carrier to the common port. Curves communicate connectivity only, not the surgical routing.'],['port','Titanium pedestal','Percutaneous interface links the implant to an external headstage. The overall envelope is a same-family reference.'],['socket','Headstage interface','The external mating surface is represented without inventing a contact-by-contact pinout.']]},
 [MSE]:{id:MSE,kind:'mse-eight',extra:true,name:'MacEwan macro-sieve · nine transit zones',
  scope:'Full eight-site topology, holed wafer, annular microboard and two 3 mm guidance sleeves in cutaway. The transparent windows through the wafer are axon transit zones, not electrodes.',
  documented:'The 2 mm porous zone contains one ≈0.6 mm central hole and eight peripheral openings. Four curved and four straight sites surround them. PCB inner/outer diameters 3.2/5.2 mm. Each nerve conduit is 3 mm long with 2/3.2 mm inside/outside diameter.',
  assumptions:'*Relative azimuth, peripheral pore outlines, dielectric and board thickness, individual trace paths, contact aspect ratios and render colors are reconstructions. Foil layouts approximate the reported projected areas (inner 0.033, outer 0.024 mm²); they are not recovered mask artwork.*',
  omitted:'Final elastomer potting, epoxy fillets, welded bond geometry, wires and distant external connector. Schematic conduit cutaways reveal the porous wafer; these windows are not surgical cuts.',
  placement:'The sieve divides two aligned silicone guide tubes between cut ends of the rat sciatic nerve. Regenerating axons cross openings in the plane; stimulation is through bordering metal sites, not through the holes themselves.',
  sources:[ref('MacEwan et al. · figures 1–3 and fabrication/results','https://www.frontiersin.org/journals/neuroscience/articles/10.3389/fnins.2016.00557/full'),ref('Washington University · study provenance and device summary','https://profiles.wustl.edu/en/publications/regenerated-sciatic-nerve-axons-stimulated-through-a-chronically-/')],
  parts:[['wafer','Nine-window wafer','One central and eight peripheral openings allow tissue passage. The surrounding polyimide is insulating.'],['inner','Four curved sites','Curved platinum–iridium sites border sectors of the central opening. Approximate projected area 0.033 mm² per site.'],['outer','Four spoke sites','Straight contacts alternate around the outer openings. Approximate area 0.024 mm² per site.'],['traces','Eight trace paths','Conductive paths to peripheral bonding pads. Shape and registration are illustrative, not a netlist.'],['board','Annular interconnect board','The board around the wafer distributes the eight contacts to external leads.'],['sleeves','Nerve guidance sleeves','Two hollow silicone conduits guide axons into and out of the wafer. Part of each wall is removed for inspection.']]},
 [WELL]:{id:WELL,kind:'optical-wells',extra:true,name:'Science optical scaffold · die to single well',
  scope:'Full 7 mm window and 5 mm die with a pitch-matched overview surface. A central cluster of 37 wells has real inspectable inner walls; example somata and neurites are explanatory, not an image of an implanted graft.',
  documented:'Brown et al. (2024 preprint): 5 × 5 mm fused-silica die, 7 mm coverslip, hexagonal lattice at 15 µm pitch; circular 10 µm well interiors, 15 µm deep. Approximately 118,000 wells, not electrical contacts.',
  assumptions:'*The 4.8 mm active-field boundary, glass thicknesses, representative cell bodies, neurite paths, and their positions are illustrative. The overview uses a periodic aperture texture; exact experimental well coordinates and occupancy are not recoverable.*',
  omitted:'Independent microLEDs, electrical electrodes and their fields: none were present in this optical experiment. Sparse cells are an interpretive example, not an occupancy measurement. No modeled light dose, membrane voltage or individual synapse.',
  placement:'The well openings face mouse somatosensory cortex; light and fluorescence pass through the glass on the other side. The plate faces the observer for inspection. Select “Resolved well walls” and zoom to one feature to see the 15 µm depth.',
  sources:[ref('Brown et al. · 2024 microwell preprint, Fig. 1 and optical methods','https://doi.org/10.1101/2024.11.22.624907'),ref('Science Corporation · author manuscript, Fig. 1','https://science.xyz/papers/science-biohybrid-microwell-manuscript.pdf')],
  parts:[['window','Glass window','The transparent 7 mm disc gives external optical access. There is no embedded stimulation LED in this proof of concept.'],['die','Fused-silica die','Five-millimeter square die carries the microwells on the brain-facing side.'],['field','Microwell field','Lattice openings at 15 µm pitch resolve as you zoom. The overview is a texture, not a map of counted surviving neurons.'],['walls','Resolved well walls','37 central wells have true cylindrical sidewalls: 10 µm inner diameter and 15 µm depth. Single-feature zoom resolves the bore.'],['cells','Example graft cells','Five illustrative somata, not a reconstructed sample; source occupancy varied by animal.'],['neurites','Example neurites','Schematic paths extend toward host tissue. They do not show exact connectivity, activation or an electrical field.']]},
 'BTSD-PNI-0001':{id:'BTSD-PNI-0001',kind:'naples-spiral',extra:true,name:'Naples self-sizing spiral · original monopolar example',
  scope:'Original self-curling cuff and one foil contact. A historical one-contact construction example, not the four-contact human sensory variant.',
  documented:'Naples 1988 figure 2b: about 20 mm long, 4 mm inside diameter and 0.3 mm wrap thickness; fabrication example: one 4 mm², 25 µm-thick platinum foil blank in bonded silicone, wired to an insulated lead.',
  assumptions:'*A 1.7-turn inspection pose lies within the published typical 1.5–2 turns. Individual layer widths, foil shape and position, exposed tissue-facing aperture and short lead route are reconstructed. A 4 mm² foil blank does not establish its exposed area.*',
  omitted:'The terminal connector, core filament, distant return, exact insulation window and full clinical wiring. There is no calibrated field or imposed nerve deformation.',
  placement:'The lumen surrounds a peripheral nerve; the contact faces inward toward epineurium. Adhesion between dissimilar resting-length layers makes the wrap curl without a rigid closure.',
  sources:[ref('Naples et al. (1988) · Figs. 2b–3 and the platinum-button construction','https://www.ece.uvic.ca/~bctill/papers/neurimp/Naples_etal_1988_00008670.pdf'),ref('Christie et al. · later human spiral configurations, not the same contact map','https://link.springer.com/article/10.1186/s12984-017-0285-3')],
  parts:[['innerWrap','Inner silicone sheet','Shorter resting-length layer on the lumen side; its cut window allows nerve-facing contact.'],['outerWrap','Outer silicone sheet','Bonding the two sheets causes self-curling as the strain relaxes.'],['foil','Single foil contact','Monopolar 4 mm² platinum blank; the illustrated circular shape and exposure are not specified by the measurement.'],['bundle','Lead stub','Insulated connection to the foil. Full lead pose and return geometry are unknown.']]},
 'BTSD-PNI-0003':{id:'BTSD-PNI-0003',kind:'tan-spiral',extra:true,name:'CWRU radial sensory cuff · four inner contacts',
  scope:'Four-contact sensory deployment in Tan 2015 subject 1. The lumen and distinct contacts are shown; the axial model is an illustrative crop, not the measured total cuff length.',
  documented:'4 mm nominal cuff diameter and four stimulation contacts around the radial nerve. The clinical design family uses a self-curling sheath with two turns and roughly even angular contact distribution.',
  assumptions:'*The 6 mm axial crop, 0.23 mm wrap, individual contact apertures, phase around the lumen and wire paths are schematic. This 6 mm depiction does not establish the length of the implanted radial cuff.*',
  omitted:'Exact radial-arm pose, contact area/material, undisclosed routing, complete leads, external stimulation equipment and subject-specific field distribution.',
  placement:'Tan’s subject 1 had this spiral around the radial nerve in the mid-forearm. The other two implants, on the median and ulnar nerves, were eight-contact flat cuffs.',
  sources:[ref('Tan et al. · implant details and radial cuff case, Fig. 5 impedance','https://pmc.ncbi.nlm.nih.gov/articles/PMC5517311/'),ref('Christie et al. · two-turn sheath and circumferential contacts','https://link.springer.com/article/10.1186/s12984-017-0285-3')],
  parts:[['radialWrap','Self-curling sheath','Two overlapping turns permit a circular cross-section with a self-sizing circumference.'],['radialSites','Four inward contacts','Four separate stimulation locations around the nerve; physical spacing is schematic.'],['radialLead','Lead stub','Illustrative common lead envelope and short insulated continuations, not a reconstructed clinical pin map.']]},
 'BTSD-PNI-0009-01':{id:'BTSD-PNI-0009-01',kind:'mixed-sieve',extra:true,name:'Veith mixed-porosity sieve · 84 patterned sites',
  scope:'Face-on reconstruction of the reorganized 84-site mixed-porosity mesh in Veith Figure 3. The source electrode layout and two pore sizes inform the plate; this is not the failed earlier 100-site square mesh.',
  documented:'84 fabricated gold sites, four 280 µm clearance holes and an array of 80 µm circular pores. Gold interconnects lie between insulating SU-8 layers; published total thickness 0.8–1 µm, conduit lumen 1.5 mm.',
  assumptions:'*The 84-site pattern is reconstructed from Figure 3A using bilateral symmetry at the figure arrows. About 100 µm lattice spacing, pad size, mesh margin and small-pore positions are figure-based estimates. Mesh thickness is displayed at the midpoint, 0.9 µm. The clipped sleeve lengths are illustrative.*',
  omitted:'No electrical cable, netlist, contact impedance, sensitivity or output yield is inferred. Gold routes are not drawn as a validated wiring diagram. Growth-factor groups and the separate CMAP assay are not implanted electronics.',
  placement:'The sieve lay transverse to the severed rat sciatic nerve, between silicone guides. Openings allow regenerating neural and vascular tissue to cross. Functional recovery was assessed using separate assay electrodes.',
  sources:[ref('Veith et al. · mixed-porosity design and original Figure 3','https://pmc.ncbi.nlm.nih.gov/articles/PMC9939235/#F3'),ref('Veith et al. · primary study abstract and authors','https://pubmed.ncbi.nlm.nih.gov/34147716/')],
  parts:[['mesh','Mixed-pore membrane','Four large and many small open passages. The 0.9 µm membrane is held flat here to reveal its pattern, not its post-implant deformation.'],['gold','84 patterned contacts','84 gold faces, reconstructed as an inspection grid rather than assigned acquisition channels. The apertures are open spaces between the contacts.'],['ends','Conduit sections','Short 1.5 mm-lumen cutaways on either side locate the mesh in its nerve gap; their illustrated lengths are not measured procedure dimensions.']]},
 'BTSD-PNI-0010':{id:'BTSD-PNI-0010',kind:'rpni-lead',extra:true,name:'RPNI · one graft and a bipolar contact pair',
  scope:'Single-graft relationship model with two separately indexed lead contacts. This is the published 2022 P1 contact example, not a patient-specific reconstruction or the entire eight-channel study montage.',
  documented:'The representative indwelling bipolar electrode in figure 2A has two 5 mm contact surfaces and a 10 mm edge-to-edge gap; full lead length is 30.5 cm. In the recording studies grafts provide muscle EMG rather than a direct intraneural spike recording.',
  assumptions:'*Straightened contact segment, conductor diameter, tissue shapes, muscle-fiber paths and nerve branching are illustrative. Colored highlights mark the two length-defined exposures; they do not establish the true electrochemical area or polarity for all tasks.*',
  omitted:'Most of the 30.5 cm lead, percutaneous connector, other grafts and intact-muscle channels, external stimulator/recorder, histological distributions and patient-specific electrical fields.',
  placement:'A residual peripheral nerve reinnervates an autologous muscle graft. The two contacts lie in graft muscle, not inside individual nerve fascicles. Separate recording and sensory-stimulation studies addressed different questions.',
  sources:[ref('RPNI sensory study · Fig. 2A, example P1 bipolar lead','https://pmc.ncbi.nlm.nih.gov/articles/PMC9133017/'),ref('Vu et al. · indwelling bipolar recording from RPNIs and residual muscles','https://pmc.ncbi.nlm.nih.gov/articles/PMC8082695/'),ref('Vu et al. · long-term EMG prosthesis-control follow-up','https://pmc.ncbi.nlm.nih.gov/articles/PMC10126717/')],
  parts:[['graft','Reinnervated muscle graft','Living tissue amplifies efferent nerve activity into muscle action potentials. Its outline is schematic and translucent for inspection.'],['nerve','Residual nerve and branches','Donor axons approach and grow within the graft; representative branches do not map actual fibers or motor units.'],['fibres','Illustrative muscle fibers','The local muscle is the signal source. Fiber count, positions and shapes are not histology.'],['pair','Two 5 mm contact surfaces','This illustrated example has a 10 mm gap edge to edge, not a 10 mm center spacing. Two contacts yield a bipolar signal, not two independent channels.'],['jacket','Insulated lead segment','Short straightened display segment of an otherwise flexible lead; the external cable and connector are not shown.']]},
};
const TAU=Math.PI*2;
const polar=(R,a)=>[R*Math.cos(a),R*Math.sin(a)];
function kit(T,r){
 const root=new T.Group();root.name=r.name;
 const palette={silicon:0x5f5b55,oxide:0xc7af86,lead:0xb59d78,metal:0xadaba0,brass:0xc4a978,dark:0x514d45,poly:0xa88855,board:0x7c715d,platinum:0xd3c9b7,sleeve:0xddcdb2};
 const mats={};const color=k=>mats[k]??=new T.MeshStandardMaterial({color:palette[k],metalness:['metal','oxide','platinum','brass','lead'].includes(k)?.42:.1,roughness:.56,side:T.DoubleSide,...(k==='sleeve'?{transparent:true,opacity:.31,depthWrite:false}:{})});
 const add=(part,geometry,mat,x=0,y=0,z=0)=>{const m=new T.Mesh(geometry,color(mat));m.name=part;m.userData.registryPart=part;m.position.set(x,y,z);root.add(m);return m;};
 const cylinder=(r1,r0,h,n=48)=>{const g=new T.CylinderGeometry(r1,r0,h,n);g.rotateX(Math.PI/2);return g;};
 const solid=(shape,h)=>new T.ExtrudeGeometry(shape,{depth:h,curveSegments:28,bevelEnabled:false});
 const ring=(r0,r1,start=0,span=TAU)=>{const p=new T.Shape();p.absarc(0,0,r1,start,start+span,false);
   if(span>=TAU-.0001){const hole=new T.Path();hole.absarc(0,0,r0,0,TAU,true);p.holes.push(hole);}
   else {p.lineTo(...polar(r0,start+span));p.absarc(0,0,r0,start+span,start,true);p.closePath();}return p;};
 return {root,color,add,cylinder,solid,ring};
}
function tum(T,r){
 const {root,add,cylinder,solid,ring}=kit(T,r);
 // Four benchtop exploded positions, purposefully not a reconstruction of MM's cortex.
 const xy=[[-17,-12],[-23,-5],[-23,3],[-17,10]], port=[1.8,0];
 const base=new T.BoxGeometry(3.2,3.2,.29);
 // A two-segment shaft approximates the taper. Local front is +z and the
 // carrier-to-apex length is exactly 1.5; exposed length is not calibrated.
 const shaft=cylinder(.023,.047,1.36,6),tip=cylinder(.001,.023,.14,6);
 xy.forEach(([x,y],a)=>{
   let m=add('carriers',base,'silicon',x,y,-.145);m.userData.arrayOrdinal=a+1;
   for(let row=0;row<8;row++)for(let col=0;col<8;col++){
    const X=x+(col-3.5)*.4,Y=y+(row-3.5)*.4;
    const sh=add('shanks',shaft,'silicon',X,Y,.68),ct=add('tips',tip,'oxide',X,Y,1.43);
    // Ordinal is purely geometric, not a wiring identity.
    for(const e of [sh,ct]){e.userData.arrayOrdinal=a+1;e.userData.row=row;e.userData.col=col;}
   }
   const V=(x,y,z)=>new T.Vector3(x,y,z);
   const start=V(x+1.55,y,-.17),end=V(port[0]-6.8, (a-1.5)*.62,-.24);
   const curve=new T.CatmullRomCurve3([start,V(x+3.0,y,-.27),V((x-5)/2,y*.58-.6,-.67),end]);
   add('leads',new T.TubeGeometry(curve,26,.15,8,false),'lead');
 });
 // Unresolved MM pedestal dimensions: family-reference envelope, no socket pins invented.
 const [x,y]=port,flangeH=1.2,bodyH=15.3;
 add('port',cylinder(9.5,9.5,flangeH,72),'metal',x,y,-.76+flangeH/2);
 add('port',cylinder(5.35,5.35,bodyH,64),'metal',x,y,-.76+flangeH+bodyH/2);
 const z=-.76+16.5;
 add('socket',solid(ring(4.28,5.10),.09),'brass',x,y,z);
 add('socket',cylinder(4.25,4.25,.035,56),'dark',x,y,z+.018);
 return root;
}
function mse(T,r){
 const {root,add,solid,ring}=kit(T,r),R=.30,z=.016;
 const die=new T.Shape();die.absarc(0,0,1.78,0,TAU,false);
 const center=new T.Path();center.absarc(0,0,R,0,TAU,true);die.holes.push(center);
 for(let i=0;i<8;i++){
  // Four-sided window within the published 2 mm porous disk. Area ≈0.286 mm².
  const theta=(i+.5)*TAU/8,a=21.4*Math.PI/180,h=new T.Path();
  const pts=[polar(.37,theta-a),polar(.37,theta+a),polar(.991,theta+a),polar(.991,theta-a)];
  h.moveTo(...pts[0]);pts.slice(1).forEach(p=>h.lineTo(...p));h.closePath();die.holes.push(h);
 }
 add('wafer',solid(die,z*2),'poly',0,0,-z);
 const outerSite=new T.BoxGeometry(.48,.05,.003),pad=new T.BoxGeometry(.15,.09,.002);
 for(let i=0;i<8;i++){
  const a=i*TAU/8;
  if(!(i%2)){
   add('inner',solid(ring(.305,.38,a+.08,1.28),.003),'platinum',0,0,z);
   const [x,y]=polar(.71,a);add('outer',outerSite,'platinum',x,y,z+.0015).rotation.z=a;
  }
  const aStart=i%2?.38:.97,rad1=1.72,radMid=(aStart+rad1)/2;
  const tr=add('traces',new T.BoxGeometry(rad1-aStart,.014,.0008),'brass',...polar(radMid,a),z+.0006);tr.rotation.z=a;
  const bond=add('traces',pad,'brass',...polar(1.70,a),z+.001);bond.rotation.z=a;
 }
 add('board',solid(ring(1.6,2.6),.18),'board',0,0,-.20);
 // Opposite stumps enter separate 3-mm sleeves. Shared cutaway shows inside clearly.
 const cut=solid(ring(1,1.6,-.08*Math.PI,1.12*Math.PI),3);
 add('sleeves',cut,'sleeve',0,0,z+.003);add('sleeves',cut,'sleeve',0,0,-3-z);
 return root;
}
export function make(T,record){
 if(record.id===TUM)return tum(T,record);
 if(record.id===MSE)return mse(T,record);
 if(record.id===WELL)return microwells(T,record);
 if(record.id==='BTSD-PNI-0010')return rpni(T,record);
 if(record.id==='BTSD-PNI-0009-01')return mixedSieve(T,record);
 if(record.id==='BTSD-PNI-0001'||record.id==='BTSD-PNI-0003')return spiral(T,record);
 throw new Error('No matched implant-c construction: '+record.id);
}
function microwells(T,r){
 const {root,add,cylinder}=kit(T,r),pitch=.015,unitY=Math.sqrt(3)*pitch,openR=.005,depth=.015,fieldW=4.8;
 const glass=(alpha,color)=>new T.MeshStandardMaterial({color,transparent:true,opacity:alpha,roughness:.25,metalness:.06,side:T.DoubleSide,depthWrite:false});
 const object=(part,geo,mat)=>{const m=new T.Mesh(geo,mat);m.name=part;m.userData.registryPart=part;root.add(m);return m;};
 // Layer thicknesses for display only. Source specifies lateral envelopes.
 object('window',cylinder(3.5,3.5,.17,96),glass(.36,0xdacdb8)).position.z=-.275;
 object('die',new T.BoxGeometry(5,5,.19),glass(.42,0xcbbf9f)).position.z=-.095;
 // One repeat holds exactly two apertures at the documented pitch. Real-time
 // mipmaps and 37 matching 3D cylinders keep the full die inspectable on mobile
 // without sending ~120,000 high-segment cylinders to the GPU.
 const n=96,h=166,rgba=new Uint8Array(n*h*4);
 const wrap=a=>a-Math.floor(a+.5);
 for(let y=0;y<h;y++)for(let x=0;x<n;x++){
  const u=(x+.5)/n,v=(y+.5)/h;
  const d=Math.min(Math.hypot(wrap(u)*pitch,wrap(v)*unitY),Math.hypot(wrap(u-.5)*pitch,wrap(v-.5)*unitY));
  const ramp=Math.max(0,Math.min(1,(d-openR)/(.5*pitch/n)+.5)),k=(y*n+x)*4;
  rgba[k]=rgba[k+1]=rgba[k+2]=Math.round(ramp*255);rgba[k+3]=255;
 }
 const aperture=new T.DataTexture(rgba,n,h,T.RGBAFormat);
 aperture.wrapS=aperture.wrapT=T.RepeatWrapping;aperture.magFilter=T.LinearFilter;aperture.minFilter=T.LinearMipmapLinearFilter;aperture.generateMipmaps=true;aperture.anisotropy=2;aperture.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xb79c72,alphaMap:aperture,alphaTest:.49,side:T.DoubleSide,roughness:.58,metalness:.08});
 const g=new T.PlaneGeometry(fieldW,fieldW),pos=g.getAttribute('position'),uv=g.getAttribute('uv');
 // Coordinates shared with the 37 resolved apertures. Bottom is glass at z=0.
 for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/pitch,pos.getY(i)/unitY);
 const top=object('field',g,mat);top.position.z=depth;top.userData.featureSamples=[{point:[.0049,.001,0],size:[.025,.025,.015]}];
 const walls=new T.CylinderGeometry(openR,openR,depth,36,1,true);walls.rotateX(Math.PI/2);
 const coords=[];
 for(let q=-3;q<=3;q++)for(let t=-3;t<=3;t++)if(Math.abs(q+t)<=3){
   const x=pitch*(q+t/2),y=unitY*t/2;const wall=add('walls',walls,'poly',x,y,depth/2);
   wall.userData.featureSamples=[{point:[openR,0,0],size:[2*openR,2*openR,depth]}];
   coords.push([x,y]);
 }
 const ball=new T.SphereGeometry(1,12,10),somaColor=new T.MeshStandardMaterial({color:0xba8c57,roughness:.6});
 for(const [seq,index] of [7,13,18,24,29].entries()){
   const [x,y]=coords[index],m=object('cells',ball,somaColor);m.position.set(x,y,depth*.66);m.scale.set(.00395,.00365,.0043);
   // Biological illustrative pose, not a construction/growth protocol.
   const d=seq*TAU/5,cs=Math.cos(d),sn=Math.sin(d),pts=[[0,0,.012],[.001*cs,.001*sn,.016],[.0023*cs,.0019*sn,.019],[.0041*cs+.0005,.0035*sn,.0225],[.006*cs,.005*sn,.026]];
   const curve=new T.CatmullRomCurve3(pts.map(([a,b,z])=>new T.Vector3(x+a,y+b,z)));
   add('neurites',new T.TubeGeometry(curve,12,.00040,5,false),'brass');
 }
 return root;
}
function spiral(T,r){
 const {root,add}=kit(T,r),one=r.id==='BTSD-PNI-0001', W=one?20:6,th=one?.30:.23,turn=one?1.7:2,start=-Math.PI*.94,ri=2;
 // True spiral cross section (not stacked closed cylinders): radius increases
 // by one laminate thickness each turn, leaving distinct leading/trailing lips.
 const radius=(a,offset=0)=>ri+(a-start)/TAU*(th+.008)+offset;
 const pos=(a,rad,z)=>[Math.cos(a)*rad,Math.sin(a)*rad,z];
 function ribbon(offset,gauge){
  const vs=[],ids=[],n=96;for(let i=0;i<=n;i++){
   const a=start+turn*TAU*i/n,R=radius(a,offset);
   vs.push(...pos(a,R,-W/2),...pos(a,R,W/2),...pos(a,R+gauge,-W/2),...pos(a,R+gauge,W/2));
   if(i<n){const j=i*4;for(const [a,b] of [[0,1],[3,2],[2,0],[1,3]])ids.push(j+a,j+b,j+b+4,j+a,j+b+4,j+a+4);}
  }
  ids.push(0,2,3,0,3,1,n*4,n*4+3,n*4+2,n*4,n*4+1,n*4+3);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ids);g.computeVertexNormals();return g;
 }
 if(one){add('innerWrap',ribbon(0,.152),'sleeve');add('outerWrap',ribbon(.152,.148),'sleeve');}
 else add('radialWrap',ribbon(0,th),'sleeve');
 const count=one?1:4, patchR=one?Math.sqrt(4/Math.PI):.43;
 for(let e=0;e<count;e++){
  const a0=start+(one?.65:.125+e/4)*TAU;const vs=[],ids=[],n=36;
  // Arc-length–axial chart mapped onto lumen; no planar disk floats in free space.
  vs.push(...pos(a0,radius(a0,-.002),0));
  for(let j=0;j<n;j++){const u=TAU*j/n, a=a0+patchR*Math.cos(u)/radius(a0);vs.push(...pos(a,radius(a,-.002),patchR*Math.sin(u)));ids.push(0,j+1,(j+1)%n+1);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vs,3));g.setIndex(ids);g.computeVertexNormals();
  const patch=add(one?'foil':'radialSites',g,'platinum');patch.userData.featureSamples=[{point:pos(a0,radius(a0,-.002),0),size:[2*patchR,2*patchR,2*patchR]}];
 }
 const cable=one?'bundle':'radialLead',v=(x,y,z)=>new T.Vector3(x,y,z), edge=start+turn*TAU,R=radius(edge,th*.6),X=R*Math.cos(edge),Y=R*Math.sin(edge);
 const path=new T.CatmullRomCurve3([v(X,Y,W*.06),v(X*1.12,Y*1.12,W*.2),v(X*1.08+.55,Y*1.12+.15,W*.44),v(X*1.08+.7,Y*1.12+.42,W*.62)]);
 add(cable,new T.TubeGeometry(path,28,one?.16:.15,8,false),'lead');
 return root;
}
function mixedSieve(T,r){
 const {root,add,solid,ring}=kit(T,r),large=[],small=[];
 const sheet=new T.Shape();sheet.absarc(0,0,.86,0,TAU,false);
 function hole(x,y,R){const p=new T.Path();p.absarc(x,y,R,0,TAU,true);sheet.holes.push(p);}
 for(const x of [-.25,.25])for(const y of [-.25,.25]){hole(x,y,.14);large.push([x,y]);}
 const pitch=.1;
 for(let row=-7;row<=7;row++)for(let col=-7;col<=7;col++){
  const x=col*pitch,y=row*pitch;
  if(Math.hypot(x,y)>.737||large.some(([a,b])=>Math.hypot(x-a,y-b)<.185))continue;
  hole(x,y,.04);small.push([x,y]);
 }
 const membrane=add('mesh',solid(sheet,.0009),'poly',0,0,-.00045);
 membrane.userData.featureSamples=[{point:[0,.04,.0009],size:[.16,.16,.001]},{point:[.25,.39,.0009],size:[.35,.35,.001]}];
 // Reported 84 sites. Rows/columns are derived from Fig 3A, not connector IDs.
 const mask=[
  '...######...','..########..','.#...##...#.','##...##...##','##...##...##','############',
  '############','##...##...##','##...##...##','.#...##...#.','..########..','...######...',
 ];
 const pad=new T.CircleGeometry(.018,18);
 mask.forEach((line,row)=>[...line].forEach((char,col)=>{if(char==='#')add('gold',pad,'brass',(col-5.5)*pitch,(5.5-row)*pitch,.00048);}));
 const shell=solid(ring(.75,.84,-.08*Math.PI,1.12*Math.PI),.72);
 add('ends',shell,'sleeve',0,0,.001);add('ends',shell,'sleeve',0,0,-.721);
 return root;
}
function rpni(T,r){
 const {root,add}=kit(T,r),V=(x,y,z)=>new T.Vector3(x,y,z);
 const shell=add('graft',new T.SphereGeometry(1,40,22),'sleeve');shell.scale.set(15.4,5.7,3.7);
 const tube=(part,pts,radius,color,segments=24)=>add(part,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),segments,radius,8,false),color);
 tube('nerve',[[-21,-1.6,-.8],[-16.4,-1.3,-.8],[-12.1,-.45,-.4],[-7.7,-.45,-.30],[-4.1,-.05,-.20]],.75,'poly');
 for(let i=-1;i<=1;i++)tube('nerve',[[-5.5,-.15,-.31],[-2.9,i*.48,-.28],[.4,i*.94,-.53],[3.8,i*1.40,-.58],[6.3+i*.45,i*1.55,-.74]],.15,'poly');
 for(let i=0;i<7;i++){
  const y=(i-3)*1.1,z=(i%2?.74:-.96);
  tube('fibres',[[-9.5,y*.64,z*.72],[-5.1,y*.93,z],[-1.6,y,z*1.07],[3.9,y*.91,z*.89],[8.4,y*.8,z*.7],[10.7,y*.55,z*.64]],.13,'board');
 }
 // Two 5 mm sections and 10 mm edge-to-edge gap. Contacts shown in a
 // straight inspection pose along x. II applies to length, not diameter.
 const ax=(k,a,b,R,mat)=>{const len=b-a,g=new T.CylinderGeometry(R,R,len,20);g.rotateZ(Math.PI/2);return add(k,g,mat,(a+b)/2,1.07,1.2);};
 ax('pair',-10,-5,.27,'platinum');ax('pair',5,10,.27,'platinum');
 ax('jacket',-11.4,-10,.30,'dark');ax('jacket',-5,5,.30,'dark');ax('jacket',10,13,.30,'dark');
 tube('jacket',[[13,1.07,1.2],[15.4,1.2,1.18],[17.5,1.62,1.12],[19.1,2.55,.99]],.30,'dark');
 return root;
}
