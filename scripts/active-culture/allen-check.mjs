import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { createActiveCable, stepActiveCable } from '../../src/lib/cortex/active-cable.js';
import { axonIds, tracePath, runCommand, assetPath } from '../../src/lib/crystal-palace/validation/propagation.js';

const dx=20, dt=.005, sigma=.7, width=5, height=9;
const sha=data=>createHash('sha256').update(data).digest('hex');
const one=x=>x.toFixed(1), two=x=>x.toFixed(2);
function primitive(x,y,z) {
  return x*Math.asinh(y/Math.hypot(x,z)) + y*Math.asinh(x/Math.hypot(y,z))
    - z*Math.atan2(x*y, z*Math.hypot(x,y,z));
}
function uniformField(x,y,z) {
  let sum=0;
  for(const sx of [-1,1]) for(const sy of [-1,1]) {
    sum += sx*sy*primitive(x+sx*width/2,y+sy*height/2,z);
  }
  return 1000*sum/(2*Math.PI*sigma*width*height);
}
// Independent midpoint quadrature checks the finite-rectangle integral and units.
for(const [x,y,z] of [[0,0,5],[8,-9,5],[-12,3,6],[520,420,5]]) {
  const N=180;
  let sum=0;
  for(let i=0;i<N;i++) for(let j=0;j<N;j++) {
    sum += 1/Math.hypot(x+((i+.5)/N-.5)*width,y+((j+.5)/N-.5)*height,z);
  }
  assert(Math.abs(uniformField(x,y,z)/(1000*sum/(2*Math.PI*sigma*N*N))-1)<1e-5);
}
const geometry=[], findings=[], sources=[];
for (const [k,id] of axonIds.entries()) {
  const label='ABC'[k], bytes=readFileSync('./public'+assetPath(id,dx));
  const model=JSON.parse(gunzipSync(bytes)), nodes=model.nodes;
  assert.equal(model.specimenId,id);
  const path=tracePath(nodes);
  const warm=createActiveCable(nodes,model.fit);
  for(let i=0;i<Math.round(100/dt);i++) stepActiveCable(warm,dt);
  let origin=-1, distance=Infinity, arc=0;
  for(const i of path.route) {
    const center=arc+nodes[i].lengthUm/2;
    if(Math.abs(center-20)<Math.abs(distance-20)){origin=i; distance=center;}
    arc+=nodes[i].lengthUm;
  }
  const [ox,oy]=nodes[origin].centerUm;
  const field=Float64Array.from(nodes,n=>{
    const [x,y]=n.centerUm;
    const z=n.sectionType==='axon'?5:Math.max(5,(n.diameterUm || 0)/2);
    return uniformField(x-ox,y-oy,z);
  });
  assert(field.every(v=>v>0&&Number.isFinite(v)));
  const radii=path.probes.map(i=>Math.hypot(nodes[i].centerUm[0]-ox,nodes[i].centerUm[1]-oy));
  geometry.push([label+' • '+id,nodes.length,two(warm.voltageMv[0]),two(distance),'('+two(ox)+', '+two(oy)+')',path.distance.map(one).join(' / '),radii.map(one).join(' / ')]);
  sources.push('- Cell '+label+' uses '+assetPath(id,dx).split('/').at(-1)+' with SHA-256 '+sha(bytes)+'.');
  for (const drive of [0,1,2,3]) {
    let row;
    try {
      const r=runCommand(warm,path,[field,field],{dt,drive},'10');
      const status=e=>e.status==='event'?'event '+two(e.time):e.status==='silent'?'quiet':'uncertain '+two(e.time);
      row=[label,drive,...r.readings.map(status),r.direction,one(Math.max(...r.traces[0].slice(75))),r.tips+'/'+path.tips.length,r.unknownTips];
    } catch(e) {
      if(!/supported voltage domain|Nonpositive intracellular calcium/.test(e.message)) throw e;
      row=[label,drive,'unresolved','—','—','—','solver stopped','—','—','—'];
      sources.push('- Cell '+label+' at '+drive+' µA stopped with “'+e.message+'”');
    }
    console.log(row.join(' | '));
    findings.push(row);
  }
}

