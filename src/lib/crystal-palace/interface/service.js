// Dry, magnified service witnesses. Mass is integral in mg. Ledger units
// represent credits on a removable card, not fluid or a physical process.
export const ids=['16-15','16-03','16-06','16-14','16-04','16-05','16-09','16-10'];
export const items={
  'svc-tray':['Carrier A','svc-file-a'],
  'svc-puck':['Puck B','svc-file-b'],
  'svc-ref':['10 g standard','svc-cradle'],
  'svc-card':['Lot 27','svc-wallet'],
  'svc-link':['Service jumper','svc-bus']
};
export const leads=['svc-link'];
export const jacks=['svc-bus','svc-park'];
const tray='svc-tray',puck='svc-puck',ref='svc-ref',card='svc-card',link='svc-link';
const pairs=['svc-file-a','svc-file-b'];
const lineBusy=s=>s.lab.print?.running?.['06-08'];
const targets={
  'svc-file-a':[tray,puck],'svc-file-b':[tray,puck],
  'svc-gauge':[tray,puck],
  'svc-pan':[tray,puck,card],'svc-check':[ref],'svc-cradle':[ref],
  'svc-bus':[link],'svc-park':[link],
  'svc-wallet':[card],'svc-scan':[card],
  'svc-rail':[tray],'svc-disc':[puck],'svc-cage':[tray,puck]
};
const mg={[tray]:12345,[puck]:95000,[ref]:10000,[card]:3750};
export const grams=n=>(n/1000).toFixed(3)+' g';
const ok=(message,reading)=>reading?{ok:true,message,reading}:{ok:true,message};
const no=message=>({ok:false,message});

export function initial(){
  return {drawer:true,lamp:true,gap:120,fit:null,tare:0,weight:null,master:true,credits:0,bank:16,lot:27,
    shuttle:false,checked:false,power:2,heat:0,down:false,report:null,running:{}};
}
export function at(s,slot,held=[]){
  return targets[slot]?.find(id=>s.locations[id]===slot&&!held.includes(id));
}
export function supply(s,held=[]){
  return s.lab.service.master&&s.locations[link]==='svc-bus'&&!held.includes(link);
}
export function access(s,id,slot,held=[],leaving=false){
  const d=s.lab.service;
  if(!targets[slot]?.includes?.(id))return no('Use the matching service fixture');
  if(pairs.includes(slot)&&!d.drawer)return no('Pull out the archive drawer');
  if(slot==='svc-gauge'&&d.gap<120)return no('Retract the gauge to 120 mm');
  if(slot==='svc-rail'&&d.shuttle)return no('Pull the gauge slide forward');
  if(slot==='svc-disc'&&d.running['16-09'])return no('Stop the rotary witness first');
  if(slot==='svc-cage'&&d.down)return no('Raise the cage first');
  if(leaving&&id===link&&lineBusy(s))return no('Line in use at 06-08');
  if(leaving&&id===link&&d.running['16-10'])return no('Interrupt the scan with the line switch');
  return ok(leaving?'Released':items[id][0]+' seated');
}
export function placed(s,id,from,to){
  const d=s.lab.service;
  if(id===link)s.lab.links.service=supply(s);
  if(from==='svc-rail'||to==='svc-rail')d.checked=false;
  if(from==='svc-gauge'||to==='svc-gauge')d.fit=null;
}
export function balance(s,held=[]){
  const a=at(s,'svc-pan',held),b=at(s,'svc-check',held);
  const gross=(mg[a]??0)+(mg[b]??0);
  return {gross,net:gross-s.lab.service.tare,over:gross>100000,carrier:a??null,standard:!!b};
}
export const span=id=>id===tray?108:id===puck?84:0;
const pending=(s,slots,held)=>held.some(id=>slots.includes(s.locations[id]));
const limit=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// Lumped thermal response in normalized display units. Freeze the initial
// condition and drive so a partially completed sweep can be replayed.
export function energy(d){
  const q=d.running['16-09'];
  return q?d.heat+(q.drive-d.heat)*(-Math.expm1(-2*q.progress)):d.heat;
}
export function complete(s,id){
  const d=s.lab.service;
  if(!d.running[id])return;
  if(id==='16-09'){
    d.heat=energy(d);
    return {part:puck,power:d.power,energy:d.heat};
  }
  if(id==='16-10'){
    const part=at(s,'svc-cage');
    d.report={part,state:'Complete',clearance:(118-span(part))/2};
    return {...d.report};
  }
}

