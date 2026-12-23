// Distances in µm. A well is zero-based internally, one-based in every public table.
export const layouts={
 D16:{out:true,port:16},D30:{out:true,port:30},D38:{out:true,port:38},basal:{out:true,port:30,basal:true},
 narrow:{out:false,port:30,w:12,h:8,t:12,r:8},
 slot:{out:false,port:30,w:24,h:16,t:24,r:16},
 flare:{out:false,port:30,w:56,h:30,t:24,r:16},
 wall:{out:false,port:30,w:56,h:30,t:24,r:16,wall:true}
}
export const unit=(a)=>Math.max(0,Math.min(1,a))
export function hash(x){
 x=Math.imul(x^(x>>>16),0x7feb352d)
 x=Math.imul(x^(x>>>15),0x846ca68b)
 return (x^(x>>>16))>>>0
}
export function stream(seed){
 let x=seed|0
 return ()=>hash(x=x+0x9e3779b9|0)/4294967296
}
export const gaussian=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r())
export const wellSeed=(seed,out,i)=>hash(seed^(out?0x35b87a6f:0xc2468a17)^i)
export const coord=(out,i)=>out?
 [0,(i%80-39.5)*60,(Math.floor(i/80)-62)*65]:
 [260+80*((i>>1)%32),240*((i>>6)%10)+(i%2?210:30),160*Math.floor(i/640)]
export const world=(out,i,[x,y,z])=>{
 const [a,b,c]=coord(out,i)
 return out?[x,y+b,z+c]:[a+y,b+(i%2?-x:x),c+z]
}
export const localIn=(i,[x,y,z])=>{
 const [a,b,c]=coord(false,i)
 return [(i%2?-1:1)*(y-b),x-a,z-c]
}
export const layerOf=(out,i)=>Math.floor(i/(out?80:640))
export const face=(out,offset=0)=>out?[495,offset,0]:[-3000,1200+offset,1250]
export const guideCenter=g=>[120+240*(g%10),50+160*Math.floor(g/10)]
export const inlet=g=>[660+120*(g%10),350+120*Math.floor(g/10)]
export function route(g,x,dy=0,dz=0){
 const [a,b]=inlet(g),[c,d]=guideCenter(g)
 const u=unit((x+3000)/3000),v=u*u*(3-2*u)
 return [x,a+(c-a)*v+dy,b+(d-b)*v+dz]
}
export function inside([y,z],p){
 let hit=false
 for(let i=0,j=p.length-1;i<p.length;j=i++){
  const [a,b]=p[i],[c,d]=p[j]
  if((b>z)!==(d>z)&&y<(c-a)*(z-b)/(d-b)+a)hit=!hit
 }
 return hit
}
export function bounds(poly){
 const q=[Infinity,Infinity,-Infinity,-Infinity]
 for(const [x,y] of poly){
  q[0]=Math.min(x,q[0]);q[1]=Math.min(y,q[1]);q[2]=Math.max(x,q[2]);q[3]=Math.max(y,q[3])
 }
 return q
}
// Cross section at a longitudinal position in the chamber, with a 0.5 µm wall allowance.
export function halfWidth(cfg,x,end=495){
 if(!cfg.out&&x>=40)return Infinity
 if(cfg.out&&x>=end)return Infinity
 let half=Math.abs(x)<19.5?Math.sqrt(19.5**2-x*x):0
 if(cfg.out&&x>=5)half=Math.max(half,4.5+14*unit((78-x)/73))
 if(!cfg.out&&x>=12)half=Math.max(half,(cfg.t+(cfg.w-cfg.t)*unit((x-28)/12))/2-.5)
 return half
}
export function ceiling(cfg,x,y){
 if(!cfg.out&&x>=40)return 99.5
 if(x*x+y*y<19.5**2)return cfg.out?9.5:15.5
 return cfg.out?(x<45?1.5:2.5):cfg.r+(cfg.h-cfg.r)*unit((x-28)/12)-.5
}
