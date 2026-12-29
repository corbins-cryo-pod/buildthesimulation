// Coordinates here are µm in a nerve cross-section, milliseconds on the clock.
export const TAU=2*Math.PI,clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),mix=(a,b,t)=>a+(b-a)*t
const formats=[]
export const num=(v,d=0)=>Number.isFinite(+v)?(formats[d]??=new Intl.NumberFormat('en-US',{minimumFractionDigits:d,maximumFractionDigits:d})).format(+v):'—'
export const idText=id=>'N'+String(id+1).padStart(6,'0')
export const color={ink:'#192e2b',paper:'#f8f5ed',jade:'#17675b',rust:'#ac422a',gold:'#c39444',gray:'#72817c'}
export const groupColors={sensory:'#0b695f',motor:'#ac4426',sympathetic:'#815e9b',unknown:'#74716d'}
export const escapeHtml=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function rng(seed=1){
 let v=seed|0
 return ()=>{v=(Math.imul(v,1664525)+1013904223)|0;return (v>>>0)/4294967296}
}
export const pickSeed=i=>(Math.imul(i^0x1fc7073,16777619)>>>0)/4294967296
export function bounds(values,t,lo=0,hi=values.length){
 while(lo<hi){let m=(lo+hi)>>>1;if(values[m]<t)lo=m+1;else hi=m}
 return lo
}
export function fit(canvas,dpr=1.5){
 let ratio=Math.min(dpr,Math.max(1,window.devicePixelRatio||1))
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(w<1||h<1)return null
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){
   canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
 }
 const g=canvas.getContext('2d')
 g.setTransform(ratio,0,0,ratio,0,0); return {g,w,h,ratio}
}
export function oval(g,x,y,rx,ry,rot=0,fill,stroke,width=1){
 g.beginPath();g.ellipse(x,y,Math.abs(rx),Math.abs(ry),rot,0,TAU)
 if(fill){g.fillStyle=fill;g.fill()}
 if(stroke){g.lineWidth=width;g.strokeStyle=stroke;g.stroke()}
}
export function rule(g,x,y,dx,dy,style,w=1){
 g.strokeStyle=style;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(dx,dy);g.stroke()
}
export function radial(g,x,y,r,...stops){
 const grad=g.createRadialGradient(x,y,0,x,y,Math.max(.001,r))
 for(let i=0;i<stops.length;i++)grad.addColorStop(i/(stops.length-1),stops[i])
 return grad
}
export function download(name,data,mime='text/plain'){
 const u=URL.createObjectURL(new Blob(Array.isArray(data)?data:[data],{type:mime}))
 const a=document.createElement('a'); a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),10000)
}
export function csvLine(...fields){return fields.map(x=>x==null?'':typeof x==='string'?'"'+x.replaceAll('"','""')+'"':x).join(',')+'\r\n'}
export function isInside(x,y,pts){
 let odd=false
 for(let i=0,j=pts.length-1;i<pts.length;j=i++){
   let [ax,ay]=pts[i],[bx,by]=pts[j]
   if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)odd=!odd
 }
 return odd
}
// Slice and sort into short buckets once, so a frame scans only recent arrivals.
export function temporalIndex(tr) {
 const {index,times,duration}=tr,buckets=new Uint32Array(Math.ceil(duration)+2)
 for(let i=0;i<times.length;i++)if(times[i]>=0&&times[i]<duration)buckets[1+Math.floor(times[i])]++
 for(let i=1;i<buckets.length;i++)buckets[i]+=buckets[i-1]
 const w=buckets.slice(),indices=new Uint32Array(times.length),profiles=new Uint32Array(times.length)
 for(let j=0;j<index.length-1;j++)for(let k=index[j];k<index[j+1];k++){
   const tm=times[k]; if(tm<0||tm>=duration)continue
   let b=w[Math.floor(tm)]++
   indices[b]=k;profiles[b]=j
 }
 return (t,tail,fn,lead=0)=>{
   const lo=Math.max(0,t-tail),hi=Math.min(duration,t+lead)
   for(let b=buckets[Math.floor(lo)];b<buckets[Math.floor(hi)+1];b++){
     let ts=times[indices[b]]
     if(ts>=lo&&ts<=hi)fn(profiles[b],t-ts,indices[b])
   }
 }
}

// Compact, bounded selection bitmap for exact spatial filters in copied views.
export function encodeMask(mask){
 const bits=new Uint8Array(Math.ceil(mask.length/8))
 for(let i=0;i<mask.length;i++)if(mask[i])bits[i>>3]|=1<<(i&7)
 let s=''
 for(let off=0;off<bits.length;off+=4096)s+=String.fromCharCode(...bits.subarray(off,off+4096))
 return btoa(s).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function decodeMask(str,n){
 if(!str||str.length>2*Math.ceil(n/8)+2||!/^[\w-]+$/.test(str))return null
 try{
   const bytes=atob(str.replaceAll('-','+').replaceAll('_','/'))
   if(bytes.length!==Math.ceil(n/8))return null
   return Uint8Array.from({length:n},(_,i)=>bytes.charCodeAt(i>>3)>>(i&7)&1)
 }catch{return null}
}
// Each refresh advances an open-left, closed-right interval. At loop boundaries
// replay the end of the old trial and the beginning of the next once each.
export function replay(index,t,elapsed,duration,emit){
 if(!(elapsed>0))return
 let end=t,remaining=elapsed
 while(remaining>0){
    const window=Math.min(remaining,end)
    const wraps=remaining>end
    index(end,window,(i,dt,k)=>{if(dt<window||wraps)emit(i,elapsed-remaining+dt,k)})
    remaining-=window
    if(!wraps)break
    end=duration
 }
}

