// Traced section in µm. The longitudinal axis and locations of sampled fibers are modeled.
(function(){
  const tau=2*Math.PI;
  const light={SA1:'#ff9873',FA1:'#72e0ca',SA2:'#efca64',FA2:'#b9adff'};
  function sequence(seed) {
    let s=seed>>>0;
    return ()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  }
  function extents(pts){
    const xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]);
    return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  }
  function interior(pts,x,y,gap=0){
    let inside=false;
    for(let k=0,j=pts.length-1;k<pts.length;j=k++){
      let [a,b]=pts[j],[c,d]=pts[k];
      if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
      if(gap){
        let dx=c-a,dy=d-b;
        let f=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
        if((a+f*dx-x)**2+(b+f*dy-y)**2<gap*gap)return false;
      }
    }
    return inside;
  }
  function distribute(section){
    const rnd=sequence(17032),sites=[],profiles=section.fascicles;
    const size=profiles.reduce((s,f)=>s+f.area,0);
    const boxes=profiles.map(f=>extents(f.points));
    // Keep every prefix stable across resizing. Sampling weights follow profile area.
    for(let i=0;i<2048;i++){
      let u=rnd()*size,k=0;
      while(k<profiles.length-1 && (u-=profiles[k].area)>0)k++;
      if(i<12)k=[7,0,4,10,9,5,1,11,6,3,8,2][i];
      const p=profiles[k],[a,b,c,d]=boxes[k];
      let best=-1,choice;
      for(let t=0;t<180;t++){
        const x=a+(c-a)*rnd(),y=b+(d-b)*rnd();
        if(!interior(p.points,x,y,13)||!interior(section.outer,x,y,8)) continue;
        let dist=Infinity;
        for(const q of sites)if(q.bundle===p.id)dist=Math.min(dist,(q.px-x)**2+(q.py-y)**2);
        if(dist>best){best=dist;choice={px:x,py:y,bundle:p.id}}
        if(dist>(i<128?78:i<512?47:24)**2)break;
      }
      if(!choice)throw Error('Cannot place fiber '+i);
      sites.push(choice);
    }
    return sites;
  }
  function point(c,x,y,r,color){
    c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
  }
  function line(c,x,y,X,Y,color,w=1) {
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=color;c.lineWidth=w;c.stroke();
  }
  function label(c,x,y,str,color='#e9e6d7',align='left',size=12) {
    c.fillStyle=color;c.textAlign=align;c.font=size+'px "Liberation Mono", monospace';c.fillText(str,x,y);
  }
  function aura(c,x,y,r,color){
    let g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffffdf');g.addColorStop(.28,color);g.addColorStop(1,color+'00');
    point(c,x,y,r,g);
  }
  function path(pts){
    const p=new Path2D();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;
  }
  function shade(c,a,b,...colors){
    let g=c.createLinearGradient(...a,...b);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function body(ctx,w,h){
    let g=ctx.createRadialGradient(w*.42,h*.4,16,w*.48,h*.44,w*.76);
    g.addColorStop(0,'#334345');g.addColorStop(.72,'#162327');g.addColorStop(1,'#0d191c');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let x=0;x<w;x+=25)line(ctx,x,0,x,h,'#d6ede90b');
    for(let y=0;y<h;y+=25)line(ctx,0,y,w,y,'#d6ede90b');
  }
  function loft(c,ring,dx,dy,outer,rnd,selected=false){
    // Extrude each traced boundary along the projected shaft. Depth sort the side walls.
    let angle=Math.atan2(dy,dx),co=Math.cos(angle),si=Math.sin(angle);
    const projected=ring.map(([x,y])=>x*co+y*si),a=ring.map(([x,y])=>y*co-x*si);
    const min=Math.min(...a),max=Math.max(...a),range=max-min;
    const walls=!dx&&!dy?[]:ring.map((p,i)=>({i,j:(i+1)%ring.length,d:projected[i]})).sort((a,b)=>b.d-a.d);
    for(let {i,j} of walls){
      const [x,y]=ring[i],[X,Y]=ring[j],t=((a[i]+a[j])*.5-min)/range;
      let val=.45+.45*Math.sin(Math.PI*(.88*t+.12))+.07*Math.cos(t*22)+.04*rnd()-.27*t;
      let rgb=outer?[185,139,104]:[228,199,143];
      let color='rgb('+rgb.map(v=>Math.round(v*val)).join(',')+')';
      const wall=path([[x,y],[x+dx,y+dy],[X+dx,Y+dy],[X,Y]]);
      c.fillStyle=color;c.fill(wall);c.strokeStyle=color;c.lineWidth=1;c.stroke(wall);
      let n=Math.min(24,Math.ceil(Math.abs(a[i]-a[j])*.9));
      for(let j=0;j<n;j++){
        let r=rnd(),sx=x+r*(X-x),sy=y+r*(Y-y);
        line(c,sx,sy,sx+dx,sy+dy,rnd()>.47?'#ffedbb42':'#462e1d47',.3+rnd()*.8);
      }
    }
    if(outer&&(dx||dy)){
      const mid=ring.reduce((u,p)=>[u[0]+p[0]/ring.length,u[1]+p[1]/ring.length],[0,0]);
      for(let k of [-.26,.14]){
        const offset=k*range;
        const sx=mid[0]-si*offset,sy=mid[1]+co*offset;
        for(let [ink,width] of [['#583c2d99',4],['#884333',2.6],['#fba07e',.65]]){
          c.beginPath();c.moveTo(sx,sy);
          c.bezierCurveTo(sx+dx*.32,sy+dy*.32+13,sx+dx*.61,sy+dy*.61-18,sx+dx,sy+dy);
          c.strokeStyle=ink;c.lineWidth=width;c.stroke();
        }
      }
    }
    let face=path(ring);
    c.fillStyle=shade(c,[0,Math.min(...ring.map(p=>p[1]))],[0,Math.max(...ring.map(p=>p[1]))],
      ...(outer?['#ddbe98','#b59673','#7e674d']:selected?['#705641','#503c2e','#352b24']:['#665443','#423b34','#242b28']));
    c.fill(face);c.save();c.clip(face);
    const [x,y,X,Y]=extents(ring);
    for(let i=0,N=Math.min(6000,(X-x)*(Y-y)*.083);i<N;i++){
      let a=x+rnd()*(X-x),b=y+rnd()*(Y-y);
      point(c,a,b,.2+rnd()*1.2,rnd()<.55?'#fff4d22e':'#35261838');
    }
    c.restore();
    for(let [ink,width] of [['#281e1880',outer?9:5],['#dbc49a',outer?5:3],[selected?'#fff3cb':'#947955',outer?2.1:1]]){
      c.strokeStyle=ink;c.lineWidth=width;c.stroke(face);
    }
  }
  window.makeNerve=(canvas,section,select)=>{
    const sites=distribute(section);
    const back=document.createElement('canvas'),ctx=canvas.getContext('2d'),c=back.getContext('2d');
    let state,sel,view='cut',zoom=1,yaw=0,tilt=.77,panX=0,panY=0,w=0,h=0,dpr=1,dirty=true,marks=[],drag=null;
    const el=k=>document.getElementById('tn-'+k);
    const set=(k,t)=>{if(el(k).textContent!==t)el(k).textContent=t};
    function layout(centerSelected=false){
      w=canvas.clientWidth;h=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio||1);
      for(let src of [canvas,back]){src.width=Math.round(w*dpr);src.height=Math.round(h*dpr)}
      ctx.setTransform(dpr,0,0,dpr,0,0);c.setTransform(dpr,0,0,dpr,0,0);
      dirty=false;marks=[];body(c,w,h);
      const cut=view==='cut',bundle=view==='bundle',axon=view==='axon';
      const f=state.fibers[sel-1],p=section.fascicles[f.bundle-1];
      if(axon){drawCable(f);return}
      const scale=zoom*Math.min((h-60)/3560,w/(cut?4500:3460));
      const center=bundle?p.center:[0,0],bb=extents(p.points);
      let mag=bundle?zoom*Math.min((h-91)/(bb[3]-bb[1]),(w-42)/(bb[2]-bb[0]))*.93:scale;
      const z=cut?Math.sqrt(1-tilt*tilt):0;
      let ox=w*(cut?.33:.5)+panX,oy=h*(cut?.56:.49)+panY;
      const proj=([x,y],depth=0)=>{
        x-=center[0];y-=center[1];
        const u=(x*Math.cos(yaw)+y*Math.sin(yaw))*(cut?tilt:1)+depth*z,v=x*Math.sin(yaw)-y*Math.cos(yaw);
        return [ox+mag*(cut?.965*u+.262*v:u),oy+mag*(cut?-.262*u+.965*v:v)];
      };
      if(centerSelected){
        const [x,y]=proj([f.px,f.py]);
        panX=w*.5-x;panY=h*.5-y;ox+=panX;oy+=panY;
      }
      const rnd=sequence(942);
      // Expose the parallel fascicles beyond the outer sleeve. Their cap is coplanar.
      const span=cut?1360:0,dx=mag*span*z*.965,dy=-mag*span*z*.262;
      if(!bundle)loft(c,section.outer.map(pt=>proj(pt,span)),cut?w*1.84:0,cut?-w*.5:0,true,rnd);
      const shown=bundle?[p]:[...section.fascicles].sort((a,b)=>proj(b.center)[0]-proj(a.center)[0]);
      if(cut)for(const pr of shown)loft(c,pr.points.map(pt=>proj(pt)),dx,dy,false,rnd,pr.id===f.bundle);
      for(const pr of shown)loft(c,pr.points.map(pt=>proj(pt)),0,0,false,rnd,pr.id===f.bundle);
      const density=state.count<=128?1.35:state.count<=512?1:.68;
      for(const unit of state.fibers){
        if(bundle&&unit.bundle!==f.bundle)continue;
        const [x,y]=proj([unit.px,unit.py]);
        const r=Math.min(14,Math.max(1.55,mag*unit.diameter*3.25*density));
        if(x<-16||x>w+16||y<-16||y>h+16)continue;
        const color=light[unit.type];
        marks.push({x,y,r,id:unit.id,color});
        point(c,x,y,r+1,'#101b1d');
        point(c,x,y,r,'#eadabe');
        point(c,x,y,r*.78,'#352d25');
        point(c,x,y,r*.61,color);
        if(r>4)point(c,x-r*.15,y-r*.23,r*.17,'#fff9edb0');
      }
      let um=bundle?100:500;while(um*mag>w*.24)um/=2;
      let len=um*mag;
      if(!cut){
        const x=w-18-len,y=h-46;
        line(c,x,y,x+len,y,'#fff1cd',2);line(c,x,y-3,x,y+2,'#fff1cd');line(c,x+len,y-3,x+len,y+2,'#fff1cd');
        label(c,x+len/2,y-8,um+' µm','#fff1cd','center',11);
      }
      label(c,13,20,bundle?'F'+f.bundle+'   /   '+state.fibers.filter(u=>u.bundle===f.bundle).length+' SAMPLED FIBERS':cut?'MEDIAN NERVE   /   OBLIQUE':'MEDIAN NERVE   /   TRANSVERSE','#e9e5d5','left',11);
      if(cut && w>=420 && zoom===1 && !yaw && !panX && !panY){
        const x=w*.78,y=h*.67;
        line(c,x,y,x+34,y+33,'#f4ead3');line(c,x+34,y+33,w-17,y+33,'#f4ead3');
        point(c,x,y,2.3,'#f4ead3');label(c,w-17,y+49,'Epineurium','#fff5e4','right');
      }
      if(bundle&&zoom===1&&!panX&&!panY){
        const projected=p.points.map(pt=>proj(pt));
        const [x,y]=projected.reduce((a,b)=>a[1]<b[1]?a:b);
        const left=x>w/2,tx=left?13:w-13;
        line(c,x,y,x,y-13,'#f4ead3');line(c,x,y-13,tx,y-13,'#f4ead3');
        point(c,x,y,2.3,'#f4ead3');
        label(c,tx,y-18,'Perineurium','#fff5e4',left?'left':'right',11);
      }
      set('viewdesc',cut?'Drag to rotate · Tap a fiber':bundle?'Enlarged markers · Drag to pan':'Traced outlines · Tap a fiber');
    }
    function drawCable(f){
      const x0=w*.072,x1=w*.928,y=h*.46,r=Math.min(h*.11,w*.074);
      const step=(x1-x0)/5,col=light[f.type];
      label(c,14,22,'#'+f.id+'   /   '+f.type+'   /   Aβ','#fff1de');
      label(c,w-14,22,'SCHEMATIC','#e2d9c8','right',11);
      line(c,x0,y,x1,y,col,r*.95);
      line(c,x0,y-r*.23,x1,y-r*.23,'#ffffff90',1.5);
      for(let k=0;k<5;k++){
        let a=x0+k*step+3,b=a+step-6;
        c.beginPath();c.roundRect(a,y-r,b-a,2*r,Math.min(r*.58,(b-a)*.28));
        c.fillStyle=shade(c,[0,y-r],[0,y+r],'#836444','#ceaa7a','#f9e6bf','#ddc499','#936f50','#463b33');c.fill();
        c.save();c.clip();
        for(let i=0;i<22;i++){
          let v=y-r+2*r*(i/22);line(c,a,v,b,v,i%2?'#fff6e322':'#51382638',.7);
        }
        c.restore();
        if(k===0||k===4)for(let [ratio,color] of [[1,'#fce3aa'],[.86,'#775847'],[.76,'#efce9b'],[.58,'#423834'],[.48,col]]){
          c.beginPath();c.ellipse(a+r*.24,y,r*.3*ratio,r*ratio,0,0,tau);c.fillStyle=color;c.fill();
        }
      }
      let x=x0+step*2;line(c,x,y-3,x,y-r-28,'#faf4de');
      label(c,x,y-r-36,'Node of Ranvier','#f2ead6','center',12);
      x=x0+step*3.5;line(c,x,y+r*.8,x,y+r+29,'#faf4de');
      label(c,x,y+r+45,'Myelin','#f2ead6','center');
      label(c,x0,h*.78,'Ending','#d5e5db');label(c,x1,h*.78,'Readout','#d5e5db','right');
      line(c,x0,h*.81,x1,h*.81,'#91aca3');line(c,x1-6,h*.81-4,x1,h*.81,'#91aca3');
      line(c,x1-6,h*.81+4,x1,h*.81,'#91aca3');
      label(c,w*.5,h*.855,state.distance+' mm   /   '+f.delay.toFixed(2)+' ms','#fff8e8','center');
      set('viewdesc','Travel time · 1/200× recommended');
    }
    function render(t) {
      if(!state||canvas.clientWidth<60||canvas.clientHeight<100)return;
      if(dirty||canvas.clientWidth!==w||canvas.clientHeight!==h)layout();
      if(!w||!h)return;
      ctx.drawImage(back,0,0,w,h);
      let f=state.fibers[sel-1];
      if(view==='axon'){
        let what='Rest';
        for(let j=0;j<f.emitted.length;j++) {
          const dt=t-f.emitted[j]; if(dt<0)break;
          if(dt>f.delay+1)continue;
          const s=Math.min(1,dt/f.delay),x=w*(.072+.856*s);
          const y=h*.46,col=light[f.type];
          ctx.save();ctx.globalCompositeOperation='lighter';
          line(ctx,Math.max(w*.072,x-w*.09),y,x,y,col+'90',3);aura(ctx,x,y,Math.min(w*.103,48),col);
          ctx.restore();what=dt>f.delay?'Arrived':'In transit';
        }
        set('now',what);return;
      }
      let hot=0,chosen=null;
      for(const m of marks){
        const u=state.fibers[m.id-1];
        const when=lastIndex(u.spikes,t);
        const age=when===-1?Infinity:t-u.spikes[when];
        if(age<20){
          ++hot;ctx.globalAlpha=.76*(1-age/22);
          ctx.globalCompositeOperation='lighter';aura(ctx,m.x,m.y,m.r*1.95+1.6,m.color);
          ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
        }
        if(m.id===sel)chosen=m;
      }
      if(chosen){
        const {x,y,r,color}=chosen;
        ctx.strokeStyle='#fffde7';ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(x,y,r+4,0,tau);ctx.stroke();
        const sign=x>w*.60?-1:1,dy=y>h*.6?-1:1;
        const tx=Math.min(w-51,Math.max(51,x+sign*Math.min(118,w*.23))),ty=Math.min(h-57,Math.max(46,y+dy*51));
        line(ctx,x+sign*(r+4),y,tx,ty,'#fbf5dc',1.25);
        ctx.fillStyle='#112022ed';ctx.fillRect(tx-46,ty-12,92,24);
        ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(tx-46,ty-12,92,24);
        label(ctx,tx,ty+4,'#'+sel+'  '+f.type,color,'center');
      }
      set('now',hot+' lit · 20 ms');
    }
    function lastIndex(arr,t){let lo=0,hi=arr.length;while(lo<hi){let k=(lo+hi)>>1;if(arr[k]<=t)lo=k+1;else hi=k}return lo-1}
    function nearest(e){
      const box=canvas.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
      let best=Infinity,m=null;
      for(let a of marks){
        let d=Math.hypot(a.x-x,a.y-y);
        if(d<best&&d<Math.max(13,a.r+6)){best=d;m=a}
      }
      return m;
    }
    const tip=el('hovertip');
    canvas.addEventListener('pointerdown',e=>{
      tip.hidden=true;canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,tilt,panX,panY};
    });
    canvas.addEventListener('pointermove',e=>{
      if(drag){
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(!drag.moved && Math.hypot(dx,dy)<5)return;
        drag.moved=true;
        if(view==='cut'&&zoom===1){yaw=drag.yaw+dx*.009;tilt=Math.min(.99,Math.max(.28,drag.tilt+dy*.004))}
        else{panX=Math.max(-w*zoom/2,Math.min(w*zoom/2,drag.panX+dx));panY=Math.max(-h*zoom/2,Math.min(h*zoom/2,drag.panY+dy))}
        dirty=true;redraw();return;
      }
      let m=nearest(e);tip.hidden=!m;
      if(m){
        tip.textContent='#'+m.id+' · '+state.fibers[m.id-1].type+' · F'+state.fibers[m.id-1].bundle;
        tip.style.left=Math.max(2,Math.min(w-166,m.x+11))+'px';tip.style.top=Math.max(2,m.y-33)+'px';
      }
    });
    canvas.onpointerleave=()=>tip.hidden=true;
    canvas.onpointercancel=()=>drag=null;
    canvas.onpointerup=e=>{if(drag&&!drag.moved){const m=nearest(e);if(m)select(m.id)}drag=null};
    function reset(){zoom=1;panX=panY=yaw=0;tilt=.77;dirty=true}
    let redraw=()=>{};
    return {
      init(trial,selected,callback){
        state=trial;sel=selected;redraw=callback;
        state.fibers.forEach((u,i)=>Object.assign(u,sites[i]));dirty=true;
      },
      select(id){
        const visible=marks.some(m=>m.id===id&&m.x>6&&m.x<w-6&&m.y>22&&m.y<h-28);
        sel=id;dirty=true;
        if(!visible&&(zoom>1||panX||panY))reset();
      },
      view(k){view=k;reset()},
      zoom(n){if(!n)reset();else{zoom=Math.max(1,Math.min(8,zoom*(n>0?1.42:1/1.42)));panX=panY=0;dirty=true;
        if(zoom>1)layout(true);
      }},
      render
    };
  };
})();
