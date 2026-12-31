// Authored dry geometric inspection; not Form 4 process or printability.
export const ENVELOPE=Object.freeze({min:Object.freeze([-100000,-62500,0]),max:Object.freeze([100000,62500,210000])});
export const FIXTURE=Object.freeze({id:'BTS-F4-RECTANGULAR-COUPON-A',dimensionsUm:Object.freeze([10000,8000,1000])});
export const ORIENTATIONS=Object.freeze({flat:Object.freeze([1,0,0,0,1,0,0,0,1]),'edge-x':Object.freeze([0,0,1,0,1,0,-1,0,0]),'edge-y':Object.freeze([1,0,0,0,0,1,0,-1,0])});
export const SPACINGS=Object.freeze([25,50,100,200]),PLACEMENTS=Object.freeze(['center','right-touch','right-outside']),ELEVATIONS=Object.freeze(['base','raised']),SUPPORTS=Object.freeze(['none','touch','overlap','gap']);
export const SCOPE='Authored dry fixture geometry and nominal maximum envelope only; not printer execution, printability, resin, calibration, implant or tissue safety.';
const own=(o,k)=>Object.hasOwn(o,k),int=Number.isSafeInteger,fail=m=>{throw new Error(m)};
const axis='XYZ';
const mkBox=(id,min,max)=>({id,min,max});
const size=b=>b.max.map((x,i)=>x-b.min[i]);
const area=([x,y])=>x*y;
const xy=(b)=>({id:b.id,min:b.min.slice(0,2),max:b.max.slice(0,2),areaUm2:area(size(b))});
export function rotate(v,m){return [0,1,2].map(i=>m[i*3]*v[0]+m[i*3+1]*v[1]+m[i*3+2]*v[2])}
export function dimensions(orientation){
 if(typeof orientation!=='string'||!own(ORIENTATIONS,orientation))fail('Unknown authored orthogonal orientation.');
 const m=ORIENTATIONS[orientation],d=FIXTURE.dimensionsUm;return [0,1,2].map(i=>Math.abs(m[i*3])*d[0]+Math.abs(m[i*3+1])*d[1]+Math.abs(m[i*3+2])*d[2])
}
export function defaultSlice(){return {orientation:'flat',spacingUm:100,placement:'center',elevation:'base',support:'none',index:0,revision:0,report:null}}
export function geometry(s){
 const d=dimensions(s.orientation);
 if(!SPACINGS.includes(s.spacingUm)||!PLACEMENTS.includes(s.placement)||!ELEVATIONS.includes(s.elevation)||!SUPPORTS.includes(s.support)||s.elevation==='base'&&s.support!=='none')fail('Invalid bounded geometric configuration.');
 const x=s.placement==='center'?0:ENVELOPE.max[0]-d[0]/2+(s.placement==='right-outside'?1000:0),z=s.elevation==='base'?0:1000;
 const part=mkBox('part',[x-d[0]/2,-d[1]/2,z],[x+d[0]/2,d[1]/2,z+d[2]]);
 const matrix=ORIENTATIONS[s.orientation],center=[x,0,z+d[2]/2];
 const half=FIXTURE.dimensionsUm.map(v=>v/2);
 const rawVertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(p=>p.map((v,i)=>v*half[i]));
 const verticesUm=rawVertices.map(v=>rotate(v,matrix).map((x,i)=>x+center[i]));
 const triangles=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
 const min=part.min,max=part.max;if(!verticesUm.every(v=>v.every((x,i)=>int(x)&&(x===min[i]||x===max[i]))))fail('Nonmetric authored fixture mesh.');
 const posts=[];
 if(s.support!=='none'){
  const w=Math.min(400,Math.floor(Math.min(d[0],d[1])/4/2)*2),h=w/2,top={touch:z,overlap:z+100,gap:z-200}[s.support];
  for(const u of [-1,1])for(const v of [-1,1]){
   const cx=x+u*d[0]/4,cy=v*d[1]/4;
   posts.push(mkBox('post-'+posts.length,[cx-h,cy-h,0],[cx+h,cy+h,top]))
  }
 }
 const maxZ=Math.max(part.max[2],...posts.map(b=>b.max[2]));const count=Math.ceil(maxZ/s.spacingUm);
 if(!int(count)||count<1||count>440)fail('Authored finite slice limit.');
 return {orientation:s.orientation,orientationMatrix:[...matrix],part,verticesUm,triangles,posts,maxZUm:maxZ,sliceCount:count}
}
export function signedFaces(box){
 return axis.split('').map((a,i)=>({axis:a,minusUm:box.min[i]-ENVELOPE.min[i],plusUm:ENVELOPE.max[i]-box.max[i]}))
}
export function envelopeResult(g){
 const all=[g.part,...g.posts],bounds=mkBox('assembly',[0,1,2].map(i=>Math.min(...all.map(b=>b.min[i]))),[0,1,2].map(i=>Math.max(...all.map(b=>b.max[i]))));
 const faces=signedFaces(bounds),minimumUm=Math.min(...faces.flatMap(x=>[x.minusUm,x.plusUm]));return {bounds,faces,minimumUm,status:minimumUm<0?'outside':minimumUm===0?'touching':'inside'}
}
export function contactGeometry(g){
 return g.posts.map(p=>{
  const overlapXY=[0,1].map(i=>Math.max(0,Math.min(p.max[i],g.part.max[i])-Math.max(p.min[i],g.part.min[i]))),areaUm2=area(overlapXY),gapUm=g.part.min[2]-p.max[2],overlapZUm=Math.max(0,Math.min(p.max[2],g.part.max[2])-Math.max(p.min[2],g.part.min[2]));
  return {id:p.id,projectedAreaUm2:areaUm2,signedGapUm:gapUm,contactAreaUm2:gapUm===0?areaUm2:0,overlapVolumeUm3:areaUm2*overlapZUm,state:!areaUm2?'miss':gapUm>0?'gap':gapUm===0?'face-touch':'overlap'}
 })
}
export function sliceAt(g,spacingUm,index){
 if(!SPACINGS.includes(spacingUm)||!int(index)||index<0||index>=g.sliceCount||Math.ceil(g.maxZUm/spacingUm)!==g.sliceCount)fail('Invalid logical layer index.');
 const lo=index*spacingUm,hi=lo+spacingUm,mid2=lo+hi;
 const intersects=b=>2*b.min[2]<=mid2&&mid2<2*b.max[2];
 const part=intersects(g.part)?xy(g.part):null,posts=g.posts.filter(intersects).map(xy);
 return {index,lowerUm:lo,upperUm:hi,midpointUm2:mid2,part,posts,partAreaUm2:part?.areaUm2??0,postAreaUm2:posts.reduce((n,p)=>n+p.areaUm2,0)}
}
export function sliceResult(s){
 const g=geometry(s);const current=sliceAt(g,s.spacingUm,s.index);
 const rows=Array.from({length:g.sliceCount},(_,i)=>sliceAt(g,s.spacingUm,i));
 const partOccupied=rows.filter(r=>r.part!==null).length,postOccupied=rows.filter(r=>r.posts.length).length;
 return {geometry:g,current,summary:{partOccupied,postOccupied,totalSampled:rows.length,emptySampled:rows.filter(r=>!r.part&&!r.posts.length).length,nominalEnvelopeLayerCount:ENVELOPE.max[2]/s.spacingUm,partVolumeUm3:size(g.part).reduce((a,b)=>a*b,1)},envelope:envelopeResult(g),contacts:contactGeometry(g),scope:SCOPE}
}
export function inspect(s){
 const v=sliceResult(s);return {schema:'bts.form4.synthetic-geometric-slices.v1',deviceId:'06-04',fixture:FIXTURE.id,revision:s.revision+1,orientation:s.orientation,spacingUm:s.spacingUm,placement:s.placement,elevation:s.elevation,support:s.support,index:s.index,envelopeNominalUm:ENVELOPE,geometry:v.geometry,layerRule:'half-open Z bins; sample at exact center, midpointUm2 is doubled micron coordinate',layers:Array.from({length:v.geometry.sliceCount},(_,i)=>sliceAt(v.geometry,s.spacingUm,i)),selected:v.current,summary:v.summary,envelope:v.envelope,contacts:v.contacts,scope:SCOPE}
}
export function sliceAction(s,{type,payload}){
 if(type==='slice-reset'){if(payload!==null)fail('Unexpected payload.');return defaultSlice()}
 if(type==='slice-inspect'){if(payload!==null)fail('Unexpected payload.');return {...s,revision:s.revision+1,report:inspect(s)}}
 if(type==='slice-next'){
  if(payload!==null)fail('Unexpected payload.');const g=geometry(s);return {...s,index:(s.index+1)%g.sliceCount,report:null}
 }
 const fields={'slice-orientation':'orientation','slice-spacing':'spacingUm','slice-placement':'placement','slice-elevation':'elevation','slice-support':'support','slice-index':'index'};
 const k=fields[type];if(!own(fields,type))fail('Unknown geometric action.');
 const n={...s,[k]:payload,report:null};if(k!=='index')n.index=0;
 if(k==='elevation'&&payload==='base')n.support='none';
 const g=geometry(n);sliceAt(g,n.spacingUm,n.index);return n
}
export function sliceCSV(report){
 if(!report||report.schema!=='bts.form4.synthetic-geometric-slices.v1')fail('No current synthetic geometry report.');
 return ['index,lower_um,upper_um,midpoint_um_times2,part_area_um2,post_area_um2,part_count,post_count',...report.layers.map(r=>[r.index,r.lowerUm,r.upperUm,r.midpointUm2,r.partAreaUm2,r.postAreaUm2,Number(r.part!==null),r.posts.length].join(','))].join('\n')+'\n'
}
