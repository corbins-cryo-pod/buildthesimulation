import {retainRun} from '../instrument-history.js';
import {probeItem} from './device.js';
import {probeCarrier} from './carrier.js';
import * as durability from '../reliability/durability-scene.js';
import * as materials from '../reliability/materials-scene.js';
import * as register from '../reliability/register-scene.js';
import * as sensory from '../reliability/sensory-scene.js';
import * as assembly from '../assembly/state.js';
import {assemblyIds} from '../assembly/layout.js';
import {die,item as part} from '../assembly/die.js';
import {bonders} from '../assembly/bonders.js';
import {enclosure} from '../assembly/enclosure.js';
import {instruments as meters,probe} from '../assembly/instruments.js';
import {cell} from '../assembly/cell.js';
import * as lab from '../interface/state.js';
import * as micro from '../imaging/micro-scene.js';
import * as optics from '../imaging/optics-scene.js';
import * as volume from '../imaging/volume-scene.js';
import * as archive from '../imaging/archive-scene.js';
import {imagingGroup,isSpecimen} from '../imaging/session.js';
import {item as carrier} from '../imaging/carriers.js';
import * as record from '../interface/record-scene.js';
import * as stage from '../interface/stage-scene.js';
import * as print from '../interface/print-scene.js';
import * as service from '../interface/service-scene.js';
import * as gallery from '../interface/gallery-scene.js';
import {plug} from '../pilot/electronics.js';
import {createWorkbench,signalBench} from '../pilot/interaction.js';
import {foundryIds} from './layout.js';
import * as model from './model.js';
import {design,item} from './design.js';
import {alignment} from './alignment.js';
import {machines} from './machines.js';
import {inspect} from './inspect.js';

const scenes={record,stage,print,service,gallery,micro,optics,volume,archive,durability,materials,register,sensory};
const tether={record:'10-09',print:'06-07',service:'16-14'};
const interfaceIds=Object.values(lab.domains).flatMap(d=>d.ids);

