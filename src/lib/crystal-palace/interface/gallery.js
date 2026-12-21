// The blue and gold cartridges contain authored, dimensionless animation
// frames. They are independent of the culture inventory, clock and models.
export const ids=['16-12','16-07','16-08','07-08','07-09','07-10','07-12','07-15'];
export const viewers=ids.slice(1);
export const items={
  'gal-blue':['Blue · tape A','gal-rack-a'],
  'gal-gold':['Gold · tape B','gal-rack-b'],
  'gal-blank':['Blank · no media','gal-rack-x']
};
export const leads=[],jacks=[];
export const tag=id=>id==='gal-blue'?'A':id==='gal-gold'?'B':'X';
export const dock=id=>'gal-in-'+id;
const archive=ids[0];
export const title={
  '16-07':'DRIFT','16-08':'STROKE','07-08':'ROTOR','07-09':'PULSE',
  '07-10':'EVENTS','07-12':'CURVE','07-15':'ORBIT'
};
const tapes={
  // Each frame is one pair of coordinates on a 0–99 artwork grid. The
  // reader never derives new data from handle travel or elapsed wall time.
  A:{
    '16-07':[[95,18],[77,33],[64,44],[53,51],[46,55],[40,60],[35,63],[32,64],[30,66],[27,67],[26,68],[25,68]],
    '16-08':[[2,4],[15,9],[35,21],[56,38],[70,59],[76,72],[74,77],[93,97],[80,64],[54,38],[21,12],[3,3]],
    '07-08':[[0,6],[5,14],[11,38],[18,59],[26,76],[34,91],[46,95],[58,81],[70,56],[78,32],[83,12],[87,4]],
    '07-09':[[48,51],[48,51],[48,51],[95,67],[87,79],[20,67],[35,39],[46,34],[49,47],[48,54],[48,51],[48,51]],
    '07-10':[[15,24],[25,28],[29,22],[22,18],[15,33],[32,28],[61,74],[75,81],[66,63],[71,69],[62,58],[91,22]],
    '07-12':[[8,9],[8,10],[9,10],[13,11],[25,12],[48,17],[73,26],[83,43],[87,61],[89,68],[89,72],[90,74]],
    '07-15':[[92,50],[87,66],[71,77],[50,81],[29,77],[13,66],[8,50],[13,34],[29,23],[50,19],[71,23],[87,34]]
  },
  B:{
    '16-07':[[86,5],[83,16],[76,22],[71,27],[64,30],[60,33],[58,35],[56,36],[55,37],[54,38],[53,39],[52,40]],
    '16-08':[[2,2],[7,22],[18,33],[29,42],[38,56],[42,74],[47,79],[47,86],[44,91],[29,65],[16,35],[4,9]],
    '07-08':[[0,2],[4,7],[10,23],[14,30],[29,65],[51,70],[58,43],[61,12],[61,6],[61,4],[61,3],[61,1]],
    '07-09':[[48,51],[48,51],[16,46],[30,35],[73,37],[50,52],[48,52],[81,66],[58,71],[31,61],[46,54],[48,51]],
    '07-10':[[10,87],[13,76],[26,62],[25,79],[43,50],[45,60],[50,43],[60,37],[73,29],[74,21],[78,38],[87,14]],
    '07-12':[[10,88],[12,86],[10,80],[12,59],[12,35],[15,20],[24,15],[44,12],[62,10],[77,9],[82,10],[84,9]],
    '07-15':[[94,49],[89,32],[73,20],[51,15],[38,38],[30,46],[22,50],[30,58],[39,67],[52,88],[75,83],[89,70]]
  }
};
for(const edition of Object.values(tapes))for(const series of Object.values(edition)){
  series.forEach(Object.freeze);
  Object.freeze(series);
}
export const frames=12;
export function initial(){
  return {open:true,index:0,running:{},memory:{},
    decks:Object.fromEntries(viewers.map(id=>[id,{closed:false,frame:0}]))};
}
export function cartridge(s,id,held=[]){
  return Object.keys(items).find(key=>s.locations[key]===dock(id)&&!held.includes(key));
}
export function read(s,id,held=[]){
  const g=s.lab.gallery,key=cartridge(s,id,held),deck=g.decks[id];
  if(!key||!deck?.closed)return null;
  const edition=tag(key),track=tapes[edition]?.[id];
  if(!track)return null;
  const cycle=g.running[id];
  const frame=cycle?Math.min(frames-1,Math.floor(cycle.progress*frames)):deck.frame;
  const [x,y]=track[frame];
  return {key,edition,track,frame,x,y,playing:!!cycle};
}
const pass=message=>({ok:true,message}),fail=message=>({ok:false,message});
export function access(s,key,slot,held=[],leaving=false){
  if(!Object.hasOwn(items,key))return fail('Use an archive tape');
  const g=s.lab.gallery;
  if(slot===items[key][1])return g.open?pass('Archive slot'):fail('Open the archive drawer');
  const id=viewers.find(k=>dock(k)===slot);
  if(!id)return fail('Use the marked archive slot');
  if(g.decks[id].closed||g.running[id])return fail('Release the tape latch');
  if(!leaving&&tag(key)==='X')return fail('Blank · no replay recorded');
  return pass('Tape seated · latch the reader');
}
export function placed(s,key,from,to){
  for(const id of viewers){
    if(dock(id)===from||dock(id)===to)s.lab.gallery.decks[id].frame=0;
  }
}
const wrap=(n,v)=>((n%v)+v)%v;
export function operate(s,control,dir=1,held=[]){
  const parts=control.split(':'),[domain,id,op]=parts;
  if(domain!=='gallery'||!ids.includes(id)||parts.length!==3||![-1,1].includes(dir))return fail('Unknown reader control');
  const g=s.lab.gallery,deck=g.decks[id];
  if(id===archive){
    if(op==='tray'){
      if(held.some(k=>Object.hasOwn(items,k)&&s.locations[k]===items[k][1]))return fail('Return or dock the held tape first');
      g.open=!g.open;return pass(g.open?'Drawer extended':'Archive closed');
    }
    if(op==='index'){
      g.index=wrap(g.index+dir,viewers.length);
      return pass('Recall · '+title[viewers[g.index]]);
    }
    return fail('Unknown archive control');
  }
  const key=cartridge(s,id,held);
  if(!key||tag(key)==='X')return fail('Seat a recorded tape from 16-12');
  if(g.running[id]){
    if(op!=='play')return fail('Stop replay before adjusting the reader');
    delete g.running[id];deck.frame=0;
    return pass('Stopped · tape rewound');
  }
  if(op==='latch'){
    deck.closed=!deck.closed;
    return pass(deck.closed?'Tape locked · play or turn FRAME':'Tape unlocked');
  }
  if(!deck.closed)return fail('Latch the tape first');
  if(op==='frame'||op==='head'){
    deck.frame=wrap(deck.frame+dir,frames);
    return pass('Frame '+(deck.frame+1)+' / '+frames);
  }
  if(op==='play'){
    deck.frame=0;
    g.running[id]={duration:3,progress:0};
    return pass('Synthetic replay · '+title[id]);
  }
  if(op==='mark'){
    const {edition,frame,x,y}=read(s,id,held);
    const reading={kind:'synthetic replay',station:id,tape:edition,frame:frame+1,x,y};
    (g.memory[id]??={})[edition]=reading;
    return {...pass('Bookmark · tape '+edition+' · frame '+reading.frame),reading};
  }
  return fail('Unknown viewer control');
}
export function complete(s,id){
  const g=s.lab.gallery;
  if(g.running[id]&&viewers.includes(id))g.decks[id].frame=frames-1;
}
export function hint(s,id,held=[]){
  const g=s.lab.gallery;
  if(id===archive)return g.open?'Take tape A or B to any viewer':'Pull the archive drawer';
  if(g.running[id])return 'Playing demo · tap again to rewind';
  if(!cartridge(s,id,held))return 'Seat tape A or B from archive 16-12';
  if(!g.decks[id].closed)return 'Pull latch to engage reader';
  return 'Play, select a frame, mark, then unlatch';
}
