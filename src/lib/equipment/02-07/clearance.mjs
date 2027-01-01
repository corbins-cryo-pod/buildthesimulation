// Continuous dry wafer clearance proof; source geometry units are SI, proof in mm.
// Intersection is evaluated against actual transformed triangle slabs, not AABB
// alone. A circular envelope conservatively contains the donor 96-gon wafer.
import * as T from 'three';
import {DRY,transferPath} from './enhanced-model.mjs';
export const WAFER_ENVELOPE=Object.freeze({radius:75,below:.3625,above:.67});
const EPS=2e-5;
function clipHalf(poly,y,above){
 const out=[],inside=p=>above?p[1]>=y-EPS:p[1]<=y+EPS;
 for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],ia=inside(a),ib=inside(b);if(ia)out.push(a);if(ia!==ib){const t=(y-a[1])/(b[1]-a[1]);if(Number.isFinite(t))out.push([a[0]+t*(b[0]-a[0]),y,a[2]+t*(b[2]-a[2])])}}
 return out
}
const clipY=(tri,lo,hi)=>clipHalf(clipHalf(tri,lo,true),hi,false);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
function pointSeg(p,a,b){const d=sub(b,a),q=sub(p,a),dd=dot(d,d),t=dd?Math.max(0,Math.min(1,dot(q,d)/dd)):0;return Math.hypot(q[0]-t*d[0],q[1]-t*d[1])}
function segCross(a,b,c,d){const u=sub(b,a),v=sub(d,c),w=sub(c,a),det=cross(u,v);if(Math.abs(det)<EPS)return Math.min(pointSeg(a,c,d),pointSeg(b,c,d),pointSeg(c,a,b),pointSeg(d,a,b))<EPS;const t=cross(w,v)/det,s=cross(w,u)/det;return t>=-EPS&&t<=1+EPS&&s>=-EPS&&s<=1+EPS}
function insidePoly(p,poly){let sign=0,area=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];area+=cross(a,b);const z=cross(sub(b,a),sub(p,a));if(Math.abs(z)<EPS)continue;const t=Math.sign(z);if(sign&&t!==sign)return false;sign=t}return Math.abs(area)>EPS}
function projectedDistance(poly,a,b){
 poly=poly.map(p=>[p[0],p[2]]);a=[a[0],a[2]];b=[b[0],b[2]];
 if(poly.length===1)return pointSeg(poly[0],a,b);
 if(poly.length>=3&&(insidePoly(a,poly)||insidePoly(b,poly)))return 0;
 let d=Infinity;for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length];if(segCross(a,b,p,q))return 0;d=Math.min(d,pointSeg(p,a,b),pointSeg(q,a,b),pointSeg(a,p,q),pointSeg(b,p,q))}return d
}
function triangles(mesh){const g=mesh.geometry,p=g.attributes.position,ix=g.index,n=ix?ix.count:p.count,m=mesh.matrixWorld;const v=j=>new T.Vector3().fromBufferAttribute(p,ix?ix.getX(j):j).applyMatrix4(m).multiplyScalar(1000).toArray();const out=[];for(let i=0;i+2<n;i+=3)out.push([v(i),v(i+1),v(i+2)]);return out}
function bounds(tri){return [0,1,2].map(k=>[Math.min(...tri.map(p=>p[k])),Math.max(...tri.map(p=>p[k]))])}
function active(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
export function sourceTriangles(model){
 model.scene.updateMatrixWorld(true);const out=[];
 for(const [mesh,owner]of model.owners){if(owner==='wafer'||!active(mesh)||!model.scene.getObjectById(mesh.id))continue;for(const tri of triangles(mesh))out.push({owner,name:mesh.name,tri,box:bounds(tri)})}
 return out
}
function segmentClearance(rows,a,b,{radius,below,above},contact=null){
 const lo=Math.min(a[1],b[1])-below,hi=Math.max(a[1],b[1])+above,ax=Math.min(a[0],b[0])-radius,bx=Math.max(a[0],b[0])+radius,az=Math.min(a[2],b[2])-radius,bz=Math.max(a[2],b[2])+radius;let min=Infinity,nearest=null,count=0,touch=0;
 for(const row of rows){
  const [x,y,z]=row.box;
  if(y[1]<lo-EPS||y[0]>hi+EPS||x[1]<ax-120||x[0]>bx+120||z[1]<az-120||z[0]>bz+120)continue;
  // Only the designated dry support at the exact final/start underside may
  // touch. Any triangle rising above that plane is still checked.
  if(contact&&row.owner===contact&&y[1]<=lo+EPS&&y[1]>=lo-EPS){touch++;continue}
  const p=clipY(row.tri,lo,hi);if(!p.length)continue;count++;
  const d=projectedDistance(p,a,b)-radius;if(d<min){min=d;nearest={owner:row.owner,name:row.name}}
 }
 return {clearance:finite(min),nearest,count,touch}
}
const finite=x=>Number.isFinite(x)?x:null;
export function continuousTransfer(model,offset=[0,0],diameter=150){
 if(!Array.isArray(offset)||offset.length!==2||!offset.every(v=>Number.isFinite(v)&&Math.abs(v)<=2)||!Number.isFinite(diameter)||diameter<50||diameter>150)throw Error('Invalid bounded dry test fixture');
 model.apply({lidOpen:1,latchOpen:1,waferPosition:DRY.stage});
 const from=DRY.stage.slice(),to=[offset[0],DRY.seat[1],offset[1]],points=[from,[from[0],DRY.liftY,from[2]],[to[0],DRY.liftY,to[2]],to],rows=sourceTriangles(model),env={radius:diameter/2,below:WAFER_ENVELOPE.below,above:WAFER_ENVELOPE.above};
 const segments=[segmentClearance(rows,points[0],points[1],env,'staging'),segmentClearance(rows,points[1],points[2],env),segmentClearance(rows,points[2],points[3],env,'chuck')];
 // Support tangency is bound to actual designated support triangle top:
 // contact exemption cannot manufacture a missing support.
 const stageTop=Math.max(...rows.filter(r=>r.name==='Staging pad body').map(r=>r.box[1][1])),seatTop=Math.max(...rows.filter(r=>r.name==='Seated dark O-ring').map(r=>r.box[1][1]));
 const support={stageTop,seatTop,stageGap:from[1]-env.below-stageTop,seatGap:to[1]-env.below-seatTop,ringCovered:diameter/2-Math.hypot(...offset)-21};
 const clear=segments.every(s=>s.clearance===null||s.clearance>=-EPS)&&Math.abs(support.stageGap)<=EPS&&Math.abs(support.seatGap)<=EPS&&support.ringCovered>0&&segments[0].touch>0&&segments[2].touch>0;
 return {points,segments,support,clear}
}
export function sampledPath(from,to,count=101){
 return Array.from({length:count},(_,i)=>transferPath(from,to,i/(count-1)))
}
export function actualOldTransferCollision(model){
 // Prior source path's analytic midflight; this is a simple negative
 // diagnostic against the new actual chamber, not a claim of old hardware.
 model.apply({lidOpen:1,latchOpen:1,waferPosition:DRY.stage});const rows=sourceTriangles(model),p=[-96,201.5,83];return segmentClearance(rows,p,p,WAFER_ENVELOPE)
}
