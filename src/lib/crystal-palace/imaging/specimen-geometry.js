import {format,loadSpecimen,atlasDetector,catalog} from './atlas/loader.mjs';
// All instruments observe the same immutable device frame. Widths and coordinates
// are micrometres. +X to the right, +Y away from the operator, +Z above the die.
import {probeSnapshot,probeDetector} from './probe-field.js';
import {solids,cross} from '../foundry/pattern.js';
import {wirePath} from '../assembly/wire-path.js';
const reticle=[[0,0],[100,0],[0,100],[-100,-100]];
const sites=[[-90,90],[90,90],[-90,-90],[90,-90]];
const centres=[[-260,160],[260,160],[-260,-160],[260,-160]];
const targets=[[-425,270],[425,270],[-425,-270],[425,-270]];
function freeze(o){
  if(o&&typeof o==='object'){
    for(const k in o)freeze(o[k]);
    Object.freeze(o);
  }
  return o;
}
function snapshot(item,kind,serial,revision,props={}){
  return freeze(structuredClone({item,kind,serial,revision,width:1200,height:720,marks:reticle,nm:0,...props}));
}
const grid=snapshot('img-ref','grid','REF-100',1,{pitch:100,nm:800});
const array=snapshot('rec-ref','array','REF',0,{marks:sites,nm:250});
export function specimen(s,item){
  if(catalog.some(entry=>entry.id===item))return loadSpecimen(item);
  if(item==='rec-probe')return probeSnapshot(s,snapshot);
  if(item==='img-ref')return grid;
  if(item==='rec-ref')return array;
  if(item==='img-film'){
    const c=s.lab?.links?.film;
    if(!c?.nm)return null;
    return snapshot(item,'film',c.serial,c.revision,{nm:c.nm,marks:[[0,0],[0,100]],film:c});
  }
  if(item==='pr-plate'){
    const p=s.lab?.print,part=p?.part;
    if(!part)return null;
    return snapshot(item,'plate','PL-'+part.serial,p.finish?2:1,
      {part,marks:centres,finish:p.finish??null,gridUm:25});
  }
  const flex=item==='dur-ref',packaged=flex||item==='board'||item==='pkg',die=item==='die';
  if(!packaged&&!die&&!['trainer','a','b'].includes(item))return null;
  const p=flex?s.lab?.durability?.reference:s.assembly,w=s.wafers?.[item];
  if(item==='board'&&!p?.mounted||item==='pkg'&&!p?.attached)return null;
  if(!packaged&&!die&&w?.stage!=='finished')return null;
  const pattern=packaged||die?p?.pattern:w?.pattern;
  if(!pattern?.nm)return null;
  const props={pattern,nm:pattern.nm,marks:targets};
  if(!packaged)return snapshot(item,'wafer',die?p.wafer:w.serial,die?p.drawing:w.rev,props);
  const {x=0,y=0}=p.attach??{};
  return snapshot(item,'board',p.serial,p.rev,{...props,width:2120,height:1680,
    attach:{x,y},bonds:p.bonds,wafer:p.wafer,drawing:p.drawing,source:p.source,
    sealed:p.sealed,seam:p.seam,coated:p.coated,marks:targets.map(([a,b])=>[a+x,b+y])});
}

