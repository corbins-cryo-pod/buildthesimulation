import { LeafCoordinates } from './exterior-leaf-material.js';
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshLambertMaterial, ShaderChunk, Uint8BufferAttribute, Vector3 } from 'three';

// Corbin's seven-palm slope, composed for the source south-walk camera at
// (0.8, 1.85, 16.9), looking over the southeast valley shoulder. These are
// individually composed botanical reconstructions, not scans or a claim that
// these species share a natural habitat. Dimensions are
// specimen art direction in metres. No billboards, alpha cards or texture fetches.
export const PALM_SPECIMENS = Object.freeze([
  {id:'bottle', common:'Bottle palm', taxon:'Hyophorbe lagenicaulis', x:15.85, z:14.61, h:3.55, r:.39, reach:2.65, count:7, type:'feather', blade:0x487842, bark:0x968e7c},
  {id:'blue', common:'Mexican blue palm', taxon:'Brahea armata', x:12.83, z:17.39, h:5.25, r:.35, reach:1.70, count:16, type:'fan', blade:0x93afa4, bark:0x8c7960},
  {id:'foxtail', common:'Foxtail palm', taxon:'Wodyetia bifurcata', x:14.49, z:19.94, h:8.5, r:.22, reach:3.15, count:9, type:'plume', blade:0x4e8244, bark:0xa49c88},
  {id:'royal', common:'Cuban royal palm', taxon:'Roystonea regia', x:8.83, z:20.50, h:9.25, r:.34, reach:3.6, count:13, type:'feather', blade:0x427a48, bark:0xa5a59a},
  {id:'ruffled', common:'Ruffled fan palm', taxon:'Licuala grandis', x:4.81, z:19.52, h:1.85, r:.06, reach:.78, count:11, type:'ruffle', blade:0x478948, bark:0x8e795a},
  {id:'triangle', common:'Triangle palm', taxon:'Chrysalidocarpus decaryi', synonym:'Dypsis decaryi', x:11.51, z:26.43, h:5.35, r:.26, reach:3.2, count:12, type:'tristichous', blade:0x819c81, bark:0x978777},
  {id:'bismarck', common:'Bismarck palm', taxon:'Bismarckia nobilis', x:8.78, z:25.91, h:7.0, r:.40, reach:2.2, count:17, type:'fan', blade:0xaebcb6, bark:0x898476},
].map(Object.freeze));

const TAU=Math.PI*2, golden=Math.PI*(3-Math.sqrt(5)), up=new Vector3(0,1,0);
const V=(x,y,z)=>new Vector3(x,y,z), C=hex=>new Color(hex), tone=(c,v)=>c.clone().multiplyScalar(v);
const mix=(a,b,t)=>a.clone().lerp(b,t), spread=(p,a,n)=>p.clone().addScaledVector(a,n);

export function makePalmMaterial(){
  const material=new MeshLambertMaterial({
    name:'Botanical palms · lit bark and pleated foliage',vertexColors:true,side:DoubleSide,
  });
  // Thin blades transmit some sun/moon and sky light from their far side.
  // Keep the actual Palace lighting, fog and tonemapping; no constant emissive
  // term, new lights, transparency or shaders for other parts of the room.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float palmScatter;\nvarying float vPalmScatter;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvPalmScatter = palmScatter;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPalmScatter;')
      .replace('#include <lights_lambert_pars_fragment>',ShaderChunk.lights_lambert_pars_fragment.replace(
        'float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
        `float facingLight = dot( geometryNormal, directLight.direction );
         float dotNL = saturate( facingLight ) + vPalmScatter * saturate( .26 - .74 * facingLight );`,
      ))
      .replace('#include <lights_fragment_begin>',ShaderChunk.lights_fragment_begin.replace(
        'irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );',
        `irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
         irradiance += ( .60 * vPalmScatter ) * getHemisphereLightIrradiance( hemisphereLights[ i ], -geometryNormal );`,
      ));
  };
  return material;
}

