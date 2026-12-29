import { KINDS, describe, bundlePoint, internodeAt } from './population.mjs'
import { bounds, clamp, escapeHtml as esc, idText, num, temporalIndex } from './common.mjs'

// Registered local extrusion, in micrometres. World x is ulnar, y points up
// the chart and z points proximally. Population stores screen-down y.
const pi=Math.PI,tau=2*pi
const sin=Math.sin, cos=Math.cos, tan=Math.tan, abs=Math.abs
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const units=(x,d=1)=>abs(x)>=1000?num(x/1000,2)+' mm':num(x,d)+' µm'
const hash=x=>((Math.imul(x^56783,2654435761)>>>0)/4294967296)

const controls=`
<style>
.nvl{font:14px/1.35 var(--n-type);color:var(--n-ink);--vl:var(--n-line);--vg:var(--n-ink);--vr:var(--n-dim);--vm:var(--n-mono);--vt:var(--n-type)}
.nvl *{box-sizing:border-box}
.nvl [hidden]{display:none!important}
.nvl button,.nvl select,.nvl input{font:13px var(--vt);color:inherit;border:1px solid #adb4a7;background:transparent;border-radius:0;min-width:0;min-height:30px;padding:5px 9px}
.nvl button{cursor:pointer}
.nvl button:hover:not(:disabled){background:var(--n-soft);border-color:var(--vg)}
.nvl button.on,.nvl button.on:hover,.nvl button[aria-pressed=true],.nvl button[aria-pressed=true]:hover:not(:disabled){background:var(--vg);color:var(--n-paper);border-color:var(--vg)}
.nvl button:disabled,.nvl input:disabled{opacity:.47;cursor:default}
.nvl :is(button,select,input,canvas):focus-visible{outline:2px solid #d28132;outline-offset:2px}
.nvl button,.nvl label{white-space:nowrap}
.nvl input[type=range]{display:block;clear:both;height:19px;padding:0;width:100%;border:0;min-height:19px;accent-color:var(--vg);cursor:pointer}
.nvl input[type=checkbox]{appearance:auto;accent-color:var(--vg);vertical-align:-2px;min-height:auto;margin:0 5px 0 0;padding:0}
.nvl .vh,.nvl .vc,.nvl .vs{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.nvl .vh{padding:8px 0;gap:9px 15px;justify-content:space-between}
.nvl .vh h3{font:normal 22px/1.2 var(--vt);padding:0;margin:0}
.nvl .vcol{display:grid;grid-template-columns:minmax(0,1fr) clamp(245px,22%,304px);gap:17px;padding-top:2px;align-items:start}
.nvl .vfilm{position:relative;min-width:0;height:clamp(465px,57vh,745px);overflow:hidden;background:radial-gradient(ellipse at 46% 38%,#364641,#1c2a2c 56%,#0a1416);isolation:isolate}
.nvl .vfilm canvas{position:absolute;display:block;inset:0;width:100%;height:100%;touch-action:none;outline-offset:-3px}
.nvl .vfilm canvas[data-v=overlay]{cursor:grab}
.nvl .vfilm canvas[data-v=overlay]:active{cursor:grabbing}
.nvl .vfilm .vtag,.nvl .vfilm .vfoot{pointer-events:none;position:absolute;color:#f7f3e5;max-width:80%;text-shadow:1px 1px 3px #102120;font:12px var(--vm);padding:4px 7px;background:#0c1819be}
.nvl .vtag{left:9px;top:9px}
.nvl .vfoot{right:9px;bottom:9px}
.nvl .vtools{position:absolute;right:11px;top:12px;display:grid;gap:5px}
.nvl .vtools button{color:#fcf8e9;background:#102225cd;border-color:#9ca89b99;min-width:32px;font:17px Arial;padding:2px 5px}
.nvl .vtools button:hover:not(:disabled){color:var(--n-paper);background:var(--vg);border-color:#f7f4eb}
.nvl .vside{min-width:0}
.nvl .vside section{border:0;border-top:1px solid var(--vl);padding:9px 0 10px;margin:0;display:block}
.nvl .vside section:first-child{border-top-color:var(--n-ink)}
.nvl .vlabel{font:600 10px Arial;letter-spacing:.12em;text-transform:uppercase;color:var(--n-dim)}
.nvl .vs{justify-content:space-between}
.nvl .vs strong{font:bold 19px var(--vm);color:var(--vg)}
.nvl .vs span:not(.vlabel){font:14px var(--vt)}
.nvl .vinfo{font:15px/1.4 var(--vt);margin:5px 0 6px}
.nvl .vdata{display:grid;grid-template-columns:auto 1fr;gap:5px;margin:8px 0;font-size:12px}
.nvl .vdata dt,.nvl .vdata dd{margin:0;padding:0}
.nvl .vdata dd{font:12px var(--vm);text-align:right;font-weight:bold}
.nvl .vside label{font:12px Arial;line-height:1.5}
.nvl .vside label.vslider{display:block;margin:8px 0 0}
.nvl .vslider output{float:right;color:var(--vg);font:bold 12px var(--vm)}
.nvl .vside .vc{gap:4px}
.nvl .vside button,.nvl .vside select{font:12px Arial;line-height:1.3;min-height:28px;padding:4px 7px}
.nvl .vside .vchecks{margin-top:8px;display:flex;flex-wrap:wrap;gap:5px 14px}
.nvl .vside .vwide{width:100%;margin-top:7px}
.nvl .vmsg{color:var(--vr);font:13px/1.4 Arial;padding:5px 0}
.nvl .vkey{font:12px/1.5 Arial;display:flex;gap:5px 17px;flex-wrap:wrap;align-items:center;margin-top:8px;color:var(--n-dim)}
.nvl .vkey i{display:inline-block;width:9px;height:9px;margin-right:4px;border-radius:50%;box-shadow:inset 0 0 0 .5px #15272680}
.nvl .vexplain{font:14px/1.45 var(--vt);margin:9px 0;color:var(--n-dim);max-width:108ch}
.nvl .vscale{font:12px var(--vm);color:var(--n-dim)}
.nvl .vside .vdetail,.nvl .vdetail{font:12px/1.4 Arial;color:var(--n-dim);margin:6px 0 0}
.nvl .vside input[type=search]{width:98px;height:29px;min-height:29px;flex:1;font:13px var(--vm)}
.nvl details{padding:8px 0;border-block:1px solid var(--vl);margin:7px 0}
.nvl summary{cursor:pointer;color:var(--vg)}
.nvl .vfilm .vtrace{position:absolute;left:12px;bottom:41px;background:#102121da;color:#f9f2df;padding:6px 8px;font:12px/1.45 var(--vm);max-width:calc(100% - 24px);pointer-events:none}
@media(max-width:925px){.nvl .vcol{grid-template-columns:minmax(0,1fr);gap:10px}.nvl .vside{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.nvl .vfilm{height:clamp(360px,54vh,560px)}.nvl .vtag{font-size:11px!important}.nvl .vh{align-items:flex-start}}
@media(max-width:660px){.nvl .vside{display:block}.nvl .vfilm{height:370px}.nvl .vfilm .vfoot{font-size:10px;max-width:64%}.nvl .vh{gap:6px}.nvl .vh button{font-size:12px;padding:4px 6px}}
</style>
<div class="vh">
 <h3 data-v="heading">Local nerve</h3>
 <div class="vc" role="group" aria-label="Volume extent">
  <button data-scale="whole">Whole cut</button><button data-scale="bundle">Fascicle</button><button data-scale="region">Near fiber</button><button data-scale="single">Isolate</button><button data-v="node" title="Center a 1 µm node on an isolated longitudinal shaft">Find node</button>
 </div>
 <button data-v="back">Return to sections</button>
</div>
<div class="vcol">
 <div>
  <div class="vfilm" data-v="frame">
   <canvas data-v="gl" aria-hidden="true"></canvas>
   <canvas data-v="flat" aria-hidden="true" hidden></canvas>
   <canvas data-v="overlay" role="img" tabindex="0" aria-label="Rotatable nerve block. Drag to orbit and shift-drag to move. Use arrow keys to orbit, plus or minus to zoom and zero to fit."></canvas>
   <div class="vtag" data-v="tag"></div>
   <div class="vtools"><button data-v="plus" title="Zoom in" aria-label="Zoom in">+</button><button data-v="minus" title="Zoom out" aria-label="Zoom out">−</button><button data-v="fit" title="Fit specimen" aria-label="Fit specimen">↺</button></div>
   <div class="vfoot" data-v="clock"></div>
   <div class="vtrace" data-v="trace" hidden></div>
  </div>
  <div class="vkey">
    <span><i style="background:#cc944b"></i>Myelin</span><span><i style="background:#b7dcce"></i>Axoplasm</span>
    <span><i style="background:#814d61"></i>Cell nuclei</span><span><i style="background:#bad8f3"></i>Reference plane</span>
    <span><i style="background:#fb893d"></i>Spike crossing</span>
  </div>
  <div class="vdetail">Drag to orbit. Shift-drag to pan. Scroll to zoom. Select a fiber to follow its parent, or choose Cell and pick a support cell.</div>
  <div class="vmsg" data-v="msg" role="status" hidden></div>
 </div>
 <div class="vside">
  <section>
   <div class="vs"><strong data-v="number"></strong><span data-v="type"></span></div>
   <div class="vinfo" data-v="territory"></div>
   <dl class="vdata" data-v="data"></dl>
   <div class="vc">
     <input type="search" data-v="search" aria-label="Find parent within this cut" placeholder="N000001" maxlength="16">
     <button data-v="find">Find</button>
     <button data-v="prev" aria-label="Previous profile">←</button>
     <button data-v="next" aria-label="Next profile">→</button>
   </div>
   <div class="vc" style="margin-top:6px" role="group" aria-label="Selection target">
     <button data-tool="axon" aria-pressed="true">Axon</button>
     <button data-tool="cell" aria-pressed="false">Cell</button>
     <button data-v="paired">Paired fiber</button>
   </div>
   <div data-v="cell" class="vdetail" aria-live="polite" hidden></div>
  </section>
  <section>
   <div class="vc" role="group" aria-label="Cut geometry">
     <button data-style="block">End face</button><button data-style="slab">Slab</button><button data-style="long">Longitudinal</button>
   </div>
   <label class="vslider"><span data-v="labelTilt">Cut angle</span><output data-v="angleText"></output>
     <input data-v="tilt" type="range" min="-64" max="64" step="1" aria-label="Oblique cut angle"></label>
   <label class="vslider"><span data-v="depthLabel">Axial position</span><output data-v="depthText"></output>
     <input data-v="depth" type="range" min="-2500" max="2500" step="1" aria-label="Axial position in micrometres"></label>
   <label class="vslider"><span data-v="thickLabel">Thickness</span><output data-v="thickText"></output>
     <input data-v="thick" type="range" min="1" max="400" step="1" aria-label="Slab thickness in micrometres"></label>
   <div class="vchecks">
     <label><input data-v="shells" type="checkbox" checked>Sheaths</label>
     <label><input data-v="cells" type="checkbox" checked>Cells</label>
     <label><input data-v="plane" type="checkbox" checked>Plane</label>
     <label><input data-v="filtered" type="checkbox">Filter</label>
   </div>
   <button data-v="planeGo" class="vwide">Apply to transverse sections</button>
  </section>
  <section>
   <div class="vs"><span class="vlabel">Impulse timing</span><label><input data-v="spikes" type="checkbox" checked>Show</label></div>
   <button data-v="follow" class="vwide on">Follow one spike</button>
   <div class="vc" style="margin-top:7px">
    <button data-v="earlier" aria-label="Previous event">‹</button><span data-v="event" class="vscale"></span>
    <button data-v="later" aria-label="Next event">›</button>
   </div>
   <div data-v="eventText" class="vdetail"></div>
  </section>
 </div>
</div>
<details>
 <summary>What is reconstructed here?</summary>
 <p class="vexplain">Each tube keeps the position, caliber and parent ID of the chosen section. This local extrusion assumes that nearby fibers run parallel. Axoplasm fills the inside of each sheath. Unmyelinated fibers keep their individual profiles inside shared Remak cells. The fascicle contours define the outer boundaries. Cell depths outside the central slice are illustrative.</p>
 <p class="vexplain">The global clock drives a projection of crossings onto the current cut. A brief afterglow follows the trial’s persistence setting so that fast crossings remain visible. This color marks events and does not measure voltage. <b>Follow one spike</b> replays one model event on a separate time scale. Its position between the two faces follows the local path length and conduction speed. Each pass takes three seconds. Press again to rejoin the global clock.</p>
 <p class="vexplain">At a tilted cut the front surface follows z = depth + x tan(angle). Slab thickness is measured along the nerve axis. Longitudinal mode cuts a strip along the chosen fiber. Its width is measured across the strip. Move the longitudinal offset to inspect neighboring profiles.</p>
 <p class="vexplain"><b>Find node</b> isolates the nearest modeled node of Ranvier on a myelinated shaft. Its 1 µm gap and two 3 µm paranodal necks follow the local cable geometry. The internode phase is seeded. Broad views display continuous sheaths.</p>
</details>`

