// A magnified patch of the mesh. The topology follows Science's illustration,
// with arbitrary drawing units, a cut edge and a single highlighted arbor.
const { cos, sin, PI, min, max, hypot } = Math
const turn = PI * 2
const add = (a, b, f = 1) => a.map((n, i) => n + b[i] * f)
const mix = (a, b, f) => a.map((n, i) => n * (1 - f) + b[i] * f)
const mesh = (u, v, w = 0) =>
  [-130 + .94*u - .13*v - .33*w, .13*u + .99*v - .08*w, 27 + .32*u + .07*v + w - u*u/510]
const led = mesh(0, 0, 4)
const soma = mesh(51, 0, -39)
const scene = []
const sites = []
const put = (center, paint, radius=0) => scene.push({center, paint, radius})

function makeMesh() {
  // Soft hydrogel layer visible through the lattice and at the cut edges.
  for (let j = -2; j <= 2; j++) {
    const a = j * 44 - 22, b = a + 44
    for (const [v, w, y, z, tint] of [
      [-116,-22,116,-22,'#c885784c'], [116,-22,116,-94,'#e1a59f6b'],
      [116,-94,-116,-94,'#a55d6744'], [-116,-94,-116,-22,'#bb817a65']
    ]) {
      const points = [[a,v,w],[a,y,z],[b,y,z],[b,v,w]].map(q => mesh(...q))
      put(mix(points[0],points[2],.5), d => d.plane(points, tint))
    }
  }
  for (const u of [-110,110]) {
    const end = [[u,-116,-22],[u,116,-22],[u,116,-94],[u,-116,-94]].map(q=>mesh(...q))
    put(mesh(u,0,-58), d=>d.plane(end,'#f6b4a548','#b07a7275',.7))
  }
  // Flat ribbons with exposed edges and a bundle of three fine traces.
  function ribbon(u,v,dx,dy) {
    const length = hypot(dx,dy)
    const pt = (f,t,h) => mesh(u+dx*f-t*dy/length, v+dy*f+t*dx/length, h)
    const face = (t,h,s,k) => [pt(.08,t,h),pt(.92,t,h),pt(.92,s,k),pt(.08,s,k)]
    const top = face(10,2,-10,2)
    const sides = [face(10,2,10,-4),face(-10,2,-10,-4)]
    const bottom = face(10,-4,-10,-4)
    const lines = [-3,0,3].map(t=>[pt(0,t,2),pt(1,t,2)])
    put(pt(.5,0,-1), d=>{
      for (const side of sides) d.plane(side,'#7a8580','#475754',.6)
      const front = d.view(pt(.5,0,2))[2] > d.view(pt(.5,0,-4))[2]
      d.plane(front?top:bottom,front?'#e0d9c5':'#a2aaa1','#64756e',.65)
      if (front) {
        d.line(top[0],top[1],1.7,'#fff9e8')
        for(const l of lines) d.line(...l,1.2,'#236263')
      }
    })
  }
  function node(u,v,isLed) {
    const ring = (r,z) => Array.from({length:24},(_,i)=>{
      const a = i*turn/24
      return mesh(u+r*cos(a),v+r*sin(a),z)
    })
    const pad = ring(14,2), rim = ring(9,3), die = ring(7,4), core = ring(4,4.1)
    const active = u===0 && v===0
    put(mesh(u,v,4),d=>{
      d.plane(pad,'#dedac8','#8a968c',.75)
      d.plane(rim,'#7c6b47','#493d39',1)
      d.plane(die,isLed?'#368cb0':'#74547d','#f7e3b6',1.1)
      d.plane(core,isLed?'#a3e2f5':'#cbabcd')
      if (active) {
        d.halo(led,26+34*d.light,'45,172,248',.18+.8*d.light)
        if (d.light) d.disc(led,6,'rgba(236,255,255,'+d.light+')')
      }
    },21)
  }
  for(let j=-3;j<=3;j++) {
    for(let i=-2;i<=2;i++) {
      if((i+j)%2) continue
      const u=i*55, v=j*44
      if (j<3) for(const side of [-1,1]) if(Math.abs(i+side)<=2) ribbon(u,v,side*55,44)
      node(u,v,j<=0 && j>-2)
    }
  }
}

