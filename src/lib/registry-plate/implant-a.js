// Device-specific structural reconstructions. All geometry uses millimetres.
// The photographic/clinical evidence, chosen display pose and unknowns are
// separate on each record; none of these shapes implements a field solver.
const src=(label,url)=>({label,url});
const meta=(id,kind,name,scope,documented,assumptions,omitted,placement,sources,parts)=>({id,kind,extra:true,name,scope,documented,assumptions,omitted,placement,sources,parts});
const ig=meta('BTSD-STUP-0003','inbrain-gci','INBRAIN GCI · two contact scales',
  'Tissue-facing inspection of the investigator-described 12 + 48 graphene interface. Contact diameters and counts are retained; this is a layout study, not a patient array map.',
  'Twelve 1 mm composite macrocontacts plus 48 individual 25 µm microelectrodes of nanoporous reduced graphene oxide. Each macrocontact contains more than 700 microscale elements, not hundreds of independently wired channels.',
  'Flat strip, pitch, contact coordinates, tail outline, routing and display colors are illustrative. The 20 µm carrier used for display is anchored to the developer’s earlier ovine demonstration, not a verified thickness of the 2024 human implant. The macrocontact mosaic illustrates constituent scale but is not mask artwork.',
  'Clinical mask, metal layer stack, connector pinout, actual sheet curvature, and stimulation or recording fields.',
  'The thin film rests on exposed cortex during tumor surgery. The large and small contact regions couple to different spatial scales; neither an applied field nor an electrical point-spread function was measured by this reconstruction.',
  [src('Manchester investigators · human macro/microcontact specification','https://academic.oup.com/neuro-oncology/article/27/Supplement_5/v415/8319922'),src('INBRAIN original comparison image · Fig. 41, including distinct sheep prototype','https://www.nanomedicinelab.com/wp-content/uploads/2025/01/ACS-Nano-Volume-19-Issue-11.pdf'),src('NIHR Manchester · eight intraoperative cases','https://www.manchesterbrc.nihr.ac.uk/news-and-events/study-shows-safety-of-worlds-first-human-graphene-based-brain-computer-interface-operation/')],
  [['carrier','Compliant carrier','Thin support contacting the cortex. *Outline, curvature and human film thickness are reconstructed.*'],['macro','12 macrocontacts','1 mm across each composite interface; constituents are connected within a macrocontact.'],['mosaic','Composite texture','*Illustrative 25 µm-scale membrane mosaic; exact number and positions are not known. This is not a map of independent channels.*'],['micro','48 microelectrodes','Individual 25 µm-diameter sites. Focus or isolate to see the large difference from a 1 mm macrocontact.'],['tail','Flex tail','*The tapered access tail is schematic; neither conductor pinout nor clinical cable length is reconstructed.*']]);
const act=meta('BTSD-PNI-0002','actigait-cuff','ActiGait · implanted gait stimulator',
  'The 4.5-mm-lumen manual variant. Stimulator and cutaway cuff are shown together; the cable route is shortened so its conductor anatomy and cuff fit can be inspected.',
  'The implant manual lists a 60 × 30 × 6.2 mm stimulator, 23 mm silicone cuff and 12 PtIr disks in four evenly distributed groups of three. A dual-lumen cable contains eight wires in two coiled four-wire bundles. The complete implant length is 365 mm.',
  'The partial viewing window removes silicone but retains all 12 contacts. Wall gauge, disk diameter, axial spacing, package silhouette, cable curvature, partial cable length, strand shape and viewing pose are illustrative. The nerve overlay is not a measured fit.',
  'External heel switch, controller and antenna; exact screw/closure features, conductor-to-contact pinout, implantable circuit layout, full subcutaneous lead length and a fascicle recruitment map.',
  'The cuff surrounds the common peroneal nerve; the connected stimulator is fixed in the thigh. The external heel switch signals gait phase and the external antenna inductively powers and commands the implant. The four contact groups are not twelve independent outputs.',
  [src('Ottobock manual · sections 6.1, 14.11 and Fig. 2','https://fccid.io/m/9bed2c8fde431a965c33b4e243be7c961d89de70b3282cd5a5e2a141b04dcbec.pdf'),src('Clinical system and dual-lumen cable · Fig. 1','https://doi.org/10.1186/s12984-015-0096-3'),src('Phase II study · 12-contact system schematic','https://www.medicaljournals.se/jrm/content_files/download.php?doi=10.2340%2F16501977-0039')],
  [['sleeve','Silicone cuff','23 mm length and nominal 4.5 mm bore. *A sector of material is removed for inspection.*'],['a','Contact group A','One of four circumferential groups; three physical PtIr contact disks. Letters distinguish groups, not device labels.'],['b','Contact group B','Three separate contact faces in this group, not three independent outputs.'],['c','Contact group C','One of four groups arranged at 90° intervals around the nerve.'],['d','Contact group D','Three inward-facing disks form the fourth group.'],['lead','Dual-lumen lead','*Shortened illustrative routing; one portion of the jacket is cut away to expose its two bundles.*'],['wires','Two conductor bundles','Eight paths arranged as two bundles of four; exact winding pitch and routing to contacts are unknown.'],['body','Stimulator body','60 × 30 × 6.2 mm envelope, containing the inductive receiver and stimulation electronics; no internal battery.']]);
