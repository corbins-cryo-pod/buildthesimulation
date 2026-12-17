import {Tissue} from './common/tissue.js'
import {names as classes,palette} from './common/constants.js'
import './common/ray.js'
import './common/cortex.js'
export function createPathways(root,hub){
 const {PathLab,V1Map,RelayRay,VisionPhys}=globalThis
const $=id=>root.getElementById(id),P=PathLab,V=V1Map,O=RelayRay
const val=k=>$(k).value,fix=(x,n=2)=>Number.isFinite(x)?x.toFixed(n):'—',fmt=x=>x.toLocaleString('en-US'),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),xy=(x,y,k=2)=>fix(x,k)+', '+fix(y,k)
const tab=(a,heads)=>'<table>'+(heads?'<thead><tr>'+heads.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead>':'')+'<tbody>'+a.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>'
const p=s=>'<p>'+s+'</p>',note=s=>'<div class="note">'+s+'</div>',h=(s,t)=>'<small>'+s+'</small><h3>'+t+'</h3>'
const btn=(s,k,main=false)=>'<button data-do="'+k+'" class="'+(main?'primary':'')+'">'+s+'</button>'
const $chart=$('chart'),ctx=$chart.getContext('2d',{willReadFrequently:true}),$layer=$('cells')
const titles=['Image map','Optics','3D cells','Signals','Axons','LGN & V1','Test a feature','Scan & decode']
const head=['From the letter to two spike maps','A ray through the left eye','The route through retinal tissue','From light to voltage to spikes','Where the axons leave the cut','Two neurons carry the signal onward','Which axons change their response?','Response field of one axon']
const sub=['VISUAL FIELD  /  LEFT EYE','PUPIL RAYS  /  SCHEMATIC EYE','SIMULATED MORPHOLOGY  /  µm','NETWORK SOLVER  /  1.2 s','INTRARETINAL AXONS  /  x = −132 µm','ANATOMICAL ROUTE  /  POPULATION ESTIMATE','PAIRED TRIALS  /  FULL NETWORK','FIXED BENCHMARK  /  432 REVERSALS']
const desc=[
 '<b>Select any position</b> to find a nearby receptor. The view rotates 180° on the retinal surface. ON and OFF maps show cumulative midget spikes at their input cones, aligned with the original object.',
 'The bright dot traverses the optical path in slow motion. The gold ray samples the chosen pupil position. Other rays can land near different receptors. The neural calculation integrates a diffraction point spread over each aperture.',
 '<b>Drag to rotate.</b> Shift-drag or use two fingers to pan. Scroll or pinch to zoom. The oblique Henle fiber carries a graded signal sideways. Ganglion axons end at the left edge of this cut.',
 'The input changes at 120 ms and returns to baseline at 880 ms. Voltage is sampled every 4 ms. Spike times come from threshold crossings between integration steps. The release signal is relative.',
 'Top panels use image coordinates. The long strip plots actual modeled axon tips in the retinal nerve fiber layer. Vertical spacing is expanded. Click a tip or raster row to select its axon.',
 'Gold follows an uncrossed ganglion axon to the left lateral geniculate nucleus (LGN). Aqua follows a new relay neuron into primary visual cortex (V1). The moving dots illustrate sequence only.',
 'Change one input, keep everything else fixed and rerun all 8,701 neurons. Each dot represents a ganglion cell at the visual position of its direct cone inputs. The test measures a conditional effect.',
 'Each square is a separate 8 µm radius spot trial, bright then dark. Select a square to see its spike train. These stored trials use the reference optics. The main clock and settings apply only to live trials.']
let scan,smallScan,wideScan,wide=false,decodeView=false,condition='identity',spot=0,testIndex=0;
let graph,z,C,n,A,T,raw,geoPromise,sourcepic,wp,worker,job=0,settings={...P.defaults},cfg,trial,trace,diff,query=0,busy=false,testing=false,photo,baseline
let id=366,gid=5233,path=[366,5232,5233],ray,foot,coords={},cortex={},inputTag,opticKey='',speed=1,channel='on',view=0,time=440,playing=false,currentTab=0,mode3='path',pickMode='cone',elapsed=0,pupil=[0,0],brainMap=false
let W,H,dpr,redraw=true,dirty=true,pickzones=[],drag,glReady=false,cutMode='mask',maskRadius=8,cutSaved=null,showDist=false,last=0,phase=0,paused=false,animate=true
let filter='all',zoomTip=false,zoomPulse=false,scoreValue=0,tipOrder=[],cutOrder=[],spin=false
const key=i=>C[i].type,short=i=>classes[key(i)].replace(' ganglion',''),on=i=>key(i).startsWith('on'),midget=i=>key(i).endsWith('G')
const active=()=>z.G.filter(i=>trial.spikes[i].length).length,nowF=()=>Math.round(time/4),read=(series,i,k=nowF())=>trial[series][k*n+i],spk=i=>trial.spikes[i],delay=i=>P.latency(A[i],speed)
const isRod=()=>key(id)==='rod',outID=l=>l.route.at(-1),routeText=a=>a.map(i=>'#'+i).join(' → '),subpop=()=>z.G.filter(i=>filter==='all'||key(i)===filter)
const exposure=()=>cfg.implant?[cfg.implant.at,cfg.implant.stop]:P.windowFor(cfg)
// Include delayed events after the passive tail for pulse trials. The optical
// maps accumulate only during this window's exposure, matching the mosaic.
function responseWindow(){
 const [start,stop]=exposure()
 return [start,Math.min(cfg.implant?Infinity:stop,time+1e-6)]
}
function shiftCells(){
 const via=cfg.implant.pathway
 return path.filter(i=>P.rgc(C[i])?via!=='network':via!=='direct'&&['onB','offB','rodB'].includes(key(i)))
}
function text(s){$('state').textContent=s}
function fatal(e){console.error(e);$('pending').hidden=true;text('Unable to load. '+e.message);dialog('Unable to finish','<p></p>');$('content').firstElementChild.textContent=e.message||String(e)}
function download(name,data,type='text/csv'){
 let a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}

function receive(d){
 if(d.job!==job)return
 if(d.error){testing=busy=false;text(d.error);return}
 if(d.data){
   trial=d.data;busy=false;cfg=settings;trace=null
   scoreValue=P.score(z,cfg,trial)
   if(!d.traces?.[id]&&d.trace?.id!==id)hub.post({task:'read',job,id})
   $('pending').hidden=true
   refreshGeometry()
   if(hub.visible())sync()
 }
 if(d.trace&&d.trace.id===id){
   trace=d.trace
   if(hub.visible()){showFacts();redraw=true}
 }
 if(d.diff&&d.q===query){
   diff=d.diff;testing=false;cutSaved=d.diff.cut
   if(view===6)text(diff.changed+' axons changed spike count')
   showFacts();controls();redraw=true
 }
}
function configure(s,j){
 busy=true;playing=false;diff=null;testing=false;query++;job=j;zoomPulse=false
 settings={...s};$('kind').value=s.stim;$('light').value=s.mode
 $('lens').value=s.demand?(s.focus===s.demand?'2':'1'):'0'
 text('Tracing and solving…');$('scene').classList.add('busy')
}
function solve(){
 const stim=val('kind')
 hub.solve({...settings,stim,implant:null,mode:val('light')})
}
function refreshGeometry(){
 let opt=P.optics(cfg),k=JSON.stringify(opt)
 if(k!==opticKey){
   opticKey=k
   const field=(x,y)=>O.field(opt,x,y)
   foot=V.footprint(field)
   for(const i of [...z.P,...z.G]){
     const {x,y}=P.sensor(C[i])?C[i]:z.rows[i],a=field(x,y)
     cortex[i]=V.point(a.azimuthDeg,a.elevationDeg);coords[i]=a
   }
 }
 ray=O.trace(opt,C[id].x,C[id].y,pupil)
 inputTag=cortex[gid]
}
function choose(i,a=null,scroll=true){
 if(busy||!trial||!C[i])return
 if(P.rgc(C[i])){
   a=i
   const current=z.from(id).find(l=>outID(l)===i)
   i=current?id:z.rows[a].list[0].route[0]
 }
 if(!P.sensor(C[i])){text('Enter a receptor ID or a ganglion ID');return}
 const li=z.from(i),l=li.find(o=>outID(o)===a)||li.find(o=>key(outID(o))===key(gid))||li[0]
 if(i!==id){
  id=i;trace=null;hub.post({task:'read',job,id})
  if(view!==6||!diff){diff=null;query++;testing=false}
 }
 last=performance.now();gid=outID(l);path=l.route;pickMode=key(id);refreshGeometry();hub.selected(id,gid)
 if(view===7&&scan)selectPeak();if(view===2)frame3()
 if(hub.visible())sync(scroll)
}
function scrollAside(){root.querySelector('aside').scrollTop=0}
function sync(scroll=false){
 if(!trial||busy)return
 root.querySelector('.transport').hidden=view===7; if(view===7)playing=false
 $('scene').classList.remove('busy')
 text(view===7?'Stored scan · '+fmt(scan.active)+' axons fired':view===6&&diff?diff.changed+' axons changed spike count':fmt(trial.stats.spikeCount)+' spikes · '+fmt(active())+' active axons')
 $('sensor').value=pickMode
 $('current').textContent='#'+id+' → #'+gid
 $('id').value=''
 if(scroll)scrollAside()
 $('kicker').textContent='0'+(view+1)+'  /  '+sub[view]
 $('title').textContent=view===0&&cfg.stim!=='F'?'One image, two output channels':head[view]
 $('explain').innerHTML=desc[view];adjustCaption()
 $('tabs').querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',view===i))
 $layer.hidden=view!==2;$chart.style.touchAction=view===2?'none':'manipulation'
 $('neuro').hidden=view!==5||brainMap
 controls();showFacts();clock();redraw=dirty=true
}
function goto(k){
 if(!trial||busy)return
 if(k===7&&!scan){hub.getScan().then(([a,b])=>{smallScan=a;wideScan=b;scan=smallScan;goto(k)}).catch(hub.error);return}
 hub.view(k);view=k;spin=false
 if(view===2)load3();if(view===7)selectPeak()
 if(view!==6&&diff?.cut.id!==id)diff=null
 sync(true);resize()

}
function cycle(dir){
 let li=z.from(id),idx=li.findIndex(v=>outID(v)===gid),q=li[(idx+dir+li.length)%li.length];choose(id,outID(q))
}
function makeButton(label,f,on=false,target=$('tools')){
 let q=document.createElement('button');q.textContent=label;q.classList.toggle('on',on);q.onclick=f;target.append(q);return q
}
function controls(){
 const box=$('tools');box.replaceChildren()
 const b=(l,f,o)=>makeButton(l,()=>{if(busy)return;f();controls();redraw=true},o)
 if(view===0){
  b('Aim spot',()=>aim(3));b('Try a rod',()=>{choose(641,5233);$('light').value='dim';aim(30)})
 }else if(view===1){b('Chief ray',()=>setPupil(0,0),!pupil[0]&&!pupil[1]);b('Marginal ray',()=>setPupil(.93,0),pupil[0]===.93);b(animate?'Pause rays':'Animate',()=>animate=!animate)}
 else if(view===2){
  for(const [k,s] of [['path','Route'],['pool','Inputs'],['bundle','Axons'],['band','Tissue']])b(s,()=>{mode3=k;frame3();showFacts()},mode3===k)
  b(animate?'Pause':'Pulse',()=>animate=!animate);b('−',()=>{T?.zoom(1.5);dirty=true});b('+',()=>{T?.zoom(.65);dirty=true})
 }else if(view===3){
  if(cfg.implant)b(zoomPulse?'Full trial':'Magnify pulse',()=>{
    zoomPulse=!zoomPulse
    if(zoomPulse&&(time<cfg.implant.at||time>cfg.implant.stop))hub.seek(cfg.implant.at)
  },zoomPulse)
  else b('Reverse spot',()=>{settings.cx=C[id].x;settings.cy=C[id].y;settings.radius=30;$('kind').value='reverse';solve()})
  b('Other channel',()=>cycle(1))
 }else if(view===4){
  b(zoomTip?'Full width':'Enlarge cut',()=>{zoomTip=!zoomTip},zoomTip)
  b('Overlaps',()=>showDist=!showDist,showDist)
 }else if(view===5){b('Anatomy',()=>brainMap=false,!brainMap);b('V1 map',()=>brainMap=true,brainMap);if(!brainMap)b(animate?'Pause':'Animate',()=>animate=!animate)
   $('neuro').hidden=brainMap
 }else if(view===7){b(wide?'Use 8 µm':'Use 24 µm',()=>scanCommand('scanSwap'));b('Scan',()=>{decodeView=false;sync()},!decodeView);b('Decode',()=>{decodeView=true;sync()},decodeView)}
 else if(view===6&&!cfg.implant){b('Mask image',()=>{if(!testing)test('mask')},!!(diff||testing)&&cutMode==='mask');b('Hold receptor',()=>{if(!testing)test('clamp')},!!(diff||testing)&&cutMode==='clamp')}
}
function setPupil(a,b){pupil=[a,b];refreshGeometry();showFacts();redraw=true}
function aim(r){settings={...settings,cx:C[id].x,cy:C[id].y,radius:r};$('kind').value='spot';solve()}
function test(kind){
 if(cfg.implant){dialog('Optical controls','<p>Restore light before running paired optical interventions.</p>');return}
 hub.pause()

 cutMode=kind;testing=true;diff=null;playing=false;clock()
 const cut={id,kind,radius:maskRadius};hub.post({job,id,q:++query,task:'test',cut});text('Solving second trial…');controls();showFacts();redraw=true
}
function valset(k,v){let el=$(k);if(el)el.textContent=v}
function updateFacts(){
 if(!trial||busy)return
 let k=nowF()
 valset('lightValue',fix(100*read('light',id),1)+'%')
 valset('vValue',fix(read('voltages',id))+' mV')
 valset('spikeN',P.count(spk(gid),time+.000001,0)+' / '+spk(gid).length)
 if(trace){
   for(let [key,digits,unit]of [['catchRate',1,' R*/s'],['current',2,' pA'],['cgmp',3,' µM'],['ca',3,' µM'],['release',3,'']])valset(key+'Value',fix(trace[key][k],digits)+unit)
 }
}
const live=k=>'<span id="'+k+'Value">…</span>'
function showFacts(){
 if(!trial||busy)return
 const c=C[id],a=A[gid],q=z.rows[gid],e=inputTag,tg=ray.chief,tag=cortex[id],sp=spk(gid),b=ray.sample
 let light=h((c.subtype||'')+' '+classes[c.type]+' #'+id,short(gid)+' #'+gid)
 const liveRows=[['Contrast at receptor',live('light')],['Receptor voltage',live('v')],['Axon spikes so far','<span id="spikeN"></span>']]
 const open=btn('Next · '+(titles[view+1]||'Image map')+' →','forward',true)
 let w=''
 if(view===0){
  w=light+tab([['Visual field, right / up',xy(tag.rightDeg,tag.upDeg,3)+'°'],['Aperture x, y',xy(c.x,c.y)+' µm'],['Aperture diameter',fix(c.innerD)+' µm'],['Direct bipolar inputs',q.list.length],...liveRows])
  w+=h('DIRECT PATHS',z.from(id).length+' linked axons')+p(isRod()?'Routes pass through rod bipolar and AII amacrine cells. The list keeps one path per output.':'Each midget center has one cone input. Parasol cells pool bipolar signals from several cones. Lateral feedback can change additional axons.')
  w+=btn('Show connections','links')+' '+open
  w+='<hr>'+h('IMAGE CHECK','641 paired cone sites')
  w+=tab([['Field width × height',fix(foot.widthDeg,3)+' × '+fix(foot.heightDeg,3)+'°'],...(scoreValue==null?[]:[['ON minus OFF vs object',fix(scoreValue,3)]])])
  w+=p(cfg.implant?'The object is shown for reference. The pulse drives the selected cell populations, with no input change at the receptors.':scoreValue==null?'A spatial correlation is available for a static, single-band target with variation in both the image and the response.':'Pearson correlation compares incident contrast at each cone with ON minus OFF counts from 120 to 880 ms. This measures spatial correspondence. It cannot assess recognition.')
 }else if(view===1){
   w=h('SELECTED PUPIL RAY',fix(b.mm,3)+' mm inside the eye')+tab(b.segments.map(u=>[u.name,fix(u.mm,3),fix(u.groupPs,2)]),['Medium','mm','ps'])
   w+=tab([['Optical length ∑ nℓ',fix(b.oplMm,3)+' mm'],['Group transit estimate',fix(b.groupPs,2)+' ps'],['Miss from center ray',fix(b.missUm,3)+' µm'],['PSF 80% energy radius',fix(trial.projection.r80)+' µm']])
   w+=btn('Ray coordinates','ray')+' '+open+note('The chief ray defines the receptor address. A marginal ray can miss it. Transit ends at the schematic image surface and excludes photochemistry.')
   if(cfg.implant)w+=note('Optical reference only. The stimulus in this trial is the applied polarization.')
   else w+=p('The image calculation uses '+trial.projection.points.length+' optical samples per band and '+(cfg.aperture?((cfg.radial||3)*(cfg.sectors||8))+' points across each entrance disc.':'a single point per receptor.')+' Receptor and field positions are registered around the chief ray at 3.4°.')
   const rgb=trial.stats.rgb
   if(rgb)w+=h('THREE IDEAL PRIMARIES','Green ray reference')+
      tab(rgb.bands.map(b=>[b.wavelength,fix(b.r80),fix(b.dx,3)]),['nm','80% r, µm','Δx, µm'])+
      p('Each channel uses its own blur and registration. The drawing shows the 543 nm reference. The source spectrum is unknown.')
 }else if(view===2){
   w=h('SIGNAL ROUTE',routeText(path))+tab(path.map(i=>[classes[key(i)],'#'+i]))
   w+=tab([['Receptor to terminal Δx',fix(c.terminal[0]-c.x)+' µm'],['Axon length to cut',fix(a.lengthUm)+' µm'],['Elements shown',T?fmt(T.size):'Opening…']])
   w+=btn('Soma & contacts','contacts')+' '+btn('Fit view','fit')+' '+open
   w+=note('These paths use the full stored model geometry. Individual branch shapes and contact coordinates are inferred. Bright markers along the axon use illustrative playback speed.')
   w+=p('Inputs shows the direct cone pool for this axon plus the current path. Axons shows all ganglion cells. Tissue retains a narrow band of whole cells and the full selected path.')
 }else if(view===3){
   if(cfg.implant){
     const info=trial.stats.implant,sites={network:'Bipolar terminals',direct:'Ganglion somas',all:'Bipolars and ganglion cells'}
     w=h('ONE PULSE',sites[info.pathway])+tab([['Onset',info.at+' ms'],['Sampled shifts',info.sampleKnots],['Limited cells',info.limited],['First after pulse onset',sp.length?fix(sp[0]-info.at,4)+' ms':'None'],liveRows[2]])
     w+=p('ΔV traces show the imposed passive change at each enabled site on this route. The voltage rows show the circuit response at 4 ms intervals. Short phases can occur entirely between samples.')
     w+=btn('Save shifts','shifts')+' '+btn('Save traces','csvTrace')+' '+open
     w+=note('Numerical threshold crossings use a reduced soma model. They cannot establish axon recruitment or clinical response.')
   }else{
   w=h('PHOTOTRANSDUCTION',classes[c.type]+' #'+id)+tab([['Expected activations',live('catchRate')],['cGMP',live('cgmp')],['Calcium',live('ca')],['Clamp current',live('current')],...liveRows.slice(1,2),['Release signal',live('release')]])
   let l=sp.find(x=>x>=500)
   w+=h('MODEL EVENTS',short(gid)+' #'+gid)+tab([[cfg.video?.carry?'First in this window':'First after onset',sp.length?fix(sp[0]-exposure()[0])+' ms':'None'],...(cfg.stim==='reverse'?[['First after reversal',l?fix(l-500)+' ms':'None']]:[]),liveRows[2]])
   w+=open+' '+btn('Save traces','csvTrace')
   w+=p('Light activates visual pigment. Phosphodiesterase lowers cGMP and channels close. The receptor hyperpolarizes, reducing transmitter release. ON and OFF bipolar responses have opposite signs.')
   w+=note('R* means an expected pigment activation. Clamp current is evaluated at −40 mV. Release is a normalized proxy relative to baseline. The adapted model has no spontaneous spikes.')
   }
 }else if(view===4){
   const gap=delay(gid),sp0=sp[0],corr=a.tipOverlaps
   w=light+tab([['Cone centers pooled',q.list.length],['Input center, x and y',xy(q.x,q.y)+' µm'],['Cut y and z',xy(a.tip[1],a.tip[2])+' µm'],['Soma to cut',fix(a.lengthUm)+' µm'],['Model tip diameter',fix(2*a.tip[3],3)+' µm'],['Tip overlaps',corr.length],['Trial spikes',sp.length]])
   w+=h('PROPAGATION SCENARIO',fix(gap,3)+' ms to the cut')+'<label>Speed factor · '+fix(speed)+'×<input type="range" min=".5" max="2" step=".05" value="'+speed+'" id="speed"></label>'
   w+=tab([['Assumed speed',fix(P.speed(key(gid))*speed,3)+' m/s'],['First spike, trial clock',sp.length?fix(sp0)+' ms':'None'],['First arrival at cut',sp.length?fix(sp0+gap)+' ms':'None']])
   w+=btn('Find an axon','catalog')+' '+btn('Response map','toScan')+' '+open
   w+=note('This section lies inside the retina. 310 tips overlap a neighbor at the cut. Their locations cannot establish physical selectivity or order in the optic nerve.')
   w+=p('The default scenario applies human foveal medians of 0.56 or 0.68 m/s over the displayed axon only. Speeds vary by site and axon. See Bucci et al., Fig. 2e in Model audit.')
 }else if(view===5){
   let near=Math.abs(q.y)<trial.projection.r80
   w=h('RIGHT VISUAL FIELD','Left LGN → left V1')+tab([['Input label of axon','#'+gid],['Right / up',xy(e.rightDeg,e.upDeg,3)+'°'],['Eccentricity',fix(e.eccDeg,3)+'°'],['Chiasm',e.route],['V1 bank',near?'Near meridian':e.bank],['Relative V1 u, v',xy(e.uMm,e.vMm,3)+' mm'],['Local magnification',fix(e.mmPerDeg)+' mm/°']])
   w+=btn(brainMap?'Anatomical route':'See V1 map','brain')+' '+open
   w+=note('The ganglion axon ends at a synapse in the LGN on this pathway. A different neuron projects to V1. The model has no measured relay pairs or cortical firing times.')
   w+=h('ANGULAR PATCH','Estimated cortical extent')+tab([['Midline spans',xy(foot.widthMm,foot.heightMm)+' mm'],['Polar fit',fix(foot.areaMm2)+' mm²'],['Horton–Hoyt fit',fix(foot.hhAreaMm2)+' mm²']])
   w+=p('The V1 map places the direct cone input centers on an estimated cortical sheet. These are visual-field labels for a population. The two area estimates illustrate model sensitivity. Relative u increases with eccentricity, v toward the upper visual field.')
 }else if(view===7){w=scanReadout()}else if(cfg.implant){
  w=h('OPTICAL INTERVENTION','Receptor drive is off')+p('Choose Restore light above the instrument to compare a mask or hold with the original visual input.')+btn('Inspect model limits','audit')
 }else{
  let testId=diff?.cut.id??id
  w=h('INPUT EXPERIMENT','At receptor #'+testId)+p('Mask image replaces a disk with adapting gray before optical blur. Hold receptor removes only one receptor’s light modulation. Feedback stays active.')
  w+='<label>Mask radius · '+maskRadius+' µm<input id="mask" type="range" min="1" max="35" value="'+maskRadius+'"></label>'
  w+=btn(testing?'Solving…':'Mask image','mask',true)+' '+btn('Hold receptor','clamp')
  if(diff){
    let d=diff
    w+='<hr>'+h(d.cut.kind==='mask'?d.cut.radius+' µm RADIUS':'ONE INPUT HELD',fmt(d.changed)+' axons changed count')+tab([['Same count, shift ≥1 ms',d.timing],['Spikes lost',d.lost],['Spikes gained',d.gained],['Original / new on #'+gid,spk(gid).length+' / '+d.spikes[gid].length]])
    if(testId!==id)w+=note('The result still uses #'+testId+'. The next experiment will target #'+id+'.')
    w+=btn('Rank affected axons','rank')+' '+btn('Save differences','diff')
  }
  w+=note('All counts use this 1.2 s window. Timing-only changes compare spikes in order. '+(cfg.video?.carry?'Both runs begin from the same preceding video state. The intervention applies only to this window.':'Effects depend on the surrounding image and optical sampling.'))
  w+=btn('Inspect model limits','audit')+' '+open
 }
 $('facts').innerHTML=w
 if($('decoder'))$('decoder').onchange=()=>{condition=val('decoder');showFacts();redraw=true}
 if($('speed'))$('speed').oninput=e=>{speed=+e.target.value;showDrag(e,'speed');redraw=true}
 if($('mask'))$('mask').oninput=e=>{maskRadius=+e.target.value;showDrag(e,'mask');redraw=true}
 updateFacts()
}
function showDrag(e,k){
 const el=e.target;el.parentElement.firstChild.textContent=k==='speed'?'Speed factor · '+fix(speed)+'×':'Mask radius · '+maskRadius+' µm'
 el.onchange=()=>{showFacts();redraw=true}
}
function dialog(title,s){
 $('dialogTitle').textContent=title;$('content').innerHTML=s
 if(!$('dialog').open)$('dialog').showModal()
 $('dialog').scrollTop=0
}
function guide(){
 dialog('Follow a point in the image',h('01   /   IMAGE MAP','Tap the letter, then follow the selected ID')+
 p('Every choice links a receptor and an output ganglion cell. Tap the upper stroke of the F, use the arrow buttons to change the axon, or open Links. Find accepts a receptor or ganglion ID. Begin with #366 → #5233 and compare OFF #5235.')+
 h('02   /   OPTICS','Look through the pupil')+p('Select a ray inside the pupil to see where it misses the target. Change Near, blurred to Near, focused. The target is centered about 3.4° to the right of fixation. An uploaded photo is cropped locally to that small field, with linear luminance relative to 50% gray.')+
 h('03–05   /   OUTPUT','Read the signal')+p('Rotate the 3D route, then use Signals to compare the cone voltage, bipolar cells and ganglion spikes. The lower timeline shows spikes for the selected axon. The background band marks the stimulus between 120 and 880 ms for a single exposure. Choose Axons to see the cut plane. The label of each axon is its weighted direct cone center, including for output cells with rod input.')+
 h('06–07   /   RELAY','Estimate location and test influence')+p('LGN & V1 illustrates a relay, then plots the input centers in a relative cortical map. In Test a feature, run two versions of the same scene. Counts can change outside the cone’s direct pathway. See Model audit for coverage, measurement sources, assumptions and validation priorities.')+
 btn('Explore model audit','audit')+' '+btn('Adjust the stimulus','settings')+p('Scan & decode loads a bank of 432 fixed-location spot experiments. Choose an axon to see its response field, or compare predictions on 128 new positions with the original and shuffled ID assignments.')+p('Keyboard controls use Space for play or pause and the left and right arrows to change stage. No network connection is required.'))
}
function audit(){hub.audit()}
function showSettings(){
 const o=settings
 const number=(k,t,v,l,b,step)=>'<label>'+t+'<input id="set'+k+'" type="number" min="'+l+'" max="'+b+'" step="'+step+'" value="'+v+'"></label>'
 const check=(k,t)=>'<label>'+t+'<input type="checkbox" id="set'+k+'" '+(o[k]?'checked':'')+'></label>'
 dialog('Optics and retina',h('INPUT   /   CHANGES APPLY TO THE NEXT RUN','Left eye, fixed 270 × 160 µm image crop')+
 number('pupil','Pupil diameter (mm)',o.pupil,1,7,.25)+number('contrast','Signed contrast',o.contrast,-1,1,.05)+
 number('radius','Spot or inner ring radius (µm)',o.radius,1,135,'any')+
 number('cx','Center right (µm)',o.cx,-135,135,'any')+number('cy','Center down (µm)',o.cy,-80,80,'any')+
 '<label>Light band<select id="setcolor">'+(['photo','video'].includes(o.stim)?'<option value="rgb">RGB · three ideal primaries</option>':'')+'<option value="white">White · 543 nm optics</option><option value="blue">Blue · 458 nm</option><option value="green">Green · 543 nm</option><option value="red">Red · 632.8 nm</option></select></label>'+
 '<label>Optical samples<select id="setpsf"><option value="128">128 offsets</option><option value="1024">1,024 offsets</option></select></label>'+
 check('aperture','Average over each receptor disc')+check('surround','Horizontal feedback')+check('inhibition','Amacrine inhibition at ganglion cells')+
 p('Higher optical sampling uses 1,024 offsets with 48 aperture points instead of 128 with 24. Allow extra time. The background catch remains fixed as pupil size changes.')+btn('Apply and simulate','apply',true))
 $('setcolor').value=o.rgb?'rgb':o.color;$('setpsf').value=o.psfN
}
function listRows(b,tags){return '<div class="list">'+b.map(([k,s,sel])=>'<button data-do="'+k+'" class="'+(sel?'on':'')+'">'+s+'</button>').join('')+'</div>'}
function links(){
 let l=z.from(id)
 dialog('Inputs and outputs',h('FROM '+classes[key(id)].toUpperCase()+' #'+id,l.length+' ganglion paths')+
 p(isRod()?'One route through AII for each reachable ganglion cell, ordered by distance to the cone input center.':'Choose a direct cone pathway to a midget or parasol ganglion cell. The percentage is that bipolar cell’s normalized share of direct excitatory bipolar input. It does not include surround effects.')+
 listRows(l.map(a=>['out'+outID(a),short(outID(a))+' · '+spk(outID(a)).length+' spikes<br>'+routeText(a.route)+(a.weight?' · '+fix(100*a.weight,1)+'%':''),outID(a)===gid]))+
 '<hr>'+h('TO AXON #'+gid,z.rows[gid].list.length+' direct cone inputs')+
 listRows(z.rows[gid].list.map(l=>['in'+l.route[0],routeText(l.route)+' · '+fix(l.weight*100,1)+'%',l.route[0]===id])))
}
function catalog(rank){
 let li=rank?z.G.filter(i=>diff.counts[i]||diff.shifts[i]).sort((i,j)=>Math.abs(diff.counts[j])-Math.abs(diff.counts[i])||(diff.shifts[j]||0)-(diff.shifts[i]||0)):z.G.slice().sort((i,j)=>i-j)
 dialog(rank?'Axons affected by the change':'All 1,448 output axons',p(rank?'Counts show original → changed. When counts are equal, Δt is the largest paired spike shift of at least 1 ms. Choosing a row selects its original input label.':'Search by axon ID or type. The second line is the modeled cut position in µm.')+'<input id="search" type="search" placeholder="Type or axon ID"><p id="total"></p><div id="hits"></div>')
 const update=()=>{
   let terms=val('search').trim().toLowerCase().replaceAll('#','').split(/\s+/)
   const sub=li.filter(i=>terms.every(s=>(i+' '+short(i)).toLowerCase().includes(s)))
   $('total').textContent=sub.length+' matches'
   $('hits').innerHTML=listRows(sub.map(i=>['find'+i,'#'+i+' · '+short(i)+'<br>'+(rank?spk(i).length+' → '+diff.spikes[i].length+' spikes'+(diff.shifts[i]?' · Δt '+fix(diff.shifts[i])+' ms':''):'y, z '+xy(A[i].tip[1],A[i].tip[2])+' · '+spk(i).length+' spikes'),i===gid]))
 }
 $('search').oninput=update;update()
}
function rayDetails(){
 const b=ray.sample
 dialog('Optical path ledger',p(P.optics(cfg).wavelength+' nm'+(cfg.rgb?' reference':'')+' · Schematic optical frame in millimeters. X points posteriorly, Y temporally and Z inferiorly. Tissue coordinates use different axes. Time starts at the front cornea.')+
 tab(b.points.map((q,i)=>[ray.pointKeys[i],...q.map(x=>fix(x,5)),i?fix(b.cumulative.groupPs[i-1],3):'—']),['Point','X','Y','Z','ps'])+
 tab(b.interfaces.map(q=>[q.name,fix(q.n1,5),fix(q.n2,5),fix(q.incidenceDeg,3),fix(q.refractionDeg,3)]),['Surface','n in','n out','In °','Out °'])+
 p('Angles are relative to the local surface normal. Snell’s law determines direction. Optical path is the sum of phase index times geometric length. Group transit uses a fitted dispersion slope for each medium. Neither includes tissue scattering or activation time.')+
 p('Registered target at '+xy(C[id].x,C[id].y,4)+' µm. Sample ray at '+xy(...b.hitUm,4)+' µm. The patch center is registered to a chief ray at '+fix(ray.centerUm,2)+' µm along the schematic sphere, compared with the nominal 1,000 µm in the tissue atlas.')+btn('Save route JSON','json'))
}
function contacts(){
 let rows=[]
 for(let i=0;i<path.length-1;i++){
   let a=path[i],b=path[i+1],e=z.outs[a].find(x=>x.post===b)
   rows.push([a+' → '+b,fix(e.x),fix(e.y),fix(e.z)])
 }
 dialog('Retinal coordinates',h('MICROMETERS   /   LOCAL FRAME','Soma centers and diameters')+tab(path.map(i=>{let c=C[i];return ['#'+i,fix(c.sx??c.x),fix(c.sy??c.y),fix(c.z),[c.rx,c.ry,c.rz].map(x=>fix(2*x,1)).join(' × ')]}),['Cell','x','y','z','Diameters'])+
 h('MODELED CONTACTS','Representative sites')+tab(rows,['Route','x','y','z'])+p('The z coordinate increases away from the vitreous. Each contact is one representative site for a functional connection. AII to ON bipolar junctions are bidirectional.')+btn('Save route JSON','json'))
}
function exportMenu(){
 if(!scan){hub.getScan().then(([a,b])=>{smallScan=a;wideScan=b;scan=smallScan;exportMenu()}).catch(hub.error);return}
 dialog('Export this simulation',h('TRIAL   /   '+fmt(trial.stats.spikeCount)+' SPIKES','Data for all output channels')+p('Axon IDs link files. Angle labels give the center of direct excitatory cone inputs. V1 charts are relative population estimates. Cut arrival times use the selected speed factor. All clocks are measured from trial start.')+
 '<div class="wrap">'+btn('1,448 axons · CSV','axons',true)+btn('All events · CSV','events')+btn('Direct cone links · CSV','direct')+btn('Axon response map · CSV','scanCSV')+(diff?btn('Intervention · CSV','diff'):'')+'</div><hr>'+
 h('SELECTION',routeText(path))+p('The route JSON includes ray intersections, aperture and axon dimensions, contact sites, all axon vertices, alternative inputs and the visual-field labels. Uploaded pixels are omitted.')+'<div class="wrap">'+btn('Route · JSON','json')+btn('Time series · CSV','csvTrace')+'</div>')
}
function save(k){
 const csv=(file,rows)=>download(file+'.csv',rows.map(q=>q.join(',')).join('\n')+'\n')
 if(k==='axons')return csv('Axon-map',[['axon','type','direct_cone_count','center_x_um','center_y_um','field_right_deg','field_up_deg','cut_y_um','cut_z_um','cut_diameter_um','intersecting_tips','axon_um','speed_m_s','cut_delay_ms','V1_relative_u_mm','V1_relative_v_mm','spike_count'],...z.G.map(i=>{let a=A[i],q=z.rows[i],v=cortex[i];return [i,key(i),q.list.length,q.x,q.y,v.rightDeg,v.upDeg,a.tip[1],a.tip[2],2*a.tip[3],a.tipOverlaps.length,a.lengthUm,P.speed(a.type)*speed,delay(i),v.uMm,v.vMm,spk(i).length]})])
 if(k==='events')return csv('Spike-times',[['axon','ganglion_ms','estimated_cut_ms'],...z.G.flatMap(i=>spk(i).map(t=>[i,t,t+delay(i)]))])
 if(k==='direct')return csv('Cone-inputs',[['cone','bipolar','ganglion','direct_normalized_weight'],...z.G.flatMap(i=>z.rows[i].list.map(l=>[...l.route,l.weight]))])
 if(k==='diff'&&diff)return csv('Feature-change',[['test','receptor','mask_radius_um','axon','original','changed','original_minus_changed','max_matched_shift_ms'],...z.G.map(i=>[diff.cut.kind,diff.cut.id,diff.cut.kind==='mask'?diff.cut.radius:'',i,spk(i).length,diff.spikes[i].length,diff.counts[i],!diff.counts[i]&&spk(i).length?Math.max(...spk(i).map((t,k)=>Math.abs(t-diff.spikes[i][k]))):''])])
 if(k==='json'){
   const {photo,video,implant,...params}=cfg
   if(implant)params.implant=trial.stats.implant
   if(video)params.video={frames:video.frames.length,fps:video.fps,index:video.index,windows:video.windows,carry:!!video.carry,openEnd:!!video.openEnd}
   if(trial.stats.rgb)params.threePrimaryModel=trial.stats.rgb
   params.referenceNm=P.optics(cfg).wavelength
   params.intervalMs=exposure()
   return download('Path-'+id+'-'+gid+'.json',JSON.stringify({description:'Model coordinates in µm. Optical points in mm. LGN relay identity and physical nerve positions unknown. V1 labels in relative mm, no cortical spike prediction.',params,registeredRay:ray,route:path.map(i=>C[i]),contacts:path.slice(1).map((i,j)=>z.ins[i].find(e=>e.pre===path[j])),axon:A[gid],directPool:z.rows[gid],spikesMs:spk(gid),speedMps:P.speed(key(gid))*speed,delayToCutMs:delay(gid),estimatedCutMs:spk(gid).map(t=>t+delay(gid)),receptorField:cortex[id],directCenterField:cortex[gid]},null,2),'application/json')
 }
 if(k==='shifts'&&cfg.implant){
   const sites=shiftCells()
   return csv('Pulse-shifts-'+id+'-'+gid,[['trial_ms','pulse_ms',...sites.map(i=>'imposed_mV_'+i)],
     ...cfg.implant.times.map((t,j)=>[t,t-cfg.implant.at,...sites.map(i=>cfg.implant.samples[j][i])])])
 }
 if(k==='csvTrace'&&trace)return csv('Voltage-'+id+'-'+gid,[['time_ms','Rstar_s','cGMP_uM','Ca_uM','clamp_pA','release_relative',...path.map(i=>'mV_'+i)],...Array.from(trace.t,(t,k)=>[t,trace.catchRate[k],trace.cgmp[k],trace.ca[k],trace.current[k],trace.release[k],...path.map(i=>read('voltages',i,k))])])
}
function dispatch(k){
 if(busy)return
 const hide=()=>$('dialog').close()
 if(k==='use')guide()
 else if(k==='toScan'){decodeView=false;goto(7)}
 else if(k.startsWith('scan'))scanCommand(k)
 else if(k==='audit')audit()
 else if(k==='forward')goto((view+1)%titles.length)
 else if(k==='settings')showSettings()
 else if(k==='contacts')contacts()
 else if(k==='apply'){
   for(let i of $('content').querySelectorAll('input'))if(!i.reportValidity())return
   let s={...settings};for(const q of ['radius','contrast','cx','cy','pupil'])s[q]=+val('set'+q)
   for(const q of ['surround','inhibition','aperture'])s[q]=+$('set'+q).checked
   s.psfN=+val('setpsf');s.radial=s.psfN===128?3:4;s.sectors=s.psfN===128?8:12
   s.rgb=val('setcolor')==='rgb';s.color=s.rgb?'white':val('setcolor')
   settings=s;hide();solve()
 }else if(k==='fit')frame3()
 else if(k==='brain'){brainMap=!brainMap;sync()}
 else if(k==='ray')rayDetails()
 else if(k==='mask'||k==='clamp'){if(!testing)test(k)}
 else if(k==='links')links()
 else if(k==='rank'||k==='catalog')catalog(k==='rank')
 else if(k.startsWith('find')){hide();choose(+k.slice(4))}
 else if(k.startsWith('in')){hide();choose(+k.slice(2),gid)}
 else if(k.startsWith('out')){hide();choose(id,+k.slice(3))}
 else save(k)
}
function tick(t){
 time=clamp(t,0,1200)
 clock();redraw=true;updateFacts()
}
function clock(){
 $('time').value=time;$('play').textContent=playing?'Ⅱ':'▷';$('tval').textContent=Math.round(time)+' ms'
 if(!trial)return
 const el=$('spikes'),c=el.getContext('2d'),w=el.clientWidth,h=el.clientHeight
 if(!w)return
 if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr)}
 c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,w,h)
 const [a,b]=exposure()
 c.fillStyle='#e2e5d9';c.fillRect(a*w/1200,3,(b-a)*w/1200,h-6)
 c.fillStyle=on(gid)?'#137383':'#ac471f'
 for(let k of spk(gid))c.fillRect(w*k/1200,7,1.5,h-14)
 c.fillStyle='#a83415';c.fillRect(w*time/1200-1,0,2,h)
}
function bind(){
 titles.forEach((s,j)=>{const b=makeButton('',()=>goto(j),j===0,$('tabs'));b.innerHTML='<span>0'+(j+1)+'</span>'+s})
 $('close').onclick=()=>$('dialog').close()
 root.addEventListener('click',e=>{let k=e.target.closest('[data-do]')?.dataset.do;if(k)dispatch(k)})
 $('read').onclick=audit;$('guide').onclick=guide;$('export').onclick=()=>{if(trial&&!busy)exportMenu()}
 $('more').onclick=showSettings
 $('load').onclick=hub.media
 $('prev').onclick=()=>cycle(-1);$('next').onclick=()=>cycle(1)
 $('go').onclick=()=>{if(val('id')!=='')choose(+val('id'))}
 $('id').onkeydown=e=>{if(e.key==='Enter')$('go').click()}
 $('sensor').onchange=()=>{pickMode=val('sensor');let c=C[id];choose(nearest(pickMode,c.x,c.y))}
 $('link').onclick=links
 root.addEventListener('keydown',e=>{
  if($('dialog').open||!trial||busy||/^(INPUT|SELECT|BUTTON|TEXTAREA)$/.test(e.target.tagName))return
  if(e.key===' '){hub.toggle();e.preventDefault()}
  if(e.key==='ArrowRight')goto((view+1)%titles.length)
  if(e.key==='ArrowLeft')goto((view+titles.length-1)%titles.length)
 })
 const fingers=new Map()
 $chart.addEventListener('pointerdown',e=>{
  if(busy)return
  if(view===2){$chart.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.offsetX,e.offsetY])}
  drag=[e.offsetX,e.offsetY]
 })
 $chart.onpointermove=e=>{
  if(view!==2||!T||!fingers.has(e.pointerId)||busy)return
  const p=fingers.get(e.pointerId),x=e.offsetX,y=e.offsetY,dx=x-p[0],dy=y-p[1]
  if(fingers.size>1){
    const r=[...fingers].find(([k])=>k!==e.pointerId)[1]
    T.zoom(clamp(Math.hypot(p[0]-r[0],p[1]-r[1])/Math.max(1,Math.hypot(x-r[0],y-r[1])),.65,1.65));T.pan(dx*dpr*.5,dy*dpr*.5)
  }else if(e.shiftKey||e.buttons===2)T.pan(dx*dpr,dy*dpr)
  else{T.yaw+=dx*.008;T.pitch=clamp(T.pitch+dy*.008,-1.58,1.58)}
  fingers.set(e.pointerId,[x,y]);redraw=dirty=true
 }
 $chart.onpointercancel=e=>{fingers.delete(e.pointerId);drag=null}
 $chart.onpointerup=e=>{
  fingers.delete(e.pointerId)
  if(!drag||busy||Math.hypot(e.offsetX-drag[0],e.offsetY-drag[1])>6)return
  for(let q of [...pickzones].reverse())if(e.offsetX>=q.x&&e.offsetX<=q.x+q.w&&e.offsetY>=q.y&&e.offsetY<=q.y+q.h){q.f(e.offsetX,e.offsetY);break}
  drag=null
 }
 $chart.oncontextmenu=e=>e.preventDefault()
 $chart.addEventListener('wheel',e=>{if(view===2&&T){
   e.preventDefault();T.zoom(clamp(Math.exp(.0015*e.deltaY),.65,1.55),(e.offsetX-W*.5)*dpr,(e.offsetY-H*.5)*dpr);redraw=dirty=true
 }},{passive:false})
 new ResizeObserver(resize).observe($('plot'))
 document.fonts.ready.then(resize)
}
function init(){
 graph=hub.graph;A=hub.axons;smallScan=hub.scan;wideScan=hub.wide;scan=smallScan
 z=hub.z;C=z.C;n=C.length
 tipOrder=z.G.slice().sort((i,j)=>A[i].tip[1]-A[j].tip[1])
 cutOrder=z.G.slice().sort((i,j)=>key(i).localeCompare(key(j))||z.rows[i].y-z.rows[j].y||z.rows[i].x-z.rows[j].x)
 bind()
}
function resize(){
 const r=$('plot').getBoundingClientRect();if(!r.width||!r.height)return
 W=Math.max(1,Math.floor(r.width));H=Math.max(1,Math.floor(r.height))
 dpr=Math.min(2,devicePixelRatio||1)
 for(let a of [$chart,$layer]){a.width=Math.round(W*dpr);a.height=Math.round(H*dpr)}
 ctx.setTransform(dpr,0,0,dpr,0,0);redraw=dirty=true;clock()
}
function loop(t){
 if(!hub.visible())return
 if(time!==hub.time()&&view!==7)tick(hub.time())
 const dt=Math.min(70,t-last);last=t
 if(trial&&!busy){

   if(animate&&!$('dialog').open&&(view===1||view===2||view===5&&!brainMap)){phase+=dt;redraw=true}
   if(redraw){redraw=false;render()}
 }

}
const decoders={identity:'Axon IDs intact',midget:'Midget only',parasol:'Parasol only',pooled:'Pool all axons',mismatched:'Shuffle test IDs',consistent:'Relabel both sets',grid:'Nearest grid point',smalltrain:'Train on 8 µm'}
const scanXY=k=>[k%27*10-130,Math.floor(k/27)*10-75],countsAt=k=>scan.counts[gid].find(v=>v[0]===k)||[k,0,0,0]
const err=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),radius=()=>wide?24:8
function selectPeak(){
 let list=scan.counts[gid]
 let m=z.rows[gid],x=clamp(Math.round((m.x+130)/10),0,26),y=clamp(Math.round((m.y+75)/10),0,15)
 spot=list.length?best(list,v=>-v[1]-v[2]-v[3])[0]:y*27+x
}
function adjustCaption(){
 if(view===1)$('explain').innerHTML='<b>Click the pupil to choose a ray.</b> The cross marks its geometric hit. Gold outlines the receptor and the gray ring encloses 80% of the centered diffraction pattern. Motion is slowed for display.'
 if(view===1&&cfg.rgb)$('explain').append(' Ray and blur use 543 nm as the reference for the three primaries.')
 if(cfg.implant){
   if(view===0){
     $('title').textContent='One pulse, two output channels'
     $('explain').textContent='Photoreceptor drive is off. The top row shows the reference target and the adapted mosaic. ON and OFF cell labels retain the cone positions of the intact circuit.'
   }
   if(view===3){
     $('title').textContent='From polarization to spikes'
     $('explain').textContent='The band covers the pulse and passive tail. ΔV uses all imposed samples. Voltage uses 4 ms samples. Click a time to inspect the response.'
   }
   if(view===6)$('explain').textContent='The pulse experiment has no receptor contrast to remove.'
 }else if(cfg.stim==='video'&&(view===0||view===3)){
   const [start,end]=exposure()
   $('explain').textContent='Window '+((cfg.video.index??0)+1)+' of '+(cfg.video.windows??1)+' · '+cfg.video.frames.length+' frames from '+start+' to '+end+' ms.'+(cfg.video.carry?' Retinal state continues from the previous window.':'')+(view===0?' Spike maps accumulate within this exposure.':' Voltage samples are 4 ms apart.')
 }
 if(view===5&&brainMap){
  $('title').textContent='Estimated visual map in V1'
  $('explain').innerHTML='Relative u and v in millimeters. Blue marks stronger ON counts, gold stronger OFF counts. This chart places the retinal counts on a cortical map. No V1 neuron or firing pattern has been simulated.'
 }
 if(view===7){
   $('title').textContent=decodeView?'Can we locate an unseen spot?':'Response field of axon #'+gid
   $('explain').textContent=decodeView?'The decoder uses three spike counts per axon from a 1.2 s trial. Each trial used a position outside the training set. Select any known location to compare estimates.':'Each square represents one of 432 simulations. Select a location to read the response to brightening, darkening and return to baseline. This fixed scan uses its own clock and optics.'
   $('kicker').textContent='08  /  FIXED SCAN   ·   '+radius()+' µm RADIUS   /   DAYLIGHT'
 }
}
function scanCommand(k){
 if(k==='scanSwap'){
   wide=!wide;scan=wide?wideScan:smallScan;if(!wide&&condition==='smalltrain')condition='identity'
   selectPeak();sync();return
 }
 if(k==='scanCSV'){
   const rows=['axon,trial,radius_um,x_um,y_um,bright_count,dark_count,offset_count,spike_times_ms']
   for(let j=0;j<432;j++)rows.push([gid,j,radius(),...scanXY(j),...countsAt(j).slice(1),(scan.events[gid][j]||[]).map(x=>x/1e6).join('|')].join(','))
   download('Axon-'+gid+'-r'+radius()+'.csv',rows.join('\n')+'\n');return
 }
 if(k==='scanTest'){
   let keys=Object.keys(scan.score)
   let rows=[['trial','x_um','y_um',...keys.flatMap(k=>[k+'_x',k+'_y',k+'_error_um'])],...scan.test.map((v,i)=>[i,...v.xy,...keys.flatMap(k=>[...v[k],err(v.xy,v[k])])])]
   download('Decoder-r'+radius()+'.csv',rows.map(x=>x.join(',')).join('\n')+'\n');return
 }
 if(k==='scanLive'){
   const [cx,cy]=scanXY(spot)
   settings={...P.defaults,cx,cy,radius:radius(),radial:3,sectors:8,rgb:false}
   $('kind').value='reverse';$('light').value='day';$('lens').value=0;time=440;hub.seek(time)
   goto(3);solve();return
 }
 if(k==='scanPeak')selectPeak()
 if(k==='scanDecode')decodeView=!decodeView
 sync()
}
function scanReadout(){
 const q=z.rows[gid],r=scanXY(spot),rec=scan.events[gid][spot]||[],v=countsAt(spot),s=scan.counts[gid]
 let fixed=note('This reference bank uses a '+radius()+' µm radius spot, 3 mm pupil, distant focus and ±80% contrast. The live stimulus controls above do not change these stored trials.')
 if(!decodeView){
   return h('SITE '+(spot+1)+' OF 432',short(gid)+' #'+gid)+
    tab([['Center x, y',xy(...r,0)+' µm'],['Distance to input label',fix(err(r,[q.x,q.y]))+' µm'],['Bright · 120–500 ms',v[1]+' spikes'],['Dark · 500–880 ms',v[2]+' spikes'],['Recovery · 880–1,200 ms',v[3]+' spikes'],['First after brightening',v[1]?fix(rec[0]/1e6-120)+' ms':'None'],['First after reversal',v[2]?fix(rec[v[1]]/1e6-500)+' ms':'None']])+
    btn('Replay in Signals','scanLive',true)+' '+btn('Peak site','scanPeak')+
    '<hr>'+h('SPATIAL RESPONSE',s.length+' of 432 sites evoked spikes')+
    p(s.length?'This spot sequence is one way to probe the receptive field. History and nonlinear thresholds affect both phases.':'No spot in this scan drove this axon above threshold. Try the other radius. Silence here does not rule out a subthreshold response.')+
    btn('Save field CSV','scanCSV')+' '+btn('Decode position','scanDecode')+fixed
 }
 let t=scan.test[testIndex],stats=scan.score[condition]
 let explain=({mismatched:'A fixed permutation scrambles axon identities only in the test bank. The trained decoder reads the wrong labels.',consistent:'A common permutation relabels both banks together. It preserves all distances between spike count vectors.',grid:'An oracle chooses the nearest grid point from the actual stimulus location. This comparator has access to the answer.',smalltrain:'An 8 µm radius reference bank tries to locate a 24 µm radius spot. Changes in the stimulus can matter even with stable labels.',pooled:'Only three population totals remain. Every individual axon label has been discarded.',midget:'The response vectors keep the 1,282 ON and OFF midget channels.',parasol:'The vectors keep 166 ON and OFF parasol channels.'})[condition]||'Each of 1,448 axons keeps its label. The decoder finds the closest response among the 432 reference spots.'
 return h('128 HELD-OUT POSITIONS','Median error '+fix(stats[1])+' µm')+
  '<select id="decoder" aria-label="Decoder condition">'+Object.keys(scan.score).map(k=>'<option value="'+k+'" '+(condition===k?'selected':'')+'>'+decoders[k]+'</option>').join('')+'</select>'+
  p(explain)+tab([['Test position',testIndex+1],['True x, y',xy(...t.xy,1)+' µm'],['Estimate',xy(...t[condition],1)+' µm'],['Error',fix(err(t.xy,t[condition]))+' µm'],['95th percentile',fix(stats[3])+' µm']])+
  btn('Save 128 tests','scanTest')+' '+btn('Axon field','scanDecode')+fixed+p('Training and test positions differ. The responses come from the same deterministic model. The error is in the retinal image plane. It does not estimate acuity, conscious perception or a particular human’s decoding performance.')
}

