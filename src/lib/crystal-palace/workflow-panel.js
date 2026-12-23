// Desktop and touch access to the selected instrument. Everything is read
// from the active bench. No second renderer, control table or simulation.
export function workflowPanel(stage,command){
  const pane=document.createElement('aside');
  pane.className='palace-workflow-panel';
  pane.setAttribute('aria-label','Instrument controls');
  pane.hidden=true;
  pane.innerHTML=`<header><strong></strong><button type="button" aria-label="Close instrument controls">×</button></header>
    <nav><button type="button">Mechanisms</button><button type="button">Installed</button></nav>
    <p></p><div class="station-outputs"></div><output aria-live="polite"></output>
    <div class="station-actions"></div><footer><button type="button">Leave workflow for free controls</button></footer>`;
  const q=key=>pane.querySelector(key);
  const [close,mechanisms,installed,leave]=pane.querySelectorAll('button');
  const controls=q('.station-actions'),screens=q('.station-outputs');
  let source,views=[],time=0,mode=false,last;
  const change=on=>{
    if(!source||mode===on||!source.view(on))return;
    mode=on;refresh(true);
  };
  mechanisms.onclick=()=>change(false);
  installed.onclick=()=>change(true);
  leave.onclick=()=>command('instrument');
  close.onclick=()=>hide();
  function refresh(rebuild=false){
    const data=source.read();
    if(!data)return hide();
    const key=JSON.stringify([data.controls.map(c=>c.key),data.screens.map(c=>c.label)]);
    if(!rebuild&&last===key)return;
    last=key;
    q('strong').textContent=data.id+'  /  '+data.task;
    mechanisms.setAttribute('aria-pressed',String(!mode));
    installed.setAttribute('aria-pressed',String(mode));
    q('p').textContent=mode?'The installed housing shows the instrument at rest. Use the workflow readouts below. Return to Mechanisms to move parts.':
      'These controls operate the mechanism in front of you. Move parts at the bench.';
    controls.replaceChildren();
    screens.replaceChildren();
    views=data.screens.map(({label,canvas})=>{
      const display=document.createElement('canvas');
      display.setAttribute('aria-label',label);
      display.width=Math.min(canvas.width,640);
      display.height=Math.max(1,Math.round(display.width*canvas.height/canvas.width));
      screens.append(display);
      return {canvas,display};
    });
    for(const entry of data.controls){
      const row=document.createElement('div');
      const action=(text,dir)=>{
        const b=document.createElement('button');
        b.type='button';b.textContent=text;
        b.setAttribute('aria-label',entry.label+(entry.dial?(dir<0?' decrease':' increase'):''));
        b.onclick=()=>entry.run(dir);
        row.append(b);
      };
      if(entry.dial){
        const label=document.createElement('span');
        label.textContent=entry.label;row.append(label);
        action('−',-1);action('+',1);
      }else action(entry.label,1);
      controls.append(row);
    }
  }
  function show(next){
    hide();source=next;stage.append(pane);pane.hidden=false;refresh(true);
  }
  function hide(){
    if(mode)source.view(false);
    mode=false;source=null;views=[];last=null;
    pane.hidden=true;pane.remove();
    screens.replaceChildren();controls.replaceChildren();
  }
  function update(dt,line,active){
    if(!source)return;
    pane.hidden=!active;
    if(!active||(time-=dt)>0)return;
    time=.12;refresh();
    if(q('output').textContent!==line)q('output').textContent=line;
    for(const {canvas,display} of views){
      if(canvas.width&&canvas.height)display.getContext('2d').drawImage(canvas,0,0,display.width,display.height);
    }
  }
  return {show,hide,update,get open(){return !!source;},get installed(){return mode;}};
}
