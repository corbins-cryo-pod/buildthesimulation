import { crownAnchors } from './exterior-crowns.js';
import { LeafCoordinates } from './exterior-leaf-material.js';
// A planted middle storey between the detailed root gardens and the distant
// canopy. Palm specimens and the waterfall keep their own foreground. These
// are illustrative growth forms, not an ecological census or tagged species.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, Mesh, MeshLambertMaterial, Quaternion, Uint8BufferAttribute, Vector3,
} from 'three';
import { inRavineClearing } from './exterior-clearing.js';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU = 2 * Math.PI, GOLD = Math.PI * (3 - Math.sqrt(5));
const vec = (x=0, y=0, z=0) => new Vector3(x,y,z);
const up = vec(0,1,0);
const radial = (a,r,y=0) => vec(r*Math.cos(a),y,r*Math.sin(a));
const tint = (color,k) => color.clone().multiplyScalar(k);
const palette = colors => colors.map(hex => new Color(hex));
const bark = palette([0x493627,0x634931,0x584c36]);
const leaves = palette([0x30553f,0x487446,0x628653,0x3c583c,0x638046]);
const fresh = palette([0x9d925b,0xb19a70,0x8ba363]);
const wax = palette([0x537f62,0x689660,0x89a968,0x588359]);
const stems = palette([0x6d7850,0x959461,0x77674c]);

// Shared indexed prototype buffers: no alpha cards, texture requests, new
// shadow casters, tick callbacks or per-leaf objects in the scene graph.
function writer(){
  const positions=[], colors=[], indices=[], uv=new LeafCoordinates();
  const vertex=(p,c,x,t)=>{
    uv.push(x,t);
    const i=positions.length/3;positions.push(p.x,p.y,p.z);
    for(const n of [c.r,c.g,c.b])colors.push(Math.round(Math.max(0,Math.min(1,n))*255));
    return i;
  };
  const tri=(a,b,c)=>indices.push(a,b,c);
  const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
  function finish(){
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(positions,3));
    g.setAttribute('color',new Uint8BufferAttribute(colors,3,true));
    uv.attach(g);
    g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    return g;
  }
  return {vertex,tri,quad,finish};
}

// Tapered woody stems with a local transported frame. Their upper rings
// disappear into the foliage; the basal collar is sunk slightly into the soil.
function spar(b, path, widths, colors, count=4){
  let previous,across;
  for(let i=0;i<path.length;i++){
    const tangent=path[Math.min(path.length-1,i+1)].clone().sub(path[Math.max(0,i-1)]).normalize();
    if(!across)across=(Math.abs(tangent.y)>.89?vec(1,0,0):up.clone()).cross(tangent).normalize();
    across.addScaledVector(tangent,-across.dot(tangent)).normalize();
    const side=tangent.clone().cross(across),ring=[];
    for(let j=0;j<count;j++){
      const a=TAU*j/count, c=Array.isArray(colors)?colors[i%colors.length]:colors;
      ring.push(b.vertex(path[i].clone().addScaledVector(across,widths[i]*Math.cos(a)).addScaledVector(side,widths[i]*Math.sin(a)),tint(c,.88+.12*Math.cos(a-.7))));
    }
    if(previous)for(let j=0;j<count;j++){const k=(j+1)%count;b.quad(previous[j],previous[k],ring[k],ring[j]);}
    previous=ring;
  }
}

// Fold at the full-length midvein. Four outline vertices preserve bilateral
// width, the off-axis apex and bow at the margins at middle distance; no
// interior center sample or extra skin faces. Axis is the real attachment.
function leaflet(b, p, yaw, reach, rise, width, shade, bow, curl=0){
  const aim=radial(yaw,1),side=radial(yaw+Math.PI/2,1);
  const mid=p.clone().addScaledVector(aim,reach*.50).addScaledVector(up,rise*.57+bow);
  const apex=p.clone().addScaledVector(aim,reach).addScaledVector(side,curl).addScaledVector(up,rise);
  const r=b.vertex(p,tint(shade,1.04),0,0);
  const l=b.vertex(mid.clone().addScaledVector(side,width),tint(shade,.84),1,.50);
  const h=b.vertex(mid.clone().addScaledVector(side,-width),shade,-1,.50),e=b.vertex(apex,tint(shade,.86),0,1);
  b.tri(r,e,l);b.tri(r,h,e);
}

