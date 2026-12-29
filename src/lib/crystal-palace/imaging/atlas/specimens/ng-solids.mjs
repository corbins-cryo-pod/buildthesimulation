// Orthogonal constructive geometry in µm. Rectangles are [left,bottom,right,top].
// The sweep closes maximal cells, with no volume shared by a route and its fill.
export function clip(box,frame){
  const [a,b,c,d]=box,[x,y,u,v]=frame;
  const q=[Math.max(a,x),Math.max(b,y),Math.min(c,u),Math.min(d,v)];
  return q[0]<q[2]&&q[1]<q[3]?q:null;
}
export function plate(add,remove,z0,z1){
  const events=new Map(),active=new Set(),rect=[];
  const point=y=>{if(!events.has(y))events.set(y,[]);return events.get(y)};
  for(const [set,w] of [[add,1],[remove,-65536]])for(const [a,b,c,d] of set){
    const row=[a,c,w];point(b).push([row,true]);point(d).push([row,false]);
  }
  const ys=[...events.keys()].sort((a,b)=>a-b);
  let last=new Map();
  for(let j=0;j<ys.length-1;j++){
    const y=ys[j],next=new Map(),dx=new Map();
    for(const [a,begin] of events.get(y))if(begin)active.add(a);else active.delete(a);
    for(const [l,r,w] of active){dx.set(l,(dx.get(l)||0)+w);dx.set(r,(dx.get(r)||0)-w)}
    let state=0,x0;
    for(const x of [...dx.keys()].sort((a,b)=>a-b)){
      const prev=state;state+=dx.get(x);
      if(prev<=0&&state>0)x0=x;
      if(prev>0&&state<=0){
        const k=x0+':'+x,u=last.get(k)??[x0,y,x,ys[j+1]];
        if(!last.has(k))rect.push(u);u[3]=ys[j+1];next.set(k,u);
      }
    }
    last=next;
  }
  // Split the perimeters at every T junction. Cancel equal/opposite internal edges.
  const rows=new Map(),cols=new Map(),push=(m,k,v)=>{if(!m.has(k))m.set(k,new Set());m.get(k).add(v)};
  for(const [a,b,c,d] of rect)for(const x of [a,c])for(const y of [b,d]){push(rows,y,x);push(cols,x,y)}
  for(const m of [rows,cols])for(const [k,v] of m)m.set(k,[...v].sort((a,b)=>a-b));
  const xyz=[],indices=[],border=new Map();
  function vert(x,y,z){xyz.push(x,y,z);return xyz.length/3-1}
  for(const [a,b,c,d] of rect){
    const loop=[...rows.get(b).filter(x=>x>=a&&x<c).map(x=>[x,b]),
      ...cols.get(c).filter(y=>y>=b&&y<d).map(y=>[c,y]),
      ...rows.get(d).filter(x=>x>a&&x<=c).reverse().map(x=>[x,d]),
      ...cols.get(a).filter(y=>y>b&&y<=d).reverse().map(y=>[a,y])];
    const bottom=loop.map(p=>vert(...p,z0)),top=loop.map(p=>vert(...p,z1));
    const lo=vert((a+c)/2,(b+d)/2,z0),hi=vert((a+c)/2,(b+d)/2,z1);
    loop.forEach((p,i)=>{
      const j=(i+1)%loop.length,q=loop[j];
      if(!border.delete(q+'|'+p))border.set(p+'|'+q,[p,q]);
      indices.push(lo,bottom[j],bottom[i],hi,top[i],top[j]);
    });
  }
  for(const [p,q] of border.values()){
    const a=vert(...p,z0),b=vert(...q,z0),c=vert(...q,z1),d=vert(...p,z1);
    indices.push(a,b,c,a,c,d);
  }
  return {type:'mesh',xyz,indices};
}
// One annular lip, flared on the inside. The entire 10 µm floor stays exposed.
export function lip(inner,outer,h){
  const xyz=[],indices=[];
  const square=(r,z)=>[[-r,-r,z],[r,-r,z],[r,r,z],[-r,r,z]];
  const base=square(inner,0),foot=square(outer,0),rim=square(outer,h);
  function quad(a,b,c,d){
    const i=xyz.length/3;xyz.push(...a,...b,...c,...d);indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(foot[i],foot[j],rim[j],rim[i]);quad(base[i],rim[i],rim[j],base[j]);quad(foot[i],base[i],base[j],foot[j]);
  }
  return {type:'mesh',xyz,indices};
}
