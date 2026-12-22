import {view,setup,recalled} from './physics.js';
import {contact64} from './physics-64d.js';
import {paths} from './probe-checks.js';

const ink='#102f31',paper='#fff2d4',mint='#8bf4cc',amber='#ffc36b',red='#ff9476',white='#fff9ec',
  green='#006956',wine='#9e361f',grid='#365856';
const f=(x,d=2)=>Number.isFinite(x)?String(+x.toFixed(d)):'—';
const ohm=x=>!x?'—':x>=1e6?f(x/1e6)+' MΩ':x>=1e3?f(x/1e3)+' kΩ':f(x)+' Ω';
const pct=x=>x>0&&x<.000001?'<0.0001%':f(x*100,x<.001?4:2)+'%';
const number=x=>typeof x==='number'?x!==0&&Math.abs(x)<.01?x.toExponential(2):f(x):String(x??'—');
const nice=s=>s.replace(/([a-z])([A-Z])/g,'$1 $2').replace(/ Um2$/,' µm²').replace(/ Um$/,' µm')
 .replace(/ Mm$/,' mm').replace(/ Pct$/,' %').replace(/ Ohm$/,' Ω').replace(/ Ua$/,' µA')
 .replace(/ Pa$/,' pA').replace(/ Us$/,' µS').replace(/ Na$/,' nA').replace(/ Uv$/,' µV').replace('Nl S','nL/s');
const kind={wire:'Wire continuity',duct:'Duct inspection',pixel:'Pixel transfer',symbolic:'Silicon relief',logic:'Switch routing',transistor:'Transistor bias',actuator:'Actuator',reference:'Reference terminal',optical:'Transparent trace'};
const dry=c=>c.open?'OPEN':ohm(c.seriesOhm);
const bridge='#e9abff',blocked='#81cfff',parked='#557776',clear='#53b79b';
const outsideBank=c=>c.detail?.selected===0||c.detail?.selected===false;
function colorFor(m,c){
 if(c.open)return red;
 if(m.net.adj[c.channel-1].length)return bridge;
 if(c.area===0||c.detail?.referenceLost)return blocked;
 if(c.flags.length)return amber;
 return outsideBank(c)?parked:clear;
}
function flag(m,c){
 const links=m.net.adj[c.channel-1],messages=new Set(c.flags);
 if(links.length)messages.add('Bridge → '+links.map(x=>x[0]).join(', '));
 return [...messages].join('  /  ');
}
function nextFlag(m,id){
 if(!m.alerts)return;
 for(let step=0;step<m.channels.length-1;step++){
   const i=(id+step)%m.channels.length,row=m.channels[i];
   if(row.open||row.flags.length||m.net.adj[i].length)return row.channel;
 }
}

// Centers in display cells. Only the 64D uses mask coordinates (below).
// Fold long ID lists to fit the display without implying electrode proximity.
function topology(line,n){
 const grid=(label,cols,rows,point=(_,i)=>[i%cols,Math.floor(i/cols)])=>({label,cols,rows,point});
 switch(line.id){
   case '01':case '16':return grid('Symbolic positions',10,10,p=>[p.cell[1],p.cell[0]]);
   case '02':return grid('Site IDs · synthetic bank',40,24);
   case '04':return grid('Connector groups 1–4',16,11,p=>[(p.position-1)%16,(p.connector-1)*3+Number(p.position>16)]);
   case '07':return grid('Face A / B · returns last',8,2,(p,i)=>[i%8,Number(p.face==='B')]);
   case '09':return grid('Shanks 1–4 · folded IDs',82,66,p=>[42*((p.shank-1)%2)+p.site%40,34*Number(p.shank>2)+Math.floor(p.site/40)]);
   case '10':return line.branch==='square'?grid('Projected 32 × 32',32,32,p=>[p.column,p.row]):
     grid('Projected · rows →',64,16,p=>[p.row,p.column]);
   case '11':return grid('ZIF pins · folded IDs',8,4,p=>[(p.pin-1)%8,Math.floor((p.pin-1)/8)]);
   case '13':return grid('Center + ring model',3.4,3.4,(_,i)=>{
     const t=(i-1)*Math.PI/3;
     return i?[1.2+1.2*Math.sin(t),1.2-1.2*Math.cos(t)]:[1.2,1.2];
   });
   case '15':return line.branch==='passive'?grid('Projected · 30 µm pitch',16,16,(_,i,d)=>[d.xUm/30,d.yUm/30]):
     grid('Source / drain terminals',2,1);
 }
 const cols=Math.min(n,Math.ceil(Math.sqrt(n*1.5)));
 return grid('ID order · schematic',cols,Math.ceil(n/cols));
}

