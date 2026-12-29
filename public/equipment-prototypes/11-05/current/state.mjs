// PM100D + S120C: ideal authored spectral transfer demonstrator, not instrument firmware.
export const SCHEMA='bts.pm100d.virtual-session.v1';
export const LIMIT=Object.freeze({maxEvents:128,maxText:1500000,maxPoints:4096,minNm:440,maxNm:500,maxInput_mW:50,minNominal_mW:0.00005});
const DARK_mA=0.000002;
const PRESETS=Object.freeze([440,450,460,470,475,480,490,500]);
const RANGES=Object.freeze(['auto',.01,.1,1,10,50]); // authored current thresholds, not OEM ranges
const UNITS=Object.freeze(['W','dBm','A']);
export const MAIN=Object.freeze(['Range','Measurement','Units','Representation','Wavelength','Min/max','Tuning sound','System']);
const ok=(v,msg)=>{if(!v)throw Error(msg)};
const plain=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
const fields=(o,keys)=>plain(o)&&Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const bounded=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const equal=(a,b)=>a===b||Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=64*Number.EPSILON*Math.max(Math.abs(a),Math.abs(b));
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};
const clone=o=>JSON.parse(JSON.stringify(o));
export const canonical=o=>JSON.stringify(o,(_,v)=>plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export const SAMPLE=freeze({schema:'bts.optical-transfer-receipt/1',stationId:'11-07',sourceModel:'Thorlabs M470F1',driverModel:'Thorlabs LEDD1B',fixtureId:'BTS-RX-11-07-A',sampleId:'SPECTRUM-TRI-01',revision:1,provenance:'simulated-from-authored-spectrum',inputProvenance:'authored-synthetic',fixtureRevision:1,referencePlanes:{input:'BTS-11-07:authored-spectrum:pre-transmission',output:'BTS-RX-11-07-A:accepted-spectrum:post-transmission'},connectionIds:{electrical:'M470F1:captive-electrical-lead->LEDD1B:LED-port',source:'patch-fiber:end-A->M470F1:optical-SMA',receiver:'patch-fiber:end-B->BTS-RX-11-07-A:optical-in'},connections:{electrical:true,source:true,receiver:true},tau:.4,units:{wavelength:'nm',density:'mW/nm',power:'mW',tau:'1'},inputSpectrum:{wavelength_nm:[460,470,480],density_mW_per_nm:[0,.1,0]},spectrum:{wavelength_nm:[460,470,480],density_mW_per_nm:[0,.04000000000000001,0]},inputPower_mW:1,outputPower_mW:.4000000000000001,inputPower_W:.001,outputPower_W:.0004000000000000001,algorithm:'piecewise-linear trapezoid over supplied interval; wavelength-independent authored receiver transmission; no extrapolation',scope:'Synthetic fixture calculation, not a measured or predicted Thorlabs output.'});
export function response(nm){ok(bounded(nm,440,500),'No teaching response outside 440–500 nm.');return .25+.005*(nm-470)}
function spectrum(sp){
 ok(fields(sp,['wavelength_nm','density_mW_per_nm']),'Invalid spectrum fields.');
 let x=sp.wavelength_nm,y=sp.density_mW_per_nm;
 ok(Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.length>=2&&x.length<=LIMIT.maxPoints,'Require 2–4096 wavelength and density pairs.');
 for(let i=0;i<x.length;i++){ok(bounded(x[i],440,500)&&(!i||x[i]>x[i-1]),'Require increasing wavelengths within 440–500 nm, no extrapolation.');ok(bounded(y[i],0,10),'Density must be finite, 0–10 mW/nm.')}
}
function sum(values){let s=0,c=0;for(const v of values){const t=s+v;c+=Math.abs(s)>=Math.abs(v)?s-t+v:v-t+s;s=t}return s+c}
export function integral(sp){spectrum(sp);const x=sp.wavelength_nm,y=sp.density_mW_per_nm,p=[],i=[];for(let j=1;j<x.length;j++){const w=x[j]-x[j-1],a=y[j-1],b=y[j],ra=response(x[j-1]),rb=response(x[j]);p.push(w*(a+b)/2);i.push(w*(2*a*ra+a*rb+b*ra+2*b*rb)/6)}return freeze({power_mW:sum(p),photo_mA:sum(i)})}
export function opticalReceipt(value){
 let r=value;if(typeof r==='string'){ok(r.length<=LIMIT.maxText,'Receipt too large.');r=JSON.parse(r)}
 ok(fields(r,Object.keys(SAMPLE)),'Invalid 11-07 transfer receipt fields.');
 const mutable=new Set(['sampleId','revision','tau','inputSpectrum','spectrum','inputPower_mW','outputPower_mW','inputPower_W','outputPower_W']);
 for(const k of Object.keys(SAMPLE))if(!mutable.has(k))ok(canonical(r[k])===canonical(SAMPLE[k]),'Incompatible 11-07 field: '+k);
 ok(typeof r.sampleId==='string'&&r.sampleId.length<=96&&!/[\r\n]/.test(r.sampleId)&&/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(r.sampleId),'Invalid sample identity.');
 ok(Number.isSafeInteger(r.revision)&&bounded(r.revision,0,1000000)&&bounded(r.tau,0,1),'Invalid source revision or transmission.');
 const raw=r.inputSpectrum,out=r.spectrum;const a=integral(raw),b=integral(out);
 ok(raw.wavelength_nm.length===out.wavelength_nm.length&&raw.wavelength_nm.every((v,j)=>v===out.wavelength_nm[j]&&equal(raw.density_mW_per_nm[j]*r.tau,out.density_mW_per_nm[j])),'Receiver spectrum differs from declared source transmission.');
 for(const [key,n] of [['input',a.power_mW],['output',b.power_mW]])for(const [unit,mult] of [['mW',1],['W',.001]])ok(bounded(r[key+'Power_'+unit],0,600*mult)&&equal(r[key+'Power_'+unit],n*mult),'Declared '+key+' power disagrees with spectrum.');
 return freeze(clone(r))
}
export function initial(){return freeze({power:false,db9:false,fiber:false,cover:false,backlight:true,lambda:470,unit:'W',range:'auto',menu:'main',focus:0,draft:null,zero_mA:0,relative:null,input:SAMPLE,captures:[],min:null,max:null,lastCapture:null})}
const invalidate=s=>({...s,lastCapture:null});
function requireOn(s){ok(s.power,'Turn the virtual meter on first.')}
function requireSensor(s){requireOn(s);ok(s.db9,'Seat the S120C DB9 sensor plug.')}
function live(s){
 if(!s.power)return {status:'POWER OFF',valid:false};
 if(!s.db9)return {status:'NO SENSOR',valid:false};
 if(!s.fiber&&!s.cover)return {status:'OPEN OPTICAL PATH',valid:false};
 const incoming=integral(s.input.spectrum),p=s.cover?0:incoming.power_mW,photo=s.cover?0:incoming.photo_mA;
 if(p>LIMIT.maxInput_mW&&!equal(p,LIMIT.maxInput_mW))return {status:'INPUT ABOVE S120C NOMINAL 50 mW',valid:false,power_mW:p};
 const current=photo+DARK_mA,corrected=current-s.zero_mA,absolute=corrected/response(s.lambda);
 const range=s.range==='auto'?RANGES.slice(1).find(r=>Math.abs(current)<=r):s.range;
 if(!range||Math.abs(current)>range)return {status:'TEACHING CURRENT RANGE EXCEEDED',valid:false,power_mW:p,current_mA:current};
 let value,unit;
 if(s.unit==='A'){value=(s.relative?corrected-s.relative.current_mA:corrected)/1000;unit='A'}
 else if(s.unit==='W'){value=(s.relative?absolute-s.relative.power_mW:absolute)/1000;unit='W'}
 else {unit=s.relative?'dB':'dBm';value=absolute>0&&(!s.relative||s.relative.power_mW>0)?10*Math.log10(s.relative?absolute/s.relative.power_mW:absolute):null}
 return {valid:true,status:s.cover?'DARK SHIELD':p<LIMIT.minNominal_mW?'BELOW NOMINAL FLOOR · IDEAL ONLY':'IDEAL INDICATION',power_mW:p,photo_mA:photo,current_mA:current,corrected_mA:corrected,absolute_mW:absolute,range_mA:range,rangeFraction:Math.abs(current)/range,value,unit}
}
export function reading(s){return freeze(live(s))}
function choices(s){return s.menu==='lambda'?PRESETS:s.menu==='range'?RANGES:s.menu==='units'?UNITS:s.menu==='measurement'?['Zero dark','Exit']:s.menu==='representation'?['Read numeric','Exit']:s.menu==='system'?['Backlight','Exit']:MAIN}
export function displayMenu(s){return freeze({name:s.menu,focus:s.focus,options:[...choices(s)]})}
function move(s,type){
 const n=choices(s).length;if(s.menu==='main'||s.menu==='lambda'){
 const row=Math.floor(s.focus/4),col=s.focus%4;return {...s,focus:type==='left'?row*4+(col+3)%4:type==='right'?row*4+(col+1)%4:(1-row)*4+col};
 }
 return {...s,focus:(s.focus+(type==='up'||type==='left'?-1:1)+n)%n}
}
function capture(s){
 const r=live(s);ok(r.valid,r.status);ok(s.menu==='main','Confirm selection or leave the menu before recording.');
 const row=freeze({schema:'bts.pm100d.ideal-indication.v1',stationId:'11-05',sampleId:s.input.sampleId,sourceRevision:s.input.revision,inputReceipt:s.input,selectedNm:s.lambda,cover:s.cover,zero_mA:s.zero_mA,relative:s.relative,range:s.range,unit:s.unit,reading:r,kind:'calculated-from-authored-spectrum',calibrated:false,measured:false});
 return {...s,captures:[...s.captures,row],lastCapture:s.captures.length,min:s.min===null?r.absolute_mW:Math.min(s.min,r.absolute_mW),max:s.max===null?r.absolute_mW:Math.max(s.max,r.absolute_mW)}
}
function zero(s){requireSensor(s);ok(s.cover&&!s.fiber,'Remove the optical plug and seat the authored light-tight shield before zeroing.');return invalidate({...s,zero_mA:DARK_mA,relative:null,min:null,max:null})}
function choose(s){
 requireOn(s);const choice=choices(s)[s.focus],main={menu:'main',focus:0,draft:null};
 if(s.menu==='lambda')return invalidate({...s,...main,lambda:choice,relative:null,min:null,max:null});
 if(s.menu==='range')return invalidate({...s,...main,range:choice});
 if(s.menu==='units')return invalidate({...s,...main,unit:choice});
 if(s.menu==='measurement'){if(choice==='Zero dark')return {...zero(s),...main};return {...s,...main}}
 if(s.menu==='system'){return {...s,...main,backlight:choice==='Backlight'?!s.backlight:s.backlight}}
 if(s.menu==='representation'){return {...s,...main}}
 if(choice==='Wavelength'){requireSensor(s);return {...s,menu:'lambda',focus:PRESETS.indexOf(s.lambda)}}
 if(choice==='Range'){requireSensor(s);return {...s,menu:'range',focus:RANGES.indexOf(s.range)}}
 if(choice==='Units'){requireSensor(s);return {...s,menu:'units',focus:UNITS.indexOf(s.unit)}}
 if(choice==='Measurement'){requireSensor(s);return {...s,menu:'measurement',focus:0}}
 if(choice==='Representation')return {...s,menu:'representation',focus:0};
 if(choice==='System')return {...s,menu:'system',focus:0};
 if(choice==='Min/max')return {...s,min:null,max:null};
 throw Error('Tuning sound is not modeled.')
}
const simple=new Set(['power','db9','fiber','cover','lambda','up','down','left','right','ok','exit','delta','backlight','capture']);
export function normalizeAction(a){
 ok(plain(a)&&typeof a.type==='string','Invalid command.');
 if(simple.has(a.type)){ok(fields(a,['type']),'Unexpected command fields.');return freeze({type:a.type})}
 if(a.type==='input'){ok(fields(a,['type','receipt']),'Invalid import command.');return freeze({type:'input',receipt:opticalReceipt(a.receipt)})}
 throw Error('Unknown command.')
}
function run(s,a){
 const t=a.type;
 if(t==='power')return invalidate({...s,power:!s.power,menu:'main',focus:0,draft:null,relative:null,min:null,max:null});
 if(t==='db9')return invalidate({...s,db9:!s.db9,zero_mA:0,relative:null,min:null,max:null,menu:'main',focus:0});
 if(t==='fiber'){ok(!s.cover,'Remove the dark shield before mating fiber.');return invalidate({...s,fiber:!s.fiber})}
 if(t==='cover'){ok(!s.fiber,'Unmate optical fiber before attaching the shield.');return invalidate({...s,cover:!s.cover})}
 if(t==='input')return invalidate({...s,input:a.receipt});
 if(t==='capture')return capture(s);
 requireOn(s);
 if(t==='lambda'){requireSensor(s);return {...s,menu:'lambda',focus:PRESETS.indexOf(s.lambda)}}
 if(t==='exit')return {...s,menu:'main',focus:0,draft:null};
 if(t==='backlight')return {...s,backlight:!s.backlight};
 if(t==='delta'){requireSensor(s);if(s.relative)return invalidate({...s,relative:null});const r=live(s);ok(r.valid,r.status);return invalidate({...s,relative:{current_mA:r.corrected_mA,power_mW:r.absolute_mW}})}
 if(t==='ok')return choose(s);
 return move(s,t)
}
export function newSession(){return freeze({state:initial(),events:[]})}
export function envelope(session){return freeze({schema:SCHEMA,stationId:'11-05',events:session.events})}
export function serialized(session){return canonical(envelope(session))}
export function step(session,command){
 let action;try{action=normalizeAction(command)}catch(e){return {committed:false,accepted:false,reason:e.message,session}}
 if(session.events.length>=LIMIT.maxEvents)return {committed:false,accepted:false,reason:'Journal full. Export it before explicitly starting a new session.',session};
 let state=session.state,accepted=true,reason=null;try{if(action.type==='input'){const previous=[SAMPLE,...session.events.filter(e=>e.accepted&&e.action.type==='input').map(e=>e.action.receipt)];for(const old of previous){if(old.sampleId===action.receipt.sampleId&&old.revision===action.receipt.revision)ok(canonical(old)===canonical(action.receipt),'Source identity collision: same sample and revision carry different receipt bytes.')}}state=freeze(run(state,action))}catch(e){accepted=false;reason=e.message}
 const events=[...session.events,freeze({action,accepted,reason})],next=freeze({state,events});
 if(serialized(next).length>LIMIT.maxText)return {committed:false,accepted:false,reason:'Journal exceeds storage budget. Export before starting anew.',session};
 return {committed:true,accepted,reason,session:next}
}
export function restore(raw){
 if(typeof raw==='string'){ok(raw.length<=LIMIT.maxText,'Session exceeds budget.');raw=JSON.parse(raw)}
 ok(fields(raw,['schema','stationId','events'])&&raw.schema===SCHEMA&&raw.stationId==='11-05'&&Array.isArray(raw.events)&&raw.events.length<=LIMIT.maxEvents,'Unsupported PM100D session.');
 let s=newSession();for(const event of raw.events){ok(fields(event,['action','accepted','reason']),'Malformed journal event.');const r=step(s,event.action);ok(r.committed&&r.accepted===event.accepted&&r.reason===event.reason&&canonical(r.session.events.at(-1))===canonical(event),'Journal replay mismatch.');s=r.session}
 return s
}
export async function importWithAuthority(file,guard,commit){
 const allowed=guard();ok(allowed,'Read-only or context unavailable.');const raw=await file.text();ok(allowed===guard(),'Authority or state changed during import. Nothing imported.');
 const session=restore(raw);ok(allowed===guard(),'Authority or state changed before commit.');return commit(session)
}
