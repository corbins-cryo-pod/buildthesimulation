// A detached, clearly magnified teaching volume, not a real stage or PSF.
// All section numbers delegate to the immutable original analytic solver.
export const MAGNIFIED_METRES_PER_UM=.040;
const axis='XYZ';
export function createPlanes(solver){
 const {phantom,orientations,section,xyz,intensity,halfWidth}=solver;
 function model(orientation,index,channel){
  const selected=section(orientation,index,channel),cross=phantom.centerIndex.slice();cross[orientations[orientation].fixed]=index;
  const worldUm=xyz(cross),extent=phantom.shape.map((n,i)=>n*phantom.spacingUm[i]);
  const lower=phantom.originUm.map((v,i)=>v-phantom.spacingUm[i]/2),upper=lower.map((v,i)=>v+extent[i]);
  const planes=Object.keys(orientations).map(name=>{
   const t=orientations[name],p=section(name,cross[t.fixed],channel),[u,v]=t.display;
   // These are volumes around samples, not external instrument dimensions.
   // Vertices index increasing displayed u and v, exactly matching row-major values.
   const corners=[[lower[u],lower[v]],[upper[u],lower[v]],[upper[u],upper[v]],[lower[u],upper[v]]].map(([a,b])=>{let w=[0,0,0];w[t.fixed]=worldUm[t.fixed];w[u]=a;w[v]=b;return w});
   const local=cross[v]*p.shape[0]+cross[u];
   const crossValue=p.values[local];
   if(crossValue!==intensity(cross,channel))throw Error('Orthogonal registered sample mismatch.');
   return {name,plane:p,cornersUm:corners,selected:name===orientation,intersectionIndex:[cross[u],cross[v]],intersectionValue:crossValue,cornersMagnifiedM:corners.map(c=>c.map(x=>x*MAGNIFIED_METRES_PER_UM))};
  });
  return {selected,crossIndex:cross,crossUm:worldUm,lowerUm:lower,upperUm:upper,extentUm:extent,planes,centerWidths:[0,1,2].map(i=>halfWidth(i,channel)),metresPerUm:MAGNIFIED_METRES_PER_UM,scope:'Detached magnified analytic intensity volume; not acquisition optics, specimen motion or measured PSF.'};
 }
 function centerLines(channel){return [0,1,2].map(a=>{
  let p=phantom.centerIndex.slice(),values=Array.from({length:phantom.shape[a]},(_,i)=>{p[a]=i;return intensity(p,channel)});
  return {axis:axis[a],coordinateUm:values.map((_,i)=>phantom.originUm[a]+i*phantom.spacingUm[a]),values,width:halfWidth(a,channel)};
 })}
 return Object.freeze({model,centerLines});
}