export function operate(s,control,dir=1,held=[]){
  const d=s.lab.service,job=d.running['16-10'];
  switch(control){
    case 'service:16-15:drawer':
      if(pending(s,pairs,held))return no('Reseat or transfer the held part first');
      d.drawer=!d.drawer;
      return ok(d.drawer?'Drawer extended':'Drawer latched');
    case 'service:16-15:lamp':
      d.lamp=!d.lamp;return ok(d.lamp?'Task light on':'Task light off');
    case 'service:16-03:jaw':{
      if(pending(s,['svc-gauge'],held))return no('Reseat or transfer the part first');
      const min=span(at(s,'svc-gauge'))||80;
      const next=limit(d.gap-2*dir,min,120);
      if(next===d.gap)return no(next===min?'Jaw at stop':'Jaw clear');
      d.gap=next;return ok('Opening · '+next+' mm');
    }
    case 'service:16-03:open':
      d.gap=120;return ok('Jaw released');
    case 'service:16-03:mark':{
      const part=at(s,'svc-gauge',held);
      if(!part)return no('Seat carrier A or puck B');
      if(d.gap!==span(part))return no('Advance the jaw to contact');
      d.fit={part,width:d.gap};
      return ok('Measured · '+d.gap+' mm',{...d.fit});
    }
    case 'service:16-06:tare':
    case 'service:16-06:log':{
      const q=balance(s,held);
      if(q.over)return no('Over range · remove a load');
      if(control.endsWith(':tare')){
        d.tare=q.gross;return ok('Tare · '+grams(d.tare));
      }
      d.weight={...q,tare:d.tare};
      return ok('Recorded · '+grams(q.net),{...d.weight});
    }
    case 'service:16-06:clear':
      d.tare=0;return ok('Gross display');
    case 'service:16-14:switch':
      if(lineBusy(s))return no('Line in use at 06-08');
      d.master=!d.master;s.lab.links.service=supply(s);
      if(job&&!d.master){
        delete d.running['16-10'];
        d.report={part:at(s,'svc-cage'),state:'Interrupted',clearance:null};
        return ok('Line off · scan interrupted',{...d.report});
      }
      return ok(!d.master?'Line isolated':supply(s,held)?'Service online':'Connect the jumper');
    case 'service:16-04:token':
    case 'service:16-04:refund':{
      if(!supply(s,held))return no('Restore service at 16-14');
      if(!at(s,'svc-scan',held))return no('Seat lot card 27');
      const step=control.endsWith(':token')?1:-1;
      if(d.credits+step<0||d.credits+step>8)return no('Card at limit');
      d.credits+=step;d.bank-=step;
      return ok('Lot 27 · '+d.credits+' credits',{lot:d.lot,card:d.credits,bank:d.bank});
    }
    case 'service:16-05:slide':
      if(pending(s,['svc-rail'],held))return no('Clear the slide first');
      d.shuttle=!d.shuttle;
      if(d.shuttle&&at(s,'svc-rail',held)){
        d.checked=true;return ok('Fit confirmed · carrier A',{part:tray,width:span(tray),aperture:118});
      }
      return ok(d.shuttle?'Empty slide':'Gauge open');
    case 'service:16-09:level':
      if(d.running['16-09'])return no('Stop the witness first');
      d.power=(d.power+dir+5)%5;return ok(d.power?'Drive '+d.power:'Recovery');
    case 'service:16-09:start':
      if(!at(s,'svc-disc',held))return no('Seat puck B');
      if(d.running['16-09'])return no('Witness turning');
      d.running['16-09']={progress:0,duration:3,drive:d.power/4};
      return ok(d.power?'Rotary sweep':'Passive recovery');
    case 'service:16-09:stop':
      if(!d.running['16-09'])return no('Already stopped');
      // A cancelled measurement preserves the last completed checkpoint.
      delete d.running['16-09'];return ok('Cancelled · last reading retained');
    case 'service:16-10:cage':
      if(job)return no('Stop the scan before lifting');
      if(pending(s,['svc-cage'],held))return no('Clear the receiver first');
      d.down=!d.down;return ok(d.down?'Cage lowered':'Cage raised');
    case 'service:16-10:read':
      if(!supply(s,held))return no('Restore service at 16-14');
      if(!d.down||!at(s,'svc-cage',held))return no('Seat a part and lower the cage');
      if(job)return no('Scan in progress');
      d.running['16-10']={progress:0,duration:2.6};
      return ok('Checking dry clearance');
    case 'service:16-10:stop':
      if(!job)return no('Scanner idle');
      delete d.running['16-10'];
      d.report={part:at(s,'svc-cage'),state:'Interrupted',clearance:null};
      return ok('Scan interrupted',{...d.report});
    default:return no('Unknown service control');
  }
}

export function hint(s,id,held=[]){
  const d=s.lab.service;
  switch(id){
    case '16-15':
      if(!d.drawer)return 'Pull open the archive drawer';
      if(!pairs.some(k=>at(s,k,held)))return 'Return a carrier to either file';
      return 'Take A to gauge or B to turntable';
    case '16-03':{
      const part=at(s,'svc-gauge',held);
      if(!part)return d.gap<120?'Release jaw to fit a carrier':'Seat A or B · turn to contact';
      if(d.fit)return d.gap<120?'Release jaw to transfer part':'Carry to balance or clearance cage';
      return span(part)===d.gap?'Contact · press MARK':'Turn to contact · mark width';
    }
    case '16-06':{
      const q=balance(s,held);
      if(q.over)return 'Over range · remove a load';
      if(q.standard)return 'Press LOG to save the net reading';
      if(d.tare)return 'Move the 10 g weight onto CHECK';
      return q.carrier?'Tare the load or log gross weight':'Seat carrier A · tare the balance';
    }
    case '16-14':return supply(s,held)?'Isolate line or park the jumper':'Seat jumper on BUS · switch on';
    case '16-04':return !supply(s,held)?'Restore service at 16-14':'Insert lot card · issue or return credit';
    case '16-05':return d.shuttle?'Withdraw slide to release carrier':'Load A · move slide to check fit';
    case '16-09':
      if(d.running[id])return 'Sweep in progress · STOP to discard';
      return at(s,'svc-disc',held)?'Set drive · sweep or recover at 0':'Bring puck B from archive';
    case '16-10':
      if(!supply(s,held))return 'Restore service at 16-14';
      if(d.running[id])return 'Scanning · STOP to interrupt';
      if(d.down&&!at(s,'svc-cage',held))return 'Raise the cage to seat a carrier';
      return d.down?'Scan lateral clearance · raise to unload':'Seat A or B and lower cage';
  }
}
