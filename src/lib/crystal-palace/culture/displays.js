import * as T from 'three';
import {at,names} from './bench.js';
import {summarize} from './model.js';
import {drawRouteMap,pickMapStop} from './routes.js';

const ink='#162e2e', paper='#fff5de', teal='#89e4cb', gold='#ffc876';
const pct=n=>Math.round(n*100)+'%';
const mounts={
  '07-01':[0,1.05,.265,.67,-Math.PI/18,'Transfer cabinet'],
  '07-02':[0,1.060,.222,.43,0,'Incubator'],
  '07-06':[.255,.485,-.135,.31,0,'Centrifuge'],
  '07-13':[.47,1.125,.067,.66,0,'Neural culture']
};

function canvas(width=1024,height=576){
  const c=document.createElement('canvas');
  c.width=width;c.height=height;
  return c;
}
function screen(parent,c,w,x,y,z,rx=0){
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearFilter;map.generateMipmaps=false;
  const mesh=new T.Mesh(new T.PlaneGeometry(w,w*c.height/c.width),new T.MeshBasicMaterial({map,toneMapped:false}));
  mesh.rotation.x=rx;
  mesh.position.set(x,y,z);parent.add(mesh);
  return mesh;
}
const keys=['back','map','next'];
function buttons(c,labels,y,height){
  const ctx=c.getContext('2d'),w=c.width/labels.length;
  ctx.fillStyle=ink;ctx.fillRect(0,y,c.width,height);
  ctx.font='bold '+Math.round(height*.42)+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  labels.forEach((label,i)=>{
    ctx.fillStyle=i===labels.length-1?gold:paper;ctx.fillRect(w*i+2,y+3,w-4,height-6);
    ctx.fillStyle=ink;ctx.fillText(label,w*(i+.5),y+height/2,w-25);
  });
}
function keyAt(keys,uv){return keys[Math.min(keys.length-1,Math.floor(uv.x*keys.length))];}

export function cue(bench,station,held){
  const {locations:p,flags:f,model:{rotor:r,vessels:v}}=bench;
  if(station==='07-13')return !f.cryo?'Lift the blue cover':p.vial==='rack'&&!held.includes('vial')?'Pick up the vial marked N':'Carry N to the cabinet';
  if(station==='07-06'){
    if(r.running)return 'Lid locked · '+r.phase;
    if(!f.lid)return ['vial','tube'].some(k=>['left','right'].includes(p[k])&&v[k].pelleted)?'Lift the lid to recover the sample':'Press RUN on the front panel';
    if(!at(bench,'left',held)||!at(bench,'right',held))return 'Place the sample and balance in opposite seats';
    return r.angle?'Return the sample to pad 1':'Lower the clear lid';
  }
  if(station==='07-02'){
    if(!f.door)return [p.dish,p.control].some(k=>['upper','lower'].includes(k))?'Watch attachment, then inspect a dish':'Pull the green handle';
    return 'Set a dish on a shelf, then close the door';
  }
  if(station==='07-03')return 'Set a dish on the stage and tap the monitor';
  if(station!=='07-01')return 'Select an instrument control or open the route map';
  if(!f.sash||!f.light)return 'Raise the sash and turn on the work light';
  if(v.vial.thaw<1)return p.vial==='warm'&&!held.includes('vial')?'Warming · '+pct(v.vial.thaw):'Set N in the warming block on the left';
  if(held.includes('pipette'))return v.pipette.volume?'Point at a dish or tube to dispense':'Point at an open source to draw';
  if(held.includes('vial'))return v.vial.pelleted?'Place N on pad 1':'Carry N to the centrifuge';
  if(v.vial.pelleted)return p.vial==='work1'?'Press MIX below pad 1':'Move the vial to pad 1';
  if(p.vial==='warm')return 'Lift N and go to the centrifuge';
  if(!v.dish.cells&&!v.control.cells)return 'Pick up the pipette on the right';
  if([v.dish,v.control].some(d=>d.cells&&!d.fluid.support&&!d.fluid.matrix))return 'Try M1 or M2 in a dish with cells';
  return 'Carry a dish to the incubator';
}

function lines(id,b,held,focus){
  const {model,flags}=b, v=model.vessels;
  if(id==='07-13')return [flags.cryo?'Cassette raised':'Cryogenic storage',
    at(b,'rack',held)?'N   /   '+v.vial.cells+' model cells':'N   /   checked out','Grip to carry   ·   A / X to move'];
  if(id==='07-02')return ['Chamber   /   '+(flags.door?'open':'closed'),...['upper','lower'].map(k=>{
    const id=at(b,k,held),d=v[id];
    return d?names[id]+'    '+d.attached+' bound   /   '+pct(d.growth)+' growth':k+' shelf    —';
  })];
  if(id==='07-06'){
    const r=model.rotor;
    return [r.phase.toUpperCase()+'    '+pct(r.speed),...['left','right'].map((s,i)=>{
      const id=at(b,s,held);
      return (i?'B    ':'A    ')+(id?names[id]+'    '+v[id].pelleted+' settled':'empty');
    })];
  }
  const sample=focus&&v[focus]?focus:held.find(id=>id!=='pipette')??at(b,'work1',held)??'vial';
  const d=summarize(model,sample);
  return [names[sample]+'    '+d.volume+'/'+d.capacity+' u',
    d.cells?d.cells+' cells   /   '+d.clumps+' clustered   /   '+d.pelleted+' settled':
      d.volume?'Density '+d.density.toFixed(2)+'   /   Viscosity '+d.viscosity.toFixed(2):'Empty vessel',
    'Pipette   '+v.pipette.volume+' u    /    '+v.pipette.cells+' cells'];
}
function render(c,id,rows,note){
  const ctx=c.getContext('2d');
  ctx.fillStyle=ink;ctx.fillRect(0,0,1024,576);
  ctx.textAlign='left';ctx.textBaseline='middle';
  const text=(s,y,px,color)=>{ctx.font='bold '+px+'px Arial';ctx.fillStyle=color;ctx.fillText(s,30,y,964);};
  text(id+'     /     '+mounts[id][5].toUpperCase()+'      •      SIM',49,41,paper);
  ctx.fillStyle='#50766b';ctx.fillRect(30,94,964,3);
  text(rows[0],160,65,teal);text(rows[1],246,48,paper);text(rows[2],315,45,paper);
  text(note,414,48,gold);
  buttons(c,['‹  BACK','PLAN','NEXT  ›'],477,99);
}

