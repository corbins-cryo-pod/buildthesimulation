import test from 'node:test';
import assert from 'node:assert/strict';
import {scanner} from '../src/lib/crystal-palace/imaging/volume-ct.js';

test('Parallel-beam CT conserves line mass and recovers an off-axis landmark without a flipped axis',()=>{
  const w=65,h=41,frame=new Uint8ClampedArray(w*h),n=64;
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    if((i-45)**2+(j-12)**2<36)frame[j*w+i]=200;
  }
  const scan=scanner(w,h,n),rays=scan.project(frame),mid=(scan.bins-1)/2;
  const mass=p=>p.reduce((a,b)=>a+b,0);
  function origin(row){
    const p=rays.slice(row*scan.bins,(row+1)*scan.bins);
    assert.ok(Math.abs(mass(p)-mass(frame))<.01);
    return p.reduce((a,b,i)=>a+(i-mid)*b,0)/mass(p);
  }
  for(let i=0;i<n;i++){
    const measured=origin(i),expected=13*Math.cos(Math.PI*i/n)+8*Math.sin(Math.PI*i/n);
    assert.ok(Math.abs(measured-expected)<.001);
  }
  const image=scan.reconstruct(rays);
  let count=0,x=0,y=0;
  image.forEach((v,k)=>{if(v>100){x+=k%w;y+=Math.floor(k/w);count++;}});
  assert.ok(Math.abs(x/count-45)<.2);
  assert.ok(Math.abs(y/count-12)<.2);
  assert.ok(Math.abs(image[12*w+45]-200)<10);
  assert.ok(image[28*w+19]<5);
  assert.deepEqual(image,scan.reconstruct(scan.project(frame)));
});
