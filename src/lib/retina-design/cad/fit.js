// A separate alignment stress test. It does not feed the parallel-layer field solver.
import {sites} from './parts.js'

const rad=Math.PI/180
const round=(x,p=2)=>String(+x.toFixed(p)).replace('-','−')
const count=x=>x.toLocaleString('en-US')
export function clearance(s,d,D,angle,azimuth,bias=0,xy=sites(s,d)){
  const height=d.h?d.h+bias:0
  const t=Math.tan(angle*rad),cs=azimuth===90?0:Math.cos(azimuth*rad),sn=Math.sin(azimuth*rad)
  const span=s.width*.5*(Math.abs(cs)+Math.abs(sn))
  const out=new Float64Array(xy.length*4)
  let nearest=Infinity,n=0,hit=0,extra=0,nearIndex=0
  const low=Math.min(...s.gaps),high=Math.max(...s.gaps)
  for(const [x,y] of xy){
    const a=x*cs+y*sn
    if(a<nearest){nearest=a;nearIndex=n}
    const local=D+t*a
    // Tilt falls monotonically across a disk. Test its low rim and the ring's.
    const tip=local-height-Math.abs(t)*d.r
    const ring=local-Math.abs(t)*d.outer
    const outside=local<low-1e-8||local>high+1e-8
    const intersection=tip<=0||ring<=0
    if(intersection)hit++
    if(outside)extra++
    out[n*4]=local
    out[n*4+1]=tip
    out[n*4+2]=ring
    out[n*4+3]=(intersection?2:outside?1:0)
    n++
  }
  const limit=Math.min((D-height)/(d.r-nearest),D/(d.outer-nearest))
  const first=Math.max(0,Math.atan(limit)/rad)
  return {xy,out,n,height,hit,extra,nearest,nearIndex,t,cs,sn,span,first,
    closest:Math.min(out[nearIndex*4+1],out[nearIndex*4+2])}
}

