import test from 'node:test';
import assert from 'node:assert/strict';
import {lines,resolve} from '../public/simulations/foundry/probe-catalog.js';
import {renderScope} from '../public/simulations/foundry/physics-display.js';
import {blank,setup,view,sweep} from '../public/simulations/foundry/physics.js';

function tray(line,page=3){
 return {history:[],index:0,serial:'TEST',face:'top',bank:0,locked:true,physics:{...blank(line),page}};
}

// Record what the in-world texture receives, including selection and path colors.
function draw(line,s,scan){
 const text=[],fills=[],outlines=[];
 let frames=0;
 const ctx=new Proxy({
   measureText(str){return {width:str.length*12};},
   fillRect(x,y,w,h){fills.push({x,y,w,h,color:this.fillStyle});},
   strokeRect(x,y,w,h){outlines.push({x,y,w,h});},
   fillText(str){text.push(str);}
 },{get:(target,name)=>target[name]??(()=>{})});
 const initial=JSON.stringify(s);
 renderScope({getContext:()=>ctx,refresh:()=>frames++},line,s,scan);
 assert.equal(frames,1);
 assert.equal(JSON.stringify(s),initial,'view must not mutate a run or trial');
 assert.doesNotMatch(text.join(' '),/undefined|NaN|Infinity/);
 for(const {x,y,w,h} of [...fills,...outlines])assert.ok([x,y,w,h].every(Number.isFinite),line.key);
 return {text:text.join('\n'),fills,outlines};
}

test('all configurations render every scope page and keep the final ID on the inspection screen',()=>{
 for(const l of lines){
   const s=tray(l);
   s.physics.channel=setup(l).n;
   for(const page of [1,2,3,4,5]){
     s.physics.page=page;
     const {text,outlines}=draw(l,s,page===4?sweep(l,s):null);
     if(page===3){
       assert.match(text,/0 FLAGGED/);
       const [box]=outlines;
       assert.ok(box.x>=20&&box.x+box.w<=480&&box.y>=113&&box.y+box.h<=397,l.key);
     }
   }
 }
});

test('64D selection follows the mask across pin permutations and preserves dry continuity under wet blockage',()=>{
 const l=resolve('03'),s=tray(l),{layout}=setup(l);
 const top=draw(l,s);
 assert.match(top.text,/Mask.*×6/);
 const markerColor=top.fills.find(v=>v.x===40+.4*layout[0].siteUm[1]-v.w/2&&v.y===226-2.4*layout[0].siteUm[0]-v.h/2).color;
 const sites=top.fills.filter(v=>v.color===markerColor);
 assert.equal(sites.length,64);
 const centers=sites.map(v=>[v.x+v.w/2,v.y+v.h/2]);
 for(const [i,{siteUm:[x,z]}] of layout.entries()){
   assert.deepEqual(centers[i],[40+.4*z,226-2.4*x]);
 }
 s.face='bottom';
 const other=draw(l,s);
 assert.match(other.text,/PIN .*BOTTOM/);
 assert.deepEqual(other.outlines,top.outlines);
 s.physics.values.siteFilmNm=10;s.physics.targets.siteFilmNm=32;
 const blocked=draw(l,s);
 assert.match(blocked.text,/Nitride residue/);
 assert.match(blocked.text,/Wet 0 µm²/);
 assert.doesNotMatch(blocked.text,/Dry OPEN/);
 s.physics.channel=33;
 assert.match(draw(l,s).text,/Next flag at ID 32/);
 s.physics.channel=32;
 s.physics.values.liftPct=100;s.physics.targets.liftPct=32;
 const open=draw(l,s);
 assert.match(open.text,/Dry OPEN/);
 assert.match(open.text,/Lifted bond/);
 const marker=({fills})=>fills.find(v=>v.x+v.w/2===centers[31][0]&&v.y+v.h/2===centers[31][1]).color;
 assert.equal(new Set([marker(top),marker(blocked),marker(open)]).size,3);
});

test('64D pickup, noise budget and matched endpoint residual remain visible at small amplitudes',()=>{
 const l=resolve('03'),s=tray(l,2);
 const {ac}=view(l,s);
 const plated=draw(l,s);
 assert.ok(plated.text.includes((100*ac.point.coupling).toFixed(4)+'% #'+ac.point.partner));
 assert.match(plated.text,/Tray RMS µV.*Site .*Series .*Return .*Leak .*Bridge .*Amp/);
 assert.match(plated.text,/Pooled plated saline.*model Δ/);
 s.physics.values.plating=0;
 assert.match(draw(l,s).text,/Pooled unplated saline.*model Δ/);
 s.physics.values.dxUm=5;
 const partial=draw(l,s);
 assert.doesNotMatch(partial.text,/Pooled .* saline/);
 assert.match(partial.text,/No matched full-area endpoint/);
});

test('numeric bank state changes visible occupancy and a disabled address differs from an unselected site',()=>{
 for(const key of ['02','09']){
   const l=resolve(key),s=tray(l);
   const first=draw(l,s);
   s.bank=1;
   const last=draw(l,s);
   assert.match(last.text,/BANK OFF/);
   assert.match(last.text,/Outside the synthetic bank/);
   const colors=page=>page.fills.filter(v=>v.x>=20&&v.x<480&&v.y>=113&&v.y<=397&&v.w<10).map(v=>v.color);
   const a=colors(first),b=colors(last);
   assert.equal(a.length,setup(l).n);
   assert.notEqual(a[0],b[0]);
   assert.equal(a.filter(v=>v===a[0]).length,384);
   assert.equal(b.filter(v=>v===a[0]).length,384);
 }
 const l=resolve('02'),s=tray(l);
 s.physics.values.disabled=1;s.physics.targets.disabled=1;
 assert.match(draw(l,s).text,/SELECTED · READOUT OFF/);
});

test('forecast holds and an omitted logical ID remain distinct from material defects',()=>{
 const l=resolve('03'),s=tray(l);
 s.physics.values.depthUm=15;
 assert.match(draw(l,s).text,/FORECAST HOLD AT 8/);
 s.index=7;
 assert.match(draw(l,s).text,/\nHOLD AT 8/);
 s.fault=3;
 const {text}=draw(l,s);
 assert.match(text,/ID 3 omitted/);
 assert.match(text,/0 FLAGGED/);
});
