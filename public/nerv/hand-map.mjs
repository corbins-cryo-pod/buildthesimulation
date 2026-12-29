import {DIGITS,SECTIONS,ROOTS,stimulus} from './population.mjs'
import {pads,bases,plate,colors} from './hand-plate.mjs'

// [x, y, nerve, short caption]. Section names and keys come from the population.
const sites={
 median:[218,457,'median','Median'],ulnar:[139,457,'ulnar','Ulnar'],
 radial:[258,444,'radial','Radial'],wrist:[186,490,'neutral','Whole wrist'],
 palmarMedian:[202,447,'median','Palmar median'],palmarUlnar:[115,443,'ulnar','Palmar ulnar'],
 dorsalUlnar:[116,450,'ulnar','Dorsal ulnar'],pin:[202,458,'neutral','Articular'],
 foreMedian:[220,526,'median','Forearm'],foreUlnar:[141,526,'ulnar','Forearm'],foreRadial:[254,526,'radial','Forearm'],
 outletMedian:[214,414,'median','Carpal outlet'],outletUlnar:[136,412,'ulnar','Guyon outlet'],
 thenar:[272,382,'median','Thenar'],deepUlnar:[178,362,'ulnar','Deep ulnar'],superficialUlnar:[112,318,'ulnar','Sup. ulnar'],
 branchRadial1:[318,339,'radial','Radial 1'],branchRadial2:[255,331,'radial','Radial 2'],branchRadial3:[184,290,'radial','Radial 3']
}
for(let d=1;d<=5;d++){
 const nerve=d===5?'ulnar':d===4?'neutral':'median'
 sites['tips'+d]=[...pads[d],nerve,DIGITS[d]+' tip']
 sites['digital'+d]=[...bases[d],nerve,'Digital pair']
}
const dorsalKey=k=>/^(radial|branchRadial|foreRadial|dorsalUlnar|pin)/.test(k)
const groups=[
 ['Wrist',['wrist','median','ulnar','radial','palmarMedian','palmarUlnar','dorsalUlnar','pin']],
 ['Palm',['outletMedian','outletUlnar','thenar','deepUlnar','superficialUlnar']],
 ['Back of hand',['branchRadial1','branchRadial2','branchRadial3']],
 ['Distal forearm',['foreMedian','foreUlnar','foreRadial']],
 ['Arm',['armMedian','armUlnar','armRadial']],['Plexus',['lateral','medial','posterior','upper','middle','lower']]
]
const section=(k,label=SECTIONS[k])=>`<button data-cut="${k}" aria-label="${SECTIONS[k]}" title="${SECTIONS[k]}">${label}</button>`
function directory(){
 return `<div class="cut-index" id="sectionIndex"><section><h3>Fingers</h3>${DIGITS.slice(1).map((name,i)=>`<div class="cut-row"><b>${name}</b>${section('digital'+(i+1),'Pair')}${section('tips'+(i+1),'Tip')}</div>`).join('')}</section>
 ${groups.map(([heading,keys])=>`<section><h3>${heading}</h3>${keys.map(k=>section(k)).join('')}</section>`).join('')}
 <section class="roots"><h3>Spinal nerves, ganglia and roots</h3>
 ${ROOTS.map(l=>`<div class="cut-row"><b>${l}</b>${['mixed','drg','dorsal','ventral'].map((k,i)=>section(k+l,['Mixed','Ganglion','Dorsal','Ventral'][i])).join('')}</div>`).join('')}</section></div>`
}
export const mapTemplate=()=>`<div class="handbox">
 <div class="band map-head"><b>Right hand</b><button id="wristCut" data-cut="wrist">Whole wrist</button><button id="allCuts" aria-haspopup="dialog">All ${Object.keys(SECTIONS).length} sections ↗</button></div>
 <div id="mapDock"><div id="plateHolder">
 <div id="hand" role="group" aria-label="Right hand section map"></div>
 <div class="map-face"><button id="palmFace">Palm</button><button id="backFace">Back</button><button id="seePath" title="Locate the section in 3D">3D ↗</button></div>
 </div></div>
 <div class="trial-info"><span id="siteName" hidden></span><span id="mapPhase"></span><span id="mapLoad"></span></div>
 </div>
 <dialog id="cutDialog" aria-labelledby="cutTitle">
 <div class="cut-title"><h2 id="cutTitle">Right upper limb</h2><button id="closeCuts">Close ×</button></div>
 <div class="cut-browser"><div class="cut-left"><div id="largeDock"></div>
 <p id="cutPreview"></p><p class="cut-hint">The double circle marks the section. Gold rings show trial targets. Dashed lines indicate deep or far-side branches. Positions are approximate. Use Trial to change contact.</p><div class="cut-index" id="rootDock"></div></div>${directory()}</div>
 </dialog>`

