import {atlas,names,palette} from './common/constants.js'
import {Tissue} from './common/tissue.js'
import './common/globe.js'
export function createSpecimen(root,hub) {
let THREE
const {EyeOptic,PathLab}=globalThis
const decompress=key=>hub.load(key==='studyData'?'tracings':key)
/* Left-eye location of the modeled segment. Millimeters in this scene.
   Published density grids and the illustrative coat from the companion atlas.
   Independent of the optics solver and all per-cell positions except the inset. */
class RegionalEye {
 constructor(canvas,atlas){
   const T=THREE
   this.canvas=canvas;this.atlas=atlas
   this.r=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
   this.r.setClearColor(0,0)
   this.sc=new T.Scene()
   this.eye=eyeContext(T,11.459);this.sc.add(this.eye)
   this.cam=new T.OrthographicCamera(-22,22,15,-15,.01,140)
   this.sc.add(new T.HemisphereLight(0xfff8e5,0xb9ccde,1.12))
   for(const [x,y,z,col,f] of [[6,10,-9,0xfff0c6,1.8],[-8,-.7,-6,0xc0e5ff,.62],[5,0,11,0xffc8ac,1.25]]){
      let l=new T.DirectionalLight(col,f);l.position.set(x,y,z);this.sc.add(l)
   }
   this.pal=['#182b3c','#285456','#337f78','#7fb789','#dbcb70','#ef8a4d','#ffdfb6']
   this.ramps=this.pal.map(p=>new T.Color(p))
   this.cache={}
   this.setLayer('cone');this.reset()
 }
 reset(){
   this.yaw=.43;this.pitch=.04;this.span=31.8;this.shift=0;this.animation=null
 }
 setLayer(k){
   const T=THREE,M=this.atlas.meshes[k],R=M.radius_mm
   this.layer=k
   if(this.group)this.sc.remove(this.group)
   this.R=R
   this.max=Math.max(...M.points.map(a=>a[2]))
   if(!this.cache[k]){
     const g=new T.Group();this.cache[k]=g
     const vertices=[],colors=[],index=[]
     const pos=(a,b)=>new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a)).multiplyScalar(R)
     const sites=M.points.map(([a,b])=>pos(a*Math.PI/180,b*Math.PI/180))
     this.cache[k].userData.sites=sites
     const ramp=d=>{
       let f=Math.min(5.99999,Math.asinh(d/1400)/Math.asinh(this.max/1400)*6),j=Math.floor(f)
       return this.ramps[j].clone().lerp(this.ramps[j+1],f-j)
     }
     for(let [a,b,c] of M.triangles){
       const A=sites[a],B=sites[b],C=sites[c]
       const n=Math.max(5,Math.ceil(Math.max(A.distanceTo(B),A.distanceTo(C),B.distanceTo(C))/.39))
       let prev=[]
       for(let j=0;j<=n;j++){
         let row=[]
         for(let i=0;i<=n-j;i++){
           let v=j/n,u=i/n,t=1-v-u
           let p=A.clone().multiplyScalar(t).addScaledVector(B,u).addScaledVector(C,v).setLength(R)
           let val=t*M.points[a][2]+u*M.points[b][2]+v*M.points[c][2]
           let ix=vertices.length/3;row.push(ix)
           vertices.push(...p.toArray());colors.push(...ramp(val).toArray())
           if(j){index.push(ix,prev[i],prev[i+1]);if(i)index.push(ix,row[i-1],prev[i])}
         }
         prev=row
       }
     }
     let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
     geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index)
     let mat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
     mat.onBeforeCompile=s=>{
       s.vertexShader='varying vec3 globePos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nglobePos=position;')
       s.fragmentShader='varying vec3 globePos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
       float e=length(vec2(dot(globePos,vec3(.93969262,0.,.34202014))/.88,globePos.y/.96));
       if(e<1.&&globePos.z>1.)outgoingLight=vec3(.50,.289,.164)*(.95+.12*sin(9.*e));
       #include <opaque_fragment>`)
     }
     g.add(new T.Mesh(geo,mat))
   }
   this.group=this.cache[k];this.sc.add(this.group);this.sample=-1
 }
 point(x=0,y=0,r=0){
   const R=this.R,f=x/R,a=y/R
   return new THREE.Vector3(Math.sin(f)*Math.cos(a),Math.sin(a),Math.cos(f)*Math.cos(a)).multiplyScalar(R-r)
 }
 zoomTo(near){
   this.animation={start:performance.now(),a:[this.yaw,this.pitch,this.span,this.shift],b:near?[.045,0,2.28,1]:[.43,.04,31.8,0]}
 }
 zoom(f){this.animation=null;this.span=Math.max(.65,Math.min(76,this.span*f))}
 orientation(dx,dy){
   this.animation=null;this.yaw+=dx*.007;this.pitch=Math.max(-1.48,Math.min(1.48,this.pitch+dy*.007))
 }
 update(w,h,dpr){
   const T=THREE
   if(this.animation){
      const {a,b,start}=this.animation,s=Math.min(1,(performance.now()-start)/1880),f=.5-.5*Math.cos(s*Math.PI)
      ;[this.yaw,this.pitch,this.span,this.shift]=a.map((v,i)=>i===2?v*Math.pow(b[i]/v,f):v+(b[i]-v)*f)
      if(s===1)this.animation=null
   }
   const rw=Math.round(w*dpr),rh=Math.round(h*dpr)
   if(this.canvas.width!==rw||this.canvas.height!==rh){this.r.setSize(rw,rh,false)}
   this.w=w;this.h=h
   this.s=Math.min(w*0.9/this.span,(h-96)/this.span)
   this.s=Math.max(.2,this.s)
   const tar=this.point(1).multiplyScalar(this.shift)
   let a=this.yaw,b=this.pitch,c=this.cam
   c.left=-w/(2*this.s);c.right=-c.left;c.top=(h*.5+6)/this.s;c.bottom=c.top-h/this.s
   c.position.copy(tar).addScaledVector(new T.Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),-Math.cos(a)*Math.cos(b)),60)
   c.lookAt(tar);c.updateProjectionMatrix();c.updateMatrixWorld()
   this.eye.visible=this.shift<.40
   this.r.render(this.sc,c)
 }
 project(p){
    const q=p.clone().project(this.cam)
    return [(q.x+1)*this.w/2,(1-q.y)*this.h/2]
 }
 pick(x,y){
   let dist=24,i=-1
   this.group.userData.sites.forEach((p,j)=>{
     let [a,b]=this.project(p),r=Math.hypot(x-a,y-b)
     if(r<dist){i=j;dist=r}
   })
   this.sample=i
   return i
 }
}

