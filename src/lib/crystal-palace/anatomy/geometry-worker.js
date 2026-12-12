import {packPlate} from './geometry.js';
import {retina} from './retina.js';
import {cochlea} from './cochlea.js';
import {cortex} from './cortex.js';
import {nerve} from './nerve.js';

self.onmessage = ({data: {key, level}}) => {
  const {intro, sources, levels} = {retina, cochlea, cortex, nerve}[key];
  const {title, description, structures} = levels[level];
  const packed = packPlate(levels[level]);
  const buffers = packed.flatMap(part => Object.values(part).map(attr => attr.buffer));
  self.postMessage({tissue: {intro, sources}, plate: {title, description, structures}, packed}, buffers);
};
