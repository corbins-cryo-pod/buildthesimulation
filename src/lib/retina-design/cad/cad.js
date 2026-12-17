// Three dimensional geometry study. All meshes use one micrometre per world unit.
import * as THREE from 'three'
import {construct, bottom, front} from './parts.js'
import {drawing, metrics} from './drawing.js'
import {fitStudy} from './fit.js'

const MODES={die:'Whole die',pixels:'Pixels',plan:'Plan',section:'Cutaway',retina:'Retina'}
const DEFAULT={die:[-.29,.76],pixels:[.34,.56],plan:[0,Math.PI/2],section:[-.31,.23],retina:[0,0]}
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const fmt=(n,dp=2)=>String(Number(n.toFixed(dp)))
const sq=n=>fmt(n,1)+' µm²'
const pos=([x,y,z])=>new THREE.Vector3(x,z,-y)
const marks=['','#565968','#acb9c2','#3892a7','#dba142','#426b73','#618097','#7fbeb6']
const fg='#f5f3e7', ice='#a4deda', gold='#ffcf8a'
const labels=['','Active face','Local return','Optical window','Insulated gold','Isolation','Silicon','Inner retina']

function note(i,s,d,m,D){
  return [
    'Select a material or tap the model to inspect a feature.',
    `The ${sq(m.ar)} disk carries current through a sputtered iridium oxide film (SIROF). Its face is ${d.h?d.h+' µm above':'level with'} the return.`,
    `A ${fmt(d.outer-d.inner)} µm wide SIROF ring closes this pixel’s circuit. Its outer edge is ${fmt(m.land,3)} µm from the nominal top trench.`,
    `The ${s.wavelength} nm model collects light on ${sq(m.aperture)} between radii ${fmt(d.r+s.guard)} and ${fmt(d.inner-s.guard)} µm. The shunt route is omitted.`,
    `Gold conducts to the tip. The model assumes an insulating titanium dioxide side coating. The shaft aspect ratio is ${fmt(d.h/(2*d.r))} to one.`,
    'A proposed oxide liner separates each silicon diode from the trench fill. The top trench opening is 1.7 µm. The surface dielectric protects the diode.',
    `A ${s.thickness} µm silicon diode uses a central p⁺ contact, an n⁺ pickup at the edge and a floating rear mirror. The ${fmt(d.shunt,1)} kΩ shunt still needs routing.`,
    `The inner nuclear layer starts ${D} µm above the return, leaving ${fmt(D-d.h)} µm above the active face. Layer depths follow the model. Cell shapes are illustrative.`
  ][i]
}

