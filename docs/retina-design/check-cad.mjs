// From the repository root after npm ci, run node docs/retina-design/check-cad.mjs
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {construct, sites, bottom} from '../../src/lib/retina-design/cad/parts.js'
import {clearance} from '../../src/lib/retina-design/cad/fit.js'
import {metrics,drawing} from '../../src/lib/retina-design/cad/drawing.js'
import {lattice} from '../../public/assets/retina-design/v1/array.mjs'
import * as THREE from 'three'
const s=JSON.parse(readFileSync(new URL('./spec.json',import.meta.url)))
const within=(x,y,e=1e-4)=>assert(Math.abs(x-y)<e,`${x} vs ${y}`)
function section(k,part,z){
 const g=k.objects[0].geometry,a=g.attributes,index=g.index.array
 const x=i=>a.position.getX(i), y=i=>a.position.getY(i), v=i=>a.position.getZ(i)
 let total=0,rx=0
 for(let j=0;j<index.length;j+=3){
  const i=index[j],b=index[j+1],c=index[j+2]
  if(a.part.getX(i)===part&&[i,b,c].every(idx=>Math.abs(y(idx)-z)<1e-4)){
   total+=Math.abs((x(b)-x(i))*(v(c)-v(i))-(x(c)-x(i))*(v(b)-v(i)))*.5
   rx=Math.max(rx, Math.abs(x(i)),Math.abs(x(b)),Math.abs(x(c)))
  }
 }
 return {total,rx}
}
let passes=0
for(const d of s.designs){
 const m=metrics(s,d), pts=sites(s,d)
 assert.deepEqual(pts,lattice(d),'entire site list and ordering must match photovoltaic image sampler')
 assert.equal(m.N,pts.length)
 assert.equal(sites(s,d,true).length,19)
 const short=d.h?'raised':'flat'
 for(const mode of ['die','pixels','plan','section','retina']){
  for(const D of mode==='retina'?s.gaps:[s.gap]){
   for(const split of ['section','retina'].includes(mode)?[false,true]:[false]){
    const k=construct(s,d,mode,D,split)
    if(mode==='die'){
      const a=new THREE.OrthographicCamera(-40,40,30,-30,.1,20000)
      a.up.set(0,0,-1);a.position.set(0,5000,0);a.lookAt(0,0,0);a.updateProjectionMatrix();a.updateMatrixWorld()
      k.detail(15,a,1200,900)
      assert(k.objects[1].count>0&&k.objects[1].count<pts.length)
      const b=section({objects:[k.objects[1]]},1,d.h)
      within(b.rx,d.r)
    }
    if(mode==='retina'){
     within(k.bands[0][1],D)
     within(k.bands.at(-1)[2],D+(split?12:162.1))
    }
    for(const o of k.objects){
     const g=o.geometry
     for(const [key,arr] of Object.entries(g.attributes))assert(arr.array.every(Number.isFinite),key)
     g.computeBoundingBox();g.computeBoundingSphere()
     assert(g.boundingSphere.radius>0)
     assert(g.index.array.every(idx=>idx<g.attributes.position.count))
    }
    if(!split&&mode!=='die'){
     const a=section(k,1,d.h),b=section(k,2,0),c=section(k,3,-.58)
     const f=(mode==='retina'||mode==='section')?.5:1
     within(a.rx,d.r);within(b.rx,d.outer)
     within(a.total/(m.ar*f),1,.002)
     within(b.total/(m.rr*f),1,.002)
     within(c.total/(m.aperture*f),1,.002)
     const g=k.objects[0].geometry
     within(g.boundingBox.min.y,bottom(s))
     within(g.boundingBox.max.y,d.h)
    }
    k.dispose()
    passes++
   }
  }
 }
 for(const D of s.gaps){
   const svg=drawing(s,d,D)
   assert(!/NaN|undefined|Infinity/.test(svg))
   assert(svg.includes('viewBox="0 0 1380 800"'))
 }
 console.log(d.id, short,pts.length,'sites',m.fill.toFixed(3)+'% aperture',m.land.toFixed(3),'µm top clearance')
}
console.log(passes,'views checked, exact lattice order, surface area relative error < 0.2% in the detailed specimen.')
let trials=0
const alog=[]
for(const d of s.designs){
 const pts=sites(s,d)
 for(const D of s.gaps){
  for(const azimuth of [0,30,45,60,90]){
   for(const bias of d.h?[-2,0,1,2]:[0]){
    let old=0
    for(const angle of [0,.05,.25,.5,1,1.5,2]){
     const k=clearance(s,d,D,angle,azimuth,bias,pts)
     if(D>k.height)assert(k.hit>=old);else if(angle===0)assert.equal(k.hit,pts.length)
     old=k.hit
     const a=azimuth*Math.PI/180,t=Math.tan(angle*Math.PI/180),u=t*Math.cos(a),v=t*Math.sin(a)
     // Independent support-function check from projected dot products at 360
     // angular locations around each of four representative edge electrodes.
     for(const index of [0,k.nearIndex,pts.length>>1,pts.length-1]){
      const [x,y]=pts[index]
      const est=(R,H)=>{
       let small=Infinity
       for(let i=0;i<360;i++){
        const r=i*Math.PI/180
        const local=D+u*(x+R*Math.cos(r))+v*(y+R*Math.sin(r))-H
        small=Math.min(small,local)
       }
       return small
      }
      within(est(d.r,k.height),k.out[4*index+1],1e-7)
      within(est(d.outer,0),k.out[4*index+2],1e-7)
     }
     if(angle===0){
      within(k.closest,D-k.height)
      assert.equal(k.extra,0)
     }
     if(angle>k.first+1e-9)assert(k.hit>0)
     if(angle<k.first-1e-9)assert.equal(k.hit,0)
     if(d.id==='S28'&&azimuth===45&&angle===.5&&bias===0)alog.push({d:d.id,D,angle,azimuth,closest:k.closest,hit:k.hit,outside:k.extra,first:k.first})
     trials++
    }
   }
  }
 }
}
console.table(alog)
console.log(trials,'alignment checks')
