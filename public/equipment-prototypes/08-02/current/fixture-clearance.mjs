// Source build-geometry.py: two captive table screws at Blender (±69,
// +21, 4.25) mm. In machine XY = (±69000,+21000) µm. The 4.5mm source
// screw caps/slots protrude above the flange support plane; a Ø88mm base
// must not slide across them. Leave a conservative 1mm source-model margin.
// No claim of actual hardware collision certification.
export const FLANGE_RADIUS_UM=44000,TABLE_SCREW_RADIUS_UM=2250,TABLE_SCREW_MARGIN_UM=1000;
export const TABLE_SCREW_CENTERS=Object.freeze([Object.freeze([-69000,21000]),Object.freeze([69000,21000])]);
export const TABLE_SCREW_EXCLUSION_UM=FLANGE_RADIUS_UM+TABLE_SCREW_RADIUS_UM+TABLE_SCREW_MARGIN_UM;
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
export function grossCenterHull(points){
 const sorted=points.map(p=>[...p]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const unique=sorted.filter((a,i)=>!i||Math.abs(a[0]-sorted[i-1][0])>1e-8||Math.abs(a[1]-sorted[i-1][1])>1e-8);
 if(unique.length<3)return unique;
 const chain=pts=>{const a=[];for(const p of pts){while(a.length>=2&&cross(a.at(-2),a.at(-1),p)<=1e-8)a.pop();a.push(p);}return a;};
 return [...chain(unique).slice(0,-1),...chain([...unique].reverse()).slice(0,-1)];
}
function distSegment(p,a,b){
 const x=b[0]-a[0],y=b[1]-a[1],dx=p[0]-a[0],dy=p[1]-a[1],n=x*x+y*y;
 const t=n?Math.max(0,Math.min(1,(dx*x+dy*y)/n)):0;
 return Math.hypot(dx-x*t,dy-y*t);
}
function distHull(p,hull){
 if(hull.length===1)return Math.hypot(p[0]-hull[0][0],p[1]-hull[0][1]);
 if(hull.length===2)return distSegment(p,hull[0],hull[1]);
 if(hull.length===0)return Infinity;
 const inside=hull.every((a,i)=>cross(a,hull[(i+1)%hull.length],p)>=-1e-8);
 return inside?0:Math.min(...hull.map((a,i)=>distSegment(p,a,hull[(i+1)%hull.length])));
}
export function grossSweep(current,target,inFlight=[current],settled=false){
 const points=settled?[current,target]:[...inFlight,current,target];
 if(!points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)))return {hull:[],obstruction:{id:'invalid gross motion'}};
 const hull=grossCenterHull(points);
 for(const [i,p] of TABLE_SCREW_CENTERS.entries()){
  const distance=distHull(p,hull);
  if(distance<=TABLE_SCREW_EXCLUSION_UM+1e-8)return {hull,obstruction:{id:i===0?'left captive table screw':'right captive table screw',distanceUm:distance,requiredUm:TABLE_SCREW_EXCLUSION_UM}};
 }
 return {hull,obstruction:null};
}
