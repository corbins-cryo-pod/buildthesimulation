import {CanvasTexture, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace} from 'three';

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

// Standalone camera presets operate the iframe's studio camera only. Omit
// these and standalone download bars from the visible menu, while retaining
// the original element ordinals and old control keys for saved replays.
// Section and cutaway toggles really do alter the mirrored scene.
function roomControl({el,caption}){
  if(el.tagName!=='BUTTON')return true;
  if(/cutaway|section|layer|explode|hide|reveal/i.test(caption))return true;
  if(el.closest('#cameras,#views,#utility,.downloads'))return false;
  if(el.closest('.tools')&&/^(overview|.+-view|close|face|side|rear|enter)$/.test(el.id))return false;
  if(el.closest('.bar')&&/^(overview|top|detail)$/.test(el.id))return false;
  if(el.closest('.buttons')&&/^(whole|close|closeup)$/.test(el.id))return false;
  return !/^(?:v-|view-|view$|viewReset$)/i.test(el.id);
}
function isSelected(el){
  return el.getAttribute('aria-pressed')==='true'||el.getAttribute('aria-checked')==='true'||
    (el.type==='radio'||el.type==='checkbox')&&el.checked;
}

export function createInstrumentPanel(title,doc,close,fixture,getSpecimenAction,transient=false,guide,stationMenu) {
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const ctx=canvas.getContext('2d');
  const texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;
  const mesh=new Mesh(new PlaneGeometry(.46,.46*height/width),new MeshBasicMaterial({map:texture,side:DoubleSide,toneMapped:false}));
  mesh.name=title+' · Operator panel';
  const station=/^(\d\d-\d\d)\s*·\s*(.+)$/.exec(title);
  const routes=stationMenu?.routes??[];
  let page=0, last='',buttons=[],moving=false,previous,choosing=false,returnPage=0;
  function changeMode(){
    if(choosing)page=returnPage;
    else {returnPage=page;page=0;}
    choosing=!choosing;
  }
  // Panel poses are local to this visit. They must never enter the station
  // placement registry, instrument clock or saved simulation event stream.
  function beginMove(){
    if(moving||!mesh.parent)return null;
    moving=true;
    mesh.updateMatrix();
    const start=mesh.matrix.clone(),local=new Matrix4();
    function apply(matrix){
      matrix.decompose(mesh.position,mesh.quaternion,mesh.scale);
      mesh.updateMatrixWorld(true);
    }
    return {
      object:mesh,
      update(world){
        if(!mesh.parent)return;
        mesh.parent.updateWorldMatrix(true,false);
        apply(local.copy(mesh.parent.matrixWorld).invert().multiply(world));
      },
      release(){moving=false;return !!mesh.parent;},
      cancel(){if(mesh.parent)apply(start);moving=false;}
    };
  }
  function resize(step){
    const scale=Math.min(1.75,Math.max(.75,Math.round(mesh.scale.x*4+step)/4));
    mesh.scale.setScalar(scale);
    mesh.updateMatrixWorld(true);
  }
  function toggleOpacity(){
    const m=mesh.material;
    m.opacity=m.opacity===1 ? .78 : 1;
    m.transparent=m.opacity<1;
    m.depthWrite=!m.transparent;
    m.needsUpdate=true;
  }
  function render() {
    const items=choosing?routes:nativeControls(doc),pages=Math.max(1,Math.ceil(items.length/rowsPerPage));
    const state=guide?.status(),required=state?.requested;
    if(required!==previous&&required){
      const i=items.findIndex(o=>o.key===required);
      if(i>=0)page=Math.floor(i/rowsPerPage);
    }
    previous=required;
    page=Math.min(page,pages-1);
    const shown=items.slice(page*rowsPerPage,(page+1)*rowsPerPage);
    const status=normalize(doc.querySelector('[role=status],#message,#msg,#feedback,#notice,#status')?.textContent);
    const review=!choosing&&normalize(getSpecimenAction?.()?.label);
    const signature=JSON.stringify([page,pages,choosing,status,review,required,state?.byHand,fixture?.available(),fixture?.visible(),mesh.material.opacity,
      Math.round(mesh.scale.x*100),choosing?null:shown.map(x=>[x.caption,x.el.disabled,isSelected(x.el)])]);
    if(signature===last)return;
    last=signature;buttons=[];
    ctx.fillStyle='#242522';ctx.fillRect(0,0,width,height);
    ctx.strokeStyle='#bfa16a';ctx.lineWidth=5;ctx.strokeRect(3,3,width-6,height-6);
    function text(line,x,y,size,max,color='#f4efdb'){ctx.font='500 '+size+'px sans-serif';ctx.fillStyle=color;ctx.fillText(line,x,y,max);}
    for(let i=0;i<3;i++){ctx.fillStyle='#d4b775';ctx.fillRect(25,23+i*12,42,5);}
    text('MOVE',22,72,15,53,'#d4b775');
    text('OPERATOR PANEL'+(station?'    /    '+station[1]:''),86,31,18,483,'#d4b775');
    text(station?.[2]||title,86,66,32,483);
    function button(x,y,w,h,caption,act,disabled=false,key,selected=false,fill='#524633') {
      ctx.fillStyle=disabled?'#30312e':key&&key===required?'#12645c':key?(selected?'#475a4a':'#393c37'):fill;ctx.fillRect(x,y,w,h);
      if(key){
        ctx.fillStyle=disabled?'#575752':selected?'#a9d8b3':'#bfa16a';
        ctx.fillRect(x,y,6,h);
      }
      if(caption==='−'||caption==='+')text(caption,x+w/2-11,y+h*.68,37,40,disabled?'#a8aaa2':'#faf5df');
      else text(caption,x+(key?23:14),y+h*.68,h<60?26:30,w-(selected?135:38),disabled?'#a8aaa2':'#faf5df');
      if(selected)text('ACTIVE',x+w-96,y+h*.64,20,80,'#ccecd1');
      if(!disabled)buttons.push({x,y,w,h,label:caption,act,key});
    }
    button(590,14,226,52,transient?'Close panel':'Pause & save',close);
    if(choosing)shown.forEach((visit,i)=>{
      const caption=visit.group+'  /  '+visit.title+'  ·  '+visit.stop+'  '+visit.task;
      button(24,84+i*76,792,64,caption,()=>{
        if(choosing&&!moving&&mesh.parent)stationMenu.select(visit);
      },false,undefined,false,'#20554c');
    });
    else shown.forEach(({caption,el,run,key},i)=>button(24,84+i*76,792,64,caption,run,el.disabled,key,isSelected(el)));
    if(routes.length){
      button(24,543,289,47,choosing?'Back to controls':'Workflows  ·  '+routes.length,changeMode,
        false,undefined,false,'#255a4c');
      text(choosing?'Choose a stop for this instrument':status,326,574,23,486,'#e5cf9b');
    }else text(state?.byHand?(required?state.last.message:state.last&&!state.last.done?state.last.message:'By hand · follow the work order on the left'):status,25,572,24,790,'#e5cf9b');
    // Keep the page and fixture hit zones at their established positions.
    button(24,600,187,80,'Previous',()=>page--,page===0);
    text((page+1)+' / '+pages,250,review?613:650,review?20:29,130);
    text('Size  '+Math.round(mesh.scale.x*100)+'%',418,review?613:650,review?20:26,156,'#d4b775');
    if(review){
      // Keep this local navigation action outside the exhibit's replay keys.
      // A saved pointer hit must not silently switch to a different specimen.
      button(224,622,371,58,review,()=>{
        const current=getSpecimenAction();
        if(!moving&&mesh.parent&&normalize(current?.label)===review)current.open();
      },false,undefined,false,'#255a4c');
    }
    button(608,600,208,80,'Next',()=>page++,page+1>=pages);
    button(24,692,87,56,'−',()=>resize(-1),mesh.scale.x<=.751);
    button(124,692,87,56,'+',()=>resize(1),mesh.scale.x>=1.749);
    if(guide){
      button(224,692,371,56,state.byHand?'Assist actions':'Operate by hand',()=>guide.hands(!state.byHand),
        false,undefined,false,state.byHand?'#69512a':'#20554c');
    }else if(fixture?.available()){
      const caption=fixture.visible()?'Hide training fixture':'Show training fixture';
      button(224,692,371,56,caption,fixture.toggle);
    }else text('Drag title to move',271,730,24,289,'#d4b775');
    button(608,692,208,56,mesh.material.transparent?'Make solid':'Translucent',toggleOpacity);
    texture.needsUpdate=true;
  }
  function pick(ray) {
    const hit=ray.intersectObject(mesh,false)[0];if(!hit?.uv)return null;
    const x=hit.uv.x*width,y=(1-hit.uv.y)*height;
    if(!moving&&x<583&&y<79)return {...hit,label:'Move operator panel',beginMove,press(){}};
    const btn=buttons.find(b=>x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h);
    // Solid or dimmed, a panel must never pass a trigger through a gap or
    // disabled button to equipment behind it.
    if(moving||!btn)return {...hit,label:moving?'Moving panel':title,press(){}};
    const valid=()=>!moving&&buttons.includes(btn)&&!!mesh.parent;
    return {...hit,label:btn.label,controlKey:btn.key,valid,press(index){
      if(!valid())return;
      const end=btn.act(index);
      if(mesh.parent)render();
      return typeof end==='function'?cancelled=>{end(cancelled);if(mesh.parent)render();}:null;
    }};
  }
  render();
  return {mesh,render,pick,get moving(){return moving;},dispose(){mesh.removeFromParent();texture.dispose();mesh.material.dispose();mesh.geometry.dispose();}};
}

// Probe automation uses exactly the controls available on the operator panel.
export function nativeControls(doc){return controls(doc).filter(roomControl);}
