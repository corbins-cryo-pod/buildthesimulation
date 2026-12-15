import {chapters,groups} from './story.js';
import {paint} from './visual.js';
import {prepare,result} from './data.js';
import {library} from './library.js';
const $=id=>document.getElementById(id);
const canvas=$('canvas'),rail=$('rail'),seek=$('progress'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const last=chapters.length-1,fmt=i=>String(i+1).padStart(2,'0'),stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const icon=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>';
let i=0,mode=0,mask=255,f=0,angle=0,speed=1,clock=0,frame=0,ready=false,playing=false,tour=false,chapter=chapters[0],D=null,ticket=0,pointer=null;
const dialog=library(pause,n=>open(n,false),()=>i);
function controls(){
 $('playBtn').innerHTML=icon(playing?'pause':'play');
 $('playBtn').setAttribute('aria-label',playing?'Pause animation':'Play animation');$('playBtn').title=playing?'Pause animation':'Play animation';
 $('tour').innerHTML=playing&&tour?icon('pause')+'Pause tour':i===last?icon('mapIcon')+'Research map':icon('play')+(i===0?'Start tour':'Play tour');
}
function draw(){
 if(!ready)return;
 const caption=paint(canvas,chapter,D,mode,f,angle,mask);
 if(caption!==$('caption').textContent)$('caption').textContent=caption;
 seek.value=Math.round(f*10000);seek.style.setProperty('--pct',f*100+'%');$('clock').textContent=stamp(f*chapter.seconds);
 seek.setAttribute('aria-valuetext',(f*chapter.seconds).toFixed(1)+' seconds');
}
function pause(){playing=false;tour=false;cancelAnimationFrame(frame);controls()}
function animate(now){
 if(!playing||!ready)return;
 const delta=(now-clock)/1000;
 if(delta>=1/32){
  clock=now;f=Math.min(1,f+Math.min(.15,delta)*speed/chapter.seconds);
  if(f===1){
   draw();
   if(tour&&i<last){open(i+1,true,true);return}
   pause();return;
  }
  draw()
 }
 frame=requestAnimationFrame(animate);
}
function play(all=false){
 if(!ready)return;
 cancelAnimationFrame(frame);playing=true;tour=all;
 if(f>=1)f=0;
 clock=performance.now();controls();frame=requestAnimationFrame(animate)
}
function change(){
 const value=result(chapter,D,mode);
 $('metric').textContent=value;$('stat').hidden=i===0||!value;
 $('unit').textContent=chapter.unit;
 const opt=$('options');opt.replaceChildren();
 opt.classList.toggle('switches',chapter.visual==='commands');
 if(chapter.visual==='commands'){
  const handle=(name,op,active)=>{
   const b=document.createElement('button');b.textContent=name;if(active!==undefined)b.setAttribute('aria-pressed',active);
   b.onclick=()=>{pause();mask=op();f=1;change();opt.children[order]?.focus({preventScroll:true})};
   const order=opt.children.length;opt.append(b)
  };
  for(let n=0;n<8;n++)handle(String(n+1),()=>mask^(1<<n),!!(mask&(1<<n)));
  handle('None',()=>0);handle('All',()=>255);
  for(let n=0;n<8;n++)opt.children[n].setAttribute('aria-label','Request neuron '+D.ids[n]);
 }else if(chapter.modes){
  const lab=document.createElement('span');lab.textContent=chapter.control;opt.append(lab);
  for(const [j,title] of chapter.modes.entries()){
   const b=document.createElement('button');b.textContent=title;b.setAttribute('aria-pressed',j===mode);
   b.onclick=()=>{
    const running=playing;pause();mode=j;if(!running)f=1;
    change();opt.children[j+1]?.focus({preventScroll:true});if(running)play()
   };opt.append(b)
  }
 }
 draw();
}
async function open(n,auto=!reduce.matches,all=false,initial=false){
 if(n<0||n>last)return;
 const token=++ticket;pause();ready=false;D=null;i=n;chapter=chapters[i];
 const c=chapter;mode=c.initial||0;f=auto?0:1;angle=0;mask=255;
 if(!initial){
  const hash='#'+c.id;if(location.hash!==hash)history.replaceState(null,'',hash);
  if(scrollY>45)scrollTo(0,0);
 }
 const spread=$('spread');
 spread.classList.remove('arrive');spread.classList.toggle('intro',!n);void spread.offsetWidth;spread.classList.add('arrive');
 $('num').textContent=fmt(i);$('branch').textContent=groups[c.group];
 $('headline').innerHTML=i?c.title:'One in <em>10,000</em>';
 $('kind').textContent=c.kind;$('kind').classList.toggle('measured',c.kind.includes('recording'));
 for(const id of ['body','scene','ask','note'])$(id).textContent=c[id];
 $('duration').textContent=stamp(c.seconds);$('now').textContent=fmt(i)+' / '+chapters.length+'   ·   '+c.label;
 $('jump').textContent=i===last?'Back to start ↺':'Next · '+chapters[i+1].label+' →';
 $('prev').disabled=!i;$('next').disabled=i===last;
 $('stat').hidden=true;$('options').replaceChildren();$('caption').textContent='';
 $('message').textContent='Preparing the replay…';$('message').hidden=false;
 const rotatable=['volume','synapses','timing','arbor'].includes(c.visual);
 $('rotate').hidden=!rotatable;canvas.classList.toggle('drag',rotatable);canvas.style.opacity='0';
 for(const [n,b] of [...rail.children].entries()){
  b.classList.toggle('past',n<i);if(n===i)b.setAttribute('aria-current','step');else b.removeAttribute('aria-current')
 }
 for(const id of ['progress','tour','playBtn','replay'])$(id).disabled=true;
 controls();
 try{
  const data=await prepare(c.visual);if(token!==ticket)return;
  D=data;ready=true;$('message').hidden=true;canvas.style.opacity='1';change();
  for(const id of ['progress','tour','playBtn','replay'])$(id).disabled=false;
  if(auto&&!$('overlay').open)play(all);
 }catch(e){
  if(token!==ticket)return;console.error(e);ready=false;$('message').hidden=false;
  $('message').innerHTML='<button class="flat">Figure unavailable · retry</button>';
  $('message').firstChild.onclick=()=>open(n,auto,all);
 }
}
for(const [n,c] of chapters.entries()){
 const b=document.createElement('button');b.title=c.label;b.textContent=fmt(n);b.setAttribute('aria-label',fmt(n)+' '+c.label);
 b.onclick=()=>open(n);rail.append(b)
}
$('tour').onclick=()=>{
 if(playing&&tour){pause();return}
 if(i===last){dialog.map();return}
 if(!i){open(1,true,true);return}
 play(true);
};
$('inspect').onclick=()=>dialog.study(chapter.tools[0],false,chapter.tools);
$('methods').onclick=()=>dialog.study(chapter.tools[0],true,chapter.tools);
$('prev').onclick=()=>open(i-1);$('next').onclick=()=>open(i+1);$('jump').onclick=()=>open((i+1)%chapters.length);
$('playBtn').onclick=()=>playing?pause():play();
$('replay').onclick=()=>{f=0;play()};
$('speed').onclick=()=>{speed=speed===1?1.5:speed===1.5?2:speed===2?.5:1;$('speed').textContent=speed+'×'};
seek.oninput=()=>{pause();f=Number(seek.value)/10000;draw()};
$('rotate').onclick=()=>{angle=0;draw()};
canvas.onpointerdown=e=>{if(!canvas.classList.contains('drag'))return;pointer=[e.clientX,angle];canvas.setPointerCapture(e.pointerId)};
canvas.onpointermove=e=>{if(pointer){angle=pointer[1]+(e.clientX-pointer[0])*.009;draw()}};
canvas.onpointerup=canvas.onlostpointercapture=canvas.onpointercancel=()=>{pointer=null};
document.addEventListener('keydown',e=>{
 if($('overlay').open||e.altKey||e.ctrlKey||e.metaKey||e.target.matches('input,select'))return;
 if(e.key==='ArrowRight'){e.preventDefault();open(i+1)}
 if(e.key==='ArrowLeft'){e.preventDefault();open(i-1)}
 if(e.key===' '&&!e.target.closest('a,button')){e.preventDefault();$('playBtn').click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
new ResizeObserver(draw).observe(canvas);document.fonts.ready.then(draw);
$('copy').onclick=async()=>{
 const href=location.href.split('#')[0]+'#'+chapter.id;
 try{await navigator.clipboard.writeText(href);$('copy').textContent='Link copied';setTimeout(()=>$('copy').textContent='Copy chapter link',1700)}
 catch{prompt('Copy this chapter link',href)}
};
const index=()=>Math.max(0,chapters.findIndex(a=>a.id===location.hash.slice(1)));
window.onhashchange=()=>open(index());
open(index(),!reduce.matches,false,true);
