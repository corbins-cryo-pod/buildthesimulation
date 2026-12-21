import {plug} from '../pilot/electronics.js';
import {createWorkbench,signalBench} from '../pilot/interaction.js';
import {foundryIds} from './layout.js';
import * as model from './model.js';
import {design,item} from './design.js';
import {alignment} from './alignment.js';
import {machines} from './machines.js';
import {inspect} from './inspect.js';

function instruments(api,layer){
  // The scope time-base and I–V acquisition both have a sweep control.
  const ac={...api,control:(p,id,...args)=>api.control(p,'ac-'+id,...args)};
  const signal=signalBench(ac,layer,model.deviceLoad,true);
  const desk=design(api),process=machines(api),optics=alignment(api),test=inspect(api);
  return {
    item:id=>model.isPlug(id)?plug(id):item(id),
    ready:signal.ready,
    travel:id=>id==='lift'||id==='etch',
    hidden(s,id){
      const location=s.locations[id];
      const t=s.tools[location==='frame'?'02-01':location];
      return t&&!t.open;
    },
    gate(s,id){
      if(id.startsWith('run:'))return id.slice(4);
      if(id==='measure')return '05-02';
      if(id==='sweep')return '05-07';
      return null;
    },
    update(s,held,dt,xr,overlay){
      signal.update(s,held,dt,xr,overlay);
      const stations=api.stations;
      if(stations['01-01'].visible)desk(s,held,dt);
      if(stations['05-02'].visible||stations['05-07'].visible)test(s,held,dt);
      if(stations['02-01'].visible||stations['02-03'].visible)optics(s,held,dt);
      process(s,held,dt);
    }
  };
}
export function createFoundry(context){
  return createWorkbench(context,{...model,stationIds:foundryIds},instruments,'Phase II');
}
