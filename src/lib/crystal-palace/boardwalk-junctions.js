// Plan-view polygon operations, in metres. Route strips are small convex quads.
// A through-route owns its decking; a branch is mitred to its exposed boundary
// rather than drawing a second set of slats, fasciae and colliders on top.
const eps=1e-8;
const cross=(a,b,p)=>(b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x);
const area=poly=>poly.reduce((v,b,i)=>v+poly[(i+poly.length-1)%poly.length].x*b.z-b.x*poly[(i+poly.length-1)%poly.length].z,0)/2;
export function hasArea(poly){return poly.length>=3 && Math.abs(area(poly))>eps;}
export function blend(a,b,t){return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t};}
function split(poly,a,b,sign){
  const inside=[],outside=[];
  let p=poly.at(-1),old=sign*cross(a,b,p);
  for(const q of poly){
    const d=sign*cross(a,b,q);
    if((old>eps&&d< -eps)||(old< -eps&&d>eps)){
      const hit=blend(p,q,old/(old-d));inside.push(hit);outside.push(hit);
    }
    if(d>=-eps)inside.push(q);
    if(d<=eps)outside.push(q);
    p=q;old=d;
  }
  return [inside,outside];
}
function separate(poly,clip){
  let inside=poly;const outside=[],sign=Math.sign(area(clip));
  for(let k=0;k<clip.length&&inside.length>=3;k++){
    let rest;
    [inside,rest]=split(inside,clip[k],clip[(k+1)%clip.length],sign);
    if(hasArea(rest))outside.push(rest);
  }
  return {inside,outside};
}
export function overlap(a,b){return hasArea(separate(a,b).inside);}
export function exposed(poly,clips){
  let visible=[poly];
  for(const clip of clips){
    visible=visible.flatMap(p=>{
      const {inside,outside}=separate(p,clip);
      return hasArea(inside)?outside:[p];
    });
  }
  return visible;
}
// Exposed intervals of a route edge: neither fascia nor a guard rail belongs
// across the mouth of a connected walk, even when it enters at a shallow angle.
export function exposedEdge(a,b,clips){
  let runs=[[0,1]];
  for(const clip of clips){
    const sign=Math.sign(area(clip));let lo=0,hi=1;
    for(let i=0;i<clip.length;i++){
      const p=clip[i],q=clip[(i+1)%clip.length],v=sign*cross(p,q,a),w=sign*cross(p,q,b);
      if(v< -eps&&w< -eps){hi=-1;break;}
      if((v<0)!==(w<0)){
        const t=v/(v-w);
        if(v<0)lo=Math.max(lo,t);else hi=Math.min(hi,t);
      }
    }
    if(hi-lo<=eps)continue;
    runs=runs.flatMap(([s,t])=>[[s,Math.min(t,lo)],[Math.max(s,hi),t]].filter(([i,j])=>j-i>eps));
  }
  return runs.map(([s,t])=>[blend(a,b,s),blend(a,b,t)]);
}
