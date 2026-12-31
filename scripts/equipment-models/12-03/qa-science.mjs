// Independent scientific proof. Use the immutable original solver as the
// authoritative numerical fixture, not the new session or phantom renderer.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/12-03/solver.mjs';
const H=b=>createHash('sha256').update(b).digest('hex'),keys=(o,k)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const flags={synthetic:true,physical:false,acquisition:false,calibrated:false};
const payloads=['cycle','measure','reset'];
export function replay(raw){
 let events=[];if(raw!==null){
  assert.equal(typeof raw,'string');assert(Buffer.byteLength(raw)<=131072);
  const j=JSON.parse(raw);assert(keys(j,['schema','fixture','flags','events','checkpoint'])&&j.schema==='bts.12-03.phantom-journal.v1'&&j.fixture==='BTS-SYN-GAUSS-12-03/analytic-r1');
  assert.deepEqual(j.flags,flags);events=j.events;assert(Array.isArray(events)&&events.length<=512);
 }
 let state=solver.blank();
 for(const e of events){
  assert(keys(e,['type','payload'])&&typeof e.type==='string');
  if(payloads.includes(e.type))assert.equal(e.payload,null);
  else if(e.type==='orientation')assert(typeof e.payload==='string'&&Object.hasOwn(solver.orientations,e.payload));
  else if(e.type==='channel')assert(typeof e.payload==='string'&&Object.hasOwn(solver.channels,e.payload));
  else if(e.type==='slice')assert(Number.isInteger(e.payload)&&e.payload>=0);else assert.fail('Unknown typed action');
  state=solver.action(state,e);
 }
 const checkpoint={orientation:state.orientation,channel:state.channel,index:state.index,revision:state.revision,reported:state.report!==null};
 const canonical=JSON.stringify({schema:'bts.12-03.phantom-journal.v1',fixture:'BTS-SYN-GAUSS-12-03/analytic-r1',flags,events,checkpoint});
 if(raw!==null)assert.equal(raw,canonical);
 const q=solver.section(state.orientation,state.index,state.channel);
 return {raw,canonical,sequence:events.length,checkpoint,plane:q,report:state.report,profile:[0,1,2].map(i=>solver.halfWidth(i,state.channel))};
}
const widthTarget=[.4709640090061899,.5651568108074278,.9419280180123798],widthTol=[.016,.019,.030],axis='XYZ';
function scientificIndex(index,channel){
 const x=index.map((n,i)=>[-2,-2.16,-3][i]+n*[.1,.12,.2][i]);
 return channel==='background'?.04:.04+Math.exp(-.5*x.reduce((a,v,i)=>a+(v/[.2,.24,.4][i])**2,0));
}
export function sections(raw){
 const r=replay(raw),p=r.plane,ori=solver.orientations[p.orientation],cross=solver.phantom.centerIndex.slice();cross[ori.fixed]=p.fixedIndex;
 const crossUm=solver.xyz(cross),lo=solver.phantom.originUm.map((u,i)=>u-solver.phantom.spacingUm[i]/2),hi=lo.map((u,i)=>u+solver.phantom.shape[i]*solver.phantom.spacingUm[i]);
 assert.equal(solver.intensity(cross,p.channel),scientificIndex(cross,p.channel));
 const panes=Object.keys(solver.orientations).map(name=>{
  const t=solver.orientations[name],[u,v]=t.display,q=solver.section(name,cross[t.fixed],p.channel);
  const [nx,ny]=q.shape;assert.equal(q.values.length,nx*ny);
  for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const index=cross.slice();index[u]=x;index[v]=y;assert(Math.abs(q.values[x+nx*y]-scientificIndex(index,p.channel))<=2e-15)}
  assert.equal(q.values[cross[v]*nx+cross[u]],solver.intensity(cross,p.channel));
  const corners=[[lo[u],lo[v]],[hi[u],lo[v]],[hi[u],hi[v]],[lo[u],hi[v]]].map(([a,b])=>{let w=[0,0,0];w[t.fixed]=crossUm[t.fixed];w[u]=a;w[v]=b;return w.map(x=>x*.04)});
  return {name,q,selected:name===p.orientation,crossIndex:[cross[u],cross[v]],corners};
 });
 if(p.channel==='signal')for(let i=0;i<3;i++)assert(Math.abs(r.profile[i].widthUm-widthTarget[i])<=widthTol[i]);
 else assert(r.profile.every(w=>w.widthUm===null&&w.crossingsUm===null));
 return {r,panes,cross,crossUm,lo,hi};
}
const colors=theme=>theme==='dark'?{base:[35,34,31],signal:[237,224,195],ink:'#f3e9d2',accent:'#c19a61',grid:'#80746a'}:{base:[231,222,206],signal:[57,49,38],ink:'#252522',accent:'#a76d34',grid:'#aca38e'};
function color(value,theme){const C=colors(theme),u=Math.max(0,Math.min(1,value-.04));return [...C.base.map((a,i)=>Math.round(a+(C.signal[i]-a)*u)),255]}
function nativeRGBA(receipt){
 assert(Number.isInteger(receipt.width)&&receipt.width>0&&Number.isInteger(receipt.height)&&receipt.height>0&&typeof receipt.rgba==='string');
 const b=Buffer.from(receipt.rgba,'base64');assert.equal(b.toString('base64'),receipt.rgba);assert.equal(b.length,receipt.width*receipt.height*4);return b;
}
export function proveTexture(raw,theme,orientation,receipt){
 const q=sections(raw).panes.find(x=>x.name===orientation)?.q;assert(q);
 assert.deepEqual([receipt.width,receipt.height],q.shape);const [nx,ny]=q.shape,b=nativeRGBA(receipt);
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let p=4*(i+nx*(ny-1-j));assert.deepEqual([...b.subarray(p,p+4)],color(q.values[i+nx*j],theme))}
 return {samples:nx*ny,sha256:H(b)};
}
export function provePlot(raw,theme,receipt){
 const p=sections(raw),q=p.r.plane,[nx,ny]=q.shape,[dx,dy]=q.spacingUm,[w,h]=[receipt.width,receipt.height];assert.deepEqual([w,h],[700,430]);
 const b=nativeRGBA(receipt),scale=Math.min((w-60)/(nx*dx),(h-75)/(ny*dy)),sx=dx*scale,sy=dy*scale,x=(w-nx*sx)/2,y=(h+ny*sy)/2-10;
 const [cu,cv]=p.panes.find(v=>v.selected).crossIndex;let tested=0;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){if(i===cu||j===cv)continue;const px=Math.floor(x+(i+.5)*sx),py=Math.floor(y-(j+.5)*sy),k=4*(px+py*w);assert.deepEqual([...b.subarray(k,k+4)],color(q.values[i+nx*j],theme));tested++}
 assert.equal(tested,(nx-1)*(ny-1));
 const readPixel=(xx,yy)=>[...b.subarray(4*(Math.floor(xx)+Math.floor(yy)*w),4*(Math.floor(xx)+Math.floor(yy)*w)+4)];
 const rgb=v=>[parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16),255],C=colors(theme);
 // At the independent midpoint of the three-pixel scale stroke the exact
 // native ink must exist; this is not merely a metadata assertion.
 assert.deepEqual(readPixel(w-30-.25*scale,h-18),rgb(C.ink));
 const accent=rgb(C.accent),crosshair=[x+(cu+.5)*sx,y-(cv+.5)*sy];let strokes=0;
 // One-pixel strokes can straddle native pixel centers. Require a real
 // accent blend on the precisely intersected cell, away from the crossing.
 for(const [axis,indices]of [['v',[cu,cv===0?ny-2:1]],['h',[cu===0?nx-2:1,cv]]]){
  const [i,j]=indices,base=color(q.values[i+nx*j],theme),px=x+(i+.5)*sx,py=y-(j+.5)*sy;
  const candidates=axis==='v'?[readPixel(px-1,py),readPixel(px,py),readPixel(px+1,py)]:[readPixel(px,py-1),readPixel(px,py),readPixel(px,py+1)];
  assert(candidates.some(actual=>{let largest=0,k=0;for(let z=0;z<3;z++){let d=Math.abs(accent[z]-base[z]);if(d>largest){largest=d;k=z}}
   if(largest<10)return false;const f=(actual[k]-base[k])/(accent[k]-base[k]);return f>=.18&&f<=1.03&&actual[3]===255&&actual.slice(0,3).every((v,z)=>Math.abs(v-(base[z]+(accent[z]-base[z])*f))<=3)}),{axis,indices,candidates,base,accent});strokes++;
 }
 assert.equal(strokes,2);
 // The excluded union is exactly the real crosshair row/column, not a
 // tolerance around sample boundaries. Independently record its projected point.
 return {tested,total:nx*ny,excludedCrosshair:nx+ny-1,crosshair:[x+(cu+.5)*sx,y-(cv+.5)*sy],scaleBar:[w-30-.5*scale,w-30,h-18],sha256:H(b)};
}
export function proveProfile(raw,theme,actual){
 const {plane:p}=replay(raw),C=colors(theme),expected=[];
 const make=(tag,attrs,text='')=>expected.push({tag,attributes:Object.fromEntries(Object.entries(attrs).map(([k,v])=>[k,String(v)])),text});
 for(let i=0;i<3;i++){
  let ix=solver.phantom.centerIndex.slice(),values=Array.from({length:solver.phantom.shape[i]},(_,j)=>{ix[i]=j;return solver.intensity(ix,p.channel)}),coord=values.map((_,j)=>solver.phantom.originUm[i]+j*solver.phantom.spacingUm[i]);
  const left=88,right=581,y=15+i*80,base=y+51,min=coord[0],max=coord.at(-1),X=v=>left+(v-min)/(max-min)*(right-left),Y=v=>base-(v-.04)*48;
  make('line',{x1:left,y1:base,x2:right,y2:base,stroke:C.grid});make('text',{x:7,y:y+24},axis[i]+' µm');
  make('polyline',{points:values.map((v,k)=>X(coord[k])+','+Y(v)).join(' '),fill:'none',stroke:C.ink,'stroke-width':1.5});
  const width=solver.halfWidth(i,p.channel);if(width.crossingsUm){const [a,b]=width.crossingsUm;make('line',{x1:X(a),x2:X(b),y1:Y(.54),y2:Y(.54),stroke:C.accent,'stroke-width':2})}
  make('text',{x:left,y:base+23},min.toFixed(2));make('text',{x:right,y:base+23,'text-anchor':'end'},max.toFixed(2));
 }assert.deepEqual(actual,expected);return expected.length;
}
export function exactCSV(raw){const r=replay(raw);assert(r.report);return solver.csv(r.report)}
export function seedRows(codec){
 const e=(type,payload=null)=>({type,payload});
 const lists=[[],[e('measure')],[e('cycle'),e('measure')],[e('cycle'),e('cycle'),e('measure')],[e('slice',0),e('measure')],[e('orientation','XZ'),e('slice',36),e('measure')],[e('orientation','YZ'),e('slice',40),e('measure')],[e('channel','background'),e('measure')],[e('orientation','XZ'),e('channel','background'),e('measure')],[e('orientation','YZ'),e('channel','background'),e('slice',0),e('measure')],[e('measure'),e('cycle'),e('measure')],[e('cycle'),e('reset'),e('measure')],[e('orientation','YZ'),e('reset'),e('measure')],[e('measure'),e('slice',0)]];
 return lists.map(events=>{const raw=events.reduce((v,x)=>codec.appendRaw(v,x),null),s=sections(raw);assert.deepEqual(codec.inspection(raw).report,s.r.report);return {raw,checkpoint:s.r.checkpoint,sequence:s.r.sequence,planeSHA:H(JSON.stringify(s.r.plane)),reportSHA:s.r.report?H(JSON.stringify(s.r.report)):null,centerWidths:s.r.profile,crossIndex:s.cross,crossUm:s.crossUm,sectionSHAs:s.panes.map(p=>H(JSON.stringify(p.q)))}});
}