function direction(p,s,i){
  const group=KINDS[p.kind[s.ids[i]]].group
  return group==='motor'||group==='sympathetic'||s.branch[i]>0?-1:1
}
function speed(p,s,tr,i){
  const id=s.ids[i]
  const central=/^dorsal[CT]/.test(s.key)?p.internode[id]?.87:.70:1
  const thermal=1.3**((clamp(tr.options?.temperature??37,15,43)-37)/10)
  return p.velocity[id]*central*thermal*1000
}
const face=(a,x)=>a.plane+a.slope*x
const front=(a,x)=>a.style==='long'?a.high:face(a,x)+a.half
const back=(a,x)=>a.style==='slab'?face(a,x)-a.half:a.low
const fiberTop=(a,i,x)=>Math.min(front(a,x),a.endpoints?.hi[i]??Infinity)
const fiberBase=(a,i,x)=>Math.max(back(a,x),a.endpoints?.lo[i]??-Infinity)
export function pathLimits(p,s) {
  const lo=new Float64Array(s.n),hi=new Float64Array(s.n)
  for(let i=0;i<s.n;i++){
    const sign=direction(p,s,i),z=s.axial?.[i]||0
    const origin=z-sign*s.distance[i]*1000
    const terminus=origin+sign*p.length[s.ids[i]]*1000
    lo[i]=Math.min(origin,terminus);hi[i]=Math.max(origin,terminus)
  }
  return {lo,hi}
}

export function volumeCamera(a,w,h,o){
  const theta=o.yaw,phi=o.pitch
  const n=[sin(theta)*cos(phi),sin(phi),cos(theta)*cos(phi)]
  const right=[cos(theta),0,-sin(theta)]
  const up=[-sin(theta)*sin(phi),cos(phi),-cos(theta)*sin(phi)]
  const center=[a.cx,a.cy,(back(a,a.cx)+front(a,a.cx))*.5]
  let ox=0,oy=0,reach=0
  for(const dx of [-a.rx,a.rx])for(const dy of [-a.ry,a.ry]){
    const x=a.cx+dx
    for(const z of [front(a,x),back(a,x)]){
      const r=[dx,dy,z-center[2]]
      ox=Math.max(ox,abs(dot(r,right)))
      oy=Math.max(oy,abs(dot(r,up)))
      reach=Math.max(reach,Math.hypot(...r))
    }
  }
  const px=Math.min(.91*w/Math.max(1,2*ox),.86*h/Math.max(1,2*oy))*o.zoom
  const target=plus(plus(center,scale(right,-o.panX/px)),scale(up,o.panY/px))
  const eye=plus(target,scale(n,4*reach+20))
  const project=(x,y,z)=>{
    const r=[x-target[0],y-target[1],z-target[2]]
    return [w*.5+px*dot(r,right),h*.5-px*dot(r,up)]
  }
  const ray=(x,y)=>plus(eye,plus(scale(right,(x-w*.5)/px),scale(up,(h*.5-y)/px)))
  return {w,h,n,right,up,target,eye,px,reach,project,ray}
}

