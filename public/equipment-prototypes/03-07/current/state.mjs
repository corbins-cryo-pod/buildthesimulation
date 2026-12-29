// Cold, inert teaching reconstruction. This module controls no physical instrument.
export const KEY='bts.instrument.03-07.session.v1', LOCK=KEY+'.writer';
export const SCHEMA='bts.oxford-cold-session.v1', PAIR='bts.inert-dielectric-pair.v1';
export const STROKE_MM=270, STEP_MM=30, FIT_MM=22, HEIGHT_MM=2, CENTER_MM=2;
export const LIMIT=Object.freeze({events:1024,normal:992,raw:750000});
const SLOTS=Object.freeze(['A','B']);
export function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const x of Object.values(o))freeze(x);Object.freeze(o)}return o}
const fail=m=>{throw Error(m)};
function obj(v,keys){if(!v||Object.getPrototypeOf(v)!==Object.prototype)fail('Expected plain object');const d=Object.getOwnPropertyDescriptors(v);if(Reflect.ownKeys(d).length!==keys.length||keys.some(k=>!d[k]||!Object.hasOwn(d[k],'value')||!d[k].enumerable))fail('Unexpected or non-data fields');return d}
const get=(d,k)=>d[k].value;
const integer=(v,min,max,label)=>Number.isSafeInteger(v)&&v>=min&&v<=max?v:fail(label+' outside allowed integer range');
function grid(v,scale,min,max,label){if(typeof v!=='number'||!Number.isFinite(v))fail(label+' must be finite');let i=Math.round(v*scale);if(i/scale!==v||i<min||i>max)fail(label+' outside bounded decimal grid');return i}
function id(v){return typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9._:-]{0,95}$/.test(v)?v:fail('Invalid specimen identifier')}
function arr(v,max){if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||!v.length||v.length>max||Reflect.ownKeys(v).length!==v.length+1)fail('Invalid array');return Array.from({length:v.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(v,String(i));if(!d||!Object.hasOwn(d,'value'))fail('Invalid array element');return d.value})}
function coupon(v){
 const d=obj(v,['sampleId','revision','contactId','bodyMm','plateMm','relativePermittivity','thickness']);
 const body=obj(get(d,'bodyMm'),['width','length','height']),plate=obj(get(d,'plateMm'),['width','length']);
 const bodyMm=Object.fromEntries(['width','length','height'].map(k=>[k,grid(get(body,k),1000,10,100000,'Body '+k)/1000]));
 const plateMm=Object.fromEntries(['width','length'].map(k=>[k,grid(get(plate,k),1000,10,Math.round(bodyMm[k]*1000),'Plate '+k)/1000]));
 const er=grid(get(d,'relativePermittivity'),1000,1000,100000,'Relative permittivity')/1000;
 const t=get(d,'thickness'), gap=n=>integer(n,1,Math.min(100000,Math.round(bodyMm.height*1e6)),'Thickness (nm)');
 let thickness;
 if(t&&Object.hasOwn(t,'uniformNm')){const q=obj(t,['uniformNm']);thickness={uniformNm:gap(get(q,'uniformNm'))}}
 else{const q=obj(t,['tiles']);let sum=0;const tiles=arr(get(q,'tiles'),32).map(v=>{const x=obj(v,['fraction','thicknessNm']);const ppm=grid(get(x,'fraction'),1e6,1,1e6,'Area fraction');sum+=ppm;return {fraction:ppm/1e6,thicknessNm:gap(get(x,'thicknessNm'))}});if(sum!==1e6)fail('Area fractions must total exactly one');thickness={tiles}}
 return {sampleId:id(get(d,'sampleId')),revision:integer(get(d,'revision'),0,1000000,'Specimen revision'),contactId:id(get(d,'contactId')),bodyMm,plateMm,relativePermittivity:er,thickness};
}
export function normalizePair(v){
 const d=obj(v,['schema','pairId','coupons']);if(get(d,'schema')!==PAIR)fail('Unsupported authored pair schema');
 const q=obj(get(d,'coupons'),SLOTS),A=coupon(get(q,'A')),B=coupon(get(q,'B'));
 if(A.sampleId===B.sampleId)fail('A and B require distinct specimen identities');
 return freeze({schema:PAIR,pairId:id(get(d,'pairId')),coupons:{A,B}});
}
function demo(slot,n){return{sampleId:'DRY-'+slot,revision:0,contactId:'PAD-'+slot,bodyMm:{width:20,length:20,height:1},plateMm:{width:2,length:2},relativePermittivity:4,thickness:{uniformNm:n}}}
export function example(name='twins'){const p={schema:PAIR,pairId:'OX-DEMO-TWINS',coupons:{A:demo('A',400),B:demo('B',800)}};
 if(name==='tiled'){p.pairId='OX-DEMO-TILED';p.coupons.A.thickness={tiles:[{fraction:.25,thicknessNm:200},{fraction:.75,thicknessNm:800}]}}
 else if(name==='oversize'){p.pairId='OX-DEMO-FIT-FAIL';p.coupons.A.bodyMm.width=24}
 else if(name!=='twins')fail('Unknown teaching pair');
 return normalizePair(p)}
