// Publication only: exact source notice for the pinned 2017 Masmanidis design.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

export const artworkPath='simulations/foundry/cleanroom-64d-artwork.js';
export const foundryPath='simulations/masmanidis-64d-foundry/index.html';
export const licensePath='simulations/foundry/MASMANIDIS-LICENSE.txt';
const artworkSHA='8654bb1f5d9c5cadc1265d70ed0780773dc73efd7e5105a31a295535af2889a9';
const foundrySHA='97df69874f94b9c4410cdc04948f67181508b4a607e6ad82ca97c1838a809d98';
const licenseSHA='992965c9726422b130d7a58e7894dcfaef5f7e2aafc5141fc5512c6c3c64ee41';
const sha=source=>createHash('sha256').update(source).digest('hex');

export function masmanidisNotice(root=process.cwd()){
  const raw=readFileSync(join(root,'public',licensePath));
  if(sha(raw)!==licenseSHA)throw new Error('Masmanidis source license drift');
  return raw.toString('utf8');
}
function checkNotice(notice){
  if(typeof notice!=='string'||sha(notice)!==licenseSHA)throw new Error('Masmanidis source license drift');
}
export function licensed64DArtwork(source,notice){
  checkNotice(notice);
  if(typeof source!=='string'||sha(source)!==artworkSHA)throw new Error('Masmanidis source artwork drift');
  return '/* Original source copyright and permission notice:\n'+notice+'*/\n'+source;
}
export function licensed64DFoundry(source,notice){
  checkNotice(notice);
  if(typeof source!=='string'||sha(source)!==foundrySHA)throw new Error('Masmanidis source Foundry drift');
  // The exact frozen document has one head; insert a non-executing notice.
  const close='</head>';
  const i=source.indexOf(close);
  if(i<0||i!==source.lastIndexOf(close))throw new Error('Unexpected Masmanidis source document');
  return source.slice(0,i)+'<!-- Original source copyright and permission notice:\n'+notice+'-->\n'+source.slice(i);
}
