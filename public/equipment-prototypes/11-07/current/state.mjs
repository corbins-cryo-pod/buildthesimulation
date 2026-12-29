// Station 11-07 · virtual LED driver / authored optical transfer only.
export const SCHEMA='bts.ledd1b.virtual-session.v1';
export const KEY='bts.instrument.11-07.session.v1';
export const LIMIT=Object.freeze({events:128,points:256,text:1500000});
const fail=(p,m)=>{if(!p)throw Error(m)};
const int=(n,a,b)=>Number.isSafeInteger(n)&&n>=a&&n<=b;
const num=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
export const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
const clone=o=>JSON.parse(JSON.stringify(o));
function copyData(v,depth=0){
 fail(depth<16,'Input nesting too deep.');
 if(v===null||typeof v==='string'||typeof v==='boolean'||typeof v==='number'){fail(typeof v!=='number'||Number.isFinite(v),'Nonfinite input.');return v}
 fail(v&&typeof v==='object'&&(Array.isArray(v)||Object.getPrototypeOf(v)===Object.prototype),'Non-data input.');
 if(Array.isArray(v)){fail(v.length<=LIMIT.points&&Object.keys(v).length===v.length,'Sparse or oversized input array.');return Array.from({length:v.length},(_,i)=>{const d=Object.getOwnPropertyDescriptor(v,String(i));fail(d&&Object.hasOwn(d,'value'),'Array accessor refused.');return copyData(d.value,depth+1)})}
 return Object.fromEntries(Reflect.ownKeys(v).map(k=>{const d=Object.getOwnPropertyDescriptor(v,k);fail(typeof k==='string'&&d&&Object.hasOwn(d,'value'),'Accessor refused.');return [k,copyData(d.value,depth+1)]}))
}
const fields=(o,ks)=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype&&Reflect.ownKeys(o).length===ks.length&&ks.every(k=>Object.hasOwn(o,k)&&Object.getOwnPropertyDescriptor(o,k)?.get===undefined&&Object.getOwnPropertyDescriptor(o,k)?.set===undefined);
export const canonical=o=>JSON.stringify(o,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const names=['electrical','source','receiver','dc','mod'];
const modes=['CW','TRIG','MOD'];
export const EXAMPLE=freeze({sampleId:'SPECTRUM-TRI-01',revision:1,provenance:'authored-synthetic',wavelength_nm:[460,470,480],density_mW_per_nm:[0,.1,0]});
const validSample=v=>{
 fail(fields(v,Object.keys(EXAMPLE)),'Invalid authored spectrum fields.');
 fail(typeof v.sampleId==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/.test(v.sampleId)&&int(v.revision,0,1000000)&&v.provenance==='authored-synthetic','Invalid identity or provenance.');
 const x=v.wavelength_nm,y=v.density_mW_per_nm;
 fail(Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&int(x.length,2,LIMIT.points),'Require 2–256 spectral points.');
 for(let i=0;i<x.length;i++){fail(num(x[i],440,500)&&(!i||x[i]>x[i-1]),'Wavelengths must strictly increase within 440–500 nm.');fail(num(y[i],0,10),'Density outside authored bounds.')}
 fail(area(x,y)<=50,'Authored input must not exceed 50 mW (teaching domain, not hardware).');
 return clone(v);
};
export function area(x,y){let s=0,c=0;for(let i=1;i<x.length;i++){const v=(x[i]-x[i-1])*(y[i]+y[i-1])/2,t=s+v;c+=Math.abs(s)>=Math.abs(v)?s-t+v:v-t+s;s=t}return s+c}
export const base=()=>freeze({revision:0,connections:Object.fromEntries(names.map(n=>[n,false])),knob:null,mode:'CW',limit_mA:200,mod_mV:0,tauPct:40,sample:EXAMPLE,seen:{'SPECTRUM-TRI-01:1':EXAMPLE},last:null,hold:false});
export function current_uA(s){
 if(s.hold||!s.connections.dc||!s.connections.electrical||s.knob===null)return 0;
 if(s.mode==='CW')return s.limit_mA*s.knob*10;
 if(!s.connections.mod)return 0;
 if(s.mode==='TRIG')return s.mod_mV===5000?s.limit_mA*s.knob*10:0;
 return s.limit_mA*s.mod_mV/5;
}
export function spectra(s){
 const x=s.sample.wavelength_nm,y=s.sample.density_mW_per_nm.map(v=>v*(current_uA(s)/1000000));
 return freeze({wavelength_nm:[...x],density_mW_per_nm:y});
}
const receipt=(s)=>{
 const input=spectra(s),tau=s.tauPct/100,output={wavelength_nm:[...input.wavelength_nm],density_mW_per_nm:input.density_mW_per_nm.map(v=>v*tau)};
 const a=area(input.wavelength_nm,input.density_mW_per_nm),b=area(output.wavelength_nm,output.density_mW_per_nm);
 return freeze({schema:'bts.optical-transfer-receipt/1',stationId:'11-07',sourceModel:'Thorlabs M470F1',driverModel:'Thorlabs LEDD1B',fixtureId:'BTS-RX-11-07-A',sampleId:s.sample.sampleId,revision:s.revision,provenance:'simulated-from-authored-spectrum',inputProvenance:'authored-synthetic',fixtureRevision:1,referencePlanes:{input:'BTS-11-07:authored-spectrum:pre-transmission',output:'BTS-RX-11-07-A:accepted-spectrum:post-transmission'},connectionIds:{electrical:'M470F1:captive-electrical-lead->LEDD1B:LED-port',source:'patch-fiber:end-A->M470F1:optical-SMA',receiver:'patch-fiber:end-B->BTS-RX-11-07-A:optical-in'},connections:{electrical:true,source:true,receiver:true},tau,units:{wavelength:'nm',density:'mW/nm',power:'mW',tau:'1'},inputSpectrum:input,spectrum:output,inputPower_mW:a,outputPower_mW:b,inputPower_W:a*.001,outputPower_W:b*.001,algorithm:'piecewise-linear trapezoid over supplied interval; wavelength-independent authored receiver transmission; no extrapolation',scope:'Synthetic fixture calculation, not a measured or predicted Thorlabs output.'});
};
export function reduce(s,ev){
 fail(fields(ev,['action','value']),'Malformed action.');
 const a=ev.action,v=ev.value,z=clone(s);z.revision++;
 if(a==='hold'){fail(v===null,'Hold takes no value.');z.hold=true;z.knob=null;z.last=null;return freeze(z)}
 if(a==='recover'){fail(v===null&&s.hold&&s.knob===null,'Recovery requires an existing hold and off knob.');z.hold=false;return freeze(z)}
 fail(!s.hold,'Recovery required.');
 if(a==='connect'){fail(fields(v,['name','seated'])&&names.includes(v.name)&&typeof v.seated==='boolean','Invalid connector.');fail(s.knob===null,'Turn virtual knob off before changing custody.');fail(z.connections[v.name]!==v.seated,'Connection unchanged.');z.connections[v.name]=v.seated;}
 else if(a==='knob'){fail(v===null||int(v,0,100),'Invalid knob percentage.');fail(v===null||s.connections.dc,'Seat virtual DC before power-on.');z.knob=v;}
 else if(a==='mode'){fail(modes.includes(v),'Invalid mode.');fail(v!=='TRIG'||s.mod_mV===0||s.mod_mV===5000,'Set external teaching signal to 0 or 5 V before selecting TRIG.');z.mode=v;}
 else if(a==='limit'){fail(s.knob===null&&int(v,200,1000),'Set a virtual limit from 200–1000 mA while off; LED maximum 1000 mA.');z.limit_mA=v;}
 else if(a==='mod'){fail(int(v,0,5000),'Invalid virtual external signal.');fail(s.mode!=='TRIG'||v===0||v===5000,'Trigger teaching input uses only 0 or 5 V.');z.mod_mV=v;}
 else if(a==='tau'){fail(int(v,0,100),'Transmission must be 0–100%.');z.tauPct=v;}
 else if(a==='sample'){const sample=validSample(v),id=sample.sampleId+':'+sample.revision;fail(!Object.hasOwn(z.seen,id)||canonical(z.seen[id])===canonical(sample),'Conflicting source identity/revision.');z.sample=sample;z.seen[id]=sample;}
 else if(a==='measure'){fail(v===null&&s.knob!==null&&['dc','electrical','source','receiver'].every(n=>s.connections[n])&&(s.mode==='CW'||s.connections.mod),'No reading: incomplete powered virtual path.');fail(s.mode!=='TRIG'||s.mod_mV===0||s.mod_mV===5000,'Trigger teaching input requires 0 or 5 V.');z.last=receipt(z);return freeze(z);}
 else throw Error('Unknown action.');
 z.last=null;
 return freeze(z);
}
export function replay(events){
 fail(Array.isArray(events)&&events.length<=LIMIT.events,'Journal capacity exceeded.');
 let s=base();for(const [i,e] of events.entries()){fail(i<LIMIT.events-1||e.action==='hold','Final journal slot is reserved for hold.');s=reduce(s,e)}
 return s;
}
export function serialize(events){const s=replay(events);return JSON.stringify({schema:SCHEMA,events,snapshot:s})}
export function parse(raw){
 fail(typeof raw==='string'&&raw.length<=LIMIT.text,'Session too large or invalid.');const p=JSON.parse(raw);
 fail(fields(p,['schema','events','snapshot'])&&p.schema===SCHEMA,'Unsupported session.');
 const s=replay(p.events);fail(canonical(s)===canonical(p.snapshot),'Replay mismatch.');return freeze({events:clone(p.events),snapshot:s});
}
// Consumer supplies a synchronous durable write and an authority predicate. Never publish a changed snapshot before a successful durable write.
export function session({raw=null,write,authority=()=>false}){
 let events=[],s=base(),readOnly=false,stored=raw;
 try{if(raw!==null){const p=parse(raw);events=p.events;s=p.snapshot}}catch{readOnly=true}
 const view=()=>freeze({snapshot:s,events:clone(events),readOnly,raw:stored});
 function replace(next,expected=stored){
  fail(!readOnly&&authority()&&expected===stored,'No current write authority or stale input.');
  const text=serialize(next);fail(text.length<=LIMIT.text,'Session exceeds byte budget.');const parsed=parse(text);
  fail(authority(),'Authority lost before write.');write(text);stored=text;events=parsed.events;s=parsed.snapshot;return view();
 }
 const dispatch=(action,value=null)=>{
  fail(events.length<(action==='hold'?LIMIT.events:LIMIT.events-1),'Journal full; export and start a new session.');
  return replace([...events,{action,value:copyData(value)}]);
 };
 return Object.freeze({view,dispatch,import:(text,expected)=>{fail(expected===stored,'Stale or missing import ticket.');const p=parse(text);return replace(p.events,expected)},export:()=>stored??serialize(events),lose:()=>{try{return dispatch('hold')}catch{readOnly=true;return view()}}});
}
