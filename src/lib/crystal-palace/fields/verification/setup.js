// A study owns the physical inputs only. Camera, passive stimulus and review
// controls must never affect the identity of a verification record.
import {placement} from '../geometry.js';
import {parseSetup} from '../selectivity-model.js';
import {identical,protocol,readSetup,settings} from './protocol.js';

const keys=['cell','other','count','spacing','angle','device','site','ref','x','y','z',
  'spin','tilt','target','pattern','phase','reverse','dt'];
const physical=state=>Object.fromEntries(keys.map(k=>[k,state[k]]));
const reference=physical(parseSetup(''));
const schema='bts.selectivity-laboratory/1';

export function recordingPair(state){
  const {probe,site}=placement(state);
  const [senseSite,referenceSite]=probe.model.kind!=='time4h'&&probe.sites.length>12?[2,12]:[0,1];
  return {id:probe.id,revision:probe.model.revision,name:probe.name,senseSite,referenceSite,padSamples:site.samples.length};
}

export function studyRequest(inputs,setup){
  // Keep the fixed version 1 contract for existing files and offline runners.
  if(!setup)return {inputs:settings(inputs),protocol};
  const {ampUa,sigmaSm,study}=inputs;
  const values=physical(setup);
  const state=parseSetup({...values,amp:ampUa,sigma:sigmaSm});
  if(!identical(values,physical(state))||!identical(inputs,{ampUa:state.amp,sigmaSm:state.sigma,study})||
     !['pulse','placement','full'].includes(study))throw Error('Invalid laboratory setup or study inputs.');
  if(identical(values,reference)&&ampUa>=1&&ampUa<=60&&sigmaSm>=.15&&sigmaSm<=.6)
    return {inputs:settings(inputs),protocol};
  const {timing,units,screens,design}=protocol;
  return {inputs,state,protocol:{
    schema,evidence:'simulation',setup:values,timing,units,screens,
    design:{...design,baselineStepMs:study==='full'?.005:state.dt},
    device:recordingPair(state)
  }};
}

// Rebuild metadata from the local catalog. Never execute imported designs,
// accept changed protocol fields, or treat stored traces as a fresh result.
export function readStudy(record){
  if(record?.protocol?.schema!==schema)return {inputs:readSetup(record),setup:reference};
  const request=studyRequest(record.inputs,record.protocol.setup);
  if(!identical(request.protocol,record.protocol))throw Error('Unrecognized laboratory setup or protocol version.');
  return {inputs:request.inputs,setup:request.protocol.setup};
}
