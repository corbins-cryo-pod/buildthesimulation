import {ROOTS,SECTIONS,DIGITS,describe} from './population.mjs'
import {num,idText,escapeHtml as esc,clamp,bounds} from './common.mjs'

// Coordinates in the project's BodyParts3D V4 frame, in mm. Regional paths
// interpolate between landmarks. The arclength clock uses the population model.
const TIPS=[[-261,-492,48],[-318,-509,74],[-307,-572,90],[-277,-581,98],[-250,-571,98],[-224,-557,84]]
const BASE=[[-259,-476,43],[-294,-466,55],[-285,-513,47],[-268,-512,48],[-247,-506,47],[-231,-503,49]]
const CORD=['lateral','medial','posterior'],TRUNK=['upper','middle','lower']
const offset=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z]
const interp=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
const points={
 median:[-260,-435,38],ulnar:[-232,-438,43],radial:[-282,-435,12],pin:[-254,-438,9],
 palmarMedian:[-273,-435,42],dorsalUlnar:[-226,-437,14],palmarUlnar:[-227,-436,41],
 thenar:[-278,-464,48],deepUlnar:[-242,-469,36],superficialUlnar:[-232,-467,48],
 outletMedian:[-262,-456,42],outletUlnar:[-234,-457,43],
 armMedian:[-194,-105,6],armUlnar:[-184,-110,-15],armRadial:[-212,-106,-35],
 foreMedian:[-238,-343,26],foreUlnar:[-212,-345,18],foreRadial:[-262,-340,-2],
 lateral:[-128,75,6],medial:[-119,62,-3],posterior:[-135,67,-11],
 upper:[-70,132,-5],middle:[-73,126,-10],lower:[-72,117,-16]
}
for(let j=1;j<6;j++){points['tips'+j]=TIPS[j];points['digital'+j]=offset(BASE[j],-4,0,3)}
for(let j=1;j<=3;j++)points['branchRadial'+j]=offset(points.radial,2*(j-2),-5,j-2)
const levels=[]
for(let [j,L] of ROOTS.entries()){
 let y=176-j*15,z=-21-j*4
 levels.push([-3,y,z-5])
 points['drg'+L]=[-24,y-2,z+2];points['dorsal'+L]=[-10,y,z-8]
 points['ventral'+L]=[-10,y,z];points['mixed'+L]=[-35,y-6,z+7]
}
const presets={
 limb:[[-172,-198,8],896,-1.20,0,0],hand:[[-268,-500,50],209,Math.PI,-.07,.04],
 wrist:[[-255,-438,29],94,-.06,-.36,.18],plexus:[[-82,113,-9],196,-.36,-.17,-.15],
 roots:[[-18,143,-31],99,0,-.6,-.22],dorsal:[[-268,-500,50],205,Math.PI,3.12,-.1]
}
const titles={limb:'Whole limb',hand:'Palm',dorsal:'Dorsum',wrist:'Wrist',plexus:'Plexus',roots:'Roots'}
const skeleton=['#e5c99d','#c5866b','#69c8ca'],tint=['#f0bd66','#78c6be','#bcabec']
const elbow=[[-207,-196,12],[-195,-202,-32],[-247,-191,-15]]
const armKeys=['armMedian','armUlnar','armRadial'],foreKeys=['foreMedian','foreUlnar','foreRadial']
export function stationPoint(key){return points[key]?.slice()}
export function routeFor(p,d){
 const id=d.id,j=p.root[id],k=p.nerve[id],out=d.direction==='Efferent',sym=d.group==='sympathetic'
 const end=d.digit?offset(TIPS[d.digit],d.rf[0]*.45,0,p.region[id]===1?-17:0):
   k<6?p.region[id]===2?(k?[-242,-490,38]:[-284,-479,54]):points[k===0?'outletMedian':'superficialUlnar']:
   k===6?[-254,-445,11]:k<10?[-219,-286,12]:k===11?[-162,44,-55]:[-194,-132,-22]
 const origin=sym?[-32,129,-3]:offset(levels[j],0,0,out?4:-4)
 const route=[{pos:out?origin:end,delay:0}]
 for(let a of d.stations){
   const coord=points[a.key];if(!coord)continue
   if(Math.abs(route.at(-1).delay-a.delay)<.00001)route.pop()
   route.push({key:a.key,pos:coord,delay:a.delay})
 }
 const tail=route.at(-1)
 route.push({pos:out?end:origin,delay:tail.delay+Math.max(.001,(d.length-d.stations.at(-1).distance)/(p.velocity[id]*(out?1:d.internode?.87:.7)))})
 return route
}

