// A run has two adjustable physical inputs and a fixed, versioned experimental
// design. Replaying a file reads only validated inputs, never its stored outputs.
import {limits} from './compare.js';

export const baseline = Object.freeze({ampUa:25, sigmaSm:0.3, study:'full'});
export const protocol = {
  schema:'bts.selectivity-verification/1',
  revision:'1.0.0',
  evidence:'simulation',
  seed:null,
  randomness:'none',
  sourceRevision:'69303e3a9c15ec57abdc0b78295c1780ace07122',
  model:{
    id:'allen-human-601927090/1', specimen:601927090,
    source:'https://github.com/AllenInstitute/Human_all_active_models_EAP/tree/750e7840cc1a9eb32492c924e79609a85a893b8a',
    asset:'/models/cortex/library/allen601927090-{meshUm}.json.gz',
    sha256:{
      10:'457fe99ff57078c906244322f80468f36e1a05cd8d30cc7fdb5d6913d8f4a4de',
      20:'208c454fcb661267a9ea214e9966735459310832e9c16f0f4a15b50bfa01338c',
      40:'7ca715a25fc9a7a87ea231899d9db61cf65bcc9d2721b305f6d1f8ca155c0dc3'
    },
    temperatureC:34, rotationDeg:[90,0,0], axonStubUm:60,
    offsetsUm:[[0,0,0],[150,0,0],[-150,0,0]]
  },
  device:{id:'BTSD-0004', revision:2, name:'Neuropixels 1.0', driveSite:0, returnSite:-1,
    senseSite:2, referenceSite:12, anchorUm:[0,0,-55], spinDeg:0, tiltDeg:0, padSamples:64},
  frame:'World XYZ in µm, origin at target soma. Published orientation, then [X,Z,−Y], then +90° about X. Probe face toward +Z. Positive shifts translate the whole probe.',
  units:{geometry:'µm',time:'ms',phase:'µs',conductivity:'S/m',drive:'µA',membraneCurrent:'nA',
    extracellularPotential:'mV',soma:'mV',recording:'µV',lead:'µV/nA = mV/µA'},
  conversion:'Catalog mm × 1000 → µm. Signed phase coefficient × µA → mV. Outward nA × differential µV/nA → µV.',
  stimulus:{pattern:'baseline', phaseUs:500, signs:[-1,1], return:'infinity', gapMs:0},
  timing:{settleMs:100,onsetMs:0.2,durationMs:12,sampleMs:0.025},
  solver:{field:'solve.js/fieldAt, softened finite pad', cable:'active-cable.js/stepActiveCable',
    detector:'active-response.js, soma upcrossing −25 mV, reaches 0 mV within 3 ms, recovers below −40 mV',
    recording:'Pad 2 minus pad 12. Instantaneous total outward currents after each sampled step. First recording sample at 0.025 ms. No direct stimulus artifact.'},
  assumptions:[
    'One human fit at three synthetic locations. Sealed independent cells without synapses, passing axons or tissue displacement.',
    'Infinite homogeneous isotropic conductor. No boundaries, shielding, impedance, amplifier, filtering, noise or sorting.',
    'Hypothetical drive. No hardware, propagation, efficacy or safety inference. Shifts are deterministic, not a distribution.'
  ],
  design:{baselineMeshUm:10,baselineStepMs:0.005,
    shiftsUm:[[0,0,0],[-5,0,0],[5,0,0],[0,-5,0],[0,5,0],[0,0,-5],[0,0,5]],
    refinementMeshUmStepMs:[[40,.005],[20,.005],[10,.005],[10,.0025],[10,.00125]]},
  screens:limits
};

export function settings(input) {
  const {ampUa,sigmaSm,study} = input ?? {};
  if (Object.keys(input ?? {}).sort().join() !== 'ampUa,sigmaSm,study' ||
      !Number.isFinite(ampUa) || ampUa < 1 || ampUa > 60 ||
      !Number.isFinite(sigmaSm) || sigmaSm < 0.15 || sigmaSm > 0.6 ||
      !['pulse','placement','full'].includes(study)) {
    throw Error('Use 1–60 µA, 0.15–0.6 S/m and a supported study. Supply numeric values in the stated units.');
  }
  return {ampUa,sigmaSm,study};
}

export function identical(a,b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object' ||
      Array.isArray(a) !== Array.isArray(b) || Object.keys(a).length !== Object.keys(b).length) return false;
  return Object.keys(a).every(k => Object.hasOwn(b,k) && identical(a[k],b[k]));
}

export function readSetup(record) {
  if (!identical(protocol,record?.protocol)) throw Error('This file uses a different protocol, version, model or unit system.');
  return settings(record.inputs);
}
