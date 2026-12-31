// Original pinned solver and strict portable input replay; diagnostic numbers are separate.
import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
import * as solver from '../../../public/equipment/12-01/solver.mjs';
import {createCodec,SOURCES} from '../../../public/equipment-prototypes/12-01/current/session.mjs';
const json=k=>JSON.parse(readFileSync(new URL('../../../public'+SOURCES[k].path,import.meta.url))),c=createCodec(solver,json('plan'),json('archive'),json('verification'));
function diagram(d,side,point){
 const q=d.original,k=q.frame.pixelsPerMm,source=side==='L'?q.fiducial.left:q.fiducial.right;
 const nodes=[],add=(name,attrs,text='')=>nodes.push({name,attrs:Object.fromEntries(Object.entries(attrs).map(([x,y])=>[x,String(y)])),text});
 add('rect',{x:0,y:0,width:480,height:320,class:'diagram-bg'});
 for(let i=-Math.ceil(240/k);i<=Math.ceil(240/k);i++){const x=240+i*k;if(x>=0&&x<=480)add('line',{x1:x,y1:0,x2:x,y2:320,class:i===0?'axis':'grid'})}
 for(let i=-Math.ceil(160/k);i<=Math.ceil(160/k);i++){const y=160-i*k;if(y>=0&&y<=320)add('line',{x1:0,y1:y,x2:480,y2:y,class:i===0?'axis':'grid'})}
 const visible=source.xPx>=0&&source.xPx<=480&&source.yPx>=0&&source.yPx<=320;
 if(visible){add('circle',{cx:source.xPx,cy:source.yPx,r:6,class:'fiducial'});add('circle',{cx:source.xPx,cy:source.yPx,r:12,class:'fiducial-outline'})}
 if(point){const [x,y]=point;add('line',{x1:x-8,y1:y,x2:x+8,y2:y,class:'crosshair'});add('line',{x1:x,y1:y-8,x2:x,y2:y+8,class:'crosshair'})}
 add('rect',{x:10,y:10,width:28,height:27,rx:2,class:'diagram-label-bg'});add('text',{x:24,y:29,'text-anchor':'middle',class:'diagram-label'},side);
 add('rect',{x:12,y:273,width:Math.max(112,22+k+11),height:37,rx:2,class:'diagram-label-bg'});add('line',{x1:22,y1:298,x2:22+k,y2:298,class:'scale-bar'});add('text',{x:22,y:289,class:'diagram-label'},'1 mm nominal*');
 if(!visible){add('rect',{x:252,y:10,width:216,height:27,rx:2,class:'diagram-label-bg'});add('text',{x:460,y:29,'text-anchor':'end',class:'diagram-label'},'Fiducial outside diagram')}
 return nodes;
}
const req=JSON.parse(readFileSync(0,'utf8'));assert.ok(Array.isArray(req.raws));console.log(JSON.stringify(req.raws.map(raw=>{const p=c.parseRaw(raw),d=c.report(p.state);return{raw:p.raw,state:p.state,diagnostic:d,diagrams:[diagram(d,'L',p.state.pointer),diagram(d,'R',p.state.pointer)]}})));
