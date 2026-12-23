import {loadCell} from '../crystal-palace/fields/cells.js';
import {placement} from '../crystal-palace/fields/geometry.js';
import {recordingLead} from '../crystal-palace/fields/evoked.js';
import {recordingPair} from '../crystal-palace/fields/verification/setup.js';

export async function createPadMonitor(config,quiet,createMonitor,readAsset) {
  const setup=config.padSetup;
  const cell=await loadCell(setup.cell,readAsset,config.neuron.segmentLengthUm);
  const pair=recordingPair(setup);
  const sensor=placement({...setup,site:pair.senseSite,ref:pair.referenceSite});
  const lead=recordingLead({cell,offset:[0,0,0]},sensor,setup.sigma);
  return createMonitor(config,{nodes:cell.nodes,somaIndex:cell.focus},[lead],quiet);
}
