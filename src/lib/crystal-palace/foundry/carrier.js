// Passive, indexed adapter. The four socket lands share the physical tip
// coordinates of the Phase III fixture. Only the inserted device is magnified.
import * as T from 'three';
import {paint,joint} from '../culture/fixtures-geometry.js';
import {palette} from '../assembly/instruments.js';
import {origin,selected,located} from './device.js';

function unload(root){
  const owned=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh)owned.add(o);
    if(o.geometry)owned.add(o.geometry);
    for(const m of [o.material].flat())if(m){owned.add(m);if(m.map)owned.add(m.map);}
  });
  root.clear();
  for(const part of owned)part.dispose?.();
}
function fallback(packet){
  // On an offline restore the route module may not yet have arrived. Draw
  // only the registered map, with no invented layout for unmapped leads.
  const h=palette(0x124945,0xaf3930),group=new T.Group();
  const sites=packet.contacts.filter(located);
  if(sites.length){
    const x=sites.map(c=>c.xUm),y=sites.map(c=>c.yUm);
    const dx=Math.max(...x)-Math.min(...x),dy=Math.max(...y)-Math.min(...y);
    const k=Math.min(.1/Math.max(dx,1),.063/Math.max(dy,1));
    const x0=Math.min(...x)+dx/2,y0=Math.min(...y)+dy/2;
    for(const site of sites)h.disc(group,site.open?h.band:h.brass,(site.xUm-x0)*k,.001,
      (y0-site.yUm)*k,Math.min(.003,Math.max(.00055,k*Math.sqrt((site.areaUm2??0)/Math.PI))),.001);
  }
  h.flush();return group;
}
export function carrierBoard(h,pcb){
  h.box(pcb,paint('Solder mask',0x144b49),0,.0025,0,.142,.005,.118,.002);
  for(let i=0;i<4;i++){
    const x=(i-1.5)*.030;
    h.box(pcb,h.brass,x,.005125,-.050,.012,.00025,.012);
    h.box(pcb,h.brass,x,.00510,-.042,.002,.0002,.008);
  }
}
export function probeCarrier(makeSolid){
  const h=palette(0x124945,0xc29a50),group=joint(null,'Foundry probe carrier');
  const pcb=joint(group,'Etched PCB'),mount=joint(pcb,'Lead frame',0,.005,0);
  const article=joint(mount,'Indexed probe');
  carrierBoard(h,pcb);
  h.box(mount,h.black,0,.001,0,.114,.002,.079,.002);
  for(const x of [-.059,.059])h.box(mount,h.steel,x,.002,0,.004,.004,.081,.001);
  const ticket=joint(mount,'Probe serial plate',0,.0005,.049);
  let previous,stamp,hasModel=false;
  h.flush();
  return {group,update(s){
    const p=s.lab?.probe;
    if(!p)return;
    const packet=origin(s),now=[p.serial,p.channel,p.rev].join('/');
    let solid;
    if(!hasModel&&makeSolid)solid=makeSolid(p.key,packet);
    if(previous!==packet||solid){
      unload(article);
      solid??=makeSolid?.(p.key,packet);
      hasModel=!!solid;
      const object=solid||fallback(packet);
      const bounds=new T.Box3().setFromObject(object);
      article.add(object);
      if(!bounds.isEmpty()){
        const size=bounds.getSize(new T.Vector3()),mid=bounds.getCenter(new T.Vector3());
        const scale=Math.min(.106/size.x,.072/size.z,.018/size.y);
        article.scale.setScalar(scale);
        article.position.set(-mid.x*scale,.0025-bounds.min.y*scale,-mid.z*scale);
      }
      previous=packet;
    }
    if(stamp!==now){
      unload(ticket);
      const q=selected(s),m=palette(0x124945,0xc29a50);
      m.text(ticket,p.serial+'  /  '+p.channel+'  R'+p.rev+(q.open?'  OPEN':''),0,0,0,.113,.013,
        -Math.PI/2,q.open?'#952e20':'#122533','#fff4c2');
      m.flush();stamp=now;
    }
  }};
}