export function fitStudy(box,spec){
  const s=spec
  box.innerHTML=`
    <summary>What if the two surfaces tilt?<span></span></summary>
    <div class="rc-fitgrid">
      <div class="rc-map">
        <canvas role="img" aria-label="Geometric clearance at every contact with a section through the tilted plane"></canvas>
        <div class="rc-mapkey">
          <span><i></i>Within spacing range</span>
          <span><i></i>Outside spacing range</span>
          <span><i></i>Plane intersection</span>
        </div>
      </div>
      <div class="rc-fitcontrols">
        <div class="rc-fitintro">Tilt the inner nuclear boundary over a rigid die. Its center stays fixed. Only this drawing and the clearance calculation change.</div>
        <label>Relative tilt <output></output><input aria-label="Relative tilt, degrees" type="range" min="0" max="2" step="0.01" value=".5"></label>
        <label>Direction <output></output><input aria-label="Direction, degrees from x" type="range" min="0" max="90" step="1" value="45"></label>
        <label>Height error <output></output><input aria-label="Uniform error in pillar height, micrometres" type="range" min="-2" max="2" step=".1" value="0"></label>
        <div class="rc-fitresults" aria-live="polite"></div>
        <div class="rc-fitbuttons"><button type="button" data-fittask="level">Level surfaces</button><button type="button" data-fittask="csv">Site CSV ↓</button></div>
      </div>
    </div>
    <div class="rc-fittext">
      <div><i>Geometry.</i> At layout coordinate (x, y), the layer height equals D + (x cos φ + y sin φ) tan θ. D is the central spacing, φ the direction of increasing separation and θ the tilt. For the lowest point on the active face, subtract the actual pillar height and the disk radius times tan θ. Compare with the outer rim of the return.</div>
      <div><i>Reading the map.</i> Red takes priority when a contact touches or crosses the plane. Amber marks remaining sites whose center spacing falls outside ${Math.min(...s.gaps)}–${Math.max(...s.gaps)} µm. The electrical study evaluates just four parallel spacings. This calculation omits tissue deformation, curvature, pressure and contact at the inactive border.</div>
      <div><i>Why test this?</i> A <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC9684097/" target="_blank" rel="noopener noreferrer">human PRIMA imaging study</a> reported an average spacing of 45 ± 5 µm at three months and no significant inner–outer sector difference. Tilt and height errors here are hypothetical. Measure the three-dimensional separation before estimating fields for a particular interface.</div>
    </div>`
  const canvas=box.querySelector('canvas'),cx=canvas.getContext('2d')
  const sliders=[...box.querySelectorAll('input')],outputs=box.querySelectorAll('output')
  const m=box.querySelector('.rc-fitresults')
  const summary=box.querySelector('summary span')
  let d,D,xy,k,alive=true
  const frame=(x,y,w,h,color)=>{cx.fillStyle=color;cx.fillRect(x,y,w,h)}
  function draw(){
    if(!box.open||!k||!cx||!alive)return
    const rect=canvas.getBoundingClientRect(), w=rect.width, h=rect.height
    if(!w||!h)return
    const dp=Math.min(2,window.devicePixelRatio||1)
    canvas.width=Math.round(w*dp);canvas.height=Math.round(h*dp)
    cx.setTransform(dp,0,0,dp,0,0)
    const font=getComputedStyle(canvas).fontFamily
    const fg='#e8f0ec',muted='#a8bfc9',teal='#60c6bb',amber='#f1bb72',red='#f06a56'
    const label=(x,y,str,c=fg,align='left',size=12)=>{
      cx.fillStyle=c;cx.font=size+'px '+font;cx.textAlign=align;cx.textBaseline='middle'
      cx.fillText(str,x,y)
    }
    const line=(x1,y1,x2,y2,c,width=1)=>{
      cx.strokeStyle=c;cx.lineWidth=width;cx.beginPath();cx.moveTo(x1,y1);cx.lineTo(x2,y2);cx.stroke()
    }
    const compact=w<635
    const side=compact?Math.min(w-40,h-240):Math.min(w*.455-24,h-115)
    const tx=compact?w/2:side*.5+22
    const ty=compact?side*.5+40:h/2-8
    const S=side/s.width
    label(15,21,d.id+'  /  '+count(k.n)+' sites')
    label(w-15,21,'D = '+D+' µm',fg,'right')
    frame(tx-side*.5,ty-side*.5,side,side,'#173343')
    cx.strokeStyle='#b5c9d199';cx.strokeRect(tx-side*.5,ty-side*.5,side,side)
    const r=d.pitch*S*.413
    for(let i=0;i<k.n;i++){
      const [x,y]=xy[i],q=k.out[i*4+3]
      cx.fillStyle=q===2?red:q===1?amber:teal
      cx.beginPath();cx.arc(tx+x*S,ty-y*S,r,0,2*Math.PI);cx.fill()
    }
    const len=side*.32,ex=tx+k.cs*len,ey=ty-k.sn*len
    for(const [col,th] of [['#091d30',3.4],[fg,1.4]]){
      line(tx-k.cs*len,ty+k.sn*len,ex,ey,col,th)
      for(const sign of [-1,1])line(ex,ey,ex-8*k.cs+4*sign*k.sn,ey+8*k.sn+4*sign*k.cs,col,th)
    }
    label(tx,ty+side*.5+20,'Arrow points up the slope',muted,'center',11)
    const l=compact?19:side+65, right=w-20, cy=compact?ty+side*.5+49:ty-side*.5
    const height=compact?h-cy-37:side
    const mid=(l+right)/2
    const hi=Math.max(79,D+k.t*k.span+12),lo=Math.min(-20,D-k.t*k.span-5)
    const Y=z=>cy+18+(hi-z)*(height-22)/(hi-lo)
    const X=x=>mid+(right-l)*x/(k.span*2)
    const rise=k.height, drop=k.t*k.span
    const upper=Y(D+drop),lower=Y(D-drop)
    const end=-k.nearest+(rise?d.r:d.outer)
    label(l,cy,'Contact envelope',fg,'left',11)
    label(right,cy,round(k.t*2*k.span,1)+' µm rise',muted,'right',11)
    frame(l,Y(0),right-l,Y(-16)-Y(0),'#345570')
    // Section through the support envelope. The plan shows the actual discrete sites.
    if(rise>0){
      frame(X(-end),Y(rise),X(end)-X(-end),Y(0)-Y(rise),'#d2a56134')
      const jump=Math.max(5,(right-l)*d.pitch/(k.span*2))
      for(let x=X(-end)+1;x<X(end)-1;x+=jump){
        frame(x,Y(rise),Math.min(3,jump*.39),Y(0)-Y(rise),'#e8b4649c')
      }
    }
    line(l,Y(0),right,Y(0),fg)
    cx.beginPath();cx.moveTo(l,lower);cx.lineTo(right,upper)
    cx.lineTo(right,cy+17);cx.lineTo(l,cy+17);cx.fillStyle='#5ed3bc32';cx.fill()
    line(l,lower,right,upper,teal,2)
    line(X(-end),Y(rise),X(end),Y(rise),amber,2)
    const gapEnd=k.t>0?(rise-D)/k.t:rise>=D?end:-end
    if(gapEnd>-end){
      const u=Math.min(end,gapEnd)
      cx.beginPath()
      cx.moveTo(X(-end),Y(rise));cx.lineTo(X(u),Y(rise))
      cx.lineTo(X(u),Y(D+k.t*u));cx.lineTo(X(-end),Y(D-k.t*end));cx.closePath()
      cx.fillStyle='#f06a56b0';cx.fill()
      line(X(-end),Y(rise),X(u),Y(rise),red,2.5)
    }
    const tipX=X(-end), tipY=Y(D-k.t*end)
    line(tipX,tipY,tipX,Y(rise),k.closest<=0?red:fg,2)
    const hx=(l+right)*.5
    cx.setLineDash([3,3]);line(hx,Y(0),hx,Y(D),fg,1)
    cx.setLineDash([])
    for(const yy of [Y(0),Y(D)])line(hx-4,yy,hx+4,yy,fg,1)
    const text=D+' µm'
    const labelAt=(Y(0)+Y(D))*.5
    frame(hx+5,labelAt-8,47,16,'#081b27e3')
    label(hx+10,labelAt,text,fg,'left',11)
    label(right-5,upper-9,'INL',teal,'right',11)
    label(l,cy+height+16,'Vertical scale enlarged',muted,'left',11)
    label(right,cy+height+16,rise?'Tip plane':'Disk plane',amber,'right',11)
  }
  function update(){
    if(!d)return
    const [angle,az,bias]=sliders.map(t=>+t.value)
    outputs[0].textContent=angle.toFixed(2)+'°'
    outputs[1].textContent=az+'°'
    outputs[2].textContent=round(bias,1)+' µm'
    summary.textContent=d.id+'   /   '+D+' µm'
    sliders[2].parentElement.hidden=!d.h
    if(!box.open)return
    k=clearance(s,d,D,angle,az,bias,xy)
    const pairs=[
      ['Closest clearance',round(k.closest)+' µm'],
      ['First contact at',round(k.first,3)+'°'],
      ['Plane intersections',count(k.hit)+' of '+count(k.n)],
      ['Centers outside range',count(k.extra)+' of '+count(k.n)]]
    m.innerHTML=pairs.map(([l,v],i)=>`<div ${k.hit&&[0,2].includes(i)?'class="rc-intersects"':''}><span>${l}</span><b>${v}</b></div>`).join('')
    draw()
  }
  function exportCSV(){
    const lines=['design,pitch_um,D_um,tilt_deg,azimuth_deg,height_um,x_um,y_um,center_spacing_um,disk_low_um,ring_low_um,intersection,spacing_outside_range']
    const fields=[d.id,d.pitch,D,sliders[0].value,sliders[1].value,k.height]
    for(let j=0;j<k.n;j++){
      const [local,tip,ring]=k.out.subarray(j*4,j*4+3)
      lines.push([...fields,...xy[j].map(v=>v.toFixed(6)),local.toFixed(6),tip.toFixed(6),ring.toFixed(6),
        +(tip<=0||ring<=0),+(local<Math.min(...s.gaps)-1e-8||local>Math.max(...s.gaps)+1e-8)].join(','))
    }
    const a=document.createElement('a')
    a.download='Alignment-'+d.id+'-'+D+'um-'+sliders[0].value+'deg.csv'
    a.href=URL.createObjectURL(new Blob([lines.join('\n')+'\n'],{type:'text/csv;charset=utf-8'}))
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  const ro=new ResizeObserver(draw);ro.observe(canvas)
  for(const t of sliders)t.oninput=update
  box.ontoggle=update
  box.querySelector('[data-fittask="level"]').onclick=()=>{
    sliders[0].value='0';sliders[2].value='0';update()
  }
  box.querySelector('[data-fittask="csv"]').onclick=exportCSV
  return {sync(design,gap){
    if(d===design&&D===gap)return
    if(d!==design)xy=sites(s,design)
    d=design;D=gap;update()
  },destroy(){alive=false;ro.disconnect()}}
}
