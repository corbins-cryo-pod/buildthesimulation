// Exact distance in the culture to an extruded pentagonal section.
// Units are micrometres, and +z points down from the surface.
export function distanceToShank(x,y,z,width,thickness,depth){
 const u=Math.abs(x),w=width/2,t=Math.min(50,depth/2),base=depth-t;
 const a=Math.max(0,Math.min(1,((w-u)*w+(z-base)*t)/(w*w+t*t)));
 const side=u<=w*Math.min(1,(depth-z)/t)?0:
   Math.min((u-w)**2+Math.max(z-base,0)**2,(u-w*(1-a))**2+(z-base-t*a)**2);
 return Math.sqrt(side+Math.max(0,Math.abs(y)-thickness/2)**2);
}
export function gap(x,y,z,g){
 let d=Infinity;
 for(const [cx,cy] of g.bodies)d=Math.min(d,distanceToShank(x-cx,y-cy,z,g.width,g.thickness,g.depth));
 return d;
}
export function opening(x,y,z,g){
 let d=Infinity;const face=g.bodies.length>0;
 for(const [cx,cy,cz] of g.sites){
  const sq=Math.max(0,Math.abs(x-cx)-2.5)**2+Math.max(0,Math.abs(y-cy)-(face?0:4.5))**2+Math.max(0,Math.abs(z-cz)-(face?4.5:0))**2;
  if(sq<d)d=sq;
 }
 return Math.sqrt(d);
}
export function decode(base,Type=Uint8Array){
 const a=Uint8Array.from(atob(base),s=>s.charCodeAt(0));
 if(!new Uint8Array(new Uint16Array([1]).buffer)[0])
  for(let i=0;i<a.length;i+=Type.BYTES_PER_ELEMENT)a.subarray(i,i+Type.BYTES_PER_ELEMENT).reverse();
 return new Type(a.buffer);
}
export function survey(xyz,drop,g){
 const count=xyz.length/3,flag=new Uint8Array(count),distance=new Float32Array(count),pads=new Float32Array(count);
 let overlap=0,unavailable=0,near=0,cuff=0,rim=0;
 for(let i=0;i<count;i++){
  const [x,y,z]=xyz.subarray(3*i,3*i+3),d=gap(x,y,z,g),p=opening(x,y,z,g);
  distance[i]=d;pads[i]=p;
  if(d<8){flag[i]=1;overlap++;continue}
  if(d<50)rim++;
  if(g.loss&&d<50&&drop[i]){flag[i]=2;unavailable++;continue}
  if(d<=g.shell){flag[i]=3;cuff++}
  if(p<=50)near++;
 }
 return {flag,distance,pads,overlap,unavailable,cuff,near,rim,available:count-overlap-unavailable};
}
export function signals(caseData,cut=1500){
 const full=[],partial=[],times=new Map();
 for(const [id,s,x,t,a,b] of caseData.events){
  const complete=s>0&&s<=cut&&x>0&&t>x&&t<=cut;
  const earliest=Math.min(...[s,t,a,b].filter(j=>j>0&&j<=cut));
  if(!Number.isFinite(earliest))continue;
  (complete?full:partial).push(id-1);
  times.set(id-1,complete?Math.max(s,t):earliest);
 }
 return {full,partial,times};
}
// For an exact cross-section through a sleeve, intersect each radial ray
// with the Euclidean distance surface. No sleeve inside the physical shaft.
export function ring(g,z,radius,samples=72){
 if(z>g.depth+radius)return [];
 const points=[];
 for(let j=0;j<samples;j++){
  const a=j*Math.PI*2/samples,c=Math.cos(a),s=Math.sin(a);
  let left=0,right=g.width+g.thickness+radius*2;
  for(let k=0;k<19;k++){
   const m=(left+right)/2;
   if(distanceToShank(c*m,s*m,z,g.width,g.thickness,g.depth)<=radius)left=m;
   else right=m;
  }
  points.push([left*c,left*s]);
 }
 return points;
}