// Bark, veins, stalks and fully opaque blades share one lit material across
// three indexed sector batches. A normalized byte marks blade transmission.
class PlantBatch {
  p=[]; c=[]; scatter=[]; index=[]; uv=new LeafCoordinates();
  vertex(point,color,scatter=0,x,t){
    this.uv.push(x,t);
    const i=this.p.length/3;this.p.push(point.x,point.y,point.z);this.c.push(color.r,color.g,color.b);
    this.scatter.push(Math.round(scatter*255));return i;
  }
  tri(a,b,c){this.index.push(a,b,c);}
  quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d);}
  finish(){const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(this.p,3));g.setAttribute('color',new Float32BufferAttribute(this.c,3));g.setAttribute('palmScatter',new Uint8BufferAttribute(this.scatter,1,true));this.uv.attach(g);g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();return g;}
}

// Connected ring strips for tapered petioles/midribs, no overlapping cylinders.
function stalk(b,points,widths,col,sides=4){
  let previous,axis;
  for(let i=0;i<points.length;i++){
    const tangent=points[Math.min(i+1,points.length-1)].clone().sub(points[Math.max(0,i-1)]).normalize();
    if(!axis)axis=(Math.abs(tangent.y)<.88?up:V(1,0,0)).clone().cross(tangent).normalize();
    axis.addScaledVector(tangent,-axis.dot(tangent)).normalize();
    const across=tangent.clone().cross(axis), ring=[];
    for(let k=0;k<sides;k++){
      const a=k*TAU/sides, radius=widths[i];
      const p=spread(points[i],axis,Math.cos(a)*radius).addScaledVector(across,Math.sin(a)*radius);
      ring.push(b.vertex(p,tone(col,.9+.1*Math.sin(a+1))));
    }
    if(previous)for(let k=0;k<sides;k++){let n=(k+1)%sides;b.quad(previous[k],previous[n],ring[n],ring[k]);}
    previous=ring;
  }
}

function trunk(b,s,base,detailed,phase){
  const n=detailed?10:7, steps=detailed?16:9;
  const lean=s.id==='royal'?.019:s.id==='bottle'?.03:.053;
  function center(t){return base.clone().add(V(Math.cos(phase)*s.h*lean*(t*t+.18*Math.sin(Math.PI*t)), s.h*t, Math.sin(phase)*s.h*lean*t*t));}
  // A basal belly and narrowing neck distinguish the bottle (not a spindle).
  function radius(t){
    if(s.id==='bottle')return s.r*(.51+1.13*Math.exp(-Math.pow((t-.23)/.27,2))+.17*Math.exp(-Math.pow(t/.07,2)));
    if(s.id==='royal')return s.r*(.83+.29*Math.exp(-Math.pow((t-.46)/.23,2))+.47*Math.exp(-t*15));
    return s.r*(.99-.18*t+.28*Math.exp(-t*13));
  }
  const shaft=['royal','foxtail','bottle'].includes(s.id), bark=C(s.bark),green=C(s.id==='bottle'?0x8d9a57:0x738d58);
  // Tight pairs give leaf scars a real highlight and a narrow dark lower lip;
  // crownshaft is one long sheath rather than a stack of trunk rings.
  const rings=[{t:-.12/s.h,k:1,m:1}];
  for(let i=0;i<steps;i++){
    const t=(i+1)/(steps+1);if(shaft && t>.79)break;
    rings.push({t:t-.003,k:.98,m:.82},{t,k:1.015,m:1.035});
  }
  if(shaft)rings.push({t:.795,k:.96,m:.88},{t:.80,k:1.06,m:.98,green:true},{t:.90,k:1.01,m:1.04,green:true});
  rings.push({t:1,k:.80,m:1.0,green:shaft});
  let prev;
  for(const r of rings){const cen=center(r.t),width=radius(r.t)*r.k, ring=[];
    for(let k=0;k<n;k++){
      const a=TAU*k/n,mod=1+.025*Math.sin(a*3+phase);
      const col=tone(r.green?green:bark,r.m*(.93+.07*Math.cos(a*2+.4*r.t)+.025*Math.sin(a*3+phase)));
      ring.push(b.vertex(V(cen.x+width*mod*Math.cos(a),cen.y,cen.z+width*mod*Math.sin(a)),col));
    }
    if(prev)for(let k=0;k<n;k++){const j=(k+1)%n;b.quad(prev[k],ring[k],ring[j],prev[j]);}prev=ring;
  }
  const cap=b.vertex(center(1),shaft?green:bark);for(let k=0;k<n;k++)b.tri(prev[k],cap,prev[(k+1)%n]);
  return center(1);
}

