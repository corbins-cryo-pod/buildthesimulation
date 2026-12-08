// Repair only the paired north tree cards in the released lightweight GLB.
// The bottom of this authored alpha cutout spans a dip, so its midpoint hangs
// up to ~1.4 m above the ground from the north door despite buried endpoints.
// Keep the cutout and upper crown; shape the lower strip to the actual substrate
// only near its own root, without replacing the forest or stretching other cards.
import { Float32BufferAttribute, Matrix4, Vector3 } from 'three';

const firstVertices = [80, 84];
const firstIndices = [120, 126];
const baseWorldXZ = [[3.86,-38.68],[5.31,-14.64],[-5.24,-26.06],[14.42,-27.25]];
// Wood-axis controls measured in the two bark atlas tiles. Tuck the widest
// flares inward near the ground so a crossed card cannot trail down the hill.
const rootStrip = [[.411,.42],[.525,.49]];
const smooth=t=>t*t*(3-2*t);
const tessellated = new WeakSet();

export function groundLightweightNorthTrunk(forest, { detailed = false, sampleGround } = {}) {
  if (detailed || !forest?.getObjectByName || typeof sampleGround !== 'function') return false;
  const tree = forest.getObjectByName('mesh_6');
  if(!tree?.isMesh || tree.isInstancedMesh || tree.parent?.name !== 'Canopy__sector_6' ||
    tree.material?.name !== 'Canopy | original tree and leaf forms') return false;
  const g = tree.geometry, p = g?.getAttribute('position'), uv = g?.getAttribute('uv'), index = g?.getIndex();
  const pigment=g?.getAttribute('color');
  if(tessellated.has(g) || p?.count !== 240 || uv?.count !== 240 || index?.count !== 360 ||
    g.groups.length || Object.keys(g.attributes).length !== (pigment ? 3 : 2) ||
    g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  // Keep this version-pinned patch off any future/alternate asset that happens
  // to have the same recycled Blender mesh name or a different placement.
  tree.updateWorldMatrix(true,false);
  const toWorld = tree.matrixWorld, toLocal = new Matrix4().copy(toWorld).invert();
  const corner = i => new Vector3().fromBufferAttribute(p,i).applyMatrix4(toWorld);
  const quads=[];
  for(let j=0;j<2;j++){
    const i=firstVertices[j], at=firstIndices[j], expected=[i,i+1,i+2,i,i+2,i+3];
    if(expected.some((v,k)=>index.getX(at+k)!==v))return false;
    const world=[0,1,2,3].map(k=>corner(i+k));
    if(world.slice(0,2).some((v,k)=>Math.hypot(v.x-baseWorldXZ[j*2+k][0],v.z-baseWorldXZ[j*2+k][1])>.05))return false;
    quads.push(world);
  }

  // Addition is a narrow retessellation of the original texture panel, not a
  // second overlapped mesh. Use fresh float attributes because the GLB's
  // quantized shared layouts cannot represent arbitrary ground-contact points.
  const positions=[], texcoords=[], colors=[], indices=[];
  for(let i=0;i<p.count;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i));
    texcoords.push(uv.getX(i),uv.getY(i));
    if(pigment) colors.push(pigment.getX(i),pigment.getY(i),pigment.getZ(i));
    else colors.push(1,1,1);
  }
  for(let i=0;i<index.count;i++){
    if (i>=firstIndices[0] && i<firstIndices[1]+6) continue;
    indices.push(index.getX(i));
  }
  const add=(world,u,v,h,first)=>{
    const id=positions.length/3;
    world.applyMatrix4(toLocal).toArray(positions,positions.length);
    texcoords.push(u,v);
    // The atlas bark is unlit and pale tan. Local earthy pigmentation only
    // on this lower strip hides the card seam without dimming a single leaf.
    const t=smooth(Math.min(1,h/.41));
    for (const [get,base] of [['getX',.34],['getY',.24],['getZ',.13]]) {
      const tint = pigment ? pigment[get](first)*(1-h) + pigment[get](first+3)*h : 1;
      colors.push(tint*(base+(1-base)*t));
    }
    return id;
  };
  const levels=[0,.075,.16,.27,.41,1], split=.27, burial=.46;
  for(const [j,[bl,br,tr,tl]] of quads.entries()){
    const n=Math.ceil(bl.distanceTo(br)/.44), i=firstVertices[j], [axis,width]=rootStrip[j];
    const lowerU=(t,h)=>axis+(t-axis)*(width+(1-width)*smooth(Math.min(1,h/split)));
    const yLimit=new Float32Array(n+1).fill(Infinity);
    // Guard between the segment endpoints too. The authored terrain is not
    // linear here; simply lowering the two corners leaves the center hanging.
    for(let k=0;k<n;k++){
      let lowest=Infinity;
      for(const s of [0,.25,.50,.75,1]){
        const t=lowerU((k+s)/n,0),x=bl.x+(br.x-bl.x)*t,z=bl.z+(br.z-bl.z)*t;
        const y=sampleGround(x,z);
        if(!Number.isFinite(y))return false; // no paint across unmeasured gaps
        lowest=Math.min(lowest,y);
      }
      yLimit[k]=Math.min(yLimit[k],lowest-burial);
      yLimit[k+1]=Math.min(yLimit[k+1],lowest-burial);
    }
    const row=[];
    const mix=(a,b,t)=>a+(b-a)*t;
    for(let k=0;k<=n;k++){
      const t=k/n, low=bl.clone().lerp(br,t), top=tl.clone().lerp(tr,t);
      const rootY=Math.min(low.y,yLimit[k]);
      const loU=mix(uv.getX(i),uv.getX(i+1),t), loV=mix(uv.getY(i),uv.getY(i+1),t);
      const hiU=mix(uv.getX(i+3),uv.getX(i+2),t), hiV=mix(uv.getY(i+3),uv.getY(i+2),t);
      row.push(levels.map(h=>{
        if(h===1&&k===0)return i+3;
        if(h===1&&k===n)return i+2;
        const warped=lowerU(t,h);
        const pos=bl.clone().lerp(br,warped).lerp(tl.clone().lerp(tr,warped),h);
        pos.y=mix(rootY,low.y,smooth(Math.min(1,h/split)))+h*(top.y-low.y);
        return add(pos,mix(loU,hiU,h),mix(loV,hiV,h),h,i);
      }));
      if(k===0)continue;
      for(let r=0;r<levels.length-1;r++){
        const [a,b,c,d]=[row[k-1][r],row[k][r],row[k][r+1],row[k-1][r+1]];
        indices.push(a,b,c,a,c,d);
      }
    }
  }
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new Float32BufferAttribute(texcoords,2));
  g.setAttribute('color',new Float32BufferAttribute(colors,3));
  g.setIndex(indices);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  // This mesh alone uses vertex colors. The forest lighting controller
  // already owns the atlas tint, so inherit its mutable Color (not its
  // materials or their vertex-color setting) through day/night changes.
  const legacyMaterial=tree.material, patchedMaterial=legacyMaterial.clone();
  patchedMaterial.color=legacyMaterial.color;
  patchedMaterial.vertexColors=true;
  tree.material=patchedMaterial;
  tessellated.add(g);
  return true;
}
