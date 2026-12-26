// Snapshots retain their original units and denominator. Join on metric
// names within an experiment and keep an absent result distinct from zero.
export const identifier = row => row.id+'@'+row.recorded;
export function comparisonOptions(pins, current){
  const records=new Map();
  for(const r of [...current,...pins]){
    if(!records.has(r.id))records.set(r.id,new Map());
    records.get(r.id).set(identifier(r),r);
  }
  return pins.flatMap(pin=>{
    const others=[...records.get(pin.id).values()].filter(row=>identifier(row)!==identifier(pin));
    return others.length?[{pin,others}]:[];
  });
}

function display(v) {
  return v==null||v===''?'—':typeof v==='object'?JSON.stringify(v):String(v);
}
function join(a,b){
  return [...new Set([...a.keys(),...b.keys()])].map(label=>{
    const left=display(a.get(label)),right=display(b.get(label));
    return {label,left,right,changed:left!==right};
  });
}
export function compareRecords(ref,alt){
  if(ref.id!==alt.id)throw Error('Select two results from the same experiment.');
  const measurements = r=>new Map(r.metrics.map(m=>[m.label,m.value]));
  const settings = r=>new Map(Object.entries(r.settings||{}));
  return {
    metrics:join(measurements(ref),measurements(alt)),
    edits:join(settings(ref),settings(alt)).filter(row=>row.changed)
  };
}