// Each pinna has a curved ridged blade, tapering from its oblique attachment
// through the widest section into a sharp tip. Lighting reads from either side.
function pinna(b,root,dir,radial,span,width,down,col){
  const mid=spread(root,dir,span*.52).addScaledVector(radial,span*.12).addScaledVector(up,span*.04);
  const end=spread(root,dir,span).addScaledVector(radial,span*.34).addScaledVector(up,-down*span);
  const w=radial.clone().multiplyScalar(width);
  const q=b.vertex(root,tone(col,.73),.27,0,0), l=b.vertex(mid.clone().sub(w),tone(col,.90),.48,-1,.52),
        c=b.vertex(spread(mid,up,width*.37),tone(col,1.04),.37,0,.52),
        r=b.vertex(mid.clone().add(w),tone(col,.97),.48,1,.52), z=b.vertex(end,tone(col,.86),.52,0,1);
  b.tri(q,l,c);b.tri(q,c,r);b.tri(l,z,c);b.tri(c,z,r);
}

function feather(b,s,crown,angle,j,detailed){
  const radial=V(Math.cos(angle),0,Math.sin(angle)), side=V(-radial.z,0,radial.x);
  const tier=j/(s.count-1), upright=.97-tier*1.4;
  const reach=s.reach*(.86+.14*Math.sin(j*2.3+1));
  const plume=s.type==='plume', triangle=s.type==='tristichous';
  // Fanned upright inner whorls and arching older fronds, with a slight lateral twist.
  const at=t=>spread(crown,radial,reach*t*(.71+.28*tier)).addScaledVector(side,Math.sin(t*Math.PI)*reach*.07*Math.sin(j*5)).addScaledVector(up,reach*((upright+.79)*t-(triangle?.63:.95)*t*t));
  const col=tone(C(s.blade),.86+.20*Math.sin(j*2.05+.7)*.5+(1-tier)*.09);
  const midrib=C(triangle?0xaca17a:0x84905b),samples=6;
  const points=Array.from({length:samples},(_,k)=>at(k/(samples-1)));
  stalk(b,points,points.map((_,k)=>.012*reach*(1-k/(samples-.5))+.002),midrib);
  if(triangle){ // Broad sheathing leaf bases arranged on three faces of the stem.
    const root=spread(crown,up,-.62), r=spread(crown,radial,.24), end=at(.20), w=.16;
    const ids=[b.vertex(root,tone(midrib,.63)),b.vertex(spread(r,side,-w),midrib),b.vertex(end,midrib),b.vertex(spread(r,side,w),tone(midrib,.81))];b.quad(...ids);
  }
  const pairs=(detailed?(plume?25:22):(plume?14:12));
  for(let i=0;i<pairs;i++)for(const sign of [-1,1]){
    const t=.125+.84*((i+(sign<0?.45:.12))/pairs), root=at(t);
    const span=reach*(plume?.27:.25)*(.16+.88*Math.pow(Math.sin(Math.PI*t),.74));
    const angleUp=plume?( .12 + [.9,-.74,.43,-.25][i%4] ):triangle?.68:.22+.13*Math.sin(i*.61);
    const dir=side.clone().multiplyScalar(sign*Math.cos(angleUp)).addScaledVector(up,Math.sin(angleUp));
    pinna(b,root,dir,radial,span,(detailed?.021:.034)*reach*(1-.40*t),plume?.14:.33,tone(col,.96+.055*Math.sin(i*1.73+j)));
  }
}