const snow='#f6f1df',gold='#ffbf74',aqua='#74e5cc',sky='#71dcff',rust='#fb9679',muted='#97b8bb',fog='#2b4a52',navy='#081820',pool='#0f252e'
const colors=i=>on(i)?sky:gold
const rgba=(a,k)=>a+Math.round(clamp(k,0,1)*255).toString(16).padStart(2,'0')
function txt(s,x,y,k=12,color=snow,align='left',mono=true){
 ctx.font=(mono?'400 ':'500 ')+k+'px '+(mono?'Mono':'Plex');ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(s,x,y)
}
function line(x,y,X,Y,c=fog,w=1){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.stroke()}
function pathline(a,col,w=1,fill=null,closed=false){
 ctx.beginPath();ctx.moveTo(a[0][0],a[0][1]);for(let i=1;i<a.length;i++)ctx.lineTo(a[i][0],a[i][1]);if(closed)ctx.closePath()
 if(fill){ctx.fillStyle=fill;ctx.fill()}if(col){ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
}
function dot(x,y,r,color,stroke=false,w=1){
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2)
 if(stroke){ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}else{ctx.fillStyle=color;ctx.fill()}
}
function cross(x,y,r=7,color=snow){
 dot(x,y,r,'#061218',true,3.5);dot(x,y,r,color,true,1.5)
 for(let [a,b]of [[0,1],[0,-1],[1,0],[-1,0]]){line(x+a*(r+1),y+b*(r+1),x+a*(r+6),y+b*(r+6),navy,3);line(x+a*r,y+b*r,x+a*(r+6),y+b*(r+6),color,1.25)}
}
function block(x,y,w,h,c=pool){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function box(x,y,w,h,c=fog){ctx.strokeStyle=c;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1)}
function glow(x,y,r,c){
 let gr=ctx.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,c+'00');dot(x,y,r,gr);dot(x,y,r*.22,snow)
}
function hit(x,y,w,h,f){pickzones.push({x,y,w,h,f})}
function best(list,d){let m=Infinity,idx;for(let i of list){let dist=d(i);if(dist<m){m=dist;idx=i}}return idx}
function nearest(cls,x,y){return best(cls==='cone'?z.cones:z.P,i=>key(i)===cls?(C[i].x-x)**2+(C[i].y-y)**2:Infinity)}
function makeSource(cfg){
 let a=document.createElement('canvas');a.width=270;a.height=160
 let c=a.getContext('2d'),d=c.createImageData(270,160),f=P.stimulus(cfg)
 for(let i=0;i<270*160;i++){
  let x=i%270-134.5,y=Math.floor(i/270)-79.5,l=.5+.5*cfg.contrast*f(x,y)
  for(let j=0;j<3;j++)d.data[4*i+j]=[9,24,31][j]+l*[242,225,201][j]
  d.data[4*i+3]=255
 }
 c.putImageData(d,0,0);return a
}
function fieldRect(a,b,w,h,label,sub,mode='object'){
 const s=Math.min(w/270,(h-25)/160),ww=s*270,hh=s*160,x=a+(w-ww)/2,y=b+25+(h-25-hh)/2
 const flip=mode==='retina'?-1:1
 const X=v=>x+ww/2+v*flip*s,Y=v=>y+hh/2+v*flip*s
 block(a,y,w,hh,'#0a2029')
 const size=clamp(w/17,11,15)
 txt(label,a,y-14,size,snow,'left',false)
 if(w>268)txt(sub,a+w,y-13,11,muted,'right')
 ctx.save();ctx.beginPath();ctx.rect(a,y,w,hh);ctx.clip()
 block(x,y,ww,hh,'#05131b')
 const k=nowF()
 if(mode==='object'){
    ctx.drawImage(hub.image(),x,y,ww,hh)
 }else if(mode==='retina'){
   const k0=nowF()
   for(let i of z.P){
     let c=C[i],v=clamp(.5+.5*read('light',i,k0),0,1),cc=c.type==='cone'?[253,212,146]:[139,215,219]
     let rgba='rgb('+cc.map(j=>Math.round(15+j*.93*v)).join(',')+')'
     dot(X(c.x),Y(c.y),Math.max(.6,c.innerD*.5*s),rgba)
   }
 }else if(mode==='on'||mode==='off'){
   let color=mode==='on'?sky:gold,r=clamp(3.25*s,1.5,13)
   const [start,end]=responseWindow()
   for(let [j,p,m] of z.pairs){
    let i=mode==='on'?p:m,u=C[j],n=P.count(spk(i),end,start)
    const x=X(u.x),y=Y(u.y)
    dot(x,y,r*.94,n?rgba(color,Math.min(.98,.27+.73*Math.sqrt(n/20))):'#18333c')
    if(n&&time<end&&spk(i).some(v=>v<=time&&v>=time-12))dot(x,y,r*.44,snow)
   }
 }else if(mode==='inputs'||mode==='tips'||mode==='diff'){
   for(let i of z.cones){let c=C[i];dot(X(c.x),Y(c.y),Math.max(.7,1.3*s),'#30505a')}
   if(mode==='inputs'){
     for(let i of z.rows[gid].list){let v=C[i.route[0]];dot(X(v.x),Y(v.y),Math.max(2,3*s),gold)}
   }else{
     const ix=mode==='diff'?z.G.slice().sort((a,b)=>Math.abs(diff?.counts[a]||0)-Math.abs(diff?.counts[b]||0)):z.G
     for(let i of ix){
       const c=z.rows[i],d=diff?.counts[i],dt=diff?.shifts[i],p=mode==='diff'
       if(p&&!d&&!dt)continue
       if(!p&&(!spk(i).length||!P.count(spk(i),time+.001,0)))continue
       dot(X(c.x),Y(c.y),p?clamp(2+Math.sqrt(Math.abs(d))*1.3,2,12):2*s,p?(d>0?gold:d<0?sky:aqua):rgba(colors(i),.65))
     }
   }
 }
 ctx.restore();box(a,y,w,hh)
 let c=C[id]
 if(mode==='tips'||mode==='diff'||mode==='inputs')c=z.rows[gid]
 cross(X(c.x),Y(c.y),clamp(s*4.2,4,10))
 hit(a,y,w,hh,(u,v)=>{
  const x=(u-X(0))*flip/s,y=(v-Y(0))*flip/s
  if(mode==='diff'&&diff){
   let list=z.G.filter(i=>diff.counts[i]||diff.shifts[i])
   if(list.length)choose(best(list,i=>(x-z.rows[i].x)**2+(y-z.rows[i].y)**2))
  }else if(mode==='tips')choose(best(z.G,i=>(x-z.rows[i].x)**2+(y-z.rows[i].y)**2))
  else if(mode==='on'||mode==='off'){
   const i=nearest('cone',x,y);choose(i,outID(z.from(i).find(l=>key(outID(l))===mode+'G')))
  }else choose(nearest(pickMode,x,y))
 })
 return {X,Y,s,x,y,w:ww,h:hh}
}
function imageMap(){
 const pad=W<560?12:24,gap=W<560?10:23,w=(W-2*pad-gap)/2,h=(H-16)/2
 const entries=cfg.implant?[['Reference','NO DRIVE','object'],['Receptors','ADAPTED','retina'],['ON axons','PULSE','on'],['OFF axons','PULSE','off']]:[['Object','RIGHT FIELD','object'],['Retina','INVERTED','retina'],['ON axons','BRIGHTENING','on'],['OFF axons','DARKENING','off']]
 for(let [i,a]of entries.entries())fieldRect(pad+i%2*(w+gap),Math.floor(i/2)*(h+11),w,h,...a)
}
function eyePanel(){
 const pad=W<520?12:24
 const s=Math.min((W-2*pad)/31,H*.57/12.5),cx=(W-30*s)/2+5.5*s,cy=H*.275
 const X=x=>cx+x*s,Y=y=>cy-y*s
 const arc=(k,l,w=1)=>{
  let v=ray.model.surfaces[k],p=[]
  for(let i=-64;i<=64;i++){
    let y=l*i/64*w,delta=y*y/(v.r*(1+Math.sqrt(1-(1+v.q)*y*y/v.r**2)))
    p.push([X(v.x+delta),Y(y)])
  }
  return p
 }
 const cor=arc(0,5.35),end=arc(4,5.8)
 pathline([...cor,...end.slice().reverse()],null,1,'#0c252f',true)
 pathline([...cor,...arc(1,5.35,-1)],'#76b5bc',1.4,'#18404c',true)
 pathline([...arc(2,4.25),...arc(3,4.25,-1)],'#88d3d1',1.25,'#17404b',true)
 pathline(end,'#e2956b',3)
 for(const k of [-1,1])line(X(ray.model.stop),Y(4.4*k),X(ray.model.stop),Y(k*cfg.pupil*.5),gold,3)
 ctx.setLineDash([3,5]);line(pad,cy,W-pad,cy,muted);ctx.setLineDash([])
 for(let r of [...ray.rays,ray.sample]){
    const is=r===ray.sample
    let p=r.points.map(q=>[X(q[0]),Y(q[1])]);p[0]=[X(-5.4),p[0][1]+(p[1][1]-p[0][1])*2.6/(r.points[1][0]+8)]
    pathline(p,is?gold:rgba(sky,.36),is?2.1:1)
    if(is){
     for(let j of [1,2,4,5,6])dot(...p[j],2.5,gold)
     const u=(phase%5200)/5200*r.groupPs,a=r.cumulative.groupPs
     let i=a.findIndex(t=>t>u);if(i>0){let t=(u-a[i-1])/(a[i]-a[i-1]);glow(p[i][0]*(1-t)+p[i+1][0]*t,p[i][1]*(1-t)+p[i+1][1]*t,10,gold)}
    }
 }
 const K=W<520?10:13
 for(let [k,x,t] of [['Cornea',0,-1],['Lens',6,1],['Vitreous',15,-1],['Retina',23,1]])txt(k,X(x),Y(4.95*t),K,snow,'center',false)
 txt('Air',X(-4.5),Y(2.7),K,muted,'center',false)
 let top=H*.57,ht=H-top,mid=top+ht*.56,r=Math.min(ht*.38,W*.106),a=W*.17,b=W*.48
 line(pad,top,W-pad,top)
 txt('Choose ray',a,top+13,K,snow,'center',false)
 txt(cfg.rgb?'543 nm plane':'Image plane',b,top+13,K,snow,'center',false)
 dot(a,mid,r,'#1d464f');dot(a,mid,r*.86,navy);dot(a,mid,r,sky,true)
 for(let s of ray.rays)dot(a-s.pupil[1]*r,mid-s.pupil[0]*r,1.6,sky)
 cross(a-pupil[1]*r,mid-pupil[0]*r,5,gold)
 hit(a-r,mid-r,2*r,2*r,(x,y)=>{let u=(mid-y)/r,v=(a-x)/r,d=Math.max(1,Math.hypot(u,v));setPupil(u/d,v/d);controls()})
 const m=r/Math.max(10,ray.sample.missUm*1.1,trial.projection.r80*1.45)
 dot(b,mid,r,'#031116')
 for(let [x,y] of trial.projection.points)if(Math.hypot(x,y)*m<r)dot(b-y*m,mid-x*m,1,rgba(sky,.56))
 dot(b,mid,trial.projection.r80*m,muted,true)
 dot(b,mid,m*C[id].innerD/2,gold,true,1.4)
 cross(b-(ray.sample.hitUm[1]-C[id].y)*m,mid-(ray.sample.hitUm[0]-C[id].x)*m,4,snow)
 const x=W*.66
 txt('TRANSIT',x,top+ht*.21,K,muted)
 txt('≈ '+fix(ray.sample.groupPs,1)+' ps',x,top+ht*.41,W<520?16:24,gold,'left',false)
 txt('TARGET #'+id,x,top+ht*.65,K,muted)
 txt('Ø '+fix(C[id].innerD)+' µm',x,top+ht*.81,K+1,snow)
}
async function load3(){
 if(!T){
  if(!geoPromise)geoPromise=Promise.resolve(hub.mesh).then(buf=>{raw=buf;T=new Tissue($layer,buf,C)})
  await geoPromise
 }
 frame3();showFacts()
}
function frame3(){
 if(!T)return
 let v=[...path]
 const c=C[id]
 if(mode3==='pool')v.push(...z.rows[gid].list.flatMap(q=>q.route))
 if(mode3==='bundle')v.push(...z.G)
 if(mode3==='band')v.push(...C.filter(q=>Math.abs((q.sy??q.y)-c.y)<=14).map(q=>q.id))
 v=Array.from(new Set(v))
 T.frame(mode3==='bundle'?[147,0,68]:[mode3==='band'?154:97,c.y,163],mode3==='band'||mode3==='bundle'?694:540,mode3==='bundle'?305:383,.14,.09)
 for(let i of v){
  let a=palette[key(i)],q=path.includes(i)
  T.inks.set([...([1,3,5].map(j=>Math.round(parseInt(a.slice(j,j+2),16)*(q?1:.51)))),q?124:0],i*4)
 }
 T.filter(v,2);redraw=dirty=true
}
function retina3(){
 if(!T){txt('Unpacking 3D geometry…',W/2,H/2,13,muted,'center');return}
 if(dirty){T.setup();T.draw();dirty=false}
 let proj=a=>T.project(a).slice(0,2).map(v=>v/dpr)
 const c=C[id],a=A[gid],v=a.points.map(proj),q=a.points
 const x=phase%4200/4200*a.lengthUm
 let length=0
 for(let j=1;j<q.length;j++){
  let l=Math.hypot(...q[j].slice(0,3).map((v,i)=>v-q[j-1][i]))
  if(x>=length&&x<length+l){
    let t=(x-length)/l
    glow(v[j-1][0]*(1-t)+v[j][0]*t,v[j-1][1]*(1-t)+v[j][1]*t,10,colors(gid))
  }
  length+=l
 }
 if(mode3==='bundle'||mode3==='band')pathline(v,colors(gid),1.45)
 const labels=[[v.at(-1),'Cut',gold], [v[0],'Axon #'+gid,colors(gid)]]
 if(mode3!=='bundle')labels.push([proj([c.sx??c.x,c.sy??c.y,c.z]),classes[key(id)]+' #'+id,gold],[proj(c.terminal),'Terminal',aqua])
 for(let [[x,y],s,color] of labels){
   if(x<0||y<0||x>W||y>H)continue
   let w=s.length*7.7+14,a=clamp(x-w*.5,3,W-w-3),Y=clamp(y-38,2,H-24)
   line(x,y,a+w/2,Y+20,color);dot(x,y,3,color)
   block(a,Y,w,20,'#05141af5');txt(s,a+w/2,Y+10,12,color,'center')
 }
 let l=T.scale/dpr,units=[.5,1,2,5,10,20,50,100,200,500].filter(v=>v*l<=110).at(-1)||.1
 line(21,H-16,21+l*units,H-16,snow,2);txt(units+' µm',21,H-30,11,muted)
 txt(fmt(T.ids.length)+' cells',W-20,H-16,11,muted,'right')
}
function signals(){
 if(!trace){txt('Solving receptor…',W/2,H/2,14,snow,'center');return}
 const pulse=cfg.implant,[start,end]=exposure(),zoom=pulse&&zoomPulse
 const from=zoom?start-2:0,to=zoom?end+2:1200,span=to-from
 const rows=pulse?shiftCells().map(i=>['ΔV #'+i,'mV',[0,...pulse.samples.map(sample=>sample[i]),0],P.rgc(C[i])?gold:aqua,i]):
    [['Catch','R*/s',trace.catchRate,gold],['cGMP','µM',trace.cgmp,aqua],['Current','pA',trace.current,sky],['Receptor','mV',trace.voltages,gold]]
 for(let i of path.slice(1))rows.push(['#'+i,'mV',Array.from({length:301},(_,k)=>read('voltages',i,k)),palette[key(i)]])
 const pad=W<550?9:24,side=W<550?75:118,left=pad+side,w=W-left-pad,step=(H-23)/(rows.length+1)
 const X=t=>left+(t-from)/span*w
 const knots=pulse?[0,...pulse.times,1200]:null
 for(let [j,[title,units,data,color,site]] of rows.entries()){
   let u=j*step
   block(left,u,w,step-2,'#0c2129');block(X(start),u,X(end)-X(start),step-2,'#15303a')
   let lo=Math.min(...data),hi=Math.max(...data),k=nowF(),range=Math.max(1e-7,hi-lo)
   const Y=v=>u+step*(hi-lo<1e-7?.5:.80-.65*(v-lo)/range)
   const size=W<550?10:12
   const value=site==null?data[k]:VisionPhys.deltaAt(pulse,site,time)
   txt(title,pad,u+step*.28,size+1,snow,'left',false)
   txt(fix(value,Math.abs(value)>=1000?0:W<550?1:2)+' '+units,pad,u+step*.68,size,color)
   line(left,Y(data[0]),left+w,Y(data[0]),fog)
   ctx.save();ctx.beginPath();ctx.rect(left,u,w,step-2);ctx.clip()
   pathline(Array.from(data,(v,j)=>[X(site==null?j*4:knots[j]),Y(v)]),color,1.45)
   if(zoom&&site==null)for(let j=0;j<data.length;j++)if(j*4>=from&&j*4<=to)dot(X(j*4),Y(data[j]),1.6,color)
   dot(X(site==null?k*4:time),Y(value),3,color)
   ctx.restore()
 }
 let y=rows.length*step;txt('Spikes',pad,y+step/2,12,snow,'left',false)
 for(let a of spk(gid))if(a>=from&&a<=to)line(X(a),y+6,X(a),y+step-6,colors(gid),1.8)
 for(let j=0;j<=4;j++){
   const t=from+span*j/4
   txt(+t.toFixed(2)+(j===4?' ms':''),X(t),H-10,11,muted,j===0?'left':j===4?'right':'center')
 }
 for(let x of [start,end,...(!pulse&&cfg.stim==='reverse'?[500]:[])])line(X(x),0,X(x),H-23,'#b2ded74f')
 if(time>=from&&time<=to)line(X(time),0,X(time),H-23,snow)
 hit(left,0,w,H,u=>{const t=from+span*(u-left)/w;hub.seek(t);tick(t)})
}
function axonPanel(){
 const pad=W<510?11:24,gap=16,w=W-2*pad,H0=H*.41
 fieldRect(pad,0,(w-gap)/2,H0,'Cone inputs','EXCITATORY','inputs')
 fieldRect(pad+(w+gap)/2,0,(w-gap)/2,H0,'Active axons','AT CONE CENTERS','tips')
 const a=A[gid],y=H0+29,h=H*.21
 let L=zoomTip?a.tip[1]-12:-107,R=zoomTip?a.tip[1]+12:115
 const X=v=>pad+w*(v-L)/(R-L),Y=v=>y+h*(v-.3)/10.4
 txt('Axon tips',pad,y-14,14,snow,'left',false)
 txt((zoomTip?'24':'222')+' µm  /  y →   z ↓',W-pad,y-14,11,muted,'right')
 block(pad,y,w,h,pool)
 const list=tipOrder.filter(i=>A[i].tip[1]>=L&&A[i].tip[1]<=R)
 for(let i of list){
   const b=A[i].tip,hot=spk(i).some(t=>t+delay(i)<time&&t+delay(i)>time-32),c=showDist&&A[i].tipOverlaps.length?'#ff6f62':colors(i)
   let r=clamp(b[3]*Math.min(w/(R-L),h/10.4),1.2,7)
   dot(X(b[1]),Y(b[2]),r,rgba(c,showDist?(A[i].tipOverlaps.length?1:.2):hot?1:.34))
 }
 cross(X(a.tip[1]),Y(a.tip[2]),7)
 hit(pad,y,w,h,(u,v)=>choose(best(list,i=>(X(A[i].tip[1])-u)**2+(Y(A[i].tip[2])-v)**2)))
 let yr=y+h+30,h2=H-yr-16
 txt('1,448 spike trains',pad,yr-14,13,snow,'left',false);txt(showDist?'Red = overlap':'Time →',W-pad,yr-14,11,showDist?rust:muted,'right')
 block(pad,yr,w,h2,'#0c222c')
 const dx=w/1200
 for(let [j,i] of cutOrder.entries()){
   let yp=yr+(j+.5)*h2/z.G.length
   ctx.fillStyle=rgba(colors(i),.54)
   for(let t of spk(i))ctx.fillRect(pad+t*dx,yp,.85,.6)
 }
 const yp=yr+(cutOrder.indexOf(gid)+.5)*h2/z.G.length
 line(pad,yp,pad+w,yp,'#ffffff80')
 for(let x of spk(gid))line(pad+x*dx,yp-3,pad+x*dx,yp+3,snow,1.2)
 line(pad+dx*time,yr,pad+dx*time,H-16,snow)
 hit(pad,yr,w,h2,(u,v)=>choose(cutOrder[clamp(Math.floor((v-yr)/h2*z.G.length),0,z.G.length-1)]))
}
function brain(){
 if(!brainMap){
   const q=$('neuro'),svg=q.firstElementChild,s=Math.min((W-8)/780,H/475)
   Object.assign(q.style,{width:780*s+'px',height:475*s+'px',left:(W-780*s)/2+'px',top:(H-475*s)/2+'px'})
   let t=(phase%6800)/6800
   for(let [k,l,r,c] of [['rgcRoute',0,.47,gold],['lgnRoute',.54,.98,aqua]]){
     let a=$(k),p=a.getPointAtLength(a.getTotalLength()*clamp((t-l)/(r-l),0,1))
     let b=$(k+'Dot')
     if(!b){b=document.createElementNS('http://www.w3.org/2000/svg','circle');b.id=k+'Dot';b.setAttribute('fill',snow);b.setAttribute('stroke',c);b.setAttribute('stroke-width',3);svg.append(b)}
     b.setAttribute('cx',p.x);b.setAttribute('cy',p.y);b.setAttribute('r',t<l||t>r?0:5.6)
   }
   if(H-475*s>100){
    txt('ANATOMICAL SCHEMATIC',W*.5,24,11,muted,'center')
    txt('Axon #'+gid+' → LGN → left V1',W*.5,H-29,15,aqua,'center',false)
   }
   return
 }
 const {uMin,uMax,vMin,vMax}=foot,s=Math.min((W-82)/(uMax-uMin),(H-90)/(vMax-vMin))
 const X=u=>W/2+(u-(uMin+uMax)/2)*s,Y=v=>H/2-(v-(vMin+vMax)/2)*s
 const boundary=foot.outline.map(v=>[X(v.uMm),Y(v.vMm)])
 pathline(boundary,muted,1,pool,true)
 for(let u=-2;u<=2;u++){
  line(X(u),Y(vMin),X(u),Y(vMax),u===0?'#6b918f':fog)
  txt(''+u,X(u),Y(vMin)+14,11,muted,'center')
 }
 for(let v=-1;v<=1;v++){
  line(X(uMin),Y(v),X(uMax),Y(v),v===0?'#77ada6':fog)
  txt(''+v,X(uMin)-11,Y(v),11,muted,'right')
 }
 const [start,end]=responseWindow()
 for(let [k,p,m] of z.pairs){
  let c=cortex[p],a=P.count(spk(p),end,start),b=P.count(spk(m),end,start)
  let col=a===b?'#3c626b':rgba(a>b?sky:gold,.25+.75*clamp(Math.abs(a-b)/20,0,1))
  dot(X(c.uMm),Y(c.vMm),clamp(s*.052,1.7,13),col)
 }
 let u=inputTag.uMm,v=inputTag.vMm
 cross(X(u),Y(v),8)
 txt('Upper field · ventral V1',W/2,Y(vMax)-18,13,aqua,'center',false)
 txt('Lower field · dorsal V1',W/2,Y(vMin)+33,13,gold,'center',false)
 hit(X(uMin),Y(vMax),s*(uMax-uMin),s*(vMax-vMin),(x,y)=>{
  const i=best(z.cones,j=>(X(cortex[j].uMm)-x)**2+(Y(cortex[j].vMm)-y)**2)
  choose(i,outID(z.from(i).find(l=>key(outID(l))===(on(gid)?'onG':'offG'))))
 })
}
function effect(){
 if(cfg.implant){
   txt('Optical input is silenced.',W/2,H*.45,16,snow,'center',false)
   txt('Restore light to test a feature.',W/2,H*.55,13,aqua,'center',false)
   return
 }
 const pad=W<520?10:24,w=W-2*pad,gap=15,h=H*.57
 let im=fieldRect(pad,0,(w-gap)/2,h,'Input change','BEFORE BLUR','object')
 const i=diff?.cut.id??id,r=diff?.cut.radius??maskRadius
 let x=im.X(C[i].x),y=im.Y(C[i].y)
 if((diff?.cut.kind||cutMode)==='mask'){dot(x,y,r*im.s,'#778988cc');dot(x,y,r*im.s,snow,true)}
 else cross(x,y,6,aqua)
 fieldRect(pad+(w+gap)/2,0,(w-gap)/2,h,'Output effects','ALL AXONS','diff')
 const y0=h+13
 if(!diff){
  txt(testing?'Recomputing all 8,701 neurons…':'Choose Mask image or Hold receptor.',W/2,y0+H*.13,W<550?13:18,testing?gold:aqua,'center',false)
  txt('Reference · '+fmt(trial.stats.spikeCount)+' spikes',W/2,y0+H*.2,12,muted,'center')
  return
 }
 const height=H-y0-9
 for(let [j,[q,d]] of [['Lost',gold],['Gained',sky],['Shift ≥1 ms',aqua]].entries()){
  let x=pad+j*w/3;dot(x+4,y0+5,3,d);txt(q,x+13,y0+5,W<550?10:13,d,'left',false)
 }
 const start=pad+(W<550?80:135),width=W-pad-start
 for(let [j,sp]of [spk(gid),diff.spikes[gid]].entries()){
   let y=y0+height*(j===0?.37:.74),r=height*.12
   txt(j?'Changed':'Original',pad,y,12,snow,'left',false)
   block(start,y-r,width,2*r,pool)
   for(let v of sp)line(start+v/1200*width,y-r+2,start+v/1200*width,y+r-2,j?aqua:snow,1.5)
   line(start+time/1200*width,y-r,start+time/1200*width,y+r,rust)
 }
}
function render(){
 if(!trial||W<10||H<10)return
 pickzones=[]
 ctx.clearRect(0,0,W,H)
 ;[imageMap,eyePanel,retina3,signals,axonPanel,brain,effect,drawScan][view]()
}
function drawScan(){
 const pad=W<510?12:26,w=W-pad*2,gap=20,lw=(w-gap)/2
 if(decodeView){
  let h=H*.53,k=Math.min(w/270,h/160),x=W*.5,y=h*.5+6,xx=v=>x+k*v,yy=v=>y+k*v
  block(xx(-135),yy(-80),270*k,160*k,pool)
  for(let v=-6;v<=6;v++)line(xx(20*v),yy(-80),xx(20*v),yy(80),fog)
  for(let v=-3;v<=3;v++)line(xx(-135),yy(20*v),xx(135),yy(20*v),fog)
  for(let j of [...scan.test.keys(),testIndex]){
    let t=scan.test[j],r=j===testIndex,a=t.xy,b=t[condition],u=xx(a[0]),v=yy(a[1]),U=xx(b[0]),V=yy(b[1])
    line(u,v,U,V,r?snow:rgba(muted,.34),r?2:1)
    dot(u,v,r?4:2,aqua);dot(U,V,r?4:2,gold)
    if(r)cross(u,v,8)
  }
  hit(xx(-135),yy(-80),270*k,160*k,(u,v)=>{
    testIndex=best([...scan.test.keys()],j=>err([xx(scan.test[j].xy[0]),yy(scan.test[j].xy[1])],[u,v]));showFacts();redraw=true
  })
  txt('● True location',x-10,h+22,12,aqua,'right');txt('● Estimate',x+10,h+22,12,gold)
  let Y=h+50,keys=Object.keys(scan.score),ht=(H-Y-7)/keys.length
  let left=pad+(W<500?122:159),width=W-left-pad-74
  for(let [j,k]of keys.entries()){
    let c=k===condition?gold:muted,y=Y+(j+.5)*ht
    if(k===condition)block(pad-3,y-ht*.5,w+6,ht,pool)
    let b=scan.score[k][1]
    txt(decoders[k],pad,y,W<500?11:13,c,'left',false)
    block(left,y-3,width,6,fog);block(left,y-3,b/Math.max(...Object.values(scan.score).map(s=>s[1]))*width,6,c)
    txt(fix(b)+' µm',W-pad,y,W<500?10:12,c,'right')
    hit(pad,y-ht/2,w,ht,()=>{condition=k;showFacts();redraw=true})
  }
  return
 }
 const high=Math.max(0,...scan.counts[gid].map(v=>Math.max(v[1],v[2]))),peak=Math.max(1,high),small=W<535,side=small?w:lw
 let top=small?H*.69:H*.62,size=Math.min(side/27,((small?top*.5:top)-28)/16)
 for(let j=0;j<2;j++){
  const x=pad+(small?0:j*(side+gap))+(side-size*27)/2,y=(small?j*top*.5:0)+27
  let color=j?gold:sky
  txt(j?'After reversal':'After brightening',x,y-14,small?12:15,snow,'left',false)
  txt(j?'500–880 ms':'120–500 ms',x+27*size,y-14,small?10:12,color,'right')
  block(x,y,size*27,size*16,'#07141c')
  for(let r=0;r<432;r++){
     let v=countsAt(r)[1+j],a=x+(r%27)*size,b=y+Math.floor(r/27)*size
     block(a,b,size-.75,size-.75,v?rgba(color,.16+.84*Math.sqrt(v/peak)):'#16303a')
     if(r===spot)box(a,b,size,size,snow)
  }
  let a=z.rows[gid];cross(x+(135+a.x)*size/10,y+(80+a.y)*size/10,4,muted)
  hit(x,y,size*27,size*16,(u,v)=>{spot=clamp(Math.floor((u-x)/size),0,26)+27*clamp(Math.floor((v-y)/size),0,15);showFacts();redraw=true})
 }
 let bottom=small?top:27+size*16
 const params=scan.events[gid][spot]||[],X=t=>pad+w*t/1200
 let y=bottom+(H-bottom)*.47,hh=Math.max(26,(H-bottom)*.33)
 txt('Site '+(spot+1)+' · '+params.length+' spikes',pad,y-18,small?11:14,snow,'left',false)
 txt('Peak '+high+' / phase',W-pad,y-18,small?10:12,muted,'right')
 block(pad,y,w,hh,pool)
 for(let [a,b,c]of [[120,500,sky],[500,880,gold]])block(X(a),y,X(b)-X(a),hh,rgba(c,.14))
 for(let t of params){let x=t/1e6;line(X(x),y+3,X(x),y+hh-3,x<500?sky:x<880?gold:snow,1.6)}
 for(let a of [0,120,500,880,1200])txt(a+'',X(a),y+hh+14,11,muted,a===0?'left':a===1200?'right':'center')
}

init()
return {configure,receive,resize,loop,choose,goto,exportMenu,guide,links,rayDetails,showSettings,refreshGeometry,frame3,
 get gid(){return gid},get id(){return id}, get time(){return time},get camera(){return T},
 get route(){return path},get view(){return view},get trace(){return trace},
 get busy(){return busy},get blocked(){return $('dialog').open},
 get condition(){return condition},get tipOrder(){return tipOrder},get foot(){return foot},
 get change(){return diff},get score(){return scoreValue},get frame(){return spot},get ray(){return ray},
 get scansReady(){return !!scan},readyScans(a,b){smallScan=a;wideScan=b;scan=wide?wideScan:smallScan},
 dialog,save,dispatch,mark(){redraw=dirty=true}
}
}
