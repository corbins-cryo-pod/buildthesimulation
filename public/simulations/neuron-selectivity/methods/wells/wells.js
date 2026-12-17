/* The same records drive all views. No network requests or patient data. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const { designs, papers, oxygen, fields, process } = window.wellStudy;
  const set = (id, markup) => { $(id).innerHTML = markup; };
  const value = id => Number($(id).value);
  const num = (v,n=3) => Math.abs(v) < 1e-8 ? '0' : String(+v.toPrecision(n));
  const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const bind = (ids,fn) => ids.forEach(id => $(id).addEventListener('input',fn));
  const metric = (name,v,warn=false) => `<span class="metric${warn?' warn':''}"><small>${name}</small><b>${v}</b></span>`;
  const choices = (id,items,callback) => {
    let buttons = items.map((label,i) => {
      let el = document.createElement('button');
      el.type = 'button';
      el.innerHTML = label;
      el.addEventListener('click',() => select(i));
      $(id).append(el);
      return el;
    });
    function select(i) {
      buttons.forEach((b,n) => b.setAttribute('aria-pressed',String(i===n)));
      callback(i);
    }
    return select;
  };
  const opts = (id,pairs,selected) => {
    pairs.forEach(([k,v]) => $(id).add(new Option(v,k)));
    $(id).value = selected;
  };
  const views = [
    ['Section','cut','Section through the loading port and throat. The cell and metal thickness are illustrative.'],
    ['Cell','top','Cap removed. The proposed axon passes over P on its way to the right.'],
    ['Metal','base','Cap and cell removed. The two bright windows are S and P. The darker leads are insulated.'],
    ['Assembly','explode','Raised cap for orientation. In service the underside meets the dielectric floor.']
  ];
  const setView = choices('views',views.map(v=>v[0]),i=>{
    const [,file,caption] = views[i];
    $('heroImg').src = window.wellAssets?.[file] || './'+file+'.webp';
    $('heroImg').alt = caption;
    $('viewCap').textContent = 'W03 · '+caption;
  });
  setView(0);
  function openReference(){
    const hash = location.hash.slice(1);
    if(/^ref[0-9]+$/.test(hash) && $(hash)){
      $(hash).open = true;
      $(hash).scrollIntoView({block:'start'});
    }
  }
  set('evidenceList',papers.map(([author,topic,result,where,url],i) =>
    `<details id="ref${i+1}"><summary><span class="code">${String(i+1).padStart(2,'0')}</span>${escape(topic)}</summary><p>${escape(result)}</p><p><a href="${url}" target="_blank" rel="noopener noreferrer">${escape(author)} ↗</a> · ${escape(where)}</p></details>`
  ).join(''));
  window.addEventListener('hashchange',openReference);
  let active = 2;
  const designSelect = choices('selectDesign', designs.map(d=>`<small>${d.id}</small> ${d.name}`), i => {
    const d = designs[active=i];
    set('plan',d.drawing);
    $('planCaption').textContent = d.id+'  /  '+d.dim+'  ·  µm';
    const refs = d.refs.map(j=>`<a href="#ref${j}">[${j}]</a>`).join(' ');
    set('brief',`<div class="code">${d.id} · ${escape(d.role)}</div><h3>${escape(d.question)}</h3>
        <p>${escape(d.idea)}</p><p><b>Test.</b> ${escape(d.test)}</p><p><b>Failure mode.</b> ${escape(d.risk)}</p>
        <p class="callout">${escape(d.decision)}</p><div class="fine">Related studies &nbsp; ${refs}</div>`);
  });
  $('prev').onclick=()=>designSelect((active+11)%12);
  $('next').onclick=()=>designSelect((active+1)%12);
  $('saveDesign').onclick=()=>{
    const d=designs[active], a=document.createElement('a');
    const text=`<svg xmlns="http://www.w3.org/2000/svg" width="960" height="570" viewBox="0 0 480 285"><rect width="100%" height="100%" fill="#f5f1e6"/><text x="12" y="22" font-family="sans-serif" font-size="15">${d.id} · ${escape(d.name)} / ${escape(d.role)}</text>${d.drawing.replace('<svg ','<svg x="0" y="34" width="480" height="212" ')}<text x="12" y="270" font-family="monospace" font-size="11">${escape(d.dim)} · µm · schematic</text></svg>`;
    a.href=URL.createObjectURL(new Blob([text],{type:'image/svg+xml'}));a.download=d.id+'-concept.svg';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  designSelect(2);
  // Small vector plots are generated at the current viewport's native scale.
  const ink='#eaf1e8', amber='#ffbf63', blue='#8bd5eb', pale='#acd4c7', rust='#ff926e';
  const text=(x,y,v,c=ink,anchor='start',size=13)=>`<text x="${x}" y="${y}" font-family="monospace" font-size="${size}" fill="${c}" text-anchor="${anchor}">${escape(v)}</text>`;
  const line=(x,y,u,v,c='#56817a',w=1)=>`<line x1="${x}" x2="${u}" y1="${y}" y2="${v}" stroke="${c}" stroke-width="${w}"/>`;
  const box=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const panel=(id,x,h,s,label)=>set(id,`<svg viewBox="0 0 ${x} ${h}" role="img" aria-label="${escape(label)}">${box(0,0,x,h,'#102e30')}${s}</svg>`);
  const ports=[30,20,10,6,4,2,0];
  opts('port',ports.map(v=>[v,v||'0 · closed']),30);
  opts('diffusion', [1000,2690,3370].map(v=>[v,v]),2690);
  function updateOxygen(){
    const d=value('port'),q=value('demand'),f=value('share'),bulk=value('bulk'),D=value('diffusion');
    const cases=oxygen.filter(r=>r[1]===f && r[2]===D && r[3]===bulk && r[4]===q);
    const [, , , , , soma,guide,max]=cases.find(r=>r[0]===d);
    const w=Math.max(314,Math.min(720,$('oxygen').clientWidth)),h=292;
    let s=text(14,24,'Maximum O₂ drop  /  µM',ink);
    const lo=Math.floor(Math.log10(Math.min(...cases.map(r=>r[7]))));
    const hi=Math.ceil(Math.log10(Math.max(bulk,...cases.map(r=>r[7]))*1.1));
    const y=v=>219-170*(Math.log10(v)-lo)/(hi-lo);
    const dx=(w-63)/7;
    for(let k=lo;k<=hi;k++){
      s+=line(53,y(10**k),w-12,y(10**k))+text(46,y(10**k)+4,10**k,pale,'end',11);
    }
    ports.forEach((p,i)=>{
      const v=cases.find(r=>r[0]===p)[7],x=53+dx*(i+.5),c=p===d?amber:blue;
      s+=box(x-.28*dx,y(v),dx*.56,220-y(v),c)+text(x,241,p,c,'middle',13);
      if(p===d || w>500){
        const near=Math.abs(y(v)-10-y(bulk))<7;
        s+=text(x,y(v)+(near?14:-7),num(v,3),near?'#102e30':c,'middle',11);
      }
    });
    s+=line(53,y(bulk),w-12,y(bulk),rust,1.9)+text(10,273,'Port Ø (µm)',pale)+text(w-11,273,'— Bulk O₂',rust,'end');
    panel('oxygen',w,h,s,'Oxygen drop rises with obstruction. Orange line shows the full available bulk concentration.');
    const failed=max>=bulk;
    set('oxyRead',metric('Soma drop',num(soma)+' µM')+metric('Guide drop',num(guide)+' µM')+metric('Lowest O₂',failed?'Infeasible':num(bulk-max,5)+' µM',failed));
    $('oxyMsg').textContent=failed?'The imposed demand exhausts the available oxygen in this model. Change demand or add an exchange path.':
      `The largest drop occurs ${guide>soma?'in the guide':'at the soma proxy'}. The model uses ${num(100*max/bulk)}% of the available concentration there. Other nutrients and waste are unresolved.${d===2?' The 2 µm port is sensitive to grid size.':''}`;
  }
  bind(['port','demand','bulk','diffusion','share'],updateOxygen);
  function preset(d,b,f){
    $('port').value=d;$('demand').value=14.375;$('bulk').value=b;$('share').value=f;$('diffusion').value=2690;
    updateOxygen();
  }
  $('open').onclick=()=>preset(30,200,0);
  $('limited').onclick=()=>preset(0,50,0);
  $('lane').onclick=()=>preset(30,200,.1);
  // Keep the calibration coefficient fixed when the structure changes.
  const fitted=fields.ref2.S[2]/fields.ref2.P[2];
  const names=[
    ['ref2','W03 · Ø30 port'],['ref4','W03 · finest mesh'],['port20','Ø20 port'],['narrow2','Ø14 port'],
    ['port10','Ø10 port'],['port6','Ø6 port'],['port4','Ø4 port'],['port2','Ø2 port'],['closed2','Port closed'],
    ['broad2','Ø40 port'],['half2','0.5 µm throat'],['tall2','W08 · 3 µm throat'],
    ['slip2','Contacts shifted 2 µm'],['cell0','Body over S · 0.5 µm gap'],['cell1','Body over S · 1 µm gap'],
    ['cell2','Body over S · 2 µm gap'],['cell3','Body centered · 0.5 µm gap'],['cell5','Body near P · 0.5 µm gap']
  ];
  opts('fieldCase',names.filter(([id])=>fields[id]),'ref2');
  function updateField(){
    const key=$('fieldCase').value, { S,P }=fields[key];
    const mode=$('source').value;
    const a=mode==='fit'?fitted:mode==='manual'?value('ratio'):mode==='S'?0:1;
    const r=S.map((v,i)=>mode==='P'?P[i]:v-a*P[i]);
    $('ratioOut').textContent=mode==='P'?'P alone':num(a,5);
    if(mode!=='manual')$('ratio').value=a;
    $('ratio').disabled=mode==='P';
    const w=Math.max(314,Math.min(720,$('fieldChart').clientWidth)),h=225;
    const labels=['A · S','A · P','A · R1','A · R2','B · S'];
    const mx=Math.max(...r.slice(0,5).map(Math.abs),1);
    let s=text(14,23,'Potential  /  µV per nA',ink);
    const zero=(w-29)/2, scale=(w-165)/2/mx;
    labels.forEach((name,i)=>{
      const y=45+i*32;
      s+=text(13,y+5,name,pale,'start',12)+line(65,y,w-89,y,'#325655');
      s+=box(Math.min(zero,zero+r[i]*scale),y-7,Math.abs(r[i]*scale),14,r[i]<0?blue:amber);
      s+=text(w-12,y+5,num(r[i],4),ink,'end',12);
    });
    s+=line(zero,31,zero,185,ink)+text(zero,209,'0',pale,'middle',12);
    panel('fieldChart',w,h,s,'Signed field transfer to active well A and neighboring well B');
    set('fieldRead',metric('R1',num(r[2],4)+' µV')+metric('R2',num(r[3],4)+' µV')+metric('B · soma',num(r[4])+' µV'));
    $('fieldMsg').textContent=mode==='S'||mode==='P'?
      `In this case P produces ${num(P[2]/S[2])}× the R1 pickup of S at equal current. Both pickups are instantaneous in this model.`:
      `The magnitude at R1 is ${num(Math.abs(r[2]/S[2])*100)}% of S alone. Canceling R1 in this case would require P fraction ${num(S[2]/P[2],5)}. The balance does not target a membrane response.`;
  }
  bind(['fieldCase','source'],updateField);
  $('ratio').oninput=()=>{$('source').value='manual';updateField()};
  $('balance').onclick=()=>{$('source').value='fit';updateField()};
  function updateTime(){
    const x=value('origin'),v=value('speed'),b=value('blind'),f=value('sample'),d=value('delay');
    const t=[120,225,420].map(a=>d+(a-x)/(v*1000));
    const end=Math.max(1.02,b*1.2,t[2]*1.18);
    $('speedOut').textContent=v.toFixed(2)+' m/s';
    $('blankOut').textContent=b.toFixed(2)+' ms';
    $('delayOut').textContent=d.toFixed(2)+' ms';
    const w=Math.max(314,Math.min(720,$('timing').clientWidth)),h=237;
    let s=text(12,24,'Arrival after trigger  /  ms')+text(12,50,'Shaded = unobservable',rust,'start',12);
    const pos=t=>48+(w-145)*t/end;
    s+=box(48,61,pos(b)-48,119,'#693e36');
    for(let i=0;i<3;i++){
      const y=82+i*38;
      const ok=t[i]>b;
      s+=text(13,y+5,['R1','R*','R2'][i],pale)+line(48,y,w-97,y,'#698b85')+dot(pos(t[i]),y,6,ok?amber:rust);
      s+=text(w-10,y+4,t[i].toFixed(3)+' ms',ok?amber:rust,'end',12);
    }
    for(let i=0;i<5;i++){
      const time=end*i/4,px=pos(time);
      s+=line(px,183,px,191)+text(px,209,time.toFixed(2),pale,'middle',11);
    }
    panel('timing',w,h,s,'Modeled arrival at each contact relative to the recording blind interval');
    const msg=t[0]>b?'Both W03 arrivals fall after recovery.':t[1]>b?'R1 is masked. The optional W07 pair R* and R2 falls after recovery.':t[2]>b?'Only R2 is outside the blind interval. Direction is unresolved.':'Every predicted arrival is masked. Do not score a silent trace as a miss.';
    $('timeRead').textContent=`${msg} R1 to R2 spans ${num(t[2]-t[0],4)} ms, or ${num((t[2]-t[0])*f)} sample intervals.`;
  }
  bind(['origin','speed','blind','delay','sample'],updateTime);
  const sheets=['01-Coupon','02-Seat','03-Guide','04-Layers'];
  const sheetSelect=choices('drawings',sheets.map(n=>n.slice(3)),i=>{
    const img=$('mask');
    img.src=window.wellAssets?.[sheets[i]]||'./'+sheets[i]+'.svg';
    img.alt='R01 engineering drawing · '+sheets[i].slice(3);
  });
  sheetSelect(0);
  $('expand').onclick=()=>{
    $('large').src=$('mask').src;$('large').alt=$('mask').alt;
    $('large').style.width='100%';$('zoom').showModal();
  };
  document.querySelectorAll('[data-resource]').forEach(b=>b.onclick=()=>{
    const name=b.dataset.resource;
    $('large').src=window.wellAssets?.[name]||'./'+name+(name==='field-map'?'.png':'.svg');
    $('large').alt=b.textContent;
    $('large').style.width='100%';$('zoom').showModal();
  });
  $('close').onclick=()=>$('zoom').close();
  $('zoomIn').onclick=()=>{$('large').style.width='1600px'};
  $('zoomReset').onclick=()=>{$('large').style.width='100%'};
  set('process',process.map(([name,p],i)=>`<details ${i===0?'open':''}><summary>${name}</summary><p>${escape(p)}</p></details>`).join(''));
  function render(){updateTime();updateOxygen();updateField()}
  render(); openReference();
  let frame;
  window.addEventListener('resize',()=>{ cancelAnimationFrame(frame);frame=requestAnimationFrame(render); });
})();
