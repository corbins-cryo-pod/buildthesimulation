// 08-02 · package-local, inert forward model. No equipment commands or process settings.
export const INPUT_SCHEMA = 'bts.wedge-pad-map.v1';
export const OUTPUT_SCHEMA = 'bts.wedge-assembly.v1';
export const FRAME = 'package-local-z-up';
export const DEVICE = '08-02';
const MODEL = 'parabolic-loop/1.0';
const EPS = 1e-9; // µm for dimension comparisons; not a physical uncertainty.
const trusted = new WeakSet();
const own = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
const freeze = o => {
  if (o && typeof o === 'object' && !Object.isFrozen(o)) {
    Object.values(o).forEach(freeze); Object.freeze(o);
  }
  return o;
};
const stocks = freeze({
  'ribbon-25x127': {id:'ribbon-25x127',shape:'ribbon',widthUm:127,thicknessUm:25,footLengthUm:150,footWidthUm:127},
  'wire-25': {id:'wire-25',shape:'round',widthUm:25,thicknessUm:25,footLengthUm:65,footWidthUm:35}
});
export const STOCKS = stocks;
const fail = (code,message) => { const e = new Error(message); e.code = code; throw e; };
const need = (v,c,m) => { if (!v) fail(c,m); };
const plain = x => !!x && typeof x === 'object' && !Array.isArray(x);
const id = x => typeof x === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,95}$/.test(x);
const num = (x,a,b) => typeof x==='number' && Number.isFinite(x) && x>=a && x<=b;
const vs = (v,n,lo,hi) => Array.isArray(v) && v.length===n && Array.from(v).every(x => num(x,lo,hi));
function register(state){freeze(state);trusted.add(state);return state;}
function checkState(s){need(trusted.has(s),'INVALID_STATE','Start with a validated assembly state.');}

export function createExample() {
  return {schema:INPUT_SCHEMA,units:'um',coordinateFrame:FRAME,sampleId:'package-fanout-01',revision:0,history:[],marginUm:15,
    pads:[{id:'PAD-A',netId:'SENSE-1',centerUm:[0,0,0],sizeUm:[200,180]},
          {id:'PAD-B',netId:'SENSE-1',centerUm:[500,0,0],sizeUm:[200,180]}],
    keepouts:[{id:'LID',minUm:[200,-50],maxUm:[300,50],topUm:115}]};
}
export const exampleSettings = () => ({fromPadId:'PAD-A',toPadId:'PAD-B',stockId:'ribbon-25x127',loopHeightUm:160});