export async function mountAtlas(el,{T,p,s,id,d,train,loadScaffold,openStation,companion,tr,index,viewState}){
 const sc=await loadScaffold()
 if(!el.isConnected)return
 const vector=a=>new T.Vector3(...a)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,4600)
 const groups={},lines=[],body=[],labels=[],shapes=[],pick=[]
 el.innerHTML=`<div class="at-cameras group">${Object.keys(titles).map(k=>`<button data-camera="${k}">${titles[k]}</button>`).join('')}
 <span style="flex:1"></span>
 <button id="aPlus" aria-label="Zoom in">＋</button><button id="aMinus" aria-label="Zoom out">−</button></div>
 <div class="at-scene"><canvas class="at-gl"></canvas><canvas class="at-label" tabindex="0" aria-label="Anatomical route. Drag to orbit, shift drag to pan. Arrow keys rotate."></canvas>
 <output class="at-name"></output></div>
 <div class="at-option group">${Object.entries({bone:'Bones',muscle:'Muscle & tendon',skin:'Skin',nerves:'Neighboring nerves',vessels:'Vessels',roots:'Ganglia & roots',labels:'Labels',pin:'Pinned parent'}).map(([k,name])=>`<label><input type="checkbox" data-anat="${k}" ${k==='pin'?'':'checked'}> ${name}</label>`).join('')}
 <select aria-label="Functional territories" id="atMap"><option value="none">No overlay</option><option value="nerve">Skin nerves</option><option value="level">Dermatomes</option><option value="motor">Myotomes</option></select></div>
 <div class="row"><h2>${idText(id)} · ${esc(d.name)}</h2><div class="fine">${esc(d.origin)} → ${esc(d.terminus)}</div></div>
 <div class="at-hops">${d.stations.map(a=>`<button data-hop="${a.key}" aria-pressed="${a.key===s.key}">${esc(a.name)} <b>${num(a.delay*Math.pow(1.3,(37-tr.options.temperature)/10),2)} ms</b></button>`).join('')}</div>
 <p class="fine" id="at-caption"></p><p class="fine">Drag to orbit · Shift-drag to pan · Wheel to zoom · Click an anatomical label to open its section. Curves interpolate landmarks. Highlighted axons and terminals are enlarged. Locations are inferred. Pulses follow the modeled station delays. <a href="https://lifesciencedb.jp/bp3d/" target="_blank" rel="noopener">BodyParts3D</a>, © Database Center for Life Science, <a href="https://creativecommons.org/licenses/by-sa/2.1/jp/" target="_blank" rel="noopener">CC BY-SA 2.1 Japan</a>. Decimated V4 surfaces via Kevin-Mattheus-Moerman.</p>`
 const $=sel=>el.querySelector(sel),screen=$('.at-label'),g=screen.getContext('2d')
 let gl
 try{
   const canvas=$('.at-gl'),context=canvas.getContext('webgl2',{alpha:true,antialias:true})
   if(context){gl=new T.WebGLRenderer({canvas,context,antialias:true,alpha:true});gl.outputColorSpace=T.SRGBColorSpace}
 }catch{}
 const light=new T.DirectionalLight(0xfff3cc,2.5)
 light.position.set(-90,300,400)
 scene.add(new T.HemisphereLight(0xfff5e6,0xb4c6db,1.65),light)
 function group(name){
   if(!groups[name]){groups[name]=new T.Group();scene.add(groups[name])}
   return groups[name]
 }
 function mesh(layer,geom,color,alpha=1){
   let mat=new T.MeshStandardMaterial({color,transparent:alpha<1,opacity:alpha,depthWrite:alpha>=1,side:T.DoubleSide,roughness:.63})
   const m=new T.Mesh(geom,mat);group(layer).add(m);return m
 }
 for(let m of sc.meshes){
   if(!['skin','muscle','bone'].includes(m.category))continue
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(m.positions,3));geo.setIndex(m.indices);geo.computeVertexNormals()
   const i=['bone','muscle','skin'].indexOf(m.category)
   let alpha=[.57,.28,.085][i]
   const obj=mesh(m.category,geo,skeleton[i],alpha)
   body.push({obj,m,layer:m.category,alpha,color:skeleton[i]})
 }
 function tube(layer,pts,r,color,alpha=1){
   const path=new T.CatmullRomCurve3(pts.map(vector),false,'centripetal')
   const n=Math.max(10,pts.length*5)
   const geo=new T.TubeGeometry(path,n,r,7,false)
   const obj=mesh(layer,geo,color,alpha)
   lines.push({layer,pts:path.getPoints(n),r,color,alpha,obj});return obj
 }
 function ell(layer,at,rad,color,alpha=1){
   const obj=mesh(layer,new T.SphereGeometry(1,18,11),color,alpha)
   obj.position.set(...at);obj.scale.set(...rad)
   shapes.push({layer,at:vector(at),rad,color,alpha});return obj
 }
 function label(key,txt,views,pos=points[key]){labels.push({key,txt,pos:vector(pos),views})}


 for(let [n,nerve] of ['median','ulnar','radial'].entries()){
   const a=points[armKeys[n]],b=points[foreKeys[n]],w=points[nerve],cord=points[CORD[n]]
   tube('nerves',[cord,offset(cord,-30,-59,-2),a,elbow[n],b,w],[2,1.7,1.35][n],tint[n])
   label(nerve,['Median','Ulnar','Superficial radial'][n],['wrist','hand','dorsal'])
   label(armKeys[n],['Median','Ulnar','Radial'][n],['limb'],interp(elbow[n],b,.25+n*.27))
   if(!n)tube('nerves',[points.medial,[-144,48,1],[-158,16,4]],1.65,tint[0])
   if(n<2)tube('nerves',[w,points[n?'outletUlnar':'outletMedian'],points[n?'superficialUlnar':'thenar']],1.36,tint[n])
 }
 for(let j=1;j<=5;j++){
   const B=BASE[j],end=TIPS[j]
   for(let side of [-1,1]){
     const median=j<4||j===4&&side<0,a=points[median?'outletMedian':'outletUlnar']
     let q=offset(B,side*5.5,2,1),v=offset(end,side*4,0,-1)
     tube('nerves',[a,interp(a,q,.6),q,interp(q,v,.72),v],.7,tint[median?0:1])
     tube('vessels',[offset(a,1),offset(q,1),offset(v,1)],.38,'#e76852',.7)
     if(j!==1)tube('muscle',[[-243+j*1.4+side,-367,26],[-269+j*3+side*1.9,-439,34],offset(B,side*1.1,0,-5),offset(end,side>0?1:-1,side>0?18:4,-7)],1.43,'#eacfa6',.66)
   }
   if(j===1)tube('muscle',[[-260,-356,29],[-268,-439,33],B,offset(end,0,5,-8)],1.45,'#eacfa6',.7)
   const dors=j<4?points.radial:points.dorsalUlnar
   tube('nerves',[dors,offset(B,0,0,-24),offset(end,0,9,-22)],.62,tint[j<4?2:1])
   tube('muscle',[[-245-j*2,-384,1],[-273+j*6,-439,6],offset(B,0,0,-20),offset(end,0,6,-21)],1.13,'#e1c5a7',.5)
   label('digital'+j,DIGITS[j],['hand','dorsal'],end)
 }
 for(let [a,b,c,clr] of [['foreMedian','palmarMedian',[-280,-481,52],0],['foreUlnar','dorsalUlnar',[-235,-481,12],1],['foreUlnar','palmarUlnar',[-230,-487,46],1],['outletUlnar','deepUlnar',[-265,-487,37],1]]){
   tube('nerves',[points[a],points[b],c],.83,tint[clr])
 }
 tube('vessels',[[-210,-306,21],[-227,-432,42],[-238,-472,46],[-265,-484,48],[-288,-471,56],[-279,-434,34],[-251,-308,15]],1.44,'#cf5146',.9)
 ell('muscle',[-285,-474,51],[13,27,6],'#b75441',.56).rotation.z=-.46
 ell('muscle',[-232,-474,41],[8,28,6],'#b75441',.5).rotation.z=.18
 for(let key of ['outletMedian','outletUlnar','palmarMedian','dorsalUlnar','thenar','pin'])label(key,SECTIONS[key],['wrist'])
 tube('roots',[offset(levels[0],3,37,10),...levels.map(c=>offset(c,3)),offset(levels[4],3,-36,-9)],6.3,'#d1b796',.86)
 for(let [i,L] of ROOTS.entries()){
   let a=points['mixed'+L],b=points['drg'+L],c=points['dorsal'+L],f=points['ventral'+L],stem=offset(b,0,2,-1)
   const trunk=points[TRUNK[i<2?0:i===2?1:2]]
   tube('nerves',[trunk,a],2.12,'#f1cb89')
   tube('roots',[a,stem,c,offset(levels[i],0,0,-4)],1.58,'#79d1bf')
   tube('roots',[a,offset(b,1,-3,5),f,offset(levels[i],0,0,4)],1.27,'#e68462')
   ell('roots',b,[5.5,3.2,3.1],'#75b7a4',.95)
   for(let j=-2;j<=2;j++)for(let vent of [false,true]){
     tube('roots',[vent?f:c,offset(levels[i],-4,j*1.1,vent?3:-3),offset(levels[i],-2,j*1.65,vent?4:-4)],.38,vent?'#e68462':'#79d1bf')
   }
   label('drg'+L,L+' ganglion',['roots','plexus'])
   if(L===d.rootLevel){
     label('ventral'+L,L+' ventral root',['roots']);label('dorsal'+L,L+' dorsal root',['roots'])
     label('mixed'+L,L+' spinal nerve',['roots'])
   }
 }
 for(let [i,key] of TRUNK.entries()){
   const a=points[key]
   for(let b of [points[CORD[i===2?1:0]],points.posterior]){
     tube('nerves',[a,offset(interp(a,b,.45),0,i*2,b===points.posterior?-4:5),b],1.84,'#e3bd71')
   }
   label(key,['Upper','Middle','Lower'][i]+' trunk',['plexus'])
   label(CORD[i],['Lateral','Medial','Posterior'][i]+' cord',['plexus'])
 }
 label('median','Wrist',['limb']);label('upper','Brachial plexus',['limb'])
 if(d.group!=='sympathetic')label((d.group==='motor'?'ventral':'drg')+d.root,d.root+(d.group==='motor'?' motor root':' ganglion'),['limb'])
 if(d.digit)label('tips'+d.digit,DIGITS[d.digit],['limb'])
 const path=routeFor(p,d),line=new T.CatmullRomCurve3(path.map(a=>vector(a.pos)))
 const adj=Math.pow(1.3,(37-tr.options.temperature)/10)
 const latencies=path.map(a=>a.key===s.key?tr.delays[index]:a.delay*adj)
 const pin=routeFor(p,describe(p,companion))
 const pinCurve=new T.CatmullRomCurve3(pin.map(a=>vector(a.pos)))


 let w=0,h=0,ratio=1,dirty=true,scale,center,span,roll,yaw,pitch,drag,camera
 let cache=document.createElement('canvas'),ink=cache.getContext('2d')
 const visible={},tmp=new T.Vector3()
 const xy=v=>{tmp.copy(v).project(cam);return [(tmp.x+1)*w/2,(1-tmp.y)*h/2]}
 function caption(){
   const intro=gl?'3D atlas':'Software projection'
   $('#at-caption').textContent=intro+' · '+({
     none:'Median nerve in gold, ulnar in turquoise and radial in violet. The bright line traces your selected parent. The plane marker shows the current section.',
     nerve:'Palmar territories overlap. Ring finger branches can join across nerves. Dorsal coloring indicates the proximal phalanges only.',
     level:'Approximate segments for digital skin, with substantial overlap across neighboring levels. Refer to the selected parent for assignment probabilities.',
     motor:'Intrinsic hand muscles receive overlapping C8–T1 input. Myotomes labeled by action. Tendons transmit force from the forearm.'
   })[$('#atMap').value]
 }
 function preset(k){
   let pt;camera=k;[pt,span,roll,yaw,pitch]=presets[k];center=vector(pt);dirty=true
   for(let b of el.querySelectorAll('[data-camera]'))b.setAttribute('aria-pressed',b.dataset.camera===k)
 }
 function resize(){
   w=screen.clientWidth;h=screen.clientHeight
   ratio=Math.min(2,devicePixelRatio||1)
   screen.width=cache.width=Math.round(w*ratio);screen.height=cache.height=Math.round(h*ratio)
   if(gl){gl.setSize(w,h,false);gl.setPixelRatio(ratio)}
   g.setTransform(ratio,0,0,ratio,0,0);ink.setTransform(ratio,0,0,ratio,0,0);dirty=true
 }
 function drawPath(pts,c,width,opacity=1){
   ink.beginPath()
   for(let v of pts)ink.lineTo(...xy(v))
   ink.strokeStyle=c;ink.lineWidth=width;ink.globalAlpha=opacity;ink.stroke();ink.globalAlpha=1
 }
 function marker(x,y,r,c,alpha=1){
   ink.globalAlpha=alpha;ink.fillStyle=c;ink.beginPath();ink.arc(x,y,r,0,2*Math.PI);ink.fill();ink.globalAlpha=1
 }
 function software(){
   for(let {m,color,layer,alpha} of body){
     if(!visible[layer])continue
     const v=[],pos=m.positions,ix=m.indices
     for(let j=0;j<pos.length;j+=3)v.push(xy(new T.Vector3(pos[j],pos[j+1],pos[j+2])))
     ink.fillStyle=color;ink.globalAlpha=alpha*.47
     for(let j=0;j<ix.length;j+=3){
       const a=v[ix[j]],b=v[ix[j+1]],c=v[ix[j+2]]
       if(Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>w||Math.max(a[1],b[1],c[1])<0||Math.min(a[1],b[1],c[1])>h)continue
       ink.beginPath();ink.moveTo(...a);ink.lineTo(...b);ink.lineTo(...c);ink.fill()
     }
   }
   ink.globalAlpha=1
   for(let l of lines)if(visible[l.layer])drawPath(l.pts,l.color,Math.max(.6,2*l.r*scale),l.alpha)
   for(let a of shapes)if(visible[a.layer])marker(...xy(a.at),a.rad[0]*scale,a.color,a.alpha)
 }
 function projected(){
   dirty=false
   scale=(camera==='limb'?Math.min(w,h*2.45):Math.min(w,h))/span
   cam.rotation.set(-pitch,-yaw,-roll,'YXZ')
   cam.position.copy(center).add(new T.Vector3(0,0,1950).applyQuaternion(cam.quaternion))
   cam.left=-w/(2*scale);cam.right=-cam.left;cam.top=h/(2*scale);cam.bottom=-cam.top
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   for(let name in groups)groups[name].visible=!!visible[name]
   if(gl)gl.render(scene,cam)
   ink.clearRect(0,0,w,h);ink.lineJoin=ink.lineCap='round'
   if(!gl)software()
   pick.length=0
   const lns=line.getPoints(280)
   drawPath(lns,'#301f10',4.5,.73);drawPath(lns,'#ffcd67',2.2)
   if(visible.pin)drawPath(pinCurve.getPoints(280),'#78e5ea',1.65,.87)
   const cut=points[s.key]??points[d.stations.find(a=>a.key===['median','ulnar','radial','palmarMedian','dorsalUlnar','palmarUlnar','pin'][p.nerve[id]])?.key]??points.median
   const along=path.findIndex(a=>a.key===s.key)
   let tangent=along>=0?line.getTangent(along/(path.length-1)):new T.Vector3(0,1,0)
   const radius=s.key==='wrist'?34:Math.max(6,s.rx/1000)
   let across=tangent.clone().cross(new T.Vector3(0,0,1)).normalize(),up=tangent.clone().cross(across)
   let cs=vector(cut).addScaledVector(tangent,(s.depth??0)/1000),plane=[]
   across.addScaledVector(tangent,Math.tan(s.tilt||0))
   for(let u of [-1,1])for(let v of [u,-u])plane.push(cs.clone().addScaledVector(across,u*radius).addScaledVector(up,v*radius))
   plane.push(plane[0]);drawPath(plane,'#8adcd8',1.2,.85);ink.fillStyle='#56b7be50';ink.fill()
   marker(...xy(cs),4,'#92ebf1')
   const map=$('#atMap').value
   if(map!=='none'){
     const dorsal=camera==='dorsal'
     for(let j=1;j<=5;j++){
       const level=['','C6','C6/7','C7','C7/8','C8'][j]
       let color=map==='nerve'?tint[j<4?dorsal?2:0:1]:['','#72e0dc','#78bfa8','#ffcd67','#e88c7d','#d880b6'][j]
       const end=map==='motor'?BASE[j]:dorsal&&map==='nerve'?interp(BASE[j],TIPS[j],.47):TIPS[j]
       const start=map==='motor'?points[j<3?'thenar':'deepUlnar']:BASE[j]
       drawPath([vector(start),vector(end)],color,Math.max(4,scale*13),.46)
       let [x,y]=xy(vector(interp(start,end,.65)))
       ink.font='bold 11px Arial';ink.textAlign='center';ink.fillStyle='#10201c';ink.fillRect(x-21,y-9,42,15)
       ink.fillStyle=color;ink.fillText(map==='nerve'?(j===4?'M/U':j<4?dorsal?'R':'M':'U'):map==='motor'?'C8/T1':level,x,y+3)
     }
   }


   if(visible.labels)for(let a of labels){
     if(!a.views.includes(camera))continue
     const [x,y]=xy(a.pos)
     if(x<0||x>w||y<0||y>h)continue
     let dir=x<w/2?-1:1,dy=y>h/2?1:-1
     if(camera==='limb'){dir=x<w*.17?1:-1;dy=pick.length%2?1:-1}
     if(camera==='roots')dir=a.key.startsWith('drg')?-1:1
     ink.font='13px Arial';ink.textAlign='left'
     let width=ink.measureText(a.txt).width+12
     let tx=clamp(x+dir*(camera==='limb'?32:w*.105)-(dir===1?0:width),6,w-width-6)
     let ty=clamp(y+dy*(camera==='limb'?85:camera==='roots'?9:42),38,h-34)
     let step=0
     while(pick.some(b=>Math.abs(b.ty-ty)<22&&tx<b.tx+b.width&&tx+width>b.tx)&&step<16){
       step++;ty=clamp(y+dy*(20+step*19),36,h-30);if(ty===36||ty===h-30)dy*=-1
     }
     ink.strokeStyle='#c1dbdcb3';ink.lineWidth=.8;ink.beginPath();ink.moveTo(x,y);ink.lineTo(tx+(dir===1?0:width),ty);ink.stroke()
     marker(x,y,2.8,'#f3f1d8')
     ink.fillStyle='#0a1b20de';ink.fillRect(tx,ty-10,width,20)
     ink.fillStyle=a.key===s.key?'#ffcc76':'#f2ede1';ink.fillText(a.txt,tx+6,ty+4)
     pick.push({tx,ty,width,key:a.key})
   }
   const n=10**Math.floor(Math.log10(100/scale)),mm=n*(n*scale<25?5:n*scale<50?2:1)
   ink.fillStyle='#fcf3da';ink.textAlign='left';ink.font='11px monospace'
   ink.fillText(num(mm,mm<1?2:0)+' mm',16,h-20);ink.fillRect(16,h-14,mm*scale,2)
   ink.textAlign='right';ink.fillText('R   /   '+titles[camera].toUpperCase(),w-16,h-15)
   $('.at-name').textContent=idText(id)+'  ·  '+d.code+'  /  '+d.direction+'  ·  '+SECTIONS[s.key]
 }
 function tick(t){
   if(!screen.isConnected||screen.clientWidth<1)return
   if(w!==screen.clientWidth||h!==screen.clientHeight)resize()
   if(dirty)projected()
   g.clearRect(0,0,w,h);g.drawImage(cache,0,0,w,h)
   let travel=latencies.at(-1)
   for(let j=bounds(train,t-travel);j<train.length&&train[j]<=t;j++){
     const dt=t-train[j]
     let hi=clamp(bounds(latencies,dt),1,latencies.length-1)
     const frac=clamp((dt-latencies[hi-1])/(latencies[hi]-latencies[hi-1]||1),0,1)
     const [x,y]=xy(line.getPoint((hi-1+frac)/(path.length-1)))
     const color=g.createRadialGradient(x,y,0,x,y,16)
     color.addColorStop(0,'#fff');color.addColorStop(.2,'#fffac4');color.addColorStop(.4,'#ffa52b');color.addColorStop(1,'#ff801000')
     g.fillStyle=color;g.fillRect(x-16,y-16,32,32)
   }
 }
 for(let b of el.querySelectorAll('[data-camera]'))b.onclick=()=>preset(b.dataset.camera)
 for(let b of el.querySelectorAll('[data-hop]'))b.onclick=()=>openStation(b.dataset.hop)
 for(let b of el.querySelectorAll('[data-anat]')){
   b.onchange=()=>{visible[b.dataset.anat]=b.checked;dirty=true};b.onchange()
 }
 $('#atMap').onchange=()=>{if(camera!=='dorsal')preset('hand');dirty=true;caption()}
 function zoom(f){span=clamp(span*f,7,1800);dirty=true}
 $('#aPlus').onclick=()=>zoom(.72);$('#aMinus').onclick=()=>zoom(1.4)
 screen.onwheel=e=>{e.preventDefault();zoom(Math.exp(.0012*clamp(e.deltaY,-450,450)))}
 screen.onpointerdown=e=>{drag=[e.clientX,e.clientY,e.shiftKey,0];screen.setPointerCapture(e.pointerId)}
 screen.onpointermove=e=>{
   if(!drag)return
   let dx=e.clientX-drag[0],dy=e.clientY-drag[1]
   drag[3]+=Math.abs(dx)+Math.abs(dy);drag[0]=e.clientX;drag[1]=e.clientY
   if(drag[2])center.add(new T.Vector3(-dx/scale,dy/scale,0).applyQuaternion(cam.quaternion))
   else{yaw+=dx*.008;pitch+=dy*.008}
   dirty=true
 }
 screen.onpointerup=e=>{
   const move=drag?.[3]??100;drag=null
   if(move<5){
     let b=pick.find(a=>e.offsetX>=a.tx&&e.offsetX<=a.tx+a.width&&Math.abs(e.offsetY-a.ty)<12)
     if(b)openStation(b.key)
   }
 }
 screen.onpointercancel=()=>drag=null
 screen.onkeydown=e=>{
   if(e.key.startsWith('Arrow')){
     e.preventDefault();yaw+=({ArrowLeft:-.18,ArrowRight:.18}[e.key]||0);pitch+=({ArrowDown:-.18,ArrowUp:.18}[e.key]||0);dirty=true
   }else if(e.key==='+'||e.key==='=')zoom(.8);else if(e.key==='-')zoom(1.25)
 }
 preset(Object.hasOwn(presets,viewState)?viewState:'limb');caption();resize()
 return {tick,state:()=>camera,destroy(){
    scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});gl?.dispose();gl?.forceContextLoss()
 }}
}

