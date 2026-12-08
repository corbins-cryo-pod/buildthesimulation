// The southeast drop is the Palace forest's existing grade. Exposed basalt
// and fine-rooted, narrow trees draw the eye down it; these are anchored details,
// not substitute terrain, a new walkable route, decals or a screen mask.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh,
  MeshLambertMaterial, Uint8BufferAttribute, Vector3,
} from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const D=Math.PI/180, TAU=Math.PI*2;
const V=(x,y,z)=>new Vector3(x,y,z);
const ground=(sample,x,z)=>{
  const h=sample(x,z);return Number.isFinite(h)?h:Number.isFinite(h?.y)?h.y:null;
};
function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
const shade=(hex,k=1)=>new Color(hex).multiplyScalar(k);
const basalt=[0x77745e,0x68695a,0x58584c,0x474b43,0x353931,0x4a4c40,0x635943];
const moss=[0x72844d,0x627646,0x697449,0x485b38];
const twig=[0x503822,0x5d442f,0x3d3828];
const blades=[0x79994b,0x6b8844,0x849a57,0x597451,0x557342,0x9c9c60];

function batch(){
  const pos=[],rgb=[],index=[];
  function vertex(v,c){
    const i=pos.length/3;pos.push(v.x,v.y,v.z);
    for(const k of [c.r,c.g,c.b])rgb.push(Math.round(255*Math.max(0,Math.min(1,k))));
    return i;
  }
  function tri(a,b,c){index.push(a,b,c);}
  function quad(a,b,c,d){tri(a,b,c);tri(a,c,d);}
  function mesh(name){
    if(!index.length)return null;
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(pos,3));
    g.setAttribute('color',new Uint8BufferAttribute(rgb,3,true));
    g.setIndex(index);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
    const m=new Mesh(g,new MeshLambertMaterial({name,vertexColors:true,side:DoubleSide}));
    m.name=name;m.castShadow=false;m.receiveShadow=false;
    return m;
  }
  return {vertex,tri,quad,mesh,get triangles(){return index.length/3;}};
}

// Irregular fragments of three separate strikes; the sloping gaps between
// them stay vegetated. Each run has subtly different geometry and elevation.
// Distances/rises are design composition within the Palace, not geology data.
const shelves=[
  {id:'upper east bluff', band:0, a:34, r:36.9, length:4.85, breadth:1.06, rise:1.44, bend:.72},
  {id:'upper south shoulder', band:0, a:56, r:41.1, length:5.60, breadth:1.01, rise:1.35, bend:-.59},
  {id:'middle east spur', band:1, a:32, r:49.2, length:7.00, breadth:1.27, rise:1.50, bend:.83},
  {id:'middle south spur', band:1, a:65, r:52.4, length:6.00, breadth:1.71, rise:1.48, bend:-.35},
  {id:'lower east ledge', band:2, a:39, r:62.1, length:8.50, breadth:1.72, rise:1.63, bend:.92},
  {id:'lower south ledge', band:2, a:57, r:66.8, length:7.20, breadth:1.51, rise:1.65, bend:-.65},
];
const offsets=[-1,-.47,-.08,.12,.20,.30,1];
const heightMultipliers=[-.11,.25,1,.78,.54,.28,-.17];

function rockFace(b,s,sample,detailed){
  const a=s.a*D, cx=s.r*Math.cos(a),cz=s.r*Math.sin(a), seed=5297+s.r*100;
  const rand=rng(seed), ng=detailed?15:9, rise=s.rise, broad=s.breadth;
  const cross=V(-Math.sin(a),0,Math.cos(a)), down=V(Math.cos(a),0,Math.sin(a));
  const home=V(cx,0,cz),base=ground(sample,cx,cz);
  if(base===null)return null;
  let last=null, strips=0,maxTop=-Infinity,minFoot=Infinity;
  for(let i=0;i<ng;i++){
    const t=i/(ng-1),u=2*t-1;
    const collapse=i===0||i===ng-1?.07:.63+.35*Math.sin(Math.PI*t);
    const micro=Math.sin(19*t+seed)*.17+Math.sin(28*t+seed)*.095;
    const taper=.56+.44*Math.sin(Math.PI*t), fall=rise*collapse*(1+micro*.85);
    const turn=t*t*s.bend+Math.sin(t*Math.PI*1.9)*.39+micro;
    const line=home.clone().addScaledVector(cross,(u+(detailed?.035:.055)*Math.sin(25*t))*s.length).addScaledVector(down,turn);
    const rows=offsets.map((o,j)=>{
      const ledge=line.clone().addScaledVector(down,o*broad*taper+(j===2?.055:0)*Math.sin(48*t+s.r));
      const y=ground(sample,ledge.x,ledge.z);
      if(y===null)return null;
      const top=y+fall*heightMultipliers[j]+(j>0&&j<6?.09*Math.sin(s.bend+i*1.7+j)*collapse:-.11);
      ledge.y=top;
      const rockColor=j===0?moss[1]:j===1?moss[(i+s.band)%4]:basalt[(j+(i%6===2?1:0))%basalt.length];
      return {point:ledge,tint:shade(rockColor,(.89+.18*rand())*(1+.014*s.band))};
    });
    // Sites touching real flowing water break completely; no top or roof
    // spanning across a rejected section. Check actual per-station envelope.
    if(rows.some(p=>p===null)){last=null;continue;}
    const ys=rows.map(p=>p.point.y),low=Math.min(...ys),high=Math.max(...ys);
    if(!admitsExteriorVolume(line.x,low,line.z,broad*taper+.13,high-low)){last=null;continue;}
    maxTop=Math.max(maxTop,high);minFoot=Math.min(minFoot,low);
    const next=rows.map(({point,tint})=>b.vertex(point,tint));
    if(last){
      for(let j=0;j<offsets.length-1;j++)b.quad(last[j],next[j],next[j+1],last[j+1]);
      strips++;
    }
    last=next;
  }
  return strips>0?{id:s.id,band:s.band,x:cx,y:base,z:cz,high:maxTop,low:minFoot,strips}:null;
}

