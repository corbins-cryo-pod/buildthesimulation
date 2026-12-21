// Deterministic parallel-beam phantom. Detector bins and image pixels have
// equal pitches. Both transforms use linear sharing between adjacent bins.
// Rows run down the raster, so positive specimen y points up in every view.
const pi=Math.PI;
export function scanner(width,height,views){
  const bins=2*Math.ceil(Math.hypot(width,height)/2)+3;
  const center=(bins-1)/2;
  const count=width*height;
  const rays=new Uint16Array(views*count), weights=new Float32Array(rays.length);
  for(let a=0,k=0;a<views;a++){
    const t=a*pi/views,dx=Math.cos(t),dy=Math.sin(t);
    for(let j=0;j<height;j++){
      const x=center+dy*((height-1)/2-j)-dx*(width-1)/2;
      for(let i=0;i<width;i++,k++){
        const b=x+i*dx;
        rays[k]=Math.floor(b);weights[k]=b-rays[k];
      }
    }
  }
  const kernel=new Float32Array(bins);
  kernel[0]=.25;
  for(let k=1;k<bins;k+=2)kernel[k]=-1/(pi*pi*k*k);
  function project(pixels){
    const out=new Float32Array(bins*views);
    for(let a=0,k=0;a<views;a++){
      const row=a*bins;
      for(let i=0;i<count;i++,k++){
        const b=row+rays[k],v=pixels[i],w=weights[k];
        out[b]+=(1-w)*v;out[b+1]+=w*v;
      }
    }
    return out;
  }
  function reconstruct(projections){
    const sum=new Float32Array(count),filtered=new Float32Array(bins);
    for(let a=0,k=0;a<views;a++){
      const row=a*bins;
      // Spatial Ram–Lak filter, zero extension outside the detector.
      for(let i=0;i<bins;i++){
        let v=kernel[0]*projections[row+i];
        for(let j=i-1;j>=0;j-=2)v+=kernel[i-j]*projections[row+j];
        for(let j=i+1;j<bins;j+=2)v+=kernel[j-i]*projections[row+j];
        filtered[i]=v*pi/views;
      }
      for(let i=0;i<count;i++,k++){
        const b=rays[k],w=weights[k];
        sum[i]+=(1-w)*filtered[b]+w*filtered[b+1];
      }
    }
    return Uint8ClampedArray.from(sum);
  }
  return {bins,views,project,reconstruct};
}
