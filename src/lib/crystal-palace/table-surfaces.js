// Cross section of a folded stainless work surface: a radiused top lip, vertical
// fascia, and rolled lower return. The planar triangulation also handles inside curves.
import {
  BufferGeometry, DataTexture, Float32BufferAttribute, LinearFilter,
  LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, ShapeUtils, Vector2
} from 'three';

export function brushedRoughness() {
  const width=256,height=128,data=new Uint8Array(width*height*4);
  let seed=0x58dd710;
  function noise() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  for(let y=0;y<height;y++){
    const stripe=noise()*55;
    const offset=noise()*6.28;
    for(let x=0;x<width;x++){
      const n=Math.round(172+stripe+12*Math.sin(x/width*2*Math.PI+offset)+noise()*9);
      data.set([n,n,n,255],4*(y*width+x));
    }
  }
  const texture=new DataTexture(data,width,height,RGBAFormat);
  texture.wrapS=texture.wrapT=RepeatWrapping;
  texture.magFilter=LinearFilter;
  texture.minFilter=LinearMipmapLinearFilter;
  texture.generateMipmaps=true;
  texture.anisotropy=4;
  texture.needsUpdate=true;
  return texture;
}

export function tableSurface(polygon,top) {
  const points=polygon.map(([x,z])=>new Vector2(x,z));
  if(ShapeUtils.isClockWise(points)) points.reverse();
  const count=points.length,positions=[],uv=[],index=[];
  const rings=[[.008,top],[.004,top-.001],[.001,top-.004],[0,top-.008],
    [0,top-.038],[.002,top-.042],[.007,top-.045]];
  const miters=points.map((p,i)=>{
    const prev=points[(i+count-1)%count],next=points[(i+1)%count];
    const ab=p.clone().sub(prev).normalize(),bc=next.clone().sub(p).normalize();
    const normal=new Vector2(-ab.y,ab.x);
    const miter=normal.clone().add(new Vector2(-bc.y,bc.x)).normalize();
    return miter.multiplyScalar(1/Math.max(.3,miter.dot(normal)));
  });
  for(const [inset,height] of rings){
    for(let i=0;i<count;i++){
      const p=points[i].clone().addScaledVector(miters[i],inset);
      positions.push(p.x,height,p.y);
      // Meter-based UVs keep a long joined top and a short infill at the same grain scale.
      uv.push(p.x*.85,p.y*2.8+height*.7);
    }
  }
  const faces=ShapeUtils.triangulateShape(points,[]);
  const bottom=count*(rings.length-1);
  for(const [a,b,c] of faces)index.push(c,b,a,a+bottom,b+bottom,c+bottom);
  for(let r=0;r<rings.length-1;r++){
    for(let i=0;i<count;i++){
      const a=r*count+i,b=r*count+(i+1)%count;
      index.push(a,b,b+count,a,b+count,a+count);
    }
  }
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));g.setIndex(index);
  g.computeVertexNormals();g.computeBoundingBox();
  return g;
}
