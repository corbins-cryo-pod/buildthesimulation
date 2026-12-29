// Deterministic physical texture basis, retained from the reference.
  const {sqrt,abs,max,min,floor,cos,sin,PI,round}=Math;
  const sat=x=>max(0,min(1,x));
  const mix=(a,b,t)=>a+(b-a)*t;
  const curve=t=>t*t*(3-2*t);
  const s=(a,b,x)=>curve(sat((x-a)/(b-a)));
  const bell=x=>1/(1+x*x);
  const box=(x,y,w,h,r)=>{
    const a=abs(x)-w+r,b=abs(y)-h+r;
    return (a>0 && b>0?sqrt(a*a+b*b):max(a,b))-r;
  };
  const lut=new Float32Array(1024*1024);
  let seed=934517;
  for(let i=0;i<lut.length;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    lut[i]=seed/2147483648-1;
  }
  function n(x,y){
    const ix=floor(x),iy=floor(y),u=curve(x-ix),v=curve(y-iy);
    const i=(ix+Math.imul(iy,1133))&1048575;
    return mix(mix(lut[i],lut[(i+1)&1048575],u),
      mix(lut[(i+1133)&1048575],lut[(i+1134)&1048575],u),v);
  }
  // Synthetic grain cross sections. Pores and aggregate sizes are illustrative.
  // Estimate normals, a shadowed boundary and a finer roughness band.
  function porous(x,y,res){
    const warp=n(x*18,y*18)*.36, grain=n(10.2*x,10.2*y);
    const u=x*18.6+warp, v=y*18.6+n(x*17+7,y*17)*.36;
    const ii=floor(u),jj=floor(v);
    let d1=4,d2=4,nx=0,ny=0,g=0;
    for(let j=jj-1;j<=jj+1;j++){
      for(let i=ii-1;i<=ii+1;i++){
        const id=(i+j*1531)&1048575;
        const a=u-i-.5-.48*lut[id], b=v-j-.5-.48*lut[(id+5199)&1048575];
        const dd=a*a+b*b;
        if(dd<d1){d2=d1; d1=dd; nx=a; ny=b; g=lut[(id+72291)&1048575];}
        else if(dd<d2) d2=dd;
      }
    }
    const split=sqrt(d2)-sqrt(d1);
    const pit=s(-.37,-.85,grain+.29*g+.27*n(x*47,y*47));
    const ridge=1-s(.04,.48,split);
    const tone=20+g*17-45*ridge+(ny-nx)*-54-20*d1+grain*16-63*pit;
    return (tone+17*n(51*x,51*y)+19*n(89*x,89*y)+7*n(180*x,180*y))*res*.73;
  }
export {s,n,lut,porous,bell,box,mix};
