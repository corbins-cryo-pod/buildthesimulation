// A single linear texture for the promenade. RG stores the slopes of the
// grain, B the heartwood pigment, A the roughness of the oil finish.
import {
  DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
  MeshStandardMaterial, RepeatWrapping
} from 'three';

export function boardwalkTimber() {
  const W=512,H=128,pixels=new Uint8Array(W*H*4),tau=2*Math.PI;
  const height=new Float32Array(W*H);
  const byte=x=>Math.round(255*Math.max(0,Math.min(1,x)));
  const index=(x,y)=>(x & (W-1))+(y & (H-1))*W;
  // Periodic streaks following the cut fibres, with a different length and
  // starting point for each row. All the work is done once at load time.
  const fibres=new Float32Array(32*H);
  let seed=419;
  for(let i=0;i<fibres.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    fibres[i]=seed/4294967296-.5;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H,i=index(x,y);
    const arch=Math.sin(tau*u), sweep=Math.sin(tau*(u+2*v));
    const r=v+.039*arch+.019*sweep+.007*Math.cos(tau*(3*u-v));
    const ring=12*r+.52*Math.sin(tau*(3*v+u))+.24*Math.cos(tau*(5*r-u));
    const latewood=(.5+.5*Math.cos(tau*ring))**5;
    const row=(Math.floor(r*H)&(H-1))*32, col=x>>4, blend=(x%16)/16;
    const streak=fibres[row+col]*(1-blend)+fibres[row+((col+1)&31)]*blend;
    const fibre=Math.sin(tau*(39*r+.8*sweep));
    const ray=Math.cos(tau*(4*r+.31*arch));
    const pores=Math.max(0,-streak-.22);
    const damp=.5+.22*sweep+.19*Math.cos(tau*(3*u+v))+.09*ray;
    const pigment=.65+.13*ray-.29*latewood+.086*fibre+.33*streak-.59*pores;
    pixels[i*4+2]=byte(pigment);
    pixels[i*4+3]=byte(.68-.29*damp+.085*latewood+.068*streak+.23*pores);
    height[i]=.28*ray-.40*latewood+.19*fibre+.39*streak-.65*pores;
  }
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=index(x,y);
    pixels[4*i]=byte(.5+height[index(x-1,y)]-height[index(x+1,y)]);
    pixels[4*i+1]=byte(.5+.69*(height[index(x,y-1)]-height[index(x,y+1)]));
  }
  const tex=new DataTexture(pixels,W,H);
  tex.name='Oil-finished outdoor timber grain';
  tex.wrapS=tex.wrapT=RepeatWrapping;
  tex.magFilter=LinearFilter;
  tex.minFilter=LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.anisotropy=4;
  tex.needsUpdate=true;
  return tex;
}

export function boardwalkMaterial() {
  const material=new MeshStandardMaterial({
    name:'Garden decking | oiled warm hardwood',vertexColors:true,side:DoubleSide,
    normalMap:boardwalkTimber(),roughness:.68,metalness:0
  });
  // Use Three's tangent frame and sample all four channels together. Only
  // plank tops have UVs. Rails and the recessed subdeck retain a matte finish.
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 timber = texture2D(normalMap,vNormalMapUv);
        float milled = step(.00001,dot(vNormalMapUv,vNormalMapUv));
        vec3 cut = mix(vec3(.39,.218,.111),vec3(1.23,1.05,.86),timber.b);
        diffuseColor.rgb *= mix(vec3(.86),cut,milled);`)
      .replace('#include <roughnessmap_fragment>',`$&
        roughnessFactor = mix(roughnessFactor,timber.a,milled);`)
      .replace('#include <normal_fragment_maps>',`
        normal = normalize(tbn * vec3((timber.rg-.5)*.33*milled,1.));`);
  };
  return material;
}