export function mountHand(ui,{open,route}){
 const $=id=>ui.getElementById(id),map=$('hand'),dlg=$('cutDialog')
 let key='',dorsal=false,digit=2,shown='',lastArgs,moveTo
 const cuts=Array.from(ui.querySelectorAll('[data-cut]'))
 const wide=matchMedia('(min-width:1051px)')
 const roots=dlg.querySelector('.roots')
 function placeRoots(){(wide.matches?$('rootDock'):$('sectionIndex')).append(roots)}
 const mirror=x=>dorsal?430-x:x
 const target=(x,y,k,body='',extra='')=>`<button class="${body?'leader':'landmark'} ${extra}" data-site="${k}" aria-label="${SECTIONS[k]}" title="${SECTIONS[k]}" style="left:${(x+61)/8.6}%;top:${y/5.5}%;--track:${colors[sites[k][2]]}"${k===key?' aria-current="location"':''}>${body}</button>`
 function paint(){
   const d=/^(digital|tips)/.test(key)?+key.at(-1):digit
   const ids=dorsal?['branchRadial3','branchRadial2','branchRadial1','radial','pin','dorsalUlnar']:['tips'+d,'digital'+d,'thenar','radial','median','ulnar']
   const slot={outletMedian:4,palmarMedian:4,foreMedian:4,deepUlnar:2,superficialUlnar:2,outletUlnar:5,palmarUlnar:5,foreUlnar:5,foreRadial:3}
   if(Object.hasOwn(slot,key)&&dorsal===dorsalKey(key))ids[slot[key]]=key
   const labels=[],lines=[],visible=new Set()
   const marker=(k,x,y)=>{
     visible.add(k)
     const color=colors[sites[k][2]]
     const here=k===key
     const isTip=k.startsWith('tips')
     const mark=`<g data-mark="${k}"><circle cx="${x}" cy="${y}" r="${here?13:isTip?7:9}" fill="${here?color:'#fffdf3'}" stroke="${color}" stroke-width="4"/>
     ${here?`<circle cx="${x}" cy="${y}" r="20" fill="none" stroke="${color}" stroke-width="3.5"/><circle cx="${x}" cy="${y}" r="5" fill="white"/>`:''}</g>`
     labels.push(target(x,y,k,'',isTip?'pad':''))
     return mark
   }
   const marks=[]
   ids.forEach((k,i)=>{
     const [u,y,n,label]=sites[k],x=mirror(u),v=44+i*92
     const elbow=!dorsal&&k==='ulnar'?' L179 513':!dorsal&&k==='median'?' L280 464':dorsal&&k==='branchRadial1'?' L292 358':''
     const path=`M${x} ${y}${elbow} L${Math.max(432,x+20)} ${v} H480`
     lines.push(`<g data-line="${k}"><path d="${path}" stroke="#fcf9ef" stroke-width="6"/><path d="${path}" stroke="${colors[n]}" stroke-width="${k===key?3.8:2.3}"/></g>`)
     marks.push(marker(k,x,y))
     labels.push(target(485,v,k,label))
   })
   if(!dorsal)for(let j=1;j<=5;j++)for(const kind of ['tips','digital']){
     const k=kind+j
     if(!visible.has(k))marks.push(marker(k,...sites[k]))
   }
   if(key==='wrist')marks.push(marker('wrist',mirror(186),490))
   const wrist=key==='wrist'?'<path d="M101 470v20h168v-20" stroke="#302820" fill="none" stroke-width="4"/>':''
   map.innerHTML=`<svg viewBox="-61 0 860 550" aria-hidden="true">${plate(dorsal)}<g fill="none">${lines.join('')}</g>${wrist}${marks.join('')}
   <g id="contactRings" fill="#eaa915" fill-opacity=".24" stroke="#b57800" stroke-width="4"><circle id="primaryPad"/><circle id="gripPad"/></g>
   <g id="hoverCut" display="none"><circle r="23" fill="#fff" fill-opacity=".7" stroke="#111" stroke-width="4"/><circle r="10" fill="#111"/></g></svg>${labels.join('')}`
   $('seePath').title='Locate '+SECTIONS[key]+' in 3D'
   $('palmFace').setAttribute('aria-pressed',!dorsal)
   $('backFace').setAttribute('aria-pressed',dorsal)
   for(const b of cuts)if(b.dataset.cut===key)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current')
   preview()
   if(lastArgs)contact(...lastArgs)
 }
 function contact(t,opts){
   const f=stimulus(t,opts),active=opts.scenario!=='rest'
   const ourSide=dorsal===(opts.surface==='dorsal')
   const [x,y]=pads[opts.digit],r=14+Math.min(20,(f.depth+f.force*.3)*11)
   $('primaryPad').setAttribute('cx',mirror(x+(opts.x||0)*12+(opts.scenario==='edge'?f.position*1.4:0)))
   $('primaryPad').setAttribute('cy',y+(opts.y||0)*12+(f.slip||0)*3)
   $('primaryPad').setAttribute('r',active&&ourSide?r:0)
   const second=pads[opts.digit===1?2:1]
   $('gripPad').setAttribute('cx',mirror(second[0]))
   $('gripPad').setAttribute('cy',second[1])
   $('gripPad').setAttribute('r',ourSide&&opts.scenario==='grip'&&f.depth>0?r*.86:0)
   const phase=f.phase+(active?' · '+DIGITS[opts.digit]+(ourSide?'':dorsal?' palm':' back'):'')
   if(phase!==shown){$('mapPhase').textContent=phase;shown=phase}
   const load=`${f.force.toFixed(2)} N normal  ·  ${f.shear.toFixed(2)} N shear`
   if($('mapLoad').textContent!==load)$('mapLoad').textContent=load
 }
 function preview(k){
   if(!key)return
   $('cutPreview').textContent=SECTIONS[k||key]
   $('siteName').hidden=!k||dlg.open
   $('siteName').textContent=k?SECTIONS[k]:''

   const site=sites[k],focus=$('hoverCut')
   if(!site){focus.setAttribute('display','none');return}
   const [x,y]=site
   focus.setAttribute('display','inline')
   focus.setAttribute('transform',`translate(${mirror(x)} ${y})`)
 }
 function showFace(isBack){
   dorsal=isBack
   paint()
 }
 function choose(k){
   moveTo=undefined
   if(dlg.open)dlg.close()
   if(k===key){showFace(dorsalKey(k));return}
   open(k)
 }
 $('palmFace').onclick=()=>showFace(false)
 $('backFace').onclick=()=>showFace(true)
 $('seePath').onclick=()=>{
   if(dlg.open)dlg.close()
   route(!sites[key]?(/^(mixed|drg|dorsal|ventral)/.test(key)?'roots':key.startsWith('arm')?'limb':'plexus'):
      /^(median|ulnar|wrist|fore|outlet|palmar|pin|dorsalUlnar|radial)/.test(key)?'wrist':dorsal?'dorsal':'hand')
 }
 $('allCuts').onclick=()=>{
   placeRoots()
   wide.addEventListener('change',placeRoots)
   $('largeDock').append($('plateHolder'))
   dlg.showModal()
   preview()
   dlg.querySelector('[data-cut][aria-current]')?.scrollIntoView({block:'nearest'})
 }
 $('closeCuts').onclick=()=>dlg.close()
 dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()})
 dlg.addEventListener('close',()=>{
   wide.removeEventListener('change',placeRoots)
   $('mapDock').append($('plateHolder'))
   if(moveTo!==undefined)showFace(moveTo)
   moveTo=undefined
   preview()
 })
 for(const b of cuts){
   const k=b.dataset.cut
   b.onclick=()=>choose(k)
   b.onpointerenter=b.onfocus=()=>{
     if(dlg.open&&sites[k]&&k!=='wrist'&&dorsal!==dorsalKey(k)){
       moveTo??=dorsal;showFace(dorsalKey(k))
     }
     preview(k)
   }
   b.onpointerleave=b.onblur=()=>preview()
 }
 map.onclick=e=>{const k=e.target.closest('[data-site]')?.dataset.site;if(k)choose(k)}
 map.onpointerover=map.onfocusin=e=>preview(e.target.closest('[data-site]')?.dataset.site)
 map.onpointerleave=map.onfocusout=()=>preview()
 return function tick(t,opts,station){
   lastArgs=[t,opts]
   if(key!==station||digit!==opts.digit){
     digit=opts.digit
     key=station
     moveTo=undefined
     dorsal=dorsalKey(key)
     paint()
   }else contact(t,opts)
 }
}
