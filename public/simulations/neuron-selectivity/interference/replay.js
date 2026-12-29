async function interference() {
const response = await fetch('./interference/replay.json');
if (!response.ok) throw new Error('Replay unavailable');
const B = await response.json();
const $=x=>document.getElementById(x),arms=['sum','local','context'],titles=['Sum','Local','Context'],cv=$('iNeuron'),g=cv.getContext('2d');
const C=$('ic'),M=$('im'),F=$('ifocal'),G=$('ig'),T=$('iScrub'),P=$('iPlay');
let arm='context',yaw=1.10,tilt=-.50,playing=false,anchor=0,raf,drag=null;
const row=()=>B.cases[C.value][M.value], item=a=>row().conditions[G.value][a], traces=a=>B.traces[item(a).ref], trace=a=>traces(a)[F.value]||[], truth=x=>x.miss.length+x.extra.length===0;
const opt=(v,s)=>new Option(s,String(v));
function pause(){playing=false;cancelAnimationFrame(raf);P.textContent='Replay'}
function tick(t){if(!playing)return;const m=Number(T.max);T.value=Math.min(m,51+Math.round((t-anchor)/1000*(m-51)/6));draw();if(+T.value>=m)pause();else raf=requestAnimationFrame(tick)}
function play(){if(playing){pause();return}if(+T.value>=+T.max)T.value=51;anchor=performance.now()-6000*(+T.value-51)/(+T.max-51);playing=true;P.textContent='Pause';raf=requestAnimationFrame(tick)}
function cases(m,id){
 M.replaceChildren(...B.order.map((k,i)=>opt(k,(i<24?String(i+1).padStart(2,'0'):'Stress')+' · '+k+' · '+B.cases[C.value][k].targets.length+' cells')));
 M.value=m;cells(id)
}
function cells(f){
 const d=row(),set=new Set(d.targets),extras=new Set(),miss=new Set();
 for(const a of arms){item(a).extra.forEach(i=>extras.add(i));item(a).miss.forEach(i=>miss.add(i))}
 let all=[...new Set([...miss,...extras,...set])];
 F.replaceChildren(...all.map(i=>opt(i,i+' · '+(set.has(i)?'target':'bystander'))));
 if(all.includes(+f))F.value=f;
 if(!all.length)F.add(opt(0,'Silent control'));
 F.disabled=!all.length;render()
}
function render(){
 pause();T.value=T.max;
 const q=item(arm),isTarget=row().targets.includes(+F.value),c=+F.value;
 $('iName').textContent=c?'Cell '+c+'  /  '+(isTarget?'target':'bystander'):'No drive';
 $('iVerd').textContent=(truth(q)?'Exact':'Failed')+' · '+(row().targets.length-q.miss.length)+' / '+row().targets.length+' targets';
 $('iVerd').style.color=truth(q)?'var(--mint)':'var(--red)';
 $('iDetail').textContent='Missed '+(q.miss.join(', ')||'none')+' · Unwanted '+(q.extra.join(', ')||'none')+' · '+q.cost.toFixed(3)+' model µA total absolute drive';
 $('iTable').innerHTML='<table aria-label="First recorded event times"><thead><tr><th>Event · ms</th>'+titles.map((s,i)=>'<th class="'+(arms[i]===arm?'active':'')+'">'+s+'</th>').join('')+'</tr></thead><tbody>'+['Soma','Shaft','Main tip','Branch A','Branch B'].map((s,j)=>'<tr><td>'+s+'</td>'+arms.map(a=>'<td class="'+(a===arm?'active':'')+'">'+(trace(a)[j]>0?(trace(a)[j]/100).toFixed(2):'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="small">— &nbsp; No event detected at this site.</p>';
 document.querySelectorAll('[data-arm]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.arm===arm)));
 const map=$('iMap');map.replaceChildren();
 arms.forEach((a,i)=>{
 const r=document.createElement('div');r.className='iMapRow';r.innerHTML='<span>'+titles[i]+'</span>';
 B.order.slice(0,24).forEach((m,j)=>{
 const q=B.cases[C.value][m].conditions[G.value][a],ok=truth(q),b=document.createElement('button');
 b.title=titles[i]+' · '+(j+1)+' · '+m+' · '+(ok?'exact':'failed');b.setAttribute('aria-label',b.title);b.textContent=ok?'•':'×';b.className=(ok?'':'err ')+(m===+M.value?'sel':'');b.onclick=()=>{arm=a;M.value=m;cells();$('iArms').closest('.iScreen').scrollIntoView({block:'center'})};r.append(b)
 });map.append(r)
 });draw()
}
function draw(){
 const W=cv.clientWidth,H=cv.clientHeight,ratio=Math.min(2,devicePixelRatio||1),t=+T.value;
 if(!W||!H)return;
 if(cv.width!==Math.round(W*ratio)||cv.height!==Math.round(H*ratio)){cv.width=Math.round(W*ratio);cv.height=Math.round(H*ratio)}
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,W,H);
 $('iClock').textContent=(t/100).toFixed(2)+' ms';
 const path=B.pts[C.value][F.value],v=trace(arm),target=row().targets.includes(+F.value),mint=target?'#77efcc':'#ff9278';
 if(!path)return;
 const co=Math.cos(yaw),si=Math.sin(yaw),ct=Math.cos(tilt),st=Math.sin(tilt);
 const Z=path.map(([x,y,z])=>[co*x-si*y,ct*z+st*(si*x+co*y)]);
 const low=[0,1].map(i=>Math.min(...Z.map(p=>p[i]))),high=[0,1].map(i=>Math.max(...Z.map(p=>p[i]))),scale=Math.min((W-86)/(high[0]-low[0]),(H-114)/(high[1]-low[1]));
 const pos=Z.map(([x,y])=>[(x-(low[0]+high[0])/2)*scale+W/2,(y-(low[1]+high[1])/2)*scale+H/2]);
 function line(a,b,color,w){g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.moveTo(...a);g.lineTo(...b);g.stroke()}
 function dot(p,r,color){g.fillStyle=color;g.beginPath();g.arc(...p,r,0,Math.PI*2);g.fill()}
 for(let x=18;x<W;x+=23)for(let y=17;y<H;y+=23)dot([x,y],.65,'#24505d');
 for(let j=1;j<123;j++){
 const k=j===87?38:j===103?59:j-1;
 line(pos[k],pos[j],j<=10?'#77919d':j>=87?'#748d9b':'#b1c7cf',j<=10?2.8:j>=87?1.45:2);
 }
 for(let j=0;j<123;j++){
 const s=v[7+j],lit=s&&s<=t;
 if(lit){g.shadowBlur=10;g.shadowColor=mint}
 dot(pos[j],j===10?7:lit?2.45:j<10?2.6:1,lit?mint:'#8ca8b3');g.shadowBlur=0
 }
 const label=[];g.font='12px Mono,monospace';
 for(const [idx,j,name] of [[10,0,'Soma'],[44,1,'Shaft'],[86,2,'Tip'],[102,3,'A'],[122,4,'B']]){
 const xy=pos[idx],on=v[j]>0&&v[j]<=t,color=on?(j===1?'#ffd181':mint):'#c9dbe1';
 const tw=g.measureText(name).width+9;let x=Math.max(3,Math.min(W-tw-4,xy[0]+8)),y=xy[1]-10;
 for(let k=0;k<10&&label.some(([a,b,w])=>x<a+w+2&&x+tw>a-2&&Math.abs(y-b)<18);k++)y+=19;
 if(y>H-36)y=xy[1]-28;
 label.push([x,y,tw]);line(xy,[x+tw/2,y-4],color,1);g.fillStyle='#07171de0';g.fillRect(x,y-13,tw,17);g.fillStyle=color;g.fillText(name,x+4,y);
 dot(xy,idx===10?6:3.6,on?color:'#173b47');g.beginPath();g.arc(...xy,idx===10?7:4.3,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=1.3;g.stroke()
 }
 const len=scale*100;line([20,H-53],[20+len,H-53],'#aec9d0',1.5);g.fillStyle='#aec9d0';g.fillText('100 µm',20,H-59)
}
C.onchange=()=>cases(M.value);M.onchange=()=>cells();G.onchange=()=>cells(F.value);F.onchange=render;
document.querySelectorAll('[data-arm]').forEach(b=>b.onclick=()=>{arm=b.dataset.arm;render()});
document.querySelectorAll('[data-focus]').forEach(b=>b.onclick=()=>{const [c,m,id]=b.dataset.focus.split(' ');C.value=c;G.value='connected';arm='context';cases(m,id);cv.closest('.iScreen').scrollIntoView({block:'center'});play()});
cv.onpointerdown=e=>{drag=[e.clientX,e.clientY,yaw,tilt];cv.setPointerCapture(e.pointerId)};
cv.onpointermove=e=>{if(!drag)return;yaw=drag[2]+(e.clientX-drag[0])*.009;tilt=drag[3]+(e.clientY-drag[1])*.009;draw()};
cv.onlostpointercapture=()=>drag=null;
$('iReset').onclick=()=>{yaw=1.10;tilt=-.50;draw()};
P.onclick=play;T.oninput=()=>{pause();draw()};
$('iSlow').onclick=()=>{pause();T.max=+T.max===300?1500:300;T.value=T.max;$('iSlow').textContent=+T.max===300?'Full 15 ms':'First 3 ms';draw()};
$('iSteps').innerHTML=[10,5,2.5,1.25,.625,.3125].map((z,i)=>'<div class="iBars"><span>'+z+' µs</span>'+[[12,6,6,4,4,4],[1,1,1,2,2,2]].map((v,k)=>'<b style="--shade:'+(k?'#195042':'#59452b')+';--value:'+(v[i]/12*100)+'%">'+v[i]+'</b>').join('')+'</div>').join('');
T.max=300;$('iSlow').textContent='Full 15 ms';cases('2957525','2306');new ResizeObserver(draw).observe(cv)

}
interference().catch(error => {
 document.getElementById('iDetail').textContent = 'Replay unavailable. Reload the page to try again.';
 console.error(error);
});