// Require JSON data; deep-copy it without transporting arbitrary input fields to results.
// Imported history is descriptive only; only locally committed bonds may add connectivity.
function copyHistory(history) {
  need(Array.isArray(history)&&history.length<=256,'INVALID_HISTORY','History must be a list with at most 256 entries.');
  for(const entry of history){
    need(plain(entry),'INVALID_HISTORY','Each history entry must be a JSON object.');
  }
  let s; try {s=JSON.stringify(history);} catch {fail('INVALID_HISTORY','History must be JSON.');}
  need(s.length<=131072,'INVALID_HISTORY','History exceeds the supported size.');
  return JSON.parse(s);
}
export function validateInput(m) {
  need(plain(m)&&m.schema===INPUT_SCHEMA,'INVALID_SCHEMA','Choose a bts.wedge-pad-map.v1 JSON pad map.');
  need(m.units==='um' && m.coordinateFrame===FRAME,'INVALID_FRAME','Input must be package-local, Z up, in micrometres (um).');
  need(id(m.sampleId),'INVALID_SAMPLE','Use a sample ID of 1–96 ASCII letters, digits, dots, underscores, colons or hyphens.');
  need(Number.isSafeInteger(m.revision)&&m.revision>=0&&m.revision<Number.MAX_SAFE_INTEGER,'INVALID_REVISION','Invalid parent revision.');
  need(num(m.marginUm,0,100),'INVALID_MARGIN','Required vertical clearance must be 0–100 µm.');
  need(Array.isArray(m.pads)&&m.pads.length>=2&&m.pads.length<=256,'INVALID_PADS','Provide between 2 and 256 pads.');
  need(Array.isArray(m.keepouts)&&m.keepouts.length<=128,'INVALID_KEEPOUTS','Provide a list of at most 128 obstacles.');
  const ids = new Set();
  function add(i){need(id(i)&&!ids.has(i),'DUPLICATE_OR_INVALID_ID','All pad and obstacle IDs must be valid and unique.');ids.add(i);}
  const pads=Array.from(m.pads,p=>{
    need(plain(p),'INVALID_PAD','Each pad must be an object.'); add(p.id);
    need(id(p.netId),'INVALID_NET','Each pad must declare its intended electrical net ID.');
    need(vs(p.centerUm,3,-100000,100000)&&vs(p.sizeUm,2,1,10000),'INVALID_PAD','Pad requires finite X/Y/Z and positive rectangular size in µm.');
    return {id:p.id,netId:p.netId,centerUm:[...p.centerUm],sizeUm:[...p.sizeUm]};
  });
  for(let i=0;i<pads.length;i++)for(let j=i+1;j<pads.length;j++){
    const a=pads[i],b=pads[j];
    need(Math.abs(a.centerUm[0]-b.centerUm[0]) >= (a.sizeUm[0]+b.sizeUm[0])/2 ||
         Math.abs(a.centerUm[1]-b.centerUm[1]) >= (a.sizeUm[1]+b.sizeUm[1])/2,
         'OVERLAPPING_PADS','Pad interiors may not overlap in plan. This fixture does not support stacked pads.');
  }
  const keepouts=Array.from(m.keepouts,k=>{
    need(plain(k),'INVALID_KEEPOUT','Each obstacle must be an object.'); add(k.id);
    need(vs(k.minUm,2,-100000,100000)&&vs(k.maxUm,2,-100000,100000)&&k.maxUm.every((n,i)=>n>k.minUm[i])&&num(k.topUm,-100000,100000),'INVALID_KEEPOUT','Obstacle requires ordered finite XY bounds and a finite top height.');
    return {id:k.id,minUm:[...k.minUm],maxUm:[...k.maxUm],topUm:k.topUm};
  });
  return {schema:INPUT_SCHEMA,units:'um',coordinateFrame:FRAME,sampleId:m.sampleId,revision:m.revision,history:copyHistory(m.history??[]),marginUm:m.marginUm,pads,keepouts};
}
export function createAssembly(input=createExample()) {
  const m=validateInput(input);
  return register({input:m,revision:m.revision,pending:null,bonds:[],history:[...m.history]});
}
function operation(state,settings) {
  need(plain(settings),'INVALID_SETTINGS','Choose two pads, a stock and a loop height.');
  const {fromPadId,toPadId,stockId,loopHeightUm}=settings;
  const find = i => state.input.pads.find(p => p.id===i);
  const a=find(fromPadId),b=find(toPadId);
  need(a&&b,'PAD_NOT_FOUND','Choose endpoints from the mounted input pad map.');
  need(a!==b,'SAME_PAD','First and second endpoints must be different pads.');
  need(typeof stockId==='string'&&own(stocks,stockId),'UNKNOWN_STOCK','Select one of the documented virtual stock geometries.');
  need(num(loopHeightUm,30,400),'INVALID_LOOP','Teaching range for midpoint centerline apex: 30–400 µm.');
  const [ax,ay,az]=a.centerUm,[bx,by,bz]=b.centerUm;
  const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy);
  need(L>=250-EPS&&L<=2000+EPS,'SPAN_OUT_OF_RANGE','Supported horizontal span is 250–2000 µm.');
  const s=stocks[stockId], half=s.thicknessUm/2;
  // Finite-width plan sweep travels along dir; no artificial endcaps parallel to the span.
  const dir=[dx/L,dy/L],n=[-dir[1],dir[0]];
  const base=t=>az+(bz-az)*t;
  const point=t=>{const cz=base(t)+Math.max(half,4*loopHeightUm*t*(1-t));return {xUm:ax+dx*t,yUm:ay+dy*t,centerZUm:cz,lowerZUm:cz-half,upperZUm:cz+half};};
  const t0=(1-Math.sqrt(1-half/loopHeightUm))/2, t1=1-t0;
  return {a,b,s,ax,ay,dx,dy,L,dir,n,point,t0,t1,base,settings:{fromPadId,toPadId,stockId,loopHeightUm}};
}
// Clip the swept rectangular strip [t, lateral offset] to a box using four halfspaces.
// AABB expansion alone would overstate overlap for diagonal routes.
function overlapInterval(o,k){
  const h=o.s.widthUm/2;
  let poly=[[0,-h],[1,-h],[1,h],[0,h]];
  for(let axis=0;axis<2;axis++) for(const sign of [1,-1]){
    const bound=sign===1?k.minUm[axis]:k.maxUm[axis];
    const dist=v=>sign*((axis?o.ay:o.ax)+(axis?o.dy:o.dx)*v[0]+o.n[axis]*v[1]-bound);
    const out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);
      // Snap differences within roundoff to the boundary before interpolation.
      const A=Math.abs(da)<EPS?0:da,B=Math.abs(db)<EPS?0:db;
      if(A>=0)out.push(a);
      if((A<0&&B>0)||(A>0&&B<0)){
        const f=A/(A-B);out.push([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
      }
    }
    if(!out.length)return null;poly=out;
  }
  return [Math.min(...poly.map(p=>p[0])),Math.max(...poly.map(p=>p[0]))];
}
const shapeBox=(cx,cy,dir,u,v)=>({cx,cy,dir,u,v}); // u,v half-extents along dir and its perpendicular.
function touch(A,B){
  for(const [x,y] of [A.dir,[-A.dir[1],A.dir[0]],B.dir,[-B.dir[1],B.dir[0]]]){
    const r = q => q.u*Math.abs(q.dir[0]*x+q.dir[1]*y)+q.v*Math.abs(-q.dir[1]*x+q.dir[0]*y);
    if(Math.abs((B.cx-A.cx)*x+(B.cy-A.cy)*y)>r(A)+r(B)+EPS)return false;
  } return true;
}
const sweep=o=>shapeBox(o.ax+o.dx/2,o.ay+o.dy/2,o.dir,o.L/2,o.s.widthUm/2);
const foot=(p,o)=>shapeBox(p.centerUm[0],p.centerUm[1],o.dir,o.s.footLengthUm/2,o.s.footWidthUm/2);
const partBoxes=o=>[sweep(o),foot(o.a,o),foot(o.b,o)];
function minGap(o,k) {
  const hits=[];
  const iv=overlapInterval(o,k);
  if(iv) {
    // Piecewise linear / concave quadratic: exact minimum attained at a subinterval end.
    const candidates=[...iv,...[o.t0,o.t1].filter(t=>t>iv[0]&&t<iv[1])];
    for(const t of candidates)hits.push({gapUm:o.point(t).lowerZUm-k.topUm,atFraction:t,part:'free-span'});
  }
  const r=shapeBox((k.minUm[0]+k.maxUm[0])/2,(k.minUm[1]+k.maxUm[1])/2,[1,0],(k.maxUm[0]-k.minUm[0])/2,(k.maxUm[1]-k.minUm[1])/2);
  for(const [p,t] of [[o.a,0],[o.b,1]])if(touch(foot(p,o),r))hits.push({gapUm:p.centerUm[2]-k.topUm,atFraction:t,part:'footprint'});
  if(!hits.length)return {id:k.id,gapUm:null,atFraction:null,part:null};
  const min=hits.reduce((a,b)=>a.gapUm<=b.gapUm?a:b);
  return {id:k.id,...min};
}
function padBox(p){return {id:p.id,topUm:p.centerUm[2],
  minUm:p.centerUm.slice(0,2).map((x,i)=>x-p.sizeUm[i]/2),maxUm:p.centerUm.slice(0,2).map((x,i)=>x+p.sizeUm[i]/2)};}