function laurel(detailed){
  // Open forked lower bole, several horizontal plagiotropic tiers, clusters
  // of elliptical, acuminate leaves. Bronze is confined to the newest flush.
  const b=writer(),trunk=[vec(0,-.19,0),vec(.05,.55,-.04),vec(-.08,2.17,.07),vec(.15,3.87,.12),vec(.35,5.73,-.08)];
  spar(b,trunk,[.29,.18,.14,.10,.045],bark, detailed?7:5);
  const branchCount=detailed?7:5;
  for(let i=0;i<branchCount;i++){
    const a=.3+i*GOLD, t=i/(branchCount-1);
    // Grow directly out of the bent leader, including at its narrow tip.
    const joint=2.55+t*2.69, j=joint<trunk[3].y?2:3;
    const root=trunk[j].clone().lerp(trunk[j+1],(joint-trunk[j].y)/(trunk[j+1].y-trunk[j].y));
    const reach=1.13+1.17*Math.sin((.25+.70*t)*Math.PI);
    const fork=root.clone().add(radial(a-.08,reach*.59,.61));
    const end=root.clone().add(radial(a,reach,1.14+.23*t));
    spar(b,[root,fork,end],[.102*(1-.43*t),.066,.029],bark[1],3);
    for(const branchSide of [-1,1]){
      const ang=a+branchSide*(.62+.12*Math.sin(i));
      const base=fork.clone().lerp(end,branchSide===1?.42:.72);
      const tip=base.clone().add(radial(ang,.69,.47));
      spar(b,[base,tip],[.039,.014],bark[2],3);
      const n=detailed?6:4;
      for(let k=0;k<n;k++){
        const s=(k+.25)/n, node=base.clone().lerp(tip,s);
        const side=k%2?1:-1;
        const yaw=ang+side*(.41+.42*(1-s))+.18*Math.cos(3*i+2*k);
        const shade=(i===branchCount-1 && k>n-3)?fresh[k%3]:leaves[(3*i+k+(branchSide>0?1:0))%leaves.length];
        leaflet(b,node,yaw,.59+.17*Math.sin(k*1.8+i),.21-.58*s,.21+.06*Math.sin(k+2),
          tint(shade,.74+.29*t+.1*s),.095,side*.067);
      }
    }
  }
  // Young central flush closes the bare tip between the outer tiers.
  for(let i=0;i<7;i++){
    const base=trunk[3].clone().lerp(trunk[4],.77+.038*i);
    leaflet(b,base,GOLD*i,.72-.062*i,.19+.082*i,.165,i>4?fresh[i%3]:leaves[i],.09);
  }
  return b.finish();
}

export function banana(detailed){
  // Rolled upright spear, sheathing pseudostem and pendulous paddle leaves.
  // Older blades are physically torn apart along selected secondary veins:
  // there is air between the torn lobes and the midrib remains continuous.
  const b=writer(),crown=vec(.11,2.62,.10);
  spar(b,[vec(0,-.16,0),vec(.02,.40,.02),vec(.05,1.55,.06),crown],[.23,.19,.13,.082],stems,detailed?8:6);
  spar(b,[crown,vec(.18,3.63,.17),vec(.23,4.36,.26)],[.084,.067,.014],[stems[1],wax[2],wax[1]],5);
  for(let k=0;k<(detailed?8:6);k++){
    const a=.68+k*GOLD,d=radial(a,1),side=radial(a+Math.PI/2,1);
    const age=k/((detailed?8:6)-1), span=1.05+1.40*age+.25*Math.sin(2.5*k);
    const petiole=crown.clone().addScaledVector(d,.19+.19*age).addScaledVector(up,.39-.80*age);
    const start=petiole.clone().addScaledVector(d,.31).addScaledVector(up,.35-.22*age);
    spar(b,[crown,petiole,start],[.055,.042,.029],stems[1],3);
    const blade=t=>start.clone().addScaledVector(d,span*t).addScaledVector(side,(.14*Math.cos(k*1.9))*t*t)
      .addScaledVector(up,(1.60-.55*age)*Math.sin(t*Math.PI*.65)-(1.61*age)*t*t);
    const hue=wax[k%wax.length],bands=detailed?6:5;
    for(const handed of [-1,1]){
      for(let j=0;j<bands;j++){
        const t0=j/bands,t1=(j+1)/bands;
        const edge=(t,added)=>{
          const e=Math.min(1,Math.max(0,t+added));
          const w=.35*Math.pow(Math.max(0,Math.sin(Math.PI*e)),.76)*(1+.28*age);
          return blade(e).addScaledVector(side,w*handed).addScaledVector(d,-.22*w)
            .addScaledVector(up,-w*(.36+.17*handed*Math.sin(k+.75)));
        };
        const notch=j>0&&age>.28&&(j+k+(handed>0?1:0))%3===0?.052:0;
        const r0=b.vertex(blade(t0),tint(hue,1.10),0,t0),r1=b.vertex(blade(t1),tint(hue,1.08),0,t1);
        const e0=b.vertex(edge(t0,notch),tint(hue,.80+.09*Math.sin(k+j)),handed,t0+notch);
        const e1=b.vertex(edge(t1,0),tint(hue,.92+.07*Math.sin(j+k)),handed,t1);
        if(j===0)b.tri(r0,r1,e1);
        else if(j===bands-1)b.tri(r0,r1,e0);
        else b.quad(r0,r1,e1,e0);
      }
    }
  }
  return b.finish();
}

