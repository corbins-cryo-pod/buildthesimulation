import {titles,layouts,connect,positions,aggregate,counts,routing,challengeSummary,largeSummary,presets,rowName,selected,rowCSV} from './study.js';
import {draw} from './view.js';
const el=id=>document.getElementById(id);
function table(cols,items){
 const line=(a,k)=>'<tr>'+a.map(v=>'<'+k+'>'+v+'</'+k+'>').join('')+'</tr>';
 return '<table><thead>'+line(cols,'th')+'</thead><tbody>'+items.map(v=>line(v,'td')).join('')+'</tbody></table>';
}
function button(label,fn){
 const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b;
}
function dropdown(id,options,init){
 const field=el(id);field.replaceChildren(...options.map(v=>{const o=document.createElement('option');o.textContent=v;o.value=v;return o}));field.value=String(init);
}
function findings(D){
 const C=D.cultures,implants=layouts.slice(1),total=k=>aggregate(C,k);
 el('mainTable').innerHTML=table(['Layout','A','B','C','Total','Both grids'],layouts.map(k=>[titles[k],...C.map(c=>c.designs[k].best.length),...total(k).slice(0,2)]));
 el('burden').innerHTML=table(['Layout','Excluded somas','New paths'],layouts.map(k=>[titles[k],...total(k).slice(4)]));
 el('deep').innerHTML=table(['Layout','≥100 µm','200–300 µm'],layouts.map(k=>[titles[k],...total(k).slice(2,4)]));
 const s=total('shank'),d=total('twin'),h=total('hybrid');
 el('summary').textContent='Across three cultures, halving the supports reduced geometric soma exclusions by '+(100*(1-d[4]/s[4])).toFixed(1)+'% and the number of cells that needed a new tree by '+(100*(1-d[5]/s[5])).toFixed(1)+'%. With the same four supports, the hybrid isolated '+h[2]+' cells at least 100 µm deep and the double-sided array isolated '+d[2]+'.';
 el('folds').innerHTML=table(['Held out','Rows chosen on other two','Held-out count','Hybrid','Two faces'],D.choices.map((v,i)=>['ABC'[i],v.rows.map(rowName).join(' '),v.both[i],...['hybrid','twin'].map(k=>selected(C[i],presets[k]).both.length)]));
 const transferred=D.choices.reduce((n,v,i)=>n+v.both[i],0);
 const merged=k=>C.reduce((n,c)=>n+selected(c,presets[k]).both.length,0);
 el('engaged').innerHTML=table(['Held out','All supports used','Held-out count','Unrestricted'],D.engaged.map((v,i)=>['ABC'[i],v.rows.map(rowName).join(' '),v.both[i],D.choices[i].both[i]]));
 const limitedTotal=D.limited.reduce((n,v,i)=>n+v.both[i],0);
 el('limited').innerHTML=table(['Held out','Single face on each support','Held-out count','Unrestricted'],D.limited.map((v,i)=>['ABC'[i],v.rows.slice(0,4).map(rowName).join(' '),v.both[i],D.choices[i].both[i]]));
 el('limitText').textContent='The 32-lead limit leaves 16 ways to choose one face on each shank plus all four surface rows. It yielded '+limitedTotal+' isolated cells across the three held-out tests. The unrestricted search yielded '+transferred+'. This comparison uses individual commands only.';
 el('foldText').textContent='Across the three held-out tests, the selected rows isolated '+transferred+' distinct cell identities, compared with '+merged('hybrid')+' for the hybrid and '+merged('twin')+' for two faces. Each row gets one initial command per candidate here. If two rows reach the same cell, either command can qualify it on both grids. The main table freezes one initial command per cell across all rows.';
 el('groups').innerHTML=table(['Layout','Fine','Coarse','Axon change','All three'],implants.map(k=>[titles[k],...challengeSummary(C,k).slice(1)]));
 const more=()=>{
  const n=+el('size').value;
  el('wideTable').innerHTML=table(['Layout','Asked','Hits','Misses','Extras','No soma','Exact'],implants.map(k=>{
   const [nc,a,h,m,e,x,y]=largeSummary(C,k,n);
   return [titles[k],a,h,m,e,x,y+' / '+nc];
  }));
  el('wideText').textContent='Totals pool one '+n+'-target command per eligible culture. Extra cell detections are counted even when there was no somatic response.';
 };el('size').onchange=more;more();
}
function wiring(rows){
 const w=+el('width').value,s=+el('gap').value,e=+el('edge').value;
 const state=r=>routing(r,w,s,e),p=state(rows);
 const g=el('cross').getContext('2d');
 g.fillStyle='#091d25';g.fillRect(0,0,1080,220);
 g.fillStyle='#396075';g.fillRect(40,83,1000,86);
 g.fillStyle='#7a5344';for(const x of [40,1040-50*e])g.fillRect(x,83,50*e,86);
 const left=(1080-50*(p.capacity*w+(p.capacity-1)*s))/2;
 g.fillStyle='#ffd081';for(let i=0;i<p.capacity;i++)g.fillRect(left+50*(w+s)*i,96,w*50,60);
 g.fillStyle='#f6f5eb';g.font='32px Lab';g.textAlign='left';g.fillText('20 µm support width',40,53);
 g.textAlign='right';g.fillText(p.capacity+' leads per layer',1040,53);
 el('limits').innerHTML=table(['Routing case','Leads on each shank','Max','Min. layers'],[['Hybrid',presets.hybrid],['Two faces',presets.twin],['Your selection',rows]].map(([title,r])=>{
   const v=state(r);return [title,v.lanes.join(' / '),v.peak,v.levels];
 }));
 el('routingText').textContent='Allow '+e+' µm on each edge. A layer can carry '+p.capacity+' leads at '+w+' µm width and '+s+' µm separation. The number of layers is rounded up for the busiest shank. Connections to surface rows run outside the shanks.';
}
export function start(D){
 const C=D.cultures,canvas=el('scene'),slider=el('progress'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 let state={idx:0,key:'hybrid',view:'layout',rows:[...presets.hybrid],f:reduce?1:0,angle:0,depth:0,wide:1};
 let playing=false,net=0,drag=null,prev=null;
 function render(){draw(canvas,D,state);slider.value=Math.round(state.f*1000)}
 function pause(){playing=false;cancelAnimationFrame(net);el('play').textContent=state.f>=1?'Replay':'Play'}
 function tick(now){
   if(!playing)return;
   if(prev!==null)state.f=Math.min(1,state.f+Math.min(80,now-prev)/(state.view==='layout'?6800:5600));
   prev=now;render();if(state.f>=1)pause();else net=requestAnimationFrame(tick);
 }
 function run(){pause();if(state.f>=1)state.f=0;playing=true;prev=null;el('play').textContent='Pause';net=requestAnimationFrame(tick)}
 function swap(next,auto=true){
  pause();Object.assign(state,next);
  const k=state.key;
  if(k==='custom'||k==='plane'){state.view='layout'}
  if(state.view==='detail')state.key='twin';
  if('view'in next||'key'in next){state.angle=0;state.f=reduce?1:0}
  state.depth=state.view==='layout'?+el('depth').value:0;
  const z=C[state.idx].designs[state.key];
  if(z?.wide)state.wide=Math.min(state.wide,z.wide.length-1);
  describe();render();if(auto&&!reduce)run();else pause();
 }
 function choose(r){swap({key:'custom',view:'layout',rows:[...r].sort((a,b)=>a-b)},false)}
 const selectors=[...layouts,'custom'].map((k,i)=>button(['Surface','Eight shanks','Hybrid','Two faces','Choose rows'][i],()=>swap({key:k,view:state.view==='detail'?'layout':state.view})));
 el('pick').replaceChildren(...selectors);
 const modes=['layout','detail','eight','many'];
 const switches=modes.map((m,i)=>button(['Individual cells','Shank detail','Eight together','Larger groups'][i],()=>{
   const key=m==='detail'?'twin':m!=='layout'&&['plane','custom'].includes(state.key)?'hybrid':state.key;
   swap({view:m,key});
 }));
 el('modes').replaceChildren(...switches);
 const arms=Array.from({length:12},(_,i)=>{
   const b=button(rowName(i),()=>{
    const a=state.rows;
    if(!a.includes(i)&&a.length>=8){el('status').textContent='Eight rows are connected. Release one before adding another.';return}
    choose(a.includes(i)?a.filter(j=>j!==i):[...a,i]);
   });
   b.style.setProperty('--tone',['#ffd081','#d7adff','#74dced'][Math.floor(i/4)]);
   b.setAttribute('aria-label',['Front','Back','Surface'][Math.floor(i/4)]+' row '+(i%4+1));return b;
 });
 el('arms').replaceChildren(...arms);
 el('exportRows').onclick=()=>{
  const tag=document.createElement('a');tag.href='data:text/csv;charset=utf-8,'+encodeURIComponent(rowCSV(D,state.rows));
  tag.download='Contact-positions.csv';tag.click();
 };
 function diagram(rows){
  let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="-25 -25 550 550" role="img" aria-label="Projection of selected rows"><rect width="500" height="500" fill="#07151b" stroke="#40596a"/>';
  for(const [x,y,w,h]of [[125,250,20,10],[375,250,20,10],[250,125,10,20],[250,375,10,20]]){
    svg+='<rect x="'+(x-w/2)+'" y="'+(y-h/2)+'" width="'+w+'" height="'+h+'" fill="#9cbac3"/>';
  }
  D.pads.forEach((r,j)=>{
   const [x,y]=r[0], [u,v]=r[31], color=rows.includes(j)?['#ffd081','#d7adff','#74dced'][Math.floor(j/4)]:'#58707a';
   const dx=j<8?(j%4>=2?Math.sign(x-250)*49:0):j<10?Math.sign(x-250)*29:0;
   const dy=j<8?(j%4<2?Math.sign(y-250)*38:0):j>=10?Math.sign(y-250)*30:0;
   if(j>=8)for(const [a,b] of r)svg+='<circle cx="'+a+'" cy="'+b+'" r="3.7" fill="'+color+'"/>';
   else svg+='<rect x="'+(x-3)+'" y="'+(y-3)+'" width="6" height="6" fill="'+color+'"/>';
   svg+='<text x="'+((x+u)/2+dx)+'" y="'+((y+v)/2+dy+9)+'" font-size="27" fill="'+color+'" font-family="Mono,monospace" text-anchor="middle">'+rowName(j)+'</text>';
  });
  el('diagram').innerHTML=svg+'<text x="250" y="260" text-anchor="middle" font-size="22" fill="#b2cdd4">Top view</text></svg>';
 }

 function describe(){
   const {key,idx,view,rows,wide,depth}=state,c=C[idx],custom=key==='custom';
   const z=custom?selected(c,rows):c.designs[key];
   selectors.forEach((b,i)=>b.setAttribute('aria-pressed',String([...layouts,'custom'][i]===key)));
   switches.forEach((b,i)=>b.setAttribute('aria-pressed',String(modes[i]===view)));
   arms.forEach((b,i)=>b.setAttribute('aria-pressed',String(rows.includes(i))));
   el('depthFilter').hidden=view!=='layout';el('manyFilter').hidden=view!=='many';el('builder').hidden=!custom;
   if(custom){diagram(rows);el('exportRows').disabled=!rows.length}
   el('status').textContent=rows.length+' / 8 rows connected · '+rows.length*32+' contacts';
   el('switchTitle').textContent=titles[key];
   let caption,txt,live,reading;
   if(view==='layout'){
     const visible=id=>positions(c)[id-1][2]>=depth;
     caption='Drag to rotate. Green marks the cells isolated on both field grids. Blue includes additional successes on the fine grid. Marker sizes are illustrative.';
     txt=custom?'Compare rows in the same four-shank model. The totals below use the same rows in each culture.':
       ({plane:'Eight surface rows sit on the top of the cube. No shank enters the culture.',shank:'Eight shanks carry one row of 32 contacts each.',hybrid:'Four implanted rows run down the front of each shank. The other four rows sit at the perimeter of the top surface.',twin:'A second row on the back of each support provides 64 contacts per shank. No contact sits on the top of the culture.'})[key];
     live=table(['Culture','Fine + retests','Both grids'],C.map((x,i)=>{const d=custom?selected(x,rows):x.designs[key],xp=positions(x);
       return ['ABC'[i],...[d.best,d.both].map(ids=>ids.filter(id=>xp[id-1][2]>=depth).length)]}));
     reading='Culture '+'ABC'[idx]+' · '+z.best.filter(visible).length+' of '+z.best.length+' individually isolated cells meet this depth filter. The excluded soma count always covers the whole cube.';
   }else if(view==='detail'){
     caption='The two contact planes move apart for inspection. The modeled sites sit flush with the support.';
     txt='The two-sided concept keeps four shanks. A separate back row doubles the number of connections that each support must carry.';
     live=table(['Dimension','Value'],[['Contact window','5 × 9 µm'],['Vertical pitch','10 µm'],['End gap','1 µm'],['Shank section','20 × 10 µm'],['Depth','450 µm']]);
     reading='The routing tool below estimates how many metal layers the leads would occupy.';
   }else{
     const small=view==='eight',r=small?z.allOn[0]:z.wide[wide];
     if(!small)dropdown('many',z.wide.map(v=>v.asked.length),r.asked.length);
     caption='The time slider follows the first detected event on each responding cell. Final classifications appear below the animation. Time speeds up after 3.15 ms.';
     txt='Culture '+'ABC'[idx]+' · '+r.asked.length+' selected cells received one combined command. The paths and markers come from the connected simulation.';
     live=small?table(['All eight','Hits','Misses','Others'],z.allOn.map((v,i)=>[['Fine','Coarse','Axon change'][i],v.hit.length,v.miss.length,v.extra.length])):
       table(['Asked','Hits','Misses','Others'],z.wide.map(v=>[v.asked.length,v.hit.length,v.miss.length,v.extra.length]));
     reading=small?'Of the 30 random subsets, '+z.patterns.slice(2).filter(v=>v[1]&&v[2]&&v[3]).length+' passed all three tests. These eight neurons were selected after individual calibration.':
       r.extra.length+' other cells showed events, including '+r.hidden.length+' with no detected somatic event. '+r.miss.length+' requested cells lacked a full response.';
   }
   el('caption').textContent=caption;el('bodyText').textContent=txt;el('live').innerHTML=live;el('reading').textContent=reading;wiring(rows);
 }
 el('base').onclick=()=>choose(presets.hybrid);el('twin').onclick=()=>choose(presets.twin);
 el('clear').onclick=()=>choose([]);el('hold').onclick=()=>choose(D.choices[state.idx].rows);
 el('used').onclick=()=>choose(D.engaged[state.idx].rows);
 el('low').onclick=()=>choose(D.limited[state.idx].rows);
 el('explore').onclick=()=>{choose(D.choices[state.idx].rows);el('ops').scrollIntoView({block:'center'})};
 el('culture').onchange=e=>swap({idx:+e.target.value});el('depth').onchange=()=>swap({},false);
 el('many').onchange=e=>swap({wide:C[state.idx].designs[state.key].wide.findIndex(v=>v.asked.length===+e.target.value),f:reduce?1:0});
 el('play').onclick=()=>playing?pause():run();el('reset').onclick=()=>{state.angle=0;render()};
 slider.oninput=()=>{pause();state.f=+slider.value/1000;render();pause()};
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e.clientX};
 canvas.onpointermove=e=>{if(drag!==null){state.angle+=(e.clientX-drag)*.01;drag=e.clientX;render()}};
 canvas.onlostpointercapture=()=>{drag=null};
 canvas.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();state.angle+=e.key==='ArrowLeft'?-.15:.15;render()}};
 for(const id of ['width','gap','edge']){dropdown(id,id==='edge'?[.5,1,1.5,2,3]:[.25,.5,.75,1,1.5,2],1);el(id).onchange=()=>wiring(state.rows)}
 findings(D);el('loading').hidden=true;swap({});document.fonts.ready.then(()=>{render();wiring(state.rows)});
}