function length(o){
  // Closed-form ∫ sqrt(L² + z'(t)²) dt, including the finite endpoint flats.
  const dz=o.b.centerUm[2]-o.a.centerUm[2], H=o.settings.loopHeightUm;
  const F=v=>(v*Math.hypot(o.L,v)+o.L*o.L*Math.asinh(v/o.L))/2;
  const slope=t=>dz+4*H*(1-2*t);
  return 2*o.t0*Math.hypot(o.L,dz)+(F(slope(o.t0))-F(slope(o.t1)))/(8*H);
}
export function previewBond(state,settings) {
  checkState(state); return evaluate(state,operation(state,settings));
}
function evaluate(state,o) {
  const {a,b,s,dir}=o;
  const issues=[];
  const issue=(code,message)=>issues.push({code,message});
  if(a.netId!==b.netId)issue('NET_MISMATCH','The selected endpoints have different intended electrical nets.');
  const dx=Math.abs(dir[0])*s.footLengthUm+Math.abs(dir[1])*s.footWidthUm;
  const dy=Math.abs(dir[1])*s.footLengthUm+Math.abs(dir[0])*s.footWidthUm;
  if([a,b].some(p=>dx>p.sizeUm[0]+EPS||dy>p.sizeUm[1]+EPS))issue('FOOTPRINT_OUTSIDE_PAD','The assumed oriented bond footprint extends beyond a selected pad.');
  const others=state.input.pads.filter(p=>p!==a&&p!==b);
  const checks=[...state.input.keepouts,...others.map(padBox)].map(k=>minGap(o,k));
  const finite=checks.filter(c=>c.gapUm!==null), gapUm=finite.length?Math.min(...finite.map(c=>c.gapUm)):null;
  if(gapUm!==null&&gapUm<=EPS)issue('COLLISION','The routed stock touches or intersects an obstacle or an unrelated pad.');
  else if(gapUm!==null&&gapUm+EPS<state.input.marginUm)issue('INSUFFICIENT_CLEARANCE','The route does not meet the input pad map’s required clearance.');
  const boxes=partBoxes(o);
  for(const bond of state.bonds) {
    if([bond.fromPadId,bond.toPadId].some(i=>i===a.id||i===b.id)){issue('PAD_OCCUPIED','One of the requested pads already has a virtual bond.');break;}
    const existing=operation(state,bond);
    if(partBoxes(existing).some(x=>boxes.some(y=>touch(x,y)))){
      issue('ROUTE_CROSSING_UNSUPPORTED','This fixture only supports non-overlapping wire routes in plan.'); break;
    }
  }
  const ts=[...new Set([...Array.from({length:101},(_,i)=>i/100),o.t0,o.t1])].sort((a,b)=>a-b);
  return {kind:'simulated',model:MODEL,...o.settings,ok:issues.length===0,issues,gapUm,checks,lengthUm:length(o),spanUm:o.L,
    requiredMarginUm:state.input.marginUm,stock:{...s},directionDeg:Math.atan2(o.dy,o.dx)*180/Math.PI,
    envelope:s.shape==='round'?'conservative full-diameter vertical and lateral envelope':'rectangular vertical/lateral envelope',
    netId:a.netId===b.netId?a.netId:null,footprintXYBoundsUm:[dx,dy],points:ts.map(o.point)};
}
export function beginBond(state,settings) {
  checkState(state); need(!state.pending,'FIRST_ALREADY_SET','Cancel or finish the current first endpoint first.');
  const o=operation(state,settings),r=evaluate(state,o);
  const structural=r.issues.find(i=>!['INSUFFICIENT_CLEARANCE','COLLISION'].includes(i.code));
  if(structural)fail(structural.code,structural.message);
  return register({...state,pending:{...o.settings,firstEndpointConfirmed:true,parentRevision:state.revision}});
}
export function cancelBond(state) {
  checkState(state); return state.pending?register({...state,pending:null}):state;
}
export function finishBond(state,confirmation) {
  checkState(state); const p=state.pending;
  need(p&&p.firstEndpointConfirmed&&p.parentRevision===state.revision,'FIRST_REQUIRED','Record the first endpoint before the second.');
  need(plain(confirmation)&&confirmation.toPadId===p.toPadId,'WRONG_SECOND_PAD','Second endpoint confirmation does not match the selected destination.');
  const r=previewBond(state,p); if(!r.ok)fail(r.issues[0].code,r.issues[0].message);
  const revision=state.revision+1;need(Number.isSafeInteger(revision),'INVALID_REVISION','Revision counter exhausted.');
  const bondId='08-02:r'+revision;
  const edge={bondId,...r};
  const step={sampleId:state.input.sampleId,parentRevision:state.revision,resultRevision:revision,deviceId:DEVICE,operation:'commit virtual wedge interconnect',bondId,contactIds:[p.fromPadId,p.toPadId],netId:r.netId,model:MODEL,kind:'simulated'};
  return register({...state,revision,pending:null,bonds:[...state.bonds,edge],history:[...state.history,step]});
}
export function exportAssembly(state) {
  checkState(state);
  // Never export a preview/pending action as a completed interconnect.
  return JSON.parse(JSON.stringify({schema:OUTPUT_SCHEMA,kind:'simulated',deviceId:DEVICE,sampleId:state.input.sampleId,inputRevision:state.input.revision,revision:state.revision,
    units:'um',coordinateFrame:FRAME,sourcePadMap:state.input,bonds:state.bonds,history:state.history,
    connectivity:{kind:'predicted-topology-only',measuredElectricalContinuity:false,edges:state.bonds.map(b=>({bondId:b.bondId,fromPadId:b.fromPadId,toPadId:b.toPadId,netId:b.netId}))},
    provenance:{model:MODEL,geometry:'Piecewise parabolic centerline with half-thickness end flats, straight plan projection and rectangular footprint indicators; round stock uses a conservative bounding envelope.',
      restrictions:'Only successful endpoint pairs create an interconnect. Wire crossings are not supported. All stock and foot sizes are teaching assumptions, not process qualifications. No metallurgy, pull strength, electrical resistance or measured continuity is simulated.'}}));
}
