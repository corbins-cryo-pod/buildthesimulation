import {atlasCenters} from './neural-atlas-geometry.js';
import {geometryFor,MODEL_VERSION} from './research-model.js';

const labels={cuff:'Surface cuff',intrafascicular:'Intrafascicular',sieve:'Sieve',microchannel:'Microchannel'};
const origins={desk:'Desk',bench:'Bench',foundry:'Foundry'};
const paper='#f8f0dd', brassy='#ffd088', teal='#9addcf', blue='#9acafd', coral='#ff9379';
const safeText=s=>String(s??'').replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu,'')
  .replace(/[\u202a-\u202e\u2066-\u2069]/gu,'');
const xml=s=>safeText(s).replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&apos;'}[k]));
const short=(s,n)=>{const a=[...safeText(s)];return a.length<=n?a.join(''):a.slice(0,n-1).join('')+'…';};
const number=n=>Number(n.toFixed(2));
const signed=n=>(number(n)>0?'+':'')+number(n);
const label=(x,y,s,color=paper,anchor='start',size=14)=>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="${anchor}" font-size="${size}">${xml(s)}</text>`;

// A transverse review plate. Keep the solver's actual centerline points in µm,
// including shifted round caps. The support outlines are schematic.
function section(design){
  const centers=atlasCenters(design);
  const ring='<ellipse rx="121" ry="119" fill="#2d433b" stroke="#849d8c"/><ellipse rx="116" ry="114" fill="none" stroke="#5f7163"/>';
  if(design==='microchannel')return ring+centers.map(([x,y])=>
    `<g transform="translate(${x} ${y})"><rect x="-27" y="-56" width="54" height="112" fill="none" stroke="#879b89"/><rect x="-21" y="-50" width="42" height="100" fill="#162827" stroke="#9bb4a3"/></g>`).join('');
  if(design==='sieve')return ring+'<ellipse rx="108" ry="104" fill="#455446" stroke="#8fa893"/>'+
    centers.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="23" fill="#162827" stroke="#adbd9d"/>`).join('');
  return ring+centers.map(([x,y],i)=>
    `<g transform="translate(${x} ${y}) rotate(${(i*.42-.45)*180/Math.PI})"><ellipse rx="42" ry="37" fill="#172927" stroke="#a4b49c"/><ellipse rx="38.4" ry="33.8" fill="none" stroke="#50685e"/></g>`).join('')+
    (design==='cuff'?'<circle r="126" fill="none" stroke="#aa9068" stroke-width="3.8"/>':
      '<path d="M-140 -44L-47 -39L41 -35" stroke="#b8a388" fill="none" stroke-width="6"/>');
}

