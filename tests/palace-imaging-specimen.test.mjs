import test from 'node:test';
import assert from 'node:assert/strict';
import {sample,column,heightAt,specimen,toField,fromField} from '../src/lib/crystal-palace/imaging/specimen.js';
import {raster} from '../src/lib/crystal-palace/imaging/specimen-image.js';
import {surfaceNm} from '../src/lib/crystal-palace/pilot/film.js';
import {defaultDesign,makePattern,inspect} from '../src/lib/crystal-palace/foundry/pattern.js';
import {makePart,inspectPart} from '../src/lib/crystal-palace/interface/print.js';

const grid=specimen({},'img-ref');
function wafer(id='a',args={},design={}){
  return {serial:id+'–01',rev:2,stage:'finished',
    pattern:makePattern({...defaultDesign(),...design},args)};
}
function board(){
  return {assembly:{pattern:wafer('a',{dx:18,dy:-12,nm:370}).pattern,serial:'PKG-09',rev:17,
    attached:true,wafer:'A–09',source:'a',drawing:1,mounted:true,sealed:true,seam:2,coated:false,
    attach:{x:2,y:-4},bonds:[0,1,2,3].map(pad=>({pad,net:pad,height:2,type:'08-01',broken:false}))}};
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);
test('prepared specimens require the actual donor and never fabricate a missing wafer',()=>{
  const s={wafers:{a:wafer(),b:wafer('b')},lab:{links:{}}};
  for(const id of ['img-film','pr-plate','board','die','pkg','unknown'])assert.equal(specimen(s,id),null);
  s.wafers.a.stage='opened';assert.equal(specimen(s,'a'),null);
  assert.equal(specimen(s,'b').serial,'b–01');
  assert.equal(heightAt(grid,0,0),.8);
  assert.equal(heightAt(grid,40,32),0);
  assert.equal(heightAt(grid,640,0),null);
  for(let i=-4;i<=4;i++)assert.equal(sample(grid,100*i,0),.9);
  assert.equal(sample(grid,50,0),.2);
  const tile=specimen({},'rec-ref');
  assert.equal(tile.serial,'REF');assert.equal(tile.revision,0);
  assert.deepEqual(tile.marks,[[-90,90],[90,90],[-90,-90],[90,-90]]);
  for(const [x,y] of tile.marks)assert.equal(heightAt(tile,x,y),.25);
});
test('Phase I witness uses the same signed edge and thickness as the stylus scan',()=>{
  for(const nm of [100,200,650,1000]){
    const film={serial:'C–01',nm,revision:4};
    const q=specimen({lab:{links:{film}}},'img-film');
    for(const x of [-591,-.05,0,1,376])close(heightAt(q,x,0),surfaceNm(film,.32+x/100000)/1000);
    assert.equal(sample(q,200,0,nm/2000),.9);
    assert.equal(sample(q,200,0,nm/1000),0);
    assert.deepEqual(column(q,-300,0),[[-40,0,.2]]);
    assert.deepEqual(column(q,300,0),[[-40,0,.2],[0,nm/1000,.9]]);
    film.nm=0;assert.equal(q.nm,nm);
  }
});
test('both foundry routes resolve the same mask edges, widths, alignment and defects as inspection',()=>{
  for(const [id,fault] of [['a','none'],['b','open'],['b','short']]){
    const w=wafer(id,{fault,dx:18,dy:-12,bias:-2,nm:350},{bend:12,width:24,shape:'square'});
    const q=specimen({wafers:{[id]:w}},id),reading=inspect(w.pattern);
    assert.equal(reading.fault,fault);
    for(const [x,y] of q.marks){
      assert.equal(heightAt(q,x,y),0);
      assert.equal(heightAt(q,x+reading.dx,y+reading.dy),.35);
    }
    let width=0;
    for(let y=10.5;y<=170;y++)if(heightAt(q,70+reading.dx,y)>0)width++;
    assert.equal(width,reading.width);
    assert.equal(heightAt(q,120+reading.dx,90)>0,fault!=='open');
    assert.equal(heightAt(q,-120+reading.dx,0)>0,fault==='short');
    assert.equal(heightAt(q,29+reading.dx,90+29),.35);
    assert.ok(Object.isFrozen(q.pattern.design));
    w.pattern.design.width=30;
    assert.equal(q.pattern.design.width,24);
  }
});
test('Phase III as-built wire topology, pulled tail, offset and seam survive frozen image replay',()=>{
  const s=board(),q=specimen(s,'board');
  assert.equal(q.serial,'PKG-09');assert.equal(q.revision,17);
  assert.equal(heightAt(q,2+18,90-12-4),.37);
  const x=630,y=320;
  assert.equal(sample(q,x,y,140),.98);
  assert.equal(sample(q,x,y,75),0);
  assert.ok(column(q,x,y).length>=3);
  assert.ok(heightAt(q,x,y)>140);
  assert.equal(heightAt(q,0,700),-48);
  assert.equal(heightAt(q,0,-700),-80);
  s.assembly.bonds[1].broken=true;s.assembly.rev++;
  const damaged=specimen(s,'board');
  assert.equal(heightAt(damaged,x,y),0);
  assert.equal(sample(JSON.parse(JSON.stringify(q)),x,y,140),.98);
  assert.equal(q.bonds[1].broken,false);
  s.assembly.bonds[1].broken=false;s.assembly.bonds[1].net=0;
  const crossed=specimen(s,'board');
  assert.equal(heightAt(crossed,x,y),0);
  assert.ok(heightAt(crossed,-230,320)>100);
});
test('all six plate geometries respect dropped and unresolved regions in the pattern studio',()=>{
  for(let i=1;i<=6;i++){
    const drawing={serial:i,omit:2,pitch:4},part=makePart(drawing,'06-0'+i,0);
    const print={part,drawing,offset:0};
    const q=specimen({lab:{print}},'pr-plate');
    const raised=q.marks.map(([cx,cy])=>{
      let exists=false;
      for(let y=-130;y<=130&&!exists;y+=5)for(let x=-140;x<=140;x+=5)
        if(heightAt(q,cx+x,cy+y)>0){exists=true;break;}
      return exists;
    });
    assert.deepEqual(raised,[true,false,true,true]);
    assert.deepEqual(inspectPart(print).missing,[2]);
    if(i===1)assert.equal(heightAt(q,-260-2*q.gridUm,160),8*25/3);
  }
  const part=makePart({serial:7,pitch:1,omit:0},'06-01',2);
  const q=specimen({lab:{print:{part}}},'pr-plate');
  assert.ok(heightAt(q,-260,160)>0);
  assert.equal(heightAt(q,260,-160),0);
});
test('registered µm projections invert exactly on all four carrier rotations',()=>{
  for(const turn of [0,1,2,3]){
    const v={x:18,y:-11,turn,fov:1634};
    for(const p of [[0,0],[100,0],[-400,120],[425,270]]){
      const uv=toField(p,v,480,318);
      const xy=fromField(uv,v,480,318);
      close(p[0],xy[0]);close(p[1],xy[1]);
    }
  }
  assert.deepEqual(toField([10,5],{fov:100,turn:1},100,100),[55,60]);
});
test('a saved detector view reproduces its pixels, respects source gain, blur, and missing depth',()=>{
  const v={mode:'confocal',noise:.015,seed:83,fov:420,thickness:1,z:.25,section:true,blur:1};
  const image=(q,changes={})=>raster(q,127,91,{...v,...changes});
  const original=image(grid);
  assert.deepEqual(original,image(JSON.parse(JSON.stringify(grid))));
  assert.notDeepEqual(original,image(grid,{seed:84}));
  assert.notDeepEqual(original,image(grid,{blurX:30}));
  assert.notDeepEqual(original,image(grid,{beam:{x:40,y:0,sigma:70}}));
  assert.notDeepEqual(original,image(grid,{fringe:1}));
  assert.deepEqual(original,image(grid,{fringe:-2}));
  const blank=image(grid,{gain:0});
  assert.ok(blank.every((v,i)=>v===(i%4===3?255:0)));
  assert.deepEqual(blank,image(grid,{z:8,noise:0}));
  const q=specimen(board(),'board');
  const ref={x:634,y:318,fov:260,mode:'bright',section:false,noise:0};
  assert.notDeepEqual(image(q,ref),image(q,{...ref,parallax:.12}));
  assert.notDeepEqual(image(q,ref),image(q,{...ref,dof:3,z:10}));
});
test('all modality palettes produce a field, with distinct emitted, phase and electron responses',()=>{
  const specs=['gray','false','bright','phase','height','dark','sem','tem','ct','confocal','sheet','lattice','sim','two-photon','sted'];
  const hashes=new Set();
  for(const mode of specs){
    const p=raster(grid,101,63,{mode,fov:540,noise:0});
    const colors=new Set();
    for(let i=0;i<p.length;i+=4)colors.add(p[i]+256*p[i+1]+65536*p[i+2]);
    assert.ok(colors.size>=2,mode);
    hashes.add(p.reduce((a,b)=>Math.imul(a^b,16777619),0));
  }
  assert.ok(hashes.size>=specs.length-1);
});
test('the sampled Phase I edge recovers optical blur in µm across three camera pitches',()=>{
  // Differentiate the measured edge spread and integrate its first two
  // moments. The transfer width is a physical length, independent of zoom.
  const q=specimen({lab:{links:{film:{serial:'C–01',nm:200,revision:1}}}},'img-film');
  const w=180,h=15,k=w*Math.floor(h/2);
  for(const fov of [90,180,360])for(const blur of [0,.5,1,2,4,6,8,12]){
    const p=raster(q,w,h,{mode:'gray',fov,noise:0,blur});
    let sum=0,m=0,m2=0;
    for(let i=1;i<w;i++){
      const v=p[(k+i)*4]-p[(k+i-1)*4],x=(i-w/2)*fov/w;
      assert.ok(v>=0);
      sum+=v;m+=v*x;m2+=v*x*x;
    }
    assert.ok(sum>175);
    assert.ok(Math.abs(m/sum)<.11);
    assert.ok(Math.abs(Math.sqrt(m2/sum-(m/sum)**2)-blur)<.11);
  }
});