// Geometry is indexed once. A field value is a dimensionless material
// response, never a microscope calibration. A column can contain air under
// a wire, a discontinuity across a pulled tail, or multiple printed layers.
// All detector families resolve those intervals from the same primitives.
const cache=new WeakMap();
const cell=50;
const metal=.90,substrate=.20;
function compile(spec){
  const halfX=spec.width/2,halfY=spec.height/2;
  const cols=Math.floor(2*halfX/cell)+1,rows=Math.floor(2*halfY/cell)+1;
  const cells=Array.from({length:rows*cols},()=>[]);
  function insert(x,y,w,h,lo,hi,m,extra={}){
    const piece={x,y,w:w/2,h:h/2,lo,hi,m,...extra};
    const left=Math.max(0,Math.floor((x-w/2+halfX)/cell)),right=Math.min(cols-1,Math.floor((x+w/2+halfX)/cell));
    const back=Math.max(0,Math.floor((y-h/2+halfY)/cell)),front=Math.min(rows-1,Math.floor((y+h/2+halfY)/cell));
    for(let j=back;j<=front;j++)for(let i=left;i<=right;i++)cells[j*cols+i].push(piece);
  }
  function bar(x,y,w,h,angle,lo,hi,m){
    const c=Math.cos(angle),s=Math.sin(angle);
    insert(x,y,Math.abs(c*w)+Math.abs(s*h),Math.abs(c*h)+Math.abs(s*w),lo,hi,m,{angle:true,c,s,u:w/2,v:h/2});
  }
  function ring(x,y,r,inner,lo,hi,m){
    insert(x,y,r*2,r*2,lo,hi,m,{outer:r*r,inner:inner*inner});
  }
  function frame(x,y,w,h,t,lo,hi,m){
    for(const k of [-1,1]){
      insert(x+k*w/2,y,t,h+t,lo,hi,m);
      insert(x,y+k*h/2,w+t,t,lo,hi,m);
    }
  }
  function grid(){
    for(let x=-500;x<=500;x+=100)for(let y=-300;y<=300;y+=100){
      const size=x===0&&y===0?61:35;
      insert(x,y,8,size,0,.8,metal);
      insert(x,y,size,8,0,.8,metal);
    }
    ring(0,0,40,37,0,.8,metal);
    // An asymmetric orientation cue and paired resolution targets help
    // distinguish a mirrored field from a real carrier rotation.
    for(let k=0;k<3;k++)ring(-550,300-23*k,9,0,0,.8,metal);
    for(let i=0;i<6;i++){
      const w=9/(1.45**i),x=-250+100*i;
      for(let n=-1;n<=1;n++){
        insert(x+2*w*n,250,w,47,0,.8,metal);
        insert(x,-250+2*w*n,47,w,0,.8,metal);
      }
    }
    frame(0,0,1150,682,3,0,.8,metal);
  }
  function lithography(x,y){
    const p=spec.pattern;
    if(!p)return;
    for(const k of [-1,1])for(const j of [-1,1]){
      insert(x+400*k,y+120*j,110,110,-.08,0,.55);
      frame(x+425*k,y+270*j,76,76,3,-.08,0,.56);
    }
    if(!p.nm)return;
    const parts=solids(p).concat(targets.flatMap(([u,v])=>cross(p,u,v)));
    for(const a of parts){
      const h=p.nm/1000;
      if(a.kind==='box')insert(x+a.x,y+a.y,a.w,a.h,0,h,metal);
      if(a.kind==='round')ring(x+a.x,y+a.y,a.w,0,0,h,metal);
      if(a.kind==='poly'){
        // The foundry mask uses four corners of a stroked segment.
        const [b,c,d]=a.points,span=Math.hypot(c[0]-b[0],c[1]-b[1]);
        bar(x+(b[0]+d[0])/2,y+(b[1]+d[1])/2,span,Math.hypot(d[0]-c[0],d[1]-c[1]),
          Math.atan2(c[1]-b[1],c[0]-b[0]),0,h,metal);
      }
    }
  }
  function plate(){
    const p=spec.part;
    // The print lab defines its own model grid, not a calibrated physical
    // scale. Project that grid with a declared 25 µm equivalent per cell.
    p.regions.forEach((r,i)=>{
      const [x,y]=centres[i];
      insert(x,y,375,283,-1,0,.28);
      if(r.dropped)return;
      const k=spec.gridUm/3;
      const add=(a,b,z,w,h,d,m,angle=0)=>bar(x+a*k,y+b*k,w*k,h*k,angle,z*k,(z+d)*k,m);
      if(r.unresolved)add(0,0,0,17,24,6,.72);
      else if(p.strands)for(const s of p.strands)
        add(0,0,s.z*4,6,26,4,s.material==='A'?metal:.65,s.material==='A'?0:Math.PI/2);
      else if(p.layers)p.layers.forEach((w,j)=>{if(w)add(0,0,3*j,9*w,24,3,j%2?.65:metal);});
      else if(p.slices)for(let j=0;j<p.slices;j++)add(p.setting*3,0,j,p.clipped?15:23,21,1,j%2?.74:metal);
      else if(p.angles)p.angles.forEach((angle,j)=>add(0,-(j-5.5)*1.2,.2*j,18,1,1.2,j%2?.72:metal,angle));
      else if(p.bands)p.bands.forEach((n,b)=>{
        for(let j=0;j<n;j++){
          const d=(b-1+(j+.5)/n)*13;
          add(Math.sin(p.angle)*d,-Math.cos(p.angle)*d,0,25,1,3,b?.65:metal,p.angle);
        }
      });
      else for(const pos of r.centres)add(3*pos,0,0,4,27,8,pos>0?.65:metal);
    });
  }
  function board(){
    const {x,y}=spec.attach??{x:0,y:0};
    insert(0,0,spec.width,spec.height,-120,-80,.32);
    insert(x,y,1280,800,-80,0,substrate);
    lithography(x,y);
    for(const i of [-1,1])for(const j of [-1,1])insert(940*i,520*j,240,200,-80,-74,metal);
    if(spec.sealed){
      for(let i=0;i<4;i++){
        const vert=i%2,sign=i===1||i===2?1:-1,len=vert?1400:1920;
        const gap=i===spec.seam?120:0;
        for(const k of [-1,1]){
          const span=(len-gap)/2,mid=(gap+span)*k/2;
          insert(vert?960*sign:mid,vert?mid:-700*sign,vert?28:span,vert?span:28,-80,-48,.60);
        }
      }
      if(spec.coated)frame(0,0,1960,1440,90,-48,0,.40);
    }
    for(const b of spec.bonds??[]){
      if(!b)continue;
      const pts=wirePath(b).map(([a,z,c])=>[a*20000,-c*20000,(z-.014)*20000]);
      pts[0][0]+=x;pts[0][1]+=y;
      ring(pts[0][0],pts[0][1],34,0,0,18,.97);
      for(let i=1;i<pts.length;i++){
        const [ax,ay,az]=pts[i-1],[bx,by,bz]=pts[i],vx=bx-ax,vy=by-ay;
        const r=10.6;
        insert((ax+bx)/2,(ay+by)/2,Math.abs(vx)+2*r,Math.abs(vy)+2*r,0,0,b.type==='08-02'?.77:.98,
          {wire:true,ax,ay,az,vx,vy,vz:bz-az,inv:1/(vx*vx+vy*vy),rr:r*r});
      }
    }
  }
  if(spec.kind==='board')board();
  else {
    insert(0,0,spec.width,spec.height,-40,0,substrate);
    switch(spec.kind){
      case 'wafer':lithography(0,0);break;
      case 'grid':grid();break;
      // Central crop of the Phase I step. At the Phase I edge datum x=.32
      // the film starts at x=0; neither exclusion band enters this field.
      case 'film':insert(halfX/2,0,halfX,spec.height,0,spec.nm/1000,metal);break;
      case 'array':
        for(const [x,y] of spec.marks){
          const side=Math.sign(x);
          insert(side*320,y,460,13,0,.15,.62);
          ring(x,y,38,0,0,.25,metal);ring(x,y,52,49,0,.18,.43);
        }
        break;
      case 'plate':plate();break;
    }
  }

  function read(x,y,low=-Infinity,high=Infinity,hits=null){
    read.top=-Infinity;
    if(!(Math.abs(x)<=halfX&&Math.abs(y)<=halfY))return 0;
    const list=cells[Math.floor((y+halfY)/cell)*cols+Math.floor((x+halfX)/cell)];
    let response=0;
    for(let i=0;i<list.length;i++){
      const p=list[i],a=x-p.x,b=y-p.y;
      if(Math.abs(a)>p.w||Math.abs(b)>p.h)continue;
      let lo=p.lo,hi=p.hi;
      if(p.angle){
        if(Math.abs(a*p.c+b*p.s)>p.u||Math.abs(b*p.c-a*p.s)>p.v)continue;
      }else if(p.outer){
        const r=a*a+b*b;
        if(r>p.outer||r<p.inner)continue;
      }else if(p.wire){
        const dx=x-p.ax,dy=y-p.ay;
        const t=Math.max(0,Math.min(1,(dx*p.vx+dy*p.vy)*p.inv));
        const r2=p.rr-(dx-p.vx*t)**2-(dy-p.vy*t)**2;
        if(r2<0)continue;
        const r=Math.sqrt(r2),z=p.az+p.vz*t;
        lo=z-r;hi=z+r;
      }
      if(lo>high||hi<=low)continue;
      if(hits)hits.push([lo,hi,p.m]);
      if(hi>=read.top){read.top=hi;response=p.m;}
    }
    return response;
  }
  return read;
}