export function createDisplays({root,stations,targets,plan,layout}){
  const panels=Object.entries(mounts).map(([id,[x,y,z,w,rx,label]])=>{
    const c=canvas(),mesh=screen(stations[id],c,w,x,y,z,rx);
    targets.push({id:'panel-'+id,mesh,label,action:uv=>uv.y<.18?keyAt(keys,uv):'map'});
    return {c,mesh,id};
  });
  const chart=canvas(),binding=canvas(1024,104),board=new T.Group();
  board.visible=false;
  root.add(board);
  const face=screen(board,chart,.68,0,0,0), strip=screen(board,binding,.68,0,-.229,0);
  const back=new T.Mesh(new T.BoxGeometry(.70,.475,.018),new T.MeshStandardMaterial({color:0x60472e}));
  back.position.set(0,-.036,-.011);board.add(back);
  // Leave the real screen as the hit surface. A locked stereo instrument
  // can additionally supply two detector images for the WebXR eye layers.
  let pair,eyeKey;
  function stereo(xr){
    const c=enlarged?.image;
    const enabled=!!(xr&&c?.paintEye);
    face.material.visible=!enabled;
    if(!enabled){
      if(pair)for(const eye of pair)eye.visible=false;
      eyeKey=null;
      return;
    }
    pair??=[1,2].map(layer=>{
      const eye=screen(board,canvas(768,432),.68,0,0,0);
      eye.name=layer===1?'Stereo · left':'Stereo · right';
      eye.layers.set(layer);
      return eye;
    });
    pair.forEach((eye,i)=>{
      eye.visible=true;
      if(c.eyeKey===eyeKey)return;
      c.paintEye(eye.material.map.image,i?-.12:.12);
      eye.material.map.needsUpdate=true;
    });
    eyeKey=c.eyeKey;
  }
  function scopeAction(op,dir=1){
    return {scope:enlarged.image.palaceScope,op,dir};
  }
  face.name='Enlarged instrument display';
  strip.name='Display controls';
  const overlay=[
    {id:'chart',mesh:face,label:'Visit stop',action:uv=>{
      if(book&&uv.x<.23)return 'previousPage';
      if(book&&uv.x>.77)return 'nextPage';
      if(book)return enlarged.image.visitRow(uv)??'close';
      if(enlarged?.image?.palaceScope){
        const x=Math.floor(uv.x*768),y=Math.floor((1-uv.y)*432);
        if(x>=10&&x<490&&y>=54&&y<372)return scopeAction('target:'+x+':'+y);
      }
      if(enlarged)return 'close';
      const stop=pickMapStop(chart,uv);
      return stop===-1?'close':stop;
    }},
    {id:'binding',mesh:strip,label:'Route keys',action:uv=>enlarged?.image?.palaceScope?
      keyAt([scopeAction('lens',-1),scopeAction('lens'),scopeAction('mark'),'close'],uv):keyAt(book?
      ['previousPage','nextPage','bookMap','close']:['cycle','reset','exit','close'],uv)}
  ];
  let enlarged=null,lastReset,book=false;
  function show(eye,direction,source=null){
    stereo(false);book=false;enlarged=source;
    face.material.map=source||chartTexture;
    board.visible=true;
    const forward=direction.clone();forward.y=T.MathUtils.clamp(forward.y,-.52,.05);forward.normalize();
    board.position.copy(eye).addScaledVector(forward,.60);
    board.lookAt(eye);
    lastReset=undefined;
  }
  function openBook(eye,direction,texture){
    show(eye,direction,texture);book=true;
  }
  const chartTexture=face.material.map;
  function update(state,route,index,feet,held,focus,notice,reset,mapped=plan,inventory,xr=false){
    if(board.visible){
      stereo(xr);
      if(!enlarged&&drawRouteMap(chart,{plan:mapped,layout,route,index,feet,inventory}))chartTexture.needsUpdate=true;
      if(reset!==lastReset){
        buttons(binding,enlarged?.image?.palaceScope?['LENS −','LENS +','MARK','CLOSE']:book?['‹  PREV','NEXT  ›','PLAN','CLOSE']:['ROUTE ↻',reset?'SURE?':'NEW RUN','EXIT','CLOSE'],0,104);
        strip.material.map.needsUpdate=true;lastReset=reset;
      }
    }
    if(!['culture','biology'].includes(route.id))return;
    for(const p of panels){
      const rows=lines(p.id,state,held,focus),note=notice||cue(state,p.id,held);
      const key=rows.join('|')+note;
      if(p.key===key)continue;
      render(p.c,p.id,rows,note);p.mesh.material.map.needsUpdate=true;p.key=key;
    }
  }
  function hide(){stereo(false);board.visible=false;face.material.map=chartTexture;enlarged=null;}
  return {show,openBook,update,hide,overlay,get open(){return board.visible;}};
}
