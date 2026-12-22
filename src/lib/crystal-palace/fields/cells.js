import {makeActiveMorphology} from '../../cortex/active-morphology.js';
import {loadActiveModel} from '../../cortex/browser-models.js';
import {modelRegistry} from '../../cortex/model-registry.js';
import {createNerveModel} from '../../cochlear/nerve.js';
import {morphology, layersAt, cellWorld} from '../../retina-lab/anatomy.mjs';
import {nodalRadius} from '../anatomy/nerve.js';

export const specimens = [
  ...modelRegistry.map(m => ({id:String(m.specimenId), tissue:'cortex', name:m.label,
    modelId:m.id, note:'Human cortical reconstruction '+m.specimenId+' with a synthetic 60 µm axon stub. Passive membrane only.', source:m.source})),
  {id:'retina', tissue:'retina', name:'Retina · parasol ganglion cell',
    note:'Seeded retinal arbor with a short axon from the retina simulator.',source:'/simulations/retinal-implant/'},
  {id:'cochlea', tissue:'cochlea', name:'Cochlea · type I auditory fiber',
    note:'Straight Rattay geometry with a segmented soma. Passive approximation.',source:'https://doi.org/10.1016/S0378-5955(00)00256-2'},
  {id:'nerve', tissue:'nerve', name:'Nerve · myelinated axon',
    note:'Atlas nodal profile repeated every 400 µm on a synthetic straight fiber.',source:'/simulations/crystal-palace/anatomy/?anatomy=nerve&level=cell'}
];

// The same paths supply membrane areas, contact distances and rendered frusta.
function segment(parent, kind, a, b, d1, d2 = d1) {
  const lengthUm = Math.hypot(...b.map((x,j)=>x-a[j]));
  const diameterUm = (d1+d2)/2;
  return {parent, kind, lengthUm, diameterUm, areaUm2:Math.PI*diameterUm*Math.hypot(lengthUm,(d1-d2)/2),
    pathUm:[a,b], pathDiameterUm:[d1,d2], centerUm:a.map((x,j)=>(x+b[j])/2)};
}

function retina() {
  const xUm=1000, yUm=0;
  const layers=layersAt(xUm,yUm), gcl=layers.find(l=>l.id==='GCL'), ipl=layers.find(l=>l.id==='IPL');
  const tree=morphology({kind:'parasol',seed:431,xUm,yUm,depthUm:gcl.top+gcl.thickness/2,
    dendriteDepthUm:ipl.top+ipl.thickness*.72},{count:120});
  const origin=cellWorld(tree[0]);
  const points=tree.map(n=>cellWorld(n).map((x,i)=>1000*(x-origin[i])));
  const nodes=tree.map(({parent,type,radiusUm},i)=>{
    if(i) return segment(parent,type,points[parent],points[i],2*radiusUm);
    const d=2*radiusUm;
    return {parent,kind:type,lengthUm:d,diameterUm:d,areaUm2:Math.PI*d*d,centerUm:[0,0,0],pathUm:[]};
  });
  return {nodes,focus:0};
}

function cochlea() {
  const m=createNerveModel();
  const nodes=m.type.map((kind,i)=>{
    const left=1000*(m.positionsMm[i]-m.positionsMm[m.somaIndex]-m.lengthMm[i]/2);
    const right=left+1000*m.lengthMm[i];
    const n=segment(i-1,kind,[left,0,0],[right,0,0],1000*m.edgeDiameterMm[i],1000*m.edgeDiameterMm[i+1]);
    return {...n,edgeUs:m.axialUs[i-1]??0,areaUm2:m.areaUm2[i],insulated:kind.endsWith('internode')};
  });
  return {nodes,focus:m.somaIndex};
}

function nerve() {
  const nodes=[];
  let focus;
  for(let center=-1200;center<=1200;center+=400){
    const half=[.5,1.45,3.4,4.5,...Array.from({length:20},(_,i)=>4.5+(i+1)*195.5/20)];
    const cuts=[...half.toReversed().map(x=>-x),...half];
    for(let i=1;i<cuts.length;i++){
      const a=cuts[i-1], b=cuts[i], gap=a===-.5;
      if(gap && !center) focus=nodes.length;
      const n=segment(nodes.length-1,gap?'node':'internode',[0,center+a,0],[0,center+b,0],2*nodalRadius(a),2*nodalRadius(b));
      nodes.push({...n,insulated:!gap});
    }
  }
  return {nodes,focus};
}

export async function loadCell(id, readAsset, segmentLengthUm=10) {
  const info=specimens.find(s=>s.id===id);
  if(!info) throw Error('Unknown specimen');
  if(!info.modelId) return {info,...({retina,nerve,cochlea})[id]()};
  await loadActiveModel(info.modelId,segmentLengthUm,readAsset);
  const {nodes}=makeActiveMorphology({neuron:{modelId:info.modelId,segmentLengthUm,
    rotationDeg:[90,0,0],somaUm:[0,0,0]}});
  return {info,nodes,focus:0};
}
