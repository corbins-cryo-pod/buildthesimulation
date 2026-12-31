import {readFileSync as read} from 'node:fs';import {createHash} from 'node:crypto';
import * as solver from '../../../public/equipment/12-02/reticle.mjs';
import {createCodec} from '../../../public/equipment-prototypes/12-02/current/session.mjs';
const get=n=>JSON.parse(read(new URL('../../../public/equipment/12-02/'+n,import.meta.url)));
const c=createCodec(solver,...['reference-plan.json','example-pitch.json','verification.json','vr-station.json','references.json'].map(get));
const e=(action,value=null)=>({action,value}),seq=[
 [],[e('measure')],[e('toggle')],[e('toggle'),e('measure')],
 [e('focus',-2),e('measure')],[e('focus',2),e('measure')],[e('focus',-10),e('measure')],[e('focus',10),e('measure')],
 [e('measure'),e('focus',8),e('measure')],[e('measure'),e('focus',8),e('measure'),e('focus',0),e('measure')],
 [e('objective',20),e('focus',1),e('measure')],[e('measure'),e('reset')],[e('toggle'),e('measure'),e('seal')],[e('seal')]];
const rows=seq.map(events=>{let raw=events.reduce((r,event)=>c.appendRaw(r,event),c.blankRaw()),p=c.parseRaw(raw),rasterHash=createHash('sha256').update(c.raster(p.state)).digest('hex');return {raw,rasterHash,checkpoint:p.state}});
console.log(JSON.stringify(rows,null,2))