function fan(b,s,crown,angle,j,detailed){
  const radial=V(Math.cos(angle),0,Math.sin(angle)), side=V(-radial.z,0,radial.x);
  const lic=s.id==='ruffled',blue=s.id==='blue', tier=j/(s.count-1), size=s.reach*(.84+.16*Math.sin(j*1.93+.6));
  const blade=C(s.blade),petiole=tone(C(lic?0x7e8f50:blue?0x8d9879:0x968987),1-.18*tier);
  const foot=spread(crown,radial,s.r*.4).addScaledVector(up,-.14*tier);
  const h=1.3-1.55*tier;
  const heel=spread(foot,radial,size*(lic?.72:.83)).addScaledVector(up,size*(h*.67+.03));
  const halfway=mix(foot,heel,.5).addScaledVector(up,size*.06);
  stalk(b,[foot,halfway,heel],[size*.033,size*.025,size*.017],petiole);
  const tilt=.18+1.30*tier+.09*Math.sin(j*3.8), D=radial.clone().multiplyScalar(Math.sin(tilt)).addScaledVector(up,Math.cos(tilt)),
        normal=radial.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(up,-Math.sin(tilt));
  const open=lic?2.68:blue?2.08:2.27, web=lic?.88:blue?.43:.54, segments=detailed?(lic?20:24):(lic?13:15);
  const scatter=lic?.63:blue?.52:.50, base=b.vertex(heel,tone(blade,.71),.14,0,0);
  function point(a,t,fold=0){
    const len=size*(1-(lic?.12:.22)*Math.pow(Math.abs(a)/open,1.6));
    const pt=spread(heel,D,Math.cos(a)*t*len).addScaledVector(side,Math.sin(a)*t*len);
    // Fan plane creases, slightly cupped outer margins and drooping tips. The
    // Bismarck's extended costa folds the fan on two planes about its midrib.
    pt.addScaledVector(normal,len*(fold*(lic?.078:.055)*t+(lic?.11:blue?.13:.29)*Math.sin(Math.abs(a))*t));
    pt.y-=len*(lic?.11:blue?.20:.14)*t*t*t;return pt;
  }
  const c=tone(blade,.86+.16*(1-tier)+.09*Math.sin(j*3.5));
  for(let k=0;k<segments;k++){
    const a0=-open+2*open*k/segments,a1=-open+2*open*(k+1)/segments,ac=(a0+a1)/2;
    const margin=lic?.015:.09, spreadAngle=a1-a0, longest=1+.024*Math.sin(k*1.7+j);
    const lo=b.vertex(point(a0,web),tone(c,.77),scatter,-1,web),hi=b.vertex(point(a1,web),tone(c,.77),scatter,1,web),
          rib=b.vertex(point(ac,web,1),tone(c,1.06),scatter*.68,0,web),left=b.vertex(point(a0+margin*spreadAngle,longest*(lic?.98:.93)),tone(c,.88),scatter,-1,1),
          tip=b.vertex(point(ac,longest,1),tone(c,.98),scatter,0,1),right=b.vertex(point(a1-margin*spreadAngle,longest*(lic?.98:.93)),tone(c,.95),scatter,1,1);
    b.tri(base,lo,rib);b.tri(base,rib,hi);b.quad(lo,left,tip,rib);b.quad(rib,tip,right,hi);
  }
}

function drawPalm(b,s,base,detailed,i){
  const phase=.38+i*1.69,crown=trunk(b,s,base,detailed,phase);
  drawFronds(b,s,crown,detailed,phase);
  return crown;
}

