/* Synthetic reference readout. Source identity comes from the simulator, never from sorting. */
(function () {
  'use strict';
  const template = dt => -Math.exp(-.5*(dt/.13)**2) + .48*Math.exp(-.5*((dt-.40)/.22)**2);
  const pageSize=6, kHz=20;
  const count = x => x.toLocaleString('en-US');
  function makeChannels(onSelect) {
    const section=document.getElementById('channels');
    const el=id=>section.querySelector('#tn-'+id);
    const nchan=el('nchan'), pick=el('ch'), nums=el('nums'), canvas=el('mix'), more=el('more');
    const label=el('mixlabel'), buf=document.createElement('canvas');
    let trial, selected, bins=[], contacts, cols, rows, current=0, start=0, clock=0, geometry;
    let ideal=false, stale=true;
    const stats=['Axons','Firing axons','Active contacts','Single-source','Active single-source','Multi-source'];
    nums.style.display='grid';
    nums.style.gridTemplateColumns='repeat(auto-fit,minmax(min(134px, 50%),1fr))';
    nums.innerHTML=stats.map(title=>'<div style="display:flex;flex-direction:column;justify-content:space-between;width:auto"><span class="tn-kicker">'+title+'</span><strong></strong></div>').join('');
    const statValues=nums.querySelectorAll('strong');
    const modelNote=section.querySelector('.tn-work + p');
    if (modelNote) modelNote.textContent='Each axon maps to the nearest contact on a rectangular grid spanning a 3.6 mm square. Ideal mode assigns one contact per axon. Single-source contacts have exactly one assigned axon, even if silent. Active contacts receive at least one spike during this trial. Each arrival adds an equal-weight biphasic template to the trace. Amplitude is relative, with the scale adjusted for each contact.';
    const save=document.createElement('button');
    save.textContent='Export map ↓';
    save.title='Download every contact, assigned axon and arrival time as CSV';
    el('findchan').after(save);
    pick.style.maxWidth='min(48vw,230px)';
    canvas.tabIndex=0;
    canvas.setAttribute('aria-describedby',label.id);
    label.setAttribute('aria-live','polite');
    const binIndex=(v,n)=>Math.max(0,Math.min(n-1,Math.floor((v+1800)*n/3600)));
    function rebuild() {
      ideal=nchan.value==='ideal';
      const n=ideal?trial.fibers.length:Number(nchan.value);
      cols=ideal?0:Math.round(Math.sqrt(n*2));
      rows=ideal?0:n/cols;
      bins=Array.from({length:n},()=>({sources:[], active:0, arrivals:0}));
      contacts=new Map();
      let active=0;
      trial.fibers.forEach((f,i)=>{
        const index=ideal?i:binIndex(f.py,rows)*cols+binIndex(f.px,cols);
        const bin=bins[index];
        contacts.set(f.id,index);
        bin.sources.push(f);
        if(f.spikes.length){active++;bin.active++;bin.arrivals+=f.spikes.length;}
      });
      const totals=[trial.fibers.length,active,bins.filter(b=>b.active).length,
        bins.filter(b=>b.sources.length===1).length,bins.filter(b=>b.active&&b.sources.length===1).length,
        bins.filter(b=>b.sources.length>1).length];
      document.getElementById('tn-contactcount').textContent=count(totals[2])+' of '+count(n)+' contacts active · '+count(totals[4])+' active with one source';
      statValues.forEach((node,i)=>node.textContent=count(totals[i]));
      pick.innerHTML=bins.map((b,i)=>'<option value="'+i+'">C'+(i+1)+' · '+(b.sources.length ? b.active+'/'+b.sources.length+' firing':'empty')+'</option>').join('');
    }
    function inspect(index, follow=false, page=0) {
      current=index;
      pick.value=String(index);
      const b=bins[index], size=b.sources.length;
      const pos=follow?Math.max(0,b.sources.findIndex(f=>f.id===selected)):0;
      start=follow?Math.floor(pos/pageSize)*pageSize:page;
      const last=Math.min(size,start+pageSize);
      const assignment=size>1?'Mixed':size===1?'Single source':'Empty';
      const shown=size>pageSize?' · Showing '+(start+1)+'–'+last:'';
      more.hidden=size<=pageSize;
      more.textContent=last===size?'First fibers ↺':'More fibers ›';
      label.textContent='C'+(current+1)+' · '+assignment+' · '+b.active+' of '+size+' axons fired · '+count(b.arrivals)+' spikes'+shown;
      canvas.setAttribute('aria-label','Contact '+(current+1)+'. Combined simulated trace above source rows. Use arrow keys to select a fiber. '+b.sources.slice(start,last).map(f=>'Fiber '+f.id+', '+f.type+', '+f.spikes.length+' spikes.').join(' '));
      stale=true;
      render(clock);
    }
    function followSelection() { if (trial) inspect(contacts.get(selected)??0,true); }
    function update(next,id) {
      const changed=next!==trial;
      trial=next;
      selected=id;
      if (changed || !bins.length) rebuild();
      followSelection();
    }

    // Add complete templates before compressing the waveform to pixel columns.
    // Peak envelopes keep brief spikes visible on small screens.
    function trace(bin,width) {
      const signal=new Float32Array(Math.ceil(trial.duration*kHz)+1);
      for(const f of bin.sources) for(const t of f.spikes) {
        const a=Math.max(0,Math.floor((t-.65)*kHz));
        const z=Math.min(signal.length,Math.ceil((t+1.45)*kHz));
        for(let i=a;i<z;i++) signal[i]+=template(i/kHz-t);
      }
      let peak=1;
      const lo=new Float32Array(width),hi=new Float32Array(width);
      for(let i=0;i<signal.length;i++) {
        const x=Math.floor(i*width/signal.length);
        const v=signal[i];
        lo[x]=Math.min(lo[x],v);
        hi[x]=Math.max(hi[x],v);
        peak=Math.max(peak,Math.abs(v));
      }
      return {lo,hi,peak};
    }
    function draw(w,h,dpr) {
      canvas.width=buf.width=Math.round(w*dpr);
      canvas.height=buf.height=Math.round(h*dpr);
      const c=buf.getContext('2d'),style=getComputedStyle(section);
      const ink=style.color, muted=style.getPropertyValue('--muted')||'#69665f';
      const mono=style.getPropertyValue('--mono')||'monospace';
      const grid=w>=810&&!ideal, side=grid?Math.floor(Math.min(h-58,w*.21)):0;
      const margin=grid?side+38:0,left=margin+(w<500?81:103), right=w-21;
      const top=91,bottom=h-25, width=Math.max(1,Math.floor(right-left));
      c.scale(dpr,dpr);
      c.textBaseline='middle';
      function text(str,x,y,color=ink,align='left',size=12,bold=false) {
        c.fillStyle=color;c.textAlign=align;c.font=(bold?'bold ':'')+size+'px '+mono;
        c.fillText(str,x,y);
      }
      function box(x,y,bw,bh,color,alpha=1) {
        c.globalAlpha=alpha;c.fillStyle=color;c.fillRect(x,y,bw,bh);c.globalAlpha=1;
      }
      const bin=bins[current], visible=bin.sources.slice(start,start+pageSize);
      const rowH=(bottom-top)/Math.max(1,visible.length);
      geometry={w,h,dpr,left,right,top,bottom,rowH,visible,grid,side};
      if(grid) {
        const dx=side/cols,dy=side/rows;
        text(cols+' × '+rows+'  CONTACTS',15,14,muted,'left',11);
        box(14,29,side+2,side+2,ink,.15);
        bins.forEach((b,i)=>{
          const x=15+(i%cols)*dx,y=30+Math.floor(i/cols)*dy;
          const color=b.sources.length>1?'#a04126':b.sources.length?'#17655f':'#f0ece3';
          box(x,y,dx-.55,dy-.55,color,b.active?1:b.sources.length?.4:1);
        });
        const sx=15+current%cols*dx,sy=30+Math.floor(current/cols)*dy;
        c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(sx-1,sy-1,dx+1,dy+1);
        c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(sx+.75,sy+.75,dx-2,dy-2);
        text('Single',15,side+43,'#17655f','left',11,true);
        text('Mixed',72,side+43,'#a04126','left',11,true);
        text('Empty',120,side+43,muted,'left',11);
        box(margin-3,8,1,h-16,ink,.16);
      }
      const steps=w<500?3:6;
      for(let i=0;i<=steps;i++) {
        const x=left+(right-left)*i/steps;
        box(x,7,1,bottom-7,ink,.1);
        text(String(Math.round(trial.duration*i/steps)),x,h-12,muted,'center',11);
      }
      text('Time (ms)',margin+10,h-12,muted,'left',11);
      const {lo,hi,peak}=trace(bin,width);
      text('C'+(current+1),margin+10,21,ink,'left',14,true);
      text('±'+peak.toFixed(1),margin+10,42,muted,'left',11);
      text('rel. units',margin+10,60,muted,'left',11);
      box(left,43,width,1,ink,.42);
      c.strokeStyle=ink;c.lineWidth=1;c.beginPath();
      for(let x=0;x<width;x++) {
        c.moveTo(left+x+.5,43-hi[x]*35/peak);
        c.lineTo(left+x+.5,43-lo[x]*35/peak);
      }
      c.stroke();
      box(margin+8,top-3,w-margin-17,1,ink,.26);
      if(!visible.length) text('No assigned axons',left+(right-left)/2,top+rowH/2,muted,'center');
      visible.forEach((f,i)=>{
        const color=window.NerveModel.types[f.type].color, y=top+rowH*(i+.5);
        if (f.id===selected) {
          box(margin+3,top+i*rowH,w-margin-6,rowH,color,.09);
          box(margin+3,top+i*rowH,3,rowH,color);
        }
        text('#'+f.id+' '+f.type,margin+10,y,color,'left',w<500?11:12,f.id===selected);
        box(left,y,right-left,1,ink,.16);
        const size=Math.min(22,rowH*.65);
        for(const spike of f.spikes) box(left+spike/trial.duration*(right-left),y-size/2,1.4,size,color);
        if(!f.spikes.length) text('silent',left+7,y-5,muted,'left',10);
      });
    }
    function render(t) {
      clock=t;
      if(!trial) return;
      const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(2,window.devicePixelRatio||1);
      if(w<100||h<100)return;
      if(stale || !geometry || geometry.w!==w || geometry.h!==h || geometry.dpr!==dpr) {
        draw(w,h,dpr);stale=false;
      }
      const {left,right,bottom}=geometry,c=canvas.getContext('2d');
      c.setTransform(1,0,0,1,0,0);
      c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(buf,0,0);
      const x=left+(right-left)*t/trial.duration;
      c.setTransform(dpr,0,0,dpr,0,0);
      c.fillStyle='#bb502b';c.fillRect(x,5,1.35,bottom-5);
      c.beginPath();c.moveTo(x-4,3);c.lineTo(x+4,3);c.lineTo(x,10);c.fill();
    }
    nchan.onchange=()=>{rebuild();followSelection();};
    pick.onchange=()=>inspect(Number(pick.value));
    el('findchan').onclick=followSelection;
    more.onclick=()=>inspect(current,false,start+pageSize>=bins[current].sources.length?0:start+pageSize);
    canvas.onclick=e=>{
      if(!geometry)return;
      const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
      const {grid,side,top,bottom,rowH,visible}=geometry;
      if(grid&&x>=15&&x<15+side&&y>=30&&y<30+side)
        inspect(Math.floor((y-30)/side*rows)*cols+Math.floor((x-15)/side*cols));
      else if(y>=top&&y<bottom&&(!grid||x>side+36)){
        const f=visible[Math.floor((y-top)/rowH)];
        if(f)onSelect(f.id);
      }
    };
    canvas.onkeydown=e=>{
      if(!trial || !['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const forward=e.key==='ArrowRight'||e.key==='ArrowDown';
      if(e.key==='ArrowLeft'||e.key==='ArrowRight') {
        inspect((current+bins.length+(forward?1:-1))%bins.length);
        return;
      }
      const fs=bins[current].sources;
      if(fs.length) {
        let j=fs.findIndex(f=>f.id===selected);
        if(j<start||j>=start+pageSize)j=start;
        else j=(j+fs.length+(forward?1:-1))%fs.length;
        onSelect(fs[j].id);
      }
    };
    save.onclick=()=>{
      const lines=['mode,contact,assigned_axons,active_axons,fiber_id,class,fascicle,x_um,y_um,spike_count,arrival_ms_pipe_separated'];
      bins.forEach((b,i)=>{
        const head=[ideal?'ideal':cols+'x'+rows,i+1,b.sources.length,b.active];
        if(!b.sources.length)lines.push(head.join(',')+',,,,,,,');
        for(const f of b.sources)lines.push([...head,f.id,f.type,f.bundle,f.px.toFixed(3),f.py.toFixed(3),
          f.spikes.length,f.spikes.map(t=>t.toFixed(4)).join('|')].join(','));
      });
      const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/csv;charset=utf-8'}));
      const a=document.createElement('a');a.href=url;
      a.download='Simulated-'+trial.stimulus+'-'+nchan.value+'-contacts.csv';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),10000);
    };
    if (typeof ResizeObserver!=='undefined') new ResizeObserver(()=>render(clock)).observe(canvas);
    return {update,render};
  }
  makeChannels.template=template;
  window.makeChannels=makeChannels;
})();
