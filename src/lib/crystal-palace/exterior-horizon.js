// Distant trees are three-dimensional crowns and boughs on the released
// terrain. They are not another panorama or a radial fog/sky substitute.
// The source canopy thins beyond ~70 m, well before the dry far rim at 160 m.
import {
  BufferGeometry, Color, DataTexture, Float32BufferAttribute, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, MeshStandardMaterial, RepeatWrapping
} from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
function prng(seed) {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
const randomBetween = (rnd, a, b) => lerp(a, b, rnd());
const lerpColor = (a, b, t) => a.clone().lerp(b, t);
const color = hex => new Color(hex);
// Related across bands rather than painterly blue backdrops. The Palace's
// own atmospheric fog, exposure, sun and moon still act on every vertex.
const foliage = ['#234e3b','#3b5c32','#255946','#414f2e','#325d44','#345639','#4a643a'].map(color);
const timber = ['#492e20','#412c22','#493921','#38291f'].map(color);
const shade = color('#102d29'), distant = color('#2d4d47'), leafTips = color('#708348');

const bands = [
  { radius: 80, depth: 11, count: 27, phase: .17 },
  { radius: 105, depth: 13, count: 37, phase: .62 },
  { radius: 133, depth: 14, count: 42, phase: .06 },
  { radius: 158, depth: 10, count: 48, phase: .47 },
];

// Common trunks never jump when the user changes detail mode. Detailed mode
// adds trees in selected interstices, not a wholesale relocation. Each root
// and its seed are independent of earlier rejections (e.g. a wet channel).
export function planHorizonTrees(sampleGround, detailed = false) {
  if (typeof sampleGround !== 'function') return [];
  const trees = [], occupied = new Map();
  // Avoid placing two nearly coincident boles when near/far clumps overlap.
  const accept = t => {
    const {x,y,z,height,spread} = t;
    if (!admitsExteriorVolume(x,y-.50,z,spread*1.16,height+.50)) return;
    const gx=Math.floor(x/3),gz=Math.floor(z/3);
    for(let i=gx-1;i<=gx+1;i++)for(let j=gz-1;j<=gz+1;j++){
      const list=occupied.get(i+','+j);
      if(list?.some(other=>Math.hypot(other.x-x,other.z-z)<2.75)) return;
    }
    const k=gx+','+gz;if(!occupied.has(k))occupied.set(k,[]);
    occupied.get(k).push(t);trees.push(t);
  };
  // A lower, scalloped forest edge screens the feet of the tall timber across
  // the southeast clearing. The valley floor stays open in front of this band.
  for (let i=0; i<19; i++) {
    const seed=Math.imul(i+23,1578231), rnd=prng(seed);
    const theta=.19+(i+randomBetween(rnd,-.30,.30))*.066;
    const radius=65+4*Math.sin(7*theta)+randomBetween(rnd,-2.5,3.5);
    const x=radius*Math.cos(theta),z=radius*Math.sin(theta),y=sampleGround(x,z);
    if (!Number.isFinite(y)) continue;
    const form=i%5===1?'palm':i%5===4?'tiered':'copse';
    accept({x,y,z,theta,seed,form,band:0,extra:false,height:randomBetween(rnd,12,19)*(form==='palm'?1.43:1),
      spread:randomBetween(rnd,6.4,9.1)});
  }
  for (const extra of detailed ? [false, true] : [false]) for (const [j, band] of bands.entries()) {
    for (let i = 0; i < band.count; i++) {
      if (extra && (i + j) % 2 !== 0) continue;
      const seed = (Math.imul(j + 1, 2654435761) ^ Math.imul(i + 11, 2246822519) ^ (extra ? 0x5d1f793 : 0x3f2a4b7)) >>> 0;
      const rnd = prng(seed);
      const theta = TAU * (i + band.phase + (extra ? .47 : 0) + randomBetween(rnd, -.25, .25)) / band.count;
      // Long waves join adjoining sectors; no terrain change at a compass seam.
      const run = Math.sin(theta * 3 + j) * 2.3 + Math.sin(theta * 7 - j * .6) * 1.7;
      const r = band.radius + run + randomBetween(rnd, -band.depth, band.depth);
      const x = Math.cos(theta) * r, z = Math.sin(theta) * r;
      const y = sampleGround(x, z);
      if (!Number.isFinite(y)) continue;
      const se = Math.max(0, Math.cos(theta - Math.PI / 4)) ** 5;
      // The real basin is below eye height. Shorter central crowns in the
      // near bands allow a view *into* it; taller shoulders frame, not seal, it.
      // A taller opposite valley wall reads above the glazing on the east
      // and south flanks. The modeled soil does NOT change. Leave a shallow
      // saddle at 45° for the layered ravine, instead of a circular skyline.
      const angular = Math.atan2(Math.sin(theta-Math.PI/4),Math.cos(theta-Math.PI/4));
      const easternCatchment = Math.max(0, Math.cos(angular*.82));
      const saddle = Math.exp(-.5*(angular/.30)**2);
      const wall = easternCatchment*(1-.94*saddle)*[0,.15,.60,1][j];
      const shelf = randomBetween(rnd, 0, 1);
      const form = shelf < .22 ? 'tiered' : shelf < .44 ? 'spreading' : shelf < .65 ? 'emergent'
        : shelf < .82 ? 'palm' : 'fig';
      const height = randomBetween(rnd, 19, 31) * (form === 'emergent' ? 1.36 : form === 'palm' ? 1.12 : 1)
        * (1 - se * [ .54, .45, .31, .21 ][j]) * (extra ? .83 : 1) + wall*randomBetween(rnd, 12, 20);
      const spread = randomBetween(rnd, 7.3, 12.6) * (form === 'spreading' || form === 'fig' ? 1.20 : .94)
        * (1 - .12 * se) * (extra ? .85 : 1);
      // The maximum crown and root extents below fit these bounds. At r>65 m
      // this volume can never screen the nearby cascade, doors or interior.
      accept({ x, y, z, height, spread, form, theta, band: j, seed, extra });
      // Short recruits in gaps below the high branches turn the view into
      // a *forest*, rather than a row of street trees. Plant a separate stem
      // and broad shade crown in the adjacent cell. Follow the real slopes:
      // in the trough these tops sit far below their neighbors on the rims.
      const ca=theta + TAU*randomBetween(rnd,.37,.70)/band.count;
      const cr=r+randomBetween(rnd,-6.0,5.0), cx=cr*Math.cos(ca), cz=cr*Math.sin(ca);
      const cy=sampleGround(cx,cz);
      if(Number.isFinite(cy)) accept({x:cx,y:cy,z:cz,
        height:height*randomBetween(rnd,.49,.71),spread:randomBetween(rnd,7.5,13.0),
        form:'copse',theta:ca,band:j,seed:seed^0x76babcde,extra});
    }
  }
  return trees;
}

function sectorBuffers() { return { p: [], c: [], idx: [] }; }
function vertex(buf, p, c) {
  const i = buf.p.length / 3;
  buf.p.push(...p); buf.c.push(c.r, c.g, c.b); return i;
}
const triangle = (buf, a, b, c) => buf.idx.push(a, b, c);

// Tapered bough with horizontal cross-sections: outward-wound side faces and
// no hidden cap. Limbs are steep and submerged at their node/crown joins.
function stem(buf, start, end, footR, tipR, sides, bark, phase) {
  const p = [], q = [], tint = bark.clone();
  for (let k = 0; k < sides; k++) {
    const a = phase - TAU * k / sides, c = Math.cos(a), s = Math.sin(a);
    tint.copy(bark).multiplyScalar(.76 + .19 * Math.cos(a-.7));
    p.push(vertex(buf, [start[0]+footR*c, start[1], start[2]+footR*s], tint));
    q.push(vertex(buf, [end[0]+tipR*c, end[1], end[2]+tipR*s], tint));
  }
  for (let k = 0; k < sides; k++) {
    const l = (k + 1) % sides;
    triangle(buf, p[k], p[l], q[k]); triangle(buf, p[l], q[l], q[k]);
  }
}

// Each crown is a branch-supported asymmetric, scalloped volume. The broad
// outer points are irregular; interpolated normals make a canopy, not a row
// of flat billboard cards. Crown underside is closed for balcony stereo.
function cushion(buf, rnd, center, wide, deep, relief, phase, base, n) {
  const [x, y, z] = center;
  const cap = [], lips = [];
  const dark = lerpColor(base, shade, .74), amber = lerpColor(base, leafTips, .19);
  const a0 = randomBetween(rnd, 0, TAU), ca = Math.cos(phase), sa = Math.sin(phase);
  const offset = (dx, h, dz) => [x + dx*ca - dz*sa, y+h, z + dx*sa + dz*ca];
  const top = vertex(buf, offset(-wide*.075, relief*.59, -deep*.08), amber);
  const bottom = vertex(buf, offset(0,-relief*.43,0), dark);
  for (let k = 0; k < n; k++) {
    const a = a0 - TAU * (k + randomBetween(rnd, -.14, .14)) / n;
    const lobe = randomBetween(rnd, .77, 1.00) * (1 + .035*Math.sin(3*a));
    const rx = Math.cos(a)*wide*lobe, rz = Math.sin(a)*deep*lobe;
    const h = randomBetween(rnd, -.17, .16);
    const crownTint = base.clone().multiplyScalar(randomBetween(rnd, .93, 1.08));
    const lipTint = lerpColor(crownTint, dark, randomBetween(rnd, .25, .62));
    cap.push(vertex(buf, offset(rx * .60, relief*(.39 + h), rz*.58), lerpColor(crownTint,amber,.25+.21*Math.cos(a))));
    lips.push(vertex(buf, offset(rx, relief*(.09 + h), rz), lipTint));

  }
  for (let k = 0; k < n; k++) {
    const l = (k+1)%n;
    triangle(buf, top, cap[k], cap[l]);
    triangle(buf, cap[k], lips[k], lips[l]); triangle(buf, cap[k], lips[l], cap[l]);
    triangle(buf, bottom, lips[l], lips[k]);
  }
}

// Ribbed, arching feather fronds with a serrated outline. The folded strips
// stay legible at a few pixels wide and share the opaque crown/wood batch.
function palm(buf, rnd, x, y, z, h, radius, phase, leaf, bark) {
  const dx=Math.cos(phase)*radius*.22, dz=Math.sin(phase)*radius*.22;
  const collar=[x+dx,y+h*.90,z+dz], bend=[x+dx*.19,y+h*.53,z+dz*.19];
  stem(buf,[x,y-.5,z],bend,.14+.006*h,.14,5,bark,phase);
  stem(buf,bend,collar,.14,.18,5,bark,phase);
  const count=7;
  for(let k=0;k<count;k++) {
    const a=phase+k*TAU/count+randomBetween(rnd,-.12,.12), ca=Math.cos(a),sa=Math.sin(a);
    const reach=radius*randomBetween(rnd,.68,.95), sag=h*randomBetween(rnd,.10,.20);
    const lift=h*randomBetween(rnd,.07,.11), width=reach*randomBetween(rnd,.11,.18);
    const tint=leaf.clone().multiplyScalar(randomBetween(rnd,.84,1.16));
    const underside=lerpColor(tint,shade,.50);
    const at=(t,side=0,drop=0)=>[collar[0]+ca*reach*t-sa*side,
      collar[1]+lift*Math.sin(Math.PI*t)-sag*t*t-drop, collar[2]+sa*reach*t+ca*side];
    let spine=vertex(buf,at(0),tint), keel=vertex(buf,at(0,0,width*.12),underside);
    for(let j=0;j<3;j++) {
      const t=(j+1)/3, mid=t-1/6;
      const w=width*Math.sin(Math.PI*mid)**.63;
      const next=vertex(buf,at(t),lerpColor(tint,leafTips,.12*t));
      const lower=vertex(buf,at(t,0,w*.16),underside);
      // Swept tips give the margins small gaps between adjacent pinnae.
      for(const side of [-1,1]) {
        const edge=vertex(buf,at(mid+.12,side*w,w*.36),side<0?tint:underside);
        if(side<0) triangle(buf,spine,next,edge);
        else triangle(buf,spine,edge,next);
        // The headsets also see the silhouette from below the frond.
        if(side<0) triangle(buf,edge,lower,keel);
        else triangle(buf,lower,edge,keel);
      }
      spine=next; keel=lower;
    }
  }
}

function addTree(buf, t) {
  const {x,y,z,height:H,spread:R,form,band} = t, rnd = prng(t.seed ^ 0xfed14f8b);
  const phi = rnd()*TAU;
  const c = foliage[Math.floor(rnd()*foliage.length)].clone().lerp(distant,.05+band*.065);
  const bark = timber[Math.floor(rnd()*timber.length)];
  if(form==='palm') {
    palm(buf,rnd,x,y,z,H,R,phi,c,bark);
    return;
  }
  if(form==='copse'){
    const tip=[x+Math.cos(phi)*R*.08,y+H*.71,z+Math.sin(phi)*R*.08];
    const breadth=R*randomBetween(rnd,.80,1.00);
    stem(buf,[x,y-.50,z],tip,.30,.13,4,bark,phi);
    cushion(buf,rnd,[tip[0],y+H*.78,tip[2]],breadth,breadth*randomBetween(rnd,.75,.94),
      H*.43,phi,c.clone().multiplyScalar(randomBetween(rnd,.77,.95)),7);
    return;
  }
  const dx = Math.cos(phi)*R*.095, dz = Math.sin(phi)*R*.095;
  const base=[x,y-.50,z], fork=[x+dx*.54,y+.47*H,z+dz*.54];
  const stout = .18 + .0105*H + (form === 'emergent' ? .11 : 0);
  stem(buf,base,fork,stout*1.32,stout*.70,5,bark,phi);
  const count = form === 'emergent' ? 2 : 3;
  const rise = form === 'emergent' ? .24 : form === 'tiered' ? .17 : form === 'fig' ? .34 : .23;
  for (let j=0; j<count; j++) {
    const a = phi+TAU*j/count + randomBetween(rnd,-.30,.30);
    const top = j===0, off = R*(top ? .17 : randomBetween(rnd, .38,.51));
    const cx=x+dx+off*Math.cos(a),cz=z+dz+off*Math.sin(a);
    const cy=y+H*(top ? 1 - rise*.61 : form==='tiered' ? .43 + .14*j : form==='spreading' ? .84+.035*j : .72 + .06*j);
    const relief = H*(top ? rise : rise*.73);
    const wide = R*(top ? .73 : .53)*randomBetween(rnd,.88,1.00);
    const deep = wide*randomBetween(rnd,.73,1.00);
    const crownColor = c.clone().multiplyScalar(top ? 1.03 : randomBetween(rnd,.90,1.04));
    stem(buf,fork,[cx,cy,cz],stout*.75,stout*.29,4,bark,phi+.4*j);
    cushion(buf,rnd,[cx,cy,cz],wide,deep,relief,a,crownColor,top ? 8 : 7);
    if(form==='fig' && !top) {
      // Aerial root pillars under the heavy outer limbs.
      const foot=[cx+.14,y-.5,cz-.09];
      stem(buf,foot,[cx,cy,cz],.13,.09,3,bark,a);
    }
  }
}

// A shared, seamless leaf texture breaks up the smooth crown faces where the
// hillside brings them closest. Mipmaps blend the marks into tone on far ridges.
function crownTexture() {
  const size=64, pixels=new Uint8Array(size*size*4).fill(255), rnd=prng(0x71ab520);
  for(let i=0; i<size*size; i++) {
    const k=i*4, value=214+Math.floor(12*rnd());
    pixels[k]=value; pixels[k+1]=value; pixels[k+2]=value;
  }
  for(let i=0; i<360; i++) {
    const x=Math.floor(rnd()*size), y=Math.floor(rnd()*size), slope=rnd()<.5?-1:1;
    const length=2+Math.floor(rnd()*6), tone=Math.floor(154+rnd()*101);
    for(let j=0; j<length; j++) {
      const k=4*(((y+slope*Math.floor(j*.5)+size)%size)*size+(x+j)%size);
      pixels[k]=tone; pixels[k+1]=Math.min(255,tone+4); pixels[k+2]=tone;
    }
  }
  const map=new DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=RepeatWrapping; map.generateMipmaps=true;
  map.minFilter=LinearMipmapLinearFilter; map.magFilter=LinearFilter;
  map.needsUpdate=true;
  return map;
}

export function createExteriorHorizon({sampleGround, detailed = false} = {}) {
  const group = new Group();
  group.name = 'Distant forest | basin, shoulders and outer ridge';
  const trees = planHorizonTrees(sampleGround,detailed);
  const sectors = Array.from({length:4}, sectorBuffers);
  const stats = {trees: trees.length, coppiceTrees:trees.filter(t=>t.form==='copse').length,
    bands:[0,0,0,0], triangles:0, batches:0};
  group.userData.horizonStats = stats;
  if (!trees.length) return group;
  const mat = new MeshStandardMaterial({ name: 'Distant crown and branch pigments', vertexColors:true,
    metalness:0, roughness:1, map:crownTexture() });
  for (const t of trees) {
    const angle = (t.theta % TAU + TAU) % TAU;
    addTree(sectors[Math.min(3, Math.floor(4*angle/TAU))], t);
    stats.bands[t.band]++;
  }
  const names = ['southeast basin','southwest shoulder','northwest ridge','northeast shoulder'];
  sectors.forEach((s,i) => {
    if (!s.idx.length) return;
    const geo = new BufferGeometry();
    geo.setAttribute('position',new Float32BufferAttribute(s.p,3));
    geo.setAttribute('color',new Float32BufferAttribute(s.c,3));
    const uv=[];
    for(let k=0; k<s.p.length; k+=3) {
      const x=s.p[k], y=s.p[k+1], z=s.p[k+2];
      uv.push((x+.31*y)/4.7,(z-.47*y)/4.7);
    }
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.setIndex(s.idx); geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
    const m = new Mesh(geo,mat);
    m.name = 'Far canopy and timber | '+names[i];
    // A distant fill is never an XR controller target or a shadow pass. The
    // static directional and hemisphere light still model the surface.
    m.castShadow = false; m.receiveShadow = false; m.raycast=()=>{};
    group.add(m); stats.triangles+=s.idx.length/3; stats.batches++;
  });
  return group;
}
