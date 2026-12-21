// Phase III package frame, metres at 50×. +Z faces the operator.
// The imaging detector and physical mesh use the same 3-D control points.
const side=i=>i%2?1:-1, end=i=>i>1?1:-1;
export function wirePath(b){
  const i=b.pad;
  const pad=[.020*side(i),.0146,.006*end(i)],lead=[.043*side(b.net),.0103,.026*end(b.net)];
  const peak=.018+.0015*b.height;
  const midway=(f,drop=0)=>[pad[0]+f*(lead[0]-pad[0]),peak-drop,pad[2]+f*(lead[2]-pad[2])];
  return b.broken?[pad,midway(.12),[.024*side(i),.017,.009*end(i)]]:
    [pad,midway(.096,.0008),midway(.16),midway(.40),midway(.72),midway(.81,.0008),lead];
}
