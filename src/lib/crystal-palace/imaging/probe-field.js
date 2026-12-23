// The microscope observes the contact selected on the indexing adapter.
// XY stays in micrometres. The 64D uses its etched reticle; other mapped
// probes use area-equivalent contact disks, explicitly a projection.
import {origin,selected,visibleSite} from '../foundry/device.js';
const cache=new WeakMap();
const half=1060;
function crop(poly,cx,cy){
  let points=poly.map(([x,y])=>[x-cx,y-cy]);
  for(const i of [0,1])for(const side of [-1,1]){
    const out=[];
    let p=points.at(-1);
    for(const q of points){
      const a=side*p[i]-half,b=side*q[i]-half;
      if((a<=0)!==(b<=0)){
        const r=a/(a-b);
        out.push([p[0]+r*(q[0]-p[0]),p[1]+r*(q[1]-p[1])]);
      }
      if(b<=0)out.push(q);
      p=q;
    }
    points=out;
  }
  return points;
}
export function probeSnapshot(s,snapshot){
  const p=s.lab?.probe;
  if(!p)return null;
  const hit=cache.get(p);
  if(hit?.channel===p.channel&&hit.revision===p.rev)return hit;
  const packet=origin(s),g=packet.geometry,start=selected(s);
  if(!visibleSite(start))return null;
  const {xUm:cx,yUm:cy}=start;
  const sites=[],metal=[];
  for(const q of packet.contacts){
    const poly=g.metalPolysUm?.[q.id-1];
    if(poly){
      const xy=crop(poly,cx,cy);
      if(xy.length)metal.push([q.id,xy]);
    }
    if(!visibleSite(q))continue;
    const x=q.xUm-cx,y=q.yUm-cy,r=Math.sqrt(q.areaUm2/Math.PI);
    if(Math.max(Math.abs(x),Math.abs(y))>half+Math.max(25,r))continue;
    const path=selected(s,q.id-p.channel);
    sites.push({id:q.id,x,y,r,open:path.open,residue:q.id===g.siteFilmId?g.siteFilmNm:0,
      cracked:p.wear.contacts.some(c=>c.id===q.id&&c.open)});
  }
  const spec=snapshot('rec-probe','probe',p.serial,p.rev,{
    width:half*2,height:half*2,channel:p.channel,origin:[cx,cy],nm:p.thicknessNm??0,
    marks:sites.map(t=>[t.x,t.y]),sites,metal,outline:g.outlineUm?crop(g.outlineUm,cx,cy):null,
    opening:g.siteOpeningUm,offset:g.offsetUm,side:g.sideUm??0,depth:g.siliconUm,
    lower:g.bottomNm,upper:g.topNm,labels:packet.materials,defects:packet.defects,
    fidelity:metal.length?'Etched contact field':'Area-equivalent projection'
  });
  cache.set(p,spec);
  return spec;
}

// Horizontal scan-line crossings. Split the etched contour into vertical
// bins once, so per-pixel tests never walk the entire 64-channel mask.
function edges(spec){
  const bins=Array.from({length:64},()=>[]),bin=y=>Math.max(0,Math.min(63,Math.floor((y+half)*32/half)));
  for(const [id,poly] of [[0,spec.outline??[]],...spec.metal]){
    let p=poly.at(-1);
    for(const q of poly){
      if(p[1]!==q[1]){
        const e={id,y:p[1],x:p[0],slope:(q[0]-p[0])/(q[1]-p[1]),
          min:Math.min(p[1],q[1]),max:Math.max(p[1],q[1])};
        for(let i=bin(e.min);i<=bin(e.max);i++)bins[i].push(e);
      }
      p=q;
    }
  }
  const rows=new Map();
  return y=>{
    const hit=rows.get(y);
    if(hit)return hit;
    const cuts=new Map();
    for(const e of bins[bin(y)])if(e.min<=y&&y<e.max){
      if(!cuts.has(e.id))cuts.set(e.id,[]);
      cuts.get(e.id).push(e.x+(y-e.y)*e.slope);
    }
    const segments=[],boundary=[];
    for(const [id,list] of cuts){
      list.sort((a,b)=>a-b);
      for(let i=0;i+1<list.length;i+=2)(id?segments:boundary).push([list[i],list[i+1],id]);
    }
    segments.sort((a,b)=>a[0]-b[0]);
    const active=spec.sites.filter(a=>Math.abs(y-a.y)<=(spec.opening?Math.max(20,spec.opening[1]):a.r));
    const row={segments,boundary,active};
    if(rows.size>=1024)rows.clear();
    rows.set(y,row);return row;
  };
}
export function probeDetector(spec){
  const rowAt=edges(spec);
  const [dx,dy]=spec.offset??[0,0],w=spec.opening?.[0]/2,h=spec.opening?.[1]/2;
  const ti=spec.metal.length?.010:0,film=spec.nm/1000,upper=(spec.upper??0)/1000,lower=(spec.lower??0)/1000;
  // The same detector contract drives stereo, optical and volume scenes.
  // A 2D footprint without thickness carries no inferred buried layers.
  function read(x,y,low=-Infinity,high=Infinity,hits=null){
    read.top=-Infinity;
    if(Math.max(Math.abs(x),Math.abs(y))>half)return 0;
    const {segments,boundary,active}=rowAt(y);
    if(spec.outline&&!boundary.some(([a,b])=>x>=a+spec.side&&x<=b-spec.side))return 0;
    let response=0;
    function layer(a,b,value){
      if(a>high||b<=low||a===b)return;
      if(hits)hits.push([a,b,value]);
      read.top=b;response=value;
    }
    if(spec.depth)layer(-spec.depth-lower,-lower,.19);
    if(lower)layer(-lower,0,.31);
    if(!spec.metal.length){
      const contact=active.some(q=>(q.x-x)**2+(q.y-y)**2<=q.r*q.r&&q.r>0);
      if(contact&&film)layer(0,film,.9);
      else if(low<=0&&high>=0){read.top=0;response=contact?.9:.18;}
      return response;
    }
    let i=0,j=segments.length;
    while(i<j){
      const m=(i+j)>>1;
      if(segments[m][0]>x)j=m;else i=m+1;
    }
    const seg=segments[i-1];
    // Synthetic failure marker is a gap on the damaged line just below
    // its aperture. A pre-existing electrical open alone has no such gap.
    const track=seg&&x<=seg[1]&&!active.some(a=>a.cracked&&a.id===seg[2]&&Math.abs(y-a.y+14)<1.5);
    const aperture=active.find(a=>Math.abs(x-a.x-dx)<=w&&Math.abs(y-a.y-dy)<=h);
    const exposed=aperture?.r>0;
    const top=track?2*ti+film:0;
    if(track){
      layer(0,ti,.58);layer(ti,ti+film,.92);layer(ti+film,top,exposed?.87:.64);
    }
    if(!exposed)layer(top,top+(aperture?.residue?aperture.residue/1000:upper),track?.47:.28);
    return response;
  }
  return read;
}
