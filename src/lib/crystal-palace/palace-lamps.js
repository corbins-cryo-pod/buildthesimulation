import {
  Color, Data3DTexture, Group, InstancedMesh, LatheGeometry, LinearFilter,
  Matrix4, MeshStandardMaterial, PointLight, RGBAFormat, Vector2, Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const WARM = 0xffce95;
const TASK = 0xffefd5;

// Coordinates are in metres in the installed Palace. The pendants meet a radial
// dome rib 5° off the centre of a bay. The gallery rose bears on its centre joist.
const fixtures = [
  { name: 'Dome pendants', radius: 8.4, mount: 19.44, drop: 6.48, size: 1, count: 9, start: -5, step: 40, power: 39, range: 24 },
  { name: 'Gallery lanterns', radius: 12.24, mount: 9.30, drop: .78, size: .56, count: 12, start: 0, step: 30, power: 20, range: 13 },
  // Opal strips are part of the Blender clerestory. Each bay contributes its
  // own neutral source to the field and the nearest-light specular pass.
  { name: 'Clerestory strips', radius: 11.94, mount: 4.88, drop: 0, size: 1, count: 12, start: 170, step: 10, power: 11, range: 9, task: true },
];

// Build profiles around a vertical axis. The shallow moulded ribs catch the
// environment on unlit opal glass and break up the highlights around lit shades.
function turn(profile, ribs = 0) {
  const geometry = new LatheGeometry(profile.map(([r,y]) => new Vector2(r,y)), ribs ? 48 : 24);
  if (ribs) {
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; ++i) {
      const x=p.getX(i), z=p.getZ(i);
      const flute=1+.022*Math.cos(ribs*Math.atan2(z,x));
      p.setXYZ(i,x*flute,p.getY(i),z*flute);
    }
    geometry.computeVertexNormals();
  }
  return geometry;
}

function fittings({drop, size, task}) {
  // The local origin is the shoulder of the shade. All section heights below
  // are measured from it. The suspension stem always reaches the surveyed steel.
  const top = drop/size;
  return {
    metal: [
      turn([[0,top-.14],[.085,top-.14],[.10,top-.10],[.13,top-.075],[.19,top-.035],[.19,top],[0,top]]),
      ...(!task ? [
        turn([[.025,0],[.025,top-.10]]),
        turn([[0,.03],[.115,.03],[.135,.06],[.13,.10],[.09,.135],[.10,.18],[.08,.22],[.053,.26],[.052,.32],[.037,.34],[0,.34]]),
        turn([[0,-.56],[.035,-.545],[.057,-.51],[.083,-.485],[.082,-.445],[.042,-.43],[0,-.43]]),
        turn([[.429,-.112],[.444,-.103],[.447,-.083],[.433,-.067]]),
      ] : [turn([[0,-.025],[.39,-.025],[.405,-.01],[.402,.045],[.36,.099],[.17,.145],[.08,.15],[0,.15]])]),
    ],
    enamel: task ? [] : [turn([[.14,.095],[.20,.096],[.235,.066],[.29,.039],[.345,-.01],[.418,-.057],[.445,-.065],[.447,-.082],[.42,-.092],[.30,-.02],[.14,.07]])],
    glass: [task
      ? turn([[0,-.20],[.16,-.197],[.27,-.167],[.35,-.10],[.383,-.038],[.385,-.016],[0,-.016]],16)
      : turn([[0,-.465],[.07,-.465],[.104,-.441],[.16,-.423],[.188,-.39],[.197,-.36],[.252,-.34],[.306,-.305],[.373,-.24],[.41,-.18],[.423,-.13],[.421,-.097],[.405,-.084],[0,-.084]],16)],
  };
}

// A low-order directional irradiance field covers *every* fixture at all viewing
// distances. Two small 3D textures carry the incoming light and principal direction
// for warm hall lamps and neutral task lights separately. They also account for the
// opaque gallery deck. Normals and world position come from the actual moving mesh.
const FIELD_XZ = 33, FIELD_Y = 24, WIDTH = 34, HEIGHT = 24, BOTTOM = -1;

function behindGalleryDeck(x, y, z, dx, dy, dz) {
  const t = (9.35 - y) / dy;
  if (!(t > 0 && t < 1)) return false;
  const gx = x + t * dx, gz = z + t * dz;
  const radiusSq = gx * gx + gz * gz;
  return radiusSq > 11.06 ** 2 && radiusSq < 13.49 ** 2;
}

