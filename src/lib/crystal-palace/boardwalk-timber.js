// A small, repeating hardwood grain for the promenade. Generate it once at
// load: no network request, canvas, per-frame work or extra material pass.
import {DataTexture,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';
export function boardwalkTimber(){
  const W=256,H=64,pixels=new Uint8Array(W*H*4),tau=2*Math.PI;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const u=x/W,v=y/H;
    // All large waves wrap at the edges. The slow transverse movement of
    // the rings keeps the texture reading as grain, not painted stripes.
    const warp=.035*Math.sin(tau*u)+.020*Math.sin(tau*(2*u+v))+.009*Math.cos(tau*(3*u-v));
    const r=v+warp,band=Math.sin(tau*(8*r+.35*Math.sin(tau*(3*v+u))));
    const fibre=Math.sin(tau*(26*r+.75*Math.sin(tau*(2*v+u))));
    const pore=(Math.imul(x+1,73856093)^Math.imul(y+1,19349663))>>>0;
    const shade=Math.round(237+7*band+3*fibre-(pore%193===0?16:0)-6*Math.max(0,band)**9);
    const i=4*(x+W*y);pixels[i]=shade;pixels[i+1]=shade;pixels[i+2]=shade;pixels[i+3]=255;
  }
  const tex=new DataTexture(pixels,W,H);
  tex.name='Oil-finished outdoor timber grain';tex.wrapS=tex.wrapT=RepeatWrapping;
  tex.magFilter=LinearFilter;tex.minFilter=LinearMipmapLinearFilter;tex.generateMipmaps=true;
  tex.anisotropy=4;tex.needsUpdate=true;
  return tex;
}
