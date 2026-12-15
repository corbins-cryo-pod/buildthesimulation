// Cross-model check. The human reconstructions are separate isolated cells, not a fitted culture.
import {readFileSync,writeFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createActiveCable,stepActiveCable} from '../../../src/lib/cortex/active-cable.js';
import {tracePath} from '../../../src/lib/crystal-palace/validation/propagation.js';
const [dest,spec]=process.argv.slice(2);
const model=JSON.parse(gunzipSync(readFileSync('public/models/cortex/propagation/arbor-'+spec+'-10.json.gz')));
const path=tracePath(model.nodes),dt=.005;
const initial=createActiveCable(model.nodes,model.fit);
for(let j=0;j<20000;j++)stepActiveCable(initial,dt);
const points=model.nodes.map(n=>n.centerUm);
let distance=0,center=path.route[0];
for(const j of path.route){distance+=model.nodes[j].lengthUm;if(distance>=20){center=j;break}}
const data={spec,terminals:path.tips.length,center:points[center],compartments:points.length,tests:[]};
for(const [sigma,amp] of [[0,0],[0,2],[6,25],[15,25],[30,25],[60,25],[6,50],[15,50],[30,50],[60,50]]){
 const c=structuredClone(initial),injectionNa=new Float64Array(c.n);
 const positive=Float64Array.from(points,p=>sigma?amp*Math.exp(-p.reduce((d,x,i)=>d+(x-points[center][i])**2,0)/(2*sigma*sigma)):0);
 const negative=positive.map(x=>-x);
 const first=new Int32Array(c.n),sample=[];
 for(let j=0;j<3000;j++){
   injectionNa[0]=!sigma&&j<600?amp:0;
   stepActiveCable(c,dt,{extracellularMv:j<40?negative:j>=60&&j<100?positive:undefined,injectionNa});
   if(j%2===1&&j>=100)for(let i=0;i<c.n;i++)if(!first[i]&&c.nodes[i].areaUm2&&c.voltageMv[i]>=0)first[i]=(j+1)/2;
   if(j%10===9)sample.push(+c.voltageMv[0].toFixed(3));
 }
 const z={sigma,amp,soma:first[0],axon:path.axon.filter(i=>first[i]).length,tips:path.tips.filter(i=>first[i]).length,sample};
 data.tests.push(z);console.log(spec,sigma,amp,z.soma,z.axon,z.tips);
 writeFileSync(dest+'/human-'+spec+'.json',JSON.stringify(data)+'\n');
}