const wi=meta('BTSD-IMBCI-0004','wimagine-cranial','WIMAGINE · epidural ECoG implant',
  'Cranial case and contact side of the human configuration in the brain–spine study. The flat contact surface faces the viewer at +Z; the convex skull-facing surface is on the reverse.',
  '50 mm diameter, 7–12 mm thick convex titanium case; 64 PtIr contacts with 2 mm openings and an 8 × 8 grid at 4 × 4.5 mm pitch. Five reference electrodes are additional to the recording count; 32 recording sites per implant were streamed at 586 Hz in this experiment.',
  'Convex profile from the published end dimensions is an interpolation, not a recovered CAD surface. Reference pad outlines/positions, housing seam and registration of the grid to the case are schematic. Prior sheep values (2.3 mm contacts) have not been carried over.',
  'Exact reference topology, antennas, fixation hardware, cranial cutout tolerances, circuit artwork and sampling-channel wiring.',
  'Placed in an opening in the skull with the recording face against intact dura above sensorimotor cortex. The spinal stimulation system in the walking experiment is a different implant.',
  [src('Lorach et al. · Methods, implant photographs and Extended Data Table 1','https://pmc.ncbi.nlm.nih.gov/articles/PMC10232367/'),src('Benabid et al. · clinical epidural device and contact dimensions','https://doi.org/10.1016/S1474-4422(19)30321-7')],
  [['housing','Convex cranial case','Titanium enclosure faces outward; contact side remains flat.'],['carrier','Contact-side carrier','*A thin surface layer locates the contacts; its display thickness is not specified by the human study.*'],['record','64 recording sites','The exposed diameter is 2 mm in this human implant, not the 2.3 mm contact diameter described in the earlier sheep study.'],['refs','Five reference contacts','*Reference markers show cardinality, not exact sizes, routing, or a recovered anatomical pose.*']]);
const ke=meta('BTSD-IMBCI-0009','kennedy-cone','Kennedy neurotrophic electrode · hollow cone',
  'Cutaway of the three-wire human neurotrophic interface; the cone is hollow and open at both ends. Short lengths of the flexible leads are shown, rather than scaling the cone to the size of the subscalp electronics.',
  'In the subject 5 report, the hand-made glass cone was 1.5–2 mm long, with a 50 µm deep opening and a 200–300 µm upper opening. Three Teflon-insulated gold wires were fixed to its inner surface. The human three-wire arrangement produced two differential channels.',
  '1.75 mm length and 250 µm upper opening are midpoints of the reported ranges. Wall thickness, individual insulation thickness, lead bends, acrylic bonds, local tip shapes, and wire registrations are diagrammatic. The glass has a viewing cutaway and does not represent a hole in the implanted side wall.',
  'Full lead length and external FM electronics, actual number/diameters of ingrown axons, exact contact areas and an electrical sensitivity kernel.',
  'The cone is intracortical; ingrown neurites traverse its lumen. The implant senses voltages on internal wire termini rather than on the outer glass wall.',
  [src('Gearing & Kennedy · subject 5 geometry and histology, Fig. 1','https://www.frontiersin.org/journals/human-neuroscience/articles/10.3389/fnhum.2020.00111/full'),src('Bartels et al. · three-wire human configuration and electronics','https://pmc.ncbi.nlm.nih.gov/articles/PMC2574508/')],
  [['glass','Open glass cone','Hand-assembled hollow cone with a narrower deep opening. *The partial cutaway reveals the interior.*'],['ins','Insulated leads','Three flexible gold leads have insulating jackets and movement-relief slack beyond the cone.'],['metal','Gold core paths','*Exposed proximal cuts reveal metal cores; segment lengths and positions are schematic.*'],['tips','Three wire termini','Two signal paths and a shared reference in the three-wire human configuration.'],['bond','Acrylic attachment','*Stylized acrylic fixation against the cone; this does not seal either axial opening.*']]);
const bp=meta('BTSD-ACAD-0010','pressure-cavity','Transient ICP sensor · cavity and strain gauge',
  'Small pressure sensor of Kang et al., Fig. 1. A longitudinal cutaway retains the air space and gauge location. This is a physical pressure transducer, not a neural recording electrode.',
  'Small sensor envelope: 1 × 2 × 0.08 mm; internal trench: 0.67 × 0.8 × 0.03 mm. The paper describes a 30 µm PLGA diaphragm and a silicon nanomembrane piezoresistor near a high-strain cavity edge. The separate 3 × 6 mm variant is not shown.',
  'Individual display layer thicknesses are schematic within the specified 80 µm envelope: reported substrate and membrane layer values describe several constructions and are not added as if they were all from this sample. The gauge contour and lead route are illustrative, and a section of the lid is removed.',
  'Resorption kinetics, actual strain under pressure, exterior potting, long molybdenum wires, external readout and the separate NFC package.',
  'The rat sensor responds to intracranial pressure as membrane deformation changes gauge resistance. In the cited test, pressure-reference stability is a different endpoint from complete material disappearance.',
  [src('Kang et al. · Fig. 1a–e and Methods','https://www.nature.com/articles/nature16492'),src('Authors’ primary PDF · dimensions and pressure calibration','https://cheng.matse.illinois.edu/files/2017/01/2016-Kang-S.-Nature.pdf')],
  [['substrate','Porous substrate','Supports the trench. *Sand-tone speckling, if present, is neither pore-size data nor a CT reconstruction.*'],['cavity','Reference cavity floor','The recessed 0.67 × 0.8 × 0.03 mm trench is a mechanical reference, not an electrical contact.'],['film','PLGA diaphragm','Covers a sealed air cavity in the functioning sensor. *A portion is removed here to show the void.*'],['gauge','Silicon strain gauge','Located near the midpoint of a high-strain cavity edge in the source; changes resistance as the membrane flexes.'],['traces','Readout conductors','*Schematic path to the electrical readout. No wireless radio is located on this sensing surface.*']]);
