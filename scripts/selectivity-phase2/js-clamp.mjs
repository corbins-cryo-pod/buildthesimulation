// Independent JS replay of the prespecified low and high steps. The command
// file intentionally carries no extracellular inputs or biological outcomes.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {simulator} from './replay.mjs';

const input=await readFile(new URL('./commands.json',import.meta.url));
const {commands}=JSON.parse(input);
if(commands.length!==12||!process.argv[2]) throw Error('Expected 12 commands and an output file.');
const rows=[];
for(const dtMs of [.005,.00125]){
  const run=await simulator(dtMs,true);
  for(const c of commands){
    const {predictions,baselineMv}=run({holdingPa:c.holdingPa,steps:[c.incrementPa]});
    rows.push({...c,dtMs,baselineMv,...predictions[0]});
    console.log(c.id,dtMs,'ms');
  }
}
const record={commandsSha256:createHash('sha256').update(input).digest('hex'),
  timeMs:Array.from({length:1201},(_,i)=>i*.025),rows};
await writeFile(process.argv[2],gzipSync(JSON.stringify(record)));
