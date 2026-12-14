import {positions,supportRows,titles,time,selected} from './study.js';
const ink='#f6f4eb',dim='#b2cdd4',green='#6bf2c6',orange='#ffd081',pink='#ff987f',ice='#87caff',navy='#07151b';
const front=orange,back='#d7adff',surf='#74dced';
export function draw(canvas,D,{idx=0,key='hybrid',view='layout',rows=[],f=.4,angle=0,depth=0,wide=0}={}){
 const g=canvas.getContext('2d'),c=D.cultures[idx],all=positions(c);
 const z=key==='custom'?selected(c,rows):c.designs[key];
 const parts=supportRows(D,key,rows),play=view==='eight'||view==='many',detail=view==='detail';
 const request=play?(view==='eight'?z.allOn[0]:z.wide[wide]):null;
 const t=time(f),phi=angle+(detail?-.55+f*.72:.21+f*.34),tilt=detail?.29:.38;
 const cp=Math.cos(phi),sp=Math.sin(phi),ct=Math.cos(tilt),st=Math.sin(tilt);
 const proj=([x,y,d])=>[540+(cp*(x-250)-sp*(y-250))*.96,581+(.96*ct*(d-250)+.96*st*(sp*(x-250)+cp*(y-250)))];
 function label(str,x,y,size=28,col=ink,font='Lab',align='left',weight=400){
  g.fillStyle=col;g.textAlign=align;g.font=weight+' '+size+'px '+font;g.fillText(String(str),x,y);
 }
 function line(p,q,hue,width=1.8){
  g.strokeStyle=hue;g.lineWidth=width;g.beginPath();g.moveTo(...p);g.lineTo(...q);g.stroke();
 }
 function poly(points,col,stroke,width=1.5){
  g.beginPath();for(const [x,y]of points)g.lineTo(x,y);g.closePath();g.fillStyle=col;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
 }
 function dot(p,r,hue,ring=false){
  g.beginPath();g.arc(...p,r,0,2*Math.PI);
  if(ring){g.strokeStyle=hue;g.lineWidth=3;g.stroke()}else{g.fillStyle=hue;g.fill()}
 }
 function point(p,hue,r=6){
  const q=g.createRadialGradient(...p,0,...p,4*r);q.addColorStop(0,hue+'a8');q.addColorStop(1,hue+'00');
  g.fillStyle=q;g.fillRect(p[0]-r*4,p[1]-r*4,r*8,r*8);dot(p,r+1.5,navy);dot(p,r,hue);
 }
 function footer(a,b,d,legend,foot){
  let x=54;
  for(const [item,hue]of legend){
   dot([x+8,986],8,hue);label(item,x+29,995,27);x+=g.measureText(item).width+80;
  }
  line([54,1034],[1026,1034],'#34535e');
  for(const [i,[v,name,hue]]of [a,b,d].entries()){
   const xx=54+i*338;label(v,xx,1128,64,hue,'Lab','left',700);label(name,xx,1176,27,dim);
  }
  line([54,1228],[1026,1228],'#34535e');
  label(foot,54,1294,26,dim);
 }
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);
 g.fillStyle=navy;g.fillRect(0,0,1080,1350);g.lineCap='round';g.lineJoin='round';
 const field=g.createRadialGradient(540,560,40,540,570,605);
 field.addColorStop(0,'#133847');field.addColorStop(1,navy);
 g.fillStyle=field;g.fillRect(0,84,1080,938);
 label('CRYSTAL PALACE   /   DEVICE STUDIES',54,57,23,green,'Mono');
 label('MODEL  '+('ABC'[idx]),1026,57,23,dim,'Mono','right');line([54,82],[1026,82],'#34535e');
 const descriptor=detail?'Two faces, one support':play?request.asked.length+' neurons requested':titles[key];
 label(descriptor,54,157,63,ink,'Title');
 label(detail?'Eight of 32 sites shown on each face   /   Exploded view':
  play?titles[key]+'    /    One command':(parts.length*32)+' contacts    /    10,000 original neurons    /    Separate commands',54,209,30,dim);
 g.save();g.beginPath();g.rect(16,230,1048,714);g.clip();
 for(let x=54;x<1040;x+=44)for(let y=243;y<934;y+=44){g.fillStyle='#a4deff23';g.fillRect(x,y,2,2)}
 if(detail){
   const move=27*Math.sin(Math.PI*f)**2;
   // View from a corner, with the exposed metal pulled away from each face.
   const q=(x,y,z)=>[536+7.5*(.84*x+.54*y),586+7.5*(z+.2*(.54*x-.84*y))];
   const face=y=>[q(-10,y,-42),q(10,y,-42),q(10,y,42),q(-10,y,42)];
   poly(face(5),'#364d60','#7ca4bd');poly([q(-10,-5,-42),q(-10,5,-42),q(10,5,-42),q(10,-5,-42)],'#819baa','#bbe3ea');
   poly(face(-5),'#57768aee','#a4c9d7');
   poly([q(10,5,-42),q(10,-5,-42),q(10,-5,42),q(10,5,42)],'#18364a','#98aebc');
   for(const s of [1,-1]){
    const y=s*(5+move),col=s===1?back:front;
    g.setLineDash([6,6]);
    for(const x of [-10,10])for(const h of [-42,42])line(q(x,5*s,h),q(x,y,h),col+'aa');
    g.setLineDash([]);
    poly(face(y),col+'0f',col+'99');
    for(let j=0;j<8;j++){
     const h=-35+j*10;
     poly([q(-2.5,y,h-4.5),q(2.5,y,h-4.5),q(2.5,y,h+4.5),q(-2.5,y,h+4.5)],col+'dd',col,2);
    }
   }
   line([275,370],[344,370],front);line([344,370],q(-2.5,-5-move,-25),front);
   label('Front row',57,341,32,front);label('32 contacts',57,382,28);
   line([799,631],[746,631],back);line([746,631],q(2.5,5+move,15),back);
   label('Back row',1020,602,32,back,'Lab','right');label('32 contacts',1020,643,28,ink,'Lab','right');
   line([778,830],[778,905],dim,3);for(const yy of [830,905])line([767,yy],[789,yy],dim,2);
   label('10 µm pitch',810,877,29,dim);
   g.restore();
   footer(['20 µm','Width',ink],['10 µm','Thickness',ink],['64','Sites per shank',green],[['Front',front],['Support','#85a1b0'],['Back',back]],'Contact windows measure 5 × 9 µm. Wiring is omitted.');
   g.restore();return;
 }
 for(const i of [0,1,2])for(const u of [0,500])for(const v of [0,500]){
   const p=[u,v];p.splice(i,0,0);const b=p.slice();b[i]=500;line(proj(p),proj(b),'#629bae70',1.5);
 }
 const unavailable=new Set(key==='shank'?c.eightOmitted:key==='plane'?[]:c.omitted);
 g.fillStyle=play?'#c1e6ed20':'#c1e6ed40';
 all.forEach((p,j)=>{if(!unavailable.has(j+1)&&p[2]>=depth){const [x,y]=proj(p);g.fillRect(x-1.4,y-1.4,2.8,2.8)}});
 const supports=key==='shank'?D.old:key==='plane'?[]:[{center:[125,250]},{center:[375,250]},{center:[250,125],swapped:true},{center:[250,375],swapped:true}];
 g.globalAlpha=play?.44:1;
 for(const {center:[x,y],swapped}of supports){
  const q=(u,v,d)=>proj([x+(swapped?v:u),y+(swapped?u:v),d]);
  const r=q(0,0,0),tip=q(0,0,450);
  line(r,q(0,0,400),'#93d1ea14',52);
  for(const s of [1,-1]){
   const v=s*5;poly([q(-10,v,0),q(10,v,0),q(10,v,400),q(0,v,450),q(-10,v,400)],'#597d91b8','#b8e5f55a');
  }
  line(q(0,0,400),tip,'#a2c4d21c',3);
 }
 const active=new Set(request?request.w.map(v=>v[0]):[]);
 parts.forEach(({code,pads},i)=>{
  const col=[front,back,surf][code];line(proj(pads[0]),proj(pads[31]),col+'50',5);
  pads.forEach((p,j)=>{
    const a=proj(p);
    if(active.has(i*32+j)){g.globalAlpha=1;point(a,orange,6);g.globalAlpha=.44}
    else{g.fillStyle=col;g.fillRect(a[0]-2,a[1]-3,4,6)}
  });
 });
 g.globalAlpha=1;
 const included=id=>all[id-1][2]>=depth;
 if(play){
  if(view==='eight')for(const path of Object.values(z.paths)){
    const pts=positions(path).map(proj);
    for(let j=11;j<123;j++){
     const prev=j===87?38:j===103?59:j-1,hit=path.events[j];
     line(pts[prev],pts[j],hit>0&&hit<=t?'#83f5c6bb':'#97bcdc74',hit>0&&hit<=t?2.7:1.8);
     if(hit>0&&hit<=t&&t-hit<=6)dot(pts[j],3,ink);
    }
  }
  for(const id of request.asked)dot(proj(all[id-1]),11,dim,true);
  for(const id of request.hit)if(request.at[id]<=t)point(proj(all[id-1]),green,9);
  for(const id of request.extra)if(request.at[id]<=t)point(proj(all[id-1]),pink,8);
  if(t===1500)for(const id of request.miss){const [x,y]=proj(all[id-1]);line([x-8,y-8],[x+8,y+8],orange,4);line([x+8,y-8],[x-8,y+8],orange,4)}
 }else{
  const both=new Set(z.both);
  for(const id of z.best.filter(included))if(!both.has(id))point(proj(all[id-1]),ice,5.8);
  for(const id of z.both.filter(included))point(proj(all[id-1]),green,6.3);
 }
 g.restore();line([55,913],[151,913],ink,4);label('100 µm',55,896,24);
 label(play?(t/100).toFixed(2)+' ms':depth?'SOMA DEPTH ≥ '+depth+' µm':'500 µm CUBE',1026,913,24,dim,'Mono','right');
 if(play){
  footer([request.hit.length,'Requested hits',green],[request.miss.length,'Missed',orange],[request.extra.length,'Other cells',pink],
  [['Requested',dim],['Hit',green],['Missed',orange],['Other',pink]],'Final counts below the replay. Markers begin at first detection.');
 }else{
  footer([z.best.filter(included).length,'Isolated alone',ice],[z.both.filter(included).length,'Both grids',green],[z.overlap,'Excluded somas',ink],
   [['Both grids',green],['Other hits',ice],['Front',front],['Back',back],['Surface',surf]],key==='plane'?'One cell per command. No support enters the cube.':'One cell per command. Shaded sleeves show the modeled sheath.');
 }
 g.restore();
}