function makeNeuron() {
  let seed=887
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const jitter=()=>rand()-.5
  const fade = ['#85433669','#cc81644a']
  const dendrite = ['#8f452c','#edaa75']
  const axon = ['#80391e','#da7c43']
  function fiber(path,start,end,palette) {
    // Subdivide splines before sorting so neurites pass through the openings.
    const n=path.length-1
    let p=path[0]
    for(let i=0;i<n;i++) {
      const a=path[max(i-1,0)], b=path[i], c=path[i+1], e=path[min(n,i+2)]
      for(let k=1;k<=4;k++) {
        const t=k/4
        const q=k===4?c:b.map((x,j)=> x+.5*t*((c[j]-a[j])+
          t*((2*a[j]-5*x+4*c[j]-e[j])+t*(3*(x-c[j])+e[j]-a[j]))))
        const w=end+(start-end)*(1-(i+t)/n)**2
        const from=p
        const center=mix(from,q,.5)
        put(center,d=>d.line(from,q,w,palette[0]))
        if(w>1.8) put(center,d=>d.line(from,q,w*.66,palette[1]),w*.83)
        p=q
      }
    }
  }
  for (const [i,j] of [[-1,-1],[-1,1],[0,2],[0,-2],[2,2],[-2,0],[2,-2]]) {
    const p=mesh(i*40,j*43,-60)
    put(p,d=>d.ball(p,13,'#efbe96b3','#ad594466'))
    for(let k=0;k<5;k++) {
      const a=turn*k/5+rand()
      fiber([p,add(p,[cos(a)*22,sin(a)*24,11*jitter()]),
        add(p,[cos(a+.4)*43,sin(a+.4)*39,29*jitter()])],6,1,fade)
    }
  }
  // Primary dendrites curl within the gel. The axon emerges through a pore.
  for(let k=0;k<6;k++) {
    const a=k*turn/6+.44
    const pt=(l,b,h)=>add(soma,[l*cos(a+b),l*sin(a+b),h])
    const joint=pt(57,.23,-7)
    fiber([soma,pt(27,0,2),pt(40,.16,-1),joint,pt(70,.11,-14),pt(87,.17,-24)],17,1,dendrite)
    fiber([joint,pt(68,.42,-2),pt(86,.46,19),pt(96,.56,26)],3.4,.8,dendrite)
  }
  put(soma,d=>{
    d.ball(soma,23,'#ffe3a2','#8f3e23','#753b24')
    d.halo(soma,40,'83,195,232',d.light*.55)
    const [x,y] = d.view(soma)
    const {ctx,scale:s}=d
    ctx.fillStyle='#70262382'
    ctx.beginPath()
    ctx.arc(x-2*s,y-3*s,9*s,0,turn)
    ctx.fill()
    ctx.fillStyle='#ffeebfa6'
    ctx.beginPath()
    ctx.arc(x-4*s,y-6*s,2.3*s,0,turn)
    ctx.fill()
  },22)
  const stem=[31,9,47]
  fiber([soma,mesh(55,-9,-10),mesh(54,-13,22),[-66,-17,61],[-29,-4,52],[-8,-7,39],stem],12,4.6,axon)
  function branch(p,angle,depth,length,zStep) {
    const q=add(p,[cos(angle)*length,sin(angle)*length,zStep])
    const mid=add(mix(p,q,.47),[jitter()*13,jitter()*15,jitter()*15])
    const kink=add(mix(mid,q,.6),[jitter()*7,jitter()*9,jitter()*10])
    fiber([p,mid,kink,q],1.7+.67*depth,.88+.65*depth,axon)
    if(depth===0 || rand()<.33) {
      const r=2+rand()*1.7
      sites.push(q)
      const dust=Array.from({length:6},()=>add(q,[jitter()*30,jitter()*30,jitter()*30]))
      put(q,d=>{
        if(d.release>.01) {
          d.halo(q,19,'247,152,41',.6*d.release)
          for (const v of dust) d.disc(v,1.15,'rgba(191,107,13,'+.86*d.release+')')
        }
        d.ball(q,r,'#ffcd7a','#963b12')
      })
    }
    if(depth>0) for(const side of [-1,1]) {
      branch(q,.76*angle+side*(.37+.47*rand()),depth-1,length*(.66+.14*rand()),jitter()*56)
    }
  }
  branch(stem,1.13,3,57,-62)
  branch(stem,-1.02,3,64,-45)
  branch(stem,.29,4,73,21)
  branch(stem,-.21,4,77,-72)
}
makeMesh()
makeNeuron()

