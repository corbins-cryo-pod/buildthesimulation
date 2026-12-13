import {simulate} from '../../public/models/cortex/validation/culture/model.js';
import {spacedPopulation} from '../../public/models/cortex/validation/culture/spacing.js';
const kept=spacedPopulation();
const proxy=simulate(kept,{pitch:10,w:5,h:9,length:300});
console.log(kept.map(({x,y,z,angle},i)=>[x,y,z,angle,proxy.status[i]].join(' ')).join('\n'));