// First contact with a finite cylinder intersected with the section half-spaces.
export function hitTube(origin,ray,x,y,r,a,i=-1) {
  const [dx,dy,dz]=ray,ox=origin[0]-x,oy=origin[1]-y
  const A=dx*dx+dy*dy,B=ox*dx+oy*dy,C=ox*ox+oy*oy-r*r
  let lo=0,hi=Infinity
  if(A<1e-16) {if(C>0)return Infinity}
  else{
    const disc=B*B-A*C
    if(disc<0)return Infinity
    const v=Math.sqrt(disc)
    lo=Math.max(0,(-B-v)/A)
    hi=(-B+v)/A
    if(hi<lo)return Infinity
  }
  const clip=(at,d)=>{
    if(abs(d)<1e-12){if(at<0)hi=-1}
    else if(d>0)lo=Math.max(lo,-at/d)
    else hi=Math.min(hi,-at/d)
  }
  clip(front(a,origin[0])-origin[2],a.slope*dx-dz)
  clip(origin[2]-back(a,origin[0]),dz-(a.style==='slab'?a.slope*dx:0))
  if(a.style==='long') {clip(origin[0]-a.xmin,dx);clip(a.xmax-origin[0],-dx)}
  if(i>=0&&a.endpoints){clip(origin[2]-a.endpoints.lo[i],dz);clip(a.endpoints.hi[i]-origin[2],-dz)}
  return hi>=lo?lo:Infinity
}

function inScope(s,i,o,mask,anchor) {
  if(o.filtered&&mask&&!mask[i])return false
  if(o.scale==='single') return i===anchor || (s.remak[anchor]>=0&&s.remak[i]===s.remak[anchor])
  if(o.scale==='bundle')return s.f[i]===s.f[anchor]
  if(o.scale==='region')return (s.x[i]-s.x[anchor])**2+(s.y[i]-s.y[anchor])**2<=o.radius**2
  return true
}
export function localBlock(s,o,mask=null,endpoints=null) {
  const a={endpoints,clipped:0,style:o.style,half:o.style==='slab'?.5*o.thick:0,plane:o.depth,slope:o.style==='long'?0:tan(o.tilt)}
  const q=o.anchor, f=s.f[q],b=s.bundles[f],x=s.x[q],y=-s.y[q]
  const r=o.scale==='single'?Math.max(s.r[q]*1.8,s.remak[q]>=0?7:0):o.radius
  Object.assign(a,{cx:x,cy:y,rx:r,ry:r,visible:new Uint8Array(s.n),rows:[],shells:[],cells:[]})
  if(o.scale==='whole') {
    Object.assign(a,{cx:0,cy:0,rx:s.rx,ry:s.ry})
    a.shells=s.bundles
    const envelopes=s.parts?.length?s.parts:[{key:s.key,x:0,y:0,rx:s.rx,ry:s.ry,angle:0}]
    if(!/^(capacity|dorsalC|dorsalT|ventral|drg|tips)/.test(s.key))
      a.envelopes=envelopes.map((e,f)=>({...e,f,shape:new Float32Array(64).fill(1),wall:.017*Math.min(e.rx,e.ry)}))
  } else if(o.scale==='bundle'){
    const dx=Math.hypot(b.rx*cos(b.angle),b.ry*sin(b.angle))
    const dy=Math.hypot(b.ry*cos(b.angle),b.rx*sin(b.angle))
    Object.assign(a,{cx:b.x,cy:-b.y,rx:1.13*dx+b.wall,ry:1.13*dy+b.wall})
    a.shells=[b]
  }
  const strip=x+o.shift
  a.xmin=o.style==='long'?strip-o.thick*.5:-1e9
  a.xmax=o.style==='long'?strip+o.thick*.5:1e9
  const spread=Math.max(a.rx,a.ry)
  const length=spread*(o.scale==='single'?5:o.scale==='bundle'?1.94:1.82)
  a.low=face(a,a.cx)-length-Math.max(0,abs(a.slope)*a.rx-length*.78)
  a.high=face(a,a.cx)+length
  if(o.style==='long') {
    a.cx=strip
    a.rx=o.thick*.5
    a.low=o.depth-length*.83
    a.high=o.depth+length*.83
  }
  for(let i=0;i<s.n;i++){
    if(!inScope(s,i,o,mask,q)||s.x[i]-s.r[i]>a.xmax||s.x[i]+s.r[i]<a.xmin)continue
    if(endpoints){
      if(back(a,s.x[i])<endpoints.lo[i]||front(a,s.x[i])>endpoints.hi[i])a.clipped++
      if(fiberBase(a,i,s.x[i])>=fiberTop(a,i,s.x[i]))continue
    }
    a.rows.push(i);a.visible[i]=1
  }
  if(o.cells){
    const somaDepth=new Map((s.somas||[]).map(c=>[c.id,clamp(c.z-s.z,-s.thickness*.5,s.thickness*.5)]))
    const addCell=(c,j)=>{
      if(o.scale==='bundle'&&c.f!==f)return
      if(o.scale==='single'&&c.parent!==s.ids[q]&&c.profile!==s.remak[q])return
      if(o.scale==='region'&&(c.x-x)**2+(c.y+y)**2>r*r)return
      const h=Math.max(c.rx,c.ry)
      if(c.x-h>a.xmax||c.x+h<a.xmin)return
      const top=front(a,c.x),bottom=back(a,c.x)
      const isTube=/capillary|vasa|Remak/i.test(c.type)
      const v=isTube?.5:.02+.96*hash(537+j)
      const rz=isTube?(top-bottom)*.5:c.type==='Ganglion soma'?h:Math.min(h*1.13,(top-bottom)*.46)
      const cz=typeof c.z==='number'?c.z-(s.z||0):
        c.type==='Satellite glial cell'&&somaDepth.has(c.parent)?somaDepth.get(c.parent):bottom+rz+v*(top-bottom-2*rz)
      if(cz+rz<bottom||cz-rz>top)return
      a.cells.push({...c,y:-c.y,z:cz,rz,isTube})
    }
    for(let j=0;j<s.cells.length;j++)addCell(s.cells[j],j)
    if(o.scale==='whole')for(const c of s.somas||[])addCell({id:'DRG-'+c.id,parent:c.id,x:c.x,y:c.y,z:c.z,angle:0,rx:c.radius??c.r,ry:c.radius??c.r,type:'Ganglion soma'},c.id)
  }
  return a
}
// Match the 1 µm node and 3 µm MYSA necks used by cableGeometry. The
// distance field determines the phase so recentering never changes identity.
export function localSegments(p,s,i,a) {
  if(a.style!=='long'||s.inner[i]>=s.r[i]||a.rows.length!==1)return null
  const z=a.plane,dir=direction(p,s,i)
  const q=internodeAt(p,s,i,z-(s.axial?.[i]||0))
  if(q.start==null)return null
  const stride=q.end-q.start
  if(!(stride>7))return null
  const first=z+dir*(q.start-q.distance*1000)
  const node=first+Math.ceil((a.low-first-3.5)/stride)*stride
  if(node>a.high+3.5)return null
  const outer=s.r[i],inner=s.inner[i],neck=Math.min(inner,.33*outer)
  const segments=[]
  let low=a.low
  const add=(end,radius,core,domain)=>{
    const high=Math.min(a.high,end)
    if(high-low>1e-7){segments.push({low,high,radius,core,domain});low=high}
  }
  for(let j=node;j<a.high+3.5;j+=stride){
    add(j-3.5,outer,inner,'Internode')
    add(j-.5,outer,neck,'MYSA')
    add(j+.5,neck,neck,'Node')
    add(j+3.5,outer,neck,'MYSA')
  }
  add(a.high,outer,inner,'Internode')
  return segments
}
function materialColor(cell){
  return /vasa|capillary/i.test(cell.type)?'#a6432e':/adipo/i.test(cell.type)?'#e3c799':/Remak/i.test(cell.type)?'#6ea498':
    /endothelial|pericyte/i.test(cell.type)?'#8c3f2c':/soma/i.test(cell.type)?'#c7875f':'#77485f'
}