function table(head,rows){
  const line=a=>'| '+a.join(' | ')+' |';
  return [line(head),line(head.map(()=>'---')),...rows.map(line)].join('\n');
}
const n=(i,label)=>findings.filter(r=>r[1]&&String(r[i]).startsWith(label)).length;
const events=n(2,'event'), outward=n(6,'outward'), unresolved=n(6,'solver stopped');
const expected=findings.every(([label,drive,soma,p1,p2,p3,direction,peak,tips,unknown])=>{
  const a=label==='A'&&drive===3, b=label==='B'&&drive===2;
  return soma==='quiet'&&[p1,p2,p3].every(x=>a||b?x.startsWith('event '):x==='quiet')
    && direction===(a?'uncertain':b?'outward':'silent')
    && (a?tips==='73/73':b?tips==='3/3':tips.startsWith('0/'))&&unknown===0;
});
const report=`# Full traced human models under one projected electrode

Across nine nonzero commands, the count of qualifying somatic events was ${events}, the count of resolved outward sequences was ${outward} and the count of solver interruptions was ${unresolved}. ${findings.filter(row=>row[1]===0).every(row=>row.slice(2,6).every(x=>x==='quiet')&&row[8].startsWith('0/')&&row[9]===0)?'All three zero-current controls were quiet.':'Review the zero-current controls below.'}

${expected ? '**Two commands reached remote axon probes while leaving the soma quiet.** At 3 µA, cell A showed events at all three probes and 73 of 73 tips. The full path did not pass the direction test. Cell B showed a resolved outward sequence and events at all three tips at 2 µA. At 3 µA, the same probes and tips were quiet. This reversal cautions against assuming that every current above a single threshold will recruit the axon. Cell C showed no event at these probes or tips.' : 'The computed responses differ from the original cross-check. Review the table before interpreting these results.'}

Each row tests one projected cell alone. This cross-check cannot estimate 10,000-cell coverage, off-target recruitment, or independent command success. There was no optimization over contact location, angle or current.

## Results

Times next to events are first upward crossings in ms from trial start. The stimulus starts at 1 ms and ends at 1.5 ms. Somatic peaks use samples every 0.02 ms from 1.5 ms through 24 ms. The tip count shows resolved events divided by all modeled tips. The last column counts unresolved tips.

${table(['Cell','µA','Soma','P1','P2','P3','Axon sequence','Peak soma (mV)','Tips','Unresolved tips'],findings)}

## Projection and measurement

${table(['Cell and specimen','Nodes','Initial soma (mV)','Site arc (µm)','Site XY (µm)','P1 / P2 / P3 arc (µm)','Planar distance from site (µm)'],geometry)}

- The original cable trees, path lengths, axial conductances, fitted ion channels and branch topology remain intact. For the applied field only, all axonal centers lie 5 µm above the surface. Other centers lie at the larger of 5 µm or their compartment radius. XY follows the original reconstruction in µm. This projection can create spatial overlaps and place the soma against the surface. It does not represent a measured preparation.
- A 5 × 9 µm rectangular opening, long axis along Y, is centered on the compartment nearest 20 µm along the longest axon path from its own origin. Cell B starts on a dendrite. P1, P2 and P3 are centers nearest 10%, 50% and 90% of the longest path. The planar distances show how far these probes lie from the projected opening. Pitch is immaterial here because a single contact is energized with a distant return. The site lies exactly over the selected node, without lattice misalignment.
- The half-space conductivity is 0.7 S/m. Uniform normal current density gives 1000/(2πσ) times the area-averaged inverse distance in µm, in mV per µA. The analytical integral over the opening is ${two(uniformField(0,0,5))} mV per µA at its center at 5 µm height. Four checks against 180 × 180 midpoint quadrature agreed within a relative tolerance of 0.00001. The extracellular potential omits interface impedance, sealing, material limits and conductivity boundaries beyond the plane.
- The solver uses the laboratory's 20 µm nominal mesh, 5 µs time step and 34 °C. Conditioning lasts 100 ms from the fitted initial state. Each 24 ms trial starts from an identical copy of that cell's conditioned state. The first phase is negative for 200 µs, then 100 µs at zero, then the reversed phase for 200 µs. These are numerical inputs only.
- The laboratory detector requires one upward −25 mV crossing at or after stimulus onset, a peak at least 0 mV within 3 ms and recovery below −40 mV. Other crossings are uncertain. Outward classification requires a continuous qualifying path between the probes and ordered crossing and peak times. An isolated local threshold crossing during the waveform can be direct polarization. The solver stops if the membrane leaves the supported −250 to +150 mV interval or calcium becomes nonpositive.

## Limits and reproduction

The 20 µm nominal spacing is coarse relative to a 5 × 9 µm opening. Quantitative response thresholds require mesh and time refinement. The Allen models fit human somatic recordings using a short substitute axon. The laboratory transfers fitted axon mechanisms to the reconstructed branches without myelin. The tissue traces, projection and channel distribution have not been validated for extracellular stimulation in a planar culture. A somatic event and an event at a remote axon probe answer different questions.

Run node scripts/active-culture/allen-check.mjs from the repository root to regenerate the report in the current directory. See docs/cortex/PALACE_AXON_PROPAGATION.md, public/models/cortex/propagation/LICENSE.txt and src/lib/cortex/LICENSE-Allen.txt for provenance, detector details and redistribution terms.

${sources.join('\n')}
`;
writeFileSync('allen-check.md',report);
