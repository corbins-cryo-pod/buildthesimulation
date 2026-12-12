import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping } from 'three';

// Tile four scales of value noise in a single, mipmapped lookup. The slower
// variations shape the ribbons while the fine grain breaks up their edges.
function sprayTexture() {
  const size=128, bytes=new Uint8Array(size*size*4);
  let seed=0x42bfe32a;
  for(let channel=0;channel<4;channel++) {
    const n=8<<channel;
    const cells=Uint8Array.from({length:n*n},()=> (seed=Math.imul(seed,1664525)+1013904223)>>>24);
    const read=(x,y)=>cells[(x%n)+(y%n)*n];
    for(let i=0;i<size*size;i++){
      const u=i%size*n/size,v=Math.floor(i/size)*n/size;
      const x=Math.floor(u),y=Math.floor(v);
      const a=(u-x)**2*(3-2*(u-x)),b=(v-y)**2*(3-2*(v-y));
      bytes[4*i+channel]=(1-b)*((1-a)*read(x,y)+a*read(x+1,y))+b*((1-a)*read(x,y+1)+a*read(x+1,y+1));
    }
  }
  const texture=new DataTexture(bytes,size,size);
  texture.name='Cascade | foam and current';
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.generateMipmaps=true;
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.needsUpdate=true;
  return texture;
}

const waterColour=`
  vec3 stream = vStreamPosition;
  // The two lips of the north falls are at 6.25 and 10.73 m. Advection
  // follows the square-root travel time of a freely falling water parcel.
  float lip = mix(10.73, 6.25, smoothstep(-20.4, -19.2, stream.z));
  float drop = max(0., lip - stream.y);
  float fall = 1. - smoothstep(.40, .87, vStreamUp);
  float along = sqrt(.12 + drop) * .71 - streamTime;
  float across = stream.x - .18 * stream.z;
  vec2 current = vec2(across, along);
  vec2 pool = stream.xz * .43 + vec2(.019,-.07) * streamTime;
  vec4 billow = texture2D(streamFoam, mix(pool,current*vec2(.83,.60),fall));
  vec2 filament = vec2(across*2.9 + .17*billow.r, along*1.11 + .08*billow.g);
  vec4 thread = texture2D(streamFoam, mix(pool.yx*2.2,filament,fall));
  float crest = smoothstep(.24,.47,diffuseColor.g);
  float froth = dot(billow,vec4(.35,.15,.10,.06)) + dot(thread,vec4(.12,.09,.075,.055));
  float churn = smoothstep(.28,.73,froth + .08*crest + .08*smoothstep(2.7,4.,drop));
  float spray = smoothstep(.56,.85,.48*thread.r + .34*thread.g + .18*thread.b);
  vec3 aerated = mix(vec3(.065,.156,.147),vec3(.67,.84,.85),churn);
  aerated += vec3(.29,.32,.30) * spray;
  vec3 eddy = diffuseColor.rgb * (.7 + .5*billow.r) + vec3(.17,.22,.21)*crest*thread.g;
  diffuseColor.rgb = mix(eddy,aerated,fall);
`;

const rockColour=`
  // Wet basalt was UV-mapped from above. Blend three projections of the
  // existing lichen plate so the cut faces carry the same grain as the ledges.
  vec3 q = vStreamPosition * .64;
  vec3 slope = abs(vStreamNormal);
  vec3 blend = slope*slope;
  blend *= blend;
  blend /= max(.00001,blend.x+blend.y+blend.z);
  vec3 stone = texture2D(map,q.zy).rgb*blend.x + texture2D(map,q.xz).rgb*blend.y
             + texture2D(map,q.xy).rgb*blend.z;
  float mineral = dot(stone,vec3(.30,.55,.15));
  // The spray zones overlap at the intermediate plunge pool.
  vec2 offset = (vStreamPosition.xz - vec2(-12.1,-19.6)) / vec2(3.8,4.5);
  float wet = 1. - smoothstep(.30,1.06,length(offset) + .27*(mineral-.45));
  diffuseColor.rgb *= stone * mix(1.,.70,wet);
`;

