// Screen-plane placement for actual Three stage callouts. No specimen or instrument geometry in this module.
export const STAGE_CALLOUT_MAX_WIDTH=172;
export const STAGE_CALLOUT_MAX_HEIGHT=32;
export function intersects(a,b,padding=0){
 return a.left<b.right+padding&&a.right>b.left-padding&&a.top<b.bottom+padding&&a.bottom>b.top-padding;
}
const finiteBox=b=>b&&['left','right','top','bottom'].every(k=>Number.isFinite(b[k]))&&b.left<=b.right&&b.top<=b.bottom;
const contains=(b,p)=>p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom;
export function layoutStageCallouts({width,height,anchors,protectedBounds}){
 if(!Number.isFinite(width)||!Number.isFinite(height)||width<100||height<80)return [];
 const margin=10,w=Math.min(STAGE_CALLOUT_MAX_WIDTH,Math.floor((width-3*margin)/2)),h=STAGE_CALLOUT_MAX_HEIGHT;
 if(w<34||h+margin*2>height)return [];
 const slots=[
  {left:margin,top:margin},{left:width-margin-w,top:margin},
  {left:margin,top:height-margin-h},{left:width-margin-w,top:height-margin-h}
 ].map(b=>({...b,right:b.left+w,bottom:b.top+h}));
 const occupied=[],out=[];
 for(const a of anchors){
  if(!a.inFrame||!Number.isFinite(a.x)||!Number.isFinite(a.y)||a.x<0||a.x>width||a.y<0||a.y>height)continue;
  const distance=b=>(a.x-(b.left+b.right)/2)**2+(a.y-(b.top+b.bottom)/2)**2;
  const choices=slots.filter(b=>!contains({left:b.left-5,right:b.right+5,top:b.top-5,bottom:b.bottom+5},a)
    &&(!finiteBox(protectedBounds)||!intersects(b,protectedBounds,6))
    &&!occupied.some(o=>intersects(b,o,6))).sort((a,b)=>distance(a)-distance(b));
  if(!choices.length)continue;
  const box=choices[0];occupied.push(box);
  const leaderEnd={x:Math.max(box.left,Math.min(box.right,a.x)),y:Math.max(box.top,Math.min(box.bottom,a.y))};
  out.push({id:a.id,box,leaderEnd});
 }
 return out;
}
// Pixel-size-to-world-size conversion on a perspective plane at known forward camera depth.
export function screenPlaneSize({width,height,aspect,fovDeg,depth,pixelWidth,pixelHeight}){
 if(![width,height,aspect,fovDeg,depth,pixelWidth,pixelHeight].every(Number.isFinite)||width<=0||height<=0||aspect<=0||depth<=0||fovDeg<=0||fovDeg>=180||pixelWidth<0||pixelHeight<0)throw Error('Invalid stage callout projection.');
 const halfH=depth*Math.tan(fovDeg*Math.PI/360),halfW=halfH*aspect;
 return {halfW,halfH,worldWidth:2*halfW*pixelWidth/width,worldHeight:2*halfH*pixelHeight/height};
}