const neo=meta('BTSD-ACAD-0020','neo-epidural','NEO · epidural strips and cranial receiver',
  'Research configuration with two four-contact strips and a batteryless cranial package; components are placed in an unfolded inspection pose.',
  'Two strips, each with four 3.2 mm contacts at 8 mm center pitch. The cranial implant was reported as 25 mm diameter; inductive coupling supplies power. The clinical research system acquired at 1 kHz.',
  'Linear strips, distal margins, contact/film thickness, lead routing, package depth, coil linework and component-to-component separation are illustrative. The clinical sources do not define a universal distance between strips.',
  'Exact surgical coordinates, proprietary housing internals, programmed montage, absolute recording sensitivity and activation of a specific brain region.',
  'The contacts sit on intact dura above sensorimotor cortex. The illustrated assembly records intent for an external pneumatic glove; the glove actuator is not a cortical electrode.',
  [src('NEO investigator preprint · device description, Fig. 1','https://doi.org/10.1101/2024.09.05.24313041'),src('Tsinghua Medicine · 25 mm battery-free implant','https://www.tsinghua.edu.cn/en/info/1399/12721.htm')],
  [['strip','Two epidural strips','*Flexible carrier margins and registration between strips are schematic.*'],['pads','Eight circular contacts','Four 3.2 mm contacts at 8 mm spacing on each strip.'],['lead','Strip leads','Each strip connects to the cranial package. *Cable route and strain relief are illustrative.*'],['pack','Cranial package','25 mm reported diameter; a battery-free case receives remote power.'],['coil','Inductive coupler','*Schematic loop showing wireless power coupling, not the actual number of turns or coil dimensions.*']]);
const br=meta('BTSD-ACAD-0011','borton-sealed','Brown · implanted wireless neurosensor',
  'Borton et al. 2013: a cutaway of the subcutaneous wireless assembly, not the 2014 removable headstage. The complete case retains its measured dimensions even though some of its lid is open to view.',
  '56 × 42 × 9 mm titanium enclosure, with a 29.2 mm sapphire window. The 100-element array connects to the 104-pin feedthrough. A 200 mAh rechargeable cell, two circuit boards, a 5.2 × 4.9 mm preamplifier die and a 2 × 2 mm control die are distinct parts.',
  'Outline interpolation, cut sections, component positions other than their broad layered relation, reference hardware placement, stack thickness, conductor paths, wire length and electrode pitch/height are schematic. Pin groups represent connectivity counts, not a recovered pin map.',
  'Absolute signal sensitivity, RF radiation or charge-transfer efficiency, mechanical tolerances, wiring of individual reference lines and internal battery construction.',
  'Only the small silicon array enters cortex. The larger sealed case sits under the scalp; an external antenna reads the radio transmission. A separate inductive link recharges the implanted battery.',
  [src('Borton et al. · primary report, Figs. 2–3 and assembly description','https://doi.org/10.1088/1741-2560/10/2/026010'),src('Yin et al. · hermetic feedthrough, two boards, battery and the RF chain','https://doi.org/10.1109/TBCAS.2013.2255874'),src('Brown Engineering · instrument dimensions and sapphire window','https://engineering.brown.edu/news/2013-02-28/brown-unveils-novel-wireless-brain-sensor')],
  [['body','Titanium case','Two-piece enclosure with a welded hermetic seal. *The viewing section removes part of the lid.*'],['window','Sapphire RF window','29.2 mm diameter; the electro­magnetically transparent window is not an electrode.'],['board','Active electronics boards','Separate boards for acquisition and wireless/power processing. *Board outlines are schematic.*'],['chips','Preamplifier and controller','5.2 × 4.9 mm and 2 × 2 mm die footprints respectively.'],['battery','Rechargeable cell','Implanted medical-grade 200 mAh cell. *Envelope and terminals not to manufacturer drawings.*'],['coil','Power/data coupling','*An illustrative coil and antenna block under the window represent two different coupling paths, not a measured antenna or coil winding.*'],['pins','104 feedthrough pins','Hermetic metallic pins at the interface: 100 connect to array signals. These are not 104 cortical channels.'],['cable','Flexible interconnect','*Shortened flexible route from the extracortical can to the tissue-side array.*'],['mea','100-element MEA','Silicon penetrating array. *Site geometry is schematic for this implant configuration.*']]);
