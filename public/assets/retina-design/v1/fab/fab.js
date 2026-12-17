// Process development drawings for nominal microelectrode layouts.
// This is a proposed bench flow. No measured wafer results are embedded.

const notes='https://github.com/corbins-cryo-pod/buildthesimulation/blob/main/docs/retina-design/fab/'
const refs = [
  ['Huang et al., 2021','10.1088/1741-2552/abe6b8','Vertical photodiodes'],
  ['Shin et al., 2025','10.1088/1741-2552/ae0522','Thin-film shunts'],
  ['Butt et al., 2024','10.1088/1741-2552/ad2a37','Gold pillars'],
  ['Shautsova et al., 2026 · preprint','10.64898/2026.09.06.749620','Sidewall coatings'],
  ['Lei et al., 2016','10.1088/1741-2560/13/4/046016','Barrier defects'],
  ['Wang et al., 2022','10.1038/s41467-022-34353-y','Pattern projection']
]
const source = i => refs[i][1].startsWith('http') ? refs[i][1] : 'https://doi.org/'+refs[i][1]
const link = i => `<a href="${source(i)}" target="_blank" rel="noopener noreferrer">${refs[i][0]}</a>`
const groups = ['Finished pixel','Silicon','Circuit','Electrodes','Release','Bench']
const num = (v,n=2) => Number(v.toFixed(n)).toString().replace('-','−')
const two = n => ('' + n).padStart(2,'0')
const esc = s=>String(s).replace(/[&<>"']/g,t=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[t]))
const tag = (s,o='')=>`<span class="rf-stamp">${s}</span>${o}`

/** Draft stages for a single design. Keys are stable across flat and raised variants. */
export function stages(spec,d) {
  const {pitch:p,r,h,inner,outer,shunt}=d
  const {width,thickness:t,guard:g,wavelength:wl,flash,fps,peak}=spec
  const u=outer-inner, win=inner-r-2*g
  const n=num(shunt/300,3)
  const out=[]
  function add(key,group,name,title,body,measure,stop,refs,layers=''){
    out.push({key,group,name,title,body,measure,stop,refs,layers})
  }
  add(0,0,'Assembly',h?'A raised contact above a buried diode':'A flat contact above a buried diode',
    `A ${p} µm cell collects ${wl} nm light in an annular window ${num(win)} µm wide. Its diode drives the ${num(2*r)} µm central ${h?'tip':'disk'} and closes the circuit through its own return ring. A thin resistor drains charge between frames.`,
    `Start at the wafer and advance through the process. The drawings track the selected ${d.id} geometry.`,
    'This combination of process steps still needs a test wafer. Separate returns and surface insulation are critical assumptions.',
    h?[0,1,2]:[0,1])
  add(1,1,'Starting wafer','Choose the device layer before bonding',
    `Specify lightly p-type silicon with a buried n⁺ region next to 0.50 µm of buried oxide. Bond and thin to a ${t} µm device layer, leaving a handle for wafer processing. Reserve wafer marks and test sites.`,
    'Map film thickness, bow and particles. Verify the buried profile on a sacrificial section.',
    'A buried-layer gap loses carriers. Bow reduces the focus margin for every later exposure.',[0,1])
  add(2,1,'Deep etch','Break the buried conductor at every pixel',
    `Expose the hexagonal boundary in an oxide hard mask. Deep reactive ion etching must clear the n⁺ floor to the oxide stop. A slight taper aids filling. The target opening narrows from 1.7 to 1.2 µm over ${t} µm.`,
    'Cross-section center, edge and three-way vertices. Measure bottom width, footing and oxide loss.',
    'Residual silicon ties neighboring returns together. Check the endpoint before diffusion.',[0],'1/0')
  add(3,1,'Sidewall junction','Form the collection junction along each wall',
    'Diffuse phosphorus into the exposed silicon walls while protecting the front surface. Connect both sides of each pixel to its buried n⁺ floor. Remove the diffusion glass and preserve the oxide floor.',
    'Map dopant depth on cleaved witnesses. Compare shallow and deep regions with secondary-ion mass spectrometry.',
    'A discontinuity between the floor and sidewall can increase dark current or reduce collection.',[0],'1/0')
  add(4,1,'Insulated fill','Isolate the return nodes',
    'Add a continuous insulating liner before polysilicon refill. Polish the filled trenches flush with the wafer. This proposed change isolates adjacent pixels electrically. The published common-return process uses a conductive trench fill.',
    'Measure current between neighboring n⁺ contacts on isolation combs. Section the narrowest trench bottoms.',
    'A liner pinhole can connect two local returns. Any persistent bridge invalidates the independent-pixel circuit.',[0],'1/0 + witness')
  add(5,2,'Contact regions','Connect each polarity to its own landing',
    'Define a heavily doped n⁺ contact near the boundary and a boron-doped p⁺ contact beneath the central disk. Activate both before the resistor module. Grow the lower field oxide, nominally 50 nm thick.',
    'Use Kelvin structures for both contacts. Read leakage and open-circuit photovoltage on unshunted witnesses after metal.',
    'Rectification at a contact or lateral dopant spread can defeat the one-diode model.',[0,1])
  add(6,2,'Shunt film','Set a discharge path between flashes',
    `Pattern doped amorphous silicon on oxide between the two contact lands. A 300 kΩ/□ sheet would need ${n} squares for the nominal ${shunt} kΩ shunt before contact corrections. Route the strip away from the optical area where possible.`,
    'Map sheet resistance after deposition, contact anneal and dielectric deposition. Include resistors with accessible endpoints.',
    'The die still needs a routed layout. Length, bends, contacts and optical shadowing can change the chosen value.',[1],'Witness only')
  add(7,2,'Interconnect','Make two separate metal connections',
    'Open the oxide over each ohmic region. Pattern titanium and platinum to contact both ends of the shunt independently. The p⁺ node drives the center. The n⁺ node connects to the ring. Complete contact annealing before gold processing.',
    'Check overlap on alignment marks, contact chains, polarity and the light and dark current–voltage curves.',
    'A metal stringer bypasses the shunt. A poor bond increases series resistance.',[0,1])
  add(8,2,'Optical barrier','Protect the circuit and expose only the contacts',
    `Deposit a nominal 230 nm amorphous silicon carbide film over the circuit. Open electrical windows over the metal. Reserve ${g} µm between the modeled optical pupil and each opaque edge. The buried vias still require enclosure rules.`,
    `Measure reflectance at ${wl} nm, inspect step coverage and compare leakage on capped and bare test structures.`,
    'Pinholes at steps can expose conductors. A thin optical stack needs independent barrier tests.',[1,4],h?'7/0 + pad opening':'7/0 · 8/0')
  add(9,3,'Local return',h?'Pattern a separate annulus for each pixel':'Coat both electrode faces',
    `Lift off titanium and sputtered iridium oxide film (SIROF) on the ${num(u)} µm wide return ring${h?'. Keep the center pad available for plating':' and central disk'}. Report the final wetted area from inspection.`,
    `Map surface impedance, exposed width and adhesion. The nominal ring ends ${num(p/2-outer-0.85)} µm from the top trench edge.`,
    'An electrode overlapping a buried trench needs intact dielectric support. Openings must land wholly on metal.',[1,2],h?'3/0 · 7/0':'2/0 · 3/0 · 7/0 · 8/0')
  if(h){
    add(10,3,'Temporary plating circuit','Provide a removable path to every center',
      'Protect the finished rings and windows. Propose a temporary continuous metal seed contacting only the center pads through openings in a sacrificial film. Align and develop a thick plating mold over the seed.',
      `Test seed continuity and measure ${num(2*r)} µm mold openings at the base. Verify floor clearance and resist profile on a section.`,
      'Seed selectivity is unproven here. Any break starves pillars during plating. Residue can short them afterward.',[2],'4/0')
    add(11,3,'Gold columns','Plate to the final face separation',
      `Electroplate gold into the mold. Set the endpoint from the measured seed, pad and cap offsets so the finished tip sits ${h} µm above the ring. The nominal pillar aspect ratio is ${num(h/(2*r))} to one.`,
      'Measure height, tilt and diameter on dense and sparse patterns. Inspect for voids and mushroom edges.',
      'Overgrowth steals light. Short plating increases the remaining gap to the target layer.',[2],'4/0')
    add(12,3,'Tip coating','Expose just the pillar tops',
      'Strip the mold, protect the field and progressively expose the tops through a planarizing resist. Sputter an adhesion film and SIROF. Lift off to leave high-capacitance caps.',
      'Section tip edges and map coating thickness and impedance. Compare top-only and whole-post test structures.',
      'A conductive skirt adds active area below the intended source plane. Even a short skirt can shift the field.',[2],'2/0 · 6/0')
    add(13,3,'Sidewall coating','Suppress current leaking through the shaft',
      'Mask the field and cap. Evaluate selective titanium dioxide deposition on the exposed gold wall while the temporary electrical path remains. This sidewall treatment has preliminary evidence. Integration with this seed is proposed.',
      'Inspect the cap junction and base. Compare charge on otherwise identical capped pillars and planar disks.',
      'The simulation assumes an insulating shaft. A thin coating may still pass capacitive current.',[3],'4/0 · 6/0')
    add(14,3,'Seed removal','Separate the pixels after plating',
      'Protect the caps, release the temporary field metal and clear all sacrificial layers. Qualify an isolation process that leaves no residual seed or exposed gold at the pillar foot. Seal the foot on a dedicated process split.',
      'Repeat isolation and impedance tests. Inspect pillars at the wafer center and edge for undercut, debris or peeling.',
      'A retained bus or exposed metal changes the circuit. Hold this process until isolation and barrier continuity are demonstrated.',[2,3])
  }
  add(15,4,'Back thinning','Keep pressure off the working surfaces',
    `Protect the front in a removable support film and bond it to a temporary carrier. Thin the handle by grinding and finish with a selective silicon etch stopped on the oxide. Retain the ${t} µm device silicon.`,
    'Map residual handle material, carrier voids, oxide integrity, wafer bow and the tip-height distribution after release.',
    'A thin spot risks fracture. Residual carrier material can mask electrode area.',[1,2])
  add(16,4,'Edge seal','Define the die and isolate its rear reflector',
    `Add a floating Ti/Pt reflector behind the oxide. Keep metal clear of die streets. Cut the ${num(width/1000)} mm outline from the rear on the carrier, seal the back and edges, debond and clean. The proposed mirror has no wired return.`,
    'Check die curvature, chips, particles, reflected power and insulation to the back. Repeat both-polarity leakage tests.',
    'A crack, parasitic coupling or conductive bridge to the rear defeats the assumed field boundary.',[0,1,4],'5/0 guide')
  add(17,5,'Projection','Calibrate the optical input at the chip',
    `In an enclosed optical fixture, relay a camera or stored frame through a timed micromirror projector. Image the pattern onto the sensor at ${wl} nm. The reference experiment uses ${flash} ms pulses at ${fps} Hz.`,
    `Measure the ${peak} mW/mm² peak setting with a calibrated detector at the sample plane. Record the point spread, pulse trace, registration, dark leakage and flat field.`,
    'A drifting optical gain can masquerade as a better electrode. These are simulation settings for a bench comparison.',[5,1])
  add(18,5,'Field scan','Compare voltages before claiming resolution',
    'Hold the die by its edge in a conductivity-controlled bath. Scan a high-impedance probe above the active plane against a distant reference. Replay one pixel, adjacent pairs, gratings and the same movie on every design.',
    'Register probe height to the ring. Fit the bath and finite probe aperture in a separate homogeneous model, then hold out test patterns.',
    'A saline potential map tests the source and conductor assumptions. It cannot establish a retinal response.',[1,0])
  add(19,5,'Reliability','Repeat the electrical and optical maps',
    'Split clean devices between storage controls, dark immersion and powered cycling. Monitor thermal rise, impedance, electrode polarization, isolation and reflectance at fixed checkpoints. Preserve failed samples for cross sections.',
    'Pair all measurements with pre-test maps. Log bath chemistry, elapsed cycles, temperature and uncertainty.',
    'Barrier damage, charge drift or a thermal hot spot ends this bench run. Chronic use needs separate evidence.',[4,3].slice(0,h?2:1))
  return out
}

const palette={
  ink:'#eff4ea', aqua:'#83e6d5', faint:'#a6c3cb', amber:'#ffce7e', n:'#eb926c', p:'#7accab',
  sio:'#98dcf0', sic:'#319398', ir:'#c5d6df', mask:'#cca7e9', shunt:'#eb936d'
}
const {ink,aqua,faint,amber}=palette
const label=(x,y,s,fill=ink,anchor='start',size=20,mono=false)=>`<text x="${x}" y="${y}" font-family="${mono?'ui-monospace,monospace':'Arial,sans-serif'}" font-size="${size}" text-anchor="${anchor}" fill="${fill}">${esc(s)}</text>`
const rect=(x,y,w,h,fill,attrs='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${attrs}/>`
const circ=(x,y,r,fill,attrs='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${attrs}/>`
const path=(d,stroke=ink,w=1,fill='none',attrs='')=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}" ${attrs}/>`
function dim(x1,y1,x2,y2,s,shade=aqua){
  const vertical=x1===x2
  return path(vertical?`M${x1-7} ${y1}h14m-7 0V${y2}m-7 0h14`:`M${x1} ${y1-7}v14m0 -7H${x2}m0 -7v14`,shade,1.5)+
    (vertical?`<g transform="translate(${x1-7} ${(y1+y2)/2}) rotate(-90)">${label(0,0,s,shade,'middle',18,true)}</g>`:label((x1+x2)/2,y1-9,s,shade,'middle',18,true))
}
function lead(dir,y,x2,y2,s,c=ink,anchorX,attrs=''){
  let x = anchorX??(dir>0?24:736)
  const length=Math.min(198,s.length*10.7)
  const corner=x+dir*length
  const anchor=dir>0?'start':'end'
  return '<g '+attrs+'>'+path(`M${x} ${y+8}H${corner}L${x2} ${y2}`,c,1.3)+circ(x2,y2,3.6,c)+label(x,y,s,c,anchor,20)+'</g>'
}
function plate(id,meta,title,body,desc){
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(title)}" viewBox="0 0 760 454" width="760" height="454">
  <title>${esc(title)}</title><desc>${esc(desc)}</desc>
  <defs>
    <linearGradient id="${id}sil" x1="0" y1="0" x2=".12" y2="1"><stop stop-color="#537f94"/><stop offset="1" stop-color="#284858"/></linearGradient>
    <linearGradient id="${id}pale" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#b3dfe5"/><stop offset=".5" stop-color="#68929b"/><stop offset="1" stop-color="#426272"/></linearGradient>
    <linearGradient id="${id}gold"><stop stop-color="#946323"/><stop offset=".15" stop-color="#d49d48"/><stop offset=".34" stop-color="#ffe4a0"/><stop offset=".50" stop-color="#eabd62"/><stop offset=".8" stop-color="#bc842e"/><stop offset="1" stop-color="#9e6825"/></linearGradient>
    <linearGradient id="${id}light" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#ffdb8e" stop-opacity="0"/><stop offset="1" stop-color="#febe67" stop-opacity=".40"/></linearGradient>
    <pattern id="${id}grid" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M0 25V0H25" fill="none" stroke="#28404b" opacity=".6"/></pattern>
    <pattern id="${id}oxide" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#526372"/><path d="M0 0l6 5M-3 3l4 4" stroke="#91a9b7" stroke-width="1.3"/></pattern>
    <pattern id="${id}resist" width="11" height="11" patternUnits="userSpaceOnUse"><rect width="11" height="11" fill="#56496a"/><path d="M0 11L11 0" stroke="#9e82ac" stroke-width="1.1"/></pattern>
    <pattern id="${id}grain" width="8" height="10" patternUnits="userSpaceOnUse"><rect width="8" height="10" fill="#586b7c"/><circle cx="1" cy="3" r="1" fill="#afc1c8"/><circle cx="5" cy="7" r="1.5" fill="#8ea7b0"/></pattern>
    <clipPath id="${id}cut"><rect x="74" y="42" width="612" height="369"/></clipPath>
  </defs>
  ${rect(0,0,760,454,'#0b1b23')}${rect(0,0,760,454,`url(#${id}grid)`)}
  ${label(21,30,meta[0],aqua,'start',17,true)}
  ${label(739,30,meta[1],faint,'end',17,true)}${body}
  </svg>`
}
function section(id,spec,d,stage){
  const k=stage.key || 16
  const {pitch:p,h,r,inner,outer}=d
  const scale=380/p, radius=scale*r, a=inner*scale, b=outer*scale
  const early=k<10 || !h
  const t=early?201:267, base=early?348:364, len=base-t
  const url=x=>`url(#${id}${x})`
  const {sio,sic,n:orange,p:green,shunt,mask}=palette
  const top=early?t-37:78
  const returnHalf=(b-a)*.5, via=Math.min(9,returnHalf)
  const tr=scale*1.7, bot=scale*1.2, pDepth=11
  let s='',notes=''
  // Substrate, alignment, contacts. Dimensions of thin films are exaggerated.
  s+=rect(74,t,612,len,url('sil'))
  s+=rect(74,base-7,612,7,orange)
  s+=rect(74,base,612,7,sio)
  if(k<15){
    s+=rect(74,base+7,612,36,'#33404f')+rect(74,base+7,612,36,url('grid'))
    s+=label(380,base+32,'Handle wafer',faint,'middle',18)
  }else if(k>=16){
    s+=rect(74,base+7,612,5,url('pale'))+rect(74,base+12,612,6,sic)
  }
  if(k===1){
    s+=path('M190 111v236M570 111v236',faint,1.4,'none','stroke-dasharray="6 6"')
    notes+=lead(1,115,233,base-3,'Buried n⁺ layer',amber)+lead(-1,112,538,base+4,'Buried oxide',sio)
    notes+=label(380,72,'p-type SOI',aqua,'middle',21)
  }
  if(k===2||k===3){
    s+=rect(74,t-9,612,9,sio)
  }
  for(const x of [190,570]){
    if(k>=2){
      if(k>=3) s+=path(`M${x-tr/2-6} ${t}l${(tr-bot)/2} ${len}h${bot+12}l${(tr-bot)/2} -${len}Z`,'none',0,orange)
      const start=k<4?t-10:t
      const trenchD=`M${x-tr/2} ${start}L${x-bot/2} ${base}h${bot}L${x+tr/2} ${start}`
      s+=path(trenchD,k>=4?sio:'#92bbc5',k>=4?1.7:1.1,k>=4?url('oxide'):'#0b1b23')
      if(k===3){
        for(let row=0;row<6;row++){
          const y=t+18+row*(len-31)/5
          s+=circ(x,y,2.3,amber)
        }
      }
      if(k===2)for(let j=0;j<4;j++){
        s+=path(`M${x} ${t+18+j*24}l-4 -5m4 5l4 -5m-4 5v-18`,aqua,1.8)
      }
    }
  }
  if(k>=5)for(const c of [0,380,760]){
    s+=rect(c-radius*.79,t,1.58*radius,pDepth,green)
    s+=rect(c-190+tr/2,t,190-tr/2-a+4,pDepth,orange)
    s+=rect(c+a-4,t,190-tr/2-a+4,pDepth,orange)
  }
  if(k>=5) s+=rect(74,t-12,612,12,sio)
  if(k>=6){
    // The section projects the resistor route onto a diameter. Exact routing is pending.
    s+=rect(380+radius-7,t-12,a-radius+7+returnHalf-via*.5,5,shunt)
  }
  if(k>=7){
    for(const c of [0,380,760]){
      // central p⁺ via and ring n⁺ vias
      s+=rect(c-radius*.4,t-21,.8*radius,21,url('pale'))
      s+=rect(c-radius,t-25,2*radius,13,url('pale'))
      for(const sign of [-1,1]){
        const mid=c+sign*(a+b)/2
        const x=mid-returnHalf
        s+=rect(mid-via/2,t-21,via,21,url('pale'))
        s+=rect(x,t-25,2*returnHalf,13,url('pale'))
      }
    }
  }
  if(k>=8){
    for(const c of [0,380,760]){
      // optical windows and via reveals
      s+=rect(c-a,t-26,a-radius,14,sic)
      s+=rect(c+radius,t-26,a-radius,14,sic)
      s+=rect(c-190,t-26,190-b,14,sic)
      s+=rect(c+b,t-26,190-b,14,sic)
    }
    s+=rect(380+radius-7,t-12,a-radius+7+returnHalf-via*.5,5,shunt)
  }
  function iridium(x,yy,w){
    return rect(x,yy,w,4,'#b1cfd9')+rect(x,yy-8,w,8,url('grain'))+path(`M${x} ${yy-8}h${w}`,'#cee4e5',1.7)
  }
  if(k>=9){
    for(const c of [0,380,760]){
      for(const x of [c-b,c+a])s+=iridium(x,t-29,b-a)
      if(!h)s+=iridium(c-radius,t-29,2*radius)
    }
  }
  // Proposed temporary seed and mold
  if(h&&k>=10&&k<=13){
    s+=rect(74,t-43,612,17,url('resist'))
    for(const c of [0,380,760])for(const x of [c-b,c+a])s+=iridium(x,t-29,b-a)
    s+=rect(380-radius,t-43,2*radius,18,url('gold'))
    s+=rect(74,t-48,612,5,amber)
  }
  if(h&&(k===10||k===11)){
    for(const [x,w] of [[74,380-radius-74],[380+radius,306-radius]])
      s+=rect(x,63,w,t-48-63,url('resist'))+path(`M${x} 63h${w}`,mask,2)
  }
  if(h&&k>=11){
    const xx=380-radius
    const start=top+12
    s+=rect(xx,start,radius*2,t-25-start,url('gold'))
    if(k>=12)s+=iridium(xx,start-4,2*radius)
    if(k>=13){
      for(const x of [xx-3,380+radius])s+=rect(x,top+3,3,(k<14?t-48:t-25)-top-3,aqua)
    }
    s+=label(380,165,'Au','#3e301e','middle',21,true)
  }
  if(k===15){
    const ceiling=h?56:88
    s+=rect(74,ceiling,612,t-ceiling-36,'#718c98','opacity=".19"')
    s+=rect(74,ceiling,612,12,url('pale'))
    s+=path(`M74 ${base+9}h612`,amber,2,'none','stroke-dasharray="4 4"')
  }
  if(k>=16){
    for(const sign of [-1,1]){
      const x=sign>0?380+(r+spec.guard)*scale :380-(inner-spec.guard)*scale
      const w=(inner-r-spec.guard*2)*scale
      s+=rect(x,66,w,t-26-66,url('light'))
      for(let f=0;f<3;f++){
        const x1=x+w*(f+.5)/3
        s+=path(`M${x1} 106V${t-29}`,amber,.85,'none','opacity=".8"')
        if(f===1) s+=path(`M${x1} ${t-51}l-5 -9m5 9l5 -9`,amber,1.7)
      }
      s+=rect(x,t,w,len-7,url('light'),'opacity=".39"')
    }
  }
  s+=label(380,t+len*.59,'p-type silicon',ink,'middle',22)
  s+=path(`M74 ${t}h612`,'#c8f4fd',1.2,'none','opacity=".4"')
  // Diagram callouts
  switch(k){
    case 2:
      notes+=lead(1,87,190,t+44,'Trench etch',aqua)+lead(-1,87,636,t-4,'Oxide mask',sio)
      notes+=label(380,159,'Open to buried oxide',faint,'middle',18)+label(380,322,'Etch stop ↓',sio,'middle',17)
      break
    case 3:
      notes+=lead(1,81,190+tr/2+3,t+55,'n⁺ sidewall',amber)+lead(-1,95,570,t+70,'Dopant source',ink)
      break
    case 4:
      notes+=lead(1,92,190,t+44,'Polysilicon fill',ink)+lead(-1,90,570-tr/2,t+38,'Proposed liner',sio)
      notes+=label(380,163,'Planarized surface',faint,'middle',18)
      break
    case 5:
      notes+=lead(1,103,380-radius/2,t+4,'p⁺ center',aqua)+lead(-1,83,380+(a+b)/2,t+4,'n⁺ return',amber)
      break
    case 6:
      notes+=lead(1,105,278,t-4,'Field oxide',sio)+lead(-1,96,380+(radius+a)/2,t-9,'a-Si shunt',amber)
      notes+=label(380,70,`${d.shunt} kΩ`,ink,'middle',22,true)
      break
    case 7:
      notes+=lead(1,97,380-radius*.4,t-17,'Center metal',aqua)+lead(-1,105,380+(a+b)/2,t-19,'Ring metal',ink)
      break
    case 8:
      notes+=lead(1,119,380-(radius+a)/2,t-18,'Optical barrier',aqua)+lead(-1,117,380+(a+b)/2,t-24,'Metal window',sio)
      notes+=label(380,75,'SiC on SiO₂',aqua,'middle',21)
      break
    case 9:
      notes+=lead(1,98,380-(a+b)/2,t-35,'SIROF return',ink)+lead(-1,99,380+radius*.6,t-(h?20:35),h?'Center pad':'SIROF disk',aqua)
      break
    case 10:
    case 11:
      notes+=label(152,129,'Mold',ink,'middle',21)+label(608,129,'Mold',ink,'middle',21)
      notes+=dim(380-radius,76,380+radius,76,`${num(r*2)} µm`)
      notes+=label(153,204,'Seed  ↓',amber,'middle',18)
      if(k===10)notes+=label(380,170,'Open',aqua,'middle',18)
      break
    case 12:
    case 13:
      notes+=lead(1,99,380-radius*.6,top+2,'SIROF top',ink)
      notes+=lead(-1,132,380+radius+2,155,k===12?'Exposed Au':'TiO₂ side film',k===12?amber:aqua,675)
      notes+=label(152,204,'Seed  ↓',amber,'middle',18)
      break
    case 14:
      notes+=lead(1,122,380-(a+b)/2,t-36,'Return',ink)+lead(-1,102,380+radius+2,t-28,'Base seal',aqua,675)
      break
    case 15:
      notes+=label(104,(h?107:136),'Front support',ink)
      notes+=label(380,403,'↑  Thin to the oxide stop',amber,'middle',18)
      break
    case 16:
      if(!stage.key){
        notes+=label(380,h?60:87,`Ø ${num(2*r)} µm`,faint,'middle',19,true)
      }
      notes+=lead(1,91,380-radius*.64,top+1,h?'Active tip':'Active disk',ink)
      notes+=lead(-1,118,380+(a+b)/2,t-37,'Local return',aqua,h?675:735)
      if(h)notes+=lead(1,161,380-radius-2,182,'TiO₂ wall',aqua)
      notes+=label(380,base+39,'↑  Insulated mirror',faint,'middle',18)
      break
  }
  if(h&&k>=12)notes+=dim(724,top,724,t-37,`${h} µm`,amber)
  notes+=dim(41,t,41,base,`${spec.thickness} µm`)
  notes+=dim(190,441,570,441,`${p} µm pitch`,faint)
  return plate(id,[d.id+'  /  A–A',k===16?`${spec.wavelength} nm  ↓`:'PROCESS SECTION'],stage.title,`<g clip-path="url(#${id}cut)">${s}</g>`+notes,stage.body)
}

// The final three stages switch to the calibration fixtures.
function fixture(id,spec,d,stage){
  const url=x=>`url(#${id}${x})`
  const glass='#94cdd9', grey='#526b78'
  let body=''
  if(stage.key===17){
    const x0=50, y0=143
    body+=label(380,73,'Enclosed optical bench',ink,'middle',24)
    // Functional blocks along an unfolded optical axis
    body+=rect(x0,y0,86,72,url('sil'))+rect(x0+77,y0+19,15,34,url('pale'))
    for(let i=0;i<5;i++)body+=rect(x0+9+i*12,y0+11,4,50,grey)
    body+=path('M142 169L234 124V234L142 189Z','none',0,'#b48945','opacity=".45"')
    for(let i=0;i<9;i++){
      body+=path(`M223 ${126+i*13}l16 ${[2,3,5].includes(i)?-7:7}`,[2,3,5].includes(i)?aqua:grey,4)
    }
    body+=path('M239 127L367 126L599 238L599 119L367 231L239 231Z','none',0,'#d9ac5e','opacity=".18" fill-rule="evenodd"')
    for(const y of [123,140,170,202,221,234])body+=path(`M239 ${y}H367L597 ${358-y}`,amber,1.45)
    for(const x of [367,512])body+=path(`M${x} 112q-23 66 0 133q23 -66 0 -133Z`,glass,1.4,glass,'opacity=".75"')
    body+=path('M452 118l24 119','#daf1f4',4)
    body+=path('M462 180l29 104 45 -14 -64 -90Z','none',0,amber,'opacity=".27"')
    body+=path('M486 287l55 -16','#83e6d5',7)
    body+=rect(600,109,17,142,url('sil'))+rect(617,109,5,142,url('pale'))
    for(let i=0;i<9;i++){
      const y=115+i*15.8
      body+=rect(597-(d.h?10:1),y,d.h?12:3,6,d.h?url('gold'):url('grain'))
      body+=rect(596-(d.h?10:1),y,3,6,url('grain'))
    }
    body+=label(94,106,`${spec.wavelength} nm`,amber,'middle',19)+label(226,106,'Mirrors',aqua,'middle',19)
    body+=label(452,106,'Relay',ink,'middle',19)+label(612,98,'Sample',ink,'middle',19)
    body+=label(552,294,'Power tap',aqua,'start',18)
    body+=path('M227 255V311H105v23',aqua,1.6,'none','stroke-dasharray="6 6"')
    body+=label(51,292,'Frame gate',faint)
    body+=rect(38,336,680,82,'#122833')
    const period=1000/spec.fps, ratio=spec.flash/period
    let s='M63 397'
    for(let i=0;i<3;i++)s+=`h15v-39h${210*ratio}v39h${195-210*ratio}`
    body+=path(s,aqua,2.4)
    body+=label(151,373,`${spec.flash} ms`,amber,'start',19,true)
    body+=label(490,315,`${spec.fps} Hz · ${num(period)} ms`,ink,'middle',18,true)
  }else if(stage.key===18){
    body+=rect(72,125,614,261,'#173745')+path('M70 113V388H688V113','#77a6bc',6)
    body+=path('M74 125H683','#82bbcc',2)
    body+=rect(168,294,424,60,url('sil'))+rect(168,354,424,6,url('pale'))
    const h=d.h?50:0
    for(let i=0;i<7;i++){
      const x=198+60*i
      body+=rect(x-9,294-h,18,h,url('gold'))
      body+=rect(x-9,288-h,18,6,url('grain'))
      for(const z of [-26,21])body+=rect(x+z,288,5,6,url('grain'))
    }
    body+=path('M380 83L395 211H402L421 83Z','#b8e3e6',2,'#16405a')
    body+=path('M400 77V209',aqua,2)
    body+=rect(106,91,16,101,url('pale'))+rect(106,170,16,47,'#92a6b2')
    body+=path('M114 92V66H246M400 86V66H360',faint,2)
    body+=rect(246,46,114,44,'#2d5c69')+label(303,76,'∆V(t)',ink,'middle',21,true)
    body+=label(446,79,'Scanning probe',aqua)
    body+=label(137,170,'Reference',faint)
    body+=path('M258 212H608',aqua,1.6,'none','stroke-dasharray="5 7"')
    body+=path('M258 212l9 -5m-9 5l9 5M608 212l-9 -5m9 5l-9 5',aqua,1.5)
    body+=label(494,196,'x, y',aqua,'middle',18,true)
    body+=path('M600 211h18m-9 0v77m-9 0h18M586 288h23',amber,1.6)
    body+=label(625,257,'z',amber,'start',23,true)
    body+=label(379,334,'No ground wire on the die',ink,'middle')
    body+=label(380,426,'Conductivity and temperature recorded',ink,'middle',20)
  }else{
    body+=label(380,75,'Proposed test matrix',ink,'middle',25)
    for(let i=0;i<3;i++){
      const x=53+i*232
      body+=rect(x,131,190,132,i===0?'#20303c':'#194152')
      body+=path(`M${x} 118v147h190v-147`,'#72a7bf',5)
      body+=rect(x+48,212,94,15,url('pale'))
      for(let k=0;k<6;k++)body+=rect(x+53+k*15,d.h?200:207,7,d.h?12:5,d.h?url('gold'):url('grain'))
      if(i===1)body+=path(`M${x-6} 121h202`,grey,13)
      if(i===2){
        body+=rect(x+41,99,107,104,url('light'))
        for(let k=0;k<6;k++)body+=path(`M${x+57+k*15} 112v79m-6 -6l6 6 6 -6`,amber,1.5)
      }
      body+=label(x+95,306,['Retained die','Dark soak','Illuminated'][i],i===2?amber:ink,'middle',20)
    }
    body+=path('M146 331v13h466v-13M379 331v42',aqua,1.4)
    body+=label(380,403,'Re-map drift against each die’s baseline',aqua,'middle',21)
  }
  return plate(id,[d.id+'  /  BENCH','SCHEMATIC'],stage.title,body,stage.body)
}

/** Opaque cylinder above a circular annular pupil, collimated illumination.
 * At each y only the positive-x half of the pupil can be hit. Integrate the
 * overlap by y = r sin(t) so the tip edge has a bounded slope. Fraction of
 * open annulus, excluding a cosine term and any stray light from neighbors.
 */
export function shadow(d,spec,height,degrees,N=512){
  const {r,pitch,inner}=d, a=r+spec.guard, b=inner-spec.guard
  if(!(b>a && height>=0 && degrees>=0 && degrees<=90 && N>0 && Number.isInteger(N))) throw RangeError('Invalid aperture geometry')
  const offset=height*Math.tan(degrees*Math.PI/180)
  if(offset+r+b>=pitch) throw RangeError('Neighbor shadows outside scope')
  if(offset<=spec.guard)return 0
  let area=0
  const dt=Math.PI/(2*N)
  for(let k=0;k<N;k++){
    const u=(k+.5)*dt, y=r*Math.sin(u), dx=r*Math.cos(u)
    const lo=Math.sqrt(a*a-y*y), hi=Math.sqrt(b*b-y*y)
    area+=Math.max(0,Math.min(hi,offset+dx)-lo)*dx
  }
  return 2*area*dt/(Math.PI*(b*b-a*a))
}

// Upper support of the disk tops with tilt and quadratic bow toward a planar target.
// For a given row the most distant center is always one of its two end sites.
// Reflection across both axes means that the first quadrant is sufficient.
export function faceExtent(d,spec) {
  const p=d.pitch, max=spec.width/2-spec.edge
  if(!(p>0 && Number.isFinite(max) && max>=p/Math.sqrt(3)))throw RangeError('Invalid die or pitch')
  let radius=0
  for(let j=0;;j++){
    const y=j*p*Math.sqrt(3)/2
    if(y+p/Math.sqrt(3)>max+1e-10)break
    const f=(j%2)/2
    const x=(Math.floor(max/p-.5-f+1e-10)+f)*p
    if(x>=0)radius=Math.max(radius,Math.hypot(x,y))
  }
  return radius+d.r
}

/** Perturb one manufactured cell. Distances in µm. Capacitances in nF.
 * Isolated diagnostics only. The benchmark intentionally uses ideal side insulation.
 */
export function tolerance(d,spec,opts={}){
  const {overlay=.25,bias=.10,gap=spec.gap,delta=0,skirt=0,wall=25,angle=0,tilt=0,bow=0}=opts
  const {pitch:p,h,outer,inner,r,shunt}=d
  if(![overlay,bias,gap,delta,skirt,wall,tilt,bow].every(Number.isFinite) || bow<0 || bow>10 || tilt<0 || tilt>1 ||
    overlay<0 || bias<0 || gap<0 || wall<0 || skirt<0 || (h && h+delta<=0)) throw Error('Invalid manufacturing perturbation')
  const height=h?h+delta:0
  const lip=Math.min(height,skirt)
  const extent=faceExtent(d,spec), alpha=tilt*Math.PI/180
  const edgeRise=extent*Math.tan(alpha)
  const worstGap=gap-height-edgeRise-bow
  const contactAngle=Math.atan(Math.max(0,gap-height-bow)/extent)*180/Math.PI
  const s=6000*1e-5 // µF/cm² × 10⁻⁵ → nF/µm²
  const tip=Math.PI*r*r*s, side=2*Math.PI*r*((height-lip)*wall*1e-5 + lip*s)
  const shade=shadow(d,spec,height,angle)
  const source=.51*spec.peak*Math.PI*((inner-spec.guard)**2-(r+spec.guard)**2)*(1-shade)
  return {
    mNom:p/2-outer-.85,
    mWorst:p/2-outer-.85-overlay-bias,
    bridge:p-2*(outer+bias),
    window:(outer-inner-1)/2-overlay-bias,
    guard:spec.guard-overlay-bias,
    clearance:gap-height,
    shuntSquares:shunt/300,shade,source,
    aspect:height/(2*r),height,tip,side,ratio:side/tip,extent,edgeRise,worstGap,contactAngle
  }
}
function marginPlot(id,d,z,m){
  const {overlay,bias}=z
  const x=t=>380+73*t
  const outer=d.outer-d.pitch/2
  const left=x(outer), right=x(outer+overlay+bias), other=x(-outer+overlay-bias)
  const trench=x(-.85), opposite=x(.85), l=123
  const c=m.mWorst<=0?'#ffab8d':aqua
  const url=k=>`url(#${id}${k})`
  let s=rect(42,207,676,134,url('sil'))+rect(42,180,676,27,palette.sic)
  s+=path(`M${trench} 207L${x(-.6)} 340H${x(.6)}L${opposite} 207Z`,palette.sio,3,url('oxide'))
  s+=rect(Math.max(44,x(outer-(d.outer-d.inner)+overlay-bias)),l,right-Math.max(44,x(outer-(d.outer-d.inner)+overlay-bias)),57,url('grain'))
  s+=rect(other,l,Math.min(716-other,73*(d.outer-d.inner+2*bias)),57,url('grain'))
  s+=path(`M${left} 96V200M${x(-outer)} 96V200`,amber,2,'none','stroke-dasharray="5 5"')
  s+=path(`M${trench} 98V204M${opposite} 98V204`,palette.sio,1.5)
  s+=path(`M${right} 107v91`,c,2.5)
  if(right!==trench)s+=rect(Math.min(right,trench),183,Math.abs(right-trench),22,c)
  s+=label(46,79,'Ring edge',ink,'start',22)+label(714,79,'Adjacent ring',ink,'end',22)
  s+=label(380,282,'Trench',ink,'middle',20)
  s+=label(72,244,'Dielectric',aqua)+path('M126 220v-28',aqua,2)
  s+=dim(trench,378,opposite,378,'1.70 µm',palette.sio)
  s+=label(380,428,`${m.mWorst<=0?'Overlap':'Clearance'}   ${num(Math.abs(m.mWorst),3)} µm`,c,'middle',22,true)
  return plate(id,[d.id+'  /  DETAIL','IDEAL  ┆  SHIFTED  │'],'Return alignment at the interpixel trench',s,'Section of two adjacent rings under a common mask shift and worst outward edge error. Broken gold lines are nominal edges.')
}

function beamPlot(id,d,spec,z,m){
  const scale=173/d.outer, cx=280,cy=240
  const x0=cx+scale*m.height*Math.tan(z.angle*Math.PI/180),r=d.r*scale
  const inner=(d.r+spec.guard)*scale,outer=(d.inner-spec.guard)*scale
  const clip=`<defs><clipPath id="${id}stop">${circ(cx,cy,outer,'white')}</clipPath></defs>`
  let s=clip+circ(cx,cy,173,`url(#${id}grain)`)+circ(cx,cy,scale*d.inner,'#25535b')
    +circ(cx,cy,outer,'#80dcca')
  s+=`<g clip-path="url(#${id}stop)">${path(`M${cx} ${cy}H${x0}`,'#c06235',2*r,'none','stroke-linecap="round"')}</g>`
  s+=circ(cx,cy,inner,'#24535b')+circ(cx,cy,r,`url(#${id}grain)`)
    +path(`M${cx} ${cy}H${x0}`,amber,2,'none','stroke-dasharray="4 4"')
    +circ(x0,cy,4,amber)
    +circ(cx,cy,r,'none','stroke="#eee9c5" stroke-width="2"')
  const offset=m.height*Math.tan(z.angle*Math.PI/180)
  const clearance=Math.atan(spec.guard/m.height)*180/Math.PI
  s+=label(510,108,'Beam shift at base',faint,'start',18)+label(510,141,`${num(offset,2)} µm`,ink,'start',25,true)
  s+=label(510,194,'First clipping angle',faint,'start',18)+label(510,227,`${num(clearance,2)}°`,ink,'start',25,true)
  s+=label(510,280,'Annulus blocked',faint,'start',18)+label(510,313,`${num(m.shade*100,2)}%`,amber,'start',25,true)
  s+=label(510,363,'Photocurrent source',faint,'start',18)+label(510,395,`${num(m.source,1)} nA`,aqua,'start',25,true)
  s+=label(29,432,'Plan view · one cell',faint,'start',17)
  return plate(id,[d.id+'  /  APERTURE',`${num(z.angle)}°  ·  ${spec.peak} mW/mm²`],'Geometric occlusion of the annular aperture',s,'Teal is the illuminated pupil. Rust indicates cylindrical occlusion under oblique illumination.')
}

function shaftPlot(id,d,z,m){
  const Y=v=>358-4.1*v
  const r=d.r*4.1,x=361, y=Y(m.height), yy=Y(z.gap)
  const lip=z.skirt*4.1
  const wall=({0:'#aec3c1',25:aqua,240:'#d9c0fc'})[z.wall]
  const name=({0:'Ideal wall',25:'TiO₂',240:'Pt'})[z.wall]
  let s=rect(90,yy,579,358-yy,'#214350','opacity=".56"')+
    rect(90,yy-23,579,23,'#31595d')+path(`M90 ${yy}H669`,aqua,1.7)
  s+=label(100,yy-6,'Inner layer',ink,'start',18)
  s+=rect(90,358,579,21,`url(#${id}sil)`)+rect(x-r,y+4,2*r,354-y,`url(#${id}gold)`)
  s+=rect(x-r-4,y,2*r+8,6,`url(#${id}grain)`)
  for(const x1 of [x-r-4,x+r]){
    s+=rect(x1,y+6,4,352-y,wall)
    if(lip>0)s+=rect(x1,y+6,4,lip,'#ec8c66')
  }
  s+=lead(1,305,x-r-2,312,name,wall,121)
  s+=lead(-1,268,x+r+2,y+5+lip,lip?'SIROF skirt':'Tip edge',lip?'#ffab8d':ink,632)
  s+=dim(64,yy,64,358,`${num(z.gap)} µm`)
  s+=dim(705,y,705,358,`${num(m.height)} µm`,amber)
  const c=m.clearance<=0?'#ff9992':amber
  if(m.clearance<=0)s+=rect(x-r,y,2*r,yy-y,c,'opacity=".85"')
  s+=path(`M${x+r+6} ${y}H490M480 ${yy}V${y}`,c,1.8,'none','stroke-dasharray="7 3"')
  s+=label(380,423,`${num(m.clearance,1)} µm tip clearance`,c,'middle',22,true)
  return plate(id,[d.id+'  /  SHAFT','LOCAL SECTION'],'Pillar-to-inner-layer separation',s,'The lower boundary represents the return-electrode plane. The wall color describes the coating. An overlap falls outside the electric-field model.')
}

function tiltPlot(id,d,z,m){
  const Y=h=>318-h*3.1
  const top=Y(z.gap), a=Y(z.bow-m.edgeRise), b=Y(z.bow+m.edgeRise), tip=Y(z.bow+m.edgeRise+m.height)
  const ctrl=Y(-z.bow)
  const warn=m.worstGap<=0, c=warn?'#ffab8d':amber
  let s=rect(55,top-23,650,23,'#31595d')+path(`M55 ${top}H705`,aqua,1.7)
  s+=label(68,top-6,'Target plane',ink,'start',18)
  s+=path(`M55 318H705`,faint,1,'none','stroke-dasharray="5 5"')
  s+=path(`M73 ${a}Q380 ${ctrl} 687 ${b}v18Q380 ${ctrl+18} 73 ${a+18}Z`,faint,1,`url(#${id}sil)`)
  for(const i of [-1,0,1]){
    const x=380+i*300, y=Y(i*m.edgeRise+i*i*z.bow), yt=Y(i*m.edgeRise+i*i*z.bow+m.height)
    s+=rect(x-8,yt,16,y-yt,`url(#${id}gold)`)
    s+=rect(x-10,yt,20,7,`url(#${id}grain)`)
    if(yt<top)s+=rect(x-10,yt,20,top-yt,'#d05b47','opacity=".88"')
  }
  s+=circ(380,318,5,aqua)
  s+=label(380,372,'Die center',aqua,'middle',18)
  s+=path('M380 328v23',aqua)
  s+=path(`M692 ${tip}h37M705 ${top}h17M716 ${tip}V${top}`,c,2)
  s+=label(380,423,`${num(m.worstGap)} µm minimum gap`,c,'middle',23,true)
  s+=label(380,59,`First contact at ${num(m.contactAngle,3)}°`,faint,'middle',19,true)
  return plate(id,[d.id+'  /  BOW',num(z.tilt)+'° · '+num(z.bow)+' µm'],'Clearance at the outermost active face',s,'The far edge moves toward a planar target. Vertical motion is magnified. The red area identifies overlap outside the conductor model.')
}

function trialStats(d,spec,z){
  const m=tolerance(d,spec,z)
  function row(name,value,bad=false,note=''){
    return `<div class="rf-result ${bad?'rf-bad':''}"><dt>${name}</dt><dd>${value}${note?` <small>${note}</small>`:''}</dd></div>`
  }
  let lines=row('Ring to trench',num(m.mWorst,3)+' µm',m.mWorst<=0,m.mWorst<=0?'Review overlap':'Clear')
    +row('Ring to ring',num(m.bridge)+' µm',m.bridge<=0)
    +row('Via enclosure',num(m.window)+' µm',m.window<=0)
    +row('Optical guard',num(m.guard)+' µm',m.guard<=0)
  if(d.h)lines+=row('Tip gap if parallel',num(m.clearance)+' µm',m.clearance<=0)
    +row('Worst gap at edge',num(m.worstGap)+' µm',m.worstGap<=0)
    +row('First contact angle',num(m.contactAngle,3)+'°',m.worstGap<=0)
    +row('Side / tip capacitance',num(m.ratio*100,1)+'%',m.ratio>=.1)
    +row('Pupil in shadow',num(m.shade*100,1)+'%')
  lines+=row('Active face',num(m.tip)+' nF')
  if(d.h)lines+=row('Cylindrical wall',num(m.side,3)+' nF')
  const cautions=[]
  if(m.mWorst<=0)cautions.push('The ring projects onto the trench. Check dielectric integrity. Overlap by itself does not prove a short.')
  if(m.bridge<=0)cautions.push('Neighboring rings touch. Independent returns fail.')
  if(m.window<=0)cautions.push('The assumed via is no longer enclosed.')
  if(m.guard<=0)cautions.push('Recalculate the optical window after patterning.')
  if(m.clearance<=0)cautions.push('Contact or penetration lies outside the conductor model.')
  else if(d.h&&m.worstGap<=0)cautions.push('The outermost tip reaches the inner layer. The planar model fails there.')
  if(m.ratio>=.1)cautions.push('The side capacitance is at least 10% of the tip. Recompute with distributed side current.')
  return {m,lines,cautions}
}
function tolerances(d,spec,state){
  function slider(key,caption,min,max,step){
    return `<label><span>${caption}<output data-rf-read="${key}"></output></span><input data-rf-var="${key}" aria-label="${caption}" type="range" min="${min}" max="${max}" step="${step}" value="${state[key]}"/></label>`
  }
  function options(key,caption,values){
    return `<label class="rf-list-option">${caption}<select data-rf-var="${key}">${values.map(([v,s])=>`<option value="${v}"${state[key]===v?' selected':''}>${s}</option>`).join('')}</select></label>`
  }
  return `<div class="rf-perturb">
    <div class="rf-choices">
      <h4>Manufacturing errors</h4>
      ${slider('overlay','Mask shift',0,.8,.01)}
      ${slider('bias','Edge uncertainty',0,.35,.01)}
      ${d.h?slider('delta','Pillar height error',-4,4,.1)
        +slider('skirt','SIROF wrap below tip',0,4,.1)
        +slider('angle','Beam angle in fluid',0,10,.1)
        +slider('tilt','Tilt about die center',0,1,.01)
        +slider('bow','Edge bow toward target',0,10,.1)
        +options('wall','Sidewall',[[0,'Ideal insulator'],[25,'TiO₂ · 25 µF/cm²'],[240,'Pt · 240 µF/cm²']])
        +options('gap','Base to inner layer',spec.gaps.map(t=>[t,t+' µm'])):''}
      <div class="rf-cts"><button type="button" data-rf="ideal">Ideal geometry</button><button type="button" data-rf="reset">Reset errors</button></div>
    </div>
    <div>
      ${d.h?`<div class="rf-plots" role="group" aria-label="Tolerance detail">${['Ring edge','Shaft','Pupil','Bow'].map((s,j)=>`<button type="button" data-rf-plot="${j}">${s}</button>`).join('')}</div>`:''}
      <div class="rf-drawing" data-rf-cal></div>
      <p class="rf-caption" data-rf-detail></p>
    </div>
    <div>
      <h4>Geometric checks</h4>
      <dl class="rf-vals" data-rf-stats></dl>
      <p class="rf-warnings" data-rf-warnings aria-live="polite"></p>
    </div>
  </div>
  <div class="rf-equations">
    <p><em>Overlay.</em> A ${num(d.pitch/2-d.outer-.85,3)} µm margin separates the ring and the 1.70 µm trench. Subtract shift and edge bias. A common shift leaves the two rings equally spaced. Outward bias on both edges narrows that space. The 1 µm via uses the opposite, inward bias for its worst case.</p>
    <p><em>Capacitance.</em> Use 6 mF/cm² for exposed SIROF. ${d.h?'The tip area is πr². Split the wall area 2πrh between the SIROF skirt and the remaining coating. The ratio compares capacitances at equal voltage. A 10% flag is an engineering prompt only. '+link(3):'The active area is πr². Flat devices skip the column and sidewall steps. '+link(1)}</p>
    <p><em>Scope.</em> ${d.h?'The shadow calculation sweeps an opaque disk across the nominal annulus by h tan θ. It omits refraction, diffraction and scattered light. The bow test combines quadratic height error with tilt in the worst direction. The gap starts at the study setting. ':''}These independent checks leave the field and replay unchanged. They do not establish yield or operating limits.</p>
  </div>`
}


// sidewall.csv, D=47 µm, finest available mesh. Total nC, wall fraction,
// axial drop mV. The geometry guard keeps these fixed cases out of custom studies.
const cases = {
  P60:["60,35,10,27,29,500",[[5.330186641,0.0,50.17397801],[5.413673824,0.03111825646,49.62075843],[6.046429266,0.2399446491,45.37866476],[5.88126944,0.1975671092,50.03609804],[5.37581567,0.03120715695,49.26292097],[5.837005018,0.1979147873,49.64246896]]],
  P40:["40,35,7,17,19,900",[[2.234566701,0.0,20.30316574],[2.282739146,0.04470304196,19.96066263],[2.611949083,0.3151994784,17.43482826],[2.506320191,0.2610433208,20.27427883],[2.197465102,0.04481801089,19.21182926],[2.409623293,0.2612209359,19.48939401]]],
  P30:["30,35,5.5,12,14,1800",[[1.123835389,0.0,9.885908026],[1.150829515,0.05599282187,9.649632632],[1.319903955,0.3677496364,8.039617145],[1.266617738,0.3084768845,9.843383351],[1.060816685,0.05602185707,8.894561107],[1.167092194,0.3085058868,9.069742227]]],
  P20:["20,35,4,7,9,3900",[[0.1789763364,0.0,1.503967198],[0.1841227092,0.07398726694,1.452722481],[0.2127780358,0.4388686621,1.139552841],[0.2045894316,0.3765403479,1.507080165],[0.1380215685,0.07398749354,1.088985632],[0.1533630786,0.3765405996,1.129728028]]],
  S28:["28,35,5,10,12,2755",[[0.7411898272,0.0,6.432942759],[0.7581404483,0.06148166856,6.242690359],[0.8585076826,0.3909515043,5.019723433],[0.8272199855,0.3291819111,6.319278883],[0.6626226717,0.061491016,5.456116378],[0.7229003737,0.3291903105,5.522330354]]]
}
function boundaryTest(d,spec){
  const c=cases[d.id]
  if(!d.h||!c||c[0]!==[d.pitch,d.h,d.r,d.inner,d.outer,d.shunt].join(',')||
    spec.guard!==1||spec.flash!==9.8||spec.peak!==2||spec.wavelength!==880)return ''
  const names=['Insulating','TiO₂','Platinum','TiO₂ + skirt','TiO₂','TiO₂ + skirt']
  const rows=c[1], q=rows[2][0]/rows[0][0], v=rows[2][2]/rows[0][2]
  return `<summary><span>What if the shaft carries current?</span><small>${d.id} · first flash at 47 µm</small></summary>
    <div class="rf-response">
      <div><h4>More charge can produce a weaker field</h4>
        <p>With the platinum sidewall, this ${d.id} pixel delivered ${num((q-1)*100,1)}% more charge than the insulated reference. The voltage difference across the target region <em>fell by ${num((1-v)*100,1)}%</em>. The model spreads part of the current down the shaft, closer to the return ring.</p>
        <p>A separate finite element test divides the tip, shaft and ring into local capacitors. The SIROF skirt wraps 1 µm below the tip. At 5°, we also reduce light collection by the shadow of the post.</p>
        <p class="rf-caption">Fixed test cases with one active pixel. Moving the sliders above leaves these rows unchanged. Coating inputs from ${link(3)}. <a href="${notes}sidewall.csv" target="_blank" rel="noopener noreferrer">All 72 tests ↗</a></p>
      </div>
      <div>
        <table>
          <thead><tr><th scope="col">Wall</th><th scope="col">Beam</th><th scope="col">Total nC</th><th scope="col">Wall share</th><th scope="col">Drop mV</th></tr></thead>
          <tbody>${rows.map(([nc,wall,drop],j)=>`<tr><th scope="row">${names[j]}</th><td>${j<4?0:5}°</td><td>${nc.toFixed(3)}</td><td>${(wall*100).toFixed(1)}%</td><td>${drop.toFixed(2)}</td></tr>`).join('')}</tbody>
        </table>
        <p class="rf-caption">A 9.8 ms pulse at 2 mW/mm² illuminates a fresh pixel. Wall share is the fraction of active charge delivered at the side. The last column averages the on-axis extracellular voltage difference across a 70 µm span starting 47 µm above the ring. It does not measure a membrane potential or a percept.</p>
      </div>
    </div>`
}

function blobDownload(filename,content,type){
  const u=URL.createObjectURL(new Blob([content],{type})), a=document.createElement('a')
  a.href=u
  a.download=filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(()=>URL.revokeObjectURL(u),2000)
}
function records(spec,d,steps,m,z){
  const record=['lot','wafer','die','position','process_revision','recipe','instrument','operator','before','result','unit','uncertainty','reviewer','disposition','raw_data_path']
  const blank=record.map(()=>'')
  const cols=['design','stage','operation','drawing_guide','proposed_work','measure','hold_reason','references',...record]
  const rows = [cols]
  for(let i=1;i<steps.length;i++){
    const st=steps[i]
    rows.push([d.id,i,st.name,st.layers,st.body,st.measure,st.stop,st.refs.map(source).join(' | '),...blank])
  }
  const check=[
    ['pitch',d.pitch,'µm'],['active radius',d.r,'µm'],['projection height',d.h,'µm'],['ring inner radius',d.inner,'µm'],
    ['ring outer radius',d.outer,'µm'],['device thickness',spec.thickness,'µm'],['shunt',d.shunt,'kΩ'],
    ['assumed sheet resistance',300,'kΩ/□'],['equivalent squares',m.shuntSquares,'□'],
    ['calculated aperture',Math.PI*((d.inner-spec.guard)**2-(d.r+spec.guard)**2),'µm²'],
    ['mask shift',z.overlay,'µm'],['edge uncertainty',z.bias,'µm'],['ring-to-trench minimum',m.mWorst,'µm'],
    ['via margin',m.window,'µm'],['ring-to-ring minimum',m.bridge,'µm'],['guard margin',m.guard,'µm'],
    ['modeled face capacitance',m.tip,'nF']
  ]
  if(d.h) check.push(['base gap',z.gap,'µm'],['height deviation',z.delta,'µm'],['tip gap',m.clearance,'µm'],
    ['Beam angle in fluid',z.angle,'degrees'],['Aperture shadow',m.shade,'fraction'],['Calculated photocurrent source',m.source,'nA'],
    ['tilt',z.tilt,'degrees'],['edge bow',z.bow,'µm'],['outermost tip radius from center',m.extent,'µm'],['minimum tilted clearance',m.worstGap,'µm'],['tilt to contact',m.contactAngle,'degrees'],
    ['SIROF skirt',z.skirt,'µm'],['wall specific capacitance',z.wall,'µF/cm²'],['modeled wall capacitance',m.side,'nF'],['wall/tip ratio',m.ratio,'fraction'])
  for(const [label,value,unit] of check){
    rows.push([d.id,'Calculation',label,'',+value.toFixed(6)+' '+unit,'Model input or analytic estimate','','',...blank])
  }
  return '\ufeff'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n'
}
let instances=0

/** Mount into a blank element. Calling select() preserves the corresponding process stage. */
export function mount(el,spec,selectId){
  const uid='btsrf'+(++instances)+'-'
  const q=s=>el.querySelector(s)
  let studyGap=spec.gap
  const defaults=()=>({overlay:.25,bias:.10,gap:studyGap,delta:0,skirt:0,wall:25,angle:0,tilt:0,bow:0})
  let d,list,i=0,state=defaults(),timer=0,svg='',plot=0
  const root=document.createElement('div')
  root.className='rf-work'
  el.replaceChildren(root)
  root.innerHTML=`
    <div class="rf-intro">
      <div><p><em>Proposed bench process &nbsp;·&nbsp; <a href="${notes}fab-traveler.md" target="_blank" rel="noopener noreferrer">Read the workflow ↗</a></em></p><div data-rf-label></div></div>
      <div class="rf-cts">
        <button type="button" data-rf="svg">Drawing ↓</button>
        <button type="button" data-rf="csv" title="Inspection log with proposed operations, empty results and current tolerance assumptions">Inspection CSV ↓</button>
      </div>
    </div>
    <div class="rf-tabs" aria-label="Fabrication modules" role="group">${groups.map((s,j)=>`<button type="button" data-rf-group="${j}">${s}</button>`).join('')}</div>
    <div class="rf-guide">
      <div class="rf-panel">
        <div class="rf-drawing" data-rf-svg></div>
        <div class="rf-strip">
          <button type="button" data-rf="play">Run sequence</button>
          <input type="range" data-rf-progress aria-label="Process step" min="0" max="1" value="0" step="1"/>
          <output data-rf-count></output>
        </div>
        <p class="rf-caption" data-rf-caption></p>
        <details class="rf-key"><summary>Material key</summary><div data-rf-key></div></details>
      </div>
      <div class="rf-copy">
        <div class="rf-step">
          <button type="button" data-rf="prev" aria-label="Previous process step">←</button>
          <select data-rf-menu aria-label="Fabrication step"></select>
          <button type="button" data-rf="next" aria-label="Next process step">→</button>
        </div>
        <div data-rf-text aria-live="polite" aria-atomic="true"></div>
      </div>
    </div>
    <details class="rf-details">
      <summary><span>Test fabrication tolerances</span><small data-rf-tldr></small></summary>
      <div data-rf-tol></div>
    </details>
    <details class="rf-details rf-side" data-rf-side hidden></details>`
  function stop(){
    clearInterval(timer)
    timer=0
    q('[data-rf=play]').textContent=i===list.length-1?'Replay':'Run sequence'
    q('[data-rf=play]').setAttribute('aria-pressed','false')
    q('[data-rf-text]').setAttribute('aria-live','polite')
  }
  function render(){
    const st=list[i]
    q('[data-rf-menu]').value=String(i)
    q('[data-rf-count]').value=i===0?'Overview':two(i)+' / '+two(list.length-1)
    q('[data-rf-progress]').value=String(i)
    q('[data-rf-progress]').setAttribute('aria-valuetext',st.name)
    q('[data-rf=prev]').disabled=i===0
    q('[data-rf=next]').disabled=i===list.length-1
    for(const button of root.querySelectorAll('[data-rf-group]'))button.setAttribute('aria-pressed',String(+button.dataset.rfGroup===st.group))
    svg=(st.key<17?section:fixture)(uid,spec,d,st)
    q('[data-rf-svg]').innerHTML=svg
    q('.rf-key').hidden=st.key>=17
    q('[data-rf-caption]').textContent=st.key<17?'Section through a pixel center. Vertical dimensions are schematic and thin films are enlarged.':'Proposed equipment arrangement. No measured data.'
    q('[data-rf-text]').innerHTML=`
      <h3>${st.title}</h3><p>${st.body}</p>
      <dl><div><dt>${i?'Inspect':'Explore'}</dt><dd>${st.measure}</dd></div>
      <div><dt>${i?'Risk':'Status'}</dt><dd>${st.stop}</dd></div></dl>
      <div class="rf-basis">${st.layers?tag('GDS '+st.layers):''} <span>Basis &nbsp; ${st.refs.map(link).join(' · ')}</span></div>`
    if(i===list.length-1 || !timer)stop()
  }
  function drawCalc(){
    const {m,lines,cautions}=trialStats(d,spec,state)
    const basis=q('[data-rf-tldr]')
    basis.textContent=`${d.id} · ${num(m.mWorst,3)} µm ring margin`
    basis.classList.toggle('rf-bad',m.mWorst<=0)
    for(const o of root.querySelectorAll('[data-rf-read]')){
      o.value=num(state[o.dataset.rfRead])+(['angle','tilt'].includes(o.dataset.rfRead)?'°':' µm')
    }
    if(!d.h)plot=0
    const pid=uid+'enl-'
    for(const b of root.querySelectorAll('[data-rf-plot]'))b.setAttribute('aria-pressed',String(+b.dataset.rfPlot===plot))
    q('[data-rf-cal]').innerHTML=plot===0?marginPlot(pid,d,state,m):plot===1?shaftPlot(pid,d,state,m):plot===2?beamPlot(pid,d,spec,state,m):tiltPlot(pid,d,state,m)
    q('[data-rf-detail]').textContent=[
      'Dashed gold marks the nominal edges. Thin films are enlarged. Positive mask shift moves both rings to the right.',
      'Height measured from the return plane. A rust stripe shows the SIROF skirt. Film thickness is enlarged.',
      'Teal shows the pupil and rust marks the shadow. Source current assumes 0.51 A/W at the reference peak. The circuit sets delivered current.',
      'Three representative pillars across the extreme span. Bow, tilt and vertical scale are exaggerated. Red indicates overlap with the target plane.'
    ][plot]
    q('[data-rf-stats]').innerHTML=lines
    q('[data-rf-warnings]').textContent=cautions.length?cautions.join(' '):'No warning under these assumed tolerances. Physical tests remain open.'
  }
  function tolerancePanel(){
    q('[data-rf-tol]').innerHTML=tolerances(d,spec,state)
    drawCalc()
  }
  function setActive(id){
    const next=spec.designs.find(x=>x.id===id)
    if(!next)throw new RangeError('Unknown pixel geometry')
    if(next===d)return
    const currentKey=list?.[i]?.key??0
    d=next
    list=stages(spec,d)
    i=list.findIndex(item=>item.key===currentKey)
    if(i<0)i=list.findIndex(item=>item.key===9)
    stop()
    q('[data-rf-label]').innerHTML=`<strong>${esc(d.id)}</strong> · ${d.pitch} µm pitch · Ø ${num(2*d.r)} µm ${d.h?'tip':'disk'} · ${d.h?d.h+' µm pillar':'planar'}`
    q('[data-rf-progress]').max=String(list.length-1)
    q('[data-rf-menu]').innerHTML=list.map((st,j)=>`<option value="${j}">${j?two(j)+' · ':''}${st.name}</option>`).join('')
    const colors=[
      ['p-type Si','#42647b'],['n⁺ Si',palette.n],['p⁺ Si',palette.p],['SiO₂',palette.sio],['Trench fill','#8a9da9'],
      ['a-Si resistor',palette.shunt],['Ti / Pt','#c8d3d9'],['a-SiC',palette.sic],['SIROF','#566d81'],
      ...(d.h?[['Gold','#e9b65c'],['TiO₂',aqua],['Temporary film','#775e91']]:[])
    ]
    q('[data-rf-key]').innerHTML=colors.map(([t,c])=>`<span><i style="background:${c}" aria-hidden="true"></i>${t}</span>`).join('')
    const data=boundaryTest(d,spec), side=q('[data-rf-side]')
    side.hidden=!data
    side.innerHTML=data
    tolerancePanel()
    render()
  }
  function jump(j){ stop();i=Math.max(0,Math.min(list.length-1,j));render() }
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b||!root.contains(b))return
    if(b.hasAttribute('data-rf-plot')){plot=+b.dataset.rfPlot;drawCalc();return}
    if(b.hasAttribute('data-rf-group')){jump(list.findIndex(st=>st.group===+b.dataset.rfGroup));return}
    switch(b.dataset.rf){
      case 'next':jump(i+1);break
      case 'prev':jump(i-1);break
      case 'play':
        if(timer){stop();break}
        if(i===list.length-1||i===0)jump(1)
        b.textContent='Pause'
        b.setAttribute('aria-pressed','true')
        q('[data-rf-text]').setAttribute('aria-live','off')
        timer=setInterval(()=>{
          if(!root.isConnected){clearInterval(timer);return}
          if(document.hidden){stop();return}
          i++;render()
        },5400)
        break
      case 'svg':blobDownload(d.id+'-'+two(i)+'-section.svg',svg,'image/svg+xml;charset=UTF-8');break
      case 'csv':blobDownload(d.id+'-inspection.csv',records(spec,d,list,tolerance(d,spec,state),state),'text/csv;charset=UTF-8');break
      case 'ideal':
      case 'reset':
        state=b.dataset.rf==='ideal'?{...defaults(),overlay:0,bias:0,wall:0}:defaults()
        for(const x of root.querySelectorAll('[data-rf-var]'))x.value=state[x.dataset.rfVar]
        drawCalc()
        break
    }
  })
  function input(e){
    const f=e.target
    if(f.hasAttribute('data-rf-progress') || f.hasAttribute('data-rf-menu')){
      if(+f.value!==i)jump(+f.value)
    }else if(f.dataset.rfVar && state[f.dataset.rfVar]!==Number(f.value)){
      const key=f.dataset.rfVar
      plot=key==='angle'?2:['tilt','bow'].includes(key)?3:['overlay','bias'].includes(key)?0:plot===3&&['gap','delta'].includes(key)?3:1
      state[key]=Number(f.value);drawCalc()
    }
  }
  root.addEventListener('input',input)
  root.addEventListener('change',input)
  setActive(selectId??spec.designs[0].id)
  function gap(value){
    if(!spec.gaps.includes(value))return
    studyGap=value
    state.gap=value
    const control=q('[data-rf-var=gap]')
    if(control){control.value=String(value);drawCalc()}
  }
  return {select:setActive,gap,destroy(){clearInterval(timer);root.remove()}}
}
