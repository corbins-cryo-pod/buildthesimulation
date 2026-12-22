// One nominal experiment. Keep the native solver and export formats at the boundary.
import {defaultPose,fromSearch,limits,probes} from './geometry.js';
import {cortical,parseSetup} from './selectivity-model.js';

const isActive=mode=>mode==='selectivity'||mode==='verification';
export const supportsTrials=id=>cortical.some(c=>c.id===id);
export const passiveLimit=limits.drive[1];

export function readExperiment(search){
  const params=new URLSearchParams(search);
  const active=parseSetup(params);
  const fields=fromSearch(params);
  const selectivity=isActive(params.get('mode'))&&supportsTrials(fields.cell);
  // Old selectivity URLs contain a redundant passive drive and mode=stim.
  // The redirect sets the mode, so amp is authoritative for these links.
  const setup=selectivity?active:fields;
  const {drive,...state}={...active,...setup};
  if(selectivity){
    state.mode=params.get('mode');
    if(params.has('amp')&&params.get('amp')===params.get('drive')&&fields.drive<.01)
      state.amp=fields.drive;
    state.neighbor=params.has('neighbor')?fields.neighbor:active.spacing;
    state.frame=fields.frame;
    if(params.get('layer')==='membrane')state.layer='membrane';
  }else{
    state.amp=drive;
    if(drive===passiveLimit&&Number(params.get('amp'))>passiveLimit&&Number(params.get('amp'))<=100)
      state.amp=active.amp;
    if(!params.has('spacing')&&fields.neighbor)state.spacing=Math.max(20,fields.neighbor);
  }
  return state;
}

export function experimentQuery(state){
  return new URLSearchParams({...state,drive:Math.min(passiveLimit,state.amp)});
}

export function passiveSetup(state){
  return fromSearch(experimentQuery(state));
}

export function activeSetup(state){
  const params=experimentQuery(state);
  params.set('amp',Math.max(.01,state.amp));
  return parseSetup(params);
}

export function updateExperiment(state,patch){
  const next={...state,...patch};
  if(patch.device&&patch.device!==state.device)
    Object.assign(next,defaultPose(probes.find(p=>p.id===patch.device)));
  if(patch.cell&&patch.cell!==state.cell)Object.assign(next,{target:-1,frame:-1,slice:0});
  if(patch.mode&&patch.mode!==state.mode&&!isActive(patch.mode))next.frame=-1;
  if(patch.neighbor)next.spacing=Math.max(20,patch.neighbor);
  if(patch.spacing&&state.neighbor)next.neighbor=patch.spacing;
  if(isActive(next.mode)&&!supportsTrials(next.cell))
    throw Error('Choose a fitted cortical neuron for active trials.');
  return readExperiment(experimentQuery(next));
}

// Passive-only controls, the camera and display choices never change active trials.
export function trialKey(state){
  const {layer,slice,input,drive,...model}=activeSetup(state);
  return JSON.stringify({...model,cell:state.cell});
}