export function cycad(detailed){
  // Compact collar, a short, thick, rough bole and a low crown of pinnate
  // fronds. Paired stiff pinnae attach to an arching rachis, not palms' fans.
  const b=writer(),top=vec(.02,.94,-.03);
  spar(b,[vec(0,-.16,0),vec(0,.19,0),vec(.04,.66,-.01),top],[.24,.23,.17,.24],[bark[0],bark[1],stems[2],bark[1]],detailed?7:5);
  const count=detailed?9:7, pairs=detailed?7:4;
  for(let k=0;k<count;k++){
    const a=k*GOLD, young=k/count<.26, stretch=young?1.31:1.78+.12*Math.sin(2*k);
    const at=t=>top.clone().add(radial(a,stretch*t,(young?1.88:1.38)*t-(young?.82:1.39)*t*t));
    spar(b,[at(0),at(.52),at(1)],[.027,.021,.008],young?fresh[0]:stems[1],3);
    for(let j=0;j<pairs;j++)for(const sign of [-1,1]){
      const t=.13+.8*(j+(sign>0?.20:.50))/pairs, root=at(t);
      const span=.15+.42*Math.sin(Math.PI*t);
      const ang=a+sign*(1.04-.33*t),shade=young&&j<2?fresh[(j+1)%3]:leaves[(k+j)%4];
      const wide=radial(ang+Math.PI/2,.061*(1-.4*t)*(detailed?1:1.4));
      const mid=root.clone().add(radial(ang,span*.46,.09));
      const i=b.vertex(root,tint(shade,.80),0,0);
      const end=b.vertex(root.clone().add(radial(ang,span,.16-.22*t)),tint(shade,.86),0,1);
      // Alternate finer pinnae are asymmetric narrow blades. Their second
      // facet falls below a pixel at middle distance; keep every leaflet
      // tip and every pair rather than thinning out the visible crown.
      if((j+k)%2===0){
        const edge=b.vertex(mid.clone().addScaledVector(wide,sign),shade,sign,.46);
        b.tri(i,edge,end);
      }else{
        const l=b.vertex(mid.clone().sub(wide),shade,-1,.46),r=b.vertex(mid.clone().add(wide),tint(shade,.94),1,.46);
        b.tri(i,l,r);b.tri(l,end,r);
      }
    }
  }
  return b.finish();
}

const names=['Forked laurel-form trees','Banana-form paddles','Cycad-form rosettes'];
const makers=[laurel,banana,cycad];
// Conservative envelope across BOTH prototypes and both detail tiers.
// The radius jumps at the first outward foliage. Separating bole from crown
// permits real windows beneath the canopy without hiding the approach/rill.
const profiles=[
  {joint:2.54, bole:.35, crown:3.72, top:7.1},
  {joint:1.48, bole:.40, crown:3.54, top:4.98},
  {joint:.91, bole:.26, crown:2.27, top:2.26},
];
function hash(i,j,salt){
  let n=(Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(salt,1442695041))>>>0;
  n=Math.imul(n^(n>>>13),1274126177)>>>0;return ((n^(n>>>16))>>>0)/4294967296;
}

