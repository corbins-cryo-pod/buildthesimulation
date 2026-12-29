import manifest from '../../../workbench/cortex-finite-contact-field/artifacts/disk-v1/field.json' with {type:'json'};
import { loadFieldPackage } from '../../../workbench/cortex-finite-contact-field/js/field-sampler.js';

export async function loadMap(canvas,output) {
  const res=await fetch('/models/cortex/finite-contact/disk-v1/field.bin');
  if (!res.ok) throw Error('Finite disk field unavailable.');
  const field=await loadFieldPackage(manifest,await res.arrayBuffer());
  const c=canvas.getContext('2d');
  const style=getComputedStyle(canvas);
  const W=500,H=250;
  const points=new Float64Array(W*H*3);
  for(let y=0;y<H;y++) for(let x=0;x<W;x++) {
    const j=(y*W+x)*3;
    points[j]=(x-249.5)*1e-6;points[j+2]=(y+.5)*1e-6;
  }
  const grid=field.sampleUnitPotential(points);
  function sample(r,y,ua) {
    const s=field.sampleUnitPotential(new Float64Array([r*1e-6,0,y*1e-6]));
    return s.status[0]?'outside field':(-ua*s.values[0]*.001).toFixed(2)+' mV';
  }
  return function draw({x,y,z},ua) {
    const r=Math.hypot(x,z), xt=52+250+(x<0?-r:r);
    const img=c.createImageData(W,H);
    for(let i=0;i<W*H;i++) {
      const t=grid.status[i]?0:Math.asinh(ua*grid.values[i]*.001/20)/Math.asinh(3400/20);
      img.data.set([9+248*t**1.4,23+164*t,34+110*Math.sin(t*Math.PI),255],4*i);
    }
    c.fillStyle=style.getPropertyValue('--scene-bg');c.fillRect(0,0,600,270);c.putImageData(img,52,12);
    c.fillStyle='#efc488';c.fillRect(277,7,50,5);
    c.fillStyle=style.getPropertyValue('--scene-text');c.font='14px '+style.getPropertyValue('--font-body');c.textAlign='right';
    for(const k of [0,50,100,150,200,250])c.fillText(k,42,k+15);
    c.fillText('µm',586,25);
    if(r<250&&y>0&&y<=250) {
      c.strokeStyle='#fff1ae';c.lineWidth=2;c.beginPath();c.arc(xt,y+12,6,0,Math.PI*2);c.stroke();
    }
    const caption='Target · '+sample(r,y,ua)+' at '+r.toFixed(1)+' µm radius and '+y.toFixed(1)+' µm below the plane. ';
    output.textContent=caption+'Point to sample the cathodic phase.';
    canvas.onpointermove=e=>{
      const dx=e.offsetX*600/canvas.clientWidth-302, h=e.offsetY*270/canvas.clientHeight-12;
      output.textContent=caption+'Cursor · '+sample(Math.abs(dx),h,ua)+' at ('+dx.toFixed(0)+', '+h.toFixed(0)+') µm.';
    };
    canvas.onpointerleave=()=>{output.textContent=caption+'Point to sample the cathodic phase.';};
  };
}
