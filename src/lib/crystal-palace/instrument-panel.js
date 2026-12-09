import {CanvasTexture, DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace} from 'three';

const rowsPerPage=6, width=840, height=760;
const normalize=text=>String(text??'').trim().replace(/\s+/g,' ');
export function pressButton(el,index) {
  const win=el.ownerDocument.defaultView,pointerId=1000+index;
  const pointer=(type,buttons)=>new win.PointerEvent(type,{bubbles:true,cancelable:true,pointerId,pointerType:'mouse',button:0,buttons});
  // Pointer capture belongs to the Palace canvas. Deliver the corresponding up
  // event to this same exhibit button, including when the ray has moved away.
  const capture=el.setPointerCapture;
  el.setPointerCapture=id=>{if(id!==pointerId)capture.call(el,id);};
  try{el.dispatchEvent(pointer('pointerdown',1));}finally{delete el.setPointerCapture;}
  el.dispatchEvent(new win.MouseEvent('mousedown',{bubbles:true,button:0,buttons:1}));
  return cancelled=>{
    el.dispatchEvent(pointer(cancelled?'pointercancel':'pointerup',0));
    el.dispatchEvent(new win.MouseEvent('mouseup',{bubbles:true,button:0,buttons:0}));
    if(!cancelled&&!el.disabled)el.click();
  };
}
function controls(doc) {
  const items=[];
  for(const [ordinal,el] of Array.from(doc.querySelectorAll('button,select,input')).entries()) {
    const key=el.id?'id/'+el.id:'node/'+ordinal+'/'+el.tagName+'/'+JSON.stringify(el.dataset);
    if(el.hidden || !el.getClientRects().length || el.closest('[hidden]') || ['hidden','file','password','text'].includes(el.type))continue;
    const caption=normalize(el.labels?.[0]?.textContent||el.getAttribute('aria-label')||el.textContent||el.title||el.id);
    if(el.matches('[data-theme-toggle],#VRButton')||/switch to .*theme/i.test(caption))continue;
    if(el.hasAttribute('data-view')&&!/cutaway|section|layer|explode|hide|reveal/i.test(caption))continue;
    if(!caption || /(?:enter|exit|start|stop) (?:vr|xr)|webxr|immersive|download|export|import|save file|upload|fullscreen/i.test(caption)||/^(?:vr|xr|file|dl)$/i.test(el.id)||/^(?:enter|exit) (?:vr|xr)$/i.test(caption))continue;
    if(el.tagName==='BUTTON'||['checkbox','radio','button'].includes(el.type)) {
      items.push({caption,el,key,run:index=>pressButton(el,index)});continue;
    }
    if(el.tagName!=='SELECT'&&!['range','number'].includes(el.type))continue;
    const title=normalize(el.getAttribute('aria-label')||el.labels?.[0]?.childNodes[0]?.textContent||el.id);
    for(const step of [-1,1])items.push({key:key+'/'+step,caption:(step<0?'−  ':'+  ')+title+'  ·  '+(el.selectedOptions?.[0]?.textContent||el.value),el,
      run:()=>{
        if(el.tagName==='SELECT')el.selectedIndex=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+step));
        else if(step>0)el.stepUp();else el.stepDown();
        for(const type of ['input','change'])el.dispatchEvent(new doc.defaultView.Event(type,{bubbles:true}));
      }});
  }
  return items;
}

// Some exhibits require an explicit empty-equipment access review before a
// handle can move. Offer that same authored button at the handle after a refusal.
export function accessControl(doc,status){
  if(!/confirm virtual access review first|authorize (?:the |empty )?(?:de-energized|documentary access|dry viewer)/i.test(status))return null;
  return controls(doc).find(item=>!item.el.disabled&&/^(?:confirm dry access|authorize empty (?:shell|documentary access|exhibit))$/i.test(item.caption));
}

export function replayPanelControl(doc,key,index) {
  const item=controls(doc).find(item=>item.key===key);
  if(!item||item.el.disabled)throw Error('Saved control is unavailable: '+key);
  return item.run(index);
}

export function createInstrumentPanel(title,doc,close,fixture) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  const mesh=new Mesh(new PlaneGeometry(.46,.46*height/width),new MeshBasicMaterial({map:texture,side:DoubleSide,toneMapped:false}));
  mesh.name=title+' · Operator panel';
  let page=0, last='',buttons=[];
  function render() {
    const items=controls(doc),pages=Math.max(1,Math.ceil(items.length/rowsPerPage));
    page=Math.min(page,pages-1);
    const shown=items.slice(page*rowsPerPage,(page+1)*rowsPerPage);
    const status=normalize(doc.querySelector('[role=status],#message,#msg,#feedback,#notice,#status')?.textContent);
    const signature=JSON.stringify([page,pages,status,fixture?.available(),fixture?.visible(),shown.map(x=>[x.caption,x.el.disabled])]);
    if(signature===last)return;
    last=signature;buttons=[];
    ctx.fillStyle='#20312f';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#baaa82';ctx.lineWidth=6;ctx.strokeRect(3,3,width-6,height-6);
    function text(line,x,y,size,max,color='#f4efdb'){ctx.font='500 '+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(line,x,y,max);}
    text(title,28,51,35,545);
    function button(x,y,w,h,caption,act,disabled=false,key) {
      ctx.fillStyle=disabled?'#263533':'#374b47';ctx.fillRect(x,y,w,h);
      text(caption,x+14,y+h*.68,30,w-28,disabled?'#9ca6a1':'#faf5df');
      if(!disabled)buttons.push({x,y,w,h,label:caption,act,key});
    }
    button(590,14,226,52,'Pause & save',close);
    shown.forEach(({caption,el,run,key},i)=>button(24,84+i*76,792,64,caption,run,el.disabled,key));
    text(status,25,585,23,790);
    if(fixture?.available()){
      const caption=fixture.visible()?'Hide training fixture':'Show training fixture';
      button(250,710,340,40,caption,fixture.toggle);
    }
    if(page>0)button(24,631,230,78,'Previous',()=>page--);
    text((page+1)+' / '+pages,373,679,26,130);
    if(page+1<pages)button(573,631,241,78,'Next',()=>page++);
    texture.needsUpdate=true;
  }
  function pick(ray) {
    const hit=ray.intersectObject(mesh,false)[0];if(!hit?.uv)return null;
    const x=hit.uv.x*width,y=(1-hit.uv.y)*height;
    const btn=buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
    if(!btn)return null;
    return {...hit,label:btn.label,controlKey:btn.key,press(index){const end=btn.act(index);if(mesh.parent)render();return typeof end==='function'?cancelled=>{end(cancelled);if(mesh.parent)render();}:null;}};
  }
  render();
  return {mesh,render,pick,dispose(){mesh.removeFromParent();texture.dispose();mesh.material.dispose();mesh.geometry.dispose();}};
}