function drawFronds(b,s,crown,detailed,phase){
  for(let j=0;j<s.count;j++){
    const angle=phase+(s.type==='tristichous'?(j%3)*TAU/3+.105*Math.floor(j/3):golden*j+.07*Math.sin(j*3));
    if(s.type==='fan'||s.type==='ruffle')fan(b,s,crown,angle,j,detailed);
    else feather(b,s,crown,angle,j,detailed);
  }
}

// Younger stages retain the species' leaf architecture. Shorter internodes,
// fewer leaf scars and a smaller whorl keep repeated trail specimens light.
export function juvenilePalm(specimen, detailed) {
  const species = PALM_SPECIMENS.indexOf(specimen);
  const s = {...specimen, h:specimen.h * .22, r:specimen.r * .38,
    reach:specimen.reach * .53, count:Math.min(specimen.count, detailed ? 7 : 5)};
  const b = new PlantBatch();
  const phase=.38+species*1.69, crown=trunk(b,s,V(0,0,0),false,phase);
  let nearest=0;
  for (let i=3; i<b.p.length; i+=3) {
    if (Math.abs(b.p[i+1]-s.h*.6) < Math.abs(b.p[nearest+1]-s.h*.6)) nearest=i;
  }
  const barkPoint=b.p.slice(nearest,nearest+3);
  drawFronds(b,s,crown,false,phase);
  const g=b.finish();
  g.userData.epiphyteAnchor=barkPoint;
  return g;
}

function pickBase(s,sampleGround){
  // Water or an absent height surface is never interpreted as elevation zero.
  // Deterministic local alternatives retain the original left-to-right ordering.
  for(const [dx,dz] of [[0,0],[.75,.8],[-.85,1.2],[1.2,-.8],[-1.4,-1.4],[.6,2.1],[-.8,-2.3],[2.1,1.9]]){
    const x=s.x+dx,z=s.z+dz;
    if(Math.hypot(x,z)<18.6||Math.abs(x)<3.4||Math.abs(z)<3.4)continue;
    const h=sampleGround(x,z),y=typeof h==='number'?h:h?.y;
    if(Number.isFinite(y))return V(x,y-.02,z);
  }
  return null;
}

/** The returned group owns its buffer geometries and one shared material.
 * World coordinates: +X east, +Z south, Y up. `sampleGround` returns metres,
 * a point with .y, or null for a protected / unplantable location. */
export function createExteriorPalms({sampleGround,detailed=true}={}){
  const group=new Group();group.name='South palm walk · seven botanical silhouettes';
  group.userData.specimens=[];group.userData.skipped=[];
  const batches=[new PlantBatch(),new PlantBatch(),new PlantBatch()];
  if(typeof sampleGround!=='function')return group;
  for(const [i,s] of PALM_SPECIMENS.entries()){
    const base=pickBase(s,sampleGround);if(!base){group.userData.skipped.push(s.id);continue;}
    const batchIndex=i<3?0:i<5?1:2, b=batches[batchIndex],start=b.index.length;
    const crown=drawPalm(b,s,base,detailed,i);
    group.userData.specimens.push({id:s.id,common:s.common,taxon:s.taxon,synonym:s.synonym??null,base:base.toArray(),crown:crown.toArray(),batchIndex,indexStart:start,indexCount:b.index.length-start});
  }
  let mat; const actualBatchIndices=[];
  batches.forEach((b,i)=>{if(!b.index.length)return;
    mat??=makePalmMaterial();
    const mesh=new Mesh(b.finish(),mat);mesh.name=['South palm walk · left edge','South palm walk · center','South palm walk · right edge'][i];
    mesh.castShadow=false;mesh.receiveShadow=false;mesh.matrixAutoUpdate=false;
    actualBatchIndices[i]=group.children.length;group.add(mesh);
  });
  for(const specimen of group.userData.specimens)specimen.batchIndex=actualBatchIndices[specimen.batchIndex];
  return group;
}