function lightFields(sources) {
  const count=FIELD_XZ*FIELD_XZ*FIELD_Y;
  const bytes=[new Uint8Array(4*count),new Uint8Array(4*count)];
  const sums = new Float64Array(8);
  let i=0;
  for (let iz=0;iz<FIELD_XZ;iz++) for (let iy=0;iy<FIELD_Y;iy++) for (let ix=0;ix<FIELD_XZ;ix++,i+=4) {
    const x=((ix+.5)/FIELD_XZ-.5)*WIDTH, y=BOTTOM+(iy+.5)/FIELD_Y*HEIGHT, z=((iz+.5)/FIELD_XZ-.5)*WIDTH;
    sums.fill(0);
    for (const lamp of sources) {
      const dx=lamp.x-x,dy=lamp.y-y,dz=lamp.z-z,d2=dx*dx+dy*dy+dz*dz;
      if (d2>=lamp.range*lamp.range) continue;
      // A segment passing through the annular balcony floor has no line of sight.
      if (behindGalleryDeck(x, y, z, dx, dy, dz)) continue;
      const inverse=1/Math.sqrt(Math.max(.0025,d2)), cosine=dy*inverse;
      const field=1-d2*d2/lamp.range**4;
      // The opaque spun shade cuts off direct light over the canopy. Opal glass
      // distributes light both downwards and sideways over the gallery ironwork.
      const forward=Math.max(0,Math.min(1,(cosine+.35)*1.22));
      const strength=lamp.power*field*field*(.045+.955*forward)/Math.max(.65,d2);
      const k=lamp.task ? 4 : 0;
      sums[k]+=dx*inverse*strength;sums[k+1]+=cosine*strength;
      sums[k+2]+=dz*inverse*strength;sums[k+3]+=strength;
    }
    for (let bank=0;bank<2;bank++) {
      const k=bank*4, energy=sums[k+3], scale=energy ? 127.5/energy : 0;
      for (let c=0;c<3;c++) bytes[bank][i+c]=Math.round(127.5+sums[k+c]*scale);
      bytes[bank][i+3]=Math.round(255*energy/(1.65+energy));
    }
  }
  return bytes.map(data=>{
    const volume=new Data3DTexture(data,FIELD_XZ,FIELD_Y,FIELD_XZ);
    volume.format=RGBAFormat;
    volume.minFilter=volume.magFilter=LinearFilter;
    volume.needsUpdate=true;
    return volume;
  });
}

const fieldGLSL = `
varying vec3 vPalaceLampPosition;
uniform highp sampler3D hallLampField;
uniform highp sampler3D taskLampField;
uniform vec3 hallLampColour;
uniform vec3 taskLampColour;
uniform float palaceLampLevel;
float palaceIlluminance(vec4 field, vec3 surfaceNormal) {
  vec3 direction = (field.rgb * 2.0 - 1.0);
  float spread = 1.0 - min(1.0, length(direction));
  float cosine = max(0.0, dot(surfaceNormal, direction) + 0.27 * spread);
  return cosine * 1.65 * field.a / max(0.02, 1.0-field.a);
}`;
const lightGLSL = `
if (palaceLampLevel > 0.001) {
  vec3 uv = (vPalaceLampPosition + vec3(17.0,1.0,17.0))/vec3(34.0,24.0,34.0);
  vec3 surfaceNormal = inverseTransformDirection(geometryNormal, viewMatrix);
  vec3 irradiance = hallLampColour * palaceIlluminance(texture(hallLampField, uv), surfaceNormal)
                  + taskLampColour * palaceIlluminance(texture(taskLampField, uv), surfaceNormal);
  reflectedLight.indirectDiffuse += palaceLampLevel * irradiance * BRDF_Lambert(material.diffuseContribution);
}`;

