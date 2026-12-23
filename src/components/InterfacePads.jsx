import {useEffect,useMemo,useRef,useState} from 'preact/hooks';
import {createPortal} from 'preact/compat';
import {isActivePad,padMonitorConfig,padObservation,passiveObservation} from '../lib/cortex/interface-session.js';
import {movablePadLead,movablePadRecording,retainedPadTrace} from '../lib/cortex/pad-replay.js';
import {recordingPair} from '../lib/crystal-palace/fields/verification/setup.js';
import CortexRecording from './CortexRecording.jsx';

// The field editor owns the probe pose and notebook. The workspace owns the
// selected input, experiment stage, monitor, recording lead and pinned traces.
export function useInterfacePads(operation,setOperation) {
  const host=useRef(null), api=useRef(null), last=useRef(null), ui=useRef({});
  const [state,setState]=useState(null), [group,setGroup]=useState(null);
  const [loading,setLoading]=useState(false), [busy,setBusy]=useState(false), [error,setError]=useState('');
  const [selected,setSelected]=useState(0),[channel,setChannel]=useState(0);
  const [offset,setOffset]=useState([60,60,0]);
  const [passive,setPassive]=useState(null);
  const [replay,setReplay]=useState(null), [frame,setFrame]=useState(0), [playing,setPlaying]=useState(false);
  const open=!!state, active=isActivePad(state?.mode), live=active&&operation==='observe';
  ui.current={operation,replay,live,channel};
  const autorun=useRef(false);
  const enter=(setup,position,auto=false)=>{
    setLoading(true);
    setError('');
    if(position)setOffset(position);
    autorun.current=auto;
    setState(setup);
  };
  const exit=()=>{
    api.current?.hide();
    setGroup(null);
    setState(null);
    setError('');
    setReplay(null);
    setPassive(null);
    setLoading(false);
  };
  useEffect(()=>{
    if(!open)return;
    if(api.current){api.current.show(state);return;}
    let mounted=true;
    import('../lib/crystal-palace/fields/desk.js').then(({mountFields})=>{
      if(!mounted)return;
      api.current=mountFields(host.current.querySelector('[data-fields]'),{
        initial:state,autorun:autorun.current,
        loading:flag=>{setLoading(flag);if(flag)setError('');},
        onError:setError,
        onState(next,cells){
          if(last.current?.cell!==next.cell)setSelected(cells?.[0].cell.focus??0);
          last.current=next;
          setState(next);
          setGroup(cells);
          const stage=ui.current.operation;
          if(next.mode==='verification')setOperation('verify');
          else if(!isActivePad(next.mode)||stage==='verify')setOperation('experiment');
        },
        onOptimize(){
          setOperation('optimize');
          if(last.current.mode==='verification')api.current.change({mode:'selectivity'});
        },
        onPassive(run,setup,dt){setPassive(passiveObservation(run,setup,dt));},
        onBusy(flag){
          setBusy(flag);
          if(flag&&ui.current.live)setOperation('experiment');
        },
        onResult(value,i,trial){
          setReplay(trial?{...retainedPadTrace(trial.row,trial.group),trialSetup:trial.setup}:value);
          setFrame(Math.max(0,i));
        },
        onFrame:setFrame,onPlaying:setPlaying,
        pick(index){
          if(!ui.current.live&&(!ui.current.replay||ui.current.channel!==2))return false;
          setSelected(index);
          return true;
        }
      });
    }).catch(e=>{if(mounted){setLoading(false);setError(e.message);}});
    return ()=>{mounted=false;};
  },[open]);
  useEffect(()=>()=>api.current?.dispose(),[]);
  const tip=useMemo(()=>{
    if(!group||channel!==2)return null;
    const lead=movablePadLead(group,offset,state.sigma);
    return {...lead,weights:lead.weights?.[0]};
  },[group,offset,channel]);
  const observation=useMemo(()=>!replay||!active||live?null:
    padObservation(replay,replay.trialSetup??state,channel!==2?null:replay.trialSetup?
      {error:'This trial retained pad signals only. Select differential pads or run a single experiment to measure at the tip.'}:
      movablePadRecording(replay,offset)),
    [replay,state,channel,offset,live]);
  const config=useMemo(()=>live&&group?padMonitorConfig(state,recordingPair(state)):null,[state,live,group]);
  const display=useMemo(()=>({electrode:tip?.positionUm}),[tip]);
  useEffect(()=>{if(group)api.current?.tip(tip?.positionUm);},[group,tip]);
  useEffect(()=>{
    if(live&&group){
      api.current.monitor(true);
      return ()=>api.current?.monitor(false);
    }
  },[live,!!group]);
  function near(index){
    const cell=group[0].cell;
    const p=cell.nodes[index]?.centerUm??cell.nodes[cell.focus].centerUm;
    for(const r of [60,90,130,200,320]){
      for(const dir of [[1,1,0],[0,1,0],[0,-1,0],[-1,-1,0],[1,0,0],[0,0,1],[0,0,-1]]){
        const next=p.map((x,i)=>Math.round(x+r*dir[i]));
        if(movablePadLead(group,next,state.sigma).weights){setOffset(next);return;}
      }
    }
    setError('Adjust the tip manually to leave 25 µm around each membrane.');
  }
  return {api,host,state,active,last,enter,exit,loading,busy,error,channel,setChannel,selected,group,
    tip,offset,setOffset,near,display,observation:active?observation:passive,frame,playing,config};
}

export function PadInstruments({pad,onEnd}){
  const {host,api,group,channel,tip,offset,setOffset,selected,config,display}=pad;
  if(!group||!host.current)return null;
  const slot=name=>host.current.querySelector('[data-'+name+']');
  return <>
    {config&&createPortal(<>
      <p class="cx-monitor-note">Observing the target alone. Run experiment to include the neighbors and deliver the pulse.</p>
      <CortexRecording config={config} view={api} selected={selected} channel={channel}
        electrode={tip} displayOptions={display} onEnd={onEnd}/>
    </>,slot('pad-live'))}
    {tip&&createPortal(<div class="cx-electrode">
      <strong>Recording electrode</strong>
      <p>Tip offset from soma · µm</p>
      <div class="cx-coordinates">{['X','Y','Z'].map((axis,i)=><label>{axis}
        <input type="number" value={offset[i]} onChange={e=>{
          if(Number.isFinite(e.currentTarget.valueAsNumber))setOffset(offset.with(i,e.currentTarget.valueAsNumber));
        }}/></label>)}</div>
      <button onClick={()=>pad.near(group[0].cell.focus)}>Near soma</button>
      <button onClick={()=>pad.near(selected)}>Near selection</button>
      <p role="status">{tip.error??'Nearest membrane · '+tip.clearanceUm.toFixed(1)+' µm'}</p>
      <small>Pick a branch during recording or replay. Moving the tip rereads the membrane currents without changing stimulation.</small>
    </div>,slot('tip-placement'))}
  </>;
}
