import { counts, encode, initial, settings, seriesURL, mapSites, renderSites, nearestSite, siteCoordinates } from './blindsight.mjs';
type Config = ReturnType<typeof settings>;
const canvasOf = (size:number) => {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=size;
  return canvas;
};
const percent=(v:number,n:number)=>n ? (100*v/n).toFixed(1)+'%':'—';
const format=(n:number)=>n.toLocaleString('en-US');
function download(url:string,name:string) {
  const a=document.createElement('a');a.href=url;a.download=name;a.click();
}
function pattern(canvas:HTMLCanvasElement,clock:boolean){
  const ctx=canvas.getContext('2d')!;
  ctx.fillStyle='#050505';ctx.fillRect(0,0,240,240);
  ctx.strokeStyle=ctx.fillStyle='#fff';
  if(!clock){
    ctx.fillRect(49,30,33,180);
    for (let i=0;i<3;i++) ctx.fillRect(49,30+i*73.5,150,33);
    return;
  }
  ctx.save();ctx.translate(120,120);
  ctx.lineWidth=6;ctx.beginPath();ctx.arc(0,0,103,0,Math.PI*2);ctx.stroke();
  for(let i=0;i<12;i++){ctx.fillRect(-3,-94,6,15);ctx.rotate(Math.PI/6);}
  ctx.lineWidth=11;ctx.beginPath();ctx.moveTo(-43,-37);ctx.lineTo(0,0);ctx.lineTo(63,-38);ctx.stroke();
  ctx.restore();
}
function drawMap(canvas:HTMLCanvasElement,map:ReturnType<typeof mapSites>) {
  const ctx=canvas.getContext('2d')!, size=canvas.width;
  ctx.fillStyle='#080b0c';ctx.fillRect(0,0,size,size);
  const radius=Math.max(.9,Math.min(10,.36*size/Math.sqrt(map.sites.length)));
  for(const site of map.sites) {
    if(site.missing || !site.inside)continue;
    ctx.fillStyle=site.a>0?'rgb(255 228 180 / '+(.12+.88*site.a)+')':'#293034';
    ctx.beginPath();ctx.arc(site.u*size,site.v*size,radius,0,Math.PI*2);ctx.fill();
  }
}
function simulation(input:HTMLCanvasElement,out:HTMLCanvasElement,s:Config){
  const n=out.width, frame=canvasOf(n),ctx=frame.getContext('2d')!;
  ctx.drawImage(input,0,0,n,n);
  const samples=encode(ctx.getImageData(0,0,n,n).data,n,s.encoder);
  const map=mapSites(samples,n,s), {image,lit,mixed}=renderSites(map,n);
  out.getContext('2d')!.putImageData(new ImageData(image,n,n),0,0);
  return {map,lit:percent(lit,n*n),mixed:percent(mixed,lit),litPixels:lit,mixedPixels:mixed};
}
export function mountBlindsight(root:HTMLElement) {
  if(root.dataset.mounted)return;
  root.dataset.mounted='true';
  const lab=root.dataset.lab==='yes';
  const get=<T extends HTMLElement=HTMLElement>(name:string)=>root.querySelector<T>('[data-'+name+']')!;
  const input=get<HTMLCanvasElement>('input'), out=get<HTMLCanvasElement>('out');
  const scene=get<HTMLSelectElement>('scene'), file=get<HTMLInputElement>('file');
  const controls=Array.from(root.querySelectorAll<HTMLInputElement|HTMLSelectElement>('[data-setting]'));
  const params=new URLSearchParams(location.search);
  let s=settings(params), ticket=0, chosen=false, last='stop', pending=0;
  const message=(text:string)=>get('message').textContent=text;
  const sourceName=()=>get('input-name').textContent||'Camera';
  const link=lab?get<HTMLAnchorElement>('device'):get<HTMLAnchorElement>('transfer');
  function sync() {
    for(const control of controls){
      const key=control.dataset.setting as keyof Config;
      control.value=String(s[key]);
      const label=root.querySelector<HTMLOutputElement>('[data-value="'+key+'"]');
      if(label)label.value=String(s[key])+label.dataset.unit;
    }
    link.href=lab ? seriesURL('/devices/43-neuralink-blindsight/',s)+'#phosphene-simulator':
      seriesURL('/simulations/retinal-implant/',s)+'#blindsight';
  }
  const sampled=get<HTMLCanvasElement>('map');
  const markers=[input,sampled,out].map(canvas=>{
    const ring=document.createElement('span');
    ring.className='bs-locator';ring.hidden=true;canvas.parentElement!.append(ring);
    return ring;
  });
  let currentMap:ReturnType<typeof mapSites>, pick=-1;
  function inspect(index:number){
    const item=currentMap?.sites[index];
    for(const ring of markers)ring.hidden=true;
    pick=-1;get('probe').hidden=true;
    if(!item || !item.inside || item.missing || get('map-panel').hidden)return;
    pick=index;
    const {horizontal,vertical,cameraX,spotX,spotY,sigma}=siteCoordinates(item,s,out.width);
    const coords=[[cameraX,vertical],[horizontal,vertical],[spotX,spotY]];
    markers.forEach((ring,i)=>{
      const [x,y]=coords[i];
      ring.style.left=(50+100*x/s.field)+'%'; ring.style.top=(50-100*y/s.field)+'%';ring.hidden=false;
    });
    const xy=(x:number,y:number)=>'('+x.toFixed(2)+'°, '+y.toFixed(2)+'°)';
    get('probe').hidden=false;
    get('probe-text').textContent='Site '+format(index+1)+' · camera '+xy(cameraX,vertical)+' · mapped '+xy(spotX,spotY)+' · σ '+sigma.toFixed(2)+'° · drive '+percent(item.a,1);
  }
  sampled.onclick=e=>{
    const box=sampled.getBoundingClientRect();
    if(currentMap)inspect(nearestSite(currentMap,(e.clientX-box.left)/box.width,(e.clientY-box.top)/box.height));
  };
  sampled.onkeydown=e=>{
    if(!currentMap)return;
    if(e.key==='Escape'){inspect(-1);return;}
    const direction=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);
    if(direction<0)return;
    e.preventDefault();
    if(pick<0){inspect(nearestSite(currentMap,.5,.5));return;}
    const origin=currentMap.sites[pick];
    let next=pick,best=Infinity;
    currentMap.sites.forEach((point,i)=>{
      if(!point.inside||point.missing)return;
      const dx=point.u-origin.u,dy=point.v-origin.v;
      const forward=[-dx,dx,-dy,dy][direction],cross=direction<2?dy:dx;
      if(forward<=0 || forward<Math.abs(cross)*.5)return;
      const score=forward*forward+cross*cross*3;
      if(score<best){next=i;best=score;}
    });
    inspect(next);
  };
  get('clear').onclick=()=>{inspect(-1);sampled.focus({preventScroll:true});};
  get('sites').onclick=()=>{
    if(pending){cancelAnimationFrame(pending);render();}
    const rows=['site,available,camera_x_deg,camera_y_deg,field_x_deg,field_y_deg,spot_x_deg,spot_y_deg,sigma_deg,drive'];
    currentMap.sites.forEach((site,i)=>{
      const p=siteCoordinates(site,s,out.width);
      rows.push([i+1,Number(site.inside&&!site.missing),...[p.cameraX,p.vertical,p.horizontal,p.vertical,p.spotX,p.spotY,p.sigma,site.a].map(v=>v.toFixed(6))].join(','));
    });
    const url=URL.createObjectURL(new Blob([rows.join('\n')],{type:'text/csv'}));
    download(url,'blindsight-sites.csv');setTimeout(()=>URL.revokeObjectURL(url),30000);
  };
  function render(){
    pending=0;
    const {map,lit,mixed}=simulation(input,out,s);
    currentMap=map;drawMap(sampled,map);inspect(pick);
    get('available').textContent=format(map.available);
    get('active').textContent=format(map.active);
    get('lit').textContent=lit;
    get('mixed').textContent=mixed;
    get('explain').textContent= !get('retinal').hidden ?
      'Both models start with the same camera image. Color shows voltage at the retina. The light spots show what the cortical model produces from the camera image alone.':
      'Widen the spots to see where they merge. Overlap measures how much of the lit area gets less than 75% of its brightness from any one spot, before saturation.';
  }
  function refresh(){
    sync();get('series').textContent='Compare all site counts';
    get('series').setAttribute('aria-expanded','false');
    get<HTMLDivElement>('compare').replaceChildren();
    root.querySelector<HTMLElement>('.bs-series')!.hidden=true;
    if(!pending)pending=requestAnimationFrame(render);
  }
  function useImage(image:CanvasImageSource,width:number,height:number,label:string,key:string){
    const ctx=input.getContext('2d')!;
    const size=Math.min(width,height);
    ctx.fillStyle='#000';ctx.fillRect(0,0,240,240);
    ctx.drawImage(image,(width-size)/2,(height-size)/2,size,size,0,0,240,240);
    get('input-name').textContent=label;
    scene.value=last=key;
    get('retinal').hidden=key!=='bench';
    message('');refresh();
  }
  function request(){
    chosen=true;ticket++;
    message('Waiting for the retinal trial…');
    document.dispatchEvent(new CustomEvent('blindsight:request'));
  }
  async function select(source?:File){
    if(!source && scene.value==='bench')return request();
    const current=++ticket,key=source?'file':scene.value;
    const label=source?'Local image':scene.selectedOptions[0].textContent!;
    if(key==='letter'||key==='clock'){
      const c=canvasOf(240);pattern(c,key==='clock');useImage(c,240,240,label,key);return;
    }
    const img=new Image();
    const objectURL=source?URL.createObjectURL(source):'';
    try{
      img.src=objectURL||'/assets/vision-lab/v1/stimuli/images/'+key+'.jpg';
      await img.decode();
      if(current===ticket)useImage(img,img.naturalWidth,img.naturalHeight,label,key);
    }catch{
      if(ticket!==current)return;
      scene.value=last;
      message('Image unavailable. Try a PNG, JPEG or WebP file.');
    }finally{if(objectURL)URL.revokeObjectURL(objectURL);}
  }
  scene.onchange=()=>{chosen=true;void select();};
  get('upload').onclick=()=>file.click();
  file.onchange=()=>{
    const src=file.files?.[0];file.value='';
    if(!src)return;
    if(!['image/png','image/jpeg','image/webp'].includes(src.type)||src.size>25*1024*1024){
      message('Choose a PNG, JPEG or WebP file up to 25 MB.');return;
    }
    chosen=true;void select(src);
  };
  for(const el of controls)el.oninput=()=>{
    const key=el.dataset.setting!;
    if(key==='sites')pick=-1;
    Object.assign(s,{[key]:typeof s[key as keyof Config]==='number'?Number(el.value):el.value});
    refresh();
  };
  get('random').onclick=()=>{pick=-1;s.seed=s.seed%9999+1;refresh();};
  const toggle=get<HTMLInputElement>('showmap');
  toggle.onchange=()=>{get('map-panel').hidden=!toggle.checked;inspect(-1);};
  get('reset').onclick=()=>{
    pick=-1;s={...initial};message('');toggle.checked=true;get('map-panel').hidden=false;refresh();
  };
  const comparison=root.querySelector<HTMLElement>('.bs-series')!;
  get('series').onclick=()=>{
    if(!comparison.hidden){refresh();return;}
    if(pending){cancelAnimationFrame(pending);render();}
    const csv=['sites,available,driven,lit_pixels,mixed_pixels,total_pixels,encoder,spread_deg,field_deg,loss_pct,threshold_pct,central_pct,scatter_deg,gaze_deg,side,seed'];
    for(const sites of counts){
      const tile=canvasOf(out.width);
      const run=simulation(input,tile,{...s,sites});
      const button=document.createElement('button');button.type='button';
      button.append(format(sites)+' sites',tile,run.mixed==='—'?'No lit area':run.mixed+' overlap');
      button.onclick=()=>{pick=-1;s.sites=sites;refresh();out.scrollIntoView({block:'center'});};
      get('compare').append(button);
      csv.push([sites,run.map.available,run.map.active,run.litPixels,run.mixedPixels,tile.width**2,s.encoder,s.spread,s.field,s.loss,s.threshold,s.density,s.scatter,s.offset,s.side,s.seed].join(','));
    }
    get('csv').onclick=()=>download('data:text/csv;charset=utf-8,'+encodeURIComponent(csv.join('\n')),'blindsight-comparison.csv');
    comparison.hidden=false;get('series').textContent='Close comparison';get('series').setAttribute('aria-expanded','true');
  };
  get('save').onclick=()=>{
    if(pending){cancelAnimationFrame(pending);render();}
    const panels:[HTMLCanvasElement,string][]=[[input,'Camera']];
    if(!get('retinal').hidden)panels.push([get('retina'),'Retinal voltage']);
    if(toggle.checked)panels.push([get('map'),'Sites']);
    panels.push([out,'Simulated phosphenes']);
    const canvas=canvasOf(340*panels.length+20);canvas.height=496;
    const ctx=canvas.getContext('2d')!;
    ctx.fillStyle='#f5f1e6';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#201d18';ctx.font='bold 22px Georgia';
    ctx.fillText('Blindsight   /   Spatial simulation',20,32);
    ctx.font='18px Georgia';
    panels.forEach(([pic,title],i)=>{
      ctx.drawImage(pic,20+340*i,48,320,320);ctx.fillText(title,20+340*i,392);
    });
    ctx.font='15px Georgia';
    ctx.fillText(sourceName()+'   ·   '+format(s.sites)+' sites   ·   '+s.encoder+'   ·   σ '+s.spread+'°   ·   '+s.field+'° field   ·   '+s.loss+'% loss',20,420,canvas.width-40);
    ctx.fillText('Cutoff '+s.threshold+'%   ·   central '+s.density+'%   ·   error ±'+s.scatter+'°   ·   offset '+s.offset+'°   ·   '+s.side+'   ·   map '+s.seed,20,446,canvas.width-40);
    ctx.fillText('Build the Simulation   /   Illustrative model without human Blindsight data',20,474,canvas.width-40);
    download(canvas.toDataURL(),'blindsight-simulation.png');
  };
  // Draw a fallback while the first photo decodes. Bench imports supersede
  // outstanding decodes without overwriting later manual scene selections.
  pattern(input,false);get('input-name').textContent='Letter E';last='letter';
  refresh();void select();
  if(!lab){
    link.onclick=()=>{
      try{
        sessionStorage.setItem('bts:blindsight:frame',JSON.stringify({url:input.toDataURL(),label:sourceName()}));
        link.href=seriesURL('/simulations/retinal-implant/',s)+'&bsSource=transfer#blindsight';
      }catch{
        link.href=seriesURL('/simulations/retinal-implant/',s)+'#blindsight';
        message('Tab storage is unavailable. Only settings can transfer.');
      }
    };
    return;
  }
  get('bench').onclick=request;
  document.addEventListener('blindsight:frame',e=>{
    const {initial,canvas,retina,label,retinaLabel}=(e as CustomEvent).detail;
    if(initial && chosen)return;
    ticket++;
    get<HTMLCanvasElement>('retina').getContext('2d')!.drawImage(retina,0,0,240,240);
    get('retina-name').textContent=retinaLabel;
    useImage(canvas,canvas.width,canvas.height,label,'bench');
  });
  document.addEventListener('blindsight:error',e=>{ticket++;scene.value=last;message((e as CustomEvent).detail.message);});
  const chamber=document.getElementById('blindsight');
  if(chamber)chamber.dataset.ready='true';
  document.dispatchEvent(new CustomEvent('blindsight:ready'));
}