// One index per immutable snapshot. The scene and archive can share this
// function without persisting meshes, typed arrays or raster caches.
export function detector(spec){
  let read=cache.get(spec);
  if(!read&&spec.format===format){read=atlasDetector(spec);cache.set(spec,read);}
  if(!read){read=spec.kind==='probe'?probeDetector(spec):compile(spec);cache.set(spec,read);}
  return read;
}
export function sample(spec,x,y,z){
  return z==null?detector(spec)(x,y):detector(spec)(x,y,z,z);
}
export function heightAt(spec,x,y){
  const read=detector(spec);read(x,y);
  return read.top===-Infinity?null:read.top;
}

export function column(spec,x,y){
  const hits=[];
  detector(spec)(x,y,-Infinity,Infinity,hits);
  if(hits.length<=1)return hits;
  // Clip the underlying material to the outline of each embedded feature,
  // yielding a non-overlapping list even at rounded joins and bond feet.
  const edges=[...new Set(hits.flatMap(([a,b])=>[a,b]))].sort((a,b)=>a-b);
  const out=[];
  for(let i=1;i<edges.length;i++){
    const a=edges[i-1],b=edges[i],z=(a+b)/2;
    let best=-Infinity,m;
    for(const [l,h,value] of hits)if(z>=l&&z<=h&&h>=best){best=h;m=value;}
    if(m===undefined)continue;
    const prev=out.at(-1);
    if(prev&&prev[1]===a&&prev[2]===m)prev[1]=b;
    else out.push([a,b,m]);
  }
  return out;
}
