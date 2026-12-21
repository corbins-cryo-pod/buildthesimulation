// The screen and the physical volume display both consume the recorded
// samples. No part of the presentation path reads a newer copy of the device.
import * as T from 'three';
import {joint} from '../culture/fixtures-geometry.js';
import {consoleId,instruments,isStack,sliceRaster,orthogonal,position} from './volume.js';
import {loaded} from './session.js';

const ink='#101f2d',steel='#263f54',aqua='#73edcf',muted='#a2becf',paper='#fff3d9',amber='#ffc16e',alert='#ff816c';
const dryLabels={
  '13-08':'Drift blur · simulated',
  '13-09':'Matrix contrast proxy',
  '13-10':'Edge dilation proxy',
  '13-11':'Virtual strain test',
  '13-12':'Radial mask proxy'
};
function tile(ctx,image,x,y,w,h){
  if(!image.valid)return;
  // Reuse one small transfer canvas per screen. Keep integer pixels visible
  // through the projection instead of blurring over unsampled positions.
  const q=image.pixels;
  let scratch=transfers.get(ctx);
  if(!scratch&&typeof document!=='undefined'){
    scratch=document.createElement('canvas');transfers.set(ctx,scratch);
  }
  const c=scratch?.getContext('2d');
  if(!c?.createImageData)return;
  if(scratch.width!==image.width)scratch.width=image.width;
  if(scratch.height!==image.height)scratch.height=image.height;
  const im=c.createImageData(image.width,image.height);
  if(!im?.data)return;
  const p=im.data;
  for(let i=0;i<q.length;i++){
    const v=q[i],j=i*4;
    p[j]=v;p[j+1]=Math.min(255,v*1.045);p[j+2]=Math.min(255,v*1.08);p[j+3]=255;
  }
  c.putImageData(im,0,0);
  ctx.imageSmoothingEnabled=false;ctx.drawImage(scratch,x,y,w,h);
}
const transfers=new WeakMap();
function monitor(api,h,g,id,x,y,z,w){
  const stand=joint(g,'Imaging display · '+id,x,y,z);
  stand.rotation.x=-.116;
  h.box(stand,h.black,0,0,-.023,w+.025,w*9/16+.026,.036,.008);
  h.box(stand,h.steel,0,0,-.004,w+.009,w*9/16+.009,.005,.002);
  const surface=api.screen(stand,id+' · image field',0,0,0,w,w*9/16);
  const c=surface.getContext('2d');
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
  const type=(s,x,y,size,color=paper,width=710,right=false)=>{
    c.font='bold '+size+'px Arial, sans-serif';c.textAlign=right?'right':'left';
    c.textBaseline='middle';c.fillStyle=color;c.fillText(String(s),x,y,width);
  };
  function start(title,tag){
    rect(0,0,768,432,ink);rect(0,0,768,54,paper);
    type(title,18,28,33,ink,414);type(tag,748,28,30,ink,292,true);
  }
  function cross(x,y,w,h,px,py){
    rect(x+px*w-1,y,2,h,aqua);rect(x,y+py*h-1,w,2,aqua);
    rect(x+px*w-4,y+py*h-4,8,8,amber);
  }
  function blank(x,y,w,h){
    rect(x,y,w,h,steel);
    for(let i=1;i<8;i++)rect(x+i*w/8,y,1,h,'#4a6376');
    for(let i=1;i<5;i++)rect(x,y+i*h/5,w,1,'#4a6376');
    cross(x,y,w,h,.5,.5);
  }
  return {rect,type,blank,c,start,cross,refresh:()=>surface.refresh()};
}
export function instrumentDisplay(api,h,g,id){
  const ui=monitor(api,h,g,id,.122,.395,.171,.293);
  const {rect,type,c,start,blank,refresh}=ui;
  const [method,dial,values]=instruments[id];
  let last;
  return (s,held)=>{
    const q=s.lab.volume,deck=q.stations[id],job=q.running[id],item=loaded(s,id,held);
    const f=q.last[id],v=f?.volume,p=Math.floor((job?.progress??0)*32);
    const signature=[item,deck.locked,deck.target,deck.zoom,deck.setting,deck.skip,!!job,p,f?.n,s.lab.run].join('/');
    if(last===signature)return;
    last=signature;
    start(id+'   /   '+method,'DRY REPLICA');
    const val=values[deck.setting];
    type(dial+'   '+val,459,110,38,aqua,292);
    type((deck.origin?.label??'Centre')+'   ×'+2**deck.zoom,459,160,34,paper,292);
    if(isStack(id))type(deck.skip?'Skip #10':'17 sections',459,212,34,deck.skip?alert:muted,292);
    else type(dryLabels[id]??(id==='13-01'?'Edge contrast':'Transmission'),459,212,30,muted,286);
    if(job){
      blank(18,73,416,252);
      const n=job.frame.volume.planes;
      const i=Math.min(n-1,Math.floor(p*n/32));
      rect(18,73+p*7.7,416,5,amber);
      type(n>1?'Plane '+(i+1)+' / '+n:'Reading field',459,280,31,amber,296);
      rect(18,350,728,10,steel);rect(18,350,728*p/32,10,aqua);
      type('Acquiring   ·   '+Math.floor(p*100/32)+' %',19,396,37);
    }else if(f&&item===f.item){
      const rev=f.sample.revision;
      tile(c,sliceRaster(f),18,73,416,252);
      const length=f.view.fov<240?25:f.view.fov<600?50:200;
      rect(24,280,164,39,ink);rect(30,308,416*length/f.view.fov,4,paper);
      type(length+' µm',30,293,23,paper,148);
      type('Frame #'+f.n,459,266,34,amber,290);
      type('Mean   '+v.mean.toFixed(1),459,310,30,muted,290);
      type(f.sample.serial+'   r'+rev,20,353,29,aqua,372);
      type('Saved   '+v.setting+'   /   ×'+2**v.zoom,749,353,29,muted,340,true);
      type(v.planes===1?'Frame stored · release latch':v.missing!==null?'Gap #10 · inspect at 01-04':'Stack stored · view at 01-04',18,398,34,v.missing!==null?alert:paper);
    }else{
      blank(18,73,416,252);
      type(item?deck.locked?'LOCKED':'OPEN':'EMPTY',459,282,45,item?aqua:amber,288);
      type(!item?'Bring REF from 12-01 or a device':!deck.locked?'Slide LATCH to engage':'Set field and press SCAN',17,387,36,paper,733);
    }
    refresh();
  };
}

