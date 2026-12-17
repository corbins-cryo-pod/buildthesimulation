// Four linked instruments. Each reads the same trial object and active interval
// as the large plate. Coordinates refer to retinal input positions, not somas.
const chartNames={input:'Image & retina',spikes:'ON & OFF',volts:'Membrane voltage',raster:'Axon raster',field:'Probe potential',tips:'Axon section',geometry:'Cell close-up',drive:'Receptor drive',difference:'Signed output'}
const where={input:'Images',spikes:'Spikes',volts:'Signals',raster:'Axons',field:'Field',tips:'Axons',geometry:'Tissue',drive:'Mosaic',difference:'LGN'}
const gold='#ffb769',cyan='#83ddff',white='#f5f2df',grey='#a8bfc4',pale='#274853',aqua='#6ee9cf'
function latest(a,t) {
 let lo=0,hi=a.length
 while(lo<hi){const i=(lo+hi)>>1;if(a[i]<=t)lo=i+1;else hi=i}
 return lo
}
export function monitors(root,H) {
 const grid=document.createElement('div');grid.id='monitors'
 root.querySelector('main').append(grid)
 const layout=['input','spikes','volts','raster','geometry','tips','drive','difference','field']
 let expanded=false,previous=null,lastCamera=''
 const panels=layout.map((k,j)=>{
  const div=document.createElement('div')
  div.className='vl-monitor'
  div.innerHTML='<div class="barline"><select aria-label="Chart '+(j+1)+'">'+Object.entries(chartNames).map(([a,b])=>'<option value="'+a+'">'+b+' ▾</option>').join('')+'</select><button aria-label="Open chart" title="Open full view">↗</button></div><div class="plot"><canvas></canvas></div>'
  grid.append(div)
  const menu=div.querySelector('select'),can=div.querySelector('canvas')
  menu.value=k
  const q={div,menu,can,g:can.getContext('2d',{willReadFrequently:true}),hit:[],dirty:true}
  div.querySelector('button').onclick=()=>H.go(where[menu.value])
  menu.onchange=()=>{q.dirty=true;if(menu.value==='field')H.probe();refresh=true}
  can.onclick=e=>{
    for(const [x,y,w,h,f] of q.hit)if(e.offsetX>=x&&e.offsetX<=x+w&&e.offsetY>=y&&e.offsetY<=y+h)return f(e.offsetX-x,e.offsetY-y)
    H.go(where[menu.value])
  }
  new ResizeObserver(()=>{q.dirty=true;refresh=true}).observe(can)
  return q
 })
 const {z,axons}=H
 const C=z.C, tips=z.G.map(i=>[i,...axons[i].tip.slice(1,3)])
 let refresh=true,lastTime=-1,lastId=-1,lastAx=-1,lastData,lastDraw=0
 function paint(panel,t,data,id,ax) {
  const {can,g,menu}=panel
  const type=menu.value,w=can.clientWidth,h=can.clientHeight
  if(w<10||h<10)return
  const d=Math.min(2,devicePixelRatio||1)
  if(panel.dirty){can.width=Math.round(w*d);can.height=Math.round(h*d);g.setTransform(d,0,0,d,0,0);panel.dirty=false;panel.base=null}
  g.clearRect(0,0,w,h)
  panel.hit=[]
  const label=(x,y,str,col=grey,a='left',k=10)=>{g.font=k+'px Mono,monospace';g.fillStyle=col;g.textAlign=a;g.textBaseline='middle';g.fillText(str,x,y)}
  const line=(x,y,X,Y,color=pale,wd=1)=>{g.strokeStyle=color;g.lineWidth=wd;g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()}
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  const mark=(x,y)=>{g.beginPath();g.arc(x,y,4,0,7);g.strokeStyle=white;g.lineWidth=1;g.stroke()}
  const n=C.length,f=Math.round(t/4),m=f*n,small=w<245
  const pointer=(x0,tw)=>line(x0+t*tw/1200,1,x0+t*tw/1200,h-14,white,1)
  const makeBase=(fn)=>{
    if(!panel.base||panel.data!==data||panel.prevType!==type||panel.key!==ax){
     const temp=document.createElement('canvas');temp.width=can.width;temp.height=can.height
     const c=temp.getContext('2d',{willReadFrequently:true});c.scale(d,d);fn(c)
     panel.base=temp;panel.data=data;panel.prevType=type;panel.key=ax
    }
    g.drawImage(panel.base,0,0,w,h)
  }
  if(['input','spikes','drive','difference'].includes(type)){
    const pair=type==='spikes'||type==='input'
    const s=Math.min((w/(pair?2:1)-9)/270,(h-18)/160),tw=s*270,th=s*160
    for(let k=0;k<(pair?2:1);k++){
      let x=w*(pair?(k?.75:.25):.5),y=(h-17)/2
      const x0=x-tw*.5,y0=y-th*.5,inv=(type==='input'&&k===1)||type==='drive',sign=inv?-1:1
      g.fillStyle='#0f262f';g.fillRect(x0,y0,tw,th)
      if(type==='input'&&k===0)g.drawImage(H.image(),x0,y0,tw,th)
      else if(inv){
       for(const i of z.P){
        const c=C[i],v=Math.min(1,Math.max(.12,.50+.55*data.light[m+i]))
        g.globalAlpha=v;dot(x-c.x*s,y-c.y*s,Math.max(.52,c.innerD*s*.47),c.type==='rod'?'#98c5d5':gold)
       }
      }else{
       for(const [j,on,off] of z.pairs){
        const c=C[j],a=data.spikes[k?off:on],nn=latest(a,t),v=nn?t-a[nn-1]:Infinity
        const score=type==='difference'?latest(data.spikes[on],t)-latest(data.spikes[off],t):nn
        g.globalAlpha=score?Math.min(1,.15+.56*Math.sqrt(Math.abs(score)/20)+.5*Math.exp(-v/40)): .28
        dot(x+c.x*s,y+c.y*s,Math.max(.62,3*s),!score?pale:score<0||k?gold:cyan)
       }
      }
      g.globalAlpha=1
      mark(x+sign*C[id].x*s,y+sign*C[id].y*s)
      const msg=type==='input'?(k?'Retina':'Source'):type==='spikes'?(k?'OFF':'ON'):inv?'Light contrast':'ON − OFF counts'
      label(x,h-9,msg,k&&type==='spikes'?gold:grey,'center')
      panel.hit.push([x0,y0,tw,th,(u,v)=>{
        const X=(u/s-135)*sign,Y=(v/s-80)*sign
        let best=Infinity,r
        for(const entry of z.pairs){
         const p=C[entry[0]],dd=(p.x-X)**2+(p.y-Y)**2
         if(dd<best){r=entry;best=dd}
        }
        H.choose(r[0],r[type==='spikes'&&k?2:1])
      }])
    }
  }else if(type==='volts'){
    const r=H.route(),ids=[id,r[r.length-2],ax],labelW=small?37:72,ww=w-labelW-10,rh=(h-14)/3
    for(const [i,j]of ids.entries()){
      const col=[gold,aqua,cyan][i],y=2+i*rh
      let low=Infinity,high=-Infinity
      for(let a=0;a<=300;a++){const v=data.voltages[a*n+j];low=Math.min(low,v);high=Math.max(high,v)}
      const scale=v=>y+rh-5-(rh-8)*(v-low)/Math.max(.1,high-low)
      label(5,y+rh/2,small?'#'+j:'#'+j+' '+data.voltages[m+j].toFixed(0),col,'left',small?8:10)
      line(labelW,y+rh-2,w-9,y+rh-2)
      g.strokeStyle=col;g.beginPath()
      for(let a=0;a<=300;a++)g.lineTo(labelW+ww*a/300,scale(data.voltages[a*n+j]))
      g.stroke()
      for(let v of data.spikes[j])line(labelW+ww*v/1200,y,labelW+ww*v/1200,y+4,col)
      dot(labelW+ww*f/300,scale(data.voltages[m+j]),2.3,white)
    }
    pointer(labelW,ww);label(w/2,h-7,small?'mV · own scales':'mV · independent scales',grey,'center')
    panel.hit.push([labelW,0,ww,h,x=>H.seek(1200*x/ww)])
  }else if(type==='raster'){
    const list=H.rows(),tw=w-18,th=h-18
    makeBase(c=>{for(let j=0;j<list.length;j++){
      const i=list[j];c.fillStyle=C[i].type.startsWith('on')?cyan:gold
      for(const sp of data.spikes[i])c.fillRect(9+tw*sp/1200,2+th*j/list.length,1,.68)
    }})
    pointer(9,tw)
    label(9,h-8,small?'0 ms':'0 ms · '+data.stats.spikeCount.toLocaleString()+' spikes')
    label(w-9,h-8,'1,200',grey,'right')
    panel.hit.push([9,2,tw,th,(x,y)=>{H.seek(x*1200/tw);H.choose(list[Math.min(list.length-1,Math.floor(y/th*list.length))])}])
  }else if(type==='field'){
    const r=H.getProbe()
    if(!r){label(8,32,'Computing probe…');return}
    const a=r.potential,max=Math.max(.01,...a.map(Math.abs))
    line(9,h*.42,w-9,h*.42);g.strokeStyle=aqua;g.beginPath()
    for(let j=0;j<a.length;j++)g.lineTo(9+(w-18)*j/300,h*(.42-.36*a[j]/max))
    g.stroke();pointer(9,w-18);label(w*.5,h-10,'Δφ  '+a[f].toFixed(3)+' µV',grey,'center')
    panel.hit.push([9,0,w-18,h,x=>H.seek(x*1200/(w-18))])
  }else if(type==='tips'){
    const hit=[]
    for(const [i,v,z]of tips){
     const x=9+(v+110)*(w-18)/225, y=3+(h-21)*z/10
     const a=data.spikes[i],j=latest(a,t)
     dot(x,y,1,j&&t-a[j-1]<45?(C[i].type.startsWith('on')?cyan:gold):pale)
     if(i===ax)mark(x,y);hit.push([x,y,i])
    }
    panel.hit.push([0,0,w,h,(x,y)=>{
      let best=Infinity,id
      for(let [a,b,i]of hit){const r=(a-x)**2+(b-y)**2;if(r<best){best=r;id=i}}
      if(id!=null)H.choose(id)
    }])
    label(w/2,h-8,small?'Local cut':'Retinal cut · depth enlarged',grey,'center')
  }else{
    const {canvas,scale}=H.camera()
    if(canvas.width&&canvas.height){
     const c=C[id],r=H.camera().project([c.sx??c.x,c.sy??c.y,c.z]),span=Math.max(8,scale*44)
     g.drawImage(canvas,r[0]-span*w/h/2,r[1]-span/2,span*w/h,span,0,0,w,h)
     label(8,h-8,'#'+id+' · 44 µm')
    }
  }
 }
 function frame(now){
   if(!H.enabled())return
   const t=H.time(),data=H.trial(),id=H.id(),ax=H.gid()
   const shown=expanded?panels:panels.slice(0,4),camera=H.camera()?.key
   if(!data||(!refresh&&lastTime===t&&lastId===id&&lastAx===ax&&data===lastData&&(!shown.some(p=>p.menu.value==='geometry')||camera===lastCamera)))return
   if(now-lastDraw<45)return
   lastCamera=camera;for(const p of shown)paint(p,t,data,id,ax)
   lastDraw=now;lastTime=t;lastId=id;lastAx=ax;lastData=data;refresh=false
 }
 function toggle(){
   expanded=!expanded
   if(expanded)previous=panels.map(p=>p.menu.value)
   panels.forEach((p,i)=>{p.menu.value=expanded?layout[i]:previous[i];p.dirty=true})
   root.host.classList.toggle('plates',expanded)
   if(expanded)H.probe()
   refresh=true
 }
 return {frame,toggle,get expanded(){return expanded},reset(){refresh=true},needField:()=>expanded||panels.slice(0,4).some(p=>p.menu.value==='field')}
}