const labels=[
  ['Mesh',mesh(-86,69)],['Electrode',mesh(-55,44,4)],['MicroLED',led],
  ['Hydrogel',mesh(-80,-88,-35)],['Graft neuron',soma],
  ['Release sites',sites.reduce((a,b)=>a[0]>b[0]?a:b)]
]

export function drawCell(ctx,width,height,{yaw=0,pitch=0,zoom=1,light=0,release=0}={}) {
  const cx=width/2, cy=height/2
  const a=cos(yaw), b=sin(yaw), c=cos(pitch), e=sin(pitch)
  const span=333+max(0,490*Math.abs(b*e)-170)
  const scale=max(.01,min((width-30)/560,(height-76)/span)*zoom)
  function view([x,y,z]) {
    const depth=z*a-x*b
    return [cx+scale*(x*a+z*b),cy-scale*(y*c-depth*e),depth*c+y*e]
  }
  ctx.save()
  ctx.lineJoin='round'
  ctx.lineCap='round'
  function line(p,q,w,color) {
    const [x,y]=view(p),[u,v]=view(q)
    ctx.strokeStyle=color
    ctx.lineWidth=max(.45,scale*w)
    ctx.beginPath()
    ctx.moveTo(x,y)
    ctx.lineTo(u,v)
    ctx.stroke()
  }
  function plane(points,fill,edge,w) {
    ctx.beginPath()
    for(const p of points) {
      const [x,y]=view(p)
      ctx.lineTo(x,y)
    }
    ctx.closePath()
    ctx.fillStyle=fill
    ctx.fill()
    if(edge) {
      ctx.strokeStyle=edge
      ctx.lineWidth=w*scale
      ctx.stroke()
    }
  }
  function disc(p,r,color) {
    const [x,y]=view(p)
    ctx.beginPath()
    ctx.arc(x,y,r*scale,0,turn)
    ctx.fillStyle=color
    ctx.fill()
  }
  function ball(p,r,hi,lo,edge) {
    const [x,y]=view(p),s=r*scale
    const g=ctx.createRadialGradient(x-s*.35,y-s*.37,0,x,y,s)
    g.addColorStop(0,hi)
    g.addColorStop(1,lo)
    disc(p,r,g)
    if(edge) {
      ctx.strokeStyle=edge
      ctx.lineWidth=scale
      ctx.stroke()
    }
  }
  function halo(p,r,color,opacity) {
    if(!opacity)return
    const [x,y]=view(p)
    const g=ctx.createRadialGradient(x,y,0,x,y,r*scale)
    g.addColorStop(0,'rgba('+color+','+opacity+')')
    g.addColorStop(1,'rgba('+color+',0)')
    disc(p,r,g)
  }
  const d={ctx,scale,view,line,plane,disc,ball,halo,light,release}
  const ordered=scene.map(item=>[view(item.center)[2]+item.radius,item.paint])
  ordered.sort((a,b)=>a[0]-b[0])
  for (const [,paint] of ordered) paint(d)

  // Sort the callouts into two rows as the specimen rotates.
  const pins=labels.map(([name,p])=>[name,...view(p)]).sort((a,b)=>a[2]-b[2])
  ctx.font=(width<470?'12px':'15px')+' "Century Schoolbook", Georgia, serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  for(let row=0;row<2;row++) {
    const group=pins.slice(row*3,row*3+3).sort((a,b)=>a[1]-b[1])
    group.forEach(([name,x,y],i)=>{
      const step=max(124,width*.26)
      const mid=max(65+step,min(width-65-step,(group[0][1]+group[2][1])/2))
      const tx=width<470 ? width*(.16+.34*i) : mid+(i-1)*step
      const ty=row?height-17:17
      ctx.lineWidth=.9
      ctx.strokeStyle='#394d4cbb'
      ctx.fillStyle='#233837'
      ctx.beginPath()
      ctx.moveTo(tx,ty+(row?-11:11))
      ctx.lineTo(tx,ty+(row?-24:24))
      ctx.lineTo(x,y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x,y,2.3,0,turn)
      ctx.fill()
      ctx.strokeStyle='#fffef4'
      ctx.stroke()
      ctx.fillText(name,tx,ty,width*.29)
    })
  }
  ctx.restore()
}
