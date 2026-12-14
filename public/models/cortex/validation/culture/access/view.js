import {names,sizes,phase,scoreAt,potential} from './model.js';
const paper='#fff9e9',mist='#a6c5d0',ice='#89daff',green='#5aefbe',red='#ff896e',gold='#ffd283',night='#07171e';
const value=x=>x.toLocaleString('en-US');
export function paint(canvas,c,{n=1000,kind='base',scene=0,f=.95,spin=0,letter='A'}={}){
 const g=canvas.getContext('2d'),m=c.movies[kind+n],ex=c.example;
 function label(txt,x,y,size=28,color=paper,font='Lab',align='left',w=400){
  g.font=w+' '+size+'px '+font;g.textAlign=align;g.fillStyle=color;g.fillText(String(txt),x,y);
 }
 function bar(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h)}
 function path(pts,color,width=2){
  g.beginPath();for(const p of pts)g.lineTo(...p);g.strokeStyle=color;g.lineWidth=width;g.stroke();
 }
 function dot(x,y,r,color,stroke='',w=2){
   g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
   if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 function foot(legend,readout,note){
  let left=54;
  for(const [key,color]of legend){dot(left+9,966,8,color);label(key,left+27,976,26);left+=g.measureText(key).width+78}
  bar(54,1018,972,1.5,'#537480');
  readout.forEach(([num,txt,color],i)=>{let x=54+337*i;label(num,x,1110,54,color,'Lab','left',700);label(txt,x,1156,28,mist)});
  bar(54,1210,972,1.5,'#537480');label(note,54,1277,25,mist);
 }
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);g.lineCap='round';g.lineJoin='round';
 bar(0,0,1080,1350,night);
 const grad=g.createRadialGradient(540,588,30,540,588,677);grad.addColorStop(0,'#163a47');grad.addColorStop(1,night);bar(0,81,1080,900,grad);
 label('06 N   /   IDEAL ACCESS',54,55,24,green,'Mono');label('CULTURE '+letter+'   •   MODEL',1026,55,24,mist,'Mono','right');bar(54,78,972,1.5,'#537480');
 const title=[value(n)+' targets at once','A source for each neuron','How far can a contact drift?','When commands overlap'][scene];
 label(title,54,158,59,paper,'Title');
 if(scene===0){
  const step=phase(f),q=scoreAt(m,step);
  label(names[kind]+'    /    '+(step*.01).toFixed(2)+' ms    /    10,000 neurons',54,209,30,mist);
  const a=spin+.20+.45*f,b=.38,cos=Math.cos(a),sin=Math.sin(a);
  function project(x,y,z){x-=250;y-=250;return [540+.94*(x*cos-y*sin),570+.94*((z-250)*Math.cos(b)+(x*sin+y*cos)*Math.sin(b))]}
  for(const i of [0,1,2])for(const x of [0,500])for(const y of [0,500]){
   const s=[x,y];s.splice(i,0,0);const t=s.slice();t[i]=500;path([project(...s),project(...t)],'#5a849285',1.5)
  }
  const C=c.coords,points=[[],[],[],[]];
  for(let i=0;i<10000;i++){
    const t=m.events[i]&32767,at=project(C[3*i]/100,C[3*i+1]/100,C[3*i+2]/100);
    if(t&&t<=step)points[i<n?2:3].push([at,step-t]);else points[i<n?1:0].push([at,0])
  }
  for(const [p]of points[0])bar(p[0]-1,p[1]-1,2,2,'#b6e5f045');
  const r=n<=100?6:n<=1000?3.6:1.85;
  for(const [p]of points[1])dot(...p,r,step===1500?gold:'#ffe0a282');
  for(const i of [2,3]){
    const color=i===2?green:red;
    for(const [p,age]of points[i]){
     if(age<40&&n<=1000)dot(...p,r*(1.3+age/22),color+'32');
     dot(...p,n<1001?r+1:2.25,color,n<=100?'#15232b':'',1.4);
    }
  }
  label('100 µm',54,868,22,mist);bar(54,886,94,4,mist);
  bar(54,923,972,4,'#355761');bar(54,923,972*step/1500,4,ice);
  foot([['Full target',green],['Unintended cell',red],['Target pending or missed',gold]],
    [[value(q.hit),'Full responses',green],[value(n-q.hit),step===1500?'Missed targets':'Not yet full',gold],[value(q.extra),'Extra cells',red]],
    n===10000?'Every cell was requested. This trial cannot measure off-target activation.':'Dots mark cell bodies. Extra events may be confined to an axon.');
 }else if(scene===1){
  const at=Math.min(4,Math.floor(f*5)),delta=[0,2,5,10,20][at],row=ex.frozen[at];
  label('Cell '+ex.cell+'    /    Fixed command    /    Shift '+delta+' µm',54,210,30,mist);
  const sc=10.5,ix=551,iy=604,loc=(x,y)=>[ix+sc*x,iy-sc*y];
  g.save();g.beginPath();g.rect(54,260,972,631);g.clip();
  for(let y=260;y<891;y+=6)for(let x=54;x<1026;x+=6){
   const v=potential((x+3-ix)/sc,(iy-y-3)/sc,ex,delta);
   const mag=Math.min(1,Math.pow(Math.abs(v)/48,.56));
   bar(x,y,6,6,(v>0?'rgba(251,169,77,':'rgba(98,176,251,')+mag+')')
  }
  for(let x=-40;x<=40;x+=10)path([loc(x,-30),loc(x,34)],'#daeef320',1);
  for(let y=-20;y<=30;y+=10)path([loc(-50,y),loc(50,y)],'#daeef320',1);
  const pts=ex.path.map(p=>loc(p[0],p[1]));path(pts,'#0a131a',15);path(pts,paper,10);path(pts.slice(3,15),green,13);
  dot(...pts[0],84,'#183843',paper,3);dot(...pts[0],40,'#225461',ice,2);
  const [u,v,w]=ex.direction;
  for(const j of [-1,1,0]){
    const start=loc(j*15,5),end=loc(j*15+delta*u,5+delta*v);
    if(delta){path([start,end],mist,2);dot(...start,4,mist)}
    const col=j?ice:gold;
    dot(...end,31.5,night+'a0',col,3);label(j?'−½':'+1',end[0],end[1]+9,23,col,'Mono','center')
  }
  g.restore();label('Relative potential  /  positive phase',75,306,26,paper);
  label('AIS',ix,iy+59,26,green,'Mono','center');label('Soma',pts[0][0],iy+125,25,mist,'Lab','center');
  bar(77,853,105,4,paper);label('10 µm',77,835,23,paper);
  label('Out of plane  '+(delta*w).toFixed(1)+' µm',1002,862,23,mist,'Mono','right');
  foot([['Axon initial segment',green],['Source',gold],['Two returns',ice]],
    [[delta+' µm','Translation',paper],[row[2]?'Yes':'No','Target full',row[2]?green:gold],[row[3],'Extra cells',red]],
    'Field slice through the original AIS. Contact outlines are projections.');
 }else if(scene===2){
  label('32 fixed targets    /    One trial per cell    /    5 µm baseline',54,210,29,mist);
  const data=[[0,c.methods.base,c.methods.base],...c.shift],progress=Math.min(1,f*1.6);
  for(let i=0;i<=4;i++){
    const y=816-i*124;path([[137,y],[990,y]],'#496672',1.4);label(String(8*i),110,y+9,24,mist,'Mono','right');
  }
  for(const [i,[dist,fixed,fit]]of data.entries()){
   const x=221+170*i;
   for(const [j,row]of [fixed,fit].entries()){
    const col=j===0?ice:green,h=row[6]*15.5*progress,left=x+(j===0?-51:4);
    bar(left,816-h,47,h,col);label(row[6],left+23,800-h,28,col,'Lab','center',700)
   }
   label(dist+' µm',x,871,26,mist,'Mono','center')
  }
  const i=Math.min(4,Math.floor(f*5)),row=data[i];bar(155+i*170,895,131,4,gold);
  foot([['Same current',ice],['Recalibrated',green],['Selected offset',gold]],
   [[row[0]+' µm','Translation',gold],[row[1][6]+' / 32','Fixed, exact',ice],[row[2][6]+' / 32','Refitted, exact',green]],'Exact requires a full target response and no events in another neuron.');
 }else{
  label('5 µm placement    /    Connected network    /    15 ms',54,208,30,mist);
  label('TARGETS',54,291,23,mist,'Mono');label('HITS / REQUESTED',308,291,23,green,'Mono');label('EXTRAS / UNASKED',697,291,23,red,'Mono');
  const index=Math.min(5,Math.floor(f*6));
  sizes.forEach((n,i)=>{
   const y=351+97*i,q=c.movies['base'+n];
   if(i===index)bar(38,y-43,1005,87,'#39546096');
   label(value(n),54,y+12,38,i===index?gold:paper,'Lab','left',700);
   for(const [j,num,den]of [[0,q.hit,n],[1,q.extra,10000-n]]){
     const x=j?697:308,color=j?red:green;
     label(den?value(num)+' / '+value(den):'No other cells',x,y-1,27,color);
     bar(x,y+15,293,10,'#3e5c67');if(den)bar(x,y+15,293*num/den,10,color)
   }
  });
  const m=c.movies['base'+sizes[index]];
  foot([['Target response',green],['Unintended response',red]],[[value(m.n),'Requested',gold],[value(m.hit),'Full responses',green],[value(m.extra),'Extra cells',red]],
    'One simultaneous command per row. An all-on result cannot show selectivity.');
 }
 g.restore();
}