function pathLabel(line,p,c){
 const d=c.detail;
 switch(line.id){
   case '02':return outsideBank(c)?'DIRECT ONLY · BANK OFF':d.enabled?'BANK '+f(d.responseUv,1)+' µV at 1 kHz':'SELECTED · READOUT OFF';
   case '03':return 'PIN '+p.connectorPin+' · AMP['+p.amplifierZero+'] · '+p.face.toUpperCase();
   case '04':return 'CONN '+p.connector+' · POS '+p.position+' · '+(p.net==='reference'?'REF':'E'+p.net);
   case '07':return 'FACE '+p.face+' · '+p.net.toUpperCase();
   case '09':return 'SHANK '+p.shank+' · SITE '+p.site+' · '+(outsideBank(c)?'BANK OFF':'LANE '+d.lane);
   case '10':return 'ROW '+(p.row+1)+' · COL '+(p.column+1)+' · GROUP '+d.readerGroup;
   case '11':return 'PIN '+p.pin+' · READ '+(d.readPin||'DISCONNECTED');
   case '12':if(c.kind==='wire')return 'WIRE · LUMEN '+d.lumen;break;
   case '15':if(line.branch==='oect')return 'OECT · '+p.type.toUpperCase();break;
 }
 return kind[c.kind]||'Electrode';
}