// Every instance is a solid cylinder with both disks. Two additional chord
// faces close longitudinally dissected shafts along their exact cut profiles.
const tubeVertex=`
attribute vec4 anchor;
attribute vec3 traits;
attribute vec2 axonRange;
attribute float side;
uniform vec4 cuts;
uniform vec4 boundsNV;
varying vec3 radial;
varying vec3 trait;
varying vec3 normalV;
varying float section;
varying float xx;
varying float depthMix;
void main(){
  vec2 unit=position.xy;
  vec3 N;
  float slope=cuts.z;
  if(abs(side)>1.5){
    float bound=side<0.?boundsNV.x:boundsNV.y;
    float u=(bound-anchor.x)/anchor.z;
    unit=vec2(u,position.y*sqrt(max(0.,1.-u*u)));
    N=vec3(sign(side),0.,0.);
  }else if(abs(side)>.5){
    N=normalize(vec3(side<0.?boundsNV.w:-slope,0.,side));
  }else N=vec3(unit,0.);
  vec2 xy=anchor.xy+unit*anchor.z;
  float backZ=cuts.x+boundsNV.w*xy.x,frontZ=cuts.y+slope*xy.x;
  float z=mix(backZ,frontZ,position.z);
  if(abs(side)>.5&&abs(side)<1.5&&(z>axonRange.y||z<axonRange.x))N=vec3(0.,0.,side);
  z=clamp(z,axonRange.x,axonRange.y);
  radial=vec3(unit,anchor.w/anchor.z);
  trait=traits;
  normalV=normalMatrix*N;
  xx=xy.x;
  depthMix=position.z;
  section=side;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(xy,z,1.);
}`
const tubeFragment=`
varying vec3 radial;
varying vec3 trait;
varying vec3 normalV;
varying float section;
varying float xx;
varying float depthMix;
uniform vec4 boundsNV;
void main(){
  if(abs(section)<1.5&&(xx<boundsNV.x||xx>boundsNV.y))discard;
  float r=length(radial.xy);
  if(abs(section)>1.5&&r>1.0002)discard;
  float g=radial.z;
  vec3 n=normalize(normalV);
  if(n.z<0.)n=-n;
  vec3 l=normalize(vec3(-.43,.73,.75));
  float diffuse=.54+.56*max(0.,dot(n,l));
  float spec=pow(max(0.,dot(n,normalize(vec3(0.,0.,1.)+l))),32.);
  vec3 myelin=mix(vec3(.265,.136,.071),vec3(.762,.456,.182),trait.x);
  vec3 core=mix(vec3(.207,.458,.376),vec3(.78,.90,.70),trait.x);
  if(trait.y>.5){core=vec3(.125,.88,.85);myelin=vec3(.95,.54,.10);}
  float modulation=1.;
  vec3 material;
  if(abs(section)>.5){
    float aa=clamp(fwidth(r),.001,.24);
    float outside=smoothstep(g-aa*.6,g+aa*.6,r);
    float wrap=(r-g)/max(.01,1.-g);
    float ripple=cos(wrap*68.)*.095*(1.-smoothstep(.004,.03,aa));
    vec3 sheath=myelin*(.65+ripple+.16*smoothstep(.3,.74,wrap));
    material=mix(core*(1.-.17*r),sheath,outside);
    material*=1.-.4*smoothstep(.90-aa*.4,1.,r);
    diffuse=.87+.23*max(0.,dot(n,l));
    spec*=.19;
  }else{
    float f=sin(32.*(radial.x+.13*radial.y)+trait.x*64.+depthMix*2.3);
    float u=sin(90.*radial.y+trait.z*9.-depthMix*4.);
    material=g>.98?core*.67:myelin;
    modulation=.85+.047*f+.035*u+.08*depthMix;
  }
  vec3 color=material*diffuse*modulation+spec*vec3(.26,.25,.24);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`
function tubeMesh(T,s,o,a) {
  const detail=a.rows.length<25?64:a.rows.length<750?26:a.rows.length<12000?12:6
  const coords=[],side=[],index=[]
  function vertex(x,y,z,k) {
    coords.push(x,y,z);side.push(k);return side.length-1
  }
  for(let i=0;i<detail;i++) {
    const t=i*tau/detail
    vertex(cos(t),sin(t),0,0);vertex(cos(t),sin(t),1,0)
  }
  for(let i=0;i<detail;i++){
    const j=i*2,k=((i+1)%detail)*2
    index.push(j,k,k+1,j,k+1,j+1)
  }
  for(const end of [0,1]){
    const k=end?1:-1,m=vertex(0,0,end,k)
    for(let i=0;i<detail;i++)vertex(cos(i*tau/detail),sin(i*tau/detail),end,k)
    for(let i=0;i<detail;i++){
      const l=m+i+1,r=m+1+(i+1)%detail
      if(end)index.push(m,l,r)
      else index.push(m,r,l)
    }
  }
  if(a.style==='long')for(const b of [-2,2]){
    const j=vertex(0,-1,0,b)
    vertex(0,-1,1,b);vertex(0,1,1,b);vertex(0,1,0,b)
    index.push(j,j+1,j+2,j,j+2,j+3)
  }
  const data=new Float32Array(a.rows.length*4),flags=new Float32Array(a.rows.length*3),ranges=new Float32Array(a.rows.length*2)
  for(let j=0;j<a.rows.length;j++) {
    const i=a.rows[j],id=s.ids[i]
    data[4*j]=s.x[i];data[4*j+1]=-s.y[i];data[4*j+2]=a.radius??s.r[i];data[4*j+3]=a.core??s.inner[i]
    ranges[2*j]=a.endpoints?.lo[i]??-1e8;ranges[2*j+1]=a.endpoints?.hi[i]??1e8
    flags[3*j]=hash(id+91)
    flags[3*j+1]=o.index===i?1:0
    flags[3*j+2]=hash(id+12)
  }
  const geom=new T.InstancedBufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geom.setAttribute('side',new T.Float32BufferAttribute(side,1))
  geom.setIndex(index)
  geom.setAttribute('anchor',new T.InstancedBufferAttribute(data,4))
  geom.setAttribute('traits',new T.InstancedBufferAttribute(flags,3))
  geom.setAttribute('axonRange',new T.InstancedBufferAttribute(ranges,2))
  geom.instanceCount=a.rows.length
  const mat=new T.ShaderMaterial({vertexShader:tubeVertex,fragmentShader:tubeFragment,side:a.style==='long'?T.DoubleSide:T.FrontSide,
    uniforms:{
      cuts:{value:new T.Vector4(back(a,0),front(a,0),a.slope,0)},
      boundsNV:{value:new T.Vector4(a.xmin,a.xmax,0,a.style==='slab'?a.slope:0)}
    }})
  const mesh=new T.Mesh(geom,mat);mesh.frustumCulled=false
  return mesh
}

