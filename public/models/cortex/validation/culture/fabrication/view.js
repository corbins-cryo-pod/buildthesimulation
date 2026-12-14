import {qualify,defaults,mechanics,lead} from './model.js';
const gold='#ffd180',white='#fff9ed',sky='#85d7ee',soft='#adc6cf',mint='#68efc2',coral='#ff987b',ink='#07181f';
export const scenes=['At the contacts','Lead fan-out','Film stack','Neuron access'];
export function paint(canvas,D,{k=128,scene=0,f=.1,index=0,pick=-1,spin=0,rules=defaults}={}){
 const g=canvas.getContext('2d'),d=D.routes.find(o=>o.budget===k),s=D.samples[index],z=s.cases[k],m=mechanics(d,rules);
 const halo=g.createRadialGradient(530,605,30,530,605,716);
 halo.addColorStop(0,'#153b47');halo.addColorStop(1,'#07171e');
 function say(txt,x,y,size=28,col=white,font='Lab',align='left',weight=400){
  g.fillStyle=col;g.font=weight+' '+size+'px '+font;g.textAlign=align;g.fillText(String(txt),x,y);
 }
 function line(a,b,col,w=1.6){
  g.lineWidth=w;g.strokeStyle=col;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.stroke();
 }
 function poly(points,col,border,width=1.4){
  g.beginPath();for(const q of points)g.lineTo(...q);g.closePath();g.fillStyle=col;g.fill();
  if(border){g.strokeStyle=border;g.lineWidth=width;g.stroke()}
 }
 function dot(p,rad,col){
  g.beginPath();g.arc(...p,rad,0,2*Math.PI);g.fillStyle=col;g.fill();
 }
 function dim(a,b,word){
  line(a,b,sky,1.5);for(const [x,y]of [a,b])line([x,y-8],[x,y+8],sky,2);
  say(word,(a[0]+b[0])/2,a[1]-13,25,sky,'Mono','center');
 }
 function caption(s,x,y,col=soft){say(s,x,y,24,col,'Mono')}
 function foot(values,legend,note){
  let left=53;
  for(const [str,col] of legend){
   dot([left+9,975],8,col);say(str,left+29,984,27,white);left+=g.measureText(str).width+91;
  }
  line([53,1025],[1027,1025],'#42626d');
  values.forEach(([n,t,col],i)=>{
   const x=53+338*i;
   say(n,x,1122,55,col,'Lab','left',700);say(t,x,1167,27,soft);
  });
  line([53,1222],[1027,1222],'#42626d');
  say(note,53,1285,26,soft);
 }
 const chosen=pick>=0?Math.min(pick,d.n-1):Math.min(d.n-1,Math.floor(f*d.n));
 const q=d.nets[chosen];
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);
 g.fillStyle=ink;g.fillRect(0,0,1080,1350);g.lineJoin='round';g.lineCap='round';
 say('CRYSTAL PALACE  /  THIN FILMS',53,54,24,mint,'Mono');say('06 M    •    '+k+' SITES',1027,54,24,soft,'Mono','right');
 line([53,82],[1027,82],'#42626d');g.fillStyle=halo;g.fillRect(0,84,1080,927);
 say(['Around the contact windows','From shank to connector','Two faces on one ribbon','One neuron at a time'][scene],53,157,61,white,'Title');
 say([d.n+' sites per face    /    '+d.pitch+' µm pitch    /    Four shanks',d.n+' individual leads on the front face    /    50 µm terminal pitch',
 'Cross section at the neck   /   Layers separated for inspection','Culture '+('ABC'[index])+'    /    10,000 original cells    /    Separate commands'][scene],53,204,30,soft);
 for(let x=54;x<=1030;x+=40)for(let y=240;y<=912;y+=40){g.fillStyle='#bbf6ff22';g.fillRect(x,y,2,2)}
 if(scene===0){
   const scale=20,center=pick>=0?q.z:d.nets[0].z+Math.min(d.pitch*3,175)*(.5-.5*Math.cos(f*Math.PI));
   const proj=([x,y])=>[335+scale*x,624+scale*(-y-center)];
   g.save();g.beginPath();g.rect(50,300,570,615);g.clip();
   poly(d.profile.map(proj),'#34606c','#9cd8e6',2);
   for(const a of d.nets){
    const on=a.id===(pick>=0?q.id:d.nets.reduce((b,v)=>Math.abs(v.z-center)<Math.abs(b.z-center)?v:b).id);
    poly(a.metal.map(proj),on?mint:'#e5b478');
    poly(a.opening.map(proj),on?'#caffef':'#ffffde','#503e27',2.4);
   }
   g.restore();
   dim([85,277],[585,277],'25 µm');
   const x=705,y=255,H=646;
   line([646,y],[646,y+H],'#466670');
   const small=([a,b])=>[x+a*1.42,y-b*1.42];
   g.save();g.beginPath();g.rect(x-37,y,74,H);g.clip();
   poly(d.profile.map(small),'#78adbc','#acd2db');
   d.nets.forEach(o=>poly(o.metal.map(small),gold));g.restore();
   g.lineWidth=3;g.strokeStyle=mint;g.strokeRect(x-29,y+center*1.42-23,58,46);
   caption('WINDOW',772,313,sky);say('5 × 7 µm',772,361,39);
   caption('PAD METAL',772,456,sky);say('6.5 × 8.5',772,504,38);say('µm',772,541,27,soft);
   caption('LINE',772,648,sky);say(q.width.toFixed(3),772,695,42,gold);say('µm',772,732,27,soft);
   caption('DEPTH',772,827,sky);say(Math.round(center)+' µm',772,873,35);
   foot([[d.minWidth.toFixed(3),'Narrowest path · µm',white],[d.space.toFixed(3),'Smallest gap · µm',gold],[k/4,'Leads per shank',mint]],
     [['Lead',gold],['Selected net',mint],['Opening',white],['Polymer',sky]],'One metal layer on each face. Width and gap include the fan-out.');
 }else if(scene===1){
   const a=chosen,scale=.322,proj=([x,y])=>[338+scale*x,881-scale*y];
   g.save();g.beginPath();g.rect(47,228,590,697);g.clip();
   poly(d.profile.map(proj),'#345965','#a6cbd7');
   for(const n of d.nets){
    poly(n.metal.map(proj),'#e6bc7d');poly(n.bond.map(proj),white);
   }
   poly(q.metal.map(proj),mint);line(proj([q.x,25]),proj([q.bondX,1825]),mint,2.6);dot(proj([q.bondX,1900]),7,mint);
   g.restore();line([643,263],[643,893],'#466670');
   caption('LEAD '+(a+1)+' OF '+d.n,694,317,sky);
   say(q.squares.toFixed(0),694,390,61,white);say('Conductor squares',694,431,28,soft);
   say((q.squares*rules.sheet).toFixed(0)+' Ω',694,551,60,gold);say('Estimated resistance',694,593,28,soft);
   say((q.squares*rules.sheet*.0005).toFixed(3)+' mV',694,706,52,mint);say('Drop at 0.5 µA',694,748,28,soft);
   caption('TAIL WIDTH',694,841,sky);say(d.landingWidth+' µm',694,890,39);
   const max=lead(d,rules);
   foot([[rules.sheet.toFixed(2),'Sheet R · Ω/sq',white],[Math.round(max.ohm)+' Ω','Max. resistance',gold],[max.drop.toFixed(3),'Max. drop · mV',mint]],
     [['All leads',gold],['Selected net',mint],['Bond window',white]],'Approximate metal loss only. The electrode interface is excluded.');
 }else if(scene===2){
   const a=Math.sin(Math.PI*f)**2,angle=.37+.13*Math.sin(2*Math.PI*f)+spin;
   const project=(x,y,h)=>[425+22*(x*Math.cos(angle)-y*Math.sin(angle)),592+9*(x*Math.sin(angle)+y*Math.cos(angle))-21*h];
   function box(x1,x2,low,high,top,side){
    const p=(x,y,h)=>project(x,y,h);
    for(const y of [-6,6])poly([p(x1,y,low),p(x2,y,low),p(x2,y,high),p(x1,y,high)],side);
    poly([p(x2,-6,low),p(x2,6,low),p(x2,6,high),p(x2,-6,high)],side);
    poly([p(x1,-6,high),p(x2,-6,high),p(x2,6,high),p(x1,6,high)],top,'#a9f3ff4d');
   }
   const r=m.core/2,t=rules.metal,cap=rules.cap,lift=a*4.75;
   const metal=(lo,hi)=>{for(const v of d.nets)box(v.x-v.width/2,v.x+v.width/2,lo,hi,'#ffe3a2','#b4783d')};
   box(-12.5,12.5,-r-t-cap-2*lift,-r-t-2*lift,'#5396abc0','#367186');metal(-r-t-lift,-r-lift);
   box(-12.5,12.5,-r,r,'#4d8d9dbb','#346878cf');metal(r+lift,r+t+lift);
   box(-12.5,12.5,r+t+2*lift,r+t+cap+2*lift,'#80c7d794','#4a8a9cbb');
   const desc=[['Overcoat',cap,sky],['Front metal',t,gold],['Core',m.core,mint],['Back metal',t,gold],['Overcoat',cap,sky]];
   desc.forEach(([n,h,col],i)=>{const y=298+i*136;say(n,803,y,27,col);say(h.toFixed(2)+' µm',803,y+43,32,white)});
   foot([[rules.thick.toFixed(1)+' µm','Total film',white],[m.ratio.toFixed(2)+'×','Rigidity vs. bare',gold],[m.strain.toFixed(3)+'%','Metal strain at 1 mm',mint]],
     [['Insulator',sky],['Metal',gold]],'Symmetric laminate estimate. Dielectric between leads is hidden.');
 }else{
   const a=spin+.27+.33*f,angle=.39;
   function map([X,Y,Z]){
    const x=X-250,y=Y-250,t=Z-250;
    return [540+.95*(Math.cos(a)*x-Math.sin(a)*y),578+.95*(Math.cos(angle)*t+Math.sin(angle)*(Math.sin(a)*x+Math.cos(a)*y))];
   }
   for(const i of [0,1,2])for(const u of [0,500])for(const v of [0,500]){
    const p=[u,v];p.splice(i,0,0);const b=p.slice();b[i]=500;line(map(p),map(b),'#6995a57a');
   }
   const gone=new Set(s.omitted),stable=new Set(z.stable);g.fillStyle='#b5eaff40';
   s.xyz.forEach((o,i)=>{if(!gone.has(i+1)){const [x,y]=map(o);g.fillRect(x-1.25,y-1.25,2.5,2.5)}});
   for(const [x,y]of [[125,250],[375,250],[250,125],[250,375]]){
    line(map([x,y,0]),map([x,y,400]),'#7fa5b053',18);
    line(map([x,y,400]),map([x,y,450]),'#7894a374',6);
   }
   D.layout.forEach((p,i)=>{if((i+1)%(256/k)===0)dot(map(p),2.5,gold)});
   for(const id of z.ids){
    const p=map(s.xyz[id-1]),color=stable.has(id)?mint:coral;
    dot(p,15,color+'29');dot(p,7.8,ink);dot(p,6,color);
   }
   line([54,904],[149,904],white,4);say('100 µm',54,883,23);
   foot([[z.ids.length,'Isolated alone',white],[z.stable.length,'Still isolated',mint],[z.ids.length-z.stable.length,'Lost at 90% drive',coral]],
     [['Retained at 90%',mint],['Baseline only',coral],['Contact',gold]],'The 10% current loss is imposed separately from the wiring estimate.');
 }
 g.restore();
}
