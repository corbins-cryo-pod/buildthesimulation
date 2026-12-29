// Executable schema. Descriptors contain data only and cross a structured-clone boundary.
export const version='1.2.0';
export const format='bts.atlas/1';
export function validate(s){
  const finite=Number.isFinite,positive=n=>finite(n)&&n>0;
  const check=(v,k)=>{if(!v)throw new TypeError('Invalid specimen · '+k)};
  const str=v=>typeof v==='string'&&v.trim().length>0;
  const vec=(v,n=3)=>Array.isArray(v)&&v.length===n&&v.every(finite);
  const fraction=x=>finite(x)&&x>=0&&x<=1;
  const keys=(a,k)=>{
    check(Array.isArray(a),k);
    const set=new Set();
    for(const o of a){check(str(o.id)&&!set.has(o.id),k+' id '+o.id);set.add(o.id)}
    return set;
  };
  check(s?.format===format&&s.units==='um','version or units');
  for(const key of ['id','revision','title','scope','origin'])check(str(s[key]),key);
  check(/^[a-z0-9_-]+$/i.test(s.id)&&s.axes?.length===3&&s.axes.every(str),'ID or axes');
  check(vec(s.pose?.translation)&&vec(s.pose.rotation),'pose');
  check(['width','length','thickness'].every(k=>positive(s.dimensions?.[k])),'dimensions');
  check(vec(s.limits,2)&&s.limits[0]>0&&s.limits[1]>s.limits[0]&&positive(s.lod?.detailBelowUm)&&positive(s.lod.coarseBelowPx),'lod');
  const provenance=keys(s.provenance,'evidence'),mats=keys(s.materials,'material'),parts=keys(s.parts,'parts');
  for(const v of s.provenance)check(str(v.source)&&str(v.status)&&str(v.note)&&(v.uncertainty===null||finite(v.uncertainty)),'evidence');
  for(const m of s.materials){
    const o=m.optical;
    check(provenance.has(m.evidence)&&str(m.name)&&vec(o?.rgb)&&o.rgb.every(fraction)&&[o.metal,o.roughness,o.transmission].every(fraction)&&['plain','thinFilm','etched','dielectric','porous'].includes(o.profile),'material '+m.id);
    if(o.linearRGB)check(vec(o.linearRGB)&&o.linearRGB.every(fraction),'linear color');
    check(finite(m.sem?.yield)&&m.sem.yield>=0&&[m.mechanics?.youngPa,m.electrical?.conductivitySm].every(x=>x===null||(finite(x)&&x>=0)),'properties');
  }
  const instances=new Map(),partById=new Map(),shapes=new Set(['prism','aperture','cylinder','grooved','mesh']);
  for(const p of s.parts){
    partById.set(p.id,p);
    const g=p.shape;
    check(str(p.name)&&shapes.has(g?.type)&&p.instances?.length&&p.layers?.length&&p.layers.every(id=>mats.has(id)),'part '+p.id);
    check(['top','wall','bottom'].every(f=>mats.has(p.faces?.[f]??p.faces?.all))&&Array.isArray(p.exposed)&&p.exposed.every(f=>['top','wall','bottom'].includes(f)),'mask '+p.id);
    for(const o of p.instances){
      check(str(o.id)&&!instances.has(o.id)&&vec(o.at)&&(!o.rotation||vec(o.rotation)),'transform or duplicate '+o.id);
      instances.set(o.id,p.id);
    }
    if(g.contour)check(g.type==='aperture'&&Array.isArray(g.contour)&&g.contour.every(p=>vec(p,2)&&Math.hypot(...p)>g.radius),'contour');
    if(g.segments!=null)check(Number.isInteger(g.segments)&&g.segments>=8&&g.segments<=512,'segments');
    if(g.type==='mesh'){
      if(g.faceCuts){
        const [a,b]=g.faceCuts;
        check(g.faceCuts.length===2&&[a,b].every(i=>Number.isInteger(i)&&i>=0&&i%3===0)&&a<=b&&b<=g.indices.length,'face cuts');
        const limits=[0,a,b,g.indices.length];
        for(const face of p.exposed){
          const i=['top','wall','bottom'].indexOf(face);
          check(limits[i]<limits[i+1],'empty exposure');
        }
      }
      for(const mesh of [g,g.detail,g.draft,g.fine].filter(Boolean)){
        const top=mesh.topEnd??mesh.indices?.length,wall=mesh.wallEnd??mesh.indices?.length;
        check([top,wall].every(v=>Number.isInteger(v)&&v%3===0)&&top>=0&&wall>=top&&wall<=mesh.indices.length,'mesh masks');
        check(mesh.xyz?.length%3===0&&mesh.xyz.every(finite)&&mesh.indices.length%3===0&&mesh.indices.every(i=>Number.isInteger(i)&&i>=0&&i*3<mesh.xyz.length),'mesh detail');
      }
      if(g.bounds)check(vec(g.bounds)&&g.bounds[0]>0&&g.bounds[1]<=g.bounds[2],'mesh bounds');
      check(g.xyz?.length>8&&g.xyz.length%3===0&&g.xyz.every(finite)&&g.indices?.length>2&&g.indices.length%3===0&&g.indices.every(x=>Number.isInteger(x)&&x>=0&&3*x<g.xyz.length),'mesh');
      if(g.topEnd!=null||g.wallEnd!=null)
        check([g.topEnd,g.wallEnd].every(n=>Number.isInteger(n)&&n%3===0)&&0<=g.topEnd&&g.topEnd<=g.wallEnd&&g.wallEnd<=g.indices.length,'mesh boundaries');
    }else if(g.type==='grooved'){
      check([g.size,g.relief,g.spacing,g.slotWidth,g.slotLength,g.radius,g.depth].every(positive)&&g.depth<g.relief&&g.slotLength<g.size&&Number.isInteger(g.grooves)&&g.grooves>0&&g.slotWidth+(g.grooves-1)*g.spacing<g.size,'relief');
    }else{
      check(positive(g.height),'height');
      if(g.type==='prism')check(g.xy?.length>=3&&g.xy.every(q=>vec(q,2)),'outline');
      else check(positive(g.radius)&&(g.type!=='aperture'||2*g.radius<Math.min(g.width,g.length)),'radius');
    }
  }
  for(const p of s.parts){
    const ids=new Set(Object.values(p.faces));
    if(s.materials.some(m=>ids.has(m.id)&&['thinFilm','etched'].includes(m.optical.profile)))
      check(p.surface?.type==='film'&&['edge','taper','limit','row','col','first','rows'].every(k=>positive(p.surface[k])),'film map');
  }
  check(!s.assembly||/^https:\/\//.test(s.assembly),'archive URL');
  check(parts.has(s.detailPart)&&Array.isArray(s.openings),'detail part');
  if(s.detailGroup){
    check(s.detailGroup.includes(s.detailPart)&&s.detailGroup.every(k=>parts.has(k)),'detail collection');
    for(const id of s.detailGroup)for(const site of s.sites){
      const matched=partById.get(id).instances.filter(o=>o.id===site.instance||o.siteId===site.id);
      check(matched.length===1,'registered detail');
    }
  }
  for(const a of s.openings)check(partById.get(a.part)?.shape.type==='aperture'&&typeof a.through==='boolean'&&(a.through?!a.floor:parts.has(a.floor)),'opening');
  keys(s.sites,'site');keys(s.terminals,'terminal');
  const c=s.circuit;
  check(c&&['recording','passive','stimulation','photovoltaic','bidirectional'].includes(c.kind)&&Number.isInteger(c.maxChannels)&&c.maxChannels>=0&&str(c.conditions)&&(c.impedanceOhm===null||finite(c.impedanceOhm)),'circuit');
  const terminals=new Map(s.terminals.map(t=>[t.id,t]));
  const externalReturn=t=>t.role==='return'&&t.external===true&&t.instance===null&&!t.instances&&c.returns.includes(t.id);
  for(const t of s.terminals)check((instances.has(t.instance)||externalReturn(t))&&['sense','drive','dual','reference','return'].includes(t.role)&&(t.channel===null||Number.isInteger(t.channel)&&t.channel>=0&&t.channel<c.maxChannels),'terminal '+t.id);
  for(const [k,role] of [['references','reference'],['returns','return']])check(Array.isArray(c[k])&&c[k].every(id=>terminals.get(id)?.role===role),k);
  const owners=new Map(),bundled=s.terminals.some(t=>t.instances);
  for(const t of s.terminals){
    if(externalReturn(t))continue;
    check(!t.instances||Array.isArray(t.instances)&&t.instances.includes(t.instance),'bundle '+t.id);
    for(const member of t.instances??[t.instance]){
      check(instances.has(member)&&(!bundled||!owners.has(member)),'terminal member '+member);
      owners.set(member,t.id);
    }
  }
  if(c.routing!==null){
    check(Array.isArray(c.routing),'routing');
    for(const bank of c.routing){
      const channels=new Set(),ids=new Set();
      for(const [id,ch] of bank){
        check(terminals.has(id)&&Number.isInteger(ch)&&ch>=0&&ch<c.maxChannels&&!channels.has(ch)&&!ids.has(id),'switch conflict');
        ids.add(id);channels.add(ch);
      }
    }
  }
  check(s.sites.length>0&&Number.isInteger(s.initial)&&s.sites[s.initial],'initial');
  s.sites.forEach((a,i)=>{
    check(a.index===i&&instances.get(a.instance)===a.part&&partById.get(a.part)?.exposed.includes(a.face)&&vec(a.center)&&
      (a.areaUm2===null||positive(a.areaUm2))&&(a.wetAreaUm2===null||positive(a.wetAreaUm2)),'site '+i);
    check(a.terminal===null||(bundled?owners.get(a.instance)===a.terminal:terminals.get(a.terminal)?.instance===a.instance),'site terminal '+i);
  });
  check(keys(s.fields,'field').size>0,'fields');
  for(const f of s.fields)check([f.pivotUm??0,f.dx??0,f.dy??0,f.focusRange??0].every(finite)&&/^[a-z0-9_-]+$/i.test(f.id)&&str(f.label)&&str(f.caption)&&vec(f.center,2)&&positive(f.span)&&positive(f.na)&&f.na<=1&&[f.roll,f.axis,f.semTilt,f.optTilt].every(finite)&&(!f.follow||['site','row'].includes(f.follow))&&(f.follow!=='row'||vec(f.range,2))&&(f.focus==null||finite(f.focus)),'field '+f.id);
  for(const f of s.fields)if(f.pivot!=null&&typeof f.pivot!=="boolean")check(vec(f.pivot)&&(!f.focusOffset||vec(f.focusOffset)),'stage pivot');
  if(s.detailParts){
    check(s.sites.every(t=>vec(t.rootUm))&&s.detailParts.includes(s.detailPart),'detail selection');
    for(const id of s.detailParts){
      const list=partById.get(id)?.instances;
      check(list?.length===s.sites.length&&list.every((o,i)=>o.siteIndex===i),'site detail');
    }
  }
  return s;
}
export function immutable(v){
  if(v&&typeof v==='object'&&!Object.isFrozen(v)){
    for(const x of Array.isArray(v)?v:Object.values(v))immutable(x);
    Object.freeze(v);
  }
  return v;
}
export function createRegistry(){
  const index=new Map();
  return {
    register(record,owned=false){
      const next=immutable(validate(owned?record:structuredClone(record)));
      if(index.has(next.id))throw Error('Duplicate specimen '+next.id);
      index.set(next.id,next);
      return next;
    },
    load(id){if(!index.has(id))throw Error('Unknown specimen '+id);return index.get(id)},
    release(id){index.delete(id)},
    list(){return [...index.values()]}
  };
}
export function labInputs(record){
  const {id,revision,axes,origin,pose,sites,terminals,circuit,materials,units,provenance}=validate(record);
  return structuredClone({id,revision,axes,origin,pose,units,sites,terminals,circuit,provenance,
    materials:materials.map(({id,electrical,mechanics})=>({id,electrical,mechanics}))});
}
export const toSiteMM=um=>um*1e-3;
export const fromMetres=m=>m*1e6;
