// Orthographic 3D projection in tissue coordinates. Farther samples are painted
// first. Quantitative field values in the slice come from the finite volumes.
import {ring,signals} from './geometry.js';
const pi=Math.PI,TAU=2*pi,{sin,cos,min,max,abs,floor}=Math;
const ink='#061217',fg='#f7f3e6',aqua='#72f4ca',soft='#afc8cb',blue='#81cff6',amber='#f8a268',yellow='#ffdf8e';
const colors=[blue,'#ff7382','#cf9bff',amber];
function path(c,pts,fill,stroke,width=1){
 if(!pts.length)return;
 c.beginPath();c.moveTo(...pts[0]);for(let k=1;k<pts.length;k++)c.lineTo(...pts[k]);
 if(fill){c.closePath();c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function disk(c,p,r,col,outline=null,l=1){
 c.beginPath();c.arc(...p,r,0,TAU);
 if(col){c.fillStyle=col;c.fill()}
 if(outline){c.strokeStyle=outline;c.lineWidth=l;c.stroke()}
}
function tag(c,s,x,y,size=18,col=soft,align='left',font='Mono'){
 c.fillStyle=col;c.font=size+'px '+font+', sans-serif';c.textAlign=align;c.fillText(s,x,y);
}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function cross(c,x,y,col){
 path(c,[[x-5,y-5],[x+5,y+5]],null,col,2.4);path(c,[[x-5,y+5],[x+5,y-5]],null,col,2.4);
}
function locate(c,p,r){
 disk(c,p,r,null,fg,1.8);
 for(let i=0;i<4;i++){
  const dx=cos(i*pi/2),dy=sin(i*pi/2);
  path(c,[[p[0]+r*dx,p[1]+r*dy],[p[0]+(r+6)*dx,p[1]+(r+6)*dy]],null,fg,1.5);
 }
}
function emit(c,p,full,age){
 const col=full?aqua:yellow;
 const grad=c.createRadialGradient(...p,0,...p,23);grad.addColorStop(0,col+'bb');grad.addColorStop(1,col+'00');
 disk(c,p,23,grad);disk(c,p,6,col,'#0b3030',1.5);disk(c,p,10,null,col,2);
 if(age<100)disk(c,p,11+age*.18,null,col,1.3);
}
const shells=new Map();
function sleeve(g,z,s){
 const key=[g.width,g.thickness,g.depth,s,z].join('|');
 if(!shells.has(key)){
  if(shells.size>2200)shells.clear();
  shells.set(key,ring(g,z,s,56));
 }
 return shells.get(key);
}
function insideWidth(g,z){return g.width*max(0,min(1,(g.depth-z)/50))}
function resp(m){
 const r=m.record?signals(m.record,m.step):{partial:[],full:[],times:new Map()};
 return r;
}
export function volume(c,m){
 const g=m.g,cosA=cos(m.angle),sinA=sin(m.angle),ce=cos(m.pitch),se=sin(m.pitch);
 const scale=m.zoom*min(1.14,658/(500*(ce+se*(abs(cosA)+abs(sinA))))),depthAxis=g.depth;
 const sx=500,sy=380,xyz=m.xyz,mask=m.survey.flag;
 const focus=g.bodies.length===4&&m.zoom>1?g.bodies[0]:[250,250];
 const z0=m.zoom>1?m.z:250;
 const project=(x,y,z)=>{
  x-=focus[0];y-=focus[1];z-=z0;
  return [sx+scale*(cosA*x-sinA*y),sy+scale*(-se*(sinA*x+cosA*y)+ce*z)];
 };
 const depth=(x,y,z)=>(sinA*(x-250)+cosA*(y-250))*ce+se*(z-250);
 const flat=(z,a=0,b=500)=>[[a,a],[b,a],[b,b],[a,b],[a,a]].map(([x,y])=>project(x,y,z));
 const loc=i=>project(xyz[3*i],xyz[3*i+1],xyz[3*i+2]);
 const bg=c.createRadialGradient(490,360,0,500,380,530);
 bg.addColorStop(0,'#153039');bg.addColorStop(1,ink);rect(c,0,0,1000,770,bg);
 c.lineCap='round';c.lineJoin='round';
 for(let i=0;i<=500;i+=100){
  path(c,[project(0,i,500),project(500,i,500)],null,'#243f47');
  path(c,[project(i,0,500),project(i,500,500)],null,'#243f47');
 }
 path(c,flat(500),'#11242c4a','#577681',1.3);
 path(c,flat(0),'#1a363d24','#557983',1.4);
 for(const x of [0,500])for(const y of [0,500])path(c,[project(x,y,0),project(x,y,500)],null,'#476470',1.1);
 if(m.showSlice){
  path(c,flat(m.z),'#7dd7fc13','#72d4fe9c',2);
  for(const x of [0,500])for(const y of [0,500])disk(c,project(x,y,m.z),3,blue);
 }
 // A representative sample of the actual modeled paths. Dendrites and
 // axons of excluded cells are omitted. Full geometry remains in the solve.
 const tr=m.traces;
 if(m.axons&&tr&&!m.preview){
  for(let q=0;q<tr.ids.length;q++){
   const i=tr.ids[q];if(mask[i]===1||mask[i]===2)continue;
   const at=j=>{const k=(q*123+j)*3;return project(tr.pos[k]/100,tr.pos[k+1]/100,tr.pos[k+2]/100)};
   for(const [from,to,base] of [[10,86,null],[87,102,38],[103,122,59]]){
    const pts=base===null?[]:[at(base)];
    for(let j=from;j<=to;j++)pts.push(at(j));
    path(c,pts,null,'#90d3ee52',1.05);
   }
  }
 }
 // Depth bins keep projected neurons behind the solid support occluded.
 const buckets=Array.from({length:202},()=>[]),idx=d=>min(201,max(0,floor((d+500)*.2)));
 const poly=(verts,fill,stroke,width=1)=>{
  let d=0;const p=[];
  for(const v of verts){d+=depth(...v);p.push(project(...v))}
  buckets[idx(d/verts.length)].push([p,fill,stroke,width]);
 };
 for(let i=0;i<10000;i++){
  const x=xyz[i*3],y=xyz[i*3+1],z=xyz[i*3+2];
  buckets[idx(depth(x,y,z))].push(i);
 }
 for(const [x,y] of g.bodies){
  const a=g.width/2,b=g.thickness/2;
  if(g.shell){
   const stop=min(500,g.depth+g.shell),step=6;
   for(let z=0;z<=stop;z+=step){
    const ring3=sleeve(g,z,g.shell).map(([u,v])=>[x+u,y+v,z]);ring3.push(ring3[0]);
    poly(ring3,z===0?'#f99d6430':'#ff995407',z%48===0?'#ffc07f88':'#ffae653a',z%48===0?1.6:1.15);
   }
  }
  // Draw the tapered substrate in short strips and split the broad faces
  // into small quads so the pads and the cell cloud sort at local depth.
  const edges=[[-1,-1],[1,-1],[1,1],[-1,1]];
  for(let j=0;j<4;j++){
   const [u,v]=edges[j],[u1,v1]=edges[(j+1)%4];
   const light=[.5+.5*cosA,.5+.5*sinA,.5-.5*cosA,.5-.5*sinA][j];
   const tone=Math.round(45+light*48);
   const color='rgb('+tone+','+(tone+19)+','+(tone+27)+')';
   const segments=Math.ceil((j%2?b:a)/4);
   const corner=(k,z)=>[x+(u+(u1-u)*k/segments)*insideWidth(g,z)/2,y+b*(v+(v1-v)*k/segments),z];
   for(let z=0;z<depthAxis;z+=10){
    const last=min(depthAxis,z+10);
    for(let k=0;k<segments;k++)poly([corner(k,z),corner(k+1,z),corner(k+1,last),corner(k,last)],color,color,.95);
   }
  }
  poly(edges.map(([u,v])=>[x+u*a,y+v*b,0]),'#b4c8c9','#d3e7e6',1.4);
 }
 if(!g.bodies.length)poly([[70,236,0],[410,236,0],[410,264,0],[70,264,0]],'#405d6a','#aac4d2',1.5);
 for(const [x,y,z,on] of g.sites){
  const p=g.bodies.length?[[x-2.5,y-.4,z-4.5],[x+2.5,y-.4,z-4.5],[x+2.5,y-.4,z+4.5],[x-2.5,y-.4,z+4.5]]:
          [[x-2.5,y-4.5,-.5],[x+2.5,y-4.5,-.5],[x+2.5,y+4.5,-.5],[x-2.5,y+4.5,-.5]];
  poly(p,on?'#ffe2a3':'#cca465',on?'#fff4ce':'#e3be82',on?1.9:.6);
 }
 for(let b=buckets.length-1;b>=0;b--)for(const item of buckets[b]){
  if(typeof item!=='number'){path(c,...item);continue}
  const i=item,p=loc(i),q=mask[i];
  if(q===0){
   const highlight=m.showSlice&&abs(xyz[3*i+2]-m.z)<=5;
   const r=highlight?2.35:1.35*(m.zoom>1?1.45:1);
   rect(c,p[0]-r/2,p[1]-r/2,r,r,highlight?'#bcedffca':b>100?'#659eb578':'#91d6ec95');
  }else if(q===1)disk(c,p,2.6,'#ff7887bb');
  else if(q===2)disk(c,p,3.1,null,'#d1a4ffad',1.5);
  else disk(c,p,2.35,'#ffb273cd');
 }
 for(const [x,y,z,on] of g.sites)if(on&&(cosA>0||!g.bodies.length)){
  const p=project(x,y,z);disk(c,p,4.1,yellow);disk(c,p,8,null,'#ffdd8299',1.6);
 }
 const e=resp(m);
 for(const i of [...e.full,...e.partial])emit(c,loc(i),e.full.includes(i),m.step-e.times.get(i));
 if(m.focus>=0)locate(c,loc(m.focus),14);
 rect(c,8,706,984,60,'#061217dd');
 path(c,[[35,738],[35+scale*100,738]],null,fg,2.2);
 for(let x of [35,35+scale*100])path(c,[[x,732],[x,744]],null,fg,2.2);
 tag(c,'100 µm',51+scale*100,745,20);
 tag(c,m.preview?'GEOMETRY ONLY':(g.bodies.length?g.bodies.length+' shaft'+(g.bodies.length>1?'s':'')+'   /   '+g.width+' × '+g.thickness+' µm   /   '+g.shell+' µm sheath':'TOP SURFACE   /   NO SHAFT'),971,745,19,soft,'right');
 if(m.zoom===1){
  const markers=[[0,0],[0,500],[500,500],[500,0]].map(([x,y])=>[project(x,y,0)[0],x,y]).sort((a,b)=>a[0]-b[0]);
  const [,x,y]=markers[0];
  for(let d of [0,250,500]){
   const [a,b]=project(x,y,d);path(c,[[a-6,b],[a+5,b]],null,blue,1.5);tag(c,String(d),a-12,b+6,17,soft,'right');
  }
 }
}
const scaleColors=['#081a28','#0f384d','#21597b','#228d9b','#64c5ae','#e5dc8c','#f39560','#ffefe2'];
function heatColor(n){
 if(!n)return '#43555e';
 const f=(n-1)/254*(scaleColors.length-1),k=min(scaleColors.length-2,floor(f));
 const chan=(j,m)=>parseInt(scaleColors[j].slice(m,m+2),16);
 return 'rgb('+[1,3,5].map(m=>Math.round(chan(k,m)+(f-k)*(chan(k+1,m)-chan(k,m)))).join(',')+')';
}
const palette=Array.from({length:256},(_,i)=>heatColor(i));
export function section(c,m){
 const g=m.g,xyz=m.xyz,q=m.survey.flag,z=m.z,paint=m.layer==='field'&&m.field&&!m.preview;
 const S=1.32,O=50,p=(x,y)=>[O+S*x,O+S*y],here=i=>p(xyz[3*i],xyz[3*i+1]),near=i=>abs(xyz[i*3+2]-z)<=8;
 rect(c,0,0,760,760,'#0c1d23');rect(c,O,O,660,660,'#061217');
 if(paint){
  const k=Math.min(99,floor(z/5));
  for(let i=0;i<100;i++)for(let j=0;j<100;j++){
   const col=palette[m.field[i*10000+j*100+k]];
   rect(c,O+i*6.6,O+j*6.6,7,7,col);
  }
 }
 for(let i=0;i<=5;i++){
  const t=i*132+O;
  path(c,[[t,O],[t,710]],null,paint?'#e6f9ff19':'#203b45');
  path(c,[[O,t],[710,t]],null,paint?'#e6f9ff19':'#203b45');
  tag(c,String(100*i),t,34,19,soft,'center');tag(c,String(100*i),43,t+6,19,soft,'right');
 }
 for(const [cx,cy] of g.bodies){
  for(const [r,fill,border] of [[50,null,'#b799dc80'],[g.shell,paint?'#ed995517':'#ff916b36','#ffb378'],[0,'#526976','#a1b5be']]){
   if(r===50&&!fill&&!g.loss)continue;
   if(r===0&&fill!=='#526976')continue;
   const points=sleeve(g,z,r).map(([x,y])=>p(cx+x,cy+y));
   if(!points.length)continue;
   if(!fill)c.setLineDash([6,6]);
   path(c,[...points,points[0]],fill,border,2.1);
   c.setLineDash([]);
  }
 }
 for(let i=0;i<10000;i++)if(near(i)){
  const loc=here(i),r=S*Math.sqrt(64-(xyz[3*i+2]-z)**2);
  const tone=colors[q[i]];
  if(q[i]===1){cross(c,...loc,colors[1]);continue}
  if(r>.2)disk(c,loc,r,q[i]===2?null:tone+(paint?'13':'27'),tone+(paint&&q[i]===0?'60':'c2'),1.5);
  if(q[i]===2)cross(c,...loc,colors[2]);
 }
 for(const [x,y,t,on] of g.sites)if(abs(t-z)<=(g.bodies.length?4.5:0)){
  rect(c,...p(x-2.5,g.bodies.length?y-1:y-4.5),5*S,(g.bodies.length?2:9)*S,on?yellow:'#bfa472');
  if(on)disk(c,p(x,y),10,null,yellow,2.5);
 }
 const e=resp(m);
 for(const i of [...e.full,...e.partial])if(near(i))emit(c,here(i),e.full.includes(i),m.step-e.times.get(i));
 if(m.focus>=0&&near(m.focus))locate(c,here(m.focus),15);
 if(paint){
  for(let i=0;i<255;i++)rect(c,50+i*1.7,729,2,13,palette[i+1]);
  tag(c,'0–200 mV · log',710,744,21,soft,'right');
 }else{
  tag(c,g.loss?'Dashes · 50 µm loss zone':'Soma sections to scale',50,745,20,soft);
  tag(c,'x, y in µm',710,745,20,soft,'right');
 }
}