function instruments(api,layer,film,makeSolid,nativeWedge){
  // Construct each group only on its first visit. In particular a direct
  // entry to the array reader needs neither the foundry nor the packaging line.
  const drawers=new Map(),pending=[];
  const stations=api.stations;
  let group,packaging,selected,desk,process,optics,test,signal,electrical,extra;
  return {
    visit(s,stop,mapped){
      group=lab.key(s.route);
      packaging=assembly.onRoute(s.route);
      selected=mapped?.installedWedgeOnly&&stop?.station==='08-02'?['08-02']:group?lab.domains[group].ids:packaging?assemblyIds:foundryIds;
      const prepare=task=>{if(task.ready)pending.push(items=>task.ready(items));return task;};
      if(group){
        lab.initLab(s);
        const witness=film?.();
        if(witness!==undefined)lab.importFilm(s,lab.filmSnapshot(witness));
        if(!drawers.has(group))drawers.set(group,prepare(scenes[group].build(api)));
      }else{
        desk??=design(api);
        if(packaging){
          if(!s.assembly)assembly.initAssembly(s);
          if(!extra){
            extra=[die(api),bonders(api,{nativeWedge:!!nativeWedge}),enclosure(api),cell(api)];
            if(nativeWedge){
              // The carrier is conserved by the existing bench ledger. The
              // native rig renders only its true modeled die metal; the 50×
              // teaching carrier is hidden when seated, never duplicated.
              const root=api.stations['08-02'];
              api.slot(root,'08-02','Metric dry carrier holder',0,.155,.164);
              api.itemProxy(root,'pkg','Lift actual carrier from dry holder',0,.155,.164,.115,.035,.112,
                s=>s.locations.pkg==='08-02');
            }
          }
        }else if(!signal){
          const ac={...api,control:(p,id,...args)=>api.control(p,'ac-'+id,...args)};
          signal=prepare(signalBench(ac,layer,model.deviceLoad,true));
          process=machines(api);optics=alignment(api);test=inspect(api);
        }
      }
      if(packaging||group==='record')electrical??=prepare(meters(api));
      return true;
    },
    enabled:id=>selected.includes(id)||(group==='record'&&id==='09-03'),
    item(id){
      if(id===probeItem)return probeCarrier(makeSolid);
      const name=lab.owner(id);
      if(name==='imaging')return imagingGroup(group)?carrier(id):null;
      // A saved part may be on an imaging stage on the first visit, before
      // its original fabrication or recording station has been constructed.
      if((imagingGroup(group)&&isSpecimen(id))||
          (lab.reliabilityGroup(group)&&(id==='board'||id==='rec-ref'||id==='dur-ref'))){
        if(name)return scenes[name].item(id);
        return Object.hasOwn(assembly.names,id)?part(id):item(id);
      }
      if(name)return drawers.has(name)?scenes[name].item(id):null;
      if(assembly.isLead(id))return electrical?probe(id):null;
      if(Object.hasOwn(assembly.names,id))return extra||id==='board'&&drawers.has('record')?part(id):null;
      if(model.isPlug(id))return signal?plug(id):null;
      return desk?item(id):null;
    },
    ready(items){for(const ready of pending.splice(0))ready(items);},
    travel:id=>id==='lift'||id==='etch'||assembly.onRoute(id)||lab.onRoute(id),
    reset(s){
      if(lab.reliabilityGroup(group)){lab.resetReliability(s);return s;}
      if(imagingGroup(group)){lab.resetImaging(s);return s;}
      if(group){lab.resetLab(s);return s;}
      if(packaging){model.restartAssembly(s);return s;}
      const fresh=model.createBench();
      if(drawers.size)return lab.initLab(fresh);
      return extra?assembly.initAssembly(fresh):fresh;
    },
    tether:id=>tether[lab.owner(id)]??(assembly.isLead(id)?id==='scopeProbe'?'09-04':'09-03':'16-13'),
    consumed:(s,id)=>assembly.consumed(s,id)||lab.consumed(s,id),
    hideSeated(s,id){return !!nativeWedge&&packaging&&id==='pkg'&&s.locations.pkg==='08-02';},
    hidden(s,id){
      if(assembly.consumed(s,id)||lab.consumed(s,id))return true;
      const location=s.locations[id];
      const t=s.tools[location==='frame'?'02-01':location];
      return t&&!t.open;
    },
    gate(s,id){
      // A lever moves its own clamp during the grip. Only a new reading
      // waits for mechanical settling. Release and abort must still work.
      const [domain,station,action]=id.split(':');
      if(lab.reliabilityGroup(domain)&&(action==='run'||action==='save')&&
          !s.lab[domain].running[station])return 'img-'+station;
      if(/^(volume|micro):[0-9-]+:scan$/.test(id))return 'img-'+id.split(':')[1];
      if(/^archive:[0-9-]+:(write|solve|mark)$/.test(id))return 'data-'+id.split(':')[1];
      if(id==='record:10-10:take')return 'rec-dock';
      if(id==='service:16-10:read')return 'svc-cage';
      if(id==='print:06-12:store')return 'pr-06-12';
      if(['cell:down','bench:09-01:key','bench:09-12:key'].includes(id))return '09-12';
      if(/^print:06-(0[1-6]|11):run$/.test(id))return 'pr-'+id.split(':')[1];
      if(id.startsWith('run:'))return id.slice(4);
      if(id==='measure')return '05-02';
      if(id==='sweep')return '05-07';
      return null;
    },
    update(s,held,dt,xr,overlay){
      signal?.update(s,held,dt,xr,overlay);
      if(packaging||group==='record')electrical(s,held,dt);
      if(group){drawers.get(group)(s,held,dt);return;}
      if(stations['01-01'].visible)desk(s,held,dt);
      if(packaging){for(const update of extra)update(s,held,dt);return;}
      if(stations['05-02'].visible||stations['05-07'].visible)test(s,held,dt);
      if(stations['02-01'].visible||stations['02-03'].visible)optics(s,held,dt);
      process(s,held,dt);
    }
  };
}
export function createFoundry(context){
  // The explicit legacy comparator is a distinct, labeled training run. It
  // cannot overwrite the carried package or the shared signal-rack state.
  const legacy=!!context.legacyComparator;
  const session=legacy?{...context,nativeWedge:null,rack:null,
    archiveRun:(raw,route,ids)=>(context.archiveRun??retainRun)(raw,'legacy-wedge-comparator:'+route,ids)}:context;
  return createWorkbench(session,{...model,...(legacy?{pilotKey:'palace.foundry.wedge-legacy.1'}:{}),
    names:{...model.names,...assembly.names,...lab.names},
    isPlug:id=>model.isPlug(id)||assembly.isLead(id)||lab.isLead(id),
    isJack:id=>model.isJack(id)||assembly.isJack(id)||lab.isJack(id),
    stationIds:[...new Set([...foundryIds,...assemblyIds,...interfaceIds])]
  },(api,layer)=>instruments(api,layer,session.film,session.probeSolid,session.nativeWedge),legacy?'Legacy wedge teaching comparator':'Phase II');
}