export function mount(el,spec,selectId='S28'){
  const s=spec
  let d=s.designs.find(q=>q.id===selectId)||s.designs[0],m=metrics(s,d),D=s.gap
  const abort=new AbortController()
  const on=(a,t,f,o)=>a.addEventListener(t,f,{...o,signal:abort.signal})
  const emit=(name,detail)=>el.dispatchEvent(new CustomEvent(name,{detail,bubbles:true}))
  const $=sel=>el.querySelector(sel)
  const all=sel=>Array.from(el.querySelectorAll(sel))
  const pressed=(button,b)=>button.setAttribute('aria-pressed',String(b))
  const choose=(name,values,what)=>values.map(([id,label])=>`<button type="button" data-${name}="${id}" aria-pressed="${id===what}">${label}</button>`).join('')
  el.innerHTML=`<div class="rc-module">
  <div class="rc-bar">
    <div class="rc-modes" role="group" aria-label="View of the implant">${choose('mode',Object.entries(MODES),'pixels')}</div>
    <div class="rc-options"><button type="button" data-tool="labels" aria-pressed="true">Labels</button><button type="button" data-tool="measure" aria-pressed="false">Measure</button><button type="button" data-tool="svg" title="Save dimensioned plan and section">Drawing ↓</button></div>
  </div>
  <div class="rc-desk">
    <div class="rc-work">
      <div class="rc-stage">
        <canvas class="rc-solid" aria-hidden="true"></canvas>
        <canvas class="rc-glass" tabindex="0" role="img" aria-label="Interactive implant. Drag to rotate. Shift and drag to pan. Plus or minus to zoom. Arrow keys turn. Home resets."></canvas>
        <div class="rc-stamp" aria-hidden="true"></div>
        <div class="rc-nav">
          <button type="button" class="rc-expose" data-tool="expose" aria-pressed="false" hidden>Separate layers</button>
          <button type="button" data-tool="minus" aria-label="Zoom out">−</button>
          <button type="button" data-tool="plus" aria-label="Zoom in">+</button>
          <button type="button" data-tool="fit" aria-label="Reset view">Fit</button>
        </div>
        <div class="rc-meter" hidden aria-live="polite"></div>
      </div>
      <div class="rc-drawing" hidden></div>
      <div class="rc-help"><span>Drag to orbit · Shift-drag to pan · Pinch or ± to zoom</span>
        <label><input type="checkbox" data-scale> Keep scale when switching designs</label>
      </div>
    </div>
    <div class="rc-sidebar">
      <div class="rc-main">
        <div class="rc-heading">
          <select data-model aria-label="Implant geometry">${s.designs.map(v=>`<option value="${v.id}">${v.id}</option>`).join('')}</select>
          <i></i>
        </div>
        <dl class="rc-facts"></dl>
        <div class="rc-clearance">
          <label>Return to inner nuclear layer</label>
          <div class="rc-gaps" role="group" aria-label="Return to inner nuclear layer in micrometres">${choose('space',s.gaps.map(v=>[v,v+' µm']),D)}</div>
          <div class="rc-gapnote"></div>
        </div>
      </div>
      <div class="rc-more">
        <div class="rc-legend" role="group" aria-label="Highlight a part">${choose('part',labels.map((q,i)=>[i,`<span style="background:${marks[i]}"></span>${q}`]).slice(1),0)}</div>
        <div class="rc-note" aria-live="polite"></div>
      </div>
    </div>
  </div>
  <div class="rc-foot">Face dimensions follow the electrical model. Colors identify materials. Thin films and dopants are illustrative. The section omits shunt routing, vias and edge seals. Retinal cells show the arrangement of layers.</div>
  <details class="rc-tilt"></details>
  </div>`
  const fitTest=fitStudy($('.rc-tilt'),s)

  const stage=$('.rc-stage'),glass=$('.rc-glass'),solid=$('.rc-solid'),ctx=glass.getContext('2d')
  const notes=$('.rc-note'),model=$('[data-model]'),lock=$('[data-scale]'),expose=$('.rc-expose')
  const meter=$('.rc-meter'),stamp=$('.rc-stamp')
  const option=name=>$('[data-tool="'+name+'"]')
  const ray=new THREE.Raycaster(), cam=new THREE.OrthographicCamera(-1,1,1,-1,.1,20000)
  const up=new THREE.Vector3(),right=new THREE.Vector3(),look=new THREE.Vector3()
  let mode='pixels', exploded=false, close=false, showLabels=true, measuring=false,selected=0
  let yaw=0,pitch=0,offsetX=0,offsetY=0,zoom=1,base=1
  let center=new THREE.Vector3(), w=0,h=0,dpr=1,points=[],mono='monospace'
  let kit=null,renderer=null,drawID=0,fit=true,alive=true,flat=false,active=false
  let previousW=0,previousH=0
  const pointers=new Map()
  const current=()=>mode==='section'?exploded:mode==='retina'&&close
  const prompt=()=>{
    meter.hidden=!measuring
    glass.classList.toggle('rc-sampling',measuring)
    pressed(option('measure'),measuring)
    if(!measuring)return
    meter.textContent=points.length===2?`${fmt(points[0].distanceTo(points[1]),2)} µm  ·  Tap to restart`:
      points.length?'Pick the second point':'Pick two surfaces to measure 3D distance'
  }
  function inspect(i){
    if(i===4&&!d.h||i===7&&mode!=='retina')i=0
    selected=i
    for(const a of all('[data-part]')){
      const num=+a.dataset.part
      a.hidden=(num===4&&!d.h)||(num===7&&mode!=='retina')
      pressed(a,num===i)
    }
    notes.textContent=note(i,s,d,m,D)
    if(kit)kit.uniforms.selected.value=i
    schedule()
  }
  function sidebar(){
    fitTest.sync(d,D)
    model.value=d.id
    $('.rc-heading i').textContent=d.h?'Raised electrode':'Planar electrode'
    const lines=[['Sites on die',m.N.toLocaleString('en-US')],['Pitch',d.pitch+' µm'],['Disk diameter',fmt(2*d.r)+' µm'],
      ['Ring radii',fmt(d.inner)+' / '+fmt(d.outer)+' µm'],['Rise',d.h+' µm'],['Window per tile',fmt(m.fill,1)+'%']]
    $('.rc-facts').innerHTML=lines.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')
    for(const a of all('[data-mode]'))pressed(a,a.dataset.mode===mode)
    for(const a of all('[data-space]'))pressed(a,+a.dataset.space===D)
    $('.rc-gapnote').innerHTML=`<span>Clearance at tip</span><b>${fmt(D-d.h)} µm</b>`
    expose.hidden=!['section','retina'].includes(mode)
    pressed(expose,current())
    expose.textContent=mode==='section'?exploded?'Assemble':'Separate layers':close?'All layers':'Tip detail'
    const tags={
      die:'2 mm square die',pixels:'19-site detail',plan:'Top view',
      section:exploded?'Separated films':'Central cut',retina:close?'Tip clearance':'Layer depths'
    }
    stamp.textContent=d.id+'   /   '+tags[mode]
    if(flat){
      $('.rc-drawing').innerHTML=drawing(s,d,D)
      notes.textContent='The 2D plan and section use the selected design. Download the drawing to enlarge.'
    }else inspect(selected)
    prompt()
  }
  function fallback(){
    flat=true
    if(drawID)cancelAnimationFrame(drawID)
    kit?.dispose();kit=null
    renderer?.dispose();renderer=null
    $('.rc-module').classList.add('rc-flat')
    $('.rc-drawing').hidden=false
    sidebar()
  }
  function basis(){
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),t=Math.sin(pitch)
    right.set(a,0,-b);up.set(-b*t,c,-a*t);look.set(b*c,t,a*c)
  }
  function flatten(q){
    const v=q.isVector3?q:pos(q)
    return [v.dot(right),v.dot(up)]
  }
  function framing(){
    if(!kit||!w||!h)return
    const xy=kit.hull.map(flatten)
    const x=xy.map(a=>a[0]),y=xy.map(a=>a[1])
    const X=[Math.min(...x),Math.max(...x)],Y=[Math.min(...y),Math.max(...y)]
    const compact=w<560
    const gutters=(mode==='retina'||mode==='section')?(compact?70:255):(compact?28:105)
    base=Math.min(Math.max(w*.55,w-gutters)/(X[1]-X[0]),(h-(compact?96:102))/(Y[1]-Y[0]))
    const centerX=(X[1]+X[0])*.5,centerY=(Y[1]+Y[0])*.5
    center.copy(right).multiplyScalar(centerX).addScaledVector(up,centerY)
    // Preserve a natural orbit center also in plan view.
    let zmin=Infinity,zmax=-Infinity
    for(const pt of kit.hull){
      const z=pos(pt).dot(look);zmin=Math.min(zmin,z);zmax=Math.max(zmax,z)
    }
    center.addScaledVector(look,(zmin+zmax)*.5)
    fit=false
  }
  const project=q=>{
    const [x,y]=flatten(q),ppu=base*zoom
    return [w*.5+offsetX+(x-center.dot(right))*ppu,h*.5+offsetY-(y-center.dot(up))*ppu]
  }
  function reset(){
    ;[yaw,pitch]=DEFAULT[mode]
    if(mode==='section'&&!d.h)pitch=.32
    offsetX=0;offsetY=0;zoom=1;fit=true
    points=[];prompt();schedule()
  }
  function rebuild(keep=false){
    points=[]
    if(active&&!flat){
      const oldScale=base*zoom
      kit?.dispose()
      kit=construct(s,d,mode,D,current())
      if(keep&&w&&h&&!fit){
        basis();framing();zoom=clamp(oldScale/base,.3,80)
      }else reset()
    }else reset()
    sidebar()
    schedule()
  }
  function view(viewName){
    mode=viewName;selected=0
    if(measuring)exploded=false
    rebuild()
  }
  function select(id){
    const next=s.designs.find(a=>a.id===id)
    if(next&&next!==d){d=next;m=metrics(s,d);rebuild(lock.checked)}
  }
  function gap(v){
    if(!s.gaps.includes(+v)||D===+v)return
    D=+v
    if(mode==='retina')rebuild(lock.checked)
    else sidebar()
  }
  function size(){
    const r=stage.getBoundingClientRect()
    if(!r.width||!r.height)return
    const dp=Math.min(2,window.devicePixelRatio||1)
    if(r.width===w&&r.height===h&&dp===dpr)return
    previousW=w;previousH=h
    w=r.width;h=r.height;dpr=dp
    if(previousW&&previousH){
      offsetX*=w/previousW;offsetY*=h/previousH
    }
    glass.width=Math.round(w*dpr);glass.height=Math.round(h*dpr)
    renderer?.setPixelRatio(dpr)
    renderer?.setSize(w,h,false)
    mono=getComputedStyle(stamp).fontFamily
    fit=true
    schedule()
  }
  function schedule(){
    if(drawID||!active||flat||!alive)return
    drawID=requestAnimationFrame(render)
  }
  function render(){
    drawID=0
    if(!renderer||!kit||!w||!h||flat)return
    basis()
    if(fit)framing()
    const ppu=base*zoom
    const target=center.clone().addScaledVector(right,-offsetX/ppu).addScaledVector(up,offsetY/ppu)
    // Bound the depth buffer to the specimen. A 10 nm optical outline would
    // coincide with its underlying film if a whole-eye far plane were reused.
    const radius=mode==='die'?s.width:mode==='retina'?570:d.pitch*5+112
    cam.near=1
    cam.far=2*radius+2
    cam.position.copy(target).addScaledVector(look,radius+1)
    cam.up.copy(up)
    cam.lookAt(target)
    cam.left=-w/(2*ppu);cam.right=-cam.left;cam.top=h/(2*ppu);cam.bottom=-cam.top
    cam.updateProjectionMatrix();cam.updateMatrixWorld()
    kit.uniforms.look.value.copy(look)
    kit.uniforms.ppu.value=ppu
    kit.detail(ppu,cam,w,h)
    renderer.render(kit.scene,cam)
    overlay(ppu)
  }
  function overlay(ppu){
    const c=ctx
    c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
    c.lineWidth=1
    const compact=w<560
    const line=(pts,color,width=1)=>{
      c.beginPath()
      for(const pt of pts)c.lineTo(...pt)
      c.lineWidth=width;c.strokeStyle=color;c.stroke()
    }
    const dot=([x,y],color,r=2.7)=>{
      c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()
    }
    const label=(str,x,y,align='left',color=fg,sm=12,bg=true)=>{
      c.font=sm+'px '+mono;c.textAlign=align;c.textBaseline='middle'
      const len=c.measureText(str).width
      if(bg){c.fillStyle='#04131bd9';c.fillRect(x-(align==='right'?len:align==='center'?len/2:0)-4,y-sm/2-4,len+8,sm+8)}
      c.fillStyle=color;c.fillText(str,x,y+.5)
    }
    const inFrame=([x,y])=>x>6&&x<w-6&&y>36&&y<h-24
    const tag=(side,y,pt,str,tint=ice,sm=12)=>{
      const q=project(pt)
      if(!inFrame(q))return
      const x=side<0?14:w-14
      c.font=sm+'px '+mono
      const len=c.measureText(str).width+9
      y=clamp(y,50,h-56)
      const end=[x-side*len,y],elbow=[clamp(q[0]+side*29,side<0?end[0]:12,side<0?w-12:end[0]),y]
      line([q,elbow,end],tint+'ce')
      dot(q,'#06151d',3.9);dot(q,tint,2.5)
      label(str,x,y,side<0?'left':'right',tint,sm)
    }
    const {pitch:p,r,inner,outer,h:rise}=d
    const mid=(inner+outer)/2
    if(showLabels&&!measuring){
      if(mode==='pixels'||mode==='plan'){
        // Use visible electrodes near each edge to leave the center clear.
        const apo=kit.region.map(([x,y])=>{
          const a=project([x,y,rise]),b=project([x,y,0])
          return {x,y,a,b}
        })
        function nearest(x,y,kind){
          let best=Infinity,res
          for(const item of apo){
            const pt=item[kind]
            const score=Math.hypot(pt[0]-x,pt[1]-y)
            if(score<best&&inFrame(pt)){best=score;res=item}
          }
          return res||apo[9]
        }
        const left=nearest(w*.2,h*.2,'a'),rightSide=nearest(w*.84,h*.8,'b')
        const dx=Math.cos(yaw),dy=Math.sin(yaw)
        const active=[left.x,left.y,rise]
        const ret=[rightSide.x+dx*mid,rightSide.y+dy*mid,0]
        const cap=compact?'Ø '+fmt(2*r)+' µm':'Disk Ø '+fmt(2*r)+' µm'
        const ring=compact?'Ring '+fmt(outer-inner)+' µm':'Return '+fmt(outer-inner)+' µm'
        tag(-1,h*.19,active,cap,gold,compact?10:12)
        tag(1,h*.82,ret,ring,ice,compact?10:12)
        if(!compact&&w>=640){
          if(rise&&mode==='pixels'){
            const a=nearest(w*.86,h*.29,'a')
            tag(1,h*.24,[a.x+Math.sin(yaw)*r,a.y-Math.cos(yaw)*r,rise*.62],'Rise '+rise+' µm',gold)
          }
          const a=nearest(w*.16,h*.7,'b')
          const aperture=(inner+r)*.5
          tag(-1,h*.76,[a.x-dx*aperture,a.y-dy*aperture,-.56],'Optical window')
        }
        if(mode==='plan'&&zoom<1.22){
          const a=project([0,0,rise]),b=project([p,0,rise]),offset=p*ppu*.42
          if(inFrame(a)&&inFrame(b)){
            const e=[Math.sin(yaw)*offset,-Math.cos(yaw)*offset]
            const c0=[a[0]+e[0],a[1]+e[1]],c1=[b[0]+e[0],b[1]+e[1]]
            line([a,c0,c1,b],fg+'aa')
            dot(c0,fg,1.8);dot(c1,fg,1.8)
            label(p+' µm',(c0[0]+c1[0])/2,(c0[1]+c1[1])/2,'center',fg,11)
          }
        }
      }else if(mode==='die'){
        const half=s.width/2
        const a=project([-half,-half,bottom(s)]),b=project([half,-half,bottom(s)])
        if(inFrame(a)&&inFrame(b)){
          const v=[a[0],a[1]+9],t=[b[0],b[1]+9]
          line([a,v,t,b],ice)
          label(fmt(s.width/1000)+' mm',(v[0]+t[0])/2,(v[1]+t[1])/2,'center',ice)
        }
        if(!compact){
          let near,dist=Infinity
          for(const [x,y] of kit.region){
            const q=[x,y,rise],v=project(q)
            const dd=(v[0]-w*.23)**2+(v[1]-h*.21)**2
            if(dd<dist&&inFrame(v)){near=q;dist=dd}
          }
          if(near)tag(-1,h*.17,near,m.N.toLocaleString('en-US')+' sites',gold)
        }
      }else if(mode==='section'){
        const k=kit.k,top=rise+(rise?5:3)*k
        const sz=compact?10:12
        tag(-1,h*.19,[-r*.5,0,top],compact?'Active':'Disk Ø '+fmt(2*r)+' µm',gold,sz)
        tag(1,h*.38,[mid,0,k*3],compact?'Ring':'Local return',ice,sz)
        if(rise)tag(1,h*.19,[r,0,rise*.52+3*k],compact?'Au':'Gold core',gold,sz)
        tag(-1,h*.7,[-p*.31,0,-s.thickness*.6],compact?'Si':'Si '+s.thickness+' µm',ice,sz)
        tag(1,h*.82,[p*.22,0,bottom(s)-k*2],compact?'Mirror':'Rear reflector',ice,sz)
        if(!compact){
          tag(-1,h*.45,[-(r+inner)*.5,0,-.58+k],'Entrance window',ice,11)
          tag(1,h*.59,[p*.5-.39,0,-10],'Isolation',ice,11)
        }
      }else if(mode==='retina'){
        const edge=kit.count*p*.5,fs=compact?10:12
        for(const [j,[name,lower,upper]] of kit.bands.entries()){
          const q=[-edge,0,(lower+upper)/2]
          const z=project(q)[1]
          if(z>=50&&z<=h-45)tag(-1,z,q,compact?['INL','IPL','GCL','NFL'][j]:name,ice,fs)
        }
        const upper=project([0,0,D]),lower=project([0,0,rise])
        if(inFrame(upper)&&inFrame(lower)){
          const t=[lower[0]+(upper[0]-lower[0])*.5,(lower[1]+upper[1])*.5]
          line([upper,lower],gold,1.5)
          for(const [x,y] of [lower,upper])line([[x-4,y],[x+4,y]],gold,1.35)
          const y=t[1]+(Math.abs(lower[1]-upper[1])<17?-14:0)
          tag(1,y,[0,0,(D+rise)*.5],(compact?'':'Tip gap ')+fmt(D-rise)+' µm',gold,fs)
        }
        if(!compact){
          const q=[edge,0,-10]
          tag(1,project(q)[1],q,'Silicon',ice)
        }
      }
    }
    if(measuring){
      const pts=points.map(project)
      if(pts.length===2){
        line(pts,'#031118',4);line(pts,gold,1.5)
      }
      for(const q of pts){
        dot(q,'#172732',6);dot(q,gold,4);dot(q,'#192e37',1.5)
      }
    }
    // Isotropic bar in the image plane. No perspective correction is needed.
    const target=Math.min(w*.22,121)/ppu,pow=10**Math.floor(Math.log10(target))
    const scale=[1,2,5,10].filter(k=>k*pow<=target).at(-1)*pow
    const len=scale*ppu
    c.fillStyle='#03141ed4';c.fillRect(8,h-44,Math.max(len+15,80),37)
    label(fmt(scale,4)+' µm',15,h-31,'left',fg,11,false)
    line([[15,h-15],[15+len,h-15]],fg,2)
    for(const x of [15,15+len])line([[x,h-18],[x,h-12]],fg)
    if(!compact){
      for(const [v,str,color] of [[[1,0,0],'x','#eaa47c'],[[0,1,0],'y',ice],[[0,0,1],'z',fg]]){
        const [a,b]=flatten(v)
        if(Math.hypot(a,b)<.22)continue
        line([[w-51,h-45],[w-51+a*23,h-45-b*23]],color,1.2)
        label(str,w-51+a*32,h-45-b*32,'center',color,11,false)
      }
    }
  }
  function magnify(v,x=w/2,y=h/2){
    const next=clamp(zoom*v,.3,mode==='die'?160:16)
    offsetX=(offsetX-x+w/2)*next/zoom+x-w/2
    offsetY=(offsetY-y+h/2)*next/zoom+y-h/2
    zoom=next;schedule()
  }
  function turn(a,b){
    yaw+=a;pitch=clamp(pitch+b,-Math.PI/2,Math.PI/2)
    schedule()
  }
  function pan(x,y){offsetX+=x;offsetY+=y;schedule()}
  function hit(x,y){
    if(!kit)return
    ray.setFromCamera(new THREE.Vector2(2*x/w-1,1-2*y/h),cam)
    const q=ray.intersectObjects(kit.objects,false)[0]
    if(!q)return
    if(measuring){
      if(points.length===2)points=[]
      points.push(q.point.clone());prompt();schedule()
    }else{
      const i=q.object.geometry.getAttribute('part').getX(q.face.a)
      inspect(selected===i?0:i)
    }
  }
  function span(){
    if(pointers.size<2)return
    const [a,b]=Array.from(pointers.values())
    const bounds=glass.getBoundingClientRect()
    return [Math.hypot(a.x-b.x,a.y-b.y),(a.x+b.x)/2-bounds.left,(a.y+b.y)/2-bounds.top]
  }
  on(glass,'pointerdown',e=>{
    if(e.pointerType==='mouse')glass.focus({preventScroll:true})
    glass.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,travel:0,pan:e.buttons!==1||e.shiftKey})
    if(pointers.size>1)for(const a of pointers.values())a.travel=20
  })
  on(glass,'pointermove',e=>{
    const a=pointers.get(e.pointerId)
    if(!a)return
    const s0=span(),x=e.clientX-a.x,y=e.clientY-a.y
    a.x=e.clientX;a.y=e.clientY;a.travel+=Math.hypot(x,y)
    if(s0){
      const q=span()
      pan(q[1]-s0[1],q[2]-s0[2]);magnify(q[0]/Math.max(1,s0[0]),q[1],q[2])
    }else if(a.travel>4){
      if(a.pan||e.shiftKey)pan(x,y)
      else turn(-x*.008,y*.008)
    }
  })
  on(glass,'pointerup',e=>{
    const a=pointers.get(e.pointerId)
    if(a&&a.travel<=4&&!a.pan)hit(e.offsetX,e.offsetY)
    pointers.delete(e.pointerId)
  })
  on(glass,'lostpointercapture',e=>pointers.delete(e.pointerId))
  on(glass,'pointercancel',e=>pointers.delete(e.pointerId))
  on(glass,'contextmenu',e=>e.preventDefault())
  on(glass,'wheel',e=>{
    if(document.activeElement!==glass||e.ctrlKey)return
    e.preventDefault()
    magnify(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.04:.0015),-.4,.4)),e.offsetX,e.offsetY)
  },{passive:false})
  on(glass,'keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    const a=({ArrowLeft:[1,0],ArrowRight:[-1,0],ArrowUp:[0,1],ArrowDown:[0,-1]})[e.key]
    if(a){
      if(e.shiftKey)pan(a[0]*18,a[1]*18)
      else turn(a[0]*.12,a[1]*.12)
    }else if(['+','='].includes(e.key))magnify(1.27)
    else if(e.key==='-')magnify(1/1.27)
    else if(e.key==='Home')reset()
    else if(e.key==='Enter')hit(w/2,h/2)
    else if(e.key==='Escape'){
      glass.blur();points=[];measuring=false;inspect(0);prompt()
    }else return
    e.preventDefault()
  })
  on(model,'change',()=>{select(model.value);emit('rd-design',d.id)})
  on(el,'click',e=>{
    const btn=e.target.closest('button')
    if(!btn||!el.contains(btn))return
    const action=btn.dataset
    if(action.mode)view(action.mode)
    if(action.part)inspect(+action.part===selected?0:+action.part)
    if(action.space){
      const v=+action.space
      if(mode!=='retina'&&!flat){D=v;view('retina')}
      else gap(v)
      emit('rd-gap',D)
    }
    switch(action.tool){
      case 'labels': showLabels=!showLabels;pressed(btn,showLabels);schedule();break
      case 'plus': magnify(1.33);break
      case 'minus': magnify(1/1.33);break
      case 'measure':
        measuring=!measuring;points=[]
        if(measuring&&mode==='section'&&exploded){exploded=false;rebuild()}
        if(measuring)inspect(0)
        prompt();schedule();break
      case 'fit':reset();break
      case 'expose':
        if(mode==='section'){exploded=!exploded;measuring=false}
        else close=!close
        rebuild();break
      case 'svg':{
        const a=document.createElement('a')
        a.download='Retina-'+d.id+'-'+D+'um.svg'
        a.href=URL.createObjectURL(new Blob([drawing(s,d,D)],{type:'image/svg+xml;charset=utf-8'}))
        a.click()
        setTimeout(()=>URL.revokeObjectURL(a.href),10000)
        break
      }
    }
  })

  function start(){
    if(flat||active||!alive)return
    try{
      const gl=solid.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
      if(!gl){fallback();return}
      renderer=new THREE.WebGLRenderer({canvas:solid,context:gl,alpha:true,antialias:true})
      renderer.setClearColor(0x000000,0)
      active=true
      on(solid,'webglcontextlost',e=>{e.preventDefault();fallback()})
      w=0;h=0;size();rebuild()
    }catch(e){fallback()}
  }
  const ro=new ResizeObserver(size)
  ro.observe(stage)
  const observer=typeof IntersectionObserver!=='undefined'?new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){observer.disconnect();start()}
  },{rootMargin:'500px'}):null
  sidebar()
  if(observer)observer.observe(el)
  else start()
  document.fonts?.ready.then(schedule)
  return {select,gap,destroy(){
    alive=false;fitTest.destroy();abort.abort();observer?.disconnect();ro.disconnect()
    if(drawID)cancelAnimationFrame(drawID)
    kit?.dispose();renderer?.dispose()
    el.replaceChildren()
  }}
}
