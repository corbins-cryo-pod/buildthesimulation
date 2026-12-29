// Local desktop fixture only. A sampled event/ray is nonauthorizing;
// the actual source owner must re-observe the target on both trusted edges.
const samples=new WeakMap();
// Explicit desktop evidence only, using the same loopback origin policy
// as the isolated stand-alone direct hand fixture. Never enables ordinary
// URLs, public copies, generic Inspect or XR/controller operation.
export function desktopReferenceEvidenceURL(url,flag){
 try{
  if(!['wedgeReferenceQA','wedgeVirtualReferenceQA'].includes(flag))return false;
  const u=new URL(url);
  if(u.protocol!=='http:'||!['127.0.0.1','localhost','[::1]'].includes(u.hostname)||
     u.username||u.password||u.pathname!=='/simulations/crystal-palace/')return false;
  const expected={wedgeQA:'1',[flag]:'1',route:'bond',stop:'4',wedgePlacement:'installed',graphics:'fast'};
  return [...u.searchParams.keys()].length===Object.keys(expected).length&&
   Object.entries(expected).every(([k,v])=>u.searchParams.getAll(k).length===1&&u.searchParams.get(k)===v);
 }catch{return false;}
}
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
export function sampleReferenceDesktopPointer({T,canvas,camera,event,phase}={}){
 try{
  const doc=canvas?.ownerDocument,w=doc?.defaultView;
  if(!T||!canvas?.isConnected||!canvas.matches('.palace-stage > canvas')||doc.hidden!==false||
     typeof w?.PointerEvent!=='function'||!(event instanceof w.PointerEvent)||event.isTrusted!==true||
     event.type!==phase||!['pointerdown','pointerup'].includes(phase)||event.currentTarget!==canvas||event.target!==canvas||
     event.button!==0||event.buttons!==(phase==='pointerdown'?1:0)||event.isPrimary!==true||(!Number.isSafeInteger(event.pointerId)||event.pointerId<=0)||
     !finite(event.clientX)||!finite(event.clientY)||doc.elementFromPoint(event.clientX,event.clientY)!==canvas||
     doc.pointerLockElement!==null||!(camera instanceof T.PerspectiveCamera)||camera.matrixWorldAutoUpdate!==true)return null;
  const b=canvas.getBoundingClientRect(),rect=[b.left,b.top,b.width,b.height];
  if(!rect.every(finite)||b.width<=0||b.height<=0||event.clientX<b.left||event.clientX>=b.left+b.width||event.clientY<b.top||event.clientY>=b.top+b.height)return null;
  // Privately compose the stock camera transform; no updateWorldMatrix,
  // forced draw or alternate projection. Reject pending/stale transforms.
  const chain=[];for(let n=camera;n;n=n.parent){if(chain.includes(n)||n.matrixWorldAutoUpdate!==true)return null;chain.push(n);}
  const current=new T.Matrix4();for(let i=chain.length-1;i>=0;i--){const n=chain[i];current.multiply(n.matrixAutoUpdate?new T.Matrix4().compose(n.position,n.quaternion,n.scale):n.matrix);}
  const world=camera.matrixWorld.toArray(),projection=camera.projectionMatrix.toArray(),inverse=camera.projectionMatrixInverse.toArray();
  if(![world,projection,inverse].every(a=>a.length===16&&a.every(finite))||!eq(current.toArray(),world)||
     !eq(new T.Matrix4().fromArray(projection).invert().toArray(),inverse))return null;
  const ray=new T.Raycaster();ray.layers.mask=camera.layers.mask;
  ray.setFromCamera(new T.Vector2(2*(event.clientX-b.left)/b.width-1,1-2*(event.clientY-b.top)/b.height),camera);
  ray.near=.035;ray.far=2.3;
  const result=Object.freeze({phase,pointerId:event.pointerId,point:Object.freeze([event.clientX,event.clientY]),rect:Object.freeze(rect),world:Object.freeze(world),
    projection:Object.freeze(projection),layerMask:ray.layers.mask,origin:Object.freeze(ray.ray.origin.toArray()),direction:Object.freeze(ray.ray.direction.toArray()),
    completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
  samples.set(result,{canvas,camera,doc});return result;
 }catch{return null;}
}
export function sameReferenceDesktopPair(down,up){
 const a=samples.get(down),b=samples.get(up);
 return !!a&&!!b&&a.canvas===b.canvas&&a.camera===b.camera&&a.doc===b.doc&&down.phase==='pointerdown'&&up.phase==='pointerup'&&
   down.pointerId===up.pointerId&&down.layerMask===up.layerMask&&eq(down.point,up.point)&&eq(down.rect,up.rect)&&eq(down.world,up.world)&&eq(down.projection,up.projection)&&eq(down.origin,up.origin)&&eq(down.direction,up.direction);
}
// Local source owner uses this only to prove a sampled exact current ray,
// never as a generic operation permit or source-observation substitution.
export function isReferenceDesktopSample(sample,{canvas,camera}={}){
 const p=samples.get(sample);return !!p&&p.canvas===canvas&&p.camera===camera;
}

// Exact projected boxes from the current ordinary draw receipt. Actual
// local Canvas2D metrics (synthetic test metrics are labelled as such), no
// OCR, screenshot, force render or full-visibility claim follows.
export function virtualReferenceDrawGeometry(T,d){
 try{
  if(d?.nonphysical!==true||d.clearanceCurrent!==false||!d.typography||d.typography.textureVersion!==d.textureVersion||d.typography.lines.length!==8)return null;
  const {cssRect:r,matrixWorld:m,cameraWorld:w,cameraProjection:p}=d;if(![m,w,p].every(a=>Array.isArray(a)&&a.length===16&&a.every(finite))||!Array.isArray(r)||r.length!==4||!r.every(finite)||r[2]<=0||r[3]<=0)return null;
  const model=new T.Matrix4().fromArray(m),view=new T.Matrix4().fromArray(w).invert(),proj=new T.Matrix4().fromArray(p);
  const xy=(x,y)=>{const q=new T.Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0).applyMatrix4(model).applyMatrix4(view).applyMatrix4(proj);if(!q.toArray().every(v=>finite(v)&&Math.abs(v)<1))throw Error('outside');return [r[0]+(q.x+1)*r[2]/2,r[1]+(1-q.y)*r[3]/2];};
  const box=(l,t,rr,b)=>{const q=[xy(l,t),xy(rr,t),xy(rr,b),xy(l,b)];return Object.freeze({polygon:Object.freeze(q.map(Object.freeze)),width:Math.min(q[1][0]-q[0][0],q[2][0]-q[3][0]),height:Math.min(q[3][1]-q[0][1],q[2][1]-q[1][1])});};
  const close=box(1100,800,1745,1220);if(close.width<44||close.height<44)return null;
  const expected=[['08-02 · K&S 4523D',55,240,150,700,1690,'#dbc395'],['MANUAL WEDGE BONDER',55,375,128,400,1690,'#f7ebd5'],
    ['VIRTUAL · READ-ONLY',55,510,140,400,1690,'#f7ebd5'],['CLEARANCE UNKNOWN',55,645,140,400,1690,'#f7ebd5'],['NO LICENSED COPY',55,780,150,400,1690,'#dbc395'],
    ['K&S PORTAL',55,930,135,400,1000,'#dbc395'],['KTH GALLERY',55,1095,140,400,1000,'#dbc395'],['CLOSE',1140,1060,150,650,565,'#f7ebd5']];
  const boxes=d.typography.lines.map((a,i)=>{
    const [label,x0,y0,size,weight,maxWidth,colour]=expected[i];
    if(a.text!==label&&!(i===6&&a.text==='KTH UNKNOWN'))throw Error('source text');
    const prefix=weight===400?'(?:(?:400|normal) )?':weight===700?'(?:700|bold) ':'650 ';
    if(!Array.isArray(a.baseline)||a.baseline.length!==2||a.baseline[0]!==x0||a.baseline[1]!==y0||a.maxWidth!==maxWidth||a.colour!==colour||
       !new RegExp('^'+prefix+size+'px system-ui, sans-serif$').test(a.font)||![a.width,a.left,a.right,a.ascent,a.descent].every(finite)||a.width<=0||a.width>a.maxWidth||a.ascent<=0||a.descent<0)throw Error('metric');
    const [x,y]=a.baseline,l=x-a.left,t=y-a.ascent,rr=x+a.right,b=y+a.descent;
    if(l<10||rr>1790||t<90||b>1230||l>=rr||t>=b)throw Error('ink extent');
    if(i===7){if(l<1100||rr>1745||t<800||b>1220)throw Error('close ink extent');}
    else if(l<1745&&rr>1100&&t<1220&&b>800)throw Error('ink over close');
    const projected=box(l,t,rr,b);if(projected.height<12)throw Error('small glyph');return Object.freeze({text:a.text,...projected});
  });
  return Object.freeze({lines:Object.freeze(boxes),close,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
 }catch{return null;}
}
