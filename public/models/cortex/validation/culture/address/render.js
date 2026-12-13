import {classify} from './model.js';
const bg='#081920',white='#f5f1df',mint='#71f0c8',ice='#89cef8',gold='#ffcf78',red='#ff8288',soft='#aac1ca';
function line(c,list,color,w=1){
 c.beginPath();for(const [x,y]of list)c.lineTo(x,y);
 c.strokeStyle=color;c.lineWidth=w;c.stroke();
}
function dot(c,x,y,r,color,border,size=1){
 c.beginPath();c.arc(x,y,r,0,2*Math.PI);
 if(color){c.fillStyle=color;c.fill()}
 if(border){c.strokeStyle=border;c.lineWidth=size;c.stroke()}
}
function label(c,t,x,y,sz,col,align='left',family='Mono'){
 c.font=sz+'px '+family+', monospace';c.textAlign=align;c.fillStyle=col;c.fillText(t,x,y);
}
export function scene(c,env,r,angle=.25,step=1500,zoom=1){
 const {D,xyz,flags,paths}=env, end=step>=1500,a=classify(r,step);
 const w=1100,h=760,cs=Math.cos(angle),sn=Math.sin(angle);
 const scale=1.15*zoom,mag=scale*1.01;
 const screen=(x,y,z)=>[466+mag*((x-250)*cs-(y-250)*sn),375+scale*(z-230-.12*((y-250)*cs+(x-250)*sn))];
 const spot=id=>screen(xyz[3*id-3],xyz[3*id-2],xyz[3*id-1]);
 c.lineJoin='round';c.lineCap='round';c.save();
 c.beginPath();c.rect(0,0,w,h);c.clip();
 const light=c.createRadialGradient(463,353,30,463,353,610);
 light.addColorStop(0,'#163945');light.addColorStop(1,'#061219');c.fillStyle=light;c.fillRect(0,0,w,h);
 for(let z=0;z<=500;z+=100){
   const pts=[[0,0],[0,500],[500,500],[500,0],[0,0]].map(([x,y])=>screen(x,y,z));
   line(c,pts,z%500?'#203e48':'#4b6974',1.4);
 }
 for(const x of [0,500])for(const y of [0,500])line(c,[screen(x,y,0),screen(x,y,500)],'#41606a',1.3);
 c.save();c.beginPath();c.rect(0,0,874,760);c.clip();
 for(let i=0;i<10000;i++){
  const [x,y]=spot(i+1),f=flags[i];
  if(f===0){c.fillStyle='#8acdf565';c.fillRect(x,y,1.6,1.6)}
  else if(f===1)dot(c,x,y,2.3,'#fb79888a');
  else if(f===2)dot(c,x,y,2.4,null,'#c396ff94');
  else dot(c,x,y,2.1,'#ffab6685');
 }
 // Project the shank and its 20 micrometre electrical sheath. End-on tip
 // outline is drawn schematically. All neurons use simulated coordinates.
 const path=pts=>pts.map(([x,z])=>screen(x,250,z));
 const sh=path([[240,0],[260,0],[260,400],[250,450],[240,400],[240,0]]);
 c.save();c.beginPath();for(const [x,y]of sh)c.lineTo(x,y);c.closePath();
 c.lineWidth=2*(r.shell||20)*scale;c.strokeStyle='#ff9a3424';c.stroke();
 c.fillStyle='#577681';c.fill();c.lineWidth=1.4;c.strokeStyle='#bcd2ce';c.stroke();c.restore();
 for(let j=0;j<32;j++){
   let [x,y]=screen(250,245,85+10*j);
   c.fillStyle=r.v[j]?gold:'#bba37a';c.fillRect(x-3*scale,y-4*scale,6*scale,8*scale);
   if(r.v[j])dot(c,x,y,7*scale,null,gold,1.7);
 }
 const show=[...new Set([...r.ask,...a.extra])];
 for(const id of show){
   const P=paths.get(id);if(!P)continue;
   const ev=a.seen.get(id),col=a.extra.includes(id)?red:ev?.hit?mint:gold;
   const p=j=>screen(P[3*j]/100,P[3*j+1]/100,P[3*j+2]/100);
   for(const [lo,hi,root] of [[0,10,-1],[10,86,-1],[87,102,38],[103,122,59]]){
     const points=root<0?[]:[p(root)];for(let j=lo;j<=hi;j++)points.push(p(j));
     line(c,points,col+(lo===0?'4d':'be'),lo===0?1.2:2.05);
   }
 }
 c.restore();
 c.fillStyle='#071820dd';c.fillRect(0,0,152,760);
 label(c,'CELL ID',24,43,18,soft);
 for(let i=0;i<8;i++){
   const id=D.ids[i],[x,y]=spot(id),ev=a.seen.get(id),on=r.ask.includes(id),extra=a.extra.includes(id);
   const col=extra?red:on?(ev?.hit?mint:end?red:gold):'#6e939f';
   let yi=93+i*76;
   line(c,[[122,yi-6],[164,yi-6],[x-21,y],[x-10,y]],col+(on||extra?'9c':'39'),1.5);
   label(c,String.fromCharCode(65+i),22,yi,20,col);
   label(c,String(id),114,yi,23,col,'right');
   label(c,extra?'EXTRA':on?(ev?.hit?'HIT':end?'MISS':'ASKED'):'OFF',22,yi+20,15,col);
   dot(c,x,y,8*scale,on||extra?col:'#112935',on||extra?white:col,1.6);
   if(ev)dot(c,x,y,14+Math.max(0,1-Math.abs(step-ev.at)/100)*13,null,col,2);
 }
 for(const id of a.extra)if(!D.ids.includes(id)){
   const [x,y]=spot(id);
   dot(c,x,y,10,red,white,1.6);dot(c,x,y,16,null,red,2.1);
   label(c,'+'+id,x+18,y-7,21,red);
 }
 c.fillStyle='#071820';c.fillRect(875,0,225,h);
 line(c,[[875,0],[875,h]],'#34535d',2);
 label(c,'32 CONTACTS',897,43,18,soft);
 label(c,'−',950,74,18,ice);label(c,'+',1070,74,18,gold);
 for(let j=0;j<32;j++){
   let y=91+18*j,x=1012,val=r.v[j],L=val*134;
   label(c,String(j+1).padStart(2,'0'),897,y+5,15,val?white:'#7694a1');
   line(c,[[942,y],[1080,y]],'#29424c');
   c.fillStyle=val>0?gold:ice;c.fillRect(x,y-5,L,10);
 }
 line(c,[[1012,81],[1012,660]],'#8aabb0',1.1);
 label(c,'±0.5 model µA',986,697,17,soft,'center');
 label(c,'Signed weights',986,727,16,soft,'center');
 c.fillStyle='#06151deb';c.fillRect(0,697,875,63);
 line(c,[[30,727],[30+100*scale,727]],white,2.6);label(c,'100 µm',43+100*scale,733,17,white);
 label(c,(r.shell||20)+' µm sheath   /   '+(step/100).toFixed(2)+' ms',850,734,20,white,'right');
 c.restore();
}