const yi=meta('BTSD-ACAD-0012','yin-headstage','Brown · removable external headstage',
  'Yin et al. 2014: the head-mounted module above a percutaneous pedestal, not a fully implanted titanium enclosure. A viewing cut exposes the battery and the two electronics boards.',
  '52 × 44 × 30 mm carbon-fiber-reinforced PEEK housing, 46.1 g instrument mass, screw-locked connector, two PCBs, and a replaceable one-half AA cell. The example probe supplies 96 neural inputs; three acceleration axes and one calibration input fill the 100-input front end.',
  'Case curvature, connector diameter, exposed sections, PCB artwork, socket pins, loose cable shape and relative offsets are schematic. The visible connector is a functional outline, not a mechanically compatible fitting.',
  'Exact case screw threads, board mask, internal pin assignment, receiver antenna locations and quantitative RF propagation. The electronics accept different arrays: this plate intentionally does not imply one built-in cortical array geometry.',
  'The headstage, battery and radio remain above skin on a removable screw-on mount. The CerePort pedestal crosses skin and connects to a separate implanted electrode array. This separation is the principal distinction from the earlier Borton implant.',
  [src('Yin et al. · Fig. 1 CAD and exploded stack; Fig. 2 signal path','https://www.epfl.ch/labs/courtine-lab/wp-content/uploads/2018/09/1-s2.0-S0896627314010101-main.pdf'),src('Neuron · primary device and validation report','https://doi.org/10.1016/j.neuron.2014.11.010')],
  [['case','PEEK enclosure','External protective carbon-fiber-reinforced PEEK. *Partial wall removal reveals the internal assembly.*'],['cell','Removable half-AA cell','Provides power from outside skin. *Exact battery end shapes and spring hardware are not reconstructed.*'],['amp','Amplifier PCB','Neural front end, ADCs, controller and accelerometer occupy the acquisition board.'],['tx','Transmitter PCB','RF board includes the chip antenna. It is separate from the acquisition board.'],['socket','Lock-ring mount','External screw-lock fitting to the pedestal. *The ring is unthreaded in this reconstruction.*'],['pedestal','Percutaneous pedestal','Carries the separate array signals across skin; the electronics case itself does not enter the brain.']]);
export const records=Object.fromEntries([act,ig,wi,ke,bp,neo,br,yi].map(r=>[r.id,r]));