function gcd(a,b){while(b){const r=a%b;a=b;b=r}return a}
function fraction(a,b){const g=gcd(a,b);return [a/g,b/g]}
function add(a,b){return fraction(a[0]*b[1]+b[0]*a[1],a[1]*b[1])}
const rounded=(a,b)=>(a*2n+b)/(2n*b);
const round=(a,b)=>{const v=Number(rounded(a,b));if(!Number.isSafeInteger(v))fail('Calculated value outside exact integer range');return v};
function exactCap(c){
 const w=BigInt(Math.round(c.plateMm.width*1000)),l=BigInt(Math.round(c.plateMm.length*1000)),er=BigInt(Math.round(c.relativePermittivity*1000));
 const ts=c.thickness.tiles??[{fraction:1,thicknessNm:c.thickness.uniformNm}];
 const vals=ts.map(x=>fraction(88541878188n*w*l*er*BigInt(Math.round(x.fraction*1e6)),10000000000000000n*BigInt(x.thicknessNm)));
 return {total:vals.reduce(add,[0n,1n]),vals,ts};
}
export function ideal(c){const x=exactCap(c);return freeze({sampleId:c.sampleId,sourceRevision:c.revision,contactId:c.contactId,capacitanceMicroPf:round(...x.total),partials:x.ts.map((t,i)=>({fraction:t.fraction,thicknessNm:t.thicknessNm,capacitanceMicroPf:round(...x.vals[i])})),physicalMeasurement:false,materialModified:false})}
function ratio(a,b){const x=exactCap(a).total,y=exactCap(b).total;return rounded(x[0]*y[1]*1000000n,x[1]*y[0]).toString()}
export function base(pair=example()){return freeze({revision:0,pair:normalizePair(pair),direction:'up',hoodMm:0,hold:false,coupons:{A:{phase:'rack',visit:false,xUm:0,zUm:0},B:{phase:'rack',visit:false,xUm:0,zUm:0}},measurements:{A:null,B:null},comparison:null})}
const slot=k=>SLOTS.includes(k)?k:fail('Choose specimen A or B');
export function normalizeAction(v){
 if(!v||typeof v!=='object')fail('Expected action object');const t=Object.getOwnPropertyDescriptor(v,'type');if(!t||!Object.hasOwn(t,'value'))fail('Invalid action');
 const type=t.value;
 if(type==='direction'){const d=obj(v,['type','value']);const value=get(d,'value');if(!['up','down'].includes(value))fail('Select Up or Down');return freeze({type,value})}
 if(type==='hoist'){const d=obj(v,['type','left','right']);if(get(d,'left')!==true||get(d,'right')!==true)fail('Both distinct controls are required');return freeze({type,left:true,right:true})}
 if(['pickup','retrieve','load','seat','read','recoverCoupon','returnRack'].includes(type)){const d=obj(v,['type','slot']);return freeze({type,slot:slot(get(d,'slot'))})}
 if(type==='place'){const d=obj(v,['type','slot','xUm','zUm']);return freeze({type,slot:slot(get(d,'slot')),xUm:integer(get(d,'xUm'),-30000,30000,'X alignment'),zUm:integer(get(d,'zUm'),-30000,30000,'Z alignment')})}
 if(['compare','stop','recoverHold','lost'].includes(type)){obj(v,['type']);return freeze({type})}
 fail('Unknown action');
}
const busy=q=>!['rack','recovered'].includes(q.phase);
const full=s=>s.hoodMm===STROKE_MM;
export function apply(s,input){
 const a=normalizeAction(input),type=a.type,r=s.revision;
 if(r>=LIMIT.events)fail('Journal capacity reached; inspect/export only');
 if(r>=LIMIT.normal&&!['lost','stop','recoverHold'].includes(type))fail('Journal near capacity; export and explicitly start a new session');
 const next=patch=>freeze({...s,...patch,revision:r+1});
 if(type==='lost'||type==='stop'){if(s.hold)fail('Already held');return next({hold:true})}
 if(type==='recoverHold'){if(!s.hold)fail('No hold to recover');return next({hold:false})}
 if(s.hold)fail('Held; explicitly recover before continuing');
 if(type==='direction'){if(s.direction===a.value)fail('Direction unchanged');return next({direction:a.value})}
 if(type==='hoist'){
  if(SLOTS.some(k=>['held','retrieved'].includes(s.coupons[k].phase)))fail('Park the hand-carried specimen first');
  const hoodMm=Math.max(0,Math.min(STROKE_MM,s.hoodMm+(s.direction==='up'?STEP_MM:-STEP_MM)));
  if(hoodMm===s.hoodMm)fail('Hood already at selected endpoint');
  let coupons=s.coupons;
  if(hoodMm===0)coupons=Object.fromEntries(SLOTS.map(k=>[k,s.coupons[k].phase==='platen'?{...s.coupons[k],visit:true}:s.coupons[k]]));
  return next({hoodMm,coupons});
 }
 if(type==='compare'){
  if(s.comparison)fail('Comparison already recorded');
  if(!SLOTS.every(k=>s.measurements[k]&&s.coupons[k].phase==='recovered'))fail('Read and recover both coupons first');
  return next({comparison:{ratioMicro:ratio(s.pair.coupons.A,s.pair.coupons.B),classification:'calculated-ideal',physicalMeasurement:false}});
 }
 const k=a.slot,o=k==='A'?'B':'A',q=s.coupons[k],c=s.pair.coupons[k];
 const phase=(value,patch={},extra={})=>next({coupons:{...s.coupons,[k]:{...q,...patch,phase:value}},...extra});
 if(type==='pickup'){
  if(!full(s)||q.phase!=='rack'||busy(s.coupons[o]))fail('Open fully and pick up one parked coupon at a time');
  return phase('held',{visit:false,xUm:0,zUm:0});
 }
 if(type==='place'){
  if(!full(s)||q.phase!=='held')fail('Fully open hood and hand-carried coupon required');
  if(a.xUm*a.xUm+a.zUm*a.zUm>CENTER_MM*CENTER_MM*1000000)fail('Outside inferred 2 mm centering target');
  // Bounding corners in integer micrometres, no tolerance from a real machine.
  const x=2*Math.abs(a.xUm)+Math.round(c.bodyMm.width*1000),z=2*Math.abs(a.zUm)+Math.round(c.bodyMm.length*1000);
  if(x*x+z*z>240000*240000)fail('Coupon crosses the authored platen boundary');
  if(c.bodyMm.height>2)fail('Coupon exceeds the inferred 2 mm rehearsal height');
  return phase('platen',{xUm:a.xUm,zUm:a.zUm,visit:false})
 }
 if(type==='retrieve'){
  if(!full(s)||q.phase!=='platen'||!q.visit)fail('Close on the placed inert coupon, reopen fully, then retrieve it');
  return phase('retrieved')
 }
 if(type==='load'){
  if(q.phase!=='retrieved')fail('Retrieve that same coupon from the cold chamber first');
  const b=c.bodyMm;
  if(b.width>FIT_MM||b.length>FIT_MM||b.height>HEIGHT_MM)fail('Coupon exceeds authored 22 × 22 × 2 mm receiving envelope');
  return phase('loaded')
 }
 if(type==='seat'){if(q.phase!=='loaded')fail('Load coupon before seating');if(c.bodyMm.height<1)fail('Authored 35 mm probe stroke cannot reach this thin body');return phase('seated')}
 if(type==='read'){
  if(q.phase!=='seated')fail('Seat the coupon before calculating');
  return phase('inspected',{}, {measurements:{...s.measurements,[k]:ideal(c)}})
 }
 if(type==='recoverCoupon'){if(q.phase!=='inspected')fail('Read the seated coupon first');return phase('recovered')}
 if(type==='returnRack'){
  if(!['held','retrieved','loaded','seated'].includes(q.phase))fail('Only an unmeasured carried or bench-loaded coupon can return');
  return phase('rack',{visit:false,xUm:0,zUm:0})
 }
 fail('Unknown operation');
}
export function serialize(pair,events,snapshot){return JSON.stringify({schema:SCHEMA,station:'03-07',pair,events,snapshot})}
export function parse(raw){
 if(typeof raw!=='string'||raw.length>LIMIT.raw)fail('Session size invalid');const root=JSON.parse(raw);
 const d=obj(root,['schema','station','pair','events','snapshot']);if(get(d,'schema')!==SCHEMA||get(d,'station')!=='03-07')fail('Wrong session schema or station');
 const pair=normalizePair(get(d,'pair')),a=get(d,'events');if(!Array.isArray(a)||a.length>LIMIT.events)fail('Journal size invalid');
 let snapshot=base(pair),events=[];
 for(const input of a){const event=normalizeAction(input);snapshot=apply(snapshot,event);events.push(event)}
 if(serialize(pair,events,snapshot)!==raw)fail('Noncanonical or mismatched replay; original bytes retained');
 return freeze({pair,events,snapshot});
}
export function session({raw=null,write,authority}){
 let record=freeze({pair:example(),events:[],snapshot:base()}),readOnly=false,failed=false,stored=raw,reason='';
 if(raw!==null){try{record=parse(raw)}catch(e){readOnly=true;reason=e.message}}
 const view=()=>freeze({...record,raw:stored,readOnly,failed,reason});
 function commit(next,text){
  if(!authority())fail('No exclusive source-ready write authority');
  try{write(text,stored)}catch(e){readOnly=true;failed=true;reason='Write failed; retained original state: '+e.message;throw Error(reason)}
  stored=text;record=freeze(next);return view()
 }
 function dispatch(v){
  if(readOnly||!authority())fail('Inspection only');
  const event=normalizeAction(v),snapshot=apply(record.snapshot,event),events=[...record.events,event],next={pair:record.pair,events,snapshot};
  const text=serialize(next.pair,events,snapshot);if(text.length>LIMIT.raw)fail('Session size limit');
  return commit(next,text)
 }
 function lose(){if(record.snapshot.hold||readOnly||!authority())return view();try{return dispatch({type:'lost'})}catch(e){readOnly=true;failed=true;reason='Hold not persisted: '+e.message;return view()}}
 function replace(rawOrPair,isPair=false){
  if(!authority()||failed)fail('No exclusive source-ready write authority; reload after a failed write');
  let next,text;
  if(isPair){const pair=normalizePair(rawOrPair);next={pair,events:[],snapshot:base(pair)};text=serialize(pair,next.events,next.snapshot)}
  else{next=parse(rawOrPair);text=rawOrPair}
  const output=commit(next,text);readOnly=false;reason='';return view()
 }
 return Object.freeze({view,dispatch,lose,replace,export:()=>serialize(record.pair,record.events,record.snapshot)});
}
export function report(s){
 if(!s.comparison||!SLOTS.every(k=>s.coupons[k].phase==='recovered'))fail('Complete both recoveries and comparison first');
 return freeze({schema:'bts.oxford-inert-dielectric-report.v1',station:'03-07',pairId:s.pair.pairId,sourcePair:s.pair,stationRevision:s.revision,measurements:s.measurements,comparison:s.comparison,custody:s.coupons,classification:'simulated ideal parallel plates',materialModified:false,physicalMeasurement:false,operationQualified:false})
}
