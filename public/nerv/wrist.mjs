import {TAU,oval,rng,radial} from './common.mjs'
// Approximate right wrist inlet in the plane of the scaphoid and pisiform.
// Coordinates in micrometres, palmar side up, radial side on the left.
const body=[
 ['Scaphoid',-11800,-750,5050,5320,-.34,'bone'],['Lunate',-1690,3250,5090,3410,-.15,'bone'],
 ['Triquetrum',7590,2650,4280,4120,.24,'bone'],['Pisiform',15000,-3450,3400,3950,.38,'bone'],
 ['Flexor pollicis longus',-6210,-4460,1240,1650,-.23,'tendon'],
 ...[[-3770,-3130],[-1430,-3320],[1280,-3410],[3870,-3140],[-4650,-4920],[-2160,-4840],[660,-5260],[3490,-5260]].map(([x,y],i)=>['Flexor digitorum '+(i<4?'profundus':'superficialis')+' · D'+(i%4+2),x,y,1070,819,.18,'tendon']),
 ['Flexor carpi radialis',-12630,-7130,1860,920,-.37,'tendon'],['Flexor carpi ulnaris',16200,-7660,1800,1080,.45,'tendon'],
 ['Palmaris longus',-2970,-10340,1950,490,-.07,'tendon'],['Ulnar artery',8600,-8180,1140,1150,-.15,'artery'],
 ['Radial artery',-18180,-5370,1150,1170,-.15,'artery'],['Cephalic vein',-22160,1110,1330,740,.18,'vein'],
 ['Basilic vein',20380,3360,1150,760,.18,'vein'],['Ulnar vena comitans',8480,-10370,720,650,.18,'vein'],
 ['Abductor pollicis longus',-18300,1600,1720,840,1.32,'tendon'],['Extensor pollicis brevis',-16450,3810,1130,660,.62,'tendon'],
 ['Extensor carpi radialis longus',-12790,6320,1260,1030,.26,'tendon'],['Extensor carpi radialis brevis',-10070,7180,1260,920,.26,'tendon'],
 ['Extensor pollicis longus',-6950,7730,1230,750,.1,'tendon'],['Extensor indicis',-4300,9100,1120,735,.13,'tendon'],
 ...Array.from({length:4},(_,i)=>['Extensor digitorum · D'+(i+2),-1860+i*2290,9440-i*140,1000,780,-.15,'tendon']),
 ['Extensor digiti minimi',8220,8250,1320,920,-.3,'tendon'],['Extensor carpi ulnaris',13890,6270,1680,1180,-.34,'tendon'],
 ['Flexor retinaculum',-1960,-8000,9100,560,.06,'band'],['Extensor retinaculum',-1120,10990,13700,470,0,'band']
]
export const wristThings=body.map(([type,x,y,rx,ry,angle,tissue],i)=>({type,x,y,rx,ry,angle,tissue,id:'W'+(i+1),parent:-1}))
export function wrist(g,s,P){
 const q=rng(796)
 for(const c of wristThings){
  const {x,y,rx,ry,angle,tissue}=c
  g.save();g.translate(x,y);g.rotate(angle)
  if(tissue==='bone'||tissue==='tendon'){
    oval(g,0,0,rx,ry,0,tissue==='bone'?P[5]:P[2],P[3],tissue==='bone'?440:140)
    oval(g,0,0,rx*.87,ry*.87,0,tissue==='bone'?P[1]:P[5],P[2],180)
    if(tissue==='bone'){
     for(let i=0;i<270;i++){
      const a=q()*TAU,r=Math.sqrt(q())*.79
      oval(g,rx*r*Math.cos(a),ry*r*Math.sin(a),230+q()*250,150+q()*130,a+q()*2,P[3]+'ae',P[5],37)
     }
    }else for(let i=0;i<110;i++){
      const a=q()*TAU,r=Math.sqrt(q())*.85
      oval(g,rx*r*Math.cos(a),ry*r*Math.sin(a),rx*.06,ry*.036,0,P[3]+'71')
    }
  }else if(tissue==='band'){
    g.lineCap='round'
    for(let j=0;j<24;j++){
      g.lineWidth=80;g.strokeStyle=j%3?P[2]:P[4]
      g.beginPath();g.moveTo(-rx,j*52-500-1250*Math.sign(y));g.quadraticCurveTo(0,j*52-500+1550*Math.sign(y),rx,j*52-500-1250*Math.sign(y));g.stroke()
    }
  }else{
    oval(g,0,0,rx,ry,0,tissue==='vein'?'#344b57':P[11],P[2],210)
    oval(g,0,0,rx*.7,ry*.7,0,radial(g,0,0,rx,P[6],P[3]),P[1],60)
  }
  g.restore()
 }
 for(const a of s.parts){
   oval(g,a.x,a.y,a.rx*1.02,a.ry*1.02,0,P[1],P[6],100)
   oval(g,a.x,a.y,a.rx,a.ry,0,P[7],P[2],60)
 }
}

// Native locations in the generated whole-wrist chart. Labels open the
// corresponding individual component without renumbering its parents.
const landmarks={
 median:['Median',-1,-.84],ulnar:['Ulnar',1,-.46],
 palmarMedian:['Palmar cutaneous · M',-1,-1.4],
 palmarUlnar:['Palmar cutaneous · U',1,-1.21],
 branchRadial1:['Radial 1',-1,-.64],branchRadial2:['Radial 2',-1,.04],branchRadial3:['Radial 3',-1,.74],
 dorsalUlnar:['Dorsal cutaneous · U',1,.59],pin:['Post. interosseous',1,1.05]
}
export function wristLabels(g,s,v){
 const picks=[]
 if(v.w<480||Math.abs(v.angle)>.005||v.tilt!==0)return picks
 g.font='12px Arial';g.textAlign='left'
 for(let a of s.parts){
   const [name,side,aY]=landmarks[a.key]||[]
   if(!name)continue
   let [x,y]=v.xy(a.x,a.y),width=g.measureText(name).width+12
   if(x<0||x>v.w||y<0||y>v.h)continue
   let dx=side<0?Math.max(57,x-110-width):Math.min(v.w-width-15,x+88)
   let dy=Math.max(85,Math.min(v.h-40,y+aY*39))
   if(a.key==='palmarMedian')dx=Math.max(58,dx-64)
   if(a.key==='palmarUlnar')dx=Math.min(v.w-width-8,dx+34)
   g.strokeStyle='#291e17';g.lineWidth=2.5;g.beginPath();g.moveTo(x,y);g.lineTo(dx+(side<0?width:0),dy);g.stroke()
   g.strokeStyle='#ffefbb';g.lineWidth=1;g.stroke()
   oval(g,x,y,2.9,2.9,0,'#ffefbb','#39261d',.8)
   g.fillStyle='#0a2120dc';g.fillRect(dx,dy-10,width,20)
   g.fillStyle='#fbf3e3';g.fillText(name,dx+6,dy+4)
   picks.push({key:a.key,x:dx,y:dy,width})
 }
 return picks
}