const colors={tan:0xc4af8b,light:0xf0dbb1,ivory:0xdac9b0,brass:0xb69561,silicon:0x655d53,ink:0x3d3a35,gold:0xc6a267,metal:0xa49b8a,dark:0x55514c,poly:0xb29977};
function utils(T,root){
 const M=(color,roughness=.52,metalness=.16,alpha=1)=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1});
 const add=(key,g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.name=key;o.userData.registryPart=key;o.position.set(x,y,z);root.add(o);return o;};
 const rect=(k,w,h,t,x,y,z,m)=>add(k,new T.BoxGeometry(w,h,t),m,x,y,z);
 const disk=(k,r,h,x,y,z,m)=>{const ob=add(k,new T.CylinderGeometry(r,r,h,40),m,x,y,z);ob.rotation.x=Math.PI/2;return ob;};
 const path=(k,pts,r,m,n=38,segs=8)=>{const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),false,'centripetal');return add(k,new T.TubeGeometry(c,n,r,segs,false),m);};
 const shape=(k,points,t,m,z)=>{const sh=new T.Shape();sh.moveTo(...points[0]);for(const p of points.slice(1))sh.lineTo(...p);sh.closePath();return add(k,new T.ExtrudeGeometry(sh,{depth:t,bevelEnabled:false,curveSegments:10}),m,0,0,z);};
 const rounded=(k,w,h,d,x,y,z,r,m)=>{const a=-w/2,b=-h/2,v=new T.Shape();v.moveTo(a+r,b);v.lineTo(-a-r,b);v.quadraticCurveTo(-a,b,-a,b+r);v.lineTo(-a,-b-r);v.quadraticCurveTo(-a,-b,-a-r,-b);v.lineTo(a+r,-b);v.quadraticCurveTo(a,-b,a,-b-r);v.lineTo(a,b+r);v.quadraticCurveTo(a,b,a+r,b);return add(k,new T.ExtrudeGeometry(v,{depth:d,bevelEnabled:false,curveSegments:12}),m,x,y,z-d/2);};
 return {M,add,rect,disk,path,shape,rounded};
}
// Closed cutaway sleeve/cavity along X. Every face is real geometry, including
// section rails and annular end faces, so hide/isolate is useful from any angle.
function sleeve(T,add,k,xStart,xEnd,y,z,r0,r1,w,theta0,span,mat){
 const p=[],idx=[];const N=96;
 const ring=(x,inner,wall)=>{for(let i=0;i<=N;i++){const a=theta0+span*i/N,r=inner+wall;p.push(x,y+r*Math.cos(a),z+r*Math.sin(a));}};
 ring(xStart,r0,w);ring(xEnd,r1,w);ring(xStart,r0,0);ring(xEnd,r1,0);
 const t=N+1,quad=(a,b,c,d)=>idx.push(a,b,d,b,c,d);
 for(let i=0;i<N;i++){quad(i,i+1,t+i+1,t+i);quad(2*t+i,3*t+i,3*t+i+1,2*t+i+1);quad(i,2*t+i,2*t+i+1,i+1);quad(t+i,t+i+1,3*t+i+1,3*t+i);}
 quad(0,t,3*t,2*t);quad(N,2*t+N,3*t+N,t+N);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx);geo.computeVertexNormals();return add(k,geo,mat);
}
function actigait(T,u){const {M,add,rounded,path}=u,c=colors;
 const shell=M(c.tan,.46,.04,.73),silver=M(c.light,.32,.65),jacket=M(c.poly,.50,.12,.66),wire=M(c.gold,.32,.48);
 const CX=-10,CY=-10; sleeve(T,add,'sleeve',CX-11.5,CX+11.5,CY,0,2.25,2.25,.48,.86*Math.PI,1.63*Math.PI,shell);
 // Four triplets remain at their original angular positions even at the cutaway.
 const dg=new T.CylinderGeometry(.72,.72,.10,30);const axisY=new T.Vector3(0,1,0);
 ['a','b','c','d'].forEach((key,i)=>{let q=i*Math.PI/2+.18;for(const x of [-6.8,0,6.8]){const o=add(key,dg,silver,CX+x,CY+2.22*Math.cos(q),2.22*Math.sin(q));o.quaternion.setFromUnitVectors(axisY,new T.Vector3(0,Math.cos(q),Math.sin(q)));}});
 rounded('body',60,30,6.2,0,17,0,9,M(c.metal,.47,.65));
 // Bundle jacket gap at outlet deliberately exposes physical eight-wire assembly.
 path('lead',[[23,3,.3],[25,.5,.2],[21,-5,.2],[14,-9,.1],[9,-10,0]],.88,jacket,48,12);
 path('lead',[[3.2,-10,0],[2.2,-10,0],[1.5,-10,0]],.88,jacket,12,12);
 for(const yy of [-.34,.34])for(let n=0;n<4;n++){
  const pts=[];for(let i=0;i<=31;i++){let a=i/31*Math.PI*3+n*Math.PI/2;pts.push([3.2+i/31*5.9,-10+yy+.15*Math.cos(a),.15*Math.sin(a)]);}
  path('wires',pts,.062,wire,42,6);
 }
}
function inbrain(T,u){const {M,add,rounded,shape}=u,c=colors,base=M(c.tan,.7,.04,.89),contact=M(c.ink,.83,.06),micro=M(c.ink,.64,.18),facet=M(0x8b7c66,.75,.05);
 rounded('carrier',8.85,6.85,.02,0,0,-.01,.78,base);
 shape('tail',[[-1.55,3.38],[1.55,3.38],[1.12,4.75],[1.12,6],[-1.12,6],[-1.12,4.75]],.02,M(c.tan,.65,.1),-.02);
 const gMacro=new T.CircleGeometry(.5,72),gMicro=new T.CircleGeometry(.0125,24);
 // Filled physical-scale centers. No pin map on the study: pad positions are for teaching.
 let pixels=[],indices=[];let j=0;const h=.030;
 for(let y=-1;y<=1;y++)for(let x=-1.5;x<=1.5;x++){
  let cx=x*2.10,cy=y*2.05;add('macro',gMacro,contact,cx,cy,.001);
  for(const [dx,dy] of [[-.59,-.22],[-.59,.22],[.59,-.22],[.59,.22]])add('micro',gMicro,micro,cx+dx,cy+dy,.0012);
  // A deterministic illustrative arrangement, not the clinical mask. Draw a
  // single indexed mesh rather than thousands of separate contact objects.
  for(let row=-19;row<=19;row++)for(let col=-18;col<=18;col++){
   const xx=h*(col+(Math.abs(row)%2)/2),yy=h*row*.8660254;if(Math.hypot(xx,yy)>.482)continue;
   const r=.0125,a0=j;pixels.push(cx+xx,cy+yy,.0014);j++;
   for(let m=0;m<8;m++){const a=Math.PI*m/4;pixels.push(cx+xx+r*Math.cos(a),cy+yy+r*Math.sin(a),.0014);j++;}
   for(let m=0;m<8;m++)indices.push(a0,a0+1+m,a0+1+(m+1)%8);
  }
 }
 const mosaic=new T.BufferGeometry();mosaic.setAttribute('position',new T.Float32BufferAttribute(pixels,3));mosaic.setIndex(indices);mosaic.computeVertexNormals();const o=add('mosaic',mosaic,facet);
 o.userData.featureSamples=[{point:[-1.05,0,.0014],size:[1,1,.002]}];
}
function wimagine(T,u){const {M,add,disk}=u,c=colors;let pts=[];
 // Rotation around the z-axis. The tissue-facing flat surface sits at z=0.
 for(let i=0;i<=28;i++){const r=i/28*25;pts.push(new T.Vector2(r,-12+5*(r/25)**2));}
 pts.push(new T.Vector2(25,-.5),new T.Vector2(24.85,-.17),new T.Vector2(0,-.17));
 const body=add('housing',new T.LatheGeometry(pts,128),M(c.metal,.37,.7));body.rotation.x=Math.PI/2;
 disk('carrier',24.75,.17,0,0,-.085,M(c.poly,.58,.12));
 const g1=new T.CircleGeometry(1,40),m1=M(c.ivory,.28,.70),g2=new T.CircleGeometry(1.12,40),m2=M(c.brass,.42,.55);
 // X: mediolateral 4.5 mm and Y: anteroposterior 4 mm (human study).
 for(let y=0;y<8;y++)for(let x=0;x<8;x++)add('record',g1,m1,(x-3.5)*4.5,(y-3.5)*4,.004);
 // Outside the contact array; not a reconstruction of exact reference positions.
 for(const [x,y] of [[0,20],[0,-20],[21,0],[-21,0],[-13,-18]])add('refs',g2,m2,x,y,.004);
}
function kennedy(T,u){const {M,add,path}=u,c=colors,gd=M(c.light,.18,.08,.38),j=M(0xb79f7d,.60,.05,.73),metal=M(c.gold,.28,.78),bm=M(c.ivory,.55,.08,.55);
 const rDeep=.025,rWide=.125,len=1.75;
 sleeve(T,add,'glass',-.875,.875,0,0,rDeep,rWide,.012,1.1*Math.PI,1.53*Math.PI,gd);
 // Teflon-insulated 2 mil wires. Diagram does not presume electrochemical roughness.
 const boundaries=[-.375,.095,.52],starts=[[0,-.026],[.038,.012],[-.047,.025]];
 for(let n=0;n<3;n++){
  const [y,z]=starts[n],ex=boundaries[n],yEnd=y*(.75+.2*n),zEnd=z*(.75+.2*n),theta=n*Math.PI*2/3;
  const pts=[[ex+.012,yEnd,zEnd],[.87,y,z],[1.13,y*1.5,z*1.5],[1.24,.15*Math.cos(theta),.15*Math.sin(theta)]];
  const tail=[];for(let i=0;i<=38;i++){const a=theta+i/38*Math.PI*2,rad=.15+.13*i/38;tail.push([1.24+i/38*.86,rad*Math.cos(a),rad*Math.sin(a)]);}
  path('ins',[...pts,...tail.slice(1)],.0268,j,86,9);
  path('metal',[[2.10,tail.at(-1)[1],tail.at(-1)[2]],[2.16,tail.at(-1)[1]*1.05,tail.at(-1)[2]*1.05]],.0216,metal,8,10);
  const x=add('tips',new T.CylinderGeometry(.0245,.0245,.017,24),metal,ex,yEnd,zEnd);x.rotation.z=Math.PI/2;
  const b=add('bond',new T.SphereGeometry(.035,14,10),bm,.67,.076*Math.cos(theta),.076*Math.sin(theta));b.scale.set(1.7,.6,.9);
 }
}
function pressure(T,u){const {M,rect,add,path}=u,c=colors,mat=M(c.silicon,.68,.12),floor=M(0x877966,.67,.17),mem=M(c.tan,.44,.15,.82),metal=M(c.brass,.46,.55);
 // x-span 2 mm, y-span 1 mm; a 0.8 × 0.67 mm trench extends 0.03 mm below the membrane.
 rect('substrate',.60,1,.07,-.70,0,.035,mat);rect('substrate',.60,1,.07,.70,0,.035,mat);
 rect('substrate',.80,.165,.07,0,-.4175,.035,mat);rect('substrate',.80,.165,.07,0,.4175,.035,mat);
 rect('cavity',.80,.67,.040,0,0,.020,floor);
 // Three sections of cropped film retain the sensor's overall .080 mm envelope.
 rect('film',.64,1,.01,-.68,0,.075,mem);rect('film',.61,1,.01,.695,0,.075,mem);
 rect('film',.75,.18,.01,.015,.41,.075,mem);
 // Schematic thin zigzag at x=-.40, the edge midpoint, not a fabricated mask.
 const pts=[];for(let i=0;i<7;i++)pts.push([-.408+.014*(i%2),-.055+i*.018,.08004]);
 // Flatten display paths into thin films rather than rendering them as round wires.
 const flatten=(o,plane,t)=>{o.scale.z=t;o.position.z=plane*(1-t);};
 flatten(path('gauge',pts,.0035,M(c.ink,.6,.14),25,6),.08004,.00020/.0035);
 for(const sign of [-1,1]){
  flatten(path('traces',[[-.41,.056*sign,.08002],[-.51,.08*sign,.08002],[-.65,.18*sign,.08002],[-.90,.18*sign,.08002]],.003,metal,18,6),.08002,.00018/.003);
  rect('traces',.071,.044,.0004,-.925,.18*sign,.08003,metal);
 }
}
function neoplate(T,u){const {M,add,disk,path,rounded}=u,c=colors,film=M(c.tan,.58,.08),m=M(c.ivory,.30,.6);const g=new T.CircleGeometry(1.6,48);
 for(const y of [-7,7]){
  rounded('strip',31,5,.38,-9.5,y,-.19,2.5,film);
  for(let x=0;x<4;x++)add('pads',g,m,-21.5+x*8,y,.01);
  path('lead',[[5,y,-.12],[9,y,-.20],[15,y*.7,.34],[20,y*.5,1.4]],.38,M(c.poly,.62,.09),28,8);
 }
 disk('pack',12.5,3.8,30,0,1.70,M(c.metal,.43,.6));
 const coil=add('coil',new T.TorusGeometry(9.45,.22,8,80),M(c.brass,.46,.45),30,0,3.67);
}
// A rounded shell made as an extrusion with a true hole. This preserves
// physical wall and cavity vertices independently from the optional cut lid.
function frame(T,add,k,w,h,z0,height,wall,r,m){
 const polygon=(w,h,r)=>{const q=new T.Shape(),a=w/2,b=h/2;q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);return q;};
 const out=polygon(w,h,r),pts=polygon(w-wall*2,h-wall*2,Math.max(.3,r-wall)).getPoints(9).reverse();out.holes.push(new T.Path(pts));
 return add(k,new T.ExtrudeGeometry(out,{depth:height,bevelEnabled:false,curveSegments:12}),m,0,0,z0);
}
function borton(T,u){const {M,add,rounded,rect,disk,path}=u,c=colors,metal=M(c.metal,.40,.72),sapp=M(c.light,.16,.10,.38),board=M(c.silicon,.74,.12),gold=M(c.gold,.36,.59),dark=M(c.ink,.54,.19);
 rounded('body',56,42,.55,0,0,-4.225,7,metal);frame(T,add,'body',56,42,-4,8.5,.9,7,metal);
 // Exposed closed ring locates the actual full diameter; removal of surrounding lid is marked.
 const rim=add('body',new T.RingGeometry(14.6,15.7,96),metal,-8,0,4.48);
 disk('window',14.6,.26,-8,0,4.35,sapp);
 rounded('board',25,29,.60,-4,-1,-2.82,2,board);rounded('board',24,31,.55,-7,0,-.66,2.7,board);
 rect('chips',5.2,4.9,.52,-9,-1,-.04,dark);rect('chips',2,2,.45,.1,-3,-.10,dark);
 rounded('battery',15,29,5.5,15,0,-.4,2.6,M(c.tan,.45,.30));
 for(let i=0;i<3;i++)add('coil',new T.TorusGeometry(11.0-i*.60,.19,8,80),gold,-8,0,1.8);
 rect('coil',10,10,.8,-8,2,.85,M(c.brass,.43,.28));
 // 13 groups of eight. Coordinates intentionally do not claim the source pin-field pattern.
 const pGeo=new T.CylinderGeometry(.18,.18,.42,10);
 for(let n=0;n<13;n++){let x=-17.8+(n%7)*5.35,y=-3.9+Math.floor(n/7)*7.5;for(let j=0;j<8;j++){let o=add('pins',pGeo,gold,x+(j%4)*.72,y+Math.floor(j/4)*.75,-4.72);o.rotation.x=Math.PI/2;}}
 path('cable',[[18,-12,-4.75],[17,-21,-4.9],[10,-25,-5.9],[3,-27,-6.2]],.45,M(c.brass,.50,.30),28,8);
 rect('mea',4.1,4.1,.22,2.2,-27,-6.2,dark);
 for(let y=0;y<10;y++)for(let x=0;x<10;x++){const o=add('mea',new T.ConeGeometry(.055,1.3,4),gold,2.2+(x-4.5)*.40,-27+(y-4.5)*.40,-6.91);o.rotation.x=-Math.PI/2;}
}
function yin(T,u){const {M,add,rounded,rect,disk}=u,c=colors,peek=M(c.silicon,.72,.08),j=M(c.tan,.59,.28),face=M(c.brass,.40,.39),chip=M(c.ink,.55,.18);
 // Full silhouette retained; one wall strip is translucent to expose board edges.
 rounded('case',52,44,1.5,0,0,-14.25,5.5,peek);frame(T,add,'case',52,44,-13.5,28.5,1.1,5.5,M(c.silicon,.68,.06,.39));
 const bat=add('cell',new T.CylinderGeometry(7.15,7.15,25,48),j,-3,9.8,5.4);bat.rotation.z=Math.PI/2;
 for(const x of [-15.75,9.75]){const end=add('cell',new T.CylinderGeometry(5.95,5.95,.55,40),face,x,9.8,5.4);end.rotation.z=Math.PI/2;}
 rounded('amp',33.4,25.5,1.1,1,-2.6,-10.4,2,M(c.dark,.68,.06));rect('amp',6.6,5.9,1.15,-1,-6,-9.28,chip);
 for(const x of [-8.6,6.6])rect('amp',3.1,2.7,.78,x,-6.2,-9.45,face);
 rect('amp',2.3,2.3,.9,11.2,-7.6,-9.39,chip);
 rounded('tx',32,22.8,1,1,-3.4,-4.1,2,M(c.brass,.57,.15));rect('tx',4.9,4.2,1.2,5.4,-7.1,-3.0,chip);rect('tx',7,2.6,1.6,-8.9,-8.1,-2.79,M(c.light,.56,.05));
 const ring=add('socket',new T.TorusGeometry(8.9,1.25,10,64),M(c.poly,.56,.18),0,0,-15.4);
 disk('pedestal',7.7,10.3,0,0,-21.1,M(c.metal,.38,.61));disk('pedestal',11.25,.95,0,0,-26.7,M(c.metal,.41,.52));
}
const builders={'borton-sealed':borton,'yin-headstage':yin,'actigait-cuff':actigait,'inbrain-gci':inbrain,'wimagine-cranial':wimagine,'kennedy-cone':kennedy,'pressure-cavity':pressure,'neo-epidural':neoplate};
export function make(T,r){if(!builders[r.kind])throw Error('No implant-a geometry: '+r.kind);const g=new T.Group();g.name=r.name;builders[r.kind](T,utils(T,g));return g;}
// Optional context is placed in the instrument's coordinate system; it never
// changes the bounds, measurements, components, or electrical model.
export function makeTissue(T,r){
 if(!builders[r.kind])return null;
 const g=new T.Group(),ms=new Set(),gs=new Set();const mat=(c,a)=>{const m=new T.MeshBasicMaterial({color:c,opacity:a,transparent:true,side:T.DoubleSide,depthWrite:false});ms.add(m);return m;};
 const add=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.renderOrder=1;g.add(o);gs.add(geo);return o;};
 const slab=(x,y,z,a,b,c,color,alpha)=>add(new T.BoxGeometry(a,b,c),mat(color,alpha),x,y,z);
 const skin=0xbd9371,cream=0xe5c4a1,dark=0x9e715a;let note,pt;
 if(r.kind==='actigait-cuff'){
  const cy=-10;
  const ep=add(new T.CylinderGeometry(1.95,1.95,30,64,1,true,0,Math.PI*1.48),mat(skin,.20),-10,cy,0);ep.rotation.z=-Math.PI/2;
  for(const [dy,dz,rad] of [[-.65,.35,.49],[.68,.12,.53],[-.06,-.73,.47]]){
   const f=add(new T.CylinderGeometry(rad,rad,30.2,20),mat(cream,.21),-10,cy+dy,dz);f.rotation.z=-Math.PI/2;
  }
  pt=[-22,cy+.8,1.4];note='*Illustrative peroneal nerve and fascicles inside the cuff. Their count, shape and fit are not measurements of a specific patient. The thigh stimulator is displayed nearby in this shortened inspection pose.*';
 }else if(r.kind==='kennedy-cone'){
  const m=mat(cream,.68);for(let i=0;i<5;i++){
   let a=i*1.7,xs=[-1.10,-.87,-.50,0,.5,.88,1.02];
   const c=new T.CatmullRomCurve3(xs.map((x,j)=>{const scale=.006+(x+.9)*.027;return new T.Vector3(x,Math.cos(a+j*.41)*scale,Math.sin(a+j*.41)*scale);}));
   add(new T.TubeGeometry(c,40,.0035,6,false),m);
  }
  pt=[-.22,.025,0];note='*Illustrative neurite trajectories traverse the hollow cone, reflecting the histology in one person. Number, diameter, cell identity and trajectories are not traced from histological sections.*';
 }else if(r.kind==='pressure-cavity'){
  slab(.32,-.37,.093,1.20,.24,.016,cream,.25);
  pt=[.60,-.36,.098];note='*The translucent sliver represents fluid above part of the diaphragm, not a solid tissue layer. Fluid pressure loads the membrane; the empty trench beneath it is the sealed reference cavity, not an electrical recording site.*';
 }else if(r.kind==='wimagine-cranial'){
  // Draw only a cutaway strip above one edge of the recording face.
  slab(-.2,12.2,.32,44,7,.40,cream,.28);
  slab(-.2,12.2,2.05,44,7,2.45,skin,.18);
  // A partial skull rim around the implant, intentionally interrupted.
  const bone=add(new T.CylinderGeometry(26.9,26.9,7.1,56,1,true,Math.PI*.25,Math.PI*.96),mat(cream,.25),0,0,-4.4);bone.rotation.x=Math.PI/2;
  pt=[-11,11,.30];note='*Cutaway of the skull opening beside the case and intact dura over underlying cortex. Spacing, thickness and opacity are schematic, not fitted cranial anatomy. The implant reads through dura rather than stimulating the spinal cord.*';
 }else if(r.kind==='neo-epidural'){
  slab(-8,7.4,.31,38,9,.45,cream,.26);slab(-8,7.4,2.0,38,9,2.0,skin,.18);
  pt=[-16,8.2,.44];note='*Anatomical relation only: the pads lie above intact dura, with cortical tissue farther beneath. Strips are splayed for inspection; relative placement, dura thickness and the cortical folds are not participant anatomy.*';
 }else if(r.kind==='borton-sealed'){
  slab(-7,9,5.5,38,10,.5,skin,.28);slab(1,-27,-7.4,11,7,1.7,dark,.22);
  pt=[2,-27,-7.2];note='*Cutaway: the remote array tip enters cortex; the sealed transmitter and battery remain under the scalp. The illustrated skin and cortex are discontinuous patches and are not registered anatomical surfaces.*';
 }else if(r.kind==='yin-headstage'){
  slab(7.5,0,-24.4,12,24,2.1,skin,.32);slab(7.5,0,-27.7,12,24,2.7,cream,.25);
  pt=[4,1,-24.4];note='*A cutaway of skin and skull locates the transcutaneous pedestal only. The headstage sits above skin; the actual implanted probe is separate and not depicted. Tissue dimensions are schematic.*';
 }else{
  slab(.2,-2.3,.43,7.2,.87,.7,skin,.23);
  pt=[1.2,-2.4,.28];note='*Cutaway strip of cortex against part of the surface-facing graphene film. The clinical contact map and surgical curvature are not registered to a human scan.*';
 }
 return {object:g,point:new T.Vector3(...pt),note,dispose(){gs.forEach(a=>a.dispose());ms.forEach(a=>a.dispose());}};
}
