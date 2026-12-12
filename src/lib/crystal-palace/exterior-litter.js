// Fallen material accumulates in pockets along the two banks of the graded walk.
// Each fragment lies in its own local soil plane. Nothing moves with the camera.
import {
  BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh,
  Matrix4, MeshLambertMaterial, Quaternion, Vector3,
} from 'three';
import { admitsExteriorVolume } from './exterior-sightlines.js';

const UP = new Vector3(0,1,0), TAU = 2*Math.PI;
const random = seed => () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;

function specimen(name, build) {
  const positions=[], colors=[], indices=[];
  function vertex(x,y,z,hex,light=1) {
    const i=positions.length/3;
    positions.push(x,y,z);
    colors.push(...new Color(hex).multiplyScalar(light).toArray());
    return i;
  }
  // Join consecutive rows along +X, with the row running from -Z to +Z.
  function strip(rows) {
    for(let i=1;i<rows.length;i++) {
      const a=rows[i-1],b=rows[i];
      for(let j=1;j<a.length;j++) indices.push(a[j-1],a[j],b[j-1],b[j-1],a[j],b[j]);
    }
  }
  build(vertex,strip,(a,b,c)=>indices.push(a,b,c));
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const {center,radius}=geometry.boundingSphere;
  return {name,geometry,reach:radius+center.length(),sites:[]};
}

function fallenLeaf(broad,detailed) {
  return specimen(broad?'Curled fig leaves':'Copper lance leaves',(vertex,strip,triangle)=>{
    const rows=[],rib=[],n=detailed?7:4;
    let previous;
    for(let i=0;i<=n;i++) {
      const t=i/n, profile=Math.sin(Math.PI*t), x=(t-.5)*(broad ? .35 : .42);
      const z=(broad ? .021 : -.026)*profile, y=.003+.045*t**5+.009*(1-t)**4;
      const width=.002+(broad ? .084 : .046)*profile**(broad ? .67 : 1.06)*(1.24-.54*t);
      const fade=.65+.37*profile, vein=.0034-.0027*t;
      function edge(side) {
        const torn=broad&&side===1&&i===n-2;
        const curl=profile*(.025+.018*Math.sin(side*2+9*t));
        return vertex(x,y+curl,z+side*width*(torn ? .68 : 1),torn?0x704228:0x99623b,fade);
      }
      // The lateral veins on a curled blade run towards the tip and taper
      // before the dark, brittle margin.
      if(detailed && broad && i>=2 && i<=4) {
        for(const side of [-1,1]) {
          const a=vertex(previous.x-.002,previous.y+.002,previous.z,0xc19550);
          const b=vertex(previous.x+.002,previous.y+.002,previous.z,0xc19550);
          const c=vertex(x,y+.002+profile*(side<0 ? .01 : .006),z+side*width*.55,0xb77c44);
          triangle(a,b,c);
        }
      }
      previous={x,y,z};
      const row=[edge(-1)];
      if(detailed && broad)row.push(vertex(x,y+.01*profile,z-width*.56,0xb98244,fade));
      row.push(vertex(x,y,z,broad?0x92582f:0xb67e44,fade));
      if(detailed && broad)row.push(vertex(x,y+.006*profile,z+width*.58,0xaa7138,fade));
      row.push(edge(1));
      rows.push(row);
      if(!i)rib.push([vertex(x-.052,.004,-.003,0x61412a),vertex(x-.052,.004,.003,0x61412a)]);
      rib.push([vertex(x,y+.003,z-vein,0xd9b071,fade),vertex(x,y+.003,z+vein,0xd9b071,fade)]);
    }
    strip(rows);
    strip(rib);
  });
}

function brokenFrond(detailed) {
  return specimen('Shed palm fronds',(vertex,strip)=>{
    const n=detailed?8:5,spine=[];
    for(let i=0;i<=n;i++) {
      const t=i/n,x=.87*(t-.5),z=.046*Math.sin(Math.PI*t),y=.009+.041*t**3;
      const radius=.015-.011*t;
      spine.push([vertex(x,y,z-radius,0x705033),vertex(x,y+radius,z,0xc4985f),vertex(x,y,z+radius,0x866342)]);
      if(!i)continue;
      for(const side of [-1,1]) {
        if(i===2&&side===1)continue;
        const length=(i===4 && side<0 ? .08 : .24)*(1-.56*t);
        const dx=.032+length*t*.55, dz=side*length;
        const rows=[];
        for(const u of [0,.44,1]) {
          const w=u===1 ? .002 : .018;
          const height=y+Math.sin(u*Math.PI)*(.025+.017*Math.sin(i+side))-.016*t*u;
          const X=x+dx*u*u,Z=z+dz*u;
          rows.push([vertex(X+side*w,height,Z,0x735335),vertex(X-side*w,height+.009*(1-u),Z,0xbe914f)]);
        }
        strip(rows);
      }
    }
    strip(spine);
  });
}

function twig() {
  return specimen('Forked twigs',(vertex,strip,triangle)=>{
    function branch(path) {
      const rows=path.map(([x,y,z,r])=>{
        const a=vertex(x,y-r*.7,z-r,0x493427);
        return [a,vertex(x,y+r,z,0x8f6b46),vertex(x,y-r*.7,z+r,0x574137),a];
      });
      strip(rows);
      for(const [x,y,z,r] of [path[0],path.at(-1)]) {
        triangle(vertex(x,y-r*.7,z-r,0x886542),vertex(x,y+r,z,0xc29a6b),vertex(x,y-r*.7,z+r,0x976b3e));
      }
    }
    branch([[-.29,.019,0,.019],[-.1,.013,.021,.014],[.078,.014,-.01,.012],[.28,.032,.03,.006]]);
    branch([[-.1,.016,.021,.011],[.03,.038,.13,.009],[.18,.013,.158,.004]]);
  });
}

