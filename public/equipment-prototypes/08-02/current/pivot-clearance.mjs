// Conservative clearance of the authored lower rotary wedge and teaching
// ribbon footprint against package-local keepout boxes. This uses actual
// recovered pivot geometry, NOT calibrated machine safety/whole-head CAD.
// Source build-geometry.py: Tool_Tip local (+148000 forward, -61000 high)
// from rotary Tool_Z. Faceted wedge lower half-sections in micrometers:
// (height from tip, width half, longitudinal half) =
// (0,18,65), (280,92,105), (1100,210,185), (6400,785,785).
export const PIVOT_FORWARD_UM=148000,PIVOT_VERTICAL_UM=-61000;
export const VIRTUAL_STAGE_MARGIN_UM=12,HEAD_PLAN_MARGIN_UM=6,VERTICAL_GUARD_UM=20;
const FOOT_RADIUS_UM=Math.hypot(75,63.5);
const TAPER=[[0,18,65],[280,92,105],[1100,210,185],[6400,785,785]];
const rotate=([x,y],angle)=>{const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [c*x-s*y,s*x+c*y];};
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
export const totalOffset=s=>[s.offset[0]+(s.grossOffset?.[0]??0),s.offset[1]+(s.grossOffset?.[1]??0)];
export const pointEnvelope=q=>[q[0],q[1],q[0],q[1]];
export const extendEnvelope=(box,q)=>[Math.min(box[0],q[0]),Math.min(box[1],q[1]),Math.max(box[2],q[0]),Math.max(box[3],q[1])];
export function pivotForwardUm(h){
 const y=PIVOT_VERTICAL_UM+h,r2=PIVOT_FORWARD_UM**2+PIVOT_VERTICAL_UM**2;
 return Math.sqrt(Math.max(0,r2-y*y))-PIVOT_FORWARD_UM;
}
const tipShift=(s,h)=>rotate([0,-pivotForwardUm(h)],-s.turnDeg);
const nominal=(s,q)=>{const u=rotate(q,-s.turnDeg);return [s.ctr[0]-u[0],s.ctr[1]-u[1]];};
function taperRadius(depth){
 const z=Math.max(0,Math.min(TAPER.at(-1)[0],depth));
 let lo=TAPER[0],hi=TAPER[1];
 for(let i=1;i<TAPER.length;i++){hi=TAPER[i];lo=TAPER[i-1];if(z<=hi[0])break;}
 const t=(z-lo[0])/(hi[0]-lo[0]);
 const rx=lo[1]+(hi[1]-lo[1])*t,ry=lo[2]+(hi[2]-lo[2])*t;
 return Math.hypot(rx,ry);
}
const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
function hull(pts){
 const sorted=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),unique=sorted.filter((a,i)=>!i||Math.abs(a[0]-sorted[i-1][0])>1e-8||Math.abs(a[1]-sorted[i-1][1])>1e-8);
 if(unique.length<3)return unique;
 const chain=points=>{const q=[];for(const p of points){while(q.length>=2&&cross(q.at(-2),q.at(-1),p)<=1e-8)q.pop();q.push(p);}return q;};
 const low=chain(unique),high=chain([...unique].reverse());return [...low.slice(0,-1),...high.slice(0,-1)];
}
const projection=(points,a)=>{const q=points.map(p=>p[0]*a[0]+p[1]*a[1]);return [Math.min(...q),Math.max(...q)];};
function overlaps(points,box){
 const polygon=hull(points),rect=[[box[0],box[1]],[box[0],box[3]],[box[2],box[1]],[box[2],box[3]]];
 const axes=[[1,0],[0,1]];
 for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dy=b[1]-a[1];if(Math.hypot(dx,dy)>1e-8)axes.push([-dy,dx]);}
 return !axes.some(a=>{const p=projection(polygon,a),r=projection(rect,a);return p[1]<r[0]-1e-8||r[1]<p[0]-1e-8;});
}
// Return the first obstruction; null means the conservative envelope
// clears this particular set of teaching keepouts. For all allowed box
// tops <=500µm, the lower wedge portions can intersect only while the
// tip is at <=top+20µm. The extra vertical margin covers the authored
// small pivot tilt and rendered settle tolerance; the 4µm radial margin
// covers the lateral shift of relevant taper sections in this band. The
// separate 6µm head-plan margin bounds ≤12µm settled vertical error: the
// maximum authored forward displacement gradient is 61000/148000 (~0.412).
export function sweptPivotObstruction(s,fromHeight,toHeight,offsetBox=pointEnvelope(totalOffset(s))){
 if(!Number.isFinite(fromHeight)||!Number.isFinite(toHeight)||fromHeight<0||toHeight<0||
   !Array.isArray(offsetBox)||offsetBox.length!==4||offsetBox.some(v=>!Number.isFinite(v))||
   offsetBox[0]>offsetBox[2]||offsetBox[1]>offsetBox[3])return {id:'invalid motion envelope'};
 const low=Math.min(fromHeight,toHeight),high=Math.max(fromHeight,toHeight);
 for(const o of s.assembly.input.keepouts){
  const end=Math.min(high,o.topUm+VERTICAL_GUARD_UM);if(low>end)continue;
  const depth=Math.max(0,o.topUm-low+VERTICAL_GUARD_UM);
  const radius=Math.ceil(Math.max(FOOT_RADIUS_UM,taperRadius(depth))+4+VIRTUAL_STAGE_MARGIN_UM+HEAD_PLAN_MARGIN_UM);
  const offsets=[[offsetBox[0],offsetBox[1]],[offsetBox[0],offsetBox[3]],[offsetBox[2],offsetBox[1]],[offsetBox[2],offsetBox[3]]];
  const points=[];for(const q of offsets)for(const h of [low,end])points.push(add(nominal(s,q),tipShift(s,h)));
  // The actual fixed-position pivot plan locus is a line segment; over
  // in-flight stage targets it sweeps a convex hull. SAT against a
  // rectangle expanded by the circumscribed lower-tool/stock radius is
  // conservative, including equality/touching as obstruction.
  const box=[o.minUm[0]-radius,o.minUm[1]-radius,o.maxUm[0]+radius,o.maxUm[1]+radius];
  if(overlaps(points,box))return {id:o.id,fromHeightUm:low,toHeightUm:end,guardRadiusUm:radius};
 }
 return null;
}
export const sweptPivotClear=(s,fromHeight,toHeight,offsetBox)=>sweptPivotObstruction(s,fromHeight,toHeight,offsetBox)===null;