function boundaryVertices(b,extra=0) {
  return Array.from({length:64},(_,j)=>{
    const q=bundlePoint(b,tau*j/64,1+extra/Math.max(1,Math.min(b.rx,b.ry)))
    return [q.x,-q.y]
  })
}
function surfaceMesh(T,a,clip,outerWall=false) {
  const vertices=[],colors=[],indices=[],strands=[],strandColor=[]
  const stain=new T.Color()
  function v(x,y,z,color,gain=1){
    vertices.push(x,y,z)
    stain.set(color)
    colors.push(stain.r*gain,stain.g*gain,stain.b*gain)
    return vertices.length/3-1
  }
  function strand(A,B,tone) {
    strands.push(...A,...B);stain.set(tone)
    for(let i=0;i<2;i++)strandColor.push(stain.r,stain.g,stain.b)
  }
  for(const b of a.shells){
    const inner=boundaryVertices(b),outer=boundaryVertices(b,b.wall),inset=outerWall?Math.min(2,a.half*.21||2):Math.min(.45,a.half*.5||.45)
    const f=v(b.x,-b.y,front(a,b.x)-inset,'#7a5b46'),h=v(b.x,-b.y,back(a,b.x)+inset,'#77604d')
    for(let i=0;i<64;i++){
      const j=(i+1)%64
      const [x,y]=inner[i],[xx,yy]=inner[j],[u,w]=outer[i],[uu,ww]=outer[j]
      if (Math.max(u,uu,b.x)<a.xmin||Math.min(u,uu,b.x)>a.xmax)continue
      const m=.68+.29*hash(i+b.f*123)
      const p=v(x,y,front(a,x)-inset,'#5b4232',m),q=v(xx,yy,front(a,xx)-inset,'#5b4232',m)
      const pk=v(x,y,back(a,x)+inset,'#594739',m),qk=v(xx,yy,back(a,xx)+inset,'#594739',m)
      indices.push(f,p,q,h,qk,pk)
      const c=v(x,y,front(a,x),'#9b6b4c'),d=v(xx,yy,front(a,xx),'#9b6b4c')
      const e=v(u,w,front(a,u),'#f3c68c'),g=v(uu,ww,front(a,uu),'#f3c68c')
      indices.push(c,e,g,g,d,c)
      const l=v(u,w,front(a,u),'#daa078',m),r=v(uu,ww,front(a,uu),'#daa078',m)
      const ll=v(u,w,back(a,u),'#aa7454',m),rr=v(uu,ww,back(a,uu),'#aa7454',m)
      indices.push(l,r,rr,rr,ll,l,ll,rr,pk,pk,rr,qk)
      if(a.style!=='long') {
        for(let k=0;k<(outerWall?1:a.shells.length===1?10:2);k++){
          const t=k/(a.shells.length===1?10:2)
          const X=u+(uu-u)*t,Y=w+(ww-w)*t
          strand([X,Y,front(a,X)],[X,Y,back(a,X)],k%2?'#f0c59b':'#775748')
        }
        strand([u,w,front(a,u)],[uu,ww,front(a,uu)],'#f5dbad')
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(indices);geo.computeVertexNormals()
  const group=new T.Group()
  group.add(new T.Mesh(geo,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,opacity:outerWall?.26:.54,depthWrite:false,clippingPlanes:clip,shininess:12})))
  if(strands.length){
    const traceGeo=new T.BufferGeometry()
    traceGeo.setAttribute('position',new T.Float32BufferAttribute(strands,3))
    traceGeo.setAttribute('color',new T.Float32BufferAttribute(strandColor,3))
    group.add(new T.LineSegments(traceGeo,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:outerWall?.20:.27,depthWrite:false})))
  }
  return group
}
function cellMeshes(T,a,clip) {
  const group=new T.Group(),cylinder=new T.CylinderGeometry(1,1,2,a.rows.length>15000?7:16,1,true)
  cylinder.rotateX(pi/2)
  const sphere=new T.SphereGeometry(1,a.rows.length>15000?6:12,a.rows.length>15000?4:8)
  const light=new T.Color(),transform=new T.Object3D()
  const limits=[...clip,new T.Plane(new T.Vector3(a.slope,0,-1),front(a,0)),new T.Plane(new T.Vector3(a.style==='slab'?-a.slope:0,0,1),-back(a,0))]
  for(const code of [0,1,2]){
    const list=a.cells.filter(c=>(!c.isTube?0:c.type.startsWith('Remak')?2:1)===code)
    if(!list.length)continue
    const material=new T.MeshPhongMaterial({side:code?T.DoubleSide:T.FrontSide,shininess:16,clippingPlanes:limits,opacity:code===2?.38:1,transparent:code===2,depthWrite:code!==2})
    const mesh=new T.InstancedMesh(code?cylinder:sphere,material,list.length)
    for(let j=0;j<list.length;j++){
      const c=list[j]
      transform.position.set(c.x,c.y,c.z)
      transform.rotation.z=-c.angle
      transform.scale.set(c.rx,c.ry,c.rz*(code?1.1:1))
      transform.updateMatrix()
      mesh.setMatrixAt(j,transform.matrix)
      mesh.setColorAt(j,light.set(materialColor(c)))
    }
    mesh.frustumCulled=false
    group.add(mesh)
  }
  return group
}
function makeWebGL(canvas,T) {
  if(!T?.WebGLRenderer) return null
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,preserveDrawingBuffer:true})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true,preserveDrawingBuffer:true})
  renderer.localClippingEnabled=true
  renderer.setClearColor(0x000000,0)
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,1000000)
  const group=new T.Group(),light=new T.DirectionalLight(0xffe2bd,2.23)
  light.position.set(-.48,.85,.55)
  scene.add(group,new T.HemisphereLight(0xf6f6ee,0x6f7361,1.69),light)
  function clear(){
    group.traverse(node=>{
      node.geometry?.dispose()
      node.material?.dispose()
      if(node.isInstancedMesh)node.dispose()
    })
    group.clear()
  }
  return {
    build(s,a,o){
      clear()
      const clip=a.style==='long'?[new T.Plane(new T.Vector3(1,0,0),-a.xmin),new T.Plane(new T.Vector3(-1,0,0),a.xmax)]:[]
      if(a.segments){
        for(const seg of a.segments)group.add(tubeMesh(T,s,o,{...a,...seg}))
      }else if(a.rows.length)group.add(tubeMesh(T,s,o,a))
      if(o.shells&&a.envelopes?.length)group.add(surfaceMesh(T,{...a,shells:a.envelopes},clip,true))
      if(o.shells&&a.shells.length)group.add(surfaceMesh(T,a,clip))
      if(o.cells&&a.cells.length)group.add(cellMeshes(T,a,clip))
    },
    render(cam,ratio){
      const width=Math.round(cam.w*ratio),height=Math.round(cam.h*ratio)
      if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
      camera.left=-cam.w/(2*cam.px)
      camera.right=-camera.left
      camera.top=cam.h/(2*cam.px)
      camera.bottom=-camera.top
      camera.far=cam.reach*9+70
      camera.near=Math.max(.01,cam.reach*.2)
      camera.position.set(...cam.eye);camera.up.set(...cam.up)
      camera.lookAt(...cam.target)
      camera.updateProjectionMatrix()
      renderer.render(scene,camera)
    },
    destroy(){clear();renderer.dispose();renderer.forceContextLoss?.()}
  }
}