export function resliceDisplay(api,h,g){
  const ui=monitor(api,h,g,consoleId,.122,.396,.171,.297);
  const {rect,type,c,start,cross,refresh}=ui;
  let last;
  return q=>{
    const {stack:f,cursor:u}=q;
    const signature=[f?.n,u.i,u.j,u.index,u.angle,q.last[consoleId]?.n].join('/');
    if(last===signature)return;
    last=signature;
    start('01-04    /    RESLICE',f?f.sample.serial+'   #'+f.n:'NO SERIES');
    if(!f){
      type('Acquire a volume',25,158,56,aqua);
      type('Use 13-02 or 13-15 to scan a carrier',25,245,34,paper);
      type('Dry model   /   Z exaggerated',25,374,32,muted);
      refresh();return;
    }
    const {xz,yz,xy,i,j}=orthogonal(f,u),v=f.volume,pos=position(v,u);
    const ix=(i+.5)/v.width,iy=(j+.5)/v.height,iz=1-(u.index+.5)/v.planes;
    if(xy.valid){
      tile(c,xy,16,75,416,259);cross(16,75,416,259,ix,iy);
      type('XY',24,92,24,aqua,56);
    }else{
      rect(16,75,416,259,'#3e2429');
      for(let y=80;y<330;y+=13)rect(16,y,416,2,'#673339');
      type('NO PLANE '+(u.index+1),41,181,44,alert,360);
      type('Missing data preserved',41,236,29,paper,360);
    }
    for(const [rows,y,label,marker] of [[xz,80,'XZ',ix],[yz,217,'YZ',1-iy]]){
      const w=rows.find(Boolean).length;
      const pixels=new Uint8ClampedArray(w*v.planes);
      rows.forEach((r,k)=>{if(r)pixels.set(r,k*w);});
      tile(c,{valid:true,pixels,width:w,height:v.planes},449,y,301,113);
      if(v.missing!==null)rect(449,y+113*(v.planes-1-v.missing)/v.planes,301,113/v.planes,alert);
      cross(449,y,301,113,marker,iz);type(label,454,y+15,22,aqua,48);
    }
    const mm=n=>+(n.toFixed(3));
    type('X '+mm(pos.x)+'   Y '+mm(pos.y)+'   Z '+mm(pos.z)+' µm',17,359,32,paper,558);
    type((u.index+1)+' / '+v.planes,747,359,31,amber,147,true);
    type('ΔZ '+v.dz+' µm  ·  Z expanded',17,404,29,muted,419);
    type(v.missing!==null?'Missing #'+(v.missing+1):'All slices present',746,404,28,v.missing!==null?alert:aqua,287,true);
    refresh();
  };
}