const $=id=>root.getElementById(id),num=id=>+$ (id).value,val=id=>$(id).value
const bg='#09171e',white='#f5f1de',muted='#98b5b8',orange='#ffb05d',blue='#71d9f1',rose='#ef927b',green='#6be2c1'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),fmt=(n,a=1)=>Number.isFinite(n)?n.toFixed(a):'—',commas=x=>x.toLocaleString('en-US')
const sw=(color,label)=>'<span><i class="swatch" style="background:'+color+'"></i>'+label+'</span>'
const table=rows=>'<table>'+rows.map(([a,b])=>'<tr><td>'+a+'</td><td>'+b+'</td></tr>').join('')+'</table>'
const stage=$('stage'),map=$('map'),m=map.getContext('2d',{willReadFrequently:true}),over=$('overlay'),u=over.getContext('2d')
let anchor=-1,arc,edgeNo,depthOn=false
let isLetter=false,comparison=false,network=false,rodTrack=false,graphPoints=[],selectionPR=641
let W,H,dpr,GH,graph,C,n,ids,retina,gcs,Gl,ins,outs,paths,selected=366,cone=366,t=280,running=false,recalc=false,repaint=true,needsGl=true,mode='Tissue',tab=1,trial,settings,probe,profile,trace,pending
let tour=-1,hold=false,tourT=0,lastScene=0,renderedAt=0,centerPick=[],mapPos,dragging=false,spin=false,chartTime=0,eyeTime=0,eyePsf=false,isSmall=false,serial=0
let region=null
const views=['Eye','Atlas','Mosaic','Tissue','Circuit','Spikes','Field']
const types=Object.keys(names),rgb=Object.fromEntries(types.map(k=>[k,[1,3,5].map(i=>parseInt(palette[k].slice(i,i+2),16))]))
const name=i=>(C[i].subtype?C[i].subtype+' ':'')+names[C[i].type],isPR=c=>c.type==='cone'||c.type==='rod'
const cellXYZ=c=>[c.sx??c.x,c.sy??c.y,c.z],kind=i=>C[i].type,volt=(i,k=Math.round(t/4))=>trial?.voltages[k*n+i]
const mark=(gl=false)=>{repaint=true;if(gl)needsGl=true}
const useBody=(i)=>{const c=C[i];return c.type==='rpe'||c.type==='muller'}
function status(msg,busy=false){$('status').classList.toggle('busy',busy);$('status').textContent=msg}
function exposure(){
 const p=settings?.implant
 return p?[p.at,p.stop]:PathLab.windowFor(settings||PathLab.defaults)
}
function clock(){
 const [start,stop]=exposure(),on=t>=start&&t<stop
 $('time').value=t;$('ms').textContent=Math.round(t)
 $('phase').textContent=on?(settings?.implant?'PULSE':settings?.stimulus==='reverse'&&t>=500?'REVERSED':'STIMULUS'):t>=stop?'RECOVERY':'BASELINE'
 $('play').textContent=running?'Ⅱ':'▷'
}
function slider(holder,id,label,min,max,start,step,unit){
 $(holder).insertAdjacentHTML('beforeend','<label class="slider" id="box-'+id+'"><output id="out-'+id+'"></output>'+label+'<input type="range" aria-label="'+label+'" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+start+'"></label>')
 const f=()=>{$('out-'+id).textContent=val(id)+unit}
 $(id).addEventListener('input',f);f()
}
function set(id,x){$(id).value=x;$(id).dispatchEvent(new Event('input'))}
function setPanel(i){
 tab=i
 ;['lights','cells','probe'].forEach((a,k)=>{$(a).hidden=k!==i;$('tabs').children[k].classList.toggle('sel',k===i)})
 $('rail').scrollTop=0
 if(i===2&&trial){if(!probe)requestProbe();updateProbe()}
}
function initControls(){
 views.forEach(v=>{
   const b=document.createElement('button');b.textContent=v;b.onclick=()=>{if(tour>=0)endTour();view(v)};$('views').append(b)
 })
 Array.from($('tabs').children).forEach((b,i)=>b.onclick=()=>setPanel(i))
 slider('patternControls','radius','Radius / half-width',1,135,30,'any',' µm')
 slider('patternControls','contrast','Contrast',-1,1,.8,.05,'')
 slider('patternControls','cx','Center right',-135,135,0,'any',' µm')
 slider('patternControls','cy','Center down',-80,80,0,'any',' µm')
 slider('patternControls','angle','Direction',-180,180,0,1,'°')
 slider('patternControls','period','Period',10,160,50,1,' µm')
 slider('patternControls','frequency','Drift',0,12,4,.5,' Hz')
 slider('opticControls','pupil','Pupil diameter',1,7,3,.25,' mm')
 slider('opticControls','demand','Object vergence magnitude',0,6,0,.25,' D')
 slider('opticControls','focus','Accommodation',0,6,0,.25,' D')
 slider('widthBox','width','Band width',4,160,44,2,' µm')
 slider('probeControls','px','X coordinate',-135,135,0,1,' µm')
 slider('probeControls','py','Y coordinate',-80,80,0,1,' µm')
 slider('probeControls','pz','Depth from vitreous',0,330,300,1,' µm')
 $('lights').onchange=e=>{if(e.target.id!=='photo'&&!$('regionInfo').contains(e.target))solve()}
 $('lights').oninput=e=>{if(e.target.type==='range'){clearTimeout(pending);pending=setTimeout(solve,310)}}
 $('photo').onclick=()=>hub.media()
 $('color').add(new Option('RGB · 3 bands','rgb'))
 $('near').onclick=()=>{set('demand',3);set('focus',0);solve()}
 $('match').onclick=()=>{set('focus',num('demand'));solve()}
 $('far').onclick=()=>{set('demand',0);set('focus',0);solve()}
 $('reset').onclick=resetTrial
 $('probeControls').oninput=e=>{clearTimeout(chartTime);chartTime=setTimeout(requestProbe,110)}
 $('extent').onchange=()=>{if(mode!=='Tissue')view('Tissue');filter(true)}
 for(let k of ['glia','detail','paint','contacts','width'])$(k).onchange=()=>{
    if(mode!=='Tissue')view('Tissue')
    filter();legend()
 }
 const presets=[['Volume',[155,0,165],675,420,.25,.19],['Rods & cones',[0,0,269],160,113,-.18,-.17],['Henle fibers',[142,0,203],350,113,.15,.22],['Synapses',[280,0,164],112,65,-.12,.22],['Ganglion layer',[308,0,60],170,121,.15,-.17]]
 for(let [s,...q] of presets){let b=document.createElement('button');b.textContent=s;b.onclick=()=>{if(mode!=='Tissue')view('Tissue');if(!['slab','full'].includes(val('extent')))$('extent').value='slab';Gl.frame(...q);depthOn=false;filter()};$('groups').append(b)}
 const full=document.createElement('button')
 full.textContent='All 9,939';full.onclick=()=>{$('glia').checked=true;extent('full')}
 $('groups').append(full)
 for(let k of types){
    let b=document.createElement('button');b.innerHTML=sw(palette[k],names[k])+'<span>'+commas(graph.counts[k])+'</span>'
    b.onclick=()=>{select(C.find(c=>c.type===k).id);extent('class')};$('typeList').append(b)
 }
 $('go').onclick=()=>{let i=num('cellID');if(!C[i])return status('Choose an ID from 0 to 9938.',true);select(i);extent('links')}
 $('cellID').onkeydown=e=>{if(e.key==='Enter')$('go').click()}
 $('demo').onclick=()=>{select(366);extent('path')}
 $('zoomIn').onclick=()=>{if(mode!=='Tissue')view('Tissue');if(!Gl.ids.includes(selected))extent('links');depthOn=false;Gl.frame(cellXYZ(C[selected]),76,61,.16,.04);mark(true)}
 $('isolate').onclick=()=>extent('single');$('network').onclick=()=>extent('links')
 $('info').onclick=()=>{$('guide').showModal();if(tour>=0){hold=true;$('hold').textContent='Resume'}}
 $('close').onclick=()=>$('guide').close()
 $('time').oninput=()=>{if(tour>=0)endTour();t=num('time');hub.seek(t);clock();mark(val('paint')!=='type')}
 $('play').onclick=()=>{if(tour>=0)endTour();hub.toggle();clock();mark()}
 $('tourBtn').onclick=()=>{if(tour<0)startTour();else endTour()}
 $('back').onclick=()=>chapter(Math.max(0,tour-1))
 $('next').onclick=()=>chapter(tour+1)
 $('hold').onclick=()=>{hold=!hold;$('hold').textContent=hold?'Resume':'Pause'}
 $('stop').onclick=endTour
 $('saveGraph').onclick=()=>download('Parafovea-graph.json',JSON.stringify(graph),'application/json')
 $('saveSpikes').onclick=()=>download('Ganglion-spikes.csv','id,type,time_ms\n'+gcs.map(i=>trial.spikes[i].map(a=>[i,kind(i),a].join(',')+'\n').join('')).join(''))
 $('saveTrace').onclick=()=>{if(trace)series('Cell-'+selected,trace)}
 $('saveProbe').onclick=()=>{if(probe)series('Field-'+num('px')+'-'+num('py')+'-'+num('pz'),probe)}
}
function resetTrial(){
 for(let [id,v] of Object.entries({contrast:.8,radius:30,angle:0,period:50,frequency:4,cx:0,cy:0,focus:0,demand:0,pupil:3,stimulus:'reverse',mode:'day',color:'white',surround:1}))set(id,v)
 $('inhib').checked=true;select(366);t=280;solve()
}
function download(filename,txt,type='text/csv'){
 let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=filename;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function series(id,d){
 const cols=Object.keys(d).filter(k=>d[k]?.length===301&&k!=='spikes')
 download(id+'.csv',cols.join(',')+'\n'+Array.from(d.t,(_,j)=>cols.map(k=>Number.isFinite(d[k][j])?d[k][j]:'').join(',')).join('\n'))
}
function opt(){return PathLab.optics(settings||PathLab.defaults)}
function opticalReport(result){
 const rows=[['Half-energy radius',fmt(result.r50,2)+' µm'],['80% energy radius',fmt(result.r80,2)+' µm'],[result.rgb?'Ray reference':'Model wavelength',opt().wavelength+' nm']]
 if(result.rgb)for(const b of result.rgb.bands)rows.push([b.wavelength+' nm · 80%',fmt(b.r80,2)+' µm'])
 $('optResult').innerHTML=table(rows)+(result.rgb?'<p>Each ideal primary has its own blur. The eye drawing uses green. The source spectrum is unknown.</p>':'')
}

function receive(q){
    if(q.job!==serial)return
    if(q.error){recalc=false;status(q.error,true);return}
    if(q.data){
      const result=q.data.projection
      if(result)opticalReport(result)
      trial=q.data;recalc=false;probe=null;trace=null;profile=null
      if(!q.traces?.[selected]&&q.trace?.id!==selected)requestTrace();if(tab===2||mode==='Field'||hub.needField())requestProbe()
      status('Ready   ·   '+commas(trial.stats.spikeCount)+' spikes in 1.2 s')
      $('counts').innerHTML=table([['ON spikes',commas(trial.stats.on)],['OFF spikes',commas(trial.stats.off)],['Active ganglion cells',gcs.filter(i=>trial.spikes[i].length).length+' / '+gcs.length]])
      if(tab===1)inspect()
      wave();clock();mark(val('paint')!=='type')
    }
    if(q.trace&&q.trace.id===selected){trace=q.trace;updateProbe();mark()}
    if(q.loc&&q.loc[0]===num('px')&&q.loc[1]===num('py')){
       if(q.probe&&q.loc[2]===num('pz')){probe=q.probe;updateProbe()}
       if(q.profile){profile=q.profile;profile.xy=q.loc.slice(0,2);fieldCache=null}
       mark()
    }
 }
function requestTrace(){
 if(trial&&!recalc)hub.post({task:'trace',id:selected,job:serial})
}
function requestProbe(){
 if(!trial||recalc)return
 let loc=[num('px'),num('py'),num('pz')]
 const fresh=!profile||loc[0]!==profile.xy[0]||loc[1]!==profile.xy[1]
 if(fresh)profile=null
 hub.post({task:'probe',job:serial,loc,profile:fresh})
}
function solve(){
 clearTimeout(pending)
 const s=val('stimulus')
 for(let k of ['period','frequency'])$('box-'+k).hidden=s!=='grating'
 $('box-angle').hidden=!['edge','bar','grating'].includes(s)
 $('box-radius').hidden=!['bar','annulus','spot','reverse'].includes(s)
 for(let k of ['cx','cy'])$('box-'+k).hidden=s==='field'
 $('photoBox').hidden=s!=='photo'&&s!=='video'
 $('patternNote').textContent=({spot:'A circular patch steps away from background for 760 ms.',reverse:'The spot changes sign at 500 ms. Negative contrast starts with a dark spot.',field:'All receptors see the same spatial contrast.',annulus:'The outer radius of the ring is twice its inner radius.',edge:'Opposite contrasts on either side of a straight edge.',bar:'The center travels 360 µm in 760 ms.',grating:'A drifting sinusoid samples spatial and temporal contrast.',letter:'A 122 µm high F is inverted by the optics. Choose Near object and then Match focus to compare the image.',video:'Each frame supplies new receptor contrasts. The voltage and spike calculations advance together.',photo:'Luminance is relative to 50% linear gray.'})[s]
 if(['photo','video'].includes(s)&&!hub.hasMedia(s)){hub.media();$('stimulus').value=settings?.stimulus||'letter';return}
 const rgb=val('color')==='rgb'
 const cfg={stim:({letter:'F',annulus:'ring'})[s]||s,mode:val('mode'),rgb,color:rgb?'white':val('color'),inhibition:+$('inhib').checked,focus:num('focus'),demand:num('demand'),pupil:num('pupil')}
 for(let k of ['radius','contrast','cx','cy','angle','period','frequency','surround'])cfg[k]=num(k)
 hub.solve(cfg)
}
function configure(cfg,nextJob){
 clearTimeout(pending)
 serial=nextJob
 settings={...cfg,stimulus:({F:'letter',ring:'annulus'})[cfg.stim]||cfg.stim}
 for(const k of ['radius','contrast','cx','cy','angle','period','frequency','surround','mode','stimulus','pupil','demand','focus'])if(settings[k]!=null&&val(k)!==String(settings[k]))set(k,settings[k])
 const band=$('color')
 band.querySelector('[value=rgb]').hidden=!['photo','video'].includes(cfg.stim)
 band.value=cfg.rgb?'rgb':cfg.color
 $('inhib').checked=!!settings.inhibition
 isLetter=cfg.stim==='F'
 comparison=['F','photo','video'].includes(cfg.stim)&&!cfg.implant
 $('photoBox').hidden=!['photo','video'].includes(cfg.stim)
 for(const key of ['period','frequency'])$('box-'+key).hidden=cfg.stim!=='grating'
 $('box-angle').hidden=!['edge','bar','grating'].includes(cfg.stim)
 $('box-radius').hidden=!['bar','ring','spot','reverse'].includes(cfg.stim)
 for(const key of ['cx','cy'])$('box-'+key).hidden=cfg.stim==='field'
 $('patternNote').textContent=cfg.rgb?'Three ideal RGB primaries are blurred and weighted separately for each receptor class.':hub.note(cfg)
 $('optResult').textContent='Calculating blur…'
 if(['Mosaic','Eye','Field','Circuit','Tissue'].includes(mode)){stamp();legend()}
 trace=null;probe=null;profile=null;fieldCache=null
 $('fieldValues').replaceChildren()
 $('saveProbe').disabled=$('saveTrace').disabled=true
 recalc=true;status('Solving 8,701 neurons…',true);eyeTime=0;mark()
}
function select(i){
 if(!C[i])return
 selected=i;hub.selected(i);$('cellID').value=i;trace=null
 if(kind(i)==='rod')selectionPR=i
 if(kind(i)==='cone')cone=i
 else if(C[i].parentCone!=null)cone=C[i].parentCone
 requestTrace();inspect();if(tab===2)updateProbe()
 if(mode==='Tissue'&&['links','path','rodpath','class','single'].includes(val('extent')))filter()
 if(mode==='Circuit')stamp()
 wave();mark(true)
}
function inspect(){
 let i=selected,c=C[i],pt=cellXYZ(c),dim=[c.rx,c.ry,c.rz].map(v=>fmt(2*v)).join(' × ')
 let rows=[['Soma XYZ',pt.map(v=>fmt(v)).join(', ')],['Diameters',dim],['In / out',ins[i].length+' / '+outs[i].length]]
 if(isPR(c)){rows.push(['Entry Ø',fmt(c.innerD,2)],['Terminal XYZ',c.terminal.map(v=>fmt(v)).join(', ')])}
 if(c.field)rows.push(['Field parameter',fmt(c.field,2)])
 $('inspect').innerHTML='<h3>'+sw(palette[kind(i)],name(i)+' · '+i)+'</h3>'+table(rows)+'<small>LOCAL DISTANCES IN µm</small>'
 measureReadout()
 let z=$('edges');z.textContent=''
 for(let [key,list] of [['Inputs',ins[i]],['Outputs',outs[i]]]){
    if(!list.length)continue
    const b=document.createElement('details');b.open=list.length<11
    b.innerHTML='<summary>'+key+' · '+list.length+'</summary>'
    for(let a of list){let j=a.pre===i?a.post:a.pre,e=document.createElement('button')
      e.innerHTML=sw(palette[kind(j)],name(j))+'<span>#'+j+'</span>';e.title='Contact at '+[a.x,a.y,a.z].map(q=>fmt(q,2)).join(', ')+' µm'
      e.onclick=()=>{select(j);extent('links')};b.append(e)}
    z.append(b)
 }
 if(useBody(i))z.innerHTML='<p>Support cell. The signal model includes neural pathways only.</p>'
 else z.insertAdjacentHTML('beforeend','<p>Choose a partner to inspect it. Directed rows show modeled couplings. Hover for contact coordinates.</p>')
}
function updateProbe(){
 let i=selected,k=Math.round(t/4)
 $('recordName').textContent=name(i)+' · '+i
 let tr=trace,r=[]
 if(tr){
    if(!useBody(i))r.push(['Voltage',fmt(tr.voltages[k],2)+' mV'],['Relative activity',fmt(tr.values[k],3)])
    if(isPR(C[i]))r.push([settings.implant?'Reference catch':'Catch rate',fmt(tr.catchRate[k],0)+' R*/s'],['Clamp current',fmt(tr.current[k],2)+' pA'],['cGMP',fmt(tr.cgmp[k],3)+' µM'],['Calcium',fmt(tr.ca[k],3)+' µM'],['Release signal',fmt(tr.release[k],3)])
    if(tr.implant_mV&&/^(onB|offB|rodB|onG|offG|onP|offP)$/.test(kind(i)))r.push(['Applied ΔV · '+(4*k)+' ms',fmt(tr.implant_mV[k],3)+' mV'])
    if(gcs.includes(i))r.push(['Spikes in trial',tr.spikes.length],['First spike',tr.spikes.length?fmt(tr.spikes[0],2)+' ms':'—'])
 }
 $('record').innerHTML=useBody(i)?'<p>Support cell. Select a neuron for a trace.</p>':r.length?table(r):'<p>Reading trace…</p>'
 $('saveTrace').disabled=!tr||useBody(i)
 $('saveProbe').disabled=!probe
 if(probe)$('fieldValues').innerHTML=table([['Δ potential',fmt(probe.potential[k],4)+' µV'],['|Δ field|',fmt(probe.magnitude[k],5)+' V/m'],...['Ex','Ey','Ez'].map(q=>['Δ '+q,fmt(probe[q][k],5)+' V/m'])])
}
function extent(a){
 $('extent').value=a
 if(mode!=='Tissue')view('Tissue')
 filter(true);legend()
}
function filter(fit=false){
 const how=val('extent'),w=num('width')*.5,keepGlia=$('glia').checked
 const neighbors=[...new Set([selected,...ins[selected].map(e=>e.pre),...outs[selected].map(e=>e.post)])]
 let list=how==='single'?[selected]:how==='links'?neighbors:how==='path'?paths[cone]:how==='rodpath'?rodPath(selectionPR):how==='class'?ids.filter(i=>kind(i)===kind(selected)):ids.filter(i=>(keepGlia||kind(i)!=='muller')&&(how==='full'||Math.abs(C[i].sy??C[i].y)<=w))
 if(anchor>=0&&!list.includes(anchor)&&['links','single'].includes(how))list.push(anchor)
 $('widthBox').hidden=how!=='slab'
 Gl.filter(list,$('detail').checked?2:list.length<500?1:0)
 $('density').innerHTML=table([['Showing',commas(list.length)+' cells'],['Total population','9,939 cells']])
 if(fit){
    depthOn=false
    if(['full','slab'].includes(how))Gl.reset()
    else {
      const a=Gl.buf,lo=[1e6,1e6,1e6],hi=[-1e6,-1e6,-1e6]
      for(let j=0;j<Gl.size*10;j+=10)for(let k=0;k<3;k++){
        const x=a[j+2+k],y=a[j+1]>=32?x:a[j+6+k]
        lo[k]=Math.min(lo[k],x,y);hi[k]=Math.max(hi[k],x,y)
      }
      let dx=(hi[0]-lo[0])*.01,dy=(hi[1]-lo[1])*.01,dz=(hi[2]-lo[2])*.01
      Gl.frame(lo.map((v,k)=>(v+hi[k])*.005-[152,240,42][k]),dx*1.1+dy*.13+26,dz*1.15+dy*.10+25,.075,.07)
    }
 }
 mark(true);if(mode==='Tissue')stamp()
}
function drawGl(){
 let inks=Gl.inks,k=Math.round(t/4),p=val('paint')
 for(let i of Gl.ids){
   const base=rgb[kind(i)],active=trial&&!useBody(i)&&p!=='type'
   let a=active?(p==='v'?clamp((volt(i,k)+51)/12,-1,1):trial.values[k*n+i]):0
   let strength=Math.min(1,Math.abs(a)*(p==='v'?1:2.6)),em=(i===selected?.50:0)
   for(let j=0;j<3;j++)inks[4*i+j]=active?Math.min(255,base[j]*.27*(1-strength)+(a>0?[255,170,63]:[92,180,255])[j]*strength):base[j]
   inks[4*i+3]=Math.min(255,Math.round((em+.6*strength)*255))
 }
 Gl.draw()
}
function stamp(){
 const tissue=mode==='Tissue'
 let [note,title]=({
 Atlas:['01B  /  LEFT EYE',({cone:'Cone density',rod:'Rod density',ganglion:'Ganglion density'})[val('population')]],
 Eye:['01  /  OPTICS'+(settings?.rgb?'  /  543 nm reference':settings?.implant?'  /  reference':''),eyePsf?'Point spread':'The human eye'],
 Mosaic:['02  /  OUTER SEGMENTS',comparison?'Image inversion':'3,768 receptors'],
 Tissue:['03  /  PARAFOVEA',({slab:'Central band',full:'Entire segment',links:name(selected),path:'One cone · two paths',rodpath:'Rod to ganglion',class:names[kind(selected)],single:name(selected)})[val('extent')]],
 Circuit:['04  /  RETINAL CIRCUIT',network?'Cell #'+selected+' • partners':rodTrack?'Rod #'+selectionPR+' pathway':'Cone #'+cone+' and its outputs'],
 Spikes:['05  /  RETINAL OUTPUT','Ganglion cell spikes'],
 Field:['06  /  VOLUME CONDUCTOR','Photoreceptor field']})[mode]
 $('stamp').innerHTML=note+'<b>'+title+'</b>'
}
function legend(){
 let pair=({Atlas:[sw(white,'Simulated segment')+sw(blue,'Foveal center'),'Drag to orbit · Scroll to zoom · Choose Find segment for a closer view.'],Eye:[sw(orange,'Upper field')+sw(blue,'Lower field'),'Adjust object distance, lens focus and pupil diameter under Light.'],
 Mosaic:[sw('#fd9771','L')+sw('#97df90','M')+sw('#91baff','S')+sw('#99b2b5','Rod'),'Tap a receptor to inspect it. Double-click to move the stimulus.'],
 Tissue:[val('paint')==='type'?['cone','rod','horizontal','onB','offB','onG','offG'].map((k,i)=>sw(palette[k],['Cone','Rod','Horizontal','ON bipolar','OFF bipolar','ON ganglion','OFF ganglion'][i])).join(''):sw(blue,val('paint')==='activity'?'Negative drive':'≤ −63 mV')+sw(orange,val('paint')==='activity'?'Positive drive':'≥ −39 mV'),Gl.gl?'Drag to orbit · Scroll or pinch to zoom · Shift-drag to pan · Tap to inspect':'Canvas fallback · Select by cell body'],
 Circuit:network?[sw(green,'Excitatory')+sw(rose,'Sign-inverting')+sw(blue,'Electrical'),'Tap a partner to move through the inferred circuit.']:rodTrack?[sw(blue,'Rod pathway'),'Tap any row to inspect it. White ticks mark spikes.']:[sw(orange,'Cone')+sw(blue,'ON path')+sw(rose,'OFF path'),'Choose a row to inspect a cell. Vertical marks show output spikes.'],
 Spikes:[sw(blue,'ON')+sw(orange,'OFF'),'Maps use cone coordinates. Each raster row is one ganglion cell.'],
 Field:[sw(blue,'Negative Δφ')+sw(orange,'Positive Δφ'),'Select time and depth on the map. Only receptor currents contribute.']})[mode]
 if(mode==='Mosaic'&&comparison)pair[1]='The rightmost map accumulates ON spikes during exposure. Tap a receptor to inspect it.'
 if(settings?.implant){
    if(mode==='Field')pair[1]='This probe measures changes in photoreceptor currents. They are zero here. See Implant fields for the applied field.'
    if(mode==='Mosaic'||mode==='Eye')pair[1]='Optical reference only. Receptor drive is silenced during the pulse.'
    if(mode==='Circuit'&&!network)pair[1]='A single pulse starts at 120 ms. The 4 ms voltage samples can miss brief deflections. Spike events use finer times.'
 }
 $('legend').innerHTML=pair[0];$('help').textContent=pair[1]
}
function view(v){
 hub.view(v)
 mode=v;spin=false;depthOn=false;centerPick=[];mapPos=null
 $('region').hidden=v!=='Atlas';$('regionInfo').hidden=v!=='Atlas'
 $('tissue').hidden=v!=='Tissue';map.hidden=v==='Tissue'||v==='Atlas';$('tip').textContent=''
 Array.from($('views').children).forEach((el,k)=>el.classList.toggle('sel',views[k]===v))
 const box=$('tools');box.textContent=''
 function tool(s,f){let b=document.createElement('button');b.textContent=s;b.onclick=()=>{f(b);mark(true)};box.append(b)}
 if(v==='Atlas'){
    setPanel(0)
    if(!region&&Gl.gl){if(THREE)region=new RegionalEye($('region'),atlas);else hub.three().then(lib=>{THREE=lib;if(mode==='Atlas')view('Atlas')}).catch(hub.error)}
    tool('Globe',()=>{$('macro').click()})
    tool('Find segment',()=>{$('micro').click()})
    tool('Enter',()=>{$('enter').click()})
    if(region)regionInfo()
 }else if(v==='Tissue'){
    setPanel(1)
    tool('−',()=>Gl.zoom(1.3));tool('+',()=>Gl.zoom(.76))
    tool('Orbit',b=>{spin=!spin;b.classList.toggle('sel',spin)})
    tool('Fit',()=>{spin=false;depthOn=false;filter(true);box.children[2].classList.remove('sel')})
    tool('Layers',()=>{depthOn=!depthOn;spin=false;box.children[2].classList.remove('sel')
       if(depthOn){if(!['full','slab'].includes(val('extent')))$('extent').value='slab';filter();Gl.frame([91,0,165],856,445,0,0);$('depthInfo').open=true}
       else{Gl.reset();$('depthInfo').open=false}
    })
    filter()
 }else if(v==='Eye'){
    setPanel(0);eyeTime=0
    tool(eyePsf?'Eye':'Blur',b=>{eyePsf=!eyePsf;b.textContent=eyePsf?'Eye':'Blur';stamp()})
    tool('Replay',()=>{eyePsf=false;eyeTime=0;box.children[0].textContent='Blur';stamp()})
 }else if(v==='Mosaic'){
    setPanel(0)
    tool('F',()=>{set('stimulus','letter');set('cx',0);set('cy',0);solve()})
    tool('Aim here',()=>{if(isPR(C[selected])){set('cx',Math.round(C[selected].x));set('cy',Math.round(C[selected].y));solve()}})
    tool('Center',()=>{set('cx',0);set('cy',0);solve()})
 }else if(v==='Circuit'){
    setPanel(network?1:2)
    if(!network&&tour<0&&kind(selected)==='rod')rodTrack=true
    else if(!network&&tour<0&&kind(selected)==='cone')rodTrack=false
    if(!network&&!rodTrack&&!paths[cone].includes(selected))select(cone)
    if(!network&&rodTrack&&!rodPath(selectionPR).includes(selected))select(selectionPR)
    tool(network?'Traces':'Wiring',()=>{network=!network;view('Circuit')})
    if(!network)tool(rodTrack?'Cone':'Rod',()=>{rodTrack=!rodTrack;select(rodTrack?selectionPR:cone);view('Circuit')})
    tool('3D path',()=>extent(network?'links':rodTrack?'rodpath':'path'))
 }else if(v==='Spikes'){setPanel(0);tool('Bar',()=>{set('stimulus','bar');set('radius',22);solve()})}
 else if(v==='Field'){setPanel(2);requestProbe()}
 stamp();legend();resize()
}
function resize(){
 const r=stage.getBoundingClientRect();if(!r.width||!r.height)return
 dpr=Math.min(window.devicePixelRatio||1,2);W=Math.round(r.width);H=Math.round(r.height)
 isSmall=W<615
 GH=H-(tour<0?0:Math.ceil($('tourBox').getBoundingClientRect().height)+24)
 GH=Math.max(190,GH)
 for(let [el,c] of [[over,u],[map,m],[$('tissue'),null]]){
   el.width=Math.round(W*dpr);el.height=Math.round((c?H:GH)*dpr)
   if(c)c.setTransform(dpr,0,0,dpr,0,0);else el.style.height=GH+'px'
 }
 Gl.setup();wave();mark(true)
}
function text(c,s,x,y,sz=13,col=white,align='left',mono=false,weight='400'){
 c.fillStyle=col;c.textAlign=align;c.textBaseline='middle';c.font=weight+' '+sz+'px '+(mono?'Mono':'Plex');c.fillText(s,x,y)
}
function line(c,x,y,X,Y,col='#34515a',w=1){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
function disk(c,x,y,r,col,stroke=false,l=1){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2)
 if(stroke){c.lineWidth=l;c.strokeStyle=col;c.stroke()}else{c.fillStyle=col;c.fill()}
}
function signed(a,b=1){
 let t=clamp(Math.abs(a)*b,0,1),rgb=a>0?[255,173,83]:[93,175,248]
 return 'rgb('+rgb.map((v,i)=>Math.round([16,38,45][i]*(1-t)+v*t)).join(',')+')'
}
function label(c,a,x,y,r=4,color=white){
 disk(c,x,y,r,color,true,1.4);let dx=x>W*.66?-23:23
 line(c,x,y-r,x+dx,y-r-18,color);line(c,x+dx,y-r-18,x+dx*1.48,y-r-18,color)
 c.strokeStyle=bg;c.lineWidth=3;c.font='13px Mono';c.textAlign=dx>0?'left':'right';c.textBaseline='middle'
 c.strokeText(a,x+dx*1.63,y-r-18);text(c,a,x+dx*1.63,y-r-18,13,color,dx>0?'left':'right',true)
}
function scaleBar(c,s,x,y){
 let um=100/s,f=10**Math.floor(Math.log10(um)),size=[1,2,5,10].filter(k=>k*f<=um).pop()*f
 if(!size)return
 line(c,x,y,x+s*size,y,white,2)
 for(let q of [x,x+s*size])line(c,q,y-4,q,y+3,white,1.2)
 text(c,+size.toPrecision(3)+' µm',x+s*size*.5,y-14,11,white,'center',true)
}
function lineGraph(c,a,x,y,w,h,col,track=true,bounds=null){
 let lo=bounds?bounds[0]:Math.min(...a),hi=bounds?bounds[1]:Math.max(...a)
 if(hi-lo<.0001){hi+=.5;lo-=.5}
 const f=v=>y+h*(.95-.9*(v-lo)/(hi-lo))
 c.beginPath();c.lineWidth=1.65;c.strokeStyle=col
 for(let j=0;j<a.length;j++)c.lineTo(x+w*j/(a.length-1),f(a[j]))
 c.stroke()
 if(track){let j=Math.round(t/4);disk(c,x+w*t/1200,f(a[j]),3,col)}
}
function wave(){
 let c=$('wave'),w=c.getBoundingClientRect().width,h=36
 if(!w)return
 c.width=Math.round(w*2);c.height=h*2
 const a=c.getContext('2d');a.scale(2,2)
 const [start,stop]=exposure()
 a.fillStyle='#e4e8db';a.fillRect(start*w/1200,0,(stop-start)*w/1200,h)
 if(!settings?.implant&&settings?.stimulus==='reverse'){a.fillStyle='#f1deca';a.fillRect(w*5/12,0,w*380/1200,h)}
 line(a,0,h/2,w,h/2,'#bdc7bd')
 if(trial&&!useBody(selected)){
    const arr=Array.from({length:301},(_,k)=>volt(selected,k))
    lineGraph(a,arr,0,1,w,34,'#285e62',false)
    for(let b of trial.spikes[selected])line(a,w*b/1200,0,w*b/1200,10,'#b44d28')
 }
}
const spectrum={L:'#ff956f',M:'#a0dc87',S:'#91b2ff',rod:'#7ba1a4'}
function mosaic(){
 if(comparison&&!recalc)return compareImage()
 let a=m,top=65,w=W-34,h=GH-top-29,s=Math.min(w/270,h/160)
 let x=(W-s*270)/2,y=top+(h-s*160)*.5
 let k=Math.round(t/4)*n
 mapPos={x,y,s};centerPick=[]
 a.save();a.beginPath();a.rect(x,y,270*s,160*s);a.clip()
 a.fillStyle='#08151c';a.fillRect(x,y,270*s,160*s)
 for(let i of retina){
   const c=C[i],X=x+(135-c.x)*s,Y=y+(80-c.y)*s,r=.5*c.innerD*s,L=trial.light[k+i]
   a.globalAlpha=clamp(.58+L*.7,.08,1)
   disk(a,X,Y,r,spectrum[c.subtype||'rod'])
   if(r>4){disk(a,X-r*.23,Y-r*.22,r*.46,'#fff2');disk(a,X,Y,r*.87,'#0a1e2b88',true,.7)}
   if(L>.05){a.globalAlpha=L*.69;disk(a,X,Y,r*.52,'#fffde6')}
   centerPick.push([X,Y,i])
 }
 a.restore();a.strokeStyle='#60848188';a.lineWidth=1;a.strokeRect(x,y,270*s,160*s)
 let c=C[selected]
 if(isPR(c)){let X=x+(135-c.x)*s,Y=y+(80-c.y)*s;disk(a,X,Y,Math.max(6,c.innerD*s*.71),white,true,1.45);if(W>600)label(a,'#'+selected,X,Y,Math.max(6,c.innerD*s*.71))}
 scaleBar(a,s,x+4,y+160*s+22)
 text(a,'270 × 160 µm',x+270*s,y+160*s+15,11,muted,'right',true)
}
function tissueOverlay(){
 let p=pt=>Gl.project(pt).map(q=>q/dpr),a=u,s=Gl.scale/dpr
 const how=val('extent'),c=C[selected]
 if(tour<0&&Gl.ids.includes(selected)){
    let q=p(cellXYZ(c))
    if(!depthOn&&q[0]>15&&q[0]<W-16&&q[1]>70&&q[1]<GH-15)label(a,'#'+selected,q[0],q[1],clamp(c.rx*s*1.35,5,80))
    if($('contacts').checked)for(let e of [...ins[selected],...outs[selected]]){
      const [x,y]=p([e.x,e.y,e.z]);disk(a,x,y,clamp(s*.22,2,9),e.post===selected?blue:orange,true,1.5)
    }
 }
 scaleBar(a,s,W-122,GH-21)
 if(tour>=0){tourOverlay(a,p,s);return}
 if(anchor>=0&&anchor!==selected&&Gl.ids.includes(anchor)&&Gl.ids.includes(selected))measureLine(a,p)
 if(depthOn&&(Gl.yaw!==0||Gl.pitch!==0||Gl.span!==856))depthOn=false
 if(depthOn)layerOverlay(a,p)
 if(['full','slab'].includes(how)&&Gl.span>575&&!isSmall&&!depthOn){
   const [x,y]=p([0,0,240])
   if(!settings?.implant&&y>150&&y<GH-45&&x>60&&x<W-90){
     let yy=Math.max(105,y-93)
     line(a,x,yy,x,y-23,orange,1.7)
     line(a,x-5,y-31,x,y-22,orange,1.7);line(a,x+5,y-31,x,y-22,orange,1.7)
     text(a,'LIGHT',x,yy-13,11,orange,'center',true)
   }
   const q=p([345,0,205]);text(a,'TOWARD VITREOUS  ↑',q[0],q[1],11,muted,'center',true)
 }
 $('tip').textContent=commas(Gl.ids.length)+' cells  /  '+(Gl.gl?'3D':'2D fallback')+'  ·  '+(how==='full'?'270 × 160 µm input':how==='slab'?val('width')+' µm band':'inferred wiring')
}
function axis(c,x,y,w,steps=4){
 for(let j=0;j<=steps;j++){
    const u=x+w*j/steps
    text(c,(j*1200/steps)+(j===steps?' ms':''),u,y,10,muted,j===steps?'right':j===0?'left':'center',true)
 }
}
function shade(c,x,y,w,h){
 c.fillStyle='#ffffff08';c.fillRect(x,y,w,h)
 const [start,stop]=exposure()
 c.fillStyle='#d6efe913';c.fillRect(x+w*start/1200,y,w*(stop-start)/1200,h)
 if(!settings.implant&&settings.stimulus==='reverse'){c.fillStyle='#e7aa5614';c.fillRect(x+w*5/12,y,w*380/1200,h)}
 for(let a of [0,.25,.5,.75,1])line(c,x+w*a,y,x+w*a,y+h,'#71838844')
}
function circuit(){
 if(network)return diagram()
 let c=m,track=rodTrack?rodPath(selectionPR):paths[cone],k=Math.round(t/4),x=isSmall?96:Math.min(212,.25*W),top=isSmall?76:91,w=W-x-(isSmall?15:30),h=(GH-top-36)/6.1
 centerPick=[];mapPos={x,w}
 let rows=[['Contrast',cone,orange,'light'],['Cone',cone,orange],['ON bipolar',track[1],blue],['OFF bipolar',track[3],rose],['ON ganglion',track[2],blue],['OFF ganglion',track[4],rose]]
 if(rodTrack)rows=[['Contrast',track[0],orange,'light'],['Rod',track[0],'#92d1c5'],['Rod bipolar',track[1],'#91b5ef'],['AII amacrine',track[2],'#eb98af'],['ON bipolar',track[3],green],['ON ganglion',track[4],blue]]
 for(let [j,[name,i,color,varn]]of rows.entries()){
   const y=top+h*j
   shade(c,x,y,w,h*.94)
   if(i===selected&&j>0){c.fillStyle='#e7f7f611';c.fillRect(8,y,W-16,h*.95)}
   let a=Array.from({length:301},(_,f)=>trial[varn||'voltages'][f*n+i])
   let sz=isSmall?12:Math.min(17,h*.23)
   text(c,name,13,y+h*.28,sz,color)
   text(c,(j?'#'+i:(rodTrack?'at rod':'at cone')),13,y+h*.56,isSmall?10:12,muted,'left',true)
   text(c,j?fmt(a[k],1)+' mV':fmt(a[k]*100,0)+'%',13,y+h*.8,isSmall?10:12,white,'left',true)
   lineGraph(c,a,x,y+h*.14,w,h*.72,color,true,!j?[-1,1]:gcs.includes(i)?[Math.min(-67,...a),-51]:null)
   for(let time of trial.spikes[i])line(c,x+w*time/1200,y+2,x+w*time/1200,y+h*.3,white,1.3)
   centerPick.push([x/2,y+h*.5,i])
 }
 line(c,x+w*t/1200,top-6,x+w*t/1200,top+h*6,'#ffffd199',1.1)
 axis(c,x,top+6*h+12,w)
}
function spikes(){
 const c=m,top=76,w=(W-(isSmall?42:78))*.5,pad=(W-2*w)/3,h=Math.min(w*160/270,(GH-top)*.51),y=top+18
 const s=Math.min(w/270,h/160),k=Math.round(t/4)
 centerPick=[]
 for(let b=0;b<2;b++){
   const x=pad+(w+pad)*b,color=b?orange:blue,T=b?'offG':'onG'
   c.fillStyle='#102931';c.fillRect(x,y,w,h)
   text(c,(b?'OFF':'ON')+(isSmall?' midget':' midget cells  /  641'),x,top,isSmall?12:15,color)
   for(let i of gcs)if(kind(i)===T){
       let a=C[C[i].parentCone],X=x+w/2+a.x*s,Y=y+h/2+a.y*s
       let f=0;for(let q of trial.spikes[i])if(q<=t&&q>t-55)f=Math.max(f,Math.exp(-(t-q)/25))
       disk(c,X,Y,Math.max(1,2.3*s),'#476068')
       if(f>0){c.globalAlpha=.25+.75*f;disk(c,X,Y,Math.max(1.6,3.3*s),color);c.globalAlpha=1}
       if(i===selected)disk(c,X,Y,Math.max(4,4.1*s),white,true,1)
       centerPick.push([X,Y,i])
   }
 }
 const Y=y+h+48,X=pad,L=W-pad*2,Z=Math.max(24,GH-Y-35)
 text(c,isSmall?'All 1,448 cells · ON above OFF':'1,448 ganglion cells  /  ON above OFF  /  ordered by horizontal position',X,Y-20,isSmall?11:13,muted)
 shade(c,X,Y,L,Z);mapPos={x:X,y:Y,w:L,h:Z}
 for(let j=0;j<gcs.length;j++){
    let i=gcs[j],v=Y+Z*j/gcs.length
    c.fillStyle=kind(i).startsWith('on')?blue:orange
    for(let q of trial.spikes[i])c.fillRect(X+L*q/1200,v,Math.max(1,L/780),Math.max(.82,Z/gcs.length))
    if(i===selected)line(c,X,v,X+L,v,'#fff9')
 }
 axis(c,X,Y+Z+15,L)
 line(c,X+L*t/1200,Y-6,X+L*t/1200,Y+Z,white,1.6)
}
let fieldCache=null
function field(){
 if(!probe||!profile){text(m,'Sampling 67 probe depths…',W/2,GH/2,15,white,'center');return}
 let k=Math.round(t/4),c=m,x=isSmall?53:85,y=100,w=W-x-(isSmall?16:40),h=Math.max(86,(GH-y-54)*.49),Z=(GH-y-h-41)/2
 if(!fieldCache){
    let can=document.createElement('canvas');can.width=301;can.height=67;let g=can.getContext('2d')
    let lim=Math.max(1e-6,...profile.map(q=>Math.max(...q.map(Math.abs))))
    for(let z=0;z<67;z++)for(let f=0;f<301;f++){g.fillStyle=signed(profile[z][f]/lim);g.fillRect(f,z,1,1)}
    fieldCache={can,lim}
 }
 c.drawImage(fieldCache.can,x,y,w,h)
 mapPos={x,y,w,h};let v=x+w*t/1200,Y=y+h*num('pz')/330
 text(c,settings.implant?'Receptor Δφ = 0':'Δφ   ±'+fmt(fieldCache.lim,2)+' µV',x,y-18,13,white)
 text(c,'z = '+num('pz')+' µm',x+w,y-18,12,muted,'right',true)
 for(let j of [0,100,200,300])text(c,j+'',x-11,y+h*j/330,11,muted,'right',true)
 line(c,x,Y,x+w,Y,white,.8);disk(c,v,Y,4,white,true,1.5)
 for(let [j,[label,a,col]] of [['Δφ',probe.potential,orange],['|ΔE|',probe.magnitude,blue]].entries()){
   let r=y+h+Z*j+9
   shade(c,x,r,w,Z-8);text(c,label,x-10,r+Z*.48,13,col,'right')
   lineGraph(c,a,x,r+17,w,Z-29,col)
   text(c,fmt(a[k],j?5:3)+(j?' V/m':' µV'),x+6,r+11,11,col,'left',true)
 }
 axis(c,x,GH-14,w);line(c,v,y,v,GH-26,'#fff9',1.1)
}
// Limit queued GPU work. Preserve every geometry row while discarding superseded camera requests.
const fences=new WeakMap()
function submitted(g){
 if(!g||typeof g.fenceSync!=='function')return
 const old=fences.get(g);if(old)g.deleteSync(old.token)
 const token=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0)
 if(token){fences.set(g,{token,at:performance.now()});g.flush()}
}
function canPaint(g){
 let old=g&&fences.get(g)
 if(!old)return true
 if(performance.now()-old.at<1600 && g.clientWaitSync(old.token,0,0)===g.TIMEOUT_EXPIRED)return false
 g.deleteSync(old.token);fences.delete(g);return true
}
function render(){
 m.clearRect(0,0,W,H);u.clearRect(0,0,W,H)
 if(mode==='Atlas'){
    if(region){region.update(W,H,dpr);submitted(region.r.getContext());drawRegion()}
    else text(u,'3D anatomy requires WebGL 2',W/2,H/2,15,white,'center')
 }else if(mode==='Tissue'){
   if(needsGl){drawGl();submitted(Gl.gl);needsGl=false}
   tissueOverlay()
 }else if(mode==='Eye'){
    m.save();m.translate(0,52)
    const f=eyePsf?EyeOptic.drawPSF:EyeOptic.draw
    f(m,W,GH-52,{...opt(),time:Math.min(1,eyeTime/8500),labels:true});m.restore()
 }else if(!trial)text(m,'Preparing trial…',W*.5,GH*.5,16,white,'center')
 else if(mode==='Mosaic')mosaic()
 else if(mode==='Circuit')circuit()
 else if(mode==='Spikes')spikes()
 else field()
 if(recalc&&!['Eye','Atlas'].includes(mode)){
   if(tour>=0){u.fillStyle='#09171efa';u.fillRect(0,0,W,GH);text(u,'Calculating the next trial…',W/2,GH*.5,15,white,'center')}
   else text(u,'Calculating…',W-20,GH-48,12,white,'right',true)
 }
 repaint=false
}
function pointerControl(){
 let pts=new Map(),start=null,prev=null
 const pt=e=>{let r=over.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 const many=()=>{
  const [a,b]=Array.from(pts.values())
  return b?[(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])]:[a[0],a[1],0]
 }
 over.onpointerdown=e=>{
    if(tour>=0)return
    over.setPointerCapture(e.pointerId);pts.set(e.pointerId,pt(e));prev=many()
    if(pts.size===1){start=prev;dragging=false}else dragging=true
 }
 over.onpointermove=e=>{
    if(!pts.has(e.pointerId))return
    pts.set(e.pointerId,pt(e));const q=many()
    if(Math.hypot(q[0]-start[0],q[1]-start[1])>3)dragging=true
    if(mode==='Atlas'&&dragging&&region){
       if(q[2]&&prev[2])region.zoom(prev[2]/q[2])
       else region.orientation(q[0]-prev[0],q[1]-prev[1])
       mark()
    }
    if(mode==='Tissue'&&dragging){
       depthOn=false
       let dx=q[0]-prev[0],dy=q[1]-prev[1]
       if(q[2]&&prev[2])Gl.zoom(prev[2]/q[2],(q[0]-W/2)*dpr,(q[1]-GH/2)*dpr)
       if(q[2]||e.shiftKey||e.buttons===4)Gl.pan(dx*dpr,dy*dpr)
       else{Gl.yaw+=dx*.007;Gl.pitch=clamp(Gl.pitch+dy*.007,-1.57,1.57)}
       mark(true)
    }
    prev=q
 }
 over.onpointerup=e=>{
   if(!pts.has(e.pointerId))return
   pts.delete(e.pointerId);if(pts.size){prev=many();return}
   const [x,y]=pt(e);if(dragging)return
   let i=-1
   if(mode==='Circuit'&&network){
     let q=graphPoints.find(([X,Y,w,h,i])=>x>=X&&x<=X+w&&y>=Y&&y<=Y+h)
     if(q){select(q[4]);stamp();mark()}
     return
   }
   if(mode==='Atlas'&&region){
      const a=region.project(region.point(1))
      if(Math.hypot(a[0]-x,a[1]-y)<Math.max(8,region.s*.083))$('micro').click()
      else if($('markers').checked){region.pick(x,y);regionInfo();mark()}
      return
   }
   if(mode==='Tissue'){i=Gl.pick(x*dpr,y*dpr)}
   if(mode==='Field'&&mapPos&&profile&&y>=mapPos.y&&y<=mapPos.y+mapPos.h){
     set('pz',Math.round(clamp(330*(y-mapPos.y)/mapPos.h,0,330)));requestProbe()
   }
   if((mode==='Circuit'||mode==='Spikes'||mode==='Field')&&mapPos&&x>=mapPos.x&&(mode!=='Spikes'||y>=mapPos.y)){
     t=clamp(Math.round((x-mapPos.x)/mapPos.w*300)*4,0,1200);running=false;hub.seek(t);clock();mark()
     if(mode==='Spikes')i=gcs[clamp(Math.floor((y-mapPos.y)*gcs.length/mapPos.h),0,gcs.length-1)]
   }
   if(centerPick.length&&i<0){
      let dist=mode==='Circuit'?85:25
      for(const [X,Y,j] of centerPick){
        let a=Math.hypot(mode==='Circuit'?0:X-x,Y-y)
        if(a<dist){i=j;dist=a}
      }
   }
   if(i>=0){select(i);if(mode==='Mosaic'||mode==='Spikes')setPanel(2);if(mode==='Tissue'&&tab===1&&window.innerWidth>860)$('rail').scrollTop=Math.max(0,$('inspect').offsetTop-$('cells').offsetTop-50)}
 }
 over.onpointercancel=e=>{pts.clear();dragging=false}
 over.onwheel=e=>{
   if(mode==='Atlas'&&region){e.preventDefault();region.zoom(clamp(Math.exp(e.deltaY*.0012),.58,1.75));mark();return}
   if(mode!=='Tissue'||tour>=0)return
   e.preventDefault();depthOn=false;Gl.zoom(clamp(Math.exp(e.deltaY*.0012),.58,1.75),(e.offsetX-W/2)*dpr,(e.offsetY-GH/2)*dpr);mark(true)
 }
 over.ondblclick=e=>{
   if(tour>=0)return
   if(mode==='Tissue'){Gl.zoom(.42,(e.offsetX-W/2)*dpr,(e.offsetY-GH/2)*dpr);mark(true)}
   if(mode==='Mosaic'&&mapPos&&!comparison){const {x,y,s}=mapPos;set('cx',Math.round(135-(e.offsetX-x)/s));set('cy',Math.round(80-(e.offsetY-y)/s));solve()}
 }
 root.addEventListener('keydown',e=>{
   if(['INPUT','SELECT','BUTTON'].includes(e.target.tagName)||$('guide').open||$('observations').open)return
   if(e.key===' '&&tour>=0){e.preventDefault();$('hold').click()}
   if(e.key==='Escape'&&tour>=0)endTour()
   if(e.key==='ArrowRight'&&tour>=0)chapter(tour+1)
   if(e.key==='ArrowLeft'&&tour>0)chapter(tour-1)
 })
}
const story=[
 ['Eye',11000,'A point of light enters the eye','The cornea bends the rays. The iris limits the opening and the lens brings the light to a small, inverted image on the retina.'],
 ['Mosaic',8400,'From an object to spikes','Here a smaller test letter fits the segment. The projected F rotates 180°. The blue map tracks spikes from 641 ON midget cells at their input locations.'],
 ['Mosaic',8200,'The image lands on a mosaic','Each circle is one receptor aperture. Large L, M and S cones are interleaved with smaller rods. Watch the spot change from bright to dark.'],
 ['Tissue',9400,'Light crosses the inner retina','The outer segments face away from incoming light. This cut follows one receptor population. The space above the receptors belongs to neighboring tissue outside the cut.'],
 ['Tissue',8300,'A cone turns light into voltage','Light activates pigment, cGMP falls and ion channels close. Cone #366 becomes more negative and releases less glutamate.'],
 ['Tissue',10500,'The signal bends sideways','The cone axon travels about 280 µm sideways along the Henle fiber layer. Its terminal feeds two different bipolar cells. Highlights trace the route at explanatory speed.'],
 ['Tissue',8200,'One input splits in two','The ON bipolar cell depolarizes when glutamate falls. The OFF bipolar cell receives less excitation. Neighboring horizontal and amacrine cells shape the response.'],
 ['Circuit',12000,'Brightening and darkening','At 120 ms the spot brightens. At 500 ms it darkens. Compare the blue ON and coral OFF channels. White ticks mark ganglion spikes.'],
 ['Spikes',10800,'The eye sends a population code','Ganglion cells send spikes toward the optic nerve. Each point in the maps uses its input cone’s location. Each stripe in the raster represents a different ganglion cell.'],
 ['Spikes',10800,'Track a moving edge','A bright bar moves to the right. The ON cells respond to the leading edge. The OFF cells follow behind as each patch of retina darkens.'],
 ['Circuit',11300,'A route through the rods','In dim light, rod 641 signals through a rod bipolar cell and an AII amacrine cell. The AII passes current to an ON bipolar through an electrical junction.'],
 ['Field',9500,'Current also flows outside the cells','Current entering and leaving photoreceptors changes the nearby electrical field. This estimate includes only those currents in a uniform conducting medium.'],
 ['Tissue',9000,'Explore the central retina','Drag through the volume, choose a cell or change the light. The tissue is a reconstruction constrained by human measurements. Its wiring and electrical activity are modeled.']
]
function startTour(){
 hub.touring(true)
 running=false;anchor=-1;network=false;rodTrack=false;eyePsf=false;resetTrial()
 $('tourBtn').textContent='End tour';$('tourBox').hidden=false;stage.classList.add('touring')
 stage.scrollIntoView({block:'nearest'});hold=false;$('hold').textContent='Pause'
 chapter(0)
}
function chapter(j){
 if(j>=story.length)return endTour()
 tour=j;tourT=0
 const [v,ms,h,p]=story[j]
 $('counter').textContent=String(j+1).padStart(2,'0')+'   /   '+story.length+'     •     '+v.toUpperCase()
 $('tourH').textContent=h;$('tourP').textContent=p;$('back').disabled=!j;$('next').textContent=j===story.length-1?'Finish':'Next →'
 $('tools').hidden=true
 const stim=j===1?'letter':j===9?'bar':j===10?'spot':'reverse'
 const level=j===10?'dim':'day'
 if(val('stimulus')!==stim||val('mode')!==level){
   set('stimulus',stim);set('mode',level);set('radius',j===9?22:30);solve()
 }
 rodTrack=j===10
 if(rodTrack){selectionPR=641;select(641)}else if(selected!==366)select(366)
 if(v==='Tissue'){
   $('extent').value=(j===5||j===6)?'path':'slab'
   $('glia').checked=false;$('paint').value='type';set('width',j===4?12:44)
   Gl.reset()
   if(j===3)Gl.frame([145,0,165],672,412,0,0)
   if(j===4)Gl.frame([3,0,273],128,117,.04,0)
   if(j===5)Gl.frame([154,0,163],409,371,0,0)
   if(j===6)Gl.frame([295,0,118],150,139,.16,-.08)
 }
 view(v);clock();lastScene=0;mark(true)
}
function endTour(){
 hub.touring(false)
 tour=-1;rodTrack=false;$('tourBtn').innerHTML='▷ &nbsp; Follow light';$('tools').hidden=false;$('tourBox').hidden=true;stage.classList.remove('touring')
 $('extent').value='slab';set('width',44);Gl.reset();view('Tissue');running=false;clock()
}
function tourOverlay(c,p,s){
 const v=tourT/story[tour][1]
 if(tour===3||tour===4){
   let n=tour===3?6:3
   for(let i=-n;i<=n;i++){
     let x=3+i*(tour===3?6:4)
     let [a,b]=p([x,0,tour===3?0:218]),[d,e]=p([x,0,305])
     let k=Math.min(1,v*1.34);line(c,a,b,d,b+(e-b)*k,'#ffe1a85e',1.2)
     let f=(v*1.8+Math.abs(i)*.025)%1
     if(f<=k)disk(c,d,b+(e-b)*f,2,white)
   }
   let [x,y]=p([3,0,300]);if(v>.43)label(c,'#366',x,y,Math.min(25,Math.max(s*2.8,5)),orange)
 }
 if(tour===5||tour===6){
    let f=Math.min(1,v*1.33),c0=C[366],v0=c0.terminal
    if(tour===5){
      let seq=[[c0.x,c0.y,300],cellXYZ(c0)]
      for(let j=Gl.starts[366];j<Gl.starts[367];j+=10){
        let q=Gl.raw;if(q[j+1]===3)seq.push([q[j+6]/100-152,q[j+7]/100-240,q[j+8]/100-42])
      }
      let b=f*(seq.length-1),j=Math.min(seq.length-2,Math.floor(b))
      let q=p(seq[j].map((x,k)=>x+(seq[j+1][k]-x)*(b-j)))
      disk(c,q[0],q[1],7,orange,true,2)
      if(v>.4){let [x,y]=p([141,0,205]);text(c,'280 µm lateral',x,y+24,12,orange,'center',true)}
    }
    if(tour===6||v>.79){
       for(let [i,col] of [[5232,blue],[5234,rose]]){
          let [x,y]=p(cellXYZ(C[i])),dir=i===5232?1:-1
          line(c,x,y,x+dir*39,y-17,col)
          text(c,dir>0?'ON':'OFF',x+dir*43,y-18,13,col,dir>0?'left':'right',true)
       }
    }
 }
}
function loop(now){
 if(!hub.visible()){lastScene=now;return}
 if(tour===-1){
   const next=hub.time()
   if(next!==t){t=next;clock();if(mode!=='Atlas')mark(mode==='Tissue'&&val('paint')!=='type')}
 }
 let dt=Math.min(110,now-lastScene||16);lastScene=now
 if(tour>=0&&!hold){
    if(!recalc||mode==='Eye')tourT+=dt
    if(tourT>story[tour][1])chapter(tour+1)
    if(tour>=0){t=Math.min(1200,1200*tourT/story[tour][1]);eyeTime=tourT;hub.tourTime(t);clock();mark()}
 }else if(tour<0){
    if(running&&trial&&!recalc){
      t=(t+dt*num('rate'))%1200;clock();if(mode!=='Atlas')mark(mode==='Tissue'&&val('paint')!=='type')
    }
    if(mode==='Atlas'&&region?.animation)mark()
    if(mode==='Eye'&&eyeTime<8600&&!eyePsf){eyeTime+=dt;mark()}
    if(spin&&mode==='Tissue'){Gl.yaw+=dt*.00024;mark(true)}
 }
 if(repaint&&now-renderedAt>15&&canPaint(mode==='Atlas'?region?.r.getContext():mode==='Tissue'&&needsGl?Gl.gl:null)){
    render();renderedAt=now
    if(tab===2&&trial)updateProbe()
 }

}
function start(){
 const d=hub.mesh
 arc=hub.arc;graph=hub.graph;edgeNo=new Map(graph.edges.map((v,i)=>[v,i]));C=graph.cells;n=C.length
 ids=C.map(c=>c.id);retina=ids.filter(i=>isPR(C[i]))
 gcs=ids.filter(i=>/^(on|off)(G|P)$/.test(kind(i))).sort((a,b)=>Number(kind(b).startsWith('on'))-Number(kind(a).startsWith('on'))||C[a].x-C[b].x)
 ins=C.map(()=>[]);outs=C.map(()=>[]);paths={}
 for(let e of graph.edges){ins[e.post].push(e);outs[e.pre].push(e)}
 for(let i of retina)if(kind(i)==='cone'){
    const get=(k,z)=>outs[k].find(e=>kind(e.post)===z).post
    let a=get(i,'onB'),b=get(i,'offB');paths[i]=[i,a,get(a,'onG'),b,get(b,'offG')]
 }
 Gl=new Tissue($('tissue'),d,C)
 initControls();initRegion();calipers();pointerControl()
 select(366);$('paint').value='activity';view('Tissue');clock();$('loading').hidden=true
 new ResizeObserver(()=>{
   let r=stage.getBoundingClientRect()
   if(Math.round(r.width)!==W||Math.round(r.height)!==H)resize()
 }).observe(stage)
 document.fonts.ready.then(()=>{wave();if(tour>=0)resize();else mark()})

}
function rodPath(i){
 if(i===641)return [641,7097,7553,5232,5233]
 const vec=[i]
 for(const type of ['rodB','aii','onB','onG']){
   let e=outs[vec.at(-1)].find(row=>kind(row.post)===type)
   if(!e)return [641,7097,7553,5232,5233]
   vec.push(e.post)
 }
 return vec
}
function compareImage(){
 let a=m,k=Math.round(t/4),tall=W<640
 let maxW=tall?W*.46:(W-68)/3,maxH=tall?(GH-170)*.48:GH-175
 let s=Math.max(.08,Math.min(maxW/270,maxH/160)),w=s*270,h=s*160
 let pad=(W-3*w)/4,y=(GH-h)/2+15,can=hub.image()
 centerPick=[];mapPos=null
 for(let j=0;j<3;j++){
   let X=tall?(j===0?(W-w)/2:W*(j===1?.25:.75)-w/2):pad+j*(w+pad)
   let Y=tall?(j===0?99:99+h+44):y
   a.fillStyle='#0a1820';a.fillRect(X,Y,w,h)
   a.strokeStyle='#3d5b60';a.lineWidth=1;a.strokeRect(X-.5,Y-.5,w+1,h+1)
   text(a,['Object','Retinal mosaic','ON ganglion'][j],X+w/2,Y-21,tall?12:15,j===2?blue:white,'center')
   if(!j){a.drawImage(can,X,Y,w,h);continue}
   for(let i of j===1?retina:gcs){
      if(j===2&&kind(i)!=='onG')continue
      let id=j===1?i:C[i].parentCone,o=C[id],px=X+(135+(j===1?-o.x:o.x))*s,py=Y+(80+(j===1?-o.y:o.y))*s
      if(j===1){
        let l=trial.light[k*n+id]
        a.globalAlpha=clamp(.50+.73*l,.075,1)
        disk(a,px,py,o.innerD*s*.5,spectrum[o.subtype||'rod']);a.globalAlpha=1
      }else{
        let sum=trial.spikes[i].reduce((v,time)=>v+Number(PathLab.visible(settings,time)&&time<=t),0)
        a.globalAlpha=Math.min(1,.12+Math.sqrt(sum/34))
        disk(a,px,py,Math.max(.8,2.9*s),blue);a.globalAlpha=1
      }
      if(selected===i)disk(a,px,py,Math.max(3,4.4*s),white,true,1)
      centerPick.push([px,py,i])
   }
 }
 if(!tall){
   text(a,'Upright input',pad+w*.5,y+h+25,12,muted,'center',true)
   text(a,'3,768 samples',W/2,y+h+25,12,muted,'center',true)
   text(a,'641 ON cells',W-pad-w*.5,y+h+25,12,muted,'center',true)
 }
}
function diagram(){
 const c=m,i=selected,small=W<600,pad=small?9:28,gap=small?10:70,w=(W-2*pad-2*gap)/3
 const center=W/2,H0=GH-103,y0=83,mid=y0+H0*.49
 const left=ins[i].map(e=>[e.pre,e]),right=outs[i].map(e=>[e.post,e])
 const short={cone:'Cone',rod:'Rod',rodB:'Rod BC',aii:'AII',onB:'ON BC',offB:'OFF BC',onA:'ON AC',offA:'OFF AC',onP:'ON P',offP:'OFF P',onG:'ON RGC',offG:'OFF RGC',horizontal:'H1-like',muller:'Müller',rpe:'RPE'}
 centerPick=[];graphPoints=[];mapPos=null
 function node(j,x,y,h){
   let t=kind(j),th=h>31
   c.fillStyle=i===j?'#213c43':'#10272f'
   c.fillRect(x,y-h/2,w,h)
   c.fillStyle=palette[t];c.fillRect(x,y-h/2,3,h)
   let txt=(w>192?name(j):short[t])+'  '+j
   if(h>13)text(c,txt,x+8,y-(h>40?8:0),Math.min(h*.69,small?10:13),white)
   if(h>40)text(c,fmt(volt(j),2)+' mV',x+8,y+12,11,muted,'left',true)
   if(h<=13){c.fillStyle=palette[t];c.globalAlpha=.42;c.fillRect(x,y-h/2,w,h);c.globalAlpha=1}
   graphPoints.push([x,y-h/2,w,h,j])
 }
 for(let side of [0,1]){
    let arr=side?right:left,L=arr.length,x=side?W-pad-w:pad
    let stride=Math.min(69,(H0-25)/Math.max(1,L)),h=Math.max(3,stride-4)
    text(c,(side?'Outputs':'Inputs')+' · '+L,x+w*.5,74,small?11:14,muted,'center')
    for(let a=0;a<L;a++){
      let [j,e]=arr[a],y=mid+(a-(L-1)*.5)*stride
      const reverse=['horizontal','onA','offA'].includes(kind(e.pre))||(isPR(C[e.pre])&&['onB','rodB'].includes(kind(e.post)))||(kind(e.pre)==='aii'&&kind(e.post)==='offB')
      const gapJ=kind(e.pre)==='aii'&&kind(e.post)==='onB'
      const xx=side?x:x+w,yy=side?center+w*.5:center-w*.5,half=(yy+xx)*.5
      c.strokeStyle=gapJ?blue:reverse?rose:green;c.lineWidth=gapJ?2:1.15
      c.beginPath();c.moveTo(xx,y);c.bezierCurveTo(half,y,half,mid,yy,mid);c.stroke()
      node(j,x,y,h)
      if(gapJ&&w>135)text(c,'↔',x+w-19,y,18,blue,'center')
    }
 }
 node(i,center-w/2,mid,66)
 if(useBody(i))text(c,'Support cell · no synaptic rows',center,mid+63,14,muted,'center')
}
const lamina=[
 [0,11.1,'NFL','Nerve fibers'],[11.1,67.8,'GCL','Ganglion cells'],[67.8,103,'IPL','Inner plexiform'],
 [103,162.1,'INL','Inner nuclear'],[162.1,175,'OPL','Outer plexiform'],[175,229.5,'HFL','Henle fibers'],
 [229.5,262.3,'ONL','Outer nuclear'],[262.3,286.5,'IS','Inner segments'],[286.5,314.6,'OS','Outer segments'],[314.6,329.3,'RPE','Pigment epithelium']
]
function calipers(){
 $('pin').onclick=()=>{
   anchor=anchor<0?selected:-1
   if(mode!=='Tissue')view('Tissue')
   if(anchor>=0&&!Gl.ids.includes(anchor))extent('links')
   measureReadout();filter()
 }
 $('distance').onclick=()=>{
    anchor=cone;select(paths[cone][1]);extent('path');measureReadout();$('rail').scrollTop=$('caliper').offsetTop-$('cells').offsetTop-90
 }
 for(let [a,b,key,label] of lamina){
   let row=document.createElement('button')
   row.innerHTML='<span>'+key+' · '+label+'</span><span>'+fmt(b-a)+' µm</span>'
   row.onclick=()=>{
     if(mode!=='Tissue')view('Tissue')
     if(!['full','slab'].includes(val('extent')))$('extent').value='slab'
     if(key==='NFL'){$('glia').checked=true}
     let x=a>=229.5?0:a>=175?143:a<103?310:280
     depthOn=false;Gl.frame([x,0,(a+b)/2],key==='HFL'?350:150,Math.max(66,(b-a)*1.65),0,0);filter()
   }
   $('depthTable').appendChild(row)
 }
}
function layerOverlay(a,p){
 const x=Math.max(8,p([-313,0,0])[0]),x2=p([469,0,0])[0]
 let z0=p([0,0,0])[1],z1=p([0,0,329.3])[1],gap=Math.min(18,(GH-100)/10)
 let ty=lamina.map(([lo,hi])=>p([0,0,(lo+hi)/2])[1])
 for(let j=1;j<ty.length;j++)ty[j]=Math.max(ty[j],ty[j-1]+gap)
 if(ty[9]>GH-58)ty=ty.map(y=>y-(ty[9]-GH+58))
 for(let j=0;j<lamina.length;j++){
    let [lo,hi,short,name]=lamina[j],y=p([0,0,(lo+hi)/2])[1],top=p([0,0,lo])[1]
    const lw=isSmall?28:Math.min(118,Gl.scale*157/dpr),color=j%2?white:muted
    line(a,x+lw+3,ty[j],x+lw+15,y,color,.55)
    line(a,x+lw+15,y,x+lw+25,y,color,1.15)
    text(a,short,x,ty[j],isSmall?10:12,color,'left',true)
    if(!isSmall)text(a,fmt(hi-lo),x+lw-4,ty[j],11,color,'right',true)
    line(a,x+lw+13,top,x2,top,'#b6dbd752',.7)
 }
 line(a,x+46,z1,x2,z1,'#b6dbd752',.8)
 if(!isSmall)text(a,'µm',x,z0-17,12,muted,'left',true)
}
function measureReadout(){
 let holder=$('caliper');$('pin').textContent=anchor<0?'Pin soma':'Unpin #'+anchor
 if(anchor<0){holder.innerHTML='';return}
 if(anchor===selected){holder.innerHTML='<p>Select a partner, tap a cell or enter a second ID to compare the two soma centers.</p>';return}
 let a=cellXYZ(C[anchor]),b=cellXYZ(C[selected]),ds=b.map((x,i)=>x-a[i])
 let rows=[['3D separation',fmt(Math.hypot(...ds),2)+' µm'],['ΔX, ΔY, ΔZ',ds.map(v=>fmt(v)).join(', ')]]
 let e=outs[anchor].find(e=>e.post===selected)||ins[anchor].find(e=>e.pre===selected)
 if(e){
    let k=edgeNo.get(e)*4
    rows.push(['Contact '+e.pre+' → '+e.post,[e.x,e.y,e.z].map(v=>fmt(v)).join(', ')],['#'+e.pre+' path',fmt(arc[k],2)+' µm'],['#'+e.post+' path',fmt(arc[k+1],2)+' µm'])
    if(arc[k+2]||arc[k+3])rows.push(['Terminal offset',fmt(arc[k+2]+arc[k+3],2)+' µm'])
 }
 holder.innerHTML='<h3>#'+anchor+' to #'+selected+'</h3>'+table(rows)+'<p>'+(e?'Path lengths follow the two cell centerlines to their contact anchors. Coordinates and offsets are in µm.':'No direct contact in this graph. Separation is measured between the soma centers.')+'</p>'
}
function measureLine(c,p){
 let A=cellXYZ(C[anchor]),B=cellXYZ(C[selected]),a=p(A),b=p(B),l=Math.hypot(...A.map((x,i)=>x-B[i]))
 c.save();c.setLineDash([6,5]);line(c,a[0],a[1],b[0],b[1],white,1.5);c.restore()
 disk(c,a[0],a[1],6,orange,true,2)
 let x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
 c.fillStyle='#09171eea';c.fillRect(x-58,y-14,116,27);text(c,fmt(l,2)+' µm',x,y,13,white,'center',true)
}
function regionInfo(){
 const mesh=atlas.meshes[region.layer],hi=region.max
 let rows=[['Source sites',mesh.points.length],['Grid surface R',fmt(mesh.radius_mm,4)+' mm'],['Grid maximum',commas(Math.round(hi))+' / mm²']]
 if(region.sample>=0){
   let [a,b,d]=mesh.points[region.sample]
   rows.push(['Sample '+(region.sample+1),commas(Math.round(d))+' / mm²'],['Arc from fovea',fmt(a*Math.PI*mesh.radius_mm/180,3)+' mm'],['Latitude from pole',a+'°'],['Longitude',b+'°'])
 }
 $('sampleInfo').innerHTML=table(rows)+'<p><a target="_blank" rel="noopener" href="'+mesh.url+'">Published composite grid ↗</a></p>'
}
function initRegion(){
 $('population').onchange=e=>{if(!region)return;region.setLayer(val('population'));regionInfo();stamp();mark()}
 $('macro').onclick=()=>{region?.zoomTo(false);mark()}
 $('micro').onclick=()=>{region?.zoomTo(true);mark()}
 $('enter').onclick=()=>{Gl.reset();$('extent').value='slab';view('Tissue')}
 $('markers').onchange=()=>{if(region){region.sample=-1;regionInfo();mark()}}
}
function drawRegion(){
 const reg=region,c=u,t=reg.s,near=reg.shift>.65,p=(x,y=0)=>reg.project(reg.point(x,y)),center=p(1),fov=p(0)
 const [x,y]=center
 if($('markers').checked){
    reg.group.userData.sites.forEach((pt,i)=>{
      let [a,b]=reg.project(pt)
      disk(c,a,b,i===reg.sample?6:2.1,i===reg.sample?'#fff':'#faf8debc')
      if(i===reg.sample)disk(c,a,b,10,'#fcce7d',true,1.6)
    })
 }
 let aa=[p(.865,-.08),p(.865,.08),p(1.135,.08),p(1.135,-.08)]
 c.save()
 for(let [col,l] of [['#061416',3.7],[white,1.7]]){
    c.beginPath();aa.forEach(([a,b])=>c.lineTo(a,b));c.closePath();c.lineWidth=l;c.strokeStyle=col;c.stroke()
 }
 disk(c,fov[0],fov[1],near?5:3,blue);disk(c,fov[0],fov[1],near?9:5,'#0a3045',true,1.6)
 if(near){
    if(fov[0]>0&&fov[0]<W-20){
      let ly=fov[1]+Math.min(100,t*.21);line(c,...fov,fov[0],ly,blue)
      c.fillStyle='#09171eda';c.fillRect(fov[0]-30,ly+2,60,24);text(c,'Fovea',fov[0],ly+14,12,white,'center',true)
    }
    if(x>20&&x<W-20){
      const ay=y+Math.min(120,.12*t+29)
      line(c,x,aa[0][1],x,ay,white)
      c.fillStyle='#09171eda';c.fillRect(x-55,ay+5,110,25);text(c,'270 × 160 µm',x,ay+18,12,white,'center',true)
    }
 }else{
    if(x>18&&x<W-18&&y>40&&y<H-55){
      const dx=x>W*.55?-1:1,X=clamp(x+45*dx,64,W-64)
      disk(c,x,y,Math.max(6,t*.2),white,true,1.6)
      line(c,x,y-7,X,y-44,white,1.4)
      c.fillStyle='#09171ed9';c.fillRect(X-53,y-71,106,25)
      text(c,'Segment',X,y-58,13,white,'center',true)
    }
 }
 let x0=isSmall?16:26,y0=H-38,w=isSmall?156:247,r=c.createLinearGradient(x0,y0,x0+w,y0)
 reg.pal.forEach((col,i)=>r.addColorStop(i/6,col))
 if(near){c.fillStyle='#09171ed1';c.fillRect(0,y0-10,x0+w+10,48);c.fillRect(W-169,y0-31,169,69)}
 c.fillStyle=r;c.fillRect(x0,y0,w,6)
 text(c,'0',x0,y0+19,11,muted,'left',true)
 text(c,commas(Math.round(reg.max))+' / mm²',x0+w,y0+19,11,muted,'right',true)
 const su=t>100?.5:t>39?2:5
 line(c,W-28-su*t,y0+4,W-28,y0+4,white,2)
 text(c,su+' mm',W-28,y0-12,11,white,'right',true)
 c.restore()
}

// The study datasets are deliberately separate from the simulated ID space.
let repository,activeStudy=0,tracing,displayReady,zoomArchive=1,yawArchive=0,pitchArchive=0,livePointer
const humanFile=$('observations'),sheet=$('studyCanvas'),dc=sheet.getContext('2d',{willReadFrequently:true})
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function option(v,label){return '<option value="'+esc(v)+'">'+esc(label)+'</option>'}
async function openStudies(){
 if(tour>=0){hold=true;$('hold').textContent='Resume'}
 running=false;clock()
 humanFile.showModal();humanFile.scrollTop=0
 if(!displayReady)displayReady=decompress('studyData')
 repository=await displayReady
 study(0)
}
function pageDetail(q){$('studyText').innerHTML=q}
function article(doi){return '<a href="https://doi.org/'+esc(doi)+'" target="_blank" rel="noopener">'+esc(doi)+' ↗</a>'}
function prep(){
 let rect=sheet.getBoundingClientRect(),w=Math.round(rect.width),h=Math.round(rect.height)
 const ratio=Math.min(2,Math.max(1,devicePixelRatio))
 if(sheet.width!==Math.round(w*ratio))sheet.width=Math.round(w*ratio)
 if(sheet.height!==Math.round(h*ratio))sheet.height=Math.round(h*ratio)
 dc.setTransform(ratio,0,0,ratio,0,0)
 dc.fillStyle=bg;dc.fillRect(0,0,w,h);return [w,h]
}
function study(k){
 activeStudy=k
 Array.from($('studyTabs').children).forEach((e,i)=>e.classList.toggle('sel',k===i))
 let x=$('studyOptions')
 $('pairRecords').textContent='';sheet.hidden=k===1
 if(!k){
   x.innerHTML='<label>NeuroMorpho.Org cell<select id="humanID">'+Object.entries(repository.index).map(([id,d])=>option(id,id+'  ·  '+(d.subtype||d.type))).join('')+'</select></label><div class="row"><button id="resetTrace">Fit</button><button id="turnTrace">Side</button><button id="swcDownload">Save SWC</button></div><label><input type="checkbox" id="plaques" checked>Cx36 markers where available</label>'
   $('humanID').value='NMO_110412'
   $('humanID').onchange=loadTrace
   $('resetTrace').onclick=()=>{zoomArchive=1;yawArchive=pitchArchive=0;tracePicture()}
   $('turnTrace').onclick=()=>{pitchArchive=Math.PI*.5;tracePicture()}
   $('plaques').onchange=tracePicture
   $('swcDownload').onclick=()=>{
     const id=val('humanID'),bytes=Uint8Array.from(atob(repository.files[id]),a=>a.charCodeAt(0))
     download(id+'.swc',bytes,'text/plain')
   }
   loadTrace()
 }else if(k===1){
   x.innerHTML='<label>Electron microscopy series<select id="studyVolume"><option value="wiring">HFseg1 • cone inputs</option><option value="bistratified">V1–V3 • color circuits</option></select></label><label>Study cell<select id="emID"></select></label>'
   $('studyVolume').onchange=setPairs;setPairs()
 }else{
   const q=repository.recordings
   const options=q.units.map(c=>option(c.id,'Unit '+c.id+'  ·  Ch '+c.channel)).join('')
   x.innerHTML='<label>Recorded unit A<select id="unitA">'+options+'</select></label><label>Recorded unit B<select id="unitB">'+options+'</select></label>'
   $('unitA').value='0065';$('unitB').value='0027'
   $('unitA').onchange=$('unitB').onchange=showRecorded
   showRecorded()
 }
}
function loadTrace(){
 let id=val('humanID'),a=repository.index[id],caption=repository.somas[id],pts=repository.markers[id]||[]
 let arr=atob(repository.files[id]).split(/[\r\n]+/).map(s=>s.trim()).filter(s=>s&&s[0]!=='#').map(q=>q.split(/\s+/).map(Number))
 const dict=new Map(arr.map((r,i)=>[r[0],i]))
 let center=a.xyzMin.map((x,j)=>(x+a.xyzMax[j])*.5)
 let xyz=arr.map(q=>[q[2],q[3],q[4]]),span=Math.max(1,...xyz.map(q=>Math.hypot(...q.map((v,i)=>v-center[i]))))*2
 let parent=Int32Array.from(arr,v=>dict.get(v[6])??-1)
 tracing={arr,xyz,parent,center,span,a,caption,pts}
 pitchArchive=yawArchive=0;zoomArchive=1
 let example=repository.samples[id]
 const entries=[['Archive',esc(a.archive)],['Type',esc(a.type)],['Samples',commas(a.nodes)],['XYZ span, µm',a.xyzMin.map((v,i)=>fmt(a.xyzMax[i]-v)).join(' × ')],['Dendrite path sum',fmt(a.dendriteLengthUm)+' µm'],['Branch points',a.branchPoints],['Tips',a.tips],['Cx36 markers',pts.length||'—']]
 pageDetail('<h3>'+esc(id)+'</h3>'+table(entries)+'<p>Drag to rotate. Scroll to zoom. Gold marks the soma or its registered contours. Blue shows dendrites and coral shows axons. Small radii are widened for visibility.</p><p>'+esc(a.integrity)+'. '+esc(a.diameterNote)+'</p>'+(example?'<p>The model uses transformed branches from this tracing in '+example.count+' cells.</p><button id="showDerivative">View derived #'+example.id+'</button>':'')+'<p>'+esc(a.attribution.replace(' See METHODS.md for citations.',''))+' Tecuatl et al., 2024. '+article('10.1096/fba.2024-00048')+' · Source study '+' '+article(a.study)+' · <a target="_blank" rel="noopener" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.</p>')
 if(example)$('showDerivative').onclick=()=>{humanFile.close();if(tour>=0)endTour();select(example.id);extent('single')}
 $('studyFoot').textContent=pts.length?'Purple marks registered Cx36 immunolabels. A marker alone cannot identify a coupled partner or conductance.':'Axes follow the standardized source file. Archive completeness varies. A soma-only record is displayed without invented branches.'
 tracePicture()
}
function tracePicture(){
 let [w,h]=prep()
 const {parent,arr,xyz,center,span,a,caption,pts}=tracing
 const s=Math.min(w-38,h-67)*zoomArchive/span
 let {sin,cos}=Math,A=cos(yawArchive),B=sin(yawArchive),C=cos(pitchArchive),D=sin(pitchArchive)
 function p(pt){
    const x=pt[0]-center[0],y=pt[1]-center[1],z=pt[2]-center[2]
    const Z=-B*x+A*z
    return [w*.5+(x*A+z*B)*s,h*.5-(C*y-Z*D)*s,D*y+C*Z]
 }
 const q=xyz.map(p),order=Array.from(arr.keys()).sort((i,j)=>q[i][2]-q[j][2])
 dc.lineCap='round'
 for(let i of order){
   if(parent[i]<0||arr[i][1]===1)continue
   let b=q[parent[i]],v=q[i],r=Math.max(.84,s*arr[i][5]*2)
   dc.globalAlpha=clamp(.77+v[2]/span*.6,.44,1)
   line(dc,b[0],b[1],v[0],v[1],arr[i][1]===2?rose:blue,r)
 }
 dc.globalAlpha=1
 if(caption?.length){
   for(let contour of caption){
       dc.beginPath();for(let v of contour){let a=p(v);dc.lineTo(a[0],a[1])}dc.closePath()
       dc.fillStyle='#efb16436';dc.fill();dc.strokeStyle='#fbc77ca6';dc.lineWidth=.75;dc.stroke()
   }
 }else for(let i=0;i<arr.length;i++)if(arr[i][1]===1)disk(dc,...q[i].slice(0,2),Math.max(1.3,arr[i][5]*s),orange)
 if($('plaques').checked)for(let a of pts)disk(dc,...p(a).slice(0,2),1.6,'#eb9aff')
 scaleBar(dc,s,w-118,h-19)
 text(dc,a.id,13,18,12,white,'left',true)
 text(dc,commas(arr.length)+' samples',13,h-20,11,muted,'left',true)
}
function setPairs(){
 let q=repository[val('studyVolume')]
 $('emID').innerHTML=q.nodes.map(a=>option(a.id,a.id+' · '+a.label)).join('')
 $('emID').onchange=showPairs;showPairs()
}
function showPairs(){
 let q=repository[val('studyVolume')],id=val('emID'),nn=new Map(q.nodes.map(n=>[n.id,n])),node=nn.get(id)
 let neighbors=q.edges.filter(e=>e.from===id||e.to===id)
 let rows=neighbors.map(e=>{
   let j=e.from===id?e.to:e.from
   return '<button data-em="'+esc(j)+'"><b>'+esc(e.from)+' → '+esc(e.to)+'</b><span>'+esc(nn.get(j)?.label)+'</span><span>'+(e.count==null?'Pair reported':e.count+(e.count===1?' ribbon':' ribbons'))+'</span><span>'+esc(e.ref)+'</span></button>'
 })
 $('pairRecords').innerHTML='<h3>'+esc(node.label)+'</h3><p>Choose any row to follow its partner. “Pair reported” means the ribbon count is unknown.</p>'+rows.join('')
 for(let a of $('pairRecords').querySelectorAll('button'))a.onclick=()=>{$('emID').value=a.dataset.em;showPairs();$('pairRecords').scrollTop=0}
 let entries=[['Source ID',esc(id)],['Type',esc(node.type)],['Layer',esc(node.layer)],['Listed pair rows',neighbors.length]]
 if(node.ribbons!=null)entries.push(['Ribbons at this cone',node.ribbons])
 let counted=neighbors.filter(e=>e.contacts).map(e=>'<p><b>'+esc(e.from)+' → '+esc(e.to)+'</b> · '+e.contacts+' contacts, '+esc(e.contactsRef)+'. '+esc(e.contactBasis)+'</p>').join('')
 pageDetail(table(entries)+counted+'<p>'+esc(q.note)+'</p><p>'+esc(q.source)+' '+article(q.doi)+'</p>')
 $('studyFoot').textContent='178 pair records across two studies. Labels live in separate datasets. These connections were never assigned to the modeled cells.'
}
function showRecorded(){
 let a=repository.recordings,[w,h]=prep(),units=['unitA','unitB'].map(k=>a.units.find(u=>u.id===val(k)))
 const x=20,W=w-40,H=(h-94)/2,rx=t=>x+t*W/10000
 for(let v of a.events){
    let X=rx(v.startMs),l=rx(v.endMs)-X
    dc.fillStyle=v.gray===0?'#02070c':v.gray===255?'#fffae5':'#779095'
    dc.fillRect(X,14,l,24);text(dc,v.gray===0?'Dark':v.gray===255?'Light':'Gray',X+l/2,26,11,v.gray===0?white:bg,'center')
 }

 const peak=10*Math.ceil(Math.max(5,...units.flatMap(q=>q.rates.map((v,i)=>v+q.sem[i])))/10)
 let info=[]
 for(let [index,q] of units.entries()){
   let y=65+index*(H+12),col=index?orange:blue,span=H-23
   text(dc,'Unit '+q.id+'  /  24 trials',x,y-11,11,col,'left',true)
   text(dc,peak+' Hz',w-x,y-11,11,col,'right',true)
   dc.fillStyle='#102931';dc.fillRect(x,y,W,span)
   for(let event of a.events)line(dc,rx(event.startMs),y,rx(event.startMs),y+span,'#516873')
   const Y=v=>y+span*(1-Math.max(0,v)/peak),X=i=>rx(25+50*i)
   dc.fillStyle=col;dc.globalAlpha=.25;dc.beginPath()
   for(let i=0;i<200;i++)dc.lineTo(X(i),Y(q.rates[i]+q.sem[i]))
   for(let i=199;i>=0;i--)dc.lineTo(X(i),Y(q.rates[i]-q.sem[i]))
   dc.fill();dc.globalAlpha=1
   dc.beginPath();dc.strokeStyle=col;dc.lineWidth=1.7
   for(let i=0;i<200;i++)dc.lineTo(X(i),Y(q.rates[i]))
   dc.stroke()
   let z=q.transitionsHz[0]
   info.push(['Unit '+q.id+' · before',fmt(z.before400ms,2)+' Hz'],['After dark onset',fmt(z.after400ms,2)+' Hz'],['Intervals ≤1.5 ms',q.isiLe1_5Ms])
 }
 for(let j=0;j<=10;j+=2)text(dc,j+' s',rx(j*1000),h-17,10,muted,j===0?'left':j===10?'right':'center',true)
 pageDetail('<h3>Recorded firing rates</h3>'+table(info)+'<p>Lines show the mean firing rate in 50 ms bins, shaded by one standard error across 24 trials. Both axes start at zero. The table averages 400 ms before and after the first dark step, aligned separately to each trial. Vertical guides use median event times.</p><p>Mid-peripheral human retina, ex vivo. These units lack matching morphology. Short interspike intervals may indicate imperfect unit isolation.</p><p>Reinhard &amp; Münch, 2021. '+article(a.doi)+' · <a target="_blank" rel="noopener" href="'+esc(a.url)+'">HumRet</a></p><p>'+esc(a.terms)+'</p>')
 $('studyFoot').textContent='Session 20120224 · 30 sorted units · 24 trials each · 102,750 spikes. Independent recording summaries on a 10 s clock.'
}
let busyPaint=false
function requestPaint(){
 if(busyPaint)return
 busyPaint=true
 requestAnimationFrame(()=>{busyPaint=false;if(humanFile.open&&!activeStudy)tracePicture()})
}
function hookStudies(){
 $('openData').onclick=openStudies;$('hideData').onclick=()=>humanFile.close()
 Array.from($('studyTabs').children).forEach((b,i)=>b.onclick=()=>study(i))
 sheet.onpointerdown=e=>{if(activeStudy)return;sheet.setPointerCapture(e.pointerId);livePointer=[e.clientX,e.clientY]}
 sheet.onpointermove=e=>{if(activeStudy||!livePointer)return;yawArchive+=(e.clientX-livePointer[0])*.009;pitchArchive+=(e.clientY-livePointer[1])*.009;livePointer=[e.clientX,e.clientY];requestPaint()}
 sheet.onpointerup=sheet.onpointercancel=()=>{livePointer=null}
 sheet.onwheel=e=>{if(!activeStudy){e.preventDefault();zoomArchive=clamp(zoomArchive*Math.exp(-.0015*e.deltaY),.5,14);requestPaint()}}
 window.addEventListener('resize',()=>{if(humanFile.open&&repository){if(activeStudy===0)tracePicture();if(activeStudy===2)showRecorded()}})
}
hookStudies()


start()
return {
  configure,receive,select,view,openStudies,loop,resize,extent,requestProbe,setPanel,
  get mode(){return mode},get selected(){return selected}, get trace(){return trace},
  get probe(){return probe}, get profile(){return profile}, get camera(){return Gl},
  get extentName(){return val('extent')},get color(){return val('paint')},
  get touring(){return tour>=0},get blocked(){return $('guide').open||humanFile.open},
  paint(col){$('paint').value=col;legend();mark(true)},
  tour(){if(tour>=0)endTour();else startTour()},
  guide(){ $('info').click() },
  focus(){ $('zoomIn').click() },
  mark(){mark(true)}, solve,
  typeOfCell(i){return name(i)},
  pinCell(){ $('pin').click() },
  layer(){depthOn=true;spin=false;Gl.frame([91,0,165],856,445,0,0);mark(true)}
}
}