function canvas2d(canvas,cam,dpr) {
  const w=Math.round(cam.w*dpr),h=Math.round(cam.h*dpr)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  const g=canvas.getContext('2d')
  g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cam.w,cam.h)
  return g
}
function line(g,P,Q,color,width=1){
  g.beginPath();g.moveTo(...P);g.lineTo(...Q);g.lineWidth=width;g.strokeStyle=color;g.stroke()
}
function disk(g,x,y,r,tone,stroke=null,width=1) {
  g.beginPath();g.arc(x,y,r,0,tau)
  if(tone){g.fillStyle=tone;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
}
// Software rendering uses the identical profile array, crop and projection.
function drawFlat(c,cam,dpr,s,o,a) {
  const g=canvas2d(c,cam,dpr)
  const d=cam.px,angle=cam.n[2]
  g.save()
  const order=a.rows.map(i=>[i,s.x[i]*cam.n[0]-s.y[i]*cam.n[1]]).sort((a,b)=>a[1]-b[1])
  const long=a.style==='long'
  for(const [i] of order) for(const seg of a.segments||[null]) {
    const outer=seg?.radius??s.r[i],core=seg?.core??s.inner[i]
    const x=s.x[i],y=-s.y[i],lo=Math.max(seg?.low??-Infinity,fiberBase(a,i,x)),hi=Math.min(seg?.high??Infinity,fiberTop(a,i,x))
    if(hi<=lo)continue
    const t=clamp(x,a.xmin,a.xmax)
    const dx=t-x,r=Math.sqrt(Math.max(0,outer**2-dx*dx))
    const A=cam.project(t,y,lo),B=cam.project(t,y,hi)
    const q=hash(s.ids[i]+91)
    const colored=o.index===i
    const myelin=core<outer
    const tone=colored?(myelin?'#e6b368':'#48ded3'):myelin?'hsl(31,40%,'+(32+q*25)+'%)':'#97b89f'
    line(g,A,B,tone,Math.max(.18,2*r*d))
    if(long&&core>abs(dx)){
      const inside=Math.sqrt(core**2-dx*dx)
      line(g,A,B,colored?'#48ded3':'#9dc6b0',Math.max(.12,2*inside*d))
    }else if(d*r>1.1){
      const sh=d*r*.32
      line(g,[A[0],A[1]-sh],[B[0],B[1]-sh],'#e0cc954a',d*r*.53)
    }
  }
  if(!long) {
    const frontVisible=angle-a.slope*cam.n[0]>0
    const slope=frontVisible?a.slope:a.style==='slab'?a.slope:0
    const end=frontVisible?front:back
    if(abs(angle-slope*cam.n[0])>.04)for(const [i] of order) {
      const x=s.x[i],y=-s.y[i],z=frontVisible?fiberTop(a,i,x):fiberBase(a,i,x),[u,v]=cam.project(x,y,z)
      if(u<-100||v<-100||u>cam.w+100||v>cam.h+100)continue
      const X=d*(cam.right[0]+slope*cam.right[2]),Y=-d*(cam.up[0]+slope*cam.up[2])
      g.save();g.transform(X,Y,d*cam.right[1],-d*cam.up[1],u,v)
      disk(g,0,0,s.r[i],'#473831')
      disk(g,0,0,s.inner[i],i===o.index?'#8eeed3':'#b2cfbe')
      g.restore()
    }
    if(o.shells)for(const b of [...a.shells,...a.envelopes||[]]){
      g.beginPath()
      for(const [x,y] of boundaryVertices(b))g.lineTo(...cam.project(x,y,end(a,x)))
      g.closePath();g.strokeStyle='#dcc095';g.lineWidth=Math.max(1,b.wall*d);g.stroke()
    }
  }
  if(o.cells)for(const c of a.cells) {
    const [x,y]=cam.project(c.x,c.y,c.z),r=c.rx*d
    if(r>.2)disk(g,x,y,r,c.type.startsWith('Remak')?null:materialColor(c),c.type.startsWith('Remak')?'#7dbaa8':null)
  }
  g.restore()
}

function fillPlane(g,cam,a) {
  const x0=a.cx-a.rx,x1=a.cx+a.rx,y0=a.cy-a.ry,y1=a.cy+a.ry
  const pts=a.style==='long'?
    [[a.cx,y0,a.low],[a.cx,y1,a.low],[a.cx,y1,a.high],[a.cx,y0,a.high]]:
    [[x0,y0,face(a,x0)],[x1,y0,face(a,x1)],[x1,y1,face(a,x1)],[x0,y1,face(a,x0)]]
  g.beginPath()
  for(const pt of pts)g.lineTo(...cam.project(...pt))
  g.closePath();g.fillStyle='#acdfff0c';g.fill()
  g.setLineDash([6,5]);g.lineWidth=1.15;g.strokeStyle='#a6d6e399';g.stroke();g.setLineDash([])
}
function ruler(g,cam) {
  const len=Math.min(cam.w*.17,107)/cam.px
  const dec=10**Math.floor(Math.log10(len))
  const um=(len/dec>=5?5:len/dec>=2?2:1)*dec,w=um*cam.px
  g.save();g.translate(15,cam.h-16)
  g.font='12px monospace';g.fillStyle='#fbf5e5'
  g.shadowColor='#000';g.shadowBlur=3
  g.fillText(units(um,Math.max(0,-Math.floor(Math.log10(um)))),0,-8)
  line(g,[0,0],[w,0],'#fff7ea',2)
  line(g,[0,-4],[0,2],'#fff7ea');line(g,[w,-4],[w,2],'#fff7ea')
  g.restore()
}
function pinpoint(g,cam,point,label,tone) {
  const [x,y]=point
  if(x<0||x>cam.w||y<0||y>cam.h)return
  const w=g.measureText(label).width+12,dir=x+w+25>cam.w?-1:1
  const left=clamp(x+dir*18-(dir===1?0:w),6,cam.w-w-7)
  const top=clamp(y>64?y-35:y+15,6,cam.h-29)
  const right=dir===1?left:left+w
  g.fillStyle='#0d1b1feb';g.fillRect(left,top,w,21)
  g.fillStyle=tone;g.fillText(label,left+6,top+14)
  line(g,[x,y],[right,top+10],tone,1.15);disk(g,x,y,4,'#162722',tone,1.5)
}
let glowSprite
function glow(g,x,y,r,alpha=1) {
  if(!glowSprite){
    glowSprite=document.createElement('canvas')
    glowSprite.width=glowSprite.height=64
    const glyph=glowSprite.getContext('2d')
    const grad=glyph.createRadialGradient(32,32,0,32,32,32)
    grad.addColorStop(0,'#fffee8')
    grad.addColorStop(.18,'#ffe48f')
    grad.addColorStop(.47,'#ff831bf5')
    grad.addColorStop(1,'#ff512000')
    disk(glyph,32,32,32,grad)
  }
  g.globalAlpha=alpha
  g.drawImage(glowSprite,x-r,y-r,2*r,2*r)
  g.globalAlpha=1
}

// Choose a cell with an exact ellipsoid or elliptical cylinder intersection.
// This mode intentionally ignores intervening axons. It is an X-ray probe.
export function hitCell(O,d,c,a) {
  const b=cos(c.angle),f=sin(c.angle)
  const x=O[0]-c.x,y=O[1]-c.y
  const ox=(b*x-f*y)/c.rx,oy=(f*x+b*y)/c.ry
  const dx=(b*d[0]-f*d[1])/c.rx,dy=(f*d[0]+b*d[1])/c.ry
  if(c.isTube) {
    // Physical z bounds must still use untranslated x to retain oblique cuts.
    const A=dx*dx+dy*dy,B=ox*dx+oy*dy,C=ox*ox+oy*oy-1
    const disc=B*B-A*C
    if(disc<0||A<1e-15&&C>0)return Infinity
    const u=A<1e-15?0:Math.max(0,(-B-Math.sqrt(disc))/A)
    const v=A<1e-15?Infinity:(-B+Math.sqrt(disc))/A
    if(u>v)return Infinity
    const pt=plus(O,scale(d,u))
    const inside=hitTube(pt,d,c.x,c.y,Math.max(c.rx,c.ry),a)
    return u+inside<=v?u+inside:Infinity
  }
  const oz=(O[2]-c.z)/c.rz,dz=d[2]/c.rz
  const A=dx*dx+dy*dy+dz*dz,B=ox*dx+oy*dy+oz*dz
  const disc=B*B-A*(ox*ox+oy*oy+oz*oz-1)
  if(disc<0)return Infinity
  const u=Math.max(0,(-B-Math.sqrt(disc))/A),v=(-B+Math.sqrt(disc))/A
  if(u>v)return Infinity
  const inside=hitTube(plus(O,scale(d,u)),d,c.x,c.y,Math.max(c.rx,c.ry),a)
  return u+inside<=v?u+inside:Infinity
}

export function mountVolume(el,{T,p,s,tr,id,index,companion,mask,onPick,onPlane,onBack}) {
  el.innerHTML='<div class="nvl">'+controls+'</div>'
  const root=el.firstElementChild
  const $=key=>root.querySelector('[data-v="'+key+'"]')
  const buttons=(key,fn)=>root.querySelectorAll('button[data-'+key+']').forEach(fn)
  const text=(k,v)=>{$(k).textContent=v}
  const notice=v=>{text('msg',v);$('msg').hidden=!v}
  if(!s?.n){el.textContent='There are no profiles in this plane.';return {tick(){},destroy(){el.replaceChildren()}}}
  const initial=Number.isInteger(index)&&index>=0&&index<s.n?index:Math.max(0,s.ids.indexOf(id))
  const o={index:initial,anchor:initial,scale:'bundle',style:'block',radius:65,zoom:1,
    yaw:-.78,pitch:.28,panX:0,panY:0,shift:0,filtered:false,thick:s.thickness||80,depth:s.depth||0,tilt:s.tilt||0,
    shells:true,cells:true,spikes:true,plane:true,tool:'axon'}
  const film=$('frame'),overlay=$('overlay')
  const events=temporalIndex(tr),endpoints=pathLimits(p,s)
  const velocities=new Float64Array(s.n)
  for(let i=0;i<s.n;i++)velocities[i]=direction(p,s,i)*speed(p,s,tr,i)
  const paired=Number.isInteger(companion)?s.ids.indexOf(companion):-1
  let gl=null,a,cam,ratio,destroyed=false,busy=0,dirty=true,selectedCell=null,ptr=null
  let now=0,persist=22,lag=0,ordinal=0,replay=false,epoch=0,raf=0,previous=-1
  let thickCut=o.thick,thickLong=8
  const zero=i=>s.axial?.[i]||0
  const count=()=>tr.index[o.index+1]-tr.index[o.index]
  const arrival=()=>tr.times[tr.index[o.index]+ordinal]
  const txtClock=$('clock'),txtTrace=$('trace')
  const resetView=()=>{
    o.zoom=1;o.panX=0;o.panY=0
    o.yaw=o.style==='long'?-pi*.5:o.style==='slab'?-.4:-.78
    o.pitch=o.style==='long'?0:.28
  }
  const fit=()=>{resetView();schedule()}
  text('heading',s.name+' · local volume')
  $('paired').hidden=paired<0
  $('back').hidden=!!el.parentElement?.querySelector('button[data-go=lab]')
  $('filtered').disabled=!mask
  $('filtered').checked=o.filtered=!!mask&&!!mask[initial]
  $('filtered').parentElement.title=mask?'Retain only profiles in the selection made in sections.':'Make a selection in sections first.'
  for(const key of ['shells','cells','plane','spikes'])$(key).checked=o[key]
  let badGL=false
  function fallback(){
    if(badGL||destroyed)return
    badGL=true
    if(gl)try{gl.destroy()}catch{}
    gl=null;$('gl').hidden=true;$('flat').hidden=false
    if(a)schedule()
  }
  try{gl=makeWebGL($('gl'),T)}catch{fallback()}
  if(!gl)fallback()
  $('gl').addEventListener('webglcontextlost',fallback)
  function eventsPanel(){
    const n=count(),i=o.index
    ordinal=clamp(ordinal,0,Math.max(0,n-1))
    text('event',n?num(ordinal+1)+' / '+num(n):'0 arrivals')
    text('follow',replay?'Rejoin trial':'Follow one spike')
    $('follow').setAttribute('aria-pressed',String(replay))
    $('follow').disabled=!n||!a.visible[i]
    $('earlier').disabled=$('later').disabled=n<2
    text('eventText',!a.visible[i]?'The selected shaft is outside this cut.':n?
      'Arrival at the loaded section at '+num(arrival(),3)+' ms. '+(replay?'Local replay loops independently of the trial.':'A three-second replay shows one crossing.'):'No arrivals at this section during the trial.')
    txtTrace.hidden=!replay
  }
  function selectionPanel(){
    const i=o.index,parent=s.ids[i],d=describe(p,parent)
    const q=internodeAt(p,s,i,face(a,s.x[i])-zero(i))
    $('node').disabled=q.node==null
    text('number',idText(parent))
    text('type',d.code+' · '+d.conduction)
    text('territory',d.target+' · '+d.nerve+' · '+d.root)
    const fields=[
      ['Fascicle / profile',num(s.f[i]+1)+' / '+num(i+1)],
      ['Axon / outer Ø',num(2*s.inner[i],2)+' / '+num(2*s.r[i],2)+' µm'],
      [q.node==null?'Shared cell':'Internode',q.node==null?q.cell||'None':num(q.node)],
      [velocities[i]>0?'Proximal +z':'Distal −z',num(abs(velocities[i])/1000,2)+' m/s'],
      ['Trial mean',num(count()*1000/tr.duration,2)+' Hz']
    ]
    if(s.key.startsWith('tips'))fields.splice(1,0,['Daughter',num(s.branch[i]+1)+' / '+num(p.ends[parent])])
    $('data').innerHTML=fields.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')
    $('cell').hidden=!selectedCell
    if(selectedCell){
      const c=selectedCell
      text('cell',c.type+' · '+c.id+' · '+num(2*c.rx,1)+' × '+num(2*c.ry,1)+' µm'+(c.occupancy?' · '+c.occupancy+' enclosed axons':'')+(c.parent>=0?' · '+idText(c.parent):''))
    }
    eventsPanel()
  }
  function updateControls(){
    for(const k of ['scale','style','tool'])buttons(k,b=>b.setAttribute('aria-pressed',String(b.dataset[k]===o[k])))
    const long=o.style==='long',slider=$('tilt')
    const range=long?Math.ceil(Math.max(1,a.ry*2)):65
    slider.min=-range;slider.max=range
    slider.value=long?o.shift:o.tilt*180/pi
    const caption=long?'Strip offset':'Cut angle'
    text('labelTilt',caption);slider.setAttribute('aria-label',caption)
    text('angleText',long?units(o.shift,0):num(o.tilt*180/pi,1)+'°')
    $('depth').value=o.depth
    text('depthText',units(o.depth,0))
    text('thickLabel',long?'Strip width':o.style==='block'?'Transfer thickness':'Slab thickness')
    $('thick').value=o.thick
    text('thickText',units(o.thick,0))
    $('planeGo').disabled=long
    text('tag',(gl?'':'Software · ')+num(a.rows.length)+(a.rows.length===1?' profile · ':' profiles · ')+num(a.cells.length)+' support / soma')
  }
  function schedule(rebuild=false){
    if(destroyed)return
    dirty||=rebuild
    if(!busy)busy=requestAnimationFrame(draw)
  }
  function draw(){
    busy=0
    if(destroyed)return
    if(dirty){
      dirty=false
      a=localBlock(s,o,mask,endpoints)
      if(o.scale==='single')a.segments=localSegments(p,s,o.index,a)
      lag=0
      for(const i of a.rows){
        const x=s.x[i],v=abs(velocities[i]),z=zero(i)
        lag=Math.max(lag,abs(fiberTop(a,i,x)-z)/v,abs(fiberBase(a,i,x)-z)/v)
      }
      if(replay&&!a.visible[o.index])stopReplay()
      if(gl)try{gl.build(s,a,o)}catch{fallback()}
      selectionPanel();updateControls()
      notice(!a.rows.length?'No fibers intersect this cut. Adjust the offset, thickness or filter.':
        a.clipped?num(a.clipped)+' shafts reach a modeled endpoint within or before this block. Their paths stop there.':'')
    }
    ratio=clamp(window.devicePixelRatio||1,1,1.75)
    cam=volumeCamera(a,Math.max(1,film.clientWidth),Math.max(1,film.clientHeight),o)
    if(gl)try{gl.render(cam,ratio)}catch{fallback();updateControls()}
    if(!gl)drawFlat($('flat'),cam,ratio,s,o,a)
    annotate()
  }
  function stopReplay(){
    replay=false
    if(raf)cancelAnimationFrame(raf)
    raf=0
  }
  function loop(){
    if(!replay||destroyed)return
    annotate();raf=requestAnimationFrame(loop)
  }
  function selectedTiming(){
    const i=o.index,x=s.x[i],v=velocities[i]
    const start=v>0?fiberBase(a,i,x):fiberTop(a,i,x),end=v>0?fiberTop(a,i,x):fiberBase(a,i,x)
    const elapsed=(performance.now()-epoch)%3000/3000
    const z=start+(end-start)*elapsed
    return {z,when:arrival()+(z-zero(i))/v,transit:(end-start)/v*1000}
  }
  function annotate(){
    if(destroyed||!cam)return
    const g=canvas2d(overlay,cam,ratio)
    if(o.plane)fillPlane(g,cam,a)
    g.font='12px monospace'
    const i=o.index,show=a.visible[i],x=s.x[i],y=-s.y[i]
    if(show){
      const P=cam.project(x,y,fiberBase(a,i,x)),Q=cam.project(x,y,fiberTop(a,i,x))
      g.setLineDash([3,4]);line(g,P,Q,'#8effebd9',1.35);g.setLineDash([])
      pinpoint(g,cam,Q,idText(s.ids[i]),'#8ff9de')
      for(const part of a.segments||[])if(part.domain==='Node'){
        const z=(part.low+part.high)/2
        const [u,v]=cam.project(x,y+s.r[i],z)
        const e=Math.min(36,Math.max(16,v-50))
        line(g,[u,v-3],[u,v-e+3],'#ffe3a5',1.1)
        g.fillStyle='#ffe3a5';g.fillText('Node · 1 µm',u-36,v-e)
      }
    }
    if(selectedCell){
      const c=selectedCell
      pinpoint(g,cam,cam.project(c.x,c.y,c.z),c.type,'#f8aacd')
    }
    if(replay&&show){
      const {z,when,transit}=selectedTiming()
      const [u,v]=cam.project(x,y,z)
      glow(g,u,v,clamp(s.inner[i]*cam.px*1.2,11,32))
      disk(g,u,v,4.5,'#fffbd7','#c03c00',1)
      txtClock.textContent='Local replay · '+num(when,5)+' ms'
      txtTrace.textContent=(velocities[i]>0?'Proximal':'Distal')+' · '+num(transit,3)+' µs transit · z '+units(z,2)
    }else{
      txtClock.textContent='Trial · '+num(now,2)+' ms'
      if(o.spikes)events(now,persist+lag,(j,dt)=>{
        if(!a.visible[j])return
        const X=s.x[j],v=velocities[j],local=dt-(face(a,X)-zero(j))/v
        const z=zero(j)+dt*v,inside=z>=fiberBase(a,j,X)&&z<=fiberTop(a,j,X)
        if(!inside&&(local<0||local>=persist||face(a,X)<endpoints.lo[j]||face(a,X)>endpoints.hi[j]))return
        const [u,w]=cam.project(X,-s.y[j],inside?z:face(a,X))
        if(u< -32||w< -32||u>cam.w+32||w>cam.h+32)return
        glow(g,u,w,clamp(s.inner[j]*cam.px*1.6,3.7,22),inside?1:1-local/persist)
      },lag)
    }
    ruler(g,cam)
  }


  function pick(i,center=false,cell=null){
    if(i<0||i>=s.n)return
    if(o.filtered&&!mask[i])o.filtered=$('filtered').checked=false
    if(!a.visible[i]||center||o.scale==='single') {
      o.anchor=i;o.shift=0
      resetView()
    }
    o.index=i;selectedCell=cell
    stopReplay()
    ordinal=bounds(tr.times,now,tr.index[i],tr.index[i+1])-tr.index[i]
    if(ordinal>=count())ordinal=0
    schedule(true)
    onPick?.(i)
  }
  function choose(u,v){
    if(!cam)return
    const O=cam.ray(u,v),d=scale(cam.n,-1)
    let best=Infinity,which=-1
    if(o.tool==='cell') {
      for(const c of a.cells){
        const t=hitCell(O,d,c,a)
        if(t<best){which=c;best=t}
      }
      if(which===-1){notice('No cell hit. Zoom closer or turn on Cells.');return}
      const i=which.parent>=0?s.ids.indexOf(which.parent):-1
      if(i>=0&&a.visible[i])pick(i,false,which)
      else {selectedCell=which;notice('');selectionPanel();annotate()}
    }else{
      for(const i of a.rows){
        const t=a.segments?Math.min(...a.segments.map(seg=>hitTube(O,d,s.x[i],-s.y[i],seg.radius,{...a,...seg},i))):
          hitTube(O,d,s.x[i],-s.y[i],s.r[i],a,i)
        if(t<best){which=i;best=t}
      }
      if(which<0){notice('No axon hit. Select a shaft or its cut face, or zoom in.');return}
      pick(which)
    }
  }
  buttons('scale',b=>b.onclick=()=>{
    o.scale=b.dataset.scale;o.anchor=o.index;o.shift=0
    selectedCell=null;resetView();schedule(true)
  })
  buttons('style',b=>b.onclick=()=>{
    if(o.style==='long')thickLong=o.thick
    else thickCut=o.thick
    o.style=b.dataset.style
    o.thick=o.style==='long'?thickLong:thickCut
    o.anchor=o.index;o.shift=0
    selectedCell=null;resetView();schedule(true)
  })
  buttons('tool',b=>b.onclick=()=>{
    o.tool=b.dataset.tool;selectedCell=null
    if(o.tool==='cell')o.cells=$('cells').checked=true
    schedule(true)
  })
  for(const name of ['plane','spikes','shells','cells','filtered']){
    $(name).onchange=()=>{
      o[name]=$(name).checked
      if(name==='cells') {
        selectedCell=null
        if(!o.cells)o.tool='axon'
      }
      schedule(!['plane','spikes'].includes(name))
    }
  }
  for(const name of ['tilt','depth','thick']){
    $(name).oninput=()=>{
      const n=+$(name).value
      if(name==='tilt'){
        if(o.style==='long')o.shift=n
        else o.tilt=n*pi/180
      }else o[name]=n
      selectedCell=null;schedule(true)
    }
  }
  $('planeGo').onclick=()=>{
    if(o.style==='long')return
    const z=o.depth+(s.z||0)
    if(s.key.startsWith('drg')&&(z< -2500||z>2500)){
      notice('This ganglion position lies outside the main axial control range. Move toward its center.');return
    }
    if(!s.key.startsWith('drg'))for(let i=0;i<s.n;i++){
      const d=s.distance[i]+Math.sign(velocities[i])*(o.depth+tan(o.tilt)*s.x[i]-zero(i))/1000
      if(d<0||d>p.length[s.ids[i]]){
        notice('This plane crosses a fiber endpoint. Reduce the angle or move toward the loaded section.');return
      }
    }
    onPlane?.({depth:z,tilt:o.tilt,thickness:o.thick})
  }
  $('node').onclick=()=>{
    const i=o.index,x=s.x[i],z=face(a,x)
    const q=internodeAt(p,s,i,z-zero(i))
    if(q.node==null)return
    const next=q.fraction<.5?q.start:q.end
    const center=z+direction(p,s,i)*(next-q.distance*1000)
    if(abs(center)>2500){notice('Nearest node lies beyond this block. Return the axial control toward zero.');return}
    o.style='long';o.scale='single';o.anchor=i
    o.depth=center;o.thick=1;o.shift=0
    selectedCell=null;resetView();schedule(true)
  }
  $('back').onclick=()=>onBack?.()
  $('find').onclick=()=>{
    const match=/^\s*N?(\d+)\s*$/i.exec($('search').value)
    const i=match?s.ids.indexOf(+match[1]-1):-1
    if(i<0){notice('No parent with this ID crosses the loaded section.');return}
    pick(i,true)
  }
  $('search').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('find').click()}}
  $('paired').onclick=()=>pick(paired,true)
  function step(k){
    let i=o.index
    for(let n=0;n<s.n;n++){
      i=(i+k+s.n)%s.n
      if(!o.filtered||mask[i]){pick(i,true);return}
    }
    notice('No profiles pass this filter.')
  }
  $('prev').onclick=()=>step(-1)
  $('next').onclick=()=>step(1)
  function eventStep(k) {
    ordinal=(ordinal+k+count())%count()
    epoch=performance.now();eventsPanel();annotate()
  }
  $('earlier').onclick=()=>eventStep(-1)
  $('later').onclick=()=>eventStep(1)
  $('follow').onclick=()=>{
    if(replay){stopReplay();annotate()}
    else{replay=true;epoch=performance.now();loop()}
    eventsPanel()
  }
  function zoom(factor,x=0,y=0){
    const z=clamp(o.zoom*factor,.15,4000)
    o.panX=x+(o.panX-x)*z/o.zoom;o.panY=y+(o.panY-y)*z/o.zoom
    o.zoom=z
    schedule()
  }
  $('plus').onclick=()=>zoom(1.32)
  $('minus').onclick=()=>zoom(1/1.32)
  $('fit').onclick=fit
  overlay.onwheel=e=>{
    e.preventDefault()
    const b=overlay.getBoundingClientRect()
    zoom(Math.exp(-clamp(e.deltaY,-100,100)*.0028),e.clientX-b.left-b.width/2,e.clientY-b.top-b.height/2)
  }
  overlay.onpointerdown=e=>{
    if(e.button>1||ptr)return
    ptr={id:e.pointerId,x:e.clientX,y:e.clientY,pan:e.shiftKey||e.button===1,
      left:o.panX,top:o.panY,yaw:o.yaw,pitch:o.pitch,moved:false}
    overlay.setPointerCapture(e.pointerId)
    overlay.focus({preventScroll:true})
  }
  overlay.onpointermove=e=>{
    if(ptr?.id!==e.pointerId)return
    const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y
    if(!ptr.moved&&dx*dx+dy*dy<12)return
    ptr.moved=true
    if(ptr.pan){o.panX=ptr.left+dx;o.panY=ptr.top+dy}
    else{o.yaw=ptr.yaw-.007*dx;o.pitch=clamp(ptr.pitch+.007*dy,-1.555,1.555)}
    schedule()
  }
  overlay.onpointerup=e=>{
    if(ptr?.id!==e.pointerId)return
    const moved=ptr.moved
    ptr=null
    overlay.releasePointerCapture(e.pointerId)
    if(!moved){
      const b=overlay.getBoundingClientRect()
      choose(e.clientX-b.left,e.clientY-b.top)
    }
  }
  overlay.onlostpointercapture=overlay.onpointercancel=()=>{ptr=null}
  overlay.onkeydown=e=>{
    if(e.key==='+'||e.key==='=')zoom(1.3)
    else if(e.key==='-')zoom(1/1.3)
    else if(e.key==='0')fit()
    else if(e.key.startsWith('Arrow')){
      const x=Number(e.key==='ArrowLeft')-Number(e.key==='ArrowRight')
      const y=Number(e.key==='ArrowDown')-Number(e.key==='ArrowUp')
      if(e.shiftKey){o.panX-=x*22;o.panY+=y*22}
      else{o.yaw+=.12*x;o.pitch=clamp(o.pitch+.12*y,-1.555,1.555)}
      schedule()
    }else return
    e.preventDefault()
  }
  const observer=new ResizeObserver(()=>{if(cam?.w!==film.clientWidth||cam?.h!==film.clientHeight)schedule()})
  observer.observe(film)
  draw()
  return {
    tick(t,frameMs){
      if(destroyed)return
      now=clamp(t,0,tr.duration)
      const tail=clamp(frameMs||22,2,130)
      if(!replay&&(now!==previous||tail!==persist)){persist=tail;annotate();previous=now}
    },
    destroy(){
      destroyed=true;stopReplay();observer.disconnect();cancelAnimationFrame(busy)
      $('gl').removeEventListener('webglcontextlost',fallback)
      gl?.destroy()
      root.remove()
    }
  }
}