function stem(b,start,tip,r0,r1,tone,sides=4){
  const along=tip.clone().sub(start).normalize();
  const across=along.clone().cross(Math.abs(along.y)>.9?V(1,0,0):V(0,1,0)).normalize();
  const other=along.clone().cross(across);
  let rings=[];
  for(const [point,r] of [[start,r0],[tip,r1]]){
    rings.push(Array.from({length:sides},(_,k)=>{
      const a=k*TAU/sides;
      return b.vertex(point.clone().addScaledVector(across,r*Math.cos(a)).addScaledVector(other,r*Math.sin(a)),shade(tone,.83+.17*Math.sin(a+1)));
    }));
  }
  for(let i=0;i<sides;i++){const j=(i+1)%sides;b.quad(rings[0][i],rings[0][j],rings[1][j],rings[1][i]);}
}

// A sharp elongated blade whose central fold stands in for the midvein;
// both planes reflect the actual lighting. No foliage plane faces the eye.
function blade(b,base,a,len,w,y,hex){
  const d=V(Math.cos(a),0,Math.sin(a)),s=V(-d.z,0,d.x);
  const p=base.clone().addScaledVector(d,len*.47);p.y+=y*.55+w*.32;
  const tip=base.clone().addScaledVector(d,len);tip.y+=y;
  const i=b.vertex(base,shade(hex,.86)),j=b.vertex(p.clone().addScaledVector(s,-w),shade(hex,.80)),
        k=b.vertex(tip,shade(hex,1.02)),l=b.vertex(p.clone().addScaledVector(s,w),shade(hex,.92));
  b.tri(i,j,k);b.tri(i,k,l);
}

const edgeTrees=[
  [18,44,4.0],[24,54,6.3],[70,44,4.15],[67,50,6.7],[21,47,5.0],
  [63,53,5.65],[31,54,5.5],[34,57,6.8],[59,60,6.0],[65,67,7.2],
  [36,67,5.6],[54,68,6.6],
];
function edgeTree(b,stamp,index,sample,detailed){
  const [a,r,h]=stamp,rand=rng(9917+index*688);
  for(const attempt of [0,1,-1]){
    const ang=(a+1.8*attempt)*D,x=Math.cos(ang)*(r+attempt*.72),z=Math.sin(ang)*(r+attempt*.72),y=ground(sample,x,z);
    if(y===null||!admitsExteriorVolume(x,y-.15,z,.40,h*.57)
      ||!admitsExteriorVolume(x,y+h*.54-.11,z,(h*.32)+1,h*.65))continue;
    const base=V(x,y-.095,z),fork=V(x+.19,y+h*.56,z-.18),
          stemTip=V(x+.45*(rand()-.5),y+h*.99,z+.5*(rand()-.5));
    stem(b,base,fork,h*.026,h*.015,twig[1],detailed?5:4);stem(b,fork,stemTip,h*.015,h*.006,twig[0]);
    const phase=rand()*TAU, limbs=detailed?6:4, leaves=detailed?14:10;
    for(let q=0;q<limbs;q++){
      const j=q/(limbs-1), a=phase+q*Math.PI*(3-Math.sqrt(5))+.31*rand();
      const d=V(Math.cos(a),0,Math.sin(a)),reach=h*(.11+.13*Math.sin((.2+.75*j)*Math.PI));
      const start=fork.clone().lerp(stemTip,j*.67);
      const elbow=start.clone().addScaledVector(d,reach*.53);elbow.y+=h*(.09+.07*j);
      const tip=start.clone().addScaledVector(d,reach);tip.y+=h*(.18+.07*j);
      stem(b,start,elbow,h*.010,h*.006,twig[1],3);stem(b,elbow,tip,h*.006,h*.003,twig[2],3);
      for(let k=0;k<leaves;k++){
        const s=(k+.38)/leaves, t=(k%2?1:-1);
        const leafBase=elbow.clone().lerp(tip,s);
        leafBase.addScaledVector(V(-d.z,0,d.x),t*reach*.27*Math.sin(s*Math.PI));
        blade(b,leafBase,a+t*(.43+rand()*1.42),.30+.19*rand()+h*.071,.12+.055*rand(),.14-.28*rand(),blades[(q+4*k+index)%blades.length]);
      }
    }
    return [x,y,z,h];
  }
  return null;
}

export function createExteriorRavine({sampleGround,detailed=false}={}){
  const group=new Group();group.name='Southeast ravine | descending broken strata';
  const stats={shelves:[],trees:[],triangles:0};
  group.userData.ravineStats=stats;
  if(typeof sampleGround!=='function')return group;
  const strata=batch(), foliage=batch();
  for(const s of shelves){
    const rock=rockFace(strata,s,sampleGround,detailed);
    if(rock)stats.shelves.push(rock);
  }
  for(const [i,site] of edgeTrees.entries()){
    if(!detailed&&(i===3||i===6||i===9))continue;
    const tree=edgeTree(foliage,site,i,sampleGround,detailed);
    if(tree)stats.trees.push(tree);
  }
  for(const [bin,name] of [[strata,'Ravine | exposed layered basalt'],[foliage,'Ravine | slim shoulder trees']]){
    const next=bin.mesh(name);
    if(next){group.add(next);stats.triangles+=bin.triangles;}
  }
  return group;
}
