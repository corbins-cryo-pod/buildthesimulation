// Reduced local tree for recording templates and finite pulse screening.
// [lateral, depth, transverse] µm. Shortened to fit the bounded FEM domain.
import { compileCable, stepCable } from '../stimulation/membrane.js';

export const settings = { dt: 0.005, axialResistivity: 150, sodiumScale: 1 };
export const samplesPerMs = 20;
export function tree(inhibitory, diameter, angle = 0) {
  const nodes = [{parent: -1, kind:'soma', position:[0,0,0], diameter,
    length:diameter, area:Math.PI * diameter ** 2}];
  const branch = (parent, kind, x,y,z,d) => {
    const position = [x*Math.cos(angle)-z*Math.sin(angle), y, x*Math.sin(angle)+z*Math.cos(angle)];
    const length = Math.hypot(...position.map((v,i) => v - nodes[parent].position[i]));
    return nodes.push({parent,kind,position,length,diameter:d,area:Math.PI*length*d})-1;
  };
  const trunk = branch(0,'dendrite',0,-24,0,inhibitory ? 1.5 : 2.5);
  branch(trunk,'dendrite',12,-47,0,1.5);
  branch(trunk,'dendrite',-14,-45,2,1.5);
  branch(0,'dendrite',-27,8,7,1.5);
  branch(0,'dendrite',24,11,12,1.5);
  branch(0,'dendrite',2,10,-27,1.5);
  const ais = branch(0,'ais',0,15,0,1.25);
  const tip = branch(ais,'ais',0,30,0,1.1);
  branch(tip,'axon',5,49,3,0.9);
  return {nodes, ais, cell:{inhibitory}};
}

// Inject a brief current into an isolated soma. Record the autonomous portion
// after the injection. Axial pairs give outward membrane currents in nA.
export function spikeTemplate(inhibitory, diameter) {
  const model = tree(inhibitory,diameter);
  const c = compileCable([model],settings,new Float64Array(model.nodes.length));
  const stride = Math.round(1/(settings.dt*samplesPerMs));
  const mv = [], currents = [];
  for (let i=0;i<1600;i++) {
    c.drive[0] = i<40 ? 1.45*(diameter/12) : 0;
    stepCable(c, 1, i*settings.dt);
    if (i<40 || i%stride !== 0) continue;
    const a = new Float64Array(c.length);
    for (let j=1;j<c.length;j++) {
      const k=c.parent[j], axial=c.edge[j]*(c.voltage[k]-c.voltage[j]);
      a[j]+=axial; a[k]-=axial;
    }
    mv.push(c.voltage[0]); currents.push(a);
  }
  const crossing = mv.findIndex(v=>v>=0);
  if (crossing<0) throw Error('Failed to evoke an isolated spike template.');
  return {model,mv,currents,crossing};
}
