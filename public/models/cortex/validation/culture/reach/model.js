// Coordinates are in micrometres. All event times are first detections, in 10 µs steps.
const ink='#f4f3e8', muted='#a6bfca', mint='#65f2c4', red='#ff826f', gold='#ffd080', blue='#88c6eb', grid='#284854';
const decoded=new WeakMap();
function points(holder,key){
  if(!decoded.has(holder))decoded.set(holder,{});
  const cache=decoded.get(holder);
  if(!cache[key]){
    const raw=atob(holder[key]), rows=[];
    const get=i=>(raw.charCodeAt(i)+256*raw.charCodeAt(i+1))/100;
    for(let i=0;i<raw.length;i+=6)rows.push([get(i),get(i+2),get(i+4)]);
    cache[key]=rows;
  }
  return cache[key];
}
export function counts(c,n,both=false){
  return c.single.filter(([,min,v,w])=>min<=n&&v&&(!both||w)).map(r=>r[0]);
}
export function timeAt(f){
  return Math.round(50+Math.min(1,f/.78)*230+Math.min(1,Math.max(0,(f-.78)/.1))*1220);
}
export function draw(canvas,D,index,mode,phase,f,angle=0){
  const g=canvas.getContext('2d'), c=D.cultures[index],n=[64,128,256][phase],scale=mode===0,wide=mode===1,group=mode===2;
  const part=phase===0?'before':'after',caseData=group?c.pair:c.branch;
  const step=scale?1500:timeAt(f),ids=scale?counts(c,n):wide?c.wide.fine[phase].targets:group?c.pair.ids:[];
  const series=wide?c.wide.fine[phase]:null, focus=mode===3;
  const letters='ABC'[index],pad=56;
  const text=(s,x,y,size=29,color=ink,font='Lab',align='left',weight=400)=>{
    g.fillStyle=color;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.fillText(s,x,y);
  };
  function line(a,b,color,lw=1){
    g.strokeStyle=color;g.lineWidth=lw;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
  }
  function dot(p,r,color,ring=0){
    g.beginPath();g.arc(p[0],p[1],r,0,2*Math.PI);
    if(ring){g.strokeStyle=color;g.lineWidth=ring;g.stroke()}else{g.fillStyle=color;g.fill()}
  }
  function glow(p,r,color){
    const b=g.createRadialGradient(...p,0,...p,r);b.addColorStop(0,color+'90');b.addColorStop(1,color+'00');
    g.fillStyle=b;g.fillRect(p[0]-r,p[1]-r,2*r,2*r);
  }
  g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);g.lineCap='round';g.lineJoin='round';
  const bg=g.createRadialGradient(540,570,45,540,610,735);bg.addColorStop(0,'#123540');bg.addColorStop(1,'#07151b');
  g.fillStyle=bg;g.fillRect(0,0,1080,1350);
  text('CRYSTAL PALACE   /   3D NEURAL CULTURE',pad,58,25,mint,'Mono');
  text('SIMULATION   '+letters,1024,58,24,muted,'Mono','right');
  line([pad,82],[1024,82],grid,2);
  const title=scale?n+' enabled channels':wide?(phase?'Currents fitted together':'Single-cell settings added'):group?(phase?'Two targets after refitting':'Two targets, one command'):(phase?'The same axon after refitting':'A silent soma can hide activity');
  text(title,pad,157,61,ink,'Title');
  const desc=scale?'Each green neuron passed a separate test.':wide?'The same '+ids.length+' neurons are requested simultaneously.':group?'Targets  '+ids.join('  +  ')+'     /     '+(phase?'Revised currents':'Original currents'):'Cell '+c.branch.id+'     /     Unrequested in the '+c.wide.fine[0].targets.length+'-target test';
  text(desc,pad,209,32,muted);
  for(let x=60;x<1080;x+=48)for(let y=248;y<960;y+=48){g.fillStyle='#57808b28';g.fillRect(x,y,2,2)}
  const a=angle+(scale?.37+(phase+f)*.47:wide?.63+.23*f:group?.94+.27*f:.08+.26*f);
  const tilt=scale||wide?.31:group?.25:.38;
  const ca=Math.cos(a),sa=Math.sin(a),st=Math.sin(tilt),ct=Math.cos(tilt);
  const rot=([x,y,z])=>[ca*x-sa*y,ct*z+st*(sa*x+ca*y)];
  let k,origin;
  const map=p=>{const [x,y]=rot(p);return [540+k*(x-origin[0]),602+k*(y-origin[1])]};
  const number=(x,value,caption,color)=>{
    text(String(value),x,1151,65,color,'Lab','left',700);text(caption,x,1194,27,muted);
  };
  function legend(items,y=996){
    let x=pad;
    for(const [label,color]of items){
      dot([x+10,y-9],9,color);text(label,x+32,y,27,ink);
      x+=g.measureText(label).width+86;
    }
  }
  if(scale||wide){
    k=1.045;origin=rot([250,250,250]);
    for(const i of [0,1,2])for(const j of [0,500])for(const h of [0,500]){
      const b=[j,h];b.splice(i,0,0);const e=b.slice();e[i]=500;line(map(b),map(e),'#537b8888',1.6);
    }
    for(let i=0;i<=500;i+=100){
      line(map([i,0,500]),map([i,500,500]),'#54818d45',1.4);
      line(map([0,i,500]),map([500,i,500]),'#54818d45',1.4);
    }
    const soma=points(c,'xyz'),out=new Set(c.omitted);
    g.fillStyle='#a5d7df50';
    soma.forEach((pos,i)=>{if(!out.has(i+1)){const [x,y]=map(pos);g.fillRect(x-1.4,y-1.4,2.8,2.8)}});
    const active=wide?new Set(series.weights.map(w=>w[0])):null;
    D.layout.forEach(({center:[x,y],pads,swapped},i)=>{
      const [X,Y]=map([x,y,0]),end=map([x,y,400]),tip=map([x,y,450]);
      const width=Math.abs(swapped?sa:ca)*10+Math.abs(swapped?ca:sa)*5;
      line([X,Y],end,'#8ad4df13',55);
      const metal=g.createLinearGradient(X-width,0,X+width,0);
      ['#405b63','#91aeb2','#304451','#162b35'].forEach((c,j)=>metal.addColorStop(j/3,c));
      g.fillStyle=metal;g.beginPath();g.moveTo(X-width,Y);g.lineTo(X+width,Y);g.lineTo(X+width,end[1]);g.lineTo(...tip);g.lineTo(X-width,end[1]);g.closePath();g.fill();
      pads.forEach((pos,j)=>{
        const on=wide?active.has(i*32+j):(j+1)%(256/n)===0;
        const [u,v]=map(pos);g.fillStyle=on?gold:'#6e878d';g.fillRect(u-3.2,v-3.7,6.4,7.4);
      });
    });
    const mark=(id,color,ring=false)=>{
      const p=map(soma[id-1]);glow(p,17,color);dot(p,7,'#09212b');dot(p,6,color,ring?2.5:0);
    };
    if(scale){
      for(const id of ids)mark(id,mint);
      legend([['Isolated target',mint],['Enabled pad',gold],['Other soma',muted]]);
      number(56,ids.length,'Passed alone',mint);number(386,(ids.length/100).toFixed(2)+'%','Of 10,000',ink);
      number(730,counts(c,n,true).length,'Both grids',blue);
    }else{
      for(const id of ids){
        const ok=series.hits.includes(id)&&series.at[id]<=step;
        mark(id,ok?mint:gold,!ok);
      }
      for(const id of series.extra)if(series.at[id]<=step)mark(id,red);
      legend([['Full target',mint],['Pending / missed',gold],['Extra cell',red]]);
      number(56,series.hits.filter(id=>series.at[id]<=step).length+' / '+ids.length,'Full targets',mint);
      number(425,series.extra.filter(id=>series.at[id]<=step).length,'Extra cells',red);
      number(753,series.hidden.filter(id=>series.at[id]<=step).length,'No soma¹',gold);
    }
  }else{
    const cells=group?Object.keys(caseData.xyz).map(id=>[+id,points(caseData.xyz,id),caseData[part][id]||[]]):
      [[caseData.id,points(caseData,'xyz'),caseData[part]]];
    const pts=cells.flatMap(([,p])=>p.slice(10).map(rot)),bounds=[0,1].map(j=>[Math.min(...pts.map(p=>p[j])),Math.max(...pts.map(p=>p[j]))]);
    origin=bounds.map(([a,b])=>(a+b)/2);k=Math.min(810/(bounds[0][1]-bounds[0][0]),530/(bounds[1][1]-bounds[1][0]),3.3);
    const labels=[];
    function label([x,y],str,color,dir=1){
      const len=18*str.length+18;
      let options=[];
      for(const side of [dir,-dir])for(const dy of [-54,62,-106,115,0,-152,165]){
        const left=Math.max(42,Math.min(1038-len,x+(side>0?40:-40-len))),cy=y+dy;
        if(cy<263||cy>937)continue;
        const score=labels.filter(([a,b,d])=>Math.abs(cy-b)<51&&left<=a+d+8&&a<=left+len+8).length*1e5+
          pts.filter(([u,v])=>Math.abs(cy-602-k*(v-origin[1]))<27&&540+k*(u-origin[0])>=left-8&&540+k*(u-origin[0])<=left+len+8).length*140+Math.abs(dy);
        options.push([score,left,cy]);
      }
      const [,left,cy]=options.sort((a,b)=>a[0]-b[0])[0];labels.push([left,cy,len]);
      line([x,y],[left+len/2,cy],color+'a8',1.7);g.fillStyle='#07171eed';g.fillRect(left,cy-21,len,42);
      text(str,left+len/2,cy+9,26,color,'Mono','center');
    }
    let good=0,extra=0;
    for(const [id,p,row]of cells){
      const target=ids.includes(id),color=target?mint:red;
      const v=p.map(map),hits=row.slice(7),on=j=>hits[j]>0&&hits[j]<=step;
      const seen=hits.some((_,i)=>on(i));
      if(!target&&seen)extra++;
      if(target&&row[6]&&Math.max(row[0],row[2])<=step)good++;
      for(let j=11;j<=122;j++){
        const prev=j===87?38:j===103?59:j-1;
        const a=v[prev],b=v[j],w=j<25?8:j<87?5:3.8;
        line(a,b,target?'#688e8e':'#877478',w);
        if(on(j)&&on(prev))line(a,b,color,w+.5);
      }
      for(let j=11;j<=122;j++)if(on(j)){
        const front=step-hits[j]<8;
        dot(v[j],front?5.7:3.2,front?ink:color);
        if(front)glow(v[j],14,color);
      }
      const soma=v[10];
      if(on(10))glow(soma,46,color);
      dot(soma,19,'#081921');dot(soma,18,target?mint:focus?muted:red,3);
      if(on(10))dot(soma,14,color);
      for(let j of [86,102,122]){dot(v[j],8,'#132c35');dot(v[j],7,on(j)?color:muted,on(j)?0:2)}
      if(group)label(soma,(target?'T ':'+ ')+id,target?mint:red,soma[0]>540?1:-1);
      else{
        label(soma,'SOMA',muted,-1);
        for(const [j,name] of [[102,'BRANCH A'],[122,'BRANCH B'],[86,'TRUNK TIP']])label(v[j],name,on(j)?red:muted,j===102?-1:1);
      }
    }
    if(group){
      legend([['Target',mint],['Unrequested',red],['First ≥ 0 mV',ink]]);
      number(56,good+' / 2','Full targets',mint);number(445,extra,'Extra cells',red);
      number(751,caseData[phase?'tuned':'original'].reduce((s,[,w])=>s+Math.abs(w),0).toFixed(2),'Total |µA|',gold);
    }else{
      const v=caseData[part],when=j=>v[j]>0&&v[j]<=step?(v[j]/100).toFixed(2):'—';
      legend([['Axon ≥ 0 mV',red],['First detection',ink],['No event',muted]]);
      number(56,when(0),'Soma · ms',ink);number(372,when(3),'Branch A tip · ms',red);number(746,when(4),'Branch B tip · ms',red);
    }
  }
  line([pad,1030],[1024,1030],grid,3);
  if(!scale)line([pad,1030],[pad+968*f,1030],mint,4);
  const ruler=scale||wide?100:50;
  line([55,932],[55+ruler*k,932],ink,3);
  text(ruler+' µm',55,919,22,ink,'Mono');
  text(scale?'500 µm cube':(step/100).toFixed(2)+' ms',1024,933,26,ink,'Mono','right');
  line([pad,1234],[1024,1234],grid,2);
  text(scale?'Eight shanks   /   5 × 9 µm pads   /   10 µm pitch':wide?'¹ Extra cells with no soma event over 15 ms.':group?'First threshold times shown along the recorded axons.':phase?'No part of this cell reached 0 mV after refitting.':'Both branch tips reached 0 mV. The soma stayed below it.',pad,1292,27,muted);
  g.restore();
}
