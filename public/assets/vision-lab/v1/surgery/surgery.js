/* Vision Laboratory · Implantation. Original anatomical illustrations and footprint
 * geometry. Clinical sources stay next to the facts they support. Illustration
 * coordinates are independent of the numerical stimulation model. */
;(function (root) {
'use strict';
const sources = {
  anatomy:['Anatomy of the retina','Jozsa & Hall · NCBI Bookshelf','https://www.ncbi.nlm.nih.gov/books/NBK545310/'],
  primaAccess:['PRIMA geometry and surgical approach','Muqit et al. · Ophthalmology Science, 2024','https://doi.org/10.1016/j.xops.2024.100510'],
  primaSize:['First human PRIMA series','Palanker et al. · Ophthalmology, 2020','https://pmc.ncbi.nlm.nih.gov/articles/PMC7384969/'],
  primaCircuit:['Photovoltaic pixels and tissue coupling','Jensen et al. · Journal of Neural Engineering, 2026','https://doi.org/10.1088/1741-2552/ae6d77'],
  primaTrial:['PRIMAvera clinical outcomes','Holz et al. · NEJM, online 2025','https://doi.org/10.1056/NEJMoa2501396'],
  argusLabel:['Argus II device description, p. 10','US FDA · HDE H110002, 2013','https://www.accessdata.fda.gov/cdrh_docs/pdf11/H110002b.pdf#page=10'],
  argusSize:['Argus II dimensions, Fig. 3','Stronks &amp; Dagnelie · Expert Review of Medical Devices, 2014','https://pmc.ncbi.nlm.nih.gov/articles/PMC3926652/'],
  argusTrial:['Argus II surgery and five-year outcomes','da Cruz et al. · Ophthalmology, 2016','https://pmc.ncbi.nlm.nih.gov/articles/PMC5035591/'],
  argusNerve:['Why some flashes look elongated','Beyeler et al. · Scientific Reports, 2019','https://doi.org/10.1038/s41598-019-45416-4'],
  argusGap:['Electrode separation and perceptual threshold','Ahuja et al. · TVST, 2013','https://doi.org/10.1167/tvst.2.4.1'],
  supraSurg:['Suprachoroidal surgery and stability','Allen et al. · Clinical & Experimental Ophthalmology, 2025','https://doi.org/10.1111/ceo.14502'],
  supraTrial:['Forty-four-channel system and study design','Australian feasibility trial · 2024','https://pmc.ncbi.nlm.nih.gov/articles/PMC11426041/'],
  opto:['Ganglion-cell optogenetics in a patient','Sahel et al. · Nature Medicine, 2021','https://doi.org/10.1038/s41591-021-01351-4'],
  optoChannel:['ChrimsonR and other light-sensitive proteins','Vision restoration review, 2025','https://pmc.ncbi.nlm.nih.gov/articles/PMC11853388/'],
  hybrid1:['Assisted optical stimulation in mouse retinas','Roh et al. · IEEE TNSRE, 2025','https://doi.org/10.1109/TNSRE.2025.3568864'],
  hybrid2:['Combined stimulation in mouse and rat tissue','Kwan et al. · Brain Stimulation, 2026','https://doi.org/10.1016/j.brs.2025.103012'],
  alpha:['Alpha AMS human implant study','Edwards et al. · Ophthalmology, 2018','https://pmc.ncbi.nlm.nih.gov/articles/PMC5818267/'],
  cornea:['Year-long sham-controlled trial','Schatz et al. · IOVS, 2017','https://doi.org/10.1167/iovs.16-19906'],
  switch:['Intravitreal photoswitch study','Casson et al. · Nature Medicine, 2026','https://doi.org/10.1038/s41591-026-04317-6'],
  ultrasound:['Focused ultrasound in rats','In vivo electrophysiology · 2022','https://pmc.ncbi.nlm.nih.gov/articles/PMC10521738/'],
  polymer:['Photoreactive polymers in rats','Nature Nanotechnology, 2020','https://doi.org/10.1038/s41565-020-0696-3'],
  piezo:['Ultrasound-powered electrode array','Jiang et al. · Nature Communications, 2022','https://doi.org/10.1038/s41467-022-31599-4']
};
const catalog = {
 prima:{
  name:'PRIMA',short:'Subretinal',heading:'A chip beneath the macula',evidence:'Human trial · geographic atrophy',
  deck:'Rods and cones have been lost in the area of atrophy. PRIMA takes over part of their job by turning a projected image into current that can stimulate surviving bipolar cells.',
  plane:'Beneath the neural retina, within the central area of atrophy.',
  input:'Camera glasses project 880 nm near-infrared light. The pixels draw power from that light.',
  target:'Bipolar cells relay signals through the inner retina to ganglion cells.',
  size:'2 × 2 mm chip · 30 µm thick · 378 hexagonal pixels, each 100 µm wide.',
  clinical:'The PRIMAvera study enrolled 38 people. After 12 months, 26 of the 32 people assessed gained at least 0.2 logMAR in visual acuity with the system compared with baseline. The investigators recorded 26 serious adverse events in 19 participants. The study included the glasses and had no comparison group.',
  feature:'A thin layer of residual material can separate the contacts from the bipolar cells. This gap changes how much voltage appears across each cell.',
  url:'https://buildthesimulation.com/devices/177-science-prima-subretinal-photovoltaic-implant/',
  cites:['primaAccess','primaSize','primaCircuit','primaTrial'],
  stages:[
   ['Atrophy','What survives the disease?','In geographic atrophy from age-related macular degeneration, a patch of central retina loses photoreceptors and pigment epithelium. Some inner neurons remain. Retinal imaging and light-sensitivity tests help the team map the blind area and useful vision nearby.'],
   ['Access','A temporary pocket under the retina','In the published approach, the surgeon removes vitreous gel and uses fluid to lift a small region of the neural retina. An opening in the lifted retina, called a retinotomy, gives access to the space beneath it.'],
   ['Placement','The active face points inward','The surgeon places the chip through that opening beneath the atrophic macula. The retina settles back over the chip. Optical coherence tomography (OCT) shows the layers in cross section so the team can check the position. The implant has no cable through the eye wall.'],
   ['Signal','Light powers a local circuit','Each pixel has two photodiodes. Light from the glasses drives current between a central contact and a return around the pixel’s rim. The current passes through nearby tissue. Surviving bipolar cells can pass the signal on to ganglion cells and their axons.']
  ]
 },
 argus:{
  name:'Argus II',short:'Epiretinal',heading:'An array on the inner surface',evidence:'Historical human trial · retinitis pigmentosa',
  deck:'The electrode array faces the retina from the vitreous side. Ganglion cells and the axons traveling across them sit close to the contacts.',
  plane:'On the inner retinal surface over the macula, held by a retinal tack.',
  input:'A camera, processor and transmitting coil send power and stimulation commands to implanted electronics.',
  target:'Ganglion cells and passing nerve fibers. Some responses can involve the retinal network.',
  size:'6 × 10 platinum contacts · 200 µm diameter. The FDA description lists 55 enabled contacts out of 60 physical sites.',
  clinical:'At five years, 24 of 30 trial participants still had functioning implants. Twelve experienced at least one serious event related to surgery or the device. One complication was erosion of the tissue covering the implant.',
  feature:'Changing the gap between a contact and the retina changes the stimulation threshold. A passing axon can belong to a cell farther away. Activation along a bundle helps explain why some people drew streaks of light.',
  url:'https://buildthesimulation.com/devices/165-argus-ii-retinal-prosthesis/',
  cites:['argusTrial','argusLabel','argusSize','argusNerve','argusGap'],
  stages:[
   ['Cell loss','The output cells lie on the near side','In advanced retinitis pigmentosa, many rods and cones have died. Some retinal ganglion cells and their axons can survive on the side that faces the vitreous, the gel filling the eye. This makes the output layer accessible from inside the globe.'],
   ['Access','The receiver sits outside the globe','The surgeon secures the receiver coil and electronics to the white outer wall of the eye, the sclera. After removing the vitreous gel, the surgeon passes a flexible electrode array through an opening in that wall.'],
   ['Placement','A flexible lead reaches the macula','A retinal tack holds the array over the macula, the central part of the retina. A thin cable crosses the wall of the eye to connect the array to the electronics. The surgeon closes the opening around the cable and covers the external hardware with tissue.'],
   ['Signal','A camera controls pulses at the retina','Processing the scene outside the eye turns image features into electrode commands. Pulses from the contacts can activate ganglion cells and nearby axons. Each contact can produce a perceived flash, called a phosphene, whose shape varies with position.']
  ]
 },
 supra:{
  name:'Suprachoroidal',short:'44 channels',heading:'A pocket in the wall of the eye',evidence:'Human feasibility trial · retinitis pigmentosa',
  deck:'The suprachoroidal array sits between the sclera and the blood-rich choroid. Current must cross the choroid before reaching the retina.',
  plane:'Inside the sclera, outside the choroid. The array follows the curve behind the macula.',
  input:'Camera glasses and a processor send commands to implanted receiver-stimulators behind the ear.',
  target:'Surviving retinal neurons across the choroid. The gap limits spatial selectivity.',
  size:'19 × 8 × 0.6 mm silicone carrier · 44 platinum contacts of 1 mm diameter · two 2 mm returns.',
  clinical:'The Australian study followed four participants for 2 to 2.7 years. Investigators reported no serious adverse events in this small group. The separation between electrode and retina increased as a fibrous capsule formed. Four participants cannot establish the rate of uncommon harms.',
  feature:'The electrode starts farther from inner retinal neurons than a contact on the retinal surface. The separation and conductivity of the intervening layers affect the current distribution.',
  cites:['supraSurg','supraTrial'],
  stages:[
   ['Anatomy','Two layers outside the retina','The sclera is the tough outer coat of the eye. The choroid, full of vessels, lies just inside it. Their boundary offers an access route behind a retina that has lost photoreceptors.'],
   ['Access','A path around the vitreous','In the 44-channel study, the team opened the sclera and separated it locally from the choroid. The resulting pocket followed the curved wall of the eye. The vitreous cavity stayed closed and the neural retina remained attached.'],
   ['Placement','The carrier slides behind the macula','The surgeon placed a flexible silicone strip inside the pocket and secured the lead to the eye wall. A cable runs from the array to two implanted receiver-stimulators behind the ear. The team checked position with retinal imaging and electrical testing.'],
   ['Signal','A longer path through tissue','Camera images control pulses at the 44 contacts. Current passes through tissue between the contacts and the return electrodes. The retinal field depends in part on the distance to the retina, including the choroid and any tissue around the implant.']
  ]
 },
 opto:{
  name:'Optogenetics',short:'Intravitreal',heading:'A ganglion cell that senses light',evidence:'Human case report · retinitis pigmentosa',
  deck:'In the PIONEER case, a light-sensitive protein made some retinal ganglion cells responsive to light from goggles. No electrode array was implanted.',
  plane:'An injection delivers a gene vector into the vitreous. The light-sensitive channels reside in cell membranes.',
  input:'Camera goggles project changing features of the scene as pulses of amber light at 595 nm.',
  target:'Ganglion cells that express the light-gated channel ChrimsonR.',
  size:'No fixed contact pitch. The illumination pattern and the distribution of responsive cells both matter.',
  clinical:'One participant with advanced retinitis pigmentosa located and counted objects after treatment while wearing the goggles. He could not detect those objects with the treated eye alone without the goggles. A case report cannot establish a general benefit or risk rate.',
  feature:'Changing the size of a light spot changes which cells receive light. Expression varies across cells, so illumination alone cannot tell us which cells fire.',
  cites:['opto','optoChannel'],
  stages:[
   ['Cell loss','A different light detector','A healthy rod or cone starts the visual signal. In the reported patient, advanced retinitis pigmentosa had left only light perception. The approach aimed to give surviving ganglion cells a new way to respond to light.'],
   ['Delivery','An injection into the vitreous','The clinical team delivered a gene vector into the gel-filled cavity of one eye. The vector carried instructions for a light-sensitive protein. This route leaves no permanent cable or electrode array on the retina.'],
   ['Expression','The membrane becomes light-sensitive','Some ganglion cells can use the delivered instructions to make ChrimsonR, an ion channel that opens in response to light. The symbols show selected responsive cells. The study did not provide a map of every responsive cell.'],
   ['Signal','Amber pulses open ion channels','The goggles detect changes in the scene and project corresponding pulses onto the retina. Light opens the channels in responsive cells, allowing ionic current to change the membrane voltage. Spikes can then travel along the optic nerve.']
  ]
 },
 hybrid:{
  name:'Combined',short:'Light + current',heading:'Two inputs to one ganglion cell',evidence:'Ex vivo studies · rodent retina',
  deck:'Researchers paired electrical stimulation with light in optogenetically sensitized animal retinas. The illustration shows an experimental preparation outside the eye.',
  plane:'Isolated retinal tissue in a recording chamber. The hardware layout is illustrative.',
  input:'A light pattern drives an opsin. A separate electrode changes the extracellular potential.',
  target:'Ganglion cells exposed to both inputs, including cells that express the opsin.',
  size:'Research configuration. There is no human implant geometry or implantation sequence in these studies.',
  clinical:'In mouse tissue, electrical assistance increased some evoked responses, with a smaller effect in degenerated retinas. Other experiments used mouse tissue and rat retinas expressing ChrimsonR. These recordings do not establish what a person would perceive.',
  feature:'The electrical field can reach cells outside the illuminated area. Test the two inputs separately as well as together. A change in spikes depends on timing, membrane state and opsin expression.',
  cites:['hybrid1','hybrid2'],
  stages:[
   ['Tissue','A preparation outside the eye','In these experiments, investigators recorded retinal ganglion cells in isolated rodent tissue. Some cells expressed a light-sensitive protein. The chamber and electrode in this diagram show the general principle across studies.'],
   ['Light','Test the optical response','Light opens channels in responsive cells. The evoked response depends on the light pattern and the sensitivity of the particular cell. Recording with light alone provides one comparison.'],
   ['Current','Test the electrical response','An electrode produces a voltage gradient in the surrounding fluid and tissue. This influence can extend beyond cells with light-sensitive channels. A recording with the electrical input alone provides another comparison.'],
   ['Paired','Bring the two signals together','A cell that responds weakly to light can receive additional electrical drive. Paired responses can differ in spike count and timing. The measurements in rodent tissue support testing this idea without defining a clinical implantation route.']
  ]
 },
 healthy:{
  name:'Intact retina',short:'Reference', plane:'Light passes through the inner retina to the rods and cones next to the pigment epithelium.',
  target:'Rods and cones initiate the signal. Bipolar cells relay it to the ganglion cells.',
  input:'Visible light reaches the outer retina through the pupil.',
  cites:['anatomy']
 }
};
const more = [
 ['Alpha AMS','Subretinal chip · human study','Its 1,600 light-sensitive units each contain a photodiode, an amplifier and an electrode. A cable carries power from a receiver behind the ear.','alpha'],
 ['Transcorneal stimulation','Corneal electrode · human trial','Investigators tested whether repeated electrical stimulation at the front of the eye could preserve visual function in retinitis pigmentosa. The trial examined changes over time without presenting a camera image to the retina.','cornea'],
 ['Small-molecule photoswitches','Intravitreal injection · phase 1','The KIO-301 study tested a molecule designed to change shape in light and influence ion channels in ganglion cells. The six-person study focused on safety. How the molecule works in human cells remains uncertain.','switch'],
 ['Polymer nanoparticles','Subretinal delivery · rats','Light-sensitive polymer particles placed beneath the retina supported light-evoked responses in a rat model of degeneration. Their distribution determines where they can couple to remaining cells.','polymer'],
 ['Focused ultrasound','External transducer · rats','Focused sound directed at the retina evoked activity in visual areas of the brain in rats. A neural recording alone cannot tell us what the animal saw.','ultrasound'],
 ['Piezoelectric array','Retinal tissue · mouse','Here, ultrasound powers small transducers that drive electrodes. Researchers tested the resulting electrical patterns in isolated mouse retinal tissue.','piezo']
];
const keys = ['prima','argus','supra','opto','hybrid'];
const allKeys = ['healthy',...keys];
const gold = '#ffcb77', aqua = '#87e5d7', ice = '#9dd8f4', paper = '#f7f0da', faint = '#9ebbc2', slate = '#0b1a23';
const repeat = (n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const num = n => Math.round(n*10)/10;
const fmt = n => n < 10 ? '0'+n : String(n);
const rnd = seed => () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296);
const path = (d,stroke='none',width=1,fill='none',more='') =>
  `<path d="${d}" stroke="${stroke}" stroke-width="${width}" fill="${fill}" stroke-linejoin="round" stroke-linecap="round" ${more}/>`;
const circle = (x,y,r,fill,more='')=>`<circle cx="${num(x)}" cy="${num(y)}" r="${num(r)}" fill="${fill}" ${more}/>`;
const rect = (x,y,w,h,fill,more='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${more}/>`;
const ellipse = (x,y,w,h,fill,more='')=>`<ellipse cx="${num(x)}" cy="${num(y)}" rx="${num(w)}" ry="${num(h)}" fill="${fill}" ${more}/>`;
const text = (x,y,words,color=paper,anchor='start',size=17)=>`<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="${color}">${words}</text>`;
const timeline = (d,col=gold,w=2.2)=>path(d,col,w,'none','class="vs-path" stroke-dasharray="7 8"');
function commonDefs(id){
  const ramp=(n,c1,c2,r=0)=>r?
   `<radialGradient id="${id+n}" cx="34%" cy="26%" r="83%"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`:
   `<linearGradient id="${id+n}" x2="0" y2="1"><stop stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`;
  return `<defs>${ramp('gel','#193846','#0e222f',1)}${ramp('sclera','#e0d9c7','#658791')}${ramp('lens','#9dd1dd','#245264',1)}${ramp('plate','#f4e3b2','#a98351')}${ramp('gcl','#abece6','#36777c',1)}${ramp('bipolar','#fae6aa','#98713b',1)}${ramp('amacrine','#e6d1f2','#705484',1)}${ramp('trace','#ffc678','#b6673c',1)}${ramp('rod','#b4d9ee','#526fa0')}${ramp('pigment','#d99a69','#632f25')}
  <pattern id="${id}weave" width="22" height="9" patternUnits="userSpaceOnUse"><path d="M0 4 Q5 1 11 4 T22 4" stroke="#283845" stroke-width=".95" fill="none" opacity=".45"/></pattern>
  <pattern id="${id}hash" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 7 0" stroke="#cc9463" stroke-width="1" opacity=".55"/></pattern>
  <radialGradient id="${id}glow"><stop stop-color="#fff4ba" stop-opacity=".68"/><stop offset="1" stop-color="#ffb34d" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}beam" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#ffd777" stop-opacity=".04"/><stop offset="1" stop-color="#ffce77" stop-opacity=".44"/></linearGradient>
  </defs>`;
}
const paint = (id,n)=>`url(#${id+n})`;
function leader(x,y,word,X,Y,c=paper,mode='start',size=16){
  const tx=mode==='start'?x+2:x-2;
  return path(`M${x} ${y+6}H${num((x+X)*.5)}L${X} ${Y}`,c,1.2,'none','opacity=".8"')+circle(X,Y,2.6,c)+text(tx,y,word,c,mode,size);
}
function wrap(id,body,description){
  return `<svg xmlns="http://www.w3.org/2000/svg" class="vs-art" viewBox="0 0 560 410" role="img" aria-label="${description}"><title>${description}</title>${commonDefs(id)}${body}</svg>`;
}
// The ocular cutaway is a schematic through the posterior pole. Angles in this
// drawing locate the illustrations, never numerical field or clinical coordinates.
function globe(id,key,step){
  if(key==='hybrid')return chamber(id,step);
  const g=n=>paint(id,n),R=rnd(1947);
  const argus=key==='argus',prima=key==='prima',supra=key==='supra',opto=key==='opto';
  const access=step===1,seated=step>=2,on=step===3;
  const xy=(r,a)=>[num(242+r*Math.cos(a*Math.PI/180)),num(204+r*Math.sin(a*Math.PI/180))];
  const pt=(r,a)=>xy(r,a).join(' ');
  const arc=(r,a,b)=>`M${pt(r,a)}A${r} ${r} 0 ${b-a>180?1:0} 1 ${pt(r,b)}`;
  const streak=(r,a,b,stroke,w,attr='')=>path(arc(r,a,b),stroke,w,'none',attr);
  let s='';
  // Sclera and vascular coat.
  s+=circle(242,204,164,g('sclera'),'stroke="#e0e5d9" stroke-width="1.5"');
  for(let i=0;i<5;i++)s+=streak(154+i*2,-141,141,'#2c4953',.7,'opacity=".47"');
  s+=circle(242,204,153,'#633935');
  for(let i=0;i<85;i++)s+=streak(146+R()*5,-145+i*3.36,-142+i*3.36+R()*2.5,i%3?'#c67c60':'#e8b785',.8+R()*1.6,'opacity=".86"');
  s+=circle(242,204,145,'#d4a275')+circle(242,204,143,g('gel'));
  for(const [r,w,col] of [[141,3,'#a2b092'],[138,3,'#618782'],[135,2.3,'#9acaba'],[133.3,.9,'#ccdec8']]){
    s+=streak(r,-128,-19,col,w)+streak(r,16,128,col,w);
  }
  // Optic disc, sheaths, vessels and longitudinal fascicles.
  s+=path('M368 249 C397 270 441 297 546 304L546 352C445 343 391 308 354 278Q369 270 368 249Z','#879b9e',1.5,g('sclera'));
  for(let j=0;j<10;j++){
    const y=num(309+j*4.1);
    s+=path(`M${num(368-j*1.4)} ${num(251+j*2.8)}C${397-j} ${273+j*3} ${441+j} ${y-7} 546 ${y}`,j%3===0?'#68818b':'#c0c2ae',2.1);
  }
  s+=path('M363 263C407 295 437 317 546 326','#95554c',4.2);
  s+=path('M362 267C407 299 437 321 546 330','#5e4242',3.1);
  // Axon ribbons converge on the optic disc.
  for(let k=0;k<7;k++){
    const a=50+k*8;
    s+=path(`M${pt(132-k*.5,a)}A${132-k*.5} ${132-k*.5} 0 0 0 ${pt(132-k*.5,32)}Q362 ${278-k} 390 ${281+k*2}`,k%2?'#f6d8a0':'#bad3bd',.85,'none','opacity=".68"');
  }
  // Natural anterior segment. Argus is shown without a crystalline lens.
  s+=path('M109 111C29 147 29 261 109 297C147 288 158 245 160 204Q156 133 109 111Z','none',1,'#274957');
  s+=path('M109 111C29 147 29 261 109 297L114 288C45 251 45 157 114 120Z','#9bcbd3',1.3,g('lens'));
  s+=path('M75 144Q56 164 54 190','#ecffff',2.2,'none','opacity=".68"');
  for(let i=0;i<2;i++){
    s+='<g'+(i?' transform="translate(0 408) scale(1 -1)"':'')+'>';
    s+=path('M112 123 Q126 96 157 97 C170 104 175 111 173 121 Q164 115 159 128 L151 123L148 131L136 128L130 141Z','#b99374',1.1,'#764937');
    s+=path('M124 126Q112 149 115 178L123 178Q126 141 148 122Z','#d3a66a',1.8,'#ab703d');
    s+=path('M116 169L117 157L125 130','#c79665',2);
    if(!argus) for(let j=0;j<7;j++)s+=path(`M${133+5*j} ${126-j%2*3}L${131+j*5} ${151-j%2*4}`,'#89b2bb',.8);
    s+='</g>';
  }
  if(!argus){
    s+=path('M147 139 C110 144 112 265 147 269 C193 265 193 143 147 139Z','#c0d7d8',1.8,g('lens'));
    for(let j=0;j<6;j++)s+=ellipse(148,204,23-j*2.15,59-j*5.4,'none','stroke="#daeee9" stroke-width=".8" opacity=".40"');
  }
  const lift=prima&&access?29:prima&&seated?14:0;
  if(prima&&access) s+=path('M378 158Q395 202 380 244Q329 195 378 158Z','#699eb0',1,'#355c72');
  if(prima&&seated){
    s+=path('M371 182L381 182L381 224L371 224Z','#ffe8a6',1.4,g('plate'));
    for(let i=0;i<8;++i)s+=rect(371,184+i*5,2.8,3,slate);
  }
  const macula=`M${pt(136,-19)} C${384-lift} 176 ${384-lift} 226 ${pt(136,16)}`;
  s+=path(macula,'#608e84',6.2)+path(macula,'#a4c8aa',2.5);
  if(prima&&access) {
    s+=timeline('M168 47 C228 126 310 122 365 166 Q381 173 371 198',ice,2.4);
    s+=path('M367 189L370 201L377 191',ice,2.1);
  }
  if(argus&&step>0){
    s+=streak(171,-125,-55,'#8b9b94',6)+streak(171,-125,-55,'#efdeb7',1.5);
    s+='<g transform="translate(259 28) rotate(6)">';
    s+=rect(-27,-10,54,18,g('plate'),'rx="5" stroke="#f3dcb6" stroke-width="1.4"');
    for(let i=0;i<3;i++)s+=ellipse(-64,5,28-i*3.7,10-i*2.1,'none','stroke="#f4c776" stroke-width="1.6"');
    s+='</g>';
    let lead=access?'M236 27Q200 20 168 41C171 96 230 93 264 119':'M236 27Q200 20 168 41C171 96 312 75 360 174';
    s+=path(lead,'#685745',8)+path(lead,'#b9c6c4',5);
    if(on)s+=timeline(lead,gold,2.4);
    if(access) s+=path('M264 119L289 130L283 143L256 133Z','#ffdb86',2,g('plate'));
    if(seated) {
      s+=streak(129,-14,12,gold,7);
      for(let i=0;i<6;i++)s+=circle(...xy(132,-10+3.8*i),2.1,'#2c323a');
      s+=path(`M${pt(123,-12)}L${pt(160,-12)}`,'#f8ddbe',3)+circle(...xy(123,-12),4,paper);
    }
  }
  if(supra&&step>0){
    s+=streak(154,-92,12,'#bdc3ae',7);
    if(access) s+=timeline(arc(154,-92,12),ice,4);
    if(seated){
      s+=streak(154,-51,12,gold,6.5);
      for(let j=0;j<8;j++)s+=streak(152,-44+j*7,-40.5+j*7,'#483c2e',2.5);
      const cable='M338 84Q303 43 260 47 Q227 15 311 14H418';
      s+=path(cable,'#a3bbbd',6.3);
      if(on)s+=timeline(cable,gold);
    }
  }
  if(opto&&access){
    s+=path('M151 18L194 107','#d6e7df',3.4);
    s+=path('M175 12L165 24L143 35L135 19L166 3Z','#8eabb6',1.5,g('sclera'));
    for(let i=0;i<85;i++){
      let t=R(),r=(R()-.5)*Math.sqrt(t);
      s+=circle(194+74*t+120*r,107+117*t-38*r,1.3+R()*1.4,ice,'opacity=".8"');
    }
  }
  if(opto&&seated){
    for(let i=-8;i<=8;i++) if(i%4!=2) s+=circle(...xy(134,i*1.65),2.05,gold);
  }
  if(on&&(prima||opto)){
    const far=prima?369:374;
    const beam=`M6 179L51 179L118 186L176 191L${far} 203L176 217L118 222L51 229L6 229Z`;
    s+=path(beam,'#ffcf87',.9,'#ffce72','opacity=".33"');
    for(const k of [-1,1]){
      s+=timeline(`M6 ${204+16*k}L51 ${204+16*k}L125 ${204+13*k}L174 ${204+10*k}L${far} ${204+k}`,gold,1.8);
    }
    s+=text(214,175,prima?'880 nm':'595 nm',gold,'start',17);
  }
  if(on){
    s+=circle(prima?369:supra?392:373,202,39,g('glow'),'class="vs-flare"');
    s+=timeline('M370 208Q369 258 379 269Q442 320 543 323',aqua,2.5);
  }
  let head=step===0?'Macula':({
     prima:access?'Fluid pocket':'PRIMA chip',argus:access?'Array':'Retinal tack',supra:access?'Open pocket':'Array',opto:access?'Vector':'Target cells'
  })[key];
  const site=step===0?[378,198]:({
    prima:access?[370,198]:[381,202],argus:access?[281,138]:xy(146,-12),
    supra:[396,197],opto:access?[266,197]:[374,194]
  })[key];
  s+=leader(543,168,head,...site,gold,'end',17);
  s+=leader(544,90,supra&&step>=2?'Lead':'Sclera',...(supra&&step>=2?[321,68]:xy(159,-32)),paper,'end');
  s+=leader(544,242,step===0?'Choroid':'Retina',...xy(step===0?149:136,10),paper,'end');
  const nerveColor=on?aqua:paper;
  s+=path('M542 362H483L464 314',nerveColor,1.15)+circle(464,314,2.6,nerveColor)+text(542,381,'Optic nerve',nerveColor,'end',17);
  if(argus&&step>0)s+=leader(16,28,'Receiver coil',194,26,gold);
  else if(opto&&access)s+=leader(18,30,'Injection',181,81,ice);
  else if(prima&&access)s+=leader(20,37,'Entry',174,59,ice);
  else if(supra&&step>=2)s+=text(433,20,'To receiver',gold,'start',15);
  else if(step===0)s+=leader(17,37,'Retina',...xy(137,-108),aqua);
  else s+=leader(17,37,'Choroid',...xy(149,-108),'#e9ad8a');
  s+=leader(12,118,'Cornea',56,158,paper);
  s+=leader(10,293,'Iris',118,241,paper);
  if(!argus)s+=leader(23,351,'Lens',142,256,paper);
  if(!(opto&&access))s+=text(203,249,'Vitreous cavity',faint,'start',16);
  return wrap(id,s,catalog[key].name+' • '+catalog[key].stages[step][1]+'. '+catalog[key].stages[step][2]);
}
function chamber(id,step){
  const light=step===1||step===3,stim=step>=2, g=n=>paint(id,n);
  let s=rect(77,159,403,165,g('gel'),'rx="5"')+path('M62 124V337H495V124','#7b9daa',13)+path('M71 124V328H486V124','#d1e2dc',2);
  s+=path('M71 160Q80 167 93 166H465Q478 166 486 160','#91c5d4',1.5);
  s+=rect(106,283,349,39,g('sclera'),'rx="3"')+rect(116,258,329,24,'#406061','rx="3"');
  for(let i=0;i<20;i++)s+=ellipse(127+16*i,269,5.8,8.1,g('bipolar'));
  for(let i=0;i<14;i++)s+=circle(131+23*i,251,9.5,g('gcl'));
  for(let i=0;i<14;i+=2)s+=circle(131+23*i,243,2.5,gold);
  s+=rect(184,21,112,70,g('sclera'),'rx="4"')+rect(195,53,90,15,'#5c747c')+path('M182 90L215 130H265L298 90Z','#c2d5d1',2,'#43575c')+rect(212,130,56,7,light?gold:ice);
  if(light){
    s+=path('M216 136L264 136L285 251L202 251Z','none',0,g('beam'))+timeline('M240 143V247',gold,2.1)+circle(241,249,41,g('glow'));
  }
  s+=path('M438 42L453 53L325 218L303 238L315 209Z','#cbe1dc',1.7,'#497083')+path('M443 46L303 238',aqua,1.9);
  s+=path('M106 70H139L170 204','#b0ccd0',8)+rect(156,197,32,11,g('plate'),'rx="2"');
  if(stim)s+=timeline('M103 70H139L170 204')+path('M171 209Q189 233 215 238',gold,1.6);
  s+=leader(13,29,'Electrode',142,80,stim?gold:paper);
  s+=leader(544,34,'Recording',396,115,aqua,'end');
  s+=text(318,107,light?'Light on':'Light off',light?gold:faint,'middle',16);
  s+=leader(545,392,'Retina',403,256,paper,'end');
  s+=leader(14,393,'Chamber fluid',92,206,ice);
  return wrap(id,s,catalog.hybrid.stages[step][1]+'. '+catalog.hybrid.stages[step][2]);
}
// Aligned posterior-wall sections. Repeated cells are representative anatomies.
// Their locations are not entries in the generated single-cell graph.
function section(id,key,step){
  const R=rnd(692),g=n=>paint(id,n);
  const argus=key==='argus',prima=key==='prima',supra=key==='supra',opto=key==='opto',hyb=key==='hybrid',healthy=key==='healthy';
  const access=step===1,seated=step>=2,on=step===3;
  const express=opto&&seated||hyb,optical=on&&(prima||opto)||hyb&&(step===1||on)||healthy;
  const epi=argus&&seated||hyb,wet=prima&&access,raised=wet?23:0;
  const H=404,W=349,X=192;
  const clip=id+'crop';
  let s=`<defs><clipPath id="${clip}"><rect x="${X}" y="6" width="${W}" height="398"/></clipPath></defs><g clip-path="url(#${clip})">`;
  s+=rect(X,6,W,H,g('gel'));
  // Outer coats and RPE.
  if(!hyb){
    const pocket=supra&&step>=1;
    const wallY=pocket?377:354;
    s+=rect(X,302,W,51,'#452d30');
    for(let i=0;i<15;i++){
      const y=310+i*2.9+rnd(51+i)()*2;
      s+=path(`M184 ${num(y)}q34 -8 65 0t68 0t70 0t60 0t110 0`,i%3?'#b66f5d':'#6f4553',i%4===0?3:1.1,'none','opacity=".72"');
    }
    for(let i=0;i<10;i++){
      let cx=196+37*i, cy=324+(i%2)*14+5*R(), rad=R()*6;
      s+=ellipse(cx,cy,13+rad,6+rad/2,'#432731','stroke="#da8d73" stroke-width="2"');
      for(let k=0;k<3;k++)s+=ellipse(cx-7+k*7,cy-2+4*R(),3,2.4,'#ad5a4c');
    }
    s+=rect(X,wallY,W,60,g('sclera'))+rect(X,wallY,W,60,g('weave'));
    for(let j=0;j<8;j++)s+=path(`M${X-14} ${wallY+j*8}q26 -7 74 0t72 0t93 0t130 0`,'#ede5ce',1,'none','opacity=".64"');
    s+=rect(X,295,W,14,prima?'#493537':'#321e27');
    for(let j=0;j<27;j++){
      const x=191+13*j;
      if(prima&&(j>2&&j<24))continue;
      s+=rect(x,295+num(R()*2),12.5,13,g('pigment'),'rx="2"')+ellipse(x+6,302,2.5,3.8,'#432723');
      for(let v=0;v<4;v++)s+=path(`M${x+v*3} 298l-1 ${num(-5-R()*4)}`,'#996145',.95);
    }
    s+=path(`M${X} 310h${W}`,'#dfba87',1.5);
    if(pocket){
      if(access)s+=rect(X,354,W,23,'#3a6979')+timeline(`M${X} 365h326`,ice,2);
      else{
        s+=rect(X,355,W,21,'#7899a2','stroke="#aac4c8" stroke-width="1.2"')+rect(221,353,287,10,g('plate'),'rx="3"');
        s+=path('M368 358V370H542','#c9a273',2.6);
      }
    }
  } else {
    s+=rect(X,290,W,23,'#6998a9')+path('M192 293H541','#d3e3e4',2);
    s+=rect(X,314,W,90,'#102835');
    for(let i=0;i<11;i++)s+=rect(197+i*33,313,15,90,'#1b3a46');
  }
  // Loss of the outer retina is deliberately distinct from normal rods and cones.
  if(wet){
    s+=rect(X,208,W,88,'#245264')+timeline('M196 266H491',ice,2);
    for(let i=0;i<23;i++)s+=circle(192+340*R(),257+33*R(),R()*1.9,ice,'opacity=".56"');
  }
  if(!healthy&&!hyb){
    let top=239-raised,end=wet?246:prima&&seated?270:295;
    s+=rect(X,top,W,end-top,'#393637')+rect(X,top,W,end-top,g('hash'));
    for(let i=0;i<84;i++)s+=ellipse(X+W*R(),top+3+(end-top-6)*R(),2+3*R(),.5+1.6*R(),'#daa071','opacity=".46"');
  }
  if(prima&&seated){
    s+=rect(X,271,W,24,'#475c67','rx="2" stroke="#7c9eb2" stroke-width="1"');
    for(let j=0;j<5;j++){
      let x=114+j*100;
      s+=rect(x+1,273,97,19,'#304657')+rect(x+7,277,40,11,'#73899a')+rect(x+53,277,40,11,'#73899a');
      s+=rect(x+36,268,28,7,g('plate'),'rx="2"')+rect(x-4,268,8,7,ice,'rx="1.4"');
      s+=path(`M${x+50} 274v17h-50v-17`,'#a2b8be',1);
    }
  }
  // Neuronal tissue and Müller processes.
  s+=`<g transform="translate(0 ${-raised})">`;
  s+=rect(X,79,W,161,'#17323d')+rect(X,87,W,54,'#1e404a')+rect(X,142,W,35,'#142b36')+rect(X,180,W,59,'#27383e');
  for(let j=0;j<15;j++){
    const x=184+j*26;
    s+=path(`M${x-11} 80 Q${x} 85 ${x-4} 120 T${x} 178 Q${x+12} 213 ${x+6} 240 M${x+9} 80Q${x} 86 ${x-4} 120`,'#75a7a0',3.4,'none','opacity=".19"');
  }
  // Retinal nerve fiber layer.
  for(let j=0;j<8;j++)s+=path(`M179 ${80+1.4*j}q48 -2 81 0t84 0t84 0t119 0`,j%3?'#599da0':'#b0c8a8',1.13);
  s+=path('M192 78H541','#c4d5bd',1.4);
  // Hold soma positions constant across all stages, even as the geometry below changes.
  const B=rnd(2712),jitter=(a=2)=>Math.round((2*B()-1)*a);
  // Bipolar cells have branching dendritic terminals and stratified axon endings.
  for(let i=0;i<25;i++){
    let x=188+15*i+jitter(3),y=204+17*(i%2)+jitter(3),ty=149+17*(i%2)+jitter(3);
    const goldCell=i===11||i===12;
    s+=path(`M${x} ${y} Q${x-7} 192 ${x} ${ty} M${x} ${y} Q${x+4} 228 ${x-2} 237`,'#dbb978',1.75);
    for(let k=-2;k<3;k++){
      let tx=x+6*k+jitter(),ty2=ty+num(B()*6-3);
      s+=path(`M${x} ${ty+6}Q${x+5*k} ${ty+5} ${tx} ${ty2}`,'#c7a26c',1.18);
      s+=circle(tx,ty2,1.5,'#ffe0a4');
      s+=path(`M${x-1} 232L${x-1+3*k} 239`,'#e1bf81',1.12);
    }
    s+=ellipse(x,y,5.7+jitter(1)*.65,8.3+jitter(1),g('bipolar'),'stroke="#ddc487" stroke-width=".8"')+ellipse(x+.5,y-.7,3.4,5,'#7e553d','opacity=".8"');
    if(goldCell&&prima&&on)s+=circle(x,y,21,g('glow'),'class="vs-flare"');
  }
  // Amacrines and their lateral arborizations.
  for(let j=0;j<11;j++){
    const x=186+36*j+jitter(6),y=187+j%2*3+jitter();
    for(let branch=0;branch<3;branch++)s+=path(`M${x} ${y}q${branch*2} -13 -6 -13t-36 ${-2-branch*4}m42 ${15+branch*4}q0 -13 9 -15t39 ${-2-branch*3}`,'#c0a2cb',.9,'none','opacity=".77"');
    s+=ellipse(x,y,8.3,6.6,g('amacrine'))+ellipse(x-1,y+1,4.4,4.9,'#5c5073');
  }
  // Ganglion cell somata, branching dendrites, and stalks into horizontal axons.
  let opsinX,opsinY,signalX,signalY;
  for(let i=0;i<15;i++){
    const x=194+i*24+jitter(3),y=106+(i%2)*20+jitter(3),yd=151+(i%3)*5+jitter(4);
    if(i===4){opsinX=x;opsinY=y-10;}
    if(i===7){signalX=x;signalY=y-3;}
    s+=path(`M${x} ${y-3} Q${x+3} ${y-22} ${x-12} ${82+i%6}L181 ${81+i%7}`,'#89c8c0',1.4,'none','opacity=".79"');
    for(const m of [-1,1]){
      s+=path(`M${x} ${y+3} Q${x+12*m} ${yd} ${x+22*m} ${yd-4}t${31*m} ${-4+i%10}`,'#66afa9',1.6);
      for(let t=0;t<3;t++)s+=path(`M${x+21*m} ${yd-4}q${6*m} ${t-5} ${18*m} ${-7+7*t}t${16*m} ${1-t}`,'#92c9c4',.95,'none','opacity=".85"');
    }
    s+=ellipse(x,y,10+(i%3===0?1.7:0)+jitter(1),10+jitter(1),g('gcl'),'stroke="#85c5be" stroke-width="1"');
    s+=ellipse(x-1,y+.4,6,6.5,'#254954','opacity=".78"')+circle(x-.5,y-2.4,1.7,'#a6d6cc');
    if(express&&[2,4,6,7,9,12].includes(i)){
      for(let j=0;j<5;j++){
        const ang=(j*.63)+.32;
        s+=circle(x+10*Math.cos(ang),y-10*Math.sin(ang),2.05,gold);
      }
      if(optical&&[6,7].includes(i))s+=circle(x,y,30,g('glow'),'class="vs-flare"');
    } else if(i===7&&on&&!hyb&&!opto)s+=circle(x,y,24,g('glow'),'class="vs-flare"');
  }
  if(on||healthy)s+=timeline(`M${signalX} ${signalY}Q${signalX+3} ${signalY-19} ${signalX-12} 85L196 85`,aqua,1.8);
  s+='</g>';
  if(healthy){
    // Horizontal interneurons run across photoreceptor terminals in the outer plexiform layer.
    s+=rect(X,240,W,55,'#162c36');
    for(let i=0;i<6;i++){
      const x=218+60*i,y=228+jitter(1);
      for(const side of [-1,1]){
        s+=path(`M${x} ${y}q${side*14} 8 ${side*46} 6t${side*25} 3`,'#efac94',1.3);
        for(let j=0;j<5;j++)s+=path(`M${x+side*(12+j*10)} 234q${3*side} 2 0 6`,'#f1bba2',.9);
      }
      s+=ellipse(x,y,7,4.8,g('trace'),'stroke="#f1c19e" stroke-width=".6"')+ellipse(x-.5,y,4,2.9,'#773f37');
    }
    for(let i=0;i<35;i++){
      const x=X+i*10+4,cone=i%4===2,y=cone?248:254,col=cone?gold:ice;
      s+=rect(x-2.8,238,5.6,3.6,col,'rx="1.3"');
      s+=path(`M${x} 239V272`,col,1.15)+ellipse(x,y,cone?4.9:3.7,6.7,g(cone?'bipolar':'rod'));
      s+=ellipse(x,y,2.5,4,'#283c47','opacity=".7"');
      s+=ellipse(x,266,cone?4.1:2.9,6.7,col);
      if(cone)s+=path(`M${x-3.7} 273h7.4l-2 20h-3.4Z`,col,1,'#b08651');
      else s+=rect(x-2.5,273,5,21,'#6492af','rx="1"');
      for(let j=0;j<8;j++)s+=path(`M${x-1.8} ${274+2.45*j}h3.6`,col,.85);
    }
  }
  if(opto&&access){
    for(let j=0;j<34;j++)s+=circle(315+100*R(),11+62*R(),1.6+1.6*R(),ice,'opacity=".86"');
  }
  if(argus&&access)s+='<g transform="rotate(6 286 33)">'+rect(X-30,30,207,17,'#81969c','rx="4"')+rect(267,41,96,10,g('plate'),'rx="2"')+'</g>';
  if(epi){
    const x=hyb?410:287,w=hyb?68:163;
    s+=rect(hyb?408:221,44,hyb?148:318,18,'#638391','rx="6" stroke="#b4c9c7"');
    s+=rect(x,57,w,10,g('plate'),'rx="3"')+path(`M${x+w/2} 62V51H545`,'#efc587',1.8);
  }
  // Signal traces are qualitative paths. No potential or field magnitude is encoded.
  if(optical){
    const reach=prima?270:healthy?292:111;
    const col=healthy?paper:gold;
    s+=path(`M312 6H399L383 ${reach}H334Z`,'none',0,g('beam'));
    for(let j=0;j<3;j++)s+=timeline(`M${323+j*34} 8L${340+j*17} ${reach-4}`,col,1.8);
    if(prima||healthy)s+=circle(361,reach-2,43,g('glow'),'class="vs-flare"');
  }
  if(prima&&on)for(let i=0;i<3;i++) for(const k of [-1,1]){
    s+=timeline(`M${364+k*3} 269C${364+k*8} ${239-i*30} ${364+k*46} ${236-i*29} ${364+k*50} 269`,gold,i===1?2.1:1.25);
  }
  if((argus&&on||hyb&&seated)){
    const x=hyb?441:368;
    for(let j=-2;j<3;j++)s+=timeline(`M${x+j*12} 67Q${x+j*34} 87 ${x+j*65} ${137-Math.abs(j)*14}`,gold,1.55);
  }
  if(supra&&on)for(let j=-2;j<3;j++)s+=timeline(`M${366+j*33} 354Q${366+j*73} 246 ${366+j*102} ${128-Math.abs(j)*17}`,gold,1.7);
  s+='</g>';
  // Maintain label registers so two sections can be inspected side by side.
  function mark(y,word,col=paper,target=y){
    const tx=15;
    s+=text(tx,y+5,word,col,'start',16.5);
    s+=path(`M167 ${y}L188 ${target}`,col,1.2)+circle(188,target,2.12,col);
  }
  mark(23,hyb?'Bath fluid':optical?(prima?'880 nm light':healthy?'Visible light':'Amber light'):opto&&access?'Gene vector':'Vitreous side',optical?gold:faint);
  if(epi||argus&&access){
    const y=argus&&access?47:62;
    mark(53,'Electrode',gold,y);
    s+=path(`M188 ${y}H${hyb?416:argus&&access?275:297}`,gold,1.1)+circle(hyb?416:argus&&access?275:297,y,2.3,gold);
  }
  if(opto&&seated)mark(53,'ChrimsonR',gold,53);
  if(opto&&seated)s+=path(`M188 53H240L${opsinX} ${opsinY}`,gold,1.2)+circle(opsinX,opsinY,2.5,gold);
  mark(85-raised,'Axon bundles',aqua);
  mark(116-raised,'Ganglion cells',aqua);
  mark(155-raised,'Inner synapses',paper);
  mark(186-raised,'Amacrine cells','#d9bde8');
  mark((healthy?211:218)-raised,'Bipolar cells','#f1d593');
  if(!hyb){
    if(healthy){mark(237,'Horizontal cells','#f1bba2',231);mark(264,'Rods &amp; cones',ice);}
    else if(wet)mark(261,'Fluid pocket',ice);
    else if(prima&&seated){
      mark(250,'Residual layer',faint);
      mark(277,'PRIMA chip',gold);
    }else mark(263,'Rod/cone loss',faint);
    mark(302,healthy?'RPE':prima?'RPE loss':'RPE remnant','#e0ac8e');
    mark(331,'Choroid','#e5a793');
    if(supra&&step>0){
      mark(362,access?'Pocket':'Electrode',access?ice:gold);
      if(!access)s+=path('M188 362L231 358',gold,1.2)+circle(231,358,2.3,gold);
    }
    mark(389,'Sclera',paper);
  }else {
    mark(266,'Explant edge',faint);
    mark(303,'Support',ice);
    s+=text(208,365,'Isolated retina',faint,'start',17);
  }
  const q=catalog[key];
  return wrap(id,s,q.name+' cross section, with the vitreous side above. '+(step>=2||healthy?q.plane:q.stages[step][2]));
}
// Magnified interface plates. The contact counts and nominal device dimensions
// are sourced. Wiring, tissue, photodiode boundaries and molecule shapes are
// explanatory drawings rather than manufacturer masks or measured cell data.
const closeups={
 prima:['Pixel','A single photovoltaic pixel','The two photodiodes are connected in series. Light produces a voltage between the center and the surrounding return. The 100 µm dimension spans the entire pixel. Only part of its face supplies current. The internal layout is schematic.','primaCircuit'],
 argus:['Array','Sixty physical contacts','Spacing is measured between the centers of neighboring disks. This diagram shows physical positions. The 2013 FDA description lists 55 enabled contacts. The drawing shows all 60 without assigning active channels.','argusLabel'],
 supra:['Array','Stimulating and return electrodes','The array carries 44 small platinum disks and two larger returns. The silicone carrier is 0.6 mm thick. This plan view follows the staggered pattern in the trial illustration. Contact positions are approximate.','supraSurg'],
 opto:['Channel','Turning light into membrane current','ChrimsonR is a light-gated channel. When the cell interior is negative, opening the channel allows a net inward flow of positive charge. The cell moves closer to its firing threshold. The shapes represent channel states.','optoChannel'],
 hybrid:['Inputs','Two ways to change membrane voltage','Light opens channels in an opsin-expressing cell. An electrode changes the voltage outside the cell. Both affect the difference in voltage across the membrane. Whether a spike occurs depends in part on the timing of the two inputs.','hybrid2']
};
function closeup(id,key) {
  const g=n=>paint(id,n),[,heading,desc]=closeups[key];
  let s='';
  const ruler=(l,r,h,t)=>path(`M${l} ${h-9}v18M${l} ${h}H${r}M${r} ${h-9}v18`,paper,1.2)+text((l+r)*.5,h-11,t,paper,'middle',18);
  if(key==='prima'){
    const cx=280, cy=217, side=117;
    const plate=(w,fill,c,strokeW)=>{
      const h=w/Math.sqrt(3);
      return path(`M${cx} ${num(cy-2*h)}l${w} ${num(h)}v${num(2*h)}l${-w} ${num(h)}l${-w} ${num(-h)}v${num(-2*h)}Z`,c,strokeW,fill);
    };
    s+=ruler(cx-side,cx+side,48,'100 µm');
    for(const x of [cx-side,cx+side])s+=path(`M${x} 62V137`,'#5f8490',1,'none','stroke-dasharray="3 5"');
    s+=plate(side,'#5b7e85','#d9f5ef',1.4)+plate(111,'#254049','#c6eca6',1.3)+plate(104,'#152c36','#112630',1);
    for(const sign of [-1,1]){
      s+='<g transform="translate(280 217) scale('+sign+' 1)">';
      s+=path('M8 -110L98 -57V57L8 110V42C60 22 60 -22 8 -42Z','#749daa',1.2,'#3a5366');
      for(let i=0;i<16;i++){
        const x=12+i*5.4,y=108-(x-9)*.58,z=x<42?Math.sqrt(42*42-x*x):0;
        s+=path(`M${num(x)} ${num(-y)}V${num(-z)}M${num(x)} ${num(z)}V${num(y)}`,'#6d8e9d',1.06);
      }
      s+=path('M10 -103L92 -54V54L10 103',ice,1.2,'none','opacity=".8"')+'</g>';
    }
    s+=circle(cx,cy,37,'#182a36','stroke="#c7a461" stroke-width="2"')+circle(cx,cy,31,g('plate'),'stroke="#fae4a8" stroke-width="1.4"');
    for(let i=0;i<4;i++)s+=circle(cx,cy,9+6*i,'none','stroke="#674c2d" stroke-width=".65" opacity=".36"');
    s+=leader(16,120,'Local return',166,163,ice,'start',17);
    s+=leader(16,279,'Photodiode 1',222,257,ice,'start',17);
    s+=leader(544,121,'Photodiode 2',339,173,ice,'end',17);
    s+=leader(544,276,'Active contact',293,224,gold,'end',17);
    s+=text(280,392,'Pixel face toward the neural retina',faint,'middle',17);
  }else if(key==='argus'){
    const X=104,Y=118,p=40,r=p*100/575;
    s+=path('M36 214Q51 92 93 92H475Q500 92 502 122L504 185Q510 201 560 200V238Q509 237 504 256L502 314Q502 345 475 345H93Q51 345 36 214Z','#a3c1ca',1.4,'#294759');
    for(let j=0;j<6;j++){
      const y=Y+p*j;
      for(let i=0;i<10;i++){
        const x=X+p*i;
        s+=circle(x,y,r+2.8,'#192e39','stroke="#4c6671" stroke-width="1"');
        s+=circle(x,y,r,g('plate'),'stroke="#ffda92" stroke-width="1.1"');
      }
    }
    s+=circle(66,218,13.2,'#16242a','stroke="#93a5ac" stroke-width="3"');
    s+=leader(14,42,'200 µm disk',X,Y,gold,'start',17);
    s+=path('M263 108V65M303 108V65M263 74H303',paper,1.4);
    s+=text(283,53,'≈575 µm pitch',paper,'middle',17);
    s+=leader(543,40,'Carrier',478,95,ice,'end',17);
    s+=text(280,388,'6 rows × 10 platinum contacts',paper,'middle',18);
  }else if(key==='supra'){
    // Allen et al., figure 1B. Rotate the clinical view to fit the long axis.
    s+=rect(48,112,456,192,'#244453','rx="22" stroke="#b6cfca" stroke-width="1.9"');
    s+=rect(52,116,448,184,'none','rx="18" stroke="#5e7b87" stroke-width="1.3"');
    s+=path('M490 274Q527 282 554 274','#668795',17)+path('M490 274Q527 282 554 274','#d1d8ca',2);
    for(let i=0;i<8;i++){
      const x=74+i*41.6;
      for(let j=0;j<6-i%2;j++){
        const y=133+30*j+(i%2)*15;
        s+=circle(x,y,13.6,'#18323c','stroke="#6f9ba7" stroke-width="1"')+circle(x,y,12,g('plate'));
        s+=circle(x-1.6,y-1.6,8.5,'none','stroke="#f9e6b7" stroke-width=".7" opacity=".7"');
      }
    }
    for(const y of [170,246])s+=circle(435,y,26,'#112c38','stroke="#a9ccda" stroke-width="1.2"')+circle(435,y,24,g('lens'),'stroke="#c7efe5" stroke-width="1.2"');
    s+=path('M16 55H161M74 55V133',gold,1.2)+circle(74,133,2.6,gold)+text(16,49,'44 contacts · 1 mm',gold);
    s+=path('M540 55H415M435 55V170',ice,1.2)+circle(435,170,2.6,ice)+text(540,49,'2 returns · 2 mm',ice,'end');
    s+=ruler(48,504,365,'19 mm');
    s+=path('M519 112h17M519 304h17M527 112V304',paper,1.1);
    s+='<g transform="rotate(-90 523 208)">'+text(523,208,'8 mm',paper,'middle',17)+'</g>';
  }else if(key==='opto'){
    s+=rect(15,68,530,118,'#122a35')+rect(15,186,530,147,'#1e4249');
    s+=text(26,52,'Closed',faint,'start',21)+text(532,52,'Open in amber light',gold,'end',21);
    s+=text(29,98,'Outside',paper,'start',16)+text(29,311,'Cell interior',paper,'start',16);
    s+=rect(14,183,532,48,'#293a4a');
    for(let j=0;j<38;j++){
      const x=23+j*13.9;
      for(const sign of [-1,1]){
        s+='<g transform="translate('+num(x)+' 206) scale(1 '+sign+')">';
        s+=path('M-2 18V9l2 -6M2 18V8L4 3','#79afac',2.2)+circle(0,23,5.9,g('gcl'));
        s+='</g>';
      }
    }
    for(const pos of [147,412]){
      s+=rect(pos-40,175,80,72,'#1b393f');
      const open=pos>300;
      for(const sign of [-1,1]){
        s+='<g transform="translate('+pos+' 206) scale('+sign+' 1)">';
        const gap=open?16:0;
        s+=path(`M${gap} -8C${gap} -26 32 -25 24 -52Q45 -74 58 -47L49 -20Q40 -4 55 26Q50 74 23 53Q30 31 ${gap} 9Z`,gold,1.6,g('plate'));
        s+=path(`M${gap+14} -7C${gap+14} -17 43 -24 34 -48M${gap+14} 0C${gap+14} 20 42 22 33 48`,'#8e6232',3.8,'none','opacity=".7"');
        s+='</g>';
      }
    }
    s+=path('M302 68H360L451 181H388Z','none',0,g('beam'))+timeline('M328 69L402 164',gold);
    s+=text(276,110,'595 nm',gold,'middle',17);
    s+=timeline('M412 104V294',aqua,2.1)+path('M405 288L412 298L419 288',aqua,2);
    for(const [x,y] of [[140,134],[194,104],[371,123],[418,111],[412,171],[412,226],[412,271],[453,294]]){
      s+=circle(x,y,9,'#2e5b69','stroke="#8fdfdb" stroke-width="1.5"')+path(`M${x-4} ${y}h8M${x} ${y-4}v8`,paper,1.3);
    }
    s+=text(278,374,'Positive ions cross the open channel',paper,'middle',19);
  }else{
    // Two physically distinct inputs, one cell. No quantitative timing implied.
    s+=rect(230,44,300,306,g('glow'),'opacity=".14"');
    for(let i=0;i<6;i++){
      const x=60+i*51,y=307+i*6;
      s+=path(`M258 250Q${190+i*22} ${277+i*6} ${x} ${y}`,'#4d8f8f',4.2);
      for(const sign of [-1,1]){
        const tx=x+sign*18-7,ty=y+(sign===1?15:6);
        s+=path(`M${x} ${y}Q${x+sign*11} ${y+2} ${tx} ${ty}l${sign*9} 10M${tx} ${ty}l${-sign*5} 9`,'#70acaa',2.1);
      }
    }
    s+=path('M282 253C398 260 385 362 534 317','#3c8487',16)+path('M282 253C398 260 385 362 534 317','#8ad7cf',4);
    s+=ellipse(267,245,94,74,g('gcl'),'stroke="#86d8d1" stroke-width="3"');
    s+=ellipse(261,255,52,45,'#204655','opacity=".85"')+circle(245,239,9,'#8ccaca');
    for(let j=0;j<7;j++){
      const a=(-171+j*17)*Math.PI/180;
      s+=circle(267+94*Math.cos(a),245+74*Math.sin(a),6.4,g('plate'));
    }
    s+=path('M47 52H121L251 172L179 219Z','none',0,g('beam'))+timeline('M82 52L219 182',gold,2.3);
    s+=text(21,36,'Light',gold,'start',19);
    s+=rect(332,60,211,20,'#568293','rx="4"')+rect(338,73,109,16,g('plate'),'rx="3"');
    s+=text(539,42,'Electrode',paper,'end',19);
    for(let i=0;i<5;i++)s+=timeline(`M${342+23*i} 90Q${299+52*i} 124 ${285+52*i} 184`,ice,1.65);
    s+=leader(17,161,'Opsin',187,205,gold,'start',17);
    s+=leader(542,260,'Axon',427,319,aqua,'end',17);
    s+=timeline('M337 266C400 285 407 356 535 317',aqua,2.5);
    s+=text(280,399,'One ganglion cell in isolated tissue',paper,'middle',18);
  }
  return wrap(id,s,catalog[key].name+' · '+heading+'. '+desc);
}

// Rectangular overlap for a single site, measured in the tangent plane (µm).
// Integrate the chord analytically, including sites clipped by the user window.
const hex=y=>[[0,-2*y],[50,-y],[50,y],[0,2*y],[-50,y],[-50,-y]];
const outline=hex(50/Math.sqrt(3));
const dims=[['PRIMA','100 µm pixel','primaAccess'],['Argus II','200 µm disk','argusSize'],['Suprachoroidal','1,000 µm disk','supraSurg']];
function quadrant(x,y,r){
  const a=Math.min(r,Math.abs(x)),b=Math.min(r,Math.abs(y)),k=Math.min(a,Math.sqrt(r*r-b*b));
  const prim=u=>.5*(u*Math.sqrt(Math.max(0,r*r-u*u))+r*r*Math.asin(u/r));
  return Math.sign(x)*Math.sign(y)*(k*b+prim(a)-prim(k));
}
function diskWindow(x,y,r){
  const F=(a,b)=>quadrant(x+a,y+b,r);
  return F(135,80)-F(-135,80)-F(135,-80)+F(-135,-80);
}
function pixelWindow(x,y){
  let points=outline;
  for(const [dim,end,side] of [[0,x-135,1],[0,x+135,-1],[1,y-80,1],[1,y+80,-1]]){
    const next=[];
    points.forEach((u,j)=>{
      const v=points[(j+1)%points.length];
      const a=(u[dim]-end)*side>=0,b=(v[dim]-end)*side>=0;
      if(a)next.push(u);
      if(a!==b){
        const t=(end-u[dim])/(v[dim]-u[dim]);
        next.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);
      }
    });
    points=next;
  }
  return Math.abs(points.reduce((sum,p,i)=>{
    const q=points[(i+1)%points.length];
    return sum+p[0]*q[1]-p[1]*q[0];
  },0))*.5;
}
function footprint(i){
  const title=dims[i][0];
  let s='';
  for(let j=-5;j<=5;j++){
    s+=path(`M-550 ${j*100}H550M${j*100} -520V520`,'#1c3540',2.4);
  }
  const shape=(x,y,active)=>i?
    circle(x,y,i===1?100:500,active?'#876237':slate,`stroke="${active?gold:'#537078'}" stroke-width="${active?6:3}"`):
    path('M'+outline.map(v=>num(x+v[0])+' '+num(y+v[1])).join('L')+'Z',active?gold:'#405b63',active?5:2,active?'#876237':'#10242f');
  if(i===0)for(let j=-6;j<=6;j++)for(let k=-6;k<=6;k++){
    const x=k*100+(j%2)*50,y=j*50*Math.sqrt(3);
    if(x!==0||y!==0)s+=shape(x,y,false);
  }
  if(i===1)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)if(j!==0||k!==0)s+=shape(j*575,k*575,false);
  s+=shape(0,0,true);
  s+=path('M-18 0H18M0 -18V18',gold,4.5);
  s+='<g class="vs-plate-window">'+rect(-135,-80,270,160,'#67eadc','fill-opacity=".18" stroke="#0b1a23" stroke-width="13"')+rect(-135,-80,270,160,'none','stroke="#8dffea" stroke-width="7"')+'</g>';
  s+=rect(-546,515,1092,86,slate)+path('M-490 533V571M-490 552H-290M-290 533V571',paper,6)+text(-248,570,'200 µm',paper,'start',57);
  return `<svg class="vs-size" viewBox="-548 -521 1096 1120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title} footprint with the simulated 270 by 160 micrometer window" data-site="${i}">${s}</svg>`;
}
function scaleSection(id){
  const input=(label,k)=>`<label for="${id+k}"><span>${label} <output for="${id+k}" data-value="${k}">0 µm</output></span><input id="${id+k}" type="range" min="-375" max="375" value="0" step="1" data-coordinate="${k}"></label>`;
  return `<div class="vs-scale">
    <h3>How much of the patch fits under one site?</h3>
    <p class="vs-lede">Drag the turquoise window or use the sliders to move the same 270 × 160 µm patch across each device. Gold marks a whole PRIMA pixel or a single platinum contact.</p>
    <div class="vs-offsets">${input('Horizontal','x')}${input('Vertical','y')}<button type="button" data-vs="center">Recenter</button></div>
    <div class="vs-footprints">${dims.map(([name,size,cite],i)=>`
      <div class="vs-face">
        <div class="vs-face-head"><h4>${name}</h4><a href="${sources[cite][2]}" target="_blank" rel="noopener noreferrer" aria-label="${name} dimensions, ${sources[cite][1]}">${size} ↗</a></div>
        ${footprint(i)}
        <div class="vs-meter"><output class="vs-percent" for="${id}x ${id}y"></output> of the patch overlaps</div>
      </div>`).join('')}
    </div>
    <p class="vs-scale-note">The percentage measures area directly over one site. Current can spread beyond that area. A site can also overlap many cells without activating any of them.</p>
    <details class="vs-expander"><summary>Geometry and interpretation</summary><div class="vs-detail-text">
      <p>All three views use one scale in a flat tangent plane. The turquoise rectangle has the same dimensions as the laboratory’s photoreceptor crop. It starts centered on a site. Positive vertical offsets move upward. This is a size comparison. The ganglion cells connected to those receptors can lie well outside that rectangle because the fibers shift sideways.</p>
      <p>For PRIMA, the program clips a regular hexagon 100 µm across the flats against the rectangle. That footprint includes its photodiodes and return. For either disk, the program integrates the height of the intersecting circular chords. In each case it divides the intersection area by 43,200 µm². Faint outlines show nearby positions in an illustrative lattice, including a ${link('argusSize','575 µm Argus II pitch')}. Only the highlighted site contributes to the percentage.</p>
    </div></details>
  </div>`;
}
function link(k,label){
  const [title,by,url]=sources[k];
  return `<a href="${url}" target="_blank" rel="noopener noreferrer" title="${title} · ${by}">${label}<span aria-hidden="true"> ↗</span></a>`;
}
function citations(list){
  const refs=Array.from(new Set(list));
  return `<details class="vs-expander"><summary>Primary sources and diagrams <span>(${refs.length})</span></summary>
    <div class="vs-refs">${refs.map((k,j)=>`<div><span>${fmt(j+1)}</span>${link(k,sources[k][0])}<em>${sources[k][1]}</em></div>`).join('')}</div>
    <p class="vs-note">These original diagrams show selected cell classes. Cell counts, individual connections and the response of a particular eye cannot be read from them. The drawings use nominal device dimensions from the cited publications. Access routes and signal paths are schematic. These illustrations are for education and do not provide instructions for care.</p>
    </details>`;
}
function supplementary(){
  return `<div class="vs-more"><h3>Other approaches to retinal stimulation</h3>
    <p class="vs-lede">These studies explore other ways to deliver a signal. Their outcomes and levels of evidence differ. The laboratory does not simulate these six systems.</p>
    <div class="vs-research">${more.map(([name,what,summary,k])=>`<div class="vs-study"><h4>${name}</h4><em>${what}</em><p>${summary}</p>${link(k,sources[k][1])}</div>`).join('')}</div></div>`;
}
function press(v,t,extra=''){return `<button type="button" data-vs="${v}" ${extra}>${t}</button>`;}
function frame(letter,heading,id,body){
  return `<div class="vs-frame"><div class="vs-frame-label"><div><span>${letter}</span>${heading}</div>
    ${press('inspect-'+id,'Enlarge','class="vs-enlarge" aria-label="Enlarge '+heading+'" aria-haspopup="dialog"')}</div>${body}</div>`;
}
function jump(k,active){
  const item=catalog[k];
  if(!active||k==='healthy')return '';
  const label=({supra:'the array',opto:'light response',hybrid:'paired inputs'})[k]||item.name;
  return press('model-'+k,'Model '+label+' →','class="vs-open"');
}
function capsule(title,content){return `<div class="vs-spec"><dt>${title}</dt><dd>${content}</dd></div>`;}
function evidence(key){
  const c=catalog[key];
  return `<div class="vs-columns vs-evidence">
    <div><h4>What couples to the cells?</h4><p>${c.feature}</p>
      <dl>${capsule('Scale',c.size)}</dl>
      ${press('inspect-detail',({prima:'Inspect a pixel',argus:'Inspect the array',supra:'Inspect the array',opto:'Inspect a channel',hybrid:'Inspect paired inputs'})[key]+' ↗','class="vs-detail-link" aria-haspopup="dialog"')}
    </div>
    <div><h4>${key==='hybrid'?'Experimental evidence':'Clinical evidence'}</h4><p>${c.clinical}</p>
      <div class="vs-sources">${link(({prima:'primaTrial',argus:'argusTrial',supra:'supraSurg',opto:'opto',hybrid:'hybrid2'})[key],'Read the study')}${c.url?`<a href="${c.url}" target="_blank" rel="noopener noreferrer">Device brief ↗</a>`:''}</div>
    </div></div>${citations([...c.cites,'anatomy'])}`;
}
function routePanel(key,canJump){
  const c=catalog[key];
  return `<div class="vs-intro"><div><h3>${c.heading}</h3><em>${c.evidence}</em></div>${jump(key,canJump)}</div>
   <p class="vs-lede">${c.deck}</p>
   <div class="vs-sequence" role="group" aria-label="Illustration stages">
      ${c.stages.map(([t],i)=>press('stage-'+i,`<span>${fmt(i+1)}</span> ${t}`)).join('')}
      ${press('play','▷ Replay','class="vs-play"')}
   </div>
   <div class="vs-plate">
      ${frame('A',key==='hybrid'?'Recording chamber':'Eye in section','globe','<div data-vs-globe></div>')}
      ${frame('B',key==='hybrid'?'Isolated retina':'Retinal layers','layers','<div data-vs-layers></div>')}
   </div>
   <p class="vs-caption">The upper edge of the tissue faces ${key==='hybrid'?'the bath fluid':'the vitreous cavity'}. ${key==='hybrid'?'':'RPE means retinal pigment epithelium. '}The dashed lines show schematic paths. Distances are illustrative.</p>
   <div class="vs-focus" aria-live="polite" aria-atomic="true"></div>
   <dl class="vs-target">${capsule('Location',c.plane)}${capsule('Input',c.input)}${capsule('Neural target',c.target)}</dl>
   ${evidence(key)}`;
}
function overviewPanel(id){
  const legends={
    healthy:'Light reaches the rods and cones. Bipolar cells carry the signal toward the ganglion cells.',
    prima:'The chip sends current through tissue between the center and the return of each pixel.',
    argus:'Epiretinal contacts sit near ganglion cell bodies and the axons that run over them.',
    supra:'A layer of blood vessels separates the array from the retina. Current crosses this layer.',
    opto:'Amber light reaches ganglion cells that express a light-sensitive channel.',
    hybrid:'Light and electrical pulses reach a piece of isolated rodent retina.'
  };
  return `<div class="vs-intro"><h3>All six retinal sections</h3>${press('layout-pair','Choose a pair','class="vs-switch"')}</div>
    <p class="vs-lede">The top edge faces into the eye or, for the isolated tissue, into the recording bath. Enlarge a section to see how its input reaches the cells.</p>
    <div class="vs-plate vs-overview">${allKeys.map((k,i)=>frame(
      String.fromCharCode(65+i),catalog[k].name,k,
      section(id+'all'+i,k,3)+`<p>${legends[k]}</p>`
    )).join('')}</div>
    <p class="vs-caption">The drawings align corresponding cell rows. Tissue thickness, device size and signal paths are schematic. RPE means retinal pigment epithelium.</p>
    ${citations(allKeys.flatMap(k=>catalog[k].cites))}`;
}
function pairPanel(pair,id,canJump){
  const choices=allKeys;
  return `<div class="vs-intro"><h3>Compare the points of entry</h3>${press('layout-all','View all six sections','class="vs-switch"')}</div>
  <p class="vs-lede">Align the ganglion and bipolar layers in two sections. Follow each route from its input to the cells that receive it.</p>
  <div class="vs-pair-choices">${pair.map((key,j)=>`<label>${j?'B':'A'} <select data-side="${j}" aria-label="Section ${j?'B':'A'}">${choices.map(k=>`<option value="${k}"${k===key?' selected':''}>${catalog[k].name} · ${catalog[k].short}</option>`).join('')}</select></label>`).join('')}</div>
  <div class="vs-plate vs-pair">${pair.map((key,j)=>frame(j?'B':'A',catalog[key].name,j?'second':'first',section(id+'pair'+j,key,3))).join('')}</div>
  <p class="vs-caption">Inner surfaces are at the top. RPE means retinal pigment epithelium. Corresponding cell rows use the same drawing scale. Device and tissue thicknesses are schematic.</p>
  <div class="vs-columns vs-pair-text">${pair.map((k,j)=>{
    const c=catalog[k];
    return `<div><h4>${j?'B':'A'} · ${c.name}</h4><dl>${capsule('Location',c.plane)}${capsule('Input',c.input)}${capsule('Neural target',c.target)}</dl>${jump(k,canJump)}</div>`;
  }).join('')}</div>
  ${citations(['anatomy',...pair.flatMap(k=>catalog[k].cites)])}`;
}
let sequence=0;
const mounted=new WeakMap();
function mount(container, options={}){
  if(!container||!container.ownerDocument)throw new TypeError('Provide a DOM container for Surgery.mount');
  const prior=mounted.get(container);
  if(prior)prior.destroy();
  const doc=container.ownerDocument,id='visSurgical'+(++sequence)+'-';
  let active=keys.includes(options.initial)?options.initial:'prima';
  let mode=active,step=3,timer,drag=null,dead=false;
  let pair=['healthy',active];
  const canJump=typeof options.onDevice==='function';
  const element=doc.createElement('div');
  element.className='vs-guide';
  element.innerHTML=`
    <div class="vs-routes" role="group" aria-label="Implant location and signal">
      ${keys.map(k=>press('device-'+k,`<em>${catalog[k].name}</em><span>${catalog[k].short}</span>`)).join('')}
      ${press('device-compare','<em>Compare</em><span>Pair or all six</span>')}
    </div>
    <div class="vs-book"></div>
    ${scaleSection(id)}
    ${supplementary()}
    <dialog class="vs-dialog" aria-labelledby="${id}inspectTitle">
      <div class="vs-inspect-head">
        <div class="vs-inspect-title" id="${id}inspectTitle"></div>
        <div class="vs-inspect-tools" role="group" aria-label="Inspect this interface">
          ${press('view-globe','Eye')}${press('view-layers','Layers')}${press('view-detail','Detail')}
          ${press('zoom','2×')}
        </div>
        ${press('close','Close ×','class="vs-close"')}
      </div>
      <div class="vs-inspect-art" role="region"></div>
      <div class="vs-inspect-note" aria-live="polite"></div>
    </dialog>`;
  container.replaceChildren(element);
  const $=q=>element.querySelector(q);
  const all=q=>Array.from(element.querySelectorAll(q));
  const book=$('.vs-book');
  const modal=$('.vs-dialog');
  let inspectKey,inspectStage;
  function leave(){
    if(modal.open)modal.close();
    $('.vs-inspect-art').replaceChildren();
  }
  function enlarge(toggle){
    const scroll=$('.vs-inspect-art');
    const active=toggle&&!scroll.classList.contains('vs-magnified');
    const cx=(scroll.scrollLeft+scroll.clientWidth*.5)/scroll.scrollWidth||.5;
    const cy=(scroll.scrollTop+scroll.clientHeight*.5)/scroll.scrollHeight||.5;
    scroll.classList.toggle('vs-magnified',active);
    const zoom=$('[data-vs="zoom"]');
    zoom.setAttribute('aria-pressed',String(active));
    zoom.textContent=active?'Fit':'2×';
    zoom.setAttribute('aria-label',active?'Fit the illustration':'2× magnification');
    scroll.scrollLeft=active?scroll.scrollWidth*cx-scroll.clientWidth*.5:0;
    scroll.scrollTop=active?scroll.scrollHeight*cy-scroll.clientHeight*.5:0;
    scroll.tabIndex=active?0:-1;
  }
  function page(view){
    const k=inspectKey,item=catalog[k],still=k==='healthy',detail=closeups[k];
    if(still)view='layers';
    const h=still?'Intact retina':view==='detail'?detail[1]:item.stages[inspectStage][1];
    const desc=still?item.target:view==='detail'?detail[2]:item.stages[inspectStage][2];
    const art=view==='detail'?closeup:view==='globe'?globe:section;
    const ref=still?'anatomy':view==='detail'?detail[3]:item.cites[0];
    $('.vs-inspect-title').textContent=item.name;
    $('.vs-inspect-art').innerHTML=art(id+'magnified',k,inspectStage);
    $('.vs-inspect-art').setAttribute('aria-label',h);
    $('.vs-inspect-note').innerHTML=`<strong>${h}</strong> ${desc} ${link(ref,'Source')}`;
    for(const b of all('.vs-dialog [data-vs^="view-"]')){
      const target=b.dataset.vs.split('-')[1];
      b.hidden=still&&target!=='layers';
      b.setAttribute('aria-pressed',String(target===view));
      b.textContent=target==='globe'?k==='hybrid'?'Chamber':'Eye':target==='layers'?'Layers':detail?.[0]||'';
    }
    enlarge(false);
  }
  function inspect(view){
    if(modal.open)return;
    pause();
    const side=view==='first'?0:view==='second'?1:null;
    const overview=allKeys.includes(view);
    inspectKey=overview?view:side===null?active:pair[side];
    inspectStage=side===null&&!overview?step:3;
    if(side!==null||overview)view='layers';
    page(view);
    modal.showModal();
    modal.scrollTop=0;
    $('.vs-close').focus({preventScroll:true});
  }
  function sayPlay(){
    const b=$('.vs-play');
    if(!b)return;
    b.textContent=timer?'Ⅱ Pause':step===3?'▷ Replay':'▷ Play';
    b.setAttribute('aria-label',timer?'Pause the stage sequence':step===3?'Replay the four stages':'Play from this stage');
    b.parentElement.classList.toggle('vs-running',!!timer);
  }
  function pause(){
    if(timer)clearInterval(timer);
    timer=null;
    sayPlay();
  }
  function renderStep(index){
    if(dead||mode==='compare')return;
    step=index;
    const stage=catalog[active].stages[step];
    $('[data-vs-globe]').innerHTML=globe(id+'e',active,step);
    $('[data-vs-layers]').innerHTML=section(id+'s',active,step);
    $('.vs-focus').innerHTML=`<div><span class="vs-index">Stage ${fmt(step+1)} / 04</span><h4>${stage[1]}</h4></div><p>${stage[2]}</p>`;
    for(const [j,b] of all('.vs-sequence [data-vs^="stage-"]').entries())b.setAttribute('aria-pressed',String(j===step));
    sayPlay();
  }
  function play(){
    if(timer){pause();return;}
    if(step===3)renderStep(0);
    timer=setInterval(()=>{
      if(dead||doc.hidden||!element.isConnected||!element.getClientRects().length){pause();return;}
      renderStep(step+1);
      if(step===3)pause();
    },11000);
    sayPlay();
  }
  function select(key){
    if(dead||(!keys.includes(key)&&key!=='compare'))return;
    pause();leave();
    mode=key;
    if(key==='compare'){
      if(!pair.includes(active))pair=[active==='prima'?'healthy':'prima',active];
      book.innerHTML=pairPanel(pair,id,canJump);
    }else{
      active=key;
      book.innerHTML=routePanel(key,canJump);
      renderStep(3);
    }
    for(const b of all('.vs-routes button'))b.setAttribute('aria-pressed',String(b.dataset.vs==='device-'+key));
  }
  const dx=$('[data-coordinate="x"]'),dy=$('[data-coordinate="y"]'),ox=$('[data-value="x"]'),oy=$('[data-value="y"]');
  const windows=all('.vs-plate-window'),outputs=all('.vs-percent');
  function move(){
    const x=Number(dx.value),y=Number(dy.value);
    ox.value=x+' µm';oy.value=y+' µm';
    const hits=[pixelWindow(x,y),diskWindow(x,y,100),diskWindow(x,y,500)];
    for(let j=0;j<3;j++){
      windows[j].setAttribute('transform',`translate(${x},${-y})`);
      const percent=Math.min(100,Math.max(0,hits[j]/432));
      outputs[j].value=percent.toFixed(1)+'%';
    }
  }
  function onInput(e){if(e.target===dx||e.target===dy)move();}
  function pointer(e){
    if(!drag||drag.pointer!==e.pointerId)return;
    if(drag.pan){
      drag.node.scrollLeft=drag.x-e.clientX;
      drag.node.scrollTop=drag.y-e.clientY;
      return;
    }
    const ctm=drag.node.getScreenCTM();
    if(!ctm)return;
    const point=drag.node.createSVGPoint();
    point.x=e.clientX;point.y=e.clientY;
    const local=point.matrixTransform(ctm.inverse());
    dx.value=String(Math.round(local.x));dy.value=String(Math.round(-local.y));move();
  }
  function start(e){
    if(e.button!==0||drag)return;
    const pan=e.pointerType==='mouse'&&e.target.closest('.vs-inspect-art.vs-magnified');
    if(pan){
      drag={node:pan,pointer:e.pointerId,pan:true,x:e.clientX+pan.scrollLeft,y:e.clientY+pan.scrollTop};
      pan.setPointerCapture(e.pointerId);
      return;
    }
    const node=e.target.closest('.vs-size');
    if(!node)return;
    drag={node,pointer:e.pointerId};
    node.setPointerCapture(e.pointerId);
    pointer(e);
  }
  function endDrag(e){if(drag&&e.pointerId===drag.pointer)drag=null;}
  function onClick(e){
    if(e.target===modal){
      const r=modal.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)leave();
      return;
    }
    const action=e.target.closest('button[data-vs]')?.dataset.vs;
    if(!action)return;
    const [fn,key]=action.split('-');
    switch(fn){
      case 'layout':
        book.innerHTML=key==='all'?overviewPanel(id):pairPanel(pair,id,canJump);
        $('.vs-switch').focus({preventScroll:true});
        break;
      case 'inspect':inspect(key);break;
      case 'view':page(key);break;
      case 'zoom':enlarge(true);break;
      case 'close':leave();break;
      case 'model':pause();if(canJump)options.onDevice(key);break;
      case 'device':select(key);break;
      case 'play':play();break;
      case 'stage':pause();renderStep(Number(key));break;
      case 'center':dx.value=dy.value='0';move();break;
    }
  }
  function changePair(e){
    const attr=e.target.dataset.side;
    if(attr===undefined)return;
    const j=Number(attr),key=e.target.value,old=pair[j];
    if(pair[1-j]===key)pair[1-j]=old;
    pair[j]=key;
    book.innerHTML=pairPanel(pair,id,canJump);
    $(`[data-side="${j}"]`).focus({preventScroll:true});
  }
  const events={click:onClick,change:changePair,input:onInput,pointerdown:start,pointermove:pointer,pointerup:endDrag,pointercancel:endDrag,lostpointercapture:endDrag};
  for(const [k,f] of Object.entries(events))element.addEventListener(k,f);
  function destroy(){
    if(dead)return;
    dead=true;
    pause();leave();
    for(const [k,f] of Object.entries(events))element.removeEventListener(k,f);
    element.remove();
    mounted.delete(container);
  }
  select(active);move();
  const api={select,pause,destroy};
  mounted.set(container,api);
  return api;
}
const api={mount};
if(typeof module!=='undefined'&&module.exports)module.exports={mount,pixelWindow,diskWindow,globe,section,closeup};
else root.Surgery=api;
})(typeof window==='undefined'?globalThis:window);
