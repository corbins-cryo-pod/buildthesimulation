import {stationDriver} from './probe-station.js';
import {buildStation} from './probe-palace.js';
import {automatic} from './probe-automatic.js';
import {sweep,effects} from './physics.js';
import {analyzer} from './physics-hardware.js';
import {renderScope} from './physics-display.js';
import {makeTool} from './probe-tools.js';
import {makeProbeSolid} from './probe-solids.js';
import {lines,solidSpec,modes,resolve} from './probe-catalog.js';
import {workflow,stage,complete,finished,receipt,guidance,nextIssue,advance,passport} from './probe-state.js';
import {evaluate,paths,registration} from './probe-checks.js';
export {lines,resolve,passport,workflow};

const ink='#132e2f', ivory='#fff4d9', gold='#ffc575', mint='#98f0d6';
function recycle(group){
  if(!group)return;
  group.removeFromParent();
  const seen=new Set();
  group.traverse(o=>{
    if(o.isInstancedMesh)o.dispose();
    if(o.geometry)seen.add(o.geometry);
    for(const m of [o.material].flat())if(m){seen.add(m);if(m.map)seen.add(m.map);}
  });
  for(const o of seen)o.dispose();
}
function monitor(c,line,s,land,held,scan,auto){
  if(s.physics.page&&!s.preview)return renderScope(c,line,s,scan);
  if(s.page===4&&!s.preview)return historyPanel(c,line,s);
  const ctx=c.getContext('2d'),x=stage(line,s),done=complete(s),q=evaluate(line,s);
  const rect=(a,b,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(a,b,w,h);};
  const write=(str,u,v,font,color=ink,w=960)=>{
    ctx.fillStyle=color;ctx.font=font;ctx.textAlign='left';ctx.fillText(str,u,v,w);
  };
  function paragraph(str,y,max=4,size=30){
    const font=size+'px Arial';
    ctx.font=font;
    let row='',j=1;
    for(const word of str.split(/\s+/)){
      if(row&&ctx.measureText(row+' '+word).width>955){
        if(j++>=max){write(row+'…',32,y,font);return;}
        write(row,32,y,font);y+=size+7;row='';
      }
      row+=(row?' ':'')+word;
    }
    write(row,32,y,font);
  }
  rect(0,0,1024,576,ivory);rect(0,0,1024,107,ink);
  write(line.label,30,43,'bold 36px Georgia',ivory,771);
  write(String(s.index+1).padStart(2,'0')+' / '+line.total,839,44,'bold 32px monospace',gold,154);
  const handling=auto.native?(auto.kind==='record'?'RECORD ONLY':auto.kind==='native'?'NATIVE FIXTURE':
    receipt(x)?'STAGED · REVIEW':'STAGED AT INSTRUMENT'):modes[x.mode].toUpperCase();
  write(land.station+'   '+(x.fit.status==='incompatible'?'HOLD · FIXTURE MISMATCH':handling)+(land.relay?'   /   DESK RELAY':''),31,86,'bold 26px monospace',mint,700);
  write(['ORDER','SOURCE','LIMITS','ID TEST'][s.page]+'   '+(s.page+1)+'/4',763,86,'bold 24px monospace',ivory,230);
  rect(0,107,1024,8,'#cfbea2');rect(0,107,1024*(s.index+s.progress)/line.total,8,'#00856d');
  if(s.preview){
    rect(0,107,1024,469,ivory);
    write(auto.native?'Finished example · enlarged':'Finished example',32,180,'bold 52px Georgia');
    write(q.detail,32,237,'bold 33px Arial','#0c6657');
    paragraph(line.gap.missing,292,3,27);
    rect(0,420,1024,156,ink);
    write('Lift the example to inspect it. Return it to the left.',30,474,'bold 34px Arial',mint);
    write('BACK restores your original tray. Your progress is unchanged.',30,531,'bold 26px Arial',ivory);
    c.refresh();return;
  }
  write((finished(line,s)?'Reference model complete':done?'Filed  /  '+x.title:x.title),30,170,'bold 47px Georgia',ink,966);
  if(s.page===0){
    write(x.machine,32,212,'bold 28px Arial','#9b4526');
    paragraph(done?x.after:x.fit.status==='incompatible'?x.fit.reason:x.operation,255,3,30);
    if(receipt(x)||auto.kind==='record')write(auto.native&&auto.kind==='staged'?'REVIEW     The probe remains on its rest.':'RECORD ONLY     No process is performed here.',34,391,'bold 29px Arial','#91401f');
    else{
      for(let i=-3;i<=3;i++){
        const a=253+86*i;
        rect(a+50,364,i===0?5:2,35,i===0?'#087660':ink);
      }
      rect(289+86*s.offset,355,30,13,s.offset?'#bc4024':'#088965');
      write('ALIGN  '+(s.offset>0?'+':'')+s.offset+'   /   TARGET  0',616,390,'bold 27px monospace',ink,370);
    }
  }else if(s.page===1){
    paragraph(x.settings.map(([a,b])=>a+' · '+b).join('    /    '),218,4,28);
    write(auto.native?'Probe model settings · separate from panel defaults':'Native reference only · no machine settings sent',32,393,'italic 28px Georgia','#95401e');
  }else if(s.page===2){
    paragraph('Fit '+x.fit.status+' · '+x.limit,218,4,28);
    write(x.tool?.[1]||'Local capability unconfirmed',32,393,'bold 27px monospace','#95401e');
  }else{
    write(q.detail,32,221,'bold 34px Arial');write(q.summary,32,272,'bold 33px monospace',q.ok?'#00695b':'#a32812');
    const id=s.fault||1,entry=paths(line,s.face)[id-1];
    write(line.id==='03'?'CH '+id+'  /  PIN '+entry.connectorPin+'  /  AMP[0] '+entry.amplifierZero:
      'TEST OMISSION   '+(s.fault||'NONE')+'   /   '+q.total+' TRACKED',32,328,'bold 30px monospace');
    const geometry=line.id==='03'&&s.index===5;
    write(geometry?registration(s.offset*5).filter(p=>p.site).length+' of 64 centers on metal · X offset '+(s.offset*5)+' µm':
      'Logical comparison · no electrical measurement',32,386,'italic 30px Georgia','#87411c');
  }
  rect(0,420,1024,156,ink);
  write(auto.caption==='Manual'?guidance(line,s,held):auto.caption,29,471,'bold 35px Arial',mint);
  write(s.page?s.serial:'SCOPE · fabrication & response',30,535,'bold 23px monospace',ivory,424);
  write(s.running?Math.round(s.progress*100)+'%':(s.locked?'CLAMPED':'FREE')+'  /  '+(s.history.length)+' FILED',475,535,'bold 24px monospace',gold,515);
  c.refresh();
}
// Debounce the dial, ignore stale responses and release the worker when
// switching kits. No off-thread result can change the carrier or history.
function scanner(line){
  let worker,timer,last,output,rev=0,disposed=false;
  return {
    data(s,key,refresh){
      if(last===key)return output;
      last=key;output=null;const id=++rev;
      clearTimeout(timer);
      if(s.physics.page!==4||s.preview)return;
      const {values,targets,channel,freq,load,knob}=s.physics;
      const state={face:s.face,bank:s.bank,physics:{values:{...values},targets:{...targets},channel,freq,load,knob}};
      const {id:family,branch,sites,total}=line;
      const finish=data=>{if(!disposed&&data.id===rev){output=data.result;refresh();}};
      if(typeof Worker==='undefined'||location.protocol==='file:')return output=sweep(line,state);
      timer=setTimeout(()=>{
        const fallback=()=>{worker?.terminate();worker=null;if(!disposed&&id===rev)finish({id,result:sweep(line,state)});};
        try{
          worker??=new Worker(new URL('./physics-worker.js',import.meta.url),{type:'module'});
          worker.onmessage=e=>finish(e.data);worker.onerror=fallback;
          worker.postMessage({id,line:{id:family,branch,sites,total},s:state});
        }catch{fallback();}
      },110);
    },
    close(){disposed=true;clearTimeout(timer);worker?.terminate();}
  };
}
function build(T,line,api,scan,driver){
  const frame=new T.Group();frame.name='Probe workstation';
  function box(p,w,h,d,x,y,z,col,metalness=.15){
    const o=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color:col,metalness,roughness:.4}));
    o.position.set(x,y,z);p.add(o);return o;
  }
  const enamel=0x225359,brass=0xc59b55;
  const foot=box(frame,.62,.904,.32,0,-.472,-.012,enamel);
  const base=box(frame,.724,.042,.399,0,-.021,.003,0x234b4b);
  box(base,.718,.005,.39,0,.022,0,0x638586);
  box(frame,.693,.398,.034,0,.432,-.156,0x142e31);
  box(frame,.704,.405,.013,0,.432,-.174,brass);
  box(frame,.174,.21,.035,0,.1,-.156,enamel);
  const c=api.screen(frame,'Read the probe order',0,.433,-.137,.665,.374);
  c.width=1024;c.height=576;
  const dock=api.slot(frame,'shelf','Park carrier',-.236,.018,.019);
  const chuck=api.slot(frame,'chuck','Center nest',0,.018,.019);
  for(const x of [-.236,0]){
    box(frame,.185,.012,.139,x,.011,.019,0x102a2c);
    for(const side of [-1,1])box(frame,.006,.01,.123,x+.089*side,.02,.019,brass);
  }
  const holder=new T.Group();holder.name='Serialized probe tray';dock.add(holder);
  box(holder,.16,.009,.11,0,.0045,0,0x254543);
  for(const sign of [-1,1]){
    box(holder,.004,.012,.11,.079*sign,.006,0,brass);
    box(holder,.156,.012,.004,0,.006,.054*sign,brass);
  }
  box(holder,.022,.003,.007,-.057,.012,.053,0xf8c391);
  const updateAnalyzer=analyzer(T,line,frame,holder,api,box);
  const carriage=frame.getObjectByName('Multiplexed contact carriage');
  const slide=box(frame,.016,.024,.052,.11,.04,.019,brass);
  let current,land,tool,head,solid,lastArt=-1,lastDisplay='',lastKeys='';
  const keys={},deck=new T.Group();
  function button(p,id,label,x,y,w,h,type='button',color=ivory){
    const housing=box(p,w,.017,h,x,.012,-y,0x1d3431);
    const face=document.createElement('canvas');face.width=270;face.height=100;
    const map=new T.CanvasTexture(face);map.colorSpace=T.SRGBColorSpace;
    const tag=new T.Mesh(new T.PlaneGeometry(w-.005,h-.004),new T.MeshBasicMaterial({map,toneMapped:false}));
    tag.rotation.x=-Math.PI/2;tag.position.y=.009;housing.add(tag);
    const collision=api.control(p,id,label,x,.019,-y,w,.021,h,type);
    keys[id]=(str,col=color)=>{
      const k=face.getContext('2d');
      k.fillStyle=col;k.fillRect(0,0,270,100);k.fillStyle=ink;
      k.font='bold '+(p===deck?66:54)+'px Arial';k.textAlign='center';k.fillText(str,135,p===deck?75:69,248);map.needsUpdate=true;
    };
    keys[id](label);return collision;
  }
  const rail=new T.Group();frame.add(rail);rail.position.set(0,.012,.202);rail.rotation.x=.68;
  box(rail,.718,.025,.07,0,-.003,0,enamel);
  const labels=[['prevProbe','‹ KIT'],['nextProbe','KIT ›'],['page','PAGE'],['lock','LOCK','lever',gold],['align','ALIGN','dial',mint],['run','RUN','button',gold],['next','NEXT ›','button',mint]];
  labels.forEach(([id,title,type,col],i)=>button(rail,id,title,(i-3)*.1,0,.094,.06,type,col));
  frame.add(deck);deck.name='Automatic operator';
  deck.position.set(-.229,.098,-.063);deck.rotation.x=.96;
  box(deck,.255,.024,.063,0,-.004,0,enamel);
  box(frame,.227,.082,.012,-.229,.056,-.083,enamel);
  for(const [i,[id,label]] of [['automatic','AUTO'],['autoOnce','ONE'],['autoRate','1×'],['manual','MAN']].entries()){
    button(deck,id,label,(i-1.5)*.063,0,.061,.055,'button',i===0?mint:ivory);
  }
  const wing=new T.Group();frame.add(wing);wing.position.set(.248,.067,.004);wing.rotation.x=.55;
  box(wing,.196,.024,.184,0,-.007,0,enamel);
  button(wing,'fault','FAULT',-.046,.05,.086,.056);
  button(wing,'select','ID +',.046,.05,.086,.056,'dial');
  if(['02','03','09'].includes(line.id))button(wing,'face',line.id==='03'?'FACE':'BANK',-.046,-.021,.086,.053);
  button(wing,'model','MODEL',.046,-.021,.086,.053,'button',gold);
  return {
    remount:true,
    visit(s,stop,mapped){
      land=stop;const row=mapped.revisedFootprints.stations[stop.station];
      api.stations[stop.station].add(frame);frame.position.set(0,.916-row[6],row[3]-.154);
      foot.visible=row[6]<.3;
      const x=stage(line,s);
      if(current!==x){
        recycle(tool?.group);tool=makeTool(T,x.fit.status==='incompatible'?{...x,mode:'review'}:x);chuck.add(tool.group);head=tool.group.getObjectByName('Tool head');current=x;
      }
      lastDisplay='';
    },
    enabled:id=>land?.station===id,
    travel:id=>['prevProbe','nextProbe','next','log'].includes(id),
    gate:()=>null,
    item:()=>({group:holder,gripShape:new T.BoxGeometry(.158,.035,.109),update(s){
      if(lastArt===(s.preview?line.total:s.history.length))return;
      recycle(solid);lastArt=s.preview?line.total:s.history.length;
      solid=makeProbeSolid(T,solidSpec(line,lastArt));solid.position.y+=.012;holder.add(solid);
    }}),
    update(s,held,dt){
      const auto=driver.status(s),paused=auto.mode==='paused';
      // The shared grip layer reparents at arrival. Until then interpolate
      // from the occupied seat, keeping the carrier level above its guides.
      const travel=auto.phase==='load'?1:auto.phase==='park'?-1:0;
      const u=auto.portion,t=u*u*(3-2*u);
      const ramp=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v);};
      // Clear the registration jaws, pass in front of the rear posts and
      // sight tubes, then drop vertically. Retract the pickup and tool first.
      const edge=travel?Math.min(u,1-u):0;
      const clearance=ramp(edge/.13);
      if(!held.length){
        const rise=.021*ramp((edge-.08)/.14),forward=.041*ramp((edge-.13)/.14);
        holder.position.set(travel*.236*ramp((u-.26)/.48),rise,forward);
      }
      updateAnalyzer(s,paused?0:dt);
      carriage.position.z=.068*clearance;
      tool.update(s.progress,s.locked,s.running);
      if(head)head.position.y+=19*clearance;
      const lever=api.travel('lock')??0;
      const latch=auto.phase==='lock'?t:auto.phase==='free'?1-t:lever?Math.abs(lever):Number(s.locked);
      slide.position.x=.107-.02*latch;
      slide.position.y=.041-.016*latch;
      const a=s.physics;
      const status=[auto.caption,a.page,a.down,a.knob,a.channel,a.step,a.freq,a.load,JSON.stringify(a.values),JSON.stringify(a.targets),s.preview,s.index,s.history.length,s.seat,s.locked,s.offset,s.ack,s.page,s.traceBack,s.face,s.fault,s.bank,Math.round(s.progress*50),s.running,held.length].join('/');
      if(status!==lastDisplay){
        const lot=scan.data(s,status,()=>{lastDisplay='';});
        monitor(c,line,s,land,held,lot,auto);lastDisplay=status;
      }
      const flags=[s.page,a.page,s.history.length,auto.mode,auto.rate,s.preview,s.index,s.locked,s.running,s.ack,s.fault>0].join('/');
      if(flags!==lastKeys){
        keys.automatic(paused?'RESUME':auto.mode==='running'?'PAUSE':'AUTO',auto.mode==='running'?gold:mint);
        keys.autoRate(auto.rate+'×');
        keys.select(s.page===4&&!a.page?'EVENT':'ID +');
        keys.manual('MAN',auto.mode==='manual'?gold:ivory);
        keys.page(s.page===4&&!a.page?'SOURCE':s.history.length&&(finished(line,s)&&a.page||!a.page&&!s.page)?'CHANGES':'PAGE');
        keys.model(s.preview?'BACK':'MODEL',s.preview?mint:gold);
        keys.lock(s.locked?'FREE':finished(line,s)&&a.page===2?'RETEST':'LOCK',s.locked?mint:gold);
        keys.run(s.running?auto.mode==='manual'?'STOP':'PAUSE':receipt(current)?'FILE':'RUN',s.running?'#f59b72':gold);
        keys.align(receipt(current)?s.ack?'ACK ✓':'ACK':'ALIGN');
        keys.fault(s.fault?'CLEAR':'FAULT',s.fault?'#f6a47a':ivory);lastKeys=flags;
      }
    }
  };
}
export function makeBench(T,createWorkbench,context,line){
  const root=new T.Group();context.root.add(root);
  const scan=scanner(line),native=context.native;
  const driver=native?stationDriver(line,native):automatic(line);
  let accessory;
  const b=createWorkbench({...context,root,cover:native?()=>{}:context.cover},driver.model,
    (api,layer)=>native?(accessory=buildStation(T,line,api,layer,driver,scan,monitor)):build(T,line,api,scan,driver),'Probes');
  const playback=()=>driver.status(b.experiment());
  return Object.create(b,Object.getOwnPropertyDescriptors({
    line,playback,
    get nativeControls(){return !!native&&driver.manual(b.experiment());},
    control(key){
      const result=driver.control(b.experiment(),key,b.holding?['fixture']:[]);
      if(result.ok)b.save();
      context.tell(result.message,1.25);
    },
    pause:()=>driver.pause(b.experiment()),
    suspend:on=>driver.suspend?.(b.experiment(),on),
    end(){driver.pause(b.experiment());b.end();driver.detach?.();},
    ready:()=>driver.ready(b.experiment()),
    travel:reason=>driver.travel(b.experiment(),reason),
    issue:()=>driver.idle?.(b.experiment())||nextIssue(line,b.experiment(),b.carrying),
    advance:()=>!driver.idle?.(b.experiment())&&advance(line,b.experiment(),b.carrying),
    report:full=>({...passport(line,b.experiment(),full),automation:playback()}),
    panel(){return root.getObjectByName('Read the probe order')?.material.map;},
    dispose(){scan.close();b.dispose();driver.detach?.();accessory?.dispose();recycle(root);}
  }));
}