// Estimate a tangent plane from opposing samples and reject edges of pools,
// cliffs and hummocks where a rigid fragment would bridge a gap in the ground.
function settle(sampleGround,walk,x,z,r,yaw,scale) {
  if(walk.contains(x,z,r+.17))return;
  const h=sampleGround(x,z);
  if(!Number.isFinite(h))return;
  const east=sampleGround(x+r,z),west=sampleGround(x-r,z);
  const north=sampleGround(x,z-r),south=sampleGround(x,z+r);
  if(![east,west,north,south].every(Number.isFinite))return;
  const gx=(east-west)/(2*r),gz=(south-north)/(2*r),slope=Math.hypot(gx,gz);
  if(slope>.88 || Math.max(Math.abs(east+west-2*h),Math.abs(south+north-2*h))>.035)return;
  const d=r*Math.SQRT1_2;
  for(const dx of [-d,d])for(const dz of [-d,d]) {
    const corner=sampleGround(x+dx,z+dz);
    if(!Number.isFinite(corner) || Math.abs(corner-h-gx*dx-gz*dz)>.018)return;
  }
  const drop=r*slope;
  if(!admitsExteriorVolume(x,h-drop,z,r,drop*2+.16))return;
  const rotation=new Quaternion().setFromUnitVectors(UP,new Vector3(-gx,1,-gz).normalize());
  rotation.multiply(new Quaternion().setFromAxisAngle(UP,yaw));
  return new Matrix4().compose(new Vector3(x,h-.001,z),rotation,new Vector3(scale,scale,scale));
}

export function createExteriorLitter({sampleGround,walk,detailed=false}) {
  const routes=walk?.group?.userData.walkStats?.routes;
  if(!routes)return null;
  const group=new Group();
  group.name='Garden floor | leaf drifts and storm fall';
  const stats=group.userData.litter={fragments:0,triangles:0};
  if(typeof sampleGround!=='function')return group;
  const broad=fallenLeaf(true,detailed),lance=fallenLeaf(false,detailed),frond=brokenFrond(detailed),stick=twig();
  function place(model,x,z,scale,yaw,light,warm) {
    const matrix=settle(sampleGround,walk,x,z,model.reach*scale,yaw,scale);
    if(!matrix)return;
    const tint=new Color().setRGB(light*(.55+.56*warm),light,light*(.76+.25*warm));
    model.sites.push({matrix,tint});
  }
  // Deeper catchments among the buttresses, the ginger bank and the south palm beds.
  const catchments=[[18.43,-6.75],[22.62,-4.28],[-3.03,-20.85],[6.92,14.36],[8.15,13.49],[5.58,18.62]];
  const scatter=random(0xb7ce10);
  for(const [x,z] of catchments) {
    for(const [j,model] of [frond,broad,lance,broad,lance].entries()) {
      const a=j*2.4, r=j*.09;
      place(model,x+r*Math.cos(a),z+r*Math.sin(a),.68+.25*scatter(),a+scatter(),1.04,scatter());
    }
  }
  // The fork of the northeast banyan traps a small drift on its downhill
  // side. Stagger the stems across the slope and leave the root crest clear.
  place(stick,15.58,-14.05,.81,.29,.94,.52);
  place(broad,15.37,-14.03,.91,1.01,1.06,.82);
  place(lance,15.48,-13.89,.74,-.39,1.18,.49);
  place(broad,15.19,-14.44,.69,2.77,.90,.64);
  place(lance,15.52,-14.57,.78,1.44,.84,.7);
  let pocket=0;
  for(const {nodes,closed,deadEnd} of routes) {
    if(!closed && !deadEnd)continue;
    for(let i=0;i<nodes.length-1;i+=3) {
      const [x,,z]=nodes[i],[nextX,,nextZ]=nodes[i+1];
      const length=Math.hypot(nextX-x,nextZ-z);
      if(length<.001)continue;
      const dx=(nextX-x)/length,dz=(nextZ-z)/length;
      for(const side of [-1,1]) {
        const rand=random(0x8a1316 + pocket++*59623);
        const offset=side*(1.59+rand()**2*.72), drift=rand()*TAU;
        const count=detailed?5:3;
        for(let j=0;j<count;j++) {
          const across=offset+(rand()-.5)*.78,along=(rand()-.4)*1.32;
          const pick=rand();
          // At most one long piece per drift. Keep placements shared between tiers.
          let model=pick<.55 ? broad : lance;
          if(j===0 && pick<.66)model=pick<.35 ? frond : stick;
          const scale=.58+.61*rand(),yaw=drift+(rand()-.5)*3.9;
          place(model,x+dx*along-dz*across,z+dz*along+dx*across,scale,yaw,.59+.55*rand(),rand());
        }
      }
    }
  }
  const material=new MeshLambertMaterial({vertexColors:true,side:DoubleSide});
  for(const {name,geometry,sites} of [broad,lance,frond,stick]) {
    if(!sites.length)continue;
    const mesh=new InstancedMesh(geometry,material,sites.length);
    mesh.name=name;
    mesh.receiveShadow=detailed;
    sites.forEach(({matrix,tint},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint);});
    stats.fragments+=sites.length;
    stats.triangles+=sites.length*geometry.index.count/3;
    group.add(mesh);
  }
  return group;
}