export function renderScope(canvas,line,s,scan){
 const ctx=canvas.getContext('2d'),a=s.physics,{model:m,ref,c,ac,standard,k,n,val,hz,inputMeg,amount,at}=view(line,s);
 const fill=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};
 function text(str,x,y,size,color=paper,w=960,bold=true,font='Arial'){
   ctx.font=(bold?'bold ':'')+size+'px '+font;ctx.textAlign='left';ctx.fillStyle=color;ctx.fillText(String(str),x,y,w);
 }
 const mono=(str,x,y,size,color=paper,w=960)=>text(str,x,y,size,color,w,true,'monospace');
 function paragraph(str,x,y,w,max,color=ink,size=24){
   ctx.font='bold '+size+'px Arial';let row='',count=1;
   for(const word of str.split(/\s+/)){
     if(row&&ctx.measureText(row+' '+word).width>w){
       if(count++===max){text(row+'…',x,y,size,color,w);return;}
       text(row,x,y,size,color,w);row='';y+=size+5;
     }
     row+=(row?' ':'')+word;
   }
   text(row,x,y,size,color,w);
 }
 const trace=(points,color,width=3,closed=false)=>{
   if(!points?.length)return;
   ctx.beginPath();for(const [i,[x,y]] of points.entries())i?ctx.lineTo(x,y):ctx.moveTo(x,y);
   if(closed){ctx.closePath();ctx.fillStyle=color;ctx.fill();}
   else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
 };
 const detail=c.detail||{},fault=flag(m,c),hold=m.holds.find(x=>x.stage<=s.index+1);
 const ahead=m.holds.find(x=>x.stage>s.index+1);
 const locked=s.history.length>s.index,bank=['02','09'].includes(line.id);
 const tag=a.down?(s.history.length<line.total?'TEST · FORECAST':'TEST ENGAGED'):s.history.length===line.total?'FINAL MODEL':'FORECAST';
 const {knobs,layout}=setup(line),count=knobs.length;
 const pin=line.id==='03'?paths(line,s.face)[c.channel-1]:null;
 const log=a.page===5?recalled(line,s):null;
 const status=s.fault?'ID '+s.fault+' omitted · clear FAULT to file · separate from physical flags':
   hold?'HOLD AT '+hold.stage+' · '+hold.message:fault||
   (ahead?'FORECAST HOLD AT '+ahead.stage+' · '+ahead.message:outsideBank(c)?'Outside the synthetic bank · no active readout':'No flags on this path');
 const path=pathLabel(line,pin||layout[c.channel-1],c);
 fill(0,0,1024,576,ink);
 text(line.label,26,40,32,white,660,true,'Georgia');
 mono(tag,744,38,25,a.down?mint:amber,255);
 mono(log?'CAPTURE '+log.index+' / '+a.tests.length+'    ID '+log.channel+'    STOP '+log.stage:
    'ID '+c.channel+' / '+n+'   '+path,26,78,24,mint,630);
 mono(['','1   PROCESS','2   RESPONSE','3   INSPECTION','4   TOLERANCE','5   TRIAL LOG'][a.page],705,78,24,paper,290);
 fill(0,95,1024,4,amber);
 function map(x,y,w,h){
   const {cols,rows,point,label}=topology(line,n);
   fill(x,y,w,h,'#092627');
   if(a.page===1){
     text(label,x+12,y+23,20,mint,w-24);
     y+=27;h-=27;
   }
   const size=Math.min((w-12)/cols,(h-12)/rows),gap=size>9?2:.5;
   const left=x+(w-cols*size)/2,top=y+(h-rows*size)/2;
   let mx,my;
   for(const [i,row] of m.channels.entries()){
     const [j,r]=point(layout[i],i,row.detail);
     const X=left+j*size,Y=top+r*size;
     fill(X,Y,size-gap,size-gap,colorFor(m,row));
     if(i===c.channel-1){mx=X;my=Y;}
     if(size>24)mono(line.id==='11'?layout[i].pin:i+1,X+size*.10,Y+size*.66,Math.min(size*.5,24),ink,size*.78);
   }
   ctx.lineWidth=3;ctx.strokeStyle=white;ctx.strokeRect(mx-2,my-2,size+3,size+3);
   if(size<12){ctx.beginPath();ctx.arc(mx+size/2,my+size/2,10,0,Math.PI*2);ctx.stroke();}
   return label;
 }
 function maskMap(){
   // Nominal centers on the extracted field, independent of the board face.
   // Expand only the transverse scale to resolve adjacent sites in VR.
   const X=z=>40+.4*z,Y=x=>226-2.4*x;
   fill(20,113,460,159,'#092627');
   for(const z of [0,250,500,750,1000]){
     fill(X(z),120,1,117,grid);mono(z,X(z)-10,261,17,paper,47);
   }
   for(const x of [0,20,40])fill(31,Y(x),438,1,grid);
   for(const [i,row] of m.channels.entries()){
     const [x,z]=layout[i].siteUm;
     fill(X(z)-4.5,Y(x)-5,9,10,colorFor(m,row));
   }
   const [x,z]=pin.siteUm;
   ctx.lineWidth=3;ctx.strokeStyle=white;ctx.strokeRect(X(z)-7.5,Y(x)-8,15,16);
   mono('X '+x+'   Z '+z+' µm',24,301,22,mint,244);
   mono('Neck '+f(detail.widthUm,3)+' µm',271,301,22,paper,203);
   mono('Dry '+dry(c),24,332,22,c.open?red:paper,236);
   mono('Joint '+pct(detail.joinedFraction),271,332,22,paper,203);
   mono('Wet '+number(detail.exposedUm2)+' µm²',24,363,22,c.area?paper:blocked,236);
   mono('Film '+detail.residueNm+' nm',271,363,22,paper,203);
   mono('Extra '+number(detail.unwantedUm2)+' µm²',24,394,22,detail.unwantedUm2?amber:paper,236);
   mono('Plated '+f(detail.platingPct,1)+'%',271,394,22,paper,203);
   return 'Mask · Z → µm · X ↑ ×6';
 }
 function reticle(){
   const shape=contact64(m.p,c.channel);
   const project=poly=>poly.map(([x,z])=>[751+9*x,283-9*z]);
   fill(524,108,476,345,'#092627');
   ctx.save();ctx.beginPath();ctx.rect(524,108,476,345);ctx.clip();
   for(let j=-4;j<=4;j++){fill(751+45*j,108,1,345,grid);fill(524,283+45*j,476,1,grid);}
   for(const v of shape.neighbors)trace(project(v.polygon),'#796441',1,true);
   trace(project(shape.metal),'#da9944',1,true);
   if(shape.clear)trace(project(shape.overlap),mint,1,true);
   const edges=project(shape.aperture);
   if(edges.length)trace([...edges,edges[0]],shape.clear?white:red,3);
   ctx.restore();
   mono('Au',545,140,22,amber);mono('Access',902,140,22,mint,84);
   fill(546,408,90,4,white);mono('10 µm',546,439,20);
   mono(f(detail.exposedUm2,1)+' µm²',815,438,23,mint,165);
 }
 function pairs(list,x,y,w,dy=40){
   list.forEach(([name,v],i)=>{
     const top=y+dy*i;
     fill(x,top-27,w,1,grid);
     text(name,x+2,top,23,paper,w*.52);mono(v,x+w*.55,top,23,mint,w*.44);
   });
 }
 if(a.page===5){
   if(!log){
     text('No trials saved on this carrier',28,182,40,white,920,true,'Georgia');
     paragraph('Seat the tray, pull LOCK, then lower TEST. Choose a path using CH. Raise TEST to store that trial, including the settings and load. The last twenty trials stay with this serial.',29,247,913,5,paper,28);
   }else{
     const {prior,current}=log;
     const rows=[['Dry series',r=>dry(r.c)]];
     if(prior.ac){
       rows.push(['Terminal |Z|',r=>ohm(r.ac.point.impedanceOhm)],['Out · µV',r=>f(r.ac.transferUv)],
         ['Noise · µV',r=>f(r.ac.totalUv)],['SNR · dB',r=>f(r.ac.snrDb,1)],['Pickup',r=>pct(r.ac.point.coupling)]);
     }else{
       if(!prior.c.seriesOhm&&!current.c.seriesOhm&&!prior.c.open&&!current.c.open)rows.length=0;
       const keys=Object.keys(prior.c.detail);
       if(prior.c.parasiticPf!=null)rows.push(['Shunt · pF',r=>number(r.c.parasiticPf)]);
       if(prior.c.kind==='wire')rows.push(['Leak · µS',r=>r.c.leakOhm?number(1e6/r.c.leakOhm):'0']);
       for(const key of keys)if(rows.length<6)rows.push([nice(key),r=>number(r.c.detail[key])]);
     }
     text(prior.ac?log.hz+' Hz / '+log.inputMeg+' MΩ':kind[prior.c.kind],28,148,29,white,355);
     mono('SAVED',421,148,26,amber);mono('RETEST',703,148,26,mint);
     for(const [i,[label,fn]] of rows.entries()){
       const y=202+i*46;fill(26,y-34,966,1,grid);
       text(label,30,y,26,paper,362);mono(fn(prior),420,y,26,amber,255);mono(fn(current),704,y,26,mint,280);
     }
   }
 }else if(a.page===4){
   text(k.label+'  ·  '+val+' '+k.unit+(k.local?'  /  applied to ID '+at:''),24,140,32,white,700,true,'Georgia');
   mono('REF '+k.nominal+' '+k.unit,764,138,24,amber,230);
   if(!scan)text('Calculating the response across this range…',30,310,30,mint);
   else{
     const {points,reports}=scan;
     const X=v=>70+890*(v-k.min)/(k.max-k.min);
     function plot(row,y){
       const {low,high,name,vec}=row;
       text(nice(name),24,y,25,paper,454);
       mono('RANGE  '+number(low)+'  –  '+number(high),510,y,22,mint,480);
       const Y=v=>y+99-76*(v-low)/(high-low||1);
       fill(70,y+18,890,87,'#092627');
       fill(X(k.nominal)-2,y+16,4,91,amber);
       fill(X(val)-1,y+16,2,91,white);
       for(const [i,p] of points.entries()){
         const v=vec[i],x=X(p.value),col=p.holds?red:p.open?'#e7a9ef':mint;
         if(v==null){mono('×',x-7,y+78,25,red);continue;}
         if(i>0&&vec[i-1]!=null)trace([[X(points[i-1].value),Y(vec[i-1])],[x,Y(v)]],mint,3);
         fill(x-5,Y(v)-5,10,10,col);
       }
     }
     if(!reports.length)paragraph('No resolved change on this path or in flag counts. Try another channel, or inspect the assembly metrics on SCOPE 3.',35,249,930,4,paper,29);
     else{
       plot(reports[0],185);
       if(reports[1])plot(reports[1],311);
       else mono('Only one tracked quantity changes.',70,364,24);
       mono(k.min+' '+k.unit,35,449,22,paper,180);mono(k.max+' '+k.unit,861,449,22,paper,142);
       mono(points.length+' SAMPLES   ·   RED = HOLD   × = OPEN',233,449,21,mint,599);
     }
   }
 }else if(a.page===1){
   fill(0,99,503,368,paper);
   const phase=k.stage>s.index+1?'PLANNED':locked?'FILED':k.stage<=s.index?'REWORK':'HERE';
   mono('PARAM '+(a.knob+1)+'/'+count+'   STAGE '+k.stage+' · '+phase,21,136,22,green,463);
   text(k.label,21,185,37,ink,457,true,'Georgia');
   text(val+' '+k.unit,21,240,46,wine,268);
   mono(k.local?'LOCAL · '+at:'GLOBAL',300,235,22,ink,180);
   fill(25,262,449,6,'#bfb499');
   const dx=v=>25+(v-k.min)*449/(k.max-k.min);
   fill(dx(k.nominal)-3,253,6,24,green);fill(dx(val)-5,255,10,20,wine);
   mono(k.min,22,304,20,ink,88);mono('REF '+k.nominal+'  Δ '+f(k.step*amount,5),128,304,20,green,255);
   mono(k.max,406,304,20,ink,84);
   paragraph(k.note,22,342,458,4,ink,23);
   if(pin)reticle();
   else{
     map(521,111,483,162);
     pairs(m.metrics.slice(0,4),526,313,470);
   }
 }else if(a.page===2&&ac){
   const pt=ac.point;
   text('Terminal |Z| · Ω',25,135,25,white,280);
   mono('REF',383,135,21,amber);mono('TRAY',449,135,21,mint);
   const scale=ac.curve.concat(ref.ac.curve).map(o=>Math.log10(o.impedanceOhm||1));
   const low=Math.floor(Math.min(...scale)),hi=Math.max(low+1,Math.ceil(Math.max(...scale)));
   const X=h=>83+(Math.log10(h)-1)*107,Y=z=>295-135*(Math.log10(z||1)-low)/(hi-low);
   for(let i=0;i<=4;i++){
     fill(83+107*i,154,1,141,grid);mono(['10','100','1k','10k','100k'][i],(i===4?57:71)+107*i,319,18,paper,55);
   }
   for(let i=low;i<=hi;i+=Math.ceil((hi-low)/5)){
     fill(83,Y(10**i),428,1,grid);mono('10^'+i,15,Y(10**i)+6,17,paper,61);
   }
   fill(X(hz),154,2,141,white);
   for(const [v,color] of [[ref.ac,amber],[ac,mint]]){
     trace(v.curve.map(o=>[X(o.hz),Y(o.impedanceOhm)]),color,v===ac?4:6);
     const p=v.point;
     fill(X(hz)-5,Y(p.impedanceOhm)-5,10,10,color);
     trace(Array.from({length:181},(_,i)=>[27+i*2.72,356-26*p.gain*Math.sin(Math.PI*i/45+p.lagDeg*Math.PI/180)]),color,3);
   }
   const field=(name,value,base,y)=>{
     text(name,546,y,22,paper,130);mono(base,687,y,22,amber,145);mono(value,843,y,22,mint,161);
   };
   mono(hz+' Hz   ·   '+inputMeg+' MΩ  ∥  8 pF',548,136,24,white,454);
   field('Dry path',dry(c),dry(ref.c),174);
   field('|Z|',ohm(pt.impedanceOhm),ohm(ref.ac.point.impedanceOhm),209);
   field('Phase',f(pt.phaseDeg,1)+'°',f(ref.ac.point.phaseDeg,1)+'°',244);
   field('Out µV',f(ac.transferUv),f(ref.ac.transferUv),279);
   field('Noise µV',f(ac.totalUv),f(ref.ac.totalUv),314);
   field('SNR dB',f(ac.snrDb,1),f(ref.ac.snrDb,1),349);
   field('Pickup',pct(pt.coupling)+(pt.partner?' #'+pt.partner:''),pct(ref.ac.point.coupling),384);
   const b=ac.noiseBudgetUv,r=ac.noiseReference;
   fill(0,394,1024,72,'#092627');
   const noise=v=>v>0&&v<.005?'<0.005':f(v);
   text('Tray RMS µV    Site '+noise(b.interface)+'    Series '+noise(b.series)+'    Return '+noise(b.return)+
     '    Leak '+noise(b.leakage)+'    Bridge '+noise(b.bridge)+'    Amp '+noise(b.amplifier),22,422,22,mint,980);
   const comparison=r?'Pooled '+r.stage+' saline '+r.meanUv+' ± '+r.sdUv+' µV · model Δ '+(r.residualUv>=0?'+':'')+
     f(r.residualUv)+' µV · CPE '+f(r.phaseDeg,1)+'°':pin?'No matched full-area endpoint · coupled traces '+f(detail.mutualPf,4)+' pF':
     'Model estimate · uncorrelated noise sources combine in quadrature';
   text(comparison,22,453,22,paper,980);
 }else if(a.page===2){
   fill(0,99,1024,351,paper);
   text(kind[c.kind]||'Inspection',25,141,32,ink,915,true,'Georgia');
   const fields=Object.keys(detail).filter(x=>typeof detail[x]!=='object'||detail[x]===null);
   if(c.kind==='transistor')fields.splice(3,0,'shunt');
   if(c.kind==='wire')fields.unshift('wireLeak');
   if(c.seriesOhm||ref.c.seriesOhm||c.open)fields.unshift('dryPath');
   const keys=fields.slice(0,6);
   mono('REFERENCE',434,140,22,green,207);mono('TRAY',747,140,22,wine,218);
   keys.forEach((key,j)=>{
     const y=190+j*44;
     fill(24,y-30,973,1,'#c4b795');text(({shunt:'Shunt · pF',wireLeak:'Leak · µS'})[key]||nice(key),28,y,25,ink,379);
     for(const [v,x,col] of [[ref.c,433,green],[c,748,wine]])mono(key==='dryPath'?dry(v):key==='shunt'?number(v.parasiticPf):key==='wireLeak'?number(v.leakOhm?1e6/v.leakOhm:0):number(v.detail[key]),x,y,24,col,245);
   });
 }else{
   const label=pin?maskMap():map(20,113,460,284);
   text(label,21,425,22,paper,294);
   mono(m.alerts+' FLAGGED',327,425,21,m.alerts?amber:mint,150);
   const legend=[['OPEN',red],['BLOCK',blocked],['BRIDGE',bridge],['CHECK',amber],['CLEAR',mint]];
   if(bank)legend.push(['OFF','#aac4c2']);
   legend.forEach(([name,color],i)=>mono(name,22+i*460/legend.length,454,19,color,450/legend.length));
   const rows=m.metrics.slice(0,8);
   if(line.id==='09')rows.push(['Expected tag',detail.expected||'—'],['Observed tag',detail.observed||'—'],['Output lane',detail.lane||'Off']);
   else if(rows.length<7)rows.push(...Object.entries(detail).filter(([,x])=>typeof x==='number').slice(0,7-rows.length).map(([k,v])=>[nice(k),number(v)]));
   pairs(rows,502,144,502,42);
 }
 fill(0,466,1024,54,a.page!==5&&(hold||fault||s.fault)?'#7d301f':a.page!==5&&ahead?'#69542a':'#19494a');
 text(a.page===5?(log?.delta.length?'Changed · '+log.delta.join(' / '):log?'Same fabrication settings':'Trial log · '+s.serial):status,22,502,27,white,978);
 const next=a.page===3&&nextFlag(m,c.channel);
 const msg=a.page===5?'CH browses trials · RETEST applies saved fixture to current tray · SCOPE for order':a.page===4?'One variable at a time · SCOPE for order · PARAM to change variable':
   a.page===3?'CH scans · STEP ×'+amount+' · '+(next?'Next flag at ID '+next+' · SCOPE 2 for response':
     pin?'Pooled impedance model · SCOPE 1 for local mask':bank?'OFF = outside synthetic bank · flags take priority':
     ac?'BLOCK = no access / return · SCOPE 2 for response':'SCOPE 2 for reference and tray comparison'):
   a.down?'Raise TEST to save · CH scans · Hz and LOAD adjust electrode response':
   a.page===2&&ac?'100 µV RMS in  ·  0.3–7 kHz noise  ·  TEST to engage  ·  ×'+amount:
   !s.locked?'Seat carrier and LOCK · SCOPE cycles views · PAGE returns to order':
   locked?'Filed · test before unlocking or PAGE for the order':
   'PARAM selects  ·  − / TRIM adjusts  ·  NORM restores  ·  STEP ×'+amount;
 text(msg,22,556,24,mint,982);
 canvas.refresh();
}