function historyPanel(c,line,s){
  const ctx=c.getContext('2d'),data=effects(line,s),n=data.events.length;
  const i=n-1-Math.min(n-1,s.traceBack||0),event=data.events[i];
  function write(str,x,y,size,color=ink,width=964){
    ctx.fillStyle=color;ctx.font='bold '+size+'px Arial';ctx.textAlign='left';
    ctx.fillText(str,x,y,width);
  }
  ctx.fillStyle=ivory;ctx.fillRect(0,0,1024,576);
  ctx.fillStyle=ink;ctx.fillRect(0,0,1024,108);ctx.fillRect(0,472,1024,104);
  write('Filed changes   /   Path '+data.channel,30,47,38,ivory,696);
  write(n?'EVENT  '+(i+1)+' / '+n:'REFERENCE',730,46,30,gold,260);
  write(data.hz+' Hz   ·   '+data.inputMeg+' MΩ   ·   Same test settings across all stops',30,88,25,mint);
  if(event){
    write(event.stage+'   /   '+event.title,30,156,36);
    write(event.edits.map(k=>k.label+' '+k.from+(k.was?' #'+k.was:'')+' → '+k.to+' '+k.unit+(k.at?' #'+k.at:'')).join('    ·    '),30,198,27,'#943d20');
    const {before,after}=event;
    const rows=[['Flagged paths',before.flagged,after.flagged]];
    if(after.response){
      for(const [title,key,factor] of [['Terminal |Z| · kΩ','impedanceOhm',.001],['Signal · µV','signalUv',1],
          ['Noise · µV RMS','noiseUv',1],['Pickup · %','pickup',100]]){
        rows.push([title,...[before,after].map(r=>r.response[key]==null?'—':r.response[key]*factor)]);
      }
    }else{
      if(after.dryOhm!=null||before.dryOhm!=null)rows.push(['Dry · Ω',before.dryOhm??'Open',after.dryOhm??'Open']);
      const keys=Object.keys(after.detail||{}).filter(key=>typeof after.detail[key]!=='object');
      keys.sort((a,b)=>Number(before.detail?.[a]===after.detail[a])-Number(before.detail?.[b]===after.detail[b]));
      for(const k of keys.slice(0,5-rows.length))rows.push([k.replace(/([a-z])([A-Z])/g,'$1 $2'),before.detail?.[k],after.detail[k]]);
    }
    write('ENDPOINT FORECAST',30,244,24);
    write('BEFORE',439,244,24);write('AFTER',737,244,24);
    const fmt=v=>Number.isFinite(v)?String(+v.toPrecision(5)):String(v??'—');
    rows.forEach(([label,from,to],j)=>{
      const y=285+j*40;
      write(label,30,y,27,ink,380);write(fmt(from),439,y,28,ink,255);
      write(fmt(to),737,y,28,from===to?ink:'#035e4a',245);
    });
  }else{
    write('No filed changes to compare',30,210,44);
    write('Every recorded setting is at its reference value.',30,281,32);
    write('Future trims appear here once the owning step is filed.',30,344,30);
  }
  write(data.unknown.length?'Legacy stops use assumed defaults · '+data.unknown.join(', '):
    'Only filed edits are included. Unmade layers use defaults.',29,515,27,mint);
  write('EVENT to review earlier changes   ·   PAGE for source   ·   SCOPE for process',29,555,25,ivory);
  c.refresh();
}