// Fixed jittered soil cells avoid rings and preserve recognizable plants
// when switching tiers. Wide-spaced grove centres are modulated by slope
// aspect, not the camera: denser in leeward pockets, open in ravine windows.
function planting(i,j,sampleGround){
  const r=salt=>hash(i,j,salt);
  const x=(i+.15+.70*r(1))*8.7,z=(j+.15+.70*r(2))*8.7,range=Math.hypot(x,z);
  if(range<23||range>68.5)return null;
  const stand=.49+.24*Math.sin(.13*x-.085*z)+.18*Math.cos(.072*x+.18*z);
  const ticket=r(3);if(ticket>.49+.43*stand)return null;
  // Palm crowns are intentionally picked out against the opposite wall of
  // the valley, and the giant umbrella has room to read as a single trunk.
  if((x>0&&z>0&&range<31)||(Math.hypot(x+16.5,z+23)<7.8))return null;
  const height=sampleGround(x,z),ground=Number.isFinite(height)?height:height?.y;
  if(!Number.isFinite(ground))return null;
  const landform=.40+.17*Math.sin(.095*x+.13*z);
  const clearing=inRavineClearing(x,z);
  const kind=clearing ? (r(5)<.33?1:2) : r(4)<landform?0:r(5)<.53?1:2;
  const sheltered=.5+.5*Math.cos(.09*x-.16*z);
  const nearValley=x>2&&z>3&&range<42;
  let sy=(.76+.61*r(6))*(nearValley?.86:1);
  // Older individual trees in the far third of the ravine occupy the
  // middle-height tier above the low palms; leave gaps between their crowns.
  if(kind===0)sy*=range>42?1.46:1.21;
  if(clearing)sy*=kind===1?.51:.78;
  const sxz=.79+.43*r(7)+.09*sheltered, yaw=r(8)*TAU,cy=profiles[kind];
  const y=ground-.025;
  if(!admitsExteriorVolume(x,y-.20*sy,z,cy.bole*sxz,(cy.joint+.20)*sy)
    || !admitsExteriorVolume(x,y+cy.joint*sy,z,cy.crown*sxz,(cy.top-cy.joint)*sy))return null;
  return {i,j,x,y,z,kind,sxz,sy,yaw,depth:range<41?'slope':'valley',supplemental:ticket>.32+.29*stand,
    tint:.89+.12*r(9), warmth:r(10),sector:((x>=0)?1:0)+((z>=0)?2:0)};
}

export function createExteriorMidstory({sampleGround,detailed=false,forest}={}){
  const group=new Group();group.name='Middle canopy | seeded forest groves';
  const stands=[],stats={instances:0,triangles:0,batches:0,sectors:[0,0,0,0],forms:[0,0,0],depth:{slope:0,valley:0}};
  group.userData.midstoryStats=stats;
  if(typeof sampleGround!=='function')return group;
  const batches=new Map();
  for(let j=-8;j<8;j++)for(let i=-8;i<8;i++){
    const p=planting(i,j,sampleGround);if(!p||(!detailed&&p.supplemental))continue;
    const key=p.sector*3+p.kind;
    if(!batches.has(key))batches.set(key,[]);batches.get(key).push(p);
    stats.instances++;stats.sectors[p.sector]++;stats.forms[p.kind]++;stats.depth[p.depth]++;
    stands.push([i,j,p.x,p.y,p.z,p.kind,p.sxz,p.sy]);
  }
  group.userData.midstorySites=stands;
  if(!stats.instances)return group;
  const material=new MeshLambertMaterial({name:'Middle canopy | bark and folded blades',vertexColors:true,side:DoubleSide});
  const prototypes=[],m=new Matrix4(),q=new Quaternion(),c=new Color();
  for(const [key,sites] of batches){
    const kind=key%3,g=prototypes[kind]??=makers[kind](detailed);
    const mesh=new InstancedMesh(g,material,sites.length);
    for(const [i,p] of sites.entries()){
      m.compose(vec(p.x,p.y,p.z),q.setFromAxisAngle(up,p.yaw),vec(p.sxz,p.sy,p.sxz));
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,c.setRGB(p.tint*(.97+.04*p.warmth),p.tint,p.tint*(1.01-.07*p.warmth)));
    }
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
    mesh.name=names[kind]+' | '+['northwest','northeast','southwest','southeast'][Math.floor(key/3)];
    mesh.computeBoundingSphere();mesh.computeBoundingBox();
    mesh.matrixAutoUpdate=false;mesh.castShadow=false;mesh.receiveShadow=false;
    stats.triangles+=g.index.count/3*sites.length;stats.batches++;group.add(mesh);
  }
  if (forest && detailed) {
    const hosts = crownAnchors(forest,sampleGround);
    if (hosts.length) {
      const branches = new Mesh(drapeCrowns(hosts),material);
      branches.name = 'Canopy forks | leaf sprays and pendant climbers';
      branches.userData.hosts = hosts.map(({p})=>p.toArray());
      branches.matrixAutoUpdate = false;
      group.add(branches);
      stats.triangles += branches.geometry.index.count/3;
      stats.batches++;
    }
  }
  return group;
}

