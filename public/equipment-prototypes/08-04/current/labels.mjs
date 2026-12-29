// Screen-space presentation only; no input/action/state or source-model mutation.
const gap=4,margin=6;
export const overlap=(a,b,pad=0)=>a.left<b.right+pad&&a.right+pad>b.left&&a.top<b.bottom+pad&&a.bottom+pad>b.top;
const box=(x,y,w,h)=>({left:x,top:y,right:x+w,bottom:y+h});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const priority=['optics','arm','light','x','y','z','prism','controlBox','die','coupon'];

// Real projected vertices of the actual same-body feature annotations. No
// guessed feature radius or independent model; coordinates are panel CSS px.
export function projectFeatureGroup(T,specimen,camera,width,height){
 if(!specimen||!camera||!(width>0&&height>0))return null;
 specimen.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);
 const bounds=[],p=new T.Vector3(),pattern=/^Authored_(?:pad_|bump_|carrier_fiducial_|die_fiducial_)/;
 specimen.traverse(o=>{
  if(!o.isMesh||!pattern.test(o.name)||!o.geometry?.attributes?.position)return;
  for(let q=o;q;q=q.parent){if(!q.visible)return}
  const a=o.geometry.attributes.position;let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(camera);
   if(!Number.isFinite(p.x+p.y+p.z)||p.z< -1||p.z>1)continue;
   const x=(p.x+1)*width/2,y=(1-p.y)*height/2;
   l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
  }
  if(l!==Infinity)bounds.push({name:o.name,left:l,top:t,right:r,bottom:b});
 });
 if(!bounds.length)return null;
 return {features:bounds,bounds:{left:Math.min(...bounds.map(x=>x.left)),top:Math.min(...bounds.map(x=>x.top)),right:Math.max(...bounds.map(x=>x.right)),bottom:Math.max(...bounds.map(x=>x.bottom))}};
}

// Preserve all eligible source anchors whenever there is room. The main
// narrow cameras use a top rail to leave the small stage and controls clear.
// Microscopic identity is a margin legend, not a leader across the features.
export function layoutLabels({width,height,items,avoid=[],featureBounds=null,rail=false,micro=false}){
 const source=items.filter(x=>[x.x,x.y,x.width,x.height].every(Number.isFinite)&&x.width>0&&x.height>0);
 const reserved=[...avoid,...source.map(x=>box(x.x-4,x.y-4,8,8)),...(featureBounds?[featureBounds]:[])];
 const placed=[],omitted=[];
 const order=[...source].sort((a,b)=>priority.indexOf(a.kind)-priority.indexOf(b.kind)||a.kind.localeCompare(b.kind));
 for(const a of order){
  const w=Math.ceil(a.width),h=Math.ceil(a.height),maxX=Math.floor(width-w-margin),maxY=Math.floor(height-h-margin);
  if(maxX<margin||maxY<margin){omitted.push(a.kind);continue}
  let best=null,score=Infinity;const seen=new Set();
  const consider=(x,y)=>{
   x=clamp(Math.round(x),margin,maxX);y=clamp(Math.round(y),margin,maxY);
   const key=x+':'+y;if(seen.has(key))return;seen.add(key);
   const rect=box(x,y,w,h);
   if(reserved.some(r=>overlap(rect,r,gap))||placed.some(r=>overlap(rect,r,gap)))return;
   // Top rail and micro margin use the first clear top row, with proximity
   // to the actual anchor horizontally. Desktop chooses the nearest offset.
   const dx=x+w/2-a.x,dy=y+h/2-a.y;
   const cost=micro?y*(width+1)+x:rail?y*(width+1)+Math.abs(dx):dx*dx+dy*dy;
   if(cost<score){best=rect;score=cost}
  };
  if(micro||rail){
   for(let y=margin;y<=maxY;y+=h+gap){
    consider(a.x-w/2,y);consider(maxX,y);
    for(let x=margin;x<=maxX;x+=4)consider(x,y);
    if(best)break;
   }
  }else{
   for(const d of [10,16,24,36,52,76,100,144]){
    for(const dx of [-w-d,-w/2,d])for(const dy of [-h-d,-h/2,d])consider(a.x+dx,a.y+dy);
   }
  }
  // Very small/zoomed views may not fit a preferred location. Find another
  // clear position, never cover a protected feature/anchor or another tag.
  if(!best)for(let y=margin;y<=maxY;y+=6){for(let x=margin;x<=maxX;x+=6)consider(x,y);consider(maxX,y)}
  if(!best){omitted.push(a.kind);continue}
  const endX=clamp(a.x,best.left,best.right),endY=clamp(a.y,best.top,best.bottom);
  placed.push({kind:a.kind,...best,anchorX:a.x,anchorY:a.y,leader:micro?null:{x1:a.x,y1:a.y,x2:endX,y2:endY}});
 }
 return {placed,omitted};
}
