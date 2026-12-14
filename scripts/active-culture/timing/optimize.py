"""Constrained current steering for simultaneous local tripoles in a time slot.
A sparse field model proposes amplitudes. The full connected network scores them.
All tuning constants are fixed across cultures and schedules.
"""
from plans import *
import json
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.optimize import minimize

def build(x,tree,centres,ids,initial):
    # Only for proposal generation. The verifier uses the complete analytic sum.
    pairs=tree.sparse_distance_matrix(cKDTree(centres[ids,0]),30,output_type='ndarray')
    i=pairs['i'];j=pairs['j']
    v=np.zeros(len(i))
    for l,weight in enumerate([1.,-.5,-.5]):
        delta=x[i]-centres[ids[j],l]
        v+=weight/np.sqrt(np.maximum(9,np.einsum('ij,ij->i',delta,delta)))
    v*=3000/(4*np.pi)
    # One residual per target, using the mean potential around the AIS anchor
    # referenced to the soma. Normalize by that target's isolated calibration.
    cell=i//113;node=i%113+10
    index=np.full(10000,-1,int);index[ids]=np.arange(len(ids))
    w=np.where((node>=16)&(node<=20),.2,np.where(node==10,-1.,0.))
    take=(index[cell]>=0)&(w!=0)
    M=coo_matrix(((v*w)[take],(index[cell[take]],j[take])),shape=(len(ids),len(ids))).tocsr()
    scale=1/np.maximum(np.abs(M.diagonal()*initial),10.)
    A=M.multiply(scale[:,None]).tocsr()
    wanted=M.diagonal()*initial*scale*.96
    # Protect all neurons outside this slot, including targets reserved for later.
    # Window levels are soft loss scales for voltage, not action potential thresholds.
    take=(index[cell]<0)&(node>=10)
    floor=np.where((node>=13)&(node<=24),18.,np.where(node<13,21.,26.))
    loc=i[take];B=coo_matrix(((v/floor)[take],(loc,j[take])),shape=(len(x),len(ids))).tocsr()
    # Discard rows that cannot reach the loss threshold at any allowed setting.
    upper=np.minimum(.8,initial*1.2)
    B=B[np.asarray(abs(B)@upper)>1].tocsr()
    return A,wanted,B,upper

def solve(x,tree,centres,ids,initial):
    have=initial>0
    ids=ids[have];initial=initial[have]
    A,goal,B,upper=build(x,tree,centres,ids,initial)
    def cost(a):
        r=A@a-goal
        b=B@a;hinge=np.sign(b)*np.maximum(0,abs(b)-1)
        dev=a-initial
        grad=A.T@r+.16*(B.T@hinge)+.15*dev
        return .5*(r@r+.16*(hinge@hinge)+.15*(dev@dev)),np.asarray(grad)
    result=minimize(cost,initial,jac=True,method='L-BFGS-B',
        bounds=list(zip(.80*initial,upper)),options=dict(maxiter=120,gtol=1e-8,ftol=1e-13))
    assert result.success,result.message
    amp=result.x.copy()
    if amp.sum()>initial.sum():
        # Interpolate from lower bounds to stay within this slot's total.
        low=.80*initial
        amp=low+(amp-low)*((initial.sum()-low.sum())/(amp.sum()-low.sum()))
    base=float(cost(initial)[0]);fit=float(cost(amp)[0])
    assert fit<=base+1e-7 and amp.sum()<=initial.sum()+1e-7
    ans=np.zeros(len(have));ans[have]=amp
    return ans,dict(before=base,after=fit,iterations=int(result.nit),input=float(initial.sum()),output=float(amp.sum()),terms=B.shape[0])

def optimize(root,work,seed):
    f=root/str(seed)/'inward';out=work/str(seed)
    order,initial=fixed(f)
    x=np.fromfile(f/'points.bin','<f4').reshape(-1,123,3)[:,10:].reshape(-1,3).astype(float)
    centres=np.fromfile(f/'pose.bin','<f8').reshape(-1,4,3)
    tree=cKDTree(x);plans=[];summary={};lookup={}
    for n in (1000,5000):
        ids=order[:n]
        for k,g in designs(n):
            slots=np.arange(n)%k;key=(n,k)
            if key not in lookup:
                amp=np.zeros(n);control=np.zeros(n);record=[]
                for slot in range(k):
                    ix=slots==slot
                    amps,stats=solve(x,tree,centres,ids[ix],initial[ids[ix]])
                    amp[ix]=amps
                    control[ix]=initial[ids[ix]]*amps.sum()/initial[ids[ix]].sum()
                    record.append(stats)
                lookup[key]=(amp,control);summary[f'{n}_{k}']=record
                print(seed,n,k,round(sum(r['before'] for r in record),3),round(sum(r['after']for r in record),3),round(amp.sum(),3),flush=True)
            amp,control=lookup[key];label=f'{n}_{k}_{g}'
            plans.append(command('joint_'+label,ids,slots,amp,g))
            if n==1000 and (k,g) in [(1,100),(4,100),(8,100)]:
                plans.append(command('scale_'+label,ids,slots,control,g))
                if k!=8:plans.append(command('offjoint_'+label,ids,slots,amp,g,False))
    (out/'objective.json').write_text(json.dumps(summary,indent=1)+'\n')
    (out/'joint.txt').write_text(''.join(plans))
if __name__=='__main__':
    for seed in seeds:optimize(Path(sys.argv[1]),Path(sys.argv[2]),seed)