// Nested sprays sit along the upper side of a branch. Older blades cascade
// past its elbow while young shoots angle toward the light. Every insertion
// follows the actual path of the woody spar or the pendant stem.
function drapeCrowns(hosts) {
  const out=writer();
  for (const {p,yaw} of hosts) {
    const rnd=salt=>hash(Math.round(p.x*100),Math.round(p.z*100+p.y),salt);
    const side=rnd(0)<.5?-1:1;
    const scale=.77+.23*rnd(1), angle=yaw+side*.53;
    const elbow=p.clone().add(radial(yaw,.78*scale,.13+.29*rnd(2)));
    const leader=elbow.clone().add(radial(angle,.91*scale,.46+.28*rnd(3)));
    const fork=elbow.clone().add(radial(yaw-side*.90,.74*scale,.17+.17*rnd(4)));
    spar(out,[p,elbow,leader],[.139,.094,.024],bark,5);
    spar(out,[elbow,fork],[.079,.024],bark[2],4);
    for (const [i,tip] of [leader,fork,elbow].entries()) {
      const base=i===2?p:elbow, phase=TAU*rnd(7+i);
      const hue=leaves[Math.floor(rnd(11+i)*leaves.length)];
      // A longer, bright central tuft and two spreading lateral fans.
      for (let k=0;k<10;k++) {
        const seed=20+10*i+k, young=k>7;
        const t=.24+.084*k, root=base.clone().lerp(tip,t);
        const len=scale*(.66+.45*rnd(seed));
        const bearing=phase+GOLD*k+.23*rnd(seed+33);
        const color=tint(young?wax[i]:hue,.78+.31*rnd(seed+64));
        const lift=(young?.51:.17)*len, drop=len*(young?.17:.65+.45*rnd(seed+90));
        const along=radial(bearing,len*(young?.51:1)), across=radial(bearing+Math.PI/2,len*.157);
        const blade=(s,w,bow,pigment)=>out.vertex(root.clone().addScaledVector(along,s)
          .addScaledVector(across,w+.51*side*s*s).addScaledVector(up,lift*s+bow-drop*s*s),
          tint(color,pigment),w,s);
        const start=blade(0,0,0,.62), left=blade(.37,1,.092,.89), right=blade(.37,-1,.10,.80);
        const mid=blade(.64,0,.146,1.09), end=blade(1,0,0,.93);
        out.tri(start,left,mid); out.tri(start,mid,right); out.tri(left,end,mid); out.tri(mid,end,right);
      }
    }
    const length=1.20+1.84*rnd(124);
    for(let n=0;n<(rnd(125)>.42?2:1);n++){
      const start=n?leader:fork;
      const nodes=[start], hang=length*(n?.61:1);
      for (let k=1;k<=5;k++) {
        const s=k/5;
        nodes.push(start.clone().add(radial(angle+side*(n?-.8:.3),.16*s+.09*Math.sin(4*s),-hang*s))
          .add(radial(angle+Math.PI/2,.071*Math.sin(s*7))));
      }
      spar(out,nodes,[.023,.020,.016,.013,.010,.006],stems[0],3);
      for (let k=0;k<10;k++) {
        const j=Math.floor(k/2), root=nodes[j].clone().lerp(nodes[j+1],k%2?.73:.16);
        const size=(.41+.21*rnd(133+k))*(1-.055*k);
        leaflet(out,root,yaw+(k%2?1:-1)*(.9+.78*rnd(144+k)),.8*size,-.85*size,.34*size,
          wax[(j+n)%4],.08,.05*side);
      }
    }
  }
  return out.finish();
}
