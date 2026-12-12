import {createResearchSession} from './research-session.js';
import {createResearchDesk} from './research-desk.js';
import {createResearchPanel} from './research-panel.js';
import {createResearchProjection} from './research-projection.js';

// Lazy surfaces share one computation and notebook across XR transitions.
// The projected specimen remains live after the controls are closed.
export function createResearchLab({host,scene,hologram,viewer,canProject=()=>false,visitProjector,announce,onReadout,sendScope}){
  let desk,panel,live,pinned;
  const session=createResearchSession({onChange:paint});
  function paint(v){
    onReadout?.(v);
    desk?.paint(v);
    if(panel?.visible)panel.paint(v);
    if(pinned && !v.baseline)hologram.dismissLive(pinned);
    if(live)live.update(v.result,{...v,caption:pinned?'WORKING':''});
    if(pinned)pinned.update(v.baseline,{...v,caption:'REFERENCE'});
  }
  function close(){desk?.close();panel?.close();}
  function open(setup){
    if(setup)session.change('atlas',setup);
    onReadout?.(session.view());
    const camera=viewer?.();
    if(camera){
      panel??=createResearchPanel({scene,dispatch});
      panel.paint(session.view());panel.open(camera,!!live);
    }else{
      desk??=createResearchDesk({host,dispatch,serialize:session.serialize,canProject});
      desk.open(session.view());
    }
  }
  function target(ray,item){
    if(!live || !item || item.live!==live)return false;
    const id=live.pick(ray);
    if(id){
      dispatch('set',{target:id});
      const {result:r}=session.view();
      announce('Target '+id+' · peak passive ΔVₘ '+r.target.score.toPrecision(4)+' mV'+(r.overlaps.length?' · contact overlap':''));
    }
    // Even an empty part of the model must consume a trigger before teleport.
    return true;
  }
  function beginShift(ray,item){
    if(!live||item?.live!==live)return null;
    const sample=live.beginShift(ray);
    if(!sample)return null;
    // Limit solves while a controller is in motion. Always sample the release.
    let next=0;
    return (ray,finish=false)=>{
      const time=performance.now();
      if(!finish&&time<next)return;
      const offset=sample(ray);
      if(offset===null||offset===session.view().result.setup.offset)return;
      next=time+85;
      dispatch('set',{offset});
      announce('C1 shift '+offset+' µm · '+session.view().result.target.id+
        ' peak passive ΔVₘ '+session.view().result.target.score.toPrecision(4)+' mV'+
        (session.view().result.overlaps.length?' · contact overlap':''));
    };
  }
  function project(){
    if(!canProject())return session.change('error','The atrium is still loading. Try again when the room is ready.');
    const v=session.view();
    if(!live){
      live=createResearchProjection(v.result,v);
      hologram.addLive('nerve','Nerve · working model',live,()=>{live=null;});
    }
    if(v.baseline&&!pinned){
      pinned=createResearchProjection(v.baseline,v);
      hologram.addLive('nerve-reference','Nerve · reference',pinned,()=>{
        pinned=null;
        if(live)live.update(session.view().result,{caption:''});
      });
    }
    paint(v);
    const center=hologram.focusLive(live,pinned);
    const inXR=panel?.visible;
    close();visitProjector(center);
    if(inXR)open();
    announce((pinned?'Left · working model. Right · reference. ':'')+'Select a fiber, drag C1, or grip the nerve. Colors scale per model. Compare absolute values in Nerve experiment.');
    return true;
  }
  function dispatch(key,value){
    if(key==='close'){close();return true;}
    if(key==='project')return project();
    if(key==='scope'){
      const v=session.view();
      if(v.result.overlaps.length)return session.change('error','Resolve C1 overlap before sending a scope trace.');
      const error=sendScope?.(v.result);
      if(error)return session.change('error',error);
      close();return true;
    }
    if(key==='scope-clear'){
      sendScope?.(null);return session.change('notice','Scope preview cleared. BNC connections are unchanged.');
    }
    return session.change(key,value);
  }
  return {open,close,target,beginShift,
    get visible(){return !!(panel?.visible||desk?.visible);},
    get panel(){return panel;},
    refresh(){onReadout?.(session.view());if(desk?.visible)desk.paint(session.view());},
    tick(time){live?.tick(time);pinned?.tick(time);},
    dispose(){desk?.dispose();panel?.dispose();if(live)hologram.dismissLive(live);if(pinned)hologram.dismissLive(pinned);}
  };
}