// A compact 3-D voxel viewer physically rotates over the indexing wheel.
// Display samples are decimated in-plane, never along Z. A missing plane
// carries an empty red wire frame. It contributes no invented voxels.
export function cloud(h,p){
  const root=joint(p,'Registered volume',-.167,.312,.013);
  const xyz=joint(root,'Indexed voxel stage');
  const dim=.176,depth=.112,span=.236;
  const layer=joint(xyz,'Selected plane');
  const gap=joint(xyz,'Absent plane · no data');
  const cursor=joint(layer,'Cursor in specimen coordinates');
  for(const side of [-1,1]){
    for(const [plane,color] of [[layer,h.lamp],[gap,h.red]]){
      h.box(plane,color,0,0,side*depth/2,dim,.002,.002);
      h.box(plane,color,side*dim/2,0,0,.002,.002,depth);
    }
  }
  h.box(cursor,h.brass,0,0,0,.017,.003,.003);
  h.box(cursor,h.brass,0,0,0,.003,.003,.017);
  const count=65*41*17,geom=new T.BufferGeometry();
  const pos=new T.BufferAttribute(new Float32Array(3*count),3);
  const tint=new T.BufferAttribute(new Float32Array(3*count),3);
  geom.setAttribute('position',pos);geom.setAttribute('color',tint);
  geom.setDrawRange(0,0);
  const dots=new T.Points(geom,new T.PointsMaterial({size:.0028,vertexColors:true,transparent:true,opacity:.86,toneMapped:false}));
  dots.frustumCulled=false;dots.name='Acquired voxels';xyz.add(dots);
  const level=(k,n)=>(k/(n-1)-.5)*span;
  let previous;
  return q=>{
    const {stack:f,cursor:u}=q;
    root.visible=!!f;
    if(!f)return;
    const v=f.volume;
    xyz.rotation.y=u.angle*Math.PI/12;
    layer.position.y=level(u.index,v.planes);
    gap.visible=v.missing!==null;
    if(gap.visible)gap.position.y=level(v.missing,v.planes);
    cursor.position.set(dim*u.i/v.width,0,-depth*u.j/v.height);
    if(previous===f)return;
    previous=f;
    let n=0;
    const step=v.width>65?2:1;
    for(let k=0;k<v.planes;k++){
      const r=sliceRaster(f,k);
      if(!r.valid)continue;
      const cy=level(k,v.planes);
      for(let j=0;j<v.height;j+=step)for(let i=0;i<v.width;i+=step){
        const a=r.pixels[j*v.width+i]/255;
        if(a<.055)continue;
        pos.setXYZ(n,dim*((i+.5)/v.width-.5),cy,depth*((j+.5)/v.height-.5));
        if(a>.42)tint.setXYZ(n,a,.52*a,.155*a);
        else tint.setXYZ(n,.14*a,.96*a,1.7*a);
        n++;
      }
    }
    geom.setDrawRange(0,n);pos.needsUpdate=tint.needsUpdate=true;
  };
}
