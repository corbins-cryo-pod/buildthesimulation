// The four solid supports stay in place when a row is disconnected.
export const layouts=['plane','shank','hybrid','twin'];
export const titles={plane:'Surface array',shank:'Eight shanks',hybrid:'Surface + four shanks',twin:'Four double-sided shanks',custom:'Your row selection'};
export const presets={twin:[0,1,2,3,4,5,6,7],hybrid:[0,1,2,3,8,9,10,11]};
export const rowName=j=>['F','B','S'][Math.floor(j/4)]+(j%4+1);
const cache=new WeakMap();
export function positions(obj){
 if(!cache.has(obj)){
  const raw=atob(obj.xyz),v=i=>(raw.charCodeAt(i)+256*raw.charCodeAt(i+1))/100;
  const a=[];for(let i=0;i<raw.length;i+=6)a.push([v(i),v(i+2),v(i+4)]);
  cache.set(obj,a);
 }
 return cache.get(obj);
}
export function connect(study,R){
 study.old=R.layout;
 for(const [i,c]of study.cultures.entries()){
  if(c.seed!==R.cultures[i].seed)throw Error('Culture mismatch');
  c.xyz=R.cultures[i].xyz;c.eightOmitted=R.cultures[i].omitted;
 }
 return study;
}
export function selected(c,rows){
 const merged=k=>[...new Set(rows.flatMap(j=>c.rows[j][k]))].sort((a,b)=>a-b);
 return {best:merged('best'),fine:merged('fine'),both:merged('both'),overlap:c.omitted.length};
}
export function routing(rows,width,space,edge){
 const lanes=[0,1,2,3].map(i=>32*(Number(rows.includes(i))+Number(rows.includes(i+4))));
 const capacity=Math.max(0,Math.floor((20-edge*2+space)/(width+space)+1e-10));
 const peak=Math.max(...lanes);
 return {lanes,peak,capacity,levels:peak?(capacity?Math.ceil(peak/capacity):Infinity):0};
}
export function counts(c,key,rows=[]){
 const v=key==='custom'?selected(c,rows):c.designs[key],xyz=positions(c);
 const d=v.best.map(i=>xyz[i-1][2]);
 return [v.best.length,v.both.length,d.filter(x=>x>=100).length,d.filter(x=>x>=200&&x<300).length,v.overlap,v.rerouted||0];
}
export function aggregate(group,key,rows=[]){
 return group.map(c=>counts(c,key,rows)).reduce((a,b)=>a.map((v,j)=>v+b[j]));
}
export function supportRows(D,key,choices){
 if(key==='shank')return D.old.map((d,i)=>({pads:d.pads,code:0,slot:i}));
 if(key==='plane')return Array.from({length:8},(_,i)=>({pads:Array.from({length:32},(_,j)=>[40+i*60,95+10*j,0]),code:2,slot:i}));
 return (key==='custom'?choices:presets[key]).map(i=>({pads:D.pads[i],code:Math.floor(i/4),slot:i}));
}
export function challengeSummary(cultures,k){
 const z=cultures.flatMap(c=>c.designs[k].patterns.slice(2));
 return [z.length,...[1,2,3].map(j=>z.filter(v=>v[j]).length),z.filter(v=>v[1]&&v[2]&&v[3]).length];
}
export function largeSummary(cultures,k,n){
 const group=cultures.map(c=>c.designs[k].wide.find(v=>v.asked.length===n)).filter(Boolean);
 return [group.length,...['asked','hit','miss','extra','hidden'].map(j=>group.reduce((s,r)=>s+r[j].length,0)),group.filter(v=>v.ok).length];
}
export function time(step){return Math.round(50+265*Math.min(1,step/.68)+1185*Math.max(0,Math.min(1,(step-.68)/.16)))}
export function rowCSV(D,rows){
 const out=['row,contact_in_row,x_um,y_um,depth_um,extent_x_um,extent_y_um,extent_z_um'];
 for(const j of rows){
   const size=j>=8?(j>=10?[9,5,0]:[5,9,0]):(j%4>=2?[0,5,9]:[5,0,9]);
   D.pads[j].forEach((p,i)=>out.push([rowName(j),i+1,...p,...size].join(',')));
 }
 return out.join('\n')+'\n';
}
