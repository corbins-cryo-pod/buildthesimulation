// Illustrative single-window Bernoulli model. Values are assumptions, not measurements.
export const commands = ['00','10','01','11'];
export const outcomes = commands.flatMap(ab => [ab+'0', ab+'1']);
export const keys = ['hit','spill','transfer','cross','side','background'];
export const presets = {
  spill:  [1, .2, 1, 0, 0, 0],
  cross:  [1, 0, 1, .2, 0, 0],
  shared: [1, 0, 1, 1, 0, 0],
  ideal:  [1, 0, 1, 0, 0, 0],
  off:    [1, 0, 0, 0, 0, 0],
  mixed:  [.96, .04, .92, .08, .03, .01]
};
export function settings(name) {
  if (!Object.hasOwn(presets,name)) throw new RangeError('Unknown preset');
  return Object.fromEntries(keys.map((k,i)=>[k,presets[name][i]]));
}

function bernoulli(bits, rates) {
  return rates.reduce((p,q,i)=>p*(bits[i]==='1'?q:1-q),1);
}
// A cell responds if at least one independent drive succeeds.
const either = (bg, own, other) => 1-(1-bg)*(1-own)*(1-other);
function pair(bits,own,other,bg=0) {
  return [0,1].map(i=>either(bg,Number(bits[i])*own,Number(bits[1-i])*other));
}

export function evaluate(p) {
  if (keys.some(k=>!Number.isFinite(p?.[k])||p[k]<0||p[k]>1)) throw new RangeError('Expected probabilities in [0,1]');
  return commands.map(command=>{
    const optical = pair(command,p.hit,p.spill);
    const direct = [...pair(command,p.hit,p.spill,p.background),p.background];
    const relayExact = bernoulli(command,optical);
    const directExact = bernoulli(command+'0',direct);
    const host = Object.fromEntries(outcomes.map(h=>[h,0]));
    const stages = {bothCorrect:0,relayOnlyCorrect:0,hostOnlyCorrect:0,bothWrong:0};
    const joint = [];
    for(const relay of commands) {
      const pr = bernoulli(relay,optical);
      const side = either(p.background,Number(relay[0])*p.side,Number(relay[1])*p.side);
      const rates = [...pair(relay,p.transfer,p.cross,p.background),side];
      for(const h of outcomes) {
        const probability = pr*bernoulli(h,rates);
        const correct = h===command+'0';
        const key = relay===command ? (correct?'bothCorrect':'relayOnlyCorrect')
          : (correct?'hostOnlyCorrect':'bothWrong');
        stages[key] += probability;
        host[h] += probability;
        joint.push({relay,host:h,probability});
      }
    }
    const sum = fn=>outcomes.reduce((s,h)=>s+(fn(h)?host[h]:0),0);
    const [a,b,c]=[0,1,2].map(i=>sum(h=>h[i]==='1'));
    return {command,optical,relayExact,directExact,hostExact:host[command+'0'],
      a,b,c,delta:sum(h=>h.startsWith('11'))-a*b,stages,host,joint};
  });
}

// Total variation distance bounds the difference in probability of any host event.
export function hostDistance(left,right) {
  return outcomes.reduce((s,h)=>s+Math.abs(left.host[h]-right.host[h]),0)/2;
}