export function createPalaceLamps(scene) {
  const group=new Group();
  group.name='Palace interior lighting';
  const material={
    metal:new MeshStandardMaterial({color:0xa88350,metalness:.78,roughness:.32}),
    enamel:new MeshStandardMaterial({color:0x294542,metalness:.56,roughness:.30}),
    glass:new MeshStandardMaterial({color:0xe5dbca,roughness:.35,emissive:WARM,emissiveIntensity:0}),
    task:new MeshStandardMaterial({color:0xe5e6dc,roughness:.40,emissive:TASK,emissiveIntensity:0}),
  };
  material.metal.name='Brushed antique brass';material.enamel.name='Spun enamel shades';
  material.glass.name='Fluted opal pendant glass';material.task.name='Cleanroom opal diffusers';
  const geometries=[],sources=[];
  const transform=new Matrix4();
  for (const row of fixtures) {
    const instances=[];
    for (let i=0;i<row.count;i++) {
      const theta=(row.start+i*row.step)*TAU/360;
      const x=row.radius*Math.sin(theta),z=row.radius*Math.cos(theta),y=row.mount-row.drop;
      transform.makeScale(row.size,row.size,row.size).setPosition(x,y,z);
      instances.push(transform.clone());
      sources.push({x, y:row.task ? y : y - row.size * .24, z, task:!!row.task, power:row.power, range:row.range});
    }
    if (row.task) continue;
    for (const [finish,pieces] of Object.entries(fittings(row))) {
      if (!pieces.length) continue;
      const geo=mergeGeometries(pieces);
      for (const piece of pieces) piece.dispose();
      geometries.push(geo);
      const mesh=new InstancedMesh(geo,row.task && finish==='glass'?material.task:material[finish],row.count);
      mesh.name=row.name+' · '+finish;
      instances.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
      mesh.computeBoundingSphere();group.add(mesh);
    }
  }
  const volumes=lightFields(sources);
  const level={value:0}, warm={value:new Color(WARM)}, neutral={value:new Color(TASK)};
  const prepared=new WeakSet();
  const serviceDiffusers=new Set();
  function prepare(root) {
    root.traverse(node=>{
      if (!node.isMesh) return;
      for (const surface of [].concat(node.material)) {
        if (!surface?.isMeshStandardMaterial || prepared.has(surface)) continue;
        prepared.add(surface);
        if (surface.name === 'Services | opal LED diffuser') {
          serviceDiffusers.add(surface);
          surface.emissiveIntensity = level.value * 2.4;
        }
        const previous=surface.onBeforeCompile, previousKey=surface.customProgramCacheKey();
        surface.customProgramCacheKey=()=>previousKey+'|palace-lamps';
        surface.onBeforeCompile=function(shader,renderer) {
          previous.call(this,shader,renderer);
          Object.assign(shader.uniforms,{hallLampField:{value:volumes[0]},taskLampField:{value:volumes[1]},
            hallLampColour:warm,taskLampColour:neutral,palaceLampLevel:level});
          shader.vertexShader='varying vec3 vPalaceLampPosition;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
            vec4 lampPosition=vec4(transformed,1.0);
            #ifdef USE_BATCHING
              lampPosition=batchingMatrix*lampPosition;
            #endif
            #ifdef USE_INSTANCING
              lampPosition=instanceMatrix*lampPosition;
            #endif
            vPalaceLampPosition=(modelMatrix*lampPosition).xyz;`);
          shader.fragmentShader=fieldGLSL+'\n'+shader.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n'+lightGLSL);
        };
        surface.needsUpdate=true;
      }
    });
  }
  prepare(group);
  // Native point lights supply moving specular highlights around the closest
  // practicals. The whole-room field above remains fixed as these softly hand off.
  const points=Array.from({length:3},(_,i)=>{
    const light=new PointLight(WARM,0,12,2);light.name='Local lamp highlights '+(i+1);group.add(light);
    return {light,source:null,fade:0};
  });
  scene.add(group);
  const lastEye=new Vector3(Infinity,0,0);
  let wanted=[],lastUpdate=null;
  function applyPoint(slot) {
    slot.light.intensity=slot.source ? slot.source.power*.36*level.value*slot.fade : 0;
  }
  function setLevel(value) {
    level.value=Math.min(1,Math.max(0,value));
    material.glass.emissiveIntensity=level.value*3.1;
    for (const surface of serviceDiffusers) surface.emissiveIntensity=level.value*2.4;
    points.forEach(applyPoint);
  }
  function update(eye) {
    if (!eye) return;
    const now=performance.now(),dt=lastUpdate===null?1:Math.min(.2,(now-lastUpdate)/1000);
    lastUpdate=now;
    if (lastEye.distanceToSquared(eye)>.36) {
      lastEye.copy(eye);
      for (const lamp of sources) {
        const dx = lamp.x - eye.x, dy = lamp.y - eye.y, dz = lamp.z - eye.z;
        const distanceSq = dx * dx + dy * dy + dz * dz;
        // Allow large dome lanterns to compete with smaller nearby task lamps,
        // while keeping local highlights on the visitor's side of the opaque deck.
        const rank = (distanceSq + 1) / lamp.power * (wanted.includes(lamp) ? .85 : 1);
        lamp.rank = behindGalleryDeck(eye.x, eye.y, eye.z, dx, dy, dz) ? Infinity : rank;
      }
      wanted=sources.slice().sort((a,b)=>a.rank-b.rank).slice(0,3);
    }
    for (const slot of points) {
      if (slot.source && !wanted.includes(slot.source)) {
        slot.fade=Math.max(0,slot.fade-dt*4);
        if (slot.fade===0) slot.source=null;
      }
      if (!slot.source) {
        slot.source=wanted.find(lamp=>!points.some(s=>s.source===lamp));
        if (slot.source) {
          const s=slot.source;
          slot.light.position.set(s.x,s.y,s.z);slot.light.color.setHex(s.task?TASK:WARM);
          slot.light.distance=s.range;
        }
      }
      if (slot.source && wanted.includes(slot.source)) slot.fade=Math.min(1,slot.fade+dt*4);
      applyPoint(slot);
    }
  }
  function dispose() {
    group.removeFromParent();
    group.traverse(node=>{if (node.isInstancedMesh) node.dispose();});
    for (const geo of geometries) geo.dispose();
    for (const finish of Object.values(material)) finish.dispose();
    for (const volume of volumes) volume.dispose();
    for (const slot of points) slot.light.dispose();
  }
  return {prepare,setLevel,update,dispose};
}
