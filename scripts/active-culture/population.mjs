import {population,simulate} from '../../public/models/cortex/validation/culture/model.js';
const cells=population(10000,71);
const previous=simulate(cells,{pitch:10,w:5,h:9,length:300});
if(previous.robust!==8705) throw Error('Reference population changed');
console.log(cells.map(({x,y,z,angle},i)=>[x,y,z,angle,previous.status[i]].join(' ')).join('\n'));
