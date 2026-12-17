import {film,front,bottom,sites} from './parts.js'

const n=x=>String(+x.toFixed(3))
export function metrics(s,d){
  const p=d.pitch,ar=Math.PI*d.r*d.r,rr=Math.PI*(d.outer*d.outer-d.inner*d.inner)
  const aperture=Math.PI*((d.inner-s.guard)**2-(d.r+s.guard)**2)
  const N=sites(s,d).length
  return {N,ar,rr,aperture,fill:100*aperture/(p*p*Math.sqrt(3)/2),dieFill:100*N*aperture/(s.width*s.width),
    land:p/2-d.outer-film.cut/2}
}

// Self-contained dimensioned SVG. The two panels each have their own isotropic scale.
export function drawing(s,d,D){
  const {pitch:p,r,inner:i,outer:o,h}=d
  const {N,ar,rr,aperture,fill,land}=metrics(s,d)
  const id=d.id.replace(/[^a-zA-Z0-9-]/g,'')
  const C={ink:'#152e3b',green:'#2b766f',red:'#a04030',gold:'#c98926',contact:'#38414e',
    oxide:'#a3c6c5',window:'#66b1bc',poly:'#6f8a9b',pwell:'#528879',nplus:'#c46f55',si:'#dbe3e6',paper:'#faf8f1'}
  const out=[`<svg width="345mm" height="200mm" viewBox="0 0 1380 800" role="img" aria-label="${id} photovoltaic pixel dimensions at ${D} micrometres" xmlns="http://www.w3.org/2000/svg">
  <title>${id} · Photovoltaic pixel · Nominal geometry</title>
  <desc>One site in a ${N}-site square array. Contact planes and optical aperture use the trial dimensions. Layers and dopants are illustrative.</desc>
  <rect width="1380" height="800" fill="${C.paper}"/>
  <g stroke="${C.ink}" stroke-width="1.2" fill="none">`]
  function line(x1,y1,x2,y2,c=C.ink,sw=1,style=''){
    out.push(`<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${c}" stroke-width="${sw}" ${style}/>`)
  }
  function text(x,y,str,size=16,anchor='start',style='mono',c=C.ink,extra=''){
    const font=style==='serif'?'Georgia,serif':style==='italic'?'Georgia,serif':'monospace'
    out.push(`<text x="${n(x)}" y="${n(y)}" font-family="${font}" font-style="${style==='italic'?'italic':'normal'}" font-size="${size}" stroke="none" fill="${c}" text-anchor="${anchor}" ${extra}>${str}</text>`)
  }
  function box(x,y,w,ht,c,stroke='none'){
    out.push(`<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(ht)}" fill="${c}" stroke="${stroke}"/>`)
  }
  function poly(pts,c,stroke='none'){
    out.push(`<polygon points="${pts.map(a=>a.map(n).join(',')).join(' ')}" fill="${c}" stroke="${stroke}"/>`)
  }
  function vdim(x,y0,y1,label,xx){
    const a=Math.min(y0,y1),b=Math.max(y0,y1),mid=(a+b)/2
    line(x,a,x,b,C.red,1.2)
    for(const y of [a,b]){
      line(xx,y,x,y,C.red,.8)
      line(x-4,y+4,x+4,y-4,C.red,1.8)
    }
    if(b-a>62){
      text(x+15,mid+4,label,14,'middle','mono',C.red,`transform="rotate(-90 ${n(x+15)} ${n(mid)})"`)
    }else{
      text(x+9,mid+5,label,14,'start','mono',C.red)
    }
  }
  function hdim(a,b,y,label,y0){
    for(const x of [a,b]){
      line(x,y0,x,y+6,C.red,.8)
      line(x-4,y+4,x+4,y-4,C.red,1.8)
    }
    line(a,y,b,y,C.red,1.2);text((a+b)/2,y-10,label,15,'middle','mono',C.red)
  }
  function scale(x,y,ppu,len){
    const w=len*ppu
    box(x,y,w,3,C.ink);line(x,y-4,x,y+6);line(x+w,y-4,x+w,y+6)
    text(x+w+10,y+7,len+' µm',15)
  }
  box(20,20,1340,760,'none',C.ink)
  for(const y of [105,650,711])line(20,y,1360,y)
  for(const x of [471,999])line(x,105,x,650)
  text(42,51,'BUILD THE SIMULATION    /    VISION LABORATORY',14)
  text(42,86,'Photovoltaic pixel  ·  '+id,33,'start','serif')
  text(1335,51,'CONCEPT STUDY     /     DIMENSIONS IN µm',14,'end')
  text(1335,86,N.toLocaleString('en-US')+' sites on a '+n(s.width/1000)+' mm square die',22,'end','italic')
  text(45,142,'I    Front face',23,'start','italic')
  text(496,142,'II    Section A–A',23,'start','italic')
  text(1023,142,'III    Geometry',23,'start','italic')
  const u=322/p, x0=245,y0=383
  const hex=a=>Array.from({length:6},(_,j)=>{
    const t=(j+.5)*Math.PI/3
    return [x0+2*a*u*Math.cos(t)/Math.sqrt(3),y0-2*a*u*Math.sin(t)/Math.sqrt(3)]
  })
  const circle=(radius,color)=>out.push(`<circle cx="${x0}" cy="${y0}" r="${n(radius*u)}" fill="${color}" stroke="none"/>`)
  poly(hex(p/2),C.poly,C.ink)
  poly(hex(p/2-film.cut/2),C.oxide,C.ink)
  circle(o,C.contact);circle(i,C.oxide);circle(i-s.guard,C.window)
  circle(r+s.guard,C.oxide);if(h)circle(r+.1,C.gold)
  circle(r,C.contact)
  line(x0,183,x0,578,C.ink,1,'stroke-dasharray="14 4 2 4"')
  line(60,y0,428,y0,C.red,1.3,'stroke-dasharray="15 5 3 5"')
  text(51,y0+5,'A',16,'middle','mono',C.red);text(438,y0+5,'A',16,'middle','mono',C.red)
  hdim(x0-u*p/2,x0+u*p/2,183,'Pitch '+n(p),y0-u*p*.29)
  hdim(x0-r*u,x0+r*u,y0+210,'Ø '+n(2*r),y0+4)
  scale(46,614,u,p>=60?20:p>=30?10:5)
  const q=Math.min(347/p,396/(D-bottom(s))),xc=725
  const yc=380+(D+bottom(s))*q/2,X=x=>xc+x*q,Y=z=>yc-z*q
  const slab=(a,b,z0,z1,c)=>box(X(a),Y(z1),(b-a)*q,(z1-z0)*q,c)
  const a=p/2,b=film.cut/2,back=-front-s.thickness
  slab(-a,a,bottom(s),back-film.box,C.ink)
  slab(-a,a,back-film.box,back,C.oxide)
  slab(-a,a,back,-front,C.si)
  slab(-a,a,back,back+.85,C.nplus)
  slab(-a,a,-front,-film.cap-film.pt,C.oxide)
  for(const sign of [-1,1]){
    const ns=(u,v,y,z,c)=>slab(sign>0?u:-v,sign>0?v:-u,y,z,c)
    ns(i,a-b,-front-.65,-front,C.nplus)
    ns(i,o,-front,0,C.contact)
    ns(r+s.guard,i-s.guard,-front,-film.cap-film.pt,C.window)
    poly([[X(sign*(a-b)),Y(-front)],[X(sign*(a-.6)),Y(back)],[X(sign*(a-.6-.63)),Y(back)],[X(sign*(a-b-.63)),Y(-front)]],C.nplus)
    poly([[X(sign*a),Y(-front)],[X(sign*(a-b)),Y(-front)],[X(sign*(a-.6)),Y(back)],[X(sign*a),Y(back)]],C.poly)
  }
  slab(-r,r,-front-.75,-front,C.pwell)
  if(h)slab(-r,r,-film.cap,h-film.cap,C.gold)
  slab(-r,r,-front,-film.cap,C.contact)
  slab(-r,r,h-film.cap,h,C.contact)
  line(528,Y(D),911,Y(D),C.green,2)
  text(719,Y(D)-11,'Inner nuclear boundary',15,'middle','mono',C.green)
  line(530,Y(0),924,Y(0),C.ink,.85,'stroke-dasharray="4 4"')
  line(xc,Y(D)-3,xc,Y(bottom(s))+15,C.ink,.85,'stroke-dasharray="12 4 2 4"')
  vdim(513,Y(D),Y(0),'D '+n(D),X(-a)-4)
  vdim(939,Y(D),Y(h),n(D-h),X(r)+3)
  if(h)vdim(939,Y(h),Y(0),n(h),X(r)+3)
  vdim(939,Y(-front),Y(back),n(s.thickness),X(a)+2)
  scale(496,614,q,20)
  text(965,619,'Ring face at z = 0',15,'end','italic')
  const rows=[
    ['Pitch',n(p)],['Disk diameter',n(2*r)],['Rise',n(h)],['Return radii',n(i)+' / '+n(o)],
    ['Top clearance¹',n(land)],['INL to disk',n(D-h)],['Silicon',n(s.thickness)],
    ['Disk area',n(ar)+' µm²'],['Return area',n(rr)+' µm²'],
    ['Window area',n(aperture)+' µm²'],['Window / tile',n(fill)+'%'],['Shunt',n(d.shunt)+' kΩ']
  ]
  rows.forEach(([l,v],j)=>{
    const y=181+j*34
    line(1022,y-22,1336,y-22,C.poly,.65)
    text(1022,y,l,18,'start','serif');text(1336,y,v,15,'end')
  })
  text(1022,598,'¹ From the outer ring edge to a',17,'start','italic')
  text(1022,622,'nominal 1.7 µm isolation trench.',17,'start','italic')
  const legend=[[C.contact,'Exposed contacts'],[C.window,'Optical window'],[C.oxide,'Dielectric'],[C.poly,'Isolation'],[C.si,'Silicon'],[C.pwell,'p+'],[C.nplus,'n+']]
  if(h)legend.push([C.gold,'Gold pillar'])
  let tx=46
  for(const [c,name] of legend){
    box(tx,674,16,16,c,C.ink)
    text(tx+24,688,name,17,'start','serif')
    tx+=name.length*8.45+61
  }
  text(44,740,'Plan and section use separate scales. Contact dimensions drive the model. Thin films, dopants and the buried reflector are illustrative.',17,'start','serif')
  text(44,764,'Interconnects, the shunt route and edge seals are omitted. Concept geometry for comparison only. Fabrication requires process correction and qualification.',17,'start','serif')
  out.push('</g></svg>')
  return out.join('')
}
