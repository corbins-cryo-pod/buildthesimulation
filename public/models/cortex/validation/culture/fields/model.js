// Canvas figures are orthographic projections of the simulated coordinates.
// The layout map pools separate commands. Only the focus view plays event timing.
const colors={bg:'#06161e',green:'#71f5c9',gold:'#ffd080',red:'#ff8d78',ice:'#90ceff',text:'#f7f4e9',dim:'#afc7d1'};
export const methods=['plane','shank','virtual','lattice'];
export const names={plane:'Surface array',shank:'Implanted shanks',virtual:'Floating contacts',lattice:'Floating lattice',fixed:'Displaced control'};
export const focusOrder=[4,3,2,0,1];
export const moments=[75,200,400];
const geom=new WeakMap();
export function coords(obj,key){
 if(!geom.has(obj))geom.set(obj,{});
 const cache=geom.get(obj);
 if(!cache[key]){
  const s=atob(obj[key]),a=[],v=i=>(s.charCodeAt(i)+256*s.charCodeAt(i+1))/100;
  for(let j=0;j<s.length;j+=6)a.push([v(j),v(j+2),v(j+4)]);
  cache[key]=a;
 }
 return cache[key];
}
export function focalStats(cultures,f){
 const rows=cultures.flatMap(c=>Object.values(c.focus.groups).map(v=>v[f]));
 return {n:rows.length,hit:rows.filter(r=>r[4]).length,clean:rows.filter(r=>r[3]).length,extra:rows.reduce((n,v)=>n+v[5],0)};
}
export function remoteTrial(D,phase){
 return D.remote.find(r=>r.mask&&r.kind===(phase<3?'electric':'induction')&&r.level===moments[phase%3]);
}
export function remoteMask(z){
 const s=atob(z.mask);
 return Array.from({length:10000},(_,k)=>(s.charCodeAt(k>>2)>>(2*(k%4)))&3);
}
export function stepAt(f){
 return Math.round(50+250*Math.min(1,f/.67)+1200*Math.max(0,Math.min(1,(f-.67)/.17)));
}
export function paint(canvas,D,idx,mode,phase,f,angle=0){
 const {green,gold,red,ice,text,dim}=colors,g=canvas.getContext('2d');
 const map=mode===0,spot=mode===1,remote=mode===2;
 if(remote)idx=0;
 const c=D.cultures[idx],X=coords(c,'xyz'),key=methods[phase],q=map?c.designs[key]:null;
 const trial=spot?c.focus.examples[focusOrder[phase]]:null,t=stepAt(f);
 const s=remote?remoteTrial(D,phase):null;
 const a=angle+(spot?.44+f*.22:remote?.64+.32*f:.4+.28*(phase+f)),tilt=spot?.28:.37;
 const ca=Math.cos(a),sa=Math.sin(a),ct=Math.cos(tilt),st=Math.sin(tilt);
 const ref=spot?c.focus.examples[0].center:[250,250,250];
 const scale=spot?3.65:.96;
 function project([X,Y,Z]){
  const x=X-ref[0],y=Y-ref[1],z=Z-ref[2];
  return [540+scale*(ca*x-sa*y),598+scale*(ct*z+st*(sa*x+ca*y))];
 }
 function label(str,x,y,size=28,color=text,font='Lab',align='left',bold=400){
  g.fillStyle=color;g.font=bold+' '+size+'px '+font;g.textAlign=align;g.fillText(str,x,y);
 }
 function line(u,v,color,width=1){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(...u);g.lineTo(...v);g.stroke();
 }
 function dot(p,r,color,stroke=0){
  g.beginPath();g.arc(...p,r,0,Math.PI*2);
  if(stroke){g.lineWidth=stroke;g.strokeStyle=color;g.stroke()}else{g.fillStyle=color;g.fill()}
 }
 function glow(p,r,color,alpha='7a'){
  const fade=g.createRadialGradient(...p,0,...p,r);
  fade.addColorStop(0,color+alpha);fade.addColorStop(1,color+'00');
  g.fillStyle=fade;g.fillRect(p[0]-r,p[1]-r,2*r,2*r);
 }
 function marker(p,color,r=6){
  glow(p,r*3.6,color);dot(p,r+1.5,'#0b1a22');dot(p,r,color);
 }
 function arrow(p,r,color){
  const phi=Math.atan2(r[1]-p[1],r[0]-p[0]);line(p,r,color,2.7);
  for(const d of [-.48,.48])line(r,[r[0]-10*Math.cos(phi+d),r[1]-10*Math.sin(phi+d)],color,2.7);
 }
 function metric(x,n,str,color){
  label(String(n),x,1138,63,color,'Lab','left',700);label(str,x,1184,26,dim);
 }
 function legend(items){
  let x=54;
  for(const [word,color] of items){dot([x+9,981],8.5,color);label(word,x+29,990,26);x+=g.measureText(word).width+82}
 }
 g.save();g.setTransform(canvas.width/1080,0,0,canvas.height/1350,0,0);g.lineCap='round';g.lineJoin='round';
 g.fillStyle=colors.bg;g.fillRect(0,0,1080,1350);
 const wash=g.createRadialGradient(540,605,30,540,605,620);
 wash.addColorStop(0,'#123846');wash.addColorStop(1,'#06161e');g.fillStyle=wash;g.fillRect(0,90,1080,930);
 label('CRYSTAL PALACE    /    FIELD STUDIES',54,58,24,green,'Mono');
 label('SIMULATION   '+'ABC'[idx],1026,58,24,dim,'Mono','right');line([54,83],[1026,83],'#34515c',2);
 let title=map?names[key]:spot?(trial.offset?'A 10 µm targeting error':'Gaussian width · '+trial.sigma+' µm'):(phase<3?'Uniform electric field':'Magnetic induction');
 label(title,54,157,62,text,'Title');
 label(map?'256 sites   /   10,000 neurons   /   Separate commands':spot?'Imaginary focus   /   Aiming at neuron '+trial.target+'   /   No implant':(phase<3?'Uniform E along x':'Circulating E about z')+'   /   '+s.level+' V/m reference',54,207,31,dim);
 g.save();g.beginPath();g.rect(36,234,1008,690);g.clip();
 for(let x=60;x<1050;x+=48)for(let y=250;y<920;y+=48){g.fillStyle='#a3e0ed22';g.fillRect(x,y,2,2)}
 if(!spot){
  for(const i of [0,1,2])for(const u of [0,500])for(const v of [0,500]){
   const p=[u,v];p.splice(i,0,0);const w=p.slice();w[i]=500;line(project(p),project(w),'#567b8980',1.9);
  }
  const omitted=new Set(map&&key==='shank'?c.omitted:[]);
  g.fillStyle=remote?'#bde0ea30':'#bde0ea4a';
  X.forEach((p,i)=>{if(!omitted.has(i+1)){const [x,y]=project(p);g.fillRect(x-1.45,y-1.45,2.9,2.9)}});
  if(map){
   const shank=key==='shank',pads=D.layouts[shank?'virtual':key];
   if(shank)D.shanks.forEach(({center:[x,y]})=>{
    const p=project([x,y,0]),r=project([x,y,400]);
    line(p,r,'#7fd8e518',53);line(p,r,'#192c32',18);line(p,r,'#63808b',14);
    line([p[0]-4,p[1]],[r[0]-4,r[1]],'#aec5ca',3);
    g.fillStyle='#557381';g.beginPath();g.moveTo(r[0]-8,r[1]-2);g.lineTo(r[0]+8,r[1]-2);g.lineTo(...project([x,y,450]));g.fill();
   });
   if(key==='plane')for(let i=0;i<8;i++)line(project(pads[32*i]),project(pads[32*i+31]),'#ffc67547',5);
   for(const p of pads){const [x,y]=project(p);g.fillStyle=gold;g.fillRect(x-2.4,y-3,4.8,6)}
   const both=new Set(q.shared);
   for(const id of q.fine)if(!both.has(id))marker(project(X[id-1]),ice,5.7);
   for(const id of q.shared)marker(project(X[id-1]),green,6.5);
  }else{
   const values=remoteMask(s);
   values.forEach((v,i)=>{if(v)dot(project(X[i]),v===2?3.45:2.85,v===2?green+'bb':red+'b0')});
   for(const z of [60,250,440]){
    if(phase<3){
      for(const y of [60,250,440])for(let j=0;j<4;j++){
       const x=28+109*j+f*24;arrow(project([x,y,z]),project([x+80,y,z]),gold+'ca');
      }
    }else{
      for(let j=0;j<16;j++){
       const r=.3927*j+.35*f,pt=b=>project([250+226*Math.cos(b),250+226*Math.sin(b),z]);
       arrow(pt(r),pt(r+.29),gold+'e2');
      }
    }
   }
  }
 }else{
  // Zoomed sphere of radius 116 µm. Off-screen responses remain in the counters.
  const origin=project(trial.center),here=coords(c.focus,'axon');
  const R=scale*trial.sigma;
  const grad=g.createRadialGradient(...origin,0,...origin,3*R);
  for(let j=0;j<=40;j++)grad.addColorStop(j/40,'rgba(255,194,94,'+(.5*Math.exp(-.5*(3*j/40)**2))+')');
  g.fillStyle=grad;g.fillRect(0,200,1080,750);
  g.setLineDash([6,6]);dot(origin,R,gold,2.2);dot(origin,2*R,gold+'66',1.5);g.setLineDash([]);
  const extra=new Set(trial.extra);
  const visible=P=>Math.hypot(...P.map((x,j)=>x-ref[j]))<116;
  X.forEach((p,i)=>{if(visible(p)&&i+1!==trial.target)dot(project(p),5.4,'#a8cdd35c')});
  for(const j of trial.extra)if(visible(X[j-1])&&trial.first[j]<=t)marker(project(X[j-1]),red,10);
  for(let j=11;j<123;j++){
    const parent=j===87?38:j===103?59:j-1;
    if(!visible(here[parent])&&!visible(here[j]))continue;
    const u=project(here[parent]),v=project(here[j]);
    const on=i=>trial.targetTimes[i]&&trial.targetTimes[i]<=t;
    line(u,v,on(j)&&on(parent)?green:'#91adbb',j<=24?8:5);
    if(on(j)&&t-trial.targetTimes[j]<10)dot(v,7,text);
  }
  const soma=project(here[10]),yes=trial.targetTimes[10]&&trial.targetTimes[10]<=t;
  dot(soma,8*scale,yes?green:'#16323e');dot(soma,8*scale,green,3);
  dot(project(here[18]),5,text);line([origin[0]-10,origin[1]],[origin[0]+10,origin[1]],gold,3);
  line([origin[0],origin[1]-10],[origin[0],origin[1]+10],gold,3);
  const right=origin[0]>=soma[0],tx=right?755:85,ty=384;
  line(origin,[right?750:300,ty+10],gold,1.7);
  g.fillStyle='#08191fe8';g.fillRect(tx-10,ty-32,253,48);
  label(trial.offset?'OFFSET FOCUS':'FOCUS CENTER',tx,ty,26,gold,'Mono');
  const lx=soma[0]>540?765:85,ly=792;line(soma,[lx+66,ly-6],green,1.5);
  g.fillStyle='#08191fe8';g.fillRect(lx-10,ly-33,215,48);label('TARGET SOMA',lx,ly,26,green,'Mono');
 }
 g.restore();
 const length=spot?25:100;
 line([54,926],[54+length*scale,926],text,3);label(length+' µm',54,910,23,dim,'Mono');
 label(spot?(t/100).toFixed(2)+' ms':remote?'ONE COMMAND':'500 µm CUBE',1026,926,23,dim,'Mono','right');
 if(map){
   legend([['Both grids',green],['Fine grid only',ice],['Contact site',gold]]);
   metric(54,q.fine.length,'Isolated alone',green);metric(407,q.shared.length,'Both grids',ice);metric(746,q.excluded,'Excluded cells',text);
 }else if(spot){
   legend([['Target',green],['Extra responder',red],['Potential contours',gold]]);
   const when=Math.max(trial.targetTimes[10],trial.targetTimes[86]);
   metric(54,trial.hit&&t>=when?'YES':t===1500?'NO':'…','Full target',green);
   metric(405,trial.extra.filter(id=>trial.first[id]<=t).length,'Extras in cube',red);
   metric(733,focalStats(D.cultures,focusOrder[phase]).clean+' / '+D.cultures.length*32,'Exact trials¹',ice);
 }else{
   legend([['Full response',green],['Partial response',red],['Field direction',gold]]);
   metric(54,s.full,'Full responses',green);metric(421,s.any-s.full,'Partial only',red);metric(774,s.any,'Any event',ice);
 }
 line([54,1032],[1026,1032],'#34515c',3);line([54,1032],[54+972*f,1032],green,3);
 line([54,1225],[1026,1225],'#34515c',2);
 label(map?(['Eight surface rows. No interior contacts.','Eight solid supports with a 20 µm shell.','Same locations, zero volume. Internal current sources.','Sources distributed in 3D. No supporting hardware.'][phase]):
   spot?'¹ Final outcomes across cultures. Zoom shows nearby cells.':
   phase<3?'Ideal field. No external hardware is simulated.':'Primary field only. Reference at 250 µm from the axis.',54,1284,27,dim);
 g.restore();
}
