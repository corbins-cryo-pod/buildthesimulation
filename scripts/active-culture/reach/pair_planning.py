"""Synthetic accuracy, spillover and shared-error controls for PAIR_01.

Evaluate the proposed decision rule at fixed candidate sample sizes. No
neuron model or measured observations enter this planning calculation.
"""
from pathlib import Path
import json
import numpy as np
from scipy.stats import beta

REPETITIONS = 10000
SEED = 6751503
SIZES = (512,1024,2048,4096)
SCENARIOS = ('independent_02','independent_05','shared_10','spill_12','bystander_10')
TARGETS = [(0,0),(1,0),(0,1),(1,1)]
OUTCOMES = np.array([(a,b,c) for a in (0,1) for b in (0,1) for c in (0,1)])

def probability(scenario, target):
    # Flip the requested bit with a known probability in a constructed pair.
    a,b,c = OUTCOMES.T
    x,y = target
    err = .05 if scenario=='independent_05' else .02
    pc = .10 if scenario=='bystander_10' else .01
    pa,pb = err,err
    if scenario=='spill_12' and x and not y:
        pb += .12
    if scenario=='shared_10':
        joint = .90*((a==x)&(b==y)) + .10*((a!=x)&(b!=y))
    else:
        joint = np.where(a!=x,pa,1-pa)*np.where(b!=y,pb,1-pb)
    return joint*np.where(c,pc,1-pc)

def evaluate(counts,n):
    # The board uses exact binomial intervals simultaneously over four
    # commands times eight quantities. Intervals are extended by 1e-10
    # on non-edge counts, matching the on-page numerical guard.
    k = np.arange(1,n)
    hi = np.r_[1-(.025/32)**(1/n),np.minimum(1,beta.isf(.025/32,k+1,n-k)+1e-10),1.]
    lo = 1-hi[::-1]
    m = len(counts)
    within,miss = np.ones(m,bool),np.zeros(m,bool)
    def check(low,high,left,right):
        within[:] &= (low >= left)&(high <= right)
        miss[:] |= (low > right)|(high < left)
    a,b,c = OUTCOMES.T
    marginals = []
    for j,(x,y) in enumerate(TARGETS):
        part = counts[:,j,:]
        right = part[:,(a==x)&(b==y)&(c==0)].sum(1)
        check(lo[right],hi[right],.80,1.)
        other = part@c
        check(lo[other],hi[other],0.,.05)
        n00,n01,n10,n11=part.reshape(m,4,2).sum(2).T
        check(lo[n00]*lo[n11]-hi[n10]*hi[n01],
              hi[n00]*hi[n11]-lo[n10]*lo[n01],-.05,.05)
        marginals.append([part@a,part@b])
    for i,j,r in [(0,1,1),(2,3,1),(0,2,0),(1,3,0)]:
        x,y=marginals[i][r],marginals[j][r]
        check(lo[y]-hi[x],hi[y]-lo[x],-.05,.05)
    assert not (within&miss).any()
    return np.where(within,'within',np.where(miss,'miss','uncertain'))

def main():
    rng=np.random.default_rng(SEED)
    out=dict(seed=SEED,repetitions=REPETITIONS,sizes={})
    for n in SIZES:
        result={}
        for s in SCENARIOS:
            hist=np.stack([rng.multinomial(n,probability(s,t),size=REPETITIONS) for t in TARGETS],axis=1)
            status=evaluate(hist,n)
            result[s]={k:int((status==k).sum()) for k in ['within','miss','uncertain']}
            print(n,s,*result[s].values())
        out['sizes'][n]=result
    Path('scripts/active-culture/reach/pair-planning.json').write_text(json.dumps(out,indent=2)+'\n')

if __name__=='__main__':
    main()