const finished=new WeakSet();

function finish(material, water, bedrock=null) {
  const compile=material.onBeforeCompile, key=material.customProgramCacheKey();
  const time={value:0}, foam=water?sprayTexture():null;
  if(water) {
    // Update only on a visible draw. The two XR eyes share the same phase.
    const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    const before=material.onBeforeRender;
    let frame=-1;
    material.onBeforeRender=function(renderer,...args){
      before.call(this,renderer,...args);
      const next=renderer.info.render.frame;
      if(next===frame)return;
      frame=next;
      if(!motion?.matches)time.value=performance.now()*.00054;
    };
    material.addEventListener('dispose',()=>foam.dispose());
  }
  material.customProgramCacheKey=()=>key+(water?'|cascade-film':bedrock?'|cascade-bank':'|cascade-rock');
  material.onBeforeCompile=function(shader,renderer) {
    compile.call(this,shader,renderer);
    const varyings='varying vec3 vStreamPosition;\n'+
      (water?'varying float vStreamUp;\n':'varying vec3 vStreamNormal;\n');
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vStreamPosition = (modelMatrix*vec4(transformed,1.)).xyz;
      vec3 streamNormal = inverseTransformDirection(normalize(transformedNormal),viewMatrix);
      ${water?'vStreamUp = abs(streamNormal.y);':'vStreamNormal = streamNormal;'}
    `);
    shader.fragmentShader=varyings+shader.fragmentShader;
    if(water) {
      shader.uniforms.streamTime=time;
      shader.uniforms.streamFoam={value:foam};
      shader.fragmentShader='uniform float streamTime;\nuniform sampler2D streamFoam;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n'+waterColour)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor = mix(.19 + .17*crest, .32 + .25*churn,fall);`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec3 eddies = vec3(thread.r-.5, (billow.g-.5)*fall, thread.b-.5);
          normal = normalize(normal + mat3(viewMatrix)*eddies*mix(.15,.48,fall));`);
    }else if(bedrock){
      // Where the survey slopes into a near-vertical wall, project the same
      // basalt as the protruding stones. The trail and pool beds stay intact.
      shader.uniforms.bedrockPlate={value:bedrock};
      shader.fragmentShader='uniform sampler2D bedrockPlate;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 bank = (vStreamPosition.xz - vec2(-11.95,-19.72)) / vec2(6.6,5.5);
          float mask = (1. - smoothstep(.55,1.,length(bank))) *
            (1. - smoothstep(.43,.90,abs(vStreamNormal.y)));
          vec2 cliffUV = vec2(dot(vStreamPosition.xz,vec2(.78,-.62)),vStreamPosition.y)*.56;
          vec3 plate = texture2D(bedrockPlate,cliffUV).rgb;
          vec3 cliff = vec3(.095,.11,.085)*plate;
          diffuseColor.rgb = mix(diffuseColor.rgb,cliff,mask);`);
    }else{
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',rockColour)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor = mix(roughnessFactor,.23 + .25*mineral,wet);`);
    }
  };
  material.needsUpdate=true;
  finished.add(material);
}

// Preserve the surveyed boundaries and water sampler.
export function finishCascade(forest) {
  let bank,soil;
  forest?.traverse(mesh=>{
    const mat=mesh.material;
    if(!mat?.isMeshStandardMaterial || finished.has(mat))return;
    if(mat.name.startsWith('Wrapped ridge soil'))soil=mat;
    else if(mat.name.startsWith('Cascade film,'))finish(mat,true);
    else if(mat.name.startsWith('Wet split basalt')&&mat.map){finish(mat,false);bank=mat;}
  });
  if(bank&&soil)finish(soil,false,bank.map);
}
