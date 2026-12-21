import * as assembly from '../assembly/state.js';
import {assemblyIds} from '../assembly/layout.js';
import {die,item as part} from '../assembly/die.js';
import {bonders} from '../assembly/bonders.js';
import {enclosure} from '../assembly/enclosure.js';
import {instruments as meters,probe} from '../assembly/instruments.js';
import {cell} from '../assembly/cell.js';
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
  let extra,electrical,packaging=false;
  return {
    // Keep extra meshes, textures and cables off the Phase II startup path.
    visit(s){
      packaging=assembly.onRoute(s.route);
      if(!packaging)return false;
      if(!s.assembly)assembly.initAssembly(s);
      if(extra)return false;
      electrical=meters(api);
      extra=[die(api),bonders(api),enclosure(api),electrical,cell(api)];
      return true;
    },
    enabled:id=>packaging?assemblyIds.includes(id):foundryIds.includes(id),
    item(id){
      if(Object.hasOwn(assembly.names,id))return extra?(assembly.isLead(id)?probe(id):part(id)):null;
      return model.isPlug(id)?plug(id):item(id);
    },
    ready(items){if(extra)electrical.ready(items);else signal.ready(items);},
    travel:id=>id==='lift'||id==='etch'||assembly.onRoute(id),
    reset(s){
      if(packaging){model.restartAssembly(s);return s;}
      const fresh=model.createBench();
      return extra?assembly.initAssembly(fresh):fresh;
    },
    tether:id=>assembly.isLead(id)?id==='scopeProbe'?'09-04':'09-03':'16-13',
    consumed:assembly.consumed,
    hidden(s,id){
      if(assembly.consumed(s,id))return true;
      const location=s.locations[id];
      const t=s.tools[location==='frame'?'02-01':location];
      return t&&!t.open;
    },
    gate(s,id){
      if(['cell:down','bench:09-01:key','bench:09-12:key'].includes(id))return '09-12';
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
      if(packaging)for(const update of extra)update(s,held,dt);
      else process(s,held,dt);
    }
  };
}
export function createFoundry(context){
  return createWorkbench(context,{...model,
    names:{...model.names,...assembly.names},
    isPlug:id=>model.isPlug(id)||assembly.isLead(id),
    isJack:id=>model.isJack(id)||assembly.isJack(id),
    stationIds:[...new Set([...foundryIds,...assemblyIds])],
    shortcuts:[['Design','lift'],['Etch','etch'],['Package','package'],['Bonds','bond'],['Test','bench']]
  },instruments,'Phase II');
}