export function maskDrawing(specimen,traveler){
  const {setup,fibers,contacts,overlaps}=geometryFor(specimen.setup);
  const nearest=fibers.reduce((a,b)=>a.distance-a.r<=b.distance-b.r?a:b);
  const gap=nearest.distance-nearest.r, ink=gap<0?coral:paper;
  const magnitude=gap!==0&&Math.abs(gap)<.005?'<0.005':String(number(Math.abs(gap)));
  const clearance=magnitude+' µm '+(gap<0?'overlap':gap===0?'contact':'clearance');
  const status=gap<0?'Overlap':traveler.inspected?'Inspected':traveler.maskCurrent?'Mask reviewed':'Unchecked';
  const last=specimen.checks?.at(-1);
  const origin=last?'Last · '+(origins[last.origin]??'Review')+' '+last.station:'No review';
  const record={model:MODEL_VERSION,sectionZUm:0,units:'µm',positiveY:'down',specimenId:safeText(specimen.id),
    name:safeText(specimen.name),placement:safeText(traveler.key),setup,closestFiber:nearest.id,gapUm:gap,overlaps,
    status,checkCount:specimen.checks?.length??0,
    latestCheck:last?{origin:last.origin,station:last.station,at:last.at,setup:last.setup}:null};
  const rotation=setup.design==='cuff'?signed(setup.angle)+'°   /   ':'';
  const side=nearest.x<0?-1:1, ty=Math.max(-76,Math.min(76,nearest.y));
  const marker=nearest.r+3;
  const grid=Array.from({length:15},(_,i)=>i*20-140).map(d=>`M${d} -140v280M-200 ${d}h400`).join('');
  const fiberArt=fibers.map(f=>{
    const paint=overlaps.includes(f.id)?coral:f.id===nearest.id?paper:teal;
    return `<g data-fiber="${f.id}" transform="translate(${f.x} ${f.y})"><circle r="${f.r}" fill="#112422" stroke="${paint}" stroke-width="1.25"/><circle r="${f.r*.56}" fill="${paint}"/></g>`;
  }).join('');
  const strokes=contacts.filter(c=>!c.remote).map(c=>
    `<path data-contact="${c.id}" d="M${c.path.map(p=>p.join(' ')).join('L')}" stroke="${c.role==='source'?brassy:blue}" stroke-width="${c.r*2}"/>`).join('');
  const returnLabel=contacts[1].remote?'Remote return':contacts[1].id+' return';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="448" height="438" viewBox="0 0 448 438" role="img" font-family="Arial, sans-serif">
<title>${xml(specimen.name)} · ${xml(specimen.id)} · ${xml(traveler.key)}</title>
<desc>${labels[setup.design]} at z = 0 µm. Closest fiber to C1 is ${nearest.id} with ${xml(clearance)}. ${xml(status)}. Synthetic transverse geometry only. No production mask or machine measurements.</desc>
<metadata>${xml(JSON.stringify(record))}</metadata>
<rect width="448" height="438" fill="#172724"/>
<g font-weight="bold">${label(14,21,labels[setup.design],brassy)}${label(434,21,rotation+'C1 shift  '+signed(setup.offset)+' µm',paper,'end')}</g>
${label(14,42,short(specimen.name,19))}${label(434,42,short(traveler.key,16),teal,'end')}
<path d="M14 53H434M14 349H434M14 407H434" stroke="#687669"/>
<g transform="translate(224 201)">
<path d="${grid}" stroke="#324641" stroke-width=".65"/>
<path d="M-205 0H205M0 -140V140" stroke="#6d8076" stroke-dasharray="3 5"/>
${section(setup.design)}
${fiberArt}
<g fill="none" stroke-linecap="round" stroke-linejoin="round">${strokes}</g>
<g stroke="${ink}" fill="none"><circle cx="${nearest.x}" cy="${nearest.y}" r="${marker}" stroke-width="1.6" stroke-dasharray="4 2"/>
<path d="M${nearest.x+side*marker} ${nearest.y}L${side*141} ${ty}H${side*165}" stroke-width="1.3"/></g>
${label(side*171,ty+5,nearest.id,ink,side>0?'start':'end',16)}
<path data-scale-um="50" d="M-200 -118v5h50v-5" fill="none" stroke="${paper}" stroke-width="2"/>
${label(-175,-122,'50 µm',paper,'middle')}
<path d="M153 -106v-23h25m-6 -4l6 4 -6 4M149 -112l4 6 4 -6" fill="none" stroke="#cdc9b6" stroke-width="1.4"/>
${label(183,-124,'+x')}${label(162,-101,'+y')}
</g>
<path d="M16 365h19" stroke="${brassy}" stroke-width="5" stroke-linecap="round"/>
${label(44,370,'C1 source')}${contacts[1].remote?'':`<path d="M147 365h19" stroke="${blue}" stroke-width="5" stroke-linecap="round"/>`}
${label(175,370,returnLabel,contacts[1].remote?paper:blue)}
<g font-weight="bold">${label(434,370,status,gap<0?coral:teal,'end')}</g>
${label(14,394,'Nearest  '+nearest.id+'   /   '+clearance,ink)}${label(434,394,short(origin,22),paper,'end')}
${label(14,427,'Synthetic section   ·   z = 0 µm','#bfc7b8')}${label(434,427,MODEL_VERSION,'#bfc7b8','end',13)}
</svg>`;
}
